import { useEffect, useId, useRef, useState } from 'react';
import { CONCEPTS } from '../lab/concepts.js';
import { Stamp } from '../lab/Shell.jsx';
import { FINDINGS } from './findings.js';

const X_AXIS = ['One sentence', 'One Act and its Rules', 'A whole document'];
const Y_AXIS = ['What it means', 'How things connect', 'How it changes over time'];

/** The research map: where each concept sits in the space of "how much law" × "what becomes clear". */
function ResearchMap() {
  // Hover state lives here, so a hover re-renders only the map, not the whole showroom.
  const [active, setActive] = useState(null);
  const clear = useRef(0);
  const enter = (id) => {
    clearTimeout(clear.current);
    setActive(id);
  };
  const leave = () => {
    clearTimeout(clear.current);
    clear.current = setTimeout(() => setActive(null), 140);
  };
  useEffect(() => () => clearTimeout(clear.current), []);
  const W = 1000;
  const H = 560;
  const pad = { l: 250, r: 40, t: 30, b: 80 };
  const x = (v) => pad.l + v * (W - pad.l - pad.r);
  const y = (v) => pad.t + v * (H - pad.t - pad.b);
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" aria-hidden="true">
        {Y_AXIS.map((label, i) => {
          const yy = y(0.15 + i * 0.36);
          return (
            <g key={label}>
              <line x1={pad.l} x2={W - pad.r} y1={yy} y2={yy} stroke="var(--color-rule)" strokeDasharray="2 6" />
              <text x={pad.l - 20} y={yy + 7} textAnchor="end" fontSize="21" fill="var(--color-ink-2)">
                {label}
              </text>
            </g>
          );
        })}
        {X_AXIS.map((label, i) => (
          <text key={label} x={x(0.08 + i * 0.42)} y={H - 22} textAnchor="middle" fontSize="21" fill="var(--color-ink-2)">
            {label}
          </text>
        ))}
        <path d={`M${pad.l},${H - pad.b + 10} H${W - pad.r}`} stroke="var(--color-ink)" strokeWidth="2" markerEnd="url(#arr)" />
        <defs>
          <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--color-ink)" />
          </marker>
        </defs>
        {CONCEPTS.map((c) => {
          const cx = x(c.map.x);
          const cy = y(c.map.y);
          const on = active === c.id;
          return (
            <g key={c.id} className="map-dot" data-dim={active && !on ? '' : undefined}>
              <circle cx={cx} cy={cy} r={11} className="map-dot-mark" data-on={on ? '' : undefined} />
            </g>
          );
        })}
      </svg>
      {/* The concepts themselves are real links, placed over the map. */}
      <ul className="absolute inset-0">
        {CONCEPTS.map((c) => {
          const left = ((pad.l + c.map.x * (W - pad.l - pad.r)) / W) * 100;
          const top = ((pad.t + c.map.y * (H - pad.t - pad.b)) / H) * 100;
          const flip = c.map.x > 0.8;
          return (
            <li key={c.id} className="absolute" style={{ left: `${left}%`, top: `${top}%` }}>
              <a
                href={`#/${c.id}`}
                onPointerEnter={() => enter(c.id)}
                onPointerLeave={leave}
                onFocus={() => enter(c.id)}
                onBlur={leave}
                data-dim={active && active !== c.id ? '' : undefined}
                data-on={active === c.id ? '' : undefined}
                className={`map-label absolute block rounded-md px-2 py-1 whitespace-nowrap ${flip ? 'right-2 bottom-2 text-end' : 'top-0 left-4 -translate-y-1/2'}`}
              >
                {/* Sized in container units: the labels scale with the map, so the layout holds at any map width. */}
                <span className="display block text-[clamp(1.25rem,4.4cqi,1.9rem)] leading-none">{c.title}</span>
                <span className="block text-[clamp(0.6875rem,2.05cqi,0.875rem)] text-ink-2">{c.territory}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The research map on phones: the same placement, as a list grouped by what each concept makes clear. */
function MapList() {
  const rows = Y_AXIS.map((label, i) => ({
    label,
    items: CONCEPTS.filter((c) => Math.min(2, Math.round((c.map.y - 0.15) / 0.36)) === i).sort((a, b) => a.map.x - b.map.x),
  }));
  return (
    <ul className="space-y-4 @lg:hidden">
      {rows.map((r) => (
        <li key={r.label}>
          <p className="text-sm font-semibold text-ink-2">{r.label}</p>
          <ul className="mt-1.5 space-y-1">
            {r.items.map((c) => (
              <li key={c.id}>
                <a href={`#/${c.id}`} className="flex min-h-12 items-center justify-between gap-3 rounded-xl bg-paper px-4 py-2 shadow-[0_0_0_0_var(--color-ink)] transition-[box-shadow,translate] duration-200 ease-[var(--ease-standard)] hover:-translate-y-px hover:shadow-[0_0_0_2px_var(--color-ink)]">
                  <span className="display text-xl leading-none">{c.title}</span>
                  <span className="text-end text-xs text-ink-2">{X_AXIS[c.map.x < 0.15 ? 0 : c.map.x < 0.8 ? 1 : 2]}</span>
                </a>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

function Exhibit({ c, index }) {
  const reverse = index % 2 === 1;
  return (
    <section aria-labelledby={`ex-${c.id}`} className="border-t border-rule py-12 lg:py-16">
      <div className={`grid items-start gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-14 ${reverse ? 'lg:[&>*:first-child]:order-2' : ''}`}>
        <a href={`#/${c.id}`} className="group block overflow-hidden rounded-[1.5rem] bg-table shadow-[0_1px_2px_rgb(0_0_0/0.06),0_24px_60px_-30px_rgb(21_23_28/0.4)]" tabIndex={-1} aria-hidden="true">
          <img src={`/previews/${c.id}.jpg`} alt="" width="1440" height="900" loading="lazy" className="block h-auto w-full transition-transform duration-500 group-hover:scale-[1.015]" />
        </a>
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <Stamp />
            <span className="text-sm text-ink-2">
              {c.territory}
              {c.future && ', future scope'}
            </span>
          </div>
          <h2 id={`ex-${c.id}`} className="display-tight mt-4 text-[clamp(2.5rem,5vw,4rem)] leading-[0.95]">
            {c.title}
          </h2>
          <p className="mt-3 text-2xl leading-snug text-balance">{c.question}</p>
          <dl className="mt-6 grid gap-x-8 gap-y-4 text-[0.9375rem] sm:grid-cols-2">
            <div>
              <dt className="font-semibold">The problem</dt>
              <dd className="mt-0.5 text-ink-2 text-pretty">{c.problem}</dd>
            </div>
            <div>
              <dt className="font-semibold">How you use it</dt>
              <dd className="mt-0.5 text-ink-2 text-pretty">{c.interaction}</dd>
            </div>
            <div>
              <dt className="font-semibold">Medium</dt>
              <dd className="mt-0.5 text-ink-2">{c.medium.join(', ')}</dd>
            </div>
            <div>
              <dt className="font-semibold">Why this medium</dt>
              <dd className="mt-0.5 text-ink-2 text-pretty">{c.why}</dd>
            </div>
            <div>
              <dt className="font-semibold">Without the graphics</dt>
              <dd className="mt-0.5 text-ink-2 text-pretty">{c.equivalent}</dd>
            </div>
            <div>
              <dt className="font-semibold">Data</dt>
              <dd className="mt-0.5 text-ink-2 text-pretty">{c.data}</dd>
            </div>
          </dl>
          <a href={`#/${c.id}`} className="mt-7 inline-flex min-h-12 items-center rounded-full bg-ink px-6 font-semibold text-paper hover:bg-[#2b2f38]">
            Open {c.title}
          </a>
        </div>
      </div>
    </section>
  );
}

/** How the concepts could become one product: doors that scale past five situations. */
function Doors() {
  const doors = [
    {
      title: 'Understand a provision',
      body: 'Any section, rule or Article read as printed, unfolded into its structure, and set against the date you care about.',
      concepts: ['plain-sight', 'layers'],
      scale: 'Every clause of every registered instrument, as data.',
    },
    {
      title: 'Explore the law',
      body: 'Move through a whole document or a whole area of law and see what connects to what.',
      concepts: ['atlas', 'situation-map'],
      scale: 'Thousands of provisions and relations: the knowledge graph Nyayam already stores.',
    },
    {
      title: 'Start from what happened',
      body: 'Describe a situation; follow a route; see the clocks that will run once you act.',
      concepts: ['route', 'clock'],
      scale: 'One decision model and one procedure per situation: 5 today, hundreds later, the same screens.',
    },
  ];
  const byId = Object.fromEntries(CONCEPTS.map((c) => [c.id, c]));
  return (
    <div className="grid gap-px overflow-hidden rounded-[1.75rem] bg-rule md:grid-cols-3">
      {doors.map((d) => (
        <div key={d.title} className="bg-paper p-6 sm:p-8">
          <h3 className="display text-[2rem] leading-none">{d.title}</h3>
          <p className="mt-3 text-lg leading-snug text-pretty">{d.body}</p>
          <p className="mt-4 text-sm text-ink-2 text-pretty">{d.scale}</p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {d.concepts.map((cid) => (
              <li key={cid}>
                <a href={`#/${cid}`} className="inline-flex min-h-10 items-center rounded-full bg-table px-3.5 text-sm font-semibold hover:bg-rule">
                  {byId[cid].title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export default function Showroom() {
  const id = useId();
  useEffect(() => {
    document.title = 'Nyayam Research Lab';
  }, []);
  return (
    <div className="mx-auto max-w-[96rem] px-4 sm:px-6">
      <section aria-labelledby={`${id}-title`} className="grid gap-10 pt-10 pb-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-12 lg:pt-16">
        <div>
          <Stamp />
          <h1 id={`${id}-title`} className="display-tight mt-5 text-mega text-balance">
            Seven ways to make Indian law understandable
          </h1>
          <p className="mt-5 max-w-xl text-xl leading-snug text-pretty sm:text-2xl">
            Working concepts, each built around one thing people find hard: what a provision means, how pieces of law
            connect, and how the law moves over time.
          </p>
          <p className="mt-4 max-w-xl text-ink-2 text-pretty">
            Internal visual research on official text and fixture data. Nothing here is approved, reviewed or legal
            advice. The technology changes with the problem; each concept says why.
          </p>
        </div>
        {/* The map needs width, not a wide viewport: it scales with its column, and becomes a list below 32rem. */}
        <div className="@container rounded-[1.75rem] bg-table/70 p-4 sm:p-6">
          <p className="mb-1 text-sm font-semibold">The research map</p>
          <p className="mb-2 text-sm text-ink-2">
            <span className="hidden @lg:inline">Across: how much law a concept handles. Down: what it makes clear.</span>
            <span className="@lg:hidden">Grouped by what each concept makes clear, with how much law it handles.</span>
          </p>
          <div className="hidden @lg:block">
            <ResearchMap />
          </div>
          <MapList />
        </div>
      </section>

      {CONCEPTS.map((c, i) => (
        <Exhibit key={c.id} c={c} index={i} />
      ))}

      <section aria-labelledby={`${id}-doors`} className="border-t border-rule py-14">
        <h2 id={`${id}-doors`} className="display-tight text-[clamp(2.25rem,4.5vw,3.75rem)] leading-none text-balance">
          One product, three doors
        </h2>
        <p className="mt-3 max-w-3xl text-xl leading-snug text-pretty">
          The five situations are validation fixtures. None of these concepts depends on them: each is driven by the
          knowledge model, so it grows with the law Nyayam holds, not with the number of screens.
        </p>
        <div className="mt-8">
          <Doors />
        </div>
      </section>

      <section aria-labelledby={`${id}-learn`} className="border-t border-rule py-14">
        <h2 id={`${id}-learn`} className="display-tight text-[clamp(2.25rem,4.5vw,3.75rem)] leading-none">
          What the research found
        </h2>
        <div className="mt-8 grid gap-x-12 gap-y-8 md:grid-cols-2">
          {FINDINGS.map((f) => (
            <div key={f.title}>
              <h3 className="text-xl font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-ink-2 text-pretty">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby={`${id}-gov`} className="mb-16 rounded-[1.75rem] bg-night p-6 text-[#e8eaee] sm:p-10">
        <h2 id={`${id}-gov`} className="display text-3xl text-paper">
          Status
        </h2>
        <ul className="mt-4 grid gap-4 text-[0.9375rem] md:grid-cols-2">
          <li>
            <span className="font-semibold text-paper">Not approved.</span> Every concept is internal design research
            on the local branch <code>research/nyayam-visual-direction</code>: not merged, not pushed, outside the
            production application.
          </li>
          <li>
            <span className="font-semibold text-paper">Architecture.</span> DEC-056 and ADR-0013 (the Advanced
            Visualization Layer) are pending team confirmation; DEC-044 is still approved. This lab follows ADR-0013’s
            review-lab conditions by direction of the WS2 lead. It is not evidence of approval.
          </li>
          <li>
            <span className="font-semibold text-paper">Law.</span> Consumer passages are verbatim from registered
            sources whose verification is pending. The Constitution text is a research fixture from the official
            edition “As on 1st May, 2024”. Plain-language lines are drafts no legal reviewer has checked.
          </li>
          <li>
            <span className="font-semibold text-paper">Scope.</span> The Constitution explorer is future scope in the
            approved report (§29). It appears here as a north-star concept only.
          </li>
        </ul>
      </section>
    </div>
  );
}
