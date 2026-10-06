// The Nyayam prototype's index of the Constitution: every Part and Article with its heading, place and mentions,
// but no text. Derived from src/data/constitution.json (the research fixture) so that the home page, the index and
// an explained Article's page do not have to load all 506 texts first (measured: the full data delayed the first
// paint to ~2.9 s at 6× CPU). Pages that need a text load the full data on demand (src/nyayam/data/law.js).
//   node scripts/build-nyayam-index.mjs   → src/nyayam/data/constitution-index.json (checked by e2e/nyayam-content)
import { readFileSync, writeFileSync } from 'node:fs';

const data = JSON.parse(readFileSync(new URL('../src/data/constitution.json', import.meta.url), 'utf8'));
const index = {
  note: 'Derived from src/data/constitution.json by scripts/build-nyayam-index.mjs. Do not edit by hand.',
  source: data.source,
  parts: data.parts.map(({ id, title, omitted, groups }) => ({ id, title, omitted, groups })),
  articles: data.articles.map(({ n, part, group, heading, omitted, refs }) => ({ n, part, group, heading, omitted, refs })),
};
writeFileSync(new URL('../src/nyayam/data/constitution-index.json', import.meta.url), `${JSON.stringify(index)}\n`);
console.log(`${index.articles.length} Articles, ${index.parts.length} Parts`);
