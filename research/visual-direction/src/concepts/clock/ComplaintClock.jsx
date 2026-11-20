// Complaint Clock — a relay of clocks. "Where am I in the procedure, and which deadline matters now?"
// Today is a glass plane; each period is a ramp running down to its deadline; each deadline is a gate shaped by what
// the Act says happens there; each event starts its periods through a tether. Set what actually happened and the
// deadlines that depend on it move. 3D (three.js) for where and when; DOM for every word, date and citation.
import { memo, useCallback, useDeferredValue, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { SOURCES } from '../../data/sources.js';
import { useReducedMotion } from '../../lab/motion.js';
import ClockPlan, { usePlanProjector } from './ClockPlan.jsx';
import { ACTORS, DAY, EDGE, EXAMPLE, actor, addMonths, buildClock, daysBetween, fmt, fmtShort, iso, periodState, searchClock, whereAmI } from './deadlines.js';

const EDGE_SHORT = {
  deemed: 'deemed admitted',
  proceeds: 'Commission proceeds',
  reasons: 'a target: reasons if later',
  condonable: 'late only for sufficient cause',
  extendable: 'may be extended',
  none: 'no consequence stated',
};
const STATE = { waiting: 'Not started', running: 'Running', extension: 'Extension, if granted', passed: 'Passed', done: 'Closed early' };

function webglAvailable() {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    return false;
  }
}

const Choice = memo(function Choice({ legend, value, options, onChange, name }) {
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{legend}</legend>
      <div className="flex gap-0.5 rounded-full bg-paper/90 p-0.5 shadow-[inset_0_0_0_1px_var(--color-rule)]">
        {options.map(([v, label]) => (
          <label key={v} className={`flex min-h-10 cursor-pointer items-center rounded-full px-3.5 text-[0.875rem] font-semibold whitespace-nowrap transition-colors duration-150 has-focus-visible:outline-3 has-focus-visible:outline-focus ${value === v ? 'bg-ink text-paper' : 'text-ink hover:bg-table'}`}>
            <input type="radio" className="sr-only" name={name} checked={value === v} onChange={() => onChange(v)} />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
});

/** Today, as a handle on the plane: drag it (or the world) along time; a slider for the keyboard. */
function TodayHandle({ projector, t, clock, onChange, label, rail }) {
  const drag = useRef(null);
  const knob = useRef(null);
  const line = useRef(null);
  const last = useRef('');
  const tRef = useRef(t);
  tRef.current = t;
  // Positioned imperatively on every rendered frame, like the labels: no React render per frame.
  const layout = useCallback(() => {
    const p = projector.todayHandle?.() ?? projector.handleAt?.(tRef.current);
    if (!p || !knob.current) return;
    const railY = Math.round(rail ?? p.y - 28);
    // Keep the handle inside the stage; its line still drops to the plane wherever the plane is.
    const W = projector.w ?? projector.size?.w ?? 0;
    const hx = Math.round(W ? Math.max(84, Math.min(W - 84, p.x)) : p.x);
    const key = `${hx},${railY},${Math.round(p.x)},${Math.round(p.y)}`;
    if (key === last.current) return;
    last.current = key;
    knob.current.style.transform = `translate(${hx}px, ${railY}px)`;
    line.current.style.transform = `translate(${Math.round(p.x) - 1}px, ${railY}px) scaleY(${Math.max(0, Math.round(p.y) - railY)})`;
    if (knob.current.style.visibility !== 'visible') knob.current.style.visibility = line.current.style.visibility = 'visible';
  }, [projector, rail]);
  useLayoutEffect(() => {
    last.current = '';
    layout();
  }, [layout, t]);
  useEffect(() => projector.onRender(layout), [projector, layout]);
  const day = daysBetween(clock.filed, t);
  const onKeyDown = (e) => {
    let next = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = t + (e.shiftKey ? 7 : 1) * DAY;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = t - (e.shiftKey ? 7 : 1) * DAY;
    else if (e.key === 'PageUp') next = addMonths(t, 1);
    else if (e.key === 'PageDown') next = addMonths(t, -1);
    else if (e.key === 'Home') next = clock.start;
    else if (e.key === 'End') next = clock.end;
    if (next != null) {
      e.preventDefault();
      e.stopPropagation();
      onChange(Math.max(clock.start, Math.min(clock.end, next)));
    }
  };
  return (
    <>
      {/* The line from the handle down to the plane's top edge: the handle is the plane. */}
      <div ref={line} aria-hidden="true" className="pointer-events-none invisible absolute top-0 left-0 h-px w-[2px] origin-top bg-[#1d4ed8] will-change-transform" />
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-orientation="horizontal"
      aria-valuemin={clock.start}
      aria-valuemax={clock.end}
      aria-valuenow={Math.round(t)}
      aria-valuetext={`${fmt(t)}, day ${day} since filing`}
      onKeyDown={onKeyDown}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, t, dpp: projector.daysPerPixel() };
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        const d = drag.current;
        onChange(Math.max(clock.start, Math.min(clock.end, Math.round((d.t + (e.clientX - d.x) * d.dpp * DAY) / DAY) * DAY)), { drag: true });
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      ref={knob}
      className="invisible absolute top-0 left-0 flex min-h-11 -translate-x-1/2 will-change-transform -translate-y-full cursor-ew-resize touch-none items-center gap-2 rounded-full bg-[#1d4ed8] px-3.5 py-1.5 text-paper shadow-[0_8px_24px_-8px_rgb(29_78_216/0.6)] select-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      <span aria-hidden="true" className="text-[0.6875rem] font-semibold tracking-normal uppercase opacity-80">
        Today
      </span>
      <span className="display text-[1.125rem] leading-none whitespace-nowrap tabular">{fmtShort(t)}</span>
      <span className="text-[0.75rem] opacity-85 tabular">day {day}</span>
    </div>
    </>
  );
}

/** Labels placed where the scene draws things; positioned per frame, rebuilt only when their content changes. */
function ClockLabels({ sc, clock, t, focus }) {
  const els = useRef(new Map());
  const shown = useRef(new Map());
  // Content depends on which periods are running and on the day count; rebuild when those change (not every frame).
  const dayKey = Math.round(t / DAY);
  const items = useMemo(() => {
    const list = [];
    for (const p of clock.periods) {
      const st = periodState(p, t);
      const a = actor(p.actor);
      if (st === 'running' || st === 'extension') {
        const left = daysBetween(t, st === 'extension' ? p.extension.end : p.end);
        list.push({ key: `dim-${p.id}`, sig: `${st}${left}`, prio: 8, center: true, at: () => sc.dimAnchor(p), w: 96, h: 22, cls: 'dim', node: left === 0 ? 'last day' : `${left} day${left === 1 ? '' : 's'}${st === 'extension' ? ' if extended' : ' left'}` });
        list.push({
          key: `gate-${p.id}`,
          sig: `${st}${p.end}`,
          prio: 7,
          at: () => sc.gateAnchor(p),
          w: 250,
          h: 62,
          cls: 'gateNow',
          node: (
            <>
              <span className="block text-[0.75rem] font-semibold" style={{ color: a.color }}>
                {a.label} · until {fmtShort(p.end)}
              </span>
              <span className="block font-semibold leading-tight">{p.title}</span>
              <span className="block text-[0.75rem] text-ink-2">{EDGE_SHORT[p.edge]}{p.words ? ` · “${p.words}”` : ''}</span>
            </>
          ),
        });
        continue;
      }
      list.push({
        key: `gate-${p.id}`,
        sig: `${st}${p.end}`,
        prio: st === 'waiting' ? 2 : 0,
        at: () => sc.gateAnchor(p),
        w: 220,
        h: 22,
        cls: st === 'waiting' ? 'gate' : 'gatePast',
        node: (
          <>
            <span className="font-semibold tabular">{fmtShort(p.end)}</span> · {p.short}
            {st === 'waiting' ? <span className="text-ink-2"> · {EDGE_SHORT[p.edge]}</span> : null}
          </>
        ),
      });
    }
    for (const e of clock.events) {
      list.push({ key: `ev-${e.id}`, sig: `${e.at}${e.basis}`, prio: 1, at: () => sc.eventAnchor(e), w: 190, h: 18, cls: e.basis === 'assumed' ? 'evAssumed' : 'ev', node: <><span className="font-semibold not-italic">{e.short}</span> <span className="tabular">{fmtShort(e.at)}</span>{e.basis === 'assumed' ? ' · assumed' : e.basis === 'law' ? ' · by the Act' : ''}</> });
    }
    for (const a of ACTORS.filter((x) => !x.testingOnly || clock.testing)) {
      list.push({ key: `lane-${a.id}`, sig: a.id, prio: 6, end: true, at: () => sc.laneAnchor(a.id), w: 150, h: 18, cls: 'lane', node: a.label, color: a.color });
    }
    for (const m of sc.monthStarts ?? []) list.push({ key: `m-${m}`, sig: String(m), prio: 0, at: () => sc.monthAnchor(m), w: 60, h: 16, cls: 'month', node: fmtShort(m) });
    return list.sort((a, b) => b.prio - a.prio);
  }, [sc, clock, dayKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Real sizes, read once whenever the content changes (never per frame).
  const sizes = useRef(new Map());
  useLayoutEffect(() => {
    for (const it of items) {
      const el = els.current.get(it.key);
      const m = sizes.current.get(it.key);
      if (el && m?.sig !== it.sig) sizes.current.set(it.key, { sig: it.sig, w: el.offsetWidth, h: el.offsetHeight });
    }
  }, [items]);

  const place = useCallback(() => {
    const placed = [];
    const hits = (b) => placed.some((p) => !(b.x2 < p.x1 || b.x1 > p.x2 || b.y2 < p.y1 || b.y1 > p.y2));
    const safe = sc.safe ?? { l: 0, r: 0, t: 0, b: 0 };
    for (const it of items) {
      const el = els.current.get(it.key);
      if (!el) continue;
      const p = it.at();
      let ok = false;
      let b;
      if (p) {
        // Try the corners around the anchor in order; centred and lane labels have one place only.
        const z = sizes.current.get(it.key) ?? it;
        const tries = it.center ? [[p.x - z.w / 2, p.y - z.h / 2]] : it.end ? [[p.x - z.w, p.y - z.h]] : [[p.x - 6, p.y - z.h], [p.x - z.w + 6, p.y - z.h], [p.x - 6, p.y + 6], [p.x - z.w + 6, p.y + 6]];
        for (const [x1, y1] of tries) {
          const c = { x1, y1, x2: x1 + z.w, y2: y1 + z.h };
          if (c.x1 > safe.l - 40 && c.x2 < sc.w - Math.max(8, safe.r - 24) && c.y1 > safe.t - 10 && c.y2 < sc.h - Math.max(8, safe.b - 20) && !hits(c)) {
            b = c;
            ok = true;
            break;
          }
        }
      }
      const now = ok ? `translate(${Math.round(b.x1)}px, ${Math.round(b.y1)}px)` : null;
      if (ok) placed.push(b);
      const was = shown.current.get(it.key);
      if (now === was) continue;
      if (now) el.style.transform = now;
      if (Boolean(now) !== Boolean(was)) el.style.visibility = now ? 'visible' : 'hidden';
      shown.current.set(it.key, now);
    }
  }, [items, sc]);
  useLayoutEffect(place, [place]);
  useEffect(() => sc.onRender(place), [sc, place]);

  const cls = {
    gateNow: 'w-max max-w-[16rem] rounded-lg bg-paper px-2.5 py-1.5 text-[0.875rem] leading-snug text-ink shadow-[0_6px_20px_-8px_rgb(21_23_28/0.45)]',
    dim: 'whitespace-nowrap rounded-full bg-ink px-2 py-0.5 text-[0.75rem] font-semibold text-paper tabular',
    gate: 'whitespace-nowrap rounded-md bg-paper/95 px-2 py-0.5 text-[0.75rem] text-ink shadow-sm',
    gatePast: 'whitespace-nowrap rounded-md px-2 py-0.5 text-[0.75rem] text-ink-2',
    ev: 'whitespace-nowrap text-[0.75rem] text-ink',
    evAssumed: 'whitespace-nowrap text-[0.75rem] text-ink-2 italic',
    lane: 'whitespace-nowrap text-[0.8125rem] font-semibold',
    month: 'whitespace-nowrap text-[0.6875rem] font-semibold text-ink-2',
  };
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {items.map((it) => (
        <div
          key={it.key}
          ref={(el) => {
            if (el) els.current.set(it.key, el);
            else {
              els.current.delete(it.key);
              shown.current.delete(it.key);
            }
          }}
          className={`invisible absolute top-0 left-0 will-change-transform ${cls[it.cls]}`}
          style={it.color ? { color: it.color } : undefined}
        >
          {it.node}
        </div>
      ))}
    </div>
  );
}

const Legend = memo(function Legend() {
  return (
    <ul className="flex flex-wrap gap-x-3.5 gap-y-1 text-[0.75rem] text-ink-2">
      <li className="flex items-center gap-1.5">
        <span aria-hidden="true" className="inline-block h-3 w-1 bg-ink" /> Wall: the Act states what follows
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden="true" className="inline-block h-3 w-2 border border-dashed border-ink" /> Frame: a target, or nothing stated
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden="true" className="flex h-3 w-1 flex-col justify-between"><span className="h-1 bg-ink" /><span className="h-1 bg-ink" /></span> Split: late only for sufficient cause
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden="true" className="inline-block size-2.5 rounded-full bg-ink" /> Date entered or fixed by the Act
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden="true" className="inline-block size-2.5 rounded-full border border-dashed border-ink" /> Assumed date
      </li>
    </ul>
  );
});

/** Inspection: the exact source, the dates, whose turn, the state today, what comes next, and what is assumed. */
const ClockCard = memo(function ClockCard({ item, clock, t, onSet, onClose, onGo, headingRef }) {
  const isPeriod = item.kind === 'period';
  const x = isPeriod ? clock.periods.find((p) => p.id === item.p.id) : clock.ev[item.e.id];
  if (!x) return null;
  const st = isPeriod ? periodState(x, t) : null;
  const a = actor(x.actor);
  const src = SOURCES['SRC-CPA-2019-GAZ'];
  let status;
  if (isPeriod) {
    const left = daysBetween(t, x.end);
    status =
      st === 'running'
        ? `On ${fmt(t)}: running — ${left === 0 ? 'the last day' : `${left} day${left === 1 ? '' : 's'} left`}, until ${fmt(x.end)}.`
        : st === 'waiting'
          ? `On ${fmt(t)}: not started. It starts when ${x.triggerEvent.label.charAt(0).toLowerCase()}${x.triggerEvent.label.slice(1)} (${fmt(x.start)}${x.triggerEvent.basis === 'assumed' ? ', assumed' : ''}).`
          : st === 'extension'
            ? `On ${fmt(t)}: the 30 days have passed; an extension of up to 15 days runs only if the Commission granted it (until ${fmt(x.extension.end)}).`
            : st === 'done'
              ? `Closed on ${fmt(x.closedAt)}, before the period ran out.`
              : `Passed on ${fmt(x.end)}.`;
  } else {
    status = `${fmt(x.at)} — ${x.basis === 'set' ? 'the date you entered' : x.basis === 'law' ? 'fixed by the Act' : 'an assumption'}.`;
  }
  const next = isPeriod
    ? { admissibility: 'Once admitted, the Commission has 21 days to send your complaint to the opposite party.', refer: 'When the opposite party receives it, two clocks start: 30 days for its version, and the Commission’s target for deciding.', version: 'The Commission goes on to settle the dispute (s. 38(2)(b)), with or without the version.', lab: 'The report goes to the Commission, which decides the complaint.', decide: 'The order. Review and appeal both count from its date.', review: 'A review application goes back to the same District Commission.', appeal: 'An appeal goes to the State Commission — outside this research set.' }[x.id]
    : x.starts.length
      ? `Starts: ${x.starts.map((p) => p.title.toLowerCase()).join('; ')}.`
      : null;
  return (
    <article
      aria-labelledby="clock-card-title"
      className="flex h-full flex-col"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onClose();
        }
      }}
    >
      <header className="border-b border-rule pb-4">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm font-semibold" style={{ color: a.color }}>
            {a.label}
            {isPeriod ? '’s turn' : ''}
          </p>
          <button type="button" onClick={onClose} aria-label="Close" className="-me-2 -mt-2 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-ink-2 transition-colors duration-150 hover:bg-table hover:text-ink">
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 3l10 10M13 3L3 13" /></svg>
          </button>
        </div>
        <h2 id="clock-card-title" ref={headingRef} tabIndex={-1} className="display mt-1 text-[2rem] leading-[1.02] text-balance outline-none">
          {isPeriod ? x.title : x.label}
        </h2>
        {isPeriod && <p className="mt-1 text-[0.9375rem] text-ink-2">{x.span}{x.words ? ` · the Act says “${x.words}”` : ''}</p>}
        <p className="mt-3 rounded-xl bg-ink px-3.5 py-2.5 text-[0.9375rem] leading-snug text-paper text-pretty">{status}</p>
      </header>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto py-4 pe-1">
        {isPeriod && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[0.9375rem]">
            <dt className="text-ink-2">Starts</dt>
            <dd>
              {fmt(x.start)} —{' '}
              <button type="button" className="font-semibold underline underline-offset-4" onClick={() => onGo({ kind: 'event', key: `e-${x.trigger}`, e: x.triggerEvent })}>
                {x.triggerEvent.short.toLowerCase()}
              </button>
              {x.triggerEvent.basis === 'assumed' ? ' (assumed date)' : x.triggerEvent.basis === 'law' ? ' (by the Act)' : ''}
            </dd>
            <dt className="text-ink-2">Deadline</dt>
            <dd className="font-semibold">{fmt(x.end)}</dd>
            {x.extension && (
              <>
                <dt className="text-ink-2">If extended</dt>
                <dd>{fmt(x.extension.end)} — {x.extension.note}</dd>
              </>
            )}
            <dt className="text-ink-2">At the deadline</dt>
            <dd>{EDGE[x.edge]}</dd>
          </dl>
        )}
        <section>
          <h3 className="text-sm font-semibold">What the Act says · {x.text.cite}</h3>
          <p className="law mt-1.5 rounded-xl bg-night px-4 py-3 text-[0.9375rem] leading-relaxed text-[#e8eaee]">{x.text.text}</p>
        </section>
        {isPeriod && x.edgeText && (
          <section>
            <h3 className="text-sm font-semibold">If the deadline passes · {x.edgeText.cite}</h3>
            <p className="law mt-1.5 rounded-xl bg-night px-4 py-3 text-[0.9375rem] leading-relaxed text-[#e8eaee]">{x.edgeText.text}</p>
          </section>
        )}
        {x.alsoText && (
          <section>
            <h3 className="text-sm font-semibold">Also · {x.alsoText.cite}</h3>
            <p className="law mt-1.5 text-[0.9375rem] leading-relaxed text-ink-2">{x.alsoText.text}</p>
          </section>
        )}
        {!isPeriod && x.before && (
          <section>
            <h3 className="text-sm font-semibold">Before this · {x.before.cite}</h3>
            <p className="law mt-1.5 text-[0.9375rem] leading-relaxed text-ink-2">{x.before.one}</p>
          </section>
        )}
        {next && (
          <section>
            <h3 className="text-sm font-semibold">What comes next</h3>
            <p className="mt-1 text-[0.9375rem] text-pretty">{next}</p>
          </section>
        )}
        {!isPeriod && x.settable && (
          <section className="rounded-xl bg-table px-4 py-3">
            <label className="block text-sm font-semibold" htmlFor={`set-${x.id}`}>
              When did this actually happen?
            </label>
            <p className="text-[0.8125rem] text-ink-2 text-pretty">{x.assumption ?? x.settable.hint} {x.assumption ? x.settable.hint : ''}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input id={`set-${x.id}`} type="date" min={iso(x.settable.min)} max={iso(x.settable.max)} value={x.basis === 'set' ? iso(x.at) : ''} onChange={(e) => onSet(x.id, e.target.value ? Date.parse(`${e.target.value}T00:00:00Z`) : null)} className="h-11 rounded-lg border-2 border-line bg-paper px-3 text-[1rem]" />
              {x.basis === 'set' && (
                <button type="button" onClick={() => onSet(x.id, null)} className="min-h-11 rounded-full px-3 text-sm font-semibold underline underline-offset-4">
                  Use the assumption again
                </button>
              )}
            </div>
          </section>
        )}
        <p className="border-t border-rule pt-3 text-[0.8125rem] text-ink-2 text-pretty">
          The Consumer Protection Act, 2019 — {src.detail}. SRC-CPA-2019-GAZ: {src.status} The Act’s periods are what the law provides, not a promise
          about any case. Not legal advice.
        </p>
      </div>
    </article>
  );
});

const VIEWS = [
  ['follow', 'Follow today'],
  ['whole', 'Whole procedure'],
  ['plan', 'Plan'],
];

/** `views`: the views a host allows (the product leaves out the retired whole-procedure overview). */
export default function ComplaintClock({ views: allowed = null } = {}) {
  const views = allowed ? VIEWS.filter(([k]) => allowed.includes(k)) : VIEWS;
  const reduced = useReducedMotion();
  const id = useId();
  const [filed, setFiled] = useState(EXAMPLE.filed);
  const [testing, setTesting] = useState(false);
  const [set, setSet] = useState({});
  const clock = useMemo(() => buildClock({ filed, testing, set }), [filed, testing, set]);
  const [t, setT] = useState(EXAMPLE.today);
  const [view, setView] = useState('follow');
  const [focus, setFocus] = useState(null);
  const [query, setQuery] = useState('');
  const [openResults, setOpenResults] = useState(false);
  const [scene, setScene] = useState(null);
  const [safe, setSafe] = useState(null);
  const lastSafe = useRef(null);
  const [note, setNote] = useState('');
  const [announce, setAnnounce] = useState('');
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 1024px)').matches);
  const stage = useRef(null);
  const host = useRef(null);
  const questionRef = useRef(null);
  const controlsRef = useRef(null);
  const bottomRef = useRef(null);
  const cardHeading = useRef(null);
  const plan = usePlanProjector(stage, clock, safe);
  const projector = view === 'plan' ? plan : scene;
  const tLater = useDeferredValue(t);
  const where = whereAmI(clock, t);
  const results = useMemo(() => searchClock(clock, query), [clock, query]);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  // The 3D world: loaded only if WebGL works; otherwise the Plan is the view.
  useEffect(() => {
    if (view === 'plan') return undefined;
    if (!webglAvailable()) {
      setNote('This browser could not start 3D graphics, so the procedure is shown as a Plan. It holds the same periods, deadlines and texts.');
      setView('plan');
      return undefined;
    }
    let live = true;
    let ro;
    import('./ClockScene.js')
      .then(({ ClockScene }) => {
        if (!live || !host.current) return;
        const s = new ClockScene(host.current, { mobile: window.innerWidth < 760 });
        s.setReduced(reduced);
        s.resize();
        s.setMode(view);
        s.setClock(clock, { instant: true });
        s.setDate(t, { instant: true });
        window.__clock = s; // research hooks: tests read the scene; the measurement reads its start time
        window.__clockReadyAt = performance.now();
        ro = new ResizeObserver(() => s.resize());
        ro.observe(host.current);
        setScene(s);
      })
      .catch(() => {
        setNote('The 3D module could not be loaded, so the procedure is shown as a Plan.');
        setView('plan');
      });
    return () => {
      live = false;
      ro?.disconnect();
      setScene((s) => {
        s?.dispose();
        return null;
      });
    };
  }, [view === 'plan']); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => scene?.setReduced(reduced), [scene, reduced]);
  useEffect(() => {
    if (scene && view !== 'plan') scene.setMode(view);
  }, [scene, view]);
  useEffect(() => {
    if (scene && scene.clock !== clock) scene.setClock(clock, { instant: reduced });
  }, [scene, clock, reduced]);
  useEffect(() => {
    scene?.setFocus(focus ? scene.items.find((i) => i.key === focus.key) ?? null : null);
  }, [scene, focus, clock]);

  // Safe areas from the real overlays, so the scene never sits under the question or the controls.
  useLayoutEffect(() => {
    if (!stage.current) return undefined;
    const measure = () => {
      const S = stage.current.getBoundingClientRect();
      const bottomOf = (r) => (r.current ? r.current.getBoundingClientRect().bottom - S.top : 0);
      const narrow = S.width < 640;
      // Under the question (and the controls, on wide screens) sits the time rail for the today handle (52 px).
      const top = Math.max(bottomOf(questionRef), S.width >= 1024 ? bottomOf(controlsRef) : 0) + 12 + 52;
      const bottom = bottomRef.current && S.width >= 640 ? S.bottom - bottomRef.current.getBoundingClientRect().top + 24 : 30;
      const m = { l: narrow ? 14 : 32, r: narrow ? 14 : focus && S.width >= 1024 ? Math.min(560, S.width * 0.44) : 32, t: Math.round(top), b: Math.round(bottom) };
      // Reframe only for a real change of the overlays, not for a pixel of text reflow.
      const old = lastSafe.current;
      const same = old && old.l === m.l && old.r === m.r && Math.abs(old.t - m.t) < 4 && Math.abs(old.b - m.b) < 4;
      if (!same) {
        lastSafe.current = m;
        setSafe(m);
      }
      if (scene && scene.safe !== lastSafe.current) scene.setSafe(lastSafe.current);
    };
    measure();
    const ro = new ResizeObserver(measure);
    for (const r of [stage, questionRef, controlsRef, bottomRef]) if (r.current) ro.observe(r.current);
    return () => ro.disconnect();
  }, [scene, focus, view]);

  // A drag sets an absolute date from where it began, so pointer moves are coalesced: one update per frame at most.
  const pendingDrag = useRef(null);
  const changeDate = useCallback(
    (v, { drag = false } = {}) => {
      if (!drag) {
        setT(v);
        scene?.setDate(v, { instant: reduced });
        return;
      }
      const first = pendingDrag.current == null;
      pendingDrag.current = v;
      if (first)
        requestAnimationFrame(() => {
          const x = pendingDrag.current;
          pendingDrag.current = null;
          setT(x);
          scene?.setDate(x, { instant: true });
        });
    },
    [scene, reduced],
  );
  useEffect(() => {
    const k = setTimeout(() => setAnnounce(`${fmt(t)}, day ${daysBetween(clock.filed, t)}. ${whereAmI(clock, t).text}`), 450);
    return () => clearTimeout(k);
  }, [t, clock]);

  const inspect = useCallback((item) => {
    setFocus(item);
    if (item) requestAnimationFrame(() => cardHeading.current?.focus({ preventScroll: true }));
  }, []);
  // Closing returns focus to the world, where the reader was before opening.
  const closeCard = useCallback(() => {
    inspect(null);
    stage.current?.focus({ preventScroll: true });
  }, [inspect]);
  const onSet = useCallback((eventId, value) => setSet((s) => ({ ...s, [eventId]: value ?? undefined })), []);
  const goTo = useCallback(
    (item) => {
      inspect(item);
      const at = item.kind === 'period' ? clock.periods.find((p) => p.id === item.p.id)?.start : clock.ev[item.e.id]?.at;
      if (at != null) changeDate(at);
    },
    [inspect, clock, changeDate],
  );

  const choose = (r) => {
    setOpenResults(false);
    goTo(r.kind === 'period' ? { kind: 'period', key: `p-${r.item.id}`, p: r.item } : { kind: 'event', key: `e-${r.item.id}`, e: r.item });
  };

  // Key moments: the events and deadlines, in order; each is a jump.
  const moments = useMemo(() => {
    const m = [
      ...clock.events.map((e) => ({ t: e.at, label: e.short, assumed: e.basis === 'assumed', go: { kind: 'event', key: `e-${e.id}`, e } })),
      ...clock.periods.map((p) => ({ t: p.end, label: p.short, go: { kind: 'period', key: `p-${p.id}`, p } })),
    ];
    return m.sort((a, b) => a.t - b.t);
  }, [clock]);

  // ---------- pointer: grab the world to move through time; pick a period or an event ----------
  const ptr = useRef(null);
  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    ptr.current = { x: e.clientX, y: e.clientY, t, moved: false, dpp: projector?.daysPerPixel() ?? 0.3 };
  };
  const onPointerMove = (e) => {
    const P = ptr.current;
    if (!P) return;
    const dx = e.clientX - P.x;
    if (Math.abs(dx) + Math.abs(e.clientY - P.y) > 4) P.moved = true;
    // Follow mode: you pull the timeline; dragging left brings the future to you. Other views: the plane follows.
    const dir = view === 'follow' ? -1 : 1;
    if (P.moved) changeDate(Math.max(clock.start, Math.min(clock.end, Math.round((P.t + dir * dx * P.dpp * DAY) / DAY) * DAY)), { drag: true });
  };
  const onPointerUp = (e) => {
    const P = ptr.current;
    ptr.current = null;
    if (!P || P.moved || !scene || view === 'plan') return;
    const r = e.currentTarget.getBoundingClientRect();
    const hit = scene.pick(e.clientX - r.left, e.clientY - r.top);
    inspect(hit ? (hit.kind === 'period' ? { kind: 'period', key: hit.key, p: hit.p } : { kind: 'event', key: hit.key, e: hit.e }) : null);
  };

  const onKeyDown = (e) => {
    // The world's keys act only on the world itself, never on keys typed into a field or a control inside it.
    if (e.target !== e.currentTarget) return;
    const step = (dir) => {
      const list = moments.map((m) => m.t);
      const next = dir > 0 ? list.find((x) => x > t + DAY / 2) : [...list].reverse().find((x) => x < t - DAY / 2);
      if (next != null) changeDate(next);
    };
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      step(1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      step(-1);
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      changeDate(Math.max(clock.start, Math.min(clock.end, t + (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 7 : 1) * DAY)));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const p = where.period;
      if (p) inspect({ kind: 'period', key: `p-${p.id}`, p });
    } else if (e.key === 'Escape') inspect(null);
  };

  const day = daysBetween(clock.filed, t);
  const lab = /lab|test|sample|analys/i.test(query) && !testing;

  return (
    <div>
      <section aria-label="The procedure" className="relative bg-[#e9edf2]">
        <div
          ref={stage}
          role="group"
          aria-roledescription="deadline world"
          aria-label="The complaint procedure. Left and right arrows move today by a day (with Shift, a week); up and down arrows jump to the previous or next key moment; Enter opens the period that matters now; Escape closes it."
          tabIndex={0}
          onKeyDown={onKeyDown}
          className="relative h-[calc(100svh-9.5rem)] min-h-[38rem] overflow-hidden outline-none focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-focus max-sm:h-[calc(100svh-10rem)] max-sm:min-h-[32rem]"
        >
          <div ref={host} className="absolute inset-0 cursor-grab active:cursor-grabbing" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={() => (ptr.current = null)}>
            {view === 'plan' && <ClockPlan clock={clock} t={t} projector={plan} focus={focus} onPick={inspect} />}
          </div>
          {view !== 'plan' && scene && <ClockLabels sc={scene} clock={clock} t={t} focus={focus} />}
          {projector && <TodayHandle projector={projector} t={t} clock={clock} onChange={changeDate} rail={safe ? safe.t - 8 : null} label="Today: move it along the procedure" />}
          {view !== 'plan' && !scene && !note && <p className="absolute inset-0 flex items-center justify-center text-ink-2">Building the procedure…</p>}

          {/* The question, answered for today */}
          <div ref={questionRef} className="pointer-events-none absolute start-[max(1rem,3vw)] top-5 max-w-[min(44rem,58vw)] max-sm:max-w-[calc(100%-2rem)] sm:top-7">
            <p className="text-[0.8125rem] font-semibold text-ink-2">
              Filed on {fmt(clock.filed)} · District Commission, goods{testing ? ' needing a laboratory test' : ''}
            </p>
            <h2 className="display mt-1 text-[clamp(1.75rem,3.6vw,3.25rem)] leading-[0.98] text-balance">
              Where are you on <span className="underline decoration-[#1d4ed8]/50 decoration-2 underline-offset-[6px]">{fmt(t)}</span>?
            </h2>
            {/* Room for three lines is kept, so the framing below does not move when the sentence changes length. */}
            <p data-answer className="mt-2 min-h-[4.125rem] max-w-[40rem] text-[1rem] leading-snug text-pretty max-sm:min-h-[3.9rem] max-sm:text-[0.9375rem]">
              <span className="font-semibold tabular">{day >= 0 ? `Day ${day}.` : ''}</span> {where.text}
            </p>
            {note && (
              <p role="status" className="mt-2 max-w-[40rem] rounded-lg bg-paper/90 px-3 py-1.5 text-[0.8125rem] text-pretty">
                {note}
              </p>
            )}
            {wide && (
              <div className="mt-2">
                <Legend />
              </div>
            )}
          </div>

          {/* Controls: search, how to look, the facts of the case */}
          {wide && (
          <div className="absolute end-[max(1rem,2vw)] top-5 z-10 flex w-[22rem] flex-col items-stretch gap-2 sm:top-7">
            <div ref={controlsRef} className="flex flex-col gap-2">
              <ClockSearch id={id} query={query} setQuery={setQuery} results={results} open={openResults} setOpen={setOpenResults} onChoose={choose} lab={lab} onLab={() => setTesting(true)} />
              <div className="flex justify-end">
                <Choice legend="View" name={`${id}-view`} value={view} onChange={(v) => { setNote(''); setView(v); }} options={views} />
              </div>
            </div>
            <Facts idp={id} clock={clock} set={set} testing={testing} setTesting={setTesting} filed={filed} setFiled={setFiled} onSet={onSet} onReset={() => { setSet({}); setFiled(EXAMPLE.filed); setTesting(false); }} />
          </div>
          )}

          {/* Key moments: each one moves today there */}
          <nav ref={bottomRef} aria-label="Key moments" className="absolute start-[max(1rem,3vw)] end-[max(1rem,2vw)] bottom-3 max-sm:hidden">
            <ol className="flex flex-wrap gap-1">
              {moments.map((m) => (
                <li key={m.label + m.t}>
                  <button type="button" aria-label={`${fmt(m.t)}: ${m.label}${m.assumed ? ' (assumed date)' : ''}`} aria-current={Math.abs(m.t - t) < DAY / 2 ? 'date' : undefined} onClick={() => goTo(m.go)} className={`flex min-h-9 items-center gap-1.5 rounded-full px-2.5 text-[0.75rem] font-semibold whitespace-nowrap transition-colors duration-150 ${Math.abs(m.t - t) < DAY / 2 ? 'bg-ink text-paper' : 'bg-paper/90 text-ink hover:bg-paper'}`}>
                    <span className="tabular opacity-70">{fmtShort(m.t)}</span>
                    <span className={m.assumed ? 'italic' : ''}>{m.label}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>

          {focus && wide && (
            <div className="absolute end-[max(1rem,2vw)] top-[11.75rem] bottom-16 w-[min(32rem,42vw)] rounded-2xl bg-paper p-5 text-ink shadow-[0_24px_80px_-24px_rgb(21_23_28/0.45)]">
              <ClockCard item={focus} clock={clock} t={tLater} onSet={onSet} onClose={closeCard} onGo={goTo} headingRef={cardHeading} />
            </div>
          )}
          <p className="sr-only" aria-live="polite">
            {announce}
          </p>
        </div>
      </section>

      {/* Below the stage on smaller screens */}
      {!wide && (
      <div className="bg-[#e9edf2] px-4 pb-4">
        <div className="mt-3 flex flex-col gap-2">
          <ClockSearch id={`${id}-m`} query={query} setQuery={setQuery} results={results} open={openResults} setOpen={setOpenResults} onChoose={choose} lab={lab} onLab={() => setTesting(true)} />
          <Choice legend="View" name={`${id}-view-m`} value={view} onChange={(v) => { setNote(''); setView(v); }} options={views} />
          <nav aria-label="Key moments" className="sm:hidden">
            <ol className="flex flex-wrap gap-1">
              {moments.map((m) => (
                <li key={m.label + m.t}>
                  <button type="button" aria-label={`${fmt(m.t)}: ${m.label}${m.assumed ? ' (assumed date)' : ''}`} onClick={() => goTo(m.go)} className="flex min-h-10 items-center gap-1.5 rounded-full bg-paper px-3 text-[0.8125rem] font-semibold">
                    <span className="tabular opacity-70">{fmtShort(m.t)}</span> {m.label}
                  </button>
                </li>
              ))}
            </ol>
          </nav>
          <Facts idp={`${id}-m`} clock={clock} set={set} testing={testing} setTesting={setTesting} filed={filed} setFiled={setFiled} onSet={onSet} onReset={() => { setSet({}); setFiled(EXAMPLE.filed); setTesting(false); }} />
          <Legend />
        </div>
        {focus && !wide && (
          <div className="mt-4 rounded-2xl bg-paper p-4 text-ink">
            <ClockCard item={focus} clock={clock} t={tLater} onSet={onSet} onClose={closeCard} onGo={goTo} headingRef={cardHeading} />
          </div>
        )}
      </div>
      )}

      <ProcedureAsText clock={clock} t={tLater} onRead={(item) => { goTo(item); stage.current?.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' }); }} />
    </div>
  );
}

const ClockSearch = memo(function ClockSearch({ id, query, setQuery, results, open, setOpen, onChoose, lab, onLab }) {
  const [active, setActive] = useState(0);
  const shown = open && query.trim().length >= 2;
  return (
    <div className="relative">
      <label htmlFor={`${id}-q`} className="sr-only">
        Find a deadline, a step or a phrase
      </label>
      <input
        id={`${id}-q`}
        type="search"
        role="combobox"
        aria-expanded={shown}
        aria-controls={`${id}-results`}
        aria-activedescendant={shown && results.length ? `${id}-r${active}` : undefined}
        aria-autocomplete="list"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActive((a) => Math.min(results.length - 1, a + 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((a) => Math.max(0, a - 1));
          } else if (e.key === 'Enter' && results[active]) {
            e.preventDefault();
            onChoose(results[active]);
          } else if (e.key === 'Escape') {
            if (shown) setOpen(false);
            else setQuery('');
          }
        }}
        placeholder="Find: appeal, reply, deemed, sufficient cause…"
        className="h-11 w-full rounded-full border-0 bg-paper px-4 text-[1rem] shadow-[inset_0_0_0_1.5px_var(--color-line)] placeholder:text-ink-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
      />
      {shown && (
        <div id={`${id}-results`} role="listbox" aria-label="Places in the procedure" className="absolute inset-x-0 top-12 z-20 max-h-[22rem] overflow-y-auto rounded-2xl bg-paper p-1.5 shadow-[0_18px_50px_-12px_rgb(21_23_28/0.4)]">
          {results.length ? (
            results.slice(0, 10).map((r, i) => (
              <button key={r.kind + r.item.id} id={`${id}-r${i}`} role="option" aria-selected={i === active} type="button" onPointerEnter={() => setActive(i)} onClick={() => onChoose(r)} className={`block w-full rounded-xl px-3 py-2 text-start transition-colors duration-100 ${i === active ? 'bg-table' : ''}`}>
                <span className="font-semibold">{r.kind === 'period' ? r.item.title : r.item.label}</span>
                <span className="block text-[0.8125rem] text-ink-2">
                  {r.kind === 'period' ? `${actor(r.item.actor).label} · until ${fmt(r.item.end)} · ${r.item.text.cite}` : `${fmt(r.item.at)}${r.item.basis === 'assumed' ? ' (assumed)' : ''} · ${r.item.text.cite}`}
                </span>
              </button>
            ))
          ) : (
            <p className="px-3 py-2.5 text-[0.9375rem] text-pretty">Nothing in this procedure mentions “{query.trim()}”. It covers CPA 2019 ss. 35–41: filing, admission, the opposite party’s version, a laboratory test, the decision, review and appeal.</p>
          )}
          {lab && (
            <button type="button" onClick={onLab} className="mt-1 block w-full rounded-xl bg-table px-3 py-2 text-start text-[0.875rem] font-semibold">
              Add a laboratory test to this case (the goods need testing)
            </button>
          )}
        </div>
      )}
    </div>
  );
});

/** The facts of the case: what actually happened. Empty fields use the Act's periods (and say so in the world). */
const Facts = memo(function Facts({ idp, clock, set, testing, setTesting, filed, setFiled, onSet, onReset }) {
  const rows = [
    ['admitted', 'Admitted on'],
    ['referred', 'Sent to the opposite party on'],
    ['received', 'Notice received on'],
    ...(testing ? [['labReferred', 'Sample sent to a laboratory on']] : []),
    ['order', 'Order passed on'],
  ];
  return (
    <details className="rounded-2xl bg-paper/95 shadow-[inset_0_0_0_1px_var(--color-rule)] open:pb-3">
      <summary className="flex min-h-11 cursor-pointer items-center justify-between px-4 text-[0.9375rem] font-semibold">What has actually happened?</summary>
      <div className="space-y-2 px-4 text-[0.875rem]">
        <p className="text-ink-2 text-pretty">Enter a date and every deadline that counts from it moves. Leave a field empty and the Act’s period is used, drawn as an assumption.</p>
        <label className="flex items-center justify-between gap-3">
          <span>Filed on</span>
          <input type="date" value={iso(filed)} onChange={(e) => e.target.value && setFiled(Date.parse(`${e.target.value}T00:00:00Z`))} className="h-10 rounded-lg border-2 border-line bg-paper px-2" />
        </label>
        {rows.map(([k, label]) => {
          const e = clock.ev[k];
          // An entered date the procedure cannot use stays in the field, marked, with the range that would work.
          const rejected = set[k] != null && e.basis !== 'set';
          const err = `${idp}-${k}-err`;
          return (
            <div key={k}>
              <label className="flex items-center justify-between gap-3">
                <span>
                  {label}
                  {e.basis !== 'set' && <span className="block text-[0.75rem] text-ink-2">{e.basis === 'law' ? `deemed: ${fmtShort(e.at)}` : `assumed: ${fmtShort(e.at)}`}</span>}
                </span>
                <input type="date" min={iso(e.settable.min)} max={iso(e.settable.max)} value={set[k] != null ? iso(set[k]) : ''} aria-invalid={rejected || undefined} aria-describedby={rejected ? err : undefined} onChange={(ev) => onSet(k, ev.target.value ? Date.parse(`${ev.target.value}T00:00:00Z`) : null)} className={`h-10 rounded-lg border-2 bg-paper px-2 ${rejected ? 'border-ink border-dashed' : 'border-line'}`} />
              </label>
              {rejected && (
                <p id={err} className="mt-1 text-[0.8125rem] text-pretty">
                  <span className="font-semibold">Not used.</span> Choose a date from {fmt(e.settable.min)} to {fmt(e.settable.max)}; until then the {e.basis === 'law' ? 'date fixed by the Act' : 'assumption'} stays.
                </p>
              )}
            </div>
          );
        })}
        <label className="flex min-h-10 items-center gap-2.5">
          <input type="checkbox" className="size-4 accent-ink" checked={testing} onChange={(e) => setTesting(e.target.checked)} />
          The goods need a laboratory test
        </label>
        <button type="button" onClick={onReset} className="min-h-10 text-sm font-semibold underline underline-offset-4">
          Back to the example
        </button>
      </div>
    </details>
  );
});

/** The accessible equivalent: every period, whose turn, how it starts, its deadline and edge, and its state today. */
const ProcedureAsText = memo(function ProcedureAsText({ clock, t, onRead }) {
  return (
    <section aria-labelledby="clock-text" className="mx-auto max-w-[96rem] px-4 py-10 sm:px-6">
      <h2 id="clock-text" className="display text-[2rem] leading-none">
        The procedure as text
      </h2>
      <p className="mt-2 max-w-3xl text-ink-2 text-pretty">
        Every period in the procedure, who must act, what starts it, its deadline and what the Act says happens there, and its state on {fmt(t)}. The
        same information as the space above, without graphics.
      </p>
      <div className="mt-5 overflow-x-auto" role="region" aria-label="The procedure as a table (scrolls sideways)" tabIndex={0}>
        <table className="w-full min-w-[52rem] text-[0.9375rem]">
          <thead>
            <tr className="text-ink-2">
              <th scope="col" className="py-2 pe-4 text-start font-semibold">Period</th>
              <th scope="col" className="py-2 pe-4 text-start font-semibold">Starts</th>
              <th scope="col" className="py-2 pe-4 text-start font-semibold">Deadline</th>
              <th scope="col" className="py-2 pe-4 text-start font-semibold">At the deadline</th>
              <th scope="col" className="py-2 text-start font-semibold">On {fmt(t)}</th>
            </tr>
          </thead>
          <tbody>
            {clock.periods.map((p) => (
              <tr key={p.id} className="border-t border-rule align-top">
                <th scope="row" className="py-2.5 pe-4 text-start font-normal">
                  <button type="button" onClick={() => onRead({ kind: 'period', key: `p-${p.id}`, p })} className="inline-flex min-h-7 items-center text-start font-semibold underline underline-offset-4">
                    {p.title}
                  </button>
                  <span className="block text-sm text-ink-2">
                    {actor(p.actor).label} · {p.text.cite}
                  </span>
                </th>
                <td className="py-2.5 pe-4">
                  {fmt(p.start)} — {p.triggerEvent.short.toLowerCase()}
                  {p.triggerEvent.basis === 'assumed' ? ' (assumed date)' : p.triggerEvent.basis === 'law' ? ' (by the Act)' : ''}
                </td>
                <td className="py-2.5 pe-4">
                  {fmt(p.end)}
                  {p.extension ? `, or ${fmt(p.extension.end)} if extended` : ''}
                  {p.words ? ` (“${p.words}”)` : ''}
                </td>
                <td className="py-2.5 pe-4">
                  {EDGE[p.edge]}
                  {p.edgeText ? ` (${p.edgeText.cite})` : ''}
                </td>
                <td className="py-2.5">{STATE[periodState(p, t)]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 max-w-3xl text-sm text-ink-2 text-pretty">
        Assumed dates are the latest day the Act’s period allows, or a timing the Act does not state (delivery of the notice; when a sample goes to a
        laboratory); enter the real dates under “What has actually happened?”. Passages are verbatim from the registered Gazette copy of the Consumer
        Protection Act, 2019 (verification pending; later amendments not yet checked, V-09). Not legal advice.
      </p>
    </section>
  );
});
