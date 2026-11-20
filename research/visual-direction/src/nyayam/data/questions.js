// The question index: the everyday questions Nyayam can point to a place for, written in advance by people — never
// generated (C1, C5). Each entry is a claim that this place answers this question, so each carries a review state; all
// are drafts until a legal reviewer signs them off (C2). Matching is deterministic: an entry matches when every group
// in `needs` shares a word with the question. A word ending in `*` matches as a prefix ("demonstrat*" →
// "demonstration"); a phrase with a space must appear as written. More groups matched wins (a more specific question);
// a tie goes to the entry listed first. Concept — not approved.

export const REVIEW = { draft: 'Draft — this match has not been checked by a legal reviewer.' };

const SAY = ['speech', 'expression', 'say', 'said', 'speak*', 'press', 'newspaper*', 'magazine*', 'publish*', 'criticis*', 'criticiz*', 'opinion*', 'write', 'writing', 'book', 'books', 'film', 'films', 'movie*', 'post', 'posts', 'tweet*', 'video*', 'song*', 'cartoon*', 'painting*', 'art'];
const STOP_IT = ['ban', 'bans', 'banned', 'censor*', 'restrict*', 'prohibit*', 'block*', 'stop', 'stopped', 'seize*', 'punish*', 'forbid*', 'limit', 'limits', 'limited'];

export const QUESTION_INDEX = [
  {
    id: 'refund',
    asks: 'A product I bought is faulty and the seller will not refund me. What can I do?',
    needs: [['refund*', 'defective', 'faulty', 'broken', 'damaged', 'seller', 'shopkeeper', 'shop', 'warranty', 'guarantee card', 'replace*', 'consumer*']],
    to: { situation: 'defective-product' },
    review: 'draft',
  },
  {
    id: 'life-emergency',
    asks: 'Can the right to life and personal liberty be suspended in an emergency?',
    needs: [['emergenc*', 'suspend*', 'suspension', 'switch off', 'switched off'], ['life', 'liberty']],
    to: { n: '21', q: 'off' },
    review: 'draft',
  },
  {
    id: 'freedoms-emergency',
    asks: 'Can the freedoms in Article 19 be switched off in an emergency?',
    needs: [['emergenc*', 'suspend*', 'suspension', 'switch off', 'switched off']],
    to: { n: '19', q: 'off' },
    review: 'draft',
  },
  {
    id: 'speech-restricted',
    asks: 'Can the State restrict what I say, write or publish?',
    needs: [STOP_IT, SAY],
    to: { n: '19', q: 'absolute', clauses: ['1a', '2'] },
    review: 'draft',
  },
  {
    id: 'speech',
    asks: 'Is freedom of speech absolute?',
    needs: [SAY],
    to: { n: '19', q: 'absolute', clauses: ['1a', '2'] },
    review: 'draft',
  },
  {
    id: 'protest',
    asks: 'Can I protest, or join a peaceful gathering?',
    needs: [['protest*', 'assembl*', 'march', 'marches', 'rally', 'rallies', 'demonstrat*', 'gather*', 'meeting', 'meetings', 'dharna']],
    to: { n: '19', clauses: ['1b', '3'], lens: 'meaning' },
    review: 'draft',
  },
  {
    id: 'associations',
    asks: 'Can I form or join an association, a union or a co-operative?',
    needs: [['association*', 'union', 'unions', 'co-operative*', 'cooperative*', 'society', 'societies']],
    to: { n: '19', clauses: ['1c', '4'], lens: 'meaning' },
    review: 'draft',
  },
  {
    id: 'movement',
    asks: 'Can I travel, live or settle anywhere in India?',
    needs: [['move', 'moving', 'travel*', 'reside', 'residence', 'settle', 'live anywhere', 'another state', 'relocat*']],
    to: { n: '19', clauses: ['1d', '1e', '5'], lens: 'meaning' },
    review: 'draft',
  },
  {
    id: 'profession',
    asks: 'Can I practise any profession, or carry on any trade or business?',
    needs: [['profession*', 'occupation*', 'trade', 'business*', 'licen*', 'qualification*']],
    to: { n: '19', clauses: ['1g', '6'], lens: 'meaning' },
    review: 'draft',
  },
  {
    id: 'freedoms',
    asks: 'What freedoms does the Constitution give citizens?',
    needs: [['freedom', 'freedoms']],
    to: { n: '19', q: 'what' },
    review: 'draft',
  },
  {
    id: 'arrest',
    asks: 'What protections do I have if I am arrested or detained?',
    needs: [['arrest*', 'detain*', 'detention', 'custody']],
    to: { n: '22' },
    review: 'draft',
  },
  {
    id: 'life',
    asks: 'Who is protected by the right to life and personal liberty?',
    needs: [['life', 'liberty']],
    to: { n: '21', q: 'who' },
    review: 'draft',
  },
  {
    id: 'equality',
    asks: 'Must the State treat everyone as equal?',
    needs: [['equal', 'equally', 'equality', 'unequal*', 'discriminat*']],
    to: { n: '14', q: 'who' },
    review: 'draft',
  },
  {
    id: 'remedy',
    asks: 'Where can I go if my fundamental rights are violated?',
    needs: [['supreme court', 'high court', 'writ', 'writs', 'habeas', 'mandamus', 'certiorari', 'quo warranto', 'enforce*', 'remed*', 'violat*']],
    to: { n: '32', q: 'right' },
    review: 'draft',
  },
];

const words = (q) => q.toLowerCase().replace(/[’']/g, '').split(/[^a-z0-9-]+/).filter(Boolean);

/** The words of a question that a group matches (empty when it matches none). */
function hits(group, ws, text) {
  const out = [];
  for (const term of group) {
    if (term.includes(' ')) {
      if (new RegExp(`\\b${term.replace(/[-]/g, '\\-')}\\b`).test(text)) out.push(term);
    } else if (term.endsWith('*')) {
      const stem = term.slice(0, -1);
      for (const w of ws) if (w.startsWith(stem)) out.push(w);
    } else if (ws.includes(term)) out.push(term);
  }
  return out;
}

/** Every entry whose groups all match, best first: { entry, words } (the question's words that matched). */
export function matchQuestion(raw) {
  const text = raw.toLowerCase().replace(/[’']/g, '');
  const ws = words(raw);
  const found = [];
  QUESTION_INDEX.forEach((entry, order) => {
    const per = entry.needs.map((g) => hits(g, ws, text));
    if (per.some((h) => !h.length)) return;
    found.push({ entry, order, groups: entry.needs.length, words: [...new Set(per.flat())] });
  });
  found.sort((a, b) => b.groups - a.groups || a.order - b.order);
  // One place is enough once: a less specific entry pointing at the same place adds nothing.
  const seen = new Set();
  return found.filter((f) => {
    const key = JSON.stringify(f.entry.to);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
