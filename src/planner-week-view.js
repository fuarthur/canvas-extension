import {ui, formatMinutes} from './ui.js';
import {addDays, startOfLocalDay} from './dates.js';
import {intlLocale, setLabel, setText, translate} from './i18n.js';

export const HOUR_HEIGHT = 96;
export const weekStart = day => addDays(day, -new Date(day + 'T12:00:00Z').getUTCDay());
const two = number => String(number).padStart(2, '0');
const timeAt = minute => two(Math.floor(minute / 60)) + ':' + two(minute % 60);
const position = minute => minute / 60 * HOUR_HEIGHT + 'px';

function placeBlocks(blocks) {
  blocks.sort((a,b) => a.start-b.start || a.end-b.end);
  let cluster = [], lanes = [], edge = -1;
  const finish = () => {
    for (const block of cluster) block.columns = lanes.length;
    cluster = [];
    lanes = [];
    edge = -1;
  };
  for (const block of blocks) {
    if (block.start >= edge) finish();
    let lane = lanes.findIndex(end => end <= block.start);
    if (lane < 0) lane = lanes.length;
    const renderedEnd = Math.max(block.end, block.start + 15);
    block.column = lane;
    lanes[lane] = renderedEnd;
    edge = Math.max(edge, renderedEnd);
    cluster.push(block);
  }
  finish();
  return blocks;
}

function dayBlocks(day, {plan, segmentsByDay, events, tasks}, minuteOfDay) {
  const blocks = [];
  const startMs = Date.parse(startOfLocalDay(day, plan.timeZone));
  const endMs = Date.parse(startOfLocalDay(addDays(day,1), plan.timeZone));
  function add(task, segment) {
    if (!task) return;
    const startAt = segment?.startAt || task.fixedStartAt;
    const endAt = segment?.endAt || task.fixedEndAt;
    const first = Date.parse(startAt), last = Date.parse(endAt);
    if (!Number.isFinite(first) || !Number.isFinite(last) || last < startMs ||
        first >= endMs || (last === startMs && first < last)) return;
    const start = first <= startMs ? 0 : minuteOfDay(first);
    let end = last >= endMs ? 1440 : minuteOfDay(last);
    if (end <= start) {
      const elapsed = (Math.min(last,endMs) - Math.max(first,startMs)) / 60000;
      end = Math.min(1440,start + elapsed);
    }
    blocks.push({start, end, startAt, endAt, segment, task});
  }
  for (const segment of segmentsByDay.get(day) || []) add(tasks[segment.itemKey],segment);
  for (const event of events) add(event);
  return placeBlocks(blocks);
}

function addDropZone(lane, day, {document, onDrop}) {
  const {el} = ui(document);
  const marker = el('div','week-drop-marker');
  marker.hidden = true;
  lane.append(marker);
  const dropMinute = event => {
    const rect = lane.getBoundingClientRect();
    const slot = event.target.closest?.('[data-drop-time]');
    if (slot && (!rect.height || event.clientY === 0)) {
      const [h,m] = slot.dataset.dropTime.split(':').map(Number);
      return h * 60 + m;
    }
    return Math.max(0, Math.min(1425, Math.round((event.clientY - rect.top) / HOUR_HEIGHT * 4) * 15));
  };
  for (let minute = 0; minute < 1440; minute += 15) {
    const slot = el('div','week-drop-slot');
    slot.dataset.dropTime = timeAt(minute);
    slot.style.top = position(minute);
    lane.append(slot);
  }
  lane.addEventListener('dragover', event => {
    event.preventDefault();
    const minute = dropMinute(event);
    marker.hidden = false;
    marker.style.top = position(minute);
    marker.textContent = timeAt(minute);
  });
  lane.addEventListener('dragleave', event => {
    if (!lane.contains(event.relatedTarget)) marker.hidden = true;
  });
  lane.addEventListener('drop', event => {
    event.preventDefault();
    marker.hidden = true;
    onDrop(event,day,timeAt(dropMinute(event)));
  });
}

function blockActions({task, segment, startAt, endAt}, options) {
  const {document, onOpen, onRemove, onLock, onComplete, completionStates} = options;
  const {el, button,contentButton} = ui(document);
  const menu = el('details','week-block-actions');
  const summary = el('summary','','⋯',true);
  setLabel(summary, `Actions for ${task.title}`);
  summary.dataset.controlId = 'block-menu-' + segment.id;
  const duration = translate(document,formatMinutes((Date.parse(endAt)-Date.parse(startAt))/60000));
  const estimate = translate(document,formatMinutes(task.estimateMinutes));
  const actions = el('div','week-block-menu');
  actions.append(
    button(`Open ${task.title}`, () => onOpen(task.key),'task-title',task.title),
    el('p','hint',`${duration} / ${estimate}`,true),
    contentButton(`Remove block ${segment.id}`, () => onRemove(segment.id),'text-button','Remove'),
    contentButton(`Lock block ${segment.id}`, () => onLock(segment.id,!segment.locked),'text-button',segment.locked ? 'Unlock' : 'Lock')
  );
  const urgent = options.urgency?.(task);
  if (urgent?.tag) actions.append(urgent.tag);
  const status = completionStates?.get(task.key);
  if (!task.canvasCompleted && onComplete) {
    const label = (task.completed ? 'Reopen ' : 'Complete ') + task.title;
    const text = status?.saving ? 'Saving…' : task.completed ? 'Undo completion' : '✓ Complete';
    const complete = contentButton(label, () => onComplete(task.key,!task.completed),'text-button',text);
    complete.disabled = Boolean(status?.saving);
    actions.append(complete);
  }
  if (status?.error) {
    const error = el('p','notice plan-completion-error',status.error);
    error.setAttribute('role','alert');
    actions.append(error);
  }
  menu.append(summary,actions);
  return {menu, level:urgent?.level};
}

function renderBlock(block, day, options, clock) {
  const {document, onEdit, agenda} = options;
  const {el, button} = ui(document);
  const {start,end,startAt,endAt,segment,task,column,columns} = block;
  const row = el('div','week-block');
  row.classList.toggle('fixed-block', !segment);
  row.classList.toggle('completed', Boolean(task.completed));
  row.classList.toggle('locked', Boolean(segment?.locked));
  if (!agenda) {
    row.style.top = position(start);
    row.style.height = position(Math.max(15,end-start));
    row.style.left = `calc(${column/columns*100}% + 2px)`;
    row.style.width = `calc(${100/columns}% - 4px)`;
  }
  const span = `${clock.format(new Date(startAt))}–${clock.format(new Date(endAt))}`;
  row.title = task.title + '\n' + span + (segment?.locked ? ' · ' + translate(document,'Locked') : '');
  if (segment?.loggedAt) {
    row.classList.add('recorded-block');
    row.dataset.segmentId = segment.id;
    const open = ui(document).contentButton('recorded-' + segment.id,() => options.onOpen?.(task.key),'week-block-title');
    setText(open,task.title,true);
    open.prepend(ui(document).icon('check','ui-icon block-lock'));
    setLabel(open,{key:'Recorded study time for {title}, {time}',values:{title:task.title,time:span}});
    row.append(open,el('span','week-block-time',span + ' · ' + translate(document,'Recorded'),true));
    return row;
  }
  const label = segment ? `Edit block ${segment.id}` : `View event ${task.title}`;
  const edit = button(label, () => onEdit(task.key,day,segment?.id),'week-block-title','');
  setText(edit,task.title,true);
  if (segment) setLabel(edit, {key:'Edit block {id}',values:{id:task.title + ' · ' + span + (segment.locked ? ' · ' + translate(document,'Locked') : '')}});
  if (segment?.locked) edit.prepend(ui(document).icon('lock','ui-icon block-lock'));
  edit.title = row.title;
  const time = span + (segment ? '' : ' · ' + translate(document,'Fixed activity'));
  row.append(edit,el('span','week-block-time',time,true));
  if (segment) {
    row.dataset.segmentId = segment.id;
    row.draggable = !agenda && !segment.locked && !task.completed;
    row.addEventListener('dragstart', event => {
      if (!row.draggable) return event.preventDefault();
      event.dataTransfer?.setData('application/x-canvas-planner-segment',segment.id);
      if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
    });
    const {menu,level} = blockActions(block, options);
    if (level) row.classList.add('urgency-' + level);
    row.append(menu);
  } else row.dataset.fixedEvent = task.key;
  if (task.completed) {
    const badge = el('span','week-block-completed','✓',true);
    setLabel(badge,'Completed');
    badge.title = translate(document,'Completed');
    row.append(badge);
  }
  return row;
}

function weekToolbar({document, startDay, plan, today, onNavigate, agenda, onMode}) {
  const {el,button,icon} = ui(document);
  const toolbar = el('div','week-toolbar');
  const previous = button('Previous plan week', () => onNavigate(addDays(startDay,-7)), 'control icon-button','');
  previous.append(icon('chevronLeft'));
  previous.disabled = addDays(startDay,-1) < plan.range.startDate;
  const next = button('Next plan week', () => onNavigate(addDays(startDay,7)), 'control icon-button','');
  next.append(icon('chevronRight'));
  next.disabled = addDays(startDay,7) > plan.range.endDate;
  const modes = el('div','segmented-group week-modes');
  for (const [isList,label,text] of [[false,'Show week grid','Week'], [true,'Show agenda','Agenda']]) {
    const mode = button(label,() => onMode(isList),'control',text);
    mode.setAttribute('aria-pressed',Boolean(agenda) === isList);
    modes.append(mode);
  }
  toolbar.append(el('h3','','Your days'),modes,previous,ui(document).contentButton('Current plan week',() => onNavigate(today,true),'control','Today'),
    next,el('span','week-range',`${startDay} – ${addDays(startDay,6)}`));
  return toolbar;
}

export function renderPlannerWeek(options) {
  const {document, plan, startDay, today, points, dropNotice, agenda, segmentsByDay} = options;
  const {el, help} = ui(document);
  const panel = el('section','daily-plan');
  panel.append(weekToolbar(options));
  if (dropNotice) {
    const line = el('p','notice week-drop-notice',dropNotice);
    line.setAttribute('role','alert');
    panel.append(line);
  }
  const date = new Intl.DateTimeFormat(intlLocale(document),{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'});
  const clock = new Intl.DateTimeFormat('en-GB',{timeZone:plan.timeZone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const minuteOfDay = instant => {
    const [hours,minutes] = clock.format(instant).split(':').map(Number);
    return hours*60 + minutes;
  };
  const grid = el('div',agenda ? 'week-agenda' : 'week-grid');
  const days = Array.from({length:7}, (_,i) => addDays(startDay,i));
  const active = day => day >= plan.range.startDate && day <= plan.range.endDate;
  const included = day => active(day) || segmentsByDay.has(day);
  const headers = new Map();
  for (const day of days) {
    const header = el('div','week-day-header');
    header.classList.toggle('is-today',day === today);
    header.classList.toggle('outside-plan',!active(day));
    header.hidden = !included(day);
    const point = points.get(day);
    const summary = point ? {key:'{count} tasks · {duration}', values:{count:point.tasks, duration:translate(document,formatMinutes(point.minutes))}} : 'Outside plan range';
    header.append(el('strong','',date.format(new Date(day+'T12:00:00Z')),true),el('span','hint',summary));
    headers.set(day,header);
  }
  if (agenda) panel.append(grid);
  else {
    const scroll = el('div','week-scroll');
    scroll.tabIndex = 0;
    setLabel(scroll,'Weekly plan timeline');
    const axis = el('div','week-time-axis');
    for (let hour=0; hour<24; hour++) {
      const label = el('div','week-hour',two(hour)+':00',true);
      label.dataset.hour = hour;
      axis.append(label);
    }
    grid.style.setProperty('--visible-days',days.filter(included).length);
    grid.append(el('div','week-corner','Time'),...headers.values(),axis);
    scroll.append(grid);
    const guidance = help('Drag tasks into a time slot. Drag existing blocks to move them. Click a block to edit.');
    guidance.classList.add('week-instructions');
    panel.append(scroll,guidance);
  }
  for (const day of days) {
    if (agenda && !included(day)) continue;
    const lane = el('div','week-day-lane');
    lane.classList.toggle('is-today', day === today);
    lane.classList.toggle('outside-plan', !active(day));
    lane.dataset.planDay = day;
    lane.hidden = !included(day);
    if (agenda) lane.append(headers.get(day));
    else if (active(day)) addDropZone(lane, day, options);
    const blocks = dayBlocks(day, options, minuteOfDay);
    for (const block of blocks) lane.append(renderBlock(block,day,options,clock));
    if (agenda && !blocks.length) lane.append(el('p','hint','No blocks scheduled.'));
    grid.append(lane);
  }
  return panel;
}
