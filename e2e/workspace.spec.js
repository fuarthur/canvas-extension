import {test, expect} from '@playwright/test';

const control = (frame, name) => frame.locator(`[data-control-id="${name}"]`);
async function open(page, view) {
  await page.goto('/?scenario=standard');
  await expect(page.locator('#demo-status')).toContainText('Ready');
  const frame = page.frameLocator('iframe');
  if (view) await frame.locator(`#planner-tab-${view}`).click();
  return frame;
}

test('a detail drawer receives focus, closes before the app, and returns to the same task', async ({page}) => {
  const frame = await open(page, 'tasks');
  const task = control(frame, 'Open Reading reflection');
  await task.click();
  await expect(control(frame, 'Close details')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(frame.locator('.detail')).toHaveCount(0);
  await expect(task).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(frame.locator('.shell')).toHaveCount(0);
});

test('hours and selected workload day survive opening details and marking work complete', async ({page}) => {
  const frame = await open(page, 'workload');
  const hours = control(frame, 'Show estimated hours');
  await hours.click();
  await frame.locator('[data-chart-day="2026-11-06"]').click();
  const list = frame.locator('.day-list');
  await list.getByRole('button', {name: 'Open Reading reflection'}).click();
  await control(frame, 'Close details').click();
  await expect(hours).toHaveAttribute('aria-pressed', 'true');
  await expect(list).toContainText('Reading reflection');
  await list.getByRole('button', {name: 'Complete Reading reflection'}).click();
  await expect(list).not.toContainText('Reading reflection');
  await expect(list).toContainText('Design review');
  await expect(hours).toHaveAttribute('aria-pressed', 'true');
});

test('a plan save failure is visible beside the controls and retry keeps the edit', async ({page}) => {
  const frame = await open(page, 'planner');
  await control(frame, 'Expand plan settings').click();
  await control(frame, 'Plan name').fill('Saved on retry');
  await control(frame, 'Plan name').press('Tab');
  await page.getByText('Demo tools').click();
  await page.getByRole('button', {name: 'Fail next save'}).click();
  await control(frame, 'Save plan').click();
  const notice = frame.locator('.planner-notice');
  await expect(notice).toContainText('Could not save');
  await expect(notice).toBeInViewport();
  await control(frame, 'Save plan').click();
  await expect(notice).toContainText('Plan saved');
  await expect(notice).toBeInViewport();
  await expect(control(frame, 'Plan name')).toHaveValue('Saved on retry');
});

test('phone calendar fits seven days, opens a visible list and lets you select an empty day', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  const frame = await open(page, 'calendar');
  const month = frame.locator('.month');
  expect(await month.evaluate(node => node.getBoundingClientRect().right <= innerWidth)).toBe(true);
  await frame.locator('[data-pressure-day="2026-11-06"]').click();
  await expect(frame.locator('.day-list')).toContainText('Reading reflection');
  await expect(frame.locator('.day-list h2')).toBeInViewport();
  await frame.locator('[data-calendar-day="2026-11-10"]').click();
  await expect(frame.locator('.day-list')).toContainText('No remaining tasks');
});

test('keyboard search opens a task by course without replacing the current list filters', async ({page}) => {
  const frame = await open(page, 'tasks');
  const filter = control(frame, 'Search all tasks');
  await filter.fill('reflection');
  await page.keyboard.press('Control+k');
  const input = frame.getByRole('combobox', {name: 'Find a task'});
  await expect(input).toBeFocused();
  await expect(frame.locator('.shell')).toHaveAttribute('inert', '');
  await page.keyboard.press('Shift+Tab');
  await expect(frame.locator('.quick-find :focus')).toHaveCount(1);
  await filter.evaluate(element => element.focus());
  await expect(filter).not.toBeFocused();
  await input.fill('demo202 systems');
  await expect(frame.getByRole('listbox').getByRole('option', {selected: true})).toContainText('Systems lab');
  await input.press('Enter');
  await expect(frame.locator('.detail h2')).toHaveText('Systems lab');
  await page.keyboard.press('Escape');
  await expect(filter).toHaveValue('reflection');
  await expect(filter).toBeFocused();
  await control(frame, 'Search all calendars').click();
  await input.fill('nothing matches this');
  await expect(frame.locator('.quick-find-empty')).toBeVisible();
  await input.press('Escape');
  await expect(control(frame, 'Search all calendars')).toBeFocused();
});

test('Today fits work around a meeting, keeps a no-slot task honest, and supports completion, undo and reload', async ({page}) => {
  const frame = await open(page);
  const next = frame.locator('.study-next');
  await expect(next).toContainText('Reading reflection');
  await expect(next).toContainText('09:00 – 09:45');
  await expect(frame.locator('.daily-budget')).toContainText('1h 15m');
  await frame.getByRole('button', {name: 'Preview Systems lab'}).click();
  await expect(next).toContainText('11:00 – 13:00');
  await expect(frame.locator('.time-entry.event')).toContainText('Studio meeting');
  await frame.getByRole('button', {name: 'Preview Prototype milestone'}).click();
  await expect(next).toContainText('No full slot today');
  await expect(frame.locator('.time-entry.suggested')).toHaveCount(0);
  await frame.getByRole('button', {name: 'Preview Reading reflection'}).click();
  await control(frame, 'Mark done locally').click();
  await expect(next).toContainText('Systems lab');
  await control(frame, 'Undo completion').click();
  await expect(next).toContainText('Reading reflection');
  await control(frame, 'Mark done locally').click();
  await expect(next).toContainText('Systems lab');
  await page.reload();
  await expect(next).toContainText('Systems lab');
});

test('failed completion stays editable and stale saved work cannot masquerade as a suggestion', async ({page}) => {
  const frame = await open(page);
  await page.getByText('Demo tools').click();
  await page.getByRole('button', {name: 'Fail next save'}).click();
  await expect(page.locator('#demo-status')).toContainText('Next save will fail');
  await control(frame, 'Mark done locally').click();
  await expect(frame.locator('.today-feedback')).toContainText('Demo save failed');
  await expect(frame.locator('.study-next')).toContainText('Reading reflection');
  await control(frame, 'Mark done locally').click();
  await expect(frame.locator('.today-feedback')).toContainText('marked done');
  await control(frame, 'Undo completion').click();
  await expect(frame.locator('.study-next')).toContainText('Reading reflection');
  await frame.locator('#planner-tab-planner').click();
  await control(frame, 'Generate balanced plan').click();
  await control(frame, 'Accept generated plan').click();
  await control(frame, 'Save plan').click();
  await expect(frame.locator('.planner-notice')).toContainText('Plan saved');
  await frame.locator('#planner-tab-today').click();
  await expect(frame.locator('.study-next')).toContainText('Saved block');
  await page.getByText('Demo tools').click();
  await page.getByRole('button', {name: 'Simulate deadline change'}).click();
  await expect(frame.locator('.study-next')).toContainText('Check your schedule');
  await expect(frame.locator('.time-entry.scheduled')).toHaveCount(0);
  await control(frame, 'Review plan').click();
  await expect(control(frame, 'Update plan task data')).toBeVisible();
});

test('preview shows local times and a saved plan exports only verified, unfinished study blocks', async ({page}) => {
  const {readFile} = await import('node:fs/promises');
  const frame = await open(page, 'planner');
  const exportButton = control(frame, 'Export study blocks');
  await control(frame, 'Generate balanced plan').click();
  const preview = frame.locator('.generated-preview');
  await expect(preview.locator('.study-block')).toHaveCount(6);
  await expect(preview.locator('.study-block').first()).toContainText('Reading reflection');
  await expect(preview.locator('.study-block').first()).toContainText('09:00 – 09:45');
  await expect(exportButton).not.toBeVisible();
  await control(frame, 'Accept generated plan').click();
  await expect(exportButton).not.toBeVisible();
  await control(frame, 'Save plan').click();
  async function readExport() {
    const [file] = await Promise.all([page.waitForEvent('download'), exportButton.click()]);
    expect(file.suggestedFilename()).toMatch(/\.ics$/);
    return readFile(await file.path(), 'utf8');
  }
  const calendar = await readExport();
  expect(calendar.match(/BEGIN:VEVENT/g)).toHaveLength(6);
  expect(calendar).toContain('SUMMARY:Reading reflection');
  expect(calendar).toContain('DTSTART:20261105T150000Z\r\nDTEND:20261105T154500Z');
  expect(calendar).not.toMatch(/meeting|Design review|Completed sample|https:|assignment:/);
  await frame.locator('#planner-tab-today').click();
  await control(frame,'Mark done locally').click();
  await expect(frame.locator('.today-feedback')).toContainText('marked done');
  await frame.locator('#planner-tab-planner').click();
  const updated = await readExport();
  expect(updated.match(/BEGIN:VEVENT/g)).toHaveLength(5);
  expect(updated).not.toContain('Reading reflection');
  await control(frame, 'Expand plan settings').click();
  await control(frame, 'Plan name').fill('Uncommitted');
  await expect(exportButton).not.toBeVisible();
  await control(frame, 'Save plan').click();
  await expect(exportButton).toBeVisible();
  await page.getByText('Demo tools').click();
  await page.getByRole('button', {name: 'Simulate deadline change'}).click();
  await expect(control(frame, 'Update plan task data')).toBeVisible();
  await expect(exportButton).not.toBeVisible();
  await expect(frame.locator('.plan-status')).not.toContainText('deadline checks passed');
});

test('a focus timer can pause, minimize, reload and expire without changing completion', async ({page}) => {
  await page.clock.install();
  const frame = await open(page);
  const panel = frame.getByRole('dialog',{name:'Focus timer'});
  await expect(panel.getByRole('checkbox')).toHaveCount(0);
  await control(frame,'Start focus').click();
  await expect(panel).toContainText('Reading reflection');
  await control(frame,'Focus duration in minutes').fill('1');
  await control(frame,'Start timer').click();
  await expect(control(frame,'Pause timer')).toBeVisible();
  await page.clock.fastForward(13000);
  await control(frame,'Pause timer').click();
  const remaining = await panel.getByRole('timer').textContent();
  expect(remaining).toMatch(/^00:4\d$/);
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await frame.locator('#planner-tab-calendar').click();
  await page.clock.fastForward(70000);
  await expect(control(frame,'Open focus timer')).toContainText(remaining);
  await page.reload();
  await control(frame,'Open focus timer').click();
  await expect(panel.getByRole('timer')).toHaveText(remaining);
  await control(frame,'Resume timer').click();
  await expect(control(frame,'Pause timer')).toBeVisible();
  await page.clock.fastForward(61000);
  await expect(panel.getByRole('timer')).toHaveText('00:00');
  await expect(panel).toContainText('Session complete');
  await control(frame,'End timer').click();
  await expect(control(frame,'Open focus timer')).toHaveCount(0);
  await expect(frame.locator('.study-next')).toContainText('Reading reflection');
});

test('failed timer start stays editable, retries and restores the detail panel on minimize', async ({page}) => {
  await page.setViewportSize({width: 390,height: 800});
  const frame = await open(page, 'tasks');
  await control(frame,'Open Systems lab').click();
  await control(frame,'Start focus from task').click();
  const panel = frame.getByRole('dialog',{name:'Focus timer'});
  await expect(panel.getByRole('checkbox')).toHaveCount(0);
  await expect(panel).toContainText('Systems lab');
  await page.getByText('Demo tools').click();
  await page.getByRole('button',{name:'Fail next save'}).click();
  await expect(page.locator('#demo-status')).toContainText('Next save will fail');
  await control(frame,'Start timer').click();
  await expect(panel.getByRole('alert')).toContainText('Demo save failed');
  await control(frame,'Start timer').click();
  await expect(control(frame,'Pause timer')).toBeVisible();
  await control(frame,'Minimize timer').click();
  await expect(frame.locator('.detail h2')).toHaveText('Systems lab');
  await expect(control(frame,'Start focus from task')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(frame.locator('.detail')).toHaveCount(0);
  await expect(control(frame,'Open focus timer')).toBeInViewport();
  await control(frame,'Open focus timer').click();
  await control(frame,'End timer').click();
  await expect(control(frame,'Open focus timer')).toHaveCount(0);
});

test('mobile planning starts on the dated agenda, stays editable and switches to the grid',async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  const frame = await open(page,'planner');
  await control(frame,'Generate balanced plan').click();
  await control(frame,'Accept generated plan').click();
  await control(frame,'Save plan').click();
  const agenda = frame.locator('.week-agenda');
  const block = agenda.locator('[data-segment-id]').filter({hasText:'Reading reflection'});
  await expect(block).toBeInViewport();
  await expect(agenda.locator('[data-plan-day="2026-11-01"]')).toHaveCount(0);
  await expect(agenda.locator('[data-fixed-event]').first()).toContainText('Studio meeting');
  await block.locator('.week-block-title').click();
  await expect(control(frame,'Work start time')).toHaveValue('09:00');
  await control(frame,'Work start time').fill('09:15');
  await control(frame,'Update work block').click();
  await expect(block).toContainText('09:15–10:00');
  await control(frame,'Show week grid').click();
  await expect(frame.locator('.week-grid')).toBeVisible();
  await expect(frame.locator('.week-grid [data-segment-id]').first()).toContainText('09:15');
  await control(frame,'Show agenda').click();
  await control(frame,'Next plan week').click();
  await expect(agenda).toContainText('Practice quiz');
  await control(frame,'Current plan week').click();
  await expect(agenda).toContainText('Reading reflection');
});

test('switching from settings protects unfinished plans and keeps save errors in the dialog', async ({page}) => {
  const frame = await open(page, 'planner');
  await control(frame,'Expand plan settings').click();
  await control(frame,'Plan name').fill('In progress');
  await frame.locator('#planner-tab-settings').click();
  await frame.locator('#planner-tab-today').click();
  const dialog = frame.getByRole('alertdialog');
  await expect(dialog).toBeInViewport();
  await expect(control(frame,'Return to editing')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(control(frame,'Plan name')).toHaveValue('In progress');
  await page.getByText('Demo tools').click();
  await page.getByRole('button',{name:'Fail next save'}).click();
  await expect(page.locator('#demo-status')).toContainText('Next save will fail');
  await frame.locator('#planner-tab-tasks').click();
  await control(frame,'Save draft and continue').click();
  await expect(dialog.getByRole('alert')).toContainText('Could not save');
  await expect(dialog.getByRole('alert')).toBeInViewport();
  await control(frame,'Save draft and continue').click();
  await expect(dialog).toHaveCount(0);
  await expect(frame.locator('#planner-tab-tasks')).toHaveAttribute('aria-selected','true');
  await frame.locator('#planner-tab-planner').click();
  await expect(control(frame,'Plan name')).toHaveValue('In progress');
});

test('an unaccepted preview is never mistaken for a saved schedule', async ({page}) => {
  const frame = await open(page, 'planner');
  await control(frame,'Generate balanced plan').click();
  await expect(frame.locator('.generated-preview')).toBeVisible();
  await expect(control(frame,'Save plan')).toBeDisabled();
  await control(frame,'Accept generated plan').click();
  await expect(control(frame,'Save plan')).toBeEnabled();
});

test('adding a suggested time locks a draft block until explicitly saved and regenerated', async ({page}) => {
  const frame = await open(page);
  const keep = control(frame,'Add to plan');
  await keep.click();
  const pinned = frame.locator('.week-block.locked');
  await expect(pinned).toContainText('Reading reflection');
  await expect(pinned).toContainText('09:00–09:45');
  await frame.locator('#planner-tab-today').click();
  await control(frame,'Discard draft changes').click();
  await expect(frame.locator('.study-next')).toContainText('Suggested time');
  await keep.click();
  await control(frame,'Generate balanced plan').click();
  await control(frame,'Accept generated plan').click();
  await expect(pinned).toContainText('09:00–09:45');
  await control(frame,'Save plan').click();
  await expect(frame.locator('.planner-notice')).toContainText('Plan saved');
  await page.reload();
  await expect(frame.locator('.study-next')).toContainText('Saved block');
  await expect(keep).toHaveCount(0);
  await frame.locator('#planner-tab-calendar').click();
  const block=frame.locator('.month-study-block').first();
  await expect(block).toContainText('09:00–09:45');
  await expect(block).toContainText('Reading reflection');
  await block.click();
  await expect(pinned).toHaveCount(1);
  await expect(pinned.locator('.week-block-title')).toBeFocused();
});

test('a first plan can be previewed directly with study capacity based on actual events', async ({page}) => {
  const frame = await open(page,'planner');
  await frame.locator('.plan-more-actions > summary').click();
  await control(frame,'Delete plan').click();
  await expect(control(frame,'Cancel delete plan')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(frame.getByRole('alertdialog')).toHaveCount(0);
  if (!await frame.locator('.plan-more-actions').evaluate(node => node.open)) {
    await frame.locator('.plan-more-actions > summary').click();
  }
  await control(frame,'Delete plan').click();
  await control(frame,'Confirm delete plan').click();
  const intro = frame.locator('.plan-start');
  await expect(intro).toContainText('Plan the next 14 days');
  await expect(intro).toContainText('6 assignments');
  await expect(intro.locator('[data-study-day="2026-11-05"]')).toContainText('2h');
  await expect(control(frame,'New plan')).toHaveCount(1);
  await page.setViewportSize({width:350,height:760});
  await expect(control(frame,'Generate preview')).toBeInViewport();
  await expect(intro).toHaveJSProperty('scrollWidth',await intro.evaluate(node => node.clientWidth));
  await control(frame,'Generate preview').click();
  await expect(frame.locator('.study-block')).toHaveCount(6);
  await expect(control(frame,'Save plan')).toBeDisabled();
  await control(frame,'Accept generated plan').click();
  await control(frame,'Save plan').click();
  await expect(frame.locator('.planner-notice')).toContainText('Plan saved');
});

async function recordReading(page) {
  const frame=await open(page);
  await control(frame,'Add to plan').click();
  await control(frame,'Save plan').click();
  await expect(frame.locator('.planner-notice')).toContainText('Plan saved');
  await frame.locator('#planner-tab-today').click();
  await page.getByText('Demo tools').click();
  await page.getByLabel('Chicago time').selectOption('10');
  await expect(frame.locator('.study-next')).toContainText('Did you study this block?');
  await control(frame,'Review plan').click();
  const panel=frame.locator('.plan-progress');
  await expect(panel).toContainText('Reading reflection');
  await expect(panel).toContainText('09:00–09:45');
  await panel.getByRole('button',{name:/I studied this block/}).click();
  await expect(panel).toContainText('45 min recorded');
  await expect(frame.locator('.week-block.recorded-block')).toContainText('Reading reflection');
  return {frame, panel};
}

test('a study record survives a reload and generation, with a separate undo for recorded time',async({page})=>{
  await page.setViewportSize({width:390,height:810});
  const {frame, panel} = await recordReading(page);
  await expect(control(frame,'Export study blocks')).toHaveCount(0);
  await control(frame,'Generate balanced plan').click();
  const preview=frame.locator('.generated-preview');
  await expect(preview).toBeVisible();
  await expect(preview.locator('.study-block-list')).not.toContainText('Reading reflection');
  await control(frame,'Accept generated plan').click();
  await control(frame,'Save plan').click();
  await expect(frame.locator('.planner-notice')).toContainText('Plan saved');
  await page.reload();
  await expect(frame.locator('.account-clock')).toContainText('10:00');
  await frame.locator('#planner-tab-planner').click();
  await expect(panel.locator('summary')).toContainText('45 min recorded');
  await panel.locator('summary').click();
  await panel.getByRole('button',{name:/Undo record/}).click();
  await expect(panel).toContainText('0 min recorded');
  await expect(frame.locator('.plan-status')).toContainText('checks to review');
  await frame.locator('#planner-tab-tasks').click();
  await control(frame,'Discard draft changes').click();
  await expect(control(frame,'Open Reading reflection')).toBeVisible();
});

test('the editor counts recorded time after completion and offers another day in both languages', async ({page}) => {
  const {frame} = await recordReading(page);
  await control(frame, 'Save plan').click();
  await expect(frame.locator('.planner-notice')).toContainText('Plan saved');
  await frame.locator('#planner-tab-tasks').click();
  await control(frame, 'Complete Reading reflection').click();
  await expect(control(frame, 'Complete Reading reflection')).toHaveCount(0);
  await frame.locator('#planner-tab-planner').click();
  await control(frame, 'Arrange Design critique').click();
  await expect(control(frame, 'Work minutes')).toHaveValue('90');
  const editor = frame.locator('.arrange-editor');
  await control(frame, 'Add work block').click();
  await expect(editor).toContainText('75 min of study time left');
  await expect(frame.locator('.week-block').filter({hasText: 'Design critique'})).toHaveCount(0);

  await page.getByRole('button', {name: '中文'}).click();
  await expect(frame.locator('.shell')).toHaveAttribute('lang', 'zh-CN');
  await control(frame, 'Add work block').click();
  await expect(editor).toContainText('当天还可安排 75 分钟');
  await control(frame, 'Work date').fill('2026-11-06');
  await control(frame, 'Add work block').click();
  await expect(editor).toHaveCount(0);
  await expect(frame.locator('[data-plan-day="2026-11-06"]')).toContainText('Design critique');
});
