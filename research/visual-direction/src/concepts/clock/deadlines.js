// Complaint Clock: the procedure before a District Commission (CPA 2019 ss. 35–41) as a relay of clocks.
// An EVENT (filing, admission, receipt of notice, the order…) starts one or more PERIODS; each period runs to a
// DEADLINE whose edge the Act itself describes (a deemed admission, the Commission proceeding, reasons recorded, a
// late appeal for sufficient cause, or no stated consequence). Every passage is verbatim (src/data/procedure.js).
//
// Honesty rules:
// - A date is "set" (you entered it), "law" (the Act fixes it: a deemed admission), or "assumed" (the latest day the
//   Act's period allows, or a timing the Act does not state). Assumed dates are drawn differently and say so.
// - Months are calendar months from a real filing date ("three months from the date of receipt of notice").
// - Words such as "ordinarily" and "endeavour" are quoted, never turned into promises.
import { PASSAGES } from '../../data/procedure.js';
import { S69 } from '../../data/sources.js';

export const DAY = 86400000;
export const D = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
export const iso = (t) => new Date(t).toISOString().slice(0, 10);
const LONG = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const SHORT = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const remember = (f) => {
  const seen = new Map();
  return (t) => {
    const k = Math.floor(t / 86400000);
    let v = seen.get(k);
    if (v === undefined) seen.set(k, (v = f.format(k * 86400000)));
    return v;
  };
};
export const fmt = remember(LONG);
export const fmtShort = remember(SHORT);
export const addDays = (t, n) => t + n * DAY;
export const addMonths = (t, n) => {
  const d = new Date(t);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.getTime();
};
export const daysBetween = (a, b) => Math.round((b - a) / DAY);

/** The research example: a complaint filed on 1 September 2026, read on 6 October 2026. */
export const EXAMPLE = { filed: D('2026-09-01'), today: D('2026-10-06') };

export const ACTORS = [
  { id: 'you', label: 'You', color: '#a34400' },
  { id: 'commission', label: 'District Commission', color: '#0e6b63' },
  { id: 'other', label: 'Opposite party', color: '#be123c' },
  { id: 'lab', label: 'Laboratory', color: '#6d28d9', testingOnly: true },
];
export const actor = (id) => ACTORS.find((a) => a.id === id);

/**
 * What happens at a deadline's edge, from the Act's own words. The scene draws each kind differently.
 *   deemed     — the Act supplies the outcome itself (s. 36(3))
 *   proceeds   — the Commission goes on without the missing step (s. 38(2)(b))
 *   reasons    — a target ("endeavour"); a later decision must record reasons (s. 38(7), third proviso)
 *   condonable — closes, but may be entertained later for sufficient cause (s. 41, first proviso)
 *   extendable — the period may be extended by the Commission (as written in the provision)
 *   none       — the passage states no consequence
 */
export const EDGE = {
  deemed: 'The Act supplies the outcome',
  proceeds: 'The Commission proceeds without it',
  reasons: 'A target: a later decision records its reasons',
  condonable: 'Closes; later only for sufficient cause',
  extendable: 'May be extended by the Commission',
  none: 'No consequence stated in the passage',
};

/** Build the procedure for the chosen facts. `set` holds the dates you entered (ms) for events that allow it. */
export function buildClock({ filed = EXAMPLE.filed, testing = false, set = {} } = {}) {
  const ev = {};
  const event = (id, e) => (ev[id] = { id, ...e });

  event('filed', { actor: 'you', label: 'You file the complaint', short: 'Filed', at: filed, basis: 'set', passage: 'file', before: S69 });

  // Admission: decided by the Commission, or deemed at the end of the period "so specified" (s. 36(3)).
  const admitBy = addDays(filed, 21);
  const admittedSet = set.admitted != null && set.admitted <= admitBy && set.admitted >= filed;
  event('admitted', {
    actor: 'commission',
    label: admittedSet ? 'The Commission admits the complaint' : 'Deemed admitted, if not decided earlier',
    short: admittedSet ? 'Admitted' : 'Deemed admitted',
    at: admittedSet ? set.admitted : admitBy,
    basis: admittedSet ? 'set' : 'law',
    passage: admittedSet ? 'admissibility' : 'deemed',
    settable: { min: filed, max: admitBy, hint: 'If it is not decided within 21 days, it is deemed admitted on day 21 (s. 36(3)).' },
  });
  const referBy = addDays(ev.admitted.at, 21);
  event('referred', {
    actor: 'commission',
    label: 'The Commission sends your complaint to the opposite party',
    short: 'Sent',
    at: set.referred != null && set.referred >= ev.admitted.at ? set.referred : referBy,
    basis: set.referred != null && set.referred >= ev.admitted.at ? 'set' : 'assumed',
    assumption: 'Assumed: the last day of the 21 days.',
    passage: 'refer',
    settable: { min: ev.admitted.at, max: addDays(ev.admitted.at, 120), hint: 'The Act asks for it within 21 days of admission (s. 38(2)(a)).' },
  });
  // Receipt of notice: the reply period and the decision target both run from here. The Act does not say how long
  // delivery takes, so without your date it is assumed to be the day it was sent.
  const receivedSet = set.received != null && set.received >= ev.referred.at;
  event('received', {
    actor: 'other',
    label: 'The opposite party receives the notice',
    short: 'Notice received',
    at: receivedSet ? set.received : ev.referred.at,
    basis: receivedSet ? 'set' : 'assumed',
    assumption: 'Assumed: received the day it was sent. The Act counts from receipt; delivery time is not in it.',
    passage: 'refer',
    settable: { min: ev.referred.at, max: addDays(ev.referred.at, 60), hint: 'The version and the decision target both count from this date.' },
  });

  const periods = [];
  const period = (p) => periods.push({ ...PERIOD_WORDS[p.id], ...p });
  period({
    id: 'admissibility',
    actor: 'commission',
    title: 'Decide whether to admit it',
    trigger: 'filed',
    start: filed,
    end: admitBy,
    closedAt: admittedSet ? set.admitted : null,
    span: '21 days from filing',
    words: 'ordinarily',
    edge: 'deemed',
    passage: 'admissibility',
    edgePassage: 'deemed',
    also: 'hearBeforeReject',
  });
  period({ id: 'refer', actor: 'commission', title: 'Send your complaint to the opposite party', trigger: 'admitted', start: ev.admitted.at, end: referBy, closedAt: ev.referred.basis === 'set' ? ev.referred.at : null, span: '21 days from admission', edge: 'none', passage: 'refer' });
  const versionEnd = addDays(ev.received.at, 30);
  period({
    id: 'version',
    actor: 'other',
    title: 'The opposite party gives its version',
    trigger: 'received',
    start: ev.received.at,
    end: versionEnd,
    extension: { end: addDays(versionEnd, 15), note: 'Up to 15 more days, only if the Commission grants it.' },
    span: '30 days from receipt, or up to 15 more if granted',
    edge: 'proceeds',
    passage: 'refer',
    edgePassage: 'noReply',
  });
  if (testing) {
    // The Act does not say when the sample goes to the laboratory; assumed after the version period.
    event('labReferred', {
      actor: 'commission',
      label: 'The Commission refers a sealed sample to a laboratory',
      short: 'Sample sent',
      at: set.labReferred != null && set.labReferred >= ev.received.at ? set.labReferred : addDays(versionEnd, 15),
      basis: set.labReferred != null && set.labReferred >= ev.received.at ? 'set' : 'assumed',
      assumption: 'Assumed: after the version period and its possible extension. The Act does not fix this timing.',
      passage: 'lab',
      also: 'labFee',
      settable: { min: ev.received.at, max: addDays(ev.received.at, 150), hint: 'You deposit the testing fee first (s. 38(2)(d)).' },
    });
    period({
      id: 'lab',
      actor: 'lab',
      title: 'The laboratory reports its findings',
      trigger: 'labReferred',
      start: ev.labReferred.at,
      end: addDays(ev.labReferred.at, 45),
      span: '45 days from receipt of the reference, or as extended',
      edge: 'extendable',
      passage: 'lab',
    });
  }
  const decideBy = addMonths(ev.received.at, testing ? 5 : 3);
  period({
    id: 'decide',
    actor: 'commission',
    title: 'Decide the complaint',
    trigger: 'received',
    start: ev.received.at,
    end: decideBy,
    span: testing ? 'Five months from receipt of notice (testing)' : 'Three months from receipt of notice',
    words: 'endeavour',
    edge: 'reasons',
    passage: 'decide',
    edgePassage: 'late',
  });
  const orderSet = set.order != null && set.order >= ev.received.at;
  event('order', {
    actor: 'commission',
    label: 'The order',
    short: 'Order',
    at: orderSet ? set.order : decideBy,
    basis: orderSet ? 'set' : 'assumed',
    assumption: 'Assumed: on the last day of the Act’s target. Real orders may come later; the Act then requires reasons to be recorded.',
    passage: 'order',
    settable: { min: ev.received.at, max: addMonths(ev.received.at, 24), hint: 'Review and appeal both count from the date of the order.' },
  });
  period({ id: 'review', actor: 'you', title: 'Ask for a review', trigger: 'order', start: ev.order.at, end: addDays(ev.order.at, 30), span: '30 days from the order', edge: 'none', passage: 'review' });
  period({
    id: 'appeal',
    actor: 'you',
    title: 'Appeal to the State Commission',
    trigger: 'order',
    start: ev.order.at,
    end: addDays(ev.order.at, 45),
    span: '45 days from the order',
    edge: 'condonable',
    passage: 'appeal',
    edgePassage: 'lateAppeal',
    also: 'deposit',
  });

  for (const p of periods) {
    p.text = PASSAGES[p.passage];
    p.edgeText = p.edgePassage ? PASSAGES[p.edgePassage] : null;
    p.alsoText = p.also ? PASSAGES[p.also] : null;
    p.triggerEvent = ev[p.trigger];
  }
  for (const e of Object.values(ev)) {
    e.text = PASSAGES[e.passage];
    e.alsoText = e.also ? PASSAGES[e.also] : null;
    e.starts = periods.filter((p) => p.trigger === e.id);
  }
  const events = Object.values(ev).sort((a, b) => a.at - b.at);
  const last = Math.max(...periods.map((p) => p.extension?.end ?? p.end), ...events.map((e) => e.at));
  return { filed, testing, events, ev, periods, start: addDays(filed, -10), end: addDays(last, 25) };
}

/** How each period is said in a sentence ("The Commission has 7 more days to …") and named in short. */
const PERIOD_WORDS = {
  admissibility: { todo: 'decide whether to admit your complaint', short: 'Admission due' },
  refer: { todo: 'send your complaint to the opposite party', short: 'Sending due' },
  version: { todo: 'give its version', short: 'Version due' },
  lab: { todo: 'report on the sample', short: 'Lab report due' },
  decide: { todo: 'decide the complaint', short: 'Decision target' },
  review: { todo: 'ask for a review', short: 'Review ends' },
  appeal: { todo: 'appeal to the State Commission', short: 'Appeal ends' },
};
const WHO = { you: 'You have', commission: 'The Commission has', other: 'The opposite party has', lab: 'The laboratory has' };
const ALSO = { you: 'You also have', commission: 'It also has', other: 'It also has', lab: 'It also has' };
const OWN = { you: 'Your', commission: 'The Commission’s', other: 'The opposite party’s', lab: 'The laboratory’s' };

/** A period's state on `t`: not started, running, in an extension that may be granted, closed early, or passed. */
export function periodState(p, t) {
  if (t < p.start) return 'waiting';
  if (p.closedAt != null && t >= p.closedAt) return 'done';
  if (t <= p.end) return 'running';
  if (p.extension && t <= p.extension.end) return 'extension';
  return 'passed';
}

/** One sentence that answers "where am I?" for the chosen day, from the model alone. */
export function whereAmI(clock, t) {
  const day = daysBetween(clock.filed, t);
  if (day < 0) return { day, text: `${-day} days before you file. The Act’s two-year limit for filing runs from the cause of action (s. 69).` };
  const running = clock.periods.filter((p) => periodState(p, t) === 'running').sort((a, b) => a.end - b.end);
  const ext = clock.periods.filter((p) => periodState(p, t) === 'extension');
  const clause = (p, first) => {
    const left = daysBetween(t, p.end);
    const word = p.words ? ` (“${p.words}”)` : '';
    if (left === 0) return first ? `${OWN[p.actor]} last day${word} to ${p.todo} is today, ${fmt(p.end)}` : `Today is also the last day${word} to ${p.todo}`;
    const days = `${left} more day${left === 1 ? '' : 's'}`;
    return first ? `${WHO[p.actor]} ${days}${word} to ${p.todo}: until ${fmt(p.end)}` : `${ALSO[p.actor]} ${days}${word} to ${p.todo} (until ${fmtShort(p.end)})`;
  };
  const parts = [];
  if (running.length) {
    parts.push(clause(running[0], true));
    const second = running.find((p, i) => i > 0 && p.actor === running[0].actor);
    if (second) parts.push(clause(second, false));
  }
  if (ext.length) parts.push(`The opposite party’s 30 days have passed; up to ${daysBetween(t, ext[0].extension.end)} more days only if the Commission granted an extension`);
  if (parts.length) return { day, text: `${parts.join('. ')}.`, period: running[0] ?? ext[0] };
  const next = clock.periods.filter((p) => p.start > t).sort((a, b) => a.start - b.start)[0];
  if (next) return { day, text: `No period is running. Next: ${WHO[next.actor].replace(/ ha(ve|s)$/, '')} must ${next.todo}, from ${fmt(next.start)}.`, period: next };
  return { day, text: 'Every period in this procedure has passed. A late appeal is possible only for sufficient cause (s. 41).' };
}

/** Search: deadlines and events by their words, their passage, their citation. Results are places in time. */
// Everyday words for the Act's terms: a search for "reply" finds the opposite party's "version".
const SYNONYMS = { reply: 'version', response: 'version', answer: 'version', lab: 'laborator', test: 'laborator', decision: 'decide', judgment: 'order', judgement: 'order', admission: 'admi', admit: 'admi', late: 'after the expiry', deadline: 'within' };
export function searchClock(clock, query) {
  const raw = query.trim().toLowerCase();
  if (raw.length < 2) return [];
  const q = SYNONYMS[raw] ?? raw;
  const hay = (x) => [x.title ?? x.label, x.short, x.span, x.words, x.edge && EDGE[x.edge], x.text?.text, x.text?.cite, x.edgeText?.text, x.edgeText?.cite, x.alsoText?.text, x.assumption].filter(Boolean).join(' ').toLowerCase();
  const out = [];
  for (const p of clock.periods) if (hay(p).includes(q)) out.push({ kind: 'period', item: p, score: (p.title.toLowerCase().includes(q) ? 10 : 0) + 1 });
  for (const e of Object.values(clock.ev)) if (hay(e).includes(q)) out.push({ kind: 'event', item: e, score: (e.label.toLowerCase().includes(q) ? 8 : 0) + 1 });
  return out.sort((a, b) => b.score - a.score);
}
