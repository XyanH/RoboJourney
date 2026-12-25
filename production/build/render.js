'use strict';
// Renders one video: deterministic frames from the stage page, piped to ffmpeg with the narration track.
// Usage:
//   npm run render -- --video 2                 full video -> assets/video2.mp4
//   npm run render -- --video 2 --only worked   subset of scenes (proof of concept)
//   npm run render -- --video 2 --only worked --out production/out/poc.mp4
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { once } = require('events');
const { chromium } = require('playwright');
const lib = require('./lib');
const { DEFAULT_VOICE } = require('../tts/fish');

function parseArgs(argv) {
  const args = { crf: 22 };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--video') args.video = Number(argv[++i]);
    else if (k === '--only') args.only = argv[++i].split(',');
    else if (k === '--out') args.out = argv[++i];
    else if (k === '--crf') args.crf = Number(argv[++i]);
    else throw new Error('unknown argument ' + k);
  }
  if (!args.video) throw new Error('--video <1|2|3> is required');
  return args;
}

// Watchdog limits. A render must fail loudly instead of hanging.
const FRAME_LIMIT_MS = 10000; // one page or pipe step (evaluate, screenshot, ffmpeg drain) may take at most this long
const FPS_WINDOW_MS = 20000; // fps is checked over windows of this length
const FPS_MIN = 3; // a window below this rate aborts the render
const REPORT_EVERY = 150;

// Rejects if the promise does not settle within ms. The label names the step in the error.
function withTimeout(promise, ms, label) {
  let timer;
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} did not finish within ${ms / 1000} s`)), ms);
  });
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
}

const durationCache = new Map();
function durationOf(text) {
  if (!durationCache.has(text)) durationCache.set(text, lib.probeDuration(lib.narrationFor(text)));
  return durationCache.get(text);
}

// Name and local time of the scene that holds video time t, for error messages.
function sceneAt(layout, t) {
  let hit = layout.scenes[0];
  layout.scenes.forEach((s) => {
    if (t >= s.start) hit = s;
  });
  return `scene ${hit.id} at ${(t - hit.start).toFixed(2)} s`;
}

async function main() {
  const args = parseArgs(process.argv);
  const n = args.video;
  const full = lib.loadSpec(n);
  let spec = full;
  if (args.only) {
    const known = new Set(full.scenes.map((s) => s.id));
    args.only.forEach((id) => {
      if (!known.has(id)) throw new Error(`no scene "${id}" in video ${n}`);
    });
    spec = { ...full, scenes: full.scenes.filter((s) => args.only.includes(s.id)) };
  }

  const layout = lib.buildLayout(spec, durationOf);
  const partial = Boolean(args.only);
  const base = partial ? 'poc' : `video${n}`;
  fs.mkdirSync(lib.OUT_DIR, { recursive: true });
  const outMp4 = path.resolve(args.out || (partial ? path.join(lib.OUT_DIR, 'poc.mp4') : path.join(lib.ROOT, 'assets', `video${n}.mp4`)));
  const srtPath = partial ? path.join(lib.OUT_DIR, `${base}.srt`) : path.join(lib.ROOT, 'assets', `video${n}.srt`);
  fs.mkdirSync(path.dirname(outMp4), { recursive: true });
  fs.writeFileSync(srtPath, lib.toSrt(layout.cues));
  fs.writeFileSync(path.join(lib.OUT_DIR, `${base}-layout.json`), JSON.stringify(layout, null, 2));

  const wav = path.join(lib.OUT_DIR, `${base}-audio.wav`);
  lib.buildAudio(layout.audio, layout.total, wav);
  console.log(`layout: ${layout.total.toFixed(2)} s, ${layout.scenes.length} scenes, ${layout.cues.length} cues, voice ${DEFAULT_VOICE}`);

  const frames = Math.round(layout.total * lib.FPS);
  const stageUrl = 'file://' + path.join(lib.ROOT, 'production', 'render', 'stage.html');
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files', '--font-render-hinting=none'] });
  let ff = null;
  let ffClosed = null;
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    page.setDefaultTimeout(60000);
    await page.goto(stageUrl, { waitUntil: 'load' });
    await page.addScriptTag({ path: lib.specFile(n) });
    if (partial) {
      await page.evaluate((keep) => {
        window.VIDEO_SPEC.scenes = window.VIDEO_SPEC.scenes.filter((s) => keep.includes(s.id));
      }, args.only);
    }
    await page.evaluate((lay) => window.Stage.init(window.VIDEO_SPEC, lay), layout);
    await page.evaluate(() => document.fonts && document.fonts.ready);
    page.setDefaultTimeout(FRAME_LIMIT_MS);

    const ffargs = [
      '-y', '-hide_banner', '-loglevel', 'error',
      '-f', 'image2pipe', '-framerate', String(lib.FPS), '-c:v', 'mjpeg', '-i', '-',
      '-i', wav,
      '-map', '0:v', '-map', '1:a',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', String(args.crf), '-pix_fmt', 'yuv420p',
      '-profile:v', 'high', '-r', String(lib.FPS),
      '-c:a', 'aac', '-b:a', '160k', '-ar', '48000',
      '-t', layout.total.toFixed(3), '-movflags', '+faststart', outMp4,
    ];
    ff = spawn('ffmpeg', ffargs, { stdio: ['pipe', 'inherit', 'inherit'] });
    let ffError = null;
    ff.on('error', (e) => { ffError = e; });
    ffClosed = once(ff, 'close');
    ff.stdin.on('error', (e) => { ffError = ffError || e; });
    const started = Date.now();
    let winStart = started;
    let winFrames = 0;
    const sum = { eval: 0, shot: 0, write: 0 };
    let lastScene = '';
    for (let f = 0; f < frames; f++) {
      if (ffError) throw new Error('ffmpeg stopped early: ' + ffError.message);
      const t = f / lib.FPS;
      const at = `video ${n}, frame ${f}, ${sceneAt(layout, t)}`;

      const t0 = Date.now();
      const where = await withTimeout(
        page.evaluate((tt) => window.Stage.renderFrame(tt), t),
        FRAME_LIMIT_MS,
        `drawing ${at}`
      );
      const t1 = Date.now();
      const jpg = await withTimeout(page.screenshot({ type: 'jpeg', quality: 95 }), FRAME_LIMIT_MS, `screenshot at ${at}`);
      const t2 = Date.now();
      if (!ff.stdin.write(jpg)) {
        await withTimeout(once(ff.stdin, 'drain'), FRAME_LIMIT_MS, `ffmpeg reading frames at ${at}`);
      }
      const t3 = Date.now();
      sum.eval += t1 - t0;
      sum.shot += t2 - t1;
      sum.write += t3 - t2;
      winFrames++;
      lastScene = where.scene;

      const now = Date.now();
      if (now - winStart >= FPS_WINDOW_MS) {
        const fps = winFrames / ((now - winStart) / 1000);
        if (fps < FPS_MIN) {
          throw new Error(`render too slow: ${fps.toFixed(1)} fps over the last ${FPS_WINDOW_MS / 1000} s, below ${FPS_MIN} fps, at video ${n}, scene ${where.scene}, ${where.local.toFixed(1)} s into the scene`);
        }
        winStart = now;
        winFrames = 0;
      }
      if (f % REPORT_EVERY === 0 && f > 0) {
        const elapsed = (Date.now() - started) / 1000;
        const eta = (elapsed / f) * (frames - f);
        const per = (k) => (sum[k] / REPORT_EVERY).toFixed(0);
        console.log(`frame ${f}/${frames} (${(f / elapsed).toFixed(1)} fps render, ~${Math.round(eta)} s left; scene ${lastScene}; ms per frame: draw ${per('eval')}, screenshot ${per('shot')}, ffmpeg ${per('write')})`);
        sum.eval = 0;
        sum.shot = 0;
        sum.write = 0;
      }
    }
    ff.stdin.end();
    const [code] = await withTimeout(ffClosed, 5 * 60 * 1000, 'ffmpeg finishing the file');
    if (code !== 0 || ffError) throw new Error(`ffmpeg exited with ${code}${ffError ? ': ' + ffError.message : ''}`);
  } catch (err) {
    if (ff && ff.exitCode === null) ff.kill('SIGKILL');
    if (fs.existsSync(outMp4)) fs.unlinkSync(outMp4); // never leave a partial video that looks complete
    throw err;
  } finally {
    await browser.close();
  }
  fs.unlinkSync(wav);
  console.log(`wrote ${path.relative(lib.ROOT, outMp4)} (${frames} frames)`);
}

main().catch((err) => {
  console.error(err.stack || err.message);
  process.exit(1);
});
