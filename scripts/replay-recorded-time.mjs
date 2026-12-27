import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const root = process.argv[2] || '.';
const load = file => import(pathToFileURL(resolve(root, file)));
const {planningState, task} = await load('test/helpers/planning.js');
const {createPlan, updatePlan} = await load('src/plans.js');
const {suggestSegment, validatePlan} = await load('src/plan-validation.js');
const {zonedDateTime} = await load('src/dates.js');

const day = '2026-10-01';
const loadedRange = {startDate: day, endDate: day};
const meetings = [
  null,
  {start: '09:15', end: '09:45', extraMinutes: 15},
  {start: '10:00', end: '11:00', extraMinutes: 60},
  {start: '11:30', end: '12:15', extraMinutes: 45, conflictsAt: '11:00'}
];
const limits = [60, 75, 90, 105, 120, 135, 150, 165, 180, 210].flatMap(n => [n - 1, n]);
const result = {cases: 0, correctOffers: 0, incorrectOffers: 0, missedOffers: 0, failedValidation: 0};

function replay(timeZone, completion, meeting, maxMinutes) {
  const local = time => zonedDateTime(day, time, timeZone);
  const due = {dueAt: local('17:00'), endAt: local('17:00'), endDay: day};
  const reading = task(due);
  const lab = task({...due, key: 'assignment:2', title: 'Lab'});
  const items = [reading, lab];
  if (meeting) {
    items.push(task({
      ...due, key: 'event:1', type: 'event', title: 'Meeting',
      fixedStartAt: local(meeting.start), fixedEndAt: local(meeting.end)
    }));
  }
  const state = planningState({estimates: {[reading.key]: 90}, allowSplitting: {[reading.key]: true}});
  state.settings.schedule.exceptions[day] = {start: '09:00', end: '17:00', maxMinutes};
  const plan = createPlan({id: 'p', name: 'Plan', items, state, timeZone, now: local('08:00'), ...loadedRange});
  plan.segments = [
    {id: 'studied', itemKey: reading.key, startAt: local('09:00'), endAt: local('09:30'),
      loggedAt: local('09:30'), order: 0, locked: false},
    {id: 'reserved', itemKey: reading.key, startAt: local('13:00'), endAt: local('14:00'),
      order: 1, locked: false}
  ];
  const completed = completion === 'local' ? {[reading.key]: true} : {};
  if (completion === 'Canvas') Object.assign(reading, {completed: true, canvasCompleted: true});
  const facts = {items, state, completed, loadedRange, now: local('10:00')};
  const reserved = completion === 'pending';
  const used = 30 + (meeting?.extraMinutes ?? 0) + (reserved ? 60 : 0);

  for (const startTime of ['11:00', '13:00', '15:00']) {
    const busy = startTime === meeting?.conflictsAt || (reserved && startTime === '13:00');
    const fits = !busy && used + 60 <= maxMinutes;
    const {segment} = suggestSegment(plan, lab.key, {day, minutes: 60, startTime}, facts);
    result.cases++;
    if (!segment) {
      if (fits) result.missedOffers++;
      continue;
    }
    if (fits && Date.parse(segment.startAt) === Date.parse(local(startTime))) result.correctOffers++;
    else result.incorrectOffers++;
    const revised = updatePlan(plan, {type: 'addSegment', segment});
    if (!validatePlan(revised, facts).complete) result.failedValidation++;
  }
}

for (const zone of ['America/Chicago', 'Asia/Shanghai', 'UTC'])
  for (const completion of ['pending', 'local', 'Canvas'])
    for (const meeting of meetings)
      for (const limit of limits) replay(zone, completion, meeting, limit);

console.log(JSON.stringify(result, null, 2));
assert.equal(result.cases, 2160);
assert.equal(result.incorrectOffers, 0, 'The editor offered an unavailable placement.');
assert.equal(result.missedOffers, 0, 'The editor rejected an available placement.');
assert.equal(result.failedValidation, 0, 'The editor suggested work the validator rejected.');
