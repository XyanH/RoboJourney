'use strict';
// Saves one frame of a video as PNG, for visual checks.
// Usage: node production/build/still.js --video 2 --scene worked --item w5 --frac 0.9 --out production/checks/x.png
//        node production/build/still.js --video 2 --at 12.5 --out production/checks/x.png
// --item time = item start + frac * item length (scene-local time is added to the scene start).
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const lib = require('./lib');
const { fullLayout, openStage } = require('./stage-page');

function parseArgs(argv) {
  const a = { frac: 0.9 };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--video') a.video = Number(argv[++i]);
    else if (k === '--scene') a.scene = argv[++i];
    else if (k === '--item') a.item = argv[++i];
    else if (k === '--frac') a.frac = Number(argv[++i]);
    else if (k === '--at') a.at = Number(argv[++i]);
    else if (k === '--out') a.out = argv[++i];
    else throw new Error('unknown argument ' + k);
  }
  if (!a.video || !a.out) throw new Error('--video and --out are required');
  return a;
}

function timeFor(layout, a) {
  if (a.at !== undefined) return a.at;
  const sc = layout.scenes.find((s) => s.id === a.scene);
  if (!sc) throw new Error(`no scene "${a.scene}"`);
  if (!a.item) return sc.start + (sc.end - sc.start) * a.frac;
  const it = sc.items.find((i) => i.id === a.item);
  if (!it) throw new Error(`no item "${a.item}" in scene ${a.scene}`);
  return sc.start + it.start + (it.end - it.start) * a.frac;
}

(async () => {
  const a = parseArgs(process.argv);
  const layout = fullLayout(a.video);
  const t = timeFor(layout, a);
  const out = path.resolve(a.out);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const browser = await chromium.launch();
  try {
    const page = await openStage(browser, a.video, layout);
    const where = await page.evaluate((tt) => window.Stage.renderFrame(tt), t);
    await page.screenshot({ path: out, type: 'png' });
    console.log(`t=${t.toFixed(2)} s, scene ${where.scene} at ${where.local.toFixed(2)} s -> ${path.relative(lib.ROOT, out)}`);
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err.stack || err.message);
  process.exit(1);
});
