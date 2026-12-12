import {dateKey} from '../src/dates.js';
import {simulateCanvas} from './support/canvas.js';
import {test, expect, chromium} from '@playwright/test';
import {resolve} from 'node:path';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';

async function checkNewMeeting(page, worker, events) {
  const {segments, timeZone} = await worker.evaluate(async () => {
    const state = await chrome.storage.local.get(null);
    return Object.entries(state).find(([key]) => key.includes(':plan:'))[1];
  });
  const [block] = segments;
  await page.locator('#planner-tab-calendar').click();
  const day = page.locator(`[data-calendar-day="${dateKey(block.startAt, timeZone)}"]`);
  if (!(await day.count())) await page.locator('[data-control-id="Next month"]').click();
  await day.locator('.day-number').click();
  await expect(page.locator('.month-study-block')).toBeVisible();
  await expect(page.locator('.month-study .notice')).toHaveCount(0);
  events.push({
    id: 86,
    title: 'New seminar',
    context_code: 'course_101',
    start_at: block.startAt,
    end_at: block.endAt
  });
  await page.locator('[data-control-id="Refresh calendar"]').click();
  await expect(day).toHaveAccessibleName(/Review plan/);
  await page.locator('.bar.event[data-item-key="event:86"]').click();
  await expect(page.locator('.detail h2')).toHaveText('New seminar');
  await page.keyboard.press('Escape');
  await day.locator('.day-number').click();
  await expect(page.locator('.month-study .notice')).toContainText('New seminar');
  await page.locator('.month-study-block').click();
  await expect(page.locator('#planner-tab-planner')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('[data-control-id="Export study blocks"]')).toHaveCount(0);
}

test('built Manifest V3 extension mounts, schedules through its worker and persists a plan with simulated Canvas', async () => {
  const profile = await mkdtemp(resolve(tmpdir(), 'canvas-extension-e2e-'));
  const extension = resolve(process.env.CANVAS_EXTENSION_DIR || 'dist');
  const context = await chromium.launchPersistentContext(profile, {
    channel: 'chromium',
    headless: true,
    viewport: {width: 1440, height: 1000},
    timezoneId: 'Asia/Shanghai',
    args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`]
  });
  try {
    const now = new Date();
    const start = new Date(now.getTime() + 86400000).toISOString();
    const due = new Date(now.getTime() + 7 * 86400000).toISOString();
    const events = [];
    const external = await simulateCanvas(
      context,
      [
        {
          id: 'assignment_1001',
          title: 'Simulated integration lab',
          context_code: 'course_101',
          assignment: {due_at: due, unlock_at: start, user_submitted: false}
        }
      ],
      events
    );
    const page = await context.newPage();
    await page.goto('https://canvas.illinois.edu/calendar?canvas_planner=open');
    await expect(page.getByRole('dialog', {name: 'Planning calendar'})).toBeVisible();
    await expect(page).toHaveURL('https://canvas.illinois.edu/calendar');
    const worker = context.serviceWorkers()[0] || (await context.waitForEvent('serviceworker'));
    const toggle = () =>
      worker.evaluate(async () => {
        const [calendar] = await chrome.tabs.query({url: 'https://canvas.illinois.edu/calendar*'});
        return chrome.tabs.sendMessage(calendar.id, {type: 'PLANNER_TOGGLE'});
      });
    await expect(page.locator('#planner-tab-planner')).toBeEnabled();
    expect(await toggle()).toEqual({handled: true});
    await expect(page.locator('.shell')).toHaveCount(0);
    expect(await toggle()).toEqual({handled: true});
    await page.getByRole('tab', {name: 'Planner view'}).click();
    await expect(page.locator('.plan-start')).toContainText('1 assignment');
    await page.locator('[data-control-id="New plan"]').click();
    await page.locator('[data-control-id="Generate balanced plan"]').click();
    await expect(page.locator('.generated-preview h3')).toHaveText('Generated plan preview');
    await page.locator('[data-control-id="Accept generated plan"]').click();
    await page.locator('[data-control-id="Save plan"]').click();
    await expect(page.locator('.planner-notice')).toContainText('Plan saved');
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('[data-control-id="Export study blocks"]').click()
    ]);
    expect(await readFile(await file.path(), 'utf8')).toContain('SUMMARY:Simulated integration lab');
    await page.getByRole('tab', {name: 'Task list view'}).click();
    await page.locator('[data-control-id="Open Simulated integration lab"]').click();
    await page.locator('[data-control-id="Start focus from task"]').click();
    const optIn = page.getByRole('checkbox', {name: 'Notify me when this timer ends'});
    await expect(optIn).not.toBeChecked();
    await optIn.check();
    await page.locator('[data-control-id="Start timer"]').click();
    const hasAlarm = () =>
      worker.evaluate(async () => Boolean(await chrome.alarms.get('canvas-planner:focus:end')));
    await expect(page.locator('[data-control-id="Pause timer"]')).toBeVisible();
    await expect.poll(hasAlarm).toBe(true);
    await page.locator('[data-control-id="Pause timer"]').click();
    await expect.poll(hasAlarm).toBe(false);
    await page.locator('[data-control-id="Resume timer"]').click();
    await expect.poll(hasAlarm).toBe(true);
    await page.reload();
    await expect(page.locator('.shell')).toHaveCount(0);
    await page.getByRole('button', {name: 'Open planning calendar'}).click();
    await page.locator('[data-control-id="Open focus timer"]').click();
    await expect(page.locator('.focus-panel')).toContainText('Simulated integration lab');
    await page.locator('[data-control-id="End timer"]').click();
    await expect.poll(hasAlarm).toBe(false);
    await page.getByRole('tab', {name: 'Planner view'}).click();
    await expect(page.locator('.plan-status')).toContainText('All tasks arranged');
    await checkNewMeeting(page, worker, events);
    const extensionId = new URL(worker.url()).hostname;
    await page.goto(`chrome-extension://${extensionId}/demo.html`);
    await expect(page.locator('#demo-status')).toContainText('Ready');
    await page.frameLocator('iframe').getByRole('tab', {name: 'Planner view'}).click();
    await page.frameLocator('iframe').locator('[data-control-id="Generate balanced plan"]').click();
    await expect(page.frameLocator('iframe').locator('.generated-preview h3')).toHaveText('Generated plan preview');
    expect(external).toEqual([]);
  } finally {
    await context.close();
    await rm(profile, {recursive: true, force: true});
  }
});
