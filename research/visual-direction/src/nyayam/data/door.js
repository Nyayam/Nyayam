// The Constitution's front door: the entry questions and the worked examples it offers. Each entry question opens an
// explained Article with one of its own questions open (the question must exist in that Article's teaching record;
// e2e/nyayam-content.spec.js checks it). The citizen's wording is Nyayam's; the answer is the record's draft.
// Concept — not approved.

export const ENTRY_QUESTIONS = [
  { ask: 'Can I say what I think?', n: '19', q: 'absolute' },
  { ask: 'Can I be held without a reason?', n: '21', q: 'taken' },
  { ask: 'Must the State treat me as an equal?', n: '14', q: 'who' },
  { ask: 'Where do I go if my rights are violated?', n: '32', q: 'right' },
];

// Typed into Find, each of these matches a question in the question index (./questions.js); the results page names it.
export const FIND_EXAMPLES = ['Can the government ban a book?', 'Can I protest?', 'Can my liberty be suspended in an emergency?'];
