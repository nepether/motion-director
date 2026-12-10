// Wait for the user to press "Send to AI" on a review page, then print their notes and exit.
//   npm run feedback -- pieces/<name>               wait (up to --timeout minutes, default 120)
//   npm run feedback -- pieces/<name> --no-wait     print anything already sent, else exit 2 at once
//   npm run feedback -- pieces/<name> --answer <id> [--done] "fixed: evidence"
//                                                   answer a note; the review pages show it live
// Run the wait in the background: it exits the moment notes arrive, which wakes the agent.
// Exit codes: 0 notes or approval printed, 1 timed out (run it again), 2 nothing sent (--no-wait)
// or bad arguments, 3 no review server (start npm run serve, then run it again).
// Needs the review server (npm run serve) on PORT (default 5173).
import { basename } from 'node:path';
import { parseArgs } from 'node:util';

const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: { timeout: { type: 'string' }, 'no-wait': { type: 'boolean' }, port: { type: 'string' }, answer: { type: 'string' }, done: { type: 'boolean' } },
});
if (!positionals[0]) { console.error('usage: npm run feedback -- pieces/<name> [--timeout minutes] [--no-wait]'); process.exit(2); }
const piece = basename(positionals[0].replace(/\/(index\.html)?$/, ''));
const origin = `http://127.0.0.1:${o.port ?? process.env.PORT ?? 5173}`;
if (o.answer) { // answer through the server, so the notes file is never half-written while the user adds notes
  const reply = positionals.slice(1).join(' ').trim();
  if (!reply) { console.error('usage: npm run feedback -- pieces/<name> --answer <id> [--done] "verdict: evidence"'); process.exit(2); }
  const r = await fetch(`${origin}/api/notes?piece=${encodeURIComponent(piece)}`, {
    method: 'PATCH', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id: o.answer, reply, status: o.done ? 'done' : 'open' }),
  }).catch(() => null);
  if (!r) { console.error(`No review server at ${origin}. Start it first: npm run serve`); process.exit(3); }
  const notes = await r.json();
  if (!r.ok || !notes.some((n) => n.id === o.answer)) { console.error(`No note ${o.answer} on ${piece}${notes.error ? `: ${notes.error}` : ''}`); process.exit(2); }
  console.log(`answered ${o.answer}${o.done ? ' (done)' : ''}`);
  process.exit(0);
}
const deadline = Date.now() + Number(o.timeout ?? 120) * 60_000;

let downSince = 0; // ride out a server restart; give up after 30 s without one
async function poll(timeout) {
  let r;
  try { r = await fetch(`${origin}/api/listen?piece=${encodeURIComponent(piece)}&timeout=${timeout}`); downSince = 0; }
  catch {
    downSince ||= Date.now();
    if (Date.now() - downSince > 30_000 || o['no-wait']) { console.error(`No review server at ${origin}. Start it first: npm run serve`); process.exit(3); }
    await new Promise((ok) => setTimeout(ok, 2000));
    return null;
  }
  if (r.status === 404) { console.error(`No piece named "${piece}" under pieces/.`); process.exit(2); }
  return r.status === 200 ? r.json() : null;
}

const pct = (v) => `${Math.round(v * 100)}%`;
function print({ batches }) {
  const notes = batches.flatMap((b) => b.notes);
  if (!notes.length) {
    const views = [...new Set(batches.map((b) => b.view).filter(Boolean))].join(', ');
    console.log(`# ${piece}: the user pressed "Looks good"${views ? ` on ${views}` : ''}\n\nNo notes. Treat it as approval of what they reviewed: pass the gate, update the GATE: line, and say which gate the piece is at now.`);
    return;
  }
  const sent = new Date(batches.at(-1).at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const out = [`# Feedback on ${piece}: ${notes.length} note${notes.length > 1 ? 's' : ''}, sent ${sent}`, ''];
  const groups = new Map();
  for (const n of notes) groups.set(n.video, [...(groups.get(n.video) ?? []), n]);
  for (const [video, list] of groups) {
    const fps = list[0].fps;
    out.push(`## ${video} (${fps} fps)`);
    for (const n of list) {
      const spot = n.x != null ? ` at ${pct(n.x)} across, ${pct(n.y)} down` : '';
      out.push(`- [${n.id}] frame ${n.frame} (${n.t.toFixed(2)} s)${spot}: ${n.text}`);
      if (n.reply) out.push(`  (your earlier reply: ${n.reply})`);
    }
    out.push('');
  }
  out.push(
    `Notes file: pieces/${piece}/reviews/frame-notes.json (ids in brackets).`,
    'Each note is a defect at its frame. Fix them in a review round, render, and audit each one in the new render.',
    'Answer each one after the audit: npm run feedback -- pieces/' + piece + ' --answer <id> [--done] "fixed|partial|not fixed: evidence"',
    '(--done only when the fix is seen in the new render). The review pages show answers live.',
  );
  console.log(out.join('\n'));
}

for (;;) {
  const remaining = Math.ceil((deadline - Date.now()) / 1000);
  if (remaining <= 0) { console.error(`No notes sent for ${piece} within ${o.timeout ?? 120} min.`); process.exit(1); }
  const got = await poll(o['no-wait'] ? 1 : Math.min(25, remaining));
  if (got) { print(got); process.exit(0); }
  if (o['no-wait']) { console.error(`Nothing sent yet for ${piece}.`); process.exit(2); }
}
