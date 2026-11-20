// The homepage's story, "The Hand and the Word". Concept — not approved.
// Every historical or legal statement here is one of four things:
//   a quotation (`q`) from a named source, checked word for word by e2e/nyayam-content.spec.js against the lab's
//     Constitution dataset or against the source passages kept in ./excerpts.json (built by scripts/home_sources.py);
//   a short line in Nyayam's own voice (`line`, `note`) that restates what a source says, with the source passage it
//     rests on kept beside it (`basis`, checked the same way) — never a claim no source makes;
//   a photograph's own caption, as its source gives it (./images.js; provenance in HOMEPAGE_IMAGE_PROVENANCE.md);
//   a count computed from the data when the page renders (never typed in by hand).
// A " … " inside a quotation joins two passages of the same source; each passage is checked on its own.

export const RETRIEVED = '7 October 2026';

const ELIB = (h) => `https://elibrary.sansad.in/handle/123456789/${h}`;
const OFFICIAL = 'Lok Sabha Secretariat, official text (scan)';
export const SOURCES = {
  'coi-2024': {
    title: 'The Constitution of India [As on 1st May, 2024]',
    by: 'Ministry of Law and Justice, Legislative Department',
    url: 'https://www.legislative.gov.in/static/uploads/2025/07/ca7ce5c746fa7480804bbdeb6cb704f0.pdf',
    note: 'The lab’s research fixture (SHA-256 819ba7ad…, retrieved 5 October 2026). Articles from src/data/constitution.json; the Preamble from page 32 of the same file.',
  },
  'wdl-manuscript': {
    title: 'The Constitution of India, calligraphed and illuminated (photolithographic reproduction)',
    by: 'World Digital Library (Library of Congress), via Wikimedia Commons',
    url: 'https://commons.wikimedia.org/wiki/File:The_Constitution_of_India_(Original_Calligraphed_and_Illuminated_Version).djvu',
    note: 'Scan pages 7 (the Preamble), 451 (the first page of signatures) and 469 (the colophon). Words quoted from the colophon are transcribed by eye from the scan.',
  },
  'cad-1946-12-09': { title: 'Constituent Assembly Debates, Vol. I, 9 December 1946', by: OFFICIAL, url: 'https://sansad.in/uploads/const_Assmbly_Debates_Volume1_9_December1946_2b303d1b90.pdf' },
  'cad-1946-12-13': { title: 'Constituent Assembly Debates, Vol. I, 13 December 1946', by: OFFICIAL, url: ELIB(60871) },
  'cad-1946-12-19': { title: 'Constituent Assembly Debates, Vol. I, 19 December 1946', by: OFFICIAL, url: ELIB(60882) },
  'cad-1947-01-22': { title: 'Constituent Assembly Debates, Vol. II, 22 January 1947', by: OFFICIAL, url: ELIB(60848) },
  'cad-1947-08-29': { title: 'Constituent Assembly Debates, Vol. V, 29 August 1947', by: OFFICIAL, url: ELIB(60860) },
  'gazette-1948': {
    title: 'The Gazette of India Extraordinary, 26 February 1948: the Draft Constitution of India',
    by: 'Constituent Assembly of India; Government of India e-Gazette, official scan',
    url: 'https://egazette.gov.in/WriteReadData/1948/E-2361-1948-0000-109815.pdf',
    note: 'SHA-256 e819a2df…; the same file is on Wikimedia Commons as “Draft Constitution of India, 1948.pdf”. Quoted from its text layer, with obvious scanning errors corrected by eye against the page images; the Preamble’s last line transcribed by eye.',
  },
  'cad-1948-11-04': { title: 'Constituent Assembly Debates, Vol. VII, 4 November 1948', by: OFFICIAL, url: ELIB(60927) },
  'cad-1948-11-29': { title: 'Constituent Assembly Debates, Vol. VII, 29 November 1948', by: OFFICIAL, url: ELIB(60967) },
  'cad-1949-11-25': { title: 'Constituent Assembly Debates, Vol. XI, 25 November 1949', by: OFFICIAL, url: ELIB(60719) },
  'cad-1949-11-26': { title: 'Constituent Assembly Debates, Vol. XI, 26 November 1949', by: OFFICIAL, url: ELIB(60735) },
  'cad-1950-01-24': { title: 'Constituent Assembly Debates, Vol. XII, 24 January 1950', by: OFFICIAL, url: ELIB(60655) },
  'karachi-1931': {
    title: 'Karachi Resolution, 1931 (Indian National Congress)',
    by: 'Transcription by the Centre for Law and Policy Research (constitutionofindia.net)',
    url: 'https://constitutionofindia.net/historical-constitution/karachi-resolution-1931',
    note: 'A transcription, not an official reprint; quoted as transcribed.',
  },
  'iia-1947': {
    title: 'Indian Independence Act, 1947 (UK Parliament)',
    by: 'Transcription by the Centre for Law and Policy Research (constitutionofindia.net)',
    url: 'https://www.constitutionofindia.net/historical_constitutions/indian_independence_act_1947__uk_parliament__15th%20August%201947',
    note: 'The official text (legislation.gov.uk) declined automated retrieval; quoted as transcribed.',
  },
};

// ---------- Opening ----------
export const OPENING = { q: 'WE, THE PEOPLE OF INDIA,', source: 'coi-2024', locator: 'the Preamble' };

// ---------- 1930–31: the struggle, and a demand that became a right ----------
export const KARACHI = {
  source: 'karachi-1931',
  declares: { q: 'any Constitution which may be agreed to on its behalf should provide, or enable the Swaraj Government to provide, for the following:', locator: 'KR.1' },
};
// The demand shown large, and the right it became: exact fragments of DEMANDS[0]'s two quotations (checked).
export const DEMAND = { then: 'free expression of opinion', now: 'freedom of speech and expression' };
export const DEMANDS = [
  {
    id: 'speech',
    then: { q: 'Every citizen of India has the right of free expression of opinion, the rights of free association and combination, and the right to assemble peacefully and without arms, for purposes not opposed to law or morality.', locator: 'KR.2, 1(1)', marks: ['free expression', 'free association', 'assemble peacefully and without arms'] },
    now: [{ n: '19', locator: 'Article 19(1)(a)–(c)', q: '(a) to freedom of speech and expression; (b) to assemble peaceably and without arms; (c) to form associations or unions', marks: ['expression', 'assemble peaceably and without arms', 'associations'] }],
  },
  {
    id: 'equal',
    then: { q: 'All citizens are equal before the law, irrespective of caste, creed or sex.', locator: 'KR.2, 1(4)', marks: ['equal before the law', 'caste', 'sex'] },
    now: [
      { n: '14', locator: 'Article 14', q: 'The State shall not deny to any person equality before the law or the equal protection of the laws within the territory of India.', marks: ['equality before the law'] },
      { n: '15', locator: 'Article 15(1)', q: 'The State shall not discriminate against any citizen on grounds only of religion, race, caste, sex, place of birth or any of them.', marks: ['caste', 'sex'] },
    ],
  },
  {
    id: 'liberty',
    then: { q: 'No person shall be deprived of his liberty nor shall his dwelling or property be entered, sequestered or confiscated, save in accordance with law.', locator: 'KR.2, 1(8)', marks: ['No person shall be deprived of his liberty', 'in accordance with law'] },
    now: [{ n: '21', locator: 'Article 21', q: 'No person shall be deprived of his life or personal liberty except according to procedure established by law.', marks: ['No person shall be deprived of his life or personal liberty', 'according to procedure established by law'] }],
  },
  {
    id: 'vote',
    then: { q: 'The franchise shall be on the basis of universal adult suffrage.', locator: 'KR.2, 1(10)', marks: ['adult suffrage'] },
    now: [{ n: '326', locator: 'Article 326', q: 'The elections to the House of the People and to the Legislative Assembly of every State shall be on the basis of adult suffrage', marks: ['adult suffrage'] }],
  },
  {
    id: 'titles',
    then: { q: 'The State shall confer no titles.', locator: 'KR.2, 1(12)', marks: ['confer no titles'] },
    now: [{ n: '18', locator: 'Article 18(1)', q: 'No title, not being a military or academic distinction, shall be conferred by the State.', marks: ['No title', 'conferred by the State'] }],
  },
];

// ---------- 1946–1950: the Assembly, then the Draft, scene by scene ----------
// Each scene: one image (./images.js) or one view of the record, a date, one short line; the record behind it is one
// tap away (`record`). Two stages: the Assembly (stage 1), then — after B. R. Ambedkar's portrait — the Draft and its
// adoption (stage 2). `basis`: source passages a line restates, checked like quotations. `field`: the first day's
// register on the stage, with the entries the scene is about lit (`lit`, as printed). `named` (committee): as the
// record prints them; `inRegister`: how the first day's register prints the same person, or null when none of its
// entries is theirs. `voice`: a short quotation; `whole` when it is a complete sentence (shown without a leading "…").
export const SCENES = [
  {
    id: 'first',
    stage: 1,
    date: '9 December 1946',
    big: '1946',
    image: 'assembly-1946',
    line: 'The Constituent Assembly meets for the first time.',
    record: [{ source: 'cad-1946-12-09', q: 'The first meeting of the Constituent Assembly of India took place in Constitution Hall, New Delhi, on Monday, the 9th December 1946, at Eleven of the Clock.' }],
  },
  {
    id: 'register',
    stage: 1,
    date: '9 December 1946',
    register: true,
    record: [{ source: 'cad-1946-12-09', q: 'The following Members then presented their credentials and signed their names in the Register' }],
  },
  {
    id: 'objectives',
    stage: 1,
    date: '13 December 1946',
    big: '1946',
    image: 'nehru-1946',
    line: 'Jawaharlal Nehru moves the Objectives Resolution.',
    basis: [{ source: 'cad-1946-12-13', q: 'Resolution on Aims and Objects of the Assembly by the Hon\'ble Pandit Jawahar Lal Nehru' }],
    voice: { source: 'cad-1949-11-26', q: 'which constitutes now the Preamble to our Constitution.', who: 'Rajendra Prasad, three years later' },
    record: [
      { source: 'cad-1946-12-13', q: 'This Constituent Assembly declares its firm and solemn resolve to proclaim India as an Independent Sovereign Republic and to draw up for her future governance a Constitution' },
      { source: 'cad-1946-12-13', q: 'justice, social, economic and political; equality of status, of opportunity, and before the law' },
      { source: 'cad-1947-01-22', q: 'The Resolution was adopted, all members standing.', when: '22 January 1947' },
    ],
  },
  {
    id: 'voices',
    stage: 1,
    date: '19 December 1946',
    field: { lit: ['Mrs. Hansa Mehta, M.L.C.', 'Mr. Jaipal Singh.'] },
    line: 'Members speak to the Resolution.',
    basis: [{ source: 'cad-1946-12-19', q: 'I consider it a proud privilege to speak in support of this historic Resolution so ably moved by Pandit Jawahar Lal Nehru.' }],
    voices: [
      { source: 'cad-1946-12-19', q: 'What we have asked for is social justice, economic justice, and political justice.', who: 'Hansa Mehta', whole: true },
      { source: 'cad-1946-12-19', q: 'You cannot teach democracy to the tribal people; you have to learn democratic ways from them.', who: 'Jaipal Singh', whole: true },
    ],
    record: [
      { source: 'cad-1946-12-19', q: 'we have never asked for privileges. The women’s organisation to which I have the honour to belong has never asked for reserved seats, for quotas, or for separate electorates.', lead: 'Hansa Mehta (Bombay: General):' },
      { source: 'cad-1946-12-19', q: 'As a jungli, as an Adibasi, I am not expected to understand the legal intricacies of the Resolution.', lead: 'Jaipal Singh (Bihar: General):' },
    ],
  },
  {
    id: 'midnight',
    stage: 1,
    date: '14–15 August 1947',
    big: '1947',
    image: 'pledge-1947',
    line: 'At midnight, the members take the pledge.',
    record: [{ source: 'iia-1947', q: 'As from the fifteenth day of August, nineteen hundred and forty-seven, two independent Dominions shall be set up in India, to be known respectively as India and Pakistan.', locator: 'Indian Independence Act, 1947, s. 1(1)' }],
  },
  {
    id: 'committee',
    stage: 1,
    date: '29 August 1947',
    // The members named, lit in the first day's register (those it holds); the Chairman-to-be brightest.
    field: { named: true, first: 'Dr. B. R. Ambedkar.' },
    inset: 'aizaz-rasul-1938',
    line: 'Seven members are named to scrutinise the draft.',
    insetLine: 'The same day, Begum Aizaz Rasul moves that the President may fill any place left vacant on it.',
    basis: [{ source: 'cad-1947-08-29', q: 'This Assembly resolves that a Committee consisting of' }],
    named: [
      { as: 'Shri Alladi Krishnaswami Ayyar', inRegister: 'Diwan Bahadur Sir Alladi Krishnaswami Ayyar.' },
      { as: 'Shri N. Gopalaswami Ayyangar', inRegister: "The Hon'ble Dewan Bahadur Sir N. Gopalaswami Ayyangar." },
      { as: 'The Honourable Dr. B. R. Ambedkar', inRegister: 'Dr. B. R. Ambedkar.' },
      { as: 'Shri K. M. Munshi', inRegister: 'Mr. K M. Munshi.' },
      { as: 'Saiyid Mohd. Saadulla', inRegister: null },
      { as: 'Sir B. L. Mitter', inRegister: null },
      { as: 'Shri D. P. Khaitan', inRegister: 'Mr. Debi Prosad Khaitan, M.L.A.' },
    ],
    record: [
      { source: 'cad-1947-08-29', q: 'to scrutinise the draft of the text of the Constitution of India prepared by the Constitutional Adviser', lead: 'The task, as amended on the floor:' },
      { source: 'cad-1947-08-29', q: 'I would like to move with your permission that this House gives the Honourable the President the power to nominate any other Member to this Committee, if any Member who has been nominated on it is not able to serve for any reason.', lead: 'Begum Aizaz Rasul:' },
      { source: 'cad-1947-08-29', q: 'I now put the resolution, as amended to vote. The motion was adopted.' },
    ],
  },

  // ----- after the portrait: the Draft, and the Constitution -----
  {
    id: 'gazette',
    stage: 2,
    date: 'February 1948',
    image: 'gazette-1948-title',
    inset: 'gazette-1948-signed',
    line: 'The Draft is published. He signs it for the Committee.',
    basis: [
      { source: 'gazette-1948', q: 'The Draft Constitution of India, as settled by the Drafting Committee of the Constituent Assembly, together with a letter from the Chairman of the Committee to the President of the Constituent Assembly, is hereby published for general information.' },
      { source: 'gazette-1948', q: 'Although I have been authorized to sign the Draft on behalf of the members of the Committee' },
    ],
    record: [
      { source: 'gazette-1948', q: 'The Draft Constitution of India, as settled by the Drafting Committee of the Constituent Assembly, together with a letter from the Chairman of the Committee to the President of the Constituent Assembly, is hereby published for general information.', lead: 'The Gazette of India, 26 February 1948:' },
      { source: 'gazette-1948', q: 'I cannot transmit to you this Draft Constitution without placing on record the Committee’s gratitude for the assistance the Committee has received in this difficult task from Sir B. N. Rau, the Constitutional Adviser, Shri S. N. Mukerjee, Joint Secretary and Draftsman, and the staff of the Constituent Assembly Secretariat.', lead: 'His letter of 21 February 1948 ends:' },
    ],
  },
  {
    id: 'moves',
    stage: 2,
    date: '4 November 1948',
    image: 'gazette-1948-preamble',
    line: 'He introduces the Draft in the Assembly.',
    voice: { source: 'cad-1948-11-04', q: 'I introduce the Draft Constitution as settled by the Drafting Committee and move that it be taken into consideration.', who: 'B. R. Ambedkar', whole: true },
    record: [
      { source: 'cad-1948-11-04', q: 'The Drafting Committee was in effect charged with the duty of preparing a Constitution in accordance with the decisions of the Constituent Assembly on the reports made by the various Committees appointed by it' },
    ],
  },
  {
    id: 'amendments',
    stage: 2,
    date: '1948 – 1949',
    amendments: { tabled: 7635, moved: 2473 },
    line: 'Then, clause by clause, the Assembly debates it.',
    figures: [
      { n: '7,635', label: 'amendments tabled' },
      { n: '2,473', label: 'moved' },
    ],
    basis: [
      { source: 'cad-1948-11-04', q: 'we shall certainly consider the Constitution clause by clause.' },
      { source: 'cad-1949-11-25', q: 'The total number of amendments to the Draft Constitution tabled was approximately 7,635. Of them, the total number of amendments actually moved in the house were 2,473.' },
    ],
    record: [
      { source: 'cad-1949-11-25', q: 'The total number of amendments to the Draft Constitution tabled was approximately 7,635. Of them, the total number of amendments actually moved in the house were 2,473.', lead: 'B. R. Ambedkar, 25 November 1949:' },
      { source: 'cad-1949-11-25', q: 'The first Draft Constitution as presented by the Drafting Committee to the Constituent Assembly contained 315 articles and 8 Schedules. At the end of the consideration stage, the number of articles in the Draft Constitution increased to 386. In its final form, the Draft Constitution contains 395 articles and 8 Schedules.' },
      { source: 'cad-1949-11-26', q: 'by the time it has been passed, it has come to have 395 articles and 8 schedules, instead of the 243 articles and 13 schedules of the original Draft of Mr. B. N. Rau.', lead: 'Rajendra Prasad, 26 November 1949:' },
      { source: 'cad-1949-11-26', q: 'not less than 53,000 visitors were admitted to the Visitors gallery during the period when the Constitution has been under consideration.' },
    ],
  },
  {
    id: 'velayudhan',
    stage: 2,
    date: '29 November 1948',
    field: { lit: ['Shrimati Dakshayani Velayudan, M.L.C. (Cochin).'] },
    line: 'Dakshayani Velayudhan, on the clause against untouchability:',
    basis: [{ source: 'cad-1948-11-29', q: 'we cannot expect a Constitution without a clause relating to untouchability' }],
    voice: { source: 'cad-1948-11-29', q: 'The working of the Constitution will depend upon how the people will conduct themselves in the future, not on the actual execution of the law.', whole: true },
    record: [
      { source: 'cad-1948-11-29', q: 'we cannot expect a Constitution without a clause relating to untouchability because the Chairman of the Drafting Committee himself belongs to the untouchable community.', lead: 'Earlier in the same speech:' },
    ],
  },
  {
    id: 'blank',
    stage: 2,
    date: '1948 → 1949',
    image: 'gazette-1948-blank',
    // The blank lines left for the date, and the month the Draft expected (per cent of the crop).
    marks: [
      { x: 0, y: 23, w: 96, h: 21 },
      { x: 0, y: 43, w: 35, h: 20 },
    ],
    line: 'The Draft left the day blank.',
    answer: { source: 'coi-2024', q: 'this twenty-sixth day of November, 1949' },
    basis: [{ source: 'gazette-1948', q: 'day of May, 1948 A.D.), do HEREBY ADOPT, ENACT AND GIVE TO OURSELVES THIS CONSTITUTION.' }],
    record: [
      { source: 'gazette-1948', q: 'day of May, 1948 A.D.), do HEREBY ADOPT, ENACT AND GIVE TO OURSELVES THIS CONSTITUTION.', lead: 'The Draft, 1948, after its blank lines:' },
      { source: 'coi-2024', q: 'IN OUR CONSTITUENT ASSEMBLY this twenty-sixth day of November, 1949, do HEREBY ADOPT, ENACT AND GIVE TO OURSELVES THIS CONSTITUTION.', lead: 'As adopted:' },
    ],
  },
  {
    id: 'credit',
    stage: 2,
    date: '25 November 1949',
    image: 'drafting-committee',
    // From the Chairman out to the people he named (per cent of the photograph; names as its source gives them).
    zoom: {
      x: 51,
      y: 31,
      labels: [
        { name: 'B. R. Ambedkar', x: 51, y: 47 },
        { name: 'B. N. Rau', x: 89, y: 49 },
        { name: 'S. N. Mukherjee', x: 40, y: 23 },
      ],
    },
    voiceFirst: true,
    voice: { source: 'cad-1949-11-25', q: 'The credit that is given to me does not really belong to me.', who: 'B. R. Ambedkar', whole: true },
    line: 'He gives it to B. N. Rau, the Committee, S. N. Mukherjee and their staff.',
    basis: [
      { source: 'cad-1949-11-25', q: 'Sir B. N. Rau, the Constitutional Adviser to the Constituent Assembly who prepared a rough draft of the Constitution for the consideration of the Drafting Committee.' },
      { source: 'cad-1949-11-25', q: 'A part of the credit must go to the members of the Drafting Committe' },
      { source: 'cad-1949-11-25', q: 'Much greater share of the credit must go to Mr. S. N. Mukherjee, the Chief Draftsman of the Constitution.' },
      { source: 'cad-1949-11-25', q: 'I must not omit to mention the members of the staff working under Mr. Mukherjee.' },
    ],
    record: [
      { source: 'cad-1949-11-25', q: 'The credit that is given to me does not really belong to me. It blongs partly to Sir B. N. Rau, the Constitutional Adviser to the Constituent Assembly who prepared a rough draft of the Constitution for the consideration of the Drafting Committee.', lead: 'As printed, with its spelling:' },
      { source: 'cad-1949-11-25', q: 'A part of the credit must go to the members of the Drafting Committe who, as I have said, have sat for 141 days' },
      { source: 'cad-1949-11-25', q: 'Much greater share of the credit must go to Mr. S. N. Mukherjee, the Chief Draftsman of the Constitution.' },
      { source: 'cad-1949-11-25', q: 'I must not omit to mention the members of the staff working under Mr. Mukherjee.' },
    ],
  },
  {
    id: 'chairs',
    stage: 2,
    date: '1949',
    big: '1949',
    image: 'committee-1949',
    line: 'Nehru or Patel chaired several of the Assembly’s committees.',
    basis: [{ source: 'cad-1949-11-26', q: 'Several of these had as their Chaairman either Pandit Jawaharlal Nehru or Sardar Patel' }],
    voice: { source: 'cad-1949-11-26', q: 'to whom thus goes the credit for the fundamentals of our Constitution.', who: 'Rajendra Prasad, President of the Assembly' },
    record: [{ source: 'cad-1949-11-26', q: 'Several of these had as their Chaairman either Pandit Jawaharlal Nehru or Sardar Patel to whom thus goes the credit for the fundamentals of our Constitution.', lead: 'As printed, with its spelling:' }],
  },
  {
    id: 'adopted',
    stage: 2,
    date: '26 November 1949',
    big: '1949',
    words: { source: 'cad-1949-11-26', q: 'The motion was adopted. (Prolonged Cheers).' },
    line: 'The Constitution is adopted.',
    record: [
      { source: 'cad-1949-11-26', q: 'That the Constitution as settled by the Assembly be passed.', lead: 'The motion:' },
    ],
  },
  {
    id: 'signed',
    stage: 2,
    date: '24 January 1950',
    big: '1950',
    image: 'signing-1950',
    line: 'Nehru signs first. The President signs last.',
    record: [
      { source: 'cad-1950-01-24', q: 'There are three copies ready. One is in English completely hand-written and illuminated by artists. The second copy is in print in English. The third copy is also hand-written in Hindi.' },
      { source: 'cad-1950-01-24', q: '(The Honourable Shri Jawaharlal Nehru then signed the copies of the Constitution.)' },
      { source: 'cad-1950-01-24', q: '(The remaining Members present then signed the copies of the Constitution after which Mr. President signed the copies.)' },
    ],
  },
  {
    id: 'hands',
    stage: 2,
    date: '24 January 1950',
    big: '1950',
    image: 'manuscript-signatures',
    detail: 'manuscript-signatures-detail',
    inset: 'ammu-swaminathan-1945',
    line: 'The members present sign, each in their own hand.',
    insetLine: 'Ammu Swaminathan: in the register in 1946, and here.',
    basis: [{ source: 'cad-1950-01-24', q: 'The remaining Members present then signed the copies of the Constitution' }],
    // Read from the scan (page 451), left column then right; only the clearly legible.
    legible: ['Rajendra Prasad', 'Jawaharlal Nehru', 'Alladi Krishnaswami Iyer', 'T. Prakasam', 'G. Durgabai', 'B. Pattabhi Sitaramayya', 'Ammu Swaminathan', 'K. Santhanam'],
    record: [{ source: 'cad-1950-01-24', q: 'Members will be requested one by one to come and sign the copies.' }],
  },
  {
    id: 'makers',
    stage: 2,
    date: 'The hand-written copy',
    image: 'manuscript-colophon',
    line: 'The book names who lettered and illuminated it.',
    record: [
      { source: 'wdl-manuscript', q: 'Calligraphed by Prem Behari Narain Raizada', lead: 'Its last page:' },
      { source: 'wdl-manuscript', q: 'Illuminated by Shri Nandalal Bose and other artists of Santiniketan' },
    ],
  },
];

// ---------- Between the stages: the Chairman of the Drafting Committee ----------
// His name and role, as the record gives them. The photograph is the page's one solo portrait (provenance, and its
// limits, in HOMEPAGE_IMAGE_PROVENANCE.md). Not a biography: the scenes after it show the work, and his own words
// give the credit to others.
export const CHAIRMAN = {
  name: 'B. R. Ambedkar',
  role: 'Chairman of the Drafting Committee',
  years: '1947–1949',
  image: 'ambedkar-portrait',
  basis: [
    { source: 'cad-1947-08-29', q: 'This Assembly resolves that a Committee consisting of', lead: 'The Committee named, 29 August 1947:' },
    { source: 'gazette-1948', q: 'together with a letter from the Chairman of the Committee to the President of the Constituent Assembly', lead: 'The Draft, published on 26 February 1948,' },
    { source: 'cad-1949-11-26', q: 'We could never make a decision which was or could be ever so right as when we put him on the Drafting Committee and made him its Chairman.', lead: 'Rajendra Prasad, President of the Assembly, 26 November 1949:' },
  ],
};

// ---------- Before Nyayam: the story in six lines ----------
// Nyayam's words. Each line in the past is shown beside an image the reader has already met.
export const ARC = [
  { t: 'They fought.', image: 'dandi-1930' },
  { t: 'They debated.', image: 'assembly-1946' },
  { t: 'They drafted.', image: 'drafting-committee' },
  { t: 'They adopted it.', image: 'manuscript-signatures-detail' },
  { t: 'We live under it.' },
  { t: 'We should understand it.' },
];

// ---------- The words become law: the hand-written Preamble, and the Preamble as printed today ----------
export const PREAMBLE = {
  source: 'coi-2024',
  parts: [
    'WE, THE PEOPLE OF INDIA, having solemnly resolved to constitute India into a ',
    { fn: 1, t: 'SOVEREIGN SOCIALIST SECULAR DEMOCRATIC REPUBLIC', was: 'SOVEREIGN DEMOCRATIC REPUBLIC' },
    ' and to secure to all its citizens: ',
    { word: 'justice', t: 'JUSTICE' },
    ', social, economic and political; ',
    { word: 'liberty', t: 'LIBERTY' },
    ' of thought, expression, belief, faith and worship; ',
    { word: 'equality', t: 'EQUALITY' },
    ' of status and of opportunity; and to promote among them all ',
    { word: 'fraternity', t: 'FRATERNITY' },
    ' assuring the dignity of the individual and the ',
    { fn: 2, t: 'unity and integrity of the Nation', was: 'Unity of the Nation' },
    '; IN OUR CONSTITUENT ASSEMBLY this twenty-sixth day of November, 1949, do HEREBY ADOPT, ENACT AND GIVE TO OURSELVES THIS CONSTITUTION.',
  ],
  footnotes: [
    'Subs. by the Constitution (Forty-second Amendment) Act, 1976, s.2, for "SOVEREIGN DEMOCRATIC REPUBLIC" (w.e.f. 3-1-1977).',
    'Subs. by s. 2, ibid., for "Unity of the Nation" (w.e.f. 3-1-1977).',
  ],
};
/** The Preamble's words as one string, without the edition's footnote markers (for display and checks). */
export const preambleText = () => PREAMBLE.parts.map((p) => (typeof p === 'string' ? p : p.t)).join('');
export const IN_FORCE_FROM = { n: '394', locator: 'Article 394', q: 'the remaining provisions of this Constitution shall come into force on the twenty-sixth day of January, 1950' };

// ---------- Today: a living framework, and the questions it answers ----------
export const KINDS = [{ id: 'rights', part: 'III', line: 'Rights, and the limits the text sets on them.' }];

// The questions are Nyayam's words; each opens the place in the prototype that sets out what the text says.
export const QUESTIONS = [
  { id: 'speak', voice: 'Can I say what I think?', lands: ['19'], to: '#/constitution/19?q=absolute', where: 'Article 19' },
  { id: 'equal', voice: 'Must the State treat me as an equal?', lands: ['14', '15', '16'], to: '#/constitution/14?q=who', where: 'Articles 14 to 16' },
  { id: 'held', voice: 'Can I be held without a reason?', lands: ['21', '22'], to: '#/constitution/21?q=taken', where: 'Articles 21 and 22' },
  { id: 'court', voice: 'Where do I go if my rights are violated?', lands: ['32', '226'], to: '#/constitution/32?q=right', where: 'Articles 32 and 226' },
  { id: 'refund', voice: 'The shop won’t refund a faulty product.', lands: ['245'], to: '#/situations/defective-product', where: 'A law Parliament made, under Article 245' },
];

export const AMBEDKAR = {
  date: '25 November 1949',
  who: 'B. R. Ambedkar',
  q: 'The working of a Constitution does not depend wholly upon the nature of the Constitution.',
  source: 'cad-1949-11-25',
};

/** Every quotation and basis passage from a source other than the Constitution's Articles, for the excerpt check. */
export function sourceQuotes() {
  const out = [];
  const add = (source, q) => q && q.split(' … ').forEach((part) => out.push([source, part]));
  add(OPENING.source, OPENING.q);
  add(KARACHI.source, KARACHI.declares.q);
  for (const d of DEMANDS) add(KARACHI.source, d.then.q);
  for (const s of SCENES) {
    for (const r of [...(s.record ?? []), ...(s.basis ?? [])]) add(r.source, r.q);
    if (s.voice) add(s.voice.source, s.voice.q);
    for (const v of s.voices ?? []) add(v.source, v.q);
    if (s.words) add(s.words.source, s.words.q);
    if (s.answer) add(s.answer.source, s.answer.q);
    for (const p of s.named ?? []) add('cad-1947-08-29', p.as);
  }
  for (const r of CHAIRMAN.basis) add(r.source, r.q);
  add('coi-2024', preambleText());
  for (const f of PREAMBLE.footnotes) add('coi-2024', f);
  add(AMBEDKAR.source, AMBEDKAR.q);
  return out;
}

/** Every quotation from the Constitution's Articles, for the dataset check. */
export function articleQuotes() {
  const out = [];
  const add = (n, q) => q.split(' … ').forEach((part) => out.push([n, part]));
  for (const d of DEMANDS) for (const c of d.now) add(c.n, c.q);
  add(IN_FORCE_FROM.n, IN_FORCE_FROM.q);
  return out;
}
