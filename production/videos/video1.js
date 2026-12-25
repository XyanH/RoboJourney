/*
 * Video 1: Discover. "How Does a Robot Arm Move?" (Junior school, ages 13-15)
 * Source of truth for narration, on-screen actions and timing. Follows BLUEPRINT section 4.
 * Playful, plain language, no formulas. Angles are said as words ("the first joint").
 *
 * Narration lines are cached by exact text (production/tts/fish.js). Changing a line's
 * wording costs one fish.audio call, so edit with care.
 */
(function () {
  'use strict';

  var D = Math.PI / 180;

  // Draws a two-link arm from a pixel base. Angles are in degrees, anticlockwise from the X axis.
  function arm2(ctx, base, a1, l1, a2, l2, w, cols) {
    var j = [base[0] + Math.cos(a1 * D) * l1, base[1] - Math.sin(a1 * D) * l1];
    var tip = [j[0] + Math.cos((a1 + a2) * D) * l2, j[1] - Math.sin((a1 + a2) * D) * l2];
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(base[0], base[1]);
    ctx.lineTo(j[0], j[1]);
    ctx.strokeStyle = cols.link1;
    ctx.lineWidth = w;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(j[0], j[1]);
    ctx.lineTo(tip[0], tip[1]);
    ctx.strokeStyle = cols.link2;
    ctx.lineWidth = w * 0.85;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(j[0], j[1], w * 0.55, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#1F2937';
    ctx.lineWidth = 4;
    ctx.stroke();
    return { joint: j, tip: tip };
  }

  function box(ctx, x, y, w, h, r, fill) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function tool(ctx, p, color) {
    ctx.beginPath();
    ctx.arc(p[0], p[1], 16, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#1F2937';
    ctx.stroke();
  }

  var COLS = { link1: '#2F6FDE', link2: '#F28C28' };
  var METAL = '#9CA3AF';
  var DARK = '#374151';

  // Real-world illustrations, drawn in code. cx, cy is the centre of a 520 x 480 panel.
  function factory(ctx, cx, cy) {
    box(ctx, cx - 150, cy + 150, 300, 40, 10, METAL); // floor plate
    box(ctx, cx - 40, cy + 40, 80, 120, 10, DARK); // pillar
    var a = arm2(ctx, [cx, cy + 40], 70, 150, -30, 120, 34, COLS);
    tool(ctx, a.tip, '#2EA44F');
  }

  function surgery(ctx, cx, cy) {
    box(ctx, cx - 200, cy + 110, 400, 60, 16, '#E5E7EB'); // operating table
    box(ctx, cx - 150, cy + 60, 130, 36, 14, '#D1D5DB'); // patient outline
    box(ctx, cx + 60, cy - 150, 46, 260, 14, DARK); // tall post
    ctx.lineCap = 'round';
    ctx.strokeStyle = COLS.link1;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(cx + 83, cy - 90);
    ctx.lineTo(cx - 40, cy - 40);
    ctx.lineTo(cx - 60, cy + 40);
    ctx.stroke();
    ctx.strokeStyle = COLS.link2;
    ctx.beginPath();
    ctx.moveTo(cx + 83, cy - 40);
    ctx.lineTo(cx + 10, cy + 10);
    ctx.lineTo(cx - 10, cy + 70);
    ctx.stroke();
    tool(ctx, [cx - 60, cy + 40], '#2EA44F');
    tool(ctx, [cx - 10, cy + 70], '#2EA44F');
  }

  function rover(ctx, cx, cy) {
    box(ctx, cx - 150, cy + 20, 300, 90, 18, METAL); // body
    [-90, 90].forEach(function (dx) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + 120, 40, 0, Math.PI * 2);
      ctx.fillStyle = DARK;
      ctx.fill();
    });
    box(ctx, cx + 60, cy - 60, 70, 60, 10, DARK); // camera mast head
    var a = arm2(ctx, [cx - 60, cy + 20], 100, 110, 60, 90, 22, COLS);
    tool(ctx, a.tip, '#2EA44F');
  }

  window.VIDEO_SPEC = {
    number: 1,
    header: 'Video 1 · Discover · Junior school',
    title: 'How Does a Robot Arm Move?',
    audience: "Junior school (ages 13-15)",
    outcome: "Students should be able to identify basic robotic arm components and explain how joint movement affects the end effector position.",
    keyTerms: [
      ['Base', 'The fixed bottom of the arm.'],
      ['Link', 'A rigid part between two joints. Kiro has two.'],
      ['Joint', 'Where two parts meet and turn. Its angle tells you how far it has turned.'],
      ['End effector', 'The tool or hand at the end of the arm.'],
      ['Forward kinematics', 'Working out where the hand is from the joint angles.'],
    ],
    references: [
      'CSC4702/CCS4702 group project brief, section C (Video 1 audience and deliverables).',
      'RoboJourney blueprint, section 4 (Video 1 outline, teaching approach and Challenge #1).',
      'Factory, surgical and Mars rover arms are drawn in code as illustrations, not photographs.',
    ],
    scenes: [
      {
        id: 'intro',
        title: 'Meet Kiro',
        items: [
          { id: 'i1', say: "Hi! I'm Kiro, and I'm a robot arm. Today I want to show you how a robot arm moves its hand." },
          { id: 'i2', say: "Look at me. I have a base, two bendy parts, and a hand at the end. Let's find out how they work together." },
          { id: 'i4', say: 'This video is the first of three chapters. We begin with how the parts move, then we calculate where the hand is, and then we learn the maths behind it.' },
          { id: 'i3', say: 'Robot arms are not only for science labs. You may have seen one already. Let me show you where.' },
        ],
        overlays: [
          {
            html: '<div class="card title" style="text-align:center">Meet Kiro</div>',
            x: 800, y: 150, w: 560, from: 'i1', to: 'i2',
          },
          {
            html: '<div class="card"><h3>Three chapters</h3>1. Discover: how the arm moves<br>2. Calculate: where the hand is<br>3. Understand: the maths</div>',
            x: 20, y: 130, w: 720, from: 'i4',
          },
        ],
        draw: function (c, t) {
          c.kiro({
            ox: 960,
            oy: 780,
            scale: 44,
            theta1: 22 + 8 * Math.sin(t * 0.9),
            theta2: 30 + 12 * Math.sin(t * 0.7),
          });
        },
      },
      {
        id: 'real-world',
        title: 'Robot arms in the real world',
        items: [
          { id: 'r1', say: 'Factories use robot arms to weld, paint and pick up parts, all day long.' },
          { id: 'r1b', say: 'Factory arms can work for hours without a break, and they repeat the same movement very precisely.' },
          { id: 'r2', say: 'In hospitals, surgeons use robot arms with very small tools, for careful operations.' },
          { id: 'r2b', say: 'The arm makes small, steady movements, and the surgeon controls them from a console.' },
          { id: 'r3', say: 'On Mars, a rover uses its arm to hold a camera and to pick up rock samples.' },
          { id: 'r3b', say: 'Small arms that sit on a desk are used in classrooms, so students can try robot motion for themselves.' },
          { id: 'r4', say: 'Every one of these arms has the same basic parts. Let us look at them.' },
        ],
        overlays: [
          { html: '<div class="card label" style="text-align:center">Factory</div>', x: 160, y: 680, w: 480, from: 'r1' },
          { html: '<div class="card label" style="text-align:center">Surgery</div>', x: 720, y: 680, w: 480, from: 'r2' },
          { html: '<div class="card label" style="text-align:center">Mars rover</div>', x: 1280, y: 680, w: 480, from: 'r3' },
        ],
        draw: function (c, t, T) {
          var ctx = c.ctx;
          var panels = [
            { x: 160, id: 'r1', draw: factory },
            { x: 720, id: 'r2', draw: surgery },
            { x: 1280, id: 'r3', draw: rover },
          ];
          panels.forEach(function (p) {
            var active = (t >= T.start(p.id) && t < T.end(p.id)) || T.started('r4');
            ctx.save();
            ctx.globalAlpha = active ? 1 : 0.35;
            c.card(p.x, 170, 480, 480, { r: 24 });
            ctx.save();
            ctx.beginPath();
            ctx.rect(p.x, 170, 480, 480);
            ctx.clip();
            p.draw(ctx, p.x + 240, 170 + 240 - 20);
            ctx.restore();
            ctx.restore();
          });
        },
      },
      {
        id: 'parts',
        title: 'Base, links, joints and end effector',
        items: [
          { id: 'p1', say: 'Every arm has a base. It is fixed to a table or the floor, so it stays in one place.' },
          { id: 'p2', say: 'Links are the rigid parts between joints. Kiro has two links, and they never bend.' },
          { id: 'p3', say: 'A joint is where two parts meet and can turn. Kiro has two joints. Its hand is at the end.' },
          { id: 'p3b', say: "A joint's angle tells you how far that joint has turned from its starting position." },
          { id: 'p3c', say: 'The joints are the only places where Kiro can turn, so they decide how the arm moves.' },
          { id: 'p4', say: 'Here is a human arm for comparison. Your shoulder is joint one, and your upper arm is link one. Your elbow is joint two, your forearm is link two, and your hand is the end effector.' },
          { id: 'p4b', say: 'Real robot arms have motors at their joints. Those motors do the job your muscles do in your shoulder and elbow.' },
          { id: 'p5', say: 'Together, the base, the links, the joints and the end effector make up the whole arm.' },
        ],
        overlays: [
          {
            html:
              '<div class="card"><h3>Your arm and Kiro\'s arm</h3>' +
              '<div class="row">Shoulder = <span class="blue">joint 1</span></div>' +
              '<div class="row">Upper arm = <span class="blue">link 1</span></div>' +
              '<div class="row">Elbow = <span class="orange">joint 2</span></div>' +
              '<div class="row">Forearm = <span class="orange">link 2</span></div>' +
              '<div class="row">Hand = <span class="green">end effector</span></div></div>',
            x: 1300, y: 170, w: 580, from: 'p4',
          },
        ],
        draw: function (c, t, T) {
          var ox = 640;
          var oy = 780;
          var s = 44;
          var th1 = 30;
          var th2 = 40;
          var pts = c.K.kinematicPoints(th1, th2);
          function P(x, y) {
            return [ox + x * s, oy - y * s];
          }
          c.kiro({ ox: ox, oy: oy, scale: s, theta1: th1, theta2: th2 });
          var labels = [];
          var elbowPx = P(pts.elbow.x, pts.elbow.y);
          var eePx = P(pts.ee.x, pts.ee.y);
          var basePx = P(0, 0);
          if (T.started('p1')) labels.push({ at: [ox - 2.75 * s, oy - 0.45 * s], text: 'Base', align: 'right' });
          if (T.started('p2')) labels.push({ at: [(basePx[0] + elbowPx[0]) / 2 - 50, (basePx[1] + elbowPx[1]) / 2 - 86], text: 'Link 1', align: 'center' });
          if (T.started('p3')) labels.push({ at: [elbowPx[0] - 40, elbowPx[1] - 80], text: 'Joint 2', align: 'right' });
          if (T.started('p2')) labels.push({ at: [(elbowPx[0] + eePx[0]) / 2 + 90, (elbowPx[1] + eePx[1]) / 2 + 26], text: 'Link 2', align: 'center' });
          if (T.started('p3')) labels.push({ at: [eePx[0] - 60, eePx[1] - 80], text: 'End effector', align: 'right' });
          labels.forEach(function (l) {
            c.text(l.text, l.at[0], l.at[1], { align: l.align, size: 32, color: c.K.COLORS.ink });
          });
        },
      },
      {
        id: 'move',
        title: 'Joints move the hand',
        items: [
          { id: 'mv1', say: 'Watch what happens when Kiro turns its first joint, the shoulder.' },
          { id: 'mv2', say: 'The whole arm swings around. Every part after the shoulder moves too, so the hand travels a long way.' },
          { id: 'mv2b', say: 'Picture the hand as a pen. The dashed line shows the path it has drawn so far.' },
          { id: 'mv3', say: 'Now Kiro turns only its elbow. Only the forearm swings, and the hand moves in a new direction.' },
          { id: 'mv3b', say: 'The hand now moves in a smaller arc, because only the forearm is swinging.' },
          { id: 'mv4', say: 'A joint moves everything beyond it. That is why the joint angles decide where the hand ends up.' },
          { id: 'mv5', say: 'Try it on your own arm. Turn your shoulder and your whole arm moves. Bend your elbow, and only your forearm moves.' },
          { id: 'mv6', say: 'Use the same idea whenever a robot needs to reach something. Choose the joint, and the hand follows.' },
        ],
        overlays: [
          {
            html: '<div class="card"><h3>Shoulder turns</h3>Joint 1 moves the whole arm.</div>',
            x: 1240, y: 170, w: 620, from: 'mv1', to: 'mv2b',
          },
          {
            html: '<div class="card"><h3>Elbow turns</h3>Joint 2 moves only the forearm.</div>',
            x: 1240, y: 170, w: 620, from: 'mv3', to: 'mv3b',
          },
          {
            html: '<div class="card"><h3>The hand</h3>Its path is the dashed line.</div>',
            x: 1240, y: 170, w: 620, from: 'mv4',
          },
        ],
        draw: function (c, t, T) {
          function prog(id, tt) {
            var a = T.start(id);
            var b = T.end(id);
            return Math.min(1, Math.max(0, (tt - a) / (b - a)));
          }
          function angles(tt) {
            return { a1: 50 * c.ease(prog('mv1', tt)), a2: 70 * c.ease(prog('mv3', tt)) };
          }
          var ox = 600;
          var oy = 780;
          var s = 40;
          // Ghost of the starting pose
          c.ctx.save();
          c.ctx.globalAlpha = 0.18;
          c.kiro({ ox: ox, oy: oy, scale: s, theta1: 0, theta2: 0, face: { blink: 0, talk: 0 } });
          c.ctx.restore();
          var now = angles(t);
          var trail = [];
          for (var tt = 0; tt <= t; tt += 0.1) {
            var ang = angles(tt);
            trail.push(c.K.kinematicPoints(ang.a1, ang.a2).ee);
          }
          c.kiro({ ox: ox, oy: oy, scale: s, theta1: now.a1, theta2: now.a2, trail: trail });
        },
      },
      {
        id: 'challenge',
        title: "Kiro's Challenge #1",
        items: [
          {
            id: 'ch1',
            say: "Kiro's challenge. Which joint should Kiro rotate if it wants to move only its forearm, while keeping its upper arm still?",
          },
          { id: 'ch2', say: 'A: the shoulder joint. B: the elbow joint. C: both joints.' },
          { id: 'ch3', say: 'Make your prediction now. Say your answer out loud before you see the answer.' },
          { id: 'pause', hold: 5, say: 'Pause now if you need more time.' },
          { id: 'obs_s', say: "Let's test the shoulder first. Turning it swings the whole arm, so the upper arm moves too. That is not what Kiro wants." },
          { id: 'obs', say: "Let's see. Kiro turns only the elbow. The upper arm stays still, and only the forearm moves." },
          {
            id: 'exp',
            say: "The answer is B, the elbow joint. Turning the elbow changes the forearm's direction. The upper arm stays still, because it is joined to the shoulder.",
          },
          { id: 'exp2', say: 'The rule is simple: to move a part, turn the joint at its start, because that joint moves everything after it.' },
        ],
        overlays: [
          {
            html:
              '<div class="card"><h3>Kiro\'s Challenge #1</h3>' +
              'Which joint should Kiro rotate to move only its forearm?' +
              '<div class="opt">A. Shoulder joint</div><div class="opt">B. Elbow joint</div>' +
              '<div class="opt">C. Both joints</div></div>',
            x: 1200, y: 150, w: 640, from: 'ch1', to: 'obs',
          },
          {
            html: '<div class="card" style="border-color:#C9D6F5"><span class="purple">Pause now if you need more time.</span></div>',
            x: 1200, y: 560, w: 640, from: 'pause', to: 'obs_s',
          },
          {
            html: '<div class="card" style="border-color:#B9E3C6"><h3 style="color:#15803D">Answer: B, the elbow joint</h3>Only the forearm swings.</div>',
            x: 1200, y: 150, w: 640, from: 'exp',
          },
        ],
        draw: function (c, t, T) {
          // Shoulder test first (upper arm swings, then returns), then the elbow test with the upper arm fixed.
          var a1 = 25;
          var a2 = 0;
          if (T.started('obs_s') && !T.started('obs')) a1 = 25 + 40 * Math.sin(Math.PI * T.p('obs_s'));
          if (T.started('obs')) a2 = 60 * c.ease(T.p('obs'));
          c.kiro({ ox: 520, oy: 800, scale: 40, theta1: a1, theta2: a2 });
          c.countdown(1560, 800, 70, 'pause');
        },
      },
      {
        id: 'summary',
        title: 'Summary and next chapter',
        items: [
          { id: 'sm1', say: "Let's remember. A robot arm has a base, links, joints, and an end effector." },
          { id: 'sm2', say: 'Turning a joint moves every part after it. The joint angles decide where the hand goes.' },
          { id: 'sm3', say: 'This idea is called forward kinematics. It means finding the hand position from the joint angles.' },
          { id: 'sm4', say: 'But how does Kiro know exactly where its hand is? In the next video, Kiro learns to calculate it, using angles and trigonometry.' },
        ],
        overlays: [
          {
            html:
              '<div class="card"><h3>Learning summary</h3>' +
              '<div class="row"> Base, links, joints, end effector</div>' +
              '<div class="row"> A joint moves everything after it</div>' +
              '<div class="row"> Joint angles set the hand position</div></div>',
            x: 1200, y: 170, w: 640, from: 'sm1', to: 'sm3',
          },
          {
            html: '<div class="card title" style="text-align:center;border-color:#C9D6F5">Next: Video 2, Calculate</div>',
            x: 1200, y: 540, w: 640, from: 'sm4', cls: '',
          },
        ],
        draw: function (c) {
          c.kiro({ ox: 520, oy: 800, scale: 40, theta1: 40, theta2: 60, face: null });
        },
      },
    ],
  };
})();
