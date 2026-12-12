import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createFocusAlerts, FOCUS_ALARM, FOCUS_NOTICE} from '../src/focus-alerts.js';
import {REMINDER_ACTIVE_KEY} from '../src/reminder-service.js';

const account = {schemaVersion: 1, hostname: 'canvas.illinois.edu', userId: '77'};
const key = 'canvas-planner:canvas.illinois.edu:77:focus:v1';
const language = 'canvas-planner:canvas.illinois.edu:77:language';
const start = 900000;
const session = {id: 'abc', itemKey: 'assignment:77', minutes: 2, endsAt: start + 120000, notify: true};
const due = {name: FOCUS_ALARM, scheduledTime: session.endsAt};
function setup() {
  const entries = {[REMINDER_ACTIVE_KEY]: account, [key]: session};
  const runtime = {
    time: start,
    entries,
    sent: [],
    scheduled: [],
    cleared: [],
    permit: async () => 'granted',
    active: null
  };
  const alerts = createFocusAlerts({
    now: () => runtime.time,
    storageArea: {
      async get(keys) {
        assert.ok(keys);
        return Object.fromEntries([keys].flat().map((k) => [k, structuredClone(entries[k])]));
      }
    },
    alarms: {
      async get(name) {
        assert.equal(name, FOCUS_ALARM);
        return runtime.active;
      },
      async set(name, {when}) {
        runtime.active = {name, scheduledTime: when};
        runtime.scheduled.push(runtime.active);
      },
      async remove(name) {
        assert.equal(name, FOCUS_ALARM);
        runtime.active = null;
      }
    },
    notifications: {
      permission: () => runtime.permit(),
      create: async (notice) => runtime.sent.push(notice),
      clear: async (id) => runtime.cleared.push(id)
    }
  });
  return Object.assign(runtime, alerts);
}

test('restores one future alarm after restart and reconciles pause, resume, end and account changes', async () => {
  const app = setup();
  await app.start();
  await app.start();
  assert.deepEqual(app.scheduled, [due]);
  const changed = () => app.handleStorageChanges({[key]: {}});
  app.entries[key] = {id: 'p', itemKey: session.itemKey, minutes: 2, remainingMs: 51000, notify: true};
  await changed();
  assert.equal(app.active, null);
  app.entries[key] = {...session, id: 'r', endsAt: start + 51000};
  await changed();
  assert.equal(app.active.scheduledTime, start + 51000);
  app.entries[REMINDER_ACTIVE_KEY] = {...account, userId: '78'};
  await app.handleStorageChanges({
    [REMINDER_ACTIVE_KEY]: {oldValue: account, newValue: app.entries[REMINDER_ACTIVE_KEY]}
  });
  assert.equal(app.active, null);
  assert.ok(app.cleared.includes(FOCUS_NOTICE));
  app.entries[REMINDER_ACTIVE_KEY] = account;
  await app.start();
  delete app.entries[key];
  await changed();
  assert.equal(app.active, null);
  assert.deepEqual(app.sent, []);
});

test('inactive, invalid, expired and non-opted-in sessions never schedule or send a notice', async () => {
  for (const record of [
    undefined,
    {...session, notify: undefined},
    {...session, notify: 'on'},
    {...session, minutes: 0},
    {...session, endsAt: start - 1}
  ]) {
    const app = setup();
    app.entries[key] = record;
    await app.start();
    assert.equal(app.active, null);
    app.time = session.endsAt;
    await app.handleAlarm(due);
    assert.deepEqual(app.sent, []);
  }
  for (const pointer of [
    null,
    {...account, schemaVersion: 2},
    {...account, hostname: 'unrelated.invalid'},
    {...account, userId: '88'}
  ]) {
    const app = setup();
    app.entries[REMINDER_ACTIVE_KEY] = pointer;
    await app.start();
    assert.equal(app.active, null);
    app.time = session.endsAt;
    await app.handleAlarm(due);
    assert.deepEqual(app.sent, []);
  }
});

test('on expiry posts one generic, localized notice and leaves the task and timer untouched', async () => {
  for (const [locale, title, message] of [
    ['zh-CN', '本次专注结束', '作业的完成状态没有改变。'],
    ['en', 'Session complete', 'Your task status is unchanged.']
  ]) {
    const app = setup();
    app.time = session.endsAt + 1500;
    app.entries[language] = locale;
    const before = structuredClone(app.entries);
    await Promise.all([app.handleAlarm(due), app.handleAlarm(due)]);
    assert.deepEqual(app.sent, [{id: FOCUS_NOTICE, title, message}]);
    assert.deepEqual(app.entries, before);
  }
});

test('an old alarm, an unrelated alarm or a stale wake-up cannot announce a different session', async () => {
  const app = setup();
  app.time = session.endsAt;
  await app.handleAlarm({...due, name: 'canvas-planner:reminders:next'});
  await app.handleAlarm({...due, scheduledTime: session.endsAt - 60000});
  app.time += 121000;
  await app.handleAlarm(due);
  assert.deepEqual(app.sent, []);
});

test('revoking access, ending the timer or switching users while checking permission cancels delivery', async () => {
  for (const change of [
    () => 'denied',
    () => {
      throw new Error('API unavailable');
    },
    (data) => {
      delete data[key];
      return 'granted';
    },
    (data) => {
      delete data[REMINDER_ACTIVE_KEY];
      return 'granted';
    },
    (data) => {
      data[key] = {...session, id: 'other'};
      return 'granted';
    }
  ]) {
    const app = setup();
    app.time = session.endsAt;
    app.permit = async () => change(app.entries);
    await app.handleAlarm(due);
    assert.deepEqual(app.sent, []);
  }
});

test('early alarms are re-armed and a failed API call does not block future scheduling', async () => {
  const app = setup();
  await app.handleAlarm(due);
  assert.deepEqual(app.active, due);
  app.time = session.endsAt;
  app.permit = async () => {
    throw new Error('no notification API');
  };
  await app.handleAlarm(due);
  assert.deepEqual(app.sent, []);
  app.entries[key] = {...session, id: 'next', endsAt: app.time + 60000};
  await app.handleStorageChanges({[key]: {}});
  assert.equal(app.active.scheduledTime, app.time + 60000);
});
