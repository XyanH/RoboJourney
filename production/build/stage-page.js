'use strict';
// Opens the stage page for one video at a fixed layout. Used by still.js and docs.js.
// Frames come from Stage.renderFrame(t), so a still is identical to the same frame in the MP4.
const path = require('path');
const lib = require('./lib');
const { cachePathFor, DEFAULT_VOICE } = require('../tts/fish');
const fs = require('fs');

const durations = new Map();
function durationOf(text) {
  if (!durations.has(text)) {
    const file = cachePathFor(text, DEFAULT_VOICE);
    if (!fs.existsSync(file)) throw new Error(`Missing narration for "${text.slice(0, 60)}...". Run: npm run tts`);
    durations.set(text, lib.probeDuration(file));
  }
  return durations.get(text);
}

// Layout for the whole video (all scenes), so global times match the MP4.
function fullLayout(n) {
  return lib.buildLayout(lib.loadSpec(n), durationOf);
}

async function openStage(browser, n, layout) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(60000);
  const url = 'file://' + path.join(lib.ROOT, 'production', 'render', 'stage.html');
  await page.goto(url, { waitUntil: 'load' });
  await page.addScriptTag({ path: lib.specFile(n) });
  await page.evaluate((lay) => window.Stage.init(window.VIDEO_SPEC, lay), layout);
  await page.evaluate(() => document.fonts && document.fonts.ready);
  return page;
}

module.exports = { durationOf, fullLayout, openStage };
