/*
 * Kiro: the 2-link planar robot arm used by every video and the website.
 *
 * Standard model (from the project blueprint):
 *   L1 = 8 cm (link 1, blue), L2 = 6 cm (link 2, orange), end effector green.
 *   theta1 is the angle of link 1 from the X axis. theta2 is the angle of link 2
 *   relative to link 1. Positive angles turn anticlockwise.
 *
 * This is a classic browser script: no ES modules, no fetch, no build step, so it
 * also works when a page is opened from file://. It sets window.Kiro and, under
 * Node, module.exports (used by the tests).
 *
 * Layout recording: when a caller passes an array to setBoxRecorder(), drawing also
 * appends the shapes it paints (text boxes, strokes along links, arrows, arcs and
 * guides). The video overlap check uses this to find collisions. The website never
 * sets a recorder, so nothing is recorded there.
 */
(function (global) {
  'use strict';

  var L1 = 8;
  var L2 = 6;
  var DEG = Math.PI / 180;
  var FONT = "'DejaVu Sans', 'Liberation Sans', Arial, Helvetica, sans-serif";

  var COLORS = {
    link1: '#2F6FDE',
    link2: '#F28C28',
    endEffector: '#2EA44F',
    joint: '#FFFFFF',
    ink: '#1F2937',
    muted: '#6B7280',
    paper: '#F7F5EF',
    grid: '#DCD8CB',
    axis: '#374151',
    frameX: '#B91C1C',
    frameY: '#0F766E',
    trail: '#7C3AED',
    angle: '#B45309',
    cheek: '#F9A8A8'
  };

  // Gap kept between a tick label and the base body, in pixels.
  var DISK_MARGIN = 8;

  var recorder = null;

  // ---- layout recording ----------------------------------------------------

  function setBoxRecorder(arr) {
    recorder = Array.isArray(arr) ? arr : null;
  }

  function recordRect(kind, name, x0, y0, x1, y1) {
    if (recorder) recorder.push({ type: 'rect', kind: kind, name: String(name), x0: x0, y0: y0, x1: x1, y1: y1 });
  }

  // pts is a list of [x, y] in canvas pixels; w is the stroke width in pixels.
  function recordStroke(kind, name, pts, w) {
    if (recorder) recorder.push({ type: 'stroke', kind: kind, name: String(name), pts: pts, w: w });
  }

  function normDeg(a) {
    var r = a % 360;
    return r < 0 ? r + 360 : r;
  }

  // Trigonometric forward kinematics (Video 2 method).
  function fkTrig(theta1, theta2, l1, l2) {
    l1 = l1 === undefined ? L1 : l1;
    l2 = l2 === undefined ? L2 : l2;
    var t1 = theta1 * DEG;
    var t12 = (theta1 + theta2) * DEG;
    var ex = l1 * Math.cos(t1);
    var ey = l1 * Math.sin(t1);
    return {
      x: ex + l2 * Math.cos(t12),
      y: ey + l2 * Math.sin(t12),
      elbow: { x: ex, y: ey },
      orientation: normDeg(theta1 + theta2)
    };
  }

  // Homogeneous 3x3 transform helpers (Video 3 method).
  function mul(A, B) {
    var C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (var i = 0; i < 3; i++) {
      for (var j = 0; j < 3; j++) {
        for (var k = 0; k < 3; k++) C[i][j] += A[i][k] * B[k][j];
      }
    }
    return C;
  }

  function rot(deg) {
    var c = Math.cos(deg * DEG);
    var s = Math.sin(deg * DEG);
    return [[c, -s, 0], [s, c, 0], [0, 0, 1]];
  }

  function trans(x, y) {
    return [[1, 0, x], [0, 1, y], [0, 0, 1]];
  }

  // 0T1 = Rot(theta1) Trans(L1, 0); 1T2 = Rot(theta2) Trans(L2, 0); 0T2 = 0T1 1T2.
  function fkMatrices(theta1, theta2, l1, l2) {
    l1 = l1 === undefined ? L1 : l1;
    l2 = l2 === undefined ? L2 : l2;
    var T01 = mul(rot(theta1), trans(l1, 0));
    var T12 = mul(rot(theta2), trans(l2, 0));
    var T02 = mul(T01, T12);
    return { T01: T01, T12: T12, T02: T02 };
  }

  // Reads position and orientation (degrees, 0 to 360) from a homogeneous matrix.
  function fromMatrix(T) {
    return {
      x: T[0][2],
      y: T[1][2],
      orientation: normDeg(Math.atan2(T[1][0], T[0][0]) / DEG)
    };
  }

  // Joint positions for drawing and labels.
  function kinematicPoints(theta1, theta2) {
    var p = fkTrig(theta1, theta2);
    return {
      base: { x: 0, y: 0 },
      elbow: p.elbow,
      ee: { x: p.x, y: p.y },
      orientation: p.orientation,
      angle1: theta1,
      angle2: theta2
    };
  }

  function round(v, digits) {
    var p = Math.pow(10, digits === undefined ? 2 : digits);
    var r = Math.round(v * p) / p;
    return Object.is(r, -0) ? 0 : r;
  }

  // ---- drawing -------------------------------------------------------------

  function line(ctx, x1, y1, x2, y2, color, width) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  function arrow(ctx, x1, y1, x2, y2, color, width, head) {
    head = head || 14;
    var a = Math.atan2(y2 - y1, x2 - x1);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(a - 0.45), y2 - head * Math.sin(a - 0.45));
    ctx.lineTo(x2 - head * Math.cos(a + 0.45), y2 - head * Math.sin(a + 0.45));
    ctx.closePath();
    ctx.fill();
  }

  // Box that a label drawn at (x, y) with these options would cover. Uses the middle baseline.
  function textBox(ctx, text, x, y, opts) {
    opts = opts || {};
    var size = opts.size || 30;
    ctx.save();
    ctx.font = (opts.weight || '600') + ' ' + size + 'px ' + FONT;
    var w = ctx.measureText(text).width || 0;
    ctx.restore();
    var h = size * 1.2;
    var align = opts.align || 'left';
    var x0 = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
    return { x0: x0, y0: y - h / 2, x1: x0 + w, y1: y + h / 2 };
  }

  function label(ctx, text, x, y, opts) {
    opts = opts || {};
    var box = textBox(ctx, text, x, y, opts);
    ctx.save();
    ctx.font = (opts.weight || '600') + ' ' + (opts.size || 30) + 'px ' + FONT;
    ctx.textAlign = opts.align || 'left';
    ctx.textBaseline = opts.baseline || 'middle';
    ctx.fillStyle = opts.color || COLORS.ink;
    ctx.fillText(text, x, y);
    ctx.restore();
    recordRect(opts.kind || 'label', text, box.x0 - 2, box.y0 - 2, box.x1 + 2, box.y1 + 2);
  }

  // Smallest even whole number at or above v.
  function firstEven(v) {
    return Math.ceil(v / 2) * 2;
  }

  // True when the box and the disk (centre cx, cy, radius r) overlap.
  function rectHitsDisk(box, cx, cy, r) {
    var nx = Math.max(box.x0, Math.min(cx, box.x1));
    var ny = Math.max(box.y0, Math.min(cy, box.y1));
    var dx = nx - cx;
    var dy = ny - cy;
    return dx * dx + dy * dy < r * r;
  }

  function drawGraph(ctx, o, P) {
    var b = o.bounds || { minX: -4, maxX: 18, minY: -4, maxY: 16 };
    var s = o.scale || 40;
    var W = (ctx.canvas && ctx.canvas.width) || 1920;
    var H = (ctx.canvas && ctx.canvas.height) || 1080;
    var x, y, p, q;
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = COLORS.grid;
    for (x = Math.ceil(b.minX); x <= b.maxX; x++) {
      p = P(x, b.minY);
      q = P(x, b.maxY);
      line(ctx, p[0], p[1], q[0], q[1], COLORS.grid, x === 0 ? 0 : 1.5);
    }
    for (y = Math.ceil(b.minY); y <= b.maxY; y++) {
      p = P(b.minX, y);
      q = P(b.maxX, y);
      line(ctx, p[0], p[1], q[0], q[1], COLORS.grid, 1.5);
    }
    // Axes with arrowheads.
    var o0 = P(0, 0);
    var xStart = P(b.minX, 0);
    var xEnd = P(b.maxX, 0);
    var yStart = P(0, b.minY);
    var yEnd = P(0, b.maxY);
    arrow(ctx, xStart[0], o0[1], xEnd[0], xEnd[1], COLORS.axis, 3, 18);
    arrow(ctx, o0[0], yStart[1], yEnd[0], yEnd[1], COLORS.axis, 3, 18);
    recordStroke('axis', 'x axis', [[xStart[0], o0[1]], [xEnd[0], xEnd[1]]], 18);
    recordStroke('axis', 'y axis', [[o0[0], yStart[1]], [yEnd[0], yEnd[1]]], 18);

    // Axis titles: beside the arrow tip. Moved inside the canvas when there is no room.
    var xTitle = { align: 'left', size: 26, color: COLORS.muted, weight: '400', kind: 'axis-label' };
    var xAt = [xEnd[0] + 24, xEnd[1]];
    if (textBox(ctx, 'X (cm)', xAt[0], xAt[1], xTitle).x1 > W - 6) {
      xTitle.align = 'right';
      xAt = [xEnd[0], xEnd[1] - 30];
    }
    label(ctx, 'X (cm)', xAt[0], xAt[1], xTitle);

    var yTitle = { align: 'left', size: 26, color: COLORS.muted, weight: '400', kind: 'axis-label' };
    var yAt = [yEnd[0] + 24, Math.max(yEnd[1], 24)];
    if (textBox(ctx, 'Y (cm)', yAt[0], yAt[1], yTitle).x1 > W - 6) {
      yTitle.align = 'right';
      yAt = [yEnd[0] - 24, yAt[1]];
    }
    label(ctx, 'Y (cm)', yAt[0], yAt[1], yTitle);

    // Tick labels every 2 cm. A label that would sit on the base body moves further out.
    var s0 = o.scale || 40;
    var disk = o.disk || null;
    function clearOfDisk(box) {
      return !disk || !rectHitsDisk(box, disk.x, disk.y, disk.r);
    }
    var xSteps = [1.6 * s0, 1.9 * s0];
    // Ticks sit at every even value inside the bounds, negative ones included, so a centred origin is labelled too.
    for (x = firstEven(b.minX); x <= b.maxX; x += 2) {
      if (x === 0 || (x < 0 && o.ticks === 'positive')) continue;
      p = P(x, 0);
      if (p[0] > W - 30 || p[0] < 30) continue; // would be cut off at the canvas edge
      var at = null;
      for (var i = 0; i < xSteps.length; i++) {
        at = [p[0], p[1] + xSteps[i]];
        var bx = textBox(ctx, String(x), at[0], at[1], { align: 'center', size: 24, weight: '400' });
        if (clearOfDisk(bx) && bx.y1 < H - 4) break;
      }
      label(ctx, String(x), at[0], at[1], { align: 'center', size: 24, color: COLORS.muted, weight: '400', kind: 'axis-label' });
    }
    var ySteps = [0.7 * s0, 1.3 * s0, 1.9 * s0];
    for (y = firstEven(b.minY); y <= b.maxY; y += 2) {
      if (y === 0 || (y < 0 && o.ticks === 'positive')) continue;
      p = P(0, y);
      if (p[1] < 40 || p[1] > H - 40) continue; // would be cut off at the top or bottom edge
      var at2 = null;
      for (var j = 0; j < ySteps.length; j++) {
        at2 = [p[0] - ySteps[j], p[1]];
        var by = textBox(ctx, String(y), at2[0], at2[1], { align: 'right', size: 24, weight: '400' });
        if (clearOfDisk(by)) break;
      }
      label(ctx, String(y), at2[0], at2[1], { align: 'right', size: 24, color: COLORS.muted, weight: '400', kind: 'axis-label' });
    }
  }

  // Graph paper on its own, for scenes that draw the arm without Kiro's helper.
  // o: ox, oy (canvas pixel of the world origin), scale (px per cm), bounds (cm), disk (optional, {x, y, r} to keep clear).
  function drawGraphAt(ctx, o) {
    var s = o.scale || 40;
    var ox = o.ox || 0;
    var oy = o.oy || 0;
    drawGraph(ctx, { bounds: o.bounds, scale: s, disk: o.disk || null, ticks: o.ticks }, function (x, y) {
      return [ox + x * s, oy - y * s];
    });
  }

  // An axis pair drawn at a frame origin (world cm), rotated by angle (degrees).
  // The name is written beside each arrow tip. side (+1 or -1, or [x, y] pair) picks which side of the arrow
  // the name goes on, 40 px off the arrow, so the name clears the arm and its guides.
  function drawFrame(ctx, P, s, origin, angle, name, side, gap) {
    var o = P(origin.x, origin.y);
    var len = 2.6 * s;
    var a = angle * DEG;
    var xd = [Math.cos(a), -Math.sin(a)];
    var yd = [-Math.sin(a), -Math.cos(a)];
    var xe = [o[0] + len * xd[0], o[1] + len * xd[1]];
    var ye = [o[0] + len * yd[0], o[1] + len * yd[1]];
    arrow(ctx, o[0], o[1], xe[0], xe[1], COLORS.frameX, 5, 16);
    arrow(ctx, o[0], o[1], ye[0], ye[1], COLORS.frameY, 5, 16);
    recordStroke('frame', name + ' x', [o, xe], 10);
    recordStroke('frame', name + ' y', [o, ye], 10);
    // side is +1/-1 for both names, or [sideX, sideY]. Anything other than -1 means +1.
    // gap is the distance in px from the arrow tip to the name (default 40).
    var sx = Array.isArray(side) ? side[0] : side;
    var sy = Array.isArray(side) ? side[1] : side;
    placeFrameLabel(ctx, name + ' x', xe, xd, sx === -1 ? -1 : 1, COLORS.frameX, gap);
    placeFrameLabel(ctx, name + ' y', ye, yd, sy === -1 ? -1 : 1, COLORS.frameY, gap);
  }

  function placeFrameLabel(ctx, text, tip, d, side, color, gap) {
    var g = gap || 40;
    var nx = -d[1];
    var ny = d[0];
    var x = tip[0] + d[0] * 14 + nx * side * g;
    var y = tip[1] + d[1] * 14 + ny * side * g;
    label(ctx, text, x, y, { align: 'center', size: 26, color: color, kind: 'label' });
  }

  function drawAngleArc(ctx, center, r, a0, a1, color) {
    // Canvas y points down, so world angles are negated. The arc goes from a0 to a1.
    var start = -a0 * DEG;
    var end = -a1 * DEG;
    ctx.beginPath();
    ctx.arc(center[0], center[1], r, start, end, true);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.stroke();
    if (recorder) {
      // Same sweep as the arc above: anticlockwise from start to end.
      var turned = (((start - end) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      var sweep = -turned;
      var pts = [];
      for (var i = 0; i <= 24; i++) {
        var th = start + (sweep * i) / 24;
        pts.push([center[0] + r * Math.cos(th), center[1] + r * Math.sin(th)]);
      }
      recordStroke('arc', 'angle ' + Math.round(a0) + ' to ' + Math.round(a1), pts, 3);
    }
  }

  function drawFace(ctx, c, s, face) {
    var blink = face.blink || 0;
    var talk = face.talk || 0;
    var ink = COLORS.ink;
    // Cheeks
    ctx.fillStyle = COLORS.cheek;
    [-0.95, 0.95].forEach(function (dx) {
      ctx.beginPath();
      ctx.arc(c[0] + dx * s, c[1] + 0.12 * s, 0.2 * s, 0, Math.PI * 2);
      ctx.fill();
    });
    // Eyes: open dots with a highlight, or closed lines while blinking.
    [-0.55, 0.55].forEach(function (dx) {
      var ex = c[0] + dx * s;
      var ey = c[1] - 0.3 * s;
      if (blink > 0.5) {
        line(ctx, ex - 0.22 * s, ey, ex + 0.22 * s, ey, ink, 0.12 * s);
      } else {
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.arc(ex, ey, 0.22 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ex + 0.07 * s, ey - 0.07 * s, 0.07 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    // Mouth: a smile when still, an open shape when talking.
    var mx = c[0];
    var my = c[1] + 0.35 * s;
    if (talk > 0.02) {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.ellipse(mx, my, 0.42 * s, (0.08 + 0.35 * talk) * s, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 0.12 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(mx, my - 0.15 * s, 0.35 * s, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
    }
  }

  function drawHand(ctx, c, s) {
    ctx.beginPath();
    ctx.arc(c[0], c[1], 0.95 * s, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.endEffector;
    ctx.fill();
    ctx.lineWidth = 0.16 * s;
    ctx.strokeStyle = COLORS.ink;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(c[0] - 0.3 * s, c[1] - 0.3 * s, 0.22 * s, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fill();
  }

  /*
   * Draws Kiro. Options (all optional):
   *   ox, oy      screen pixel of the base (world origin)
   *   scale       pixels per cm (default 40)
   *   theta1, theta2  joint angles in degrees
   *   graph       {bounds:{minX,maxX,minY,maxY}} graph-paper axes in world cm, or true
   *   bounds      world-cm rectangle for the graph paper
   *   frames      true to draw frame arrows at base, elbow and end effector
   *   frameLabelSides  one entry per frame (base, elbow, hand): +1 or -1, or [sideX, sideY] for each arrow's name (default +1)
   *   frameLabelGap  px from each arrow tip to its name (default 40); raise it when the arm lies along an arrow
   *   angles      true to draw the theta1 and theta2 arcs
   *   trail       array of {x,y} world points drawn as a dashed path
   *   face        {blink: 0..1, talk: 0..1}
   * Returns the joint points in world cm.
   */
  function drawKiro(ctx, o) {
    o = o || {};
    var s = o.scale || 40;
    var ox = o.ox || 0;
    var oy = o.oy || 0;
    var t1 = o.theta1 || 0;
    var t2 = o.theta2 || 0;
    var sides = o.frameLabelSides || [1, 1, 1];
    var pts = kinematicPoints(t1, t2);
    function P(x, y) {
      return [ox + x * s, oy - y * s];
    }
    var base = P(0, 0);
    var elbow = P(pts.elbow.x, pts.elbow.y);
    var ee = P(pts.ee.x, pts.ee.y);

    ctx.save();
    if (o.graph) {
      var g = typeof o.graph === 'object' ? o.graph : {};
      drawGraph(ctx, {
        bounds: g.bounds || o.bounds,
        ticks: g.ticks,
        scale: s,
        disk: { x: base[0], y: base[1], r: 1.98 * s + DISK_MARGIN }
      }, P);
    }
    if (o.trail && o.trail.length > 1) {
      ctx.beginPath();
      o.trail.forEach(function (pt, i) {
        var q = P(pt.x, pt.y);
        if (i === 0) ctx.moveTo(q[0], q[1]);
        else ctx.lineTo(q[0], q[1]);
      });
      ctx.setLineDash([10, 10]);
      ctx.strokeStyle = COLORS.trail;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.setLineDash([]);
      if (recorder) recordStroke('trail', 'hand path', o.trail.map(function (pt) { return P(pt.x, pt.y); }), 4);
    }
    if (o.frames) {
      var gap = o.frameLabelGap || 40;
      drawFrame(ctx, P, s, { x: 0, y: 0 }, 0, '0', sides[0], gap);
      drawFrame(ctx, P, s, pts.elbow, t1, '1', sides[1], gap);
      drawFrame(ctx, P, s, pts.ee, t1 + t2, '2', sides[2], gap);
    }
    if (o.angles) {
      drawAngleArc(ctx, base, 3.2 * s, 0, t1, COLORS.angle);
      drawAngleArc(ctx, elbow, 2.4 * s, t1, t1 + t2, COLORS.angle);
    }

    // Links: blue link 1, orange link 2.
    line(ctx, base[0], base[1], elbow[0], elbow[1], COLORS.link1, 1.3 * s);
    line(ctx, elbow[0], elbow[1], ee[0], ee[1], COLORS.link2, 1.1 * s);
    recordStroke('arm', 'link 1', [base, elbow], 1.3 * s);
    recordStroke('arm', 'link 2', [elbow, ee], 1.1 * s);

    // Elbow joint
    ctx.beginPath();
    ctx.arc(elbow[0], elbow[1], 0.85 * s, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.joint;
    ctx.fill();
    ctx.lineWidth = 0.14 * s;
    ctx.strokeStyle = COLORS.ink;
    ctx.stroke();
    recordStroke('arm', 'elbow joint', [elbow], 1.84 * s);

    drawHand(ctx, ee, s);
    recordStroke('arm', 'hand', [ee], 2.06 * s);

    // Base with face
    ctx.beginPath();
    ctx.arc(base[0], base[1], 1.9 * s, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.joint;
    ctx.fill();
    ctx.lineWidth = 0.16 * s;
    ctx.strokeStyle = COLORS.ink;
    ctx.stroke();
    drawFace(ctx, base, s, o.face || {});
    recordStroke('arm', 'base', [base], 3.96 * s);

    ctx.restore();
    return pts;
  }

  var Kiro = {
    L1: L1,
    L2: L2,
    DEG: DEG,
    COLORS: COLORS,
    FONT: FONT,
    normDeg: normDeg,
    round: round,
    fkTrig: fkTrig,
    fkMatrices: fkMatrices,
    fromMatrix: fromMatrix,
    mul: mul,
    rot: rot,
    trans: trans,
    kinematicPoints: kinematicPoints,
    drawKiro: drawKiro,
    drawFrame: drawFrame,
    drawGraph: drawGraphAt,
    arrow: arrow,
    label: label,
    textBox: textBox,
    setBoxRecorder: setBoxRecorder,
    recordRect: recordRect,
    recordStroke: recordStroke
  };

  global.Kiro = Kiro;
  if (typeof module !== 'undefined' && module.exports) module.exports = Kiro;
})(typeof window !== 'undefined' ? window : globalThis);
