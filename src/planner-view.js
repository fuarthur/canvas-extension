import { setLanguage, getLanguage, setLabel, setText, translate } from "./i18n.js";
import { isHistoricalTask } from "./tasks.js";
import { ui, newId, formatMinutes } from "./ui.js";
import { dateKey, addDays } from "./dates.js";
import { createPlan, copyPlan, updatePlan, snapshotTask, planSeries, comparePlans, intervalDays, resolvePlanTasks, taskUrgency, planFingerprint } from "./plans.js";
import { resolveEstimate } from "./estimates.js";
import { nonSplitThreshold } from "./planning-settings.js";
import { validatePlan, suggestSegment, fixedFacts } from "./plan-validation.js";
import { renderPlannerWeek, weekStart, HOUR_HEIGHT } from "./planner-week-view.js";
import { renderLineChart } from "./chart-view.js";
import { renderScheduleEditor } from "./settings-view.js";
import { renderPlanEditor } from "./plan-editor-view.js";
import {renderProgress} from './progress-view.js';
import {renderPlanStart} from './plan-start-view.js';
import {draftSuggestedTime, selectTodayPlan} from './today.js';
import {remainingBlocks, renderStudyBlocks, downloadStudyCalendar} from './study-blocks.js';
function renderPlanComparison({ document, plans, facts }) {
  const { el, select } = ui(document);
  const panel = el("section", "plan-comparison"), chart = el("div"), summary = el("div", "summary-cards");
  let metric = "minutes", mode = "remaining";
  const draw = () => {
    const result = comparePlans(plans, facts, { metric, mode });
    chart.replaceChildren(renderLineChart({ document, series: result.series, metric }));
    summary.replaceChildren();
    for (const item of result.summaries) {
      const card = el("div", "summary-card");
      card.append(el("strong", "", item.name, true), el("span", "", `${formatMinutes(item.totalMinutes)} total · ${formatMinutes(item.peakMinutes)} peak`), el("span", "hint", `${formatMinutes(item.unassignedMinutes)} unassigned · ${item.deadlineConflicts} deadline conflicts · ${item.unknownTasks} unavailable tasks`));
      summary.append(card);
    }
  };
  panel.append(el("h3", "", "Compare plans"), select("Comparison metric", [["minutes", "Estimated hours"], ["tasks", "Tasks"]], metric, (v) => { metric = v; draw(); }), select("Comparison mode", [["remaining", "Current remaining"], ["saved", "Saved arrangements"]], mode, (v) => { mode = v; draw(); }), summary, chart);
  draw();
  return panel;
}
function createPlannerController(options) {
  const { document, planClient, onOpenItem, onComplete, onDirtyChange } = options;
  const { el, button, input, field, select, disclosure } = ui(document);
  const root = el("section", "planner-workbench");
  const compact = document.defaultView.matchMedia?.('(max-width: 1040px)');
  let agenda;
  const onResize = () => { if (root.isConnected) draw(); };
  compact?.addEventListener?.('change',onResize);
  let data = { items: options.items, state: options.state, loadedRange: options.loadedRange, completed: options.completed || {}, unverified: options.unverified };
  let archives = { ...data.state.plans };
  let draft = Object.values(archives).sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))[0];
  draft = draft ? structuredClone(draft) : null;
  let dirty = false, notice = "", conflict = false, editing = null, prompt = null, saving = false, destroyed = false;
  let filters = { query: "", course: "all", sort: "dueAsc", group: false, status: "all" };
  let taskPage=0,scheduledPage=0,visibleWeek=null,weekScroll=9*HOUR_HEIGHT,weekScrollLeft=0,poolScroll=0,dropNotice='';
  const showDay=day=>{visibleWeek=weekStart(day);};
  let generation = null;
  const compared = new Set();
  const completionStates = new Map();
  let chartMetric = "minutes";
  let drawFacts, drawResolved, drawSeries, segmentsByDay, minutesByTask, lastEndByTask;
  const now = () => new Date(typeof options.now === "function" ? options.now() : options.now);
  const today = () => dateKey(now(), options.timeZone);
  const facts = () => ({ items: data.items, completed: data.completed, now: now().toISOString(), loadedRange: data.loadedRange, state: data.state });
  const mark = (value) => {
    dirty = value;
    const preview = generation?.result;
    root.querySelector('[data-control-id="Save plan"]')?.classList.toggle('primary',dirty&&!preview);
    root.querySelector('[data-control-id="Generate balanced plan"]')?.classList.toggle('primary',!dirty&&!preview);
    if (dirty) root.querySelector('.export-calendar')?.remove();
    onDirtyChange?.(value);
  };
  async function setCompletion(key, value) {
    const task = data.items.find(item => item.key === key) || draft?.tasks[key];
    if (!onComplete || task?.canvasCompleted || completionStates.get(key)?.saving) return;
    const initiatingFocus = document.activeElement?.shadowRoot?.activeElement || document.activeElement;
    const restoreEditorFocus = ['Complete task in editor', 'Reopen task in editor'].includes(initiatingFocus?.dataset?.controlId);
    completionStates.set(key, { saving: true });
    draw();
    try {
      const result = await onComplete(key, value);
      if (result === false) throw new Error('Could not save this change. Try again.');
      data.completed = { ...data.completed, [key]: value };
      data.items = data.items.map(item => item.key === key ? { ...item, completed: Boolean(value || item.canvasCompleted) } : item);
      completionStates.delete(key);
    } catch (error) {
      completionStates.set(key, { saving: false, error: error?.message || 'Could not save this change. Try again.' });
    }
    if (destroyed) return;
    draw();
    const focused = document.activeElement?.shadowRoot?.activeElement || document.activeElement;
    if (restoreEditorFocus && editing?.itemKey === key && (!focused || focused === document.body || focused === root.getRootNode().host)) {
      root.querySelector('.plan-completion-button')?.focus({ preventScroll: true });
    }
  }
  const change = (operation) => {
    try {
      draft = updatePlan(draft, operation);
      if(operation.type==='addSegment')showDay(dateKey(operation.segment.startAt,draft.timeZone));
      if(operation.type==='updateSegment'){const at=operation.patch.startAt||draft.segments.find(s=>s.id===operation.id)?.startAt;if(at)showDay(dateKey(at,draft.timeZone));}
      if (operation.type === "configure") includeCurrentTasks();
      mark(true);
      notice = "";
      draw();
    } catch (error) {
      notice = error.message;
      draw();
    }
  };
  const finishPrompt = (value) => {
    const previous = prompt;
    prompt = null;
    draw();
    if (!value) {
      const fallback = root.querySelector('[data-control-id="Save plan"]');
      const target = [...root.querySelectorAll('[data-control-id]')].find(node => node.dataset.controlId === previous?.opener);
      (target || fallback)?.focus({preventScroll:true});
    }
    previous?.resolve?.(value);
  };
  async function save() {
    if (!draft || saving || generation?.result) return false;
    const sent = structuredClone(draft);
    saving = true;
    draw();
    let result;
    try {
      result = await planClient.save(sent, sent.revision);
    } catch (error) {
      result = { ok: false, message: error.message };
    }
    if (destroyed) return false;
    saving = false;
    let clean = false;
    if (result?.ok) {
      archives[result.plan.id] = result.plan;
      data.state.plans[result.plan.id] = result.plan;
      if (draft?.id === sent.id) {
        clean = JSON.stringify(draft) === JSON.stringify(sent);
        draft = clean ? structuredClone(result.plan) : { ...draft, revision: result.plan.revision, updatedAt: result.plan.updatedAt };
        mark(!clean);
        conflict = false;
      }
      notice = clean ? "Plan saved." : "Earlier changes saved. Your newer edits still need saving.";
    } else {
      notice = result?.message || "Could not save your plan.";
      conflict = result?.code === "CONFLICT";
      if (prompt?.kind === 'leave') prompt.error = notice;
    }
    draw();
    return Boolean(result?.ok && clean);
  }
  function includeCurrentTasks() {
    if (!draft) return;
    for (const item of data.items) {
      const eligible = item.type === "assignment" ? item.endDay <= draft.range.endDate : item.startDay <= draft.range.endDate && item.endDay >= draft.range.startDate;
      if (eligible && !item.completed && !data.completed[item.key] && !isHistoricalTask(item, data.state, { now: now(), timeZone: options.timeZone }) && !draft.tasks[item.key]) {
        draft = updatePlan(draft, { type: "addTask", task: snapshotTask(item, { ...data.state, completed: data.completed }) });
        mark(true);
      }
    }
  }
  function discard() {
    draft = draft && archives[draft.id] ? structuredClone(archives[draft.id]) : null;
    mark(false);
    conflict = false;
    notice = '';
    editing = null;
  }
  function requestLeave() {
    if (generation && !generation.result) cancelGeneration();
    if (!dirty) return Promise.resolve(true);
    if (prompt?.kind === "leave") return prompt.promise;
    if (prompt) return Promise.resolve(false);
    let resolve;
    const promise = new Promise((r) => {
      resolve = r;
    });
    const active = root.getRootNode().activeElement;
    prompt = { kind: "leave", resolve, promise, opener:root.contains(active) ? active.dataset.controlId : null };
    draw();
    return promise;
  }
  async function openSavedPlan(id, {day, blockId} = {}) {
    if (!id || !archives[id] || destroyed) return;
    if (id !== draft?.id) {
      if (!await requestLeave() || destroyed || !archives[id]) return;
      draft = structuredClone(archives[id]);
      visibleWeek = null;
      taskPage = scheduledPage = 0;
      editing = null;
      notice = '';
    } else if (!day) return;
    if (day) showDay(day);
    draw();
    if (blockId) {
      const block = [...root.querySelectorAll('[data-segment-id]')].find(node => node.dataset.segmentId === blockId);
      block?.querySelector('.week-block-title')?.focus({preventScroll:true});
      block?.scrollIntoView?.({block:'nearest',inline:'nearest'});
    }
  }
  async function newPlan() {
    if (!await requestLeave() || destroyed) return false;
    const day = today();
    draft = createPlan({ id: newId("plan"), name: translate(document, "New plan"), items: data.items, state: { ...data.state, completed: data.completed }, startDate: day, endDate: addDays(day, data.state.settings.schedule.horizonDays - 1), timeZone: options.timeZone, now: now() });
    mark(true);
    notice = "";
    editing = null;
    visibleWeek=null;taskPage=0;scheduledPage=0;
    draw();
    return true;
  }
  function arrange(itemKey, day = today(), segmentId, addImmediately = false, startTime) {
    const item = data.items.find((i) => i.key === itemKey);
    if (!draft || !item && !draft.tasks[itemKey]) return;
    if (!draft.tasks[itemKey] && item?.type !== 'event') {
      draft = updatePlan(draft, { type: "addTask", task: snapshotTask(item, { ...data.state, completed: data.completed }) });
      mark(true);
    }
    editing = { itemKey, day: day < draft.range.startDate ? draft.range.startDate : day > draft.range.endDate ? draft.range.endDate : day, segmentId, startTime };
    showDay(editing.day);dropNotice='';
    if (addImmediately) {
      const used = draft.segments.filter((s) => s.itemKey === itemKey).reduce((n, s) => n + (Date.parse(s.endAt) - Date.parse(s.startAt)) / 6e4, 0);
      const result = suggestSegment(draft, itemKey, { day: editing.day, startTime, minutes: Math.max(1, draft.tasks[itemKey].estimateMinutes - used) }, facts());
      if (result.segment) {
        draft = updatePlan(draft, { type: "addSegment", segment: result.segment });
        mark(true);
        editing.segmentId = result.segment.id;
        editing.addedOnDrop = true;
      } else editing.initialIssues = result.issues;
    }
    draw();
  }
  function dropOnWeek(event,day,startTime){
    const id=event.dataTransfer?.getData('application/x-canvas-planner-segment');
    if(id){
      const segment=draft.segments.find(s=>s.id===id);if(!segment)return;
      const task=drawResolved.tasks[segment.itemKey];
      if(segment.loggedAt)return;
      if(segment.locked||task?.completed){dropNotice='Unlock the block before moving it. Completed blocks cannot move.';draw();return;}
      const base=updatePlan(draft,{type:'removeSegment',id});
      const result=suggestSegment(base,segment.itemKey,{day,startTime,minutes:(Date.parse(segment.endAt)-Date.parse(segment.startAt))/60000},facts());
      if(!result.segment){dropNotice=result.issues.map(i=>translate(document,i.message)).join(' ');draw();return;}
      editing=null;dropNotice='';change({type:'updateSegment',id,patch:{startAt:result.segment.startAt,endAt:result.segment.endAt}});return;
    }
    const key=event.dataTransfer?.getData('application/x-canvas-planner-task');
    if(data.items.some(i=>i.key===key&&i.type==='assignment'&&!i.completed&&!data.completed[key]))arrange(key,day,undefined,true,startTime);
  }
  function urgencyTag(urgent){
    const tag=el("span",`urgency-tag ${urgent.level}`,urgent.reason==="tight"?`Tight deadline · ${formatMinutes(urgent.bufferMinutes)} buffer`:urgent.label);
    if(urgent.description){tag.title=translate(document,urgent.description);tag.tabIndex=0;setLabel(tag,urgent.description);}
    return tag;
  }
  function clearGeneration() {
    const previous = generation;
    generation = null;
    if (previous?.fingerprint && !previous.result) options.schedulerClient.cancel();
  }
  function cancelGeneration() {
    clearGeneration();
    draw();
  }
  function invalidateStaleGeneration() {
    if (!generation) return;
    if (generation.draft === draft && (!generation.fingerprint || (!data.unverified && generation.fingerprint === planFingerprint(draft, facts())))) return;
    if (generation.draft.id === draft?.id && !notice) {
      notice = generation.result ? "This plan changed. Generate again." : "Task estimates, completion or this plan changed during generation. Generate again.";
    }
    clearGeneration();
  }
  async function generate() {
    if (destroyed || !draft || data.unverified || (generation && !generation.result)) return;
    const run = { draft, progress: "Checking deadlines and working windows…" };
    generation = run;
    notice = "";
    try {
      if (options.ensureRange) {
        draw();
        const before = data;
        const fresh = await options.ensureRange(draft.range);
        if (generation !== run) return;
        if (fresh && data === before) data = { ...data, ...fresh };
      }
      if (data.unverified) {
        notice = "Refresh the calendar to verify your schedule.";
        return;
      }
      includeCurrentTasks();
      const basis = facts();
      if (resolvePlanTasks(draft, basis).changes.length) {
        notice = "Task data changed. Update plan task data before generating.";
        return;
      }
      run.draft = draft;
      run.fingerprint = planFingerprint(draft, basis);
      const input = { plan: structuredClone(draft), items: structuredClone(data.items), completed: { ...data.completed }, now: basis.now, loadedRange: data.loadedRange, historyFilter: data.state.settings.historyFilter };
      draw();
      const result = await options.schedulerClient.run(input, { onProgress: (p) => {
        if (generation !== run || run.result) return;
        run.progress = p.phase === "balancing" ? `Balancing · peak ${formatMinutes(p.peakMinutes)}` : `Arranging ${p.day || ""}`;
        const status = root.querySelector(".generation-progress");
        if (status) setText(status, run.progress);
      } });
      if (generation !== run) return;
      if (result.status === "error" || result.status === "cancelled") {
        notice = result.message || "Generation cancelled; your draft is unchanged.";
        return;
      }
      run.result = result;
      run.chartMode = "generated";
    } catch (error) {
      if (generation === run) notice = error.message;
    } finally {
      if (generation === run) {
        if (!run.result) generation = null;
        draw();
      }
    }
  }
  function renderPreview(run) {
    const { result: preview, chartMode: previewChartMode } = run;
    const panel = el("section", `generated-preview${preview.validation?.complete ? '' : ' is-partial'}`);
    const header = el("div", "preview-header");
    const titleWrap = el("div", "preview-title-wrap");
    titleWrap.append(
      el("h3", "", preview.validation?.complete ? "Generated plan preview" : "Partial plan preview"),
      el("p", "hint", `Peak ${formatMinutes(preview.metrics?.beforePeakMinutes || 0)} → ${formatMinutes(preview.metrics?.afterPeakMinutes || 0)}. Accept, then save to keep this schedule.`)
    );
    const actions = el("div", "preview-actions");
    if (preview.validation?.issues.every((i) => i.code === "OVERDUE")) actions.append(button("Accept generated plan", () => {
      invalidateStaleGeneration();
      if (generation !== run) {
        draw();
        return;
      }
      const checked = validatePlan({ ...draft, segments: preview.segments }, facts());
      if (checked.issues.some((i) => i.code !== "OVERDUE")) {
        notice = "The preview no longer fits current time or task data. Generate again.";
        generation = null;
        draw();
        return;
      }
      draft = { ...draft, segments: structuredClone(preview.segments) };
      mark(true);
      generation = null;
      notice = "Generated work accepted into the draft. Save to keep it.";
      draw();
    }, "control primary"));
    actions.append(button("Discard generated preview", () => {
      generation = null;
      draw();
    }, "text-button"));
    header.append(titleWrap, actions);
    panel.append(header);
    const issueNodes = [];
    if (preview.status === "timeout") issueNodes.push(el("p", preview.validation?.complete ? "hint" : "notice", preview.validation?.complete ? "Balancing reached its time limit. This schedule passed all checks; you can use it or retry to improve the balance." : "Calculation reached its time limit. You can retry; this is not a fully verified success."));
    for (const issue of preview.issues || []) {
      const line = el("p", "hint");
      if (draft.tasks[issue.itemKey]?.title) line.append(el("strong", "", `${draft.tasks[issue.itemKey].title}: `, true));
      line.append(el("span", "", issue.message));
      if (issue.missingMinutes) line.append(el("span", "", ` (${issue.missingMinutes} min missing)`));
      issueNodes.push(line);
    }
    if (issueNodes.length) {
      const issueBox = el("div", "preview-issues");
      issueBox.append(...issueNodes);
      panel.append(issueBox);
    }
    const chartBar = el("div", "preview-chart-bar");
    const chartChoice = select("Preview chart", [["current", "Current plan"], ["generated", "Generated plan"]], previewChartMode, (value) => {
      run.chartMode = value;
      draw();
    });
    chartBar.append(field("Preview chart", chartChoice));
    const previewBody = el('div','preview-body');
    const graph = el('div','preview-workload');
    graph.append(chartBar, renderLineChart({ document, series: [{ id: previewChartMode, name: previewChartMode === "current" ? "Current plan" : "Generated remaining work", localizeName: true, colorRole: 2, color: "#1b7a6b", points: previewChartMode === "current" ? drawSeries : planSeries({ ...draft, segments: preview.segments }, { ...drawFacts, mode: "remaining" }) }], metric: "minutes" }));
    previewBody.append(renderStudyBlocks({document, blocks:remainingBlocks(preview.segments, drawFacts), timeZone:draft.timeZone}), graph);
    panel.append(previewBody);
    return panel;
  }
  function canExport(validation) {
    return draft.revision > 0 && !dirty && !conflict && !saving && !generation && !data.unverified &&
      draft.timeZone === options.timeZone && ![...completionStates.values()].some(status => status.saving) &&
      validation.issues.every(issue => issue.code === 'OVERDUE');
  }
  function exportCalendar() {
    const current = facts();
    const blocks = remainingBlocks(draft.segments, current);
    if (!blocks.length || !canExport(validatePlan(draft, current))) {
      notice = 'Check and save the latest plan before exporting.';
    } else {
      try {
        downloadStudyCalendar(document, draft, blocks, current.now);
        notice = 'Calendar file created. Changes to this plan won’t sync automatically.';
      } catch {
        notice = 'The calendar file could not be created. Try again.';
      }
    }
    draw();
  }
  function draw() {
    const scroller = root.closest(".content");
    const scrollTop = scroller?.scrollTop;
    if (destroyed) return;
    invalidateStaleGeneration();
    const preview = generation?.result;
    const generating = Boolean(generation && !preview);
    const oldWeek=root.querySelector('.week-scroll');if(oldWeek){weekScroll=oldWeek.scrollTop;weekScrollLeft=oldWeek.scrollLeft;}
    const oldPool=root.querySelector('.task-pool');if(oldPool)poolScroll=oldPool.scrollTop;
    setLanguage(document, data.state.settings.language);
    root.lang = getLanguage(document);
    const disclosureKey = (n) => n.dataset.progressPlan ? 'progress-' + n.dataset.progressPlan : n.classList.contains('week-block-actions')?`block-${n.closest('[data-segment-id]').dataset.segmentId}-${n.closest('[data-plan-day]').dataset.planDay}`:n.dataset.planDay || n.className || "checks";
    const disclosures = new Map([...root.querySelectorAll("details")].map((n) => [disclosureKey(n), n.open]));
    const focused = document.activeElement?.shadowRoot?.activeElement || document.activeElement;
    const focusId = focused?.dataset?.controlId;
    const cursor = focused?.selectionStart;
    const editorKey = editing ? JSON.stringify([editing.itemKey, editing.day, editing.segmentId]) : null;
    const currentEditor = root.querySelector(".arrange-editor");
    const editorValues = currentEditor?.dataset.editorKey === editorKey ? Object.fromEntries([...currentEditor.querySelectorAll("input")].map((n) => [n.dataset.controlId, n.value])) : null;
    root.replaceChildren();
    const toolbar = el("div", "plan-toolbar");
    if (draft) toolbar.append(button("New plan", newPlan));
    if (Object.keys(archives).length) {
      toolbar.append(select("Saved plans", [["", "Choose saved plan"], ...Object.values(archives).map((p) => [p.id, p.name, true])], draft?.id || "", openSavedPlan));
    }
    root.append(toolbar);
    toolbar.hidden = !toolbar.childElementCount;
    if (draft) {
      const moreActions = el("details", "plan-more-actions");
      const moreMenu = el("div", "plan-more-menu");
      moreActions.append(el("summary", "", "More actions"), moreMenu);
      toolbar.append(button("Save plan", save, dirty&&!preview?"control primary":"control", saving ? "Saving\u2026" : "Save"), moreActions);
      moreMenu.append(button("Copy plan", () => {
        draft = copyPlan(draft, { id: newId("plan"), name: `${draft.name.slice(0, 110)}${getLanguage(document) === "zh-CN" ? " \u526F\u672C" : " copy"}`, now: now() });
        mark(true);
        editing = null;
        draw();
      }, "text-button"), button("Delete plan", () => {
        prompt = { kind: "delete", id: draft.id, revision: draft.revision, name: draft.name, opener:'Delete plan' };
        draw();
      }, "text-button", "Delete"));
      const saveButton = toolbar.querySelector('[data-control-id="Save plan"]');
      saveButton.disabled = saving || Boolean(preview) || prompt?.saving === true;
      if (preview) saveButton.title = translate(document,'Accept or discard the preview before saving.');
      if (options.schedulerClient) {
        toolbar.append(button("Generate balanced plan", generate, dirty||preview ? "control" : "control primary", generating ? "Generating\u2026" : "Generate"));
        toolbar.querySelector('[data-control-id="Generate balanced plan"]').disabled = generating || Boolean(data.unverified);
        if (generating) toolbar.append(button("Cancel generation", cancelGeneration, "text-button"));
      }
      const name = input("Plan name", draft.name, "text", value => {
        if (value !== draft.name) change({type: "rename", name: value});
      });
      name.maxLength = 120;
      const saveStatus = el("span", "draft-notice", dirty ? "Unsaved changes" : "");
      saveStatus.setAttribute("role", "status");
      name.addEventListener("input", () => {
        draft = { ...draft, name: name.value };
        mark(true);
        saveStatus.className = "draft-notice";
        setText(saveStatus, "Unsaved changes");
        if (generation) draw();
      });
      const configuration = el("details", "plan-configuration");
      const configurationSummary = el("summary", "", "Plan settings");
      configurationSummary.dataset.controlId = "Expand plan settings";
      const range = { ...draft.range };
      const schedule = structuredClone(draft.schedule);
      let thresholdMinutes=nonSplitThreshold(draft);
      const applyConfig = () => change({ type: "configure", range, schedule,nonSplitThresholdMinutes:thresholdMinutes });
      const threshold=input("Do not split tasks at or below (minutes)",thresholdMinutes,"number",v=>{thresholdMinutes=v;applyConfig();});
      threshold.min="1";threshold.max="1440";threshold.step="1";
      const configGrid = el("div", "plan-config-grid");
      configGrid.append(
        field("Plan name", name),
        field("Start date", input("Plan start", range.startDate, "date", (v) => {
          range.startDate = v;
          applyConfig();
        })),
        field("End date", input("Plan end", range.endDate, "date", (v) => {
          range.endDate = v;
          applyConfig();
        })),
        field("Do not split tasks at or below (minutes)", threshold)
      );
      configuration.append(configurationSummary, configGrid, el("p", "hint", "Splitting requires task permission and an estimate above this threshold. Balancing moves whole blocks without cutting them into smaller pieces."), renderScheduleEditor({ document, schedule, onChange: applyConfig }));
      drawFacts = facts();
      drawResolved = resolvePlanTasks(draft, drawFacts);
      drawSeries = planSeries(draft, { ...drawFacts, mode: "remaining" });
      segmentsByDay = new Map();
      minutesByTask = new Map();
      lastEndByTask = new Map();
      for (const segment of draft.segments) {
        for(const {day} of intervalDays(segment.startAt,segment.endAt,draft.timeZone)){
          if (!segmentsByDay.has(day)) segmentsByDay.set(day, []);
          segmentsByDay.get(day).push(segment);
        }
        minutesByTask.set(segment.itemKey, (minutesByTask.get(segment.itemKey) || 0) + (Date.parse(segment.endAt) - Date.parse(segment.startAt)) / 6e4);
        if (!lastEndByTask.has(segment.itemKey) || Date.parse(segment.endAt) > Date.parse(lastEndByTask.get(segment.itemKey))) lastEndByTask.set(segment.itemKey, segment.endAt);
      }
      const resolved = drawResolved;
      const validation = validatePlan(draft, drawFacts);
      if (canExport(validation) && remainingBlocks(draft.segments, drawFacts).length) {
        const download = ui(document).contentButton('Export study blocks', exportCalendar, 'control export-calendar', 'Export .ics');
        download.title = translate(document,'Download saved study blocks as a calendar file.');
        download.prepend(ui(document).icon('download'));
        toolbar.insertBefore(download, moreActions);
      }
      const subbar = el("div", "plan-subbar");
      const planMeta = el("div", "plan-meta");
      planMeta.append(el("span", "plan-range", `${draft.range.startDate} – ${draft.range.endDate}`, true), el('span','hint',draft.timeZone,true), saveStatus);
      const status = el("div", "plan-status");
      if (data.unverified) status.append(el('strong','','Refresh the calendar to verify your schedule.'));
      else status.append(el("strong", validation.complete ? "success" : "", validation.complete ? "All tasks arranged \xB7 deadline checks passed" : validation.valid ? "Some work still needs a time" : "Review scheduling conflicts"));
      const remaining = Object.values(validation.unassigned).reduce((n, v) => n + v, 0);
      if (remaining) status.append(el("span", "hint", `${formatMinutes(remaining)} unassigned`));
      if (validation.issues.length) {
        const details = el("details");
        details.append(el("summary", "", `${validation.issues.length} checks to review`));
        for (const issue of validation.issues) {
          const line = el("p", "hint");
          line.append(el("span", "", `${draft.tasks[issue.itemKey]?.title || issue.day || ""} `, true), el("span", "", issue.message));
          details.append(line);
        }
        status.append(details);
      }
      subbar.append(planMeta, status);
      root.append(subbar);
      const progress = renderProgress({
        document,plan:draft,tasks:resolved.tasks,now:drawFacts.now,disabled:Boolean(generation || saving || conflict),
        onRecord(block) {
          if (editing?.segmentId === block.id) editing = null;
          change({type:'recordBlock',id:block.id,at:block.loggedAt ? null : now().toISOString()});
        }
      });
      if (progress) root.append(progress);
      root.append(configuration);
      if (resolved.changes.length) {
        const stale = el("div", "plan-stale-banner");
        stale.append(el("p", "notice", `${resolved.changes.length} tasks changed since this plan was saved.`), button("Update plan task data", () => {
          const tasks = { ...draft.tasks };
          for (const item of data.items) if (tasks[item.key]) tasks[item.key] = snapshotTask(item, { ...data.state, completed: data.completed });
          change({ type: "updateTasks", tasks });
        }));
        root.append(stale);
      }
      const analytics = el("details", "plan-analytics");
      const totalMinutes = drawSeries.reduce((sum, point) => sum + point.minutes, 0), peakMinutes = Math.max(0, ...drawSeries.map((point) => point.minutes));
      const analyticsSummary = el("summary");
      analyticsSummary.append(el("span", "", "Workload overview"), el("span", "hint", `${formatMinutes(totalMinutes)} total \xB7 ${formatMinutes(peakMinutes)} peak`));
      analytics.append(analyticsSummary);
      const chartTools = el("div", "view-tools");
      chartTools.append(select("Plan chart metric", [["minutes", "Estimated hours"], ["tasks", "Tasks"]], chartMetric, (v) => {
        chartMetric = v;
        draw();
      }));
      analytics.append(chartTools, renderLineChart({ document, series: [{ id: draft.id, name: "Planned remaining work", localizeName: true, colorRole: 2, color: "#258c83", points: drawSeries }], metric: chartMetric, onSelectDay: (day) => {
        showDay(day);
        draw();
        root.querySelector(`[data-plan-day="${day}"]`)?.scrollIntoView?.({ block: "nearest" });
      } }));
      if (generating) root.append(el("p", "hint generation-progress", generation.progress));
      if (preview) root.append(renderPreview(generation));
      const renderEditor = () => renderPlanEditor({ document, plan: draft, ...editing, editorValues, facts: facts(), resolvedTask: drawResolved.tasks[editing.itemKey], completionStatus: completionStates.get(editing.itemKey), onComplete: onComplete ? setCompletion : undefined, onOpen: onOpenItem, onApply: change, onClose: () => {
        editing = null;
        draw();
      } });
      const columns = el("div", "plan-columns");
      if (compact?.matches) {
        const picker = disclosure('Plan tasks','pool-drawer');
        picker.append(pool());
        columns.append(picker);
      } else columns.append(pool());
      columns.append(daily(renderEditor));
      root.append(columns, analytics);
    } else {
      root.append(renderPlanStart({
        document, ...data, timeZone:options.timeZone, now:now(), onNew:newPlan,
        onGenerate:options.schedulerClient && (async () => { if (await newPlan()) await generate(); })
      }));
    }
    if (notice) {const message=el("p", `planner-notice ${conflict ? "notice" : "hint"}`, notice);message.setAttribute('role','status');toolbar.after(message);}
    if (conflict) root.append(button("Reload saved plan", async () => {
      try {
        if (options.onReloadPlans) {
          const fresh = await options.onReloadPlans();
          if (destroyed) return;
          archives = { ...fresh.plans };
          data.state = fresh;
        }
        discard();
        conflict = false;
      } catch (error) {
        if (destroyed) return;
        notice = error?.message || "Could not load saved plans.";
      }
      draw();
    }), button("Save plan as copy", async () => {
      draft = copyPlan(draft, { id: newId("plan"), name: `${draft.name.slice(0, 110)}${getLanguage(document) === "zh-CN" ? " \u526F\u672C" : " copy"}`, now: now() });
      mark(true);
      await save();
    }));
    if (Object.keys(archives).length >= 2) {
      const comparison = el("details", "comparison-picker");
      comparison.append(el("summary", "", "Compare saved plans (2\u20134)"));
      for (const saved of Object.values(archives)) {
        const box = input(`Compare ${saved.name}`, "", "checkbox");
        box.checked = compared.has(saved.id);
        box.addEventListener("change", () => {
          if (box.checked && compared.size < 4) compared.add(saved.id);
          else compared.delete(saved.id);
          draw();
        });
        comparison.append(field(saved.name, box, true));
      }
      if (compared.size >= 2) comparison.append(renderPlanComparison({ document, plans: [...compared].map((id) => archives[id]).filter(Boolean), facts: facts() }));
      root.append(comparison);
    }
    if (prompt) {
      const dialog = el("dialog", "draft-dialog");
      dialog.setAttribute("role", "alertdialog");
      dialog.setAttribute("aria-modal", "true");
      setLabel(dialog, prompt.kind === "leave" ? "Unsaved plan" : "Delete plan");
      if (prompt.kind === "leave") {
        const decision = prompt;
        dialog.append(el("h3", "", "Save your plan before leaving?"));
        if (preview) dialog.append(el('p','hint','Accept or discard the preview before saving.'));
        if (decision.error) {
          const message = el('p','notice',decision.error);
          message.setAttribute('role','alert');
          dialog.append(message);
        }
        const confirm = button("Save draft and continue", async () => {
          if (decision !== prompt || saving) return;
          decision.error = '';
          if (await save() && decision === prompt) finishPrompt(true);
        }, "control primary", saving ? 'Saving…' : 'Save draft and continue');
        confirm.disabled = saving || Boolean(preview);
        const abandon = button("Discard draft changes", () => {
          if (decision !== prompt || saving) return;
          generation = null;
          discard();
          finishPrompt(true);
        }, "text-button");
        abandon.disabled = saving;
        dialog.append(confirm, abandon, button("Return to editing", () => finishPrompt(false), "text-button"));
      } else {
        const deletion = prompt;
        const confirm = button("Confirm delete plan", async () => {
          if (deletion.saving || saving || destroyed || prompt !== deletion) return;
          deletion.saving = true;
          draw();
          let result;
          try {
            result = archives[deletion.id] ? await planClient.remove(deletion.id, deletion.revision) : { ok: true };
          } catch (error) {
            result = { ok: false, message: error.message };
          }
          if (destroyed) return;
          if (result?.ok) {
            delete archives[deletion.id];
            delete data.state.plans[deletion.id];
            compared.delete(deletion.id);
            if (!draft || draft.id === deletion.id) {
              draft = Object.values(archives)[0] ? structuredClone(Object.values(archives)[0]) : null;
              editing = null;
              conflict = false;
              mark(false);
            }
          } else notice = result?.message || "Could not delete this plan.";
          if (prompt === deletion) prompt = null;
          draw();
        });
        confirm.disabled = deletion.saving === true || saving;
        const cancel = button("Cancel delete plan", () => finishPrompt(false), "text-button");
        cancel.disabled = deletion.saving === true;
        dialog.append(el("h3", "", `Delete \u201C${deletion.name}\u201D?`), el("p", "hint", "This removes only this saved plan."), confirm, cancel);
      }
      const dismiss = dialog.lastElementChild;
      dismiss.dataset.dismiss = '';
      dismiss.autofocus = true;
      dialog.addEventListener('cancel',event => {
        event.preventDefault();
        dismiss.click();
      });
      root.append(dialog);
      const display = () => {
        if (!dialog.isConnected || dialog.open) return;
        if (dialog.showModal) dialog.showModal();
        else dialog.setAttribute('open','');
        if (dismiss.disabled) dialog.focus({preventScroll:true});
        else dismiss.focus({preventScroll:true});
      };
      if (root.isConnected) display();
      else queueMicrotask(display);
    }
    for (const detail of root.querySelectorAll("details")) {
      const label = disclosureKey(detail);
      if (disclosures.has(label)) detail.open = disclosures.get(label);
    }
    if (focusId && !prompt) {
      const target = [...root.querySelectorAll("[data-control-id]")].find((n) => n.dataset.controlId === focusId);
      target?.focus({ preventScroll: true });
      if (cursor != null && target?.type === "text") target.setSelectionRange(cursor, cursor);
    }
    if (scroller) scroller.scrollTop = scrollTop;
    const timeline=root.querySelector('.week-scroll');if(timeline){timeline.scrollTop=weekScroll;timeline.scrollLeft=weekScrollLeft;}
    const taskList=root.querySelector('.task-pool');if(taskList)taskList.scrollTop=poolScroll;
    // Initial render may be returned before the host mounts this view.
    queueMicrotask(()=>{if(timeline && root.contains(timeline)){timeline.scrollTop=weekScroll;timeline.scrollLeft=weekScrollLeft;}if(taskList && root.contains(taskList))taskList.scrollTop=poolScroll;});
  }
  function pool() {
    const panel = el("aside", "task-pool");
    panel.append(el("h3", "", "Remaining tasks"));
    const search = input("Search tasks", filters.query);
    search.placeholder=translate(document,'Search tasks…');
    search.addEventListener("input", () => {
      filters.query = search.value;
      taskPage=0;scheduledPage=0;poolScroll=0;
      draw();
    });
    const contexts = new Map();
    for (const item of data.items) (item.contextCodes || []).forEach((code, index) => contexts.set(code, item.contexts[index] || code));
    if(filters.course!=='all'&&!contexts.has(filters.course)){
      filters.course='all';taskPage=0;scheduledPage=0;poolScroll=0;
    }
    panel.append(search, select("Task course", [["all", "All courses / calendars"], ...[...contexts].map(([id, name]) => [id, name, true])], filters.course, (v) => {
      filters.course = v;
      taskPage=0;scheduledPage=0;
      draw();
    }));
    const advanced=disclosure('Sort & filter','pool-filters',filters.sort!=='dueAsc'||filters.status!=='all'||filters.group?'Filters active':null);
    advanced.append(select("Task sort", [["dueAsc", "Deadline: nearest first"], ["dueDesc", "Deadline: latest first"], ["estimateAsc", "Estimate: shortest first"], ["estimateDesc", "Estimate: longest first"]], filters.sort, (v) => {
      filters.sort = v;
      taskPage=0;scheduledPage=0;
      draw();
    }), select("Task arrangement", [["all", "All remaining tasks"], ["none", "Unscheduled"], ["partial", "Partially scheduled"], ["full", "Scheduled"]], filters.status, (v) => {
      filters.status = v;
      taskPage=0;scheduledPage=0;
      draw();
    }));
    const group = input("Group tasks by course", "", "checkbox");
    group.checked = filters.group;
    group.addEventListener("change", () => {
      filters.group = group.checked;
      draw();
    });
    advanced.append(field("Group by course", group));panel.append(advanced);
    const amount = (key) => minutesByTask.get(key) || 0;
    const estimate = (item) => draft.tasks[item.key]?.estimateMinutes || resolveEstimate(item, data.state).minutes;
    const filtered = data.items.filter((i) => !i.completed && !data.completed[i.key] && (!isHistoricalTask(i, data.state, { now: now(), timeZone: options.timeZone }) || draft.tasks[i.key]) && i.title.toLocaleLowerCase().includes(filters.query.trim().toLocaleLowerCase()) && (filters.course === "all" || i.contextCodes?.includes(filters.course))).filter((i) => filters.status === "all" || (filters.status === "none" ? amount(i.key) === 0 : filters.status === "partial" ? amount(i.key) > 0 && amount(i.key) < estimate(i) : amount(i.key) >= estimate(i)));
    filtered.sort((a, b) => {
      const n = filters.sort.startsWith("due") ? Date.parse(a.dueAt || a.fixedStartAt) - Date.parse(b.dueAt || b.fixedStartAt) : estimate(a) - estimate(b);
      return n * (filters.sort.endsWith("Desc") ? -1 : 1) || a.title.localeCompare(b.title);
    });
    if (filters.group) filtered.sort((a, b) => (a.contexts[0] || "Personal").localeCompare(b.contexts[0] || "Personal"));
    const fullyAllocated=item=>item.type==='assignment'&&amount(item.key)>=estimate(item);
    const scheduled=filters.status==='all'?filtered.filter(fullyAllocated):[];
    const active=filters.status==='all'?filtered.filter(item=>!fullyAllocated(item)):filtered;
    const renderCards=(container,items)=>{
      let heading = null;
      for (const item of items) {
        if (filters.group && heading !== (item.contexts[0] || "Personal")) {
          heading = item.contexts[0] || "Personal";
          container.append(el("h4", "", item.contexts[0] ? heading : translate(document, heading), true));
        }
        const row = el("div", "pool-card");
        row.dataset.poolTask = item.key;
        const last = lastEndByTask.get(item.key);
        const urgent = taskUrgency(item, { now: now(), lastEndAt: last, completed: false });
        row.classList.add(`urgency-${urgent.level}`);
        const effort = item.type === "event" ? `${formatMinutes(estimate(item))} \xB7 Fixed activity` : amount(item.key) ? `${amount(item.key)}/${estimate(item)} min arranged` : formatMinutes(estimate(item));
        row.append(button(`Open ${item.title}`, () => onOpenItem?.(item.key), "task-title", item.title), el("p", "hint", item.contexts.join(" \xB7 "), true), el("p", "hint", effort));
        if (urgent.label) row.append(urgencyTag(urgent));
        if (isHistoricalTask(item, data.state, { now: now(), timeZone: options.timeZone })) row.append(el("span", "hint", "Historical task"));
        const actionsRow = el("div", "pool-card-actions");
        if (item.type === "assignment") {
          row.draggable = true;
          row.addEventListener("dragstart", (e) => e.dataTransfer?.setData("application/x-canvas-planner-task", item.key));
          actionsRow.append(button(`Arrange ${item.title}`, () => arrange(item.key), "text-button", "Arrange"));
        }
        if (!item.canvasCompleted && onComplete) {
          const complete = button(`Complete ${item.title}`, () => setCompletion(item.key, true), "text-button", completionStates.get(item.key)?.saving ? 'Saving…' : "\u2713 Complete");
          complete.disabled = Boolean(completionStates.get(item.key)?.saving);
          actionsRow.append(complete);
        }
        if (actionsRow.childElementCount) row.append(actionsRow);
        if (!item.canvasCompleted && onComplete && completionStates.get(item.key)?.error) {
          const error = el('p', 'notice plan-completion-error', completionStates.get(item.key).error);
          error.setAttribute('role', 'alert');
          row.append(error);
        }
        container.append(row);
      }
    };
    const pageCards=(container,items,scheduledList=false)=>{
      const pages=Math.max(1,Math.ceil(items.length/10));let page=Math.min(scheduledList?scheduledPage:taskPage,pages-1);
      if(scheduledList)scheduledPage=page;else taskPage=page;
      renderCards(container,items.slice(page*10,page*10+10));
      if(items.length>10){
        const nav=el('nav','task-pagination');setLabel(nav,scheduledList?'Scheduled tasks pages':'Tasks pages');
        const turn=offset=>{if(scheduledList)scheduledPage=page+offset;else taskPage=page+offset;poolScroll=0;draw();};
        const previous=button(scheduledList?'Previous scheduled tasks page':'Previous tasks page',()=>turn(-1),'control','‹');previous.disabled=page===0;
        const next=button(scheduledList?'Next scheduled tasks page':'Next tasks page',()=>turn(1),'control','›');next.disabled=page===pages-1;
        nav.append(previous,el('span','hint',{key:'Page {page} / {pages} · {count} tasks',values:{page:page+1,pages,count:items.length}}),next);container.insertBefore(nav,container.querySelector('.pool-card'));
      }
    };
    pageCards(panel,active);
    if (!filtered.length) panel.append(el("p", "hint", "No remaining tasks match your filters."));
    else if(!active.length)panel.append(el("p","hint","All matching tasks are fully scheduled. Expand Scheduled tasks to view them."));
    const future = data.items.filter((i) => i.type === "assignment" && !i.completed && i.endDay > draft.range.endDate).length;
    if (future) panel.append(el("p", "hint", `${future} future tasks fall after this plan range; use Arrange to include one.`));
    if(scheduled.length){
      const section=el("details","scheduled-task-pool");
      section.append(el("summary","",`Scheduled tasks (${scheduled.length})`));
      pageCards(section,scheduled,true);
      panel.append(section);
    }
    return panel;
  }
  function daily(renderEditor) {
    const accountDay = dateKey(drawFacts.now, draft.timeZone);
    const {startDate, endDate} = draft.range;
    const anchor = accountDay < startDate ? startDate : accountDay > endDate ? endDate : accountDay;
    if (!visibleWeek || addDays(visibleWeek, 6) < startDate || visibleWeek > endDate) showDay(anchor);
    const currentItems = new Map(data.items.map(item => [item.key,item]));
    const events = fixedFacts(draft, data.items).map(event => ({
      ...event, completed:Boolean(event.completed || data.completed[event.key])
    }));
    const panel = renderPlannerWeek({
      document, plan:draft, startDay:visibleWeek, today:accountDay,
      points:new Map(drawSeries.map(point => [point.day,point])),
      segmentsByDay, tasks:drawResolved.tasks, events, dropNotice, completionStates,
      agenda:agenda ?? compact?.matches,
      onMode(value) {
        agenda = value;
        draw();
      },
      onNavigate(day, current) {
        showDay(current ? anchor : day);
        dropNotice = '';
        if (current) weekScroll = 9 * HOUR_HEIGHT;
        draw();
      },
      onDrop:dropOnWeek,
      onEdit:arrange,
      onRemove(id) {
        if (editing?.segmentId === id) editing = null;
        change({type:'removeSegment',id});
      },
      onLock:(id,locked) => change({type:'lock',id,locked}),
      onOpen:key => onOpenItem?.(key),
      onComplete:onComplete ? setCompletion : undefined,
      urgency(task) {
        const urgent = taskUrgency(currentItems.get(task.key) || task, {
          now:drawFacts.now, lastEndAt:lastEndByTask.get(task.key), completed:task.completed
        });
        return {level:urgent.level, tag:urgent.label ? urgencyTag(urgent) : null};
      }
    });
    if (editing) {
      const editor = renderEditor();
      editor.classList.add('week-selected-editor');
      panel.insertBefore(editor,panel.querySelector('.week-scroll, .week-agenda'));
    }
    return panel;
  }
  const hasPendingWork = () => Boolean(dirty || prompt || saving || generation || conflict);
  function addSuggestion(proposal) {
    if (destroyed || hasPendingWork()) return;
    const instant = now();
    const timeZone = options.timeZone;
    const day = dateKey(instant,timeZone);
    const plan = selectTodayPlan(archives,day,draft?.id);
    const next = draftSuggestedTime({
      items:data.items, state:{...data.state,completed:data.completed}, loadedRange:data.loadedRange,
      unverified:data.unverified, now:instant, timeZone, plan
    },proposal,{planId:newId('plan'),blockId:newId('block'),name:translate(document,'New plan')});
    if (!next) {
      notice = 'This time is no longer available. Check Today for a new suggestion.';
      draw();
      return;
    }
    draft = next;
    editing = null;
    taskPage = scheduledPage = 0;
    showDay(day);
    mark(true);
    notice = 'Time locked in the draft. Save to keep it, or generate the rest of your plan.';
    draw();
    root.querySelector('[data-control-id="Save plan"]')?.focus({preventScroll:true});
    const blockId = next.segments.at(-1).id;
    const block = [...root.querySelectorAll('[data-segment-id]')].find(node => node.dataset.segmentId === blockId);
    const scroll = root.querySelector('.week-scroll');
    if (block && scroll) {
      weekScroll = Math.max(0, parseFloat(block.style.top) - HOUR_HEIGHT / 2);
      scroll.scrollTop = weekScroll;
    }
  }
  const api = { addSuggestion, openSavedPlan, hasPendingWork, hasPendingLeaveDecision() {
    return prompt?.kind === "leave";
  }, selectedPlanId() {
    return draft?.id;
  }, render() {
    draw();
    return root;
  }, setData(next, { render = true } = {}) {
    data = { ...data, ...next };
    const incoming = { ...data.state.plans };
    if (draft && draft.revision > 0 && (!incoming[draft.id] || incoming[draft.id].revision > draft.revision)) {
      if (dirty) {
        conflict = true;
        notice = "This saved plan changed in another page. Reload it or save a copy.";
      } else draft = incoming[draft.id] ? structuredClone(incoming[draft.id]) : null;
    }
    archives = incoming;
    if (editing?.segmentId && !draft?.segments.some(block => block.id === editing.segmentId && !block.loggedAt)) editing = null;
    if(editing&&!draft?.tasks[editing.itemKey]&&!data.items.some(item=>item.key===editing.itemKey))editing=null;
    if (render) draw();
    else invalidateStaleGeneration();
  }, requestLeave, destroy() {
    compact?.removeEventListener?.('change',onResize);
    generation = null;
    options.schedulerClient?.destroy();
    destroyed = true;
    prompt?.resolve?.(false);
    prompt = null;
    root.remove();
  } };
  return api;
}
export {
  createPlannerController
};
