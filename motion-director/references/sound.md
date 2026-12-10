# Sound

Sound is code: Web Audio synthesis in `window.renderAudio(rate)`, rendered offline at 48 kHz from oscillators, noise and filters. The agent cannot listen, so sync and levels are **measured**, never judged by ear. If the user supplies a music track or recorded SFX instead, keep steps 1, 4 and 5: place the files by frame and measure them the same way.

1. **Cue sheet.** From the brief and the picture, list every visual event with its frame, plus a bed (BPM, bars, chords) on the piece's beat grid. Write it under SOUND in the brief. Done when every hit frame in SHOTS has a cue.
2. **Build.** Each hit peaks at `(frame + 1) / fps`: sound lands 1 frame after its picture, as light beats sound. Tonal bodies start in cosine phase with a 0.5-1 ms attack, so the first waveform peak is the largest and sits on the frame. Partials stay under 8 kHz and the mix stays mono-safe.
3. **Bake.** `npm run audio -- pieces/<name>` writes `out/audio.wav` and prints integrated loudness and true peak. Targets: about -14 LUFS, true peak at or under -2.2 dBTP (AAC encoding lifts it to about -1 in the MP4).
4. **Measure.** With ffmpeg or a short script, find each hit's peak sample and compare it with `(frame + 1) * 48000 / fps`. Done when every hit lands within 1 ms, reads 3-6 dB over the bed (K-weighted, first 60 ms), and the hits carry the phone band (200 Hz-6 kHz) rather than the sub: most viewers hear it on a phone speaker.
5. **Seam.** The WAV is exactly `duration * 48000` samples, and on a loop the waveform runs through the seam continuously.

Export with the soundtrack through [export.md](export.md).
