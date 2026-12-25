# Simulator layout fix: progress

Owner report: "The simulator is not centered and is out of screen." Reported on a Windows laptop
at an untested size.

## Baseline problem
- No git history: the repo has no commits, so the pre-fix CSS and JS cannot be recovered from git.
- The previous worker (16:00) changed `style.css` (`.sim-canvas` width cap) and
  `assets/js/fk-simulator.js` (DPR backing store, ResizeObserver, Proxy view for kiro.js).
  Those changes were checked, not trusted.
- `site-tests/probe-current.jsonl` has 69 of 108 rows. The last row is video/2 at 1920x950 scale 1.5.
  It is not known why the earlier run stopped. The same probe now completes (see step 1).
- Another container (`98e8c5d2…`, `node production/build…`) belongs to the video worker and was left running.
  Test containers use `--name rj-layout-*` so they can be stopped without touching it.

## Step 1: reproduce (done, 2 runs, probe with explicit timeouts)
Probe: `site-tests/sim-layout-probe.js`. Raw output: `site-tests/probe-before-sim.jsonl`
(simulator, 8 viewports x 3 scales) and `site-tests/probe-before-videos.jsonl` (video 1, 2, 3; 72 rows).
Before screenshots: `site-tests/screenshots/layout/before/` (1280x720, 1093x614, 390x844 at 1, 1.25, 1.5).

| Viewport (CSS px) | Canvas CSS | Canvas centre vs content column | Overflow-x | Canvas fully in window after scroll | Resize callbacks |
|---|---|---|---|---|---|
| 1280x720, 1093x614, 1229x691, 1920x950, 1440x900 | 496 | **-244 px (left column)** | none | yes (all scales) | 1 |
| 1024x700 | 467 | **-231 px** | none | yes | 1 |
| 768x1000 | 544 | 0 | none | yes | 1 |
| 390x844 | 318 | 0 | none | yes | 1 |

- Backing store equals CSS size x DPR at every scale (checked by the probe).
- Video pages 1, 2 and 3 show the same numbers.
- No ResizeObserver loop: each page fires the observer once (at load). No page errors.
- Horizontal overflow: none at any tested size.

Root cause, as measured:
1. Desktop widths (at or above 1024 px): `.sim` is a two-column grid. The canvas sits in the left column,
   so the arm is about 244 px left of the content-column centre. The card itself is centred (offset 0).
2. The "out of screen" report did not reproduce in headless Chromium at any tested size or scale.
   The canvas is capped to `100vh - 48px`, and its bottom edge is inside the window after scrolling.
   The remaining unknown is the owner's laptop. Its browser or window may differ from this headless setup.
3. The earlier worker's ResizeObserver did not create a loop here. Still, it observed the canvas itself,
   which is the pattern that can loop. Changed in step 2.

## Step 2: fix (in progress)
- `assets/js/fk-simulator.js`: ResizeObserver now watches `.sim-stage`, not the canvas. Redraws are
  coalesced to one per animation frame. A redraw happens only when the backing store size changes.
- Side-by-side layout is kept at wide widths (the owner asked for controls beside the canvas when there is room).
  The canvas stays in its column, so it is not centred on the card. The card is centred in the content column.
  Decision for the owner: centre the canvas on the card by stacking the controls below it at all widths.

## Step 3: verify
- [x] Probe on all viewports and scales, after the fix (`probe-after-sim.jsonl`, 24 rows, no errors, no overflow, backing = CSS x DPR; before/after screenshots in `screenshots/layout/before` and `screenshots/layout/after`)
- [x] `node site-tests/challenges.test.js`: 31 pass, 0 fail (`challenges-run.txt`)
- [x] `browser-check.js` with the extra viewports and scale-factor assertions: 0 failures, 21 of 21 layout rows ok (`browser-check-run.txt`, `browser-report.json`)
- Not verified: a live window resize (the probe loads each size fresh), and the owner's Windows laptop.

## Step 4: arm inside the view (fix for the cut-off arm)

Cause: the view in `fk-simulator.js` covered only about -4..18 cm on both axes, with the base in the bottom-left corner.
Any pose pointing down or left (for example -64/60) left most of the arm off the canvas.

Fix:
- `fk-simulator.js`: the base sits at the canvas centre (300, 300 of 600 logical px). The view spans +/-18 cm, so 18 cm
  is 16.7 px per cm. Grid every 2 cm, axes to +/-17 cm, tick labels at +/-4, 8, 12, 16 cm (both signs), and a
  dashed 14 cm reach circle. kiro.js's own graph only labels positive ticks, so the simulator draws the graph itself
  and calls `Kiro.drawKiro` with no `graph` option. kiro.js is unchanged. The `drawingView` Proxy is removed.
- Why 18 and not 16: the level 3 frame arrows at the hand reach 16.6 cm from the base, so a +/-16 view clips them.
- `challenges.js`: the mini canvas base is at the centre (180, 180), 11.25 px per cm. Its old base (170, 300) put
  the arm off the left and bottom edges.
- Both modules export their view (`RJSim.view`, `RJChallenges.view`) for the checks.

Verify (run 2026, `site-tests/browser-check.js`, docker `robojourney-render:latest`):
- Sweep, 173 poses (shoulder and elbow at -180..180 in 30 degree steps, plus -64/60, 30/60, 180/0, -90/-90):
  every joint, the hand, and every shape kiro.js draws (frames and labels at level 3) inside the canvas.
  Simulator: 13,667 checks, tightest margin 6.3 px. Challenge canvas: 1,730 checks, tightest margin 10.1 px.
- Readout at 30/60 shows (6.93, 10.00) cm.
- All 21 layout rows still ok. No console or page errors.
- `node --test site-tests/challenges.test.js`: 31 pass.
- Screenshots (1280x720 at 1.25, canvas only): `site-tests/screenshots/view/L1-*` and `L3-*`, for -64/60, 180/0, -90/-90, 30/60.
- Not verified: the owner's Windows laptop. The check is in headless Chromium.

## Log
- Step 0: read the previous worker's files. Probe runs in the image with `NODE_PATH=/deps/node_modules`.
- Step 4: the arm now stays inside the view at every pose. See above.
- Step 1: reproduced. Results above.
- Step 2: ResizeObserver moved to the stage, redraws coalesced.
