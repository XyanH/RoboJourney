'use strict';
// Browser check for the RoboJourney site. Run inside the render image from the repo root:
//   docker run --rm -v "${PWD}:/work" -w /work robojourney-render:latest node site-tests/browser-check.js
// It opens every page over file://, records console errors, failed requests and any
// request that is not file:, takes screenshots at 1440x900 and 390x844, and then runs
// the simulator and mini challenge checks in a desktop browser.

const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const ROOT = '/work';
const SHOTS = path.join(ROOT, 'site-tests', 'screenshots');
const PAGES = [
  'index.html',
  'videos/index.html',
  'video/1/index.html',
  'video/2/index.html',
  'video/3/index.html',
  'simulator/index.html',
  'reflection/index.html'
];
const VIEWPORTS = [
  { w: 1440, h: 900, tag: '1440' },
  { w: 390, h: 844, tag: '390' }
];
const LAYOUT_VIEWPORTS = [
  { w: 1280, h: 720 }, { w: 1093, h: 614 }, { w: 1229, h: 691 }, { w: 1920, h: 950 },
  { w: 1024, h: 700 }, { w: 768, h: 1000 }, { w: 390, h: 844 }
];
const LAYOUT_SCALES = [1, 1.25, 1.5];

const report = { pages: [], simulator: {}, challenges: [], failures: [] };
function fail(msg) { report.failures.push(msg); }

async function openPage(ctx, rel, problems) {
  const page = await ctx.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') problems.push('console ' + m.type() + ': ' + m.text());
  });
  page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith('file:')) problems.push('non-file request: ' + u);
  });
  page.on('requestfailed', (r) => {
    // A video that is still being rendered can be unreadable. The page must then show its message, checked below.
    if (!r.url().endsWith('.mp4')) problems.push('request failed: ' + r.url());
  });
  await page.goto('file://' + ROOT + '/' + rel, { waitUntil: 'load', timeout: 15000 });
  await page.waitForTimeout(700);
  return page;
}

async function setNumber(loc, value) {
  await loc.evaluate((el, v) => { el.value = String(v); el.dispatchEvent(new Event('change')); }, value);
}
async function setRange(loc, value) {
  await loc.evaluate((el, v) => { el.value = String(v); el.dispatchEvent(new Event('input')); }, value);
}

async function checkSimulator(ctx) {
  const problems = [];
  const page = await openPage(ctx, 'simulator/index.html', problems);
  const sim = page.locator('[data-fk-sim]');
  const t1Num = sim.locator('.joint-t1 input.angle-num');
  const t2Num = sim.locator('.joint-t2 input.angle-num');
  const t1Rng = sim.locator('.joint-t1 input[type=range]');
  const t2Rng = sim.locator('.joint-t2 input[type=range]');
  const readout = sim.locator('.readout');
  const out = report.simulator;

  // Standard example, Level 1.
  await sim.getByRole('button', { name: /Standard example/ }).click();
  out.standardL1 = (await readout.innerText()).replace(/\s+/g, ' ');
  if (!out.standardL1.includes('(6.93, 10.00) cm')) fail('Level 1 readout at 30/60 does not show (6.93, 10.00) cm: ' + out.standardL1);
  if (!out.standardL1.includes('90.00°')) fail('Level 1 readout at 30/60 does not show 90.00°');

  // Level 2 equations.
  await sim.getByLabel(/Level 2: Calculate/).check();
  out.standardL2 = (await readout.innerText()).replace(/\s+/g, ' ');
  if (!out.standardL2.includes('6.93') || !out.standardL2.includes('10.00')) fail('Level 2 readout misses the hand position');

  // Level 3 matrices: 0T2 is the third table.
  await sim.getByLabel(/Level 3: Understand/).check();
  const t02 = await sim.locator('table.matrix').nth(2).locator('td').evaluateAll((tds) => tds.map((td) => Number(td.getAttribute('data-v'))));
  out.T02 = t02;
  const want = [0, -1, 6.93, 1, 0, 10, 0, 0, 1];
  want.forEach((v, i) => {
    if (Math.abs(t02[i] - v) > 0.005) fail('0T2 cell ' + i + ' is ' + t02[i] + ', expected ' + v);
  });
  const t01Label = await sim.locator('figure.matrix-block figcaption').allInnerTexts();
  out.matrixLabels = t01Label;

  // Sliders and number inputs stay in step, and a slider move updates Kiro's bubble.
  await setNumber(t1Num, 0);
  await setNumber(t2Num, 90);
  out.zeroNinety = await readout.innerText();
  await setRange(t2Rng, 60);
  await page.waitForTimeout(1700);
  out.afterSlider = await page.locator('[data-kiro="sim"] .bubble').innerText();
  const r = await t2Rng.inputValue();
  const n = await t2Num.inputValue();
  if (r !== '60' || n !== '60') fail('θ2 slider and number input disagree: ' + r + ' vs ' + n);
  if (!/My hand is at/.test(out.afterSlider)) fail('Kiro did not comment on the slider move: ' + out.afterSlider);

  // Level 1 trail is cleared by the button.
  await sim.getByLabel(/Level 1: Discover/).check();
  await sim.getByRole('button', { name: /Clear trail/ }).click();

  // Canvas must not be blank: count non-background pixels.
  const ink = await sim.locator('canvas').first().evaluate((c) => {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let k = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 0 && (d[i] < 240 || d[i + 1] < 240 || d[i + 2] < 240)) k++;
    return k;
  });
  out.canvasInkPixels = ink;
  if (ink < 1000) fail('simulator canvas looks blank');

  if (problems.length) problems.forEach((p) => fail('simulator: ' + p));
  await page.close();
}

async function checkChallenges(ctx, level) {
  const problems = [];
  const page = await openPage(ctx, 'video/' + level + '/index.html', problems);
  const meta = await page.evaluate(() => window.RJContent.CHALLENGES.map((c) => ({
    id: c.id,
    correct: window.RJContent.answerOf(c),
    options: c.options.map((o) => ({ key: o.key, why: o.why || '' }))
  })));
  const cards = meta.filter((c) => c.id.startsWith('L' + level + '-'));
  const rows = [];

  // Card 1: right answer.  Card 2: wrong answer.  Card 3: check the form error, then right.
  for (let i = 0; i < cards.length; i++) {
    const c = cards[i];
    const card = page.locator('#challenge-' + c.id);
    await card.scrollIntoViewIfNeeded();
    const wantWrong = i === 1;
    if (i === 2) {
      await card.locator('button[type=submit]').click();
      const errShown = await card.locator('.form-error').isVisible();
      if (!errShown) fail(c.id + ': no error shown when submitting without an answer');
    }
    const pick = wantWrong ? c.options.find((o) => o.key !== c.correct) : c.options.find((o) => o.key === c.correct);
    await card.locator('input[value="' + pick.key + '"]').check();
    await card.locator('button[type=submit]').click();
    await card.locator('.explain').waitFor({ state: 'visible', timeout: 8000 });
    const verdict = (await card.locator('.verdict').innerText()).trim();
    const why = (await card.locator('.why').innerText()).trim();
    const expl = (await card.locator('.explanation').innerText()).trim();
    const bubble = (await page.locator('[data-kiro] .bubble').innerText()).trim();
    const row = { id: c.id, picked: pick.key, correct: c.correct, verdict, why, bubble, explanation: expl };
    rows.push(row);
    if (wantWrong) {
      if (!verdict.startsWith('Not quite.')) fail(c.id + ': wrong answer did not get a "Not quite" verdict');
      const want = c.options.find((o) => o.key === pick.key).why;
      if (!why || why !== want) fail(c.id + ': wrong answer explanation does not match the option explanation');
    } else {
      if (!verdict.startsWith('Correct.')) fail(c.id + ': right answer did not get a "Correct" verdict');
      if (why) fail(c.id + ': a right answer should not show a why');
    }
    if (!expl) fail(c.id + ': no explanation shown');
    // Kiro's reaction must be one of its scripted lines.
    const kiroLines = await page.evaluate((lvl) => window.RJContent.KIRO[lvl], level);
    const pool = (wantWrong ? kiroLines.wrong : kiroLines.right) || [];
    if (!pool.includes(bubble)) fail(c.id + ': Kiro said an unscripted line: ' + bubble);
    // Reset for the next card is not needed; each card is independent.
  }
  report.challenges.push({ level, rows });
  if (problems.length) problems.forEach((p) => fail('video ' + level + ': ' + p));
  await page.close();
}

// Simulator layout at the sizes the owner's Windows display scaling can produce.
// Asserts: no horizontal overflow; canvas inside the window (and fully visible after scrolling to it);
// canvas height fits the window; backing store = CSS size x DPR; card centred in the content column;
// on narrow widths the canvas is centred too.
async function checkLayout(browser, vp, scale) {
  const problems = [];
  const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: scale });
  const label = vp.w + 'x' + vp.h + ' @' + scale;
  let page;
  try {
    page = await ctx.newPage();
    page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));
    await page.goto('file://' + ROOT + '/simulator/index.html', { waitUntil: 'load', timeout: 15000 });
    await page.locator('[data-fk-sim] canvas').first().waitFor({ state: 'attached', timeout: 15000 });
    await page.waitForTimeout(300);
    const measure = () => page.evaluate(() => {
      const cv = document.querySelector('[data-fk-sim] canvas');
      const main = document.querySelector('main');
      const card = document.querySelector('[data-fk-sim]').closest('section');
      const r = cv.getBoundingClientRect();
      const m = main.getBoundingClientRect();
      const c = card.getBoundingClientRect();
      return {
        vw: window.innerWidth, vh: window.innerHeight,
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        left: r.left, right: r.right, top: r.top, bottom: r.bottom, w: r.width, h: r.height,
        centreVsMain: r.left + r.width / 2 - (m.left + m.width / 2),
        cardCentreVsMain: c.left + c.width / 2 - (m.left + m.width / 2),
        backing: [cv.width, cv.height], dpr: window.devicePixelRatio
      };
    });
    await page.evaluate(() => document.querySelector('[data-fk-sim] canvas').scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(150);
    const s = await measure();
    if (s.overflow > 1) problems.push('horizontal overflow ' + s.overflow + 'px');
    if (s.left < -0.5 || s.right > s.vw + 0.5) problems.push('canvas outside window width: ' + s.left.toFixed(1) + '..' + s.right.toFixed(1));
    if (s.top < -0.5 || s.bottom > s.vh + 0.5) problems.push('canvas not fully visible after scroll: ' + s.top.toFixed(0) + '..' + s.bottom.toFixed(0) + ' in ' + s.vh);
    if (s.h > s.vh) problems.push('canvas taller than window');
    const want = Math.round(s.w * scale);
    if (Math.abs(s.backing[0] - want) > 1 || Math.abs(s.backing[1] - want) > 1) problems.push('backing ' + s.backing + ' != ' + want);
    if (Math.abs(s.cardCentreVsMain) > 2) problems.push('card off-centre by ' + s.cardCentreVsMain.toFixed(1) + 'px');
    if (vp.w < 860 && Math.abs(s.centreVsMain) > 2) problems.push('canvas off-centre by ' + s.centreVsMain.toFixed(1) + 'px');
    report.layout = report.layout || [];
    report.layout.push({ viewport: label, canvas: [Math.round(s.w), Math.round(s.h)], centreVsMain: Math.round(s.centreVsMain), overflow: s.overflow, ok: problems.length === 0 });
  } finally {
    await ctx.close();
  }
  problems.forEach((p) => fail('layout ' + label + ': ' + p));
}

async function main() {
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch();
  try {
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: 1 });
      for (const rel of PAGES) {
        const problems = [];
        const page = await openPage(ctx, rel, problems);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        if (overflow > 1) problems.push('horizontal overflow of ' + overflow + 'px');
        const slug = rel.replace(/\/index\.html$/, '').replace(/\.html$/, '').replace(/\//g, '-') || 'home';
        const shot = path.join(SHOTS, slug + '-' + vp.tag + '.png');
        await page.screenshot({ path: shot, fullPage: true, timeout: 15000 });
        const videoState = await page.evaluate(() => {
          const v = document.querySelector('video');
          if (!v) return null;
          return { hidden: v.hidden, networkState: v.networkState, readyState: v.readyState, error: v.error ? v.error.code : null };
        });
        if (videoState) {
          const id = await page.evaluate(() => document.querySelector('video').getAttribute('data-missing'));
          const msgVisible = await page.locator('#' + id).isVisible();
          if (videoState.hidden && !msgVisible) problems.push('video hidden but its message is not shown');
          if (!videoState.hidden && videoState.readyState < 1 && !videoState.error) problems.push('video neither loaded nor reported an error');
          videoState.fallbackShown = msgVisible;
        }
        report.pages.push({ page: rel, viewport: vp.tag, shot: path.relative(ROOT, shot), video: videoState, problems });
        problems.forEach((p) => fail(rel + ' @' + vp.tag + ': ' + p));
        await page.close();
      }
      await ctx.close();
    }

    const desk = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    await checkSimulator(desk);
    for (const level of [1, 2, 3]) await checkChallenges(desk, level);
    await desk.close();

    for (const vp of LAYOUT_VIEWPORTS) {
      for (const scale of LAYOUT_SCALES) {
        await checkLayout(browser, vp, scale);
      }
    }
  } finally {
    await browser.close();
  }

  fs.writeFileSync(path.join(ROOT, 'site-tests', 'browser-report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ failures: report.failures, pages: report.pages.length, challenges: report.challenges.map((c) => c.rows.map((r) => [r.id, r.picked, r.correct, r.verdict.slice(0, 20)])) }, null, 2));
  console.log(JSON.stringify({ simulator: report.simulator }, null, 2));
  process.exitCode = report.failures.length ? 1 : 0;
}

main().catch((e) => { console.error(e); process.exitCode = 2; });
