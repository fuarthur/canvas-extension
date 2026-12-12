import {createToolbar} from './toolbar.js';
import {validLanguage} from '../src/i18n.js';
import {mountPlanner} from '../src/view.js';
import {createPlannerStore} from '../src/storage.js';
import {createPlanService} from '../src/plan-service.js';
import {generateSchedule} from '../src/scheduler.js';
import {createDemoStorage} from './storage.js';
import {createDemoData, seedDemo, DEMO_NOW, DEMO_USER} from './data.js';

const params = new URLSearchParams(location.search);
const scenario = params.get('scenario') === 'capacity' ? 'capacity' : 'standard';
const embedded = params.get('embedded') === '1';
const hourField = document.querySelector('#demo-hour');
const demoHours = [...hourField.options].map((option) => Number(option.value));
const channel = 'canvas-planner-demo:v1';
const localFile = location.protocol === 'file:';
const targetOrigin = localFile ? '*' : location.origin;
function fromDemo(event, source) {
  if (event.source !== source || event.data?.channel !== channel) return false;
  return localFile ? ['null', 'file://'].includes(event.origin) : event.origin === location.origin;
}
const area = createDemoStorage(localStorage, scenario, window);

if (!embedded) {
  const frame = document.createElement('iframe');
  const toolbar = createToolbar(frame, hourField);
  const frameURL = (lang) => '?embedded=1&scenario=' + scenario + (validLanguage(lang) ? '&lang=' + lang : '');
  frame.title = 'Canvas planner with fictional sample data';
  const menu = document.querySelector('.demo-actions');
  document.addEventListener('click', (event) => {
    if (!menu.contains(event.target) || event.target.closest('button')) menu.open = false;
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  window.addEventListener('blur', () => {
    menu.open = false;
  });
  const send = (action) => frame.contentWindow.postMessage({channel, action}, targetOrigin);
  document.querySelector('#scenario').value = scenario;
  document.querySelector('#scenario').onchange = (event) => {
    location.assign('?scenario=' + event.target.value + '#' + document.documentElement.lang);
  };
  toolbar.toggle.onclick = () => {
    toolbar.toggle.disabled = true;
    frame.contentWindow.postMessage({channel, action: 'language', language: toolbar.toggle.lang}, targetOrigin);
  };
  hourField.onchange = () => {
    frame.contentWindow.postMessage({channel, action: 'hour', hour: Number(hourField.value)}, targetOrigin);
    menu.open = false;
    menu.querySelector('summary').focus();
  };
  document.querySelector('#open').onclick = () => send('open');
  document.querySelector('#fail').onclick = () => send('fail');
  document.querySelector('#change-deadline').onclick = () => send('deadline');
  document.querySelector('#reset').onclick = async () => {
    await area.reset();
    frame.src = frameURL(document.documentElement.lang);
    toolbar.report('reset');
  };
  window.addEventListener('message', (event) => {
    if (!fromDemo(event, frame.contentWindow)) return;
    if (validLanguage(event.data.language)) {
      toolbar.showLanguage(event.data.language);
      if (validLanguage(location.hash.slice(1))) history.replaceState(null, '', location.href.split('#')[0]);
    }
    if (typeof event.data.status === 'string') toolbar.report(event.data.status);
    if (demoHours.includes(event.data.hour)) toolbar.showHour(event.data.hour);
  });
  frame.src = frameURL(location.hash.slice(1));
  document.querySelector('#demo-stage').append(frame);
} else {
  const report = (status) => parent.postMessage({channel, status}, targetOrigin);
  document.body.classList.add('embedded');
  const openButton = document.createElement('button');
  openButton.textContent = 'Open fictional planner';
  openButton.type = 'button';
  document.querySelector('#demo-stage').append(openButton);
  let hour = 8;
  const now = () => new Date(Date.parse(DEMO_NOW) + (hour - 8) * 3600000);
  const syncHour = (value) => {
    hour = demoHours.includes(value) ? value : 8;
    parent.postMessage({channel, hour}, targetOrigin);
  };
  let planner;
  const refresh = () =>
    document
      .querySelector('#canvas-planning-calendar-root')
      ?.shadowRoot?.querySelector('[data-control-id="Refresh calendar"]')
      ?.click();
  try {
    // Protect first-use seeding when two local demo tabs open together.
    const seed = () => seedDemo(area, scenario);
    if (navigator.locks) await navigator.locks.request(`canvas-demo-seed:${scenario}`, seed);
    else await seed();
    const store = createPlannerStore(area, 'canvas.illinois.edu', DEMO_USER);
    const requested = params.get('lang');
    if (validLanguage(requested) && (await store.loadPlanningState()).settings.language !== requested) {
      await store.setLanguage(requested);
    }
    const syncLanguage = async () => {
      const {
        settings: {language}
      } = await store.loadPlanningState();
      document.documentElement.lang = language;
      openButton.textContent = language === 'zh-CN' ? '打开演示规划日历' : 'Open fictional planner';
      parent.postMessage({channel, language}, targetOrigin);
    };
    syncHour((await area.get('demo:hour'))['demo:hour']);
    area.subscribe((changes) => {
      if (changes['demo:hour']) syncHour(changes['demo:hour'].newValue);
      const keys = Object.keys(changes);
      if (!keys.length) area.get('demo:hour').then((values) => syncHour(values['demo:hour']));
      if (!keys.length || keys.some((key) => key.endsWith(':language'))) syncLanguage();
    });
    const service = createPlanService({storageArea: area, now});
    const request = (message) => {
      const run = () =>
        service.handle({...message, userId: DEMO_USER}, {url: 'https://canvas.illinois.edu/calendar'});
      return navigator.locks ? navigator.locks.request(`canvas-demo-plans:${scenario}`, run) : run();
    };
    const host = document.createElement('div');
    host.id = 'canvas-planning-calendar-root';
    host.dataset.embedded = '';
    planner = mountPlanner({
      host,
      initialView: 'today',
      initialMonth: '2026-11',
      now,
      storeFactory: () => store,
      subscribeStorage: (_scope, listener) => area.subscribe(listener),
      loadSnapshot: async (_month, options = {}) => {
        const snapshot = createDemoData(scenario);
        const changes = await area.get('demo:earlier-deadline');
        if (changes['demo:earlier-deadline'])
          snapshot.assignments.find((task) => task.id === 'assignment_102').assignment.due_at =
            '2026-11-05T12:00:00-06:00';
        const selected = (await store.load()).selectedCalendars || snapshot.selectedCalendars;
        return {
          ...snapshot,
          range: options.range || snapshot.range,
          selectedCalendars: selected,
          events: snapshot.events.filter((event) => selected.includes(event.context_code)),
          assignments: snapshot.assignments.filter((task) => selected.includes(task.context_code))
        };
      },
      planClientFactory: () => ({
        save: (plan, expectedRevision) => request({type: 'PLAN_SAVE', plan, expectedRevision}),
        remove: (id, expectedRevision) => request({type: 'PLAN_DELETE', id, expectedRevision})
      }),
      // The demo never requests notifications or contacts Canvas.
      reminderClientFactory: () => ({
        accountSeen: async () => ({ok: true}),
        getStatus: async () => ({ok: true, status: {state: 'disabled'}}),
        testNotification: async () => ({ok: false, message: 'System notifications are unavailable in the demo.'})
      }),
      schedulerClientFactory: () => {
        let controller;
        return {
          run(input, {onProgress} = {}) {
            controller?.abort();
            controller = new AbortController();
            return generateSchedule(input, {signal: controller.signal, onProgress, budgetMs: 5000});
          },
          cancel() {
            controller?.abort();
          },
          destroy() {
            controller?.abort();
          }
        };
      }
    });
    openButton.onclick = () => planner.show();
    window.addEventListener('message', async (event) => {
      if (!fromDemo(event, parent)) return;
      if (event.data.action === 'language' && validLanguage(event.data.language)) {
        try {
          await store.setLanguage(event.data.language);
        } catch {
          await syncLanguage();
          report('language');
        }
      }
      if (event.data.action === 'hour' && demoHours.includes(event.data.hour)) {
        try {
          await area.set({'demo:hour': event.data.hour});
        } catch (error) {
          syncHour(hour);
          report(error.message);
        }
      }
      if (event.data.action === 'open') await planner.show();
      if (event.data.action === 'fail') {
        area.failNextWrite();
        report('fail');
      }
      if (event.data.action === 'deadline') {
        await area.set({'demo:earlier-deadline': true});
        refresh();
        report('deadline');
      }
    });
    await planner.show();
    await syncLanguage();
    report(scenario);
  } catch (error) {
    report(`Demo could not start: ${error.message}`);
  }
  window.addEventListener('pagehide', () => {
    planner?.destroy();
    area.destroy();
  });
  window.addEventListener('unhandledrejection', (event) =>
    report(`Demo action failed: ${event.reason?.message || event.reason}. Retry or reset this demo.`)
  );
}
