import {intlLocale, setLabel, setText, translate} from './i18n.js';
import {isTaskComplete, taskDate} from './tasks.js';
import {newId, ui} from './ui.js';

const PAGE = 10;
const normalize = value => value.normalize('NFKC').toLowerCase().trim();
const compact = value => normalize(value).replace(/\s+/g, '');

function searchIndex(items, state, now) {
  return items.map(item => {
    const instant = Date.parse(taskDate(item));
    const complete = isTaskComplete(item, state);
    const past = instant < now;
    const group = complete ? 4 : !Number.isFinite(instant) ? 3 : !past ? 0 : item.type === 'assignment' ? 1 : 2;
    return {
      item, complete, instant, group, title: compact(item.title),
      fields: item.contexts.map(compact), distance: Number.isFinite(instant) ? Math.abs(instant - now) : Infinity
    };
  }).sort((a, b) => a.group - b.group || a.distance - b.distance || a.title.localeCompare(b.title));
}

function matches(index, query) {
  const text = normalize(query);
  if (!text) return index;
  const tokens = text.split(/\s+/);
  const title = tokens.join('');
  const exact = [], titles = [], courses = [];
  for (const row of index) {
    const absent = tokens.filter(word => !row.title.includes(word));
    if (row.title === title) exact.push(row);
    else if (!absent.length) titles.push(row);
    else if (absent.every(word => row.fields.some(course => course.includes(word)))) courses.push(row);
  }
  return [...exact, ...titles, ...courses];
}

export function createQuickFind({document, items, state, now, timeZone, onChoose, onClose, query = '', selectedKey}) {
  const {el, button, icon, input} = ui(document);
  const index = searchIndex(items, state, now);
  const format = new Intl.DateTimeFormat(intlLocale(document), {
    timeZone, year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle:'h23'
  });
  const root = el('div', 'quick-find');
  const panel = el('section', 'quick-find-panel');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  setLabel(panel, 'Find a task');
  root.append(panel);
  root.addEventListener('click', event => { if (event.target === root) onClose(); });

  const header = el('div', 'quick-find-header');
  const field = input('Find a task', query, 'search');
  field.maxLength = 200;
  field.autocomplete = 'off';
  field.placeholder = translate(document, 'Search by title or course…');
  field.setAttribute('role', 'combobox');
  field.setAttribute('aria-autocomplete', 'list');
  field.setAttribute('aria-expanded', 'true');
  const close = button('Close search', () => onClose(), 'close', '');
  close.append(icon('close'));
  header.append(icon('search'), field, close);

  const list = el('div', 'quick-find-list');
  list.id = newId('results');
  list.setAttribute('role', 'listbox');
  setLabel(list, 'Search results');
  field.setAttribute('aria-controls', list.id);
  const empty = el('p', 'quick-find-empty', items.length ? 'No matches. Try another title or course.' : 'No tasks loaded.');
  empty.setAttribute('role', 'status');
  const footer = el('div', 'quick-find-footer');
  const status = el('span', 'quick-find-status');
  status.setAttribute('role', 'status');
  const hint = el('span', 'quick-find-hint', '↑ ↓ to select, Enter to open');
  const pages = el('div', 'quick-find-pages');
  const prev = button('Previous tasks page', () => move(start - PAGE), 'control icon-button', '');
  const next = button('Next tasks page', () => move(start + PAGE), 'control icon-button', '');
  prev.append(icon('chevronLeft'));
  next.append(icon('chevronRight'));
  pages.append(prev, next);
  footer.append(status, hint, pages);
  panel.append(header, list, empty, footer);

  function option({item, complete, instant}, i) {
    const node = el('div', 'quick-find-option');
    node.id = list.id + '-' + i;
    node.dataset.key = item.key;
    node.setAttribute('role', 'option');
    node.setAttribute('aria-posinset', i + 1);
    node.setAttribute('aria-setsize', results.length);
    const copy = el('span', 'quick-find-copy');
    copy.append(el('strong', '', item.title, true), el('small', '', item.contexts.join(' · '), true));
    const meta = el('span', 'quick-find-meta');
    const overdue = !complete && item.type === 'assignment' && instant < now;
    const label = complete ? 'Completed' : overdue ? 'Overdue' : item.type === 'event' ? 'Starts' : 'Due';
    meta.append(el('span', overdue ? 'overdue' : '', label));
    if (Number.isFinite(instant)) {
      const date = el('time', '', format.format(instant), true);
      date.dateTime = taskDate(item);
      meta.append(date);
    } else meta.append(el('span', '', 'Date unavailable'));
    node.append(icon(complete ? 'check' : item.type === 'event' ? 'calendar' : 'tasks'), copy, meta);
    node.addEventListener('mousedown', event => event.preventDefault());
    node.addEventListener('click', () => onChoose(item.key));
    return node;
  }

  let results = matches(index, query);
  let start, active;
  function move(i) {
    active = i;
    const page = i - (i % PAGE);
    if (start !== page) {
      start = page;
      const visible = results.slice(start, start + PAGE);
      list.replaceChildren(...visible.map((row, offset) => option(row, start + offset)));
      empty.hidden = results.length > 0;
      footer.hidden = !results.length;
      pages.hidden = results.length <= PAGE;
      prev.disabled = start === 0;
      next.disabled = start + PAGE >= results.length;
      const values = {start: start + 1, end: start + visible.length, total: results.length};
      setText(status, results.length ? {key: '{start}–{end} of {total}', values} : '');
    }
    const current = list.children[i - start];
    for (const node of list.children) node.setAttribute('aria-selected', node === current);
    if (current) {
      field.setAttribute('aria-activedescendant', current.id);
      if (root.isConnected) current.scrollIntoView?.({block: 'nearest'});
      else queueMicrotask(() => current.scrollIntoView?.({block: 'nearest'}));
    } else field.removeAttribute('aria-activedescendant');
    if (root.isConnected) field.focus({preventScroll: true});
  }
  field.addEventListener('input', () => {
    results = matches(index, field.value);
    start = undefined;
    move(0);
  });
  root.addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.isComposing || event.keyCode === 229) return;
    const {key} = event;
    if (key === 'Escape' || ((event.ctrlKey || event.metaKey) && key.toLowerCase() === 'k')) {
      event.preventDefault();
      onClose();
    } else if (key === 'Tab') {
      event.preventDefault();
      const controls = [field, close, ...[prev, next].filter(node => !pages.hidden && !node.disabled)];
      const position = controls.indexOf(event.target);
      controls[(position + (event.shiftKey ? -1 : 1) + controls.length) % controls.length].focus();
    } else if (event.target === field && results.length) {
      if (key === 'ArrowDown' || key === 'ArrowUp') {
        event.preventDefault();
        move((active + (key === 'ArrowDown' ? 1 : -1) + results.length) % results.length);
      } else if (key === 'Enter') {
        event.preventDefault();
        onChoose(results[active].item.key);
      }
    }
  });
  move(Math.max(0, results.findIndex(row => row.item.key === selectedKey)));
  return root;
}
