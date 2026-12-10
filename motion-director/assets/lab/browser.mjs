// Shared plumbing: a static server for the project root (plus the review API in
// feedback-api.mjs), a GPU-backed headless Chromium, and the piece spec read from <meta name="lab:*"> tags.
import { createServer } from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { platform } from 'node:os';
import { extname, join, normalize, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { handleApi } from './feedback-api.mjs';

// The project root: the folder that holds lab/ and pieces/.
export const ROOT = fileURLToPath(new URL('..', import.meta.url));

const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf', '.wav': 'audio/wav', '.glb': 'model/gltf-binary',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.gif': 'image/gif',
};

export function startServer(port = 0) {
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    if (url.pathname.startsWith('/api/')) return handleApi(ROOT, req, res, url);
    if (url.pathname === '/' || url.pathname === '/lab') { res.writeHead(302, { location: '/lab/' }).end(); return; }
    const path = normalize(decodeURIComponent(url.pathname));
    let file = join(ROOT, path);
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!file.startsWith(ROOT) || !existsSync(file)) { res.writeHead(404).end(); return; }
    const type = TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream';
    const size = statSync(file).size;
    // Range requests, so a <video> can seek to an exact frame.
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
    if (m && (m[1] || m[2])) {
      const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
      const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
      if (start > end || start >= size) { res.writeHead(416, { 'content-range': `bytes */${size}` }).end(); return; }
      res.writeHead(206, { 'content-type': type, 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': end - start + 1, 'accept-ranges': 'bytes', 'cache-control': 'no-store' });
      createReadStream(file, { start, end }).pipe(res);
      return;
    }
    res.writeHead(200, { 'content-type': type, 'content-length': size, 'accept-ranges': 'bytes', 'cache-control': 'no-store' });
    createReadStream(file).pipe(res);
  });
  return new Promise((ok) => server.listen(port, '127.0.0.1', () => ok({ server, origin: `http://127.0.0.1:${server.address().port}` })));
}

// The full Chromium build in new-headless mode, on the GPU. Playwright's default
// headless shell silently falls back to SwiftShader (software WebGL), many times slower.
export async function launchGpuBrowser() {
  const angle = platform() === 'darwin' ? ['--use-angle=metal'] : platform() === 'win32' ? ['--use-angle=d3d11'] : [];
  return chromium.launch({
    channel: 'chromium',
    args: [...angle, '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
  });
}

export async function gpuRenderer(page) {
  return page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return 'none';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  });
}

// Software WebGL renders the same pixels, only far slower. Canvas 2D and SVG pieces barely
// notice; WebGL pieces crawl. Warn by default; MOTION_REQUIRE_GPU=1 makes it an error.
export function assertHardwareGpu(renderer) {
  if (/swiftshader|llvmpipe|software|none/i.test(renderer)) {
    const msg = `WebGL is running in software (${renderer}): WebGL pieces will render slowly. Check launchGpuBrowser() and \`npm run doctor\`.`;
    if (process.env.MOTION_REQUIRE_GPU === '1') { console.error(`✋ ${msg}`); process.exit(4); }
    console.warn(`⚠ ${msg}`);
  }
}

// Resolve a piece argument ("pieces/hello" or "pieces/hello/index.html") to paths and its URL.
export function resolvePiece(arg) {
  if (!arg) { console.error('usage: <piece folder or html file>'); process.exit(2); }
  let file = resolve(arg);
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) { console.error(`no such piece: ${arg}`); process.exit(2); }
  const dir = file.replace(/\/[^/]+$/, '');
  return { file, dir, out: join(dir, 'out'), urlPath: '/' + relative(ROOT, file).split('\\').join('/') };
}

// Open a piece frozen (?t=0) and read its spec. Waits for fonts and window.__ready.
// The spec is read from the file first, so the page opens at its final size: anything the piece
// sizes at load (a WebGL renderer, a camera aspect, a text layout) sees the right viewport.
export function readSpec(file) {
  const html = readFileSync(file, 'utf8');
  return Object.fromEntries([...html.matchAll(/<meta[^>]+name="lab:([\w-]+)"[^>]+content="([^"]*)"/g)].map((m) => [m[1], m[2]]));
}

export async function openPiece(browser, origin, piece, overrides = {}) {
  const meta = readSpec(piece.file);
  const [w, h] = (overrides.size ?? meta.size ?? '1080x1080').split('x').map(Number);
  const spec = {
    width: w, height: h,
    fps: Number(overrides.fps ?? meta.fps ?? 60),
    duration: Number(overrides.duration ?? meta.duration ?? 6),
    loop: (meta.loop ?? 'yes') !== 'no',
    formats: (meta.formats ?? meta.size ?? '1080x1080').split(',').map((f) => f.trim()),
  };
  spec.frames = Math.round(spec.duration * spec.fps);
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('page error:', e.message));
  await page.goto(`${origin}${piece.urlPath}?t=0`, { waitUntil: 'networkidle' });
  await page.evaluate(async () => {
    await document.fonts.ready;
    const t0 = performance.now();
    while (window.__ready === false && performance.now() - t0 < 60000) await new Promise((r) => setTimeout(r, 50));
  });
  return { page, spec };
}

// Draw exactly time t: renderAt for JS-driven motion, then pin every CSS/WAAPI animation.
export async function seek(page, t) {
  await page.evaluate(async (t) => {
    if (typeof window.renderAt === 'function') await window.renderAt(t);
    document.getAnimations().forEach((a) => { a.pause(); a.currentTime = t * 1000; });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  }, t);
}
