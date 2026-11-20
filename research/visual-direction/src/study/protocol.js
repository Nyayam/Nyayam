// The comprehension study's protocol as data (STUDY_PROTOCOL.md explains it): the two conditions, the counterbalanced
// orders, the tasks, and each Article's answer key. Keys quote or point to the edition's text; free-text answers are
// scored by the moderator against the rubric, and only clause pointing, the two-voices taps, the illustration question
// and the true/false statement are scored automatically. Research only — concept, not approved.

export const CONDITIONS = {
  A: { label: 'Plain text', about: 'The edition’s text of the Article, as a plain page (a conventional legal website).', href: (n) => `#/study/plain/${n}` },
  B: { label: 'Nyayam', about: 'The Article Explorer, and the rest of the prototype.', href: (n) => `#/constitution/${n}` },
};

// Each person reads Article 19 in one condition and Article 21 or 14 in the other; condition and position are both
// counterbalanced. Participant p takes ORDERS[(p - 1) % 8]: 16 people take each order twice.
export const ORDERS = [
  [{ c: 'A', n: '19' }, { c: 'B', n: '21' }],
  [{ c: 'B', n: '19' }, { c: 'A', n: '21' }],
  [{ c: 'A', n: '19' }, { c: 'B', n: '14' }],
  [{ c: 'B', n: '19' }, { c: 'A', n: '14' }],
  [{ c: 'B', n: '21' }, { c: 'A', n: '19' }],
  [{ c: 'A', n: '21' }, { c: 'B', n: '19' }],
  [{ c: 'B', n: '14' }, { c: 'A', n: '19' }],
  [{ c: 'A', n: '14' }, { c: 'B', n: '19' }],
];

// The tasks, in the order asked. `only`: the conditions a task is asked in (the plain text has no explanation and no
// illustrative situations, so the two-voices and illustration tasks are asked with Nyayam only).
export const TASKS = [
  { id: 'protects', kind: 'text-clauses', ask: (n) => `What does Article ${n} protect, and for whom?`, point: 'Then point to the words in the text that say so.' },
  { id: 'limits', kind: 'text-clauses', ask: () => 'Is this right absolute, or can it be limited? How?', point: 'Then point to the words in the text that support your answer.' },
  { id: 'statement', kind: 'truefalse', ask: (n, key) => `True or false: “${key.statement.text}”` },
  { id: 'voices', kind: 'roles', only: ['B'], ask: () => 'The page is now in grey. Tap one passage that is the Constitution’s own words, then one passage that is Nyayam’s explanation.' },
  { id: 'example', kind: 'choice', only: ['B'], ask: (n, key) => `On this page, is “${key.example.title}” a case a court has decided?`, options: [['decided', 'Yes, a decided case'], ['illustration', 'No, an illustration'], ['unsure', 'Not sure']] },
  { id: 'where', kind: 'text', ask: (n) => `Which Part of the Constitution is Article ${n} in?` },
  { id: 'other', kind: 'text', ask: () => 'Name another Article that can switch this right off, suspend its enforcement, or protect laws from it.' },
  { id: 'changed', kind: 'text', ask: (n) => `Has the text of Article ${n} changed since 1950? If so, how?` },
  { id: 'remedy', kind: 'text', ask: () => 'If this right were violated, where could a person go?' },
];

export const tasksFor = (condition) => TASKS.filter((t) => !t.only || t.only.includes(condition));

// Answer keys. Clause ids are the teaching record's (src/nyayam/data), which the plain page shares. The rubrics say what
// the edition's text supports; "Accept" lists what counts as correct, "Partly" what counts as partly correct.
export const KEYS = {
  19: {
    protects: { clauses: ['1', '1a', '1b', '1c', '1d', '1e', '1g'], rubric: 'Accept: citizens (“All citizens”), and the freedoms of speech and expression, assembly, associations, movement, residence, and profession or trade (any three or more). Partly: the freedoms without who holds them.' },
    limits: { clauses: ['2', '3', '4', '5', '6'], rubric: 'Accept: not absolute — clauses (2) to (6) let the State make laws imposing “reasonable restrictions” on stated grounds. Partly: “it can be limited” without how.' },
    statement: { text: 'Freedom of speech is absolute.', answer: false, rubric: 'False: clause (2) allows reasonable restrictions on its exercise.' },
    example: { title: 'A peaceful march is stopped by an order', answer: 'illustration' },
    where: { rubric: 'Accept: Part III (Fundamental Rights), in the group “Right to Freedom”.' },
    other: { rubric: 'Accept: Article 358 (switches it off during a war or external-aggression emergency) or 359 (suspension of enforcement). Also accept 15(5), 31A, 31C or 33 as limits.' },
    changed: { rubric: 'Accept: yes, with any one correct change — clause (2) substituted (1951); “the sovereignty and integrity of India” inserted (1963); sub-clause (f) omitted (1978 Act, from 1979); “or co-operative societies” inserted (2011, from 2012). Partly: “yes” alone.' },
    remedy: { rubric: 'Accept: the Supreme Court (Article 32) or a High Court (Article 226).' },
  },
  21: {
    protects: { clauses: ['body'], rubric: 'Accept: life and personal liberty, of every person (“No person”), not only citizens. Partly: life and liberty without who.' },
    limits: { clauses: ['body'], rubric: 'Accept: it can be taken away only “according to procedure established by law”. Partly: “it can be limited” without how.' },
    statement: { text: 'Article 21 can be suspended during an emergency.', answer: false, rubric: 'False: Article 359(1) lets enforcement of Part III rights be suspended “except articles 20 and 21”.' },
    example: { title: 'A person is detained', answer: 'illustration' },
    where: { rubric: 'Accept: Part III (Fundamental Rights), in the group “Right to Freedom”.' },
    other: { rubric: 'Accept: Article 359 (its enforcement cannot be suspended, “except articles 20 and 21”), or Article 22 (protections against arrest and detention).' },
    changed: { rubric: 'Accept: no — the edition prints no amendment marks in Article 21.' },
    remedy: { rubric: 'Accept: the Supreme Court (Article 32) or a High Court (Article 226).' },
  },
  14: {
    protects: { clauses: ['body'], rubric: 'Accept: equality before the law and the equal protection of the laws, for any person in India; the State is bound. Partly: equality without who.' },
    limits: { clauses: ['body'], rubric: 'Accept: the text itself states no exception; Articles 31A and 31C protect certain laws from challenge under Article 14. Partly: either half.' },
    statement: { text: 'Article 14 protects only citizens.', answer: false, rubric: 'False: it says “any person”.' },
    example: { title: 'A government rule treats two groups of applicants differently', answer: 'illustration' },
    where: { rubric: 'Accept: Part III (Fundamental Rights), in the group “Right to Equality”.' },
    other: { rubric: 'Accept: Article 31A or 31C (laws they cover cannot be struck down for inconsistency with Article 14), or 359 (enforcement can be suspended; Article 14 is not excepted).' },
    changed: { rubric: 'Accept: no — the edition prints no amendment marks in Article 14.' },
    remedy: { rubric: 'Accept: the Supreme Court (Article 32) or a High Court (Article 226).' },
  },
};

// The audit's pass criteria (NYAYAM_EXPERIENCE_AUDIT §O), as the console computes them.
export const CRITERIA = [
  { id: 'evidence', label: 'Accuracy with clause evidence (protects, limits, other, remedy)', target: '≥ 80 % with Nyayam, and ≥ 25 points above plain text' },
  { id: 'voices', label: 'Law vs explanation (grey page)', target: '≥ 90 % with Nyayam' },
  { id: 'example', label: 'Illustration taken for a decided case', target: '0 people' },
  { id: 'device', label: 'Phone accuracy', target: 'within 10 points of laptop' },
  { id: 'statement', label: 'Misconception statement judged correctly', target: '≥ 90 % with Nyayam' },
  { id: 'confidence', label: 'Confident (4–5) and wrong', target: 'no more with Nyayam than with plain text' },
];
