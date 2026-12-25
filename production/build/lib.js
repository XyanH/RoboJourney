'use strict';
// Shared build helpers: load video specs, fit timing to narration audio, build cues and audio.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync, spawnSync } = require('child_process');
const { cachePathFor, DEFAULT_VOICE, ROOT } = require('../tts/fish');

const SPEC_DIR = path.join(ROOT, 'production', 'videos');
const OUT_DIR = path.join(ROOT, 'production', 'out');
const GAP = 0.3; // seconds of silence between items
const TAIL = 0.6; // visual-only time after the last item in a scene
const FPS = 30;

function loadSpec(n) {
  const file = path.join(SPEC_DIR, `video${n}.js`);
  const sandbox = { window: {}, console };
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: file });
  const spec = sandbox.window.VIDEO_SPEC;
  if (!spec) throw new Error(`${file} does not set window.VIDEO_SPEC`);
  return spec;
}

function specFile(n) {
  return path.join(SPEC_DIR, `video${n}.js`);
}

// Duration in seconds of an audio file, using ffprobe in the container.
function probeDuration(file) {
  const out = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], {
    encoding: 'utf8',
  });
  return Math.round(parseFloat(out) * 1000) / 1000;
}

// Returns the narration audio path for a line, or throws if it has not been generated yet.
function narrationFor(text) {
  const file = cachePathFor(text, DEFAULT_VOICE);
  if (!fs.existsSync(file)) {
    throw new Error(`Missing narration for: "${text.slice(0, 60)}...". Run: npm run tts`);
  }
  return file;
}

// Breaks narration into subtitle cues of at most 84 characters, at sentence and clause edges.
function cueTexts(text, max = 84) {
  const sentences = text.split(/(?<=[.!?;])\s+/).filter((s) => s.trim().length > 0);
  const pieces = [];
  sentences.forEach((s) => {
    s = s.trim();
    if (s.length <= max) {
      pieces.push(s);
      return;
    }
    // Long sentence: split at commas, then at spaces.
    let buf = '';
    s.split(/(?<=,)\s+/).forEach((part) => {
      if ((buf + ' ' + part).trim().length <= max) {
        buf = (buf + ' ' + part).trim();
      } else {
        if (buf) pieces.push(buf);
        buf = part;
      }
    });
    if (buf) pieces.push(buf);
  });
  // Merge small neighbouring pieces into cues of at most max characters.
  const cues = [];
  pieces.forEach((p) => {
    const last = cues[cues.length - 1];
    if (last !== undefined && (last + ' ' + p).length <= max && last.length < 50) {
      cues[cues.length - 1] = last + ' ' + p;
    } else {
      cues.push(p);
    }
  });
  return cues.map((c) => c.split(/\s+/).join(' '));
}

// Two lines of at most about 42 characters each, broken at a space near the middle.
function wrapCue(text) {
  if (text.length <= 42) return text;
  const mid = Math.floor(text.length / 2);
  let best = -1;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  }
  if (best < 0) return text;
  return text.slice(0, best) + '\n' + text.slice(best + 1);
}

/*
 * Lays out scenes and items on one timeline.
 * Returns { total, scenes, cues, audio } where times are seconds from the start of the video.
 * scene.items[].start/end are scene-local. sayStart/sayEnd are scene-local, or null.
 */
function buildLayout(spec, durationOf, fileOf = narrationFor) {
  let cursor = 0;
  const scenes = [];
  const cues = [];
  const audio = [];
  spec.scenes.forEach((sc) => {
    const sceneStart = cursor;
    let local = 0;
    const items = sc.items.map((it) => {
      const id = it.id;
      if (!id) throw new Error(`item without id in scene ${sc.id}`);
      if (!it.say && !it.hold) throw new Error(`item ${id} has neither say nor hold`);
      const sayDur = it.say ? durationOf(it.say) : 0;
      const dur = it.hold ? Math.max(it.hold, it.say ? sayDur + 0.4 : 0) : sayDur;
      const r6 = (v) => Math.round(v * 1e6) / 1e6; // keeps float sums exact to the microsecond
      const rec = {
        id,
        kind: it.hold ? 'hold' : 'line',
        hold: it.hold || null,
        say: it.say || null,
        start: r6(local),
        end: r6(local + dur),
        sayStart: it.say ? r6(local) : null,
        sayEnd: it.say ? r6(local + sayDur) : null,
      };
      if (it.say) {
        const file = fileOf(it.say);
        audio.push({ at: sceneStart + local, file, dur: sayDur });
        const cueChunks = cueTexts(it.say);
        const totalChars = cueChunks.reduce((n, c) => n + c.length, 0);
        let at = local;
        cueChunks.forEach((chunk) => {
          const d = (sayDur * chunk.length) / totalChars;
          cues.push({
            start: sceneStart + at,
            end: sceneStart + at + d,
            text: wrapCue(chunk),
          });
          at += d;
        });
      }
      local = Math.round((local + dur + GAP) * 1e6) / 1e6;
      return rec;
    });
    const last = items.length ? items[items.length - 1].end : 0;
    const len = Math.round((last + (sc.tail !== undefined ? sc.tail : TAIL)) * 1e6) / 1e6;
    cursor += len;
    scenes.push({ id: sc.id, title: sc.title, start: sceneStart, end: cursor, items });
  });
  // Round to milliseconds so the audio and video timelines stay exact.
  return { total: Math.round(cursor * 1000) / 1000, fps: FPS, scenes, cues, audio };
}

function srtTime(sec) {
  const ms = Math.round(sec * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const r = ms % 1000;
  const p = (n, w) => String(n).padStart(w, '0');
  return `${p(h, 2)}:${p(m, 2)}:${p(s, 2)},${p(r, 3)}`;
}

function toSrt(cues) {
  return cues
    .map((c, i) => `${i + 1}\n${srtTime(c.start)} --> ${srtTime(c.end)}\n${c.text}\n`)
    .join('\n');
}

// Builds one stereo WAV that follows the layout: each narration clip at its start time, silence elsewhere.
function buildAudio(audio, total, outWav) {
  const parts = [];
  let cursor = 0;
  audio.forEach((a) => {
    if (a.at - cursor > 0.001) parts.push({ silence: a.at - cursor });
    parts.push({ file: a.file, dur: a.dur });
    cursor = a.at + a.dur;
  });
  if (total - cursor > 0.001) parts.push({ silence: total - cursor });

  const args = ['-y', '-hide_banner', '-loglevel', 'error'];
  const graph = [];
  const labels = [];
  let input = 0;
  parts.forEach((p, k) => {
    const label = `a${k}`;
    if (p.file) {
      args.push('-i', p.file);
      graph.push(
        `[${input}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,` +
          `apad,atrim=end=${p.dur.toFixed(3)},asetpts=PTS-STARTPTS[${label}]`
      );
      input++;
    } else {
      graph.push(
        `anullsrc=channel_layout=stereo:sample_rate=48000:duration=${p.silence.toFixed(3)}[${label}]`
      );
    }
    labels.push(`[${label}]`);
  });
  graph.push(`${labels.join('')}concat=n=${labels.length}:v=0:a=1[out]`);
  const scriptFile = outWav + '.filter.txt';
  fs.writeFileSync(scriptFile, graph.join(';\n'));
  args.push('-filter_complex_script', scriptFile, '-map', '[out]', '-c:a', 'pcm_s16le', outWav);
  const res = spawnSync('ffmpeg', args, { encoding: 'utf8' });
  if (res.status !== 0) throw new Error('audio assembly failed: ' + (res.stderr || '').slice(0, 800));
  fs.unlinkSync(scriptFile);
}

module.exports = {
  ROOT,
  OUT_DIR,
  FPS,
  loadSpec,
  specFile,
  probeDuration,
  narrationFor,
  buildLayout,
  toSrt,
  srtTime,
  buildAudio,
  cueTexts,
  wrapCue,
};
