import {buildAvailability} from './availability.js';
import {blockMinutes} from './block-progress.js';
import {dateKey, startOfLocalDay, validInstant} from './dates.js';
import {intlLocale, translate} from './i18n.js';
import {resolvePlanTasks} from './plans.js';
import {selectTodayPlan} from './today.js';
import {ui} from './ui.js';

function scheduleWarning(entry, plan, timeZone, events) {
  const pending = entry.blocks.filter((block) => !block.loggedAt);
  if (!pending.length) return;
  for (const event of events) {
    const start = Date.parse(event.fixedStartAt);
    const end = Date.parse(event.fixedEndAt);
    if (
      event.invalidTime ||
      event.dataConflict ||
      !validInstant(event.fixedStartAt) ||
      !validInstant(event.fixedEndAt) ||
      end < start
    )
      return 'Check this saved plan before using its times.';
    if (
      end > start &&
      pending.some((block) => start < Date.parse(block.endAt) && end > Date.parse(block.startAt))
    ) {
      return {key: 'Study time overlaps {title}. Review the plan.', values: {title: event.title}};
    }
  }
  const {days, issues} = buildAvailability({
    range: {startDate: entry.day, endDate: entry.day},
    schedule: plan.schedule,
    timeZone,
    now: startOfLocalDay(entry.day, timeZone),
    fixedEvents: events,
    lockedSegments: entry.blocks.filter((block) => block.loggedAt)
  });
  if (issues.length) return 'Check this saved plan before using its times.';
  if (pending.reduce((sum, block) => sum + blockMinutes(block), 0) > days[0].budgetMinutes) {
    return 'Study time and events exceed the daily limit. Review the plan.';
  }
}

export function indexStudyDays({dates, state, items, preferredPlanId, timeZone, unverified}) {
  const days = new Map();
  const selected = new Map(dates.map((date) => [date, selectTodayPlan(state.plans ?? {}, date, preferredPlanId)]));
  const live = new Map(items.map((item) => [item.key, item]));
  for (const plan of new Set(selected.values())) {
    if (!plan?.segments.length || plan.timeZone !== timeZone) continue;
    const resolved = resolvePlanTasks(plan, {items, state, completed: state.completed});
    const review = Boolean(unverified || resolved.changes.length || resolved.unknownKeys.length);
    for (const block of plan.segments) {
      const item = live.get(block.itemKey);
      if (!item || (resolved.tasks[block.itemKey]?.completed && !block.loggedAt)) continue;
      const day = dateKey(block.startAt, timeZone);
      if (selected.get(day) !== plan) continue;
      if (!days.has(day)) days.set(day, {id: plan.id, name: plan.name, day, review, minutes: 0, blocks: []});
      const entry = days.get(day);
      entry.minutes += blockMinutes(block);
      entry.blocks.push({...block, title: item.title});
    }
  }
  const events = items.filter((item) => item.type === 'event');
  for (const entry of days.values()) {
    entry.warning = scheduleWarning(entry, selected.get(entry.day), timeZone, events);
    if (entry.warning) entry.review = true;
  }
  return days;
}

export function renderStudyDay({document, entry, timeZone, onStudyBlock}) {
  const {el, icon, contentButton} = ui(document);
  const clock = new Intl.DateTimeFormat(intlLocale(document), {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  });
  const section = el('section', 'month-study');
  const heading = el('h3', 'month-subtitle');
  heading.append(icon('clock'), el('span', '', 'Study blocks'));
  section.append(heading, el('p', 'hint', entry.name, true));
  if (entry.review)
    section.append(el('p', 'notice', entry.warning || 'Check this saved plan before using its times.'));
  const blocks = [...entry.blocks].sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));
  for (const block of blocks) {
    const open = contentButton(
      'calendar-block-' + block.id,
      () => onStudyBlock(entry.id, entry.day, block.id),
      'month-study-block'
    );
    const interval = clock.format(Date.parse(block.startAt)) + '–' + clock.format(Date.parse(block.endAt));
    const meta = block.loggedAt ? interval + ' · ' + translate(document, 'Recorded') : interval;
    const copy = el('div');
    copy.append(el('strong', '', block.title, true), el('span', '', meta, true));
    open.append(copy, icon('chevronRight'));
    section.append(open);
  }
  return section;
}
