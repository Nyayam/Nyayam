// An Article's words as lines — one per clause, sub-clause, proviso or explanation — for the Codex experiment. Shared
// by scripts/build-codex-index.mjs (which draws each line on the card) and the reading card (which shows its words),
// so a line on a card is always the same words in the card's list.
//
// The fixture breaks a line only before "(", so a clause the edition prints inside amendment brackets ("… business.
// [(2) Nothing in …") runs on in the line before it (99 times in the Constitution). Here a line also breaks before a
// bracketed clause marker that follows the end of a sentence or clause, and before a proviso or an explanation, which
// the edition prints as paragraphs of their own (the fixture runs 179 provisos and 41 explanations into the line before).
// The role is read with the bracket removed.
// Article 395's text in the fixture runs on into the Schedules; only its own words count.

const BRACKETED = /([;:.—\]])[ \t]*(\[+\(?(?:\d+[A-Z]?|[a-z]{1,4})\))/g;
const PARAGRAPH = /([;:.—\]])[ \t]+(\[*(?:Provided|Explanation)\b)/g;
// "21. Protection of life and personal liberty.—No person …": the heading ("21. … liberty.—") is a line of its own, and
// what follows it (the Article's sentence, or its clause (1)) starts the next line.
// The edition ends a heading with "—"; the fixture also has "––" (124C) and ".-" (330A).
const HEADING = /^(\[?\d+[A-Z]*(?:-[A-Z]+)?\.\s[^\n—]*?(?:—|––|\.-(?=\s)))[ \t]*/;

export const ROLES = ['text', 'clause', 'sub-clause', 'proviso', 'explanation', 'heading'];

export function roleOf(line) {
  const s = line.replace(/^\[+/, '');
  if (/^Provided\b/.test(s)) return 3;
  if (/^Explanation\b/.test(s)) return 4;
  if (/^\(\d+[A-Z]?\)/.test(s)) return 1;
  if (/^\([a-z]{1,4}\)/.test(s)) return 2;
  return 0;
}

/** The Article's own words (395: without the Schedules). */
export const ownWords = (text) => (text ?? '').split(/\[?FIRST SCHEDULE/)[0].trim();

/** [{ role, line }] for an Article's printed text. */
export function linesOf(text) {
  const own = ownWords(text);
  const headed = HEADING.test(own);
  return own
    .replace(HEADING, '$1\n')
    .replace(BRACKETED, '$1\n$2')
    .replace(PARAGRAPH, '$1\n$2')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line, i) => ({ role: i === 0 && headed ? 5 : roleOf(line), line }));
}

/** The clause marker a line starts with ("(2)", "(a)", "Provided", "Explanation"), for labels; '' for running text. */
export function markerOf(line) {
  const s = line.replace(/^\[+/, '');
  const m = s.match(/^\((\d+[A-Z]?|[a-z]{1,4})\)/);
  if (m) return `(${m[1]})`;
  if (/^Provided\b/.test(s)) return 'Proviso';
  if (/^Explanation\b/.test(s)) return 'Explanation';
  return '';
}
