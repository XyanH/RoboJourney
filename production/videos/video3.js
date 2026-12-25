/*
 * Video 3: Understand. "The Mathematics Behind Robot Motion" (Undergraduate / professional)
 * Source of truth for narration, on-screen actions and timing. Follows BLUEPRINT section 6.
 * Plain, professional language. Notation: ⁰T₁, ¹T₂, ⁰T₂ for transforms, Rot and Trans for the
 * elementary transforms, θ₁ and θ₂ for joint angles, L₁ = 8 cm and L₂ = 6 cm for link lengths.
 */
(function () {
  'use strict';

  var D = Math.PI / 180;

  window.VIDEO_SPEC = {
    number: 3,
    header: 'Video 3 · Understand · Undergraduate',
    title: 'The Mathematics Behind Robot Motion',
    audience: "Undergraduate and professional audiences",
    outcome: "Students should be able to formulate forward kinematics using homogeneous transformation matrices and determine the end effector position and orientation.",
    keyTerms: [
      ['Reference frame', 'A coordinate system attached to a body, such as the base, the elbow or the end effector.'],
      ['Rotation matrix R', 'The 2 × 2 block that turns a frame by an angle.'],
      ['Translation p', 'The column that shifts a frame along X and Y.'],
      ['Homogeneous transformation', 'A 3 × 3 matrix that holds rotation and translation together.'],
      ['Matrix composition', 'Multiplying transforms along the chain: ⁰T₂ = ⁰T₁ × ¹T₂.'],
      ['Orientation', 'The direction the end effector faces, read from the rotation block.'],
    ],
    references: [
      'CSC4702/CCS4702 group project brief, section C (Video 3 audience and deliverables).',
      'RoboJourney blueprint, section 6 (Video 3 outline, matrix composition, worked example, Challenge #3).',
      'Spong, M. W., Hutchinson, S. and Vidyasagar, M. (2006) Robot Modeling and Control. Wiley. Background on homogeneous transforms and forward kinematics. Check the chapter and edition before the script is published.',
    ],
    scenes: [
      {
        id: 'intro',
        title: 'Introduction',
        items: [
          {
            id: 'i1',
            say: 'This video gives forward kinematics a systematic form, using homogeneous transformation matrices.',
          },
          {
            id: 'i2',
            say: 'A single matrix can hold a position and an orientation together. That makes it straightforward to chain many joints.',
          },
        ],
        overlays: [
          {
            html:
              '<div class="card"><h3>Forward kinematics, in matrix form</h3>' +
              'Position and orientation in one 3 × 3 object.</div>',
            x: 1080, y: 300, w: 780, from: 'i1',
          },
        ],
        draw: function (c) {
          c.kiro({ ox: 520, oy: 780, scale: 40, theta1: 30, theta2: 60, graph: { ticks: 'positive', bounds: { minX: -2, maxX: 12, minY: -2, maxY: 12 } } });
        },
      },
      {
        id: 'frames',
        title: 'Reference frames',
        items: [
          {
            id: 'f1',
            say: 'A reference frame is a coordinate system attached to a body. Each link of the robot carries its own frame.',
          },
          {
            id: 'f2',
            say: 'Frame zero is the base frame. It is fixed to the ground and never moves.',
          },
          {
            id: 'f3',
            say: 'Frame one sits at the elbow and turns with link 1. Frame two sits at the end effector, and its angle is theta one plus theta two.',
          },
          {
            id: 'f5',
            say: 'On the picture, the red arrow is the X axis of each frame, and the teal arrow is its Y axis.',
          },
          {
            id: 'f4',
            say: 'Describing motion as transforms between these frames keeps the bookkeeping clear as the number of links grows.',
          },
        ],
        overlays: [
          {
            html: '<div class="card"><h3>Frame 0</h3>Base. Fixed to the ground.</div>',
            x: 1080, y: 170, w: 780, from: 'f2', to: 'f2',
          },
          {
            html:
              '<div class="card"><h3>Frame 1 and frame 2</h3>' +
              'Frame 1: elbow, angle θ₁.<br>Frame 2: end effector, angle θ₁ + θ₂.</div>',
            x: 1080, y: 170, w: 780, from: 'f3', to: 'f4',
          },
          {
            html: '<div class="card"><h3>Reference frames</h3>Each link carries its own frame.</div>',
            x: 1080, y: 170, w: 780, from: 'f1', to: 'f1',
          },
        ],
        draw: function (c) {
          c.kiro({ ox: 520, oy: 780, scale: 40, theta1: 30, theta2: 60, frames: true, frameLabelSides: [[1, 1], [1, -1], [1, 1]], graph: { ticks: 'positive', bounds: { minX: -2, maxX: 12, minY: -2, maxY: 12 } } });
        },
      },
      {
        id: 'homogeneous',
        title: 'Homogeneous transformation matrices',
        items: [
          {
            id: 'h1',
            say: 'A homogeneous transformation matrix combines a rotation and a translation in one 3 by 3 array.',
          },
          {
            id: 'h2',
            say: 'The top left two by two block is the rotation. It turns the frame through the angle theta.',
          },
          {
            id: 'h3',
            say: 'The right-hand column is the translation. It shifts the frame along X and Y.',
          },
          {
            id: 'h4',
            say: 'The bottom row, zero, zero, one, is fixed. It makes the matrix square, so transforms can be multiplied in sequence.',
          },
          {
            id: 'h5',
            say: 'Matrix multiplication does not commute, so the order of the links matters. Multiplying them in the wrong order gives a different hand position.',
          },
        ],
        overlays: [
          {
            tex: 'T = \\begin{bmatrix} R & p \\\\ 0 & 1 \\end{bmatrix}',
            x: 1000, y: 170, w: 860, from: 'h1', cls: 'eq',
          },
          {
            tex: 'R = \\begin{bmatrix} \\cos\\theta & -\\sin\\theta \\\\ \\sin\\theta & \\cos\\theta \\end{bmatrix}',
            x: 1000, y: 380, w: 860, from: 'h2', cls: 'eq',
          },
          {
            tex: 'p = \\begin{bmatrix} x \\\\ y \\end{bmatrix}',
            x: 1000, y: 600, w: 860, from: 'h3', cls: 'eq',
          },
        ],
        draw: function (c) {
          c.kiro({ ox: 480, oy: 780, scale: 38, theta1: 30, theta2: 60, frames: true, frameLabelSides: [[1, 1], [1, -1], [1, 1]], graph: { ticks: 'positive', bounds: { minX: -2, maxX: 11, minY: -2, maxY: 12 } } });
        },
      },
      {
        id: 'composition',
        title: 'Matrix composition and forward kinematics',
        items: [
          {
            id: 'c1',
            say: 'To describe the arm, we write one transform for each link. The first transform takes the base frame to frame one at the elbow.',
          },
          {
            id: 'c2',
            say: 'It is a rotation by theta one, followed by a translation of L one along the first link.',
          },
          {
            id: 'c2b',
            say: 'Rot turns the frame. Trans moves it along its own X axis. Both are 3 by 3 matrices, so they can be multiplied.',
          },
          {
            id: 'c3',
            say: 'The second transform takes frame one to frame two. It is a rotation by theta two, followed by a translation of L two.',
          },
          {
            id: 'c3b',
            say: 'Rotations add. Frame two sits at theta one plus theta two, because the second transform is applied in frame one, which has already turned.',
          },
          {
            id: 'c4',
            say: 'Multiplying the two transforms gives the transform from the base to the end effector.',
          },
          {
            id: 'c4b',
            say: 'Each extra joint adds one more factor to the product. A robot with six joints has six factors in its chain.',
          },
          {
            id: 'c5',
            say: 'Its translation column is the hand position, and its top left block is the rotation, through theta one plus theta two.',
          },
        ],
        overlays: [
          {
            tex: '{}^{0}T_{1} = \\mathrm{Rot}(\\theta_1)\\,\\mathrm{Trans}(L_1, 0)',
            x: 840, y: 170, w: 1040, from: 'c1', cls: 'eq',
          },
          {
            tex: '{}^{1}T_{2} = \\mathrm{Rot}(\\theta_2)\\,\\mathrm{Trans}(L_2, 0)',
            x: 840, y: 350, w: 1040, from: 'c3', cls: 'eq',
          },
          {
            tex: '{}^{0}T_{2} = {}^{0}T_{1} \\times {}^{1}T_{2}',
            x: 840, y: 530, w: 1040, from: 'c4', cls: 'eq',
          },
          {
            tex:
              '{}^{0}T_{2} = \\begin{bmatrix} \\cos(\\theta_1+\\theta_2) & -\\sin(\\theta_1+\\theta_2) & L_1\\cos\\theta_1 + L_2\\cos(\\theta_1+\\theta_2) \\\\ ' +
              '\\sin(\\theta_1+\\theta_2) & \\cos(\\theta_1+\\theta_2) & L_1\\sin\\theta_1 + L_2\\sin(\\theta_1+\\theta_2) \\\\ 0 & 0 & 1 \\end{bmatrix}',
            x: 840, y: 700, w: 1040, from: 'c5', cls: 'eq-s',
          },
        ],
        draw: function (c) {
          c.kiro({ ox: 380, oy: 780, scale: 36, theta1: 30, theta2: 60, frames: true, frameLabelSides: [[1, 1], [1, -1], [1, 1]], graph: { ticks: 'positive', bounds: { minX: -2, maxX: 9, minY: -2, maxY: 12 } } });
        },
      },
      {
        id: 'worked',
        title: 'Standard worked example',
        items: [
          {
            id: 'w1',
            say: 'Now the standard worked example. Link 1 is 8 centimetres, link 2 is 6 centimetres, theta one is 30 degrees, and theta two is 60 degrees.',
          },
          {
            id: 'w2',
            say: 'The first transform has cosine 30 of about 0.866 and sine 30 of 0.5. Its translation is 6.928 along X and 4 along Y.',
          },
          {
            id: 'w3',
            say: 'The second transform uses theta two of 60 degrees. Its translation, in frame one, is 3 along X and 5.196 along Y.',
          },
          {
            id: 'w4',
            say: 'Multiplying the two gives the final matrix. Its top row is 0, minus 1, 6.928. The middle row is 1, 0, 10. The bottom row is 0, 0, 1.',
          },
          {
            id: 'w5',
            say: 'The translation gives a position of 6.93 centimetres across and 10.00 centimetres up. This matches the trigonometric result from Video 2. The rotation block gives an orientation of 90 degrees.',
          },
        ],
        overlays: [
          {
            html: '<div class="card"><h3>Standard worked example</h3>L₁ = 8 cm, L₂ = 6 cm, θ₁ = 30°, θ₂ = 60°</div>',
            x: 820, y: 150, w: 1040, from: 'w1', to: 'w5',
          },
          {
            tex: '{}^{0}T_{1} = \\begin{bmatrix} 0.866 & -0.5 & 6.928 \\\\ 0.5 & 0.866 & 4 \\\\ 0 & 0 & 1 \\end{bmatrix}',
            x: 820, y: 330, w: 1040, from: 'w2', cls: 'eq-s',
          },
          {
            tex: '{}^{1}T_{2} = \\begin{bmatrix} 0.5 & -0.866 & 3 \\\\ 0.866 & 0.5 & 5.196 \\\\ 0 & 0 & 1 \\end{bmatrix}',
            x: 820, y: 505, w: 1040, from: 'w3', cls: 'eq-s',
          },
          {
            tex: '{}^{0}T_{2} = \\begin{bmatrix} 0 & -1 & 6.928 \\\\ 1 & 0 & 10 \\\\ 0 & 0 & 1 \\end{bmatrix}',
            x: 820, y: 700, w: 1040, from: 'w4', cls: 'eq-s',
          },
          {
            html:
              '<div class="card" style="text-align:center"><span class="green">Position (6.93, 10.00) cm</span>' +
              ' · Orientation 90°</div>',
            x: 100, y: 160, w: 640, from: 'w5',
          },
        ],
        draw: function (c, t, T) {
          var K = c.K;
          var ee = K.kinematicPoints(30, 60).ee;
          var ox = 380;
          var oy = 780;
          var s = 36;
          c.kiro({ ox: ox, oy: oy, scale: s, theta1: 30, theta2: 60, frames: true, angles: true, frameLabelSides: [[1, 1], [1, -1], [1, 1]], graph: { ticks: 'positive', bounds: { minX: -2, maxX: 8, minY: -2, maxY: 12 } } });
          if (T.started('w5')) {
            c.line([[ox + ee.x * s, oy - ee.y * s], [ox + ee.x * s, oy]], { color: K.COLORS.endEffector, width: 4, dash: [10, 9], kind: 'guide', name: 'drop to x axis' });
            c.line([[ox + ee.x * s, oy - ee.y * s], [ox, oy - ee.y * s]], { color: K.COLORS.endEffector, width: 4, dash: [10, 9], kind: 'guide', name: 'drop to y axis' });
          }
        },
      },
      {
        id: 'challenge',
        title: "Kiro's Challenge #3",
        items: [
          {
            id: 'q1',
            say: "Kiro's challenge. Given the transformation matrix shown, what are the end effector position and orientation?",
          },
          {
            id: 'q2',
            say: 'A: position 8, 6, orientation 0 degrees. B: position 6, 8, orientation 90 degrees. C: position 8, 6, orientation 90 degrees.',
          },
          { id: 'pause', hold: 5, say: 'Pause now if you need more time.' },
          {
            id: 'obs',
            say: 'Let us check. Theta one is 0 and theta two is 90 degrees. Link 1 lies along X, and link 2 points up, so the hand is at 8, 6.',
          },
          {
            id: 'exp',
            say: 'The answer is C. The last column holds the translation, 8 and 6. The upper left two by two block is a rotation of 90 degrees.',
          },
          {
            id: 'app',
            say: 'In practice, a robot controller evaluates these products many times per second, to find the hand and plan its motion.',
          },
          {
            id: 'sum',
            say: 'To summarise: one matrix gives both position and orientation. Multiplying matrices chains the links together. The same method extends to three dimensions.',
          },
        ],
        overlays: [
          {
            html: '<div class="card"><h3>Kiro\'s Challenge #3</h3>Given the transformation matrix:</div>',
            x: 1160, y: 150, w: 700, from: 'q1', to: 'obs',
          },
          {
            tex: '{}^{0}T_{2} = \\begin{bmatrix} 0 & -1 & 8 \\\\ 1 & 0 & 6 \\\\ 0 & 0 & 1 \\end{bmatrix}',
            x: 1160, y: 380, w: 700, from: 'q1', to: 'obs', cls: 'eq-s',
          },
          {
            html:
              '<div class="card"><div class="opt" style="font-size:30px">A. Position (8, 6), orientation 0°</div>' +
              '<div class="opt" style="font-size:30px">B. Position (6, 8), orientation 90°</div>' +
              '<div class="opt" style="font-size:30px">C. Position (8, 6), orientation 90°</div></div>',
            x: 1160, y: 548, w: 700, from: 'q2', to: 'obs',
          },
          {
            html: '<div class="card" style="border-color:#C9D6F5;font-size:30px"><span class="purple">Pause now if you need more time.</span></div>',
            x: 30, y: 300, w: 300, from: 'pause', to: 'obs',
          },
          {
            html: '<div class="card" style="border-color:#B9E3C6"><h3 style="color:#15803D">Answer: C</h3>Position (8, 6) cm, orientation 90°.</div>',
            x: 1200, y: 150, w: 640, from: 'exp', to: 'exp',
          },
          {
            html: '<div class="card"><h3>Application</h3>Controllers evaluate these products<br>many times per second.</div>',
            x: 1200, y: 150, w: 640, from: 'app', to: 'app',
          },
          {
            html:
              '<div class="card"><h3>Summary</h3>One matrix holds position and orientation.<br>' +
              'Matrix products chain the links.<br>The method extends to 3D.</div>',
            x: 1200, y: 150, w: 640, from: 'sum',
          },
        ],
        draw: function (c, t, T) {
          var th2 = 90 * c.ease(T.started('obs') ? T.p('obs') : 0);
          c.kiro({
            ox: 420,
            oy: 780,
            scale: 36,
            theta1: 0,
            theta2: th2,
            frames: true,
            graph: { ticks: 'positive', bounds: { minX: -2, maxX: 17, minY: -2, maxY: 15 } },
          });
          c.countdown(180, 640, 56, 'pause');
        },
      },
    ],
  };
})();
