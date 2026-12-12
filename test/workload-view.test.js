import test from 'node:test';import assert from 'node:assert/strict';import {JSDOM} from 'jsdom';
import {renderLineChart} from '../src/chart-view.js';import {renderWorkloadView} from '../src/workload-view.js';import {task,planningState} from './helpers/planning.js';
test('workload switches metrics and selecting a date exposes real tasks',()=>{
 const dom=new JSDOM('');const root=renderWorkloadView({document:dom.window.document,items:[task({title:'<b>Essay</b>'})],state:planningState(),range:{startDate:'2026-10-01',endDate:'2026-10-03'},now:'2026-10-01T12:00:00Z',timeZone:'America/Chicago',onOpenItem:()=>{},onComplete:()=>{}});
 assert.match(root.textContent,/1 task/);root.querySelector('[aria-label="Show estimated hours"]').click();assert.match(root.querySelector('svg').getAttribute('aria-label'),/hours/);
 root.querySelector('[data-chart-day="2026-10-03"]').dispatchEvent(new dom.window.MouseEvent('click'));assert.match(root.textContent,/<b>Essay<\/b>/);assert.equal(root.querySelector('b'),null);
});
test('zero charts and missing range data stay finite and expose equivalent date tables',()=>{
 const dom=new JSDOM('');const chart=renderLineChart({document:dom.window.document,series:[{id:'a',name:'A',color:'#00f',points:[{day:'2026-10-01',tasks:0,minutes:0,itemKeys:[]},{day:'2026-10-02',tasks:null,minutes:null,itemKeys:[]}]}],metric:'tasks'});
 assert.doesNotMatch(chart.querySelector('svg').outerHTML,/NaN|Infinity/);assert.match(chart.querySelector('table').textContent,/No data/);assert.match(chart.textContent,/2026-10-01/);
});

test('task grids use actual integer values and workload identifies the peak day',()=>{
 const dom=new JSDOM('');const chart=renderLineChart({document:dom.window.document,series:[{name:'A',points:[{day:'2026-10-01',tasks:1,minutes:60}]}]});assert.deepEqual([...chart.querySelectorAll('svg text[text-anchor="end"]')].map(n=>n.textContent),['0','1']);
 const view=renderWorkloadView({document:dom.window.document,items:[task()],state:planningState(),range:{startDate:'2026-10-01',endDate:'2026-10-03'},now:'2026-10-01T12:00:00Z',timeZone:'America/Chicago'});assert.match(view.textContent,/Peak day.*2026-10-03/);
});

test('the workload peak follows the selected metric and keeps the first day for ties',()=>{
 const dom=new JSDOM('');
 try{
  const items=[task({endDay:'2026-10-01'}),task({key:'assignment:2',endDay:'2026-10-02'}),task({key:'assignment:3',endDay:'2026-10-02'}),task({key:'assignment:4',endDay:'2026-10-03'})];
  const state=planningState({estimates:{'assignment:1':240,'assignment:2':10,'assignment:3':10,'assignment:4':240}});
  const root=renderWorkloadView({document:dom.window.document,items,state,range:{startDate:'2026-10-01',endDate:'2026-10-03'},now:'2026-10-01T12:00:00Z',timeZone:'America/Chicago'});
  assert.match(root.textContent,/Peak day · 2026-10-02/);
  root.querySelector('[aria-label="Show estimated hours"]').click();
  assert.match(root.textContent,/Peak day · 2026-10-01/);
  root.querySelector('[aria-label="Show task count"]').click();
  assert.match(root.textContent,/Peak day · 2026-10-02/);
 }finally{dom.window.close();}
});

test('a peak day is shown by default, course filters count a shared item once, an explicit selection sticks', () => {
  const dom = new JSDOM('');
  try {
    const items = [
      task({title:'Shared reading', contextCodes:['course_3','course_4'], contexts:['History','English'], endDay:'2026-10-02'}),
      task({key:'assignment:2',title:'Essay',contexts:['English'],contextCodes:['course_4'],endDay:'2026-10-02'}),
      task({key:'assignment:3',title:'Oral exam',contexts:['English'],contextCodes:['course_4'],endDay:'2026-10-03'})
    ];
    const state = planningState({estimates:{'assignment:1':15,'assignment:2':10,'assignment:3':120}});
    const root = renderWorkloadView({document:dom.window.document,items:[...items,items[0]],state,range:{startDate:'2026-10-01',endDate:'2026-10-03'},now:new Date('2026-10-01T12:00:00Z'),timeZone:'America/Chicago'});
    assert.match(root.querySelector('.day-list').textContent,/Shared reading/);
    assert.match(root.querySelector('.day-list').textContent,/Essay/);
    assert.equal(root.querySelectorAll('[data-course-load]').length,2);
    assert.match(root.querySelector('[data-course-load="course_3"]').textContent,/1 task/);
    assert.match(root.querySelector('[data-course-load="course_4"]').textContent,/2 tasks/);
    root.querySelector('[aria-label="Show estimated hours"]').click();
    assert.match(root.querySelector('.day-list').textContent,/Oral exam/);
    root.querySelector('[data-course-load="course_3"]').click();
    assert.match(root.querySelector('.day-list').textContent,/Shared reading/);
    assert.doesNotMatch(root.querySelector('.day-list').textContent,/Essay/);
    assert.match(root.querySelector('.summary-cards').textContent,/15 min/);
    root.querySelector('[data-control-id="Clear workload filter"]').click();
    root.querySelector('[data-chart-day="2026-10-01"]').dispatchEvent(new dom.window.MouseEvent('click'));
    root.querySelector('[aria-label="Show task count"]').click();
    assert.match(root.querySelector('.day-list').textContent,/No remaining tasks/);
  } finally { dom.window.close(); }
});
