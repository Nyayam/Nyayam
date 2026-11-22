// The shape of an Article's sentences, read by rule from its exact words (the 1 May 2024 edition). Concept — not
// approved; research data; not legally verified.
//
// The Constitution is written in a few legal sentence shapes: someone "shall not" do something, "may" do it, "shall"
// do it, "shall endeavour" to; "There shall be" an office; "Nothing in" a clause stops something; "Provided that"
// makes an exception; "Notwithstanding" overrides; "Subject to" yields. Reading those formulas is mechanical, so every
// Article can be drawn the same way, and once a reader knows the marks, every picture reads alike.
//
// Rules this file keeps:
// - Every piece of a picture is a span of the Article's own text: { words, at: [start, end] } with
//   words === text.slice(start, end). Pictures order and mark the words; they never rephrase them.
// - Labels are the first words of a span, with the edition's amendment marks ([ ] and * * *) left out.
// - What the rules cannot read is drawn as a plain clause ("statement"), never guessed.

/** What a clause does, by its main verb. Each kind has one mark in the pictures (marks.jsx). */
export const KINDS = {
  prohibit: { name: 'Forbids', mark: 'must not' },
  right: { name: 'Gives a right', mark: 'right' },
  rule: { name: 'Requires', mark: 'must' },
  power: { name: 'Allows', mark: 'may' },
  aim: { name: 'Sets an aim', mark: 'aims to' },
  create: { name: 'Creates', mark: 'there shall be' },
  define: { name: 'Defines', mark: 'means' },
  saving: { name: 'Makes room', mark: 'nothing stops' },
  abolish: { name: 'Abolishes', mark: 'abolished' },
  statement: { name: 'States', mark: 'states' },
  omitted: { name: 'Omitted', mark: 'omitted' },
};

/** Who acts in a clause, by the words that name them. Each has one drawing (marks.jsx). */
const ACTORS = [
  ['court', /\b(Supreme Court|High Courts?|court|courts|Judges?|Chief Justice)\b/],
  ['legislature', /\b(Legislatures?|Legislative Assembly|Legislative Council|Legislative Assemblies)\b/],
  ['parliament', /\b(Parliament|House of the People|Council of States|either House|each House|the House|Houses)\b/],
  ['president', /\b(President|Vice-President)\b/],
  ['governor', /\b(Governor|Administrator|Lieutenant Governor|Rajpramukh)\b/],
  ['office', /\b(Commission|Commissioner|Comptroller|Auditor-General|Attorney-General|Advocate-General|Council of Ministers|Ministers?|Speaker|Chairman|Deputy|Secretary|Board|Council|Panchayats?|Municipalit(y|ies)|Tribunal)\b/],
  ['citizens', /\b(citizens?)\b/i],
  ['person', /\b(person|persons|member|members|candidate|minorit(y|ies)|children|child|woman|women|worker|workers|everyone|any one|accused)\b/i],
  ['power', /\b(executive power|legislative power|power|powers|authority)\b/i],
  ['state', /\b([Tt]he State|[Tt]he Union|[Tt]he Government of India|[Tt]he Government|a State|States|India)\b/],
  ['law', /\b(law|laws|Act|Bill|Bills|Ordinance|provisions?|rules?|order|amendment|Constitution|Schedule)\b/i],
];

/** The drawing for the words that name an actor. */
export function actorOf(words) {
  for (const [id, re] of ACTORS) if (re.test(words)) return id;
  return 'thing';
}

// ---------- labels ----------

/** The first `max` words of a span, without amendment marks, for a label on the picture. */
export function labelOf(words, max = 4) {
  const clean = words
    .replace(/\*(\s*\*)*/g, ' ')
    .replace(/[[\]]/g, '')
    .replace(/^[\s,;:—–-]+|[\s,;:.—–-]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const w = clean.split(' ').filter(Boolean);
  const cut = w.length > max;
  let out = w.slice(0, max).join(' ');
  if (cut) out = out.replace(/[,;:.]+$/, '') + '…';
  return out;
}

// ---------- splitting the text into clauses ----------

const CLAUSE_AT_LINE = /^\[?\((\d+[A-Z]*)\)\]?\s*/;
const SUB_AT_LINE = /^\[?\(([a-z]{1,5})\)\s*/;
// A numbered clause that the edition prints inside a line, after a sentence ends: "business. [(2) Nothing in…".
const CLAUSE_INLINE = /(?<=[.;:]\]?\s)(?=\[?\(\d+[A-Z]*\)\]?\s+[A-Z[“])/g;
const PROVISO_INLINE = /(?<=[.:;]\]?\s)(?=\[?Provided\b)/g;

/** Where the Article's own words start: after "21. Protection of life and personal liberty.—". */
export function bodyStart(text) {
  const first = text.indexOf('\n') < 0 ? text.length : text.indexOf('\n');
  const dash = text.indexOf('—');
  if (dash >= 0 && dash < first) return dash + 1;
  const m = text.match(/^\s*\[?\d+[A-Z]*\.\s*/);
  return m ? m[0].length : 0;
}

/** The text cut into printed units: numbered clauses, lettered items, provisos, explanations, and plain text. */
function units(text) {
  const out = [];
  const start = bodyStart(text);
  let offset = start;
  for (const rawLine of text.slice(start).split('\n')) {
    const lineAt = offset;
    offset += rawLine.length + 1;
    if (!rawLine.trim()) continue;
    // Cut a line where a new clause or proviso begins inside it.
    const cuts = new Set([0]);
    for (const re of [CLAUSE_INLINE, PROVISO_INLINE]) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(rawLine))) {
        cuts.add(m.index);
        re.lastIndex = m.index + 1;
      }
    }
    const marks = [...cuts].sort((a, b) => a - b);
    marks.forEach((c, i) => {
      const piece = rawLine.slice(c, marks[i + 1] ?? rawLine.length);
      const lead = piece.length - piece.trimStart().length;
      const words = piece.trim();
      if (!words) return;
      const at = lineAt + c + lead;
      let type = 'text';
      let label = '';
      let m;
      if ((m = words.match(CLAUSE_AT_LINE))) [type, label] = ['clause', `(${m[1]})`];
      else if (/^\[?Provided\b/.test(words)) type = 'proviso';
      else if (/^\[?Explanation\b/.test(words)) type = 'explanation';
      else if ((m = words.match(SUB_AT_LINE))) [type, label] = ['item', `(${m[1]})`];
      out.push({ type, label, words, at: [at, at + words.length] });
    });
  }
  return out;
}

// ---------- reading one clause ----------

const span = (text, start, end) => {
  // Trim spaces and joining punctuation at both ends, so the span is the words alone.
  while (start < end && /[\s,;:]/.test(text[start])) start++;
  while (end > start && /[\s,;:]/.test(text[end - 1])) end--;
  return { words: text.slice(start, end), at: [start, end] };
};

// Opening phrases that modify a clause.
const PREFIXES = [
  ['override', /^\[?Notwithstanding\b/],
  ['subject', /^\[?(Subject to|Save as otherwise provided|Save as provided|Save as expressly provided|Without prejudice to|Except as otherwise provided)\b/],
  ['scope', /^\[?(In this (Part|Constitution|article|Chapter|Schedule)|For the purposes of)\b/],
  ['condition', /^\[?(If|When|Where|While|Whenever|Until|As soon as|After|Before|On|Upon|In case|In the event)\b/],
];
// An opening phrase ends at the first comma that the sentence's subject follows: "Subject to public order, morality
// and health and to the other provisions of this Part, all persons are…" ends before "all persons", not "morality".
const SUBJECT_START = /^\s*(\[?[A-Z“]|\[?(the|a|an|all|any|every|each|no|it|there|such|nothing|he|this|that|these|unless)\b)/;
function prefixEnd(rest) {
  const limit = Math.min(rest.length, 320);
  for (let i = rest.indexOf(','); i >= 0 && i < limit; i = rest.indexOf(',', i + 1)) {
    if (SUBJECT_START.test(rest.slice(i + 1, i + 40))) return i + 1;
  }
  return -1;
}

// The main verb.
const MODAL = /\s(shall not|shall|may not|may)\b/;
const VERB = /\s(is|are|has|have|extends|includes|means)\b/;
const AIM = /^shall,?\s+(endeavour|strive|in particular|promote|take steps|make effective provision|regard|direct|within the limits|protect|organise|apply|separate)/;
const RIGHT = /^(shall have the right|shall be entitled|are equally entitled|are entitled|is entitled|is guaranteed|shall be guaranteed)/;
// "The Supreme Court shall have power to issue…": a power given, not a right.
const HAS_POWER = /^shall (also )?have (the |exclusive |original |appellate )?(power|powers|jurisdiction|authority)\b/;
const EXCEPT = /(,?\s+(except|unless|save|other than|otherwise than)\s+)/;
const count = (s) => s.split(/\s+/).filter(Boolean).length;
const plain = (s) => !/[;:]/.test(s);

/**
 * One clause's parts. `text` is the whole Article; [s, e] is the clause's lead (without its items and provisos).
 * Returns { kind, parts: [{ role, words, at }] } where role is one of override, subject, scope, condition, target,
 * actor, verb, action, except.
 */
export function readClause(text, s, e) {
  const parts = [];
  let cur = s;
  const label = text.slice(cur, e).match(/^\[?\(\d+[A-Z]*\)\]?\s*/);
  if (label) cur += label[0].length;

  // Modifying phrases at the front, in any order, each at most once.
  for (let round = 0; round < 4; round++) {
    const rest = text.slice(cur, e);
    let hit = false;
    for (const [role, re] of PREFIXES) {
      if (parts.some((p) => p.role === role) || !re.test(rest)) continue;
      let end = prefixEnd(rest);
      if (end < 0) continue;
      // "In this Part, unless the context otherwise requires," is one phrase.
      const more = rest.slice(end).match(/^\s*unless the context otherwise requires,/);
      if (more) end += more[0].length;
      parts.push({ role, ...span(text, cur, cur + end) });
      cur += end;
      while (/\s/.test(text[cur] ?? '')) cur++;
      hit = true;
      break;
    }
    if (!hit) break;
  }
  const rest = text.slice(cur, e);
  const defined = parts.some((p) => p.role === 'scope' && /unless the context otherwise requires/.test(p.words));

  const finish = (kind, actorEnd, verbEnd, from = cur) => {
    if (actorEnd > from) parts.push({ role: 'actor', ...span(text, from, actorEnd) });
    if (verbEnd > actorEnd) parts.push({ role: 'verb', ...span(text, actorEnd, verbEnd) });
    const action = text.slice(verbEnd, e);
    const ex = action.match(EXCEPT);
    if (ex && ex.index > 8) {
      parts.push({ role: 'action', ...span(text, verbEnd, verbEnd + ex.index) });
      parts.push({ role: 'except', ...span(text, verbEnd + ex.index, e) });
    } else if (e > verbEnd) parts.push({ role: 'action', ...span(text, verbEnd, e) });
    // A span of punctuation alone ("." after "is guaranteed") is not a part.
    return { kind, parts: parts.filter((p) => /[\p{L}\p{N}]/u.test(p.words)) };
  };

  let m;
  // "There shall be a President of India."
  if ((m = rest.match(/^\[?There shall (be|also be)\b(\s+(constituted|established|paid|appointed))?/))) return finish('create', cur, cur + m[0].length);
  // "Nothing in this article shall prevent the State from…": room made in another rule.
  if ((m = rest.match(/^\[?Nothing (in|contained in)\b.{1,200}?(?=\s(shall|will)\b)/))) {
    const tEnd = cur + m[0].length;
    parts.push({ role: 'target', ...span(text, cur, tEnd) });
    const verb = text.slice(tEnd, e).match(/^\s(shall|will)(\s+not)?(\s+be)?\s+[\w-]+/);
    return finish('saving', tEnd, tEnd + (verb ? verb[0].length : 0), tEnd);
  }
  // "“Untouchability” is abolished…"
  if ((m = rest.match(/^(.{1,80}?)\s(is|are) (hereby )?abolished\b/))) return finish('abolish', cur + m[1].length, cur + m[0].length);
  // A defined word: "“the State” includes…", "“Indian State” means…".
  if ((m = rest.match(/^(\[?)(“[^”]{1,80}”|the expression “[^”]{1,80}”|the expressions?[^,]{1,80}?)\s+(means|includes|shall include|has the same meaning|shall have the same meaning|shall be construed)\b/))) {
    return finish('define', cur + m[1].length + m[2].length, cur + m[0].length);
  }

  // The main verb: a "shall" or "may" first, since "is" also turns up inside names ("India, that is Bharat, shall be
  // a Union of States"; "Every person who is arrested … shall be produced"). The words before the verb name the actor
  // only when they are a name, not a whole sentence; a long "No …" is still a ban ("No amendment of this Constitution
  // (including …) … shall be called in question").
  const no = /^\[?(No|Neither|Nor)\b/.test(rest);
  let v = rest.match(MODAL);
  if (!(v && count(rest.slice(0, v.index)) <= (no ? 40 : 24) && plain(rest.slice(0, v.index)))) {
    v = rest.match(VERB);
    if (v && !(count(rest.slice(0, v.index)) <= 14 && plain(rest.slice(0, v.index)))) v = null;
  }
  if (!v) {
    // "The right to move the Supreme Court … is guaranteed": a right named at length.
    const g = rest.match(/^(The right\b.{1,200}?)\s(is guaranteed|shall not be suspended)/);
    if (g) return finish('right', cur + g[1].length, cur + g[0].length);
    return finish(defined ? 'define' : 'statement', cur, cur);
  }
  const aEnd = cur + v.index;
  const after = text.slice(aEnd + 1, e);
  const verb = v[1];
  let kind;
  let vLen = verb.length;
  if (RIGHT.test(after)) {
    kind = 'right';
    vLen = after.match(RIGHT)[0].length;
  } else if (HAS_POWER.test(after)) {
    kind = 'power';
    vLen = after.match(/^shall (also )?have/)[0].length;
  } else if (/^(shall|may) not\b/.test(after) || no) kind = 'prohibit';
  else if (AIM.test(after)) {
    kind = 'aim';
    vLen = after.match(/^shall,?\s+(\w+)/)[0].length;
  } else if (verb === 'shall') kind = 'rule';
  else if (verb === 'may') kind = 'power';
  else if (verb === 'means' || verb === 'includes' || defined) kind = 'define';
  else kind = 'statement';
  return finish(kind, aEnd, aEnd + 1 + vLen);
}

// ---------- the whole Article ----------

// Where an unnumbered paragraph holds a second sentence ("…is forbidden. The enforcement of…").
const NEXT_SENTENCE = /(?<=[.])\]?\s+(?=\[?(The|A|An|Any|Every|No|Such|It|All|This|There|Nothing|Parliament|“)\b)/g;

/**
 * The picture model of one Article: its clauses, each with its kind and sentences, its lettered items, its provisos
 * and explanations. `article` is a record of the research fixture ({ n, heading, part, omitted, text }).
 */
export function shapeOf(article) {
  let text = article.text ?? '';
  let note = null;
  // The research fixture prints the Schedules after Article 395, the last Article; they are not part of it.
  const schedules = text.search(/\[?FIRST SCHEDULE\b/);
  if (schedules > 0) {
    text = text.slice(0, schedules).trimEnd();
    note = 'The research text runs on into the Schedules after this Article; they are not part of it and are left out here.';
  }
  const base = { n: article.n, heading: article.heading, part: article.part, text, note };
  if (article.omitted || !text.trim()) return { ...base, kind: 'omitted', clauses: [] };
  const clauses = [];
  let current = null;
  const open = (u) => {
    current = { id: `c${clauses.length}`, label: u.type === 'clause' ? u.label : '', at: u.at, items: [], provisos: [], explanations: [], tail: [] };
    clauses.push(current);
    const sentences = [];
    const body = text.slice(u.at[0], u.at[1]);
    let from = u.at[0];
    NEXT_SENTENCE.lastIndex = 0;
    let m;
    while ((m = NEXT_SENTENCE.exec(body))) {
      sentences.push([from, u.at[0] + m.index]);
      from = u.at[0] + m.index + m[0].length;
    }
    sentences.push([from, u.at[1]]);
    current.sentences = sentences.map(([a, b]) => readClause(text, a, b));
    current.kind = current.sentences[0].kind;
  };
  for (const u of units(text)) {
    if (u.type === 'clause' || !current) {
      open(u);
      continue;
    }
    if (u.type === 'item') {
      const lead = text.slice(u.at[0], u.at[1]).match(SUB_AT_LINE)?.[0].length ?? 0;
      current.items.push({ label: u.label, ...span(text, u.at[0] + lead, u.at[1]), omitted: /^\[?\([a-z]+\)\s*\*/.test(u.words) });
    } else if (u.type === 'proviso') current.provisos.push(span(text, u.at[0], u.at[1]));
    else if (u.type === 'explanation') current.explanations.push(span(text, u.at[0], u.at[1]));
    else if (current.items.length) current.tail.push(span(text, u.at[0], u.at[1]));
    else open(u);
  }
  // A clause that the edition prints as omitted ("(3) * * * * *").
  for (const c of clauses) {
    if (/^\[?\(\d+[A-Z]*\)\]?\s*[[\]*\s]*$/.test(text.slice(c.at[0], c.at[1]))) {
      c.kind = 'omitted';
      c.sentences = [{ kind: 'omitted', parts: [] }];
    }
  }
  const live = clauses.filter((c) => c.kind !== 'omitted');
  return { ...base, kind: (live[0] ?? clauses[0])?.kind ?? 'statement', clauses };
}

/** How many clauses the rules could read (anything but a plain "statement"), of all clauses in force. */
export function coverage(shapes) {
  let all = 0;
  let read = 0;
  for (const s of shapes)
    for (const c of s.clauses)
      if (c.kind !== 'omitted') {
        all++;
        if (c.kind !== 'statement') read++;
      }
  return { all, read };
}
