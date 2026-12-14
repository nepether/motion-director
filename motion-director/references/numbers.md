# Motion numbers

The values behind LOOK and MOTION lines, and behind notes that arrive as feelings (premium, snappy, playful). Tokens and helpers live in `lab/motion.js`.

## Easing (tokens in lab/motion.js)
| token | cubic-bezier | use |
|---|---|---|
| enter | 0.16, 1, 0.3, 1 (ease-out-expo) | text and logo reveals |
| premium | 0.22, 1, 0.36, 1 (ease-out-quint) | premium entrances |
| move | 0.76, 0, 0.24, 1 (ease-in-out-quart) | moves, camera pushes |
| exit | 0.7, 0, 0.84, 0 (ease-in-expo) | fast exits |
| pop | 0.34, 1.56, 0.64, 1 (ease-out-back) | playful overshoot |

Enter with ease-out, exit with ease-in at 70-85% of the entrance duration (50-60% only when the note is "snappy"), cross the screen with ease-in-out. An element that leaves and comes back uses `move`, not `exit`. Linear only for rotation, progress bars and loop phase.

Two families: product UI shown inside a piece moves plainly and briefly (`move`, `enter`, no overshoot), so it reads as the real product; the hero moment may be expressive (`premium`, `pop`, springs).

## Springs
Write a spring as duration and bounce: `bounceSpring(t, duration, bounce)`, duration in seconds chosen by pacing first, bounce 0 (none) to 1. Bounce 0.15 is a hint, 0.3 clearly bouncy; product UI caps at 0.3, characters and toys may go to 0.6. When unsure, bounce 0. Position and scale may bounce; opacity and color settle without overshoot.

The same spring as damping ratio and frequency: `spring(t, zeta, hz)` with zeta = 1 - bounce and hz = 1 / duration. Convert library numbers with `dampingRatio(stiffness, damping, mass)`: Remotion default = 0.5 (bounce 0.5), react-spring default = 1.0 (bounce 0).

## Durations and stagger
UI feedback 100-200 ms; UI moves 200-500 ms; hero reveals 600-900 ms. Duration grows with distance: a move across the frame takes longer than a nudge, and the vertical format's longer travel gets slightly longer moves. The more often a motion repeats (a loop, a UI tick), the shorter and subtler it gets.

Letters 1-2 frames apart (about 30 ms), words 60-120 ms, list items 40-80 ms; the whole stagger stays within the hero's duration (under 500 ms for a UI list), so long lists get tighter steps. Start the next element when the previous is 30-50% done. Order arrivals from the most stable (frame, shell, static copy) to the most important (the action, the number), so the payoff lands last. At 60 fps a frame is 16.7 ms; at 24 fps, 41.7 ms.

## Hierarchy
One hero move per shot. Secondary moves travel 50-70% as far and start 100-200 ms later. Ambient motion under 5% of the hero's travel, on a slow sine, never stopping.

## Cuts
A cut is the default handoff. Hard cut for fast action and music; dissolve for time passing; match cut to carry one subject across two shots. A match cut happens at the subject's fastest frame and continues its move: on a 12-frame move, cut after frame 6 and enter the next shot on frame 7 of the matching move, with the subject at the same screen position, direction and speed. Hold one focal element constant across it.

## Beat grid
Frames per beat = fps x 60 / BPM (120 BPM at 60 fps = 30). Compute each beat with `beatFrame(n, bpm, fps)`; rounding once per beat keeps it on the music. Cut on the beat, change layout on the bar.

## Holds and readability
Text holds at least max(0.3 s per word + 0.5 s, characters / 20 s). At most 2 lines on screen at once and 42 characters a line (about 32 on 9:16); break after punctuation and before a conjunction or preposition, never between an article and its noun, and keep the lower line the longer one. When copy will not fit, move it to another shot or cut it before shrinking type. During a hold a 2% push keeps the frame alive. Text contrast 4.5:1 on every frame; at most 3 flashes per second.

## Camera
Softest curves for the camera (move), snappier ones for objects. Parallax speeds 1.0 / 0.5 / 0.2 for fore / mid / background. 3D field of view 30-50 degrees.

## Principles as numbers
| principle | write it as |
|---|---|
| anticipation | 11-frame crouch to 1.2 x 0.75 |
| squash and stretch | 0.85 x 1.28 at takeoff, 1.25 x 0.7 on landing (keep volume) |
| overlapping action | arms lag 4 frames, legs 6 |
| follow-through | parts settle on a spring, e.g. 2.2 Hz at damping 0.22 |
| arcs | moves follow a named arc with a height |
| timing | frames in the air set the weight |
Push key poses, and the look at stills, 10-30% further than feels right: the feed shrinks everything, and pulling back is cheaper than pushing again.
