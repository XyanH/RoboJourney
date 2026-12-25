'use strict';
// Renders the same sample line with each shortlisted voice so the owner-independent
// choice can be compared by ear. Writes to production/out/voice-samples/.
// Usage: docker compose run --rm app npm run voice-samples
const fs = require('fs');
const path = require('path');
const { speak, ROOT } = require('./fish');

const CANDIDATES = [
  { name: 'sarah', id: '933563129e564b19a115bedd57b7406a', note: 'female, young, conversational, narration' },
  { name: 'ethan', id: '536d3a5e000945adb7038665781a4aca', note: 'male, middle-aged, educational, narration' },
  { name: 'paula', id: 'c2623f0c075b4492ac367989aee1576f', note: 'female, middle-aged, educational, conversational' },
];

const SAMPLE =
  "Hi, I'm Kiro. My two links are eight and six centimetres long. " +
  'When my elbow turns, my hand moves to a new place, at six point nine three, ten point zero zero.';

(async () => {
  const outDir = path.join(ROOT, 'production', 'out', 'voice-samples');
  fs.mkdirSync(outDir, { recursive: true });
  for (const c of CANDIDATES) {
    const { file, cached } = await speak(SAMPLE, c.id, { cacheName: `sample-${c.name}.mp3` });
    fs.copyFileSync(file, path.join(outDir, `${c.name}.mp3`));
    console.log(`${c.name} (${c.note}): ${cached ? 'cached' : 'generated'} -> production/out/voice-samples/${c.name}.mp3`);
  }
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
