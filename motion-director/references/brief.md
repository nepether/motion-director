# Brief

`pieces/<name>/BRIEF.md` carries a piece between sessions. Write GOAL first, then TIME: every other number hangs off the frame count. Values come from [numbers.md](numbers.md). A line the request leaves open gets a chosen value marked `(chosen)`, so the user sees which decisions were yours.

The brief is done when every LOOK, MOTION and SHOTS entry is a number, hex value, token or named state, and every shot has a purpose, an entry state and an exit state. A shot without a statable purpose leaves the brief.

## Template

```
GATE: 1 assets
GOAL: what the viewer should remember or do, in one sentence
AUDIENCE: who this is for, and where they see it (feed, site hero, talk, product)
OUTPUT: engine (plain HTML/Canvas 2D, SVG, three.js x.y.z, Remotion x.y.z)
FORMATS: each WxH (e.g. 1080x1080 master, 1080x1920 vertical)
TIME: seconds x fps = frames. Loop: yes/no. BPM if there is a beat.
ASSETS: path -> what it is (logo, UI screen, copy, data). Blockers: what is missing.
LOOK: palette in hex, one accent, typeface + weight + size + tracking (3D: materials, lights, camera)
MOTION: one rule per class of object (micro UI, panels, camera, headlines, characters):
        easing token or spring (damping ratio + Hz), duration in frames
SHOTS: per shot: frames, purpose, entry state -> exit state, the one hero move, handoff (cut, match cut, wipe)
SOUND: cue sheet (written in the finish gate, see sound.md)
BANNED: the default look (SKILL.md), plus any this piece adds
QA: frames to still around every hit; loop seam; poster frame
```

Sizes scale with the frame: define `u = W / 1080` (or the short side) and write sizes as `72u`, so every format shares one set of numbers.

## A filled example

```
GATE: 3 stills
GOAL: Viewers remember that the app now exports to PDF in one click.
AUDIENCE: existing users, autoplaying muted in a social feed
OUTPUT: plain HTML/Canvas 2D (no libraries)
FORMATS: 1080x1080 master; 1080x1920 vertical after approval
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
  headline: enter token, words 6 frames apart; holds still while read
  camera: one 4% push over shots 2-3, move token (chosen)
SHOTS:
  1. f0-89 menu. Purpose: show where. Empty canvas -> export menu open. Hero move: menu slides in.
  2. f90-179 click. Purpose: one click. Cursor travels to "PDF", click lands on f150 (beat 5) = hit.
  3. f180-299 result. Purpose: payoff. PDF page flies out on the hit's handoff, settles at f210.
  4. f300-359 return. Purpose: loop. Everything exits so f359 flows into f0.
SOUND: none
BANNED: default look; no bounce on the PDF page (it is paper, not a toy)
QA: stills at f0, f89, f149, f150, f151, f210, f299, f358, f359. Poster f240.
```

## Reference notes

When the user gives a reference (a frame, a clip, past work), inspect it and write this under the brief:

```
REFERENCE: path
Palette: hex values
Typography: family, width, weight, scale
Composition: where the eye goes first
Pacing: average time between meaningful changes
Motion: snap, glide, overshoot, cut, hold
Texture: grain, paper, glass, none
Borrow: the traits above. Leave with the reference: its subjects, logos, copy and product imagery.
```

## Formats

Each format is its own composition built from the same states and timeline, never a crop of the master. Vertical gets larger type, fewer simultaneous elements and its own camera path; square gets tighter type and shorter holds. The piece composes from the viewport (`innerWidth`, `innerHeight`), and `lab:formats` lists every size it supports. Common sizes: 1920x1080 (16:9), 1080x1080 (1:1), 1080x1350 (4:5), 1080x1920 (9:16).
