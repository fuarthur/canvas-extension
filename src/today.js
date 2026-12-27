import {buildAvailability} from './availability.js';
import {occupiesTime} from './block-progress.js';
import {addDays, dateKey, validDay, validInstant} from './dates.js';
import {resolveEstimate} from './estimates.js';
import {taskBounds, validatePlan} from './plan-validation.js';
import {scheduleBufferMinutes} from './planning-settings.js';
import {createPlan, resolvePlanTasks, snapshotTask, updatePlan} from './plans.js';
import {isTaskComplete, taskList} from './tasks.js';

function firstFit(tasks, allocated, available, state, today) {
  for (const item of tasks) {
    if (allocated.has(item.key)) continue;
    const {minutes} = resolveEstimate(item, state);
    if (minutes > available.budgetMinutes) continue;
    const bounds = taskBounds(item, today, today.now);
    for (const interval of available.intervals) {
      const start = Math.max(bounds.start, Date.parse(interval.startAt));
      const end = start + minutes * 60000;
      if (end <= Math.min(bounds.end, Date.parse(interval.endAt))) {
        return {kind: 'suggested', item, startAt: new Date(start).toISOString(), endAt: new Date(end).toISOString()};
      }
    }
  }
  return tasks.length ? {kind: 'no-slot', item: tasks[0]} : {kind: 'empty'};
}

export function dailyAgenda({items, state, now, timeZone, loadedRange, plan, selectedKey, unverified, refreshing = false}) {
  const day = dateKey(now, timeZone);
  const live = new Map(items.map(item => [item.key, item]));
  const assignments = taskList(items, state, {type: 'assignment'}, {now, timeZone});
  const deadlines = assignments.filter(item => Date.parse(item.dueAt) >= now);
  const overdue = assignments.filter(item => Date.parse(item.dueAt) < now);
  const fixedEvents = [...live.values()].filter(item => item.type === 'event');
  const events = fixedEvents.filter(event => !isTaskComplete(event, state) && !event.invalidTime &&
    !event.dataConflict && Date.parse(event.fixedEndAt) > now && dateKey(event.fixedStartAt, timeZone) <= day)
    .sort((a, b) => Date.parse(a.fixedStartAt) - Date.parse(b.fixedStartAt));
  const agenda = {day, deadlines, overdue, events};
  const withhold = kind => ({...agenda, next: {kind}, blocks: [], capacity: null});
  if (refreshing) return withhold('refreshing');
  if (unverified) return withhold('review');
  if (!loadedRange || day < loadedRange.startDate || day > loadedRange.endDate) return withhold('unloaded');
  if (fixedEvents.some(item => item.invalidTime || item.dataConflict || !validInstant(item.fixedStartAt) ||
      !validInstant(item.fixedEndAt) || Date.parse(item.fixedStartAt) > Date.parse(item.fixedEndAt)) ||
      assignments.some(item => item.dataConflict || !validInstant(item.dueAt) ||
        (item.unlockAt && (!validInstant(item.unlockAt) || Date.parse(item.unlockAt) > Date.parse(item.dueAt))) ||
        (item.manualStartDay && (!validDay(item.manualStartDay) || item.manualStartDay > item.endDay)))) {
    return withhold('review');
  }

  const active = plan && plan.range.startDate <= day && day <= plan.range.endDate ? plan : null;
  const schedule = active?.schedule ?? state.settings.schedule;
  let occupied = [];
  if (active) {
    const facts = {items, state, completed: state.completed, loadedRange};
    const resolved = resolvePlanTasks(active, facts);
    if (active.timeZone !== timeZone || resolved.changes.length || resolved.unknownKeys.length) return withhold('review');
    occupied = active.segments.filter(segment => occupiesTime(segment, resolved.tasks));
    const running = occupied.find(s => !s.loggedAt && Date.parse(s.startAt) <= now && Date.parse(s.endAt) > now);
    const validationStart = running?.startAt ?? now.toISOString();
    const check = validatePlan(active, {...facts, now: validationStart});
    if (check.issues.some(issue => issue.code !== 'OVERDUE')) {
      const missed = check.issues.find(issue => issue.code === 'MISSED');
      const past = missed && occupied.find(block => block.id === missed.segmentId && Date.parse(block.endAt) <= now);
      if (!past) return withhold('review');
      return {...withhold('review'),pastBlock:{...past,title:live.get(past.itemKey).title}};
    }
  }

  const today = {range: {startDate: day, endDate: day}, now: now.toISOString(), timeZone};
  const availability = buildAvailability({...today, schedule, fixedEvents, lockedSegments: occupied,
    bufferMinutes: scheduleBufferMinutes(schedule)});
  if (availability.issues.length) return withhold('review');
  const [available] = availability.days;
  const config = schedule.exceptions[day] ?? schedule.weekdays[new Date(day).getUTCDay()];
  const capacity = {limit: config.maxMinutes, free: available.budgetMinutes};
  const blocks = occupied.filter(segment => !segment.loggedAt && dateKey(segment.startAt, timeZone) === day && Date.parse(segment.endAt) > now)
    .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt))
    .map(({id, itemKey, startAt, endAt}) => ({id, item: live.get(itemKey), startAt, endAt}));

  const selected = deadlines.find(item => item.key === selectedKey);
  const saved = selected ? blocks.find(block => block.item.key === selected.key) : blocks[0];
  const next = saved ? {kind: 'scheduled', item: saved.item, startAt: saved.startAt, endAt: saved.endAt}
    : firstFit(selected ? [selected] : deadlines, new Set(occupied.map(s => s.itemKey)), available, state, today);
  return {...agenda, blocks, capacity, next};
}

export function selectTodayPlan(plans, day, preferredId) {
  const covers = plan => plan && plan.range.startDate <= day && day <= plan.range.endDate;
  if (covers(plans[preferredId])) return plans[preferredId];
  let latest = null;
  for (const plan of Object.values(plans)) {
    if (covers(plan) && (!latest || Date.parse(plan.updatedAt) > Date.parse(latest.updatedAt))) latest = plan;
  }
  return latest;
}

export function draftSuggestedTime(basis, proposal, ids) {
  const {state, items, timeZone, loadedRange, now, plan} = basis;
  if (plan?.id !== proposal.planId || plan?.revision !== proposal.revision) return null;
  const {day,next} = dailyAgenda({...basis,selectedKey:proposal.itemKey});
  if (next.kind !== 'suggested' || next.item.key !== proposal.itemKey ||
      next.startAt !== proposal.startAt || next.endAt !== proposal.endAt) return null;
  const horizon = addDays(day,state.settings.schedule.horizonDays - 1);
  let draft = plan || createPlan({
    id:ids.planId, name:ids.name, items, state, now, timeZone, startDate:day,
    endDate:horizon < loadedRange.endDate ? horizon : loadedRange.endDate
  });
  if (!draft.tasks[next.item.key]) {
    draft = updatePlan(draft,{type:'addTask',task:snapshotTask(next.item,state)});
  }
  const segment = {
    id:ids.blockId, itemKey:next.item.key, startAt:next.startAt, endAt:next.endAt,
    order:draft.segments.length, locked:true
  };
  return updatePlan(draft,{type:'addSegment',segment});
}
