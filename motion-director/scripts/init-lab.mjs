#!/usr/bin/env node
// Set up a motion lab in a project: copy the toolchain into <project>/lab, add the npm scripts,
// ignore render output, and install Playwright's Chromium.
//   node <skill>/scripts/init-lab.mjs <project-dir> [--force] [--no-install]
// --force replaces an existing lab/ (pieces/ is never touched). --no-install skips npm and Chromium.
import { execFileSync } from 'node:child_process';
import { appendFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const project = resolve(args.find((a) => !a.startsWith('--')) ?? '.');
const force = args.includes('--force'), install = !args.includes('--no-install');
const src = fileURLToPath(new URL('../assets/lab', import.meta.url));
const lab = join(project, 'lab');

mkdirSync(project, { recursive: true });
if (existsSync(lab) && !force) {
  console.log(`lab/ already exists in ${project}; leaving it (pass --force to replace it).`);
} else {
  rmSync(lab, { recursive: true, force: true });
  cpSync(src, lab, { recursive: true });
  console.log(`copied the lab toolchain -> ${lab}`);
}
mkdirSync(join(project, 'pieces'), { recursive: true });

// package.json: the lab scripts and Playwright as a dev dependency. Existing entries win; the lab is .mjs, so "type" stays as it is.
const pkgFile = join(project, 'package.json');
const pkg = existsSync(pkgFile) ? JSON.parse(readFileSync(pkgFile, 'utf8')) : { name: 'motion', private: true };
const scripts = {
  doctor: 'node lab/doctor.mjs', serve: 'node lab/serve.mjs', render: 'node lab/render.mjs',
  storyboard: 'node lab/storyboard.mjs', feedback: 'node lab/feedback.mjs', audio: 'node lab/audio.mjs', export: 'node lab/export.mjs',
};
pkg.scripts = { ...scripts, ...pkg.scripts };
const clashes = Object.keys(scripts).filter((k) => pkg.scripts[k] !== scripts[k]);
if (clashes.length) console.warn(`⚠ package.json already defines ${clashes.join(', ')}; kept yours. Run those lab scripts with node lab/<name>.mjs.`);
writeFileSync(pkgFile, JSON.stringify(pkg, null, 2) + '\n');

const ignore = join(project, '.gitignore');
const have = existsSync(ignore) ? readFileSync(ignore, 'utf8') : '';
const want = ['node_modules/', 'pieces/*/out/', 'pieces/*/reviews/inbox.json'].filter((l) => !have.split('\n').includes(l));
if (want.length) appendFileSync(ignore, (have && !have.endsWith('\n') ? '\n' : '') + want.join('\n') + '\n');

if (install) {
  const run = (cmd, a) => execFileSync(cmd, a, { cwd: project, stdio: 'inherit' });
  if (!pkg.devDependencies?.playwright && !pkg.dependencies?.playwright) run('npm', ['install', '--save-dev', 'playwright']);
  run('npx', ['playwright', 'install', 'chromium']);
}
console.log(`\nNext: cd ${project} && npm run doctor`);
