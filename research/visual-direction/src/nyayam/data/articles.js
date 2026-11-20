// Teaching records for the generalisation tests (Articles 21, 14 and 32), on the same template as Article 19.
// Same rules: clauses verbatim and tested; quotes verbatim and tested; relation types, meanings, glosses, practice and
// answers are Nyayam's own words — Draft — not reviewed. Histories: the edition prints no amendment marks in these
// three Articles (printed pages 6, 11 and 19, read from the page images on 7 October 2026); where a neighbouring
// Article's footnote is relevant, it is quoted and attributed to that neighbour.
import { ARTICLE_19 } from './article19.js';

const enforce = [
  { n: '32', type: 'enforces', locator: 'Article 32(1)', via: 'Article 32 speaks of “this Part”.', quote: 'The right to move the Supreme Court by appropriate proceedings for the enforcement of the rights conferred by this Part is guaranteed.', reading: 'You may go to the Supreme Court to enforce this right.' },
  { n: '226', type: 'enforces', locator: 'Article 226(1)', quote: 'for the enforcement of any of the rights conferred by Part III and for any other purpose', reading: 'High Courts may also issue writs to enforce it.' },
];
const protect13 = { n: '13', type: 'protects', locator: 'Article 13(2)', via: 'Article 13 speaks of “this Part”, which is Part III.', quote: 'The State shall not make any law which takes away or abridges the rights conferred by this Part and any law made in contravention of this clause shall, to the extent of the contravention, be void.', reading: 'A law that takes away or abridges this right is void to that extent.' };

const ARTICLE_21 = {
  n: '21',
  meaning: 'No one — citizen or not — may be deprived of life or personal liberty, except according to procedure established by law.',
  clauses: [
    { id: 'head', role: 'heading', p: ['21. Protection of life and personal liberty.—'] },
    { id: 'body', label: '', role: 'rule', p: ['No person shall be deprived of his life or personal liberty except according to procedure established by law.'], gloss: 'Life and personal liberty may be taken away only “according to procedure established by law”. The sentence protects every person, not only citizens.' },
  ],
  terms: [],
  internal: [],
  anatomy: {
    title: 'How the sentence is built',
    parts: [
      { clause: 'body', words: 'No person', role: 'Who is protected', note: 'Any person — compare Article 19, which says “All citizens”.' },
      { clause: 'body', words: 'his life or personal liberty', role: 'What is protected' },
      { clause: 'body', words: 'shall be deprived', role: 'What may not happen' },
      { clause: 'body', words: 'except according to procedure established by law', role: 'The only exception the text states' },
    ],
  },
  relations: [
    { n: '359', type: 'cannot be suspended', locator: 'Article 359(1)', quote: 'the rights conferred by Part III (except articles 20 and 21)', reading: 'During an emergency, enforcement of other Part III rights may be suspended — but not of Articles 20 and 21.' },
    protect13,
    ...enforce,
    { n: '19', type: 'compare', locator: 'Article 19(1)', quote: 'All citizens shall have the right—', reading: 'Article 19’s freedoms belong to citizens; Article 21 speaks of every person.' },
    { n: '22', type: 'continues', locator: 'Article 22', heading: true, reading: 'The next Article sets out protections against arrest and detention.' },
  ],
  history: {
    source: 'The edition’s printed page 11, read from the page image on 7 October 2026.',
    steps: [
      { id: '1950', label: '1950', when: '26 January 1950', title: 'The Constitution comes into force', changes: [], cite: { n: '394', locator: 'Article 394', quote: 'the remaining provisions of this Constitution shall come into force on the twenty-sixth day of January, 1950' } },
      { id: '2024', label: '2024', when: '1 May 2024', title: 'The text in the edition used here', changes: [] },
    ],
    none: 'The edition prints no amendment marks in Article 21: its words read as they are printed here.',
    neighbour: { n: '21A', footnote: 'Ins. by the Constitution (Eighty-sixth Amendment) Act, 2002, s. 2 (w.e.f. 1-4-2010).', page: 11, note: 'A new Article, 21A (right to education), was inserted directly after it.' },
    gaps: [],
  },
  practice: [
    {
      id: 'detained',
      title: 'A person is detained',
      clauses: ['body'],
      settles: 'No person “shall be deprived of his life or personal liberty except according to procedure established by law”.',
      open: 'What procedure applies, and whether it was followed. What “procedure established by law” requires has been shaped by court judgments, which Nyayam does not yet hold.',
      who: 'Article 22 sets out protections against arrest and detention; the courts enforce the right (Articles 32 and 226).',
    },
  ],
  casesNote: 'Much of what Article 21 is understood to protect today comes from court judgments. Nyayam holds no reviewed case material yet, so this page shows only what the text itself says.',
  questions: [
    { id: 'who', q: 'Who is protected?', lens: 'structure', clauses: ['body'], answer: 'Every person: the sentence begins “No person”.' },
    { id: 'taken', q: 'Can life or liberty ever be taken away?', lens: 'structure', clauses: ['body'], answer: 'Only “according to procedure established by law” — that is the one exception the text states.' },
    { id: 'off', q: 'Can it be suspended in an emergency?', lens: 'connections', clauses: ['body'], answer: 'Article 359 lets enforcement of Part III rights be suspended, but it excepts Articles 20 and 21.' },
    { id: 'more', q: 'Is that all it means?', lens: 'practice', clauses: ['body'], answer: 'The text is one sentence. Much of its meaning in practice comes from court judgments, which Nyayam does not yet hold.' },
  ],
  next: [
    { n: '22', why: 'Protections against arrest and detention.' },
    { n: '32', why: 'How to enforce it: the right to go to the Supreme Court.' },
    { n: '19', why: 'The freedoms of citizens — and how they can be limited.' },
  ],
};

const ARTICLE_14 = {
  n: '14',
  meaning: 'The State must treat every person as equal before the law, and give every person the equal protection of the laws, anywhere in India.',
  clauses: [
    { id: 'head', role: 'heading', p: ['14. Equality before law.—'] },
    { id: 'body', label: '', role: 'rule', p: ['The State shall not deny to any person equality before the law or the equal protection of the laws within the territory of India.'], gloss: 'A duty on the State, owed to every person in India: equality before the law, and the equal protection of the laws.' },
  ],
  terms: [{ words: 'The State', n: '12', locator: 'Article 12', scope: 'for Part III', quote: '“the State” includes the Government and Parliament of India and the Government and the Legislature of each of the States and all local or other authorities within the territory of India or under the control of the Government of India' }],
  internal: [],
  anatomy: {
    title: 'How the sentence is built',
    parts: [
      { clause: 'body', words: 'The State', role: 'Who is bound', note: 'Defined for Part III by Article 12.' },
      { clause: 'body', words: 'any person', role: 'Who is protected' },
      { clause: 'body', words: 'equality before the law', role: 'First guarantee' },
      { clause: 'body', words: 'the equal protection of the laws', role: 'Second guarantee' },
      { clause: 'body', words: 'within the territory of India', role: 'Where' },
    ],
  },
  relations: [
    { n: '12', type: 'defines', locator: 'Article 12', quote: '“the State” includes the Government and Parliament of India', reading: 'Who “the State” is, for this Part.' },
    protect13,
    ...enforce,
    { n: '31A', type: 'shields laws', locator: 'Article 31A(1)', quote: 'shall be deemed to be void on the ground that it is inconsistent with, or takes away or abridges any of the rights conferred by [article 14 or article 19]', reading: 'The laws it lists cannot be struck down for being inconsistent with Article 14 or 19.' },
    { n: '31C', type: 'shields laws', locator: 'Article 31C', quote: 'shall be deemed to be void on the ground that it is inconsistent with, or takes away or abridges any of the rights conferred by [article 14 or article 19;]', reading: 'Laws giving effect to certain Directive Principles cannot be struck down for being inconsistent with Article 14 or 19.' },
    { n: '359', type: 'suspends enforcement', locator: 'Article 359(1)', quote: 'the rights conferred by Part III (except articles 20 and 21)', reading: 'Article 14 is not among the exceptions to the suspension Article 359 allows.' },
  ],
  history: {
    source: 'The edition’s printed page 6, read from the page image on 7 October 2026.',
    steps: [
      { id: '1950', label: '1950', when: '26 January 1950', title: 'The Constitution comes into force', changes: [], cite: { n: '394', locator: 'Article 394', quote: 'the remaining provisions of this Constitution shall come into force on the twenty-sixth day of January, 1950' } },
      { id: '2024', label: '2024', when: '1 May 2024', title: 'The text in the edition used here', changes: [] },
    ],
    none: 'The edition prints no amendment marks in Article 14: its words read as they are printed here.',
    gaps: [],
  },
  practice: [
    {
      id: 'differently',
      title: 'A government rule treats two groups of applicants differently',
      clauses: ['body'],
      settles: '“The State shall not deny to any person equality before the law or the equal protection of the laws”.',
      open: 'Whether this difference is allowed. The text does not say when treating people differently is permitted.',
      who: 'The courts, if the rule is challenged (Articles 32 and 226).',
    },
  ],
  casesNote: 'What “equality before the law” and “equal protection of the laws” require in a particular case has been worked out by the courts. Nyayam holds no reviewed case material yet.',
  questions: [
    { id: 'bound', q: 'Who must give equality?', lens: 'structure', clauses: ['body'], answer: '“The State” — defined for Part III by Article 12.' },
    { id: 'who', q: 'Who is protected?', lens: 'structure', clauses: ['body'], answer: 'Any person, within the territory of India.' },
    { id: 'shield', q: 'Can a law be protected from it?', lens: 'connections', clauses: ['body'], answer: 'Articles 31A and 31C say the laws they cover cannot be struck down for being inconsistent with Article 14 or 19.' },
  ],
  next: [
    { n: '15', why: 'The next Article: no discrimination on grounds of religion, race, caste, sex or place of birth.' },
    { n: '19', why: 'Six freedoms of citizens — also shielded from challenge by Articles 31A and 31C.' },
    { n: '32', why: 'How to enforce it.' },
  ],
};

const ARTICLE_32 = {
  n: '32',
  meaning: 'The right to go to the Supreme Court to enforce the rights in Part III, and what the Court can do about them.',
  clauses: [
    { id: 'head', role: 'heading', p: ['32. Remedies for enforcement of rights conferred by this Part.—'] },
    { id: '1', label: '(1)', role: 'right', p: ['(1) The right to move the Supreme Court by appropriate proceedings for the enforcement of the rights conferred by this Part is guaranteed.'], gloss: 'You may go to the Supreme Court to enforce your Part III rights. The right to do so is itself guaranteed.' },
    { id: '2', label: '(2)', role: 'power', p: ['(2) The Supreme Court shall have power to issue directions or orders or writs, including writs in the nature of habeas corpus, mandamus, prohibition, quo warranto and certiorari, whichever may be appropriate, for the enforcement of any of the rights conferred by this Part.'], gloss: 'What the Court may do: give directions or orders, or issue writs — five kinds are named — to enforce those rights.' },
    { id: '3', label: '(3)', role: 'extension', p: ['(3) Without prejudice to the powers conferred on the Supreme Court by clauses (1) and (2), Parliament may by law empower any other court to exercise within the local limits of its jurisdiction all or any of the powers exercisable by the Supreme Court under clause (2).'], gloss: 'Parliament may give other courts these powers too, within their own areas — without taking anything from the Supreme Court.' },
    { id: '4', label: '(4)', role: 'guarantee', p: ['(4) The right guaranteed by this article shall not be suspended except as otherwise provided for by this Constitution.'], gloss: 'This right cannot be suspended unless the Constitution itself provides for it.' },
  ],
  terms: [],
  internal: [{ from: '3', words: 'clauses (1) and (2)', to: '1' }, { from: '3', words: 'under clause (2)', to: '2' }],
  anatomy: {
    title: 'What the Article gives, and to whom',
    parts: [
      { clause: '1', words: 'The right to move the Supreme Court', role: 'A right, for you' },
      { clause: '2', words: 'The Supreme Court shall have power to issue directions or orders or writs', role: 'A power, for the Court' },
      { clause: '2', words: 'habeas corpus, mandamus, prohibition, quo warranto and certiorari', role: 'The writs it names' },
      { clause: '3', words: 'Parliament may by law empower any other court', role: 'A power, for Parliament' },
      { clause: '4', words: 'shall not be suspended except as otherwise provided for by this Constitution', role: 'A guarantee, with one exception' },
    ],
  },
  relations: [
    { n: '226', type: 'parallel power', locator: 'Article 226(1)', quote: 'every High Court shall have power', reading: 'High Courts have their own power to issue writs, including for Part III rights.' },
    { n: '359', type: 'can suspend', locator: 'Article 359(1)', quote: 'the right to move any court for the enforcement of such of', reading: 'One of the provisions clause (4) points to: during an emergency, the President may suspend the right to move a court for named Part III rights (not Articles 20 and 21).' },
    { n: '139', type: 'extends', locator: 'Article 139', quote: 'for any purposes other than those mentioned in clause (2) of article 32', reading: 'Parliament may give the Supreme Court writ powers for other purposes too.' },
    { n: '35', type: 'refers to', locator: 'Article 35', quote: 'clause (3) of article 32', reading: 'Laws under clause (3) are for Parliament, not State Legislatures.' },
    protect13,
  ],
  history: {
    source: 'The edition’s printed page 19, read from the page image on 7 October 2026.',
    steps: [
      { id: '1950', label: '1950', when: '26 January 1950', title: 'The Constitution comes into force', changes: [], cite: { n: '394', locator: 'Article 394', quote: 'the remaining provisions of this Constitution shall come into force on the twenty-sixth day of January, 1950' } },
      { id: '2024', label: '2024', when: '1 May 2024', title: 'The text in the edition used here', changes: [] },
    ],
    none: 'The edition prints no amendment marks in Article 32: its words read as they are printed here.',
    neighbour: { n: '32A', footnote: 'Ins. by the Constitution (Forty-second Amendment) Act, 1976, s. 6 (w.e.f. 1-2-1977).', page: 19, note: 'A neighbouring Article, 32A, inserted in 1977, limited proceedings under Article 32 (its heading: “Constitutional validity of State laws not to be considered in proceedings under article 32”). The edition records that it was omitted by the Constitution (Forty-third Amendment) Act, 1977, with effect from 13 April 1978.' },
    gaps: [],
  },
  practice: [
    {
      id: 'petition',
      title: 'A person believes a law restricts one of their Article 19 freedoms unreasonably',
      clauses: ['1', '2'],
      settles: '“The right to move the Supreme Court by appropriate proceedings for the enforcement of the rights conferred by this Part is guaranteed” — clause (1). The Court may issue directions, orders or writs — clause (2).',
      open: 'Which proceedings are “appropriate”, and what the Court decides. The text does not set out the procedure.',
      who: 'The Supreme Court; a High Court also has power under Article 226.',
    },
  ],
  casesNote: 'How the Court has used these powers is recorded in judgments. Nyayam holds no reviewed case material yet.',
  questions: [
    { id: 'right', q: 'What does it give me?', lens: 'structure', clauses: ['1'], answer: 'The right to move the Supreme Court to enforce Part III rights — and that right is itself guaranteed.' },
    { id: 'power', q: 'What can the Court do?', lens: 'meaning', clauses: ['2'], answer: 'Issue directions, orders or writs, including the five writs clause (2) names.' },
    { id: 'off', q: 'Can this right be suspended?', lens: 'connections', clauses: ['4'], answer: 'Only as the Constitution provides — Article 359 is one such provision.' },
  ],
  next: [
    { n: '226', why: 'The High Courts’ power to issue writs.' },
    { n: '19', why: 'The freedoms most often enforced this way.' },
    { n: '359', why: 'When the right to go to court can be suspended.' },
  ],
};

export const RECORDS = { 19: ARTICLE_19, 21: ARTICLE_21, 14: ARTICLE_14, 32: ARTICLE_32 };
export const recordFor = (n) => RECORDS[n] ?? null;
// Articles with explanation, for the index and the home page.
export const EXPLAINED = ['19', '21', '14', '32'];
