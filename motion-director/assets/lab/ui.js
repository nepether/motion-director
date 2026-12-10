// Shared parts of the lab's review pages: API calls, the header, the notes list, the
// "Send to AI" outbox and toasts. Each page owns its own stage and compose box.
export const q = new URLSearchParams(location.search);
export const piece = q.get('piece');
export const $ = (id) => document.getElementById(id);
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const pad = (f, n = 3) => String(f).padStart(n, '0');

let refreshOutbox = null; // set by mountOutbox: any change to notes updates the Send button at once
export function api(path, { method = 'GET', body } = {}) {
  const done = (v) => { if (method !== 'GET') refreshOutbox?.(); return v; };
  return fetch(`/api/${path}?piece=${encodeURIComponent(piece)}`, {
    method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body),
  }).then((r) => r.ok ? r.json().then(done) : r.json().catch(() => ({})).then((e) => Promise.reject(new Error(e.error ?? r.statusText))));
}

const svg = (d, extra = '') => `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
export const icon = {
  check: svg('<path d="M3.5 8.5l3 3 6-7"/>'),
  undo: svg('<path d="M5.5 4L3 6.5 5.5 9"/><path d="M3 6.5h6.5a3.5 3.5 0 010 7H7"/>'),
  trash: svg('<path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5"/>'),
  play: svg('<path d="M5 3.2v9.6L12.5 8z" fill="currentColor" stroke="none"/>'),
  pause: svg('<path d="M5 3.5v9M11 3.5v9" stroke-width="2"/>'),
  prev: svg('<path d="M10 4L6 8l4 4"/>'),
  next: svg('<path d="M6 4l4 4-4 4"/>'),
  prev10: svg('<path d="M8 4L4 8l4 4M12.5 4l-4 4 4 4"/>'),
  next10: svg('<path d="M8 4l4 4-4 4M3.5 4l4 4-4 4"/>'),
  loop: svg('<path d="M11.5 2.5L13.5 4.5 11.5 6.5"/><path d="M2.5 8V7a2.5 2.5 0 012.5-2.5h8.5M4.5 13.5L2.5 11.5 4.5 9.5"/><path d="M13.5 8v1a2.5 2.5 0 01-2.5 2.5H2.5"/>'),
  send: svg('<path d="M2.5 8h9M8 4l4 4-4 4"/>'),
  open: svg('<path d="M6.5 3.5h-3v9h9v-3M9 3h4v4M13 3L7.5 8.5"/>'),
};

// Header: breadcrumb back to the lab index, and the Storyboard / Review tabs for this piece.
export function shell(view) {
  const p = encodeURIComponent(piece);
  $('top').querySelector('.crumbs').innerHTML = `<a href="/lab/">Motion lab</a><span class="sep">/</span><span class="piece">${esc(piece)}</span>`;
  $('top').querySelector('.tabs').innerHTML = `
    <a href="/lab/storyboard.html?piece=${p}" ${view === 'storyboard' ? 'aria-current="page"' : ''}>Storyboard</a>
    <a href="/lab/review.html?piece=${p}" ${view === 'review' ? 'aria-current="page"' : ''}>Review</a>`;
  document.title = `${piece} · ${view}`;
}

export function fail(title, html) {
  document.body.innerHTML = `<div class="error-page"><h1>${title}</h1><p>${html}</p><p><a href="/lab/">Back to the lab</a></p></div>`;
  throw new Error(title);
}
if (!piece && !location.pathname.endsWith('/lab/') && !location.pathname.endsWith('/lab/index.html')) fail('No piece chosen', 'Open a piece from the <a href="/lab/">lab index</a>, or add <code>?piece=&lt;name&gt;</code> to the URL.');

// The notes list: open notes first, done notes in a folded group.
let showDone = false;
export function notesHTML(list, { label, sub, activeId, empty }) {
  const one = (n) => `
    <div class="note ${n.status === 'done' ? 'done' : ''} ${n.id === activeId ? 'active' : ''}" data-id="${esc(n.id)}" tabindex="0">
      <div class="when">${label(n)}<small>${sub(n)}</small></div>
      <div>
        <p class="txt">${esc(n.text)}</p>
        <div class="tags">${n.sentAt && n.status !== 'done' ? '<span class="tag sent">Sent to AI</span>' : ''}</div>
        ${n.reply ? `<div class="reply"><b>AI</b>${esc(n.reply)}</div>` : ''}
      </div>
      <div class="acts">
        <button data-act="done" title="${n.status === 'done' ? 'Reopen' : 'Mark done'}" aria-label="${n.status === 'done' ? 'Reopen' : 'Mark done'}">${n.status === 'done' ? icon.undo : icon.check}</button>
        <button data-act="del" title="Delete" aria-label="Delete">${icon.trash}</button>
      </div>
    </div>`;
  const open = list.filter((n) => n.status !== 'done'), done = list.filter((n) => n.status === 'done');
  if (!list.length) return empty;
  return (open.length ? `<div class="notes-head"><span>Open · ${open.length}</span></div>${open.map(one).join('')}` : '<div class="empty"><strong>All notes are done</strong>Nothing open on this one.</div>')
    + (done.length ? `<div class="notes-head"><button data-act="toggle-done" aria-expanded="${showDone}">${showDone ? '▾' : '▸'} Done · ${done.length}</button></div>${showDone ? done.map(one).join('') : ''}` : '');
}

// Wire a notes list: clicks select, ✓ toggles done, trash deletes. `onSelect(note)` is page-specific.
export function bindNotes(el, { getNotes, setNotes, onSelect, rerender }) {
  el.addEventListener('click', async (e) => {
    const act = e.target.closest('button')?.dataset.act;
    if (act === 'toggle-done') { showDone = !showDone; rerender(); return; }
    const row = e.target.closest('.note'); if (!row) return;
    const n = getNotes().find((x) => x.id === row.dataset.id); if (!n) return;
    if (act === 'del') {
      const notes = await api('notes', { method: 'DELETE', body: { id: n.id } }).catch((err) => toast(`Not deleted: ${err.message}`));
      if (notes) { setNotes(notes); toast('Note deleted', { action: 'Undo', onAction: () => api('notes', { method: 'POST', body: n }).then(setNotes) }); }
      return;
    }
    if (act === 'done') { setNotes(await api('notes', { method: 'PATCH', body: { id: n.id, status: n.status === 'done' ? 'open' : 'done' } })); return; }
    onSelect(n);
  });
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.classList.contains('note')) e.target.click(); });
}

// Toast with an optional action.
let toastTimer;
export function toast(text, { action, onAction, ms = 4000 } = {}) {
  let el = $('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); document.body.append(el); }
  el.innerHTML = `<span>${esc(text)}</span>${action ? `<button class="btn">${esc(action)}</button>` : ''}`;
  if (action) el.querySelector('button').onclick = () => { el.classList.remove('show'); onAction?.(); };
  requestAnimationFrame(() => el.classList.add('show'));
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

// The outbox: is an agent listening, and the Send to AI button. Polls /api/status and hands each
// status to `onStatus`, so pages can reload notes the agent answered and spot new renders.
export function mountOutbox(el, { onStatus, view: viewName } = {}) {
  const command = `npm run feedback -- pieces/${piece}`;
  el.innerHTML = `
    <div class="agent" id="agent"><span class="led"></span><span id="agentText">Checking for an AI…</span><span class="spacer"></span><button id="copyCmd" title="Copy the command your agent runs to read sent notes">Copy command</button></div>
    <button class="btn primary block" id="send" disabled>${icon.send}<span id="sendLabel">Send to AI</span></button>
    <button class="btn ghost block" id="approve" hidden>${icon.check}<span>Looks good · tell the AI</span></button>
    <p class="outbox-note" id="outboxNote"></p>`;
  let last = null, sending = false;
  const render = (s) => {
    $('agent').classList.toggle('on', s.listening);
    $('agentText').textContent = s.listening ? 'AI is listening' : 'No AI listening';
    $('send').disabled = sending || !s.unsent;
    $('send').hidden = !s.unsent && !!(s.videos.length || s.boards.length); // nothing to send: offer approval instead
    $('approve').hidden = !$('send').hidden;
    $('approve').disabled = sending;
    $('sendLabel').textContent = s.unsent ? `Send ${s.unsent} note${s.unsent > 1 ? 's' : ''} to AI` : 'Send to AI';
    $('outboxNote').innerHTML =
      s.waiting ? `${s.waiting} sent note${s.waiting > 1 ? 's' : ''} waiting. ${s.listening ? 'The AI picks them up now.' : 'Ask your agent to read them; it runs <code>' + esc(command) + '</code>.'}`
      : s.unsent ? (s.listening ? 'Sends every open note of this piece as one round. The AI starts right away.' : 'Sends every open note of this piece as one round. No AI is listening, so they wait until your agent checks.')
      : s.open ? `${s.open} note${s.open > 1 ? 's' : ''} still open; the AI answers each one here. Add notes for another round, or approve it as it is.`
      : 'No open notes. Pin notes on frames to send a round, or tell the AI this looks good.';
  };
  const poll = async () => {
    try { const s = await api('status'); render(s); onStatus?.(s, last); last = s; } catch { $('agentText').textContent = 'Review server stopped'; $('agent').classList.remove('on'); }
  };
  $('send').onclick = async () => {
    sending = true; $('send').disabled = true;
    try {
      const r = await api('send', { method: 'POST' });
      toast(r.delivered ? `Sent ${r.sent} note${r.sent > 1 ? 's' : ''}. The AI is reading them.` : `Sent ${r.sent} note${r.sent > 1 ? 's' : ''}. They wait until your agent checks.`,
        r.delivered ? {} : { action: 'Copy command', onAction: () => copy(command) });
    } catch (err) { toast(`Not sent: ${err.message}`); }
    sending = false; poll();
  };
  $('approve').onclick = async () => {
    sending = true; $('approve').disabled = true;
    try {
      const r = await api('send', { method: 'POST', body: { approve: true, view: viewName?.() } });
      toast(r.delivered ? 'Told the AI this looks good.' : 'Approval saved. It waits until your agent checks.');
    } catch (err) { toast(`Not sent: ${err.message}`); }
    sending = false; poll();
  };
  const copy = (text) => navigator.clipboard.writeText(text).then(() => toast('Copied: ' + text), () => toast(text, { ms: 8000 }));
  $('copyCmd').onclick = () => copy(command);
  refreshOutbox = poll;
  poll();
  setInterval(() => { if (!document.hidden) poll(); }, 2000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
  return { poll };
}
