# RoboJourney plan: storyboard to video, plus the website

Sources: `PROJECT HANDBOOK.pdf` (course brief) and `BLUEPRINT.pdf` (group design). Status: decisions settled with the owner; waiting for the go on the proof of concept.

## Scope

We produce everything for the group: three videos, the website, the 500–800 word reflection report, and draft individual reflections that each member then edits.

## How the videos are made

Videos are generated from code. Each scene is an animated web page drawing Kiro with the same robot code the website simulator uses. Inside a Docker container, a headless browser (a browser with no window) captures each frame at 1920×1080, 30 fps, and ffmpeg joins frames and narration into an MP4 with English subtitles burned in.

Trade-offs accepted: a synthetic voice instead of a person, and drawn scenes instead of live footage.

## Decisions

| Topic | Decision |
|---|---|
| Runtime | Everything runs in one Docker container (Node, Playwright, ffmpeg, fish.audio calls). Nothing installed on Windows. |
| API key | `FISH_API_KEY` in `.env` (git-ignored), passed to the container with `--env-file`. Rotate the key after the project. |
| Voice | One voice: Kiro narrates in first person. fish.audio model `s3-pro-free` (free tier). The owner picks from about 3 sample voices. Video 3's Kiro speaks more plainly. |
| Voice caching | Each narration line's audio is saved and only regenerated when its text changes, to stay inside free-tier limits. |
| Subtitles | Burned into the MP4, timed from fish.audio word timestamps. |
| Kiro's look | Kiro is the 2-link arm itself: blue link 1 (8 cm), orange link 2 (6 cm), green hand, small blinking face on the base. |
| Style | Flat 2D on a light background. Video 1: no grid. Video 2: graph-paper axes. Video 3: axes plus frame arrows at each joint. |
| Video 1 real-world segment | Code-drawn factory arm, surgery robot, Mars rover arm. No stock footage. |
| Mini challenges in video | Question and options, 5-second countdown with "pause now if you need more time", the arm moves to show the answer, Kiro explains. |
| Length | Follow the blueprint's timed outlines (about 4:30–4:50 each). |
| Hosting | GitHub Pages on `XyanH/RoboJourney` (not enabled until the owner says). Pages are folders such as `video/1/index.html`, so the same paths work online and offline. |
| Video pages | `/video/{n}/` plays the local MP4 plus summary, key terms and challenges, with a "Watch on YouTube" link underneath. |
| YouTube | The owner uploads the 3 final MP4s as unlisted and sends the links. YouTube links are placeholders until then. |
| Website Kiro | Scripted speech bubbles: greets, comments on the simulator, reacts to answers. No AI chatbot. |
| Website challenges | 3 per level (the blueprint's challenge plus 2 new), 9 in total, with an explanation for every wrong answer. |
| Team names, deadline | Placeholders for now. Not needed in the videos. |
| Stack | Plain HTML, CSS and JavaScript, no build step, no CDN. Maths typesetting library bundled locally. |

## Pipeline (same for all three videos)

1. **Script**: one file per video, scenes matching the blueprint's timed outlines, each with narration lines and on-screen actions.
2. **Storyboard**: one still per scene with its narration, on one HTML page printable to PDF.
3. **Narration**: fish.audio audio per line (cached), with lengths measured and scene timings fitted to them.
4. **Render**: headless frame capture at 1920×1080, 30 fps.
5. **Assemble**: ffmpeg produces `assets/video1.mp4` etc. with subtitles burned in.
6. **Check**: duration 3–5 minutes, worked example numbers match the shared model, subtitles line up.

## Website

`index.html` (home), video gallery, `video/1/`, `video/2/`, `video/3/` (learning levels), FK simulator (θ₁ and θ₂ sliders; readout grows by level: position, then trig equations, then the 3×3 matrix), mini challenges with feedback, Kiro character, reflection and acknowledgment page. Works from a double-click with no internet.

## Build order and review stops

1. **Proof of concept**: 30-second clip of Video 2's worked example through the full pipeline in Docker, plus 3 voice samples. **Stop 1: owner reviews look, voice and pipeline.**
2. Shared robot model with checks: (6.93, 10.00) and 90° at 30°/60°; Challenge #2 gives (8, 6).
3. Scripts and storyboards for all three videos. **Stop 2: owner reviews before full render.**
4. Render all three videos.
5. Website, embedding the local MP4s.
6. Reflection report and individual reflection drafts.
7. A separate review pass for missed requirements against both PDFs.
