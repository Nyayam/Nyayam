import { useCallback, useDeferredValue, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import data from '../../data/constitution.json';
import { Stamp } from '../../lab/Shell.jsx';
import { useReducedMotion } from '../../lab/motion.js';
import { hashQuery } from '../../lab/router.js';
import { buildModel, layoutModel, search } from './model.js';
import { ArticlePanel, HistoryPanel, IntroPanel, PartPanel, SearchPanel } from './panels.jsx';

const BEAT_MS = [0, 700, 650];

function webglAvailable() {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    return false;
  }
}

function Segmented({ legend, value, options, onChange, name }) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold">{legend}</legend>
      <div className="mt-1.5 flex gap-1 rounded-xl bg-paper p-1 shadow-[inset_0_0_0_1px_var(--color-rule)]">
        {options.map(([v, label]) => (
          <label key={v} className={`flex min-h-10 cursor-pointer items-center rounded-lg px-3 text-sm font-semibold whitespace-nowrap has-focus-visible:outline-3 has-focus-visible:outline-focus ${value === v ? 'bg-ink text-paper' : 'hover:bg-table'}`}>
            <input type="radio" className="sr-only" name={name} checked={value === v} onChange={() => onChange(v)} />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** The accessible, graphics-free mode: every Part and Article in order, selectable. */
function Outline({ model, focus, onGo, query }) {
  const q = query.trim();
  const hits = q ? new Set(search(model, q).map((h) => h.a)) : null;
  return (
    <nav aria-label="Outline of the Constitution" className="h-full space-y-1 overflow-y-auto rounded-[1.5rem] bg-paper p-4 sm:p-6">
      {model.parts.map((p) => {
        const list = hits ? p.articles.filter((a) => hits.has(a)) : p.articles;
        if (hits && list.length === 0) return null;
        return (
          <details key={p.id} open={Boolean(hits) || p.articles.includes(focus)} className="rounded-xl px-2 py-1">
            <summary className="flex min-h-11 cursor-pointer items-center gap-3">
              <span className="display text-lg" style={{ color: p.family.color }}>
                Part {p.id}
              </span>
              <span className="font-semibold">{p.title}</span>
              <span className="text-sm text-ink-2">{list.length}</span>
            </summary>
            <ul className="mt-1 mb-2 grid gap-0.5 ps-2 lg:grid-cols-2">
              {list.map((a) => (
                <li key={a.n}>
                  <button type="button" onClick={() => onGo(a)} aria-current={a === focus ? 'true' : undefined} className={`w-full rounded-lg px-2.5 py-1.5 text-start text-sm ${a === focus ? 'bg-ink text-paper' : 'hover:bg-table'} ${a.omitted ? 'text-ink-2' : ''}`}>
                    <span className="font-semibold">{a.n}</span> {a.heading}
                    {a.omitted && ' (omitted)'}
                  </button>
                </li>
              ))}
            </ul>
          </details>
        );
      })}
    </nav>
  );
}

/** `history`: false in the product, which retires the History lens (amendment notes parsed automatically from the
 *  edition's footnotes, known to land on neighbouring Articles). The lab keeps it, with its own warning. */
export default function Relief({ article: openOn = null, history = true } = {}) {
  const reduced = useReducedMotion();
  const id = useId();
  // Phones get a narrower territory map (Parts wrap into more rows), decided once when the page opens.
  const model = useMemo(() => layoutModel(buildModel(data), { width: window.innerWidth < 640 ? 52 : 118 }), []);
  const [view, setView] = useState('space');
  const [lens, setLens] = useState('connections');
  const [angle, setAngle] = useState('angled');
  const [level, setLevel] = useState('whole');
  const [part, setPart] = useState(null);
  const [article, setArticle] = useState(null);
  const [beat, setBeat] = useState(3);
  // A link from another concept can open the Relief on a search: #/relief?q=Article%2021.
  const [query, setQuery] = useState(() => hashQuery().get('q') ?? '');
  const [actKey, setActKey] = useState(null);
  const [year, setYear] = useState(2024);
  const [status, setStatus] = useState('Loading the space…');
  const [note, setNote] = useState('');
  const [scene, setScene] = useState(null);
  const hoverRef = useRef(null);
  const stage = useRef(null);
  const sceneRef = useRef(null);
  const timers = useRef([]);
  const panelRef = useRef(null);
  const results = useMemo(() => (query.trim() ? search(model, query) : []), [model, query]);
  const act = useMemo(() => model.acts.find((x) => x.key === actKey) ?? null, [model, actKey]);
  // The reading panel follows the selection a moment later (React renders it in the background), so the space
  // starts moving on the frame of the click. The year stays immediate: it drives a slider.
  const panel = useDeferredValue(useMemo(() => ({ lens, article, results, part, query, act }), [lens, article, results, part, query, act]));

  // ---------- the space: loaded after the page is usable, only if WebGL works ----------
  useEffect(() => {
    if (view !== 'space') return undefined;
    if (!webglAvailable()) {
      setNote('This browser could not start 3D graphics, so the Outline is shown. It holds everything the space holds.');
      setView('outline');
      return undefined;
    }
    let live = true;
    let ro;
    import('./ReliefScene.js')
      .then(({ ReliefScene }) => {
        if (!live || !stage.current) return;
        const space = new ReliefScene(stage.current.querySelector('[data-canvas-host]'), model, { mobile: window.innerWidth < 760 });
        sceneRef.current = space;
        window.__relief = space; // research hooks: the test suite reads the space's state; the measurement its start time
        window.__reliefReadyAt = performance.now();
        space.setReduced(reduced);
        ro = new ResizeObserver(() => space.resize());
        ro.observe(stage.current);
        setStatus('');
        setScene(space);
      })
      .catch(() => {
        setNote('The 3D module could not be loaded, so the Outline is shown. It holds everything the space holds.');
        setView('outline');
      });
    return () => {
      live = false;
      ro?.disconnect();
      setScene(null);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [view, model]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => sceneRef.current?.setReduced(reduced), [reduced]);

  const sceneState = useCallback(
    (over = {}) => ({
      level,
      part,
      article,
      lens,
      angle,
      matches: level === 'whole' && results.length && lens === 'connections' ? results.map((r) => r.a) : null,
      act,
      year,
      ...over,
    }),
    [level, part, article, lens, angle, results, act, year],
  );

  // Push every change of state (and each beat) into the space; also when the space is (re)created, e.g. after
  // switching back from the Outline, so it opens on the current focus.
  useEffect(() => {
    scene?.applyState(sceneState(), { beat });
  }, [scene, sceneState, beat]);

  const clearTimers = () => {
    for (const t of timers.current) clearTimeout(t);
    timers.current = [];
  };

  /** The answer to a selection appears in the space: if the page has scrolled the space out of view (or under the
   *  sticky lab bar), bring it back. Only in response to the reader's own selection. */
  const bringIntoView = useCallback(() => {
    const el = stage.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const top = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
    if (r.height > window.innerHeight - top) return;
    if (r.top < top - 1 || r.bottom > window.innerHeight + 1) window.scrollBy({ top: r.top - top - 12, behavior: reduced ? 'auto' : 'smooth' });
  }, [reduced]);

  // ---------- navigation: the focus transformation, in three captioned beats ----------
  const focusArticle = useCallback(
    (a, { replay = false } = {}) => {
      clearTimers();
      setLens('connections');
      setActKey(null);
      setQuery('');
      setPart(a.partRef);
      setArticle(a);
      setLevel('article');
      const fromSamePart = !replay && article && article.partRef === a.partRef;
      if (reduced || fromSamePart) {
        setBeat(3);
      } else {
        setBeat(1);
        timers.current.push(setTimeout(() => setBeat(2), BEAT_MS[1]));
        timers.current.push(setTimeout(() => setBeat(3), BEAT_MS[1] + BEAT_MS[2]));
      }
      panelRef.current?.scrollTo({ top: 0 });
      bringIntoView();
    },
    [article, reduced, bringIntoView],
  );

  // A link from an Article page in the Nyayam prototype opens the atlas on that Article (#/constitution/19/atlas).
  useEffect(() => {
    const n = openOn ?? hashQuery().get('article');
    const a = n ? model.articles.find((x) => x.n === String(n)) : null;
    if (a) focusArticle(a, { replay: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const enterPart = useCallback((p) => {
    clearTimers();
    setLens('connections');
    setQuery('');
    setArticle(null);
    setPart(p);
    setLevel('part');
    setBeat(3);
    panelRef.current?.scrollTo({ top: 0 });
    bringIntoView();
  }, [bringIntoView]);

  const toWhole = useCallback(() => {
    clearTimers();
    setArticle(null);
    setPart(null);
    setLevel('whole');
    setBeat(3);
  }, []);

  const up = useCallback(() => {
    if (level === 'article') enterPart(article.partRef);
    else toWhole();
  }, [level, article, enterPart, toWhole]);

  const showAct = (key) => {
    clearTimers();
    setLens('history');
    setActKey(key);
    setArticle(null);
    setLevel('whole');
    setBeat(3);
  };

  // ---------- pointer: drag to move, wheel or pinch to zoom, select a block or a territory ----------
  const drag = useRef({ pointers: new Map(), moved: false, dist: 0 });
  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    drag.current.moved = false;
    drag.current.dist = 0;
  };
  const onPointerMove = (e) => {
    const sc = sceneRef.current;
    if (!sc) return;
    const d = drag.current;
    const prev = d.pointers.get(e.pointerId);
    if (!prev) {
      const r = e.currentTarget.getBoundingClientRect();
      const hit = sc.pick(e.clientX - r.left, e.clientY - r.top);
      hoverRef.current?.(hit ? { ...hit, x: e.clientX - r.left, y: e.clientY - r.top } : null);
      return;
    }
    const cur = { x: e.clientX, y: e.clientY };
    d.pointers.set(e.pointerId, cur);
    if (d.pointers.size === 2) {
      const [a, b] = [...d.pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (d.dist) sc.zoom(d.dist / dist);
      d.dist = dist;
      d.moved = true;
      return;
    }
    if (Math.abs(cur.x - prev.x) + Math.abs(cur.y - prev.y) > 0) {
      if (Math.hypot(cur.x - prev.x, cur.y - prev.y) > 1.5) d.moved = true;
      sc.pan(cur.x - prev.x, cur.y - prev.y);
    }
  };
  const onPointerUp = (e) => {
    const d = drag.current;
    d.pointers.delete(e.pointerId);
    if (d.pointers.size < 2) d.dist = 0;
    if (d.moved || !sceneRef.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    const hit = sceneRef.current.pick(e.clientX - r.left, e.clientY - r.top);
    if (hit?.article) focusArticle(hit.article);
    else if (hit?.part) enterPart(hit.part);
  };
  useEffect(() => {
    const el = stage.current?.querySelector('[data-canvas-host]');
    if (!el) return undefined;
    const onWheel = (e) => {
      e.preventDefault();
      sceneRef.current?.zoom(Math.exp(e.deltaY * 0.0012));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [view]);

  // ---------- keyboard: the space is operable without a pointer ----------
  const onKeyDown = (e) => {
    const all = model.articles;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (level !== 'whole') up();
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      if (article) focusArticle(all[(article.index + dir + all.length) % all.length]);
      else if (part) focusArticle(dir > 0 ? part.articles[0] : part.articles.at(-1));
      else focusArticle(all[dir > 0 ? 0 : all.length - 1]);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const dir = e.key === 'ArrowDown' ? 1 : -1;
      const cur = part ? part.index : -1;
      enterPart(model.parts[(cur + dir + model.parts.length) % model.parts.length]);
    } else if (e.key === '+' || e.key === '=') sceneRef.current?.zoom(0.8);
    else if (e.key === '-') sceneRef.current?.zoom(1.25);
  };

  const captions = article
    ? [
        `Part ${article.part}: ${article.partRef.title}`,
        `Article ${article.n}: ${article.heading}`,
        article.out.length + article.in.length === 0
          ? 'No other Article mentions it by number, and it mentions none'
          : [article.out.length && `it mentions ${article.out.map((a) => a.n).join(', ')}`, article.in.length && `mentioned by ${article.in.map((a) => a.n).join(', ')}`]
              .filter(Boolean)
              .join('; ')
              .replace(/^./, (c) => c.toUpperCase()),
      ]
    : null;

  const live = article
    ? `Article ${article.n}, ${article.heading}. Part ${article.part}. ${article.out.length} mentioned, mentioned by ${article.in.length}.`
    : part
      ? `Part ${part.id}, ${part.title}, ${part.articles.length} entries.`
      : 'The whole Constitution.';

  return (
    <div className="border-y border-rule bg-table/60">
      <div className="mx-auto max-w-[110rem] px-3 py-5 sm:px-6 lg:py-6">
        <p className="mb-4 max-w-5xl rounded-xl bg-[#fff4d6] px-4 py-3 text-[0.9375rem] text-[#5b3b00] text-pretty">
          <strong>Future scope, north-star concept.</strong> The Constitution explorer is future scope in the approved report
          (§29). Data: the Legislative Department’s edition “As on 1st May, 2024”, parsed automatically as a research
          fixture; not a registered source, not legally verified. Connections are only mentions of an Article by number.{' '}
          <a href="#/atlas-lab" className="inline-block py-1 font-semibold underline underline-offset-4">
            How the renderer was chosen
          </a>
        </p>

        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          <div className="min-w-[15rem] flex-1">
            <label htmlFor={`${id}-q`} className="text-sm font-semibold">
              Find in the Constitution
            </label>
            <input
              id={`${id}-q`}
              type="search"
              value={query}
              onChange={(e) => {
                clearTimers();
                setQuery(e.target.value);
                setLens('connections');
                setArticle(null);
                setPart(null);
                setLevel('whole');
                setBeat(3);
              }}
              placeholder="Article 21, education, emergency, equality…"
              className="mt-1.5 h-11 w-full rounded-xl border-2 border-line bg-paper px-3.5 text-[1.0625rem] outline-none focus-visible:border-ink"
            />
          </div>
          <Segmented legend="Height shows" name={`${id}-lens`} value={lens} onChange={(v) => { clearTimers(); setLens(v); if (v === 'history') { setArticle(null); setLevel('whole'); setQuery(''); } setBeat(3); }} options={history ? [['connections', 'Connections'], ['history', 'History']] : [['connections', 'Connections']]} />
          <Segmented legend="Look" name={`${id}-angle`} value={angle} onChange={setAngle} options={[['angled', 'At an angle'], ['above', 'From above']]} />
          <Segmented legend="View" name={`${id}-view`} value={view} onChange={(v) => { setNote(''); setView(v); }} options={[['space', 'Space'], ['outline', 'Outline']]} />
        </div>
        {note && <p className="mt-2 text-sm text-exclude">{note}</p>}

        <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_29rem]">
          <div className="min-w-0">
            {view === 'space' ? (
              <div
                ref={stage}
                tabIndex={0}
                role="group"
                aria-roledescription="Constitution space"
                aria-label="The Constitution in relief. Arrow keys move between Articles (left and right) and Parts (up and down); Escape steps out; plus and minus zoom."
                onKeyDown={onKeyDown}
                className="relative h-[72svh] min-h-[28rem] overflow-hidden rounded-[1.5rem] bg-[#eceef1] outline-none focus-visible:outline-3 focus-visible:outline-focus sm:h-[44rem]"
              >
                <div data-canvas-host className="absolute inset-0" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onPointerLeave={() => hoverRef.current?.(null)} />
                {scene && <SpaceLabels sc={scene} stageRef={stage} model={model} level={level} part={part} article={article} lens={lens} beat={beat} results={results} year={year} hoverRef={hoverRef} />}
                {status && <p className="absolute inset-0 flex items-center justify-center text-ink-2">{status}</p>}

                {/* Where you are */}
                <nav data-reserve aria-label="Where you are" className="absolute start-3 top-3 flex flex-wrap items-center gap-1 rounded-full bg-paper/92 px-1.5 py-1 text-sm shadow-sm">
                  <button type="button" onClick={toWhole} className={`min-h-9 rounded-full px-3 font-semibold ${level === 'whole' ? 'bg-ink text-paper' : 'hover:bg-table'}`}>
                    Constitution
                  </button>
                  {part && (
                    <>
                      <span aria-hidden="true" className="text-ink-2">/</span>
                      <button type="button" onClick={() => enterPart(part)} className={`min-h-9 rounded-full px-3 font-semibold ${level === 'part' ? 'bg-ink text-paper' : 'hover:bg-table'}`}>
                        Part {part.id}
                      </button>
                    </>
                  )}
                  {article && (
                    <>
                      <span aria-hidden="true" className="text-ink-2">/</span>
                      <span className="rounded-full bg-ink px-3 py-1.5 font-semibold text-paper">Article {article.n}</span>
                    </>
                  )}
                </nav>
                <div data-reserve className="absolute start-3 top-[3.6rem] sm:start-auto sm:end-3 sm:top-3">
                  <Stamp className="bg-paper/92" />
                </div>

                {/* The three beats of the focus transformation, as captions and as a step-through. */}
                {captions && lens === 'connections' && (
                  <div data-reserve className="absolute inset-x-3 bottom-3 rounded-2xl bg-paper/95 p-3 shadow-md sm:inset-x-auto sm:start-3 sm:max-w-[34rem]">
                    <ol className="space-y-1">
                      {captions.map((c, i) => (
                        <li key={i} className={`flex gap-2.5 text-[0.9375rem] leading-snug transition-opacity duration-300 ${beat >= i + 1 ? 'opacity-100' : 'opacity-35'} ${i !== 1 && beat !== i + 1 ? 'max-sm:hidden' : ''}`}>
                          <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-ink text-[0.6875rem] font-semibold text-paper tabular">{i + 1}</span>
                          <span className={i === 1 ? 'font-semibold' : ''}>{c}</span>
                        </li>
                      ))}
                    </ol>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="text-[0.8125rem] text-ink-2 max-sm:sr-only">Step through:</span>
                      {['Part', 'Article', 'Connections'].map((s, i) => (
                        <button key={s} type="button" onClick={() => { clearTimers(); setBeat(i + 1); }} aria-pressed={beat === i + 1} className={`min-h-9 rounded-full px-3 text-[0.8125rem] font-semibold ${beat === i + 1 ? 'bg-ink text-paper' : 'bg-table hover:bg-rule'}`}>
                          {s}
                        </button>
                      ))}
                      {!reduced && (
                        <button type="button" onClick={() => focusArticle(article, { replay: true })} className="min-h-9 rounded-full px-3 text-[0.8125rem] font-semibold underline underline-offset-4">
                          Replay
                        </button>
                      )}
                    </div>
                  </div>
                )}
                <div data-reserve className="absolute end-3 top-1/2 flex -translate-y-1/2 flex-col gap-1.5 sm:top-auto sm:bottom-3 sm:translate-y-0 sm:flex-row">
                  <button type="button" onClick={() => sceneRef.current?.zoom(0.75)} className="size-11 rounded-full bg-paper text-xl font-semibold shadow" aria-label="Zoom in">+</button>
                  <button type="button" onClick={() => sceneRef.current?.zoom(1.33)} className="size-11 rounded-full bg-paper text-xl font-semibold shadow" aria-label="Zoom out">−</button>
                </div>
                <p className="sr-only" aria-live="polite">{live}</p>
              </div>
            ) : (
              <div className="h-[72svh] min-h-[28rem] sm:h-[44rem]">
                <Outline model={model} focus={article} onGo={focusArticle} query={query} />
              </div>
            )}
            {view === 'space' && (
              <p className="mt-2 text-sm text-ink-2 text-pretty">
                Drag to move across the Constitution, scroll or pinch to zoom, select a block or a territory. With the keyboard:
                focus the space, then use the arrow keys and Escape.
              </p>
            )}
          </div>

          <aside ref={panelRef} aria-label="Reading panel" className="min-w-0 overflow-y-auto rounded-[1.5rem] bg-paper p-5 sm:p-6 xl:h-[44rem]">
            {panel.lens === 'history' ? (
              <HistoryPanel model={model} act={panel.act} year={year} onAct={(k) => setActKey(k)} onYear={setYear} onGo={focusArticle} />
            ) : panel.article ? (
              <ArticlePanel article={panel.article} onGo={focusArticle} onPart={enterPart} onAct={showAct} history={history} />
            ) : panel.results.length ? (
              <SearchPanel query={panel.query} results={panel.results} onGo={focusArticle} onClear={() => setQuery('')} />
            ) : panel.part ? (
              <PartPanel part={panel.part} onGo={focusArticle} onUp={toWhole} />
            ) : panel.query.trim() ? (
              <p className="text-ink-2">Nothing matches “{panel.query}”. Try an Article number or a single word.</p>
            ) : (
              <IntroPanel model={model} onPart={enterPart} onGo={focusArticle} />
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

/** DOM labels placed where the space draws things. Re-renders with the space's frames, on its own, so the
 *  reading panel does not re-render on every animation frame. Also shows the hover name. */
/** DOM labels placed where the space draws things. React renders them only when the state changes; on every frame
 *  of the space they are positioned directly (transform, visibility), so animation never re-renders React. */
function SpaceLabels({ sc, stageRef, model, level, part, article, lens, beat, results, year, hoverRef }) {
  const els = useRef(new Map());
  const shown = useRef(new Map());
  const reserved = useRef([]);
  const hoverBox = useRef(null);
  const [hoverArticle, setHoverArticle] = useState(null);

  // Which labels exist in this state. Each has an anchor (a point in the space) and one or more variants (a full
  // label, then a compact one), tried in order wherever there is room.
  const items = useMemo(() => {
    const list = [];
    const top = (a, dy) => () => {
      const t = sc.articleTop(a);
      return sc.project(t.x, t.y + dy, t.z);
    };
    if (article && lens === 'connections') {
      list.push({ key: `f-${article.n}`, anchor: top(article, 0.6), force: true, variants: [{ w: 250, h: 56, node: <FocusLabel a={article} /> }] });
      if (beat >= 3) {
        for (const t of [...article.out, ...article.in]) {
          const rel = article.out.includes(t) ? `mentioned by ${article.n}` : `mentions ${article.n}`;
          list.push({
            key: `c-${t.n}`,
            anchor: top(t, 0.5),
            variants: [
              { w: 200, h: 46, node: <LinkLabel a={t} rel={rel} /> },
              { w: 44, h: 22, node: <Chip n={t.n} /> },
            ],
          });
        }
      }
    }
    if (results.length && level === 'whole' && lens === 'connections') {
      for (const { a } of results.slice(0, 60)) {
        list.push({ key: `s-${a.n}`, anchor: top(a, 0.3), gap: 2, variants: [{ w: 14 + 8 * a.n.length, h: 22, node: <Chip n={a.n} /> }] });
      }
    }
    if (level === 'part' && part && lens === 'connections') {
      for (const a of part.articles) {
        const node = <span className="block text-[0.75rem] font-semibold text-ink">{a.n}</span>;
        list.push({ key: `n-${a.n}`, anchor: top(a, 0.2), gap: 1, variants: [{ w: 8 + 7 * a.n.length, h: 16, node }] });
      }
    }
    if (lens === 'history') {
      for (let yr = 1950; yr <= 2020; yr += 10) {
        const node = <span className="block text-[0.75rem] font-semibold text-ink-2 tabular">{yr}</span>;
        list.push({ key: `y-${yr}`, fixed: { dx: -44, dy: 8 }, anchor: () => sc.project(sc.ruler.x, 0.7 + (yr - 1950) * 0.3, sc.ruler.z), variants: [{ w: 44, h: 18, node }] });
      }
      const node = <span className="block rounded-md bg-[#1d5fc4] px-2 py-0.5 text-[0.75rem] font-semibold whitespace-nowrap text-white">Up to {year}</span>;
      list.push({ key: 'plane', force: true, anchor: () => sc.project(sc.ruler.x + 6, 0.7 + (year - 1950) * 0.3, sc.ruler.z - 4), variants: [{ w: 120, h: 22, node }] });
    }
    // Part names below each territory's front-left corner: the Part in focus first and larger; a title when there is room.
    const order = part ? [part, ...model.parts.filter((p) => p !== part)] : model.parts;
    for (const p of order) {
      const focused = part === p;
      const count = results.length && level === 'whole' ? results.filter((r) => r.a.partRef === p).length : 0;
      const variants = [{ w: focused ? 230 : 200, h: focused ? 48 : 34, node: <PartLabel p={p} full focused={focused} count={count} /> }];
      if (!focused) variants.push({ w: 64, h: 18, node: <PartLabel p={p} full={false} focused={false} count={count} /> });
      list.push({ key: `p-${p.id}`, part: p, focused, variants });
    }
    return list;
  }, [sc, model, level, part, article, lens, beat, results, year]);

  // Screen areas the space's own controls occupy (breadcrumb, stamp, captions, zoom): labels keep out of them.
  useLayoutEffect(() => {
    const host = stageRef.current;
    if (!host) return;
    const o = host.getBoundingClientRect();
    reserved.current = [...host.querySelectorAll('[data-reserve]')].map((el) => {
      const r = el.getBoundingClientRect();
      return { x1: r.left - o.left - 6, y1: r.top - o.top - 6, x2: r.right - o.left + 6, y2: r.bottom - o.top + 6 };
    });
  }, [stageRef, article, beat, level, lens, results, sc.w, sc.h]);

  const place = useCallback(() => {
    const placed = [...reserved.current];
    const hits = (b, set) => set.some((p) => !(b.x2 < p.x1 || b.x1 > p.x2 || b.y2 < p.y1 || b.y1 > p.y2));
    const inside = (b) => b.x1 >= 4 && b.y1 >= 4 && b.x2 <= sc.w - 4 && b.y2 <= sc.h - 4;
    const box = (x, y, w, h) => ({ x, y, x1: x, y1: y - h, x2: x + w, y2: y });
    for (const it of items) {
      let chosen = -1;
      let at = null;
      if (it.part) {
        const p = it.part;
        const y = (sc.plates[p.index]?.y ?? 0) + 0.45;
        const pos = sc.project(p.x + 0.3, y, p.z + p.d + 0.6);
        const corner = sc.project(p.x + p.w, y, p.z + p.d + 0.6);
        const width = pos && corner ? corner.x - pos.x : 0;
        it.variants.forEach((v, i) => {
          const titled = i === 0 && !it.focused;
          if (chosen >= 0 || !pos || (titled && width <= 110)) return;
          const b = box(pos.x, pos.y + v.h + 4, titled ? Math.min(width, v.w) : v.w, v.h);
          if (inside(b) && !hits(b, it.focused ? reserved.current : placed)) [chosen, at] = [i, b];
        });
      } else {
        const a = it.anchor();
        if (a && it.fixed) {
          const b = box(a.x + it.fixed.dx, a.y + it.fixed.dy, it.variants[0].w, it.variants[0].h);
          if (inside(b)) [chosen, at] = [0, b];
        } else if (a) {
          const g = it.gap ?? 6;
          it.variants.forEach((v, i) => {
            if (chosen >= 0) return;
            const spots = [box(a.x + g, a.y - g, v.w, v.h), box(a.x - v.w - g, a.y - g, v.w, v.h), box(a.x + g, a.y + v.h + g, v.w, v.h), box(a.x - v.w - g, a.y + v.h + g, v.w, v.h)];
            const free = spots.find((b) => inside(b) && !hits(b, placed));
            // A forced label (the focused Article) that fits nowhere is clamped into the space rather than cut off.
            const clamp = (q) => box(Math.max(4, Math.min(q.x, sc.w - v.w - 4)), Math.max(v.h + 4, Math.min(q.y, sc.h - 4)), v.w, v.h);
            const forced = it.force ? (spots.find((b) => inside(b) && !hits(b, reserved.current)) ?? spots.find(inside) ?? clamp(spots[0])) : null;
            if (free || forced) [chosen, at] = [i, free ?? forced];
          });
        }
      }
      if (at) placed.push(at);
      // Write to the DOM only what changed: an unchanged style write still costs a style recalculation.
      it.variants.forEach((_, i) => {
        const id = `${it.key}/${i}`;
        const el = els.current.get(id);
        if (!el) return;
        const was = shown.current.get(id);
        const now = i === chosen ? `translate(${Math.round(at.x)}px, ${Math.round(at.y)}px) translateY(-100%)` : null;
        if (now === was) return;
        if (now) el.style.transform = now;
        if (Boolean(now) !== Boolean(was)) el.style.visibility = now ? 'visible' : 'hidden';
        shown.current.set(id, now);
      });
    }
  }, [items, sc]);

  useLayoutEffect(place, [place]);
  useEffect(() => sc.onRender(place), [sc, place]);
  useEffect(() => {
    hoverRef.current = (h) => {
      setHoverArticle(h?.article ?? null);
      if (h && hoverBox.current) hoverBox.current.style.transform = `translate(${Math.round(Math.min(h.x + 14, sc.w - 290))}px, ${Math.round(h.y + 14)}px)`;
    };
    return () => {
      hoverRef.current = null;
    };
  }, [hoverRef, sc]);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {items.flatMap((it) =>
        it.variants.map((v, i) => (
          <div
            key={`${it.key}/${i}`}
            ref={(el) => {
              if (el) els.current.set(`${it.key}/${i}`, el);
              else {
                els.current.delete(`${it.key}/${i}`);
                shown.current.delete(`${it.key}/${i}`);
              }
            }}
            className="invisible absolute top-0 left-0 will-change-transform"
          >
            {v.node}
          </div>
        )),
      )}
      <div ref={hoverBox} className={`absolute top-0 left-0 max-w-[18rem] rounded-lg bg-ink px-2.5 py-1.5 text-[0.8125rem] text-paper shadow-lg ${hoverArticle ? '' : 'invisible'}`}>
        {hoverArticle && (
          <>
            <span className="font-semibold">Article {hoverArticle.n}</span> {hoverArticle.heading}
          </>
        )}
      </div>
    </div>
  );
}

function Chip({ n }) {
  return <span className="block rounded bg-ink px-1.5 py-0.5 text-[0.75rem] leading-[1.125rem] font-semibold whitespace-nowrap text-paper">{n}</span>;
}

function PartLabel({ p, full, focused, count }) {
  return (
    <div className={`whitespace-nowrap ${focused ? 'rounded-lg bg-paper/90 px-2 py-1 shadow-sm' : ''}`}>
      <p className={`display leading-none ${focused ? 'text-[1.25rem]' : 'text-[0.9375rem]'}`} style={{ color: p.family.color }}>
        Part {p.id}
        {count > 0 && <span className="ms-1.5 rounded-full bg-ink px-1.5 py-0.5 align-middle font-sans text-[0.6875rem] font-semibold text-paper">{count}</span>}
      </p>
      {full && <p className={`max-w-[13rem] truncate leading-tight text-ink ${focused ? 'text-[0.875rem]' : 'text-[0.75rem]'}`}>{p.title}</p>}
    </div>
  );
}

function FocusLabel({ a }) {
  return (
    <div className="max-w-[17rem] rounded-xl bg-ink px-3 py-2 text-paper shadow-lg">
      <p className="display text-[1.375rem] leading-none">Article {a.n}</p>
      <p className="mt-0.5 text-[0.8125rem] leading-snug">{a.heading}</p>
    </div>
  );
}

function LinkLabel({ a, rel }) {
  return (
    <div className="max-w-[13rem] rounded-lg bg-paper px-2.5 py-1.5 shadow-md" style={{ borderInlineStart: `4px solid ${a.partRef.family.color}` }}>
      <p className="text-[0.8125rem] leading-tight font-semibold">Article {a.n}</p>
      <p className="truncate text-[0.75rem] leading-tight text-ink-2">{a.heading}</p>
      <p className="text-[0.6875rem] text-ink-2">{rel}</p>
    </div>
  );
}
