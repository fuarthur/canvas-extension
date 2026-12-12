import {test, expect} from '@playwright/test';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

test('the standalone file works offline, restores a saved plan and resets one scenario', async ({
  page,
  context
}) => {
  const errors = [],
    external = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    if (/^https?:/.test(request.url())) external.push(request.url());
  });
  await context.setOffline(true);
  await page.goto(pathToFileURL(resolve('artifacts/Canvas-Planning-Calendar-Demo.html')).href);
  const status = page.locator('#demo-status');
  const frame = page.frameLocator('iframe');
  const button = (name) => frame.locator(`[data-control-id="${name}"]`);
  await expect(status).toContainText('Ready');
  await expect(frame.locator('.study-next')).toContainText('Reading reflection');
  await button('Planner view').click();
  await button('Generate balanced plan').click();
  await button('Accept generated plan').click();
  await button('Save plan').click();
  await expect(frame.locator('.planner-notice')).toContainText('Plan saved');
  await page.reload();
  await expect(status).toContainText('Ready');
  await expect(frame.locator('.study-next')).toContainText('Saved block');
  await page.locator('#scenario').selectOption('capacity');
  await expect(status).toContainText('constrained capacity');
  await page.locator('#scenario').selectOption('standard');
  await expect(status).toContainText('Ready');
  await expect(frame.locator('.study-next')).toContainText('Saved block');
  await page.getByText('Demo tools').click();
  await page.locator('#reset').click();
  await expect(status).toContainText('Ready');
  await expect(frame.locator('.study-next')).toContainText('Suggested time');
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
});

test('offline toolbar and planner share language, keep a draft and switch scenarios without network access', async ({
  page,
  context
}) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await context.setOffline(true);
  await page.setViewportSize({width: 320, height: 780});
  await page.goto(pathToFileURL(resolve('artifacts/Canvas-Planning-Calendar-Demo.html')).href);
  const frame = page.frameLocator('iframe');
  const status = page.locator('#demo-status');
  await expect(status).toContainText('Ready');
  await frame.locator('[data-control-id="Add to plan"]').click();
  const save = frame.locator('[data-control-id="Save plan"]');
  await expect(save).toBeEnabled();
  await page.getByRole('button', {name: '中文'}).click({timeout: 4000});
  await expect(frame.locator('.shell')).toHaveAttribute('lang', 'zh-CN');
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
  await expect(save).toBeEnabled();
  await expect(page.locator('.demo-bar')).toContainText('演示工具');
  expect(
    await page.locator('#demo-toolbar').evaluate((node) => node.scrollWidth - node.clientWidth)
  ).toBeLessThanOrEqual(1);
  await save.click();
  await expect(frame.locator('.planner-notice')).toContainText('已保存');
  await page.reload();
  await expect(status).toContainText('已就绪');
  await expect(frame.locator('.shell')).toHaveAttribute('lang', 'zh-CN');
  await page.getByLabel('演示场景').selectOption('capacity');
  await expect(status).toContainText('时间不足');
  await expect(frame.locator('.shell')).toHaveAttribute('lang', 'zh-CN');
  await page.getByText('演示工具').click();
  await page.getByLabel('芝加哥时间').selectOption('13');
  await expect(frame.locator('.account-clock')).toContainText('13:00');
  await frame.locator('#planner-tab-settings').click();
  await frame.locator('[data-control-id="Interface language"]').selectOption('en');
  await expect(page.getByRole('button', {name: '中文'})).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  expect(errors).toEqual([]);
});
