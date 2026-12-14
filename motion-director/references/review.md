# Render review

Tie every note to a frame number. Run a review round after any change to a piece, for any motion note, and whenever a fix did not hold.

## Round

1. **Render what the question needs.**
   - stills around each hit: `npm run render -- pieces/<name> --frames 83-85`
   - contact sheet: `npm run render -- pieces/<name> --sheet 12` → `out/sheet.png`
   - full sequence, once the stills pass: `npm run render -- pieces/<name>`
   - another format: `--format WxH`, only in the finish gate; review rounds render the master alone
2. **Look.** Start with the notes the user sent (`npm run feedback` printed them; all of them live in `reviews/frame-notes.json`): each is a defect at its frame, with `x`, `y` the spot from the top left (0..1). Open each image. Say in one sentence each what a viewer sees, then compare against the brief's SHOTS (entry and exit states) and the checklist below. Done when every planned hit frame is marked matching or not, and every checklist line is ticked or has a defect against it.
3. **Worst three.** Rank defects by where the viewer is looking: hits, the hook, text holds and the poster frame come before frames the eye passes through. Write the three worst as `frame N (time): evidence → local fix (value, token, line)` into `reviews/NN.md`. Apply those three only: fixing more at once hides which change caused what.
4. **Again.** Re-render the frames the fixes touch and return to step 2 for them.

The review ends when a round finds no defect, or the user calls it. When the same defect survives two rounds, the technique is the problem: propose a different one to the user instead of a third patch. After four rounds in one gate, tell the user what is left and ask whether to keep going.

## Storyboard checks

At the stills gate, before the board goes to the user:

- **One beat per panel.** A caption that needs "and then" is two panels.
- **Screen direction holds** across cuts: a destination stays on the same side of frame, and any reversal shows its cause.
- **Readable without captions**: every state change is visible in the picture, not carried only by a subtle colour shift or the caption.
- **Every handoff checked as a pair**: put each shot's exit frame beside the next shot's entry frame and say what carries across. A straight cut or a continuous shot is the default.
- **The time fits**: VO read aloud at natural pace fits its shot, and text meets the hold times in [numbers.md](numbers.md). Faster animation never fixes a crowded shot; cut copy or give it another shot.

## Checklist

- Text readable at phone size: the still scaled to 360 px wide.
- Picture works muted: feeds autoplay silent.
- Important elements inside the safe area: 5% inset, and on 9:16 the bottom 20% too (captions, platform UI).
- Every product asset is the real one from `assets/`.
- Type and color consistent across shots.
- Mid-transition frames hold up as stills: clean shapes, separate elements, fully drawn states.
- One hero move per moment: after each move the eye knows where to look.
- A hook within the first 2 seconds, and the brand or product visible by then, not only in the payoff.
- Frame 0 works as a thumbnail, and the last frame (or the brief's poster frame) works as a poster.
- Lines break by meaning, with no stranded short word and at most 42 characters a line (fewer on 9:16).
- Across each match cut, the matched element keeps its screen position, direction and speed over the frames either side.
- Every designed transition says something a cut would not.
- Loops: frames N-2, N-1 and 0 flow as one move.
- With sound: cuts and cues land together (measured, see [sound.md](sound.md)).

## Auditing the user's frame notes

A note is done only when its fix is **seen**, not when code for it is written. After each render:

1. Pull the noted frame as the user saw it and the same frame from the new render, both cropped around the pin.
   - Video notes: the render they saw is the newest `out/history/<name>-<time>.mp4` (export keeps the previous MP4 there). Select by frame number, not time, so rounding never lands on a neighbour: `ffmpeg -i <video> -vf "select=eq(n\,N)" -frames:v 1 old.png`. The new frame: `npm run render -- pieces/<name> --frames N`.
   - Storyboard notes (`video: "storyboards/rK"`): the old panel is `storyboards/rK/fNNNN.png`; the new one is the same frame on the next board.
2. Look at the pair and write a verdict per note, `fixed`, `partial` or `not fixed`, with one line of evidence, into `reviews/audit-<round>.md`.
3. Answer each note: `npm run feedback -- pieces/<name> --answer <id> "partial: headline lands f38, card f32; 6 frames apart"`, with `--done` only on `fixed` notes. The review pages show answers live. Re-audit every earlier `done` note too, so fixes don't regress.
4. Report partial and missed notes plainly, then share the new render and wait for the next send.

```
| note | frame | verdict | evidence |
|---|---|---|---|
| "title too small on phone" | 140 | fixed | 360 px still: title cap height 11 px, was 7 |
| "logo pops in, should glide" | 30 | partial | glides now, but overshoots 4% on f41 |
```

## When a fix did not hold

Still the frames either side of the problem, compare them side by side, list every difference, find the one line that causes it, and change only that line.

## Sharper views

- **Spacing:** onion-skin a range (frames stacked at 25% opacity, via ffmpeg `blend` or a small canvas page). Spacing tightens near the keys when the easing works.
- **Speed graph:** plot the hero's position and scale per frame to a PNG. Straight runs are linear motion, sharp corners are dead starts.
- **Hierarchy:** on the contact sheet, mark every frame where two things move at once.
- **Camera smoothness:** log the camera's position per frame and its frame-to-frame acceleration. A planned move stays near-constant; spikes are lurches a still will never show.

## Notes that arrive as feelings

| heard | send |
|---|---|
| make it pop | scale 1.0 → 1.08 → 1.0 over 6 frames, peak on the beat |
| premium | `premium` easing on entrances, springs at bounce 0.15-0.2, text settles without overshoot |
| snappy | halve entrance durations; `enter` instead of `move`; exits at 50% of entrances |
| it drags | shorten each hold by one beat |
| busy | one hero move at a time; the rest start 150 ms later at 60% travel |
| floaty | add weight: fewer frames in the air, ease-in on falls, a 2-frame squash on landing |
| looks like AI | name each default it used, add them to the project's default look, render again |

When no row fits and the note could mean two different changes, ask in chat which one before rendering: a wrong guess costs a whole round.
