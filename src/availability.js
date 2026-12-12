import {addDays, daysBetween, startOfLocalDay, zonedDateTime} from './dates.js';
import {validateSchedule} from './planning-settings.js';

const minute = 60000;
const minutesIn = (intervals) => intervals.reduce((sum, part) => sum + (part.end - part.start) / minute, 0);

export function unionIntervals(intervals) {
  const sorted = intervals
    .filter(({start, end}) => Number.isFinite(start) && Number.isFinite(end) && end > start)
    .sort((a, b) => a.start - b.start);
  const result = [];
  for (const interval of sorted) {
    const last = result.at(-1);
    if (last && interval.start <= last.end) last.end = Math.max(last.end, interval.end);
    else result.push({...interval});
  }
  return result;
}

export function subtractIntervals(window, blocked) {
  const result = [];
  let cursor = window.start;
  for (const part of unionIntervals(blocked)) {
    if (part.end <= cursor || part.start >= window.end) continue;
    if (part.start > cursor) result.push({start: cursor, end: Math.min(part.start, window.end)});
    cursor = Math.max(cursor, part.end);
  }
  if (cursor < window.end) result.push({start: cursor, end: window.end});
  return result;
}

export const bufferedInterval = (segment, bufferMinutes) => ({
  start: Date.parse(segment.startAt) - bufferMinutes * minute,
  end: Date.parse(segment.endAt) + bufferMinutes * minute
});

function clip(intervals, left, right) {
  return intervals
    .filter(({start, end}) => start < right && end > left)
    .map(({start, end}) => ({start: Math.max(left, start), end: Math.min(right, end)}));
}

export function buildAvailability({
  range,
  schedule,
  timeZone,
  now,
  fixedEvents = [],
  lockedSegments = [],
  bufferMinutes = 0
}) {
  if (validateSchedule(schedule).length) {
    return {days: [], issues: [{code: 'CONFIG', message: 'Invalid working windows or capacity.'}]};
  }
  const days = [],
    issues = [];
  const firstMinute = Math.ceil(Date.parse(now) / minute) * minute;
  const fixed = fixedEvents.map((event) => ({
    start: Date.parse(event.fixedStartAt),
    end: Date.parse(event.fixedEndAt)
  }));
  const planned = lockedSegments.filter((block) => !block.loggedAt).map((block) => bufferedInterval(block, 0));
  const recorded = lockedSegments.filter((block) => block.loggedAt).map((block) => bufferedInterval(block, 0));
  const busy = [...fixed, ...lockedSegments.map((block) => bufferedInterval(block, bufferMinutes))];

  for (const day of daysBetween(range.startDate, range.endDate)) {
    const config = schedule.exceptions[day] || schedule.weekdays[new Date(day).getUTCDay()];
    const start = Date.parse(zonedDateTime(day, config.start, timeZone));
    const end = Date.parse(zonedDateTime(day, config.end, timeZone, {disambiguation: 'later'}));
    if (!Number.isFinite(start) || !Number.isFinite(end)) {
      issues.push({code: 'TIME', day, message: `Working time does not exist on ${day}.`});
      days.push({day, intervals: [], budgetMinutes: 0});
      continue;
    }

    const counted = [...clip(fixed, start, end), ...clip(planned, start, end)];
    if (recorded.length) {
      const midnight = Date.parse(startOfLocalDay(day, timeZone));
      const tomorrow = Date.parse(startOfLocalDay(addDays(day, 1), timeZone));
      counted.push(...clip(recorded, midnight, tomorrow));
    }
    const remaining = Math.max(0, Math.floor(config.maxMinutes - minutesIn(unionIntervals(counted))));
    const open = subtractIntervals({start: Math.max(start, firstMinute), end}, clip(busy, start, end))
      .map(({start, end}) => ({start: Math.ceil(start / minute) * minute, end: Math.floor(end / minute) * minute}))
      .filter((part) => part.end > part.start);
    const budgetMinutes = Math.min(minutesIn(open), remaining);
    const intervals = budgetMinutes
      ? open.map((part) => ({
          startAt: new Date(part.start).toISOString(),
          endAt: new Date(part.end).toISOString()
        }))
      : [];
    days.push({day, budgetMinutes, intervals});
  }
  return {days, issues};
}
