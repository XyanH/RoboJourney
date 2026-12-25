'use strict';
// Measures where the simulator canvas and card sit at each viewport and device scale factor.
// Run inside the render image from the repo root (hard timeout on the docker call):
//   docker run --rm --name rj-layout-probe -v "${PWD}:/work" -v rj-playwright-deps:/deps:ro -e NODE_PATH=/deps/node_modules -e PROBE_PAGES=simulator/index.html -e PROBE_VP=1280x720,390x844 -w /work robojourney-render:latest node site-tests/sim-layout-probe.js [tag]
// Env filters (optional): PROBE_PAGES and PROBE_VP are comma lists. Default: all pages, all viewports.
// Prints one JSON line per (page, viewport, scale). With a tag, saves screenshots under
// site-tests/screenshots/layout/<tag>/, one at load and one after the canvas is scrolled into view.
// Every goto, waitFor and screenshot has an explicit timeout. The browser closes in finally.

const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const ROOT = '/work';
const tag = process.argv[2] || '';
const STEP_MS = 15000;
const ALL_PAGES = ['simulator/index.html', 'video/1/index.html', 'video/2/index.html', 'video/3/index.html'];
const ALL_VP = [
  [1280, 720], [1093, 614], [1229, 691], [1920, 950], [1024, 700], [768, 1000], [390, 844], [1440, 900]
];
const SCALES = [1, 1.25, 1.5];

const pages = process.env.PROBE_PAGES ? process.env.PROBE_PAGES.split(',') : ALL_PAGES;
const vps = process.env.PROBE_VP
  ? process.env.PROBE_VP.split(',').map((s) => s.split('x').map(Number))
  : ALL_VP;

// Runs before any page script. Counts ResizeObserver callbacks and records ResizeObserver loop errors,
// so a feedback loop shows up as a large count.
const INIT = `
  window.__ro = { calls: 0, loopErrors: 0 };
  var RO = window.ResizeObserver;
  if (RO) {
    window.ResizeObserver = function (cb) {
      return new RO(function (entries, obs) { window.__ro.calls++; cb(entries, obs); });
    };
    window.ResizeObserver.prototype = RO.prototype;
  }
  window.addEventListener('error', function (e) {
    if (/ResizeObserver loop/.test(e.message)) window.__ro.loopErrors++;
  });
`;

function measure() {
  const cv = document.querySelector('[data-fk-sim] canvas');
  const main = document.querySelector('main');
  const sim = document.querySelector('[data-fk-sim]');
  const card = sim.closest('section') || sim;
  const panel = sim.querySelector('.sim-panel');
  const r = cv.getBoundingClientRect();
  const m = main.getBoundingClientRect();
  const c = card.getBoundingClientRect();
  const p = panel ? panel.getBoundingClientRect() : null;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const sideBySide = !!p && p.left >= r.right - 1 && p.top < r.bottom;
  return {
    scrollW: document.documentElement.scrollWidth,
    overflowX: document.documentElement.scrollWidth > vw,
    canvasCss: [Math.round(r.width), Math.round(r.height)],
    canvasTop: Math.round(r.top),
    canvasBottom: Math.round(r.bottom),
    canvasInsideWindowNow: r.top >= 0 && r.bottom <= vh && r.left >= 0 && r.right <= vw,
    canvasTallerThanWindow: r.height > vh,
    canvasCentreVsMain: Math.round(r.left + r.width / 2 - (m.left + m.width / 2)),
    cardCentreVsMain: Math.round(c.left + c.width / 2 - (m.left + m.width / 2)),
    panelBesideCanvas: sideBySide,
    panelTopVsCanvasTop: p ? Math.round(p.top - r.top) : null,
    backing: [cv.width, cv.height],
    expectedBacking: Math.round(r.width * (window.devicePixelRatio || 1))
  };
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const rel of pages) {
      for (const [w, h] of vps) {
        for (const scale of SCALES) {
          const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
          await ctx.addInitScript(INIT);
          const page = await ctx.newPage();
          const errors = [];
          page.on('pageerror', (e) => errors.push(e.message));
          try {
            await page.goto('file://' + ROOT + '/' + rel, { waitUntil: 'load', timeout: STEP_MS });
            await page.waitForTimeout(500);
            await page.locator('[data-fk-sim] canvas').first().waitFor({ state: 'attached', timeout: STEP_MS });
            const atLoad = await page.evaluate(measure);
            await page.evaluate(() => document.querySelector('[data-fk-sim] canvas').scrollIntoView({ block: 'center' }));
            await page.waitForTimeout(150);
            const afterScroll = await page.evaluate(measure);
            const ro = await page.evaluate(() => window.__ro);
            console.log(JSON.stringify({ page: rel, vp: w + 'x' + h, scale, atLoad, afterScroll, ro, errors }));
            if (tag) {
              const dir = path.join(ROOT, 'site-tests', 'screenshots', 'layout', tag);
              fs.mkdirSync(dir, { recursive: true });
              const base = rel.replace('/index.html', '').replace(/\//g, '-') + '-' + w + 'x' + h + '-s' + scale;
              await page.screenshot({ path: path.join(dir, base + '-load.png'), timeout: STEP_MS });
              await page.screenshot({ path: path.join(dir, base + '-scrolled.png'), timeout: STEP_MS });
            }
          } catch (e) {
            console.log(JSON.stringify({ page: rel, vp: w + 'x' + h, scale, fatal: String(e.message).split('\n')[0] }));
          } finally {
            await ctx.close();
          }
        }
      }
    }
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
