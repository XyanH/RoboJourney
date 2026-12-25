'use strict';
// Generates narration for every line in the video specs. Cached lines are skipped.
// Usage: npm run tts            (all videos)
//        npm run tts -- 2       (one video)
const { speak, DEFAULT_VOICE, cachePathFor } = require('../tts/fish');
const { existsSync } = require('fs');
const lib = require('./lib');

(async () => {
  const only = process.argv[2] ? [Number(process.argv[2])] : [1, 2, 3];
  const lines = [];
  for (const n of only) {
    const spec = lib.loadSpec(n);
    spec.scenes.forEach((sc) => sc.items.forEach((it) => {
      if (it.say) lines.push(it.say);
    }));
  }
  const unique = [...new Set(lines)];
  const missing = unique.filter((t) => !existsSync(cachePathFor(t, DEFAULT_VOICE)));
  console.log(`narration lines: ${lines.length} total, ${unique.length} unique, ${missing.length} not cached`);
  let generated = 0;
  let cached = 0;
  for (let i = 0; i < unique.length; i++) {
    const { cached: wasCached } = await speak(unique[i], DEFAULT_VOICE);
    if (wasCached) cached++;
    else generated++;
    console.log(`[${i + 1}/${unique.length}] ${wasCached ? 'cached' : 'generated'}`);
  }
  console.log(`narration lines: ${unique.length}, generated: ${generated}, already cached: ${cached}`);
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
