/*
 * RoboJourney page start-up. Runs on every page after the component scripts load.
 * Each page declares what it needs with data attributes:
 *   [data-youtube="1|2|3"]   a "Watch on YouTube" link, filled from RJContent.CONFIG
 *   video[data-video]        local MP4 with a friendly message if it cannot load
 *   [data-fk-sim]            the forward kinematics simulator
 *   [data-challenges="1|2|3"] the three mini challenges for a level
 *   [data-kiro="key"]        the Kiro panel (key: home, sim, 1, 2, 3)
 *   [data-tex]               a formula typeset by KaTeX when it is present
 */
(function () {
  'use strict';

  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  function typesetMath() {
    if (!window.katex) return;
    document.querySelectorAll('[data-tex]').forEach(function (el) {
      if (el.closest('.sim')) return; // the simulator typesets its own readout
      try {
        window.katex.render(el.getAttribute('data-tex'), el, { throwOnError: false, displayMode: el.tagName === 'DIV' });
      } catch (e) {
        // Keep the plain text fallback.
      }
    });
  }

  function wireVideos() {
    document.querySelectorAll('video[data-video]').forEach(function (v) {
      var note = document.getElementById(v.getAttribute('data-missing'));
      function fallback() {
        v.hidden = true;
        if (note) note.hidden = false;
      }
      v.addEventListener('error', fallback);
      if (v.error) fallback(); // the error may already have happened during parsing
    });
  }

  function wireYouTube() {
    var C = window.RJContent;
    document.querySelectorAll('[data-youtube]').forEach(function (a) {
      var url = C.CONFIG.youtube[a.getAttribute('data-youtube')];
      a.setAttribute('href', url);
      if (/TODO/.test(url)) a.title = 'Placeholder link. Set the real unlisted link in assets/js/fk-content.js.';
    });
  }

  ready(function () {
    var C = window.RJContent;
    if (!C) return;

    wireYouTube();
    wireVideos();
    typesetMath();

    document.querySelectorAll('[data-fk-sim]').forEach(function (el) {
      window.RJSim.mount(el, {
        level: Number(el.getAttribute('data-level')) || 1,
        showLevelToggle: el.getAttribute('data-toggle') === 'yes'
      });
    });

    document.querySelectorAll('[data-kiro]').forEach(function (el) {
      window.RJKiro.mount(el, el.getAttribute('data-kiro'));
    });

    document.querySelectorAll('[data-challenges]').forEach(function (el) {
      window.RJChallenges.mount(el, Number(el.getAttribute('data-challenges')));
    });

    var check = C.selfCheck();
    if (check.ok) {
      console.info('RoboJourney self-check: all ' + check.total + ' challenges match kiro.js.');
    } else {
      console.warn('RoboJourney self-check failed:\n' + check.failures.join('\n'));
    }
  });
})();
