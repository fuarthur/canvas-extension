import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {planningState, task} from './helpers/planning.js';
import {createPlan, updatePlan, planSeries, comparePlans} from '../src/plans.js';
import {dailyAgenda} from '../src/today.js';
import {createPlannerController} from '../src/planner-view.js';
import {renderToday} from '../src/today-view.js';
import {generateSchedule} from '../src/scheduler.js';
import {remainingBlocks} from '../src/study-blocks.js';
import {suggestSegment, validatePlan} from '../src/plan-validation.js';
import {isPlanRecord} from '../src/storage.js';
import {setLanguage} from '../src/i18n.js';

const local = (time) => `2026-10-01T${time}:00-05:00`;
const items = [task()];
const key = items[0].key;
const timeZone = 'America/Chicago';
const loadedRange = {startDate: '2026-10-01', endDate: '2026-10-03'};
const at = local('09:40');
const record = {type: 'recordBlock', id: 'part1', at};
const block = (id, start, end, order) => ({
  id,
  itemKey: key,
  startAt: local(start),
  endAt: local(end),
  locked: false,
  order
});
function fixture(sourceItems = items) {
  const state = planningState({estimates: {[key]: 90}, allowSplitting: {[key]: true}});
  state.settings.schedule.exceptions['2026-10-01'] = {start: '09:00', end: '17:00', maxMinutes: 90};
  const plan = createPlan({id: 'p', name: 'October', items: sourceItems, state, timeZone, now: local('07:00'), ...loadedRange});
  plan.segments = [block('part1', '09:00', '09:30', 0), block('part2', '11:00', '12:00', 1)];
  return {plan, items: sourceItems, state, timeZone, loadedRange, now: at};
}

test('recording an elapsed work block resolves the missed time and leaves homework open', () => {
  const facts = fixture();
  const before = structuredClone(facts.plan);
  assert.ok(validatePlan(facts.plan, facts).issues.some((issue) => issue.code === 'MISSED'));
  const plan = updatePlan(facts.plan, record);
  assert.deepEqual(facts.plan, before);
  assert.equal(plan.segments[0].loggedAt, at);
  assert.deepEqual(plan.tasks, before.tasks);
  assert.equal(isPlanRecord(plan), true);
  assert.deepEqual(validatePlan(plan, facts).issues, []);
  assert.equal(validatePlan(plan, facts).complete, true);
  assert.equal(planSeries(plan, facts)[0].minutes, 60);
  assert.equal(planSeries(plan, {...facts, mode: 'saved'})[0].minutes, 90);
  const summary = comparePlans([plan], facts).summaries[0];
  assert.equal(summary.totalMinutes, 60);
  assert.equal(summary.unassignedMinutes, 0);
  assert.deepEqual(
    remainingBlocks(plan.segments, facts).map((s) => s.id),
    ['part2']
  );
  const agenda = dailyAgenda({...facts, plan, now: new Date(at)});
  assert.equal(agenda.next.kind, 'scheduled');
  assert.equal(agenda.next.startAt, local('11:00'));
  assert.equal(agenda.deadlines.length, 1);
  assert.equal(agenda.capacity.free, 0);
  assert.deepEqual(updatePlan(plan, {...record, at: null}), before);
});

test('logged minutes survive rebalancing, reduce the daily budget and cannot be merged into new work', async () => {
  for (const bufferMinutes of [0, 15]) {
    const facts = fixture();
    facts.plan.schedule.bufferMinutes = bufferMinutes;
    facts.plan.segments.pop();
    const plan = updatePlan(facts.plan, {...record, at: local('09:30')});
    const result = await generateSchedule({...facts, plan, now: local('09:30')});
    assert.equal(result.status, 'complete', JSON.stringify(result.issues));
    assert.deepEqual(
      result.segments.find((s) => s.id === 'part1'),
      plan.segments[0]
    );
    assert.equal(result.segments.length, 2);
    const pending = remainingBlocks(result.segments, facts);
    assert.equal(pending.length, 1);
    assert.equal(Date.parse(pending[0].endAt) - Date.parse(pending[0].startAt), 3600000);
    assert.ok(Date.parse(pending[0].startAt) >= Date.parse(local('09:30')) + bufferMinutes * 60000);
    const today = dailyAgenda({...facts, plan, now: new Date(at)});
    assert.equal(today.capacity.free, 60);
    assert.notEqual(today.next.kind, 'suggested');
  }
});

test('logged work reduces today’s capacity even after marking the task done and across calendar reloads', () => {
  const facts = fixture();
  const plan = updatePlan(facts.plan, record);
  const state = {...facts.state, completed: {[key]: true}};
  const agenda = dailyAgenda({...facts, plan: structuredClone(plan), now: new Date(at), state});
  assert.equal(agenda.capacity.free, 60);
  assert.equal(agenda.blocks.length, 0);
  assert.equal(agenda.deadlines.length, 0);
  assert.equal(remainingBlocks(plan.segments, {...facts, completed: state.completed}).length, 0);
});

test('manual scheduling counts recorded minutes but releases unstudied blocks of a completed task', () => {
  const lab = task({key: 'assignment:2', title: 'Lab'});
  const facts = fixture([...items, lab]);
  const plan = updatePlan(facts.plan, record);
  const choice = {day: '2026-10-01', minutes: 60, startTime: '11:00'};
  const limit = plan.schedule.exceptions[choice.day];
  const completed = {[key]: true};

  limit.maxMinutes = 89;
  assert.equal(suggestSegment(plan, lab.key, choice, {...facts, completed}).segment, null);
  limit.maxMinutes = 90;
  const {segment} = suggestSegment(plan, lab.key, choice, {...facts, completed});
  assert.equal(segment.startAt, '2026-10-01T16:00:00.000Z');
  const updated = updatePlan(plan, {type: 'addSegment', segment});
  assert.equal(validatePlan(updated, {...facts, completed}).complete, true);
});

test('a locked block needs the configured break after studying even when the assignment is done', async () => {
  const lab = task({key: 'assignment:2', title: 'Lab'});
  const facts = fixture([...items, lab]);
  const plan = updatePlan(facts.plan, record);
  plan.segments[1] = {...block('lab', '09:40', '10:40', 1), itemKey: lab.key, locked: true};
  const input = {...facts, plan, completed: {[key]: true}};

  const conflict = await generateSchedule(input);
  assert.equal(conflict.status, 'partial');
  assert.ok(conflict.issues.some((issue) => issue.code === 'BUFFER' && issue.segmentId === 'lab'));
  plan.schedule.bufferMinutes = 10;
  assert.equal((await generateSchedule(input)).status, 'complete');
});

test('invalid or future records cannot hide unfinished work, or let an edit move logged minutes', () => {
  const facts = fixture();
  for (const instant of ['invalid', local('09:29')]) {
    assert.throws(() => updatePlan(facts.plan, {...record, at: instant}), /ended/);
    const invalid = structuredClone(facts.plan);
    invalid.segments[0].loggedAt = instant;
    assert.equal(isPlanRecord(invalid), false);
    assert.equal(validatePlan(invalid, facts).valid, false);
  }
  const future = structuredClone(facts.plan);
  future.segments[1].loggedAt = local('12:05');
  assert.ok(validatePlan(future, facts).issues.some((issue) => issue.code === 'PROGRESS'));
  const plan = updatePlan(facts.plan, record);
  for (const type of ['updateSegment', 'removeSegment', 'lock', 'removeTask']) {
    assert.throws(
      () => updatePlan(plan, {type, id: 'part1', itemKey: key, patch: {startAt: local('13:00')}}),
      /Undo/
    );
  }
});

test('Today names the current block and full estimate separately, and specifies what completion affects', () => {
  const facts = fixture();
  const dom = new JSDOM('<main/>');
  const {document} = dom.window;
  let focusMinutes;
  const render = () =>
    renderToday({
      ...facts,
      document,
      session: {},
      now: new Date(local('09:20')),
      onFocus: (_, minutes) => {
        focusMinutes = minutes;
      }
    });
  const hero = render().querySelector('.study-next');
  assert.match(hero.textContent, /30 min block/);
  assert.match(hero.textContent, /1h 30m total/);
  assert.equal(hero.querySelector('.next-done').textContent, 'Mark task done');
  hero.querySelector('.next-primary').click();
  assert.equal(focusMinutes, 10);
  setLanguage(document, 'zh-CN');
  const chinese = render().querySelector('.study-next');
  assert.match(chinese.textContent, /本次 30 分钟/);
  assert.match(chinese.textContent, /标记整项完成/);
  dom.window.close();
});

test('changing today’s window keeps time already studied, with no double charge for a coincident event', () => {
  const facts = fixture();
  const plan = updatePlan(facts.plan, record);
  plan.schedule.exceptions['2026-10-01'].start = '10:00';
  plan.segments.pop();
  assert.equal(dailyAgenda({...facts, plan, now: new Date(at)}).capacity.free, 60);
  plan.schedule.exceptions['2026-10-01'].start = '09:00';
  const event = task({
    key: 'event:1',
    type: 'event',
    dueAt: null,
    endDay: '2026-10-01',
    fixedStartAt: local('09:00'),
    fixedEndAt: local('09:30')
  });
  assert.equal(dailyAgenda({...facts, items: [...items, event], plan, now: new Date(at)}).capacity.free, 60);
});

test('overlapping records cannot double-count the same time', () => {
  const facts = fixture();
  const plan = updatePlan(facts.plan, record);
  plan.segments[1] = block('part2', '09:15', '10:15', 1);
  assert.throws(() => updatePlan(plan, {...record, id: 'part2', at: local('10:30')}), /overlap/);
  plan.segments[1].loggedAt = local('10:30');
  assert.equal(
    validatePlan(plan, {...facts, now: local('10:31')}).issues.some((issue) => issue.code === 'OVERLAP'),
    true
  );
});

test('recorded time does not set the remaining peak, even when the full estimate has been studied', async () => {
  const facts = fixture();
  const plan = updatePlan(updatePlan(facts.plan, record), {...record, id: 'part2', at: local('12:00')});
  const result = await generateSchedule({...facts, plan, now: local('12:01')});
  assert.equal(result.status, 'complete');
  assert.equal(result.metrics.afterPeakMinutes, 0);
  assert.deepEqual(remainingBlocks(result.segments, facts), []);
});

test('a newly recorded block from another tab closes the obsolete editor without dropping the plan', () => {
  const facts = fixture();
  const dom = new JSDOM('<main/>');
  const {document} = dom.window;
  facts.plan.revision = 1;
  const state = {...facts.state, plans: {p: facts.plan}};
  const controller = createPlannerController({...facts, state, document});
  const root = controller.render();
  document.body.append(root);
  root.querySelector('[data-control-id="Edit block part1"]').click();
  assert.ok(root.querySelector('.arrange-editor'));
  const newPlan = {...updatePlan(facts.plan, record), revision: 2};
  controller.setData({state: {...state, plans: {p: newPlan}}});
  assert.equal(root.querySelector('.arrange-editor'), null);
  assert.match(root.querySelector('.study-record-total').textContent, /30 min recorded/);
  controller.destroy();
  dom.window.close();
});
