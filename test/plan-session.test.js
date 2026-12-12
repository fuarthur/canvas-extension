import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {createPlannerController} from '../src/planner-view.js';
import {task, plan, planningState} from './helpers/planning.js';

const settle = () => new Promise(resolve => setImmediate(resolve));
const first = plan({revision: 1});
const second = plan({id: 'other', name: 'Other plan', revision: 1});
const scheduled = {
  status: 'complete',
  segments: [{id: 'block', itemKey: 'assignment:1', startAt: '2026-10-01T14:00:00Z', endAt: '2026-10-01T15:00:00Z'}],
  validation: {complete: true, issues: []}
};

function setup(t, {ensureRange, schedule = () => scheduled} = {}) {
  const dom = new JSDOM('<main/>');
  const {document} = dom.window;
  const state = planningState({plans: {[first.id]: first, [second.id]: second}});
  const runs = [];
  const controller = createPlannerController({
    document, state, items: [task()], loadedRange: first.range, ensureRange,
    timeZone: first.timeZone, now: () => new Date('2026-10-01T12:00:00Z'),
    planClient: {remove: async () => ({ok: true})},
    schedulerClient: {
      run(input) { runs.push(input.plan.id); return schedule(input); },
      cancel() {}, destroy() {}
    }
  });
  const root = controller.render();
  document.querySelector('main').append(root);
  t.after(() => { controller.destroy(); dom.window.close(); });
  const control = id => root.querySelector(`[data-control-id="${id}"]`);
  const click = id => control(id).click();
  const generate = () => click('Generate balanced plan');
  const change = (id, value, event = 'change') => {
    const input = control(id);
    input.value = value;
    input.dispatchEvent(new dom.window.Event(event, {bubbles: true}));
  };
  return {root, runs, state, controller, control, click, generate, change};
}

test('a double click during calendar loading schedules just the requested plan once', async t => {
  const check = Promise.withResolvers();
  const s = setup(t, {ensureRange: () => check.promise});
  s.generate();
  s.generate();
  check.resolve();
  await settle();
  assert.deepEqual(s.runs, [first.id]);
  assert.ok(s.control('Accept generated plan'));
});

test('copying the plan while its range loads cannot run the scheduler on the copy', async t => {
  const check = Promise.withResolvers();
  const s = setup(t, {ensureRange: () => check.promise});
  s.generate();
  s.click('Copy plan');
  check.resolve();
  await settle();
  assert.deepEqual(s.runs, []);
  assert.equal(s.control('Plan name').value, 'My plan copy');
  assert.equal(s.control('Accept generated plan'), null);
  assert.equal(s.control('Generate balanced plan').disabled, false);
});

test('canceling a range check permits a new run and ignores late failures', async t => {
  const check = Promise.withResolvers();
  let firstCheck = true;
  const s = setup(t, {ensureRange: () => firstCheck ? check.promise : Promise.resolve()});
  s.generate();
  assert.ok(s.control('Cancel generation'));
  s.click('Cancel generation');
  firstCheck = false;
  s.generate();
  await settle();
  check.reject(new Error('Expired request'));
  await settle();
  assert.deepEqual(s.runs, [first.id]);
  assert.ok(s.control('Accept generated plan'));
  assert.doesNotMatch(s.root.textContent, /Expired request/);
});

test('switching, copying or deleting the plan removes its preview', async t => {
  const s = setup(t);
  s.generate();
  await settle();
  assert.ok(s.control('Accept generated plan'));
  s.change('Saved plans', second.id);
  await settle();
  assert.equal(s.control('Plan name').value, second.name);
  assert.equal(s.control('Accept generated plan'), null);
  s.generate();
  await settle();
  assert.ok(s.control('Accept generated plan'));
  s.click('Delete plan');
  s.click('Confirm delete plan');
  await settle();
  assert.equal(s.control('Plan name').value, first.name);
  assert.equal(s.control('Accept generated plan'), null);
  s.generate();
  await settle();
  assert.ok(s.control('Accept generated plan'));
  s.click('Copy plan');
  assert.equal(s.control('Accept generated plan'), null);
});

test('presentation changes keep the preview while edits and incoming estimates invalidate it', async t => {
  const s = setup(t);
  s.generate();
  await settle();
  s.change('Preview chart', 'current');
  s.controller.render();
  assert.equal(s.control('Preview chart').value, 'current');
  assert.ok(s.control('Accept generated plan'));
  s.change('Plan name', 'Edited', 'input');
  assert.equal(s.control('Accept generated plan'), null);
  s.generate();
  await settle();
  assert.ok(s.control('Accept generated plan'));
  s.controller.setData({state: {...s.state, estimates: {'assignment:1': 90}}});
  assert.equal(s.control('Accept generated plan'), null);
  assert.ok(s.control('Update plan task data'));
});

test('edits during scheduling free the controls and ignore a late result', async t => {
  const work = Promise.withResolvers();
  const s = setup(t, {schedule: () => work.promise});
  s.generate();
  s.change('Plan name', 'Revised');
  assert.equal(s.control('Generate balanced plan').disabled, false);
  work.resolve(scheduled);
  await settle();
  assert.equal(s.control('Accept generated plan'), null);
  assert.equal(s.control('Plan name').value, 'Revised');
});

test('a late range response never replaces a newer estimate published by the calendar', async t => {
  const check = Promise.withResolvers();
  const s = setup(t, {ensureRange: () => check.promise});
  s.generate();
  s.controller.setData({state: {...s.state, estimates: {'assignment:1': 90}}});
  check.resolve({state: s.state, items: [task()]});
  await settle();
  assert.deepEqual(s.runs, []);
  assert.ok(s.control('Update plan task data'));
  assert.equal(s.control('Generate balanced plan').disabled, false);
});

test('a calendar range failure leaves the draft ready for retry', async t => {
  let loading = Promise.reject(new Error('Please sign in'));
  const s = setup(t, {ensureRange: () => loading});
  s.generate();
  await settle();
  assert.match(s.root.textContent, /Please sign in/);
  assert.equal(s.control('Generate balanced plan').disabled, false);
  loading = Promise.resolve();
  s.generate();
  await settle();
  assert.ok(s.control('Accept generated plan'));
  assert.doesNotMatch(s.root.textContent, /Please sign in/);
});

test('leaving the planner while a range loads cannot start background work', async t => {
  const check = Promise.withResolvers();
  const s = setup(t, {ensureRange: () => check.promise});
  s.generate();
  assert.equal(await s.controller.requestLeave(), true);
  check.resolve();
  await settle();
  assert.deepEqual(s.runs, []);
  assert.equal(s.control('Accept generated plan'), null);
});
