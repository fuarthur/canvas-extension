import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {chromium} from '@playwright/test';

const server = spawn(process.execPath, ['scripts/preview.mjs', '--port=4174', '--timeout=120'], {stdio: ['ignore', 'pipe', 'pipe']});
const desktop = {width:1440,height:1040};
const phone = {width:390,height:844};
let browser, count = 0;
try {
  await new Promise((resolve, reject) => {
    server.stdout.on('data', data => { if (data.toString().includes('Fictional demo:')) resolve(); });
    server.stderr.on('data', data => reject(new Error(data.toString())));
    server.on('error', reject);
    server.on('exit', code => { if (code) reject(new Error(`Demo server exited (${code}).`)); });
  });
  await mkdir('docs/demo', {recursive:true});
  browser = await chromium.launch({channel:'chromium',headless:true});
  for (const scenario of ['standard','capacity']) {
    const context = await browser.newContext({viewport:desktop,timezoneId:'Asia/Shanghai',reducedMotion:'reduce'});
    const page = await context.newPage();
    page.setDefaultTimeout(9000);
    await page.goto(`http://127.0.0.1:4174/?scenario=${scenario}`);
    await page.locator('#demo-status').filter({hasText:'Ready'}).waitFor();
    const frame = page.frameLocator('iframe');
    const control = id => frame.locator(`[data-control-id="${id}"]`);
    const tab = id => frame.locator('#planner-tab-' + id).click();
    const capture = async name => {
      await page.mouse.move(2,2);
      await page.screenshot({path:`docs/demo/${name}.png`,animations:'disabled',fullPage:true});
      count++;
    };
    if (scenario === 'standard') {
      await frame.locator('.study-next h3').click();
      await capture('today-desktop');
      await control('Add to plan').click();
      await frame.locator('.week-block.locked').waitFor();
    } else await tab('planner');
    await control('Generate balanced plan').click();
    await frame.locator('.generated-preview').waitFor();
    if (scenario === 'standard') {
      await control('Accept generated plan').click();
      await control('Save plan').click();
      await frame.locator('.planner-notice').filter({hasText:'Plan saved'}).waitFor();
      await capture('planner-desktop');
      for (const view of ['calendar','workload','tasks']) {
        await tab(view);
        await capture(view + '-desktop');
      }
      await page.setViewportSize(phone);
      await capture('tasks-narrow');
      await tab('planner');
      await frame.locator('.week-agenda').waitFor();
      await capture('planner-narrow');
      await tab('settings');
      await control('Interface language').selectOption('zh-CN');
      await frame.locator('.shell[lang="zh-CN"]').waitFor();
      await control('Interface theme').selectOption('dark');
      await frame.locator('#canvas-planning-calendar-root[data-theme="dark"]').waitFor({state:'attached'});
      await tab('today');
      await capture('today-zh-narrow');
      await control('Start focus').click();
      await frame.locator('.focus-panel').waitFor();
      await capture('focus-zh-narrow');
      await control('Cancel timer').click();
      for (const hour of ['10','21']) {
        await page.getByText('演示工具').click();
        await page.getByLabel('芝加哥时间').selectOption(hour);
        await frame.locator('.account-clock').filter({hasText:hour+':00'}).waitFor();
        if (hour === '10') {
          await control('Review plan').click();
          await frame.locator('.study-records button').first().click();
          await frame.locator('.recorded-block').first().waitFor();
          await capture('record-zh-narrow');
          await control('Save plan').click();
          await frame.locator('.planner-notice').filter({hasText:'已保存'}).waitFor();
          await tab('today');
        } else await capture('evening-zh-narrow');
      }
    } else {
      await frame.locator('.generated-preview').evaluate(node => node.scrollIntoView({block:'start'}));
      await capture('capacity-conflict');
    }
    await context.close();
  }
  console.log(`Saved ${count} screenshots of fictional data to docs/demo/.`);
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
