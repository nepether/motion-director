// The review pages' API: frame notes, the list of renders and boards, and the hand-off to the agent.
//
// Notes live in pieces/<name>/reviews/frame-notes.json:
//   { id, video, frame, fps, t, x?, y?, text, status: "open" | "done", created, sentAt?, reply? }
// `video` is a path inside the piece (out/<name>.mp4) or "storyboards/<board>".
// `reply` is the agent's one-line answer to the note (verdict and evidence); the pages show it.
//
// "Send to AI" (POST /api/send) stamps every open, unsent note with sentAt and queues them as one
// batch in reviews/inbox.json. The agent picks batches up with `npm run feedback -- pieces/<name>`,
// which long-polls GET /api/listen and exits with the notes as soon as a batch is waiting.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const VIDEO = /\.(mp4|webm|mov)$/i;
const LISTEN_GRACE_MS = 5000; // an agent counts as listening for this long after its last poll ends
const listeners = new Map();  // piece -> Set of held /api/listen responses
const lastSeen = new Map();   // piece -> time a listener was last connected

const readJson = (file, fallback) => existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : fallback;
const writeJson = (file, value) => { mkdirSync(join(file, '..'), { recursive: true }); writeFileSync(file, JSON.stringify(value, null, 2) + '\n'); };
const mtime = (file) => existsSync(file) ? statSync(file).mtimeMs : 0;
const sendJson = (res, code, body) => res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(body));
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function pieceDirs(root) {
  const dir = join(root, 'pieces');
  return existsSync(dir) ? readdirSync(dir).filter((p) => /^[\w-]+$/.test(p) && statSync(join(dir, p)).isDirectory()) : [];
}

function paths(root, piece) {
  if (!/^[\w-]+$/.test(piece ?? '') || !existsSync(join(root, 'pieces', piece))) return null;
  const dir = join(root, 'pieces', piece);
  return { dir, notes: join(dir, 'reviews', 'frame-notes.json'), inbox: join(dir, 'reviews', 'inbox.json') };
}

function videos(dir) {
  const list = (sub) => existsSync(join(dir, sub)) ? readdirSync(join(dir, sub)).filter((f) => VIDEO.test(f) && !/loop_check/.test(f)).map((f) => (sub ? sub + '/' : '') + f) : [];
  const formats = existsSync(join(dir, 'out')) ? readdirSync(join(dir, 'out')).filter((d) => /^\d+x\d+$/.test(d)).map((d) => `out/${d}`) : [];
  return [...list(''), ...list('export'), ...list('out'), ...formats.flatMap(list)].map((v) => ({ path: v, mtime: mtime(join(dir, v)) })).sort((a, b) => b.mtime - a.mtime);
}

function boards(dir) {
  const sb = join(dir, 'storyboards');
  return existsSync(sb) ? readdirSync(sb).filter((f) => f.endsWith('.json')).map((f) => ({
    id: f.slice(0, -5), mtime: mtime(join(sb, f)), ...readJson(join(sb, f), {}),
  })).sort((a, b) => b.mtime - a.mtime) : [];
}

// The piece's spec from its <meta name="lab:*"> tags, so the pages know its fps without being told.
function spec(dir) {
  const file = join(dir, 'index.html');
  if (!existsSync(file)) return {};
  const html = readFileSync(file, 'utf8'), meta = (k) => html.match(new RegExp(`<meta[^>]+name="lab:${k}"[^>]+content="([^"]+)"`))?.[1];
  return { fps: Number(meta('fps')) || undefined, size: meta('size'), duration: Number(meta('duration')) || undefined, loop: meta('loop') };
}

const isListening = (piece) => (listeners.get(piece)?.size ?? 0) > 0 || Date.now() - (lastSeen.get(piece) ?? 0) < LISTEN_GRACE_MS;

function status(p, piece) {
  const notes = readJson(p.notes, []), inbox = readJson(p.inbox, []);
  return {
    listening: isListening(piece),
    open: notes.filter((n) => n.status !== 'done').length,
    unsent: notes.filter((n) => n.status !== 'done' && !n.sentAt).length,
    waiting: inbox.filter((b) => !b.readAt).reduce((k, b) => k + b.notes.length, 0), // sent, not yet picked up
    notesVersion: mtime(p.notes),
    spec: spec(p.dir),
    videos: videos(p.dir).map(({ path, mtime }) => ({ path, mtime })),
    boards: boards(p.dir).map(({ id, mtime, rendered }) => ({ id, mtime, rendered })),
  };
}

// Hand every unread batch to one listener, mark them read, and return true if there were any.
function deliver(p, piece, res) {
  const inbox = readJson(p.inbox, []);
  const unread = inbox.filter((b) => !b.readAt);
  if (!unread.length) return false;
  const at = new Date().toISOString();
  unread.forEach((b) => { b.readAt = at; });
  writeJson(p.inbox, inbox);
  sendJson(res, 200, { piece, batches: unread });
  return true;
}

export function handleApi(root, req, res, url) {
  // A hand-edited notes file with a JSON error must not take the server down: report it instead.
  try { return route(root, req, res, url); }
  catch (e) { console.error(`review API: ${e.message}`); if (!res.headersSent) sendJson(res, 500, { error: e.message }); }
}

function route(root, req, res, url) {
  if (url.pathname === '/api/pieces') return sendJson(res, 200, pieceDirs(root).map((piece) => {
    const p = paths(root, piece), brief = join(p.dir, 'BRIEF.md');
    const gate = existsSync(brief) ? readFileSync(brief, 'utf8').match(/^GATE:\s*(.+)$/m)?.[1] ?? null : null;
    return { piece, gate, ...status(p, piece) };
  }));

  const piece = url.searchParams.get('piece');
  const p = paths(root, piece);
  if (!p) return sendJson(res, 404, { error: 'no such piece' });

  if (url.pathname === '/api/videos') return sendJson(res, 200, videos(p.dir));
  if (url.pathname === '/api/boards') return sendJson(res, 200, boards(p.dir));
  if (url.pathname === '/api/status') return sendJson(res, 200, status(p, piece));

  if (url.pathname === '/api/listen') { // the agent's long poll
    if (deliver(p, piece, res)) return;
    const timeout = Math.min(60, Math.max(1, Number(url.searchParams.get('timeout')) || 25)) * 1000;
    const set = listeners.get(piece) ?? new Set(); listeners.set(piece, set);
    const done = () => { clearTimeout(timer); set.delete(res); lastSeen.set(piece, Date.now()); };
    const timer = setTimeout(() => { done(); res.writeHead(204, { 'cache-control': 'no-store' }).end(); }, timeout);
    res.on('close', done);
    res.deliver = () => { done(); return deliver(p, piece, res); };
    set.add(res);
    lastSeen.set(piece, Date.now());
    return;
  }

  if (url.pathname === '/api/notes' && req.method === 'GET') return sendJson(res, 200, readJson(p.notes, []));

  let body = '';
  req.on('data', (c) => { body += c; if (body.length > 1e6) req.destroy(); });
  req.on('end', () => {
    let notes, msg;
    try { notes = readJson(p.notes, []); } catch (e) { return sendJson(res, 500, { error: `frame-notes.json: ${e.message}` }); }
    try { msg = JSON.parse(body || '{}'); } catch (e) { return sendJson(res, 400, { error: String(e.message) }); }

    if (url.pathname === '/api/send' && req.method === 'POST') {
      const at = new Date().toISOString();
      const batch = notes.filter((n) => n.status !== 'done' && !n.sentAt);
      const approved = !batch.length; // "Looks good": nothing to fix, the user approves what they see
      if (approved && !msg.approve) return sendJson(res, 400, { error: 'no unsent notes' });
      batch.forEach((n) => { n.sentAt = at; });
      writeJson(p.notes, notes);
      const inbox = readJson(p.inbox, []);
      inbox.push({ id: newId(), at, approved, ...(msg.view && { view: String(msg.view) }), notes: batch.map((n) => ({ ...n })) });
      writeJson(p.inbox, inbox);
      const waiting = [...(listeners.get(piece) ?? [])];
      const delivered = waiting.length ? waiting[0].deliver() : false;
      return sendJson(res, 200, { sent: batch.length, approved, delivered, notes });
    }

    if (url.pathname !== '/api/notes') return sendJson(res, 404, { error: 'not found' });
    if (req.method === 'POST') {
      const n = { id: newId(), video: String(msg.video ?? ''), frame: Math.max(0, Math.round(Number(msg.frame))),
        fps: Number(msg.fps) || 60, text: String(msg.text ?? '').trim(), status: 'open', created: new Date().toISOString() };
      n.t = +(n.frame / n.fps).toFixed(3);
      const x = Number(msg.x), y = Number(msg.y); // optional spot on the frame, 0..1 from the top left
      if (msg.x != null && x >= 0 && x <= 1 && y >= 0 && y <= 1) Object.assign(n, { x, y });
      if (!n.text || !Number.isFinite(n.frame)) return sendJson(res, 400, { error: 'frame and text required' });
      notes.push(n);
    } else if (req.method === 'PATCH') {
      notes = notes.map((n) => n.id !== msg.id ? n : {
        ...n,
        ...(msg.text != null && { text: String(msg.text).trim() }),
        ...(msg.status && { status: msg.status === 'done' ? 'done' : 'open' }),
        ...(msg.reply != null && { reply: String(msg.reply).trim() }),
      });
    } else if (req.method === 'DELETE') {
      notes = notes.filter((n) => n.id !== msg.id);
    } else return sendJson(res, 405, { error: 'method' });
    notes.sort((a, b) => a.video.localeCompare(b.video) || a.frame - b.frame);
    writeJson(p.notes, notes);
    sendJson(res, 200, notes);
  });
}
