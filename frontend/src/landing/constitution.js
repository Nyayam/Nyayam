// The Constitution's structure, for the landing page only: Parts, Articles, headings and amendment marks.
//
// constitution-index.json is copied unchanged from the research app (research/visual-direction/src/nyayam/data/),
// which derived it from "The Constitution of India [As on 1st May, 2024]" (Legislative Department; the file's
// `source` field). It is not reviewed legal knowledge (C2): the landing page uses it only to show the document's
// shape and to name a few Articles. Nothing here links to or explains an Article.
import data from './constitution-index.json';

export const PARTS = data.parts.map((p) => ({ ...p, articles: [] }));
const partById = new Map(PARTS.map((p) => [p.id, p]));
export const ARTICLES = data.articles.map((a, index) => ({ ...a, index }));
const byN = new Map(ARTICLES.map((a) => [a.n.toLowerCase(), a]));
for (const a of ARTICLES) partById.get(a.part)?.articles.push(a);

export const getArticle = (n) => byN.get(String(n).toLowerCase()) ?? null;
export const getPart = (id) => partById.get(id) ?? null;
export const IN_FORCE = ARTICLES.filter((a) => !a.omitted).length;
export const headingOf = (a) => a.heading.replace(/\.$/, '');
