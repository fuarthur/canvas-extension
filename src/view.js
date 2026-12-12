import {renderMonth} from './month-view.js';
import {createFocusView} from './focus-view.js';
import {selectTodayPlan} from './today.js';
import { renderToday } from './today-view.js';
import { renderNavigation, renderMonthNav } from './navigation.js';
import { createQuickFind } from './quick-find.js';
import { createTaskDetailView } from "./task-detail-view.js";
import { ui } from "./ui.js";
import { getLanguage, setLanguage, setLabel, setText, localizeTree } from "./i18n.js";
import { dateKey, addDays } from "./dates.js";
import { normalizeItems, snapshotImportStatus } from "./model.js";
import { styles } from "./styles.js";
import { applyTheme, defaultTheme } from "./themes.js";
import { createThemeSettings } from "./theme-settings-view.js";
import { defaultSettings } from "./planning-settings.js";
import { workloadSummary } from "./workload.js";
import { renderWorkloadView } from "./workload-view.js";
import { renderPlanningSettings } from "./settings-view.js";
import { createPlannerController } from "./planner-view.js";
import { createTasksController } from "./tasks-view.js";
import { isHistoricalTask, defaultTaskPreferences } from "./tasks.js";
import {calendarLoadingRange,normalizeCalendarLoading} from './calendar-loading.js';
function monthOf(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}
function nativeCalendarSelection(document) {
  const rows = [...document.querySelectorAll(".context_list_context[data-context]")];
  if (!rows.length) return void 0;
  return rows.filter((row) => row.querySelector('[role="checkbox"][aria-checked="true"]')).map((row) => row.dataset.context).filter((code) => /^(user|course|group|account)_\d+$/.test(code));
}
function mountCalendarEntry({ document, onOpen }) {
  const button = ui(document).el("button", "btn", "Planning / \u89C4\u5212", true);
  button.dataset.planningEntry = "";
  button.type = "button";
  setLabel(button, "Open planning calendar");
  button.setAttribute("aria-haspopup", "dialog");
  button.addEventListener("click", (event) => {
    /* Canvas delegates its native view switching to this button group. */
    event.stopPropagation();
    onOpen();
  });
  const restore = () => {
    const group = document.querySelector('.calendar_view_buttons[role="tablist"]');
    if (group && button.parentElement !== group) group.append(button);
  };
  const observer = new document.defaultView.MutationObserver(restore);
  observer.observe(document.body, { childList: true, subtree: true });
  restore();
  return () => {
    observer.disconnect();
    button.remove();
  };
}
function monthFromCalendarHash(hash, now = new Date()) {
  const value = new URLSearchParams(String(hash).replace(/^#/, "")).get("view_start");
  return /^\d{4}-(0[1-9]|1[0-2])(-\d{2})?$/.test(value ?? "") ? value.slice(0, 7) : monthOf(now);
}
function shiftMonth(month, amount) {
  const [year, number] = month.split("-").map(Number);
  return monthOf(new Date(year, number - 1 + amount, 1));
}
function monthInRange(month, range) {
  const required=calendarLoadingRange(month,{mode:'months',pastMonths:0,futureMonths:0});
  return Boolean(range && required.startDate >= range.startDate && required.endDate <= range.endDate);
}
const emptyPlanningState = (theme) => ({ settings: defaultSettings(), ...(theme ? { theme } : {}), estimates: {}, targets: {}, taskPreferences: defaultTaskPreferences(), allowSplitting: {}, plans: {}, warnings: [] });
function mountPlanner({ host, loadSnapshot, loadInitialTheme, storeFactory, planClientFactory, reminderClientFactory, schedulerClientFactory, subscribeStorage, initialMonth, initialView = "calendar", allowFocusAlerts = false, now = () => new Date() }) {
  const document = host.ownerDocument;
  const root = host.shadowRoot || host.attachShadow({ mode: "open" });
  let open = false;
  let opener = null;
  let month = initialMonth;
  let lastNativeMonth = initialMonth;
  let snapshot = null;
  let store = null;
  let unsubscribeStorage = null;
  let localVersion = 0;
  let userState = { starts: {}, completed: {} };
  let planningState = emptyPlanningState();
  let monthSession = {};
  let workloadSelection = {};
  let todaySession = {};
  let minuteTimer;
  let items = [];
  let importStatus = {warnings:[], invalidTime:false};
  let detailOpener = null;
  let planController = null;
  let tasksController = null;
  let loading = false;
  let refreshing = false;
  let loadingMore = false;
  let error = null;
  let selectedKey = null;
  let notice = null;
  let requestId = 0;
  let activeTab = initialView;
  let finding = false;
  let findOpener = null;
  const sheet = document.createElement('style');
  sheet.textContent = styles;
  let draftSelection = new Set();
  let saving = false;
  const actionMenuSelector='.plan-more-actions[open],.bulk-more-actions[open],.week-block-actions[open]';
  const closeOutsideMenus=event=>{
    const target=event.composedPath()[0];
    for(const menu of root.querySelectorAll(actionMenuSelector))if(!menu.contains(target))menu.open=false;
  };
  const todayDay = () => dateKey(typeof now === "function" ? now() : now, snapshot?.profile?.time_zone);
  const { el, disclosure, icon } = ui(document);
  const focusView = createFocusView({
    document, root, redraw: render, restoreControl, allowAlerts: allowFocusAlerts,
    async dispatch(expectedId, action) {
      const active = store;
      try {
        if (action.notify) {
          const result = await reminderClient?.getStatus();
          if (!open || active !== store) return;
          if (result?.status?.permission !== 'granted') {
            throw new Error('Notifications are unavailable. Uncheck the reminder to start without one.');
          }
        }
        await active.updateFocus(expectedId, action);
      } finally {
        if (open && active === store) await refreshLocal();
      }
    }
  });
  let settingsEditor = null, settingsEditorKey = "";
  let reminderClient = null, reminderUserId = null;
  let themeEditor = null, themeEditorUserId = null;
  let calendarSettingsOpen = false;
  const systemTheme = document.defaultView.matchMedia?.("(prefers-color-scheme: dark)");
  const applyAppearance = () => applyTheme(host, planningState.theme, systemTheme?.matches);
  const onSystemThemeChange = () => {
    if (open && planningState.theme?.preset === "system") applyAppearance();
  };
  function action(label, text, handler, className = "control") {
    const button = el("button", className, text);
    button.type = "button";
    setLabel(button, label);
    button.dataset.controlId = label;
    button.addEventListener("click", (event) => {
      try {
        Promise.resolve(handler(event)).catch((cause) => {
          notice = cause.message || "This change could not be saved.";
          render();
        });
      } catch (cause) {
        notice = cause.message;
        render();
      }
    });
    return button;
  }
  function resetControllers() {
    planController?.destroy(); planController = null;
    tasksController?.destroy(); tasksController = null;
    unsubscribeStorage?.(); unsubscribeStorage = null;
    settingsEditor?.dispose(); settingsEditor = null; settingsEditorKey = '';
    localVersion++;
    detailView.reset();
    focusView.reset();
    detailOpener = selectedKey = null;
    finding = false;
    findOpener = null;
    items = [];
    importStatus = {warnings:[], invalidTime:false};
    workloadSelection = {};
    todaySession = {};
    monthSession = {};
    document.defaultView.clearTimeout(minuteTimer);
  }
  async function canLeavePlan() {
    const controller = planController;
    if (!controller) return true;
    if (controller.hasPendingLeaveDecision()) return false;
    const decision = controller.requestLeave();
    if (controller.hasPendingLeaveDecision() && activeTab !== 'planner') {
      activeTab = 'planner';
      selectedKey = null;
      render();
    }
    return await decision && open && planController === controller;
  }
  async function close(force = false) {
    if (force !== true && planController && !await canLeavePlan()) return;
    resetControllers();
    open = false;
    systemTheme?.removeEventListener("change", onSystemThemeChange);
    requestId++;
    loading = false;
    refreshing = false;
    loadingMore = false;
    error = null;
    host.remove();
    document.removeEventListener("keydown", onKeyDown);
    root.removeEventListener('click',closeOutsideMenus);
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    opener = null;
  }
  function isVisibleControl(node) {
    if (!node || node.matches(':disabled') || node.getAttribute('aria-disabled') === 'true' ||
        (node.hasAttribute('tabindex') && node.tabIndex < 0)) return false;
    for (let parent = node; parent && parent !== host; parent = parent.parentElement) {
      if (parent.hidden || parent.inert) return false;
      const style = document.defaultView.getComputedStyle(parent);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
      if (parent.tagName === 'DETAILS' && !parent.open) {
        const summary = [...parent.children].find(child => child.tagName === 'SUMMARY');
        if (!summary?.contains(node)) return false;
      }
    }
    return true;
  }
  function onKeyDown(event) {
    if (event.defaultPrevented || event.isComposing) return;
    const shortcut = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';
    if (shortcut || (event.key === '/' && !root.activeElement?.matches('input, textarea, select, [contenteditable]'))) {
      event.preventDefault();
      event.stopPropagation();
      openSearch();
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      const dialog = root.querySelector('.draft-dialog');
      if (dialog) {
        dialog.querySelector('[data-dismiss]')?.click();
        return;
      }
      const menu=[...root.querySelectorAll(actionMenuSelector)].find(node=>node.contains(root.activeElement))||root.querySelector(actionMenuSelector);
      if(menu){menu.open=false;menu.querySelector('summary')?.focus();return;}
      if (root.querySelector('.detail')) {
        root.querySelector('[data-control-id="Close details"]').click();
        return;
      }
      close();
    } else if (event.key === 'Tab') {
      const scope = root.querySelector('.draft-dialog, .detail') || root;
      const controls = [...scope.querySelectorAll('button, a[href], input:not([type="hidden"]), select, textarea, summary, [tabindex]')].filter(isVisibleControl);
      const first = controls[0], last = controls.at(-1), active = root.activeElement;
      if (!controls.includes(active) || (event.shiftKey ? active === first : active === last)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    }
  }
  async function readStoreState(targetStore, fallbackPlanning = emptyPlanningState()) {
    if (targetStore.loadAll) return targetStore.loadAll();
    const [nextUserState, nextPlanningState] = await Promise.all([
      targetStore.load(),
      targetStore.loadPlanningState ? targetStore.loadPlanningState() : fallbackPlanning
    ]);
    return { userState: nextUserState, planningState: nextPlanningState };
  }
  function discardIdentity() {
    calendarSettingsOpen = false;
    reminderClient = null; reminderUserId = null;
    themeEditor = null; themeEditorUserId = null;
    resetControllers();
    snapshot = store = null;
    userState = { starts: {}, completed: {} };
    planningState = emptyPlanningState(planningState.theme);
    selectedKey = null;
    notice = null;
    renderedTab = renderedDetailKey = null;
    savedContentScroll = savedDetailScroll = 0;
  }
  async function installSnapshot(nextSnapshot, currentRequest) {
    if (!open || currentRequest !== requestId) return false;
    /* Discard the previous identity before asynchronous local storage reads, */
    /* which may fail even after Canvas has verified a different account. */
    if (snapshot && String(snapshot.profile.id) !== String(nextSnapshot.profile.id)) discardIdentity();
    const nextStore = storeFactory(nextSnapshot.profile.id);
    const { userState: nextUserState, planningState: nextPlanningState } = await readStoreState(nextStore);
    if (!open || currentRequest !== requestId) return false;
    unsubscribeStorage?.();
    unsubscribeStorage = null;
    localVersion++;
    const nextItems = normalizeItems(nextSnapshot, nextUserState);
    snapshot = nextSnapshot;
    items = nextItems;
    importStatus = snapshotImportStatus(nextSnapshot);
    store = nextStore;
    userState = nextUserState;
    planningState = nextPlanningState;
    // Best-effort loading appearance for the next page; failure cannot block calendar access.
    store.rememberAppearance?.().catch(() => {});
    draftSelection = new Set(snapshot.selectedCalendars || userState.selectedCalendars || snapshot.contexts.map((c) => c.code));
    if(reminderClientFactory&&String(reminderUserId)!==String(snapshot.profile.id)){
      reminderUserId=snapshot.profile.id;reminderClient=reminderClientFactory(reminderUserId);
    }
    const seenClient=reminderClient,seenSelection=[...draftSelection];
    Promise.resolve().then(()=>seenClient?.accountSeen({selectedCalendars:seenSelection})).catch(()=>{});
    if (subscribeStorage) {
      const scope = { hostname: document.location.hostname, userId: snapshot.profile.id };
      unsubscribeStorage = subscribeStorage(scope, (changes) => {
        if (!open || String(snapshot?.profile.id) !== String(scope.userId)) return;
        const reminderKey=`canvas-planner:${scope.hostname}:${scope.userId}:reminders:v1`;
        if(changes&&Object.keys(changes).length&&Object.keys(changes).every(key=>key===reminderKey)){void settingsEditor?.refreshReminderStatus();return;}
        const calendarKey = `canvas-planner:${scope.hostname}:${scope.userId}:calendars`;
        if (changes?.[calendarKey]) load(true);
        else refreshLocal().catch((cause) => {
          notice = cause.message;
          render();
        });
      });
    }
    return true;
  }
  async function load(force = false, options = {}) {
    const loadingConfig=normalizeCalendarLoading(planningState.settings.calendarLoading);
    const required=calendarLoadingRange(month,loadingConfig);
    const coversSemester=loadingConfig.mode!=='semester'||(snapshot?.range?.startDate<=required.startDate&&snapshot?.range?.endDate>=required.endDate);
    if (!force && snapshot && monthInRange(month, snapshot.range) && coversSemester) {
      render();
      return;
    }
    const currentRequest = ++requestId;
    loading = !snapshot?.range;
    refreshing = Boolean(snapshot?.range);
    loadingMore = false;
    error = null;
    render();
    let nextSnapshot = null;
    try {
      nextSnapshot = await loadSnapshot(month, { ...options, force: options.force ?? force, onCached: async (cached) => {
        if (!await installSnapshot(cached, currentRequest)) return;
        loading = false;
        refreshing = true;
        loadingMore = false;
        render();
      }, onPartial:async(partial)=>{
        if(!await installSnapshot(partial,currentRequest))return;
        loading=false;refreshing=true;loadingMore=true;render();
      } });
      if (!await installSnapshot(nextSnapshot, currentRequest)) return;
      loading = false;
      refreshing = false;
      loadingMore = false;
      render();
    } catch (cause) {
      if (!open || currentRequest !== requestId) return;
      loading = false;
      refreshing = false;
      loadingMore = false;
      error = cause instanceof Error ? cause.message : "Could not load Canvas calendar.";
      const metadata = cause?.snapshot;
      if (metadata && (!snapshot?.range || String(snapshot.profile.id) !== String(metadata.profile.id))) {
        try {
          if (!await installSnapshot(metadata, currentRequest)) return;
        } catch (localCause) {
          discardIdentity();
          error = `${error} Could not read local planning data: ${localCause.message}`;
        }
      } else if (cause?.code === "AUTH" || cause?.invalidateIdentity || !snapshot) {
        discardIdentity();
      }
      render();
    }
  }
  const combinedState = () => ({ ...planningState, completed: userState.completed });
  const historyFacts = () => ({ now: typeof now === "function" ? now() : now, timeZone: snapshot?.profile.time_zone });
  function currentItems() {
    const state = combinedState(), facts = historyFacts();
    return items.filter(item => !isHistoricalTask(item, state, facts));
  }
  function openSearch() {
    if (finding || focusView.isOpen() || !snapshot || loading || selectedKey || root.querySelector('.draft-dialog')) return;
    findOpener = root.activeElement?.dataset.controlId;
    finding = true;
    render();
  }
  function searchOverlay() {
    const previous = root.querySelector('.quick-find');
    return createQuickFind({
      document, items, state: combinedState(), ...historyFacts(),
      query: previous?.querySelector('input').value,
      selectedKey: previous?.querySelector('[aria-selected=true]')?.dataset.key,
      onChoose(key) {
        finding = false;
        showDetails(key);
        detailOpener = findOpener || 'Search all calendars';
      },
      onClose() {
        finding = false;
        render();
        restoreControl(findOpener || 'Search all calendars');
      }
    });
  }
  function restoreControl(id) {
    const control = [...root.querySelectorAll('[data-control-id]')].find(node => node.dataset.controlId === id);
    if (isVisibleControl(control)) control.focus({preventScroll: true});
  }
  function showDetails(key) {
    detailOpener = root.activeElement?.dataset.controlId;
    selectedKey = key;
    notice = null;
    render();
  }
  function taskListController() {
    const data = { items, state: combinedState(), contexts: snapshot.contexts.filter((context) => (snapshot.selectedCalendars || snapshot.contexts.map((c) => c.code)).includes(context.code)), loadedRange: snapshot.range };
    if (!tasksController) {
      const capturedStore = store;
      const capturedUser = snapshot.profile.id;
      let controller;
      const verifyAccount = () => {
        if (!open || String(snapshot?.profile.id) !== String(capturedUser) || tasksController !== controller) throw new Error("Canvas account changed. Open the planner again.");
      };
      controller = createTasksController({
        document,
        ...data,
        now,
        timeZone: snapshot.profile.time_zone || Intl.DateTimeFormat().resolvedOptions().timeZone,
        onOpenItem: showDetails,
        onPreferences: async (value) => {
          verifyAccount();
          await capturedStore.setTaskPreferences?.(value);
        },
        onApply: async (keys, patch) => {
          verifyAccount();
          const token = await capturedStore.applyTaskBatch(keys, patch);
          verifyAccount();
          await refreshLocal();
          return token;
        },
        onUndo: async (token) => {
          verifyAccount();
          const result = await capturedStore.undoTaskBatch(token);
          verifyAccount();
          await refreshLocal();
          return result;
        },
        onLoadRange: async (range) => {
          verifyAccount();
          await ensurePlanRange(range);
          verifyAccount();
        }
      });
      tasksController = controller;
    } else tasksController.setData(data, { render: false });
    return tasksController;
  }
  async function showTasks(preset = 'all') {
    await changeTab("tasks");
    if (activeTab === "tasks" && snapshot) {
      taskListController().showPreset(preset);
    }
  }
  const showOverdue = () => showTasks('overdue');
  const monthRange = () => ({ startDate: `${month}-01`, endDate: addDays(`${shiftMonth(month, 1)}-01`, -1) });
  async function refreshLocal() {
    const token = ++localVersion;
    const capturedStore = store;
    const previousLoading=JSON.stringify(planningState.settings.calendarLoading);
    const { userState: nextUser, planningState: nextPlanning } = await readStoreState(capturedStore, planningState);
    if (!open || token !== localVersion || store !== capturedStore) return;
    items = normalizeItems(snapshot, nextUser);
    userState = nextUser;
    planningState = nextPlanning;
    render();
    if(previousLoading!==JSON.stringify(planningState.settings.calendarLoading))await load(true);
  }
  async function mutateLocal(operation) {
    notice = null;
    try {
      await operation();
      await refreshLocal();
      return true;
    } catch (cause) {
      notice = cause.message || "Could not save this change. Try again.";
      render();
      return false;
    }
  }
  async function completeItem(key, value) {
    return mutateLocal(() => store.setCompleted(key, value));
  }
  async function updateToday(item) {
    const session = todaySession;
    if (session.pending) return;
    session.pending = true;
    session.message = null;
    const activeStore = store;
    try {
      if (item) {
        const token = await activeStore.applyTaskBatch([item.key], {completed: true});
        session.undo = {token, item};
        session.key = null;
      } else {
        const result = await activeStore.undoTaskBatch(session.undo.token);
        if (result.skipped) session.message = 'A newer edit was kept.';
        else session.key = session.undo.item.key;
        session.undo = null;
      }
      if (session === todaySession) await refreshLocal();
    } catch (error) {
      session.message = error.message || 'Could not save this change. Try again.';
    } finally {
      session.pending = false;
      if (session === todaySession) render();
    }
  }
  const unverified = () => Boolean(refreshing || error || importStatus.invalidTime || snapshot?.unavailableCalendars?.length || snapshot?.selectedCalendars?.length === 0);
  function todayPage() {
    const {now: instant, timeZone} = historyFacts();
    const now = new Date(instant);
    const plans = planningState.plans;
    const plan = selectTodayPlan(plans, dateKey(now, timeZone), planController?.selectedPlanId());
    const session = todaySession;
    if (!selectedKey && !finding && !focusView.isOpen()) {
      minuteTimer = document.defaultView.setTimeout(render, 60000 - (now.getTime() % 60000));
      minuteTimer?.unref?.();
    }
    return renderToday({
      document, items, state: combinedState(), now, timeZone: timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone,
      loadedRange: snapshot.range, plan, refreshing, unverified: unverified(), session,
      noSelection: snapshot.selectedCalendars?.length === 0, onSettings: () => changeTab('settings'),
      onSelect(key) {
        todaySession.key = key;
        render();
        root.querySelector('.study-next')?.scrollIntoView?.({block: 'nearest'});
      },
      onOpen: showDetails, onComplete: updateToday, onUndo: () => updateToday(),
      onFocus: store.updateFocus && focusView.show,
      onAdd: planController?.hasPendingWork() ? null : async proposal => {
        if (session !== todaySession) return;
        await changeTab('planner');
        if (session === todaySession && activeTab === 'planner') planController?.addSuggestion(proposal);
      },
      async onPlanner() {
        await changeTab('planner');
        if (plan && session === todaySession && activeTab === 'planner') await planController?.openSavedPlan(plan.id);
      },
      onTasks: () => showTasks(),
      onOverdue: showOverdue, onToday: () => navigate(todayDay().slice(0, 7))
    });
  }
  async function ensurePlanRange(range) {
    const userId = snapshot?.profile.id;
    if (!snapshot?.range || snapshot.range.startDate > range.startDate || snapshot.range.endDate < range.endDate) {
      const requestRange = { startDate: snapshot?.range?.startDate < range.startDate ? snapshot.range.startDate : range.startDate, endDate: snapshot?.range?.endDate > range.endDate ? snapshot.range.endDate : range.endDate };
      await load(true, { range: requestRange });
    }
    if (!open || error || snapshot?.profile.id !== userId) throw new Error(error || "Canvas account changed. Open the planner again.");
    return { items, state: planningState, completed: userState.completed, loadedRange: snapshot.range };
  }
  async function navigate(nextMonth) {
    detailView.reset();
    month = nextMonth;
    workloadSelection.day = null;
    selectedKey = null;
    monthSession = {ranges: monthSession.ranges};
    await load();
  }
  const detailView = createTaskDetailView({
    document,
    getData: () => ({ userState, planningState, notice, timeZone: snapshot?.profile.time_zone }),
    onStart: (key, day) => mutateLocal(() => store.setStart(key, day)),
    onEstimate: (key, minutes) => mutateLocal(() => store.setEstimate(key, minutes)),
    onTarget: (key, target) => mutateLocal(() => store.applyTaskBatch([key], { target })),
    onAllowSplitting: (key, value) => mutateLocal(() => store.setAllowSplitting(key, value)),
    onComplete: completeItem,
    get onFocus() { return store?.updateFocus && focusView.show; },
    onClose: () => {
      selectedKey = null;
      notice = null;
      render();
      restoreControl(detailOpener);
      detailOpener = null;
    }
  });
  let renderedTab = null, renderedMonth = null, renderedDetailKey = null;
  let savedContentScroll = 0, savedDetailScroll = 0, renderedLoading = false;
  async function changeTab(tab) {
    if (tab !== "planner" && tab !== "settings" && planController && !await canLeavePlan()) return;
    if (activeTab !== tab) detailView.reset();
    activeTab = tab;
    selectedKey = null;
    notice = null;
    if (tab === "settings") draftSelection = new Set(snapshot.selectedCalendars || userState.selectedCalendars || snapshot.contexts.map((context) => context.code));
    render();
  }
  function settings() {
    const panel = el("section", "settings");
    const heading = el('div','settings-heading');
    heading.append(el('h2','','Settings'));
    if (snapshot.profile.time_zone) {
      const zone = el('span','settings-zone');
      zone.append(icon('clock'),el('span','',snapshot.profile.time_zone,true));
      heading.append(zone);
    }
    const general=el('section','general-settings');
    const generalHeading = el('div','settings-group-heading');
    generalHeading.append(icon('palette','ui-icon setting-icon'),el('h3','','Appearance'),el('span','hint','Saved automatically'));
    general.append(generalHeading);
    const calendars=disclosure('Choose calendars','calendar-selection settings-section',`${draftSelection.size} selected`,'calendar');
    calendars.open=calendarSettingsOpen||snapshot.selectedCalendars?.length===0;
    calendars.append(el('p','hint','Only selected calendars will be loaded. Your selection is saved for this Canvas account.'));
    panel.append(heading,general,calendars);
    const tools = el("div", "settings-actions");
    tools.append(
      action("Select all calendars", "Select all calendars", () => {
        draftSelection = new Set(snapshot.contexts.map((context) => context.code));
        render();
      }),
      action("Deselect all calendars", "Deselect all calendars", () => {
        draftSelection.clear();
        render();
      }),
      action("Deselect unavailable calendars", "Deselect unavailable calendars", () => {
        for (const code of snapshot.unavailableCalendars || []) draftSelection.delete(code);
        render();
      })
    );
    if(!snapshot.unavailableCalendars?.length)tools.lastElementChild.remove();
    calendars.append(tools);
    for (const context of snapshot.contexts) {
      const row = el("label", "calendar-choice");
      const input = el("input");
      input.type = "checkbox";
      input.checked = draftSelection.has(context.code);
      input.dataset.contextCode = context.code;
      setLabel(input, `Load ${context.name || context.code}`);
      input.addEventListener("change", () => {
        if (input.checked) draftSelection.add(context.code);
        else draftSelection.delete(context.code);
        setText(calendars.querySelector('.disclosure-value'),`${draftSelection.size} selected`);
      });
      const label = el("div");
      label.append(el("span", "", context.name || context.code, true));
      const kind = context.code.split("_")[0];
      if(kind!=='course'||snapshot.unavailableCalendars?.includes(context.code))label.append(el("p", "hint", `${{ user: "Personal", course: "Course", group: "Group", account: "Account" }[kind] || "Calendar"}${snapshot.unavailableCalendars?.includes(context.code) ? " \xB7 Canvas denied access" : ""}`));
      row.append(input, label);
      calendars.append(row);
    }
    const save = action("Save calendar selection", saving ? "Saving\u2026" : "Save calendar selection", async () => {
      if (saving) return;
      const userId = snapshot.profile.id;
      const selection = [...draftSelection];
      if (planController && !await canLeavePlan()) return;
      if (!open || snapshot?.profile.id !== userId || saving) return;
      saving = true;
      try {
        await store.setSelectedCalendars(selection);
        if (!open || snapshot?.profile.id !== userId) return;
        activeTab = "calendar";
        selectedKey = null;
        monthSession = {ranges: monthSession.ranges};
        await load(true);
      } catch {
        notice = "Could not save your calendar selection. Please try again.";
      } finally {
        saving = false;
        render();
      }
    });
    save.disabled = saving;
    const calendarActions=el('div','settings-actions');calendarActions.append(save);
    const retry = action("Retry unavailable calendars", "Retry calendar access", () => load(true, { retryUnavailable: true }), 'text-button');
    setLabel(retry,'Retry calendar access');
    calendarActions.append(retry);
    calendars.append(calendarActions);
    const languageField = el("label", "field", "Language / \u8BED\u8A00");
    const languageSelect = ui(document).select("Interface language", [["en", "English", true], ["zh-CN", "\u7B80\u4F53\u4E2D\u6587", true]], planningState.settings.language || "en");
    const languageNotice = el("p", "hint");
    languageSelect.addEventListener("change", async () => {
      const value = languageSelect.value;
      languageSelect.disabled = true;
      try {
        await store.setLanguage(value);
        await refreshLocal();
      } catch (cause) {
        languageSelect.value = getLanguage(document);
        setText(languageNotice, cause.message || "Could not save language. Please try again.");
      } finally {
        languageSelect.disabled = false;
      }
    });
    languageField.append(languageSelect);
    general.append(languageField, languageNotice);
    if (!themeEditor || themeEditorUserId !== snapshot.profile.id) {
      themeEditorUserId = snapshot.profile.id;
      const capturedStore = store;
      const capturedUser = snapshot.profile.id;
      const current = () => open && themeEditor === editor && String(snapshot?.profile.id) === String(capturedUser);
      const editor = createThemeSettings({ document, value: planningState.theme, scope:planningState.themeScope, onSave: async (theme) => {
        await capturedStore.setTheme(theme);
        if (!current()) return;
        // A different page may have saved a newer choice before this write returned.
        await refreshLocal();
        if (current()) return planningState.theme;
      }, onSaveScope:async(scope)=>{
        await capturedStore.setThemeScope(scope);
        if(!current())return;
        await refreshLocal();
        if(current())return planningState.themeScope;
      } });
      themeEditor = editor;
    }
    themeEditor.update(planningState.theme,planningState.themeScope);
    localizeTree(themeEditor.element);
    general.append(themeEditor.element);
    const settingsSignature = (value) => JSON.stringify([snapshot.profile.id, month, snapshot.contexts, { ...value, language: void 0 }]);
    const signature = settingsSignature(planningState.settings);
    if (!settingsEditor || settingsEditorKey !== signature) {
      settingsEditor?.dispose();
      settingsEditorKey = signature;
      const capturedUser=snapshot.profile.id;
      const editor = renderPlanningSettings({ document, state: planningState, contexts: snapshot.contexts, currentMonth:month, reminderClient, onSave: async (settings2) => {
        const current=()=>open&&settingsEditor===editor&&String(snapshot?.profile.id)===String(capturedUser);
        if(!current())throw new Error('Canvas account changed. Open the planner again.');
        const capturedStore=store;
        const previousKey = settingsEditorKey;
        /* Keep this form when the storage notification installs our own save. */
        settingsEditorKey = settingsSignature(settings2);
        try {
          await capturedStore.setSettings(settings2);
          if(!current())return;
          await refreshLocal();
        } catch (cause) {
          if(current())settingsEditorKey = previousKey;
          throw cause;
        }
      } });
      settingsEditor=editor;
    }
    localizeTree(settingsEditor);
    panel.append(settingsEditor);
    if (notice) panel.append(el("p", "notice", notice));
    return panel;
  }
  function render() {
    if (!open) return;
    document.defaultView.clearTimeout(minuteTimer);
    const oldCalendars=root.querySelector('.calendar-selection');if(oldCalendars)calendarSettingsOpen=oldCalendars.open;
    const preserveScroll = renderedTab === activeTab && renderedMonth === month;
    if (!preserveScroll) savedContentScroll = 0;
    else if (!renderedLoading) savedContentScroll = root.querySelector(".content")?.scrollTop || 0;
    const previousDetail = root.querySelector(".detail");
    if (renderedDetailKey !== selectedKey) savedDetailScroll = 0;
    else if (previousDetail) savedDetailScroll = previousDetail.scrollTop;
    // The short loading screen clamps browser scroll. Keep the last full view's position.
    const loadingScreen = loading && !snapshot?.range && !planController?.hasPendingLeaveDecision();
    const focused = root.activeElement;
    const focusId = focused?.dataset?.controlId || focused?.getAttribute("aria-label");
    const selection = focused?.selectionStart;
    setLanguage(document, planningState.settings.language);
    applyAppearance();
    const entry = document.querySelector("[data-planning-entry]");
    if (entry) {
      setText(entry, "Planning");
      localizeTree(entry);
    }
    const backdrop = el("div", "backdrop");
    const shell = el("section", "shell");
    shell.setAttribute("role", "dialog");
    shell.setAttribute("aria-modal", "true");
    shell.lang = getLanguage(document);
    setLabel(shell, "Planning calendar");
    shell.append(renderNavigation({
      document, activeTab, disabled: loading || saving || !snapshot, action, changeTab,
      find: openSearch, refresh: () => load(true), close
    }));
    const body = el("div", "content");
    body.id = "planner-panel";
    body.setAttribute("role", "tabpanel");
    body.setAttribute('aria-labelledby',`planner-tab-${activeTab}`);
    if (activeTab === 'calendar' || activeTab === 'workload') {
      body.append(renderMonthNav({
        document, month, action, onShift: amount => navigate(shiftMonth(month, amount)),
        onToday: () => navigate(todayDay().slice(0, 7))
      }));
    }
    if (loadingScreen) {
      const status=el('div','status calendar-loading');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
      const title=el('div','loading-title'),spinner=el('span','loading-spinner');spinner.setAttribute('aria-hidden','true');
      title.append(spinner,el('span','','Loading Canvas calendar\u2026'));status.append(title);
      const skeleton=el('div','calendar-skeleton');skeleton.setAttribute('aria-hidden','true');
      for(let i=0;i<35;i++){const cell=el('div','skeleton-day');cell.append(el('span','skeleton-date'),el('span','skeleton-event'));skeleton.append(cell);}
      status.append(skeleton);body.append(status);
    }
    else if (activeTab === "settings" && snapshot) body.append(settings());
    else if (error && !snapshot?.range && (activeTab !== "planner" || !snapshot)) {
      const status = el("div", "status error");
      status.append(el("p", "", error), action("Retry loading", "Retry", () => load(true, { retryUnavailable: true })));
      body.append(status);
    } else if (snapshot) {
      if (refreshing) {
        const updating=el('p','calendar-updating');updating.setAttribute('role','status');updating.setAttribute('aria-live','polite');
        const spinner=el('span','loading-spinner');spinner.setAttribute('aria-hidden','true');
        updating.append(spinner,el('span','',loadingMore?'Loading remaining calendar months\u2026 Current month is ready.':'Updating Canvas calendar\u2026 Showing cached data.'));body.append(updating);
      }
      if (error) {
        const status = el("div", "status error");
        status.append(el("p", "", `${error} Showing your last loaded data; refresh to verify current deadlines.`), action("Retry loading", "Retry", () => load(true, { retryUnavailable: true })));
        body.append(status);
      }
      for (const warning of [...(snapshot.warnings || []), ...importStatus.warnings]) {
        const message = el("p", "notice", warning);
        message.setAttribute("role", "status");
        body.append(message);
      }
      for (const warning of planningState.warnings) body.append(el("p", "notice", warning));
      if (activeTab === "calendar") {
        const pressure = workloadSummary(items, combinedState(), { now: typeof now === "function" ? now() : now, timeZone: snapshot.profile.time_zone, range: monthRange() });
        const todaySummary = el("div", "today-summary");
        todaySummary.append(el('span','',`Today · ${pressure.today.tasks} remaining`));
        if (pressure.overdue.length) todaySummary.append(action("View overdue homework", `${pressure.overdue.length} overdue`, showOverdue, 'overdue-shortcut'));
        body.querySelector('.month-nav').append(todaySummary);
      }
      if (activeTab === 'today') body.append(todayPage());
      else if (activeTab === "tasks") body.append(taskListController().render());
      else if (activeTab === "workload") body.append(renderWorkloadView({
        document, items: currentItems(), state: combinedState(), range: monthRange(), ...historyFacts(),
        selection: workloadSelection, onOpenItem: showDetails, onComplete: completeItem
      }));
      else if (activeTab === "planner") {
        const data = { items, state: planningState, completed: userState.completed, loadedRange: snapshot.range, unverified: unverified() };
        if (!planController) {
          planController = createPlannerController({ document, ...data, planClient: planClientFactory?.(snapshot.profile.id) || { save: async () => ({ ok: false, message: "Plan storage is unavailable." }), remove: async () => ({ ok: false, message: "Plan storage is unavailable." }) }, now, schedulerClient: schedulerClientFactory?.(snapshot.profile.id), timeZone: snapshot.profile.time_zone || Intl.DateTimeFormat().resolvedOptions().timeZone, onOpenItem: showDetails, onComplete: completeItem, onReloadPlans: () => store.loadPlanningState(), ensureRange: ensurePlanRange });
        } else planController.setData(data, { render: false });
        body.append(planController.render());
      } else body.append(renderMonth({
        document, month, items: currentItems(), state: combinedState(), today: todayDay(), selectedKey,
        timeZone: snapshot.profile.time_zone, session: monthSession, redraw: render,
        preferredPlanId:planController?.selectedPlanId(), unverified:unverified(),
        async onStudyBlock(id,day,blockId) {
          await changeTab('planner');
          if (open && activeTab === 'planner') await planController?.openSavedPlan(id,{day,blockId});
        },
        onOpenItem: showDetails, onComplete: completeItem
      }));
      if (activeTab !== 'today' && snapshot.selectedCalendars?.length === 0) body.append(el("p", "hint", "No calendars selected. Choose calendars in Settings."));
    }
    if (notice && activeTab !== "settings" && !selectedKey) body.append(el("p", "notice", notice));
    shell.append(body);
    if (snapshot && selectedKey && !loadingScreen && (!error || snapshot?.range)) {
      const selected = items.find((item) => item.key === selectedKey);
      if (selected) shell.append(detailView.render(selected));
    }
    backdrop.append(shell);
    if (finding && snapshot) {
      shell.inert = true;
      backdrop.append(searchOverlay());
    }
    root.replaceChildren(sheet, backdrop);
    const panel = root.querySelector(".detail");
    const focusing = snapshot && focusView.mount({shell, backdrop, session:planningState.focus, items, focusId});
    if (root.querySelector('.draft-dialog')) {
      root.querySelector('.draft-dialog [data-dismiss]:enabled')?.focus({preventScroll:true});
    } else if (!focusing && finding) {
      const field = root.querySelector('.quick-find input');
      field.focus({preventScroll: true});
      if (selection != null) field.setSelectionRange(selection, selection);
    } else if (!focusing && panel && renderedDetailKey !== selectedKey) {
      panel.querySelector('[data-control-id="Close details"]').focus({preventScroll: true});
    } else if (!focusing && focusId) {
      const target = [...root.querySelectorAll("[data-control-id],[aria-label]")].find((n) => (n.dataset.controlId || n.getAttribute("aria-label")) === focusId);
      if (isVisibleControl(target)) target.focus({ preventScroll: true });
      if (selection != null && target?.type === "text") target.setSelectionRange(selection, selection);
    }
    if (!root.activeElement) root.querySelector('[data-control-id="Close planning calendar"]')?.focus({ preventScroll: true });
    body.scrollTop = savedContentScroll;
    if (panel) panel.scrollTop = savedDetailScroll;
    renderedLoading = loadingScreen;
    renderedTab = activeTab;
    renderedMonth = month;
    renderedDetailKey = selectedKey;
  }
  function syncNativeMonth(nextMonth) {
    if (!nextMonth) return;
    // Reopening from the same Canvas month preserves navigation inside Planning.
    if (nextMonth !== lastNativeMonth) month = nextMonth;
    lastNativeMonth = nextMonth;
  }
  async function show(nextMonth) {
    if (open) return;
    opener = document.activeElement;
    while (opener?.shadowRoot?.activeElement) opener = opener.shadowRoot.activeElement;
    if (nextMonth) {
      detailView.reset();
      syncNativeMonth(nextMonth);
      activeTab = month === todayDay().slice(0, 7) ? initialView : "calendar";
      selectedKey = null;
      monthSession = {ranges: monthSession.ranges};
    }
    open = true;
    const openingRequest = ++requestId;
    /* The loader owns the cache and verifies identity before returning it. */
    snapshot = null;
    systemTheme?.addEventListener("change", onSystemThemeChange);
    document.addEventListener("keydown", onKeyDown);
    root.addEventListener('click',closeOutsideMenus);
    try {
      // Read local appearance before mounting anything that could paint a light frame.
      const theme = await loadInitialTheme?.();
      if (!open || requestId !== openingRequest) return;
      planningState.theme = theme || planningState.theme || defaultTheme();
    } catch {
      // A preference read failure should still allow Canvas to load and offer retry.
      if (!open || requestId !== openingRequest) return;
    }
    applyAppearance();
    document.body.append(host);
    await load(true, { force: false });
  }
  async function toggle(nextMonth) {
    if (open) {
      await close();
      return;
    }
    syncNativeMonth(nextMonth);
    await show();
  }
  return { show, toggle, destroy: () => close(true) };
}
export {
  monthFromCalendarHash,
  mountCalendarEntry,
  mountPlanner,
  nativeCalendarSelection
};
