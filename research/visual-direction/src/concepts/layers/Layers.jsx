import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { Draggable } from 'gsap/Draggable';
import { ACT_LIMITS, COMMENCEMENT, R4_5, RULE_LIMITS, SOURCES } from '../../data/sources.js';
import { useReducedMotion } from '../../lab/motion.js';

gsap.registerPlugin(Draggable);

const D = (s) => new Date(`${s}T00:00:00Z`).getTime();
const DAY = 86400000;
const START = D('2019-08-01');
const END = D('2027-06-30');
const TODAY = D('2026-10-05');
const fmt = (t) => new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(t);

const C = { act: '#15171c', so: '#4b5260', rules: '#1d5fc4', e2020: '#0a7a4c', e2026: '#a35b00' };

// Each topic is a stack of instruments, bottom first. `made` and `from` are the dates in their own text.
const TOPICS = {
  limits: {
    title: 'Which Commission, by value',
    question: 'Up to what value can a District Commission hear a complaint?',
    keys: [
      ['2019-08-09', 'Act enacted'],
      ['2020-07-20', 'Act in force'],
      ['2021-12-30', '2021 Rules'],
      ['2026-10-05', 'Today'],
    ],
    sheets: [
      {
        id: 'act',
        color: C.act,
        source: 'SRC-CPA-2019-GAZ',
        title: 'The Consumer Protection Act, 2019',
        made: '2019-08-09',
        from: '2020-07-20',
        lines: [
          { cite: ACT_LIMITS.district.cite, text: ACT_LIMITS.district.text },
          { cite: 'proviso', text: ACT_LIMITS.district.proviso },
          { cite: ACT_LIMITS.state.cite, text: ACT_LIMITS.state.text },
          { cite: ACT_LIMITS.national.cite, text: ACT_LIMITS.national.text },
        ],
      },
      {
        id: 'so',
        color: C.so,
        source: 'SRC-CPA-2019-COMM',
        title: 'Commencement notification',
        made: '2020-07-15',
        from: '2020-07-20',
        lines: [{ cite: COMMENCEMENT.cite, text: COMMENCEMENT.text }, { cite: 'note', text: COMMENCEMENT.note }],
      },
      {
        id: 'rules',
        color: C.rules,
        source: 'SRC-CP-JURIS-2021',
        title: 'Jurisdiction Rules, 2021',
        made: '2021-12-30',
        from: '2021-12-30',
        lines: [RULE_LIMITS.district, RULE_LIMITS.state, RULE_LIMITS.national].map((r) => ({ cite: r.cite, text: r.text })),
      },
    ],
    read(t) {
      if (t < D('2020-07-20'))
        return {
          status: 'Not yet in force',
          rows: [
            {
              text: `Sections 34, 47 and 58 were enacted on 9 August 2019 but were not in force on this date. S.O. 2351(E) brought them into force on 20 July 2020. What applied before is outside this research set.`,
              from: 'so',
            },
          ],
        };
      if (t < D('2021-12-30'))
        return {
          status: 'The Act’s own figures',
          rows: [
            { label: 'District Commission', text: 'does not exceed one crore rupees', cite: ACT_LIMITS.district.cite, from: 'act' },
            { label: 'State Commission', text: 'exceeds rupees one crore, but does not exceed rupees ten crore', cite: ACT_LIMITS.state.cite, from: 'act' },
            { label: 'National Commission', text: 'exceeds rupees ten crore', cite: ACT_LIMITS.national.cite, from: 'act' },
          ],
        };
      return {
        status: 'Figures prescribed by the 2021 Rules, under the Act’s proviso',
        rows: [
          { label: 'District Commission', text: 'does not exceed fifty lakh rupees', cite: RULE_LIMITS.district.cite, from: 'rules' },
          { label: 'State Commission', text: 'exceeds fifty lakh but does not exceed two crore rupees', cite: RULE_LIMITS.state.cite, from: 'rules' },
          { label: 'National Commission', text: 'exceeds two crore rupees', cite: RULE_LIMITS.national.cite, from: 'rules' },
        ],
        note: 'The Act still prints one crore and ten crore. Its proviso lets the Central Government prescribe “such other value”; the 2021 Rules did. Whether those Rules were later amended is not yet checked (V-03).',
      };
    },
  },
  platform: {
    title: 'An online platform’s duty',
    question: 'What must a platform’s grievance officer do with my complaint?',
    keys: [
      ['2020-07-23', '2020 Rules'],
      ['2026-09-09', '2026 amendment made'],
      ['2026-10-05', 'Today'],
      ['2027-01-01', 'Amendment in force'],
    ],
    sheets: [
      { id: 'e2020', color: C.e2020, source: 'SRC-CP-ECOM-2020', title: 'E-Commerce Rules, 2020', made: '2020-07-23', from: '2020-07-23', lines: [{ cite: R4_5.v2020.cite, text: R4_5.v2020.text }] },
      { id: 'e2026', color: C.e2026, source: 'SRC-CP-ECOM-AMD-2026', title: 'E-Commerce (Amendment) Rules, 2026', made: '2026-09-09', from: '2027-01-01', lines: [{ cite: 'r. 4(5), substituted', text: R4_5.v2027.text }] },
    ],
    read(t) {
      if (t < D('2020-07-23')) return { status: 'Not yet made', rows: [{ text: 'The E-Commerce Rules were published, and came into force, on 23 July 2020.', from: 'e2020' }] };
      if (t < D('2027-01-01'))
        return {
          status: t >= D('2026-09-09') ? 'The 2020 text applies; a new text is already made' : 'The 2020 text applies',
          rows: [{ text: R4_5.v2020.text, cite: R4_5.v2020.cite, from: 'e2020' }],
          note: t >= D('2026-09-09') ? 'The 2026 Amendment Rules were made on 9 September 2026 and substitute this sub-rule from 1 January 2027. How Nyayam should show future-dated law is an open decision (P-3).' : undefined,
        };
      const [before, after] = R4_5.v2027.text.split(R4_5.v2027.added);
      return {
        status: 'The substituted text applies',
        rows: [{ text: before, added: R4_5.v2027.added, after, cite: R4_5.v2027.cite, from: 'e2026' }],
        note: 'The new words are marked: the officer must now also give you a copy of the complaint as recorded.',
      };
    },
  },
};

function sheetState(s, t) {
  if (t < D(s.made)) return 'unmade';
  if (t < D(s.from)) return 'made';
  return 'force';
}

function Sheet({ s, t, replaced }) {
  // `replaced`: a short note when later text displaces this sheet's words on the chosen date.
  const st = sheetState(s, t);
  return (
    <div
      className={`rounded-2xl bg-paper p-4 shadow-[0_1px_2px_rgb(0_0_0/0.1),0_24px_50px_-20px_rgb(21_23_28/0.35)] transition-opacity duration-300 sm:p-5 ${st === 'force' ? '' : 'opacity-45'}`}
      style={{ borderTop: `6px solid ${s.color}`, outline: st === 'force' ? undefined : `2px dashed ${s.color}`, outlineOffset: '-2px' }}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="font-semibold" style={{ color: s.color }}>
          {s.title}
        </p>
        <p className="text-xs text-ink-2">
          {st === 'unmade' ? `Not yet made (${fmt(D(s.made))})` : st === 'made' ? `Made, in force from ${fmt(D(s.from))}` : `In force from ${fmt(D(s.from))}`}
        </p>
      </div>
      <div className="law mt-2 space-y-1.5 text-[0.8125rem] leading-snug sm:text-[0.875rem]">
        {s.lines.map((l) => (
          <p key={l.cite + l.text.slice(0, 12)} className={replaced && l.cite !== 'proviso' ? 'text-ink-2 line-through decoration-2' : ''}>
            {l.text}
          </p>
        ))}
      </div>
      {replaced && <p className="mt-2 text-xs font-semibold text-ink">{replaced}</p>}
    </div>
  );
}

function Composite({ topic, reading, t }) {
  return (
    <div className="rounded-2xl bg-paper p-5 shadow-[0_0_0_3px_var(--color-ink),0_30px_60px_-24px_rgb(21_23_28/0.45)] sm:p-6">
      <p className="text-sm font-semibold text-ink-2">What you read on {fmt(t)}</p>
      <p className="display mt-1 text-2xl leading-tight">{reading.status}</p>
      <ul className="mt-3 space-y-2">
        {reading.rows.map((r, i) => {
          const sheet = topic.sheets.find((s) => s.id === r.from);
          return (
            <li key={i} className="border-s-4 ps-3" style={{ borderColor: sheet.color }}>
              {r.label && <p className="text-sm font-semibold">{r.label}</p>}
              <p className="law text-[0.9375rem] leading-snug">
                {r.text}
                {r.added && <mark className="mark px-0.5 text-ink">{r.added}</mark>}
                {r.after}
              </p>
              <p className="text-xs text-ink-2">{r.cite ?? sheet.title}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function Layers() {
  const reduced = useReducedMotion();
  const id = useId();
  const [topicId, setTopicId] = useState('limits');
  const topic = TOPICS[topicId];
  const [t, setT] = useState(TODAY);
  const [exploded, setExploded] = useState(true);
  const stage = useRef(null);
  const table = useRef(null);
  const proxy = useRef(null);
  const turn = useRef(-26);
  const reading = useMemo(() => topic.read(t), [topic, t]);
  const replacedAct = topicId === 'limits' && t >= D('2021-12-30');
  const replacedNote = (sid) =>
    sid === 'act' && replacedAct
      ? 'Figures replaced by the value prescribed under the proviso'
      : sid === 'e2020' && t >= D('2027-01-01')
        ? 'Sub-rule (5) substituted from 1 January 2027'
        : null;

  // Explode or flatten the stack: the table tilts, sheets separate in depth, the reading sits on top.
  useLayoutEffect(() => {
    if (!table.current) return;
    const sheets = table.current.querySelectorAll('[data-sheet]');
    const dur = reduced ? 0 : 0.9;
    const narrow = (stage.current?.clientWidth ?? 800) < 560;
    const scale = exploded ? (narrow ? 0.56 : 0.74) : narrow ? 0.92 : 1;
    const rotZ = narrow ? Math.max(-20, Math.min(0, turn.current + 10)) : turn.current;
    gsap.to(table.current, { rotationX: exploded ? (narrow ? 50 : 52) : 0, rotationZ: exploded ? rotZ : 0, scale, y: exploded ? (narrow ? 110 : 130) : 0, duration: dur, ease: 'power3.inOut' });
    const zStep = narrow ? 70 : 120;
    const yStep = narrow ? -40 : -70;
    sheets.forEach((el, i) => {
      const top = el.dataset.sheet === 'composite';
      const level = top ? sheets.length : i;
      gsap.to(el, { z: exploded ? level * zStep : top ? 2 : 0, y: exploded ? level * yStep : 0, opacity: exploded || top ? 1 : 0, duration: dur, ease: 'power3.inOut' });
    });
  }, [exploded, reduced, topicId]);

  // Drag across the light table to turn the exploded stack.
  useEffect(() => {
    if (!proxy.current || !stage.current) return undefined;
    const [d] = Draggable.create(proxy.current, {
      trigger: stage.current,
      type: 'x',
      onDrag() {
        if (!exploded) return;
        turn.current = Math.max(-80, Math.min(20, -26 + this.x * 0.25));
        gsap.set(table.current, { rotationZ: turn.current });
      },
    });
    return () => d.kill();
  }, [exploded]);

  const toDay = (v) => START + Number(v) * DAY;
  const fromDay = (time) => Math.round((time - START) / DAY);

  return (
    <div className="border-y border-rule bg-table/60">
      <div className="mx-auto max-w-[96rem] px-4 py-8 sm:px-6 lg:py-12">
        <div className="flex flex-wrap items-end gap-x-10 gap-y-4">
          <fieldset>
            <legend className="text-sm font-semibold">Topic</legend>
            <div className="mt-2 flex flex-wrap gap-1 rounded-xl bg-paper p-1 shadow-[inset_0_0_0_1px_var(--color-rule)]">
              {Object.entries(TOPICS).map(([key, tp]) => (
                <label key={key} className={`relative flex min-h-11 cursor-pointer items-center rounded-lg px-4 font-semibold has-focus-visible:outline-3 has-focus-visible:outline-focus ${topicId === key ? 'bg-ink text-paper' : 'hover:bg-table'}`}>
                  <input type="radio" className="sr-only" name={`${id}-topic`} checked={topicId === key} onChange={() => setTopicId(key)} />
                  {tp.title}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-full bg-paper px-4 shadow-[inset_0_0_0_1.5px_var(--color-line)]">
            <input type="checkbox" className="size-4 accent-ink" checked={exploded} onChange={(e) => setExploded(e.target.checked)} />
            <span className="font-semibold">Separate the layers</span>
          </label>
        </div>

        <p className="mt-6 text-2xl leading-snug text-balance">{topic.question}</p>
        <div className="mt-4">
          <label htmlFor={`${id}-date`} className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-sm font-semibold">Move the date</span>
            <span className="display text-4xl tabular">{fmt(t)}</span>
          </label>
          <input
            id={`${id}-date`}
            type="range"
            min="0"
            max={fromDay(END)}
            value={fromDay(t)}
            onChange={(e) => setT(toDay(e.target.value))}
            aria-valuetext={fmt(t)}
            className="mt-2 h-11 w-full accent-ink"
          />
          <div className="mt-1 flex flex-wrap gap-2">
            {topic.keys.map(([d, label]) => (
              <button key={d} type="button" onClick={() => setT(D(d))} className={`min-h-10 rounded-full px-3 text-sm font-semibold ${t === D(d) ? 'bg-ink text-paper' : 'bg-paper shadow-[inset_0_0_0_1.5px_var(--color-line)] hover:bg-table'}`}>
                {label} <span className="font-normal opacity-80">({fmt(D(d))})</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          {/* The light table */}
          <div ref={stage} className="stage-3d relative h-[34rem] touch-pan-y overflow-hidden rounded-[1.75rem] bg-[#e2e5ea] sm:h-[40rem]" aria-hidden="true">
            <div ref={proxy} className="hidden" />
            <div className="absolute inset-0 bg-[linear-gradient(var(--color-rule)_1px,transparent_1px),linear-gradient(90deg,var(--color-rule)_1px,transparent_1px)] bg-[size:32px_32px] opacity-50" />
            <div ref={table} className="preserve-3d absolute top-1/2 left-1/2 w-[min(26rem,78%)] -translate-x-1/2 -translate-y-1/2">
              {topic.sheets.map((s) => (
                <div key={`${topicId}-${s.id}`} data-sheet={s.id} className="absolute inset-x-0 top-1/2 -translate-y-1/2">
                  <Sheet s={s} t={t} replaced={replacedNote(s.id)} />
                </div>
              ))}
              <div key={`${topicId}-composite`} data-sheet="composite" className="absolute inset-x-0 top-1/2 -translate-y-1/2">
                <Composite topic={topic} reading={reading} t={t} />
              </div>
            </div>
            <p className="absolute start-3 end-3 bottom-3 rounded-lg bg-[#e2e5ea]/90 px-2 py-1 text-sm text-ink-2 sm:end-auto">{exploded ? 'Drag sideways to turn the stack. Top: what you read. Below: where it comes from.' : 'Flattened: only what you read.'}</p>
          </div>

          {/* Read as text: the accessible equivalent */}
          <section aria-labelledby={`${id}-text`} className="min-w-0 space-y-4">
            <h2 id={`${id}-text`} className="sr-only">
              The text in force on {fmt(t)}, and where it comes from
            </h2>
            <Composite topic={topic} reading={reading} t={t} />
            {reading.note && <p className="rounded-xl bg-[#fff4d6] px-4 py-3 text-[0.9375rem] text-[#5b3b00] text-pretty">{reading.note}</p>}
            <div className="rounded-2xl bg-paper p-5">
              <h3 className="font-semibold">The instruments in this stack</h3>
              <table className="mt-2 w-full text-sm">
                <thead>
                  <tr className="text-start text-ink-2">
                    <th className="py-1 pe-3 text-start font-semibold">Instrument</th>
                    <th className="py-1 pe-3 text-start font-semibold">In force from</th>
                    <th className="py-1 text-start font-semibold">On this date</th>
                  </tr>
                </thead>
                <tbody>
                  {topic.sheets.map((s) => {
                    const st = sheetState(s, t);
                    return (
                      <tr key={s.id} className="border-t border-rule align-top">
                        <td className="py-2 pe-3">
                          <span className="me-2 inline-block size-2.5 rounded-full" style={{ background: s.color }} />
                          {s.title}
                          <span className="block text-xs text-ink-2">{SOURCES[s.source].detail}</span>
                        </td>
                        <td className="py-2 pe-3 sm:whitespace-nowrap">{fmt(D(s.from))}</td>
                        <td className="py-2">{st === 'force' ? (replacedNote(s.id) ? `In force; ${replacedNote(s.id).toLowerCase()}` : 'In force') : st === 'made' ? 'Made, not yet in force' : 'Not yet made'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="mt-3 text-xs text-ink-2 text-pretty">All registered sources, verification pending. Later amendments to the Act are not yet checked (V-09).</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
