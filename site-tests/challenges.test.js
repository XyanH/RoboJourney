'use strict';
// Checks each mini challenge's stated correct answer against kiro.js.
// The expected results below are written out by hand from the robot model, not
// read back from fk-content.js, so a wrong answer key in the content fails here.
// Run with: node --test site-tests/challenges.test.js   (from the repo root)

const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../assets/js/kiro.js');
const C = require('../assets/js/fk-content.js');

const near = (a, b, tol = 0.01) => Math.abs(a - b) < tol;
const at = (p, x, y) => near(p.x, x) && near(p.y, y);

// Each entry: challenge id, the key the page marks correct, and an independent check.
const EXPECT = {
  // Level 1
  'L1-1': { key: 'B', check: () => {
    // Shoulder held at 30°: elbow stays put, the hand moves.
    const a = K.fkTrig(30, 0), b = K.fkTrig(30, 60);
    return near(a.elbow.x, b.elbow.x) && near(a.elbow.y, b.elbow.y) && !at(a, b.x, b.y);
  } },
  'L1-2': { key: 'A', check: () => {
    // Shoulder at 90° anticlockwise, link 2 at 0° relative: hand at (0, 14), pointing up.
    const h = K.fkTrig(90, 0);
    return at(h, 0, 14) && near(h.orientation, 90);
  } },
  'L1-3': { key: 'C', check: () => {
    // Shoulder turns link 1; elbow and hand both move; elbow bend stays 45°.
    const a = K.fkTrig(0, 45), b = K.fkTrig(45, 45);
    return !at(a.elbow, b.elbow.x, b.elbow.y) && !at(a, b.x, b.y) && near(b.orientation - a.orientation, 45);
  } },

  // Level 2
  'L2-1': { key: 'B', check: () => {
    // Link 1 along X (8 cm), link 2 turned 90° (6 cm up): (8, 6).
    const h = K.fkTrig(0, 90);
    return at(h, 8, 6);
  } },
  'L2-2': { key: 'B', check: () => {
    // Standard pose x = 8cos30 + 6cos90 = 6.93; the other values must not match.
    const h = K.fkTrig(30, 60);
    const wrongCosSum = 8 * Math.cos(30 * K.DEG) + 6 * Math.cos(60 * K.DEG);
    const wrongSin = 8 * Math.sin(30 * K.DEG);
    return near(h.x, 6.93) && near(h.y, 10.00) && !near(wrongCosSum, h.x) && !near(wrongSin, h.x);
  } },
  'L2-3': { key: 'A', check: () => {
    // Link 1 up (0, 8); link 2 at θ1+θ2 = 0°, so 6 cm right: (6, 8).
    const h = K.fkTrig(90, -90);
    return at(h, 6, 8);
  } },

  // Level 3
  'L3-1': { key: 'C', check: () => {
    // Blueprint matrix: last column gives the position, rotation block gives 90°.
    const T = [[0, -1, 8], [1, 0, 6], [0, 0, 1]];
    const h = K.fromMatrix(T);
    return at(h, 8, 6) && near(h.orientation, 90);
  } },
  'L3-2': { key: 'B', check: () => {
    // θ1 + θ2 = 0°: rotation block is the identity, orientation 0°.
    const T = K.fkMatrices(45, -45).T02;
    return near(K.fromMatrix(T).orientation, 0) && near(T[0][0], 1) && near(T[1][1], 1);
  } },
  'L3-3': { key: 'A', check: () => {
    // Composition 0T2 = 0T1 × 1T2 gives the hand; the other orders do not.
    const m = K.fkMatrices(30, 60);
    const good = K.mul(m.T01, m.T12);
    const reversed = K.mul(m.T12, m.T01);
    const sum = m.T01.map((row, i) => row.map((v, j) => v + m.T12[i][j]));
    return at(K.fromMatrix(good), 6.93, 10.00) &&
      !at(K.fromMatrix(reversed), 6.93, 10.00) &&
      !at(K.fromMatrix(sum), 6.93, 10.00) &&
      !at(K.fromMatrix(m.T12), 6.93, 10.00);
  } }
};

const content = C.CHALLENGES;

test('there are exactly nine challenges, three per level', () => {
  assert.equal(content.length, 9);
  [1, 2, 3].forEach((l) => assert.equal(content.filter((c) => c.level === l).length, 3));
});

test('the blueprint challenges are present with their blueprint answers', () => {
  const byId = Object.fromEntries(content.map((c) => [c.id, c]));
  const pick = (id) => byId[id].options.find((o) => o.correct).key;
  assert.equal(pick('L1-1'), 'B'); // Challenge #1: elbow
  assert.equal(pick('L2-1'), 'B'); // Challenge #2: (8, 6)
  assert.equal(pick('L3-1'), 'C'); // Challenge #3: (8, 6), 90°
  assert.equal(content.filter((c) => c.source === 'blueprint').length, 3);
});

for (const c of content) {
  test(`${c.id}: stated correct answer matches kiro.js`, () => {
    const spec = EXPECT[c.id];
    assert.ok(spec, `no expectation written for ${c.id}`);
    const correct = c.options.filter((o) => o.correct);
    assert.equal(correct.length, 1, 'exactly one option must be marked correct');
    assert.equal(correct[0].key, spec.key, 'correct option key');
    assert.ok(spec.check(), 'kiro.js does not confirm the stated answer');
  });

  test(`${c.id}: every wrong option has an explanation`, () => {
    c.options.filter((o) => !o.correct).forEach((o) => {
      assert.ok(o.why && o.why.length > 10, `option ${o.key} needs a 'why' explanation`);
    });
  });

  test(`${c.id}: start and demo poses are valid joint angles`, () => {
    [c.start, c.demo].forEach((p) => {
      assert.ok(p.theta1 >= -180 && p.theta1 <= 180);
      assert.ok(p.theta2 >= -180 && p.theta2 <= 180);
    });
  });
}

test('the standard example matches the blueprint (6.93, 10.00) and 90°', () => {
  const h = K.fkTrig(30, 60);
  assert.ok(near(h.x, 6.93) && near(h.y, 10.00));
  assert.ok(near(h.orientation, 90));
  assert.deepEqual(K.fkMatrices(30, 60).T02.map((r) => r.map((v) => Number(v.toFixed(2)))), [[0, -1, 6.93], [1, 0, 10], [0, 0, 1]]);
});

test('fk-content self-check passes', () => {
  const r = C.selfCheck();
  assert.equal(r.ok, true, r.failures.join('; '));
});
