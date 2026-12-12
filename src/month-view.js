import {indexStudyDays,renderStudyDay} from './month-study.js';
import {monthWeeks, weekSegments} from './dates.js';
import {intlLocale, setLabel, translate} from './i18n.js';
import {formatMinutes, ui} from './ui.js';
import {pressureLevel, workloadSeries} from './workload.js';
import {renderDayList} from './workload-view.js';

function shortContext(name) {
  return name?.match(/\b[A-Z]{2,6}\s*\d{3}\b/)?.[0] || String(name || '').slice(0, 18);
}

function arrangeWeek(segments, byKey) {
  const occupied = [];
  const complete = segment => Number(Boolean(byKey.get(segment.itemKey).completed));
  return [...segments].sort((a,b) => complete(a) - complete(b) || a.startColumn - b.startColumn ||
    b.endColumn - a.endColumn).map(segment => {
    const mask = ((1 << (segment.endColumn - segment.startColumn + 1)) - 1) << segment.startColumn;
    const free = occupied.findIndex(bits => !(bits & mask));
    const lane = free < 0 ? occupied.length : free;
    occupied[lane] = (occupied[lane] || 0) | mask;
    return {...segment, lane};
  });
}

export function renderMonth({document, items, state, month, today, timeZone, session, selectedKey, redraw,
  onOpenItem, onComplete, onStudyBlock, preferredPlanId, unverified}) {
  const {el, button, contentButton, icon} = ui(document);
  const weeks = monthWeeks(month);
  const series = workloadSeries(items, state, {startDate: weeks[0][0], endDate: weeks.at(-1)[6]});
  const pressure = new Map(series.map(p => [p.day, p]));
  const study = indexStudyDays({dates:weeks.flat(),state,items,preferredPlanId,timeZone,unverified});
  const fallback = today.startsWith(month) ? today : series.find(p => p.day.startsWith(month) && p.tasks)?.day || month + '-01';
  const selected = pressure.has(session.day) ? session.day : fallback;
  const expandedWeeks = session.expandedWeeks ??= new Set();
  const calendar = el('div', 'calendar-board');
  const board = el('section', 'calendar-grid');
  setLabel(board, 'Month overview');
  const heading = el('div', 'month-options');
  const switcher = el('div', 'segmented-group');
  for (const [ranges, label, title] of [[false, 'Show deadlines', 'Deadlines'], [true, 'Show date ranges', 'Date ranges']]) {
    const mode = button(label, () => {
      session.ranges = ranges;
      expandedWeeks.clear();
      redraw();
    }, 'control', title);
    mode.setAttribute('aria-pressed', Boolean(session.ranges) === ranges);
    switcher.append(mode);
  }
  const legend = el('div', 'calendar-legend');
  for (const [type, label] of [['assignment','Assignment'], ['event','Event']]) legend.append(el('span', type, label));
  if (study.size) {
    const key = el('span','study-legend','Study blocks');
    key.prepend(icon('clock'));
    legend.append(key);
  }
  heading.append(switcher, legend);
  const weekdays = el('div', 'weekday-row');
  for (const day of ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']) weekdays.append(el('span', '', day));
  board.append(heading, weekdays);

  const byKey = new Map(items.map(item => [item.key, item]));
  const visible = session.ranges ? items : items.map(item => item.type === 'assignment' ? {...item, startDay:item.endDay} : item);
  const segments = weekSegments(visible, weeks);
  const grid = el('div', 'month');
  const itemBars = new Map();
  let hover, focus;
  const highlight = key => {
    for (const node of itemBars.get(key) || []) {
      node.classList.toggle('highlighted', key === hover || key === focus || key === selectedKey);
    }
  };

  function selectDay(day) {
    session.day = day;
    redraw();
  }
  const dates = weeks.flat();
  function navigateDays(event) {
    const index = dates.indexOf(event.target.dataset.calendarDay);
    if (index < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    const directions = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-7, ArrowDown:7, Home:-(index%7), End:6-index%7};
    if (!Object.hasOwn(directions,event.key)) return;
    event.preventDefault();
    const day = dates[index + directions[event.key]];
    if (!day || day === selected) return;
    const root = grid.getRootNode();
    selectDay(day);
    root.querySelector('[data-calendar-day="' + day + '"]')?.focus();
  }
  grid.addEventListener('keydown',navigateDays);

  function dayCell(day) {
    const point = pressure.get(day);
    const cell = el('div', `day${day.startsWith(month) ? '' : ' outside'}${day === today ? ' today' : ''}${day === selected ? ' selected' : ''}`);
    setLabel(cell, day);
    const pick = button(`View remaining tasks for ${day}`, () => selectDay(day), 'calendar-day', '');
    pick.setAttribute('aria-pressed', day === selected);
    pick.tabIndex = day === selected ? 0 : -1;
    if (day === today) pick.setAttribute('aria-current', 'date');
    pick.dataset.calendarDay = day;
    pick.title = translate(document, `${point.tasks} remaining · ${point.minutes} min`);
    const badge = el('span', 'pressure-badge ' + pressureLevel(point.tasks, state.settings), String(point.tasks), true);
    badge.hidden = !point.tasks;
    badge.dataset.pressureDay = day;
    const number = String(Number(day.slice(-2)));
    pick.append(el('span', 'day-number', number, true), ' ', badge);
    const count = point.tasks ? ' ' + translate(document,point.tasks === 1 ? '1 task' : point.tasks + ' tasks') : '';
    setLabel(pick,{key:'{number}{count} · {date}',values:{number,count,date:translate(document,'View ' + day)}});
    if (study.has(day)) {
      const entry = study.get(day);
      const duration = translate(document,formatMinutes(entry.minutes));
      const saved = translate(document,{key:'{duration} of saved study time',values:{duration}});
      const label = entry.review ? saved + ' · ' + translate(document,'Review plan') : saved;
      pick.append(entry.review ? icon('warning','ui-icon study-marker needs-review') : icon('clock','ui-icon study-marker'));
      pick.title += ' · ' + label;
      setLabel(pick,{key:'{day} · {time}',values:{day:pick.getAttribute('aria-label'),time:label}});
    }
    cell.append(pick);
    return cell;
  }
  function itemBar(segment) {
    const {itemKey:key, weekIndex, lane, startColumn, endColumn} = segment;
    const item = byKey.get(key);
    const bar = button('', () => onOpenItem(key), `bar ${item.type}${item.completed ? ' completed' : ''}`, '');
    setLabel(bar, {key:'Open {title} in {contexts}', values:{title:item.title, contexts:item.contexts.join(', ')}});
    bar.dataset.controlId = `month-${weekIndex}-${key}`;
    bar.dataset.itemKey = key;
    bar.append(el('span','context-tag',shortContext(item.contexts[0]),true),
      el('span','bar-title',(item.completed ? '✓ ' : '') + item.title,true));
    bar.classList.toggle('spans-days', startColumn !== endColumn);
    bar.style.gridColumn = `${startColumn+1} / ${endColumn+2}`;
    bar.style.gridRow = String(lane+1);
    bar.title = [item.title, ...item.contexts, item.startDay === item.endDay ? item.endDay : item.startDay + ' – ' + item.endDay].join('\n');
    if (!itemBars.has(key)) itemBars.set(key, []);
    itemBars.get(key).push(bar);
    bar.addEventListener('mouseenter', () => { hover = key; highlight(key); });
    bar.addEventListener('mouseleave', () => { hover = null; highlight(key); });
    bar.addEventListener('focus', () => { focus = key; highlight(key); });
    bar.addEventListener('blur', () => { focus = null; highlight(key); });
    return bar;
  }
  weeks.forEach((week, index) => {
    const row = el('div', 'week');
    const days = el('div', 'days');
    days.append(...week.map(dayCell));
    const bars = el('div', 'bars');
    const expanded = expandedWeeks.has(index);
    const arranged = arrangeWeek(segments[index], byKey);
    let hidden = 0;
    for (const segment of arranged) {
      if (!expanded && segment.lane >= 3) hidden++;
      else bars.append(itemBar(segment));
    }
    if (hidden || expanded) {
      const more = contentButton(expanded ? 'Show fewer items' : 'Show more items', () => {
        if (expanded) expandedWeeks.delete(index);
        else expandedWeeks.add(index);
        redraw();
      }, 'more', expanded ? 'Show less' : `+${hidden} more`);
      more.dataset.controlId = 'month-expand-' + index;
      more.setAttribute('aria-expanded', expanded);
      bars.append(more);
    }
    row.append(days,bars);
    grid.append(row);
  });
  highlight(selectedKey);
  board.append(grid);

  const rail = el('aside','month-rail');
  const point = pressure.get(selected);
  const remaining = point.itemKeys.map(key => byKey.get(key));
  const dayPanel = renderDayList({document, day:selected, items:remaining, state, timeZone, onOpenItem, onComplete});
  if (study.has(selected)) {
    if (!remaining.length) dayPanel.querySelector('p.hint')?.remove();
    dayPanel.append(renderStudyDay({document,entry:study.get(selected),timeZone,onStudyBlock}));
  }
  const others = visible.filter(item => item.startDay <= selected && item.endDay >= selected && !point.itemKeys.includes(item.key));
  for (const [label, subset] of [['In progress', others.filter(item => !item.completed)], ['Completed', others.filter(item => item.completed)]]) {
    if (!subset.length) continue;
    dayPanel.append(el('h3','month-subtitle',label));
    for (const item of subset) {
      const open = button(`Open ${item.title}`, () => onOpenItem(item.key), 'task-title', item.title);
      open.dataset.controlId = 'month-other-' + item.key;
      dayPanel.append(open);
    }
  }
  rail.append(dayPanel);
  const upcoming = series.filter(p => p.day > selected && p.day.startsWith(month) && p.tasks).slice(0,4);
  if (upcoming.length) {
    const next = el('section', 'month-upcoming');
    next.append(el('h3', '', 'Coming up'));
    const fmt = new Intl.DateTimeFormat(intlLocale(document), {weekday:'short', month:'short', day:'numeric'});
    for (const p of upcoming) {
      const link = contentButton(`View ${p.day}`, () => selectDay(p.day), 'month-jump', '');
      const label = el('span', 'month-jump-copy');
      label.append(el('strong','',fmt.format(new Date(p.day+'T12:00:00')),true),
        el('span','hint',p.tasks === 1 ? '1 task' : `${p.tasks} tasks`));
      link.append(label, el('span', 'month-effort', formatMinutes(p.minutes)),icon('chevronRight'));
      next.append(link);
    }
    rail.append(next);
  }
  calendar.append(board,rail);
  return calendar;
}
