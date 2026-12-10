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

Enter with ease-out, exit with ease-in at 50-60% of the entrance duration, cross the screen with ease-in-out. Linear only for rotation, progress bars and loop phase.

## Springs
`spring(t, zeta, hz)`. Damping ratio 1.0 never bounces; 0.7-0.85 premium; 0.4-0.6 playful; under 0.3 cartoon. Position and scale may bounce; opacity and color settle without overshoot. Convert library numbers with `dampingRatio(stiffness, damping, mass)`: Remotion default = 0.5, react-spring default = 1.0.

## Durations and stagger
UI feedback 100-200 ms; UI moves 200-500 ms; hero reveals 600-900 ms. Letters 1-2 frames apart (about 30 ms), words 60-120 ms, list items 40-80 ms. Start the next element when the previous is 30-50% done. At 60 fps a frame is 16.7 ms; at 24 fps, 41.7 ms.

## Hierarchy
One hero move per shot. Secondary moves travel 50-70% as far and start 100-200 ms later. Ambient motion under 5% of the hero's travel, on a slow sine, never stopping.

## Beat grid
Frames per beat = fps x 60 / BPM (120 BPM at 60 fps = 30). Compute each beat with `beatFrame(n, bpm, fps)`; rounding once per beat keeps it on the music. Cut on the beat, change layout on the bar.

## Holds and readability
Text holds at least 0.3 s per word + 0.5 s. During a hold a 2% push keeps the frame alive. Text contrast 4.5:1 on every frame; at most 3 flashes per second.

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
Push key poses 10-30% further than feels right; the feed shrinks everything.
