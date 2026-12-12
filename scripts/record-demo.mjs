import {chromium} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {mkdtemp, readFile, rename, rm} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const size = {width: 1600, height: 900};
const folder = await mkdtemp(resolve('artifacts', '.walkthrough-'));
const file = 'Canvas-Planning-Calendar-Walkthrough.mp4';
const browser = await chromium.launch({headless: true, channel: 'chromium'});
try {
  const context = await browser.newContext({
    viewport: size,
    recordVideo: {dir: folder, size},
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai'
  });
  await context.setOffline(true);
  const page = await context.newPage();
  const video = page.video();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    if (/^https?:/.test(request.url())) errors.push(request.url());
  });
  page.setDefaultTimeout(8000);
  const frame = page.frameLocator('iframe');
  const tab = (name) => frame.locator('#planner-tab-' + name);
  const control = (name) => frame.locator(`[data-control-id="${name}"]`);
  const hold = (ms) => page.waitForTimeout(ms);
  await page.goto(pathToFileURL(resolve('artifacts/Canvas-Planning-Calendar-Demo.html')).href);
  await page.locator('#demo-status').filter({hasText: 'Ready'}).waitFor();
  await page.getByRole('button', {name: '中文'}).click();
  await frame.locator('.shell[lang="zh-CN"]').waitFor();
  await page.addStyleTag({
    content: `
    #captions { display:flex; align-items:center; justify-content:center; gap:24px; height:88px;
      flex:none; background:#102742; color:#f9fcff; font-size:24px; letter-spacing:.01em }
    #captions b { font-size:19px; font-weight:650; font-variant-numeric:tabular-nums; color:#ffca8f; }
    #captions strong { font-size:23px; font-weight:620; }
    #captions span { border-left:1px solid #547698; padding-left:24px; }
    #captions i { position:absolute; height:4px; bottom:0; left:0; background:#ffc383; transition:width .5s ease-out; }
    #pointer { position:fixed; z-index:200; left:0; top:0; pointer-events:none; color:#0d2747;
      transition:transform .43s cubic-bezier(.22,.6,.3,1); filter:drop-shadow(0 2px 2px #142b465c) }
    #pointer::before { content:""; position:absolute; left:-13px; top:-13px; border-radius:50%;
      width:30px; height:30px; background:#ffc66c77; border:2px solid #e48619; }
  `
  });
  await page.evaluate(() => {
    const strip = document.createElement('div');
    strip.id = 'captions';
    strip.innerHTML = '<b></b><strong></strong><span></span><i></i>';
    const mouse = document.createElement('div');
    mouse.id = 'pointer';
    mouse.style.transform = 'translate(105px,260px)';
    mouse.innerHTML =
      '<svg width="25" height="30" viewBox="0 0 25 30"><path d="M2 2 L3 24 L9 19 L13 28 L18 26 L14 17 L22 17 Z" stroke="white" stroke-width="2" fill="currentColor" stroke-linejoin="round"/></svg>';
    document.body.append(strip, mouse);
  });
  const chapter = async (index, name, text) => {
    await page.evaluate(
      ({index, name, text}) => {
        const strip = document.querySelector('#captions');
        strip.querySelector('b').textContent = '0' + index + ' / 07';
        strip.querySelector('strong').textContent = name;
        strip.querySelector('span').textContent = text;
        strip.querySelector('i').style.width = (index / 7) * 100 + '%';
      },
      {index, name, text}
    );
    console.log(index, name);
  };
  async function point(target, click = true) {
    await target.waitFor();
    await target.scrollIntoViewIfNeeded();
    const rect = await target.boundingBox();
    assert.ok(rect);
    const x = rect.x + rect.width * 0.55,
      y = rect.y + rect.height * 0.55;
    await page.evaluate(
      ({x, y}) => {
        document.querySelector('#pointer').style.transform = 'translate(' + x + 'px,' + y + 'px)';
      },
      {x, y}
    );
    await page.mouse.move(x, y, {steps: 12});
    await hold(470);
    if (!click) return;
    await page.evaluate(() =>
      document.querySelector('#pointer').animate([{scale: '1'}, {scale: '.68'}, {scale: '1'}], {duration: 250})
    );
    await target.click();
    await hold(360);
  }
  await chapter(1, '今天先做什么', '阅读需要 45 分钟。上午 9 点开始，正好赶上 10 点的会议。');
  await hold(650);
  const start = performance.now();
  await hold(2200);
  await point(frame.locator('.time-entry.suggested'), false);
  await hold(1850);
  await chapter(2, '专注计时', '计时可以暂停、收起，也可以回来继续。作业完成后再单独勾选。');
  await point(control('Start focus'));
  await hold(850);
  await point(control('Start timer'));
  await hold(1450);
  await point(control('Pause timer'));
  await point(control('Minimize timer'));
  await hold(800);
  await chapter(3, '安排学习时间', '把阅读时段锁在草稿里，再为剩下的任务生成计划。');
  await point(control('Add to plan'));
  await hold(1650);
  await point(control('Generate balanced plan'));
  await frame.locator('.generated-preview').waitFor();
  await hold(3250);
  await chapter(4, '保存与导出', '核对预览后接受并保存。导出的 .ics 文件可以导入常用日历。');
  await point(control('Accept generated plan'));
  await point(control('Save plan'));
  await hold(1000);
  const [download] = await Promise.all([page.waitForEvent('download'), point(control('Export study blocks'))]);
  const calendar = await readFile(await download.path(), 'utf8');
  assert.equal(calendar.match(/BEGIN:VEVENT/g)?.length, 6);
  await hold(2000);
  await chapter(5, '从月历回到计划', '小钟标出有学习安排的日期。点右侧的时段，就能回到对应的一周。');
  await point(tab('calendar'));
  await hold(2200);
  await point(frame.locator('.month-study-block').first());
  await hold(1350);
  await chapter(6, '记录已经学过的时间', '把演示时钟调到 10 点。记下刚学过的 45 分钟，作业仍然保留在待办里。');
  await point(page.getByText('演示工具'));
  await point(page.locator('#demo-hour'), false);
  await page.locator('#demo-hour').selectOption('10');
  await hold(1400);
  await point(frame.locator('.study-records button').first());
  await hold(1050);
  await point(control('Save plan'));
  await hold(950);
  await chapter(7, '快速查找', '按 / 搜索作业或课程。按回车打开详情，按 Esc 回到原来的页面。');
  await page.keyboard.press('/');
  const field = frame.getByRole('combobox', {name: '查找任务'});
  await field.waitFor();
  await hold(550);
  await field.pressSequentially('Systems', {delay: 145});
  await hold(1000);
  await field.press('Enter');
  await frame.locator('.detail h2').filter({hasText: 'Systems lab'}).waitFor();
  await hold(2300);
  await page.keyboard.press('Escape');
  await point(tab('today'));
  await hold(1750);
  const duration = (performance.now() - start) / 1000;
  assert.deepEqual(errors, []);
  await context.close();
  const raw = await video.path();
  const length = Number(
    execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', raw], {
      encoding: 'utf8'
    })
  );
  const output = resolve(folder, file);
  execFileSync('ffmpeg', [
    '-hide_banner',
    '-loglevel',
    'error',
    '-ss',
    String(Math.max(0, length - duration)),
    '-i',
    raw,
    '-an',
    '-c:v',
    'libx264',
    '-crf',
    '16',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    output
  ]);
  await rename(output, resolve('artifacts', file));
  console.log('Recorded ' + file);
} finally {
  await browser.close();
  await rm(folder, {recursive: true, force: true});
}
