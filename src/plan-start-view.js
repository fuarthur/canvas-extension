import {buildAvailability} from './availability.js';
import {addDays, dateKey} from './dates.js';
import {resolveEstimate} from './estimates.js';
import {intlLocale} from './i18n.js';
import {isTaskComplete} from './tasks.js';
import {formatMinutes, ui} from './ui.js';

export function renderPlanStart({document, items, state, completed, loadedRange, unverified, timeZone, now, onNew, onGenerate}) {
  const {el, button, icon} = ui(document);
  const {schedule} = state.settings;
  const startDate = dateKey(now,timeZone);
  const endDate = addDays(startDate,schedule.horizonDays - 1);
  const date = new Intl.DateTimeFormat(intlLocale(document),{timeZone:'UTC',month:'short',day:'numeric'});
  const weekday = new Intl.DateTimeFormat(intlLocale(document),{timeZone:'UTC',weekday:'short',month:'short',day:'numeric'});
  const label = day => date.format(new Date(day));
  const range = startDate === endDate ? label(startDate) : label(startDate) + ' – ' + label(endDate);
  const assignments = items.filter(item => item.type === 'assignment' && !isTaskComplete(item,{completed}) &&
    Date.parse(item.dueAt) >= now.getTime() && item.endDay <= endDate);
  const effort = assignments.reduce((sum,item) => sum + resolveEstimate(item,state).minutes,0);
  const covers = day => loadedRange && day >= loadedRange.startDate && day <= loadedRange.endDate;
  const fullRange = covers(startDate) && covers(endDate);
  const invalid = items.some(item => item.dataConflict || item.invalidTime);
  const intro = el('section','plan-start');
  const copy = el('div','plan-start-copy');
  const dates = el('div','plan-start-dates');
  dates.append(icon('calendar'), el('span','',range,true), el('span','',timeZone,true));
  copy.append(dates, el('h2','', schedule.horizonDays === 1 ? 'Plan today' :
    {key:'Plan the next {days} days',values:{days:schedule.horizonDays}}));
  if (unverified || invalid) {
    copy.append(el('p','notice','Refresh the calendar to verify your schedule.'));
  } else if (!fullRange) {
    copy.append(el('p','hint','Generating a preview will load the rest of this date range.'));
  } else if (assignments.length) {
    const count = assignments.length === 1 ? '1 assignment' : assignments.length + ' assignments';
    const summary = el('p','plan-start-total');
    summary.append(el('strong','',count),el('span','',formatMinutes(effort)));
    copy.append(summary,el('p','hint','Estimates cover upcoming assignments. Fixed events reserve their actual time.'));
  } else {
    copy.append(el('p','hint','No upcoming assignments are due in this range.'));
  }
  const actions = el('div','plan-start-actions');
  if (onGenerate && (!fullRange || assignments.length) && !invalid && !unverified) {
    const generate = button('Generate preview',onGenerate,'control primary');
    generate.append(icon('arrowRight'));
    actions.append(generate);
  } else {
    copy.append(el('p','hint','Create a plan to adjust study hours, breaks and dates.'));
  }
  actions.append(button('New plan',onNew,actions.childElementCount ? 'control' : 'control primary'));
  copy.append(actions);
  intro.append(copy);
  if (!covers(startDate) || invalid || unverified) return intro;

  const firstWeek = {startDate, endDate:addDays(startDate,Math.min(7,schedule.horizonDays) - 1)};
  const {days,issues} = buildAvailability({
    range:firstWeek, schedule, timeZone, now:now.toISOString(), fixedEvents:items.filter(item => item.type === 'event')
  });
  if (issues.length) return intro;
  const available = days.filter(point => covers(point.day));
  const capacity = el('section','plan-start-capacity');
  const total = available.reduce((sum,day) => sum + day.budgetMinutes,0);
  const peak = Math.max(1,...available.map(day => day.budgetMinutes));
  const heading = el('div','plan-start-capacity-title');
  heading.append(el('h3','','Available study time'),el('strong','',formatMinutes(total)));
  const datesShown = available.length === 1 ? label(startDate) : label(startDate) + ' – ' + label(available.at(-1).day);
  capacity.append(heading, el('p','hint',datesShown,true));
  const list = el('ul');
  for (const {day,budgetMinutes} of available) {
    const row = el('li');
    row.dataset.studyDay = day;
    const time = el('time','',weekday.format(new Date(day)),true);
    time.dateTime = day;
    const track = el('span','capacity-track');
    const fill = el('i');
    fill.style.width = budgetMinutes / peak * 100 + '%';
    track.setAttribute('aria-hidden','true');
    track.append(fill);
    row.append(time,track,el('strong','',formatMinutes(budgetMinutes)));
    list.append(row);
  }
  capacity.append(list);
  intro.append(capacity);
  return intro;
}
