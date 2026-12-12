import {blockMinutes} from './block-progress.js';
import {campusClock} from './campus.js';
import {addDays} from './dates.js';
import {resolveEstimate} from './estimates.js';
import {intlLocale, translate} from './i18n.js';
import {dailyAgenda} from './today.js';
import {formatMinutes, ui} from './ui.js';

const emptyStates = {
  unselected: ['Choose calendars', 'Choose the courses and events to include in your plan.'],
  refreshing: ['Checking your schedule', 'Waiting for current deadlines and events.'],
  unloaded: ['Today is outside the loaded dates', 'Load this month to see your study time.'],
  review: ['Check your schedule', 'Some dates or work blocks need review before we can suggest a time.'],
  empty: ['No upcoming assignments', 'There are no upcoming deadlines in your loaded calendars.']
};

export function renderToday({document, items, state, now, timeZone, loadedRange, plan, unverified, refreshing,
  session, noSelection, onSettings, onSelect, onOpen, onComplete, onUndo, onPlanner, onAdd, onTasks, onOverdue, onToday, onFocus}) {
  const {el, button, contentButton, icon} = ui(document);
  const {next, day, deadlines, overdue, events, blocks, capacity, pastBlock} = dailyAgenda({
    items, state, now, timeZone, loadedRange, plan, selectedKey: session.key, unverified, refreshing
  });
  const locale = intlLocale(document);
  const format = options => new Intl.DateTimeFormat(locale, {timeZone, ...options});
  const clock = format({hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
  const time = value => clock.format(new Date(value));
  const shortDate = format({month: 'short', day: 'numeric'});
  const dayOfWeek = format({weekday: 'short'});
  const monthName = format({month:'short'});
  const duration = minutes => translate(document, formatMinutes(minutes));
  const dateName = item => {
    if (item.endDay === day) return translate(document, 'Today').toLocaleLowerCase();
    if (item.endDay === addDays(day, 1)) return translate(document, 'Tomorrow').toLocaleLowerCase();
    return shortDate.format(new Date(item.dueAt));
  };

  const page = el('section', 'today-page');
  const heading = el('div', 'today-heading');
  const date = format({weekday: 'long', month: 'long', day: 'numeric'}).format(now);
  const localTime = time(now);
  const zone = el('span', 'account-clock');
  zone.append(icon('clock'), el('time', '', localTime, true), el('span', '', timeZone.replaceAll('_', ' '), true));
  heading.append(el('h2', '', date, true));
  if (overdue.length) heading.append(contentButton('View overdue homework', onOverdue, 'overdue-shortcut', `${overdue.length} overdue`));
  heading.append(zone);
  page.append(heading);

  const hero = el('section', 'study-next');
  const copy = el('div', 'next-copy');
  const actions = el('div', 'next-actions');
  const item = next.item;
  const previewing = next.kind === 'suggested';
  const planned = next.kind === 'scheduled';
  const scheduledLater = item && !planned && plan?.segments.some(segment => segment.itemKey === item.key && Date.parse(segment.startAt) > now);
  if (item) {
    const estimate = resolveEstimate(item,state).minutes;
    const slot = planned ? blockMinutes(next) : estimate;
    const split = planned && slot < estimate;
    const logged = plan?.segments.reduce((total,block) =>
      block.itemKey === item.key && block.loggedAt ? total + blockMinutes(block) : total,0) || 0;
    const when = el('div', 'next-time');
    if (previewing || planned) {
      when.append(icon(planned ? 'planner' : 'clock'), el('span', '', planned ? 'Saved block' : 'Suggested time'),
        el('strong', '', `${time(next.startAt)} – ${time(next.endAt)}`, true));
    } else if (logged >= estimate) when.append(icon('check'),el('span','','Study time recorded'));
    else when.append(el('span', '', scheduledLater ? 'Already in your plan' : 'No full slot today'));
    const title = el('h3', '', item.title, true);
    title.title = item.title;
    const meta = el('p', 'next-meta');
    if (split) meta.append(el('span','',{key:'{time} block',values:{time:duration(slot)}}));
    if (logged > 0) meta.append(el('span','',{key:'{time} recorded',values:{time:duration(logged)}}));
    if (split || logged > 0) meta.append(el('span','',{key:'{time} total',values:{time:duration(estimate)}}));
    else meta.append(el('span','',duration(estimate),true));
    meta.append(el('span', '', {key: 'Due {date} at {time}', values: {date: dateName(item), time: time(item.dueAt)}}));
    copy.append(when, title, meta);
    if (onFocus && (previewing || planned)) {
      const remaining = Math.max(1,Math.ceil((Date.parse(next.endAt)-now)/60000));
      const start = contentButton('Start focus', () => onFocus(item,Math.min(25,slot,remaining)), 'control next-primary', state.focus ? 'Return to focus' : 'Start focus');
      start.prepend(icon('play'));
      actions.append(start);
    }
    if (!planned && !previewing) actions.append(contentButton('Review plan', onPlanner, 'control next-primary', 'Open planner'));
    actions.append(button('View task', () => onOpen(item.key), 'control next-details'));
    const done = contentButton('Mark done locally', () => onComplete(item), 'control next-done', split || logged ? 'Mark task done' : 'Mark done');
    done.prepend(icon('check'));
    done.disabled = session.pending;
    done.title = translate(document, 'Only marks this task complete on this device.');
    actions.append(done);
  } else {
    const kind = !refreshing && noSelection ? 'unselected' : next.kind;
    const [title, message] = kind === 'review' && pastBlock ?
      ['Did you study this block?', {key:'{title} · {day} {start} – {end}',values:{
        title:pastBlock.title, day:shortDate.format(new Date(pastBlock.startAt)),start:time(pastBlock.startAt),end:time(pastBlock.endAt)
      }}] : emptyStates[kind];
    copy.append(el('h3', '', title), el('p', 'next-meta', message));
    if (kind === 'unselected') actions.append(button('Choose calendars', onSettings, 'control next-primary'));
    if (kind === 'review') actions.append(button('Review plan', onPlanner, 'control next-primary'));
    if (kind === 'unloaded') actions.append(button('Load today', onToday, 'control next-primary'));
    if (kind === 'empty') actions.append(button('View all tasks', onTasks, 'control next-primary'));
  }
  copy.append(actions);
  hero.append(campusClock(document, localTime), copy);
  page.append(hero);

  if (session.undo || session.message) {
    const feedback = el('div', 'today-feedback');
    feedback.setAttribute('role', 'status');
    if (session.message) feedback.append(el('span', 'notice', session.message));
    else feedback.append(el('span', '', {key: '{title} marked done on this device.', values: {title: session.undo.item.title}}));
    if (session.undo) {
      const undo = button('Undo completion', onUndo, 'text-button', 'Undo');
      undo.disabled = session.pending;
      feedback.append(undo);
    }
    page.append(feedback);
  }

  const columns = el('div', 'today-columns');
  const schedule = el('section', 'daily-schedule');
  const top = el('div', 'daily-section-head');
  top.append(el('h3', '', "Today's schedule"));
  if (previewing && onAdd) {
    const add = button('Add to plan', () => onAdd({
      planId:plan?.id, revision:plan?.revision, itemKey:item.key, startAt:next.startAt, endAt:next.endAt
    }), 'text-button');
    add.title = translate(document,'Lock this time in a draft. You can review it before saving.');
    add.prepend(icon('plus'));
    top.append(add);
  } else {
    const openPlan = button('Open planner', onPlanner, 'text-button', 'Planner');
    openPlan.append(icon('arrowRight'));
    top.append(openPlan);
  }
  schedule.append(top);
  const timeline = el('ol', 'time-track');
  const rows = [
    {kind: 'now', startAt: now},
    ...events.map(event => ({kind: 'event', item: event, startAt: event.fixedStartAt, endAt: event.fixedEndAt})),
    ...blocks.map(block => ({kind: 'scheduled', ...block}))
  ];
  if (previewing) rows.push(next);
  rows.sort((a,b) => new Date(a.startAt) - new Date(b.startAt));
  for (const row of rows) {
    const line = el('li', 'time-entry ' + row.kind);
    const stamp = el('time', '', time(row.startAt), true);
    stamp.dateTime = new Date(row.startAt).toISOString();
    line.append(stamp, el('i'));
    if (row.kind === 'now') line.append(el('span', '', 'Now'));
    else {
      const label = row.kind === 'event' ? 'Fixed event' : row.kind === 'scheduled' ? 'Saved block' : 'Suggested time';
      const title = contentButton('Show ' + row.item.key, () => onOpen(row.item.key), 'timeline-link', '');
      const endDay = shortDate.format(new Date(row.endAt));
      const until = endDay === shortDate.format(now) ? time(row.endAt) : endDay + ' ' + time(row.endAt);
      title.append(el('strong', '', row.item.title, true), el('small', '', {key: 'Until {time} · {kind}', values: {time: until, kind: translate(document, label)}}));
      line.append(title);
    }
    timeline.append(line);
  }
  schedule.append(timeline);
  if (rows.length === 1) schedule.append(el('p', 'hint', 'No upcoming blocks or events to show today.'));
  if (capacity) {
    const proposed = previewing ? resolveEstimate(item, state).minutes : 0;
    const budget = el('div', 'daily-budget');
    const remaining = capacity.free - proposed;
    const title = el('div', 'daily-section-head');
    title.append(el('strong', '', 'Study time left'), el('strong', '', duration(remaining), true));
    const meter = el('div', 'daily-meter');
    meter.setAttribute('aria-hidden', 'true');
    if (capacity.limit > 0) {
      const used = el('i'), suggestion = el('b');
      used.style.width = (capacity.limit - capacity.free) / capacity.limit * 100 + '%';
      suggestion.style.width = proposed / capacity.limit * 100 + '%';
      meter.append(used, suggestion);
    }
    const caption = el('p', 'hint');
    caption.append(el('span', '', {key: 'Daily limit {duration}', values: {duration: duration(capacity.limit)}}));
    if (proposed) caption.append(el('span', '', {key: 'Includes this {duration} suggestion', values: {duration: duration(proposed)}}));
    budget.append(title, meter, caption);
    schedule.append(budget);
  }

  const upcoming = el('section', 'deadline-list');
  const head = el('div', 'daily-section-head');
  head.append(el('h3', '', 'Upcoming deadlines'), button('View all tasks', onTasks, 'text-button', 'All tasks'));
  upcoming.append(head);
  if (!deadlines.length) upcoming.append(el('p', 'hint', 'No upcoming deadlines in the loaded dates.'));
  const shown = deadlines.slice(0, 6);
  for (const task of shown) {
    const due = new Date(task.dueAt);
    const entry = contentButton('Preview ' + task.key, () => item ? onSelect(task.key) : onOpen(task.key), 'deadline-row', '');
    if (item) entry.setAttribute('aria-pressed', String(item.key === task.key));
    const tile = el('time', 'date-tile');
    tile.dateTime = task.dueAt;
    const inMonth = task.endDay.slice(0,7) === day.slice(0,7);
    tile.append(el('small', '', (inMonth ? dayOfWeek : monthName).format(due), true), el('b', '', Number(task.endDay.slice(-2)), true));
    const text = el('span', 'deadline-title');
    const name = el('strong');
    name.append(el('span', 'visually-hidden', item ? 'Preview' : 'Open'), ' ', task.title);
    text.append(name, el('small', '', [task.contexts[0], time(due)].filter(Boolean).join(' · '), true));
    entry.title = [task.title,shortDate.format(due),time(due)].join(' · ');
    entry.append(tile, text, el('span', 'deadline-effort', duration(resolveEstimate(task, state).minutes), true));
    upcoming.append(entry);
  }
  columns.append(schedule, upcoming);
  page.append(columns);
  return page;
}
