/*
 * RoboJourney Kiro character: the arm from kiro.js with a face on its base,
 * plus scripted speech bubbles. No AI and no network: every line is in fk-content.js.
 *
 * Mounts into [data-kiro="home" | "sim" | "1" | "2" | "3"]. Kiro:
 *   - greets when the page loads,
 *   - comments when the owner moves the simulator (event 'rj:pose'),
 *   - reacts to right and wrong challenge answers (event 'rj:answer'),
 *   - gives the next hint when clicked or when its button is pressed.
 */
(function (root, factory) {
  var K = root.Kiro || (typeof require === 'function' ? require('./kiro.js') : null);
  var C = root.RJContent || (typeof require === 'function' ? require('./fk-content.js') : null);
  root.RJKiro = factory(K, C, root);
  if (typeof module !== 'undefined' && module.exports) module.exports = root.RJKiro;
})(typeof window !== 'undefined' ? window : globalThis, function (K, C, root) {
  'use strict';

  var SIZE = 220;
  var SPEAK_GAP_MS = 1500;
  var BLINK_PERIOD_MS = 3400;
  var BLINK_MS = 140;
  var TALK_MS = 1600;
  var MOUTH_PERIOD_MS = 45;

  function now() {
    return root.performance && root.performance.now ? root.performance.now() : Date.now();
  }

  function mount(el, key) {
    var lines = C.KIRO[key] || C.KIRO.home;
    el.classList.add('kiro-panel');
    el.innerHTML =
      '<div class="kiro-figure">' +
      '<canvas width="' + SIZE + '" height="' + SIZE + '" role="img" aria-label="Kiro, a two-link robot arm. Select the button for a hint."></canvas>' +
      '</div>' +
      '<div class="kiro-speech">' +
      '<p class="bubble" aria-live="polite"></p>' +
      '<button type="button" class="btn ghost small" data-hint>Ask Kiro for a hint</button>' +
      '</div>';

    var canvas = el.querySelector('canvas');
    var ctx = canvas.getContext('2d');
    var bubble = el.querySelector('.bubble');
    var hintBtn = el.querySelector('[data-hint]');
    var state = { talkUntil: 0, lastSpoke: -Infinity, hint: 0, pick: 0 };

    // Quiet comments (from slider moves) wait for the gap to pass, then show the
    // latest pending line, so the final slider position is always commented on.
    var pending = null;
    var pendingTimer = null;

    function say(text, force) {
      var t = now();
      var wait = SPEAK_GAP_MS - (t - state.lastSpoke);
      if (force || wait <= 0) {
        pending = null;
      } else {
        pending = text;
        if (!pendingTimer) {
          pendingTimer = root.setTimeout(function () {
            pendingTimer = null;
            if (pending !== null) {
              var p = pending;
              pending = null;
              say(p, false);
            }
          }, wait);
        }
        return;
      }
      state.lastSpoke = t;
      state.talkUntil = t + TALK_MS;
      bubble.textContent = text;
    }

    function nextHint() {
      var hints = lines.hints || [];
      if (!hints.length) return;
      say(hints[state.hint % hints.length], true);
      state.hint++;
    }

    function pickLine(list) {
      if (!list || !list.length) return null;
      var line = list[state.pick % list.length];
      state.pick++;
      return line;
    }

    function draw() {
      var t = now();
      var blink = (t % BLINK_PERIOD_MS) < BLINK_MS ? 1 : 0;
      var talk = t < state.talkUntil ? 0.5 + 0.5 * Math.sin(t / MOUTH_PERIOD_MS) : 0;
      ctx.clearRect(0, 0, SIZE, SIZE);
      K.drawKiro(ctx, {
        ox: 90,
        oy: 190,
        scale: 11,
        theta1: 60,
        theta2: -60,
        face: { blink: blink, talk: talk }
      });
    }

    hintBtn.addEventListener('click', nextHint);
    canvas.addEventListener('click', nextHint);

    if (typeof document !== 'undefined') {
      // The simulator and challenges dispatch these on document (they do not bubble).
      document.addEventListener('rj:pose', function (ev) {
        say(C.poseComment(ev.detail), false);
      });
      document.addEventListener('rj:answer', function (ev) {
        var d = ev.detail;
        if (d.correct) say(pickLine(lines.right) || 'Correct!', true);
        else say(pickLine(lines.wrong) || 'Not quite. Watch me move.', true);
      });
    }

    say(lines.greet, true);
    draw();
    root.setInterval(draw, 80);
    return { say: say };
  }

  return { mount: mount };
});
