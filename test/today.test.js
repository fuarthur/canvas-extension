import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyAgenda, selectTodayPlan, draftSuggestedTime} from '../src/today.js';
import {createPlan} from '../src/plans.js';
import {planningState, task} from './helpers/planning.js';

const timeZone = 'America/Chicago';
const now = new Date('2026-10-01T13:00:00Z');
const loadedRange = {startDate: '2026-10-01', endDate: '2026-10-03'};
const agenda = overrides => dailyAgenda({items: [task()], state: planningState(), now, timeZone, loadedRange, ...overrides});
const local = time => `2026-10-01T${time}:00-05:00`;
const event = (start, end) => task({
  key: 'event:1', type: 'event', dueAt: null, title: 'Seminar', endDay: '2026-10-01',
  fixedStartAt: local(start), fixedEndAt: local(end)
});
const segment = (key, start, end) => ({itemKey: key, id: key, startAt: local(start), endAt: local(end), locked: false, order: 0});
function scheduled(items, segments, state = planningState()) {
  const plan = createPlan({id: 'p', name: 'Study', items, state, timeZone, now, ...loadedRange});
  return {items, state, plan: {...plan, segments}};
}

test('uses the account day and keeps active deadlines, overdue tasks and ongoing events separate', () => {
  const items = [
    task(), task(), task({key: 'assignment:2', completed: true}), task({key: 'assignment:3'}),
    task({key: 'assignment:4', dueAt: local('19:00')}), task({key: 'assignment:5', dueAt: '2026-05-31T18:00:00Z'}),
    event('13:00', '14:00'), {...event('19:00', '21:00'), key: 'event:2'},
    {...event('22:00', '23:00'), key: 'event:3', completed: true}
  ];
  const result = agenda({items, now: new Date('2026-10-02T01:00:00Z'), state: planningState({completed: {'assignment:3': true}})});
  assert.equal(result.day, '2026-10-01');
  assert.deepEqual(result.deadlines.map(item => item.key), ['assignment:1']);
  assert.deepEqual(result.overdue.map(item => item.key), ['assignment:4']);
  assert.deepEqual(result.events.map(item => item.key), ['event:2']);
  assert.equal(result.next.kind, 'no-slot');
});

test('tries whole estimates by deadline, respects releases, and only previews the selected item', () => {
  const first = task({dueAt: local('10:00'), unlockAt: local('09:30')});
  const second = task({key: 'assignment:2', manualStartDay: '2026-10-02', dueAt: '2026-10-02T17:00:00-05:00'});
  const last = task({key: 'assignment:3', unlockAt: local('10:20')});
  const items = [last, second, first, event('10:00', '11:00')];
  const result = agenda({items});
  assert.deepEqual(result.deadlines.map(item => item.key), [first.key, second.key, last.key]);
  assert.deepEqual(result.capacity, {limit: 240, free: 180});
  assert.deepEqual(result.next, {kind: 'suggested', item: last, startAt: '2026-10-01T16:00:00.000Z', endAt: '2026-10-01T17:00:00.000Z'});
  for (const item of [first, second]) {
    assert.deepEqual(agenda({items, selectedKey: item.key}).next, {kind: 'no-slot', item});
  }
});

test('requires one continuous interval even when splitting is allowed and the total budget fits', () => {
  const state = planningState({allowSplitting: {'assignment:1': true}, estimates: {'assignment:1': 90}});
  state.settings.schedule.exceptions['2026-10-01'] = {start: '09:00', end: '12:00', maxMinutes: 180};
  const result = agenda({items: [task(), event('10:00', '11:00')], state});
  assert.deepEqual(result.capacity, {limit: 180, free: 120});
  assert.equal(result.next.kind, 'no-slot');
  state.settings.schedule.exceptions['2026-10-01'].maxMinutes = 0;
  assert.deepEqual(agenda({state}).capacity, {limit: 0, free: 0});
});

test('preserves verified saved work in progress and respects its break when previewing another deadline', () => {
  const first = task();
  const second = task({key: 'assignment:2'});
  const slot = segment(first.key, '09:00', '10:00');
  const facts = scheduled([first, second], [slot]);
  facts.plan.schedule.bufferMinutes = 25;
  const input = {...facts, now: new Date(local('09:20'))};
  const before = structuredClone(input);
  const result = agenda(input);
  assert.deepEqual(result.blocks, [{id: slot.id, item: first, startAt: slot.startAt, endAt: slot.endAt}]);
  assert.deepEqual(result.next, {kind: 'scheduled', item: first, startAt: slot.startAt, endAt: slot.endAt});
  assert.deepEqual(result.capacity, {limit: 240, free: 180});
  assert.equal(agenda({...input, selectedKey: second.key}).next.startAt, '2026-10-01T15:25:00.000Z');
  assert.deepEqual(input, before);
});

test('never duplicates a future partial allocation and drops completed work from the recommendation', () => {
  const first = task();
  const second = task({key: 'assignment:2'});
  const state = planningState({allowSplitting: {[first.key]: true}, estimates: {[first.key]: 120}});
  const facts = scheduled([first, second], [
    {...segment(first.key, '09:00', '10:00'), startAt: '2026-10-02T14:00:00Z', endAt: '2026-10-02T15:00:00Z'}
  ], state);
  assert.equal(agenda(facts).next.item.key, second.key);
  assert.equal(agenda({...facts, selectedKey: first.key}).next.kind, 'no-slot');
  state.completed = {[first.key]: true, [second.key]: true};
  assert.deepEqual(agenda(facts).next, {kind: 'empty'});
});

test('unavailable, stale and conflicting inputs do not produce authoritative times', () => {
  const first = task();
  const facts = scheduled([first], [segment(first.key, '09:00', '10:00')]);
  const changes = [
    {items: []}, {items: [task({dueAt: local('09:30')})]}, {items: [first, event('09:30', '10:30')]},
    {state: planningState({estimates: {[first.key]: 120}})}, {now: new Date(local('10:05'))},
    {plan: null, items: [first, {...event('09:00', '10:00'), invalidTime: true}]},
    {plan: null, items: [task({dataConflict: true})]}
  ];
  for (const override of changes) {
    const result = agenda({...facts, ...override});
    assert.deepEqual(result.next, {kind: 'review'});
    assert.deepEqual(result.blocks, []);
    assert.equal(result.capacity, null);
  }
  assert.equal(agenda({...facts, refreshing: true}).next.kind, 'refreshing');
  assert.equal(agenda({...facts, loadedRange: {...loadedRange, startDate: '2026-10-02'}}).next.kind, 'unloaded');
  assert.equal(agenda({...facts, plan: {...facts.plan, range: {...loadedRange, startDate: '2026-10-02'}}}).next.kind, 'suggested');
});

test('the account clock rounds up to a whole minute and retains a real event spanning midnight', () => {
  const meeting = {...event('23:00', '10:00'), fixedStartAt: '2026-09-30T23:00:00-05:00', startDay: '2026-09-30'};
  const result = agenda({items: [meeting, task()]});
  assert.equal(result.events[0].key, meeting.key);
  assert.equal(result.next.startAt, '2026-10-01T15:00:00.000Z');
  assert.equal(agenda({now: new Date('2026-10-01T14:00:00.001Z')}).next.startAt, '2026-10-01T14:01:00.000Z');
});

test('a selected plan must cover today before it displaces an active plan', () => {
  const {plan} = scheduled([task()],[]);
  const latest = {...plan,id:'newer',updatedAt:'2026-10-01T18:00:00Z'};
  const future = {...plan,id:'future',range:{startDate:'2026-10-05',endDate:'2026-10-10'},updatedAt:'2026-10-01T20:00:00Z'};
  const plans = {p:plan,newer:latest,future};
  assert.equal(selectTodayPlan(plans,'2026-10-01','future'),latest);
  assert.equal(selectTodayPlan(plans,'2026-10-01','p'),plan);
  assert.equal(selectTodayPlan(plans,'2026-10-12'),null);
});

test('adding a suggestion rechecks its exact time and keeps the saved objects unchanged', () => {
  const basis = {items:[task()],now,loadedRange,timeZone,state:planningState()};
  const chosen = dailyAgenda(basis).next;
  const ids = {name:'Today',planId:'new',blockId:'pinned'};
  const offer = {itemKey:chosen.item.key,startAt:chosen.startAt,endAt:chosen.endAt};
  const first = draftSuggestedTime(basis,offer,ids);
  assert.equal(first.id,'new');
  assert.equal(first.range.endDate,loadedRange.endDate);
  assert.deepEqual(first.segments,[{id:'pinned',order:0,locked:true,...offer}]);
  assert.deepEqual(basis.state.plans,{});
  const stale = [
    {...basis,now:new Date('2026-10-01T14:10:00Z')},
    {...basis,items:[task(),event('09:00','10:00')]},
    {...basis,unverified:true},
    {...basis,items:[]},
    {...basis,state:planningState({estimates:{'assignment:1':30}})},
    {...basis,plan:first}
  ];
  for (const changed of stale) assert.equal(draftSuggestedTime(changed,offer,ids),null);
  const previous = scheduled([task()],[]);
  previous.plan.revision = 2;
  const proposal = {...offer,planId:'p',revision:2};
  const updated = draftSuggestedTime({...basis,...previous},proposal,ids);
  assert.equal(updated.id,previous.plan.id);
  assert.equal(updated.revision,2);
  assert.equal(updated.segments.length,1);
  assert.deepEqual(previous.plan.segments,[]);
  assert.equal(draftSuggestedTime({...basis,...previous},{...proposal,revision:1},ids),null);
});
