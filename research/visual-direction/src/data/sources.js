// Research data: verbatim passages from the registered consumer sources (content/sources/SOURCE_REGISTER.md).
// Every source is registered but NOT legally verified (verification PENDING), and the open checks are named
// (V-02, V-03, V-09 in content/research/W02-09_VERIFY_RESEARCH.md). Text is copied from the PDF text layer of the
// registered files; nothing is reworded here. Plain-language lines elsewhere are drafts, marked as such.

export const SOURCES = {
  'SRC-CPA-2019-GAZ': {
    short: 'CPA 2019',
    title: 'The Consumer Protection Act, 2019 (No. 35 of 2019)',
    detail: 'Gazette of India Extraordinary, Part II Section 1, No. 54, 9 August 2019',
    status: 'Registered; verification pending. Later amendments to the Act not yet checked (V-09).',
  },
  'SRC-CPA-2019-COMM': {
    short: 'S.O. 2351(E)',
    title: 'Notification bringing the Consumer Protection Act, 2019 into force',
    detail: 'S.O. 2351(E), 15 July 2020: provisions in force from 20 July 2020',
    status: 'Registered; verification pending.',
  },
  'SRC-CP-JURIS-2021': {
    short: 'Jurisdiction Rules 2021',
    title:
      'The Consumer Protection (Jurisdiction of the District Commission, the State Commission and the National Commission) Rules, 2021',
    detail: 'G.S.R. 912(E), 30 December 2021; in force on publication',
    status: 'Registered; verification pending. Whether these Rules were later amended is not yet checked (V-03).',
  },
  'SRC-CP-ECOM-2020': {
    short: 'E-Commerce Rules 2020',
    title: 'Consumer Protection (E-Commerce) Rules, 2020',
    detail: 'G.S.R. 462(E), 23 July 2020; in force on publication',
    status: 'Registered; verification pending.',
  },
  'SRC-CP-ECOM-2020-CORR': {
    short: 'Corrigendum G.S.R. 488(E)',
    title: 'Corrigendum to the Consumer Protection (E-Commerce) Rules, 2020',
    detail: 'G.S.R. 488(E), 4 August 2020',
    status: 'Registered; verification pending.',
  },
  'SRC-CP-ECOM-AMD-2021': {
    short: 'E-Commerce Amendment 2021',
    title: 'Consumer Protection (E-Commerce) (Amendment) Rules, 2021',
    detail: 'G.S.R. 328(E), 17 May 2021; in force on publication',
    status: 'Registered; verification pending.',
  },
  'SRC-CP-ECOM-AMD-2026': {
    short: 'E-Commerce Amendment 2026',
    title: 'The Consumer Protection (E-Commerce) (Amendment) Rules, 2026',
    detail: 'G.S.R. 789(E), 9 September 2026; in force from 1 January 2027',
    status: 'Registered; verification pending. How content handles the future date is an open decision (P-3).',
  },
};

// ---------- s. 2(7): "consumer" (Plain Sight) ----------
// Each segment is a run of the provision's own words, in order. `role` is the segment's job in the clause.
export const S2_7 = {
  source: 'SRC-CPA-2019-GAZ',
  cite: 'CPA 2019, s. 2(7)',
  page: 'Gazette p. 3',
  segments: [
    { id: 'head', role: 'head', text: '(7) “consumer” means any person who—' },
    {
      id: 'goods-rule',
      role: 'rule',
      label: 'Who counts (goods)',
      text: '(i) buys any goods for a consideration which has been paid or promised or partly paid and partly promised, or under any system of deferred payment',
      plain: 'You count if you bought goods and paid for them: in full, in part, by a promise to pay, or in instalments.',
    },
    {
      id: 'goods-include',
      role: 'include',
      label: 'Also counts',
      text: 'and includes any user of such goods other than the person who buys such goods for consideration paid or promised or partly paid or partly promised, or under any system of deferred payment, when such use is made with the approval of such person,',
      plain: 'Someone else who uses the goods with the buyer’s approval counts too.',
    },
    {
      id: 'goods-exclude',
      role: 'exclude',
      label: 'Does not count',
      text: 'but does not include a person who obtains such goods for resale or for any commercial purpose; or',
      plain: 'Not if you got the goods to resell them, or for any commercial purpose.',
    },
    {
      id: 'service-rule',
      role: 'rule',
      label: 'Who counts (services)',
      text: '(ii) hires or avails of any service for a consideration which has been paid or promised or partly paid and partly promised, or under any system of deferred payment',
      plain: 'The same for a service you hire or use for payment.',
    },
    {
      id: 'service-include',
      role: 'include',
      label: 'Also counts',
      text: 'and includes any beneficiary of such service other than the person who hires or avails of the services for consideration paid or promised, or partly paid and partly promised, or under any system of deferred payment, when such services are availed of with the approval of the first mentioned person,',
      plain: 'Someone who benefits from the service with the hirer’s approval counts too.',
    },
    {
      id: 'service-exclude',
      role: 'exclude',
      label: 'Does not count',
      text: 'but does not include a person who avails of such service for any commercial purpose.',
      plain: 'Not if you use the service for any commercial purpose.',
    },
    { id: 'expl-head', role: 'head', text: 'Explanation.—For the purposes of this clause,—' },
    {
      id: 'expl-a',
      role: 'except',
      label: 'Exception to “does not count”',
      text: '(a) the expression “commercial purpose” does not include use by a person of goods bought and used by him exclusively for the purpose of earning his livelihood, by means of self-employment;',
      plain: 'Goods you bought and use only to earn your own living by self-employment are not a “commercial purpose”, so you still count.',
    },
    {
      id: 'expl-b',
      role: 'clarify',
      label: 'Clarification',
      text: '(b) the expressions “buys any goods” and “hires or avails any services” includes offline or online transactions through electronic means or by teleshopping or direct selling or multi-level marketing;',
      plain: 'Buying online, by teleshopping, direct selling or multi-level marketing counts as buying.',
    },
  ],
  // Illustrations: how the clause's own words apply to an example. Not legal advice; not reviewed.
  examples: [
    {
      id: 'phone',
      label: 'I bought a phone for myself and paid in full.',
      path: ['goods-rule'],
      outcome: 'Counts',
      because: 'You bought goods for a consideration that was paid.',
    },
    {
      id: 'emi',
      label: 'I ordered a laptop online and I’m paying in instalments.',
      path: ['goods-rule', 'expl-b'],
      outcome: 'Counts',
      because: 'Instalments are a “system of deferred payment”, and online buying is expressly included.',
    },
    {
      id: 'brother',
      label: 'My brother bought a mixer. I use it, with his approval.',
      path: ['goods-include'],
      outcome: 'Counts',
      because: 'A user of the goods, other than the buyer, counts when the use is with the buyer’s approval.',
    },
    {
      id: 'resale',
      label: 'I bought twenty phones to sell in my shop.',
      path: ['goods-rule', 'goods-exclude'],
      outcome: 'Does not count',
      because: 'A person who obtains goods for resale is excluded.',
    },
    {
      id: 'tailor',
      label: 'I bought a sewing machine to stitch clothes and earn my own living.',
      path: ['goods-rule', 'goods-exclude', 'expl-a'],
      outcome: 'Counts',
      because:
        'Use for a commercial purpose is excluded, but goods bought and used only to earn your livelihood by self-employment are not a “commercial purpose”.',
    },
    {
      id: 'courier',
      label: 'My company paid a courier service for its business deliveries.',
      path: ['service-rule', 'service-exclude'],
      outcome: 'Does not count',
      because: 'A person who avails of a service for any commercial purpose is excluded.',
    },
  ],
};

// ---------- Pecuniary jurisdiction (Route, Layers) ----------
export const ACT_LIMITS = {
  district: {
    cite: 'CPA 2019, s. 34(1)',
    text: '34. (1) Subject to the other provisions of this Act, the District Commission shall have jurisdiction to entertain complaints where the value of the goods or services paid as consideration does not exceed one crore rupees:',
    proviso: 'Provided that where the Central Government deems it necessary so to do, it may prescribe such other value, as it deems fit.',
  },
  state: {
    cite: 'CPA 2019, s. 47(1)(a)(i)',
    text: '(i) complaints where the value of the goods or services paid as consideration, exceeds rupees one crore, but does not exceed rupees ten crore:',
    proviso: 'Provided that where the Central Government deems it necessary so to do, it may prescribe such other value, as it deems fit;',
  },
  national: {
    cite: 'CPA 2019, s. 58(1)(a)(i)',
    text: '(i) complaints where the value of the goods or services paid as consideration exceeds rupees ten crore:',
    proviso: 'Provided that where the Central Government deems it necessary so to do, it may prescribe such other value, as it deems fit;',
  },
};

export const RULE_LIMITS = {
  district: {
    cite: 'Jurisdiction Rules 2021, r. 3',
    text: '3. Jurisdiction of District Commission.—Subject to the other provisions of the Act and in pursuance of proviso to sub-section (1) of section 34 of the Act, the District Commission shall have jurisdiction to entertain complaints where the value of the goods or services paid as consideration does not exceed fifty lakh rupees.',
  },
  state: {
    cite: 'Jurisdiction Rules 2021, r. 4',
    text: '4. Jurisdiction of State Commission.—Subject to the other provisions of the Act and in pursuance of proviso to sub-clause (i) of clause (a) of sub-section (1) of section 47, the State Commission shall have jurisdiction to entertain complaints where the value of the goods or services paid as consideration exceeds fifty lakh but does not exceed two crore rupees.',
  },
  national: {
    cite: 'Jurisdiction Rules 2021, r. 5',
    text: '5. Jurisdiction of National Commission.—Subject to the other provisions of the Act and in pursuance of proviso to sub-clause (i) of clause (a) of sub-section (1) of section 58, the National Commission shall have jurisdiction to entertain complaints where the value of the goods or services paid as consideration, exceeds two crore rupees.',
  },
};

// ---------- Place of filing, s. 34(2) (Route) ----------
export const S34_2 = {
  cite: 'CPA 2019, s. 34(2)',
  lead: '(2) A complaint shall be instituted in a District Commission within the local limits of whose jurisdiction,—',
  options: [
    {
      id: 'd',
      label: 'Where you live, or personally work for gain',
      text: '(d) the complainant resides or personally works for gain.',
    },
    {
      id: 'a',
      label: 'Where the seller or other side lives, does business, has a branch, or works',
      text: '(a) the opposite party or each of the opposite parties, where there are more than one, at the time of the institution of the complaint, ordinarily resides or carries on business or has a branch office or personally works for gain; or',
    },
    {
      id: 'c',
      label: 'Where the problem arose, wholly or in part',
      text: '(c) the cause of action, wholly or in part, arises; or',
    },
    {
      id: 'b',
      label: 'Where one of several opposite parties is, with the Commission’s permission',
      text: '(b) any of the opposite parties, where there are more than one, at the time of the institution of the complaint, actually and voluntarily resides, or carries on business or has a branch office, or personally works for gain, provided that in such case the permission of the District Commission is given; or',
    },
  ],
};

// ---------- Time limit, s. 69 (Route) ----------
export const S69 = {
  cite: 'CPA 2019, s. 69',
  one: '69. (1) The District Commission, the State Commission or the National Commission shall not admit a complaint unless it is filed within two years from the date on which the cause of action has arisen.',
  two: '(2) Notwithstanding anything contained in sub-section (1), a complaint may be entertained after the period specified in sub-section (1), if the complainant satisfies the District Commission, the State Commission or the National Commission, as the case may be, that he had sufficient cause for not filing the complaint within such period:',
  proviso:
    'Provided that no such complaint shall be entertained unless the District Commission or the State Commission or the National Commission, as the case may be, records its reasons for condoning such delay.',
};

export const S35_EFILING = {
  cite: 'CPA 2019, s. 35(1), proviso',
  text: 'Provided that the complaint under this sub-section may be filed electronically in such manner as may be prescribed.',
};

// ---------- Platform grievance officer, E-Commerce Rules r. 4(5) (Layers) ----------
export const R4_5 = {
  v2020: {
    source: 'SRC-CP-ECOM-2020',
    cite: 'E-Commerce Rules 2020, r. 4(5)',
    text: '(5) Every e-commerce entity shall ensure that the grievance officer referred to in sub-rule (4) acknowledges the receipt of any consumer complaint within forty-eight hours and redresses the complaint within one month from the date of receipt of the complaint.',
  },
  v2027: {
    source: 'SRC-CP-ECOM-AMD-2026',
    cite: 'E-Commerce Rules 2020, r. 4(5), as substituted by the 2026 Amendment Rules',
    text: '(5) Every e-commerce entity shall ensure that the grievance officer referred to in sub-rule (4) acknowledges the receipt of any consumer complaint within forty-eight hours, provides the complainant with a copy of the complaint as recorded by the grievance officer and redresses the complaint within one month from the date of receipt of the complaint.',
    added: 'provides the complainant with a copy of the complaint as recorded by the grievance officer',
  },
};

export const COMMENCEMENT = {
  source: 'SRC-CPA-2019-COMM',
  cite: 'S.O. 2351(E), 15 July 2020',
  text: 'S.O. 2351(E).—In exercise of the powers conferred by sub-section (3) of section 1 of the Consumer Protection Act, 2019 (35 of 2019), the Central Government hereby appoints the 20th day of July, 2020 as the date on which the following provisions of the said Act shall come into force, namely:-',
  note: 'The list includes Chapter IV, sections 28 to 73 (except sub-clause (iv) of clause (a) of sub-section (1) of section 58).',
};
