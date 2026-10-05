import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { Draggable } from 'gsap/Draggable';
import { LANES, PASSAGES, buildProcedure } from '../../data/procedure.js';
import { useReducedMotion } from '../../lab/motion.js';

gsap.registerPlugin(Draggable);

const LANE_COLOR = { you: 'var(--color-k-right)', commission: 'var(--color-ink)', other: 'var(--color-exclude)', lab: 'var(--color-except)' };
const LANE_H = 76;
const TOP = 40;

function useWidth(ref) {
  const [w, setW] = useState(900);
  useLayoutEffect(() => {
    if (!ref.current) return undefined;
    const ro = new ResizeObserver(([e]) => setW(Math.max(300, Math.round(e.contentRect.width))));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

const stateOf = (w, day) => (day < w.start ? 'future' : day > (w.extend ?? w.end) || (w.start === w.end && day > w.end + 0.5) ? 'past' : 'active');

/** A ring that fills as a period's days are used. */
function Ring({ used, total, color }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  const f = total > 0 ? Math.min(1, Math.max(0, used / total)) : 1;
  return (
    <svg viewBox="0 0 56 56" className="size-14 shrink-0" aria-hidden="true">
      <circle cx="28" cy="28" r={r} fill="none" stroke="var(--color-rule)" strokeWidth="6" />
      <circle cx="28" cy="28" r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - f)} transform="rotate(-90 28 28)" />
    </svg>
  );
}

export default function ComplaintClock() {
  const reduced = useReducedMotion();
  const id = useId();
  const [testing, setTesting] = useState(false);
  const proc = useMemo(() => buildProcedure({ testing }), [testing]);
  const lanes = LANES.filter((l) => !l.testingOnly || testing);
  const [day, setDay] = useState(0);
  const [playing, setPlaying] = useState(false);
  const proxy = useRef({ day: 0 });
  const tween = useRef(null);
  const stageRef = useRef(null);
  const handleRef = useRef(null);
  const drag = useRef(null);
  const width = useWidth(stageRef);
  const narrow = width < 640;
  const LEFT = narrow ? 84 : 176;
  const plotW = width - LEFT - (narrow ? 12 : 28);
  const xOf = useCallback((d) => LEFT + (d / proc.end) * plotW, [LEFT, plotW, proc.end]);
  // Pack overlapping windows of one lane into rows, so none hides another.
  const rows = useMemo(() => {
    const r = {};
    const ends = {};
    for (const w of proc.windows) {
      const lane = ends[w.actor] ?? (ends[w.actor] = []);
      let row = lane.findIndex((e) => e <= w.start);
      if (row === -1) {
        row = lane.length;
        lane.push(0);
      }
      lane[row] = (w.extend ?? w.end) + (w.start === w.end ? 0.01 : 0);
      r[w.id] = row;
    }
    return r;
  }, [proc.windows]);
  const height = TOP + lanes.length * LANE_H + 28;

  const goTo = useCallback(
    (target, { duration = 0.5, ease = 'power2.inOut' } = {}) => {
      tween.current?.kill();
      const to = Math.max(0, Math.min(proc.end, target));
      tween.current = gsap.to(proxy.current, {
        day: to,
        duration: reduced ? 0 : duration,
        ease,
        onUpdate: () => setDay(proxy.current.day),
        onComplete: () => setPlaying(false),
      });
    },
    [proc.end, reduced],
  );

  // Draggable playhead: the handle owns its transform; the day follows it.
  useEffect(() => {
    if (!handleRef.current) return undefined;
    const [d] = Draggable.create(handleRef.current, {
      type: 'x',
      bounds: { minX: 0, maxX: plotW },
      cursor: 'grab',
      activeCursor: 'grabbing',
      onPress() {
        tween.current?.kill();
        setPlaying(false);
      },
      onDrag() {
        proxy.current.day = (this.x / plotW) * proc.end;
        setDay(proxy.current.day);
      },
    });
    drag.current = d;
    return () => d.kill();
  }, [plotW, proc.end]);

  // Keep the handle where the day is when something else moves it (slider, play, steps).
  useEffect(() => {
    if (!handleRef.current || drag.current?.isDragging) return;
    gsap.set(handleRef.current, { x: (day / proc.end) * plotW });
    drag.current?.update();
  }, [day, plotW, proc.end]);

  // The procedure changed shape (a lab test was added or removed): keep the same day.
  useEffect(() => {
    proxy.current.day = Math.min(proxy.current.day, proc.end);
    setDay(proxy.current.day);
  }, [proc.end]);

  function play() {
    if (playing) {
      tween.current?.kill();
      setPlaying(false);
      return;
    }
    const from = day >= proc.end - 1 ? 0 : day;
    proxy.current.day = from;
    setPlaying(true);
    goTo(proc.end, { duration: (proc.end - from) / 32, ease: 'none' });
  }

  const marks = [...new Set(proc.windows.flatMap((w) => [w.start, w.end, w.extend].filter((v) => v !== undefined)))].sort((a, b) => a - b);
  const step = (dir) => {
    const d = Math.round(day);
    const next = dir > 0 ? marks.find((m) => m > d) : [...marks].reverse().find((m) => m < d);
    if (next !== undefined) goTo(next, { duration: 0.6 });
  };

  const today = Math.round(day);
  const active = proc.windows.filter((w) => stateOf(w, day) === 'active');
  const lapsed = proc.windows.filter((w) => w.ifNot && day > (w.extend ?? w.end) && day <= (w.extend ?? w.end) + 10);

  return (
    <div className="border-y border-rule bg-table/60">
      <div className="mx-auto max-w-[96rem] px-4 py-8 sm:px-6 lg:py-12">
        {/* Controls */}
        <div className="flex flex-wrap items-end gap-x-10 gap-y-5">
          <div>
            <p className="text-sm font-semibold text-ink-2">Days since you filed</p>
            <p className="display-tight text-[4.5rem] leading-none tabular sm:text-[6rem]" aria-live="off">
              Day {today}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => step(-1)} className="min-h-11 rounded-full bg-paper px-4 font-semibold shadow-[inset_0_0_0_1.5px_var(--color-line)] hover:bg-table">
              Previous event
            </button>
            <button type="button" onClick={play} disabled={reduced} className="min-h-11 rounded-full bg-ink px-5 font-semibold text-paper disabled:opacity-50">
              {playing ? 'Pause' : day >= proc.end - 1 ? 'Play again' : 'Play the procedure'}
            </button>
            <button type="button" onClick={() => step(1)} className="min-h-11 rounded-full bg-paper px-4 font-semibold shadow-[inset_0_0_0_1.5px_var(--color-line)] hover:bg-table">
              Next event
            </button>
          </div>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-full bg-paper px-4 shadow-[inset_0_0_0_1.5px_var(--color-line)]">
            <input type="checkbox" className="size-4 accent-ink" checked={testing} onChange={(e) => setTesting(e.target.checked)} />
            <span className="font-semibold">The goods need a laboratory test</span>
          </label>
        </div>
        <label htmlFor={`${id}-day`} className="mt-6 block text-sm font-semibold">
          Move through the days
        </label>
        <input
          id={`${id}-day`}
          type="range"
          min="0"
          max={proc.end}
          step="1"
          value={today}
          onChange={(e) => {
            tween.current?.kill();
            setPlaying(false);
            proxy.current.day = Number(e.target.value);
            setDay(proxy.current.day);
          }}
          aria-valuetext={`Day ${today}`}
          className="mt-1 h-11 w-full accent-ink"
        />

        {/* The stage: lanes, windows, the playhead */}
        <div ref={stageRef} className="mt-4 overflow-hidden rounded-[1.75rem] bg-paper shadow-[0_1px_2px_rgb(0_0_0/0.06),0_18px_48px_-24px_rgb(21_23_28/0.25)]">
          <svg width={width} height={height} className="block" aria-hidden="true">
            {lanes.map((lane, i) => (
              <g key={lane.id}>
                <rect x="0" y={TOP + i * LANE_H} width={width} height={LANE_H} fill={i % 2 ? 'var(--color-paper)' : '#f6f7f9'} />
                <text x={narrow ? 10 : 18} y={TOP + i * LANE_H + LANE_H / 2 + 5} fontSize={narrow ? 12 : 15} fontWeight="600" fill="var(--color-ink)">
                  {narrow ? lane.short : lane.label}
                </text>
              </g>
            ))}
            {/* Month ticks */}
            {Array.from({ length: Math.floor(proc.end / 30) + 1 }, (_, m) => m * 30).map((d) => (
              <g key={d}>
                <line x1={xOf(d)} x2={xOf(d)} y1={TOP - 6} y2={height - 24} stroke="var(--color-rule)" strokeDasharray="2 4" />
                <text x={xOf(d)} y={TOP - 14} textAnchor="middle" fontSize="12" fill="var(--color-ink-2)">
                  {d === 0 ? 'day 0' : `${d}`}
                </text>
              </g>
            ))}
            {proc.windows.map((w) => {
              const lane = lanes.findIndex((l) => l.id === w.actor);
              const row = rows[w.id];
              const y = TOP + lane * LANE_H + (row === 0 ? 10 : 42);
              const st = stateOf(w, day);
              const color = LANE_COLOR[w.actor];
              if (w.start === w.end) {
                return (
                  <g key={w.id}>
                    <circle cx={xOf(w.start)} cy={y + 12} r={st === 'future' ? 7 : 9} fill={st === 'future' ? 'var(--color-paper)' : color} stroke={color} strokeWidth="3" />
                    {!narrow && w.id !== 'file' && (
                      <text x={xOf(w.start) + 14} y={y + 17} fontSize="13" fontWeight="600" fill="var(--color-ink)">
                        {w.short}
                      </text>
                    )}
                  </g>
                );
              }
              const x0 = xOf(w.start);
              const x1 = xOf(w.end);
              const xe = w.extend ? xOf(w.extend) : x1;
              const filled = Math.max(0, Math.min(xe, xOf(day)) - x0);
              return (
                <g key={w.id} opacity={st === 'future' ? 0.55 : 1}>
                  <rect x={x0} y={y} width={x1 - x0} height="24" rx="12" fill="none" stroke={color} strokeWidth="2" />
                  {w.extend && <rect x={x1} y={y + 4} width={xe - x1} height="16" rx="8" fill="none" stroke={color} strokeWidth="2" strokeDasharray="4 4" />}
                  <rect x={x0} y={y} width={filled} height="24" rx="12" fill={color} opacity={st === 'active' ? 0.9 : 0.28} />
                  {x1 - x0 > w.short.length * 7.4 + 18 && (
                    <text x={x0 + 10} y={y + 16.5} fontSize="12.5" fontWeight="600" fill={filled > 70 && st === 'active' ? 'var(--color-paper)' : 'var(--color-ink)'}>
                      {w.short}
                    </text>
                  )}
                </g>
              );
            })}
            <text x={narrow ? 10 : LEFT} y={height - 6} fontSize="11" fill="var(--color-ink-2)">
              {narrow ? 'Days from filing' : 'Days from filing. Each step is placed at the last day its period allows.'}
            </text>
          </svg>
          {/* The draggable playhead sits over the SVG, in the same coordinates. */}
          <div className="relative" style={{ height: 0 }}>
            <div
              ref={handleRef}
              className="absolute touch-none"
              style={{ left: `${LEFT - 22}px`, top: `${-height + 4}px`, width: '44px', height: `${height - 30}px` }}
            >
              <div className="absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2 rounded-full bg-ink" />
              <div className="absolute -top-1 left-1/2 flex h-8 min-w-11 -translate-x-1/2 items-center justify-center rounded-full bg-ink px-2 text-sm font-semibold text-paper tabular shadow-lg">
                {today}
              </div>
            </div>
          </div>
        </div>

        {/* Right now: running clocks, whose turn, what if they don't */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <section aria-labelledby={`${id}-now`} className="rounded-[1.75rem] bg-paper p-5 sm:p-7">
            <h2 id={`${id}-now`} className="display text-3xl">
              On day {today}
            </h2>
            <div aria-live="polite">
              {active.length === 0 ? (
                <p className="mt-3 text-ink-2">No period is running. Move to another day.</p>
              ) : (
                <ul className="mt-4 space-y-4">
                  {active.map((w) => {
                    const end = w.extend ?? w.end;
                    const used = Math.max(0, Math.round(day - w.start));
                    const total = w.end - w.start;
                    const lane = LANES.find((l) => l.id === w.actor);
                    return (
                      <li key={w.id} className="flex gap-4">
                        <Ring used={used} total={total || 1} color={LANE_COLOR[w.actor]} />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink-2">{lane.label}’s turn</p>
                          <p className="text-xl leading-snug font-semibold">{w.title}</p>
                          <p className="mt-0.5 text-ink-2 text-pretty">{w.body}</p>
                          {total > 0 && (
                            <p className="mt-1 text-sm font-semibold tabular">
                              {used <= total ? `${used} of ${total} days used` : `In the extension: day ${used - total} of up to ${end - w.end}`}
                            </p>
                          )}
                          <details className="mt-2">
                            <summary className="min-h-11 cursor-pointer text-sm font-semibold underline underline-offset-4">What the Act says ({PASSAGES[w.passage].cite})</summary>
                            <p className="law mt-2 rounded-xl bg-night px-4 py-3 text-[0.9375rem] leading-relaxed text-[#e8eaee]">{PASSAGES[w.passage].text}</p>
                          </details>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
          <section aria-labelledby={`${id}-ifnot`} className="rounded-[1.75rem] bg-night p-5 text-[#e8eaee] sm:p-7">
            <h2 id={`${id}-ifnot`} className="display text-3xl text-paper">
              And if they don’t?
            </h2>
            <ul className="mt-4 space-y-4">
              {proc.windows
                .filter((w) => w.ifNot)
                .map((w) => {
                  const now = lapsed.includes(w) || active.includes(w);
                  return (
                    <li key={w.id} className={`rounded-xl px-4 py-3 transition-colors ${now ? 'bg-[#2a2f3a]' : ''}`}>
                      <p className="text-sm text-[#aab1bd]">{w.title}</p>
                      <p className="mt-0.5 text-lg leading-snug text-paper">{w.ifNot.text}</p>
                      <p className="mt-1 text-[0.8125rem] text-[#aab1bd]">{PASSAGES[w.ifNot.passage].cite}</p>
                    </li>
                  );
                })}
            </ul>
            <p className="mt-5 text-sm text-[#aab1bd] text-pretty">
              The Act says admissibility is “ordinarily” decided in 21 days and that an “endeavour shall be made” to
              decide in three or five months. These are the law’s periods, not a promise about any case.
            </p>
          </section>
        </div>

        {/* The same procedure as a list: the accessible equivalent, always present. */}
        <section aria-labelledby={`${id}-list`} className="mt-6 rounded-[1.75rem] bg-paper p-5 sm:p-7">
          <h2 id={`${id}-list`} className="display text-3xl">
            The whole procedure, in order
          </h2>
          <ol className="mt-4 grid gap-x-8 gap-y-3 md:grid-cols-2">
            {proc.windows.map((w) => {
              const st = stateOf(w, day);
              return (
                <li key={w.id} className="flex gap-3">
                  <span className="mt-0.5 w-24 shrink-0 text-sm font-semibold text-ink-2 tabular">
                    {w.start === w.end ? `Day ${w.start}` : `Day ${w.start}–${w.extend ?? w.end}`}
                  </span>
                  <span>
                    <span className="font-semibold">{w.title}</span>
                    {st === 'active' && <span className="ms-2 rounded-full bg-ink px-2 py-0.5 text-xs font-semibold text-paper">Now</span>}
                    <span className="block text-sm text-ink-2">{LANES.find((l) => l.id === w.actor).label}. {PASSAGES[w.passage].cite}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </div>
  );
}
