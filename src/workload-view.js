import {intlLocale,setLabel,setText,translate} from './i18n.js';
import {workloadSummary} from './workload.js';
import {renderLineChart} from './chart-view.js';
import {resolveEstimate} from './estimates.js';
import {ui,formatMinutes,courseColor} from './ui.js';

export function renderDayList({document,day,items,state,timeZone,onOpenItem,onComplete}){
  const {el,button,icon}=ui(document);
  const panel=el('section','day-list');
  const date = new Intl.DateTimeFormat(intlLocale(document), {weekday:'long', month:'short', day:'numeric'});
  const clock = new Intl.DateTimeFormat(intlLocale(document), {timeZone, hour:'2-digit', minute:'2-digit', hourCycle:'h23'});
  setLabel(panel,`Tasks for ${day}`);
  panel.append(el('h2','',date.format(new Date(day+'T12:00:00')),true));
  if(!items.length)panel.append(el('p','hint','No remaining tasks on this date.'));
  const timestamp = item => Date.parse(item.dueAt || item.startAt);
  for(const item of [...items].sort((a,b) => timestamp(a)-timestamp(b))){
    const row=el('div','task-row');
    const copy=el('div','day-tasks');
    const open=button(`Open ${item.title}`,()=>onOpenItem?.(item.key),'task-title',item.title);
    open.dataset.controlId='day-open-'+item.key;
    const instant=timestamp(item);
    const time=Number.isFinite(instant) ? clock.format(instant) : '';
    const duration=translate(document,formatMinutes(resolveEstimate(item,state).minutes));
    copy.append(open,el('span','hint',[time, duration, item.contexts?.join(' · ')].filter(Boolean).join(' · '),true));
    row.append(copy);
    if(onComplete&&!item.canvasCompleted){
      const complete=button(`Complete ${item.title}`,()=>onComplete(item.key,true),'control day-complete','');
      complete.dataset.controlId='day-complete-'+item.key;
      complete.title=translate(document,'Mark done locally');
      complete.append(icon('check'));
      row.append(complete);
    }
    panel.append(row);
  }
  return panel;
}

export function renderWorkloadView({document,items,state,range,now,timeZone,selection={},onOpenItem,onComplete}) {
  const {el,button,contentButton,help} = ui(document);
  const panel = el('section','workload-view');
  const base = workloadSummary(items,state,{now,timeZone,range});
  const byKey = new Map(items.map(item => [item.key,item]));
  const courses = new Map();
  const count = n => n === 1 ? '1 task' : n + ' tasks';
  const amounts = (value,metric) => metric === 'minutes' ? formatMinutes(value) : count(value);
  const primary = item => item.contextCodes?.[0] || item.contexts?.[0] || 'personal';
  for (const point of base.series) {
    for (const key of point.itemKeys) {
      const item = byKey.get(key);
      const id = primary(item);
      if (!courses.has(id)) courses.set(id,{id,name:item.contexts?.[0] || translate(document,'Personal'),minutes:0,tasks:0});
      const course = courses.get(id);
      course.minutes += resolveEstimate(item,state).minutes;
      course.tasks++;
    }
  }
  if (!courses.has(selection.course)) selection.course = null;
  selection.metric ??= 'tasks';
  const header = el('div','workload-header');
  const tools = el('div','view-tools segmented-group');
  for (const [key,action,text] of [['tasks','Show task count','Task count'],['minutes','Show estimated hours','Estimated hours']]) {
    const choice = button(action,() => {selection.metric=key; draw();},'control',text);
    choice.dataset.metric = key;
    tools.append(choice);
  }
  header.append(el('h2','','Deadline workload'),tools);
  const cards = el('div','summary-cards');
  const meta = el('div','workload-meta-row');
  const peakLabel = el('p','hint');
  meta.append(peakLabel,help('Assignments count on their deadline; calendar events count on their start date. Completed items are excluded.',
    'Shared tasks count once under their first calendar.'));
  const layout = el('div','workload-layout');
  const chart = el('div','workload-chart');
  const breakdown = el('section','course-load');
  const courseHeader = el('div','course-header');
  const clear = button('Clear workload filter',() => chooseCourse(null),'text-button','Show all');
  courseHeader.append(el('h3','','By course'),clear);
  const courseList = el('div','course-list');
  breakdown.append(courseHeader,courseList);
  const dayPanel = el('div','workload-tasks');
  layout.append(chart,breakdown,dayPanel);
  panel.append(header,cards,meta,layout);

  function chooseCourse(id) {
    selection.course = selection.course === id ? null : id;
    selection.day = null;
    draw();
    const selected = [...courseList.children].find(node => node.dataset.courseLoad === id);
    (selected || courseList.firstElementChild)?.focus({preventScroll:true});
  }
  function drawCourses() {
    const {metric,course} = selection;
    const total = metric === 'tasks' ? base.totalTasks : base.totalMinutes;
    clear.hidden = !course;
    courseList.replaceChildren();
    for (const group of [...courses.values()].sort((a,b) => b[metric]-a[metric] || a.name.localeCompare(b.name))) {
      const amount = amounts(group[metric],metric);
      const row = contentButton('Load '+group.id,() => chooseCourse(group.id),'course-row','');
      row.dataset.courseLoad = group.id;
      row.dataset.controlId = 'course-load-' + group.id;
      row.setAttribute('aria-pressed',group.id===course);
      row.title = translate(document,{key:'Filter by {name}, {amount}',values:{name:group.name,amount:translate(document,amount)}});
      const bar = el('span','course-track');
      bar.setAttribute('aria-hidden','true');
      const fill = el('i');
      fill.style.width = (total ? group[metric]/total*100 : 0) + '%';
      fill.style.backgroundColor = courseColor(group.id);
      bar.append(fill);
      row.append(el('span','',group.name,true),el('strong','',amount),bar);
      courseList.append(row);
    }
    if (!courses.size) courseList.append(el('p','hint','No remaining tasks this month.'));
  }
  function draw() {
    const {metric,course} = selection;
    const source = course ? items.filter(item => primary(item)===course) : items;
    const summary = course ? workloadSummary(source,state,{now,timeZone,range}) : base;
    const peak = summary.series.reduce((best,p) => p[metric] > (best?.[metric] || 0) ? p : best,null);
    const explicit = summary.series.find(p => p.day === selection.day);
    const selected = explicit || peak;
    const overdue = summary.overdue.filter(item => item.endDay >= range.startDate && item.endDay <= range.endDate);
    setText(peakLabel,peak ? `Peak day · ${peak.day}` : 'Peak day · No remaining tasks this month.');
    cards.replaceChildren();
    const busyDays = summary.series.filter(point => point.tasks).length;
    const stats = [['Remaining',count(summary.totalTasks)],['Estimated work',formatMinutes(summary.totalMinutes)],
      ['Days with work',String(busyDays)],['Overdue',count(overdue.length)]];
    for (const [title,value] of stats) {
      const card = el('div','summary-card');
      card.append(el('span','hint',title),el('strong','',value));
      if (title === 'Overdue' && overdue.length) card.classList.add('has-overdue');
      cards.append(card);
    }
    for (const node of tools.children) node.setAttribute('aria-pressed',node.dataset.metric === metric);
    const showDay = point => {
      if (!point) return dayPanel.replaceChildren();
      dayPanel.replaceChildren(renderDayList({document,timeZone,day:point.day,
        items:point.itemKeys.map(key => byKey.get(key)),state,onOpenItem,onComplete}));
    };
    chart.replaceChildren(renderLineChart({
      document,metric,selectedDay:selected?.day,
      series:[{id:'deadline',name:courses.get(course)?.name || 'Deadline workload',localizeName:!course,
        color:course ? courseColor(course) : 'var(--cp-chart-1)',points:summary.series}],
      onSelectDay(day) {
        selection.day = day;
        showDay(summary.series.find(p => p.day===day));
      }
    }));
    drawCourses();
    showDay(selected);
  }
  draw();
  return panel;
}
