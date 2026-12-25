'use strict';
// Lists narration lines that are not in the cache yet, without calling fish.audio.
// Usage: docker compose run --rm app npm run narration-status
const { existsSync } = require('fs');
const { cachePathFor, DEFAULT_VOICE } = require('../tts/fish');
const lib = require('./lib');

let total = 0;
let missing = 0;
[1, 2, 3].forEach((n) => {
  const spec = lib.loadSpec(n);
  let videoMissing = 0;
  spec.scenes.forEach((sc) =>
    sc.items.forEach((it) => {
      if (!it.say) return;
      total++;
      if (!existsSync(cachePathFor(it.say, DEFAULT_VOICE))) {
        missing++;
        videoMissing++;
        console.log(`video${n} ${sc.id}/${it.id}: ${it.say}`);
      }
    })
  );
  console.log(`video${n}: ${videoMissing} line(s) not cached`);
});
console.log(`narration lines: ${total}, not cached: ${missing}`);
