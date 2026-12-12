import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
const root = process.argv[2] || '.';
const load = (file) => import(pathToFileURL(resolve(root, 'src', file + '.js')));
const {generateSchedule} = await load('scheduler');
const {createPlan} = await load('plans');
const {defaultSettings} = await load('planning-settings');
const {addDays, zonedDateTime} = await load('dates');
const inputs = new Set();
const outputs = [];
const digest = (data) => createHash('sha256').update(JSON.stringify(data)).digest('hex');

function fixture(i, bufferMinutes, withMeeting) {
  const timeZone = ['America/Chicago', 'Europe/London', 'Asia/Shanghai'][i % 3];
  const startDate = ['2026-10-31', '2026-10-24', '2026-03-07', '2026-11-09'][i % 4],
    endDate = addDays(startDate, 1 + (i % 4));
  const now = zonedDateTime(startDate, '08:00', timeZone);
  const settings = defaultSettings();
  settings.schedule.bufferMinutes = bufferMinutes;
  settings.schedule.weekdays.forEach((day, k) =>
    Object.assign(day, {start: '09:00', end: '16:00', maxMinutes: [60, 90, 150, 210, 240][(k + i) % 5]})
  );
  const state = {settings, allowSplitting: {}, estimates: {}},
    items = [];
  for (let j = 0; j < 1 + (i % 5); j++) {
    const key = 'assignment:' + j,
      endDay = addDays(startDate, (i + j * 3) % (2 + (i % 4)));
    const dueAt = zonedDateTime(endDay, ['11:00', '15:30', '19:15'][(j + i) % 3], timeZone);
    const unlockAt = zonedDateTime(startDate, ['08:45', '11:00', '14:45'][(j + 2 * i) % 3], timeZone);
    items.push({
      key,
      title: 'Task ' + j,
      contexts: [],
      contextCodes: [],
      type: 'assignment',
      startDay: startDate,
      endDay,
      dueAt,
      unlockAt,
      completed: false
    });
    state.estimates[key] = [45, 90, 120, 180, 210][(j + i) % 5];
    state.allowSplitting[key] = (i + j) % 3 !== 1;
  }
  if (withMeeting)
    items.push({
      key: 'event:1',
      type: 'event',
      title: 'Meeting',
      contexts: [],
      contextCodes: [],
      startDay: startDate,
      endDay: startDate,
      fixedStartAt: zonedDateTime(startDate, '10:15', timeZone),
      fixedEndAt: zonedDateTime(startDate, '11:15', timeZone)
    });
  const plan = createPlan({id: 'p', name: 'seed', items, state, startDate, endDate, timeZone, now});
  return {plan, items, completed: {}, now, loadedRange: {startDate, endDate}};
}

async function replay(facts) {
  const input = digest(facts);
  assert.ok(!inputs.has(input), 'Duplicated scheduling input ' + input);
  inputs.add(input);
  const stats = [];
  const output = await generateSchedule(facts, {
    clock: () => 0,
    yieldControl: async () => {},
    onProgress: (v) => stats.push(v)
  });
  assert.ok(['complete', 'partial'].includes(output.status), 'Unexpected status ' + output.status);
  outputs.push({input, output, progress: digest(stats)});
}

for (let seed = 0; seed < 60; seed++) {
  for (const bufferMinutes of [0, 15]) {
    for (const withMeeting of [false, true]) {
      await replay(fixture(seed, bufferMinutes, withMeeting));
    }
  }
}
assert.equal(inputs.size, 240);
const raw = JSON.stringify(outputs);
if (process.argv[3]) await writeFile(process.argv[3], raw);
console.log(
  'unique inputs',
  inputs.size,
  'complete',
  outputs.filter((v) => v.output.status === 'complete').length,
  'partial',
  outputs.filter((v) => v.output.status === 'partial').length,
  'sha256',
  createHash('sha256').update(raw).digest('hex')
);
