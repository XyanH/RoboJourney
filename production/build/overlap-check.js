'use strict';
// Layout check for the three videos. No screenshots: the stage page reports the boxes and lines it
// paints at sampled times, and this script tests them. It fails when:
//   1. any content reaches the subtitle safe area (bottom) or the header (top);
//   2. a card or overlay box overlaps another box or a label, or touches a line of the arm,
//      a frame arrow, an angle arc, a guide, a trail or an axis;
//   3. a label (text, tick number, axis title, countdown) overlaps another label, or a line
//      (with 3 px of clearance).
// Samples: several per scene, at evenly spaced times and at each item's start, middle and end.
// Usage: node production/build/overlap-check.js            (videos 1 to 3)
//        node production/build/overlap-check.js 2          (one video)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const lib = require('./lib');
const { fullLayout, openStage } = require('./stage-page');

const LINE_KINDS = new Set(['arm', 'frame', 'arc', 'guide', 'trail', 'axis']);
const LABEL_KINDS = new Set(['label', 'axis-label', 'countdown']);
const BOX_KINDS = new Set(['overlay', 'card']);

// Box around a shape. A stroke is its points grown by half its width.
function boundsOf(s) {
  if (s.type === 'rect') return { x0: s.x0, y0: s.y0, x1: s.x1, y1: s.y1 };
  const xs = s.pts.map((p) => p[0]);
  const ys = s.pts.map((p) => p[1]);
  const h = s.w / 2;
  return { x0: Math.min(...xs) - h, y0: Math.min(...ys) - h, x1: Math.max(...xs) + h, y1: Math.max(...ys) + h };
}

function boxesTouch(a, b, pad = 0) {
  return a.x0 < b.x1 + pad && b.x0 < a.x1 + pad && a.y0 < b.y1 + pad && b.y0 < a.y1 + pad;
}

// True when any point of the stroke lies inside the box grown by half the stroke width and pad.
function strokeTouches(s, box, pad = 0) {
  const grow = s.w / 2 + pad;
  // Distance from a point to the box (0 inside), so corners are measured as true distances.
  const near = (x, y) => Math.hypot(Math.max(box.x0 - x, 0, x - box.x1), Math.max(box.y0 - y, 0, y - box.y1)) <= grow;
  const pts = s.pts;
  if (pts.length === 1) return near(pts[0][0], pts[0][1]);
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 1.5));
    for (let k = 0; k <= n; k++) {
      const f = k / n;
      if (near(ax + (bx - ax) * f, ay + (by - ay) * f)) return true;
    }
  }
  return false;
}

function geoOf(s) {
  const b = boundsOf(s);
  return `[${[b.x0, b.y0, b.x1, b.y1].map(Math.round).join(',')}]`;
}

function nameOf(s) {
  return `${s.kind}: ${s.name}`;
}

// Issues in one sampled frame. Each issue names the two shapes involved.
function checkFrame(data) {
  const issues = [];
  const shapes = data.shapes;
  const boxes = shapes.map(boundsOf);
  const safe = { x0: 0, x1: 1920, y0: data.safeTop, y1: 1080 };
  const head = { x0: 0, x1: 1920, y0: 0, y1: data.headerH };

  shapes.forEach((s, i) => {
    if (boxesTouch(boxes[i], safe)) issues.push({ rule: 'reaches subtitle area', a: nameOf(s), b: 'subtitle safe area' });
    if (boxesTouch(boxes[i], head)) issues.push({ rule: 'reaches header', a: nameOf(s), b: 'header' });
  });

  for (let i = 0; i < shapes.length; i++) {
    for (let j = i + 1; j < shapes.length; j++) {
      const A = shapes[i];
      const B = shapes[j];
      const ab = boxes[i];
      const bb = boxes[j];
      const aBox = BOX_KINDS.has(A.kind);
      const bBox = BOX_KINDS.has(B.kind);
      const aLab = LABEL_KINDS.has(A.kind);
      const bLab = LABEL_KINDS.has(B.kind);
      const aLine = A.type === 'stroke' && LINE_KINDS.has(A.kind);
      const bLine = B.type === 'stroke' && LINE_KINDS.has(B.kind);

      if (boxesTouch(ab, bb) && ((aBox && (bBox || bLab)) || (bBox && aLab))) {
        issues.push({ rule: 'box overlap', a: nameOf(A), b: nameOf(B), ga: geoOf(A), gb: geoOf(B) });
      }
      if (aBox && bLine && strokeTouches(B, ab)) issues.push({ rule: 'box over line', a: nameOf(A), b: nameOf(B), ga: geoOf(A), gb: geoOf(B) });
      if (bBox && aLine && strokeTouches(A, bb)) issues.push({ rule: 'box over line', a: nameOf(B), b: nameOf(A), ga: geoOf(B), gb: geoOf(A) });
      if (aLab && bLab && boxesTouch(ab, bb, 1)) issues.push({ rule: 'label overlap', a: nameOf(A), b: nameOf(B), ga: geoOf(A), gb: geoOf(B) });
      if (aLab && bLine && strokeTouches(B, ab, 3)) issues.push({ rule: 'label on line', a: nameOf(A), b: nameOf(B), ga: geoOf(A), gb: geoOf(B) });
      if (bLab && aLine && strokeTouches(A, bb, 3)) issues.push({ rule: 'label on line', a: nameOf(B), b: nameOf(A), ga: geoOf(B), gb: geoOf(A) });
    }
  }
  return issues;
}

// Times in a scene (scene-local seconds) to sample: evenly spaced, plus around each item.
function samplesFor(scene) {
  const len = scene.end - scene.start;
  const set = new Set();
  const add = (x) => {
    if (x > 0.01 && x < len - 0.01) set.add(Math.round(x * 100) / 100);
  };
  for (let k = 0; k < 8; k++) add(((k + 0.5) / 8) * len);
  scene.items.forEach((it) => {
    add(it.start + 0.05);
    add((it.start + it.end) / 2);
    add(it.end - 0.05);
  });
  return [...set].sort((a, b) => a - b);
}

async function main() {
  const only = process.argv[2] ? [Number(process.argv[2])] : [1, 2, 3];
  const report = { videos: {}, failures: 0 };
  const browser = await chromium.launch();
  try {
    for (const n of only) {
      const layout = fullLayout(n);
      const page = await openStage(browser, n, layout);
      const found = new Map();
      const dumps = {};
      let samples = 0;
      for (const sc of layout.scenes) {
        for (const local of samplesFor(sc)) {
          const data = await page.evaluate((tt) => window.Stage.collect(tt), sc.start + local);
          samples++;
          for (const s of data.shapes) {
            if (s.kind !== 'overlay') continue;
            dumps[`${sc.id} | ${s.name}`] = [Math.round(s.x0), Math.round(s.y0), Math.round(s.x1), Math.round(s.y1)];
          }
          for (const issue of checkFrame(data)) {
            const key = `${sc.id} | ${issue.rule} | ${issue.a} | ${issue.b}`;
            const hit = found.get(key) || { scene: sc.id, issue, first: local, count: 0 };
            hit.count++;
            found.set(key, hit);
          }
        }
      }
      await page.close();
      const issues = [...found.values()].map((h) => ({
        scene: h.scene,
        rule: h.issue.rule,
        a: h.issue.a,
        b: h.issue.b,
        geo: [h.issue.ga, h.issue.gb],
        firstAtScene: Number(h.first.toFixed(2)),
        samples: h.count,
      }));
      report.videos[n] = { scenes: layout.scenes.length, samples, issues, overlayBoxes: dumps };
      report.failures += issues.length;
      console.log(`video ${n}: ${layout.scenes.length} scenes, ${samples} samples, ${issues.length} issue(s)`);
      issues.forEach((i) =>
        console.log(`  [${i.scene} at ${i.firstAtScene} s, ${i.samples} samples] ${i.rule}: ${i.a} ${i.geo[0]}  <->  ${i.b} ${i.geo[1]}`)
      );
    }
  } finally {
    await browser.close();
  }
  const out = path.join(lib.OUT_DIR, 'overlap-report.json');
  fs.mkdirSync(lib.OUT_DIR, { recursive: true });
  fs.writeFileSync(out, JSON.stringify(report, null, 2));
  if (report.failures) {
    console.error(`FAILED: ${report.failures} layout issue(s). Details: ${path.relative(lib.ROOT, out)}`);
    process.exit(1);
  }
  console.log('overlap check passed');
}

main().catch((err) => {
  console.error(err.stack || err.message);
  process.exit(1);
});
