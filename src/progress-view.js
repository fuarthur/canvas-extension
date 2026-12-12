import {blockMinutes, elapsedBlocks} from './block-progress.js';
import {intlLocale, setLabel, translate} from './i18n.js';
import {formatMinutes, ui} from './ui.js';

export function renderProgress({document, plan, tasks, now, disabled, onRecord}) {
  const {available, recorded, minutes} = elapsedBlocks(plan, tasks, now);
  if (!available.length && !recorded.length) return null;
  const {el, contentButton, icon} = ui(document);
  const {timeZone} = plan;
  const format = (options) => new Intl.DateTimeFormat(intlLocale(document), {timeZone, ...options});
  const date = format({weekday: 'short', month: 'short', day: 'numeric'});
  const clock = format({hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
  const duration = (value) => translate(document, formatMinutes(value));

  const panel = el('details', 'plan-progress');
  panel.dataset.progressPlan = plan.id;
  panel.open = available.length > 0;
  const heading = el('summary');
  heading.append(el('span', '', available.length ? 'Review past blocks' : 'Study record'));
  const value = el('strong', 'study-record-total', {key: '{time} recorded', values: {time: duration(minutes)}});
  value.setAttribute('role', 'status');
  heading.append(value);
  const list = el('ul', 'study-records');
  for (const block of [...available, ...recorded]) {
    const name = tasks[block.itemKey].title;
    const start = new Date(block.startAt);
    const when = `${date.format(start)} · ${clock.format(start)}–${clock.format(new Date(block.endAt))}`;
    const row = el('li');
    const copy = el('div');
    copy.append(el('strong', '', name, true), el('span', 'hint', when, true));
    const time = duration(blockMinutes(block));
    const action = contentButton(
      'record-' + block.id,
      () => onRecord(block),
      block.loggedAt ? 'text-button' : 'control',
      block.loggedAt ? 'Undo record' : 'I studied this block'
    );
    setLabel(action, {
      key: block.loggedAt ? 'Undo record for {name}, {when}' : 'I studied this block, {name}, {when}',
      values: {name, when}
    });
    action.disabled = disabled;
    const amount = el('span', block.loggedAt ? 'recorded-minutes' : 'block-minutes', time, true);
    if (block.loggedAt) amount.prepend(icon('check'));
    row.append(copy, amount, action);
    list.append(row);
  }
  panel.append(
    heading,
    el(
      'p',
      'hint',
      'Log only the blocks you studied. Save this plan to keep the record. Your homework stays open.'
    ),
    list
  );
  return panel;
}
