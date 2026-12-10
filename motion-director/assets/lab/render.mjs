// Render a piece's frames on the local GPU.
//   npm run render -- pieces/hello                   all frames -> out/frames/0000.png ...
//   npm run render -- pieces/hello --frames 0,84,85  stills    -> out/stills/f0084.png ... (ranges too: 80-90)
//   npm run render -- pieces/hello --sheet 12        every 12th frame tiled -> out/sheet.png
//   --format 1080x1920   render one of the piece's lab:formats -> out/1080x1920/...
//   --workers 4          pages rendering in parallel (default 4 for a full render, else 1);
//                        the per-frame screenshot, not the GPU, is the bottleneck
//   overrides: --size 1080x1350 --fps 30 --duration 4
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { assertHardwareGpu, gpuRenderer, launchGpuBrowser, openPiece, resolvePiece, seek, startServer } from './browser.mjs';

const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: { frames: { type: 'string' }, sheet: { type: 'string' }, format: { type: 'string' }, size: { type: 'string' }, fps: { type: 'string' }, duration: { type: 'string' }, workers: { type: 'string' } },
});
const piece = resolvePiece(positionals[0]);
if (o.format) { o.size = o.format; piece.out = join(piece.out, o.format); }
const { server, origin } = await startServer();
const browser = await launchGpuBrowser();
const { page, spec } = await openPiece(browser, origin, piece, o);
if (o.format && !spec.formats.includes(o.format)) console.warn(`⚠ ${o.format} is not in lab:formats (${spec.formats.join(', ')})`);
const gpu = await gpuRenderer(page);
assertHardwareGpu(gpu);

const pad = (n) => String(n).padStart(4, '0');
let frames, dir, name;
if (o.frames) {
  frames = o.frames.split(',').flatMap((s) => {
    const [a, b] = s.split('-').map((n) => Number(n.trim()));
    return b >= a ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [a];
  });
  dir = join(piece.out, 'stills'); name = (f) => `f${pad(f)}.png`;
} else if (o.sheet) {
  const k = Number(o.sheet) || 12;
  frames = Array.from({ length: Math.ceil(spec.frames / k) }, (_, i) => i * k);
  dir = join(piece.out, 'sheet'); name = (_, i) => `${pad(i)}.png`;
  rmSync(dir, { recursive: true, force: true });
} else {
  frames = Array.from({ length: spec.frames }, (_, i) => i); // 0..N-1: frame N is frame 0 again
  dir = join(piece.out, 'frames'); name = (f) => `${pad(f)}.png`;
  rmSync(dir, { recursive: true, force: true });
}
mkdirSync(dir, { recursive: true });

// Each page takes every k-th frame. Frames are pure functions of t, so order does not matter.
const k = Math.max(1, Math.min(frames.length, Number(o.workers ?? (o.frames || o.sheet ? 1 : 4)) || 1));
const pages = [page];
while (pages.length < k) pages.push((await openPiece(browser, origin, piece, o)).page);
const started = performance.now();
await Promise.all(pages.map(async (p, w) => {
  for (let i = w; i < frames.length; i += k) {
    const f = frames[i];
    if (f < 0 || f >= spec.frames) { console.warn(`skip frame ${f}: outside 0..${spec.frames - 1}`); continue; }
    await seek(p, f / spec.fps);
    await p.screenshot({ path: join(dir, name(f, i)) });
  }
}));
const secs = (performance.now() - started) / 1000;
await browser.close(); server.close();

if (o.sheet) {
  const cols = 4, rows = Math.ceil(frames.length / cols);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-i', join(dir, '%04d.png'),
    '-vf', `scale=480:-1,tile=${cols}x${rows}:padding=6:color=white`, '-frames:v', '1', join(piece.out, 'sheet.png')]);
  console.log(`sheet: ${join(piece.out, 'sheet.png')} (frames ${frames.join(', ')})`);
}
console.log(`${frames.length} frame(s) at ${spec.width}x${spec.height} in ${secs.toFixed(1)} s ` +
  `(${(frames.length / secs).toFixed(1)} fps) on ${gpu.replace(/^ANGLE \(|\)$/g, '')} -> ${dir}`);
