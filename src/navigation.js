import {ui} from './ui.js';
import {intlLocale, setLabel, translate} from './i18n.js';

const views = [
  ['today', 'Today', 'Today view'],
  ['calendar', 'Calendar', 'Planning calendar view'],
  ['tasks', 'Task list', 'Task list view'],
  ['planner', 'Planner', 'Planner view'],
  ['workload', 'Workload', 'Workload view'],
  ['settings', 'Settings', 'Calendar settings']
];

function navigateTabs(event) {
  const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
  if (!keys.includes(event.key)) return;
  const tabs = [...event.currentTarget.querySelectorAll('[role="tab"]:enabled')];
  const index = tabs.indexOf(event.target);
  if (index < 0) return;
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1
    : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
  event.preventDefault();
  tabs.forEach((tab, i) => { tab.tabIndex = i === next ? 0 : -1; });
  tabs[next].focus();
}

export function renderNavigation({document, activeTab, disabled, action, changeTab, find, refresh, close}) {
  const {el, icon} = ui(document);
  const header = el('header', 'header');
  const identity = el('div', 'identity');
  const mark = el('span', 'brand-mark');
  mark.append(icon('brand'));
  identity.append(mark, el('h1', '', 'Planning calendar'));
  const tabs = el('nav', 'tabs');
  tabs.setAttribute('role', 'tablist');
  setLabel(tabs, 'Planner views');
  for (const [tab, name, label] of views) {
    const item = action(label, '', () => changeTab(tab), 'tab');
    item.append(icon(tab), el('span', '', name));
    item.id = 'planner-tab-' + tab;
    item.tabIndex = activeTab === tab ? 0 : -1;
    item.setAttribute('role', 'tab');
    item.setAttribute('aria-selected', activeTab === tab);
    item.setAttribute('aria-controls', 'planner-panel');
    item.disabled = disabled;
    tabs.append(item);
  }
  tabs.addEventListener('keydown', navigateTabs);

  const controls = el('div', 'controls');
  const search = action('Search all calendars', '', find, 'control open-search');
  const shortcut = /Mac|iPhone|iPad/.test(document.defaultView.navigator.platform) ? '⌘ K' : 'Ctrl K';
  setLabel(search, {key:'{action} · {shortcut}',values:{action:translate(document,'Find'),shortcut}});
  search.setAttribute('aria-keyshortcuts', 'Meta+K Control+K');
  search.title = translate(document, 'Find a task') + ' (' + shortcut + ')';
  search.append(icon('search'), el('span', '', 'Find'), el('kbd', '', shortcut, true));
  search.disabled = disabled;
  controls.append(search);
  for (const [name, label, fn] of [['refresh', 'Refresh calendar', refresh], ['close', 'Close planning calendar', close]]) {
    const button = action(label, '', fn, 'control icon-button');
    button.append(icon(name));
    button.title = translate(document, label);
    controls.append(button);
  }
  header.append(identity, tabs, controls);
  return header;
}

export function renderMonthNav({document, month, action, onShift, onToday}) {
  const {el, icon} = ui(document);
  const nav = el('div', 'month-nav');
  const previous = action('Previous month', '', () => onShift(-1), 'control icon-button');
  const next = action('Next month', '', () => onShift(1), 'control icon-button');
  previous.append(icon('chevronLeft'));
  next.append(icon('chevronRight'));
  const label = new Intl.DateTimeFormat(intlLocale(document), {month: 'long', year: 'numeric'})
    .format(new Date(month + '-01T12:00:00'));
  nav.append(el('h2', 'month-name', label, true), previous, next, action('Today', 'Today', onToday));
  return nav;
}
