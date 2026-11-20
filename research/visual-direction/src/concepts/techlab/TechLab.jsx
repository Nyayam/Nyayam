import { useEffect, useId, useRef, useState } from 'react';
import { Stamp } from '../../lab/Shell.jsx';
import measured from '../../../measurements-atlas.json';
import { TRANSITION_MS, recordFrames } from './scene.js';

// Each implementation is its own lazy chunk, so its bundle cost is measured on its own.
const TECHS = [
  { id: 'three-webgl', label: 'three.js, WebGLRenderer', load: () => import('./three-webgl.js'), notes: 'Mature; shadows, picking on instanced meshes, fog built in.' },
  { id: 'three-webgpu', label: 'three.js, WebGPURenderer', load: () => import('./three-webgpu.js'), notes: 'WebGPU where available, WebGL 2 backend otherwise; node materials compile on first use.' },
  { id: 'r3f', label: 'React Three Fiber', load: () => import('./r3f.jsx'), notes: 'Declarative three.js inside React; the same WebGL renderer underneath.' },
  { id: 'ogl', label: 'OGL', load: () => import('./ogl.js'), notes: 'Tiny; instancing, lighting and fog written by hand in GLSL; no shadows or picking built in.' },
];

// Lines of code of each implementation of the identical micro-scene (wc -l, 5 October 2026).
const LINES = { 'three-webgl': 87, 'three-webgpu': 89, r3f: 118, ogl: 119 };

/** The fresh-page measurements (scripts/measure-atlas.mjs) and the decision they led to. */
function Findings() {
  const row = (tech, cpu) => measured.lab.find((r) => r.tech === tech && r.cpu === cpu);
  return (
    <section aria-labelledby="lab-findings" className="mt-8">
      <h2 id="lab-findings" className="display text-[2rem] leading-none">What the measurements showed</h2>
      <p className="mt-2 max-w-3xl text-ink-2 text-pretty">
        Medians of {measured.runs} fresh page loads each, {measured.browser}, {measured.gpu ?? 'this machine’s GPU'}. “6×” is Chrome’s
        CPU throttling. Frame figures cover the 1.2-second transition. Bundle: brotli size of the renderer and everything it
        imports, excluding the lab page itself.
      </p>
      <div role="region" aria-label="Fresh-page measurements (scrolls sideways)" tabIndex={0} className="mt-4 overflow-x-auto rounded-lg focus-visible:outline-3 focus-visible:outline-focus">
        <table className="w-full min-w-[46rem] text-sm tabular">
          <caption className="sr-only">Fresh-page measurements of the four technologies</caption>
          <thead>
            <tr className="text-start text-ink-2">
              <th scope="col" className="py-1.5 text-start font-semibold">Technology</th>
              <th scope="col" className="text-start font-semibold">Bundle</th>
              <th scope="col" className="text-start font-semibold">To first frame, 1× / 6×</th>
              <th scope="col" className="text-start font-semibold">Worst frame, 1× / 6×</th>
              <th scope="col" className="text-start font-semibold">JS heap</th>
              <th scope="col" className="text-start font-semibold">Lines</th>
            </tr>
          </thead>
          <tbody>
            {TECHS.map((t) => {
              const a = row(t.id, '1×');
              const b = row(t.id, '6×');
              return (
                <tr key={t.id} className="border-t border-rule">
                  <th scope="row" className="py-2 text-start font-semibold">{t.label}</th>
                  <td>{measured.bundles[t.id]?.brotliKb} KB</td>
                  <td>
                    {a?.firstFrameMs} / {b?.firstFrameMs} ms
                  </td>
                  <td>
                    {a?.worst} / {b?.worst} ms
                  </td>
                  <td>{a?.heapMb} MB</td>
                  <td>{LINES[t.id]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-5 max-w-3xl space-y-3 text-pretty">
        <p>
          <strong>Chosen for Atlas II: three.js with WebGLRenderer.</strong> Its frames were as smooth as any (the median
          frame was identical for all four), it reached the first frame quickly, and it gives the concept what it needs
          without extra code: soft shadows that tie a raised Article to its home, fog for depth, and picking on instanced
          blocks.
        </p>
        <p>
          <strong>WebGPURenderer, not now:</strong> 80 KB more, the slowest first frame, and a 75 ms stall in its first
          transition (most likely node materials compiling), for a scene WebGL draws at the same frame rate. It stays the path for the 50,000-point
          load the first Atlas measured.
        </p>
        <p>
          <strong>React Three Fiber, not needed:</strong> the same renderer plus about 47 KB, and a slower first frame. The
          space is a small state machine driven from React props, so a declarative scene graph adds cost but no clarity.
        </p>
        <p>
          <strong>OGL, not chosen despite the size:</strong> twelve times smaller and the fastest to start, but lighting,
          fog and instancing had to be written by hand, and shadows and picking do not exist. Rebuilding those would cost
          more code than the bytes it saves. Worth revisiting for a lightweight phone mode.
        </p>
      </div>
    </section>
  );
}

const heapMb = () => (performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null);

async function measureOne(tech, stage) {
  const t0 = performance.now();
  const mod = await tech.load();
  const tLoaded = performance.now();
  const inst = await mod.mount(stage);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const tFirst = performance.now();
  const rec = recordFrames(TRANSITION_MS + 150);
  await inst.run();
  const frames = await rec;
  const result = {
    id: tech.id,
    label: tech.label,
    backend: inst.backend,
    loadMs: Math.round(tLoaded - t0),
    firstFrameMs: Math.round(tFirst - t0),
    median: +frames.median.toFixed(1),
    p95: +frames.p95.toFixed(1),
    worst: +frames.worst.toFixed(1),
    frames: frames.frames,
    heapMb: heapMb() && +heapMb().toFixed(1),
  };
  return { result, inst };
}

export default function TechLab() {
  const id = useId();
  const stage = useRef(null);
  const current = useRef(null);
  const [tech, setTech] = useState('three-webgl');
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = 'Atlas II technology lab — Nyayam Research Lab';
    // ?tech=<id>&auto=1 measures one technology in a fresh page (used by scripts/measure-atlas.mjs).
    const params = new URLSearchParams(window.location.hash.split('?')[1] ?? '');
    const auto = TECHS.find((t) => t.id === params.get('tech'));
    if (auto && params.get('auto')) {
      (async () => {
        const { result } = await measureOne(auto, stage.current);
        window.__techlab = result;
        setResults([result]);
      })().catch((e) => {
        window.__techlab = { id: auto.id, error: String(e?.message ?? e) };
      });
    }
    return () => current.current?.dispose();
  }, []);

  async function run() {
    setBusy(true);
    current.current?.dispose();
    current.current = null;
    try {
      const t = TECHS.find((x) => x.id === tech);
      const { result, inst } = await measureOne(t, stage.current);
      current.current = inst;
      setResults((r) => [result, ...r].slice(0, 12));
    } catch (e) {
      setResults((r) => [{ id: tech, label: tech, error: String(e?.message ?? e) }, ...r]);
    }
    setBusy(false);
  }

  return (
    <article aria-labelledby={`${id}-t`} className="mx-auto max-w-[96rem] px-4 pt-8 pb-16 sm:px-6 lg:pt-12">
      <div className="flex flex-wrap items-center gap-3">
        <Stamp />
        <span className="text-sm text-ink-2">Atlas II research: rendering technology comparison</span>
      </div>
      <h1 id={`${id}-t`} className="display-tight mt-5 text-hero">
        Atlas II technology lab
      </h1>
      <p className="mt-3 max-w-3xl text-xl leading-snug text-pretty">
        One micro-scene, four technologies: about 500 Article blocks, 300 reference arcs and the same focus transition (the
        most-connected Article and its neighbours rise while the camera moves in). Same data, same timings, frames drawn
        only on demand.
      </p>
      <div className="mt-6 flex flex-wrap items-end gap-4">
        <fieldset>
          <legend className="text-sm font-semibold">Technology</legend>
          <div className="mt-2 flex flex-wrap gap-1 rounded-xl bg-table p-1">
            {TECHS.map((t) => (
              <label key={t.id} className={`flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-sm font-semibold has-focus-visible:outline-3 has-focus-visible:outline-focus ${tech === t.id ? 'bg-ink text-paper' : ''}`}>
                <input type="radio" className="sr-only" name={`${id}-tech`} checked={tech === t.id} onChange={() => setTech(t.id)} />
                {t.label}
              </label>
            ))}
          </div>
        </fieldset>
        <button type="button" onClick={run} disabled={busy} className="min-h-11 rounded-full bg-ink px-5 font-semibold text-paper disabled:opacity-50">
          {busy ? 'Measuring…' : 'Load and run the transition'}
        </button>
      </div>
      <p className="mt-2 text-sm text-ink-2">{TECHS.find((t) => t.id === tech).notes}</p>
      <div ref={stage} className="relative mt-5 h-[28rem] overflow-hidden rounded-[1.5rem] bg-[#eef0f2]" aria-hidden="true" />
      {results.length > 0 && (
        <table className="mt-5 w-full text-sm tabular">
          <caption className="text-start font-semibold">Results in this browser (fresh-page measurements are in the README)</caption>
          <thead>
            <tr className="text-ink-2">
              <th className="py-1 text-start font-semibold">Technology</th>
              <th className="text-start font-semibold">Backend</th>
              <th className="text-start font-semibold">Module load</th>
              <th className="text-start font-semibold">To first frame</th>
              <th className="text-start font-semibold">Transition median / 95th / worst</th>
              <th className="text-start font-semibold">JS heap</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r, i) => (
              <tr key={i} className="border-t border-rule">
                <td className="py-1.5">{r.label}</td>
                {r.error ? (
                  <td colSpan={5} className="text-exclude">Failed: {r.error}</td>
                ) : (
                  <>
                    <td>{r.backend}</td>
                    <td>{r.loadMs} ms</td>
                    <td>{r.firstFrameMs} ms</td>
                    <td>
                      {r.median} / {r.p95} / {r.worst} ms
                    </td>
                    <td>{r.heapMb ?? '—'} MB</td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <Findings />
    </article>
  );
}
