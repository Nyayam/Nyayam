// The Constitution as legal objects: every Article, where it sits, what it mentions and what mentions it.
// Structure comes from a small index (constitution-index.json, derived from the research fixture by
// scripts/build-nyayam-index.mjs); the texts of all 506 entries load only when a page needs one (loadTexts). An
// explained Article's words are in its teaching record (./articles.js), so its page needs no other text.
// Nothing here is reviewed knowledge; the source is the 1 May 2024 edition (src/data/constitution.json).
import data from './constitution-index.json';
import { clauses as lineRoles } from '../../concepts/relief/model.js';
import { RECORDS } from './articles.js';

export const SOURCE = data.source;
export const EDITION = 'The Constitution of India, as on 1 May 2024';

export const PARTS = data.parts.map((p) => ({ ...p, articles: [] }));
const partById = new Map(PARTS.map((p) => [p.id, p]));
export const ARTICLES = data.articles.map((a, index) => ({ ...a, index }));
const byN = new Map(ARTICLES.map((a) => [a.n.toLowerCase(), a]));
for (const a of ARTICLES) partById.get(a.part)?.articles.push(a);

// Mentions by number, both ways: "article 19" in another Article's text.
const inbound = new Map();
for (const a of ARTICLES) {
  for (const r of a.refs ?? []) {
    if (!inbound.has(r)) inbound.set(r, []);
    inbound.get(r).push(a);
  }
}

export const getArticle = (n) => byN.get(String(n).toLowerCase()) ?? null;
export const getPart = (id) => partById.get(id) ?? null;
export const partOf = (a) => partById.get(a.part);
export const mentions = (a) => (a.refs ?? []).map(getArticle).filter(Boolean);
export const mentionedBy = (a) => inbound.get(a.n) ?? [];
export const recordOf = (a) => RECORDS[a.n] ?? null;
export const lineRolesOf = (text) => lineRoles(text ?? '');
export const IN_FORCE = ARTICLES.filter((a) => !a.omitted).length;

export function neighbours(a) {
  const list = partOf(a).articles;
  const k = list.indexOf(a);
  return { prev: list[k - 1] ?? null, next: list[k + 1] ?? null, k, count: list.length };
}

/** The Article's heading line without its number, as printed ("Protection of life and personal liberty"). */
export const headingOf = (a) => a.heading.replace(/\.$/, '');

// ---------- texts, on demand ----------
let texts = null;
let loading = null;
/** Every entry's text as printed, keyed by Article number. Loaded once, when first needed. */
export function loadTexts() {
  loading ??= import('../../data/constitution.json').then((m) => {
    texts = new Map(m.default.articles.map((a) => [a.n, a.text ?? '']));
    return texts;
  });
  return loading;
}
/** The text if it has been loaded already, otherwise null. */
export const textIfLoaded = (n) => texts?.get(n) ?? null;
