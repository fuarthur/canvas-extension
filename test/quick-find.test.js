import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {setLanguage} from '../src/i18n.js';
import {createQuickFind} from '../src/quick-find.js';
import {task} from './helpers/planning.js';

function setup(t, items, options = {}) {
  const dom = new JSDOM('<main></main>');
  t.after(() => dom.window.close());
  const {document} = dom.window;
  const root = document.querySelector('main').attachShadow({mode: 'open'});
  const choices = [];
  setLanguage(document, options.language);
  const dialog = createQuickFind({
    document, items, state: {}, now: new Date('2026-10-01T15:00:00Z'), timeZone: 'America/Chicago',
    onChoose: key => choices.push(key), onClose: () => choices.push('close'), ...options
  });
  root.append(dialog);
  const input = root.querySelector('[role="combobox"]');
  input.focus();
  const type = text => {
    input.value = text;
    input.dispatchEvent(new dom.window.Event('input', {bubbles: true}));
  };
  const press = (key, options) => root.activeElement.dispatchEvent(
    new dom.window.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true, ...options})
  );
  const active = () => root.getElementById(input.getAttribute('aria-activedescendant'));
  return {root, dialog, input, choices, type, press, active};
}

test('matches course and title tokens together and opens the selected task, including completed work', t => {
  const records = [
    task({key: 'assignment:1', title: 'Lab review', contexts: ['CS 410']}),
    task({key: 'assignment:2', title: 'Lab report', contexts: ['EPSY 456']}),
    task({key: 'assignment:3', title: 'Lab review', contexts: ['CS 410']}),
    task({key: 'assignment:4', title: 'CS410', contexts: ['Seminar']})
  ];
  const s = setup(t, records, {state: {completed: {'assignment:1': true}}});
  s.type('ｃｓ410');
  assert.match(s.active().textContent, /CS410/);
  s.type(' lab   CS410 ');
  assert.equal(s.root.querySelectorAll('[role="option"]').length, 2);
  assert.doesNotMatch(s.active().textContent, /Completed/);
  s.press('ArrowUp');
  assert.match(s.active().textContent, /Completed/);
  assert.equal(s.active().getAttribute('aria-selected'), 'true');
  assert.equal(s.root.activeElement, s.input);
  s.press('Enter');
  assert.deepEqual(s.choices, ['assignment:1']);
});

test('empty search shows upcoming tasks first, old work remains searchable and dates use account time', t => {
  const s = setup(t, [
    task({key: 'assignment:1', title: 'Old worksheet', dueAt: '2026-01-01T18:00:00Z'}),
    task({key: 'assignment:2', title: 'Essay', dueAt: '2026-10-02T01:00:00Z'}),
    task({key: 'event:1', type: 'event', title: 'Check-in', fixedStartAt: null})
  ]);
  assert.match(s.active().textContent, /Essay/);
  assert.match(s.active().querySelector('time').textContent, /Oct 1, 2026.*20:00/);
  s.type('worksheet');
  assert.match(s.active().textContent, /Overdue/);
  s.type('Check-in');
  assert.match(s.active().textContent, /Date unavailable/);
  s.active().click();
  assert.deepEqual(s.choices, ['event:1']);
});

test('unmatched queries clear selection, Chinese composition cannot open or dismiss a result', t => {
  const s = setup(t, [task({title: '中文 <img> Today', contexts: ['Settings']})], {language: 'zh-CN'});
  s.type('no matches');
  assert.equal(s.input.hasAttribute('aria-activedescendant'), false);
  s.press('Enter');
  s.type('中文');
  s.press('Enter', {isComposing: true});
  s.press('Escape', {isComposing: true});
  assert.deepEqual(s.choices, []);
  assert.match(s.active().textContent, /中文 <img> Today/);
  assert.match(s.active().textContent, /Settings/);
  assert.match(s.active().textContent, /截止/);
  assert.equal(s.root.querySelector('img'), null);
  s.press('Enter');
  assert.deepEqual(s.choices, ['assignment:1']);
});

test('keyboard and pointer can reach every result without mounting the full list', t => {
  const records = Array.from({length: 35}, (_, i) => task({key: 'assignment:' + i, title: 'Project ' + i}));
  const s = setup(t, records);
  assert.ok(s.root.querySelectorAll('[role="option"]').length < records.length);
  const visited = new Set();
  for (const item of records) {
    visited.add(s.active().querySelector('strong').textContent);
    s.press('ArrowDown');
  }
  assert.equal(visited.size, records.length);
  assert.equal(s.root.activeElement, s.input);
  assert.equal(s.active().getAttribute('aria-posinset'), '1');
  s.root.querySelector('[aria-label="Next tasks page"]').click();
  assert.ok(Number(s.active().getAttribute('aria-posinset')) > 1);
  assert.match(s.root.querySelector('[role="status"]:not([hidden])').textContent, /35/);
  s.root.querySelector('[aria-label="Previous tasks page"]').click();
  assert.equal(s.active().getAttribute('aria-posinset'), '1');
});

test('a refreshed search retains the active item by key or falls back to an available match', t => {
  const records = [task({title: 'Lab 1'}), task({key: 'assignment:2', title: 'Lab 2'})];
  const options = {query: 'Lab', selectedKey: 'assignment:2'};
  const s = setup(t, records, options);
  assert.equal(s.input.value, 'Lab');
  s.press('Enter');
  assert.deepEqual(s.choices, ['assignment:2']);
  const next = setup(t, records.slice(0, 1), options);
  next.press('Enter');
  assert.deepEqual(next.choices, ['assignment:1']);
});

test('focus stays inside the dialog and closing never triggers the parent Escape handler', t => {
  const s = setup(t, []);
  assert.match(s.dialog.textContent, /No tasks loaded/);
  s.root.addEventListener('keydown', () => assert.fail('shortcut escaped the dialog'));
  s.press('Tab', {shiftKey: true});
  assert.equal(s.root.activeElement.getAttribute('aria-label'), 'Close search');
  s.press('Tab');
  assert.equal(s.root.activeElement, s.input);
  s.press('Escape');
  s.press('K', {metaKey: true});
  s.press('k', {ctrlKey: true});
  s.dialog.click();
  assert.deepEqual(s.choices, ['close', 'close', 'close', 'close']);
});
