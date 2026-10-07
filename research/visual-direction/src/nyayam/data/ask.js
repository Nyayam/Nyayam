// "Find": a deterministic look-up, not a chatbot (C5). It recognises an Article number; then the questions in the
// question index (./questions.js: written in advance, each a draft claim awaiting review), naming the one it matched;
// otherwise it searches Article headings, then texts. Every result is a place: a page, a clause, a view. Nothing is
// generated.
import { ARTICLES, getArticle, loadTexts, recordOf } from './law.js';
import { matchQuestion } from './questions.js';

const STOP = new Set(['the', 'a', 'an', 'is', 'are', 'of', 'to', 'in', 'my', 'what', 'can', 'i', 'me', 'and', 'or', 'for', 'on', 'be', 'it', 'do', 'does', 'how', 'who', 'about', 'article', 'art', 'constitution', 'india', 'law', 'right', 'rights']);

/** An Article by number (a place), a question from the index (a match), a list of places, or nothing (with why). */
export function ask(raw) {
  const q = raw.trim().toLowerCase();
  if (!q) return { kind: 'empty' };
  // An Article by number: "19", "article 19", "art. 21A", or a sentence that names one.
  const num = q.match(/^(?:art(?:icle)?\.?\s*)?(\d+[a-z]{0,2})$/) ?? q.match(/\bart(?:icle)?\.?\s*(\d+[a-z]{0,2})\b/);
  if (num) {
    const a = getArticle(num[1]);
    return a ? { kind: 'place', to: { n: a.n } } : { kind: 'none', reason: `There is no Article ${num[1].toUpperCase()} in the Constitution as printed in the 1 May 2024 edition.` };
  }
  // A question the index holds: the best match, named, with the others that also match.
  const found = matchQuestion(q);
  if (found.length) return { kind: 'match', best: found[0], also: found.slice(1, 4) };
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

/** A place in words: "Article 19, clauses (1)(a) and (2)", or the situation's name. */
export function describePlace(to) {
  if (to.situation) return 'The situation: a faulty product, and the seller refuses a refund';
  const a = getArticle(to.n);
  const rec = a && recordOf(a);
  // Clause ids name their place in the Article: "1a" is clause (1)(a), "2" is clause (2).
  const labels = (to.clauses ?? []).map((id) => {
    const m = id.match(/^(\d+)([a-z]?)$/);
    if (m) return m[2] ? `(${m[1]})(${m[2]})` : `(${m[1]})`;
    return rec?.clauses.find((x) => x.id === id)?.label || null;
  });
  const named = labels.filter(Boolean);
  const where = named.length ? `, clause${named.length > 1 ? 's' : ''} ${named.length > 1 ? `${named.slice(0, -1).join(', ')} and ${named.at(-1)}` : named[0]}` : '';
  return `Article ${a?.n ?? to.n}${where}`;
}
