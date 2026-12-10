// Check the lab toolchain: node, ffmpeg, ffprobe, Playwright's Chromium, and whether WebGL runs on the GPU.
//   npm run doctor
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

let ok = true;
const line = (pass, what, detail) => { ok &&= pass; console.log(`${pass ? '✓' : '✗'} ${what.padEnd(12)} ${detail}`); };
const version = (cmd) => { try { return execFileSync(cmd, ['-version'], { encoding: 'utf8' }).split('\n')[0]; } catch { return ''; } };

const [major] = process.versions.node.split('.').map(Number);
line(major >= 18, 'node', `${process.version}${major >= 18 ? '' : ' (needs 18 or newer)'}`);
for (const cmd of ['ffmpeg', 'ffprobe']) {
  const v = version(cmd);
  line(!!v, cmd, v || 'missing: install ffmpeg (macOS: brew install ffmpeg; Debian/Ubuntu: apt install ffmpeg)');
}
let pw = '';
try { pw = JSON.parse(readFileSync(new URL('../node_modules/playwright/package.json', import.meta.url), 'utf8')).version; } catch {}
const [pwMajor, pwMinor] = pw.split('.').map(Number);
line(pwMajor > 1 || pwMinor >= 49, 'playwright', pw ? `${pw}${pwMajor > 1 || pwMinor >= 49 ? '' : ' (needs 1.49 or newer: npm install --save-dev playwright@latest)'}` : 'missing: npm install --save-dev playwright');
let gpu = '';
try {
  const { gpuRenderer, launchGpuBrowser } = await import('./browser.mjs'); // after the checks above, so a missing Playwright is reported, not thrown
  const b = await launchGpuBrowser(); const p = await b.newPage(); gpu = await gpuRenderer(p); await b.close();
  line(true, 'chromium', 'launches');
} catch (e) {
  line(false, 'chromium', `failed: ${e.message.split('\n')[0]} (run: npx playwright install chromium)`);
}
if (gpu) {
  const software = /swiftshader|llvmpipe|software|none/i.test(gpu);
  // A software renderer is not fatal: Canvas 2D and SVG pieces render fine, WebGL pieces slowly.
  console.log(`${software ? '⚠' : '✓'} ${'WebGL'.padEnd(12)} ${gpu}${software ? ' (software: WebGL pieces will render slowly)' : ''}`);
}
process.exit(ok ? 0 : 1);
