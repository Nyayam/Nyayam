import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { KINDS, NODES, RELATIONS } from '../../data/situation.js';
import { useReducedMotion } from '../../lab/motion.js';

const BY_ID = Object.fromEntries(NODES.map((n) => [n.id, n]));
const KIND_ORDER = ['situation', 'role', 'right', 'step', 'authority', 'document', 'time', 'outcome'];
const kindIndex = (id) => KIND_ORDER.indexOf(BY_ID[id].kind);

function neighbours(id) {
  const out = [];
  for (const [from, phrase, to, cite] of RELATIONS) {
    if (from === id) out.push({ other: to, phrase, cite, dir: 'out' });
    else if (to === id) out.push({ other: from, phrase, cite, dir: 'in' });
  }
  return out;
}

function useSize(ref) {
  const [size, setSize] = useState({ w: 900, h: 640 });
  useLayoutEffect(() => {
    if (!ref.current) return undefined;
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

/** Focus + context: the selected object at the centre, its relations on ring 1, theirs on ring 2. Elliptical
 * rings use the stage's width; ring-2 objects get their own slots between ring-1 objects, so none hides another. */
function layout(center, size, hidden) {
  const cx = size.w / 2;
  const cy = size.h / 2;
  const narrow = size.w < 640;
  const r1 = { x: size.w * (narrow ? 0.3 : 0.27), y: size.h * (narrow ? 0.36 : 0.29) };
  const r2 = { x: size.w * (narrow ? 0.36 : 0.43), y: size.h * 0.43 };
  const padX = narrow ? 64 : 100;
  const clamp = (x, y) => ({ x: Math.min(size.w - padX, Math.max(padX, x)), y: Math.min(size.h - 40, Math.max(40, y)) });
  const pos = { [center]: { x: cx, y: cy, ring: 0 } };
  const ring1 = [...new Map(neighbours(center).filter((n) => !hidden.has(BY_ID[n.other].kind)).map((n) => [n.other, n])).values()].sort(
    (a, b) => kindIndex(a.other) - kindIndex(b.other),
  );
  const step = (2 * Math.PI) / Math.max(ring1.length, 1);
  if (narrow) {
    // Phones: no room beside the centre, so its relations sit in two columns above and below it.
    const half = Math.ceil(ring1.length / 2);
    ring1.forEach((n, i) => {
      const above = i < half;
      const k = above ? i : i - half;
      const row = Math.floor(k / 2);
      const col = k % 2;
      const lastSingle = (above ? half : ring1.length - half) % 2 === 1 && k === (above ? half : ring1.length - half) - 1;
      const x = lastSingle ? cx : cx + (col === 0 ? -1 : 1) * size.w * 0.24;
      const y = above ? cy - 92 - row * 74 : cy + 92 + row * 74;
      pos[n.other] = { ...clamp(x, y), ring: 1, angle: Math.atan2(y - cy, x - cx) };
    });
  } else {
    ring1.forEach((n, i) => {
      const a = -Math.PI / 2 + i * step;
      pos[n.other] = { ...clamp(cx + Math.cos(a) * r1.x, cy + Math.sin(a) * r1.y), ring: 1, angle: a };
    });
  }
  // Ring 2: each object reached through a ring-1 parent takes the free slot nearest its parent's angle.
  // On phones there is no room for a second ring: the side panel lists every connection instead.
  const kids = [];
  if (!narrow) ring1.forEach((n) => {
    for (const k of neighbours(n.other)) {
      if (k.other in pos || hidden.has(BY_ID[k.other].kind) || kids.some((c) => c.id === k.other)) continue;
      kids.push({ id: k.other, parent: n.other });
    }
  });
  const slots = Math.max(kids.length, 1);
  const free = Array.from({ length: slots }, (_, i) => -Math.PI / 2 + Math.PI / slots + (i * 2 * Math.PI) / slots);
  const angDist = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const edges2 = [];
  for (const k of kids) {
    const target = pos[k.parent].angle;
    let best = 0;
    free.forEach((a, i) => {
      if (angDist(a, target) < angDist(free[best], target)) best = i;
    });
    const a = free.splice(best, 1)[0];
    pos[k.id] = { ...clamp(cx + Math.cos(a) * r2.x, cy + Math.sin(a) * r2.y), ring: 2 };
    edges2.push([k.parent, k.id]);
  }
  return { pos, ring1, edges2, cx, cy };
}

export default function SituationMap() {
  const reduced = useReducedMotion();
  const id = useId();
  const [center, setCenter] = useState('sit');
  const [trail, setTrail] = useState([]);
  const [hidden, setHidden] = useState(() => new Set());
  const stage = useRef(null);
  const size = useSize(stage);
  const { pos, ring1, edges2, cx, cy } = useMemo(() => layout(center, size, hidden), [center, size, hidden]);
  const node = BY_ID[center];
  const narrow = size.w < 640;
  const t = reduced ? { duration: 0 } : { type: 'spring', stiffness: 170, damping: 26, mass: 0.9 };

  function select(next) {
    if (next === center) return;
    setTrail((tr) => [...tr.filter((x) => x !== center).slice(-4), center]);
    setCenter(next);
  }

  return (
    <div className="border-y border-rule bg-table/60">
      <div className="mx-auto grid max-w-[96rem] gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_25rem] lg:py-12">
        <div className="min-w-0">
          <fieldset className="flex flex-wrap items-center gap-2">
            <legend className="mb-2 text-sm font-semibold">Show</legend>
            {KIND_ORDER.slice(1).map((k) => (
              <label key={k} className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-3 text-sm font-semibold transition-colors has-focus-visible:outline-3 has-focus-visible:outline-focus ${hidden.has(k) ? 'bg-transparent text-ink-2 shadow-[inset_0_0_0_1.5px_var(--color-rule)]' : 'bg-paper shadow-[inset_0_0_0_1.5px_var(--color-line)]'}`}>
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={!hidden.has(k)}
                  onChange={() => setHidden((h) => { const n = new Set(h); if (n.has(k)) n.delete(k); else n.add(k); return n; })}
                />
                <span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: KINDS[k].color, opacity: hidden.has(k) ? 0.3 : 1 }} />
                {KINDS[k].label}
              </label>
            ))}
          </fieldset>

          <div ref={stage} className="relative mt-4 h-[34rem] overflow-hidden rounded-[1.75rem] bg-paper shadow-[0_1px_2px_rgb(0_0_0/0.06),0_18px_48px_-24px_rgb(21_23_28/0.25)] sm:h-[42rem]">
            <svg className="absolute inset-0 size-full" aria-hidden="true">
              {!narrow && <ellipse cx={cx} cy={cy} rx={size.w * 0.27} ry={size.h * 0.29} fill="none" stroke="var(--color-rule)" strokeDasharray="2 6" />}
              {edges2.map(([a, b]) => (
                <motion.line key={`${a}-${b}`} initial={false} animate={{ x1: pos[a].x, y1: pos[a].y, x2: pos[b].x, y2: pos[b].y, opacity: 0.5 }} transition={t} stroke="var(--color-line)" strokeWidth="1.5" />
              ))}
              {ring1.map((n) => (
                <motion.line key={n.other} initial={false} animate={{ x1: cx, y1: cy, x2: pos[n.other].x, y2: pos[n.other].y }} transition={t} stroke={KINDS[BY_ID[n.other].kind].color} strokeWidth="2.5" />
              ))}
              {!narrow &&
                ring1.map((n) => {
                  const k = Math.abs(pos[n.other].y - cy) < 60 ? 0.7 : 0.55;
                  const mx = cx + (pos[n.other].x - cx) * k;
                  const my = cy + (pos[n.other].y - cy) * k - (Math.abs(pos[n.other].y - cy) < 60 ? 10 : 0);
                  return (
                    <motion.text key={`l-${n.other}`} initial={false} animate={{ x: mx, y: my }} transition={t} textAnchor="middle" fontSize="12.5" fill="var(--color-ink-2)" stroke="var(--color-paper)" strokeWidth="5" paintOrder="stroke" className="font-semibold">
                      {n.dir === 'out' ? n.phrase : `← ${n.phrase}`}
                    </motion.text>
                  );
                })}
            </svg>
            {NODES.map((n) => {
              const p = pos[n.id];
              const visible = Boolean(p);
              const ring = p?.ring ?? 3;
              const kind = KINDS[n.kind];
              return (
                <motion.div
                  key={n.id}
                  className="absolute top-0 left-0"
                  initial={false}
                  animate={{ x: p?.x ?? cx, y: p?.y ?? cy, opacity: visible ? 1 : 0, scale: visible ? (ring === 0 ? 1 : ring === 1 ? 0.92 : 0.78) : 0.4 }}
                  transition={t}
                  style={{ zIndex: ring === 0 ? 3 : ring === 1 ? 2 : 1, pointerEvents: visible ? 'auto' : 'none' }}
                >
                  <button
                    type="button"
                    tabIndex={visible ? 0 : -1}
                    aria-hidden={visible ? undefined : true}
                    onClick={() => select(n.id)}
                    aria-current={ring === 0 ? 'true' : undefined}
                    className={`block -translate-x-1/2 -translate-y-1/2 rounded-2xl text-start transition-shadow ${
                      ring === 0
                        ? 'w-[10.5rem] bg-ink px-3 py-2.5 text-paper shadow-xl sm:w-[16rem] sm:px-4 sm:py-3'
                        : `bg-paper px-3 py-2 shadow-[0_0_0_2px_currentColor,0_8px_20px_-12px_rgb(0_0_0/0.35)] hover:shadow-[0_0_0_3px_currentColor] ${narrow ? 'max-w-[8.5rem]' : 'max-w-[12rem]'}`
                    }`}
                    style={ring === 0 ? undefined : { color: kind.color }}
                  >
                    <span className={`block text-[0.6875rem] font-semibold ${ring === 0 ? 'text-[#b9c0cc]' : ''}`}>{kind.label}</span>
                    <span className={`block leading-tight font-semibold ${ring === 0 ? `display text-paper ${narrow ? 'text-[1.2rem]' : 'text-[1.5rem]'}` : `text-ink ${narrow ? 'text-[0.8125rem]' : 'text-[0.9375rem]'}`}`}>
                      {n.label}
                    </span>
                  </button>
                </motion.div>
              );
            })}
          </div>
          <p className="mt-3 text-sm text-ink-2 text-pretty">
            Select anything to put it at the centre. The inner ring is what it is directly connected to; the outer ring
            is one step further. Labels on the lines read from the centre outwards; “←” reads inwards.
          </p>
        </div>

        {/* The same knowledge as sentences: the accessible equivalent and the reading view. */}
        <aside aria-labelledby={`${id}-sel`} className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-[1.75rem] bg-paper p-5 sm:p-6">
            <p className="text-sm font-semibold" style={{ color: KINDS[node.kind].color }}>
              {KINDS[node.kind].label}
            </p>
            <h2 id={`${id}-sel`} className="display mt-1 text-[2rem] leading-none text-balance">
              {node.label}
            </h2>
            {node.cite && <p className="mt-2 text-sm font-semibold">{node.cite}</p>}
            {node.quote && <p className="law mt-3 rounded-xl bg-night px-4 py-3 text-[0.9375rem] leading-relaxed text-[#e8eaee]">“{node.quote}”</p>}
            {node.detail && <p className="mt-3 text-ink-2 text-pretty">{node.detail}</p>}
            {node.status && <p className="mt-3 rounded-lg bg-[#fff4d6] px-3 py-2 text-sm text-[#5b3b00]">{node.status}</p>}
            <h3 className="mt-5 text-sm font-semibold">Connections</h3>
            <ul className="mt-2 space-y-1.5">
              {neighbours(center).map((n) => {
                const other = BY_ID[n.other];
                const sentence =
                  n.dir === 'out' ? (
                    <>
                      {node.label} <span className="text-ink-2">{n.phrase}</span> <strong>{other.label}</strong>
                    </>
                  ) : (
                    <>
                      <strong>{other.label}</strong> <span className="text-ink-2">{n.phrase}</span> {node.label}
                    </>
                  );
                return (
                  <li key={`${n.other}-${n.phrase}`}>
                    <button type="button" onClick={() => select(n.other)} className="w-full rounded-xl px-3 py-2 text-start leading-snug hover:bg-table">
                      <span className="block">{sentence}</span>
                      <span className="block text-[0.8125rem] text-ink-2">{n.cite}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {trail.length > 0 && (
              <div className="mt-5">
                <h3 className="text-sm font-semibold">Back to</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[...trail].reverse().map((tid) => (
                    <button key={tid} type="button" onClick={() => select(tid)} className="min-h-10 rounded-full bg-table px-3 text-sm font-semibold hover:bg-rule">
                      {BY_ID[tid].label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <p className="mt-3 text-sm text-ink-2 text-pretty">
            Draft journey objects (FIRST_VERTICAL_SLICE §4); open checks are shown on each object. Nothing here is
            reviewed legal content.
          </p>
        </aside>
      </div>
    </div>
  );
}
