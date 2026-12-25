'use strict';
// Writes the review documents for each video, from the same spec and layout as the MP4:
//   production/scripts/video{n}-script.md        scene timings, narration, on-screen text, challenge, terms, references
//   production/storyboards/video{n}-storyboard.html   one still per scene with its narration underneath
//   production/storyboards/video{n}-storyboard.pdf    the same page printed to PDF
// Usage: npm run docs            (all videos)
//        npm run docs -- 2       (one video)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const lib = require('./lib');
const { DEFAULT_VOICE } = require('../tts/fish');
const { fullLayout, openStage } = require('./stage-page');

const SCRIPT_DIR = path.join(lib.ROOT, 'production', 'scripts');
const BOARD_DIR = path.join(lib.ROOT, 'production', 'storyboards');

const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const tc = (s) => `${mmss(s)}.${String(Math.round((s % 1) * 10)).padStart(1, '0')}`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const plain = (s) => String(s).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

// On-screen text for a scene: card text, or the TeX source for equations.
function onScreen(scene, sceneSpec) {
  return (sceneSpec.overlays || []).map((o) => {
    const from = typeof o.from === 'string' ? o.from : o.from === undefined ? 'scene start' : `${o.from} s`;
    const text = o.tex ? `equation: ${o.tex}` : plain(o.html || '');
    return { from, text };
  });
}

function scriptFor(n, spec, layout) {
  const lines = [];
  lines.push(`# Video ${n}: ${spec.title}`, '');
  lines.push(`- Audience: ${spec.audience}`);
  lines.push(`- Learning outcome: ${spec.outcome}`);
  lines.push(`- Length: ${mmss(layout.total)} (${layout.total.toFixed(2)} s), 1920 × 1080, 30 fps`);
  lines.push(`- Narration: Kiro, fish.audio voice "Paula" (id ${DEFAULT_VOICE}), model s3-pro-free`);
  lines.push('- Timings are from the rendered layout. Narration sets the length of each line.', '');
  lines.push('## Scenes', '');
  layout.scenes.forEach((sl, i) => {
    const ss = spec.scenes.find((s) => s.id === sl.id);
    lines.push(`### ${i + 1}. ${sl.title} (${tc(sl.start)} to ${tc(sl.end)})`, '');
    const screen = onScreen(sl, ss);
    if (screen.length) {
      lines.push('On screen:');
      screen.forEach((o) => lines.push(`- from ${o.from}: ${o.text}`));
      lines.push('');
    }
    lines.push('Narration:');
    sl.items.forEach((it) => {
      const at = tc(sl.start + it.start);
      if (it.say) lines.push(`- ${at} (${it.id}): ${it.say}`);
      else lines.push(`- ${at} (${it.id}): [hold ${it.hold} s, Kiro waits] ${it.say || ''}`.trimEnd());
    });
    lines.push('');
  });
  lines.push('## Mini challenge (Predict, Observe, Explain)', '');
  const ch = layout.scenes.find((s) => s.id === 'challenge');
  if (ch) {
    lines.push(`Scene "${ch.title}" runs ${tc(ch.start)} to ${tc(ch.end)}. The 5-second countdown appears while the hold item plays.`, '');
    ch.items.forEach((it) => it.say && lines.push(`- ${tc(ch.start + it.start)}: ${it.say}`));
    lines.push('');
  }
  lines.push('## Key terms', '');
  spec.keyTerms.forEach(([term, def]) => lines.push(`- **${term}**: ${def}`));
  lines.push('', '## References', '');
  spec.references.forEach((r) => lines.push(`- ${r}`));
  lines.push('');
  return lines.join('\n');
}

function storyboardHtml(n, spec, layout, stills) {
  const cards = layout.scenes.map((sl, i) => {
    const ss = spec.scenes.find((s) => s.id === sl.id);
    const narr = sl.items.filter((it) => it.say).map((it) => `<p>${esc(it.say)}</p>`).join('');
    const screen = onScreen(sl, ss)
      .map((o) => `<li><span class="when">${esc(o.from)}</span> ${esc(o.text)}</li>`)
      .join('');
    return `<section class="scene">
  <div class="head"><span class="num">${i + 1}</span><span class="name">${esc(sl.title)}</span>
  <span class="time">${tc(sl.start)} to ${tc(sl.end)}</span></div>
  <img src="${stills[i]}" alt="Still at ${tc(sl.start + (sl.end - sl.start) * 0.6)}">
  <div class="narr"><h4>Narration</h4>${narr}</div>
  ${screen ? `<ul class="screen">${screen}</ul>` : ''}
</section>`;
  });
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>Video ${n} storyboard</title>
<style>
  @page { size: A4 landscape; margin: 12mm; }
  body { font-family: 'DejaVu Sans', 'Liberation Sans', Arial, sans-serif; color: #1F2937; margin: 0; font-size: 12px; }
  h1 { font-size: 20px; margin: 0 0 4px; }
  .meta { color: #6B7280; margin-bottom: 14px; }
  .scene { break-inside: avoid; page-break-inside: avoid; border: 1px solid #E5E0D2; border-radius: 8px;
    padding: 10px; margin-bottom: 14px; display: grid; grid-template-columns: 46% 1fr; gap: 10px; }
  .head { grid-column: 1 / -1; display: flex; gap: 10px; align-items: baseline; }
  .num { background: #7C3AED; color: #fff; border-radius: 12px; padding: 1px 8px; font-weight: 700; }
  .name { font-weight: 700; font-size: 14px; }
  .time { color: #6B7280; margin-left: auto; }
  img { width: 100%; border: 1px solid #E5E0D2; }
  h4 { margin: 0 0 6px; color: #6B7280; font-size: 11px; text-transform: uppercase; letter-spacing: .04em; }
  p { margin: 0 0 6px; line-height: 1.4; }
  .screen { list-style: none; padding: 0; margin: 0; grid-column: 1 / -1; color: #374151; }
  .screen li { margin: 2px 0; }
  .when { color: #2F6FDE; font-weight: 700; }
</style></head>
<body>
<h1>Video ${n}: ${esc(spec.title)}</h1>
<div class="meta">${esc(spec.audience)} · ${mmss(layout.total)} · storyboard, one still per scene (taken 60% through the scene)</div>
${cards.join('\n')}
</body></html>`;
}

(async () => {
  const only = process.argv[2] ? [Number(process.argv[2])] : [1, 2, 3];
  fs.mkdirSync(SCRIPT_DIR, { recursive: true });
  fs.mkdirSync(BOARD_DIR, { recursive: true });
  const browser = await chromium.launch();
  try {
    for (const n of only) {
      const spec = lib.loadSpec(n);
      const layout = fullLayout(n);
      fs.writeFileSync(path.join(SCRIPT_DIR, `video${n}-script.md`), scriptFor(n, spec, layout));

      const dir = path.join(BOARD_DIR, `video${n}`);
      fs.mkdirSync(dir, { recursive: true });
      const page = await openStage(browser, n, layout);
      const stills = [];
      for (let i = 0; i < layout.scenes.length; i++) {
        const sl = layout.scenes[i];
        const t = sl.start + (sl.end - sl.start) * 0.6;
        await page.evaluate((tt) => window.Stage.renderFrame(tt), t);
        const name = `scene-${String(i + 1).padStart(2, '0')}.png`;
        await page.screenshot({ path: path.join(dir, name), type: 'png' });
        stills.push(`video${n}/${name}`);
      }
      await page.close();

      const htmlFile = path.join(BOARD_DIR, `video${n}-storyboard.html`);
      fs.writeFileSync(htmlFile, storyboardHtml(n, spec, layout, stills));
      const pdfPage = await browser.newPage();
      pdfPage.setDefaultTimeout(60000);
      await pdfPage.goto('file://' + htmlFile, { waitUntil: 'load' });
      await pdfPage.pdf({
        path: path.join(BOARD_DIR, `video${n}-storyboard.pdf`),
        format: 'A4',
        landscape: true,
        printBackground: true,
        margin: { top: '12mm', bottom: '12mm', left: '12mm', right: '12mm' },
      });
      await pdfPage.close();
      console.log(`video ${n}: script, storyboard html and pdf written (${layout.scenes.length} stills)`);
    }
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err.stack || err.message);
  process.exit(1);
});
