// Complaint procedure before a District Commission (goods), CPA 2019 ss. 35–41: verbatim passages from the
// registered Gazette copy (verification PENDING; later amendments not yet checked, V-09). "…" marks an omission.
//
// Day positions assume each step happens at the LAST moment the Act's period allows, from filing on day 0. The
// Act says "ordinarily" and "endeavour"; real cases are not bound to these days. Months are shown as 30 days.

export const PASSAGES = {
  file: {
    cite: 'CPA 2019, s. 35(1), proviso',
    text: 'Provided that the complaint under this sub-section may be filed electronically in such manner as may be prescribed.',
  },
  hearBeforeReject: {
    cite: 'CPA 2019, s. 36(2), first proviso',
    text: 'Provided that a complaint shall not be rejected under this section unless an opportunity of being heard has been given to the complainant:',
  },
  admissibility: {
    cite: 'CPA 2019, s. 36(2), second proviso',
    text: 'Provided further that the admissibility of the complaint shall ordinarily be decided within twenty-one days from the date on which the complaint was filed.',
  },
  deemed: {
    cite: 'CPA 2019, s. 36(3)',
    text: '(3) Where the District Commission does not decide the issue of admissibility of the complaint within the period so specified, it shall be deemed to have been admitted.',
  },
  mediation: {
    cite: 'CPA 2019, s. 37(1)',
    text: '37. (1) At the first hearing of the complaint after its admission, or at any later stage, if it appears to the District Commission that there exists elements of a settlement which may be acceptable to the parties, except in such cases as may be prescribed, it may direct the parties to give in writing, within five days, consent to have their dispute settled by mediation in accordance with the provisions of Chapter V.',
  },
  refer: {
    cite: 'CPA 2019, s. 38(2)(a)',
    text: '(a) refer a copy of the admitted complaint, within twenty-one days from the date of its admission to the opposite party mentioned in the complaint directing him to give his version of the case within a period of thirty days or such extended period not exceeding fifteen days as may be granted by it;',
  },
  noReply: {
    cite: 'CPA 2019, s. 38(2)(b)',
    text: '(b) if the opposite party on receipt of a complaint referred to him under clause (a) denies or disputes the allegations contained in the complaint, or omits or fails to take any action to represent his case within the time given by the District Commission, proceed to settle the consumer dispute in the manner specified in clauses (c) to (g);',
  },
  lab: {
    cite: 'CPA 2019, s. 38(2)(c)',
    text: '(c) if the complaint alleges a defect in the goods which cannot be determined without proper analysis or test of the goods, obtain a sample of the goods from the complainant, seal it and authenticate it in the manner as may be prescribed and refer the sample so sealed to the appropriate laboratory … and to report its findings thereon to the District Commission within a period of forty-five days of the receipt of the reference or within such extended period as may be granted by it;',
  },
  labFee: {
    cite: 'CPA 2019, s. 38(2)(d)',
    text: '(d) before any sample of the goods is referred to any appropriate laboratory under clause (c), require the complainant to deposit to the credit of the Commission such fees as may be specified, for payment to the appropriate laboratory for carrying out the necessary analysis or test in relation to the goods in question;',
  },
  decide: {
    cite: 'CPA 2019, s. 38(7)',
    text: '(7) Every complaint shall be disposed of as expeditiously as possible and endeavour shall be made to decide the complaint within a period of three months from the date of receipt of notice by opposite party where the complaint does not require analysis or testing of commodities and within five months if it requires analysis or testing of commodities:',
  },
  late: {
    cite: 'CPA 2019, s. 38(7), third proviso',
    text: 'Provided also that in the event of a complaint being disposed of after the period so specified, the District Commission shall record in writing, the reasons for the same at the time of disposing of the said complaint.',
  },
  order: {
    cite: 'CPA 2019, s. 39(1)(a)–(d)',
    text: '(a) to remove the defect pointed out by the appropriate laboratory from the goods in question; (b) to replace the goods with new goods of similar description which shall be free from any defect; (c) to return to the complainant the price, or, as the case may be, the charges paid by the complainant along with such interest on such price or charges as may be decided; (d) to pay such amount as may be awarded by it as compensation to the consumer for any loss or injury suffered by the consumer due to the negligence of the opposite party:',
  },
  review: {
    cite: 'CPA 2019, s. 40',
    text: '40. The District Commission shall have the power to review any of the order passed by it if there is an error apparent on the face of the record, either of its own motion or on an application made by any of the parties within thirty days of such order.',
  },
  appeal: {
    cite: 'CPA 2019, s. 41',
    text: '41. Any person aggrieved by an order made by the District Commission may prefer an appeal against such order to the State Commission on the grounds of facts or law within a period of forty-five days from the date of the order, in such form and manner, as may be prescribed:',
  },
  lateAppeal: {
    cite: 'CPA 2019, s. 41, first proviso',
    text: 'Provided that the State Commission may entertain an appeal after the expiry of the said period of forty-five days, if it is satisfied that there was sufficient cause for not filing it within that period:',
  },
  deposit: {
    cite: 'CPA 2019, s. 41, second proviso',
    text: 'Provided further that no appeal by a person, who is required to pay any amount in terms of an order of the District Commission, shall be entertained by the State Commission unless the appellant has deposited fifty per cent. of that amount in the manner as may be prescribed:',
  },
};

export const LANES = [
  { id: 'you', label: 'You', short: 'You' },
  { id: 'commission', label: 'District Commission', short: 'Commission' },
  { id: 'other', label: 'Opposite party', short: 'Other side' },
  { id: 'lab', label: 'Laboratory', short: 'Lab', testingOnly: true },
];

/**
 * Build the procedure for one scenario. Every window is [start, end] in days from filing. `actor` is the lane
 * whose turn it is. `ifNot` says what the Act provides if the actor does not act in time.
 */
export function buildProcedure({ testing }) {
  const admit = 21; // latest ordinary admissibility decision (s. 36(2))
  const sent = admit + 21; // copy referred within 21 days of admission (s. 38(2)(a))
  const reply = sent + 30; // version within 30 days …
  const replyExt = reply + 15; // … or an extension of up to 15 days
  const labStart = replyExt;
  const labEnd = labStart + 45; // report within 45 days of receipt of the reference (s. 38(2)(c))
  const decide = sent + (testing ? 150 : 90); // 3 or 5 months from receipt of notice (s. 38(7))
  const reviewEnd = decide + 30; // s. 40
  const appealEnd = decide + 45; // s. 41

  const windows = [
    { id: 'file', short: 'File', actor: 'you', start: 0, end: 0, title: 'You file the complaint', body: 'It may be filed electronically.', passage: 'file' },
    {
      id: 'admit', short: 'Admit?',
      actor: 'commission',
      start: 0,
      end: admit,
      title: 'Decide whether to admit it',
      body: 'Ordinarily within 21 days of filing. It cannot be rejected without hearing you first.',
      passage: 'admissibility',
      ifNot: { text: 'If it is not decided in that period, the complaint is deemed to be admitted.', passage: 'deemed' },
    },
    {
      id: 'send', short: 'Send',
      actor: 'commission',
      start: admit,
      end: sent,
      title: 'Send your complaint to the other side',
      body: 'Within 21 days of admission, asking for their version.',
      passage: 'refer',
    },
    {
      id: 'reply', short: 'Their version',
      actor: 'other',
      start: sent,
      end: reply,
      extend: replyExt,
      title: 'The other side gives its version',
      body: 'Within 30 days, or up to 15 more if the Commission extends it.',
      passage: 'refer',
      ifNot: { text: 'If they deny it, or fail to act in time, the Commission proceeds to settle the dispute.', passage: 'noReply' },
    },
    ...(testing
      ? [
          {
            id: 'lab', short: 'Lab test',
            actor: 'lab',
            start: labStart,
            end: labEnd,
            title: 'A laboratory tests the goods',
            body: 'You deposit the testing fee first. The laboratory reports within 45 days of receiving the sample, unless extended.',
            passage: 'lab',
          },
        ]
      : []),
    {
      id: 'decide', short: 'Decide',
      actor: 'commission',
      start: sent,
      end: decide,
      title: 'Decide the complaint',
      body: testing
        ? 'The Act asks for an effort to decide within five months of the other side receiving notice, because the goods need testing.'
        : 'The Act asks for an effort to decide within three months of the other side receiving notice.',
      passage: 'decide',
      ifNot: { text: 'A later decision must record in writing the reasons for the delay.', passage: 'late' },
    },
    {
      id: 'order', short: 'Order',
      actor: 'commission',
      start: decide,
      end: decide,
      title: 'The order',
      body: 'If your complaint is proved, the order can direct repair, replacement, a refund with interest, or compensation, among others.',
      passage: 'order',
    },
    { id: 'review', short: 'Review', actor: 'you', start: decide, end: reviewEnd, title: 'Ask for a review', body: 'Within 30 days, only for an error apparent on the face of the record.', passage: 'review' },
    {
      id: 'appeal', short: 'Appeal',
      actor: 'you',
      start: decide,
      end: appealEnd,
      title: 'Appeal to the State Commission',
      body: 'Within 45 days of the order. If you must pay an amount under the order, half of it is deposited first.',
      passage: 'appeal',
      ifNot: { text: 'After 45 days, the State Commission may still hear it if you show sufficient cause.', passage: 'lateAppeal' },
    },
  ];
  return { windows, end: appealEnd + 20, marks: { admit, sent, reply, replyExt, decide, appealEnd } };
}
