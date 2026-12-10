---
name: motion-director
description: Direct motion graphics and animated videos written as code (HTML, Canvas, SVG, WebGL/three.js, Remotion), rendered frame by frame to MP4 or GIF. Use to make, storyboard, animate, review, retime, score or export a motion piece, animated logo, title card, product clip, loop or social video, including one asked for only in adjectives ("make it pop", "premium"), and to resume a piece from its BRIEF.md.
license: MIT (see LICENSE)
---

# Motion director

A piece is **directed**: every look and motion choice is a number, hex value, token or named state in its brief, so the result comes from decisions rather than defaults. It moves through **gates**: each gate ends on an artifact the user approves, and the work between gates is yours. The **viewer** decides whether it works: judge rendered frames, never the code's intent.

## Setup

Once per project, install the lab (a frame-exact renderer in headless Chromium, storyboard and review pages with a Send to AI hand-off, audio bake and ffmpeg export):

```
node <this skill>/scripts/init-lab.mjs <project-dir>
npm run doctor
```

Needs Node 18+ and ffmpeg. `doctor` reports what is missing. A project whose `lab/` has no `feedback.mjs` predates the review hand-off: update it with `init-lab.mjs <project-dir> --force --no-install` (replaces `lab/`, never `pieces/`). One piece per folder:

```
pieces/<name>/
  index.html     the piece (from lab/template.html)
  BRIEF.md       brief and current GATE: line
  assets/        approved real inputs
  storyboards/   <board>.json + rendered panels, one board per round
  reviews/       frame-notes.json (the user's notes, your replies), NN.md defect notes, audit-NN.md
  out/           renders (gitignored)
```

A project already built on Remotion or another frame-based renderer keeps it: run the same gates, brief and review with its own commands (Remotion: `npx remotion still --frame=N`, `npx remotion render`), and skip `init-lab`.

## Gates

Resuming: read `pieces/<name>/BRIEF.md` and its `GATE:` line, the newest `reviews/NN.md` or `audit-NN.md`, and anything the user sent meanwhile (`npm run feedback -- pieces/<name> --no-wait`), then continue at that gate. On passing a gate, update the `GATE:` line and tell the user which gate the piece is at.

1. **Assets.** Collect the real assets the piece needs into `assets/` and list them under ASSETS, with anything missing as a blocker. If the user gave a reference, inspect it and write reference notes ([brief.md](references/brief.md)). Gate: the user approves the asset list and the reference notes in chat.
2. **Brief.** Fill every line of the brief template in [brief.md](references/brief.md), values from [numbers.md](references/numbers.md). Gate: show GOAL, TIME, SHOTS and the `(chosen)` lines in chat; the user approves or amends them.
3. **Stills.** Copy `lab/template.html` to `pieces/<name>/index.html`, set its `lab:*` meta tags from TIME and FORMATS, build to the brief and the render contract, then review one still per shot ([review.md](references/review.md)). Show them as a storyboard and wait for the send. Gate: the user presses Looks good; sent notes are the defects for the next round.
4. **Rough cut.** Review a contact sheet of the whole piece plus stills around every hit (and frames N-2, N-1, 0 on a loop), three defects per round ([review.md](references/review.md)), until a round passes every checklist line. Then show the full render in the review player and wait for the send. Gate: Looks good on the render.
5. **Finish.** Sound if the brief has SOUND ([sound.md](references/sound.md)). Then, once the user approves the master and asks for them, every other format in FORMATS through review in one pass, then export ([export.md](references/export.md)). Gate: final files, a poster frame, and a note of what still needs human review.

**Master first.** Gates 3 and 4 render one format, the master (usually 1:1), and each change re-renders only the master. The other formats wait until the user approves the master, then render together in one pass.

## Review loop

The user reviews in the lab's pages, never a bare file, because notes pinned there come back as frame-exact defects. Keep `npm run serve` running in the background (port 5173, `PORT` to change); `http://127.0.0.1:5173/lab/` lists every piece.

- **Storyboard** (stills, key frames): list panels in `pieces/<name>/storyboards/<board>.json` as `{ "title": "...", "panels": [{ "frame": N, "caption": "..." }] }` (start a caption with `HIT:` to mark a hit), run `npm run storyboard -- pieces/<name> <board>`, and link `http://127.0.0.1:5173/lab/storyboard.html?piece=<name>&board=<board>`. Each round is a new board (`r1`, `r2`, …) so earlier notes survive.
- **Video**: export, then link `http://127.0.0.1:5173/lab/review.html?piece=<name>&video=<path in piece>` (other formats live under `out/WxH/`). The player reads the piece's fps.

After sharing a link, **wait for the send**: run `npm run feedback -- pieces/<name>` in the background. The user pins notes and presses **Send to AI**, or **Looks good** when there is nothing to send; the command prints the notes or the approval and exits, which wakes you. One background waiter per hand-off; no polling. It exits 1 after two hours with nothing sent (run it again) and 3 when no server is up (start `npm run serve`, run it again). If the user answers in chat instead, `--no-wait` prints anything already sent.

Each note is a defect at its frame: fix it in a review round ([review.md](references/review.md)), render, and audit it in the new render. Answer every note with `npm run feedback -- pieces/<name> --answer <id> [--done] "partial: evidence"`, adding `--done` only when the fix is seen. Answers go through the server, so they never collide with notes the user is adding; the pages show answers, new renders and new boards live.

If `init-lab` kept a script of the project's own under one of these names, run the lab's directly: `node lab/<script>.mjs …`.

## Render contract

Every piece keeps these, so any frame renders alone and renders again identically:

- Starts from `lab/template.html`; its spec lives in `<meta name="lab:*">` tags (size, formats, fps, duration, loop).
- `window.renderAt(t)` draws exactly time `t` in seconds. All state derives from `t`; randomness comes from `seeded()` in `lab/motion.js`; clocks, timers and `Math.random` stay out of it.
- `window.__ready = true` only after fonts, textures and precomputation finish.
- `?t=<seconds>` freezes that frame for a live look.
- Motion numbers come from the `lab/motion.js` tokens (`ease`, `seg`, `spring`, `beatFrame`, `loopNoise`), never inline.
- Libraries: only those the brief names, pinned to an exact version via importmap.
- Loops: every cycle completes a whole number of times over the loop, so the last frame flows into frame 0.
- Sound: `window.renderAudio(rate)` resolves to the `AudioBuffer` of an `OfflineAudioContext` exactly the piece's duration long (`return ac.startRendering()`).
- Layout reads `innerWidth` and `innerHeight`; the renderer opens each format at its own size.
- A hero that must stay in view (a line, a path, a product) is checked on every frame before any render, numerically: every point inside the frame and unhidden. Checks and solvers get a time budget and run coarse-to-fine; one that runs for minutes is a bug.

## Real assets

Product facts come from the real thing: logos, UI screens, copy, metrics and brand colors are taken only from `assets/` or from the user. Camera, motion, layout and timing are yours to invent. A missing real asset is a blocker: ask for it, or show a clearly labeled placeholder frame for approval. Data the piece visualizes is never extrapolated or invented to reach a number; ask for the real figure.

## Craft rules

- **One hero move per shot.** Secondary moves travel less and start later ([numbers.md](references/numbers.md)).
- **A hit lands on one frame**: the move arriving, the number or text change, the burst and the sound all share it. Nothing eases to a stop before its beat, and no counter hangs on its last value while the payoff waits.
- **The camera is one planned, eased move.** Never steer it per frame from a subject's position: a data-driven subject moves in surges, and a camera that follows it lurches. To keep a subject in frame, retime the camera move itself (for example, weight the push-in later). The camera rises only as much as its subject does. Read turn directions from the user's own blocking, never assume them.
- **Camera effects cover the whole frame**: a zoom blur goes over type too, and spreads evenly around its centre so nothing shifts or grows while it is on.
- **Text holds still while it is read.** A "gentle reveal" is a fade only: the geometry stands at its final shape, with no spring, pop, rise or stagger.
- **Transitions keep both scenes alive**: the outgoing scene plays on until each element leaves it, and the incoming one is already playing as each element lands. A frozen snapshot stops falling objects mid-air.
- **Invented context must not lie about data**: terrain, backgrounds or decoration around a growth line never read as a decline.

### Default look

Unless the brief asks for them, leave out: purple or blue gradients, glow and bloom, lens flares, decorative particles, fade-and-slide-up on every element, centered-everything layouts, and text that moves while it is being read. When a render "looks like AI", name each default it used and add it to this list in the lab memory.

## Lab memory

The project's `CLAUDE.md` (or `AGENTS.md`) is the lab's memory. When a fix works and the failure could recur, add one line there: a render-contract rule, a craft rule, or a default added to the default look. Next session starts from it.
