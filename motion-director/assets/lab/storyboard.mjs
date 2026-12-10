// Render a storyboard: the panels listed in pieces/<name>/storyboards/<board>.json,
// rendered from the piece itself and kept beside it for the comment page.
//   npm run storyboard -- pieces/hello r1                   -> storyboards/r1/f0165.png ...
//   --size 540x540 (default: 540 on the long side of lab:size)
// Board file: { "title": "...", "panels": [ { "frame": 165, "caption": "HIT: ..." }, ... ] }
// Then open http://127.0.0.1:5173/lab/storyboard.html?piece=<name>&board=<board>
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { parseArgs } from 'node:util';
import { assertHardwareGpu, gpuRenderer, launchGpuBrowser, openPiece, resolvePiece, seek, startServer } from './browser.mjs';

const { values: o, positionals } = parseArgs({ allowPositionals: true, options: { size: { type: 'string' } } });
const piece = resolvePiece(positionals[0]);
const board = positionals[1];
if (!/^[\w-]+$/.test(board ?? '')) { console.error('usage: npm run storyboard -- pieces/<name> <board>   (board file: storyboards/<board>.json)'); process.exit(2); }
const boardFile = join(piece.dir, 'storyboards', `${board}.json`);
const spec0 = JSON.parse(readFileSync(boardFile, 'utf8'));
if (!Array.isArray(spec0.panels) || !spec0.panels.length) { console.error(`${boardFile}: needs a "panels" list`); process.exit(2); }

const { server, origin } = await startServer();
const browser = await launchGpuBrowser();
let { page, spec } = await openPiece(browser, origin, piece);
if (!o.size) { // 540 on the long side, same aspect as the master
  const k = 540 / Math.max(spec.width, spec.height);
  o.size = `${Math.round(spec.width * k)}x${Math.round(spec.height * k)}`;
}
await page.close();
({ page, spec } = await openPiece(browser, origin, piece, { size: o.size }));
assertHardwareGpu(await gpuRenderer(page));

const dir = join(piece.dir, 'storyboards', board);
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
const pad = (n) => String(n).padStart(4, '0');
for (const p of spec0.panels) {
  if (!(p.frame >= 0 && p.frame < spec.frames)) { console.error(`panel frame ${p.frame} is outside 0..${spec.frames - 1}`); process.exit(2); }
  await seek(page, p.frame / spec.fps);
  p.image = `storyboards/${board}/f${pad(p.frame)}.png`;
  await page.screenshot({ path: join(piece.dir, p.image) });
}
await browser.close(); server.close();

Object.assign(spec0, { size: o.size, fps: spec.fps, frames: spec.frames, rendered: new Date().toISOString() });
writeFileSync(boardFile, JSON.stringify(spec0, null, 2) + '\n');
const name = basename(piece.dir);
console.log(`${spec0.panels.length} panel(s) at ${o.size} -> ${dir}`);
console.log(`comment on it: http://127.0.0.1:${process.env.PORT ?? 5173}/lab/storyboard.html?piece=${name}&board=${board}`);
