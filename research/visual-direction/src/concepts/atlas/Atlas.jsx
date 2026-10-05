import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useReducedMotion } from '../../lab/motion.js';
import { FAMILIES, buildAtlas, familyOf, syntheticField } from './layout.js';
import { createCanvasRenderer, createThreeRenderer } from './renderers.js';

const FEATURED = ['21', '22', '32', '13', '359', '368'];
const Z_MIN = 0.18;
const Z_MAX = 6;

function useSize(ref) {
  const [size, setSize] = useState({ w: 900, h: 640 });
  useLayoutEffect(() => {
    if (!ref.current) return undefined;
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.max(280, Math.round(e.contentRect.width)), h: Math.max(320, Math.round(e.contentRect.height)) }));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

const percentile = (arr, p) => {
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))] ?? 0;
};

export default function Atlas() {
  const reduced = useReducedMotion();
  const id = useId();
  const [data, setData] = useState(null);
  const [view, setView] = useState('map');
  const [want, setWant] = useState('gpu'); // the renderer the reader asked for
  const [backend, setBackend] = useState('');
  const [fallbackNote, setFallbackNote] = useState('');
  const [selected, setSelected] = useState('21');
  const [query, setQuery] = useState('');
  const [synthetic, setSynthetic] = useState(0);
  const [results, setResults] = useState([]);
  const [measuring, setMeasuring] = useState(false);
  const [, setTick] = useState(0);
  const stage = useRef(null);
  const canvasRef = useRef(null);
  const renderer = useRef(null);
  const cam = useRef({ cx: 900, cy: 600, z: 0.4 });
  const raf = useRef(0);
  const size = useSize(stage);
  const dpr = Math.min(2, typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1);

  // The Constitution data is its own chunk, loaded with the Atlas only.
  useEffect(() => {
    let live = true;
    import('../../data/constitution.json').then((m) => live && setData(m.default));
    return () => {
      live = false;
    };
  }, []);

  const atlas = useMemo(() => (data ? buildAtlas(data) : null), [data]);
  const field = useMemo(() => (atlas && synthetic ? syntheticField(synthetic, atlas.bounds) : null), [atlas, synthetic]);
  const sceneData = useMemo(() => {
    if (!atlas) return null;
    if (!field) return { nodes: atlas.nodes, edges: atlas.edges };
    const off = atlas.nodes.length;
    return { nodes: [...atlas.nodes, ...field.nodes], edges: [...atlas.edges, ...field.edges.map(([a, b]) => [a + off, b + off])] };
  }, [atlas, field]);

  const draw = useCallback(() => {
    if (raf.current) return;
    raf.current = requestAnimationFrame(() => {
      raf.current = 0;
      renderer.current?.render(cam.current, size.w, size.h, dpr);
      setTick((t) => (t + 1) % 1e6);
    });
  }, [size.w, size.h, dpr]);

  const fit = useCallback(() => {
    if (!atlas) return;
    const b = field ? { ...atlas.bounds, maxX: field.extent.maxX, maxY: field.extent.maxY } : atlas.bounds;
    const z = Math.min(size.w / (b.maxX - b.minX), size.h / (b.maxY - b.minY)) * 0.96;
    cam.current = { cx: (b.minX + b.maxX) / 2, cy: (b.minY + b.maxY) / 2, z };
  }, [atlas, field, size.w, size.h]);

  // The renderer is created once per renderer choice and scene, not on every resize: read fit/draw via refs.
  const fitRef = useRef(fit);
  const drawRef = useRef(draw);
  fitRef.current = fit;
  drawRef.current = draw;

  // Create (or switch) the renderer: WebGPU → WebGL 2 (three.js) → Canvas 2D → the outline alone.
  useEffect(() => {
    if (!sceneData || view !== 'map' || !canvasRef.current) return undefined;
    let cancelled = false;
    const canvas = canvasRef.current;
    (async () => {
      let r = null;
      let note = '';
      if (want === 'gpu') {
        try {
          r = await createThreeRenderer(canvas);
        } catch (e) {
          note = `The GPU renderer could not start (${e?.message ?? 'unknown error'}), so the Canvas 2D fallback is shown.`;
        }
      }
      if (!r) {
        try {
          r = createCanvasRenderer(canvas);
        } catch {
          note = 'No drawing surface is available. Use the outline.';
        }
      }
      if (cancelled) {
        r?.dispose();
        return;
      }
      renderer.current = r;
      setBackend(r ? r.name : 'none');
      setFallbackNote(note);
      if (!r) {
        setView('outline');
        return;
      }
      r.setScene(sceneData);
      fitRef.current();
      drawRef.current();
    })();
    return () => {
      cancelled = true;
      renderer.current?.dispose();
      renderer.current = null;
    };
    // The canvas is remounted when the renderer changes (key below), so each renderer gets a fresh context.
  }, [sceneData, view, want]);

  // Highlight: the selected Article, what it refers to, what refers to it, and search matches.
  const selIndex = atlas && selected != null ? atlas.index.get(selected) : null;
  const matches = useMemo(() => {
    if (!atlas || !query.trim()) return [];
    const q = query.trim().toLowerCase().replace(/^article\s+/, '');
    return atlas.nodes
      .filter((n) => n.id.toLowerCase() === q || (q.length > 1 && n.article.heading.toLowerCase().includes(q)))
      .slice(0, 12);
  }, [atlas, query]);
  useEffect(() => {
    if (!renderer.current || !atlas) return;
    const out = new Set();
    const inn = new Set();
    if (selIndex != null) {
      for (const [a, b] of atlas.edges) {
        if (a === selIndex) out.add(b);
        if (b === selIndex) inn.add(a);
      }
    }
    renderer.current.setHighlight({ selected: selIndex ?? null, out, in: inn, match: matches.length ? new Set(matches.map((m) => atlas.index.get(m.id))) : null });
    draw();
  }, [selIndex, matches, atlas, draw, backend]);

  useEffect(() => {
    draw();
  }, [size.w, size.h, draw]);

  const flyTo = useCallback(
    (nid) => {
      if (!atlas) return;
      const n = atlas.nodes[atlas.index.get(nid)];
      if (!n) return;
      const narrow = size.w < 640;
      const z = narrow ? 2 : 3.2;
      const target = { cx: n.x + (narrow ? (size.w * 0.28) / z : 0), cy: n.y, z };
      gsap.to(cam.current, { ...target, duration: reduced ? 0 : 0.9, ease: 'power3.inOut', onUpdate: draw });
    },
    [atlas, draw, reduced, size.w],
  );

  function select(nid, { fly = true } = {}) {
    setSelected(nid);
    if (fly && view === 'map') flyTo(nid);
  }

  // Pan, wheel-zoom and pinch-zoom on the canvas; a click without a drag picks the nearest Article.
  const pointers = useRef(new Map());
  const gesture = useRef({ moved: false, dist: 0 });
  function toWorld(px, py) {
    const c = cam.current;
    return { x: (px - size.w / 2) / c.z + c.cx, y: (py - size.h / 2) / c.z + c.cy };
  }
  function zoomAt(px, py, factor) {
    const c = cam.current;
    const before = toWorld(px, py);
    c.z = Math.min(Z_MAX, Math.max(Z_MIN, c.z * factor));
    const after = toWorld(px, py);
    c.cx += before.x - after.x;
    c.cy += before.y - after.y;
    draw();
  }
  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    gesture.current = { moved: false, dist: 0 };
    gsap.killTweensOf(cam.current);
  };
  const onPointerMove = (e) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const cur = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, cur);
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (gesture.current.dist) {
        const rect = e.currentTarget.getBoundingClientRect();
        zoomAt((a.x + b.x) / 2 - rect.left, (a.y + b.y) / 2 - rect.top, d / gesture.current.dist);
      }
      gesture.current.dist = d;
      gesture.current.moved = true;
      return;
    }
    const dx = cur.x - prev.x;
    const dy = cur.y - prev.y;
    if (Math.abs(dx) + Math.abs(dy) > 0) {
      if (Math.abs(dx) + Math.abs(dy) > 2) gesture.current.moved = true;
      cam.current.cx -= dx / cam.current.z;
      cam.current.cy -= dy / cam.current.z;
      draw();
    }
  };
  const onPointerUp = (e) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) gesture.current.dist = 0;
    if (gesture.current.moved || !atlas) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const w = toWorld(e.clientX - rect.left, e.clientY - rect.top);
    let best = null;
    let bestD = 14 / cam.current.z;
    for (const n of atlas.nodes) {
      const d = Math.hypot(n.x - w.x, n.y - w.y);
      if (d < bestD) {
        best = n;
        bestD = d;
      }
    }
    if (best) select(best.id, { fly: false });
  };
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      zoomAt(e.clientX - rect.left, e.clientY - rect.top, Math.exp(-e.deltaY * 0.0015));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  });

  // Research measurement: sweep the camera for 3 s and record frame intervals.
  function measure() {
    if (!atlas || reduced) return;
    setMeasuring(true);
    const frames = [];
    let last = performance.now();
    let stop = false;
    const tick = (t) => {
      frames.push(t - last);
      last = t;
      if (!stop) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    const start = { ...cam.current };
    gsap
      .timeline({
        onUpdate: draw,
        onComplete: () => {
          stop = true;
          const f = frames.slice(2);
          setResults((r) => [
            { backend, points: sceneData.nodes.length, arcs: sceneData.edges.length, median: percentile(f, 50), p95: percentile(f, 95), worst: Math.max(...f) },
            ...r,
          ].slice(0, 6));
          cam.current = start;
          draw();
          setMeasuring(false);
        },
      })
      .to(cam.current, { z: start.z * 2.6, cx: start.cx - 300, duration: 1.5, ease: 'sine.inOut' })
      .to(cam.current, { z: start.z, cx: start.cx, duration: 1.5, ease: 'sine.inOut' });
  }

  // DOM labels (semantic zoom): Part names when zoomed out, Article numbers and headings when zoomed in.
  const labels = [];
  if (atlas && view === 'map') {
    const c = cam.current;
    const toScreen = (x, y) => ({ x: (x - c.cx) * c.z + size.w / 2, y: (y - c.cy) * c.z + size.h / 2 });
    if (c.z < 1.5) {
      for (const p of atlas.parts) {
        const s = toScreen(p.cx, p.cy + p.r);
        if (s.x < -80 || s.x > size.w + 80 || s.y < -20 || s.y > size.h + 40) continue;
        // Semantic zoom: the Part's title only where its territory leaves room for it on screen.
        labels.push({ key: `p-${p.id}`, x: s.x, y: s.y + 6, part: p, kind: 'part', title: p.slot * 2 * c.z > 150 });
      }
    }
    // Article labels: priority to the selection and its links, then nearness to the centre; a label is
    // placed only where it does not collide with one already placed.
    const placed = [];
    const fits = (box) => !placed.some((p) => !(box.x2 < p.x1 || box.x1 > p.x2 || box.y2 < p.y1 || box.y1 > p.y2));
    const related = new Set();
    if (selIndex != null) {
      related.add(selIndex);
      for (const [a, b] of atlas.edges) {
        if (a === selIndex) related.add(b);
        if (b === selIndex) related.add(a);
      }
    }
    const candidates = atlas.nodes
      .map((n, i) => ({ n, i, s: toScreen(n.x, n.y) }))
      .filter(({ s, i }) => (s.x > 0 && s.x < size.w && s.y > 0 && s.y < size.h) && (c.z >= 1.1 || related.has(i)))
      .sort((a, b) => {
        const pa = a.i === selIndex ? 0 : related.has(a.i) ? 1 : 2;
        const pb = b.i === selIndex ? 0 : related.has(b.i) ? 1 : 2;
        return pa - pb || Math.hypot(a.s.x - size.w / 2, a.s.y - size.h / 2) - Math.hypot(b.s.x - size.w / 2, b.s.y - size.h / 2);
      });
    for (const { n, i, s } of candidates) {
      const full = c.z >= 2.2 || i === selIndex;
      const text = full ? `${n.id} ${n.article.heading.slice(0, 44)}` : n.id;
      const box = { x1: s.x + 5, y1: s.y - 10, x2: s.x + 14 + text.length * 6.3, y2: s.y + 10 };
      if (!fits(box)) continue;
      placed.push(box);
      labels.push({ key: n.id, x: s.x, y: s.y, n, kind: full ? 'full' : 'num' });
      if (placed.length > 120) break;
    }
  }

  const sel = atlas && selIndex != null ? atlas.nodes[selIndex] : null;
  const art = sel?.article;
  const part = sel ? atlas.parts.find((p) => p.id === sel.part) : null;
  const referredBy = sel ? atlas.incoming.get(sel.id) ?? [] : [];

  return (
    <div className="border-y border-rule bg-table/60">
      <div className="mx-auto max-w-[96rem] px-4 py-8 sm:px-6 lg:py-10">
        <p className="mb-5 max-w-4xl rounded-xl bg-[#fff4d6] px-4 py-3 text-[0.9375rem] text-[#5b3b00] text-pretty">
          <strong>Future scope, north-star concept.</strong> The Constitution explorer is future scope in the approved
          report (§29); nothing here schedules it. The text is a research fixture extracted automatically from the
          Legislative Department’s edition “As on 1st May, 2024” (amendments up to the 106th Amendment Act, 2023). It is
          not a registered Nyayam source and has not been verified. Links are textual mentions of “article N” only.
        </p>

        <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
          <fieldset>
            <legend className="text-sm font-semibold">View</legend>
            <div className="mt-2 flex gap-1 rounded-xl bg-paper p-1 shadow-[inset_0_0_0_1px_var(--color-rule)]">
              {[
                ['map', 'Map'],
                ['outline', 'Outline'],
              ].map(([v, label]) => (
                <label key={v} className={`flex min-h-11 cursor-pointer items-center rounded-lg px-4 font-semibold has-focus-visible:outline-3 has-focus-visible:outline-focus ${view === v ? 'bg-ink text-paper' : 'hover:bg-table'}`}>
                  <input type="radio" className="sr-only" name={`${id}-view`} checked={view === v} onChange={() => setView(v)} />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="min-w-[16rem] flex-1">
            <label htmlFor={`${id}-q`} className="text-sm font-semibold">
              Find an Article (number or words)
            </label>
            <input
              id={`${id}-q`}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="21, arrest, education, emergency…"
              className="mt-2 h-12 w-full rounded-xl border-2 border-line bg-paper px-3.5 text-lg outline-none focus-visible:border-ink"
            />
          </div>
          <div className="flex flex-wrap gap-1.5" aria-label="Start with">
            {FEATURED.map((n) => (
              <button key={n} type="button" onClick={() => select(n)} className={`min-h-11 rounded-full px-3.5 font-semibold ${selected === n ? 'bg-ink text-paper' : 'bg-paper shadow-[inset_0_0_0_1.5px_var(--color-line)] hover:bg-table'}`}>
                Article {n}
              </button>
            ))}
          </div>
        </div>
        {matches.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Matches">
            {matches.map((m) => (
              <li key={m.id}>
                <button type="button" onClick={() => select(m.id)} className="min-h-10 rounded-full bg-paper px-3 text-sm hover:bg-rule">
                  <span className="font-semibold">{m.id}</span> {m.article.heading}
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-5 grid gap-6 xl:grid-cols-[minmax(0,1fr)_27rem]">
          <div className="min-w-0">
            {view === 'map' ? (
              <div ref={stage} className="relative h-[34rem] overflow-hidden rounded-[1.75rem] bg-[#eef1f4] shadow-[0_1px_2px_rgb(0_0_0/0.06),0_18px_48px_-24px_rgb(21_23_28/0.25)] sm:h-[44rem]">
                <canvas
                  key={`${want}-${synthetic}`}
                  ref={canvasRef}
                  aria-hidden="true"
                  className="absolute inset-0 size-full touch-none"
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  onPointerCancel={onPointerUp}
                />
                <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                  {labels.map((l) =>
                    l.kind === 'part' ? (
                      <div key={l.key} className="absolute -translate-x-1/2 text-center" style={{ left: l.x, top: l.y, maxWidth: 190 }}>
                        <p className="display text-[0.9375rem] leading-none" style={{ color: familyOf(l.part.id).color }}>
                          Part {l.part.id}
                        </p>
                        {l.title && <p className="mt-0.5 text-[0.75rem] leading-tight text-ink">{l.part.title}</p>}
                      </div>
                    ) : (
                      <div key={l.key} className="absolute" style={{ left: l.x + 7, top: l.y - 9 }}>
                        <p className={`text-[0.75rem] leading-tight whitespace-nowrap ${l.n.id === selected ? 'rounded bg-ink px-1.5 py-0.5 font-semibold text-paper' : 'text-ink'}`}>
                          <span className="font-semibold">{l.n.id}</span>
                          {l.kind === 'full' && <span className="ms-1">{l.n.article.heading.length > 44 ? `${l.n.article.heading.slice(0, 42)}…` : l.n.article.heading}</span>}
                        </p>
                      </div>
                    ),
                  )}
                  {field && (
                    <p className="absolute top-3 right-4 rounded bg-paper/90 px-2 py-1 text-xs font-semibold text-ink-2">
                      Grey field on the right: {synthetic.toLocaleString('en-IN')} synthetic load-test points. Not law.
                    </p>
                  )}
                </div>
                <div className="absolute bottom-3 left-3 flex gap-1.5">
                  <button type="button" onClick={() => zoomAt(size.w / 2, size.h / 2, 1.4)} className="size-11 rounded-full bg-paper text-xl font-semibold shadow" aria-label="Zoom in">+</button>
                  <button type="button" onClick={() => zoomAt(size.w / 2, size.h / 2, 1 / 1.4)} className="size-11 rounded-full bg-paper text-xl font-semibold shadow" aria-label="Zoom out">−</button>
                  <button type="button" onClick={() => { fit(); draw(); }} className="min-h-11 rounded-full bg-paper px-4 text-sm font-semibold shadow">Whole Constitution</button>
                </div>
                <p className="absolute right-3 bottom-3 rounded-full bg-paper/90 px-3 py-1.5 text-xs text-ink-2">
                  {backend ? `Drawn with ${backend}, on demand` : 'Starting the renderer…'}
                </p>
              </div>
            ) : (
              <Outline atlas={atlas} selected={selected} onSelect={(n) => select(n, { fly: false })} />
            )}
            {fallbackNote && <p className="mt-2 text-sm text-exclude">{fallbackNote}</p>}

            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm" aria-label="Key">
              {FAMILIES.map((f) => (
                <li key={f.id} className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full" style={{ background: f.color }} />
                  {f.label}
                </li>
              ))}
              <li className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-[#b6bcc6]" />Omitted Article</li>
            </ul>

            <details className="mt-5 rounded-2xl bg-paper p-5">
              <summary className="min-h-11 cursor-pointer font-semibold">Renderer research: switch renderers, add load, measure frames</summary>
              <div className="mt-3 flex flex-wrap items-end gap-x-8 gap-y-4">
                <fieldset>
                  <legend className="text-sm font-semibold">Renderer</legend>
                  <div className="mt-2 flex gap-1 rounded-xl bg-table p-1">
                    {[
                      ['gpu', 'three.js (WebGPU or WebGL 2)'],
                      ['canvas', 'Canvas 2D'],
                    ].map(([v, label]) => (
                      <label key={v} className={`flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-sm font-semibold has-focus-visible:outline-3 has-focus-visible:outline-focus ${want === v ? 'bg-ink text-paper' : ''}`}>
                        <input type="radio" className="sr-only" name={`${id}-r`} checked={want === v} onChange={() => setWant(v)} />
                        {label}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <fieldset>
                  <legend className="text-sm font-semibold">Synthetic load (not law)</legend>
                  <div className="mt-2 flex gap-1 rounded-xl bg-table p-1">
                    {[0, 10000, 50000].map((v) => (
                      <label key={v} className={`flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-sm font-semibold tabular has-focus-visible:outline-3 has-focus-visible:outline-focus ${synthetic === v ? 'bg-ink text-paper' : ''}`}>
                        <input type="radio" className="sr-only" name={`${id}-s`} checked={synthetic === v} onChange={() => setSynthetic(v)} />
                        {v === 0 ? 'None' : `+${v.toLocaleString('en-IN')}`}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <button type="button" onClick={measure} disabled={measuring || reduced || view !== 'map'} className="min-h-11 rounded-full bg-ink px-5 font-semibold text-paper disabled:opacity-50">
                  {measuring ? 'Measuring…' : 'Measure a 3-second camera sweep'}
                </button>
              </div>
              {reduced && <p className="mt-2 text-sm text-ink-2">The sweep moves the map, so it is off while motion is reduced.</p>}
              {results.length > 0 && (
                <table className="mt-4 w-full text-sm tabular">
                  <thead>
                    <tr className="text-ink-2">
                      <th className="py-1 text-start font-semibold">Renderer</th>
                      <th className="py-1 text-start font-semibold">Points</th>
                      <th className="py-1 text-start font-semibold">Arcs</th>
                      <th className="py-1 text-start font-semibold">Median frame</th>
                      <th className="py-1 text-start font-semibold">95th pct.</th>
                      <th className="py-1 text-start font-semibold">Worst</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((r, i) => (
                      <tr key={i} className="border-t border-rule">
                        <td className="py-1.5">{r.backend}</td>
                        <td>{r.points.toLocaleString('en-IN')}</td>
                        <td>{r.arcs.toLocaleString('en-IN')}</td>
                        <td>{r.median.toFixed(1)} ms</td>
                        <td>{r.p95.toFixed(1)} ms</td>
                        <td>{r.worst.toFixed(1)} ms</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </details>
          </div>

          {/* Reading panel: real text for the selected Article. */}
          <aside aria-labelledby={`${id}-art`} aria-live="polite" className="min-w-0 xl:sticky xl:top-24 xl:self-start">
            {art ? (
              <div className="rounded-[1.75rem] bg-paper p-5 sm:p-6">
                <p className="text-sm font-semibold" style={{ color: familyOf(part.id).color }}>
                  Part {part.id}: {part.title}
                  {art.group ? ` — ${art.group}` : ''}
                </p>
                <h2 id={`${id}-art`} className="display mt-1 text-[2.25rem] leading-none">
                  Article {art.n}
                </h2>
                <p className="mt-1 text-xl leading-snug text-balance">{art.heading}</p>
                {art.omitted ? (
                  <p className="mt-3 text-ink-2">Omitted from the Constitution by an amendment.</p>
                ) : art.text ? (
                  <div className="law mt-4 max-h-[22rem] overflow-y-auto rounded-xl bg-night px-4 py-3 text-[0.9375rem] leading-relaxed whitespace-pre-line text-[#e8eaee]" tabIndex={0} aria-label={`Text of Article ${art.n}`}>
                    {art.text}
                  </div>
                ) : (
                  <p className="mt-3 text-ink-2">The text of this Article was not extracted. Read it in the official edition.</p>
                )}
                <Links title="Refers to" ids={art.refs} atlas={atlas} onSelect={select} empty="No mention of another Article." />
                <Links title="Referred to by" ids={referredBy} atlas={atlas} onSelect={select} empty="No other Article mentions it by number." />
                {art.amendments?.length > 0 && (
                  <details className="mt-4">
                    <summary className="min-h-11 cursor-pointer text-sm font-semibold">Amendment notes ({art.amendments.length})</summary>
                    <ul className="mt-2 space-y-1.5 text-[0.8125rem] text-ink-2">
                      {art.amendments.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            ) : (
              <p className="rounded-[1.75rem] bg-paper p-6 text-ink-2">Select an Article on the map, in the outline or from the search.</p>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

function Links({ title, ids, atlas, onSelect, empty }) {
  return (
    <div className="mt-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      {ids.length === 0 ? (
        <p className="mt-1 text-sm text-ink-2">{empty}</p>
      ) : (
        <ul className="mt-1.5 flex flex-wrap gap-1.5">
          {ids.map((n) => {
            const a = atlas.nodes[atlas.index.get(n)]?.article;
            return (
              <li key={n}>
                <button type="button" onClick={() => onSelect(n)} className="min-h-10 rounded-full bg-table px-3 text-start text-sm hover:bg-rule" title={a?.heading}>
                  <span className="font-semibold">{n}</span>
                  {a && <span className="ms-1 text-ink-2">{a.heading.length > 34 ? `${a.heading.slice(0, 32)}…` : a.heading}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** The accessible equivalent: every Part and Article, in order, selectable, with no graphics at all. */
function Outline({ atlas, selected, onSelect }) {
  if (!atlas) return <p className="text-ink-2">Loading the Constitution…</p>;
  return (
    <nav aria-label="Outline of the Constitution" className="max-h-[44rem] space-y-2 overflow-y-auto rounded-[1.75rem] bg-paper p-4 sm:p-6">
      {atlas.parts.map((p) => (
        <details key={p.id} open={p.articles.some((a) => a.n === selected)} className="rounded-xl px-2 py-1">
          <summary className="flex min-h-11 cursor-pointer items-center gap-3">
            <span className="display text-lg" style={{ color: familyOf(p.id).color }}>
              Part {p.id}
            </span>
            <span className="font-semibold">{p.title}</span>
            <span className="text-sm text-ink-2">{p.articles.length} Articles</span>
          </summary>
          <ul className="mt-1 mb-3 grid gap-1 ps-2 sm:grid-cols-2">
            {p.articles.map((a) => (
              <li key={a.n}>
                <button
                  type="button"
                  onClick={() => onSelect(a.n)}
                  aria-current={a.n === selected ? 'true' : undefined}
                  className={`w-full rounded-lg px-2.5 py-1.5 text-start text-sm ${a.n === selected ? 'bg-ink text-paper' : 'hover:bg-table'} ${a.omitted ? 'text-ink-2' : ''}`}
                >
                  <span className="font-semibold">{a.n}</span> {a.heading}
                  {a.omitted && ' (omitted)'}
                </button>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </nav>
  );
}
