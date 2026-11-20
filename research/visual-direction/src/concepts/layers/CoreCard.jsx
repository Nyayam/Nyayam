// Inspection: the core sample's reading card. The space shows where a provision sits in time and hierarchy; this card
// is the editorial reading of the same core, oldest stratum at the bottom like the core itself. All text is verbatim;
// the "changes" view is an automatic word comparison, labelled as such.
// P-3 study: with pendingStyle "held", the text in force on the date is read first and a text that is not yet in force
// is folded away under a label that says so; "strata" keeps the core's order, newest on top.
import { memo, useState } from 'react';
import { SOURCES } from '../../data/sources.js';
import { AHEAD_NOTE, D, INSTRUMENTS, TODAY, compare, fmt, isAhead, stateAt, valueAt, versionAt } from './strata.js';

const STATE = {
  'in-force': 'In force',
  superseded: 'Replaced',
  pending: 'Made, not yet in force',
  future: 'Not yet made',
};
const HOW = { made: 'As made', substituted: 'Substituted by', inserted: 'Inserted by', prescribed: 'Prescribed by' };
// After today, a change the sources schedule has not happened yet: the chip says so.
const scheduled = (s, ver, t) => isAhead(t) && ((s === 'in-force' && ver.from > TODAY) || (s === 'superseded' && ver.to > TODAY));

function Mark({ text, query }) {
  if (!query) return text;
  const i = text.toLowerCase().indexOf(query.toLowerCase());
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark className="mark text-ink">{text.slice(i, i + query.length)}</mark>
      {text.slice(i + query.length)}
    </>
  );
}

function Changes({ before, after }) {
  const parts = compare(before, after);
  const punct = (s) => /^[\s\p{P}]+$/u.test(s);
  return (
    <p className="law text-[0.9375rem] leading-relaxed">
      {parts.map((p, i) =>
        p.op === 'same' ? (
          <span key={i}>{p.text} </span>
        ) : p.op === 'ins' ? (
          <ins key={i} className={`no-underline ${punct(p.text) ? 'text-ink-2' : 'mark text-ink'}`}>
            {p.text}{' '}
          </ins>
        ) : (
          <del key={i} className={`decoration-2 ${punct(p.text) ? 'text-ink-2/70' : 'text-[#9b2c20]'}`}>
            {p.text}{' '}
          </del>
        ),
      )}
    </p>
  );
}

function Stratum({ ver, prev, t, query, column, dashed = false }) {
  const inst = INSTRUMENTS[ver.inst];
  const s = stateAt(ver, t);
  const sched = scheduled(s, ver, t);
  const [view, setView] = useState(prev ? 'changes' : 'printed');
  return (
    <li className={`relative border-s-[6px] ps-4 ${dashed ? 'border-dashed' : ''}`} style={{ borderColor: inst.color }}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-sm font-semibold">
          {fmt(ver.from)} {ver.to === Infinity ? '→' : `– ${fmt(ver.to - 86400000)}`}
        </p>
        <span className={`rounded-full px-2 py-0.5 text-[0.75rem] font-semibold ${sched ? 'text-ink shadow-[inset_0_0_0_1.5px_currentColor]' : s === 'in-force' ? 'bg-ink text-paper' : s === 'pending' ? 'bg-[#fff1d6] text-[#6b3d00]' : 'bg-table text-ink-2'}`}>
          {STATE[s]}
          {sched ? ' (scheduled)' : ''}
        </span>
      </div>
      <p className="text-sm text-ink-2">
        {HOW[ver.how]}
        {ver.how === 'made' ? ' in the ' : ' '}
        {inst.short}
        {inst.gsr ? `, ${inst.gsr}` : ''}
        {inst.from && inst.made !== inst.from ? ` (made ${fmt(Date.parse(inst.made))})` : ''}
      </p>
      {prev && (
        <div className="mt-2 flex gap-1 text-[0.8125rem]" role="group" aria-label={`How to show the ${ver.from > 0 ? fmt(ver.from) : ''} text`}>
          {[
            ['changes', 'What changed'],
            ['printed', 'As printed'],
          ].map(([k, l]) => (
            <button key={k} type="button" aria-pressed={view === k} onClick={() => setView(k)} className={`min-h-8 rounded-full px-2.5 font-semibold transition-colors duration-150 ${view === k ? 'bg-ink text-paper' : 'bg-table hover:bg-rule'}`}>
              {l}
            </button>
          ))}
        </div>
      )}
      <div className="mt-2">
        {prev && view === 'changes' ? (
          <>
            <Changes before={prev.text} after={ver.text} />
            <p className="mt-1 text-[0.75rem] text-ink-2">Automatic word comparison with the earlier text: added words marked, removed words struck through. Not a legal reading.</p>
          </>
        ) : (
          <p className="law text-[0.9375rem] leading-relaxed">
            <Mark text={ver.text} query={query} />
          </p>
        )}
      </div>
      {column.corrigendum && ver.how === 'made' && (
        <p className="mt-2 rounded-lg bg-table px-3 py-2 text-[0.8125rem] text-pretty">
          <span className="font-semibold">Corrected on {fmt(column.corrigendum.at)}</span> by {INSTRUMENTS.corr.gsr}: the English text printed Hindi
          clause letters here; the corrigendum reads {column.corrigendum.letters}.
        </p>
      )}
    </li>
  );
}

function Insertion({ column, t, query }) {
  const ins = column.insertion;
  return (
    <li className="border-s-[6px] border-dashed ps-4" style={{ borderColor: INSTRUMENTS[ins.inst].color }}>
      <p className="text-sm font-semibold">
        {fmt(ins.from)} → · clause inserted · {STATE[stateAt(ins, t)]}
      </p>
      <p className="text-sm text-ink-2">
        {INSTRUMENTS[ins.inst].gsr}: “{ins.instruction}”
      </p>
      <p className="law mt-2 text-[0.9375rem] leading-relaxed">
        <Mark text={ins.text} query={query} />
      </p>
    </li>
  );
}

/** "Held": texts not in force on the date, folded under a label that says so and when they begin. */
function Waiting({ column, versions, insertion, t, query }) {
  const items = [...versions, ...(insertion ? [column.insertion] : [])];
  const from = Math.min(...items.map((x) => x.from));
  const inst = INSTRUMENTS[items[0].inst];
  const made = t >= D(inst.made);
  const one = items.length === 1;
  return (
    <li className="border-s-[6px] border-dashed ps-4" style={{ borderColor: inst.color }}>
      <details>
        <summary className="min-h-10 cursor-pointer content-center text-sm font-semibold text-pretty">
          Not in force on {fmt(t)}: {one ? 'the text that takes' : `${items.length} texts that take`} effect on {fmt(from)}
        </summary>
        <p className="text-sm text-ink-2 text-pretty">
          {made
            ? `Made on ${fmt(D(inst.made))} by ${inst.gsr} (${inst.short}).`
            : `${inst.gsr} (${inst.short}) is dated ${fmt(D(inst.made))}: on ${fmt(t)} it had not been made.`}{' '}
          {one ? 'It is' : 'They are'} not the law on this date.
        </p>
        <ol className="mt-3 space-y-5">
          {insertion && <Insertion column={column} t={t} query={query} />}
          {versions.map((ver) => (
            <Stratum key={ver.key} ver={ver} prev={column.versions[ver.k - 1]} t={t} query={query} column={column} dashed />
          ))}
        </ol>
      </details>
    </li>
  );
}

function CoreCard({ topic, column, t, query, onClose, headingRef, pendingStyle = 'held' }) {
  const group = topic.groups.find((g) => g.id === column.group);
  const now = versionAt(column, t);
  const versions = [...column.versions].reverse(); // newest on top, as in the core
  const instruments = new Set(column.versions.map((x) => x.inst));
  if (column.insertion) instruments.add(column.insertion.inst);
  if (column.corrigendum) instruments.add('corr');
  if (column.act) instruments.add('act');

  let status;
  if (column.act) {
    const v = valueAt(column, t);
    status =
      v.applies === 'rules'
        ? `On ${fmt(t)}: ${column.ruleCite} applies — the value ${v.text}. The Act’s figure (${v.displaced}) is still printed in ${column.actCite}, displaced.`
        : v.applies === 'act'
          ? `On ${fmt(t)}: the Act’s own figure applies — the value ${v.text} (${column.actCite}).`
          : v.applies === 'dormant'
            ? `On ${fmt(t)}: ${column.actCite} is enacted but not yet in force.`
            : `On ${fmt(t)}: the Act has not been enacted.`;
  } else if (now) {
    const next = column.versions.find((x) => x.from > t);
    status = `On ${fmt(t)}: in force${now.how === 'made' ? ' as made in 2020' : ` as ${now.how} on ${fmt(now.from)}`}.`;
    if (next) status += ` ${HOW[next.how]} ${INSTRUMENTS[next.inst].gsr} from ${fmt(next.from)}${t >= Date.parse(INSTRUMENTS[next.inst].made) ? ' — already made.' : '.'}`;
  } else {
    const first = column.versions[0];
    status = `On ${fmt(t)}: not in force. ${first.how === 'inserted' ? `Inserted from ${fmt(first.from)} by ${INSTRUMENTS[first.inst].gsr}.` : `In force from ${fmt(first.from)}.`}`;
  }
  if (isAhead(t)) status += ` ${AHEAD_NOTE}`;
  const held = pendingStyle === 'held';
  const waiting = held ? versions.filter((x) => x.from > t) : [];
  const insertionWaiting = held && column.insertion && column.insertion.from > t;
  const reached = held ? versions.filter((x) => x.from <= t) : versions;

  return (
    <article aria-labelledby="core-title" className="flex h-full flex-col">
      <header className="border-b border-rule pb-4">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm font-semibold text-ink-2">
            {group.label}
            {group.heading ? ` · ${group.heading.replace(/\.$/, '')}` : ''}
          </p>
          <button type="button" onClick={onClose} className="-me-2 -mt-2 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-ink-2 transition-colors duration-150 hover:bg-table hover:text-ink" aria-label="Close this provision and return the core">
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 3l10 10M13 3L3 13" /></svg>
          </button>
        </div>
        <h2 id="core-title" ref={headingRef} tabIndex={-1} className="display mt-1 text-[2.4rem] leading-none outline-none">
          {column.act ? column.label : column.cite}
        </h2>
        {!column.act && <p className="mt-1 text-lg leading-snug">{column.label}</p>}
        <p className="mt-3 rounded-xl bg-night px-3.5 py-2.5 text-[0.9375rem] leading-snug text-[#e8eaee] text-pretty" aria-live="polite">
          {status}
        </p>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto py-4 pe-1">
        {column.act ? (
          <ol className="space-y-5">
            {column.versions.map((ver) => (
              <Stratum key={ver.key} ver={ver} t={t} query={query} column={column} />
            ))}
            <li className="border-s-[6px] ps-4" style={{ borderColor: INSTRUMENTS.act.color }}>
              <p className="text-sm font-semibold">Behind it: {column.actCite}</p>
              <p className="text-sm text-ink-2">Enacted 9 August 2019; in force from 20 July 2020 (S.O. 2351(E)).</p>
              <p className="law mt-2 text-[0.9375rem] leading-relaxed">
                <Mark text={column.act.text} query={query} />
              </p>
              <p className="mt-2 rounded-lg bg-table px-3 py-2 text-[0.8125rem] text-pretty">
                The Rule says it is made “{column.under}” — so it stands in front of the Act’s figure from 30 December 2021. Whether
                these Rules were later amended is not yet checked (V-03).
              </p>
            </li>
          </ol>
        ) : (
          <ol className="space-y-6">
            {column.insertion && !insertionWaiting && <Insertion column={column} t={t} query={query} />}
            {held && !now && <li className="text-sm font-semibold">Nothing in this provision is in force on {fmt(t)}.</li>}
            {reached.slice(0, held && now ? 1 : 0).map((ver) => (
              <Stratum key={ver.key} ver={ver} prev={column.versions[ver.k - 1]} t={t} query={query} column={column} />
            ))}
            {(waiting.length > 0 || insertionWaiting) && <Waiting column={column} versions={waiting} insertion={insertionWaiting} t={t} query={query} />}
            {reached.slice(held && now ? 1 : 0).map((ver) => (
              <Stratum key={ver.key} ver={ver} prev={column.versions[ver.k - 1]} t={t} query={query} column={column} />
            ))}
          </ol>
        )}

        {topic.parent && (
          <details className="mt-6 rounded-xl bg-table px-4 py-3">
            <summary className="min-h-10 cursor-pointer content-center font-semibold">What these Rules stand on</summary>
            <div className="mt-2 space-y-3 text-[0.875rem]">
              {topic.parent.texts.map((x) => (
                <div key={x.cite}>
                  <p className="font-semibold">{x.cite}</p>
                  <p className="law leading-relaxed">{x.text}</p>
                </div>
              ))}
              <p className="text-pretty">{topic.parent.gap}</p>
              {topic.parent.commencement.map((x, i) => (
                <p key={i} className="law text-ink-2">
                  {x.text}
                </p>
              ))}
              <p className="font-semibold">How each instrument cites its power</p>
              {topic.parent.preambles.map((x) => (
                <p key={x.inst} className="law text-ink-2">
                  {x.text}
                </p>
              ))}
            </div>
          </details>
        )}

        <div className="mt-6 border-t border-rule pt-4">
          <p className="text-sm font-semibold">Sources</p>
          <ul className="mt-1 space-y-1.5 text-[0.8125rem] text-ink-2">
            {[...instruments].map((id) => {
              const inst = INSTRUMENTS[id];
              const src = SOURCES[inst.source];
              return (
                <li key={id} className="flex gap-2">
                  <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: inst.color }} />
                  <span>
                    <span className="font-semibold text-ink">{inst.short}</span> — {inst.detail}. {inst.source}
                    {src ? `: ${src.status}` : ': registered; verification pending.'}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </article>
  );
}

export default memo(CoreCard);
