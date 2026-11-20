import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { S2_7, SOURCES } from '../../data/sources.js';
import { useReducedMotion } from '../../lab/motion.js';

const SEG = Object.fromEntries(S2_7.segments.map((s) => [s.id, s]));

const ROLE = {
  rule: { color: 'text-ink', bar: 'border-ink', name: 'Who counts' },
  include: { color: 'text-include', bar: 'border-include', name: 'Also counts' },
  exclude: { color: 'text-exclude', bar: 'border-exclude', name: 'Does not count' },
  except: { color: 'text-except', bar: 'border-except', name: 'Exception' },
  clarify: { color: 'text-clarify', bar: 'border-clarify', name: 'Clarification' },
};

/** A segment's own words, each in a span with a stable flip id, so the same words can move between layouts. */
function Words({ seg, path }) {
  const words = useMemo(() => seg.text.split(/(\s+)/), [seg.text]);
  const on = path.includes(seg.id);
  return (
    <span className={on ? 'mark' : undefined} data-seg={seg.id}>
      {words.map((w, i) =>
        /^\s+$/.test(w) ? (
          w
        ) : (
          <span key={i} data-flip-id={`${seg.id}-${i}`} className="inline-block">
            {w}
          </span>
        ),
      )}
    </span>
  );
}

function Printed({ path }) {
  const p = (ids) => ids.map((id, i) => (
    <span key={id}>
      {i > 0 && ' '}
      <Words seg={SEG[id]} path={path} />
    </span>
  ));
  return (
    <div className="law space-y-4 text-[1.1875rem] leading-[1.7] sm:text-[1.375rem]">
      <p>{p(['head'])}</p>
      <p className="ps-6 sm:ps-10">{p(['goods-rule', 'goods-include', 'goods-exclude'])}</p>
      <p className="ps-6 sm:ps-10">{p(['service-rule', 'service-include', 'service-exclude'])}</p>
      <p className="ps-6 sm:ps-10">{p(['expl-head'])}</p>
      <p className="ps-10 sm:ps-16">{p(['expl-a'])}</p>
      <p className="ps-10 sm:ps-16">{p(['expl-b'])}</p>
    </div>
  );
}

/** One block of the unfolded structure: a role label, the clause's own words, and (optionally) its plain note. */
function Block({ id, path, notes, step, children }) {
  const seg = SEG[id];
  const role = ROLE[seg.role];
  const on = path.includes(id);
  return (
    <li className="relative">
      <div className={`grid gap-x-8 gap-y-2 ${notes ? 'lg:grid-cols-[minmax(0,1fr)_17rem]' : ''}`}>
        <div className={`border-s-[3px] ps-4 sm:ps-5 ${role.bar}`}>
          <p className={`flex items-center gap-2 text-[0.9375rem] font-semibold ${role.color}`}>
            {on && (
              <span className="inline-flex size-6 items-center justify-center rounded-full bg-ink text-xs text-paper tabular">
                {step}
              </span>
            )}
            {seg.label}
          </p>
          <p className="law mt-1 text-[1.125rem] leading-[1.65] sm:text-[1.25rem]">
            <Words seg={seg} path={path} />
          </p>
        </div>
        {notes && (
          <p className="reveal-note border-s border-rule ps-4 text-[1.0625rem] leading-snug text-ink lg:border-s-0 lg:ps-0 lg:pt-7">
            <span className="sr-only">Plain words: </span>
            {seg.plain}
          </p>
        )}
      </div>
      {children && <ul className="mt-5 space-y-5 ps-5 sm:ps-12">{children}</ul>}
    </li>
  );
}

function Unfolded({ path, notes }) {
  const step = (id) => path.indexOf(id) + 1;
  const B = (props) => <Block {...props} path={path} notes={notes} step={step(props.id)} />;
  return (
    <div className="space-y-6">
      <p className="law text-[1.1875rem] sm:text-[1.375rem]">
        <Words seg={SEG.head} path={path} />
      </p>
      <ul className="space-y-8">
        <B id="goods-rule">
          <B id="goods-include" />
          <B id="goods-exclude">
            <B id="expl-a" />
          </B>
        </B>
        <B id="service-rule">
          <B id="service-include" />
          <B id="service-exclude" />
        </B>
        <B id="expl-b" />
      </ul>
      {/* The Explanation's own lead-in stays with the text, set apart, so no word is lost in the unfolded view. */}
      <p className="law text-base text-ink-2">
        <Words seg={SEG['expl-head']} path={path} /> <span className="font-sans text-sm">(moved: (a) now sits under the exclusion it narrows; (b) applies to both kinds of buying)</span>
      </p>
    </div>
  );
}

export default function PlainSight() {
  const reduced = useReducedMotion();
  const [mode, setMode] = useState('printed');
  const [notes, setNotes] = useState(false);
  const [exampleId, setExampleId] = useState('');
  const textRef = useRef(null);
  const flip = useRef(null);
  const id = useId();
  const example = S2_7.examples.find((e) => e.id === exampleId);
  const path = example?.path ?? [];

  // FLIP by hand: read every word's position once before and once after the re-layout, then let the browser
  // move each word with a compositor-only transform (Web Animations API). GSAP Flip was measured first and cost
  // a 1.45 s frame on the 6x CPU profile for ~200 words; this version reads layout twice and animates off the
  // main thread (see README, measurements).
  function change(next) {
    if (next === mode) return;
    if (!reduced && textRef.current) {
      const first = new Map();
      for (const el of textRef.current.querySelectorAll('[data-flip-id]')) {
        const r = el.getBoundingClientRect();
        first.set(el.dataset.flipId, [r.left, r.top]);
      }
      flip.current = first;
    }
    setMode(next);
  }

  useLayoutEffect(() => {
    const first = flip.current;
    flip.current = null;
    if (!first || !textRef.current) return;
    const els = [...textRef.current.querySelectorAll('[data-flip-id]')];
    const rects = els.map((el) => el.getBoundingClientRect());
    els.forEach((el, i) => {
      const from = first.get(el.dataset.flipId);
      if (!from) return;
      const dx = from[0] - rects[i].left;
      const dy = from[1] - rects[i].top;
      if (Math.abs(dx) + Math.abs(dy) < 1) return;
      el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }], {
        duration: 900,
        delay: Math.min(i * 1.5, 300),
        easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
        fill: 'backwards',
      });
    });
  }, [mode]);

  const src = SOURCES[S2_7.source];

  return (
    <div className="border-y border-rule bg-table/60">
      <div className="mx-auto grid max-w-[96rem] gap-10 px-4 py-8 sm:px-6 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-14 lg:py-12">
        {/* Controls: native radio groups (the view; the example). */}
        <div className="space-y-8 lg:sticky lg:top-24 lg:self-start">
          <fieldset>
            <legend className="text-sm font-semibold">Read it</legend>
            <div className="mt-2 grid grid-cols-2 gap-1 rounded-xl bg-paper p-1 shadow-[inset_0_0_0_1px_var(--color-rule)]">
              {[
                ['printed', 'As printed'],
                ['unfolded', 'Unfolded'],
              ].map(([value, label]) => (
                <label
                  key={value}
                  className={`relative flex min-h-11 cursor-pointer items-center justify-center rounded-lg px-3 text-[0.9375rem] font-semibold transition-colors has-focus-visible:outline-3 has-focus-visible:outline-focus ${
                    mode === value ? 'bg-ink text-paper' : 'text-ink hover:bg-table'
                  }`}
                >
                  <input type="radio" name={`${id}-mode`} value={value} checked={mode === value} onChange={() => change(value)} className="sr-only" />
                  {label}
                </label>
              ))}
            </div>
            <p className="mt-2 text-sm text-ink-2 text-pretty">
              Unfolding changes no word. It moves the same words into the shape of the rule.
            </p>
          </fieldset>

          <label className="flex min-h-11 cursor-pointer items-start gap-3 text-[0.9375rem]">
            <input type="checkbox" className="mt-1 size-4 accent-ink" checked={notes} onChange={(e) => { setNotes(e.target.checked); if (e.target.checked) change('unfolded'); }} />
            <span>
              <span className="font-semibold">Show plain words</span>
              <span className="block text-sm text-ink-2">A draft note beside each part. Not reviewed.</span>
            </span>
          </label>

          <fieldset>
            <legend className="text-sm font-semibold">Try it on a purchase</legend>
            <div className="mt-2 space-y-1.5">
              {S2_7.examples.map((e) => (
                <label
                  key={e.id}
                  className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-lg px-3 py-2.5 text-[0.9375rem] leading-snug transition-colors has-focus-visible:outline-3 has-focus-visible:outline-focus ${
                    exampleId === e.id ? 'bg-paper shadow-[0_0_0_2px_var(--color-ink)]' : 'hover:bg-paper'
                  }`}
                >
                  <input type="radio" name={`${id}-ex`} value={e.id} checked={exampleId === e.id} onChange={() => setExampleId(e.id)} className="mt-0.5 size-4 shrink-0 accent-ink" />
                  {e.label}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="min-w-0 space-y-6">
          <div aria-live="polite" className="min-h-[5.5rem]">
            {example ? (
              <div className="flex flex-wrap items-start gap-x-5 gap-y-2 rounded-2xl bg-paper p-5 shadow-[0_1px_0_var(--color-rule)]">
                <p className={`display text-4xl ${example.outcome === 'Counts' ? 'text-include' : 'text-exclude'}`}>{example.outcome}</p>
                <div className="min-w-0 flex-1">
                  <p className="text-lg leading-snug text-pretty">{example.because}</p>
                  <p className="mt-1 text-sm text-ink-2">
                    Highlighted below, numbered in the order the clause decides it. An illustration of the words, not advice
                    about anyone’s case.
                  </p>
                </div>
              </div>
            ) : (
              <p className="pt-2 text-lg text-ink-2 text-pretty">
                Pick a purchase to see which words decide it. Then unfold the clause to see why.
              </p>
            )}
          </div>

          <section aria-label="Section 2(7), Consumer Protection Act, 2019" className="rounded-[1.75rem] bg-paper px-5 py-7 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_18px_48px_-24px_rgb(21_23_28/0.25)] sm:px-10 sm:py-10">
            <p className="mb-6 flex flex-wrap items-baseline justify-between gap-2 border-b border-rule pb-4 text-sm text-ink-2">
              <span>
                <span className="font-semibold text-ink">{S2_7.cite}</span>, the law’s own words
              </span>
              <span>{src.detail}</span>
            </p>
            <div ref={textRef}>{mode === 'printed' ? <Printed path={path} /> : <Unfolded path={path} notes={notes} />}</div>
          </section>
          <p className="text-sm text-ink-2 text-pretty">
            Source: {src.title}, {src.detail}, {S2_7.page}. {src.status} Quotation marks are typographic; the words are
            unchanged.
          </p>
        </div>
      </div>
    </div>
  );
}
