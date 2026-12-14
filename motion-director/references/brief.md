# Brief

`pieces/<name>/BRIEF.md` carries a piece between sessions. Write GOAL first, then CONCEPT, then TIME: every other number hangs off the frame count, and every look and motion choice should serve the concept and the feeling. Values come from [numbers.md](numbers.md). A line the request leaves open gets a chosen value marked `(chosen)`, so the user sees which decisions were yours.

The brief is done when every LOOK, MOTION and SHOTS entry is a number, hex value, token or named state, every shot has a purpose, an entry state and an exit state, and the shots' frame ranges sum to TIME. A shot without a statable purpose leaves the brief.

## Template

```
GATE: 1 assets
GOAL: what the viewer should know and do afterwards, in one sentence
CONCEPT: the idea in one sentence: literal (show the thing) or a metaphor (what it is like)
FEEL: the one feeling the viewer leaves with (it picks the easing family and the springs)
AUDIENCE: who this is for, and where they see it (feed, site hero, talk, product)
OUTPUT: engine (plain HTML/Canvas 2D, SVG, three.js x.y.z, Remotion x.y.z)
FORMATS: each WxH, master first. Feed: master 4:5 or 9:16, 15 s or less.
TIME: seconds x fps = frames. Loop: yes/no. BPM if there is a beat.
ASSETS: path -> what it is (logo, UI screen, copy, data). Blockers: what is missing.
LOOK: palette in hex, one accent, typeface + weight + size + tracking (3D: materials, lights, camera)
MOTION: one rule per class of object (micro UI, panels, camera, headlines, each character):
        easing token or spring (duration + bounce), duration in frames
SHOTS: per shot: frames, purpose, entry state -> exit state, the one hero move, handoff (cut by default;
       match cut, dissolve or wipe only with a reason)
SOUND: direction at the brief: feel, BPM, bars, key, where it drops out; VO script if any.
       Key hits (2-5). The cue sheet comes in the finish gate (sound.md).
BANNED: the default look (SKILL.md), plus any this piece adds
QA: frames to still around every hit; loop seam; poster frame
```

Sizes scale with the frame: define `u = W / 1080` (or the short side) and write sizes as `72u`, so every format shares one set of numbers.

## A filled example

```
GATE: 3 stills
GOAL: Viewers know the app now exports to PDF in one click, and try it.
CONCEPT: literal: one click, and the page is in your hand.
FEEL: effortless (premium easing, no bounce)
AUDIENCE: existing users, autoplaying muted in a social feed
OUTPUT: plain HTML/Canvas 2D (no libraries)
FORMATS: 1080x1350 master (4:5 feed); 1080x1920 vertical after approval
TIME: 6 s x 60 fps = 360 frames. Loop: yes. 120 BPM (30 frames per beat).
ASSETS:
  assets/app-export-menu.png -> real UI screenshot, 2x
  assets/logo.svg -> product logo
  Blockers: final headline copy (placeholder frame shown until then)
LOOK: ground #F4F2EE, ink #161616, one accent #2F6BFF (button only, <3% of frame) (chosen).
      Headline Inter Semibold 96u, tracking -0.02em. UI shown at 1:1, never redrawn.
MOTION:
  panels: move token, 24 frames
  cursor: linear between eased stops, 18 frames per leg; click = scale 1 -> 0.9 -> 1 over 6 frames
  headline: fade only (it is read); holds still while read
  camera: one 4% push over shots 2-3, move token (chosen)
SHOTS:
  1. f0-89 menu. Purpose: show where. App window with the logo -> export menu open. Hero move: menu
     grows from its button. Handoff: continuous.
  2. f90-179 click. Purpose: one click. Cursor travels to "PDF", click lands on f150 (beat 5) = hit.
  3. f180-299 result. Purpose: payoff. PDF page flies out on the hit's handoff, settles at f210.
  4. f300-359 return. Purpose: loop. Everything exits so f359 flows into f0. Handoff: continuous.
SOUND: direction: dry, small, percussive; 120 BPM, 3 bars, silent over f300-359 so the loop breathes.
       Key hits: the click (f150). Cue sheet at finish.
BANNED: default look; no bounce on the PDF page (it is paper, not a toy)
QA: stills at f0 (thumbnail), f89, f149, f150, f151, f210, f299, f358, f359. Poster f240.
```

## Reference notes

When the user gives a reference (a frame, a clip, past work), inspect it and write this under the brief:

```
REFERENCE: path
Palette: hex values
Typography: family, width, weight, scale
Composition: where the eye goes first
Pacing: average time between meaningful changes
Motion: snap, glide, overshoot, cut, hold (from a moving reference, or described as one if only stills exist)
Texture: grain, paper, glass, none
Sound: density, tonal or percussive, dry or roomy, where it goes silent
Borrow: the traits above. Leave with the reference: its subjects, logos, copy and product imagery.
```

## Formats

Each format is its own composition built from the same states and timeline, never a crop of the master. Vertical gets larger type, fewer simultaneous elements, longer travel (so slightly longer moves) and its own camera path; square and landscape get tighter type and shorter holds. Feeds favour 4:5 and 9:16 over 1:1. The piece composes from the viewport (`innerWidth`, `innerHeight`), and `lab:formats` lists every size it supports. Common sizes: 1920x1080 (16:9), 1080x1080 (1:1), 1080x1350 (4:5), 1080x1920 (9:16).
