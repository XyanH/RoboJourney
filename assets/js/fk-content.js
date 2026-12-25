/*
 * RoboJourney site content: mini challenges, Kiro's lines and the self-check.
 *
 * Pure data and maths with no DOM access, so Node can load it in site-tests/.
 * The robot model (link lengths, forward kinematics, drawing) comes from kiro.js.
 * Load order in the browser: kiro.js, then this file.
 */
(function (root, factory) {
  var K = root.Kiro || (typeof require === 'function' ? require('./kiro.js') : null);
  var api = factory(K);
  root.RJContent = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis, function (K) {
  'use strict';
  if (!K) throw new Error('kiro.js must load before fk-content.js');

  var CONFIG = {
    // The one place for placeholder links. Replace each TODO with the unlisted
    // YouTube link once the owner uploads the final MP4s. Pages read these at load.
    youtube: {
      1: 'https://youtu.be/TODO-VIDEO-1',
      2: 'https://youtu.be/TODO-VIDEO-2',
      3: 'https://youtu.be/TODO-VIDEO-3'
    }
  };

  var DEG = K.DEG;

  function fmt(v) {
    var s = (Math.round(v * 100) / 100).toFixed(2);
    return s === '-0.00' ? '0.00' : s;
  }
  function pt(p) { return '(' + fmt(p.x) + ', ' + fmt(p.y) + ') cm'; }
  function fk(t1, t2) { return K.fkTrig(t1, t2); }
  function cos(d) { return Math.cos(d * DEG); }
  function sin(d) { return Math.sin(d * DEG); }
  function close(a, b) { return Math.abs(a - b) < 0.01; }
  function samePoint(p, q) { return close(p.x, q.x) && close(p.y, q.y); }
  function angleClose(a, b) {
    var d = Math.abs(K.normDeg(a - b));
    return Math.min(d, 360 - d) < 0.01;
  }
  function matrixClose(A, B) {
    for (var i = 0; i < 3; i++) {
      for (var j = 0; j < 3; j++) {
        if (!close(A[i][j], B[i][j])) return false;
      }
    }
    return true;
  }
  function posOf(T) { return { x: T[0][2], y: T[1][2] }; }
  function addMatrices(A, B) {
    return A.map(function (row, i) {
      return row.map(function (v, j) { return v + B[i][j]; });
    });
  }

  // Blueprint matrix for Challenge #3, as printed in the blueprint.
  var BLUEPRINT_MATRIX = [[0, -1, 8], [1, 0, 6], [0, 0, 1]];

  // Values reused by the challenge text. Everything is computed from kiro.js.
  var STD = K.fkMatrices(30, 60);
  var STD_HAND = posOf(STD.T02);                       // (6.93, 10.00)
  var BA_HAND = posOf(K.mul(STD.T12, STD.T01));        // wrong multiplication order
  var SUM_HAND = posOf(addMatrices(STD.T01, STD.T12)); // wrong: adding matrices
  var ONLY_12 = posOf(STD.T12);                        // wrong: elbow frame only
  var X_COS_SUM = K.L1 * cos(30) + K.L2 * cos(60);     // wrong: θ2 used as link 2 angle
  var X_SIN_SWAP = K.L1 * sin(30);                     // wrong: sine for cosine

  var CHALLENGES = [
    // ---------- Level 1: Discover ----------
    {
      id: 'L1-1',
      level: 1,
      source: 'blueprint',
      question: 'Kiro wants to move only its forearm (link 2) and keep its upper arm (link 1) still. Which joint should it turn?',
      start: { theta1: 30, theta2: 0 },
      demo: { theta1: 30, theta2: 60 },
      options: [
        { key: 'A', text: 'The shoulder joint', why: 'The shoulder is at the base. Turning it swings link 1, and link 2 hangs off link 1, so the whole arm moves.' },
        { key: 'B', text: 'The elbow joint', correct: true },
        { key: 'C', text: 'Both joints', why: 'Turning the shoulder moves link 1 too, so the upper arm would not stay still.' }
      ],
      explain: "Rotating the elbow changes the forearm's orientation while the upper arm stays where it is.",
      observe: 'The shoulder stays at 30°. Only the forearm swings, because the elbow is the only joint that turns it.',
      verify: function () {
        var a = fk(30, 0), b = fk(30, 60);
        return samePoint(a.elbow, b.elbow) &&
          !samePoint(a, b) &&
          !samePoint(fk(0, 0).elbow, fk(30, 0).elbow);
      }
    },
    {
      id: 'L1-2',
      level: 1,
      source: 'new',
      question: "Kiro's arm is stretched straight out to the right (θ₁ = 0°, θ₂ = 0°). Kiro turns only its shoulder 90° anticlockwise. Which way does its hand point now?",
      start: { theta1: 0, theta2: 0 },
      demo: { theta1: 90, theta2: 0 },
      options: [
        { key: 'A', text: 'Up', correct: true },
        { key: 'B', text: 'Down', why: 'Down is a 90° clockwise turn. Kiro counts positive angles anticlockwise, so the shoulder turn goes the other way.' },
        { key: 'C', text: 'Left', why: 'Left needs a 180° turn. Kiro turned its shoulder by only 90°.' },
        { key: 'D', text: 'Right', why: 'Right is where the hand started. The shoulder turn moved it.' }
      ],
      explain: 'Anticlockwise is positive. A 90° anticlockwise turn from the X axis points up, and the hand ends at ' + pt(fk(90, 0)) + '.',
      observe: 'The shoulder turns 90° anticlockwise. The forearm turns with it, so the hand swings up.',
      verify: function () {
        var h = fk(90, 0), s = fk(0, 0);
        return close(h.x, 0) && close(h.y, 14) && close(s.x, 14) && close(s.y, 0);
      }
    },
    {
      id: 'L1-3',
      level: 1,
      source: 'new',
      question: "Kiro's elbow is bent 45° (θ₂ = 45°) and its shoulder is at 0°. Kiro turns the shoulder by 45° and does not touch the elbow. Which parts move?",
      start: { theta1: 0, theta2: 45 },
      demo: { theta1: 45, theta2: 45 },
      options: [
        { key: 'A', text: 'Only the hand (end effector)', why: 'The elbow sits at the end of link 1. Turning link 1 carries the elbow, and the forearm and hand with it.' },
        { key: 'B', text: 'Only the forearm (link 2)', why: 'The shoulder turns link 1 itself, so the upper arm moves too.' },
        { key: 'C', text: 'The upper arm, forearm and hand all move', correct: true },
        { key: 'D', text: 'Nothing moves; the bend locks the arm', why: 'A turning joint moves every part beyond it. A bent elbow does not lock anything.' }
      ],
      explain: 'The elbow angle is measured from link 1, not from the X axis. When the shoulder turns link 1, link 2 turns with it, and the 45° bend stays the same. The hand moves from ' + pt(fk(0, 45)) + ' to ' + pt(fk(45, 45)) + '.',
      observe: 'The shoulder turns 45°. The elbow and hand swing with it, and the bend stays at 45°.',
      verify: function () {
        var a = fk(0, 45), b = fk(45, 45);
        return !samePoint(a.elbow, b.elbow) &&
          !samePoint(a, b) &&
          angleClose(b.orientation, a.orientation + 45);
      }
    },

    // ---------- Level 2: Calculate ----------
    {
      id: 'L2-1',
      level: 2,
      source: 'blueprint',
      question: "Kiro's link 1 is 8 cm and link 2 is 6 cm. θ₁ = 0° and θ₂ = 90°. What is the end effector position?",
      start: { theta1: 0, theta2: 0 },
      demo: { theta1: 0, theta2: 90 },
      options: [
        { key: 'A', text: '(14, 0) cm', why: 'Adding 8 + 6 along X would need link 2 to point along X too. That needs θ₂ = 0°, but here θ₂ = 90°.' },
        { key: 'B', text: '(8, 6) cm', correct: true },
        { key: 'C', text: '(6, 8) cm', why: 'The lengths are swapped. Link 1 (8 cm) points along X when θ₁ = 0°, so its 8 cm goes into x.' },
        { key: 'D', text: '(0, 14) cm', why: 'A y-value of 14 would need both links to point up. Link 1 points along X here, so it adds nothing to y.' }
      ],
      explain: 'Link 1 extends 8 cm along the X axis. Link 2 is then turned 90°, so it extends 6 cm along the Y axis. The hand is at (8, 6) cm.',
      observe: 'Link 1 lies along X. Link 2 turns 90° and points up, so the hand lands at (8, 6) cm.',
      verify: function () {
        return samePoint(fk(0, 90), { x: 8, y: 6 });
      }
    },
    {
      id: 'L2-2',
      level: 2,
      source: 'new',
      question: 'Kiro is in the standard pose (θ₁ = 30°, θ₂ = 60°). What is the x-coordinate of the hand?',
      start: { theta1: 0, theta2: 0 },
      demo: { theta1: 30, theta2: 60 },
      options: [
        { key: 'A', text: fmt(X_COS_SUM) + ' cm', why: fmt(X_COS_SUM) + ' = 8 cos 30° + 6 cos 60°. This treats θ₂ as the angle of link 2. Link 2 is measured from link 1, so its real angle is θ₁ + θ₂ = 90°, and cos 90° = 0.' },
        { key: 'B', text: fmt(STD_HAND.x) + ' cm', correct: true },
        { key: 'C', text: fmt(X_SIN_SWAP) + ' cm', why: fmt(X_SIN_SWAP) + ' = 8 sin 30°. Sine and cosine are swapped for link 1, and link 2 adds nothing because cos 90° = 0.' },
        { key: 'D', text: fmt(STD_HAND.y) + ' cm', why: fmt(STD_HAND.y) + ' is the y-coordinate. The x-value uses cosine and the y-value uses sine.' }
      ],
      explain: 'x = 8 cos 30° + 6 cos 90° = ' + fmt(8 * cos(30)) + ' + 0 = ' + fmt(STD_HAND.x) + ' cm. Link 2 uses θ₁ + θ₂ = 90°, so it adds nothing to x.',
      observe: 'The arm moves to the standard pose. The hand lands at (6.93, 10.00) cm.',
      verify: function () {
        return close(fk(30, 60).x, K.L1 * cos(30) + K.L2 * cos(90)) &&
          !close(X_COS_SUM, STD_HAND.x) &&
          !close(X_SIN_SWAP, STD_HAND.x);
      }
    },
    {
      id: 'L2-3',
      level: 2,
      source: 'new',
      question: 'θ₁ = 90° and θ₂ = −90°. Link 2 turns clockwise by 90° relative to link 1. Where is the hand?',
      start: { theta1: 90, theta2: 0 },
      demo: { theta1: 90, theta2: -90 },
      options: [
        { key: 'A', text: '(6, 8) cm', correct: true },
        { key: 'B', text: '(−6, 8) cm', why: '−6 would need link 2 to point left, which needs a total angle of 180°. Here θ₁ + θ₂ = 0°, so link 2 points right.' },
        { key: 'C', text: '(6, −8) cm', why: 'θ₁ = 90° lifts link 1 up, so the elbow is above the base. The y-value must be +8, not −8.' },
        { key: 'D', text: '(8, 6) cm', why: 'This swaps x and y. Link 1 lifts the elbow, so its 8 cm is the y-value.' }
      ],
      explain: 'Link 1 points up and ends at (0, 8) cm. Link 2 points right, because θ₁ + θ₂ = 0°. So the hand is 6 cm further right, at (6, 8) cm.',
      observe: 'Link 1 lifts to point up. Link 2 turns clockwise until it points right, and the hand lands at (6, 8) cm.',
      verify: function () {
        return samePoint(fk(90, -90), { x: 6, y: 8 });
      }
    },

    // ---------- Level 3: Understand ----------
    {
      id: 'L3-1',
      level: 3,
      source: 'blueprint',
      question: "Kiro's end effector has this transformation matrix 0T2 (the hand's frame in the base frame). What are its position and orientation?",
      matrix: BLUEPRINT_MATRIX,
      start: { theta1: 0, theta2: 0 },
      demo: { theta1: 0, theta2: 90 },
      options: [
        { key: 'A', text: 'Position (8, 6), orientation 0°', why: 'Orientation 0° would need the upper-left 2×2 block to be the identity. Here row 1 reads 0, −1 and row 2 reads 1, 0, a 90° rotation.' },
        { key: 'B', text: 'Position (6, 8), orientation 90°', why: 'The position is the last column, and it reads 8 then 6. The two values are not swapped.' },
        { key: 'C', text: 'Position (8, 6), orientation 90°', correct: true }
      ],
      explain: 'The last column holds the position: (8, 6). The upper-left 2×2 block is a 90° rotation, so the orientation is 90°.',
      observe: 'Kiro bends its elbow to reach (8, 6) cm, with the hand pointing up at 90°.',
      verify: function () {
        var h = K.fromMatrix(BLUEPRINT_MATRIX);
        return close(h.x, 8) && close(h.y, 6) && angleClose(h.orientation, 90) &&
          matrixClose(K.fkMatrices(0, 90).T02, BLUEPRINT_MATRIX);
      }
    },
    {
      id: 'L3-2',
      level: 3,
      source: 'new',
      question: "Kiro's shoulder is at θ₁ = 45° and its elbow at θ₂ = −45°. What is the end effector's orientation?",
      start: { theta1: 0, theta2: 0 },
      demo: { theta1: 45, theta2: -45 },
      options: [
        { key: 'A', text: '45°', why: '45° is θ₁ alone. Orientation is the rotation of both joints together, Rot(θ₁ + θ₂).' },
        { key: 'B', text: '0°', correct: true },
        { key: 'C', text: '90°', why: '90° comes from subtracting the wrong way: 45° − (−45°) = 90°. Link 2 adds its angle to θ₁, so the two angles are summed.' },
        { key: 'D', text: '−45°', why: '−45° is θ₂ alone. Link 2 is measured from link 1, so θ₁ is always part of its angle.' }
      ],
      explain: 'The orientation is θ₁ + θ₂ = 45° + (−45°) = 0°. The rotation block of 0T2 is then the identity matrix, so the hand points along the X axis.',
      observe: 'The shoulder turns 45° one way and the elbow 45° back. The hand ends pointing along X.',
      verify: function () {
        var T = K.fkMatrices(45, -45).T02;
        return angleClose(K.fromMatrix(T).orientation, 0) &&
          close(T[0][0], 1) && close(T[1][1], 1);
      }
    },
    {
      id: 'L3-3',
      level: 3,
      source: 'new',
      question: "Which equation gives the end effector's transformation for the two-link arm? (0T1 is the shoulder frame in the base frame. 1T2 is the elbow frame in the shoulder frame.)",
      start: { theta1: 0, theta2: 0 },
      demo: { theta1: 30, theta2: 60 },
      options: [
        { key: 'A', text: '0T2 = 0T1 × 1T2', correct: true },
        { key: 'B', text: '0T2 = 1T2 × 0T1', why: 'Swapping the order applies the elbow transform first. At the standard pose this puts the hand at ' + pt(BA_HAND) + ', not ' + pt(STD_HAND) + '. Matrix multiplication does not commute.' },
        { key: 'C', text: '0T2 = 0T1 + 1T2', why: 'Adding matrices does not chain frames. The sum puts the hand at ' + pt(SUM_HAND) + ', which is not the hand.' },
        { key: 'D', text: '0T2 = 1T2', why: '1T2 measures from the elbow, not from the base. At the standard pose it gives ' + pt(ONLY_12) + '.' }
      ],
      explain: '0T1 places the elbow frame in the base frame. 1T2 places the hand in the elbow frame, so it multiplies on the right. At the standard pose the product gives ' + pt(STD_HAND) + '.',
      observe: 'The arm moves to the standard pose. Both links are placed one after the other, each in the frame of the one before.',
      verify: function () {
        var A = K.mul(STD.T01, STD.T12);
        return samePoint(posOf(A), STD_HAND) &&
          samePoint(K.fromMatrix(A), fk(30, 60)) &&
          !samePoint(BA_HAND, STD_HAND) &&
          !samePoint(SUM_HAND, STD_HAND) &&
          !samePoint(ONLY_12, STD_HAND);
      }
    }
  ];

  function answerOf(c) {
    return c.options.filter(function (o) { return o.correct; })[0].key;
  }

  function checkChallenge(c) {
    var problems = [];
    var correct = c.options.filter(function (o) { return o.correct; });
    if (correct.length !== 1) problems.push('needs exactly one correct option');
    c.options.forEach(function (o) {
      if (!o.correct && !o.why) problems.push('option ' + o.key + ' has no explanation');
    });
    if (!c.verify()) problems.push('computed values do not match the stated answer');
    return problems;
  }

  function selfCheck() {
    var failures = [];
    var perLevel = { 1: 0, 2: 0, 3: 0 };
    CHALLENGES.forEach(function (c) {
      perLevel[c.level]++;
      checkChallenge(c).forEach(function (p) { failures.push(c.id + ': ' + p); });
    });
    [1, 2, 3].forEach(function (l) {
      if (perLevel[l] !== 3) failures.push('level ' + l + ' has ' + perLevel[l] + ' challenges, expected 3');
    });
    return { ok: failures.length === 0, total: CHALLENGES.length, failures: failures };
  }

  // Kiro's scripted lines. No AI and no network: every line is written here.
  var KIRO = {
    home: {
      greet: "Hi, I'm Kiro. I'm a robot arm with a base, two links and a hand. Watch the videos, then try my simulator.",
      hints: ['Start with the Videos page. Each level uses the same arm and the same example.', 'The simulator on the Simulator page has all three levels in one place.'],
      right: [],
      wrong: []
    },
    sim: {
      greet: "Drag my joints. I'll tell you where my hand is as you go.",
      hints: ['Try the standard example first. Then move only the elbow and see which part of me moves.', 'Set the Level switch to 2 to see the sine and cosine equations for my hand.'],
      right: [],
      wrong: []
    },
    1: {
      greet: "Hi, I'm Kiro. Think of my arm as a human arm: a shoulder, an upper arm, an elbow, a forearm and a hand. Which joint moves my hand?",
      hints: ['The shoulder sits at the base. Turning it moves everything after it.', 'The elbow sits at the end of my upper arm. Turning it only moves the forearm and hand.'],
      right: ['Yes, that is the one!', 'Correct. Good thinking.', 'That is it. Watch my arm agree with you.'],
      wrong: ['Not quite. Watch what my arm does.', 'Close. Watch me move and check again.', "Let's test that together. Look at my arm."]
    },
    2: {
      greet: "Hi, I'm Kiro. My links are 8 cm and 6 cm. Can you work out where my hand is with sine and cosine?",
      hints: ['Link 1 gives x = 8 cos θ₁ and y = 8 sin θ₁.', 'Link 2 is measured from link 1, so its total angle is θ₁ + θ₂.'],
      right: ['Yes, the trigonometry checks out!', 'Correct. Those are my numbers too.', 'That is right. Keep the angles straight.'],
      wrong: ['Not quite. Let me show you the angles.', 'Close. Check which angle each link uses.', "Let's compare the numbers. Watch my arm."]
    },
    3: {
      greet: "Hi, I'm Kiro. I describe each joint as a frame and multiply the matrices. Let's see whether your answer holds.",
      hints: ['The last column of a transformation matrix holds the position.', 'The upper-left 2×2 block holds the rotation. Its angle is the orientation.'],
      right: ['Correct. The matrix agrees.', 'Yes. Frames compose in that order.', 'That is it. You read the matrix well.'],
      wrong: ['Not quite. Look at the matrix again.', 'Close. Watch the frames move.', 'Let me show you the frames.']
    }
  };

  // Short comment on a pose, used when the owner moves the simulator.
  function poseComment(d) {
    var h = fk(d.theta1, d.theta2);
    if (d.theta1 === 0 && d.theta2 === 0) {
      return "I'm at home, with both joints at 0°. My hand is at " + pt(h) + '.';
    }
    if (d.theta1 === 30 && d.theta2 === 60) {
      return "That's the standard example! My hand is at " + pt(h) + '.';
    }
    if (d.theta2 === 0) {
      return 'My arm is straight. My hand is at ' + pt(h) + '.';
    }
    return 'Shoulder ' + d.theta1 + '°, elbow ' + d.theta2 + '°. My hand is at ' + pt(h) + '.';
  }

  return {
    CONFIG: CONFIG,
    BLUEPRINT_MATRIX: BLUEPRINT_MATRIX,
    CHALLENGES: CHALLENGES,
    KIRO: KIRO,
    fmt: fmt,
    pt: pt,
    fk: fk,
    answerOf: answerOf,
    poseComment: poseComment,
    selfCheck: selfCheck
  };
});
