// BENCHMARK FIXTURE ONLY. Shape follows docs/API_SPECIFICATION.md §4 + fields proposed in
// PRE_IMPLEMENTATION_BASELINE §9 A1–A3. Text follows the FIRST_VERTICAL_SLICE draft and is
// NOT reviewed legal content ([VERIFY] applies to everything).
const cite = (locator) => ({ source_title: 'Consumer Protection Act, 2019', locator, passage: `Verbatim passage text for ${locator} would appear here, exactly as published in the Gazette.`, last_reviewed_on: '2026-10-20' });

const base = [
  { id: 'PR-1', kind: 'prepare', title: 'Keep your evidence together',
    action: 'Collect the bill, product photos, order and chat records and the warranty card.',
    plain_summary: 'These records show what you bought, when, and what went wrong.',
    why_it_matters: 'Every later step asks you to show proof of purchase and of the defect.',
    documents: [ { name: 'Invoice or bill', purpose: 'Proves the purchase and the price paid', mandatory: false },
                 { name: 'Photos or video of the defect', purpose: 'Shows the problem', mandatory: false },
                 { name: 'Order and chat records', purpose: 'Shows what the seller said', mandatory: false } ],
    authorities: [], timelines: [], citations: [cite('s. 2(9)')] },
  { id: 'PR-2', kind: 'contact', title: 'Write to the seller', answerKey: 'contacted',
    action: 'Ask the seller in writing to repair, replace or refund, and keep a copy.',
    plain_summary: 'A written request gives the seller a chance to fix it and gives you a record.',
    why_it_matters: 'A copy of your request shows you tried to resolve the problem first.',
    documents: [ { name: 'Copy of your written complaint', purpose: 'Record of your request', mandatory: false } ],
    authorities: [ { name: 'Seller or manufacturer', role: 'receives' } ], timelines: [], citations: [cite('s. 2(6)')] },
  { id: 'PR-3', kind: 'contact', title: 'Complain to the platform (online purchases)', onlineOnly: true,
    action: "Raise a complaint with the shopping platform's grievance officer.",
    plain_summary: 'Online platforms must have a grievance officer who handles complaints.',
    why_it_matters: 'It is often the quickest route for purchases made on a website or app.',
    documents: [ { name: 'Order ID', purpose: 'Identifies the purchase on the platform', mandatory: false } ],
    authorities: [ { name: 'Platform grievance officer', role: 'receives' } ], timelines: [], citations: [cite('E-Commerce Rules r. 4(4)')] },
  { id: 'PR-4', kind: 'decide', title: 'If the seller does not resolve it',
    action: 'Choose how you want to continue.',
    plain_summary: 'You can try settlement support first, or file a complaint with the Commission.',
    why_it_matters: 'Both routes are open to you; the choice is yours.',
    documents: [], authorities: [], timelines: [], citations: [cite('s. 35')],
    next: [ { id: 'PR-5a', label: 'Try settlement support first' }, { id: 'PR-5b', label: 'File a complaint with the Commission' } ] },
  { id: 'PR-5a', kind: 'escalate', title: 'Seek help from the National Consumer Helpline', branch: 'a',
    action: 'Register your grievance with the National Consumer Helpline.',
    plain_summary: 'The helpline can contact the company and try to settle the matter.',
    why_it_matters: 'Many complaints are settled here without a formal case.',
    documents: [ { name: 'Invoice or bill', purpose: 'Supports your grievance', mandatory: false } ],
    authorities: [ { name: 'National Consumer Helpline', role: 'helps' } ], timelines: [], citations: [cite('NCH portal')] },
  { id: 'PR-5b', kind: 'file', title: 'File a complaint with the District Commission', branch: 'b',
    action: 'File your complaint with the District Consumer Commission; electronic filing is possible.',
    plain_summary: 'The District Commission hears consumer complaints up to a value limit.',
    why_it_matters: 'This is the formal route that can lead to an order in your favour.',
    documents: [ { name: 'Complaint form', purpose: 'Your formal complaint', mandatory: true }, { name: 'Invoice or bill', purpose: 'Proof of purchase', mandatory: false } ],
    authorities: [ { name: 'District Consumer Commission', role: 'decides' } ],
    timelines: [ { statement: 'File within two years of the problem arising; a late complaint needs a good reason.', anchor: 'date the problem arose' } ],
    citations: [cite('s. 35(1)'), cite('s. 34(2)'), cite('s. 69')] },
  { id: 'PR-6', kind: 'outcome', title: 'The Commission may suggest mediation',
    action: 'Agree to mediation only if you want to.',
    plain_summary: 'If both sides agree, the Commission can refer the dispute to mediation.',
    why_it_matters: 'Mediation can be faster, but it needs your consent.',
    documents: [], authorities: [ { name: 'Consumer Mediation Cell', role: 'helps' } ], timelines: [], citations: [cite('s. 37')] },
  { id: 'PR-7', kind: 'outcome', title: 'Possible orders',
    action: 'Read what the Commission can order.',
    plain_summary: 'The Commission can order the defect removed, the product replaced, the price refunded, or compensation.',
    why_it_matters: 'Knowing the possible orders helps you say clearly what you are asking for.',
    documents: [], authorities: [ { name: 'District Consumer Commission', role: 'decides' } ], timelines: [], citations: [cite('s. 39(1)')] },
  { id: 'PR-8', kind: 'escalate', title: 'If you disagree with the order',
    action: 'You can appeal to the State Commission.',
    plain_summary: 'An appeal against a District Commission order goes to the State Commission.',
    why_it_matters: 'There is a time limit for appeals.',
    documents: [ { name: 'Copy of the order', purpose: 'What you are appealing against', mandatory: true } ],
    authorities: [ { name: 'State Consumer Commission', role: 'decides' } ],
    timelines: [ { statement: 'Appeal within 45 days of the order.', anchor: 'date of the order' } ], citations: [cite('s. 41')] },
];

const extra = [
  ['PR-9', 'escalate', 'If you disagree with the State Commission order', 'National Consumer Commission', 's. 51'],
  ['PR-10', 'outcome', 'Making sure the order is followed', 'District Consumer Commission', 's. 71'],
  ['PR-11', 'outcome', 'If the order is not complied with', 'District Consumer Commission', 's. 72'],
  ['PR-12', 'prepare', 'Keep all orders and receipts safely', null, 's. 71'],
  ['PR-13', 'outcome', 'Getting free legal help', 'District Legal Services Authority', 'LSA Act s. 12'],
  ['PR-14', 'outcome', 'Closing your case', null, 's. 39'],
].map(([id, kind, title, auth, loc]) => ({ id, kind, title, action: `${title}.`, plain_summary: `Illustrative text for "${title}".`,
  why_it_matters: 'Illustrative reason.', documents: [ { name: 'Copy of the order', purpose: 'Reference', mandatory: false } ],
  authorities: auth ? [ { name: auth, role: 'decides' } ] : [], timelines: [], citations: [cite(loc)] }));

export const journey10 = { life_event: 'Defective product / refund refused', rights: ['Right to seek relief for a defect (s. 39)', 'Right to be heard (s. 2(9))'],
  duties: ['Keep your evidence', 'Approach within the time limit', 'Give accurate information'], steps: base };
export const journey15 = { ...journey10, steps: [...base, ...extra] };

// Deterministic "engine" stand-in: answers -> applicable steps with states (mirrors A2/A3 semantics).
export function buildJourney(j, answers, branch) {
  return j.steps.filter(s => !(s.onlineOnly && !answers.online)).map(s => ({ ...s, dimmed: !!(s.branch && branch && s.branch !== branch), applicability: s.answerKey === 'contacted' && answers.contacted ? 'already_done' : 'applies',
      applies_because: s.onlineOnly ? [{ label: 'You bought it online' }] : [] }));
}
