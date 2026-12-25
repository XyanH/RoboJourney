/*
 * RoboJourney mini challenges: Predict, Observe, Explain.
 *
 * Predict: the learner picks one option and locks it in.
 * Observe: Kiro's arm moves from the start pose to the real result.
 * Explain: a verdict, the explanation for the learner's choice (if wrong), and
 *          the explanation of the right answer.
 *
 * Mounts into [data-challenges] for one level. Questions and explanations come
 * from fk-content.js. Dispatches 'rj:answer' on document with {id, correct, level}.
 */
(function (root, factory) {
  var K = root.Kiro || (typeof require === 'function' ? require('./kiro.js') : null);
  var C = root.RJContent || (typeof require === 'function' ? require('./fk-content.js') : null);
  root.RJChallenges = factory(K, C, root);
  if (typeof module !== 'undefined' && module.exports) module.exports = root.RJChallenges;
})(typeof window !== 'undefined' ? window : globalThis, function (K, C, root) {
  'use strict';

  var W = 360, H = 360;
  // Base at the canvas centre. The reach is 14 cm, so 14 cm plus the hand radius (about 1 cm) fits
  // within 180 px at 11.25 px per cm, for every shoulder and elbow angle.
  var SCALE = 11.25;
  var OX = W / 2, OY = H / 2;
  var ANIM_MS = 1400;
  var counter = 0;

  var reduceMotion = typeof window !== 'undefined' && window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var LETTER_NAMES = { A: 'A', B: 'B', C: 'C', D: 'D' };

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function matrixHtml(M) {
    var rows = M.map(function (row) {
      return '<tr>' + row.map(function (v) {
        var s = C.fmt(v).replace(/^-/, '−');
        return '<td>' + s + '</td>';
      }).join('') + '</tr>';
    }).join('');
    return '<table class="matrix matrix-static" aria-label="Transformation matrix 0T2 for the blueprint challenge">' +
      '<tbody>' + rows + '</tbody></table>';
  }

  function sourceTag(c) {
    return c.source === 'blueprint' ? 'From the blueprint' : 'New for this level';
  }

  function cardHtml(c, index, total) {
    var name = 'ch-' + c.id + '-' + (++counter);
    var optionsHtml = c.options.map(function (o) {
      return '<label class="option">' +
        '<input type="radio" name="' + name + '" value="' + o.key + '">' +
        '<span><strong>' + LETTER_NAMES[o.key] + '.</strong> ' + esc(o.text) + '</span>' +
        '</label>';
    }).join('');
    return '<article class="challenge" id="challenge-' + c.id + '" data-id="' + c.id + '">' +
      '<header class="challenge-head">' +
      '<h3>Challenge ' + (index + 1) + ' of ' + total + ' <span class="tag">' + sourceTag(c) + '</span></h3>' +
      '</header>' +
      '<form class="challenge-form" novalidate>' +
      '<fieldset class="challenge-options">' +
      '<legend>' + esc(c.question) + '</legend>' +
      (c.matrix ? matrixHtml(c.matrix) : '') +
      '<div class="options">' + optionsHtml + '</div>' +
      '</fieldset>' +
      '<p class="form-error" role="alert" hidden>Choose one answer before you lock it in.</p>' +
      '<button type="submit" class="btn">Lock in my prediction</button>' +
      '</form>' +
      '<section class="observe" hidden aria-labelledby="obs-' + c.id + '">' +
      '<h4 id="obs-' + c.id + '" tabindex="-1">Observe</h4>' +
      '<canvas class="challenge-canvas" width="' + W + '" height="' + H + '" role="img" aria-label="Kiro\'s arm moving to the answer"></canvas>' +
      '<p class="caption"></p>' +
      '</section>' +
      '<section class="explain" hidden aria-labelledby="exp-' + c.id + '">' +
      '<h4 id="exp-' + c.id + '" tabindex="-1">Explain</h4>' +
      '<p class="verdict"></p>' +
      '<p class="why"></p>' +
      '<p class="explanation"></p>' +
      '<button type="button" class="btn ghost retry">Try again</button>' +
      '</section>' +
      '</article>';
  }

  function drawPose(ctx, t1, t2) {
    ctx.clearRect(0, 0, W, H);
    ctx.beginPath();
    ctx.moveTo(20, OY);
    ctx.lineTo(W - 20, OY);
    ctx.strokeStyle = K.COLORS.grid;
    ctx.lineWidth = 2;
    ctx.stroke();
    K.drawKiro(ctx, { ox: OX, oy: OY, scale: SCALE, theta1: t1, theta2: t2, face: {} });
  }

  function animate(ctx, from, to, done) {
    if (reduceMotion || !window.requestAnimationFrame) {
      drawPose(ctx, to.theta1, to.theta2);
      done();
      return;
    }
    var t0 = null;
    function frame(ts) {
      if (t0 === null) t0 = ts;
      var u = Math.min(1, (ts - t0) / ANIM_MS);
      var e = u * u * (3 - 2 * u); // ease in and out
      drawPose(ctx,
        from.theta1 + (to.theta1 - from.theta1) * e,
        from.theta2 + (to.theta2 - from.theta2) * e);
      if (u < 1) window.requestAnimationFrame(frame);
      else done();
    }
    window.requestAnimationFrame(frame);
  }

  function setupCard(card, c) {
    var form = card.querySelector('form');
    var error = card.querySelector('.form-error');
    var observe = card.querySelector('.observe');
    var explain = card.querySelector('.explain');
    var canvas = card.querySelector('canvas');
    var ctx = canvas.getContext('2d');
    var caption = card.querySelector('.caption');
    var verdict = card.querySelector('.verdict');
    var why = card.querySelector('.why');
    var explanation = card.querySelector('.explanation');
    var retry = card.querySelector('.retry');
    var obsHead = observe.querySelector('h4');
    var expHead = explain.querySelector('h4');

    drawPose(ctx, c.start.theta1, c.start.theta2);

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var chosen = form.querySelector('input:checked');
      if (!chosen) {
        error.hidden = false;
        return;
      }
      error.hidden = true;
      form.querySelectorAll('input, button').forEach(function (n) { n.disabled = true; });
      var picked = chosen.value;
      observe.hidden = false;
      caption.textContent = '';
      drawPose(ctx, c.start.theta1, c.start.theta2);
      animate(ctx, c.start, c.demo, function () {
        caption.textContent = c.observe;
        obsHead.focus();
        showExplain(picked);
      });
    });

    function showExplain(picked) {
      var key = C.answerOf(c);
      var correct = picked === key;
      var chosenOpt = c.options.filter(function (o) { return o.key === picked; })[0];
      var rightOpt = c.options.filter(function (o) { return o.key === key; })[0];
      verdict.textContent = correct
        ? 'Correct. You predicted ' + key + ' (' + rightOpt.text + ').'
        : 'Not quite. You predicted ' + picked + ' (' + chosenOpt.text + '). The answer is ' + key + ' (' + rightOpt.text + ').';
      why.textContent = correct ? '' : chosenOpt.why;
      explanation.textContent = c.explain;
      explain.hidden = false;
      expHead.focus();
      document.dispatchEvent(new CustomEvent('rj:answer', {
        detail: { id: c.id, level: c.level, correct: correct }
      }));
    }

    retry.addEventListener('click', function () {
      form.querySelectorAll('input, button').forEach(function (n) { n.disabled = false; });
      form.querySelectorAll('input').forEach(function (n) { n.checked = false; });
      observe.hidden = true;
      explain.hidden = true;
      drawPose(ctx, c.start.theta1, c.start.theta2);
      form.querySelector('input').focus();
    });
  }

  function mount(el, level) {
    var list = C.CHALLENGES.filter(function (c) { return c.level === level; });
    el.classList.add('challenges');
    el.innerHTML = list.map(function (c, i) { return cardHtml(c, i, list.length); }).join('');
    var cards = el.querySelectorAll('.challenge');
    cards.forEach(function (card, i) { setupCard(card, list[i]); });
  }

  return { mount: mount, view: { W: W, H: H, OX: OX, OY: OY, SCALE: SCALE } };
});
