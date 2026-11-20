// A clause's text is a list of pieces: plain strings, and pieces an amendment put there ({ins}, {sub}, {omit}), which
// the edition prints in square brackets. From the pieces we get (1) the verbatim text, brackets included, (2) the text
// as it read at an earlier step, using only what the sources say, and (3) the same text with exact words marked.

const inner = (x) => (Array.isArray(x.t) ? x.t : [x.t]);
const stepOf = (x) => x.ins ?? x.sub ?? x.omit;

/** Verbatim text of a clause, with the edition's brackets. */
export function verbatim(pieces) {
  return pieces
    .map((x) => {
      if (typeof x === 'string') return x;
      const body = verbatim(inner(x));
      return `${x.cont || x.close ? '' : '['}${body}${x.cont || x.open ? '' : ']'}`;
    })
    .join('');
}

/**
 * The verbatim text as segments: { text, step } where `step` marks words an amendment put there, and `bracket`
 * marks the edition's bracket glyphs. Used to draw the edition's marks quietly in the reading view.
 */
export function segments(pieces, step = null, out = []) {
  for (const x of pieces) {
    if (typeof x === 'string') {
      out.push({ text: x, step });
      continue;
    }
    const s = stepOf(x);
    if (!(x.cont || x.close)) out.push({ text: '[', step: s, bracket: true });
    segments(inner(x), s, out);
    if (!(x.cont || x.open)) out.push({ text: ']', step: s, bracket: true });
  }
  return out;
}

/**
 * The clause as it read at step `k` (an index into `order`), from the sources only:
 *   same    — words that read the same then as in 2024 (brackets dropped: a reconstruction, not a quotation)
 *   new     — words put there at step k itself
 *   earlier — words in force at step k that a later step replaced, quoted by its footnote ("for 'sub-clauses (d), (e)
 *             and (f)'"): the law as it then read, not a deletion
 *   removed — at the step that replaced them, those same quoted words, shown struck beside the new ones
 *   gap     — words that existed but are not in the sources (an omitted clause; words substituted without a quote)
 *   omitted — the edition's mark for words omitted at or before step k
 * At the last step everything reads as in 2024, with each amended piece tagged by its step (kind "marked").
 */
export function asAt(pieces, k, order) {
  const last = k === order.length - 1;
  const out = [];
  const idx = (id) => order.indexOf(id);
  const walk = (x, mark) => {
    if (typeof x === 'string') {
      out.push({ kind: mark ?? 'same', text: x });
      return;
    }
    const id = stepOf(x);
    const s = idx(id);
    if (x.omit) {
      out.push(s <= k ? { kind: 'omitted', text: x.t, step: id } : { kind: 'gap', step: id, what: 'omitted' });
      return;
    }
    if (s <= k) {
      const m = last ? { tag: id } : s === k ? 'new' : mark;
      if (s === k && !last && x.was) out.push({ kind: 'removed', text: x.was, step: id });
      for (const y of inner(x)) {
        if (typeof y === 'string') out.push(typeof m === 'object' ? { kind: 'marked', text: y, step: m.tag } : { kind: m ?? 'same', text: y, step: m === 'new' ? id : undefined });
        else walk(y, typeof m === 'object' ? undefined : m);
      }
      return;
    }
    if (x.ins) return; // not yet inserted: absent
    if (x.was) out.push({ kind: 'earlier', text: x.was, step: id });
    else if (!(x.cont || x.close)) out.push({ kind: 'gap', step: id, what: 'substituted' });
  };
  for (const x of pieces) walk(x);
  // A reconstruction drops inserted words; tidy the space they leave before punctuation.
  for (let i = 0; i < out.length - 1; i++) {
    if (out[i].text && /^[;,.]/.test(out[i + 1].text ?? '') && /\s$/.test(out[i].text)) out[i] = { ...out[i], text: out[i].text.replace(/\s+$/, '') };
  }
  return out;
}

/**
 * Mark exact words inside segments: `marks` is a list of { words, kind, id }. Every occurrence is marked; segment
 * boundaries are preserved, so the edition's brackets keep their own styling inside a marked phrase.
 */
export function overlay(segs, marks) {
  if (!marks.length) return segs.map((s) => ({ ...s, marks: [] }));
  const full = segs.map((s) => s.text ?? '').join('');
  const ranges = [];
  for (const m of marks) {
    if (!m.words) continue;
    let from = 0;
    for (;;) {
      const i = full.indexOf(m.words, from);
      if (i < 0) break;
      ranges.push({ a: i, b: i + m.words.length, m });
      from = i + m.words.length;
    }
  }
  if (!ranges.length) return segs.map((s) => ({ ...s, marks: [] }));
  const cuts = new Set([0, full.length]);
  for (const r of ranges) cuts.add(r.a).add(r.b);
  const out = [];
  let pos = 0;
  for (const s of segs) {
    const t = s.text ?? '';
    const end = pos + t.length;
    const inside = [...cuts].filter((c) => c > pos && c < end).sort((x, y) => x - y);
    let start = pos;
    for (const c of [...inside, end]) {
      if (c > start || (t.length === 0 && c === end)) {
        const piece = t.slice(start - pos, c - pos);
        const ms = ranges.filter((r) => r.a <= start && r.b >= c && c > start).map((r) => r.m);
        out.push({ ...s, text: piece, marks: ms });
      }
      start = c;
    }
    pos = end;
  }
  return out;
}

/** For tests and checks: compare texts ignoring whitespace only. */
export const squash = (s) => s.replace(/\s+/g, '');
