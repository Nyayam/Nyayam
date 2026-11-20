// The same strata, flat: the front elevation of the section (columns across, time upwards), drawn in SVG. It is the
// precise view for reading dates off the strata, and the automatic fallback when WebGL is not available. Same states,
// same seams, same plane; the Act's lane sits beside the Rules' (in the 3D section it stands behind them).
// P-3 study: with pendingStyle "held", a made-but-waiting text is only a dashed line where it will begin (its footprint
// seen edge-on), and a text not yet made on the date is not drawn.
import { useEffect, useMemo, useRef, useState } from 'react';
import { INSTRUMENTS, T_MAX, T_MIN, D, stateAt } from './strata.js';

const PAD = { l: 132, r: 36, t: 150, b: 64 };

export function useElevationProjector(host, safe) {
  const [size, setSize] = useState({ w: 1, h: 1 });
  useEffect(() => {
    // The element, not the ref: on leaving the page React detaches the ref before this effect's clean-up runs, and a
    // resize reported in between would read `null.clientWidth`.
    const el = host.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [host]);
  return useMemo(() => {
    const narrow = size.w < 640;
    const pad = safe ? { l: safe.l - 30, r: safe.r, t: safe.t + 10, b: safe.b } : narrow ? { l: 64, r: 14, t: 112, b: 52 } : PAD;
    const y = (t) => pad.t + (1 - (t - T_MIN) / (T_MAX - T_MIN)) * (size.h - pad.t - pad.b);
    return {
      size,
      pad,
      y,
      axisAt: (t) => ({ x: pad.l + 30, y: y(t) }),
      dateAtScreenY: (py) => T_MIN + (1 - (py - pad.t) / (size.h - pad.t - pad.b)) * (T_MAX - T_MIN),
      onRender: () => () => {},
    };
  }, [size, safe]);
}

export default function Elevation({ topic, t, projector, inspected, matches, onPick, pendingStyle = 'held' }) {
  const held = pendingStyle === 'held';
  const { size, pad, y } = projector;
  const cols = topic.columns;
  const twoLane = cols.some((c) => c.act);
  // Columns across the available width, with a wider gap between rules.
  const groups = [...new Set(cols.map((c) => c.group))];
  const unit = (size.w - pad.l - 40 - pad.r) / (cols.length * 1.34 + (groups.length - 1) * 1.2);
  let x = pad.l + 40;
  let prev = null;
  const xs = cols.map((c) => {
    if (prev && c.group !== prev) x += unit * 1.2;
    const at = x;
    x += unit * 1.34;
    prev = c.group;
    return at;
  });
  const w = unit;
  const yp = y(t);
  const years = [];
  for (let yr = 2020; yr <= 2027; yr++) years.push(y(D(`${yr}-01-01`)));
  const ref = useRef(null);
  return (
    <svg ref={ref} width={size.w} height={size.h} className="absolute inset-0" role="img" aria-label="Front elevation of the strata">
      <defs>
        <pattern id="elev-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="#4d5566" />
          <line x1="0" y1="0" x2="0" y2="6" stroke="#8a94a6" strokeWidth="2.4" />
        </pattern>
      </defs>
      {years.map((yy, i) => (
        <line key={i} x1={pad.l + 30} x2={size.w - pad.r} y1={yy} y2={yy} stroke="#252b37" />
      ))}
      {topic.parent && <rect x={pad.l + 34} y={y(T_MAX)} width={size.w - pad.l - 34 - pad.r} height={y(D(INSTRUMENTS.act.made)) - y(T_MAX)} fill="url(#elev-hatch)" opacity="0.28" />}
      {cols.map((c, i) => {
        const x0 = xs[i];
        const dim = (inspected && inspected !== c) || (matches && !matches.has(c)) ? 0.3 : 1;
        const laneW = twoLane ? w / 2 - 2 : w;
        const lanes = [];
        if (c.act) {
          lanes.push({ x: x0, ver: c.act, inst: 'act', y0: c.act.from, y1: c.act.inForce, dormant: true });
          lanes.push({ x: x0, ver: c.act, inst: 'act', y0: c.act.inForce, y1: T_MAX, act: true });
        }
        for (const ver of c.versions) lanes.push({ x: twoLane ? x0 + w / 2 + 2 : x0, ver, inst: ver.inst, y0: ver.from, y1: Math.min(ver.to, T_MAX) });
        if (c.insertion) lanes.push({ x: x0 + w + 2, ver: c.insertion, inst: c.insertion.inst, y0: c.insertion.from, y1: T_MAX, narrow: true });
        return (
          <g key={c.id} opacity={dim} onClick={() => onPick(c)} className="cursor-pointer">
            <rect x={x0 - 4} y={pad.t - 10} width={w + 8} height={size.h - pad.t - pad.b + 20} fill="transparent" />
            {lanes.map((l, k) => {
              const inst = INSTRUMENTS[l.inst];
              const top = y(l.y1);
              const bot = y(l.y0);
              const ww = l.narrow ? Math.max(4, w * 0.22) : laneW;
              const s = l.act || l.dormant ? 'in-force' : stateAt(l.ver, t);
              const cutY = Math.max(top, Math.min(bot, yp));
              const superseded = s === 'superseded';
              const displaced = l.act && c.versions.some((x) => x.from <= t && t < x.to);
              const fill = superseded ? '#4a515d' : l.dormant ? 'url(#elev-hatch)' : inst.color;
              return (
                <g key={k}>
                  {/* above the plane: an outline only ("held": in force alone has an outline; a made text is a dashed line where it begins) */}
                  {cutY > top && !held && <rect x={l.x} y={top} width={ww} height={cutY - top} fill="none" stroke={inst.color} strokeOpacity={s === 'pending' ? 0.9 : 0.35} strokeDasharray={s === 'pending' ? '0' : '3 3'} />}
                  {cutY > top && held && s === 'in-force' && <rect x={l.x} y={top} width={ww} height={cutY - top} fill="none" stroke={inst.color} strokeOpacity={0.35} />}
                  {held && s === 'pending' && <line x1={l.x - 3} x2={l.x + ww + 3} y1={bot} y2={bot} stroke={inst.color} strokeWidth="2.5" strokeDasharray="5 3" />}
                  {/* below the plane: solid */}
                  {bot > cutY && <rect x={l.x} y={cutY} width={ww} height={bot - cutY} fill={fill} opacity={displaced ? 0.55 : 1} />}
                  {/* the cut face, where the plane meets a text in force */}
                  {t >= l.y0 && t < l.y1 && <rect x={l.x - 1} y={yp - 2} width={ww + 2} height={4} fill={displaced || l.dormant ? '#5b6372' : '#f3f5f8'} />}
                </g>
              );
            })}
            {c.versions.filter((x) => x.how !== 'made' && !(held && t < x.from)).map((x) => (
              <rect key={x.key} x={(twoLane ? x0 + w / 2 + 2 : x0) - 3} y={y(x.from) - 2} width={laneW + 6} height={3} fill={INSTRUMENTS[x.inst].color} opacity={t >= x.from ? 1 : t >= D(INSTRUMENTS[x.inst].made) ? 0.6 : 0.2} />
            ))}
            {c.corrigendum && <rect x={x0 - 3} y={y(c.corrigendum.at) - 1} width={laneW + 6} height={1.5} fill={INSTRUMENTS.corr.color} />}
            <text x={x0 + w / 2} y={size.h - pad.b + 20} textAnchor="middle" fontSize={Math.min(12, w * 0.42)} fill="#9aa3b2" className="tabular">
              {c.act ? c.label.split(' ')[0] : c.cite.replace('r. ', '')}
            </text>
            {inspected === c && <rect x={x0 - 6} y={pad.t - 12} width={w + 12} height={size.h - pad.t - pad.b + 24} fill="none" stroke="#f3f5f8" strokeWidth="1.5" rx="4" />}
          </g>
        );
      })}
      <line x1={pad.l + 30} x2={size.w - pad.r} y1={yp} y2={yp} stroke="#f3f5f8" strokeWidth="1.25" />
    </svg>
  );
}

