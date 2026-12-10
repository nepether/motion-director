// Bake a piece's soundtrack to out/audio.wav and measure it.
//   npm run audio -- pieces/hello
// The piece exposes: window.renderAudio = async (sampleRate) => AudioBuffer
// built with an OfflineAudioContext of exactly duration * sampleRate frames.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launchGpuBrowser, openPiece, resolvePiece, startServer } from './browser.mjs';

const RATE = 48000;
const piece = resolvePiece(process.argv[2]);
const { server, origin } = await startServer();
const browser = await launchGpuBrowser();
const { page, spec } = await openPiece(browser, origin, piece);

const channels = await page.evaluate(async (rate) => {
  if (typeof window.renderAudio !== 'function') return null;
  const buf = await window.renderAudio(rate);
  return Array.from({ length: buf.numberOfChannels }, (_, c) => Array.from(buf.getChannelData(c)));
}, RATE);
await browser.close(); server.close();
if (!channels) { console.error('piece has no window.renderAudio(sampleRate)'); process.exit(2); }

const expected = Math.round(spec.duration * RATE);
if (channels[0].length !== expected) console.warn(`⚠ ${channels[0].length} samples, expected ${expected} for ${spec.duration} s`);

// 24-bit PCM WAV, stereo (a mono buffer is duplicated).
const ch = channels.length === 1 ? [channels[0], channels[0]] : channels.slice(0, 2);
const n = ch[0].length, bytes = n * 2 * 3;
const wav = Buffer.alloc(44 + bytes);
wav.write('RIFF', 0); wav.writeUInt32LE(36 + bytes, 4); wav.write('WAVE', 8);
wav.write('fmt ', 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22);
wav.writeUInt32LE(RATE, 24); wav.writeUInt32LE(RATE * 6, 28); wav.writeUInt16LE(6, 32); wav.writeUInt16LE(24, 34);
wav.write('data', 36); wav.writeUInt32LE(bytes, 40);
let clipped = 0;
for (let i = 0, p = 44; i < n; i++) for (let c = 0; c < 2; c++, p += 3) {
  let s = ch[c][i]; if (s > 1 || s < -1) { clipped++; s = Math.max(-1, Math.min(1, s)); }
  wav.writeIntLE(Math.round(s * 8388607), p, 3);
}
mkdirSync(piece.out, { recursive: true });
const file = join(piece.out, 'audio.wav');
writeFileSync(file, wav);

// Loudness and true peak (EBU R128). Integrated loudness of a loop: measure it played twice.
const r128 = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-stream_loop', '1', '-i', file,
  '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
const summary = r128.slice(r128.lastIndexOf('Summary:'));
const lufs = summary.match(/I:\s+(-?[\d.]+) LUFS/)?.[1], tp = summary.match(/Peak:\s+(-?[\d.]+|-inf) dBFS/)?.[1] ?? '-inf';
console.log(`${file}\n${n} samples @ ${RATE} Hz (${(n / RATE).toFixed(3)} s), integrated ${lufs} LUFS, true peak ${tp} dBTP` +
  (clipped ? `, ⚠ ${clipped} clipped samples` : ''));
