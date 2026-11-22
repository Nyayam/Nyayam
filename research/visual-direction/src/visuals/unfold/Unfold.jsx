// Unfold: the lab redesign's first visual (LAB_REDESIGN_PLAN.md, Phase 0 spike). Concept — not approved.
//
// One question, one picture. Section 2(7) of the Consumer Protection Act, 2019 is shown as printed. "Unfold the
// sentence" moves the same words into the parts of the rule and draws the logic between the parts. Picking a
// purchase marks the words that decide it, in the order they decide it, and folds the other parts down to a line.
// The words are the law's own and never change; only their place does. The data and the six purchases are Plain
// Sight's (src/data/sources.js), unchanged.
//
// anime.js: createLayout moves the sheet's words and parts between states; createDrawable draws the wires;
// animate + stagger run the highlighter (--mark) and the verdict.
import { Fragment, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { animate, createDrawable, createLayout, stagger } from 'animejs';
import { S2_7, SOURCES } from '../../data/sources.js';
import { useReducedMotion } from '../../lab/motion.js';
import { Stamp } from '../../lab/Shell.jsx';
import './unfold.css';

const SEG = Object.fromEntries(S2_7.segments.map((s) => [s.id, s]));
const ROLE = {
  rule: 'Who counts',
  include: 'Also counts',
  exclude: 'Does not count',
  except: 'Exception',
  clarify: 'Clarification',
};

// The rule's shape: which part qualifies which. Explanation (a) narrows the exclusion for goods; (b) applies to
// buying goods and hiring services alike, so it sits at the top level.
const TREE = [
  { id: 'goods-rule', children: [{ id: 'goods-include' }, { id: 'goods-exclude', children: [{ id: 'expl-a' }] }] },
  { id: 'service-rule', children: [{ id: 'service-include' }, { id: 'service-exclude' }] },
  { id: 'expl-b' },
];

// Short names for the six purchases (the full sentences are Plain Sight's labels).
export const SHORT = {
  phone: 'Phone, paid in full',
  emi: 'Laptop online, in instalments',
  brother: 'My brother’s mixer',
  resale: '20 phones to resell',
  tailor: 'Sewing machine for a living',
  courier: 'Courier for my company',
};

// A part that does not decide the picked purchase keeps this many of its words on screen.
const FOLDED = 7;

// What createLayout moves smoothly. It lifts every element of the sheet out of the flow while it moves, so text that
// must keep its place sits in an element of its own (a part's name is .uf-name, not a bare text node).
const MOVES =
  '.uf-w, .uf-more, .uf-printed > p, .uf-headline, .uf-anchor, .uf-tree, .uf-lane, .uf-aside, .uf-row, .uf-role, .uf-dot, .uf-name, .uf-words, .uf-answer';

const wide = () => window.matchMedia('(min-width: 1024px)').matches;

/**
 * A segment's own words, one box each, with a stable id so the same word can move between layouts. Folded: the
 * first words stay on screen; the rest stay in the text for screen readers.
 */
function Words({ seg, folded = false }) {
  const words = seg.text.split(/\s+/);
  const shown = folded && words.length > FOLDED ? words.slice(0, FOLDED) : words;
  return (
    <>
      {shown.map((w, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span className="uf-w" data-layout-id={`${seg.id}-${i}`}>
            {w}
          </span>
        </Fragment>
      ))}
      {shown.length < words.length && (
        <>
          <span className="sr-only"> {words.slice(FOLDED).join(' ')}</span>{' '}
          <span className="uf-more" data-layout-id={`${seg.id}-more`} aria-hidden="true">
            …
          </span>
        </>
      )}
    </>
  );
}

const run = (...ids) =>
  ids.map((id, i) => (
    <Fragment key={id}>
      {i > 0 && ' '}
      <Words seg={SEG[id]} />
    </Fragment>
  ));

function Printed() {
  return (
    <div className="uf-printed" data-law="">
      <p>{run('head')}</p>
      <p className="uf-in1">{run('goods-rule', 'goods-include', 'goods-exclude')}</p>
      <p className="uf-in1">{run('service-rule', 'service-include', 'service-exclude')}</p>
      <p className="uf-in1">{run('expl-head')}</p>
      <p className="uf-in2">{run('expl-a')}</p>
      <p className="uf-in2">{run('expl-b')}</p>
    </div>
  );
}

function Lane({ node, decide }) {
  const seg = SEG[node.id];
  const step = decide.indexOf(node.id) + 1;
  const state = decide.length === 0 ? undefined : step ? 'on' : 'off';
  return (
    <li className="uf-lane" data-role={seg.role} data-part={seg.id} data-state={state}>
      <div className="uf-row">
        <p className="uf-role">
          <span className="uf-dot" aria-hidden="true">
            {step || null}
          </span>
          {step > 0 && <span className="sr-only">Decides it, step {step}: </span>}
          <span className="uf-name">{ROLE[seg.role]}</span>
        </p>
        <p className="uf-words">
          <span className={step ? 'uf-mark' : undefined}>
            <Words seg={seg} folded={state === 'off'} />
          </span>
        </p>
      </div>
      {node.children && (
        <ol className="uf-tree">
          {node.children.map((c) => (
            <Lane key={c.id} node={c} decide={decide} />
          ))}
        </ol>
      )}
    </li>
  );
}

/** The answer for the picked purchase, at the top of the picture it explains. */
function Answer({ example, onClear }) {
  return (
    <div className="uf-answer">
      <p className={`display uf-outcome ${example.outcome === 'Counts' ? 'text-include' : 'text-exclude'}`}>{example.outcome}</p>
      <p className="uf-because">
        {example.because} <span className="text-ink-2">Illustration, not advice.</span>{' '}
        <button type="button" onClick={onClear} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
          Show all parts
        </button>
      </p>
    </div>
  );
}

function Unfolded({ decide }) {
  return (
    <div className="uf-unfolded" data-law="">
      <p className="uf-headline">
        <span className="uf-anchor" aria-hidden="true" />
        <span>
          <Words seg={SEG.head} />
        </span>
      </p>
      <ol className="uf-tree uf-top">
        <Lane node={TREE[0]} decide={decide} />
        <Lane node={TREE[1]} decide={decide} />
        {/* The Explanation's own opening words stay, so no word is lost; (a) has moved under the exclusion. */}
        <li className="uf-aside">
          <p className="uf-words">
            <Words seg={SEG['expl-head']} folded={decide.length > 0} />
          </p>
        </li>
        <Lane node={TREE[2]} decide={decide} />
      </ol>
    </div>
  );
}

/**
 * The wires between the parts, from the dots as they are laid out now (stage coordinates, CSS px). Each wire runs
 * from its parent's dot (or the opening ring) down the gutter and turns into the part's dot; the dots cover the
 * ends, so the lines read as one route with stations.
 */
function measureWires(stage) {
  const box = stage.getBoundingClientRect();
  const centre = (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 };
  };
  const dotOf = (lane) => lane.querySelector(':scope > .uf-row > .uf-role > .uf-dot');
  const wires = [];
  const link = (from, lane) => {
    const p = centre(from);
    const c = centre(dotOf(lane));
    const bend = Math.max(0, Math.min(10, c.x - p.x, c.y - p.y));
    const d = bend < 1 ? `M${p.x} ${p.y} V${c.y}` : `M${p.x} ${p.y} V${c.y - bend} Q${p.x} ${c.y} ${p.x + bend} ${c.y} H${c.x}`;
    wires.push({ to: lane.dataset.part, d });
  };
  const anchor = stage.querySelector('.uf-anchor');
  if (!anchor) return wires;
  for (const lane of stage.querySelectorAll('.uf-top > .uf-lane')) link(anchor, lane);
  for (const lane of stage.querySelectorAll('.uf-lane .uf-lane')) link(dotOf(lane.parentElement.closest('.uf-lane')), lane);
  return wires;
}

export default function Unfold() {
  const reduced = useReducedMotion();
  const id = useId();
  const [unfolded, setUnfolded] = useState(false);
  const [purchase, setPurchase] = useState('');
  const [wires, setWires] = useState([]);
  const stageRef = useRef(null);
  const svgRef = useRef(null);
  const pickRef = useRef(null);
  const layoutRef = useRef(null);
  const moving = useRef(null); // the change a recorded layout is waiting to animate: 'fold' | 'pick' | null
  const drawNext = useRef(false); // draw every wire in when they next render

  const example = S2_7.examples.find((e) => e.id === purchase);
  const decide = example?.path ?? [];
  const src = SOURCES[S2_7.source];

  useEffect(() => {
    document.title = 'Unfold — Nyayam Research Lab';
  }, []);

  useEffect(() => {
    const layout = createLayout(stageRef.current, { children: MOVES });
    layoutRef.current = layout;
    return () => {
      layout.revert();
      layoutRef.current = null;
    };
  }, []);

  /** Move the wires' ends to where the dots are on this frame (no React render: used while the layout moves). */
  const followDots = useCallback(() => {
    const svg = svgRef.current;
    const stage = stageRef.current;
    if (!svg || !stage) return;
    for (const w of measureWires(stage)) svg.querySelector(`path[data-to="${w.to}"]`)?.setAttribute('d', w.d);
  }, []);

  /** Highlight the deciding words and draw the route through them, in the order the clause decides. */
  const markRoute = useCallback(
    (path) => {
      const stage = stageRef.current;
      if (!stage || reduced || !path.length) return;
      const order = (part) => path.indexOf(part);
      const marks = [...stage.querySelectorAll('.uf-mark')].sort(
        (a, b) => order(a.closest('.uf-lane').dataset.part) - order(b.closest('.uf-lane').dataset.part),
      );
      animate(marks, { '--mark': [0, 100], duration: 620, delay: stagger(340), ease: 'outQuart' });
      const route = [...(svgRef.current?.querySelectorAll('path.is-on') ?? [])].sort(
        (a, b) => order(a.dataset.to) - order(b.dataset.to),
      );
      if (route.length) animate(createDrawable(route), { draw: ['0 0', '0 1'], duration: 340, delay: stagger(340), ease: 'inOutQuad' });
    },
    [reduced],
  );

  /**
   * If the answer and the deciding parts are not all in sight (under the lab bar, below the screen, or behind the
   * phone's purchase bar), scroll so the answer sits just under the lab bar. Folding has already made the route as
   * short as it can be.
   */
  const showRoute = useCallback(() => {
    const stage = stageRef.current;
    const answer = stage?.querySelector('.uf-answer');
    const on = [...(stage?.querySelectorAll('.uf-lane[data-state="on"] > .uf-row') ?? [])];
    if (!answer || !on.length) return;
    const ceiling = (document.querySelector('header')?.getBoundingClientRect().bottom ?? 0) + 12;
    const floor = wide() ? window.innerHeight : (pickRef.current?.getBoundingClientRect().top ?? window.innerHeight);
    const top = answer.getBoundingClientRect().top;
    const bottom = on.at(-1).querySelector('.uf-dot').getBoundingClientRect().bottom;
    if (top < ceiling || bottom > floor - 24) window.scrollBy({ top: top - ceiling - 8, behavior: reduced ? 'auto' : 'smooth' });
  }, [reduced]);

  function record(kind) {
    if (reduced || !layoutRef.current) return;
    layoutRef.current.record();
    moving.current = kind;
  }

  function toggle() {
    record('fold');
    setWires([]);
    setPurchase('');
    setUnfolded((u) => !u);
  }

  function pick(next) {
    if (next === purchase) return;
    record('pick');
    setPurchase(next);
  }

  // After React has placed everything, move it from where it was (recorded above) to where it is now.
  useLayoutEffect(() => {
    const kind = moving.current;
    const stage = stageRef.current;
    // The highlighter starts empty and is drawn once the words have landed (instant under reduced motion).
    if (!reduced) for (const m of stage.querySelectorAll('.uf-mark')) m.style.setProperty('--mark', '0');

    const done = () => {
      moving.current = null;
      if (!stage.querySelector('.uf-anchor')) return;
      drawNext.current = kind === 'fold' && !reduced;
      setWires(measureWires(stage));
      if (decide.length) showRoute();
      markRoute(decide);
    };

    if (!kind) {
      done();
      return;
    }
    layoutRef.current.animate({
      duration: kind === 'fold' ? 1000 : 560,
      ease: 'inOutCubic',
      delay: kind === 'fold' ? stagger(1.4) : 0,
      enterFrom: { opacity: 0 },
      leaveTo: { opacity: 0 },
      onUpdate: kind === 'pick' ? followDots : undefined,
      onComplete: done,
    });
    // Runs once per state change (fold or pick), by design; the callbacks it uses are stable.
  }, [unfolded, purchase]);

  // Draw every wire in, top to bottom, the first time they appear after unfolding.
  useLayoutEffect(() => {
    if (!drawNext.current || !wires.length || !svgRef.current) return;
    drawNext.current = false;
    animate(createDrawable(svgRef.current.querySelectorAll('path')), {
      draw: ['0 0', '0 1'],
      duration: 480,
      delay: stagger(90),
      ease: 'inOutQuad',
    });
  }, [wires]);

  // Keep the wires on the dots when the sheet changes size.
  useEffect(() => {
    const stage = stageRef.current;
    if (!unfolded || !stage) return undefined;
    const ro = new ResizeObserver(() => {
      if (!moving.current) setWires(measureWires(stage));
    });
    ro.observe(stage);
    return () => ro.disconnect();
  }, [unfolded]);

  // Grey wires first, the route last, so the route is drawn on top where lines share the gutter.
  const ordered = [...wires.filter((w) => !decide.includes(w.to)), ...wires.filter((w) => decide.includes(w.to))];

  return (
    <div className="bg-table">
      <div className="uf-grid mx-auto max-w-[84rem] px-4 pt-6 sm:px-6 sm:pt-10">
        <div className="uf-side">
          <div className="uf-hero">
            <Stamp />
            <h1 className="display mt-4 text-[2.75rem] leading-[0.95] text-balance sm:text-[3.5rem]">Am I a consumer in law?</h1>
            <p className="mt-3 max-w-[36rem] text-lg leading-snug text-ink-2 sm:text-xl">
              One sentence of the Consumer Protection Act, 2019 decides it. Unfold it to see how.
            </p>
            <button
              type="button"
              onClick={toggle}
              className="mt-6 inline-flex min-h-12 items-center rounded-full bg-ink px-6 text-[1.0625rem] font-semibold text-paper transition-colors hover:bg-[#2a2d35]"
            >
              {unfolded ? 'Show it as printed' : 'Unfold the sentence'}
            </button>
          </div>

          {unfolded && (
            <div ref={pickRef} className="uf-pick">
              {/* min-w-0: a fieldset is as wide as its content by default, and the chip row scrolls inside it. */}
              <fieldset className="min-w-0">
                <legend className="text-[0.9375rem] font-semibold max-lg:sr-only">Try it on a purchase</legend>
                <div className="uf-chips">
                  {S2_7.examples.map((e) => (
                    <label
                      key={e.id}
                      className={`relative flex min-h-11 shrink-0 cursor-pointer items-center rounded-full px-4 text-[0.9375rem] leading-tight whitespace-nowrap transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus ${
                        purchase === e.id
                          ? 'bg-ink text-paper'
                          : 'bg-paper text-ink shadow-[inset_0_0_0_1px_var(--color-rule)] hover:shadow-[inset_0_0_0_1px_var(--color-ink)]'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`${id}-purchase`}
                        value={e.id}
                        checked={purchase === e.id}
                        onChange={() => pick(e.id)}
                        className="sr-only"
                      />
                      {SHORT[e.id]}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          )}
        </div>

        <div className="uf-main min-w-0">
          <figure className="uf-sheet">
            <figcaption>Section 2(7) of the Consumer Protection Act, 2019, as printed</figcaption>
            <div className="relative">
              {unfolded && wires.length > 0 && (
                <svg ref={svgRef} className="uf-wires" aria-hidden="true">
                  {ordered.map((w) => (
                    <path key={w.to} data-to={w.to} d={w.d} className={decide.includes(w.to) ? 'is-on' : undefined} />
                  ))}
                </svg>
              )}
              <div ref={stageRef} className="uf-stage">
                {unfolded ? (
                  <>
                    <div aria-live="polite">{example && <Answer key={example.id} example={example} onClear={() => pick('')} />}</div>
                    <Unfolded decide={decide} />
                  </>
                ) : (
                  <Printed />
                )}
              </div>
            </div>
          </figure>

          <div className="mt-6 grid gap-3 pb-16 text-[0.9375rem] sm:grid-cols-2">
            <details className="rounded-xl bg-paper px-4">
              <summary className="cursor-pointer py-3 font-semibold">Source</summary>
              <p className="pb-3 text-ink-2 text-pretty">
                {src.title}, {src.detail}, {S2_7.page}. {src.status}
              </p>
            </details>
            <details className="rounded-xl bg-paper px-4">
              <summary className="cursor-pointer py-3 font-semibold">How this works</summary>
              <p className="pb-3 text-ink-2 text-pretty">
                Unfolding changes no word. Each word moves to the part of the rule it belongs to, and the lines show which
                part qualifies which. The purchases and their answers are drafts for illustration, not reviewed.
              </p>
            </details>
          </div>
        </div>
      </div>
    </div>
  );
}
