import {test, expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function workspace(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=standard');
  await expect(page.locator('#demo-status')).toContainText('Ready');
  const frame = page.frameLocator('iframe');
  const control = (name) => frame.locator(`[data-control-id="${name}"]`);
  const tab = (name) => frame.locator('#planner-tab-' + name).click();
  return {frame, tab, control, errors};
}

for (const [platform, shortcut] of [
  ['Linux x86_64', 'Ctrl K'],
  ['MacIntel', '⌘ K']
]) {
  test(`the search button name includes its visible ${shortcut} shortcut`, async ({page}) => {
    await page.addInitScript((value) => Object.defineProperty(navigator, 'platform', {value}), platform);
    const {control} = await workspace(page);
    const search = control('Search all calendars');
    await expect(search.locator('kbd')).toBeVisible();
    await expect(search.locator('kbd')).toHaveText(shortcut);
    const report = await new AxeBuilder({page}).withRules(['label-content-name-mismatch']).analyze();
    expect(report.violations.map((issue) => issue.id)).toEqual([]);
    await expect(search).toHaveAccessibleName('Find ' + shortcut);
  });
}

for (const [width, language, theme] of [
  [1280, 'en', 'light'],
  [390, 'zh-CN', 'dark']
]) {
  test(`primary views and overlays are usable at ${width}px in ${language} with ${theme} colors`, async ({
    page
  }) => {
    test.setTimeout(90000);
    await page.setViewportSize({width, height: 860});
    const {frame, tab, control, errors} = await workspace(page);
    if (theme !== 'light') {
      await tab('settings');
      await control('Interface theme').selectOption(theme);
      await expect(control('Interface theme')).toHaveValue(theme);
      await control('Interface language').selectOption(language);
      await expect(frame.locator('.shell')).toHaveAttribute('lang', language);
      await tab('today');
    }
    const check = async (label) => {
      const report = await new AxeBuilder({page}).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      const violations = report.violations.map((issue) => ({
        id: issue.id,
        impact: issue.impact,
        examples: issue.nodes.slice(0, 3).map((node) => [node.target, node.failureSummary])
      }));
      expect.soft(violations, label).toEqual([]);
      expect
        .soft(
          await frame.locator('.shell').evaluate((node) => {
            const content = node.querySelector('.content');
            return Math.max(node.scrollWidth - node.clientWidth, content.scrollWidth - content.clientWidth);
          }),
          label + ' horizontal overflow'
        )
        .toBeLessThanOrEqual(1);
    };
    await check('Today');
    await control('Start focus').click();
    await check('Focus');
    await control('Start timer').click();
    await control('Pause timer').click();
    await expect(control('Resume timer')).toBeEnabled();
    await check('Paused timer');
    await page.keyboard.press('Escape');
    await control('Search all calendars').click();
    await check('Find');
    await page.keyboard.press('Escape');
    for (const view of ['calendar', 'tasks', 'workload', 'settings', 'planner']) {
      await tab(view);
      await check(view);
      if (view === 'tasks') {
        await control('Select all filtered tasks').check();
        await control('Edit selected estimates').click();
        await frame.locator('.task-more-filters > summary').click();
        await check('Batch edits and filters');
        await control('Open Reading reflection').first().click();
        await frame.locator('.detail-planning-options > summary').click();
        await check('Task dates');
        await control('Close details').click();
      }
      if (view === 'settings') {
        await frame.locator('.calendar-selection > summary').click();
        await check('Calendar selection');
      }
    }
    await tab('today');
    await control('Add to plan').click();
    await expect(frame.locator('.week-block.locked')).toBeVisible();
    await control('Generate balanced plan').click();
    await expect(frame.locator('.generated-preview')).toBeVisible();
    await check('Preview');
    await control('Accept generated plan').click();
    await check('Arranged');
    await tab('today');
    await expect(frame.getByRole('alertdialog')).toBeVisible();
    await check('Draft protection');
    await page.keyboard.press('Escape');
    await control('Save plan').click();
    await expect(control('Export study blocks')).toBeVisible();
    await check('Saved plan');
    await tab('calendar');
    await expect(frame.locator('.month-study-block').first()).toBeVisible();
    await check('Saved work on the calendar');
    await frame.locator('.month-study-block').first().click();
    await frame.locator('.week-block:not(.fixed-block) .week-block-title').first().click();
    await check('Adjust block');
    await control('Cancel arranging task').click();
    await page.getByText(language === 'en' ? 'Demo tools' : '演示工具').click();
    await check('Demo clock');
    await page.getByLabel(language === 'en' ? 'Chicago time' : '芝加哥时间').selectOption('10');
    await expect(frame.locator('.study-records button').first()).toBeVisible();
    await check('Past blocks');
    await frame.locator('.study-records button').first().click();
    await expect(frame.locator('.recorded-block').first()).toBeVisible();
    await check('Study time recorded');
    await control('Save plan').click();
    await expect(control('Export study blocks')).toBeVisible();
    await tab('calendar');
    await page.getByText(language === 'en' ? 'Demo tools' : '演示工具').click();
    await page
      .getByRole('button', {name: language === 'en' ? 'Simulate deadline change' : '模拟截止时间变更'})
      .click();
    await expect(frame.locator('.month-study .notice')).toBeVisible();
    await expect(frame.locator('[data-calendar-day="2026-11-05"]')).toHaveAccessibleName(
      language === 'en' ? /Review plan/ : /检查计划/
    );
    await check('Calendar after a deadline change');
    expect(errors).toEqual([]);
  });
}

test('calendar offers one tab stop for all dates and follows day and week keys', async ({page}) => {
  const {frame, tab, errors} = await workspace(page);
  await tab('calendar');
  const selection = frame.locator('[data-calendar-day][tabindex="0"]');
  await expect(selection).toHaveCount(1);
  await selection.focus();
  for (const [key, day] of [
    ['ArrowRight', '06'],
    ['ArrowRight', '07'],
    ['ArrowDown', '14'],
    ['Home', '08'],
    ['End', '14'],
    ['ArrowUp', '07'],
    ['ArrowLeft', '06']
  ]) {
    await page.keyboard.press(key);
    await expect(selection).toHaveAttribute('data-calendar-day', '2026-11-' + day);
    await expect(selection).toBeFocused();
    await expect(selection).toHaveAttribute('aria-pressed', 'true');
  }
  await expect(frame.locator('.day-list')).toContainText('Reading reflection');
  expect(errors).toEqual([]);
});

test('keyboard users can open a day on the chart, change course, and see updated estimates', async ({page}) => {
  const {frame, tab, control, errors} = await workspace(page);
  await tab('workload');
  const chart = frame.getByRole('slider');
  await expect(chart).toHaveAttribute('aria-valuenow', '6');
  await chart.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(frame.locator('.day-list')).toContainText('Systems lab');
  await frame.locator('[data-course-load="course_101"]').click();
  await expect(frame.locator('.summary-cards')).toContainText('4 tasks');
  await control('Show estimated hours').click();
  await expect(frame.locator('.day-list')).toContainText('Prototype milestone');
  await expect(chart).toHaveAttribute('aria-valuenow', '11');
  await control('Clear workload filter').click();
  await expect(frame.locator('.summary-cards')).toContainText('8 tasks');
  expect(errors).toEqual([]);
});
