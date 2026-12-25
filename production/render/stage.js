/*
 * Stage runtime. Draws the frame for a given video time t, deterministically.
 * Used by production/build/render.js (frames for the MP4) and by docs.js (storyboard stills).
 *
 * Scene API (see production/videos/*.js):
 *   draw(c, t, T) is called each frame with c = drawing helpers, t = scene-local seconds,
 *   T = timeline helpers keyed by item id:
 *     T.start(id), T.end(id)  scene-local seconds of an item
 *     T.p(id)                 0..1 progress through an item (clamped)
 *     T.started(id)           true once an item has begun
 *     T.speaking()            true while any narration line is playing
 *   overlays: [{ html | tex, x, y, w, h, from, to, cls, style }] shown between item ids
 *   or scene-local seconds. Text cards use the CSS classes in stage.html.
 */
(function (global) {
  'use strict';

  var K = global.Kiro;
  var W = 1920;
  var H = 1080;
  var FADE = 0.3;
  var FONT = K.FONT;
  var SUB_BOTTOM = 36; // matches #sub in stage.html
  var SUB_MARGIN = 16; // gap kept between the subtitle box and the content above it
  var HEADER_H = 84; // matches #hdr in stage.html
  var st = {
    layout: null,
    spec: null,
    scenes: [],
    cues: [],
    total: 0,
    cur: -1,
    canvas: null,
    ctx: null,
    ovLayer: null,
    hdr: null,
    bar: null,
    sub: null,
    subText: null,
    safeTop: 0,
    lastShapes: []
  };

  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }
  function ease(p) {
    p = clamp(p, 0, 1);
    return p * p * (3 - 2 * p);
  }
  function lerp(a, b, p) {
    return a + (b - a) * p;
  }
  function $(id) {
    return document.getElementById(id);
  }

  // Resolves an overlay time reference. Item ids map to start or end; numbers are scene-local seconds.
  function resolveRef(ref, scene, edge, fallback) {
    if (ref === undefined || ref === null) return fallback;
    if (typeof ref === 'number') return ref;
    var item = scene.byId[ref];
    if (!item) throw new Error('overlay refers to unknown item "' + ref + '" in scene ' + scene.id);
    return edge === 'end' ? item.end : item.start;
  }

  function makeOverlay(o, scene) {
    var el = document.createElement('div');
    el.className = 'ov ' + (o.cls || '');
    el.style.left = o.x + 'px';
    el.style.top = o.y + 'px';
    if (o.w) el.style.width = o.w + 'px';
    if (o.h) el.style.height = o.h + 'px';
    if (o.style) el.style.cssText += ';' + o.style;
    if (o.tex) {
      el.innerHTML = global.katex.renderToString(o.tex, {
        displayMode: o.display !== false,
        throwOnError: false
      });
    } else {
      el.innerHTML = o.html || '';
    }
    st.ovLayer.appendChild(el);
    var text = o.tex ? 'equation ' + o.tex.slice(0, 40) : String(o.html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    return {
      el: el,
      name: text.slice(0, 60),
      from: resolveRef(o.from, scene, 'start', 0),
      to: resolveRef(o.to, scene, 'end', scene.end - scene.start),
      hold: o.to === undefined
    };
  }

  // Height of a two-line subtitle plus its bottom gap and a margin. Content must stay above this line.
  function measureSafeTop() {
    st.sub.textContent = 'Ag\nAg';
    var h = st.sub.getBoundingClientRect().height;
    st.sub.textContent = '';
    st.subText = '';
    return H - SUB_BOTTOM - h - SUB_MARGIN;
  }

  function init(spec, layout) {
    st.spec = spec;
    st.layout = layout;
    st.total = layout.total;
    st.cues = layout.cues || [];
    st.canvas = $('c');
    st.ctx = st.canvas.getContext('2d');
    st.ovLayer = $('ov');
    st.hdr = $('hdr');
    st.bar = $('bar');
    st.sub = $('sub');
    st.safeTop = measureSafeTop();

    var specById = {};
    spec.scenes.forEach(function (s) {
      specById[s.id] = s;
    });
    st.scenes = layout.scenes.map(function (sl) {
      var ss = specById[sl.id];
      if (!ss) throw new Error('scene missing from spec: ' + sl.id);
      var byId = {};
      sl.items.forEach(function (it) {
        byId[it.id] = it;
      });
      var scene = {
        id: sl.id,
        title: sl.title,
        start: sl.start,
        end: sl.end,
        items: sl.items,
        byId: byId,
        spec: ss,
        overlays: []
      };
      (ss.overlays || []).forEach(function (o) {
        scene.overlays.push(makeOverlay(o, scene));
      });
      return scene;
    });
    st.hdr.querySelector('.brand').textContent = spec.header || '';
    st.ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  function setScene(idx) {
    st.cur = idx;
    st.scenes.forEach(function (sc, i) {
      sc.overlays.forEach(function (ov) {
        ov.el.style.display = i === idx ? 'block' : 'none';
      });
    });
    var sc = st.scenes[idx];
    st.hdr.querySelector('.chapter').textContent = sc.title;
  }

  function updateOverlays(sc, local) {
    sc.overlays.forEach(function (ov) {
      var a = ov.from;
      var b = ov.to;
      var op = 0;
      if (local >= a) {
        op = clamp((local - a) / FADE, 0, 1);
        if (!ov.hold && local >= b) op = 0;
        else if (!ov.hold) op *= clamp((b - local) / FADE, 0, 1);
      }
      ov.el.style.opacity = op.toFixed(3);
      ov.el.style.visibility = op > 0 ? 'visible' : 'hidden';
    });
  }

  function makeTimeline(sc, local) {
    function item(id) {
      var it = sc.byId[id];
      if (!it) throw new Error('scene ' + sc.id + ' has no item "' + id + '"');
      return it;
    }
    return {
      local: local,
      start: function (id) {
        return item(id).start;
      },
      end: function (id) {
        return item(id).end;
      },
      started: function (id) {
        return local >= item(id).start;
      },
      p: function (id) {
        var it = item(id);
        var len = it.end - it.start;
        if (len <= 0) return local >= it.start ? 1 : 0;
        return clamp((local - it.start) / len, 0, 1);
      },
      speaking: function () {
        return sc.items.some(function (it) {
          return it.sayStart !== null && local >= it.sayStart && local < it.sayEnd;
        });
      }
    };
  }

  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function makeApi(c, sc, local, T) {
    var api = {
      ctx: c,
      K: K,
      W: W,
      H: H,
      t: local,
      T: T,
      ease: ease,
      lerp: lerp,
      clamp: clamp,
      face: function () {
        var blink = local % 3.4 > 3.25 ? 1 : 0;
        var talk = T.speaking() ? 0.55 + 0.45 * Math.sin(local * 21) : 0;
        return { blink: blink, talk: talk };
      },
      kiro: function (o) {
        var opts = Object.assign({}, o);
        if (!opts.face) opts.face = api.face();
        return K.drawKiro(c, opts);
      },
      text: function (s, x, y, o) {
        K.label(c, s, x, y, o);
      },
      card: function (x, y, w, h, o) {
        o = o || {};
        K.recordRect('card', 'card', x, y, x + w, y + h);
        c.save();
        rr(c, x, y, w, h, o.r || 22);
        c.fillStyle = o.fill || '#FFFFFF';
        c.fill();
        c.lineWidth = 2;
        c.strokeStyle = o.stroke || '#E5E0D2';
        c.stroke();
        c.restore();
      },
      // Draws a dashed or solid guide line and records it for the layout check.
      line: function (pts, o) {
        o = o || {};
        c.save();
        c.beginPath();
        pts.forEach(function (p, i) {
          if (i === 0) c.moveTo(p[0], p[1]);
          else c.lineTo(p[0], p[1]);
        });
        c.setLineDash(o.dash || []);
        c.strokeStyle = o.color || K.COLORS.muted;
        c.lineWidth = o.width || 4;
        c.stroke();
        c.restore();
        K.recordStroke(o.kind || 'guide', o.name || 'guide', pts, o.width || 4);
      },
      // Countdown ring for a hold item. Shown only while that item is playing.
      countdown: function (cx, cy, r, holdId) {
        var a = T.start(holdId);
        var b = T.end(holdId);
        if (local < a || local >= b) return;
        K.recordRect('countdown', 'countdown', cx - r, cy - r, cx + r, cy + r);
        var rem = b - local;
        var n = Math.min(5, Math.max(1, Math.ceil(rem)));
        var frac = clamp(rem / (b - a), 0, 1);
        c.save();
        c.beginPath();
        c.arc(cx, cy, r, 0, Math.PI * 2);
        c.fillStyle = '#FFFFFF';
        c.fill();
        c.lineWidth = 12;
        c.strokeStyle = '#E5E0D2';
        c.stroke();
        c.beginPath();
        c.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac, false);
        c.strokeStyle = '#7C3AED';
        c.lineWidth = 12;
        c.lineCap = 'round';
        c.stroke();
        c.fillStyle = '#1F2937';
        c.font = 'bold ' + Math.round(r * 1.05) + 'px ' + FONT;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(String(n), cx, cy + 4);
        c.restore();
      }
    };
    return api;
  }

  function subtitleAt(t) {
    var text = '';
    for (var i = 0; i < st.cues.length; i++) {
      var cue = st.cues[i];
      if (t >= cue.start && t < cue.end) {
        text = cue.text;
        break;
      }
    }
    if (text !== st.subText) {
      st.sub.textContent = text;
      st.subText = text;
    }
  }

  // Draws the frame at global time t (seconds). Returns the scene id and local time.
  function renderFrame(t) {
    var idx = 0;
    for (var i = 0; i < st.scenes.length; i++) {
      if (t >= st.scenes[i].start) idx = i;
    }
    var sc = st.scenes[idx];
    var local = clamp(t - sc.start, 0, sc.end - sc.start);
    if (idx !== st.cur) setScene(idx);

    var c = st.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = K.COLORS.paper;
    c.fillRect(0, 0, W, H);

    var T = makeTimeline(sc, local);
    var api = makeApi(c, sc, local, T);
    var shapes = [];
    K.setBoxRecorder(shapes);
    try {
      if (sc.spec.draw) sc.spec.draw(api, local, T);
    } finally {
      K.setBoxRecorder(null);
    }
    st.lastShapes = shapes;
    updateOverlays(sc, local);
    subtitleAt(t);
    st.bar.style.width = (clamp(t / st.total, 0, 1) * 100).toFixed(3) + '%';
    return { scene: sc.id, local: local };
  }

  // Frame at global time t plus the boxes and lines it paints, for the layout check.
  // Overlay boxes are read from the DOM and count only while their window is active.
  function collect(t) {
    var where = renderFrame(t);
    var sc = st.scenes[st.cur];
    var local = where.local;
    var shapes = st.lastShapes.slice();
    sc.overlays.forEach(function (ov) {
      var active = local >= ov.from && (ov.hold || local < ov.to);
      if (!active) return;
      var r = ov.el.getBoundingClientRect();
      shapes.push({ type: 'rect', kind: 'overlay', name: ov.name, x0: r.left, y0: r.top, x1: r.right, y1: r.bottom });
    });
    return {
      scene: where.scene,
      local: local,
      safeTop: st.safeTop,
      headerH: HEADER_H,
      shapes: shapes
    };
  }

  global.Stage = { init: init, renderFrame: renderFrame, collect: collect, ease: ease, lerp: lerp };
})(typeof window !== 'undefined' ? window : globalThis);

