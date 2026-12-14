# motion-director

An [Agent Skill](https://docs.claude.com/en/docs/agents-and-tools/agent-skills/overview) for making motion graphics and animated videos with a coding agent.

Coding agents can write animation code, but left alone they reach for defaults: purple gradients, fade-and-slide-up on everything, a camera that lurches, a "final" video nobody has actually looked at. This skill teaches the agent to work like a motion director:

- **Directed, not defaulted.** Every look and motion choice is written down as a number, hex value, easing token or named state in a brief before any code exists. Choices the agent made on its own are marked `(chosen)` so you can see and overrule them.
- **Gates you approve, the way studios run them.** Assets → brief (concept, feel, music direction) → stills (two directions when the look is open) → animatic (timing locked over a scratch bed) → rough cut → finish. The agent stops at each gate and shows you an artifact; each gate locks its layer, so a late note that would undo one is named as reopening it before anything changes.
- **The viewer decides.** The agent judges rendered frames, not its code. Each review round names the three worst defects by frame number, fixes only those, and renders again.
- **Your notes are pinned to frames, then sent in one click.** A storyboard page and a frame-accurate review player let you click the spot that's off and write "this is too slow here". Press **Send to AI** and the waiting agent picks the round up immediately; press **Looks good** to pass the gate. The agent answers every note on the page (fixed, partial or not fixed, with evidence) and only marks one done after comparing the old and new frame. New renders and boards appear on the page as they land.
- **Sound is measured, not guessed.** Synthesized cues land one frame after their picture, checked to the millisecond, at streaming loudness.
- **Export that respects the destination.** H.264 MP4, frame-exact GIFs, loop seam checks, and every format (1:1, 4:5, 9:16, 16:9) composed separately rather than cropped from the master.

Pieces are plain HTML pages whose every frame is a pure function of time, rendered in headless Chromium on your GPU and encoded with ffmpeg. There's no framework to learn: Canvas 2D, SVG, three.js, or anything else that draws in a browser. If your project already uses Remotion, the skill keeps Remotion and brings the process, numbers and review.

## What's inside

```
motion-director/
  SKILL.md              process, gates, render contract, craft rules
  references/
    brief.md            brief template, a filled example, reference notes, formats
    numbers.md          easing, springs, durations, stagger, beat grid, camera, holds
    review.md           review rounds, checklist, frame-note audits, "notes that arrive as feelings"
    sound.md            synthesized sound and how to measure sync and loudness
    export.md           MP4, GIF, seam check, platform limits
  scripts/
    init-lab.mjs        sets up the lab in a project
  assets/lab/           the toolchain copied into your project:
                        template, motion tokens, renderer, lab index,
                        storyboard page, review player, Send to AI hand-off
                        (feedback), audio bake, export, doctor
```

## Install

Requirements: [Claude Code](https://claude.com/claude-code) (or another agent that reads Agent Skills), Node 18+, and ffmpeg (`brew install ffmpeg` on macOS, `apt install ffmpeg` on Debian/Ubuntu). Rendering is fastest on a machine with a GPU; Canvas 2D and SVG pieces render fine without one.

Copy the `motion-director` folder into your skills directory:

```bash
# for you, in every project
git clone https://github.com/nepether/motion-director /tmp/motion-skill
cp -r /tmp/motion-skill/motion-director ~/.claude/skills/

# or for one project, shared with everyone who clones it
cp -r /tmp/motion-skill/motion-director <your-project>/.claude/skills/
```

Then, in Claude Code, ask for a piece: *"Make a 6-second looping announcement for our new export button, for the social feed."* The agent sets up the lab on first use (`scripts/init-lab.mjs` copies the toolchain into `lab/`, adds npm scripts, and installs Playwright's Chromium), then starts at the first gate. You can also invoke it directly with `/motion-director`.

To review its work, the agent runs `npm run serve` and gives you links to the storyboard page and the review player; `http://127.0.0.1:5173/lab/` lists every piece. The sidebar shows whether the agent is listening. If it isn't (say, you came back the next day), send anyway and tell the agent; `Copy command` gives you what it should run.

To update a project's lab after updating the skill, run `node <skill>/scripts/init-lab.mjs <project> --force --no-install`. It replaces `lab/` and never touches `pieces/`.

## Make it yours

The skill ships brand-neutral. Your brand belongs in your project, not in the skill: put your palette, typefaces, logo rules and house motion style in the project's `CLAUDE.md`, and real assets in each piece's `assets/` folder. When a fix works and the mistake could happen again, the agent adds one line to that file, so your lab gets better with every piece.

## License

[MIT](LICENSE)
