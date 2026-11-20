// Article 19: the flagship teaching record. Concept — not approved; research data.
//
// What is what:
// - `clauses`: the verbatim text of the 1 May 2024 edition (src/data/constitution.json), cut into clauses. A test checks
//   that, joined, they are the edition's text character for character (whitespace aside). Square brackets are the
//   edition's own amendment marks; each bracketed piece names the step that put it there.
// - `history`: only what the edition's own footnotes state (printed pages 9–11, read from the page images on
//   7 October 2026). Where a footnote says words were substituted or omitted without quoting them, the earlier words
//   are "not yet sourced" — never guessed.
// - `relations`: quotes are verbatim from the other Articles (tested); the relation type ("switches off") is Nyayam's
//   reading and therefore a draft.
// - `meaning`, `gloss`, `practice`, `questions.answer`: Nyayam's own words. Draft — not reviewed. Never legal advice.

const ins = (step, t) => ({ ins: step, t });
const sub = (step, t, extra = {}) => ({ sub: step, t, ...extra });

export const ARTICLE_19 = {
  n: '19',
  level: 3,
  meaning: 'Six freedoms that every citizen has — and, for each one, the kinds of law the State may still make to restrict it.',
  clauses: [
    { id: 'head', role: 'heading', p: ['19. Protection of certain rights regarding freedom of speech, etc.—'] },
    { id: '1', label: '(1)', role: 'lead', p: ['(1) All citizens shall have the right—'], gloss: 'These are rights of citizens. Article 21, by contrast, speaks of every person.' },
    { id: '1a', label: '(a)', role: 'freedom', name: 'Speech and expression', p: ['(a) to freedom of speech and expression;'], gloss: 'The freedom to speak and to express yourself.' },
    { id: '1b', label: '(b)', role: 'freedom', name: 'Assembly', p: ['(b) to assemble peaceably and without arms;'], gloss: 'The freedom to gather with others — peacefully and without weapons.' },
    { id: '1c', label: '(c)', role: 'freedom', name: 'Associations', p: ['(c) to form associations or unions ', ins('2012', 'or co-operative societies'), ';'], gloss: 'The freedom to form associations or unions, and, since 2012, co-operative societies.' },
    { id: '1d', label: '(d)', role: 'freedom', name: 'Movement', p: ['(d) to move freely throughout the territory of India;'], gloss: 'The freedom to move anywhere in India.' },
    { id: '1e', label: '(e)', role: 'freedom', name: 'Residence', p: ['(e) to reside and settle in any part of the territory of India; ', ins('1979', 'and')], gloss: 'The freedom to live and settle anywhere in India.' },
    { id: '1f', label: '(f)', role: 'omitted', name: 'Omitted', p: [{ omit: '1979', t: '(f)* * * * *' }], gloss: 'A freedom stood here. It was omitted with effect from 20 June 1979. The edition does not print its words.' },
    { id: '1g', label: '(g)', role: 'freedom', name: 'Profession, trade and business', p: ['(g) to practise any profession, or to carry on any occupation, trade or business.'], gloss: 'The freedom to follow any profession, or to carry on any occupation, trade or business.' },
    {
      id: '2',
      label: '(2)',
      role: 'limit',
      limits: ['1a'],
      p: [
        sub('1951', [
          '(2) Nothing in sub-clause (a) of clause (1) shall affect the operation of any existing law, or prevent the State from making any law, in so far as such law imposes reasonable restrictions on the exercise of the right conferred by the said sub-clause in the interests of ',
          ins('1963', 'the sovereignty and integrity of India'),
          ', the security of the State, friendly relations with foreign States, public order, decency or morality, or in relation to contempt of court, defamation or incitement to an offence.',
        ]),
      ],
      gloss: 'The limit on freedom (a). Laws may impose “reasonable restrictions” on speech and expression in the interests of the matters listed here. The text does not itself say what makes a restriction reasonable.',
    },
    {
      id: '3',
      label: '(3)',
      role: 'limit',
      limits: ['1b'],
      p: ['(3) Nothing in sub-clause (b) of the said clause shall affect the operation of any existing law in so far as it imposes, or prevent the State from making any law imposing, in the interests of ', ins('1963', 'the sovereignty and integrity of India or'), ' public order, reasonable restrictions on the exercise of the right conferred by the said sub-clause.'],
      gloss: 'The limit on freedom (b), assembly: reasonable restrictions in the interests of the sovereignty and integrity of India, or of public order.',
    },
    {
      id: '4',
      label: '(4)',
      role: 'limit',
      limits: ['1c'],
      p: ['(4) Nothing in sub-clause (c) of the said clause shall affect the operation of any existing law in so far as it imposes, or prevent the State from making any law imposing, in the interests of ', ins('1963', 'the sovereignty and integrity of India or'), ' public order or morality, reasonable restrictions on the exercise of the right conferred by the said sub-clause.'],
      gloss: 'The limit on freedom (c), associations: the sovereignty and integrity of India, public order, or morality.',
    },
    {
      id: '5',
      label: '(5)',
      role: 'limit',
      limits: ['1d', '1e'],
      p: ['(5) Nothing in ', sub('1979', 'sub-clauses (d) and (e)', { was: 'sub-clauses (d), (e) and (f)' }), ' of the said clause shall affect the operation of any existing law in so far as it imposes, or prevent the State from making any law imposing, reasonable restrictions on the exercise of any of the rights conferred by the said sub-clauses either in the interests of the general public or for the protection of the interests of any Scheduled Tribe.'],
      gloss: 'One limit for two freedoms, (d) movement and (e) residence: the interests of the general public, or protecting the interests of any Scheduled Tribe.',
    },
    {
      id: '6',
      label: '(6)',
      role: 'limit',
      limits: ['1g'],
      p: ['(6) Nothing in sub-clause (g) of the said clause shall affect the operation of any existing law in so far as it imposes, or prevent the State from making any law imposing, in the interests of the general public, reasonable restrictions on the exercise of the right conferred by the said sub-clause, and, in particular, ', sub('1951', 'nothing in the said sub-clause shall affect the operation of any existing law in so far as it relates to, or prevent the State from making any law relating to,—', { open: true })],
      gloss: 'The limit on freedom (g), profession and trade: the interests of the general public. It also says that freedom (g) does not stand in the way of two kinds of law, listed below.',
    },
    { id: '6i', label: '(i)', role: 'limit-item', limits: ['1g'], p: [sub('1951', '(i) the professional or technical qualifications necessary for practising any profession or carrying on any occupation, trade or business; or', { cont: true })], gloss: 'Laws about the qualifications a profession, occupation, trade or business requires.' },
    { id: '6ii', label: '(ii)', role: 'limit-item', limits: ['1g'], p: [sub('1951', '(ii) the carrying on by the State, or by a corporation owned or controlled by the State, of any trade, business, industry or service, whether to the exclusion, complete or partial, of citizens or otherwise.', { close: true })], gloss: 'Laws under which the State, or a corporation it owns or controls, carries on a trade, business, industry or service — even to the exclusion of citizens.' },
  ],

  // Words in the text defined elsewhere in the Constitution. Verbatim quotes; tested.
  terms: [
    { words: 'the State', n: '12', locator: 'Article 12', scope: 'for Part III', quote: '“the State” includes the Government and Parliament of India and the Government and the Legislature of each of the States and all local or other authorities within the territory of India or under the control of the Government of India' },
    { words: 'existing law', n: '366', locator: 'Article 366(10)', scope: 'for the whole Constitution', quote: '“existing law” means any law, Ordinance, order, bye-law, rule or regulation passed or made before the commencement of this Constitution by any Legislature, authority or person having power to make such a law, Ordinance, order, bye-law, rule or regulation' },
    { words: 'Scheduled Tribe', n: '366', locator: 'Article 366(25)', scope: 'for the whole Constitution', quote: '“Scheduled Tribes” means such tribes or tribal communities or parts of or groups within such tribes or tribal communities as are deemed under article 342 to be Scheduled Tribes for the purposes of this Constitution' },
  ],
  // References inside the Article: the clause, the words, the clause they point to.
  internal: [
    { from: '2', words: 'sub-clause (a) of clause (1)', to: '1a' },
    { from: '3', words: 'sub-clause (b) of the said clause', to: '1b' },
    { from: '4', words: 'sub-clause (c) of the said clause', to: '1c' },
    { from: '5', words: 'sub-clauses (d) and (e)', to: '1d' },
    { from: '6', words: 'sub-clause (g) of the said clause', to: '1g' },
  ],

  // Structure: the grounds on which each freedom may be restricted, as the limiting clauses state them. Every cell
  // names its clause and the exact words (tested to occur in that clause).
  structure: {
    title: 'Which grounds may limit which freedom',
    rows: [
      { group: 'In the interests of', id: 'sovereignty', label: 'The sovereignty and integrity of India' },
      { group: 'In the interests of', id: 'security', label: 'The security of the State' },
      { group: 'In the interests of', id: 'foreign', label: 'Friendly relations with foreign States' },
      { group: 'In the interests of', id: 'order', label: 'Public order' },
      { group: 'In the interests of', id: 'morality', label: 'Decency or morality' },
      { group: 'In the interests of', id: 'public', label: 'The general public' },
      { group: 'For the protection of', id: 'tribes', label: 'The interests of any Scheduled Tribe' },
      { group: 'In relation to', id: 'contempt', label: 'Contempt of court' },
      { group: 'In relation to', id: 'defamation', label: 'Defamation' },
      { group: 'In relation to', id: 'incitement', label: 'Incitement to an offence' },
      { group: 'Laws relating to', id: 'qualifications', label: 'Professional or technical qualifications' },
      { group: 'Laws relating to', id: 'statetrade', label: 'Trade or business carried on by the State' },
    ],
    columns: ['1a', '1b', '1c', '1d', '1e', '1f', '1g'],
    cells: [
      ['1a', 'sovereignty', '2', 'the sovereignty and integrity of India'],
      ['1a', 'security', '2', 'the security of the State'],
      ['1a', 'foreign', '2', 'friendly relations with foreign States'],
      ['1a', 'order', '2', 'public order'],
      ['1a', 'morality', '2', 'decency or morality'],
      ['1a', 'contempt', '2', 'contempt of court'],
      ['1a', 'defamation', '2', 'defamation'],
      ['1a', 'incitement', '2', 'incitement to an offence'],
      ['1b', 'sovereignty', '3', 'the sovereignty and integrity of India'],
      ['1b', 'order', '3', 'public order'],
      ['1c', 'sovereignty', '4', 'the sovereignty and integrity of India'],
      ['1c', 'order', '4', 'public order'],
      ['1c', 'morality', '4', 'morality', 'morality only, not decency'],
      ['1d', 'public', '5', 'the general public'],
      ['1d', 'tribes', '5', 'the protection of the interests of any Scheduled Tribe'],
      ['1e', 'public', '5', 'the general public'],
      ['1e', 'tribes', '5', 'the protection of the interests of any Scheduled Tribe'],
      ['1g', 'public', '6', 'the general public'],
      ['1g', 'qualifications', '6i', 'the professional or technical qualifications necessary for practising any profession or carrying on any occupation, trade or business'],
      ['1g', 'statetrade', '6ii', 'the carrying on by the State, or by a corporation owned or controlled by the State, of any trade, business, industry or service'],
    ].map(([col, row, clause, words, note]) => ({ col, row, clause, words, note })),
    reading: [
      'Speech and expression can be restricted on the most grounds: eight, all in clause (2).',
      'Public order can limit speech, assembly and associations — not movement, residence or profession.',
      'Movement and residence share one limiting clause, (5), the only one that protects the interests of Scheduled Tribes.',
      'Freedom (f) has no row of its own any more: it was omitted with effect from 20 June 1979.',
    ],
  },

  // Other Articles that act on this one. Quotes verbatim (tested); `type` is Nyayam's reading (draft).
  relations: [
    { n: '13', type: 'protects', locator: 'Article 13(2)', via: 'Article 13 speaks of “this Part”, which is Part III and includes Article 19.', quote: 'The State shall not make any law which takes away or abridges the rights conferred by this Part and any law made in contravention of this clause shall, to the extent of the contravention, be void.', reading: 'A law that takes away or abridges these freedoms is void to that extent.' },
    { n: '32', type: 'enforces', locator: 'Article 32(1)', via: 'Article 32 speaks of “this Part”.', quote: 'The right to move the Supreme Court by appropriate proceedings for the enforcement of the rights conferred by this Part is guaranteed.', reading: 'You may go to the Supreme Court to enforce these freedoms.' },
    { n: '226', type: 'enforces', locator: 'Article 226(1)', quote: 'for the enforcement of any of the rights conferred by Part III and for any other purpose', reading: 'High Courts may also issue writs to enforce them.' },
    { n: '358', type: 'switches off', locator: 'Article 358(1)', condition: 'While a Proclamation of Emergency declaring that the security of India or any part of the territory thereof is threatened by war or by external aggression is in operation', quote: 'nothing in article 19 shall restrict the power of the State as defined in Part III to make any law or to take any executive action', reading: 'While an emergency declared because of war or external aggression is in operation, Article 19 does not restrict the State’s power to make laws or take executive action.' },
    { n: '359', type: 'suspends enforcement', locator: 'Article 359(1)', quote: 'the rights conferred by Part III (except articles 20 and 21)', reading: 'During an emergency, the President may suspend the right to go to court to enforce Part III rights — except Articles 20 and 21.' },
    { n: '15', type: 'carves out', locator: 'Article 15(5)', clause: '1g', quote: 'Nothing in this article or in sub-clause (g) of clause (1) of article 19 shall prevent the State from making any special provision, by law, for the advancement of any socially and educationally backward classes of citizens or for the Scheduled Castes or the Scheduled Tribes', reading: 'Freedom (g) does not prevent certain special provisions about admission to educational institutions.' },
    { n: '31A', type: 'shields laws', locator: 'Article 31A(1)', quote: 'shall be deemed to be void on the ground that it is inconsistent with, or takes away or abridges any of the rights conferred by [article 14 or article 19]', reading: 'The laws it lists cannot be struck down for being inconsistent with Article 14 or 19.' },
    { n: '31C', type: 'shields laws', locator: 'Article 31C', quote: 'no law giving effect to the policy of the State towards securing [all or any of the principles laid down in Part IV] shall be deemed to be void on the ground that it is inconsistent with, or takes away or abridges any of the rights conferred by [article 14 or article 19;]', reading: 'Laws giving effect to certain Directive Principles cannot be struck down for being inconsistent with Article 14 or 19.' },
    { n: '33', type: 'lets Parliament modify', locator: 'Article 33', via: 'Article 33 speaks of “this Part”.', quote: 'Parliament may, by law, determine to what extent any of the rights conferred by this Part shall, in their application to,—', reading: 'Parliament may restrict these rights for the armed forces and certain other forces and services.' },
    { n: '305', type: 'refers to', locator: 'Article 305', clause: '6ii', quote: 'any such matter as is referred to in sub-clause (ii) of clause (6) of article 19', reading: 'Article 305, on trade and commerce, borrows clause (6)(ii)’s subject: trade or business carried on by the State.' },
  ],

  history: {
    source: 'The edition’s footnotes on its printed pages 9, 10 and 11, read from the page images on 7 October 2026.',
    steps: [
      { id: '1950', label: '1950', when: '26 January 1950', title: 'The Constitution comes into force', changes: [], cite: { n: '394', locator: 'Article 394', quote: 'the remaining provisions of this Constitution shall come into force on the twenty-sixth day of January, 1950' } },
      {
        id: '1951',
        label: '1951',
        when: '1951',
        title: 'The Constitution (First Amendment) Act, 1951',
        changes: [
          { clause: '2', footnote: 'Subs. by the Constitution (First Amendment) Act, 1951, s. 3, for cl. (2) (with retrospective effect).', page: 10, mark: 3, earlier: null },
          { clause: '6', footnote: 'Subs. by the Constitution (First Amendment) Act, 1951, s. 3, for certain words (w.e.f. 18-6-1951).', page: 11, mark: 1, earlier: null },
        ],
      },
      {
        id: '1963',
        label: '1963',
        when: '5 October 1963',
        title: 'The Constitution (Sixteenth Amendment) Act, 1963',
        changes: [{ clause: '2', also: ['3', '4'], footnote: 'Ins. by the Constitution (Sixteenth Amendment) Act, 1963, s. 2 (w.e.f. 5-10-1963).', page: 10, mark: 4 }],
      },
      {
        id: '1979',
        label: '1979',
        when: '20 June 1979',
        title: 'The Constitution (Forty-fourth Amendment) Act, 1978',
        changes: [
          { clause: '1e', footnote: 'Ins. by the Constitution (Forty-fourth Amendment) Act, 1978, s. 2 (w.e.f. 20-6-1979).', page: 10, mark: 1 },
          { clause: '1f', footnote: 'Sub-clause (f) omitted by s.2, ibid. (w.e.f. 20-6-1979).', page: 10, mark: 2, earlier: null },
          { clause: '5', footnote: 'Subs. by the Constitution (Forty-fourth Amendment) Act, 1978, s. 2, for "sub-clauses (d), (e) and (f)" (w.e.f. 20-6-1979).', page: 10, mark: 5, earlier: 'sub-clauses (d), (e) and (f)' },
        ],
      },
      {
        id: '2012',
        label: '2012',
        when: '8 February 2012',
        title: 'The Constitution (Ninety-seventh Amendment) Act, 2011',
        changes: [{ clause: '1c', footnote: 'Ins. by the Constitution (Ninety-seventh Amendment) Act, 2011, s. 2 (w.e.f. 8-2-2012).', page: 9, mark: 2 }],
      },
      { id: '2024', label: '2024', when: '1 May 2024', title: 'The text in the edition used here', changes: [] },
    ],
    // What the edition does not tell us, said once.
    gaps: [
      'The words of clause (2) before 1951, and the words in clause (6) that the First Amendment replaced, are not quoted in the edition.',
      'The words of sub-clause (f) are not printed: the edition shows only that it was omitted.',
      'The Amendment Acts themselves are not yet registered as sources, so these steps rest on the edition’s footnotes alone.',
    ],
  },

  // Illustrative situations: which words a situation engages, what the text settles, what it leaves open, who decides.
  // Never an outcome. Draft — not reviewed.
  practice: [
    {
      id: 'march',
      title: 'A peaceful march is stopped by an order',
      clauses: ['1b', '3'],
      settles: 'Assembling “peaceably and without arms” is a freedom of every citizen — clause (1)(b). Laws may impose reasonable restrictions on it “in the interests of the sovereignty and integrity of India or public order” — clause (3).',
      open: 'Whether this particular order is a reasonable restriction in the interests of public order. The text does not decide that.',
      who: 'A person may move the Supreme Court (Article 32) or a High Court (Article 226) to enforce the freedom.',
    },
    {
      id: 'clinic',
      title: 'Someone is told they need a recognised qualification to open a clinic',
      clauses: ['1g', '6', '6i'],
      settles: 'Practising a profession is a freedom — clause (1)(g). Clause (6)(i) says that freedom does not affect laws relating to “the professional or technical qualifications necessary for practising any profession”.',
      open: 'Whether the specific rule they were told about is such a law, and what it requires.',
      who: 'The courts, if the rule is challenged (Articles 32 and 226).',
    },
    {
      id: 'move',
      title: 'A family moves to another State for work',
      clauses: ['1d', '1e', '5'],
      settles: 'Moving freely throughout India and settling in any part of it are freedoms of citizens — clauses (1)(d) and (1)(e). Laws may restrict them in the interests of the general public or to protect the interests of any Scheduled Tribe — clause (5).',
      open: 'Whether any particular restriction they meet is reasonable.',
      who: 'The courts, if a restriction is challenged (Articles 32 and 226).',
    },
    {
      id: 'emergency',
      title: 'During a war emergency, a newspaper is told what it may not print',
      clauses: ['1a', '2'],
      relation: '358',
      settles: 'Ordinarily, restrictions on speech must fit clause (2). But while an emergency declared because of war or external aggression is in operation, Article 358 says “nothing in article 19 shall restrict the power of the State” to make laws or take executive action.',
      open: 'Everything about a specific order — and Article 358(2) adds conditions about which laws and actions it covers.',
      who: 'The courts, within what Articles 358 and 359 allow.',
    },
  ],

  // The questions a first-time reader has, in reading order. Each puts the page in the lens that answers it.
  questions: [
    { id: 'who', q: 'Who has these freedoms?', lens: 'read', clauses: ['1'], answer: 'Citizens. Clause (1) begins “All citizens shall have the right”.' },
    { id: 'what', q: 'What are the freedoms?', lens: 'meaning', clauses: ['1a', '1b', '1c', '1d', '1e', '1g'], answer: 'Six: speech and expression, assembly, associations, movement, residence, and profession or trade. A seventh, (f), was omitted in 1979.' },
    { id: 'absolute', q: 'Are they absolute?', lens: 'structure', clauses: ['2', '3', '4', '5', '6'], answer: 'No. Clauses (2) to (6) let the State make laws imposing reasonable restrictions, each on its own grounds.' },
    { id: 'off', q: 'Can they be switched off?', lens: 'connections', clauses: ['1'], answer: 'During an emergency declared because of war or external aggression, Article 358 says Article 19 does not restrict the State. Article 359 lets enforcement of Part III rights be suspended, except Articles 20 and 21.' },
    { id: 'changed', q: 'How did the text come to read this way?', lens: 'time', clauses: ['1c', '1e', '1f', '2', '5', '6'], answer: 'Through four Amendment Acts the edition names: 1951, 1963, 1978 (in force 1979) and 2011 (in force 2012).' },
    { id: 'violated', q: 'What can I do if a freedom is violated?', lens: 'practice', clauses: ['1'], answer: 'Article 32 guarantees the right to go to the Supreme Court to enforce these rights; Article 226 lets High Courts issue writs for them.' },
  ],

  // Where to go next, by relation. Each is a page in this product.
  next: [
    { n: '21', why: 'Article 19 protects citizens. Article 21 protects every person’s life and personal liberty — and cannot be suspended in an emergency.' },
    { n: '32', why: 'If one of these freedoms is violated: the right to go to the Supreme Court.' },
    { n: '358', why: 'When Article 19 stops restricting the State.' },
    { n: '14', why: 'Equality before the law — also shielded from challenge by Articles 31A and 31C, like Article 19.' },
  ],
};
