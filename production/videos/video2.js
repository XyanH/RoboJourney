/*
 * Video 2: Calculate. "Where Is the Robot's Hand?" (High school / pre-university)
 * Source of truth for narration, on-screen actions and timing. Follows BLUEPRINT section 5.
 * Narration lines are spoken by Kiro in first person. Angles are said as words ("theta one").
 */
(function () {
  'use strict';

  var D = Math.PI / 180;

  window.VIDEO_SPEC = {
    number: 2,
    header: 'Video 2 · Calculate · High school',
    title: "Where Is the Robot's Hand?",
    audience: "High school and pre-university students",
    outcome: "Students should be able to calculate the end effector position of a 2-link robotic arm using trigonometry.",
    keyTerms: [
      ['Coordinate system', 'The X axis across and the Y axis up, in centimetres, with the base at (0, 0).'],
      ['Link length', 'How long a link is. Link 1 is 8 cm and link 2 is 6 cm.'],
      ['Joint angle θ₁, θ₂', 'θ₁ is measured from the X axis to link 1. θ₂ is measured from link 1 to link 2.'],
      ['Sine and cosine', 'For a link of length L at angle θ: x = L cos θ and y = L sin θ.'],
      ['Forward kinematics', 'Equations that turn joint angles into a hand position.'],
    ],
    references: [
      'CSC4702/CCS4702 group project brief, section C (Video 2 audience and deliverables).',
      'RoboJourney blueprint, section 5 (Video 2 outline, equations, standard worked example, Challenge #2).',
    ],
    scenes: [
      {
        id: 'mission',
        title: "Kiro's mission",
        items: [
          {
            id: 'm1',
            say: "Hi, I'm Kiro. I'm a robot arm with two links. I know how long each link is, and how far each joint has turned.",
          },
          {
            id: 'm2',
            say: "There is one thing I can't see directly, and that is where my hand is. My angles alone do not tell me that.",
          },
          {
            id: 'm3',
            say: "In this video, I'll calculate my hand position with trigonometry. That is the second step in our story.",
          },
        ],
        overlays: [
          {
            html: '<div class="card title" style="text-align:center;font-size:52px">How does a robot know<br>where its hand is?</div>',
            x: 80, y: 300, w: 760, from: 'm1', to: 'm2',
          },
        ],
        draw: function (c) {
          c.kiro({ ox: 960, oy: 780, scale: 44, theta1: 35, theta2: 30, graph: { ticks: 'positive', bounds: { minX: -2, maxX: 17, minY: -2, maxY: 15 } } });
        },
      },
      {
        id: 'coords',
        title: 'Coordinates, links and angles',
        items: [
          {
            id: 'a1',
            say: 'We measure positions on graph paper. The X axis runs across, the Y axis runs up, and both are in centimetres.',
          },
          {
            id: 'a2',
            say: 'The base sits at the origin, the point zero, zero. Link 1 is 8 centimetres long, and link 2 is 6 centimetres long.',
          },
          {
            id: 'a3',
            say: 'Theta one is the angle from the X axis up to link 1. Theta two is the angle from link 1 to link 2.',
          },
          {
            id: 'a4',
            say: 'Positive angles turn anticlockwise, the way a clock hand runs backwards.',
          },
          {
            id: 'a5',
            say: 'Each joint angle is measured from the part before it. That is why theta two is measured from link 1, not from the X axis.',
          },
        ],
        overlays: [
          {
            html: '<div class="card"><h3>Coordinates</h3>X across, Y up, in cm.<br>Base at (0, 0).</div>',
            x: 1260, y: 170, w: 600, from: 'a1', to: 'a1',
          },
          {
            html: '<div class="card"><h3>Link lengths</h3><span class="blue">Link 1 = 8 cm</span><br><span class="orange">Link 2 = 6 cm</span></div>',
            x: 1260, y: 170, w: 600, from: 'a2', to: 'a2',
          },
          {
            html: '<div class="card"><h3>Angles</h3>θ₁: X axis to link 1<br>θ₂: link 1 to link 2<br><span class="muted">Anticlockwise is positive</span></div>',
            x: 1260, y: 170, w: 600, from: 'a3',
          },
        ],
        draw: function (c, t, T) {
          c.kiro({
            ox: 520,
            oy: 800,
            scale: 40,
            theta1: 30,
            theta2: 40,
            graph: { ticks: 'positive', bounds: { minX: -2, maxX: 17, minY: -2, maxY: 15 } },
            angles: T.started('a3'),
          });
        },
      },
      {
        id: 'single',
        title: 'One link: sine and cosine',
        items: [
          { id: 's1', say: 'Start with one link on its own. It has length L, and it sits at an angle theta from the X axis.' },
          { id: 's2', say: 'Draw a line from the base to the tip. With the X axis, it forms a right-angled triangle.' },
          { id: 's3', say: 'The horizontal side is x. Its length is L times cos theta, using the adjacent side of the triangle.' },
          { id: 's4', say: 'The vertical side is y. Its length is L times sin theta, using the opposite side.' },
          {
            id: 's5',
            say: 'With L equal to 8, and theta equal to 30 degrees, x is 8 times cos 30, which is 6.93 centimetres. And y is 8 times sin 30, which is 4 centimetres.',
          },
        ],
        overlays: [
          { tex: 'x = L\\cos\\theta', x: 1080, y: 300, w: 760, from: 's3', cls: 'eq' },
          { tex: 'y = L\\sin\\theta', x: 1080, y: 440, w: 760, from: 's4', cls: 'eq' },
          { tex: 'x = 8\\cos 30^\\circ = 6.93\\ \\text{cm}', x: 1080, y: 600, w: 760, from: 's5', cls: 'eq' },
          { tex: 'y = 8\\sin 30^\\circ = 4.00\\ \\text{cm}', x: 1080, y: 720, w: 760, from: 's5', cls: 'eq' },
        ],
        draw: function (c, t, T) {
          var ctx = c.ctx;
          var K = c.K;
          var O = { x: 300, y: 800 };
          var s = 44;
          var th = 30 * D;
          var L = 8;
          var fullTip = { x: O.x + L * s * Math.cos(th), y: O.y - L * s * Math.sin(th) };
          var grow = T.started('s2') ? c.ease(T.p('s2')) : 0;
          var tip = { x: O.x + (fullTip.x - O.x) * grow, y: O.y + (fullTip.y - O.y) * grow };

          // Axes
          K.drawGraph(ctx, { ox: O.x, oy: O.y, scale: s, ticks: 'positive', bounds: { minX: -1, maxX: 12, minY: -1, maxY: 9 } });

          // Angle arc at the base
          if (grow > 0) {
            ctx.beginPath();
            ctx.arc(O.x, O.y, 90, 0, -th, true);
            ctx.strokeStyle = K.COLORS.angle;
            ctx.lineWidth = 3;
            ctx.stroke();
            var arcPts = [];
            for (var k = 0; k <= 24; k++) {
              var a = (-th * k) / 24;
              arcPts.push([O.x + 90 * Math.cos(a), O.y + 90 * Math.sin(a)]);
            }
            K.recordStroke('arc', 'angle 30', arcPts, 3);
            if (grow >= 1) c.text('θ = 30°', O.x + 52, O.y - 148, { size: 26, color: K.COLORS.angle });
          }

          // The link
          ctx.beginPath();
          ctx.moveTo(O.x, O.y);
          ctx.lineTo(tip.x, tip.y);
          ctx.strokeStyle = K.COLORS.link1;
          ctx.lineWidth = 1.3 * s;
          ctx.lineCap = 'round';
          ctx.stroke();
          K.recordStroke('arm', 'link 1', [[O.x, O.y], [tip.x, tip.y]], 1.3 * s);
          ctx.beginPath();
          ctx.arc(tip.x, tip.y, 0.95 * s, 0, Math.PI * 2);
          ctx.fillStyle = K.COLORS.endEffector;
          ctx.fill();
          K.recordStroke('arm', 'hand', [[tip.x, tip.y]], 1.9 * s);

          // Right-angled triangle sides, with their names beside them, clear of the axis numbers
          if (T.started('s3') && grow >= 1) {
            c.line([[fullTip.x, fullTip.y], [O.x, fullTip.y]], { color: K.COLORS.muted, width: 4, dash: [12, 10], kind: 'guide', name: 'x side' });
            c.text('x', (O.x + fullTip.x) / 2, fullTip.y - 28, { align: 'center', size: 30, color: K.COLORS.ink });
          }
          if (T.started('s4') && grow >= 1) {
            c.line([[fullTip.x, fullTip.y], [fullTip.x, O.y]], { color: K.COLORS.muted, width: 4, dash: [12, 10], kind: 'guide', name: 'y side' });
            c.text('y', fullTip.x + 26, (fullTip.y + O.y) / 2, { align: 'left', size: 30, color: K.COLORS.ink });
          }
        },
      },
      {
        id: 'two-link',
        title: 'Two links: the forward kinematics equations',
        items: [
          { id: 't1', say: 'Now add link 2. It starts at the elbow, so its angle is measured from link 1.' },
          { id: 't2', say: 'Link 2 points at theta one plus theta two from the X axis. Its tip is the hand.' },
          { id: 't2b', say: 'So the hand is reached in two steps: first to the end of link 1, then along link 2 from there.' },
          {
            id: 't3',
            say: 'The horizontal position of the hand is x. Link 1 gives L one times cos theta one. Link 2 gives L two times cos of theta one plus theta two.',
          },
          {
            id: 't3b',
            say: 'Check the equation with theta two at zero. Link 2 then lines up with link 1, and the two terms add to give L one plus L two, times cos theta one.',
          },
          {
            id: 't4',
            say: 'The vertical position is y. It is found the same way, using sine.',
          },
          {
            id: 't5',
            say: 'These two equations are called forward kinematics. Give them the joint angles, and they return the hand position.',
          },
        ],
        overlays: [
          {
            html: '<div class="card"><h3>Link 2 direction</h3>θ₁ + θ₂ from the X axis</div>',
            x: 1120, y: 170, w: 740, from: 't2', to: 't2',
          },
          {
            tex: 'x = L_1\\cos\\theta_1 + L_2\\cos(\\theta_1 + \\theta_2)',
            x: 1120, y: 330, w: 740, from: 't3', cls: 'eq',
          },
          {
            tex: 'y = L_1\\sin\\theta_1 + L_2\\sin(\\theta_1 + \\theta_2)',
            x: 1120, y: 480, w: 740, from: 't4', cls: 'eq',
          },
          {
            html: '<div class="card"><h3>Forward kinematics</h3>Joint angles in,<br>hand position out.</div>',
            x: 1120, y: 660, w: 740, from: 't5',
          },
        ],
        draw: function (c, t, T) {
          c.kiro({ ox: 400, oy: 800, scale: 40, theta1: 35, theta2: 50, angles: true, graph: { ticks: 'positive', bounds: { minX: -2, maxX: 15, minY: -2, maxY: 15 } } });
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
            say: 'First, theta one plus theta two is 30 plus 60, which is 90 degrees. So link 2 points straight up.',
          },
          {
            id: 'w3',
            say: 'For x, take 8 times cos 30 degrees, plus 6 times cos 90 degrees. Cos 30 is about 0.866, and cos 90 is 0. So x is 6.93 centimetres.',
          },
          {
            id: 'w4',
            say: 'For y, take 8 times sin 30 degrees, plus 6 times sin 90 degrees. Sin 30 is 0.5, and sin 90 is 1. So y is 4, plus 6, which is 10 centimetres.',
          },
          {
            id: 'w5',
            say: 'So Kiro\'s hand is at 6.93 centimetres across and 10.00 centimetres up. The hand points at 90 degrees.',
          },
        ],
        overlays: [
          {
            html: '<div class="card"><h3>Standard worked example</h3><span class="blue">L₁ = 8 cm</span> · <span class="orange">L₂ = 6 cm</span><br>θ₁ = 30° · θ₂ = 60°</div>',
            x: 1080, y: 170, w: 780, from: 'w1', to: 'w5',
          },
          {
            tex: 'x = 8\\cos 30^\\circ + 6\\cos 90^\\circ = 6.93',
            x: 1080, y: 420, w: 780, from: 'w3', cls: 'eq',
          },
          {
            tex: 'y = 8\\sin 30^\\circ + 6\\sin 90^\\circ = 10.00',
            x: 1080, y: 560, w: 780, from: 'w4', cls: 'eq',
          },
          {
            html: '<div class="card" style="text-align:center"><span class="green">Hand at (6.93, 10.00) cm</span><br>Orientation 90°</div>',
            x: 1080, y: 690, w: 780, from: 'w5',
          },
        ],
        draw: function (c, t, T) {
          var ctx = c.ctx;
          var K = c.K;
          var O = { x: 460, y: 800 };
          var s = 40;
          var ee = K.kinematicPoints(30, 60).ee;
          var show = T.started('w5');
          c.kiro({ ox: O.x, oy: O.y, scale: s, theta1: 30, theta2: 60, angles: true, graph: { ticks: 'positive', bounds: { minX: -2, maxX: 12, minY: -2, maxY: 12 } } });
          if (show) {
            // Drop lines from the hand to both axes, showing the x and y values.
            ctx.setLineDash([10, 9]);
            ctx.strokeStyle = K.COLORS.endEffector;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(O.x + ee.x * s, O.y - ee.y * s);
            ctx.lineTo(O.x + ee.x * s, O.y);
            ctx.moveTo(O.x + ee.x * s, O.y - ee.y * s);
            ctx.lineTo(O.x, O.y - ee.y * s);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        },
      },
      {
        id: 'challenge',
        title: "Kiro's Challenge #2",
        items: [
          {
            id: 'q',
            say: "Kiro's challenge. Link 1 is 8 centimetres, link 2 is 6 centimetres, theta one is 0 degrees, and theta two is 90 degrees. Where is the end effector? A: 14 across, 0 up. B: 8 across, 6 up. C: 6 across, 8 up. D: 0 across, 14 up.",
          },
          { id: 'pause', hold: 5, say: 'Pause now if you need more time.' },
          {
            id: 'obs',
            say: "Let's see. With theta one at 0 degrees, link 1 lies flat along the X axis. Now theta two turns link 2 to 90 degrees, so it points straight up.",
          },
          {
            id: 'exp',
            say: 'The answer is B: 8 across and 6 up. Link 1 runs 8 centimetres along the X axis, and link 2 runs 6 centimetres up the Y axis.',
          },
          {
            id: 'sum1',
            say: 'Let us sum up. Forward kinematics turns joint angles into a hand position, using sine and cosine for each link.',
          },
          {
            id: 'sum2',
            say: 'In the next video, Kiro writes the same calculation as matrices. That is how engineers handle robots with many joints.',
          },
        ],
        overlays: [
          {
            html:
              '<div class="card"><h3>Kiro\'s Challenge #2</h3>' +
              'Where is the end effector?<br>' +
              '<div class="opt">A. (14, 0) cm</div><div class="opt">B. (8, 6) cm</div>' +
              '<div class="opt">C. (6, 8) cm</div><div class="opt">D. (0, 14) cm</div></div>',
            x: 1260, y: 150, w: 600, from: 'q', to: 'obs',
          },
          {
            html: '<div class="card" style="border-color:#B9E3C6"><span class="purple">Pause now if you need more time.</span></div>',
            x: 1260, y: 600, w: 600, from: 'pause', to: 'obs',
          },
          {
            html: '<div class="card" style="border-color:#B9E3C6"><h3 style="color:#15803D">Answer: B</h3>Hand at (8, 6) cm.<br>Link 1 along X, link 2 up Y.</div>',
            x: 1260, y: 150, w: 600, from: 'exp', to: 'exp',
          },
          {
            html: '<div class="card"><h3>Summary</h3>Joint angles in, hand position out.<br>Sine and cosine for each link.<br>Angles are anticlockwise.</div>',
            x: 1260, y: 150, w: 600, from: 'sum1',
          },
        ],
        draw: function (c, t, T) {
          var K = c.K;
          var th2 = 90 * c.ease(T.p('obs'));
          c.kiro({
            ox: 560,
            oy: 800,
            scale: 40,
            theta1: 0,
            theta2: T.started('obs') ? th2 : 0,
            graph: { ticks: 'positive', bounds: { minX: -2, maxX: 17, minY: -2, maxY: 15 } },
          });
          c.countdown(1560, 815, 56, 'pause');
        },
      },
    ],
  };
})();
