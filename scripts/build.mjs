import { build } from 'esbuild';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';

await mkdir('dist', { recursive: true });
await build({
  entryPoints: { appearance:'src/appearance-entry.js',content: 'src/content.js', background: 'src/background.js', 'calendar-bridge': 'src/calendar-bridge-entry.js' },
  outdir: 'dist',
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'chrome114',
  sourcemap: false,
  minify: false
});
await build({entryPoints: ['demo/demo.js'], outfile: 'dist/demo.js', bundle: true, format: 'esm', platform: 'browser', target: 'chrome114'});
await copyFile('manifest.json', 'dist/manifest.json');
await copyFile('demo/index.html', 'dist/demo.html');
await copyFile('demo/demo.css', 'dist/demo.css');
await mkdir('dist/icons',{recursive:true});
await copyFile('assets/deadline-128.png','dist/icons/deadline-128.png');
for (const size of [16,32,48,128]) {
  await copyFile(`assets/planner-${size}.png`,`dist/icons/planner-${size}.png`);
}

const [html, css, script] = await Promise.all(['html','css','js'].map(extension => readFile('dist/demo.' + extension, 'utf8')));
const standalone = html
  .replace('<link rel="stylesheet" href="./demo.css">', () => `<style>${css.replace(/<\/style/gi,'<\\/style')}</style>`)
  .replace('<script type="module" src="./demo.js"></script>', () => `<script type="module">${script.replace(/<\/script/gi,'<\\/script')}</script>`);
if (standalone.includes('"./demo.js"') || standalone.includes('"./demo.css"') || !standalone.includes('<style>') || !standalone.includes('<script type="module">')) {
  throw new Error('The offline demo must include the bundled script and stylesheet.');
}
await mkdir('artifacts', {recursive:true});
await writeFile('artifacts/Canvas-Planning-Calendar-Demo.html',standalone);
