'use strict';
// Checks each finished video against the production rules: streams, length, size and subtitles.
// Usage: node production/build/check.js            (videos 1 to 3, whichever exist)
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const lib = require('./lib');

const MAX_MB = 90;
const failures = [];
function fail(n, msg) {
  failures.push(`video${n}: ${msg}`);
}

function probe(file) {
  const out = execFileSync(
    'ffprobe',
    ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file],
    { encoding: 'utf8' }
  );
  return JSON.parse(out);
}

// Parses an SRT file into cues: { index, start, end, text } with times in seconds.
function parseSrt(text) {
  const blocks = text.trim().split(/\n\s*\n/);
  return blocks.map((b) => {
    const lines = b.split('\n');
    const m = lines[1].match(/(\d\d):(\d\d):(\d\d),(\d\d\d) --> (\d\d):(\d\d):(\d\d),(\d\d\d)/);
    if (!m) throw new Error('bad SRT timing line: ' + lines[1]);
    const s = (h, mi, se, ms) => Number(h) * 3600 + Number(mi) * 60 + Number(se) + Number(ms) / 1000;
    return {
      index: Number(lines[0]),
      start: s(m[1], m[2], m[3], m[4]),
      end: s(m[5], m[6], m[7], m[8]),
      text: lines.slice(2).join('\n'),
    };
  });
}

const rows = [];
for (const n of [1, 2, 3]) {
  const mp4 = path.join(lib.ROOT, 'assets', `video${n}.mp4`);
  const srt = path.join(lib.ROOT, 'assets', `video${n}.srt`);
  if (!fs.existsSync(mp4)) continue;
  const info = probe(mp4);
  const v = info.streams.find((s) => s.codec_type === 'video');
  const a = info.streams.find((s) => s.codec_type === 'audio');
  const duration = Number(info.format.duration);
  const sizeMb = fs.statSync(mp4).size / 1e6;
  const [num, den] = v.r_frame_rate.split('/').map(Number);
  const fps = num / den;
  rows.push({ video: n, duration, sizeMb, w: v.width, h: v.height, fps, vcodec: v.codec_name, acodec: a && a.codec_name });

  if (duration < 180 || duration > 300) fail(n, `duration ${duration.toFixed(2)} s is outside 3 to 5 minutes`);
  if (sizeMb > MAX_MB) fail(n, `size ${sizeMb.toFixed(1)} MB is over ${MAX_MB} MB`);
  if (v.width !== 1920 || v.height !== 1080) fail(n, `resolution ${v.width}x${v.height}`);
  if (Math.abs(fps - 30) > 0.01) fail(n, `fps ${fps}`);
  if (v.codec_name !== 'h264') fail(n, `video codec ${v.codec_name}`);
  if (!a || a.codec_name !== 'aac') fail(n, `audio codec ${a && a.codec_name}`);
  if (info.format.format_name.indexOf('mp4') < 0) fail(n, `container ${info.format.format_name}`);

  if (!fs.existsSync(srt)) {
    fail(n, 'no .srt file');
    continue;
  }
  const cues = parseSrt(fs.readFileSync(srt, 'utf8'));
  cues.forEach((c, i) => {
    if (c.index !== i + 1) fail(n, `cue ${i + 1} numbered ${c.index}`);
    if (!(c.end > c.start)) fail(n, `cue ${i + 1} has no length`);
    if (c.end > duration + 0.05) fail(n, `cue ${i + 1} ends after the video`);
  });
  const layoutFile = path.join(lib.OUT_DIR, `video${n}-layout.json`);
  if (fs.existsSync(layoutFile)) {
    const layout = JSON.parse(fs.readFileSync(layoutFile, 'utf8'));
    if (layout.cues.length !== cues.length) {
      fail(n, `srt has ${cues.length} cues, layout has ${layout.cues.length}`);
    } else {
      layout.cues.forEach((c, i) => {
        const s = cues[i];
        if (Math.abs(s.start - c.start) > 0.002 || Math.abs(s.end - c.end) > 0.002) {
          fail(n, `cue ${i + 1} timing differs from layout`);
        }
      });
    }
  }
  rows[rows.length - 1].cues = cues.length;
}

for (const r of rows) {
  console.log(
    `video${r.video}: ${Math.floor(r.duration / 60)}:${(r.duration % 60).toFixed(2).padStart(5, '0')}, ` +
      `${r.sizeMb.toFixed(1)} MB, ${r.w}x${r.h} ${r.fps} fps, ${r.vcodec}/${r.acodec}, ${r.cues ?? 0} subtitle cues`
  );
}
if (failures.length) {
  console.error('FAILED:\n  ' + failures.join('\n  '));
  process.exit(1);
}
console.log('all checks passed');
