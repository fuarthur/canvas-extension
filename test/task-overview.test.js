import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {taskOverview,taskList} from '../src/tasks.js';
import {createTasksController} from '../src/tasks-view.js';
import {task,planningState} from './helpers/planning.js';

const facts = {now: new Date('2026-10-01T14:00:00Z'), timeZone:'America/Chicago'};
const state = planningState();
const assignment = (id, day, patch = {}) => task({
  key:'assignment:'+id,title:'Reading '+id, endDay:day, dueAt:day+'T16:00:00-05:00', ...patch
});

test('preset totals include the current course, query and history and exactly match the next click', () => {
  const today = assignment(1,'2026-10-01');
  const items = [today, today, assignment(2,'2026-10-02'), assignment(3,'2026-10-10'),
    assignment(4,'2026-10-04',{completed:true}),assignment(5,'2026-10-01',{title:'Lab'}),
    assignment(6,'2026-09-30'),assignment(7,'2026-04-30'),assignment(8,'2026-10-01',{contextCodes:['course_9']})];
  const prefs = {course:'course_456', query:'reading'};
  const result = taskOverview(items,state,prefs,facts);
  assert.deepEqual(result.counts,{all:4,overdue:1,today:1,week:2,completed:1});
  assert.equal(result.history,1);
  assert.equal(result.rows.length,4);
  for (const [preset, count] of Object.entries(result.counts)) {
    const status = preset==='completed' ? 'completed' : 'remaining';
    assert.equal(taskList(items,state,{...prefs,preset,status},facts).length,count);
  }
});

test('large lists render in batches, keep all selected results and search the full date range', async t => {
  const dom = new JSDOM('<main/>');
  const {document} = dom.window;
  const items = Array.from({length:371},(_,i) => assignment(String(i).padStart(3,'0'),'2026-10-04'));
  const controller = createTasksController({document,state,items,...facts,contexts:[]});
  const root = controller.render();
  document.querySelector('main').append(root);
  t.after(() => { controller.destroy(); dom.window.close(); });
  const control = id => root.querySelector('[data-control-id="'+id+'"]');
  const visible = () => root.querySelectorAll('[data-task-row]').length;
  assert.ok(visible() > 0 && visible() < 371);
  const before = visible();
  control('Select all filtered tasks').click();
  assert.match(root.querySelector('[data-selection-count]').textContent,/371/);
  control('Show more tasks').click();
  assert.ok(visible() > before);
  assert.equal(root.querySelectorAll('[data-task-select]:checked').length,visible());
  const query = control('Search all tasks');
  query.value = 'Reading 370';
  query.dispatchEvent(new dom.window.Event('input'));
  assert.equal(visible(),1);
  assert.match(root.textContent,/Reading 370/);
  assert.equal(control('Show more tasks'),null);
  assert.equal(root.querySelector('[data-selection-count]'),null);
});
