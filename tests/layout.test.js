'use strict';
// Checks timing, subtitle cues and SRT formatting without needing narration audio. Run with: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const lib = require('../production/build/lib.js');

test('cueTexts keeps every cue at 84 characters or fewer and loses no words', () => {
  const text =
    'Now the standard worked example. Link 1 is 8 centimetres, link 2 is 6 centimetres, ' +
    'theta one is 30 degrees, and theta two is 60 degrees. First, theta one plus theta two is 90.';
  const cues = lib.cueTexts(text);
  cues.forEach((c) => assert.ok(c.length <= 84, `cue too long: ${c}`));
  assert.equal(cues.join(' '), text);
});

test('wrapCue breaks long cues into two lines near the middle', () => {
  const wrapped = lib.wrapCue('This is a fairly long subtitle line that should be broken into two balanced lines.');
  const lines = wrapped.split('\n');
  assert.equal(lines.length, 2);
  assert.ok(Math.abs(lines[0].length - lines[1].length) < 20);
});

test('srtTime uses HH:MM:SS,mmm', () => {
  assert.equal(lib.srtTime(0), '00:00:00,000');
  assert.equal(lib.srtTime(61.5), '00:01:01,500');
  assert.equal(lib.srtTime(3723.042), '01:02:03,042');
});

test('buildLayout places items in order and keeps cues inside their scenes', () => {
  const spec = {
    scenes: [
      {
        id: 'a',
        title: 'A',
        items: [
          { id: 'x1', say: 'First line. It has two sentences.' },
          { id: 'hold', hold: 5, say: 'Pause now.' },
        ],
      },
      { id: 'b', title: 'B', items: [{ id: 'y1', say: 'Second scene.' }] },
    ],
  };
  const durations = { 'First line. It has two sentences.': 3, 'Pause now.': 1.5, 'Second scene.': 2 };
  const layout = lib.buildLayout(spec, (t) => durations[t], () => 'fake.mp3');
  const [a, b] = layout.scenes;
  assert.equal(a.items[0].start, 0);
  assert.equal(a.items[1].start, 3.3); // 3 s line plus 0.3 s gap
  assert.ok(Math.abs((a.items[1].end - a.items[1].start) - 5) < 1e-6); // hold is at least its length
  assert.equal(b.start, a.end);
  assert.equal(layout.total, Math.round((b.end) * 1000) / 1000);
  layout.cues.forEach((c) => {
    assert.ok(c.end > c.start, 'cue has positive length');
  });
  const sayCues = layout.cues.filter((c) => c.start >= a.start && c.start < a.end);
  sayCues.forEach((c) => assert.ok(c.end <= a.end + 1e-9));
  assert.equal(layout.audio.length, 3);
  assert.equal(layout.audio[1].at, 3.3);
});
