// The Nyayam prototype's content rules, checked against the source data (no browser needed):
// the law's words are verbatim; every quotation is in the Article it is attributed to; every highlighted phrase is in
// the clause it is attributed to; every link goes to an Article that exists. Nyayam's own words are not checked
// here — they are labelled "Draft — not reviewed" on the page (see nyayam.spec.js).
import { existsSync, readFileSync } from 'node:fs';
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
  expect(index.articles).toEqual(data.articles.map(({ n, part, group, heading, omitted, refs, text }) => ({ n, part, group, heading, omitted, refs, marked: !omitted && (text ?? '').split(/\[?FIRST SCHEDULE/)[0].includes('[') })));
  expect(index.parts).toEqual(data.parts.map(({ id, title, omitted, groups }) => ({ id, title, omitted, groups })));
  expect(index.source).toEqual(data.source);
});

// ---------- The home page (src/nyayam/home/story.js): history and law in the sources' own words ----------
const home = await import('../src/nyayam/home/story.js');
const excerpts = JSON.parse(readFileSync(new URL('../src/nyayam/home/excerpts.json', import.meta.url), 'utf8')).excerpts;
const register = JSON.parse(readFileSync(new URL('../src/nyayam/home/register.json', import.meta.url), 'utf8'));
const index = JSON.parse(readFileSync(new URL('../src/nyayam/data/constitution-index.json', import.meta.url), 'utf8'));
// As scripts/home_sources.py normalises the source texts: straight quotes, single spaces.
const plain = (s) => norm(s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"'));
const inSource = (source, q) => excerpts.some((e) => e.source === source && e.passage.includes(plain(q)));
const names = register.provinces.flatMap((p) => p.names);

test('home: every quotation from the Assembly’s record, the 1931 resolution, the 1947 Act, the manuscript and the Preamble is in its source', () => {
  // excerpts.json holds the source passages each quotation was found in when scripts/home_sources.py read the
  // retrieved files; a quotation edited since (or added without rebuilding) fails here.
  const bad = home.sourceQuotes().filter(([source, q]) => !home.SOURCES[source] || !inSource(source, q)).map(([s, q]) => `${s}: ${q.slice(0, 70)}`);
  expect(bad).toEqual([]);
  expect(home.sourceQuotes().length).toBeGreaterThan(40);
});

test('home: every quotation from an Article is in that Article, as the edition prints it', () => {
  const bad = home.articleQuotes().filter(([n, q]) => !byN[n] || !inText(n, q)).map(([n, q]) => `${n}: ${q.slice(0, 70)}`);
  expect(bad).toEqual([]);
});

test('home: the first day’s register is the record’s, and what the page says about who is in it holds', () => {
  expect(register.provinces).toHaveLength(14);
  expect(names).toHaveLength(208);
  expect(names.filter((m) => m.includes(' - '))).toEqual(['Mr. Prasanna Deb Raikut - Passed away before taking his seat in the Assembly.']);
  const bad = [];
  for (const s of home.SCENES) {
    for (const p of s.named ?? []) {
      if (p.inRegister && !names.includes(p.inRegister)) bad.push(`${s.id}: no entry "${p.inRegister}"`);
      // "not in the register" is a claim too: no entry may carry the surname.
      if (!p.inRegister && names.some((m) => m.includes(p.as.split(' ').at(-1)))) bad.push(`${s.id}: ${p.as} may be in the register`);
    }
  }
  // "Ammu Swaminathan: in the register in 1946" (the signatures scene).
  if (!names.some((m) => m.includes('Ammu Swaminathan'))) bad.push('Ammu Swaminathan is not in the register');
  // The entries a scene lights on the stage are entries, exactly as printed.
  for (const s of home.SCENES.filter((x) => x.field)) {
    for (const n of [...(s.field.lit ?? []), s.field.first].filter(Boolean)) if (!names.includes(n)) bad.push(`${s.id}: no entry "${n}"`);
  }
  expect(bad).toEqual([]);
});

test('home: every image the story shows is in the registry, on disk, and listed with its provenance', () => {
  const registry = readFileSync(new URL('../src/nyayam/home/images.js', import.meta.url), 'utf8');
  const provenance = readFileSync(new URL('../HOMEPAGE_IMAGE_PROVENANCE.md', import.meta.url), 'utf8');
  const used = new Set(['dandi-1930', 'manuscript-preamble', home.CHAIRMAN.image, ...home.ARC.filter((a) => a.image).map((a) => a.image)]);
  for (const s of home.SCENES) for (const k of [s.image, s.inset, s.detail]) if (k) used.add(k);
  const bad = [];
  for (const k of used) {
    if (!registry.includes(`'${k}': {`)) bad.push(`${k}: not in images.js`);
    if (!existsSync(new URL(`../src/nyayam/home/img/${k}.webp`, import.meta.url))) bad.push(`${k}: no file`);
    if (!provenance.includes(`\`${k}\``)) bad.push(`${k}: not in HOMEPAGE_IMAGE_PROVENANCE.md`);
  }
  // Every entry says where it is from and what its rights are.
  const entries = [...registry.matchAll(/'[a-z0-9-]+': \{([\s\S]*?)\n {2}\},/g)];
  expect(entries.length).toBeGreaterThanOrEqual(used.size);
  for (const [, body] of entries) {
    for (const field of ['alt:', 'caption:', 'credit:', 'page:']) if (!body.includes(field)) bad.push(`an image lacks ${field}`);
  }
  expect(bad).toEqual([]);
});

test('home: every question opens a place that exists, and lands on Articles that exist', () => {
  const ns = new Set(index.articles.map((a) => a.n));
  const bad = [];
  for (const q of home.QUESTIONS) {
    for (const n of q.lands) if (!ns.has(n)) bad.push(`${q.id}: no Article ${n}`);
    const m = q.to.match(/^#\/constitution\/([^?]+)(?:\?(.*))?$/);
    if (!m) {
      if (q.to !== '#/situations/defective-product') bad.push(`${q.id}: ${q.to}`);
      continue;
    }
    const params = new URLSearchParams(m[2] ?? '');
    const rec = RECORDS[m[1]];
    if (params.get('q') && !rec?.questions.some((x) => x.id === params.get('q'))) bad.push(`${q.id}: no question ${params.get('q')}`);
    for (const c of params.get('at')?.split(',') ?? []) if (!rec?.clauses.some((x) => x.id === c)) bad.push(`${q.id}: no clause ${c}`);
  }
  for (const k of home.KINDS) if (!index.parts.some((p) => p.id === k.part)) bad.push(`no Part ${k.part}`);
  expect(bad).toEqual([]);
});

// ---------- The front door, the question index and the comprehension study's keys (Phase 0) ----------
const door = await import('../src/nyayam/data/door.js');
const qindex = await import('../src/nyayam/data/questions.js');
const study = await import('../src/study/protocol.js');
const clauseIds = (n) => new Set(RECORDS[n]?.clauses.map((c) => c.id) ?? []);

test('front door: each entry question opens a question its Article’s record holds', () => {
  const bad = door.ENTRY_QUESTIONS.filter((e) => !RECORDS[e.n]?.questions.some((q) => q.id === e.q)).map((e) => `${e.n}?q=${e.q}`);
  expect(bad).toEqual([]);
  // Each Find example matches a question in the index.
  expect(door.FIND_EXAMPLES.filter((q) => !qindex.matchQuestion(q).length)).toEqual([]);
});

test('question index: every entry points to a place that exists, and carries a review state', () => {
  const ns = new Set(index.articles.map((a) => a.n));
  const bad = [];
  for (const e of qindex.QUESTION_INDEX) {
    if (!e.asks || !qindex.REVIEW[e.review]) bad.push(`${e.id}: asks or review`);
    const to = e.to;
    if (to.situation) {
      if (to.situation !== 'defective-product') bad.push(`${e.id}: situation ${to.situation}`);
      continue;
    }
    if (!ns.has(to.n)) bad.push(`${e.id}: no Article ${to.n}`);
    if (to.q && !RECORDS[to.n]?.questions.some((q) => q.id === to.q)) bad.push(`${e.id}: no question ${to.q}`);
    for (const c of to.clauses ?? []) if (!clauseIds(to.n).has(c)) bad.push(`${e.id}: no clause ${c} in ${to.n}`);
  }
  expect(bad).toEqual([]);
});

test('study: the orders are balanced, and every key points to clauses and examples the Articles hold', () => {
  // Article 19 in every order, once in each condition across the set; each order mixes the two conditions.
  for (const o of study.ORDERS) {
    expect(o.map((b) => b.c).sort()).toEqual(['A', 'B']);
    expect(o.some((b) => b.n === '19')).toBe(true);
  }
  expect(study.ORDERS.filter((o) => o.find((b) => b.n === '19').c === 'A')).toHaveLength(study.ORDERS.length / 2);
  const bad = [];
  for (const [n, key] of Object.entries(study.KEYS)) {
    for (const [task, k] of Object.entries(key)) for (const c of k.clauses ?? []) if (!clauseIds(n).has(c)) bad.push(`${n} ${task}: no clause ${c}`);
    if (!RECORDS[n]?.practice.some((p) => p.title === key.example.title)) bad.push(`${n}: no example "${key.example.title}"`);
    // Every task has a key, except the two-voices task, which is scored by the role of what was tapped.
    for (const t of study.TASKS) if (t.kind !== 'roles' && !key[t.id]) bad.push(`${n}: no key for ${t.id}`);
  }
  expect(bad).toEqual([]);
});
