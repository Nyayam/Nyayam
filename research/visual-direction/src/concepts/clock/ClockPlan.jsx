// Plan: the same deadline world seen from directly above. One row per actor, time left to right; each period a strip
// from the event that starts it to its gate, spent to the left of today; each gate drawn by what the Act says happens
// there; hatching where time exists only if something not yet known happens; dashed where a date is assumed.
// Precise for reading dates, and the automatic view when WebGL is not available. It exposes the projector interface
// the today handle uses with the 3D scene.
import { useEffect, useMemo, useState } from 'react';
import { ACTORS, DAY, fmtShort, periodState } from './deadlines.js';

const SPENT = '#c4cad3';
const INK = '#15171c';

export function usePlanProjector(host, clock, safe) {
  const [size, setSize] = useState({ w: 1, h: 1 });
  useEffect(() => {
    if (!host.current) return undefined;
    const el = host.current;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [host]);
  return useMemo(() => {
    const narrow = size.w < 640;
    const pad = { l: (safe?.l ?? 32) + (narrow ? 8 : 132), r: (safe?.r ?? 32) + 8, t: safe?.t ?? 180, b: (safe?.b ?? 80) + 22 };
    const span = clock.end - clock.start;
    const x = (t) => pad.l + ((t - clock.start) / span) * (size.w - pad.l - pad.r);
    return {
      size,
      pad,
      x,
      narrow,
      handleAt: (t) => ({ x: x(t), y: pad.t }),
      daysPerPixel: () => span / DAY / Math.max(1, size.w - pad.l - pad.r),
      onRender: () => () => {},
    };
  }, [size, clock, safe]);
}

/** Overlapping periods of one actor take separate slots in its row (review and appeal both run from the order). */
function slots(clock, actors) {
  const out = {};
  const count = {};
  for (const a of actors) {
    const ends = [];
    for (const p of clock.periods.filter((q) => q.actor === a.id).sort((q, r) => q.start - r.start)) {
      let k = ends.findIndex((e) => e <= p.start);
      if (k < 0) k = ends.length;
      ends[k] = p.extension?.end ?? p.end;
      out[p.id] = k;
    }
    count[a.id] = Math.max(1, ends.length);
  }
  return { out, count };
}

export default function ClockPlan({ clock, t, projector, focus, onPick }) {
  const { size, pad, x, narrow } = projector;
  const actors = ACTORS.filter((a) => !a.testingOnly || clock.testing);
  const rowH = Math.max(40, (size.h - pad.t - pad.b) / actors.length);
  const color = Object.fromEntries(ACTORS.map((a) => [a.id, a.color]));
  const { out: slot, count } = slots(clock, actors);
  const row = Object.fromEntries(actors.map((a, i) => [a.id, pad.t + i * rowH]));
  const stripH = Math.min(18, rowH * 0.2);
  // A strip's vertical centre: its slot within its row, leaving the top of the row for labels and events.
  const yOf = (p) => row[p.actor] + rowH * 0.42 + (slot[p.id] - (count[p.actor] - 1) / 2) * (stripH + 22);
  const tx = x(t);
  const dayW = (size.w - pad.l - pad.r) / ((clock.end - clock.start) / DAY);
  const months = [];
  const d = new Date(clock.start);
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + 1);
  while (d.getTime() <= clock.end) {
    months.push(d.getTime());
    d.setUTCMonth(d.getUTCMonth() + 1);
  }
  const related = (key, trigger) => !focus || focus.key === key || (focus.kind === 'event' && trigger === focus.e.id) || (focus.kind === 'period' && key === `e-${focus.p.trigger}`);
  // Short names where they fit before the next strip in the same slot.
  const labelRoom = (p) => {
    const next = clock.periods.filter((q) => q.actor === p.actor && slot[q.id] === slot[p.id] && q.start > p.start).sort((a, b) => a.start - b.start)[0];
    return (next ? x(next.start) : size.w - pad.r) - x(p.start) - 6;
  };
  return (
    <svg width={size.w} height={size.h} className="absolute inset-0 select-none" role="img" aria-label="Plan of the procedure seen from above: one row per actor, each period a strip running to its deadline">
      <defs>
        <pattern id="plan-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
          <rect width="7" height="7" fill="#ffffff" fillOpacity="0.4" />
          <line x1="0" y1="0" x2="0" y2="7" stroke={INK} strokeWidth="1.6" strokeOpacity="0.55" />
        </pattern>
      </defs>
      {actors.map((a, i) => (
        <g key={a.id}>
          <rect x={0} y={row[a.id]} width={size.w} height={rowH} fill={i % 2 ? '#e2e7ed' : '#e9edf2'} />
          <text x={narrow ? pad.l : pad.l - 14} y={narrow ? row[a.id] + 14 : row[a.id] + rowH * 0.42 + 5} textAnchor={narrow ? 'start' : 'end'} fontSize="13" fontWeight="600" fill={a.color}>
            {a.label}
          </text>
        </g>
      ))}
      {months.map((m) => (
        <g key={m}>
          <line x1={x(m)} x2={x(m)} y1={pad.t} y2={pad.t + rowH * actors.length} stroke="#b9c1cc" />
          <text x={x(m) + 4} y={pad.t + rowH * actors.length + 15} fontSize="11" fontWeight="600" fill="#4b5260">
            {fmtShort(m)}
          </text>
        </g>
      ))}
      {clock.periods.map((p) => {
        const key = `p-${p.id}`;
        const st = periodState(p, t);
        const y = yOf(p);
        const xa = x(p.start);
        const xb = x(p.end);
        const cut = Math.max(xa, Math.min(xb, tx));
        const ahead = st === 'running' ? color[p.actor] : st === 'waiting' ? `color-mix(in oklab, ${color[p.actor]} 38%, white)` : SPENT;
        const gate = st === 'passed' || st === 'done' || st === 'extension' ? SPENT : INK;
        const op = related(key, p.trigger) ? 1 : 0.35;
        const gh = stripH + 14;
        const room = labelRoom(p);
        return (
          <g key={p.id} opacity={op} onClick={() => onPick({ kind: 'period', key, p })} className="cursor-pointer">
            {cut > xa && <rect x={xa} y={y - stripH / 2} width={cut - xa} height={stripH} fill={SPENT} />}
            {xb > cut && <rect x={cut} y={y - stripH / 2} width={xb - cut} height={stripH} fill={ahead} />}
            <rect x={xa} y={y - stripH / 2} width={Math.max(1, xb - xa)} height={stripH} fill="none" stroke={INK} strokeOpacity="0.5" strokeDasharray={p.triggerEvent.basis === 'assumed' ? '4 3' : undefined} />
            {p.extension && <rect x={xb} y={y - stripH / 2} width={x(p.extension.end) - xb} height={stripH} fill="url(#plan-hatch)" stroke={color[p.actor]} strokeOpacity="0.6" />}
            {p.edge === 'condonable' && [0, 1, 2].map((k) => <rect key={k} x={xb + k * 10 * dayW} y={y - stripH / 2} width={10 * dayW} height={stripH} fill="url(#plan-hatch)" opacity={0.85 - k * 0.3} />)}
            {p.edge === 'reasons' && clock.ev.order.at > p.end && <rect x={xb} y={y - stripH / 2} width={x(clock.ev.order.at) - xb} height={stripH} fill="url(#plan-hatch)" />}
            {p.edge === 'deemed' || p.edge === 'proceeds' ? (
              <rect x={xb - 2} y={y - gh / 2} width={4} height={gh} fill={gate} />
            ) : p.edge === 'condonable' ? (
              <>
                <rect x={xb - 2} y={y - gh / 2} width={4} height={gh * 0.36} fill={gate} />
                <rect x={xb - 2} y={y + gh / 2 - gh * 0.36} width={4} height={gh * 0.36} fill={gate} />
              </>
            ) : (
              <line x1={xb} x2={xb} y1={y - (p.edge === 'none' ? gh * 0.32 : gh / 2)} y2={y + (p.edge === 'none' ? gh * 0.32 : gh / 2)} stroke={gate} strokeWidth="2" strokeDasharray="3 2" />
            )}
            {st === 'running' && (
              <g>
                <line x1={tx} x2={xb} y1={y + stripH / 2 + 7} y2={y + stripH / 2 + 7} stroke={INK} />
                <line x1={xb} x2={xb} y1={y + stripH / 2 + 3} y2={y + stripH / 2 + 11} stroke={INK} />
              </g>
            )}
            {room > p.short.length * 6.6 && (
              <text x={xa + 3} y={y - stripH / 2 - 5} fontSize="12" fontWeight="600" fill={INK}>
                {p.short}
              </text>
            )}
          </g>
        );
      })}
      {clock.events.map((e) => {
        const key = `e-${e.id}`;
        const op = related(key) ? 1 : 0.35;
        const cy = row[e.actor] + rowH * 0.42 + (count[e.actor] / 2) * (stripH + 22) + 4;
        const assumed = e.basis === 'assumed';
        return (
          <g key={e.id} opacity={op} onClick={() => onPick({ kind: 'event', key, e })} className="cursor-pointer">
            {e.starts.map((p) => (
              <path key={p.id} d={`M${x(e.at)},${cy} C${x(e.at)},${(cy + yOf(p)) / 2} ${x(p.start)},${(cy + yOf(p)) / 2} ${x(p.start)},${yOf(p) + (yOf(p) > cy ? -stripH / 2 : stripH / 2)}`} fill="none" stroke={INK} strokeOpacity="0.55" strokeDasharray={assumed ? '4 3' : undefined} />
            ))}
            <circle cx={x(e.at)} cy={cy} r="6" fill={assumed ? '#ffffff' : e.basis === 'law' ? color[e.actor] : INK} stroke={INK} strokeWidth="2" strokeDasharray={assumed ? '3 2' : undefined} />
          </g>
        );
      })}
      <line x1={tx} x2={tx} y1={pad.t - 4} y2={pad.t + rowH * actors.length} stroke="#1d4ed8" strokeWidth="2" />
    </svg>
  );
}
