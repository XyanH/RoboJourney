'use strict';
// Browser check for the RoboJourney site. Run inside the render image from the repo root:
//   docker run --rm -v "${PWD}:/work" -w /work robojourney-render:latest node site-tests/browser-check.js
// It opens every page over file://, records console errors, failed requests and any
// request that is not file:, takes screenshots at 1440x900 and 390x844, and then runs
// the simulator and mini challenge checks in a desktop browser.

const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');

const ROOT = path.resolve(__dirname, '..');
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
  await page.goto(pathToFileURL(path.join(ROOT, rel)).href, {waitUntil: 'load', timeout: 15000});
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
    await page.goto(
  pathToFileURL(path.join(ROOT, 'simulator/index.html')).href,{ waitUntil: 'load', timeout: 15000 });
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

// Arm inside the view. Sweeps shoulder and elbow over -180..180 in 30 degree steps, plus the owner's
// -64/60 pose, and checks in canvas pixels that every joint and the hand, and every shape kiro.js
// draws (via Kiro.setBoxRecorder), stays at least 4 px inside the canvas.
// which 'sim' runs the simulator at level 3 (frames on, the widest drawing); 'challenge' runs the
// mini challenge canvas on video 1.
const SWEEP_POSES = (() => {
  const steps = [];
  for (let a = -180; a <= 180; a += 30) steps.push(a);
  const out = [];
  for (const a of steps) for (const b of steps) out.push([a, b]);
  out.push([-64, 60], [30, 60], [180, 0], [-90, -90]);
  return out;
})();

async function checkArmInView(ctx, which) {
  const problems = [];
  const page = await openPage(ctx, which === 'sim' ? 'simulator/index.html' : 'video/1/index.html', problems);
  const res = await page.evaluate(({ poses, which }) => {
    const K = window.Kiro;
    const M = 4;
    const rec = [];
    K.setBoxRecorder(rec);
    const setNum = (el, v) => { el.value = String(v); el.dispatchEvent(new Event('change')); };
    let S, rad, toPixel, draw;
    if (which === 'sim') {
      const view = window.RJSim.view;
      S = view.size;
      rad = 1.1 * view.scale;
      toPixel = view.toPixel;
      const sim = document.querySelector('[data-fk-sim]');
      sim.querySelector('input[type=radio][value="3"]').click();
      const t1n = sim.querySelector('.joint-t1 input.angle-num');
      const t2n = sim.querySelector('.joint-t2 input.angle-num');
      draw = (a, b) => { setNum(t1n, a); setNum(t2n, b); };
    } else {
      const v = window.RJChallenges.view;
      S = v.W;
      rad = 1.1 * v.SCALE;
      toPixel = (x, y) => [v.OX + x * v.SCALE, v.OY - y * v.SCALE];
      const off = document.createElement('canvas');
      off.width = v.W; off.height = v.H;
      const octx = off.getContext('2d');
      draw = (a, b) => K.drawKiro(octx, { ox: v.OX, oy: v.OY, scale: v.SCALE, theta1: a, theta2: b, face: {} });
    }
    const bad = [];
    let worst = Infinity;
    let checks = 0;
    let cur = null;
    function check(x0, y0, x1, y1, what) {
      checks++;
      const mg = Math.min(x0, y0, S - x1, S - y1);
      if (mg < worst) worst = mg;
      if (mg < M) bad.push({ pose: cur, what: what, margin: Math.round(mg * 10) / 10 });
    }
    for (const [a, b] of poses) {
      cur = [a, b];
      rec.length = 0;
      draw(a, b);
      const P = K.kinematicPoints(a, b);
      const joints = { base: P.base, elbow: P.elbow, hand: P.ee };
      for (const name of Object.keys(joints)) {
        const [x, y] = toPixel(joints[name].x, joints[name].y);
        check(x - rad, y - rad, x + rad, y + rad, 'joint ' + name);
      }
      for (const r of rec) {
        if (r.type === 'rect') {
          check(r.x0, r.y0, r.x1, r.y1, r.kind + ' "' + r.name + '"');
        } else {
          const h = (r.w || 0) / 2;
          for (const [x, y] of r.pts) check(x - h, y - h, x + h, y + h, r.kind + ' "' + r.name + '"');
        }
      }
    }
    K.setBoxRecorder(null);
    return { poses: poses.length, checks: checks, worstMarginPx: Math.round(worst * 10) / 10, bad: bad.slice(0, 20), badCount: bad.length };
  }, { poses: SWEEP_POSES, which: which });

  report.arm = report.arm || {};
  report.arm[which] = res;
  if (res.badCount) fail('arm leaves the ' + which + ' canvas at ' + res.badCount + ' checks, first: ' + JSON.stringify(res.bad[0]));
  if (res.worstMarginPx < 4) fail('arm margin below 4 px for ' + which + ': ' + res.worstMarginPx);
  if (problems.length) problems.forEach((p) => fail('arm check ' + which + ': ' + p));
  await page.close();
}

// Screenshots at 1280x720, device scale 1.25: the four poses the owner asked for, at level 1 and level 3.
async function shotViewPoses(browser) {
  const dir = path.join(SHOTS, 'view');
  fs.mkdirSync(dir, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.25 });
  const problems = [];
  try {
    const page = await openPage(ctx, 'simulator/index.html', problems);
    const sim = page.locator('[data-fk-sim]');
    const t1Num = sim.locator('.joint-t1 input.angle-num');
    const t2Num = sim.locator('.joint-t2 input.angle-num');
    const poses = [[-64, 60], [180, 0], [-90, -90], [30, 60]];
    const shots = [];
    for (const level of ['1', '3']) {
      await sim.locator('input[type=radio][value="' + level + '"]').check({ timeout: 5000 });
      for (const [a, b] of poses) {
        await setNumber(t1Num, a);
        await setNumber(t2Num, b);
        await page.waitForTimeout(120);
        const file = path.join(dir, 'L' + level + '-t1-' + a + '-t2-' + b + '.png');
        await sim.locator('canvas').first().screenshot({ path: file, timeout: 15000 });
        shots.push(path.relative(ROOT, file));
        if (a === 30 && b === 60 && level === '1') {
          const text = (await sim.locator('.readout').innerText()).replace(/\s+/g, ' ');
          report.standardReadoutAfterFix = text;
          if (!text.includes('(6.93, 10.00) cm')) fail('readout at 30/60 after the view change: ' + text);
        }
      }
    }
    report.viewShots = shots;
    if (problems.length) problems.forEach((p) => fail('view shots: ' + p));
    await page.close();
  } finally {
    await ctx.close();
  }
}

async function main() {
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch(
    process.env.BROWSER_CHANNEL
        ? { channel: process.env.BROWSER_CHANNEL }
        : {}
  );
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
    await checkArmInView(desk, 'sim');
    await checkArmInView(desk, 'challenge');
    await desk.close();

    await shotViewPoses(browser);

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
