'use strict';
// Times the parts of one frame: Stage.renderFrame, page.screenshot (jpeg), and canvas readback.
// Usage: node production/scratch/profile-frames.js --video 3 --from 0 --count 60
const { chromium } = require('playwright');
const lib = require('../build/lib');
const { fullLayout, openStage } = require('../build/stage-page');

(async () => {
  const n = Number(process.argv[process.argv.indexOf('--video') + 1] || 3);
  const from = Number(process.argv[process.argv.indexOf('--from') + 1] || 0);
  const count = Number(process.argv[process.argv.indexOf('--count') + 1] || 60);
  const layout = fullLayout(n);
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files', '--font-render-hinting=none'] });
  try {
    const page = await openStage(browser, n, layout);
    let tr = 0, ts = 0, n1 = 0;
    const t0 = Date.now();
    for (let f = from; f < from + count; f++) {
      const t = f / lib.FPS;
      const a = Date.now();
      await page.evaluate((tt) => window.Stage.renderFrame(tt), t);
      const b = Date.now();
      await page.screenshot({ type: 'jpeg', quality: 95 });
      const c = Date.now();
      tr += b - a; ts += c - b; n1++;
      if (f % 20 === 0) console.log(`frame ${f} t=${t.toFixed(2)} render ${b - a} ms, screenshot ${c - b} ms`);
    }
    console.log(`avg over ${n1}: render ${(tr / n1).toFixed(1)} ms, screenshot ${(ts / n1).toFixed(1)} ms, total ${((Date.now() - t0) / n1).toFixed(1)} ms/frame`);
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
