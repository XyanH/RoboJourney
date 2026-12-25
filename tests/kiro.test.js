'use strict';
// Checks the shared robot model against the blueprint. Run with: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const Kiro = require('../assets/js/kiro.js');

const close = (actual, expected, digits = 2) =>
  assert.equal(Kiro.round(actual, digits), Kiro.round(expected, digits));

test('standard worked example: theta1=30, theta2=60 gives (6.93, 10.00) at 90 degrees', () => {
  const p = Kiro.fkTrig(30, 60);
  close(p.x, 6.93);
  close(p.y, 10.0);
  assert.equal(p.orientation, 90);
});

test('worked example matrix equals [[0,-1,6.928],[1,0,10],[0,0,1]] to 3 decimals', () => {
  const { T02 } = Kiro.fkMatrices(30, 60);
  const expected = [[0, -1, 6.928], [1, 0, 10], [0, 0, 1]];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      assert.ok(Math.abs(T02[i][j] - expected[i][j]) < 0.0005, `T02[${i}][${j}] = ${T02[i][j]}`);
    }
  }
});

test('trig and matrix forward kinematics agree on a grid of angles', () => {
  for (let t1 = -180; t1 <= 180; t1 += 15) {
    for (let t2 = -180; t2 <= 180; t2 += 15) {
      const a = Kiro.fkTrig(t1, t2);
      const b = Kiro.fromMatrix(Kiro.fkMatrices(t1, t2).T02);
      assert.ok(Math.abs(a.x - b.x) < 1e-9, `x mismatch at ${t1},${t2}`);
      assert.ok(Math.abs(a.y - b.y) < 1e-9, `y mismatch at ${t1},${t2}`);
      const diff = Math.abs(((a.orientation - b.orientation + 540) % 360) - 180);
      assert.ok(diff < 1e-9, `orientation mismatch at ${t1},${t2}`);
    }
  }
});

test('Challenge #2: theta1=0, theta2=90 gives (8, 6)', () => {
  const p = Kiro.fkTrig(0, 90);
  close(p.x, 8);
  close(p.y, 6);
});

test('Challenge #3: matrix [[0,-1,8],[1,0,6],[0,0,1]] decodes to (8,6) at 90 degrees', () => {
  const T = [[0, -1, 8], [1, 0, 6], [0, 0, 1]];
  const p = Kiro.fromMatrix(T);
  close(p.x, 8);
  close(p.y, 6);
  assert.equal(p.orientation, 90);
});

test('Challenge #3 pose is reached by Kiro at theta1=0, theta2=90', () => {
  const fromMatrix = Kiro.fromMatrix(Kiro.fkMatrices(0, 90).T02);
  close(fromMatrix.x, 8);
  close(fromMatrix.y, 6);
  assert.equal(fromMatrix.orientation, 90);
});

test('Challenge #1 geometry: rotating only theta2 keeps link 1 fixed', () => {
  const a = Kiro.kinematicPoints(30, 0);
  const b = Kiro.kinematicPoints(30, 40);
  close(a.elbow.x, b.elbow.x);
  close(a.elbow.y, b.elbow.y);
  assert.notEqual(Kiro.round(a.ee.x), Kiro.round(b.ee.x));
});

test('link lengths and colours match the blueprint', () => {
  assert.equal(Kiro.L1, 8);
  assert.equal(Kiro.L2, 6);
  assert.equal(Kiro.COLORS.link1, '#2F6FDE');
  assert.equal(Kiro.COLORS.link2, '#F28C28');
  assert.equal(Kiro.COLORS.endEffector, '#2EA44F');
});

test('drawKiro runs on a fake canvas context and returns joint points', () => {
  const calls = [];
  const noop = () => {};
  const ctx = new Proxy({}, {
    get(target, key) {
      if (key in target) return target[key];
      return (...args) => { calls.push(key); return { width: 0 }; };
    },
    set(target, key, value) { target[key] = value; return true; },
  });
  ctx.ellipse = noop;
  const pts = Kiro.drawKiro(ctx, { ox: 400, oy: 700, scale: 40, theta1: 30, theta2: 60, frames: true, angles: true, graph: true, face: { blink: 1, talk: 0.5 } });
  close(pts.ee.x, 6.93);
  close(pts.ee.y, 10.0);
  assert.ok(calls.includes('stroke'));
});
