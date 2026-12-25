'use strict';
// Lists English voices from the fish.audio public library, most-liked first.
// Usage: docker compose run --rm app npm run voices
const { listModels } = require('./fish');

(async () => {
  const data = await listModels({ page_size: 100, page_number: 1, sort_by: 'score' });
  const items = data.items || data;
  const english = items.filter((m) => {
    const langs = (m.languages || []).map((l) => String(l).toLowerCase());
    return langs.includes('en') || langs.includes('english');
  });
  english.sort((a, b) => (b.like_count || 0) - (a.like_count || 0));
  for (const m of english.slice(0, 40)) {
    const tags = (m.tags || []).slice(0, 4).join(', ');
    console.log(`${m._id}\t${m.like_count || 0}\t${m.title}\t[${tags}]`);
  }
  console.log(`total returned: ${items.length}, english: ${english.length}`);
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
