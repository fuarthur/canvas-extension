import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {renderLineChart} from '../src/chart-view.js';
import {setLanguage} from '../src/i18n.js';

const days = ['2026-11-30', '2026-12-01', '2026-12-02'];
const series = [{name: 'Deadlines', points: days.map((day, tasks) => ({day, tasks}))}];

function mount(t, options = {}, language = 'en') {
  const {window} = new JSDOM('');
  t.after(() => window.close());
  const {document} = window;
  setLanguage(document, language);
  const chart = renderLineChart({document, series, ...options});
  document.body.append(chart);
  const slider = chart.querySelector('[role="slider"]');
  const key = key => slider.dispatchEvent(new window.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true}));
  const dot = day => chart.querySelector(`circle[data-chart-day="${day}"]`);
  return {window, chart, slider, key, dot};
}

test('one keyboard stop explores dates without selecting until Enter or Space', t => {
  const opened = [];
  const {chart, slider, key} = mount(t, {selectedDay: days[1], onSelectDay: day => opened.push(day)});
  assert.deepEqual([...chart.querySelectorAll('[tabindex="0"]')], [slider]);
  slider.focus();
  assert.match(slider.getAttribute('aria-valuetext'), /2026-12-01.*1 task/);
  key('ArrowRight');
  key('ArrowRight');
  assert.match(slider.getAttribute('aria-valuetext'), /2026-12-02.*2 tasks/);
  assert.deepEqual(opened, []);
  assert.equal(key('Enter'), false);
  key('Home');
  key('ArrowLeft');
  assert.equal(key(' '), false);
  key('End');
  key('ArrowDown');
  assert.match(slider.getAttribute('aria-valuetext'), /2026-12-01/);
  key('ArrowUp');
  assert.equal(key('Tab'), true);
  assert.equal(chart.ownerDocument.activeElement, slider);
  assert.deepEqual(opened, [days[2], days[0]]);
});

test('hover previews a date, then restores the date picked in the plot or table', t => {
  const opened = [];
  const {window, chart, slider, dot} = mount(t, {onSelectDay: day => opened.push(day)});
  const legend = chart.querySelector('.chart-legend');
  dot(days[1]).dispatchEvent(new window.MouseEvent('click'));
  dot(days[2]).dispatchEvent(new window.MouseEvent('pointerover', {bubbles:true}));
  assert.match(legend.textContent, /2026-12-02.*2 tasks/);
  slider.dispatchEvent(new window.MouseEvent('pointerleave'));
  assert.match(legend.textContent, /2026-12-01.*1 task/);
  chart.querySelector('table button').click();
  assert.match(legend.textContent, /2026-11-30.*0 tasks/);
  assert.deepEqual(opened, [days[1], days[0]]);
});

test('comparison charts expose literal names and gaps in Chinese with no fake buttons', t => {
  const {chart, slider, key} = mount(t, {metric: 'minutes', series: [
    {name: 'Settings', points: [{day: days[2], minutes: 95}, {day: days[0], minutes: 0}]},
    {name: '<b>Today</b>', points: [{day: days[1], minutes: 10}]}
  ]}, 'zh-CN');
  assert.equal(chart.querySelector('button, [role="button"], b'), null);
  assert.equal(key('Enter'), true);
  assert.equal(key(' '), true);
  assert.equal(slider.getAttribute('aria-label'), '每日预计小时数');
  key('ArrowRight');
  assert.match(slider.getAttribute('aria-valuetext'), /2026-12-01.*Settings.*无数据.*<b>Today<\/b>.*10 分钟/);
  assert.match(chart.querySelector('.chart-legend').textContent, /Settings.*无数据.*<b>Today<\/b>.*10 分钟/);
  assert.deepEqual([...chart.querySelectorAll('table tr')].map(row => [...row.cells].map(cell => cell.textContent)), [
    ['日期', 'Settings', '<b>Today</b>'],
    [days[0], '0 分钟', '无数据'],
    [days[1], '无数据', '10 分钟'],
    [days[2], '1小时 35分钟', '无数据']
  ]);
});

test('empty series have no blank data table, and a single point stays readable', t => {
  for (const empty of [[], [{name:'Draft', points:[]}]]) {
    const {chart} = mount(t, {series: empty});
    assert.match(chart.textContent, /No data/);
    assert.equal(chart.querySelector('table, [tabindex], button'), null);
  }
  const {chart} = mount(t, {series: [{name:'Draft', points:[{day:days[0], tasks:1}]}]});
  assert.match(chart.querySelector('.chart-legend').textContent, /2026-11-30.*1 task/);
  assert.equal(chart.querySelector('button, [role="button"]'), null);
  assert.doesNotMatch(chart.querySelector('svg').outerHTML, /NaN|Infinity/);
});

test('a one-day plan opens through a named date button and has no empty slider', t => {
  const opened = [];
  const {chart, slider} = mount(t, {
    series: [{name: 'Plan', points: [{day: days[1], tasks: 0}]}],
    onSelectDay: day => opened.push(day)
  });
  assert.equal(slider, null);
  const open = chart.querySelector('.chart-legend button');
  assert.equal(open.getAttribute('aria-label'), 'View 2026-12-01');
  open.click();
  assert.deepEqual(opened, [days[1]]);
});

test('dates with unknown values stay visible but never offer to open an empty record', t => {
  const opened = [];
  const {chart, key, slider} = mount(t, {
    series: [{name: 'Plan', points: [{day: days[0], tasks: 0}, {day: days[1], tasks: null}]}],
    onSelectDay: day => opened.push(day)
  });
  key('Enter');
  key('End');
  assert.match(slider.getAttribute('aria-valuetext'), /2026-12-01.*No data/);
  key('Enter');
  assert.deepEqual(opened, [days[0]]);
  assert.equal(chart.querySelectorAll('table button').length, 1);
});
