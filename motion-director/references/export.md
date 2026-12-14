# Export

Starts from a full render of each format (`npm run render -- pieces/<name> [--format WxH]`) and, if scored, a baked `out/audio.wav` shared by all formats.

1. **MP4** per format: `npm run export -- pieces/<name> [--format WxH]`. H.264 High, yuv420p, CRF 18, AAC 192k, faststart. Re-exporting keeps the previous MP4 in `out/history/` for note audits. A single-loop MP4 with sound takes `--fade` (2 ms fades hide the codec padding at the seam).
2. **Seam check** for loops: `npm run export -- pieces/<name> --check` writes the MP4 three times back to back as `out/loop_check.mp4`; still the joins and confirm they flow.
3. **GIF** when asked: add `--gif` (25 fps, so each frame stores exactly 40 ms and the loop keeps its length; one palette; fits `--gif-fit WxH`, default 1200x1080).
4. **Poster**: the brief's poster frame as a PNG (`npm run render -- pieces/<name> --frames N`).
5. **Report** each file's path, size, duration and frame count from ffprobe, against the destination's limits.

Done when every format in FORMATS has its MP4 (and GIF if asked), each within its destination's limits, the seam check passed, and the user has a note of anything that still needs human review.

## Destination limits

Platforms change these; check the current help page when a file is near a limit. Safe defaults that every major feed accepts: H.264 High, yuv420p, AAC 48 kHz, 30 or 60 fps, under 60 s, under 100 MB.

| destination | notes at time of writing |
|---|---|
| X video | H.264 High, yuv420p, AAC, up to 60 fps; 1920x1080 for 16:9; 140 s without Premium |
| X GIF | 15 MB, at most 350 frames, up to 1280x1080 |
| Web hero | MP4 plus a WebM/AV1 fallback if size matters; muted, `playsinline`; poster PNG; keep under ~5 MB. Under `prefers-reduced-motion` show the poster instead; a loop longer than 5 s gets a pause control |
| Slides / talks | MP4 at the deck's resolution; 30 fps plays smoother on most projectors than 60 |
