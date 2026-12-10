// Encode rendered frames (and out/audio.wav if present) for posting.
//   npm run export -- pieces/hello            MP4 (H.264 High, yuv420p, AAC) -> out/<name>.mp4
//   npm run export -- pieces/hello --gif      GIF (25 fps, fits --gif-fit, default 1200x1080) -> out/<name>.gif
//   npm run export -- pieces/hello --check    the MP4 three times back to back -> out/loop_check.mp4
//   --format 1080x1920   export that format's frames (rendered with render --format)
//   --fade   2 ms raised-cosine fade on the MP4's first and last 96 samples (codec padding at the seam)
// Re-exporting keeps the previous MP4 as out/history/<name>-<time>.mp4, so notes can be audited against it.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { parseArgs } from 'node:util';
import { resolvePiece } from './browser.mjs';

const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: { format: { type: 'string' }, gif: { type: 'boolean' }, check: { type: 'boolean' }, fade: { type: 'boolean' }, fps: { type: 'string' }, 'gif-fit': { type: 'string' } },
});
const piece = resolvePiece(positionals[0]);
const wav = join(piece.out, 'audio.wav'); // one soundtrack shared by every format
if (o.format) piece.out = join(piece.out, o.format);
const name = basename(piece.dir) + (o.format ? `-${o.format}` : '');
const meta = (k) => readFileSync(piece.file, 'utf8').match(new RegExp(`<meta[^>]+name="lab:${k}"[^>]+content="([^"]+)"`))?.[1];
const fps = Number(o.fps ?? meta('fps') ?? 60);
const framesDir = join(piece.out, 'frames');
const count = existsSync(framesDir) ? readdirSync(framesDir).filter((f) => f.endsWith('.png')).length : 0;
if (!count) { console.error(`no frames in ${framesDir}; run npm run render -- ${positionals[0]} first`); process.exit(2); }
const expected = Math.round(Number(meta('duration') ?? 0) * fps);
if (expected && count !== expected) console.warn(`⚠ ${count} frames on disk, spec says ${expected}; re-render if stale`);

const ff = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' });
const input = ['-framerate', String(fps), '-i', join(framesDir, '%04d.png')];
const mp4 = join(piece.out, `${name}.mp4`);

if (o.gif) {
  const gif = join(piece.out, `${name}.gif`);
  // 25 fps stores exactly 4 cs per frame, so the loop keeps its length (24 fps cannot).
  const [gw, gh] = (o['gif-fit'] ?? '1200x1080').split('x').map(Number);
  ff([...input, '-vf', `fps=25,scale=w=${gw}:h=${gh}:force_original_aspect_ratio=decrease:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];` +
    '[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle', '-loop', '0', gif]);
  const frames = Math.round((count / fps) * 25);
  console.log(`${gif} (${frames} frames)`);
} else if (o.check) {
  if (!existsSync(mp4)) { console.error(`export the MP4 first: ${mp4}`); process.exit(2); }
  ff(['-stream_loop', '2', '-i', mp4, '-c', 'copy', join(piece.out, 'loop_check.mp4')]);
  console.log(join(piece.out, 'loop_check.mp4'));
} else {
  // Keep the render the user's notes were written on: audits compare its frames with the new one.
  if (existsSync(mp4)) {
    const hist = join(piece.out, 'history'); mkdirSync(hist, { recursive: true });
    const stamp = new Date(statSync(mp4).mtimeMs).toISOString().replace(/[:.]/g, '-').slice(0, 19);
    copyFileSync(mp4, join(hist, `${name}-${stamp}.mp4`));
  }
  const video = ['-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', '18', '-movflags', '+faststart'];
  if (existsSync(wav)) {
    const secs = count / fps;
    const fade = o.fade ? [`-af`, `afade=t=in:d=0.002:curve=hsin,afade=t=out:st=${(secs - 0.002).toFixed(4)}:d=0.002:curve=hsin`] : [];
    ff([...input, '-i', wav, '-map', '0:v', '-map', '1:a', ...video, ...fade, '-c:a', 'aac', '-b:a', '192k', '-t', String(secs), mp4]);
  } else {
    ff([...input, ...video, mp4]);
  }
  console.log(`${mp4}${existsSync(wav) ? ' (with out/audio.wav)' : ' (silent)'}`);
}
