// "Ask or find": a deterministic look-up, not a chatbot (C5). It recognises an Article number, a handful of everyday
// phrasings for the Articles this prototype explains, and the one situation it holds; otherwise it searches Article
// headings, then texts. Every result is a place: a page, a clause, a lens. Nothing is generated.
import { ARTICLES, getArticle, loadTexts, recordOf } from './law.js';

// Everyday words → a place in an explained Article. The first matching rule wins; order matters.
const RULES = [
  { re: /\b(refund|defective|faulty|seller|shopkeeper|bought|consumer|warranty|replace)\b/, to: { situation: 'defective-product' } },
  { re: /\b(emergenc|suspend|suspension|switch(ed)? off)/, to: { n: '19', q: 'off' }, alt: [/\b(life|liberty)\b/, { n: '21', q: 'off' }] },
  { re: /\b(speech|expression|say|said|speak|press|newspaper|publish|criticis)/, to: { n: '19', q: 'absolute', clauses: ['1a', '2'] } },
  { re: /\b(protest|assembl|march|rally|demonstrat|gather)/, to: { n: '19', clauses: ['1b', '3'], lens: 'meaning' } },
  { re: /\b(association|union|co-?operative|society|societies)\b/, to: { n: '19', clauses: ['1c', '4'], lens: 'meaning' } },
  { re: /\b(move|travel|reside|residence|settle|live anywhere|another state)\b/, to: { n: '19', clauses: ['1d', '1e', '5'], lens: 'meaning' } },
  { re: /\b(profession|occupation|trade|business|job|licen[cs]e|qualification)/, to: { n: '19', clauses: ['1g', '6'], lens: 'meaning' } },
  { re: /\b(freedoms?)\b/, to: { n: '19', q: 'what' } },
  { re: /\b(arrest|detain|detention|custody)/, to: { n: '22' } },
  { re: /\b(life|liberty)\b/, to: { n: '21', q: 'who' } },
  { re: /\b(equal|equality|discriminat)/, to: { n: '14', q: 'who' } },
  { re: /\b(supreme court|writ|habeas|mandamus|enforce|remed)/, to: { n: '32', q: 'right' } },
];

const STOP = new Set(['the', 'a', 'an', 'is', 'are', 'of', 'to', 'in', 'my', 'what', 'can', 'i', 'me', 'and', 'or', 'for', 'on', 'be', 'it', 'do', 'does', 'how', 'who', 'about', 'article', 'art', 'constitution', 'india', 'law', 'right', 'rights']);

/** The single best place for a query, or a list of places, or nothing (with the reason). */
export function ask(raw) {
  const q = raw.trim().toLowerCase();
  if (!q) return { kind: 'empty' };
  // An Article by number: "19", "article 19", "art. 21A", or a sentence that names one.
  const num = q.match(/^(?:art(?:icle)?\.?\s*)?(\d+[a-z]{0,2})$/) ?? q.match(/\bart(?:icle)?\.?\s*(\d+[a-z]{0,2})\b/);
  if (num) {
    const a = getArticle(num[1]);
    return a ? { kind: 'place', to: { n: a.n } } : { kind: 'none', reason: `There is no Article ${num[1].toUpperCase()} in the Constitution as printed in the 1 May 2024 edition.` };
  }
  for (const r of RULES) {
    if (!r.re.test(q)) continue;
    if (r.alt && r.alt[0].test(q)) return { kind: 'place', to: r.alt[1] };
    return { kind: 'place', to: r.to };
  }
  // Otherwise: Articles whose heading, then whose text, contains every word that carries meaning.
  const words = q.split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w));
  if (!words.length) return { kind: 'none', reason: 'Try naming a right, an Article or what happened.' };
  const inHeading = ARTICLES.filter((a) => !a.omitted && words.every((w) => a.heading.toLowerCase().includes(w))).slice(0, 12);
  if (!inHeading.length) return { kind: 'text', words };
  return { kind: 'list', where: 'heading', words, hits: inHeading.map((a) => ({ n: a.n, explained: Boolean(recordOf(a)) })) };
}

/** When no heading matches: search the Articles' texts (loads them once). */
export async function searchTexts(words) {
  const texts = await loadTexts();
  const hits = ARTICLES.filter((a) => !a.omitted && words.every((w) => (texts.get(a.n) ?? '').toLowerCase().includes(w))).slice(0, 12);
  if (!hits.length) return { kind: 'none', reason: `No Article’s heading or text contains “${words.join(' ')}”.` };
  return { kind: 'list', where: 'text', words, hits: hits.map((a) => ({ n: a.n, explained: Boolean(recordOf(a)) })) };
}

/** The hash for a place. */
export function hrefFor(to) {
  if (to.situation) return `#/situations/${to.situation}`;
  const params = new URLSearchParams();
  if (to.q) params.set('q', to.q);
  if (to.lens) params.set('lens', to.lens);
  if (to.clauses) params.set('at', to.clauses.join(','));
  const s = params.toString();
  return `#/constitution/${to.n}${s ? `?${s}` : ''}`;
}
