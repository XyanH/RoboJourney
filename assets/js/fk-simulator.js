/*
 * RoboJourney forward kinematics simulator.
 *
 * Mounts into any element. Options:
 *   level            1, 2 or 3 (which readout to show)
 *   showLevelToggle  true on the simulator page, false on level pages
 *   t1, t2           starting joint angles in degrees (default: standard example)
 *
 * Each user change dispatches a document event 'rj:pose' with the joint angles and
 * the hand position, so Kiro's speech bubbles can react.
 * Uses window.Kiro (kiro.js) for the robot model and drawing, and window.katex
 * for typesetting when it is present. Without KaTeX the plain-text equations show.
 */
(function (root, factory) {
  var K = root.Kiro || (typeof require === 'function' ? require('./kiro.js') : null);
  var C = root.RJContent || (typeof require === 'function' ? require('./fk-content.js') : null);
  var api = factory(K, C, root);
  root.RJSim = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis, function (K, C, root) {
  'use strict';

  var SIZE = 600;                    // logical canvas size; the backing store is this x devicePixelRatio
  // The base sits at the canvas centre and the view spans +/-18 cm. The arm reaches 14 cm, and the
  // level 3 frame arrows at the hand reach 16.6 cm, so the view must be wider than the reach.
  var VIEW_HALF_CM = 18;
  var ORIGIN = SIZE / 2;             // canvas pixel of the base (world 0, 0)
  var SCALE = SIZE / (2 * VIEW_HALF_CM); // px per cm
  var REACH_CM = 14;                 // L1 8 + L2 6
  var AXIS_CM = 17;                  // axis arrows run to here
  var TICK_CM = [-16, -12, -8, -4, 4, 8, 12, 16];
  var GRID_STEP_CM = 2;
  var TRAIL_MAX = 150;
  var counter = 0;

  var PRESETS = [
    { label: 'Standard example (30°, 60°)', t1: 30, t2: 60 },
    { label: 'Challenge #2 (0°, 90°)', t1: 0, t2: 90 },
    { label: 'Home (0°, 0°)', t1: 0, t2: 0 }
  ];

  var NOTES = {
    1: 'Turn the shoulder and the elbow, and watch the hand. The dashed trail shows where the hand has been.',
    2: 'x and y come from sine and cosine. Link 1 uses θ₁. Link 2 uses θ₁ + θ₂, because θ₂ is measured from link 1.',
    3: 'Each link is a frame: a rotation, then a move along the link. Multiplying the frames gives 0T2, and its last column is the hand position.'
  };

  var LEVEL_NAMES = {
    1: 'Level 1: Discover',
    2: 'Level 2: Calculate',
    3: 'Level 3: Understand'
  };

  function fmt(v) { return C.fmt(v); }
  function minusSign(s) { return s.replace(/^-/, '−'); }
  // Signed term for equations. ASCII minus so KaTeX reads it.
  function signedTerm(v) { return v < 0 ? '- ' + fmt(-v) : '+ ' + fmt(v); }
  function deg(v) { return v + '°'; }

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function escapeAttr(s) {
    return escapeHtml(s).replace(/"/g, '&quot;');
  }

  function describePosition(x, y) {
    var parts = [];
    if (Math.abs(x) >= 0.005) parts.push(fmt(Math.abs(x)) + ' cm ' + (x > 0 ? 'right' : 'left'));
    if (Math.abs(y) >= 0.005) parts.push(fmt(Math.abs(y)) + ' cm ' + (y > 0 ? 'up' : 'down'));
    if (!parts.length) return 'The hand is at the base.';
    return 'The hand is ' + parts.join(' and ') + ' of the base.';
  }

  // A line of maths: KaTeX source in data-tex, plain-text fallback inside.
  function mathBlock(tex, text) {
    return '<div class="math-line" data-tex="' + escapeAttr(tex) + '">' + escapeHtml(text) + '</div>';
  }

  // Level 2: the trig equations with the live values substituted.
  function equationsHtml(t1, t2, h) {
    var L1 = K.L1, L2 = K.L2;
    var a = L1 * Math.cos(t1 * K.DEG), b = L2 * Math.cos((t1 + t2) * K.DEG);
    var c = L1 * Math.sin(t1 * K.DEG), d = L2 * Math.sin((t1 + t2) * K.DEG);
    var sum = t1 + t2;
    var orient = K.normDeg(sum);
    var lines = [
      mathBlock('x = L_1\\cos\\theta_1 + L_2\\cos(\\theta_1+\\theta_2)',
        'x = L₁ cos θ₁ + L₂ cos(θ₁ + θ₂)'),
      mathBlock('x = 8\\cos ' + t1 + '^\\circ + 6\\cos ' + sum + '^\\circ',
        'x = 8 cos ' + deg(t1) + ' + 6 cos ' + deg(sum)),
      mathBlock('x = ' + fmt(a) + ' ' + signedTerm(b) + ' = ' + fmt(h.x) + '\\ \\text{cm}',
        'x = ' + fmt(a) + ' ' + signedTerm(b) + ' = ' + fmt(h.x) + ' cm'),
      mathBlock('y = L_1\\sin\\theta_1 + L_2\\sin(\\theta_1+\\theta_2)',
        'y = L₁ sin θ₁ + L₂ sin(θ₁ + θ₂)'),
      mathBlock('y = 8\\sin ' + t1 + '^\\circ + 6\\sin ' + sum + '^\\circ',
        'y = 8 sin ' + deg(t1) + ' + 6 sin ' + deg(sum)),
      mathBlock('y = ' + fmt(c) + ' ' + signedTerm(d) + ' = ' + fmt(h.y) + '\\ \\text{cm}',
        'y = ' + fmt(c) + ' ' + signedTerm(d) + ' = ' + fmt(h.y) + ' cm'),
      mathBlock('\\varphi = \\theta_1 + \\theta_2 = ' + orient + '^\\circ',
        'orientation φ = θ₁ + θ₂ = ' + orient + '°')
    ];
    return '<div class="equations">' + lines.join('') + '</div>';
  }

  // Level 3: one matrix as a table. Cells carry the 2-decimal value in data-v.
  function matrixTable(label, T) {
    var rows = T.map(function (row) {
      return '<tr>' + row.map(function (v) {
        return '<td data-v="' + fmt(v) + '">' + minusSign(fmt(v)) + '</td>';
      }).join('') + '</tr>';
    }).join('');
    return '<figure class="matrix-block"><figcaption>' + label + '</figcaption>' +
      '<table class="matrix" aria-label="' + label + '"><tbody>' + rows + '</tbody></table></figure>';
  }

  function level3Html(st, h) {
    var m = K.fkMatrices(st.t1, st.t2);
    var orient = K.fromMatrix(m.T02).orientation;
    return '<div class="readout-block">' +
      '<p class="readout-line">Frames are drawn at the base (0), the elbow (1) and the hand (2).</p>' +
      '<p class="readout-line">The product is <span class="math-inline" data-tex="{}^0T_2 = {}^0T_1 \\times {}^1T_2">⁰T₂ = ⁰T₁ × ¹T₂</span>.</p>' +
      '</div>' +
      '<div class="matrix-row">' +
      matrixTable('⁰T₁ = Rot(θ₁) · Trans(L₁, 0)', m.T01) +
      matrixTable('¹T₂ = Rot(θ₂) · Trans(L₂, 0)', m.T12) +
      matrixTable('⁰T₂ = ⁰T₁ · ¹T₂', m.T02) +
      '</div>' +
      '<p class="readout-line"><strong>Position</strong> is the last column of ⁰T₂: (' + fmt(h.x) + ', ' + fmt(h.y) + ') cm.</p>' +
      '<p class="readout-line"><strong>Orientation</strong> is the angle of the rotation block: ' + fmt(orient) + '°.</p>';
  }

  function level1Html(st, h) {
    return '<p class="readout-main">' + describePosition(h.x, h.y) + '</p>' +
      '<p class="readout-line">Position (x, y) = (' + fmt(h.x) + ', ' + fmt(h.y) + ') cm.</p>' +
      '<p class="readout-line">Orientation: ' + fmt(h.orientation) + '° anticlockwise from the X axis.</p>';
  }

  function level2Html(st, h) {
    return '<p class="readout-line">Position (x, y) = (' + fmt(h.x) + ', ' + fmt(h.y) + ') cm.</p>' +
      equationsHtml(st.t1, st.t2, h);
  }

  function renderMath(el) {
    if (!root.katex) return;
    var nodes = el.querySelectorAll('[data-tex]');
    for (var i = 0; i < nodes.length; i++) {
      try {
        root.katex.render(nodes[i].getAttribute('data-tex'), nodes[i], { throwOnError: false });
      } catch (e) {
        // Keep the plain-text fallback.
      }
    }
  }

  // World cm to canvas pixels in SIZE units. Same mapping kiro.js uses for the arm (ox, oy, scale).
  function toPixel(x, y) {
    return [ORIGIN + x * SCALE, ORIGIN - y * SCALE];
  }

  function segment(ctx, p, q, color, width) {
    ctx.beginPath();
    ctx.moveTo(p[0], p[1]);
    ctx.lineTo(q[0], q[1]);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  // Graph paper, the reach circle, both axes across the whole view, and tick labels on both sides
  // of zero. kiro.js's own graph only labels positive ticks, so the simulator draws the graph itself
  // and asks kiro.js for the arm only (drawKiro with no graph option).
  function drawWorkspace(ctx) {
    var v, p, q, text, r, ang, pt;
    var muted = K.COLORS.muted;
    var lim = VIEW_HALF_CM;

    for (v = -16; v <= 16; v += GRID_STEP_CM) {
      segment(ctx, toPixel(v, -lim), toPixel(v, lim), K.COLORS.grid, 1);
      segment(ctx, toPixel(-lim, v), toPixel(lim, v), K.COLORS.grid, 1);
    }

    // Reach: every point the hand can reach is inside this circle.
    ctx.beginPath();
    ctx.arc(ORIGIN, ORIGIN, REACH_CM * SCALE, 0, Math.PI * 2);
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = muted;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.setLineDash([]);
    ang = -60 * K.DEG;
    r = REACH_CM * SCALE + 10;
    pt = [ORIGIN + r * Math.cos(ang), ORIGIN - r * Math.sin(ang)];
    K.label(ctx, 'reach 14 cm', pt[0], pt[1], { align: 'left', size: 22, color: muted, weight: '400', kind: 'axis-label' });

    p = toPixel(-AXIS_CM, 0);
    q = toPixel(AXIS_CM, 0);
    K.arrow(ctx, p[0], p[1], q[0], q[1], K.COLORS.axis, 3, 14);
    p = toPixel(0, -AXIS_CM);
    q = toPixel(0, AXIS_CM);
    K.arrow(ctx, p[0], p[1], q[0], q[1], K.COLORS.axis, 3, 14);

    TICK_CM.forEach(function (t) {
      text = t < 0 ? '\u2212' + (-t) : String(t);
      p = toPixel(t, 0);
      segment(ctx, [p[0], p[1] - 5], [p[0], p[1] + 5], K.COLORS.axis, 2);
      K.label(ctx, text, p[0], p[1] + 20, { align: 'center', size: 22, color: muted, weight: '400', kind: 'axis-label' });
      p = toPixel(0, t);
      segment(ctx, [p[0] - 5, p[1]], [p[0] + 5, p[1]], K.COLORS.axis, 2);
      K.label(ctx, text, p[0] - 14, p[1], { align: 'right', size: 22, color: muted, weight: '400', kind: 'axis-label' });
    });

    p = toPixel(AXIS_CM, 0);
    K.label(ctx, 'x (cm)', p[0] - 2, p[1] - 18, { align: 'right', size: 24, color: muted, weight: '400', kind: 'axis-label' });
    p = toPixel(0, AXIS_CM);
    K.label(ctx, 'y (cm)', p[0] + 12, p[1] + 6, { align: 'left', size: 24, color: muted, weight: '400', kind: 'axis-label' });
  }

  function joint(id, key, title, help) {
    return '<div class="joint joint-' + key + '">' +
      '<label class="joint-label" for="' + id + '-' + key + '-range">' + title + '</label>' +
      '<div class="joint-inputs">' +
      '<input type="range" id="' + id + '-' + key + '-range" min="-180" max="180" step="1" aria-describedby="' + id + '-' + key + '-help">' +
      '<input type="number" id="' + id + '-' + key + '-num" class="angle-num" min="-180" max="180" step="1" aria-label="' + title + ' in degrees">' +
      '<span class="unit" aria-hidden="true">°</span>' +
      '</div>' +
      '<p class="help" id="' + id + '-' + key + '-help">' + help + '</p>' +
      '</div>';
  }

  function mount(el, opts) {
    opts = opts || {};
    var id = 'fk' + (++counter);
    var st = {
      t1: opts.t1 !== undefined ? opts.t1 : 30,
      t2: opts.t2 !== undefined ? opts.t2 : 60,
      level: opts.level || 1,
      trail: []
    };
    var toggle = !!opts.showLevelToggle;

    var levelToggle = '';
    if (toggle) {
      levelToggle = '<fieldset class="level-toggle"><legend>Readout</legend>' +
        [1, 2, 3].map(function (l) {
          return '<label class="radio-pill"><input type="radio" name="' + id + '-level" value="' + l + '"' +
            (l === st.level ? ' checked' : '') + '> ' + LEVEL_NAMES[l] + '</label>';
        }).join('') +
        '</fieldset>';
    }

    el.classList.add('sim');
    el.innerHTML =
      '<div class="sim-stage">' +
      '<canvas class="sim-canvas" width="' + SIZE + '" height="' + SIZE + '" role="img"></canvas>' +
      '</div>' +
      '<div class="sim-panel">' +
      '<div class="presets" role="group" aria-label="Preset poses">' +
      PRESETS.map(function (p, i) {
        return '<button type="button" class="btn ghost" data-preset="' + i + '">' + p.label + '</button>';
      }).join('') +
      '</div>' +
      joint(id, 't1', 'θ₁ shoulder angle', 'Turns link 1 (blue) about the base.') +
      joint(id, 't2', 'θ₂ elbow angle', 'Bends link 2 (orange) relative to link 1.') +
      levelToggle +
      '<div class="readout" aria-live="polite"></div>' +
      '<button type="button" class="btn ghost small" data-clear>Clear trail</button>' +
      '</div>' +
      '<p class="sim-note"></p>';

    var canvas = el.querySelector('canvas');
    var rawCtx = canvas.getContext('2d');
    var ctx = rawCtx;
    var backingPx = 0;
    var readout = el.querySelector('.readout');
    var note = el.querySelector('.sim-note');
    var clearBtn = el.querySelector('[data-clear]');
    var r1 = el.querySelector('#' + id + '-t1-range');
    var n1 = el.querySelector('#' + id + '-t1-num');
    var r2 = el.querySelector('#' + id + '-t2-range');
    var n2 = el.querySelector('#' + id + '-t2-num');

    function handPoint() { return K.fkTrig(st.t1, st.t2); }

    function syncInputs() {
      r1.value = st.t1;
      n1.value = st.t1;
      r2.value = st.t2;
      n2.value = st.t2;
    }

    // Keep the backing store at CSS size x devicePixelRatio, so the arm is sharp on high-DPI screens.
    // The drawing code keeps working in SIZE units through the transform, so its layout does not change.
    // Returns true when the size changed.
    function fitBacking() {
      var cssW = canvas.getBoundingClientRect().width;
      if (!cssW) return false;
      var dpr = (root.devicePixelRatio || 1);
      var px = Math.max(1, Math.round(cssW * dpr));
      if (px === backingPx) return false;
      backingPx = px;
      canvas.width = px;
      canvas.height = px;
      rawCtx.setTransform(px / SIZE, 0, 0, px / SIZE, 0, 0);
      return true;
    }

    function render() {
      var h = handPoint();
      ctx.clearRect(0, 0, SIZE, SIZE);
      drawWorkspace(ctx);
      K.drawKiro(ctx, {
        ox: ORIGIN,
        oy: ORIGIN,
        scale: SCALE,
        theta1: st.t1,
        theta2: st.t2,
        frames: st.level === 3,
        trail: st.level === 1 ? st.trail : null,
        face: {}
      });
      canvas.setAttribute('aria-label', 'Kiro\'s arm with shoulder ' + st.t1 + '° and elbow ' + st.t2 +
        '°. Hand at (' + fmt(h.x) + ', ' + fmt(h.y) + ') cm.');

      var html = st.level === 1 ? level1Html(st, h) : st.level === 2 ? level2Html(st, h) : level3Html(st, h);
      readout.innerHTML = html;
      renderMath(readout);
      note.textContent = NOTES[st.level];
      clearBtn.hidden = st.level !== 1;
    }

    function clamp(v) {
      v = Math.round(Number(v));
      if (isNaN(v)) return null;
      return Math.max(-180, Math.min(180, v));
    }

    function recordTrail() {
      var h = handPoint();
      var last = st.trail[st.trail.length - 1];
      if (!last || Math.abs(last.x - h.x) > 0.001 || Math.abs(last.y - h.y) > 0.001) {
        st.trail.push({ x: h.x, y: h.y });
        if (st.trail.length > TRAIL_MAX) st.trail.shift();
      }
    }

    function announce() {
      if (typeof document === 'undefined' || typeof CustomEvent === 'undefined') return;
      var h = handPoint();
      document.dispatchEvent(new CustomEvent('rj:pose', {
        detail: { theta1: st.t1, theta2: st.t2, x: h.x, y: h.y, orientation: h.orientation, level: st.level }
      }));
    }

    function setAngles(a, b, notify) {
      if (a !== null && a !== undefined) st.t1 = a;
      if (b !== null && b !== undefined) st.t2 = b;
      syncInputs();
      recordTrail();
      render();
      if (notify) announce();
    }

    r1.addEventListener('input', function () { setAngles(clamp(r1.value), null, true); });
    r2.addEventListener('input', function () { setAngles(null, clamp(r2.value), true); });
    n1.addEventListener('change', function () {
      var v = clamp(n1.value);
      if (v !== null) setAngles(v, null, true); else syncInputs();
    });
    n2.addEventListener('change', function () {
      var v = clamp(n2.value);
      if (v !== null) setAngles(null, v, true); else syncInputs();
    });

    el.querySelectorAll('[data-preset]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = PRESETS[Number(b.getAttribute('data-preset'))];
        setAngles(p.t1, p.t2, true);
      });
    });

    clearBtn.addEventListener('click', function () {
      st.trail = [];
      recordTrail();
      render();
    });

    el.querySelectorAll('input[type="radio"]').forEach(function (rb) {
      rb.addEventListener('change', function () {
        if (rb.checked) {
          st.level = Number(rb.value);
          render();
        }
      });
    });

    syncInputs();
    recordTrail();
    fitBacking();
    render();

    // Watch the stage, not the canvas: a canvas size change would notify its own observer again.
    // Redraws are coalesced to one per frame, and only when the backing store size actually changed.
    var resizePending = false;
    function onResize() {
      if (resizePending) return;
      resizePending = true;
      var go = function () {
        resizePending = false;
        if (fitBacking()) render();
      };
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(go); else go();
    }
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(onResize).observe(el.querySelector('.sim-stage'));
    } else if (root.addEventListener) {
      root.addEventListener('resize', onResize);
    }

    return {
      set: function (a, b) { setAngles(a, b, false); },
      state: st
    };
  }

  return {
    mount: mount,
    PRESETS: PRESETS,
    describePosition: describePosition,
    view: {
      size: SIZE,
      origin: ORIGIN,
      scale: SCALE,
      halfCm: VIEW_HALF_CM,
      reachCm: REACH_CM,
      toPixel: toPixel
    }
  };
});
