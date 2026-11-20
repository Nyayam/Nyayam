// The reading desk: the Article's exact words in the centre, structure in the gutter, Nyayam's explanation in the
// margin — one row per clause, so every note sits beside the words it explains (CSS grid; nothing is measured).
// On phones the margin note sits under its clause. The law's words never move and are never replaced.
import { memo } from 'react';
import { asAt, overlay, segments } from './data/text.js';
import { Draft, FAMILIES, familyKey } from './ui.jsx';

const STEP_LABEL = (rec, id) => rec?.history.steps.find((s) => s.id === id)?.label ?? id;

/** Words of one clause, verbatim, with the edition's brackets drawn quietly and exact phrases marked. */
function LawWords({ clause, marks }) {
  const segs = overlay(segments(clause.p), marks);
  return segs.map((s, i) => {
    const cls = [];
    if (s.bracket) cls.push('ed-bracket');
    for (const m of s.marks) cls.push(`m-${m.kind}`);
    return cls.length ? (
      <span key={i} className={cls.join(' ')}>
        {s.text}
      </span>
    ) : (
      s.text
    );
  });
}

/** Words of one clause as they read at an earlier step — only what the sources give. */
function TimeWords({ clause, k, order, rec }) {
  const segs = asAt(clause.p, k, order);
  return segs.map((s, i) => {
    if (s.kind === 'new')
      return (
        <ins key={i} className="t-new">
          <span className="sr-only">(new in {STEP_LABEL(rec, s.step)}) </span>
          {s.text}
        </ins>
      );
    if (s.kind === 'earlier')
      return (
        <span key={i} className="t-earlier">
          {s.text}
          <span className="sr-only"> (the wording then; replaced in {STEP_LABEL(rec, s.step)})</span>
        </span>
      );
    if (s.kind === 'removed')
      return (
        <del key={i} className="t-removed">
          <span className="sr-only">(replaced: </span>
          {s.text}
          <span className="sr-only">)</span>{' '}
        </del>
      );
    if (s.kind === 'gap')
      return (
        <span key={i} className="t-gap">
          {s.what === 'omitted' ? 'A sub-clause stood here; the edition does not print its words' : 'Earlier words not in the registered sources'}
        </span>
      );
    if (s.kind === 'marked')
      return (
        <span key={i} className="t-marked" title={`Changed in ${STEP_LABEL(rec, s.step)}`}>
          {s.text}
        </span>
      );
    if (s.kind === 'omitted')
      return (
        <span key={i} className="t-omitted">
          {s.text}
        </span>
      );
    return <span key={i}>{s.text}</span>;
  });
}

function Desk({ clauses, rec, lens, focus, marksFor, gutterFor, marginFor, step }) {
  const order = rec?.history.steps.map((s) => s.id) ?? [];
  const k = step ?? order.length - 1;
  return (
    <ol className="desk" aria-label="The text, clause by clause">
      {clauses.map((c) => {
        // Over time: a clause that did not exist yet at this step is not shown (its gap is noted where it begins).
        if (lens === 'time' && rec && asAt(c.p, k, order).length === 0) return null;
        const focused = focus.clauses.includes(c.id);
        const margin = marginFor(c);
        return (
          <li key={c.id} id={`clause-${c.id}`} className={`desk-row role-${c.role}`} data-focus={focused ? '' : undefined}>
            <div className="desk-gutter">{gutterFor(c)}</div>
            <p className={`desk-law law ${c.role === 'heading' || c.role === 'heading-auto' ? 'desk-heading' : ''}`}>
              {lens === 'time' && rec ? <TimeWords clause={c} k={k} order={order} rec={rec} /> : <LawWords clause={c} marks={marksFor(c)} />}
            </p>
            <div className="desk-margin">{margin}</div>
          </li>
        );
      })}
    </ol>
  );
}
export default memo(Desk);

/** A margin note in Nyayam's voice: always labelled. */
export function Note({ children, label = true, tone = 'explain' }) {
  return (
    <div className={`note note-${tone}`}>
      {label && <Draft />}
      <div className="note-body">{children}</div>
    </div>
  );
}

/** A margin note that quotes the law (a definition, another Article): the law's voice, with its locator. */
export function Quote({ locator, children, family }) {
  const f = family ? FAMILIES[familyKey(family)] : null;
  return (
    <figure className="quote" style={f ? { '--rel': f.color } : undefined}>
      <blockquote className="law">{children}</blockquote>
      <figcaption>{locator}</figcaption>
    </figure>
  );
}
