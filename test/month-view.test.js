import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {renderMonth} from '../src/month-view.js';
import {defaultSettings} from '../src/planning-settings.js';

function render(items, options = {}) {
  const dom = new JSDOM('<main/>');
  const {document} = dom.window;
  const root = document.querySelector('main');
  const session = {};
  const redraw = () =>
    root.replaceChildren(
      renderMonth({
        document,
        items,
        month: '2026-11',
        today: '2026-11-05',
        timeZone: 'America/Chicago',
        state: {settings: defaultSettings(), estimates: {}, completed: {}, plans: options.plans},
        session,
        redraw,
        ...options
      })
    );
  redraw();
  return root;
}
function task(i, day) {
  return {
    key: `assignment:${i}`,
    title: `Task ${i}`,
    contexts: ['ENGL 101'],
    contextCodes: ['course_1'],
    type: 'assignment',
    startDay: '2026-11-01',
    endDay: day,
    dueAt: day + 'T20:00:00Z'
  };
}

test('seven deadlines on separate days share the first lane and remain visible', () => {
  const root = render(Array.from({length: 7}, (_, i) => task(i, `2026-11-0${i + 1}`)));
  const bars = [...root.querySelectorAll('.week:first-child .bar')];
  assert.equal(bars.length, 7);
  assert.ok(bars.every((bar) => bar.style.gridRow === '1'));
  assert.equal(root.querySelector('.more'), null);
});

test('a busy day does not hide a quiet day, completed bars come last, and overflow can be expanded', () => {
  const busy = Array.from({length: 6}, (_, i) => task(i, '2026-11-05'));
  busy[0].completed = true;
  const root = render([...busy, task(7, '2026-11-06')]);
  assert.ok(root.querySelector('[data-item-key="assignment:7"]'));
  assert.equal(root.querySelector('.bar.completed'), null);
  root.querySelector('.more').click();
  assert.equal(root.querySelectorAll('.bar').length, 7);
  assert.ok(root.querySelector('.bar.completed'));
  root.querySelector('.more').click();
  assert.equal(root.querySelector('.bar.completed'), null);
  assert.equal(root.querySelectorAll('.day-list .task-row').length, 5);
});

test('date ranges preserve the due day badge, select ongoing work and reveal completed items', () => {
  const root = render([task(1, '2026-11-12'), {...task(2, '2026-11-05'), completed: true}]);
  assert.equal(root.querySelectorAll('[data-item-key="assignment:1"]').length, 1);
  assert.ok(root.querySelector('[data-pressure-day="2026-11-05"]').hidden);
  assert.match(root.querySelector('.day-list').textContent, /Task 2/);
  root.querySelector('[data-control-id="Show date ranges"]').click();
  assert.equal(root.querySelectorAll('[data-item-key="assignment:1"]').length, 2);
  assert.match(root.querySelector('.day-list').textContent, /Task 1/);
  assert.equal(root.querySelector('[data-pressure-day="2026-11-12"]').textContent, '1');
  root.querySelector('[data-calendar-day="2026-11-13"]').click();
  assert.doesNotMatch(root.querySelector('.day-list').textContent, /Task 1/);
});

test('calendar study blocks open the matching plan and leave the assignment count on its due date', () => {
  const one = task(1, '2026-11-06');
  const plan = {
    id: 'one',
    name: 'My week',
    schedule: defaultSettings().schedule,
    range: {startDate: '2026-11-05', endDate: '2026-11-12'},
    updatedAt: '2026-11-04T09:00:00Z',
    timeZone: 'America/Chicago',
    tasks: {[one.key]: {...one, estimateMinutes: 60}},
    segments: [{id: 'slot', itemKey: one.key, startAt: '2026-11-05T15:00:00Z', endAt: '2026-11-05T16:00:00Z'}]
  };
  const second = {...plan, id: 'two', updatedAt: '2026-11-05T08:00:00Z', name: 'Second'};
  let jump;
  const options = {
    plans: {one: plan, two: second},
    preferredPlanId: 'one',
    onStudyBlock: (...args) => {
      jump = args;
    }
  };
  const root = render([one], options);
  const rows = root.querySelectorAll('.month-study-block');
  assert.equal(rows.length, 1);
  assert.match(rows[0].textContent, /09:00–10:00/);
  assert.equal(root.querySelector('[data-pressure-day="2026-11-05"]').hidden, true);
  assert.equal(root.querySelector('[data-pressure-day="2026-11-06"]').textContent, '1');
  assert.match(root.querySelector('[data-calendar-day="2026-11-05"]').getAttribute('aria-label'), /1h/);
  rows[0].click();
  assert.deepEqual(jump, ['one', '2026-11-05', 'slot']);
  assert.equal(render([{...one, completed: true}], options).querySelector('.month-study-block'), null);
  assert.equal(render([], options).querySelector('.month-study-block'), null);
});

function meetingFixture({start = '15:30', end = '16:30', loggedAt} = {}) {
  const essay = task(1, '2026-11-06');
  const day = '2026-11-05';
  const meeting = {
    key: 'event:1',
    type: 'event',
    title: 'New seminar',
    contexts: ['ENGL 101'],
    contextCodes: ['course_1'],
    startDay: day,
    endDay: day,
    fixedStartAt: day + 'T' + start + ':00Z',
    fixedEndAt: day + 'T' + end + ':00Z'
  };
  const saved = {
    id: 'saved',
    name: 'Morning',
    range: {startDate: day, endDate: '2026-11-12'},
    schedule: defaultSettings().schedule,
    updatedAt: '2026-11-04T09:00:00Z',
    timeZone: 'America/Chicago',
    tasks: {[essay.key]: {...essay, estimateMinutes: 60}},
    segments: [
      {id: 'reading', itemKey: essay.key, startAt: day + 'T15:00:00Z', endAt: day + 'T16:00:00Z', loggedAt}
    ]
  };
  const visits = [];
  const root = render([essay, meeting], {plans: {saved}, onStudyBlock: (...args) => visits.push(args)});
  return {root, visits};
}

test('a new meeting warns about the overlapping block and keeps the jump to its editor', () => {
  const {root, visits} = meetingFixture();
  assert.match(root.querySelector('.month-study .notice')?.textContent ?? '', /New seminar/);
  assert.match(root.querySelector('[data-calendar-day="2026-11-05"]').getAttribute('aria-label'), /Review plan/);
  root.querySelector('.month-study-block').click();
  assert.deepEqual(visits, [['saved', '2026-11-05', 'reading']]);
});

test('events that touch an endpoint or appear after study was recorded do not create a conflict', () => {
  for (const variant of [
    {start: '14:00', end: '15:00'},
    {start: '16:00', end: '17:00'},
    {start: '15:30', end: '15:30'},
    {loggedAt: '2026-11-05T16:01:00Z'}
  ]) {
    const {root} = meetingFixture(variant);
    assert.equal(root.querySelector('.month-study .notice'), null);
    assert.ok(root.querySelector('.month-study-block'));
  }
});

test('a separate meeting can consume the remaining daily capacity without overlapping the study block', () => {
  const {root} = meetingFixture({start: '16:00', end: '19:30'});
  assert.match(root.querySelector('.month-study .notice')?.textContent ?? '', /daily limit/i);
});
