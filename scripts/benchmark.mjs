import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {cpus} from 'node:os';
import {resolve} from 'node:path';
import {performance} from 'node:perf_hooks';
import {pathToFileURL} from 'node:url';
import {fixture, check} from './benchmark-fixtures.mjs';

const option = (key) => process.argv.find((arg) => arg.startsWith('--' + key + '='))?.slice(key.length + 3);
const baseline = option('baseline');
const browser = process.argv.includes('--browser');
const rounds = 7;
const roots = baseline ? {baseline, current: '.'} : {current: '.'};
const versions = [];
for (const [name, root] of Object.entries(roots)) {
  const path = resolve(root, 'src/scheduler.js');
  const {generateSchedule} = await import(pathToFileURL(path));
  const hash = createHash('sha256')
    .update(await readFile(path))
    .digest('hex');
  versions.push({name, root, generateSchedule, hash});
}

const report = {
  measuredAt: new Date().toISOString(),
  node: process.version,
  platform: process.platform + '/' + process.arch,
  cpu: cpus()[0].model,
  rounds,
  schedulerSHA256: Object.fromEntries(versions.map((v) => [v.name, v.hash])),
  method:
    'Fixed synthetic 28-day inputs with one warmup per version and size. Seven timed runs per side in alternating order with a 5 s solver budget. Each plan must pass independent checks and match the reference placements.',
  results: []
};
const samples = () => Object.fromEntries(versions.map((v) => [v.name, []]));
const summarize = (series) =>
  Object.fromEntries(
    Object.entries(series).map(([name, runs]) => {
      const timesMs = runs.map((x) => Number(x.toFixed(2)));
      assert.equal(timesMs.length, rounds);
      const sorted = [...timesMs].sort((a, b) => a - b);
      return [name, {timesMs, medianMs: sorted[Math.floor(rounds / 2)], rangeMs: [sorted[0], sorted.at(-1)]}];
    })
  );
const placements = (blocks) => blocks.map((block) => [block.itemKey, block.startAt, block.endAt]).sort();

for (const count of [20, 60, 200]) {
  const input = fixture(count),
    timings = samples();
  const result = {tasks: count, days: 28, totalWorkMinutes: count * 30};
  let reference;
  for (let run = 0; run <= rounds; run++) {
    for (const {name, generateSchedule} of versions) {
      const basis = structuredClone(input);
      const start = performance.now();
      const output = await generateSchedule(basis, {budgetMs: 5000});
      const elapsed = performance.now() - start;
      check(input, output);
      reference ??= placements(output.segments);
      assert.deepEqual(placements(output.segments), reference);
      if (run) timings[name].push(elapsed);
    }
  }
  Object.assign(result, {status: 'complete', blocks: reference.length, failures: 0, solver: summarize(timings)});
  report.results.push(result);
}

if (browser) {
  const {browserFixture, installPlanner} = await import('./benchmark-browser.mjs');
  report.browserMethod =
    'Headless Chromium, unpacked extension, intercepted requests, fictional data. The first day has no study time. From the Generate click through the next two animation frames after visible preview layout, including worker and UI work. Check every preview and read back the final saved plan. No live network.';
  for (const result of report.results) {
    const input = browserFixture(result.tasks),
      timings = samples(),
      sessions = [];
    report.browserStartDay = input.today;
    let reference;
    try {
      for (const {name, root} of versions) {
        const app = await installPlanner(root, input);
        sessions.push({name, app});
        report.chromium = app.version;
      }
      for (let run = 0; run <= rounds; run++) {
        for (const {name, app} of sessions) {
          const {ms, segments} = await app.run(run === rounds).catch((cause) => {
            throw new Error(`Browser run ${run} failed on ${name} with ${result.tasks} assignments.`, {cause});
          });
          if (run) timings[name].push(ms);
          if (segments) {
            reference ??= placements(segments);
            assert.deepEqual(placements(segments), reference);
          }
        }
      }
    } finally {
      await Promise.all(sessions.map(({app}) => app.dispose()));
    }
    result.clickToPreview = summarize(timings);
    result.savedBlocks = reference.length;
  }
}
const json = JSON.stringify(report, null, 2) + '\n';
process.stdout.write(json);
if (option('output')) await writeFile(option('output'), json);
