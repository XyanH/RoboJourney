# RoboJourney video progress (resume here)

Updated: 2026-12-25 ~17:00 local. Owner of this file: the render worker.

## Status
- video1.mp4: complete (4:22). Needs subtitle-zone check.
- video2.mp4: complete (4:46). Needs subtitle-zone check and graph axes in worked scene.
- video3.mp4: INCOMPLETE. Last render (started ~15:49) was killed after >1 h.

## Done this session
- Hang investigation (render worker). Measured the worked scene in the stage page: draw 2 to 4 ms per frame across 0 to 64 s, screenshot 75 to 125 ms, DOM nodes 2582 to 2595, JS heap 3 to 4 MB, at most 2 layouts and 2 style recalcs per frame. The earlier slowdown (about 4.6 s per frame around 40 to 45 s) did not reproduce in two full runs of `--video 3 --only worked`: 11.1 and 11.6 fps steady, output 63.9 s.
- Cause: not found. Ruled out: KaTeX (all overlays are built once at init), DOM growth, heap growth, layout thrashing, ffmpeg back-pressure (drain 0 ms). The stall came from outside the stage page code or from a condition the runs did not hit. No stale render or ffmpeg process was running on the host.
- Watchdog added to production/build/render.js: each draw, screenshot and ffmpeg drain must finish within 10 s; fps over any 20 s window must stay at or above 3; the error names the video, scene and time into the scene; a failed run kills ffmpeg and deletes the partial MP4. Tested both abort paths with tight limits (frame limit and fps window). Both aborted within seconds with a clear message and no partial file.
- Removed test output (poc3-timing.mp4 and logs) and the temporary profiler.

## Next
1. If the slowdown returns, the watchdog stops the run and names the step. Check the step timings in the log (draw, screenshot, ffmpeg) first.
2. Still to do: subtitle-zone check (video 1 and 2), overlap and label fixes in video 3, graph axes, re-render (see the list above).

## Commands (run from repo root, PowerShell)
- Build image: `docker compose build`
- Tests: `docker compose run --rm app npm test`
- One scene still: `docker compose run --rm app node production/build/still.js --video 3 --scene worked --frac 0.9 --out production/checks/video3-worked.png`
- Full render: `docker compose run --rm app npm run render -- --video 3`

## Slowdown
- Earlier renders: about 10 fps (video 1 and 2, about 13 min each).
- Video 3 render logs: about 7.4 fps, steady. 7123 frames would be about 16 min, so the rate alone does not explain an hour.
- Measured (see "Done this session"): the stage draw is cheap; screenshot is about 80 ms per frame; the stall did not reproduce. render.js now logs draw, screenshot and ffmpeg time every 150 frames and aborts on stalls.

## Notes
- No README exists under production/. This file replaces it as the resume point.
- Do not touch index.html, style.css, script.js, videos/, video/, simulator/, reflection/, site-tests/, assets/css/, or assets/js/ except kiro.js.
