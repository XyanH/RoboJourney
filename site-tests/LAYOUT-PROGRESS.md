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

## Log
- Step 0: read the previous worker's files. Probe runs in the image with `NODE_PATH=/deps/node_modules`.
- Step 1: reproduced. Results above.
- Step 2: ResizeObserver moved to the stage, redraws coalesced.
