// The index the Codex experiment draws from (src/concepts/codex): every Part and Article, the length of each Article's
// own words, its lines (one per clause, sub-clause, proviso or explanation, as the fixture splits them) with their roles
// and lengths, and — per line — the other Articles that line names. Derived from src/data/constitution.json (the
// research fixture) with the same reference rule as scripts/parse_coi.py, so the threads land on the words that make
// them. No text is copied: the exact words load on demand when an Article is opened.
//   node scripts/build-codex-index.mjs   → src/concepts/codex/codex-index.json (checked by e2e/codex.spec.js)
import { readFileSync, writeFileSync } from 'node:fs';
import { linesOf, ownWords } from '../src/concepts/codex/lines.js';

const data = JSON.parse(readFileSync(new URL('../src/data/constitution.json', import.meta.url), 'utf8'));
const valid = new Set(data.articles.map((a) => a.n));
// scripts/parse_coi.py: REF and the number pattern inside it.
const REF = /\b[Aa]rticles?\s+((?:\d{1,3}[A-Z]{0,3}(?:-[A-Z]{1,2})?)(?:\s*(?:,|and|or|to)\s*\d{1,3}[A-Z]{0,3}(?:-[A-Z]{1,2})?)*)/g;
const NUM = /\d{1,3}[A-Z]{0,3}(?:-[A-Z]{1,2})?/g;

let mismatches = 0;
const articles = data.articles.map((a) => {
  const text = ownWords(a.text);
  const lines = linesOf(text);
  const refs = [];
  lines.forEach((l, i) => {
    const seen = new Set();
    for (const m of l.line.matchAll(REF)) {
      for (const n of m[1].match(NUM) ?? []) {
        if (valid.has(n) && n !== a.n && !seen.has(n)) {
          seen.add(n);
          refs.push([i, n]);
        }
      }
    }
  });
  // Every reference the fixture records for this Article should be found on one of its lines (395: in its own words).
  const found = new Set(refs.map(([, n]) => n));
  const missing = (a.refs ?? []).filter((n) => !found.has(n));
  if (missing.length && a.n !== '395') {
    mismatches += 1;
    console.warn(`Article ${a.n}: references not found on a line: ${missing.join(', ')}`);
  }
  return { n: a.n, part: a.part, group: a.group, heading: a.heading, omitted: a.omitted, len: text.length, lines: lines.map((l) => [l.role, l.line.length]), refs };
});

const index = {
  note: 'Derived from src/data/constitution.json by scripts/build-codex-index.mjs. Do not edit by hand.',
  source: { title: data.source.title, status: data.source.status },
  parts: data.parts.map(({ id, title, omitted, groups }) => ({ id, title, omitted, groups })),
  articles,
};
writeFileSync(new URL('../src/concepts/codex/codex-index.json', import.meta.url), `${JSON.stringify(index)}\n`);
const total = articles.reduce((s, a) => s + a.refs.length, 0);
console.log(`${articles.length} Articles, ${index.parts.length} Parts, ${articles.reduce((s, a) => s + a.lines.length, 0)} lines, ${total} line references, ${mismatches} Articles with unmatched references`);
