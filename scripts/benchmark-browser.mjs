import assert from 'node:assert/strict';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {chromium} from '@playwright/test';
import {simulateCanvas} from '../e2e/support/canvas.js';
import {addDays, dateKey, zonedDateTime} from '../src/dates.js';
import {defaultSettings} from '../src/planning-settings.js';
import {check} from './benchmark-fixtures.mjs';

const zone = 'America/Chicago';
const prefix = 'canvas-planner:canvas.illinois.edu:900002:';
const today = dateKey(new Date(), zone);
export function browserFixture(count) {
  const settings = defaultSettings();
  settings.defaultMinutes = 30;
  settings.schedule.horizonDays = 28;
  for (const day of settings.schedule.weekdays) Object.assign(day, {start: '09:00', end: '21:00', maxMinutes: 480});
  settings.schedule.exceptions[today] = {start: '09:00', end: '21:00', maxMinutes: 0};
  const unlock = zonedDateTime(addDays(today, 1), '09:00', zone);
  const assignments = Array.from({length: count}, (_, i) => ({
    id: 'assignment_' + (i + 1),
    title: 'Synthetic task ' + i,
    context_code: 'course_101',
    assignment: {
      due_at: zonedDateTime(addDays(today, 6 + (i % 22)), '20:00', zone),
      unlock_at: unlock,
      user_submitted: false
    }
  }));
  return {assignments, settings, today};
}

async function generateAndPaint(page) {
  const generate = page.locator('[data-control-id="Generate balanced plan"]');
  await generate.evaluate((button) => {
    const root = button.getRootNode();
    window.previewLatency = new Promise((resolve) => {
      button.addEventListener(
        'click',
        () => {
          const started = performance.now();
          const observer = new MutationObserver(() => {
            const preview = root.querySelector('.generated-preview h3');
            if (!preview?.getBoundingClientRect().height) return;
            observer.disconnect();
            requestAnimationFrame(() => requestAnimationFrame(() => resolve(performance.now() - started)));
          });
          observer.observe(root, {childList: true, subtree: true});
        },
        {capture: true, once: true}
      );
    });
  });
  await generate.click();
  const title = page.locator('.generated-preview h3');
  try {
    await title.waitFor({state: 'visible'});
  } catch (error) {
    const messages = await page
      .locator('.planner-notice,.generation-progress,.plan-status,.notice')
      .allTextContents();
    throw new Error(`No preview. ${messages.join(' / ').slice(0, 300)}`, {cause: error});
  }
  assert.equal(await title.textContent(), 'Generated plan preview');
  return page.evaluate(() => window.previewLatency);
}

export async function installPlanner(root, {assignments, settings}) {
  const profile = await mkdtemp(resolve(tmpdir(), 'canvas-perf-'));
  const directory = resolve(root, 'dist');
  let context;
  const dispose = async () => {
    await context?.close();
    await rm(profile, {recursive: true, force: true});
  };
  try {
    context = await chromium.launchPersistentContext(profile, {
      headless: true,
      channel: 'chromium',
      timezoneId: 'Asia/Shanghai',
      viewport: {width: 1440, height: 1000},
      args: [`--disable-extensions-except=${directory}`, `--load-extension=${directory}`]
    });
    const external = await simulateCanvas(context, assignments);
    const worker = context.serviceWorkers()[0] || (await context.waitForEvent('serviceworker'));
    await worker.evaluate((entries) => chrome.storage.local.set(entries), {[prefix + 'settings:v1']: settings});
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('https://canvas.illinois.edu/calendar');
    await page.getByRole('button', {name: 'Open planning calendar'}).click();
    await page.getByRole('tab', {name: 'Planner view'}).click();
    const click = (id) => page.locator(`[data-control-id="${id}"]`).click();
    await click('New plan');
    return {
      dispose,
      version: context.browser().version(),
      async run(save) {
        const ms = await generateAndPaint(page);
        if (!save) {
          await click('Discard generated preview');
          assert.equal(await page.locator('.generated-preview').count(), 0);
          return {ms};
        }
        await click('Accept generated plan');
        await click('Save plan');
        await page.locator('.planner-notice').filter({hasText: 'Plan saved'}).waitFor();
        const plan = await worker.evaluate(async (start) => {
          const data = await chrome.storage.local.get(null);
          return Object.entries(data).find(([key]) => key.startsWith(start))?.[1];
        }, prefix + 'plan:');
        assert.equal(Object.keys(plan.tasks).length, assignments.length);
        assert.equal(plan.range.startDate, today);
        assert.deepEqual(errors, []);
        assert.deepEqual(external, []);
        const items = Object.values(plan.tasks);
        const facts = {
          plan,
          items,
          completed: {},
          now: zonedDateTime(today, '00:00', zone),
          loadedRange: plan.range
        };
        check(facts, {status: 'complete', segments: plan.segments});
        return {ms, segments: plan.segments};
      }
    };
  } catch (error) {
    await dispose();
    throw error;
  }
}
