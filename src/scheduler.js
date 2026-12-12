import {dateKey} from './dates.js';
import {buildAvailability, subtractIntervals, bufferedInterval} from './availability.js';
import {taskBounds, fixedFacts, validatePlan} from './plan-validation.js';
import {resolvePlanTasks, planSeries, intervalDays} from './plans.js';
import {canSplitTask, scheduleBufferMinutes} from './planning-settings.js';
import {allocateSplitMinutes} from './split-flow.js';
import {blockMinutes as duration, keepInPlace} from './block-progress.js';
const cloneDays = (days) => days.map((d) => ({...d, intervals: d.intervals.map((i) => ({...i}))}));
function yieldToEventLoop() {
  if (globalThis.scheduler?.yield) return globalThis.scheduler.yield();
  return new Promise((resolve) => {
    const {port1, port2} = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      port2.close();
      resolve();
    };
    port2.postMessage(null);
  });
}

export async function generateSchedule(
  input,
  {signal, onProgress = () => {}, yieldControl = yieldToEventLoop, budgetMs = 5000, clock = Date.now} = {}
) {
  const {plan, items = [], completed = {}, now, loadedRange, historyFilter} = input;
  const started = clock();
  const facts = {items, completed, now, loadedRange, historyFilter};
  let counter = 0,
    states = 0,
    totalStates = 0,
    searchLimitReached = false,
    stop = null;
  let best = [];
  let before = {peak: 0, variance: 0, buffer: 0};
  let after = before;
  const dayCache = new Map();
  const dayOf = (instant) => {
    if (!dayCache.has(instant)) dayCache.set(instant, dateKey(instant, plan.timeZone));
    return dayCache.get(instant);
  };
  function mergeSegments(segments) {
    const ordered = segments.map((block) => ({block, at: Date.parse(block.startAt)}));
    ordered.sort((a, b) => a.at - b.at || a.block.id.localeCompare(b.block.id));
    const merged = [];
    for (const {block} of ordered) {
      const previous = merged.at(-1);
      if (
        previous &&
        !keepInPlace(previous) &&
        !keepInPlace(block) &&
        previous.itemKey === block.itemKey &&
        previous.endAt === block.startAt &&
        dayOf(previous.startAt) === dayOf(block.startAt)
      ) {
        merged[merged.length - 1] = {...previous, endAt: block.endAt};
      } else merged.push(block);
    }
    return merged;
  }
  const resolved = resolvePlanTasks(plan, facts);
  const retained = plan.segments
    .filter((s) => keepInPlace(s) || resolved.tasks[s.itemKey]?.completed)
    .map((s) => ({...s}));
  best = retained;
  const bufferMinutes = scheduleBufferMinutes(plan.schedule);
  // Manual drafts remain editable. Every generated result also verifies the gap,
  // including retained locks and candidates moved by load balancing.
  const checkSchedule = (segments) => {
    const validation = validatePlan({...plan, segments}, facts);
    const work = segments
      .filter((s) => !resolved.tasks[s.itemKey]?.completed)
      .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));
    for (let i = 1; i < work.length; i++)
      if (!work[i].loggedAt && Date.parse(work[i].startAt) - Date.parse(work[i - 1].endAt) < bufferMinutes * 60000)
        validation.issues.push({
          code: 'BUFFER',
          segmentId: work[i].id,
          message: 'Work blocks need the configured buffer. Move or unlock blocks, or reduce the buffer.'
        });
    validation.valid = validation.issues.length === 0;
    validation.complete = validation.valid && Object.keys(validation.unassigned).length === 0;
    return validation;
  };
  const checked = checkSchedule(retained);
  const pending = Object.values(plan.tasks).filter(
    (t) => t.type === 'assignment' && !resolved.tasks[t.key]?.completed
  );
  const live = new Map(items.map((i) => [i.key, i]));
  let lastYield = -Infinity;
  const checkpoint = async (force) => {
    if (signal?.aborted) {
      stop = 'cancelled';
      return false;
    }
    const tick = clock();
    if (tick - started > budgetMs) {
      stop = 'timeout';
      return false;
    }
    if (force && tick - lastYield >= 16) {
      await yieldControl();
      lastYield = clock();
      if (signal?.aborted) {
        stop = 'cancelled';
        return false;
      }
      if (lastYield - started > budgetMs) {
        stop = 'timeout';
        return false;
      }
    }
    return true;
  };
  const finish = (segments = best) => {
    const validation = checkSchedule(segments),
      issues = [...validation.issues];
    const missing = Object.entries(validation.unassigned),
      blocked = validation.issues.some((issue) => issue.code !== 'OVERDUE');
    for (const [itemKey, missingMinutes] of missing) {
      const task = plan.tasks[itemKey],
        related = validation.issues.filter((issue) => issue.itemKey === itemKey);
      let reason, message;
      if (related.some((issue) => ['TASK_TIME', 'DATA_CONFLICT', 'UNKNOWN', 'STALE'].includes(issue.code))) {
        reason = 'TASK_DATA';
        message = 'Task dates need verification. Refresh or update task data before planning.';
      } else if (related.some((issue) => issue.code === 'OVERDUE')) {
        reason = 'OVERDUE';
        message =
          'The deadline has already passed. Review the task in Canvas and choose a new deadline before planning.';
      } else if (blocked) {
        reason = 'BLOCKED';
        message =
          'Existing conflicts or invalid calendar data blocked calculation. Resolve the reported checks, then generate again.';
      } else if (stop === 'timeout' || searchLimitReached) {
        reason = 'SEARCH_LIMIT';
        message =
          'The calculation limit was reached before this work could be placed. Retry or simplify the plan; infeasibility has not been proven.';
      } else if (canSplitTask(task, plan)) {
        reason = 'CAPACITY_OR_WINDOWS';
        message = 'Could not fit all estimated work before the deadline. Adjust capacity, dates or splitting.';
      } else {
        reason = 'CONTINUOUS_WINDOW';
        message =
          'Could not find a continuous work interval for the full task estimate before the deadline. Adjust capacity or dates; splitting requires permission and an estimate above the threshold.';
      }
      issues.push({code: 'UNASSIGNED', reason, itemKey, missingMinutes, message});
    }
    if (missing.length && searchLimitReached)
      issues.push({
        code: 'SEARCH_LIMIT',
        message:
          'The bounded search reached its state limit. This partial result does not prove that no complete schedule exists. Try a shorter range or fewer tasks.'
      });
    if (missing.length && bufferMinutes > 0)
      issues.push({
        code: 'BUFFER_SPACE',
        message:
          'Automatic planning reserves buffer time between work blocks. Reduce the buffer or expand working windows if work remains unassigned.'
      });
    return {
      status: stop || (validation.complete ? 'complete' : 'partial'),
      segments,
      validation,
      issues,
      diagnostics: {visitedStates: totalStates, searchLimitReached, elapsedMs: Math.max(0, clock() - started)},
      metrics: {
        beforePeakMinutes: before.peak,
        afterPeakMinutes: after.peak,
        beforeVariance: before.variance,
        afterVariance: after.variance
      }
    };
  };
  if (!(await checkpoint(true))) return finish();
  // Overdue tasks stay visible; they do not stop scheduling other feasible tasks.
  if (checked.issues.some((i) => i.code !== 'OVERDUE')) return finish();
  const locked = retained.filter((s) => s.loggedAt || !resolved.tasks[s.itemKey]?.completed);
  const base = buildAvailability({
    range: plan.range,
    schedule: plan.schedule,
    timeZone: plan.timeZone,
    now,
    fixedEvents: fixedFacts(plan, items),
    lockedSegments: locked,
    bufferMinutes
  });
  const capacities = new Map(base.days.map((d) => [d.day, d.budgetMinutes]));
  const needs = new Map(
    pending.map((t) => [
      t.key,
      Math.max(
        0,
        t.estimateMinutes - locked.filter((s) => s.itemKey === t.key).reduce((n, s) => n + duration(s), 0)
      )
    ])
  );
  const bounds = new Map(pending.map((t) => [t.key, taskBounds(live.get(t.key) || t, plan, now)]));
  const boundDays = new Map(
    pending.map((t) => {
      const b = bounds.get(t.key);
      return [t.key, {start: dateKey(b.start, plan.timeZone), end: dateKey(b.end - 1, plan.timeZone)}];
    })
  );
  const eligible = pending.filter((t) => bounds.get(t.key).end > bounds.get(t.key).start && needs.get(t.key) > 0);
  // Authorized locked remainders need the same candidate backtracking as whole
  // tasks; committing their first slot can starve a longer remainder.
  const singles = eligible.filter((t) => !locked.some((s) => s.itemKey === t.key) || canSplitTask(t, plan));
  const usedIds = new Set(retained.map((s) => s.id));
  const make = (key, start, minutes) => {
    let id;
    do {
      id = `auto-${++counter}`;
    } while (usedIds.has(id));
    usedIds.add(id);
    return {
      id,
      itemKey: key,
      startAt: new Date(start).toISOString(),
      endAt: new Date(start + minutes * 60000).toISOString(),
      locked: false,
      order: counter
    };
  };
  function candidates(task, days) {
    const need = needs.get(task.key),
      bound = bounds.get(task.key);
    const result = [];
    for (const day of days) {
      if (day.budgetMinutes < need) continue;
      const used = capacities.get(day.day) - day.budgetMinutes;
      for (const interval of day.intervals) {
        const begin = Math.max(Date.parse(interval.startAt), bound.start);
        const end = Math.min(Date.parse(interval.endAt), bound.end);
        if (end - begin >= need * 60000) {
          result.push({day: day.day, start: begin, used});
          if (end - need * 60000 !== begin) result.push({day: day.day, start: end - need * 60000, used});
        }
      }
    }
    return result.sort((a, b) => a.used - b.used || a.start - b.start);
  }
  function occupy(days, segment) {
    const next = cloneDays(days);
    const day = next.find((d) => d.day === dayOf(segment.startAt));
    day.budgetMinutes -= duration(segment);
    const blocked = bufferedInterval(segment, bufferMinutes),
      firstDay = dayOf(blocked.start),
      lastDay = dayOf(blocked.end - 1);
    for (const d of next)
      if (d.day >= firstDay && d.day <= lastDay)
        d.intervals = d.intervals.flatMap((i) =>
          subtractIntervals({start: Date.parse(i.startAt), end: Date.parse(i.endAt)}, [blocked]).map((p) => ({
            startAt: new Date(p.start).toISOString(),
            endAt: new Date(p.end).toISOString()
          }))
        );
    return next;
  }
  async function pack(days, placed, splits) {
    // Buffer overhead depends on the number of blocks, so it cannot be represented
    // as work minutes in the flow graph. Pack authorized remainders by deadline,
    // reserving clock time after each whole available chunk, while charging only work.
    if (bufferMinutes > 0) {
      let free = days;
      const segments = [...retained, ...placed];
      for (const task of [...splits].sort(
        (a, b) => bounds.get(a.key).end - bounds.get(b.key).end || a.key.localeCompare(b.key)
      )) {
        if (!(await checkpoint(true))) return segments;
        let remaining = needs.get(task.key);
        const bound = bounds.get(task.key);
        // A remainder may still fit whole after another lock. Prefer that over
        // consuming a small earlier gap and creating unnecessary fragments.
        const whole = candidates(task, free)[0];
        if (whole) {
          const segment = make(task.key, whole.start, remaining);
          segments.push(segment);
          free = occupy(free, segment);
          continue;
        }
        for (let dayIndex = 0; dayIndex < free.length && remaining > 0; dayIndex++) {
          if (!(await checkpoint(true))) return segments;
          onProgress({phase: 'arranging', day: free[dayIndex].day});
          while (remaining > 0 && free[dayIndex].budgetMinutes > 0) {
            const day = free[dayIndex];
            const interval = day.intervals.find(
              (i) => Math.min(Date.parse(i.endAt), bound.end) > Math.max(Date.parse(i.startAt), bound.start)
            );
            if (!interval) break;
            const start = Math.max(Date.parse(interval.startAt), bound.start);
            const minutes = Math.min(
              remaining,
              day.budgetMinutes,
              (Math.min(Date.parse(interval.endAt), bound.end) - start) / 60000
            );
            const segment = make(task.key, start, minutes);
            segments.push(segment);
            remaining -= minutes;
            free = occupy(free, segment);
            if (!(await checkpoint(false))) return segments;
          }
        }
      }
      return segments;
    }
    const tasks = splits.map(({key}) => ({key, ...bounds.get(key), minutes: needs.get(key)}));
    const flexible = await allocateSplitMinutes({days, tasks, checkpoint, onProgress});
    if (!flexible) return [...retained, ...placed];
    const segments = flexible.map(({key, start, minutes}) => make(key, start, minutes));
    return mergeSegments([...retained, ...placed, ...segments]);
  }

  const initialCandidates = new Map(singles.map((t) => [t.key, candidates(t, base.days).length]));
  singles.sort(
    (a, b) =>
      bounds.get(a.key).end - bounds.get(b.key).end ||
      initialCandidates.get(a.key) - initialCandidates.get(b.key) ||
      a.key.localeCompare(b.key)
  );
  const assignedScore = (segments) =>
    segments.filter((s) => !resolved.tasks[s.itemKey]?.completed).reduce((n, s) => n + duration(s), 0);
  let bestScore = assignedScore(best);
  const balancedFeasible = (segments) => {
    const v = checkSchedule(segments);
    return (
      v.issues.every((i) => i.code === 'OVERDUE') &&
      Object.keys(v.unassigned).every((key) => bounds.get(key).end < Date.parse(now))
    );
  };
  async function search(index, days, placed, deferred, allowFallback) {
    totalStates++;
    if (++states > 2000) {
      searchLimitReached = true;
      return false;
    }
    if (!(await checkpoint(states % 20 === 0))) return false;
    if (index === singles.length) {
      const candidate = await pack(days, placed, deferred);
      const score = assignedScore(candidate);
      if (score > bestScore) {
        best = candidate;
        bestScore = score;
      }
      return balancedFeasible(candidate);
    }
    const task = singles[index];
    const choices = candidates(task, days);
    for (const choice of choices) {
      const segment = make(task.key, choice.start, needs.get(task.key));
      if (await search(index + 1, occupy(days, segment), [...placed, segment], deferred, allowFallback))
        return true;
      if (stop || states > 2000) break;
    }
    // Keep a partial preview that still arranges the remaining feasible work.
    if (allowFallback && !stop && states <= 2000)
      return search(index + 1, days, placed, canSplitTask(task, plan) ? [...deferred, task] : deferred, true);
    return false;
  }
  // Try an entirely continuous schedule first. Only fall back to authorized
  // splitting when no continuous solution was found within the search budget.
  let continuous = false;
  if (singles.every((t) => initialCandidates.get(t.key) > 0))
    continuous = await search(0, cloneDays(base.days), [], [], false);
  if (!continuous && !stop) {
    states = 0;
    await search(0, cloneDays(base.days), [], [], true);
  }
  if (stop) return finish();
  const fixedPoints = planSeries({...plan, segments: []}, {items, completed, mode: 'remaining'});
  const segmentFacts = new WeakMap();
  const baseDays = new Map(base.days.map((day) => [day.day, day]));
  function measure(segments) {
    const points = fixedPoints.map((p) => ({...p})),
      byDay = new Map(points.map((p) => [p.day, p])),
      lastEnds = new Map();
    for (const segment of segments) {
      if (segment.loggedAt || resolved.tasks[segment.itemKey]?.completed) continue;
      let details = segmentFacts.get(segment);
      if (!details) {
        details = {
          parts: intervalDays(segment.startAt, segment.endAt, plan.timeZone),
          end: Date.parse(segment.endAt)
        };
        segmentFacts.set(segment, details);
      }
      for (const part of details.parts) {
        const point = byDay.get(part.day);
        if (point) point.minutes += part.minutes;
      }
      lastEnds.set(segment.itemKey, Math.max(lastEnds.get(segment.itemKey) || 0, details.end));
    }
    const working = points.filter((p) => capacities.get(p.day) > 0);
    const total = working.reduce((n, p) => n + p.minutes, 0);
    const capacity = working.reduce((n, p) => n + capacities.get(p.day), 0);
    const variance = working.reduce(
      (n, p) =>
        n +
        (p.minutes - (total * capacities.get(p.day)) / Math.max(1, capacity)) ** 2 /
          Math.max(1, capacities.get(p.day)),
      0
    );
    const buffer = pending.reduce(
      (n, t) => n + Math.max(0, (lastEnds.get(t.key) || 0) - (bounds.get(t.key).end - 86400000)),
      0
    );
    return {peak: Math.max(0, ...points.map((p) => p.minutes)), variance, buffer, points};
  }
  before = measure(best);
  after = before;
  const improves = (a, b) =>
    a.peak < b.peak - 1e-8 ||
    (Math.abs(a.peak - b.peak) < 1e-8 &&
      (a.variance < b.variance - 1e-8 || (Math.abs(a.variance - b.variance) < 1e-8 && a.buffer < b.buffer)));
  // Preserve feasibility while moving unlocked work toward lower-load legal days.
  let scans = 0;
  if (balancedFeasible(best)) {
    balance: for (let iteration = 0; iteration < 2000; iteration++) {
      if (!(await checkpoint(true))) break;
      let accepted = false;
      const points = after.points;
      const sources = [...points].sort((a, b) => b.minutes - a.minutes || a.day.localeCompare(b.day));
      const targets = [...points]
        .filter((p) => capacities.get(p.day) > 0)
        .sort((a, b) => a.minutes - b.minutes || a.day.localeCompare(b.day));
      const movable = [],
        movableByDay = new Map(),
        freeByDay = new Map();
      for (const segment of best) {
        if (keepInPlace(segment) || resolved.tasks[segment.itemKey]?.completed) continue;
        const entry = {segment, buffered: bufferedInterval(segment, bufferMinutes)};
        movable.push(entry);
        const day = dayOf(segment.startAt);
        if (!movableByDay.has(day)) movableByDay.set(day, []);
        movableByDay.get(day).push(entry);
      }
      const allBuffered = movable.map((e) => e.buffered);
      const freeOn = (key, exclude) => {
        const day = baseDays.get(key);
        if (!day) return {minutes: 0, intervals: []};
        if (!freeByDay.has(key)) {
          const occupied = movableByDay.get(key) || [];
          freeByDay.set(key, {
            minutes: day.budgetMinutes - occupied.reduce((sum, e) => sum + duration(e.segment), 0),
            intervals: day.intervals.flatMap((interval) =>
              subtractIntervals({start: Date.parse(interval.startAt), end: Date.parse(interval.endAt)}, allBuffered)
            )
          });
        }
        const cached = freeByDay.get(key);
        if (
          !exclude ||
          !day.intervals.some(
            (i) => exclude.buffered.end > Date.parse(i.startAt) && exclude.buffered.start < Date.parse(i.endAt)
          )
        )
          return cached;
        const without = movable.filter((e) => e !== exclude).map((e) => e.buffered);
        return {
          minutes: cached.minutes,
          intervals: day.intervals.flatMap((interval) =>
            subtractIntervals({start: Date.parse(interval.startAt), end: Date.parse(interval.endAt)}, without)
          )
        };
      };
      outer: for (const source of sources)
        for (const target of targets) {
          if (source.day === target.day || source.minutes <= target.minutes + 1) continue;
          for (const entry of movableByDay.get(source.day) || []) {
            if (++scans % 25 === 0 && !(await checkpoint(true))) break balance;
            const {segment} = entry,
              task = plan.tasks[segment.itemKey];
            if (task.type !== 'assignment') continue;
            const window = boundDays.get(task.key);
            if (target.day < window.start || target.day > window.end) continue;
            const chunk = duration(segment);
            if (chunk <= 0) continue;
            const free = freeOn(target.day, entry);
            if (free.minutes < chunk) continue;
            const bound = bounds.get(task.key);
            const remaining = best.filter((s) => s.id !== segment.id);
            for (const interval of free.intervals) {
              const begin = Math.max(interval.start, bound.start);
              if (begin + chunk * 60000 > Math.min(interval.end, bound.end)) continue;
              const trial = [...remaining, make(task.key, begin, chunk)];
              const score = measure(trial);
              if (!improves(score, after)) continue;
              const candidate = mergeSegments(trial);
              if (balancedFeasible(candidate)) {
                best = candidate;
                after = score;
                accepted = true;
                onProgress({phase: 'balancing', peakMinutes: score.peak});
                break outer;
              }
            }
          }
        }
      if (!accepted) break;
    }
  }
  const merged = mergeSegments(best);
  after = measure(merged);
  return finish(merged);
}
