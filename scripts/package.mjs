import {execFileSync} from 'node:child_process';
import {chmod, copyFile, mkdir, mkdtemp, readFile, rename, rm, utimes} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';

const manifest = JSON.parse(await readFile('dist/manifest.json', 'utf8'));
const files = [
  ...new Set([
    'manifest.json',
    manifest.background.service_worker,
    ...manifest.content_scripts.flatMap((script) => script.js),
    ...Object.values(manifest.icons),
    ...Object.values(manifest.action.default_icon),
    'icons/deadline-128.png',
    'demo.html',
    'demo.css',
    'demo.js'
  ])
].sort();

const name = 'Canvas-Planning-Calendar.zip';
const scratch = await mkdtemp(resolve('artifacts', '.package-'));
try {
  const archive = resolve(scratch, name);
  const timestamp = new Date('2000-01-01T00:00:00Z');
  for (const file of files) {
    if (!/^(?:icons\/)?[a-z0-9-]+\.(?:js|json|css|html|png)$/.test(file))
      throw new Error('Unexpected package path ' + file);
    const target = resolve(scratch, file);
    await mkdir(dirname(target), {recursive: true});
    await copyFile(resolve('dist', file), target);
    await chmod(target, 0o644);
    await utimes(target, timestamp, timestamp);
  }
  execFileSync('zip', ['-qX', archive, ...files], {cwd: scratch, env: {...process.env, TZ: 'UTC', ZIPOPT: ''}});
  execFileSync('unzip', ['-tq', archive]);
  await rename(archive, resolve('artifacts', name));
  console.log(`Verified artifacts/${name} (${files.length} files, version ${manifest.version})`);
} finally {
  await rm(scratch, {recursive: true, force: true});
}
