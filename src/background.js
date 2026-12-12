import {launchPlanner} from './launcher.js';
import {createPlanService} from './plan-service.js';
import {generateSchedule} from './scheduler.js';
import {createSchedulerService} from './scheduler-service.js';
import {createReminderService, REMINDER_MESSAGES} from './reminder-service.js';
import {createFocusAlerts, FOCUS_ALARM, FOCUS_NOTICE} from './focus-alerts.js';
import {createReminderChrome} from './reminder-chrome.js';
import {fetchCanvasProfile, loadCanvasReminderSnapshot} from './canvas-api.js';
import {createPlannerStore} from './storage.js';

const storageArea = chrome.storage.local;
const plans = createPlanService({storageArea});
const scheduler = createSchedulerService({generateSchedule});
const reminders = createReminderService({
  storageArea,
  storeFactory: (userId) => createPlannerStore(storageArea, 'canvas.illinois.edu', userId),
  fetchProfile: () => fetchCanvasProfile(),
  loadSnapshot: loadCanvasReminderSnapshot,
  ...createReminderChrome({chromeApi: chrome, iconUrl: chrome.runtime.getURL('icons/deadline-128.png')})
});
const alerts = createFocusAlerts({
  storageArea,
  ...createReminderChrome({chromeApi: chrome, iconUrl: chrome.runtime.getURL('icons/planner-128.png')})
});

chrome.action.onClicked.addListener((tab) => launchPlanner(chrome.tabs, tab));
chrome.runtime.onConnect.addListener((port) => {
  if (port.name === 'canvas-planner-scheduler') scheduler.handlePort(port, port.sender);
});
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (['PLAN_SAVE', 'PLAN_DELETE'].includes(message?.type)) {
    plans.handle(message, sender).then(respond);
  } else if (REMINDER_MESSAGES.includes(message?.type)) {
    reminders.handleMessage(message, sender).then(respond);
  } else return;
  return true;
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === FOCUS_ALARM) void alerts.handleAlarm(alarm);
  else void reminders.handleAlarm(alarm);
});
chrome.notifications.onClicked.addListener((id) => {
  if (id === FOCUS_NOTICE) void launchPlanner(chrome.tabs);
  else void reminders.handleNotificationClick(id);
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  void alerts.handleStorageChanges(changes);
  void reminders.handleStorageChanges(changes, area);
});
function restoreAlarms() {
  void reminders.start();
  void alerts.start();
}
chrome.runtime.onStartup.addListener(restoreAlarms);
chrome.runtime.onInstalled.addListener(restoreAlarms);
void reminders.start();
