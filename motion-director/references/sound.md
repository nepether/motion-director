# Sound

Sound is code: Web Audio synthesis in `window.renderAudio(rate)`, rendered offline at 48 kHz from oscillators, noise and filters. The agent cannot listen, so sync and levels are **measured**, never judged by ear. If the user supplies a music track or recorded SFX instead, keep steps 1, 4 and 5: place the files by frame and measure them the same way.

Music leads the picture: its direction (feel, BPM, bars, key, where it drops out) is set in the brief, and the animatic plays over a scratch version of it, so cuts land on bars before any motion is built. The steps below are the finish-gate pass.

**Scratch (animatic).** A bed in `renderAudio`: a soft kick on each beat and one chord per bar at the brief's BPM and key, nothing else; bake it with `npm run audio`. With narration, put a scratch read in `assets/` (on macOS: `say -o assets/vo-scratch.aiff -r 170 "<script>"`) and time each shot to it at that natural pace. Both are replaced in the finish gate.

1. **Cue sheet.** Pick the 2-5 key hits the brief names (the `HIT:` panels): those get sound; everything else gets the bed or silence. Add a hit only when the picture needs it, and remove before adding. Tonal hits sit in the bed's key. Write it under SOUND in the brief with each hit's frame and the bed (BPM, bars, chords) on the piece's beat grid. Done when every key hit has a cue and nothing else does.
2. **Build.** Each hit peaks 1 frame after its picture, `(frame + 1) / fps`, as light beats sound; at 24 fps a frame is 42 ms, past lip-sync tolerance, so there it peaks on the frame, `frame / fps`. Tonal bodies start in cosine phase with a 0.5-1 ms attack, so the first waveform peak is the largest and sits on the frame. Partials stay under 8 kHz and the mix stays mono-safe.
3. **Bake.** `npm run audio -- pieces/<name>` writes `out/audio.wav` and prints integrated loudness and true peak. Targets: about -14 LUFS, true peak at or under -2.2 dBTP (AAC encoding lifts it to about -1 in the MP4).
4. **Measure.** With ffmpeg or a short script, find each hit's peak sample and compare it with the target from step 2 times 48000. Done when every hit lands within 1 ms, reads 3-6 dB over the bed (K-weighted, first 60 ms), and the hits carry the phone band (200 Hz-6 kHz) rather than the sub: most viewers hear it on a phone speaker.
5. **Seam.** The WAV is exactly `duration * 48000` samples, and on a loop the waveform runs through the seam continuously.

Export with the soundtrack through [export.md](export.md).
