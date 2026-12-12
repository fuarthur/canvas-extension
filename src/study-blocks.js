import {dateKey} from './dates.js';
import {studyCalendar} from './ical.js';
import {intlLocale, setLabel, translate} from './i18n.js';
import {formatMinutes, ui} from './ui.js';

export function remainingBlocks(segments, {items, completed}) {
  const live = new Map(items.map(item => [item.key, item]));
  return segments.flatMap(segment => {
    const item = live.get(segment.itemKey);
    if (segment.loggedAt || !item || item.type !== 'assignment' || item.completed || completed?.[item.key]) return [];
    return [{...segment, title: item.title}];
  }).sort((a,b) => Date.parse(a.startAt) - Date.parse(b.startAt));
}

export function renderStudyBlocks({document, blocks, timeZone}) {
  const {el} = ui(document);
  const format = options => new Intl.DateTimeFormat(intlLocale(document), {timeZone, ...options});
  const date = format({weekday:'short',month:'short',day:'numeric'});
  const clock = format({hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const section = el('section', 'study-blocks');
  const heading = el('div', 'study-block-heading');
  heading.append(el('strong', '', 'Study blocks'), el('span', 'hint', timeZone.replaceAll('_',' '), true));
  const list = el('div', 'study-block-list');
  list.tabIndex = 0;
  list.setAttribute('role','region');
  setLabel(list, 'Study blocks');
  if (!blocks.length) list.append(el('p','hint','No study blocks to show.'));
  let previousDay;
  for (const block of blocks) {
    const start = Date.parse(block.startAt), end = Date.parse(block.endAt);
    const day = dateKey(start, timeZone);
    if (day !== previousDay) {
      list.append(el('h4', '', date.format(start), true));
      previousDay = day;
    }
    const line = el('div','study-block');
    const title = el('span','study-block-title',block.title,true);
    title.title = block.title;
    const duration = translate(document, formatMinutes((end-start)/60000));
    line.append(el('time','',clock.format(start)+' – '+clock.format(end),true), title, el('span','hint',duration,true));
    list.append(line);
  }
  section.append(heading,list);
  return section;
}

export function downloadStudyCalendar(document, plan, blocks, now) {
  const text = studyCalendar({planId:plan.id, revision:plan.revision, blocks, now});
  const win = document.defaultView;
  const link = document.createElement('a');
  const file = new win.Blob([text], {type:'text/calendar;charset=utf-8'});
  const url = win.URL.createObjectURL(file);
  try {
    link.href = url;
    link.download = `study-${plan.range.startDate}.ics`;
    link.click();
  } finally {
    win.setTimeout(() => win.URL.revokeObjectURL(url), 30000);
  }
}
