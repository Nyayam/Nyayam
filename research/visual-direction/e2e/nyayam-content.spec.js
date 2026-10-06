// The Nyayam prototype's content rules, checked against the source data (no browser needed):
// the law's words are verbatim; every quotation is in the Article it is attributed to; every highlighted phrase is in
// the clause it is attributed to; every link goes to an Article that exists. Nyayam's own words are not checked
// here — they are labelled "Draft — not reviewed" on the page (see nyayam.spec.js).
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { RECORDS } from '../src/nyayam/data/articles.js';
import { squash, verbatim } from '../src/nyayam/data/text.js';

const data = JSON.parse(readFileSync(new URL('../src/data/constitution.json', import.meta.url), 'utf8'));
const byN = Object.fromEntries(data.articles.map((a) => [a.n, a]));
const norm = (s) => s.replace(/\s+/g, ' ').trim();
const inText = (n, quote) => norm(byN[n].text).includes(norm(quote));

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'data checks run once')); // eslint-disable-line no-empty-pattern

for (const [n, rec] of Object.entries(RECORDS)) {
  test(`Article ${n}: the clauses are the edition's text, character for character`, () => {
    const joined = rec.clauses.map((c) => verbatim(c.p)).join(' ');
    expect(squash(joined)).toBe(squash(byN[n].text));
  });

  test(`Article ${n}: every quotation is in the Article it is attributed to`, () => {
    const bad = [];
    for (const r of rec.relations) {
      if (r.quote && !inText(r.n, r.quote)) bad.push(`relation ${r.n}: ${r.quote}`);
      if (r.condition && !inText(r.n, r.condition)) bad.push(`condition ${r.n}`);
      if (!byN[r.n]) bad.push(`no Article ${r.n}`);
    }
    for (const t of rec.terms) if (!inText(t.n, t.quote)) bad.push(`term ${t.words}`);
    for (const s of rec.history.steps) if (s.cite && !inText(s.cite.n, s.cite.quote)) bad.push(`history cite ${s.id}`);
    expect(bad).toEqual([]);
  });

  test(`Article ${n}: every marked phrase is in its clause; every link and clause reference exists`, () => {
    const clause = Object.fromEntries(rec.clauses.map((c) => [c.id, norm(verbatim(c.p))]));
    const bad = [];
    for (const c of rec.structure?.cells ?? []) if (!clause[c.clause]?.includes(c.words)) bad.push(`cell ${c.col}/${c.row}: ${c.words}`);
    for (const p of rec.anatomy?.parts ?? []) if (!clause[p.clause]?.includes(p.words)) bad.push(`part ${p.words}`);
    for (const r of rec.internal) if (!clause[r.from]?.includes(r.words) || !clause[r.to]) bad.push(`internal ${r.words}`);
    for (const t of rec.terms) if (!rec.clauses.some((c) => clause[c.id].includes(t.words))) bad.push(`term not in text: ${t.words}`);
    for (const q of rec.questions) for (const id of q.clauses) if (!clause[id]) bad.push(`question ${q.id}: ${id}`);
    for (const p of rec.practice) for (const id of p.clauses) if (!clause[id]) bad.push(`practice ${p.id}: ${id}`);
    for (const x of rec.next) if (!byN[x.n]) bad.push(`next ${x.n}`);
    for (const s of rec.history.steps) for (const ch of s.changes) if (!clause[ch.clause]) bad.push(`history ${s.id}: ${ch.clause}`);
    expect(bad).toEqual([]);
  });

  test(`Article ${n}: history steps match the edition's amendment marks`, () => {
    // Every bracketed piece names a step that exists, and every step's change points at a clause with a piece from it.
    const ids = new Set(rec.history.steps.map((s) => s.id));
    const used = new Set();
    const walk = (x) => {
      if (typeof x === 'string') return;
      const s = x.ins ?? x.sub ?? x.omit;
      used.add(s);
      (Array.isArray(x.t) ? x.t : [x.t]).forEach(walk);
    };
    rec.clauses.forEach((c) => c.p.forEach(walk));
    expect([...used].filter((s) => !ids.has(s))).toEqual([]);
    const changed = rec.history.steps.filter((s) => s.changes.length).map((s) => s.id);
    expect(changed.sort()).toEqual([...used].sort());
  });
}

test('the prototype’s index of the Constitution is derived from the edition data, and current', () => {
  const index = JSON.parse(readFileSync(new URL('../src/nyayam/data/constitution-index.json', import.meta.url), 'utf8'));
  expect(index.articles).toEqual(data.articles.map(({ n, part, group, heading, omitted, refs }) => ({ n, part, group, heading, omitted, refs })));
  expect(index.parts).toEqual(data.parts.map(({ id, title, omitted, groups }) => ({ id, title, omitted, groups })));
  expect(index.source).toEqual(data.source);
});
