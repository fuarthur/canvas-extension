import {focusRemaining} from './focus.js';
import {validMinutes} from './planning-settings.js';
import {setLabel, translate} from './i18n.js';
import {safeCanvasLink} from './task-detail-view.js';
import {ui} from './ui.js';

function countdown(ms) {
  const seconds = Math.ceil(ms / 1000);
  const two = value => String(value).padStart(2, '0');
  return two(Math.floor(seconds/60)) + ':' + two(seconds%60);
}

export function createFocusView({document, root, redraw, dispatch, restoreControl, allowAlerts}) {
  const {el, button, contentButton, icon, input} = ui(document);
  const win = document.defaultView;
  let state = {};
  let interval;

  function reset() {
    win.clearInterval(interval);
    state = {};
  }
  function show(item, minutes = 25) {
    state = {open:true, opener:root.activeElement?.dataset.controlId, itemKey:item?.key, minutes};
    redraw();
  }
  function hide() {
    const opener = state.opener;
    state = {};
    redraw();
    restoreControl(opener || 'Open focus timer');
  }
  async function update(session, action) {
    if (state.busy) return;
    const attempt = state;
    attempt.busy = true;
    attempt.message = null;
    redraw();
    try {
      await dispatch(session?.id ?? null, action);
      if (state !== attempt) return;
      if (action.type === 'end') return hide();
      attempt.itemKey = null;
    } catch (error) {
      attempt.message = error.message || 'This change could not be saved.';
    } finally {
      attempt.busy = false;
      if (state === attempt) redraw();
    }
  }

  function setupDuration(panel, dial, actions) {
    const choices = el('div','focus-choices');
    const start = button('Start timer', () => {
      if (validMinutes(state.minutes)) update(null,{type:'start',minutes:state.minutes,itemKey:state.itemKey,notify:state.notify});
    }, 'control primary','Start timer');
    start.prepend(icon('play'));
    const minutes = input('Focus duration in minutes', state.minutes, 'number');
    minutes.min = '1';
    minutes.max = '1440';
    minutes.step = '1';
    minutes.required = true;
    const refresh = () => {
      state.minutes = Number(minutes.value);
      start.disabled = state.busy || !validMinutes(state.minutes);
      dial.textContent = validMinutes(state.minutes) ? countdown(state.minutes * 60000) : '– –';
      for (const option of choices.querySelectorAll('button')) {
        option.setAttribute('aria-pressed', Number(option.value) === state.minutes);
      }
    };
    for (const length of [15,25,45]) {
      const choice = button(length + ' min', () => {
        minutes.value = String(length);
        refresh();
      });
      choice.value = length;
      choices.append(choice);
    }
    const entry = el('label','focus-duration');
    entry.append(minutes, el('span','','min'));
    choices.append(entry);
    minutes.addEventListener('input',refresh);
    minutes.addEventListener('keydown',event => {
      if (event.key === 'Enter' && minutes.reportValidity()) start.click();
    });
    panel.append(choices);
    if (allowAlerts) {
      const label = el('label','focus-alert');
      const toggle = input('Notify me when this timer ends','','checkbox');
      toggle.checked = Boolean(state.notify);
      toggle.addEventListener('change', () => { state.notify = toggle.checked; });
      label.append(toggle,el('span','','Notify me when this timer ends'));
      panel.append(label);
    }
    actions.append(start);
    refresh();
  }

  function mount({shell, backdrop, session, items, focusId}) {
    win.clearInterval(interval);
    let dial, ring, label, chipTime;
    const initialMs = focusRemaining(session);
    const finished = session && !initialMs;
    const paused = session?.remainingMs != null;
    const item = items.find(item => item.key === (session?.itemKey || state.itemKey));
    const status = finished ? 'Session complete' : paused ? 'Paused' : 'Focusing';
    if (session) {
      const chip = contentButton('Open focus timer', () => show(), 'control focus-chip', '');
      chipTime = el('span','',countdown(initialMs),true);
      chip.title = translate(document, status) + (item ? ' · ' + item.title : '');
      chip.append(icon(finished ? 'check' : paused ? 'pause' : 'clock'), el('span','visually-hidden',['Open focus timer',status]), ' ', chipTime);
      if (finished) chip.classList.add('finished');
      shell.querySelector('.controls').prepend(chip);
    }
    if (state.open && !session && !item && !state.busy) state = {};
    if (state.open) {
      shell.inert = true;
      const layer = el('div','focus-overlay');
      const panel = el('section','focus-panel');
      panel.setAttribute('role','dialog');
      panel.setAttribute('aria-modal','true');
      panel.lang = shell.lang;
      setLabel(panel,'Focus timer');
      const header = el('div','focus-header');
      const closeLabel = session ? 'Minimize timer' : 'Cancel timer';
      const close = button(closeLabel, hide, 'control icon-button','');
      close.title = translate(document,closeLabel);
      close.append(icon(session ? 'minus' : 'close'));
      header.append(el('span','','Focus timer'),close);
      panel.append(header,el('h2','',item?.title || translate(document,'Study session'),true));
      if (item?.contexts?.length) panel.append(el('p','hint',item.contexts.join(' · '),true));
      ring = el('div','focus-ring');
      const face = el('div','focus-face');
      dial = el('div','focus-countdown');
      dial.setAttribute('role','timer');
      label = el('span','',session ? status : 'Duration');
      label.setAttribute('role','status');
      face.append(dial,label);
      ring.append(face);
      panel.append(ring);
      const actions = el('div','focus-actions');
      if (!session && item) setupDuration(panel,dial,actions);
      if (session) {
        if (!finished) {
          const toggle = button(paused ? 'Resume timer' : 'Pause timer',
            () => update(session, {type: paused ? 'resume' : 'pause'}), 'control primary', paused ? 'Resume' : 'Pause');
          toggle.prepend(icon(paused ? 'play' : 'pause'));
          actions.append(toggle);
        }
        actions.append(contentButton('End timer', () => update(session,{type:'end'}), finished ? 'control primary' : 'control',
          finished ? 'Done' : 'End session'));
      }
      if (state.message) {
        const error = el('p','notice', state.message);
        error.setAttribute('role','alert');
        panel.append(error);
      }
      panel.append(actions);
      const url = safeCanvasLink(item?.url);
      if (url && session) {
        const link = el('a','focus-link','Open in Canvas');
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.append(icon('external'));
        panel.append(link);
      }
      panel.append(el('p','hint focus-note',finished ? 'Your task status is unchanged.' : 'You can minimize the timer. It keeps running when you leave.'));
      layer.append(panel);
      backdrop.append(layer);
      if (state.busy) {
        for (const control of panel.querySelectorAll('button, input')) if (control !== close) control.disabled = true;
      }
      layer.addEventListener('keydown', event => {
        event.stopPropagation();
        if (event.key === 'Escape') {
          event.preventDefault();
          hide();
        } else if (event.key === 'Tab') {
          const controls = [...panel.querySelectorAll('button:enabled, input:enabled, a[href]')];
          if (event.target === (event.shiftKey ? controls[0] : controls.at(-1))) {
            event.preventDefault();
            (event.shiftKey ? controls.at(-1) : controls[0]).focus();
          }
        }
      });
      const previous = [...panel.querySelectorAll('[data-control-id]')].find(node => node.dataset.controlId === focusId && !node.disabled);
      (previous || actions.querySelector('.primary:enabled') || close).focus({preventScroll:true});
    }
    if (session) {
      const paint = (ms) => {
        if (!ms && !finished) {
          win.clearInterval(interval);
          redraw();
          return;
        }
        const value = countdown(ms);
        if (chipTime.textContent !== value) chipTime.textContent = value;
        if (!dial) return;
        if (dial.textContent !== value) dial.textContent = value;
        ring.style.setProperty('--left', (ms / (session.minutes*60000)) + 'turn');
        ring.classList.toggle('finished', !ms);
      };
      paint(initialMs);
      if (!paused && !finished) interval = win.setInterval(() => paint(focusRemaining(session)), 1000);
    }
    return state.open;
  }
  return {show, mount, reset, isOpen:() => Boolean(state.open)};
}
