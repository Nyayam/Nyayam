// Layers: the data model of legal strata. Each provision is a column; each of its versions is a stratum that begins
// the day it takes effect and ends the day another version replaces it. Every text is verbatim from the registered
// sources (src/data/strata-texts.json, produced by scripts/extract_strata.py); nothing here rewords the law. Short
// column labels (e.g. "Grievance officer's time limits") are navigation labels written for this research, not law.
import X from '../../data/strata-texts.json' with { type: 'json' };
import { ACT_LIMITS, COMMENCEMENT, RULE_LIMITS } from '../../data/sources.js';

const T = X.texts;
export const PATCHES = X.patches;

export const D = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
export const DAY = 86400000;
export const YEAR = 365.2425 * DAY;
export const T_MIN = D('2019-06-01');
export const T_MAX = D('2027-12-31');
export const TODAY = D('2026-10-05');
// Formatters are created once: constructing an Intl.DateTimeFormat per call cost most of a drag's frame (profiled).
const LONG = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const SHORT = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export const fmt = (t) => LONG.format(t);
export const fmtShort = (t) => SHORT.format(t);

/** Instruments: each has one colour (its material in the strata) and the dates in its own text. */
export const INSTRUMENTS = {
  act: {
    id: 'act',
    kind: 'Act',
    title: 'The Consumer Protection Act, 2019 (No. 35 of 2019)',
    short: 'Consumer Protection Act, 2019',
    made: '2019-08-09',
    source: 'SRC-CPA-2019-GAZ',
    detail: 'Gazette of India Extraordinary, Part II Section 1, No. 54, 9 August 2019',
    color: '#8a94a6',
  },
  so2351: {
    id: 'so2351',
    kind: 'Commencement notification',
    title: 'S.O. 2351(E), 15 July 2020',
    short: 'S.O. 2351(E)',
    made: '2020-07-15',
    from: '2020-07-20',
    source: 'SRC-CPA-2019-COMM',
    detail: 'Appoints 20 July 2020 for the listed provisions of the Act',
    color: '#c4cbd6',
  },
  ecom: {
    id: 'ecom',
    kind: 'Rules',
    title: 'The Consumer Protection (E-Commerce) Rules, 2020',
    short: 'E-Commerce Rules, 2020',
    gsr: 'G.S.R. 462(E)',
    made: '2020-07-23',
    from: '2020-07-23',
    source: 'SRC-CP-ECOM-2020',
    detail: 'G.S.R. 462(E), 23 July 2020; in force on publication',
    color: '#4f8c78',
  },
  corr: {
    id: 'corr',
    kind: 'Corrigendum',
    title: 'Corrigendum to the E-Commerce Rules, 2020',
    short: 'Corrigendum, 2020',
    gsr: 'G.S.R. 488(E)',
    made: '2020-08-04',
    from: '2020-08-04',
    source: 'SRC-CP-ECOM-2020-CORR',
    detail: 'G.S.R. 488(E), 4 August 2020',
    color: '#e8ecf2',
  },
  amd21: {
    id: 'amd21',
    kind: 'Amendment rules',
    title: 'The Consumer Protection (E-Commerce) (Amendment) Rules, 2021',
    short: 'Amendment Rules, 2021',
    gsr: 'G.S.R. 328(E)',
    made: '2021-05-17',
    from: '2021-05-17',
    source: 'SRC-CP-ECOM-AMD-2021',
    detail: 'G.S.R. 328(E), 17 May 2021; in force on publication',
    color: '#6f9cff',
  },
  amd26: {
    id: 'amd26',
    kind: 'Amendment rules',
    title: 'The Consumer Protection (E-Commerce) (Amendment) Rules, 2026',
    short: 'Amendment Rules, 2026',
    gsr: 'G.S.R. 789(E)',
    made: '2026-09-09',
    from: '2027-01-01',
    source: 'SRC-CP-ECOM-AMD-2026',
    detail: 'G.S.R. 789(E), 9 September 2026; in force from 1 January 2027',
    color: '#f0a83a',
  },
  juris: {
    id: 'juris',
    kind: 'Rules',
    title: 'The Consumer Protection (Jurisdiction of the District Commission, the State Commission and the National Commission) Rules, 2021',
    short: 'Jurisdiction Rules, 2021',
    gsr: 'G.S.R. 912(E)',
    made: '2021-12-30',
    from: '2021-12-30',
    source: 'SRC-CP-JURIS-2021',
    detail: 'G.S.R. 912(E), 30 December 2021; in force on publication',
    color: '#6f9cff',
  },
};

// ---------- Topic 1: what an online platform must do (the E-Commerce Rules and their amendments) ----------
const v = (key, inst, from, to, how, extra = {}) => ({ key, text: T[key], inst, from: D(from), to: to ? D(to) : Infinity, how, ...extra });
const E20 = (key, to) => v(key, 'ecom', '2020-07-23', to, 'made');
const S27 = (key) => v(key, 'amd26', '2027-01-01', null, 'substituted');
const I27 = (key) => v(key, 'amd26', '2027-01-01', null, 'inserted');
const corrigendum = (letters) => ({ inst: 'corr', at: D('2020-08-04'), letters });

const ecommerceColumns = [
  { id: 'r3.1.j', group: 'r3', cite: 'r. 3(1)(j)', label: 'Definition of “ranking”', versions: [E20('r3.1.j@2020', '2027-01-01'), S27('r3.1.j@2027')] },
  { id: 'r4.1', group: 'r4', cite: 'r. 4(1)', label: 'Nodal officer', versions: [E20('r4.1@2020', '2021-05-17'), v('r4.1@2021', 'amd21', '2021-05-17', null, 'substituted')] },
  { id: 'r4.2', group: 'r4', cite: 'r. 4(2)', label: 'Details the platform must display', versions: [E20('r4.2@2020', '2027-01-01'), S27('r4.2@2027')], corrigendum: corrigendum('(क) (ख) (ग) (घ) → (a) (b) (c) (d)') },
  { id: 'r4.3', group: 'r4', cite: 'r. 4(3)', label: 'No unfair trade practice', versions: [E20('r4.3@2020')] },
  { id: 'r4.4', group: 'r4', cite: 'r. 4(4)', label: 'Grievance mechanism and officer', versions: [E20('r4.4@2020')] },
  { id: 'r4.5', group: 'r4', cite: 'r. 4(5)', label: 'Grievance officer’s time limits', versions: [E20('r4.5@2020', '2027-01-01'), S27('r4.5@2027')] },
  { id: 'r4.6', group: 'r4', cite: 'r. 4(6)', label: 'Imported goods', versions: [E20('r4.6@2020', '2027-01-01'), S27('r4.6@2027')] },
  { id: 'r4.7', group: 'r4', cite: 'r. 4(7)', label: 'National Consumer Helpline', versions: [E20('r4.7@2020', '2027-01-01'), S27('r4.7@2027')] },
  { id: 'r4.8', group: 'r4', cite: 'r. 4(8)', label: 'Cancellation charges', versions: [E20('r4.8@2020')] },
  { id: 'r4.9', group: 'r4', cite: 'r. 4(9)', label: 'Consent to a purchase', versions: [E20('r4.9@2020')] },
  { id: 'r4.10', group: 'r4', cite: 'r. 4(10)', label: 'Refund payments', versions: [E20('r4.10@2020')] },
  {
    id: 'r4.11',
    group: 'r4',
    cite: 'r. 4(11)',
    label: 'Price manipulation and discrimination',
    versions: [E20('r4.11@2020')],
    insertion: { ...I27('r4.11.c@2027'), instruction: T['amd2026.r4.11.instruction'], cite: 'r. 4(11)(c)' },
  },
  { id: 'r4.12', group: 'r4', cite: 'r. 4(12)', label: 'Sponsored listings', versions: [I27('r4.12@2027')] },
  { id: 'r4.13', group: 'r4', cite: 'r. 4(13)', label: 'Price reductions', versions: [I27('r4.13@2027')] },
  { id: 'r4.14', group: 'r4', cite: 'r. 4(14)', label: 'Seller’s name on the invoice', versions: [I27('r4.14@2027')] },
  { id: 'r4.15', group: 'r4', cite: 'r. 4(15)', label: 'Dark patterns', versions: [I27('r4.15@2027')] },
  { id: 'r5.3.a', group: 'r5', cite: 'r. 5(3)(a)', label: 'Details about sellers', versions: [E20('r5.3.a@2020', '2027-01-01'), S27('r5.3.a@2027')] },
  { id: 'r5.3.c', group: 'r5', cite: 'r. 5(3)(c)', label: 'Return, refund and warranty information', versions: [E20('r5.3.c@2020', '2027-01-01'), S27('r5.3.c@2027')] },
  { id: 'r5.3.e', group: 'r5', cite: 'r. 5(3)(e)', label: 'Information from sellers', versions: [E20('r5.3.e@2020')], corrigendum: corrigendum('(ङ) → (e)') },
  { id: 'r5.3.f', group: 'r5', cite: 'r. 5(3)(f)', label: 'How ranking works', versions: [E20('r5.3.f@2020', '2027-01-01'), S27('r5.3.f@2027')], corrigendum: corrigendum('(च) → (f)') },
  { id: 'r5.6', group: 'r5', cite: 'r. 5(6)', label: 'Use of collected information', versions: [I27('r5.6@2027')] },
  { id: 'r5.7', group: 'r5', cite: 'r. 5(7)', label: 'Bundled fees', versions: [I27('r5.7@2027')] },
  { id: 'r6.5.d', group: 'r6', cite: 'r. 6(5)(d)', label: 'Details of goods and services', versions: [E20('r6.5.d@2020', '2027-01-01'), S27('r6.5.d@2027')] },
  { id: 'r6.5.j', group: 'r6', cite: 'r. 6(5)(j)', label: 'Identification numbers', versions: [I27('r6.5.j@2027')] },
  { id: 'r7.1.a', group: 'r7', cite: 'r. 7(1)(a)', label: 'Return, refund and other information', versions: [E20('r7.1.a@2020', '2027-01-01'), S27('r7.1.a@2027')] },
];

// ---------- Topic 2: which Commission, by value (the Act's figures and the Rules made under its proviso) ----------

const actPiece = (key, text) => ({ key, text, inst: 'act', from: D('2019-08-09'), to: Infinity, how: 'enacted', inForce: D('2020-07-20') });
const jurisdictionColumns = [
  {
    id: 'district',
    group: 'value',
    cite: 'District Commission',
    label: 'District Commission',
    act: actPiece('s34', `${ACT_LIMITS.district.text} ${ACT_LIMITS.district.proviso}`),
    actCite: ACT_LIMITS.district.cite,
    versions: [{ key: 'r3', text: RULE_LIMITS.district.text, inst: 'juris', from: D('2021-12-30'), to: Infinity, how: 'prescribed' }],
    ruleCite: RULE_LIMITS.district.cite,
    under: 'in pursuance of proviso to sub-section (1) of section 34 of the Act',
    value: { act: 'does not exceed one crore rupees', rules: 'does not exceed fifty lakh rupees' },
  },
  {
    id: 'state',
    group: 'value',
    cite: 'State Commission',
    label: 'State Commission',
    act: actPiece('s47', `${ACT_LIMITS.state.text} ${ACT_LIMITS.state.proviso}`),
    actCite: ACT_LIMITS.state.cite,
    versions: [{ key: 'r4', text: RULE_LIMITS.state.text, inst: 'juris', from: D('2021-12-30'), to: Infinity, how: 'prescribed' }],
    ruleCite: RULE_LIMITS.state.cite,
    under: 'in pursuance of proviso to sub-clause (i) of clause (a) of sub-section (1) of section 47',
    value: { act: 'exceeds rupees one crore, but does not exceed rupees ten crore', rules: 'exceeds fifty lakh but does not exceed two crore rupees' },
  },
  {
    id: 'national',
    group: 'value',
    cite: 'National Commission',
    label: 'National Commission',
    act: actPiece('s58', `${ACT_LIMITS.national.text} ${ACT_LIMITS.national.proviso}`),
    actCite: ACT_LIMITS.national.cite,
    versions: [{ key: 'r5', text: RULE_LIMITS.national.text, inst: 'juris', from: D('2021-12-30'), to: Infinity, how: 'prescribed' }],
    ruleCite: RULE_LIMITS.national.cite,
    under: 'in pursuance of proviso to sub-clause (i) of clause (a) of sub-section (1) of section 58',
    value: { act: 'exceeds rupees ten crore', rules: 'exceeds two crore rupees' },
  },
];

export const TOPICS = {
  ecommerce: {
    id: 'ecommerce',
    title: 'What an online platform must do',
    instrument: 'ecom',
    groups: [
      { id: 'r3', label: 'Rule 3', heading: T['heading.r3'] },
      { id: 'r4', label: 'Rule 4', heading: T['heading.r4'] },
      { id: 'r5', label: 'Rule 5', heading: T['heading.r5'] },
      { id: 'r6', label: 'Rule 6', heading: T['heading.r6'] },
      { id: 'r7', label: 'Rule 7', heading: T['heading.r7'] },
    ],
    columns: ecommerceColumns,
    // The parent: the Rules stand in front of the Act provisions they are made under.
    parent: {
      label: 'Consumer Protection Act, 2019: s. 94 and s. 101(2)(zg)',
      texts: [
        { cite: 'CPA 2019, s. 94', text: T['act.s94'] },
        { cite: 'CPA 2019, s. 101(1)', text: T['act.s101.1'] },
        { cite: 'CPA 2019, s. 101(2)(zg)', text: T['act.s101.2.zg'] },
      ],
      commencement: [
        { cite: 'S.O. 2351(E), 15 July 2020', text: T['so2351.lead'] },
        { cite: 'S.O. 2351(E), Chapter VIII', text: T['so2351.s101'] },
        { cite: 'S.O. 2351(E), Chapter VIII', text: T['so2351.excepted'] },
      ],
      gap: 'S.O. 2351(E) brought most of the Act into force on 20 July 2020 but expressly left out section 94 and clause (zg) of section 101(2). When those came into force is not in the registered sources (an open check), so this layer is drawn hatched: enacted 9 August 2019, commencement not recorded here.',
      preambles: [
        { inst: 'ecom', text: T['preamble.2020'] },
        { inst: 'amd21', text: 'G.S.R. 328(E).—In exercise of the powers conferred by sub-clause (zg) of sub-section (2) of section 101 of the Consumer Protection Act, 2019 (35 of 2019)…' },
        { inst: 'amd26', text: 'G.S.R. 789(E).— In exercise of the powers conferred by clause (zg) of sub-section (2) of section 101 of the Consumer Protection Act, 2019 (35 of 2019)…' },
      ],
    },
    events: [
      { at: '2019-08-09', inst: 'act', label: 'Act enacted' },
      { at: '2020-07-20', inst: 'so2351', label: 'Most of the Act in force' },
      { at: '2020-07-23', inst: 'ecom', label: 'Rules made, in force' },
      { at: '2020-08-04', inst: 'corr', label: 'Corrigendum' },
      { at: '2021-05-17', inst: 'amd21', label: 'r. 4(1) substituted' },
      { at: '2026-09-09', inst: 'amd26', label: '2026 amendment made' },
      { at: '2026-10-05', inst: null, label: 'Today' },
      { at: '2027-01-01', inst: 'amd26', label: '2026 amendment in force' },
    ],
  },
  jurisdiction: {
    id: 'jurisdiction',
    title: 'Which Commission hears a complaint, by value',
    instrument: 'juris',
    groups: [{ id: 'value', label: 'By value of goods or services', heading: 'Pecuniary jurisdiction' }],
    columns: jurisdictionColumns,
    commencement: COMMENCEMENT,
    events: [
      { at: '2019-08-09', inst: 'act', label: 'Act enacted' },
      { at: '2020-07-20', inst: 'so2351', label: 'Sections 34, 47, 58 in force' },
      { at: '2021-12-30', inst: 'juris', label: 'Jurisdiction Rules' },
      { at: '2026-10-05', inst: null, label: 'Today' },
    ],
  },
};

for (const topic of Object.values(TOPICS)) {
  topic.columns.forEach((c, i) => {
    c.index = i;
    c.topic = topic.id;
    c.versions.forEach((ver, k) => {
      ver.column = c;
      ver.k = k;
    });
  });
  topic.events = topic.events.map((e) => ({ ...e, t: D(e.at) }));
}

// ---------- Reading the strata at a date ----------

/** The version of a column in force at `t`, if any. */
export const versionAt = (c, t) => c.versions.find((x) => x.from <= t && t < x.to) ?? null;

/** A version's state at `t`: before its instrument exists, made but waiting, in force, or replaced. */
export function stateAt(ver, t) {
  const inst = INSTRUMENTS[ver.inst];
  if (t >= ver.to) return 'superseded';
  if (t >= ver.from) return 'in-force';
  if (t >= D(inst.made)) return 'pending';
  return 'future';
}

/** Is `t` a later day than today? Then the strata show what the registered sources schedule, not law in force. */
export const isAhead = (t) => Math.floor(t / DAY) > Math.floor(TODAY / DAY);
export const AHEAD_NOTE = `This date is after today (${fmt(TODAY)}): it shows what the registered sources schedule for it, not law already in force.`;

// P-3 study: two ways of drawing law that is made but not yet in force (P3_STUDY.md). A research comparison only; how
// Nyayam presents future-dated law is an open legal decision (docs/proposals/W02_DECISIONS_REQUIRED.md, P-3).
//   strata — "Waiting strata": the new text is already a stratum above the plane, drawn in outline.
//   held   — "Held apart": only law in force has volume; a made text is a dashed footprint where it will begin, and its
//            words stay folded away in the reading card; a text not yet made on the date is not drawn at all.
export const PENDING_STYLES = [
  ['held', 'Held apart'],
  ['strata', 'Waiting strata'],
];

/** For the value topic: which text decides the value on `t`, and what it displaces. */
export function valueAt(c, t) {
  const rule = versionAt(c, t);
  if (rule) return { applies: 'rules', text: c.value.rules, cite: c.ruleCite, displaced: c.value.act };
  if (t >= c.act.inForce) return { applies: 'act', text: c.value.act, cite: c.actCite };
  if (t >= c.act.from) return { applies: 'dormant', cite: c.actCite };
  return { applies: 'none' };
}

/** One sentence that answers the page's question for the chosen date, from the data alone. */
export function summaryAt(topic, t) {
  const s = summaryOn(topic, t);
  return isAhead(t) ? `${s} ${AHEAD_NOTE}` : s;
}

function summaryOn(topic, t) {
  if (topic.id === 'jurisdiction') {
    const d = valueAt(topic.columns[0], t);
    if (d.applies === 'none') return 'The Consumer Protection Act, 2019 has not been enacted yet on this date.';
    if (d.applies === 'dormant') return 'Sections 34, 47 and 58 are enacted but not yet in force. What applied before is outside this research set.';
    if (d.applies === 'act') return 'The Act’s own figures apply: a District Commission hears complaints where the value does not exceed one crore rupees.';
    return 'The Jurisdiction Rules, 2021 apply under the Act’s provisos: a District Commission hears complaints where the value does not exceed fifty lakh rupees. The Act still prints one crore.';
  }
  const live = topic.columns.filter((c) => versionAt(c, t));
  if (!live.length) return 'The E-Commerce Rules do not exist yet on this date.';
  const changed = live.filter((c) => versionAt(c, t).k > 0).length;
  const amd = INSTRUMENTS.amd26;
  const pending = t >= D(amd.made) && t < D(amd.from);
  let s = `${live.length} of these ${topic.columns.length} provisions are in force`;
  s += changed ? `; ${changed} of them as substituted, the rest as made in 2020.` : ', all as made in 2020.';
  if (pending) {
    const subs = topic.columns.filter((c) => c.versions.some((x) => x.inst === 'amd26' && x.how === 'substituted')).length;
    const ins = topic.columns.filter((c) => c.versions[0].inst === 'amd26' && c.versions[0].how === 'inserted').length;
    const clauses = topic.columns.filter((c) => c.insertion?.inst === 'amd26').map((c) => c.cite);
    s += ` ${amd.gsr} is made: from 1 January 2027 it substitutes ${subs} of them, inserts ${ins} new provisions${clauses.length ? ` and adds a clause to ${clauses.join(', ')}` : ''}.`;
  }
  return s;
}

// ---------- What changed between two versions: a word-level comparison (automatic, not a legal reading) ----------
const tokens = (s) => s.match(/[\p{L}\p{N}’'-]+|[^\s\p{L}\p{N}]/gu) ?? [];
export function compare(before, after) {
  const a = tokens(before);
  const b = tokens(after);
  const n = a.length;
  const m = b.length;
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = [];
  let i = 0;
  let j = 0;
  const push = (op, w) => {
    const last = out.at(-1);
    if (last && last.op === op) last.w.push(w);
    else out.push({ op, w: [w] });
  };
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      push('same', a[i]);
      i++;
      j++;
    } else if (L[i + 1][j] >= L[i][j + 1]) push('del', a[i++]);
    else push('ins', b[j++]);
  }
  while (i < n) push('del', a[i++]);
  while (j < m) push('ins', b[j++]);
  const join = (w) => w.join(' ').replace(/ ([,;:.)\]”’])/g, '$1').replace(/([(\[“‘]) /g, '$1');
  return out.map((s) => ({ op: s.op, text: join(s.w) }));
}

// ---------- Search: a phrase, a citation, or a subject, across both topics ----------
export function searchStrata(query) {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const hits = [];
  for (const topic of Object.values(TOPICS)) {
    for (const c of topic.columns) {
      const pieces = [...c.versions, ...(c.insertion ? [c.insertion] : []), ...(c.act ? [c.act] : [])];
      const inLabel = `${c.cite} ${c.label}`.toLowerCase().includes(q);
      const matches = pieces.filter((p) => p.text.toLowerCase().includes(q));
      if (inLabel || matches.length) hits.push({ topic, column: c, versions: matches, score: (inLabel ? 10 : 0) + matches.length });
    }
  }
  return hits.sort((x, y) => y.score - x.score);
}

/** Queries this research set cannot answer, with where the answer lives instead (if anywhere in the lab). */
export function elsewhere(query) {
  const q = query.trim();
  const art = q.match(/^article\s+(\d+[a-z]*)/i);
  if (art) return { text: `Article ${art[1].toUpperCase()} is in the Constitution, not in these instruments.`, href: `#/relief?q=${encodeURIComponent(`Article ${art[1]}`)}`, link: `Find Article ${art[1].toUpperCase()} in the Constitution in Relief` };
  return null;
}
