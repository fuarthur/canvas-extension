import {focusStorageKey, validFocus} from './focus.js';
import {translateForLanguage} from './i18n.js';
import {REMINDER_ACTIVE_KEY} from './reminder-service.js';

export const FOCUS_ALARM = 'canvas-planner:focus:end';
export const FOCUS_NOTICE = 'canvas-planner:focus:finished';
const hostname = 'canvas.illinois.edu';
const maxDelayMs = 2 * 60000;

export function createFocusAlerts({storageArea, alarms, notifications, now = Date.now}) {
  let tail = Promise.resolve();
  let lastSent;
  const enqueue = (operation) => {
    tail = tail.then(operation).catch(() => false);
    return tail;
  };

  async function current() {
    const account = (await storageArea.get(REMINDER_ACTIVE_KEY))[REMINDER_ACTIVE_KEY];
    if (account?.schemaVersion !== 1 || account.hostname !== hostname || !/^\d+$/.test(account.userId)) return;
    const key = focusStorageKey(hostname, account.userId);
    const language = `canvas-planner:${hostname}:${account.userId}:language`;
    const data = await storageArea.get([REMINDER_ACTIVE_KEY, key, language]);
    const active = data[REMINDER_ACTIVE_KEY];
    if (active?.userId !== account.userId || active.hostname !== hostname || active.schemaVersion !== 1) return;
    const session = data[key];
    if (session?.notify !== true || !session.endsAt || !validFocus(session)) return;
    return {userId: account.userId, id: session.id, endsAt: session.endsAt, language: data[language]};
  }

  async function schedule() {
    const alarm = await alarms.get(FOCUS_ALARM);
    const timer = await current();
    if (timer && timer.endsAt > now()) {
      if (alarm?.scheduledTime !== timer.endsAt) await alarms.set(FOCUS_ALARM, {when: timer.endsAt});
    } else if (alarm) {
      await alarms.remove(FOCUS_ALARM);
    }
  }

  async function deliver(alarm) {
    const timer = await current();
    if (!timer || timer.endsAt !== alarm.scheduledTime || timer.id === lastSent) return;
    if (now() < timer.endsAt) return schedule();
    if (now() - timer.endsAt > maxDelayMs || (await notifications.permission()) !== 'granted') return;
    const latest = await current();
    if (latest?.id !== timer.id || latest.userId !== timer.userId || latest.endsAt !== timer.endsAt) return;
    if (now() < latest.endsAt || now() - latest.endsAt > maxDelayMs) return;
    await notifications.create({
      id: FOCUS_NOTICE,
      title: translateForLanguage(latest.language, 'Session complete'),
      message: translateForLanguage(latest.language, 'Your task status is unchanged.')
    });
    lastSent = latest.id;
  }

  return {
    start: () => enqueue(schedule),
    handleAlarm(alarm) {
      if (alarm?.name === FOCUS_ALARM) return enqueue(() => deliver(alarm));
    },
    handleStorageChanges(changes) {
      const account = changes[REMINDER_ACTIVE_KEY];
      const switched = account && account.oldValue?.userId !== account.newValue?.userId;
      const changed = Object.keys(changes).some((key) =>
        /^canvas-planner:canvas\.illinois\.edu:\d+:focus:v1$/.test(key)
      );
      if (!switched && !changed) return;
      return enqueue(async () => {
        await schedule();
        await notifications.clear(FOCUS_NOTICE);
      });
    }
  };
}
