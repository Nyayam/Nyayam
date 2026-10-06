// Layers — temporal legal strata. "Which version of this rule applies on this date?"
// The answer is a place: the face where the date plane cuts the strata. Everything below it is history, everything
// above it has not happened yet, and an amendment is a seam through exactly the provisions it changes.
// 3D (three.js) for discovery, chronology and hierarchy; DOM for every word, date and citation.
// P-3 study: two treatments of law that is made but not yet in force, switchable (#/layers?p3=strata); see PENDING_STYLES
// and P3_STUDY.md. "Held apart" is the default because it never leads with a text that is not yet law; P-3 stays open.
import { memo, useCallback, useDeferredValue, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from '../../lab/motion.js';
import { hashQuery } from '../../lab/router.js';
import CoreCard from './CoreCard.jsx';
import Elevation, { useElevationProjector } from './Elevation.jsx';
import TimeBlade from './TimeBlade.jsx';
import { AHEAD_NOTE, D, DAY, INSTRUMENTS, PENDING_STYLES, TODAY, TOPICS, T_MAX, T_MIN, elsewhere, fmt, fmtShort, isAhead, searchStrata, stateAt, summaryAt, valueAt, versionAt } from './strata.js';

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
      <div className="flex gap-0.5 rounded-full bg-[#1b202a] p-0.5 shadow-[inset_0_0_0_1px_#2c3342]">
        {options.map(([v, label]) => (
          <label key={v} className={`flex min-h-10 cursor-pointer items-center rounded-full px-3.5 text-[0.875rem] font-semibold whitespace-nowrap transition-colors duration-150 has-focus-visible:outline-3 has-focus-visible:outline-[#8fb2ff] ${value === v ? 'bg-[#f3f5f8] text-[#0d1016]' : 'text-[#c5ccd8] hover:bg-[#262c38]'}`}>
            <input type="radio" className="sr-only" name={name} checked={value === v} onChange={() => onChange(v)} />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
});

/** Search as a way into the strata: results are places; choosing one moves the date and opens the core. */
const Search = memo(function Search({ query, setQuery, results, active, setActive, onChoose, id }) {
  const [closed, setClosed] = useState(false);
  const open = query.trim().length >= 2 && !closed;
  const away = open && !results.length ? elsewhere(query) : null;
  return (
    <div className="relative w-full sm:w-[22rem]">
      <label htmlFor={`${id}-q`} className="sr-only">
        Find a provision, a phrase or a duty
      </label>
      <input
        id={`${id}-q`}
        type="search"
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-results`}
        aria-activedescendant={open && results.length ? `${id}-r${active}` : undefined}
        aria-autocomplete="list"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setClosed(false);
        }}
        onFocus={() => setClosed(false)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActive((a) => Math.min(results.length - 1, a + 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((a) => Math.max(0, a - 1));
          } else if (e.key === 'Enter' && results[active]) {
            e.preventDefault();
            setClosed(true);
            onChoose(results[active]);
          } else if (e.key === 'Escape') {
            if (open) setClosed(true);
            else setQuery('');
          }
        }}
        placeholder="Find: grievance officer, dark patterns, District Commission…"
        className="h-11 w-full rounded-full border-0 bg-[#f3f5f8] px-4 text-[1rem] text-[#0d1016] placeholder:text-[#5d6575] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#8fb2ff]"
      />
      {open && (
        <div id={`${id}-results`} role="listbox" aria-label="Places in the strata" className="absolute inset-x-0 top-12 z-20 max-h-[22rem] overflow-y-auto rounded-2xl bg-[#f3f5f8] p-1.5 text-[#0d1016] shadow-[0_18px_50px_-12px_rgb(0_0_0/0.7)]">
          {results.length ? (
            results.slice(0, 12).map((r, i) => (
              <button
                key={r.topic.id + r.column.id}
                id={`${id}-r${i}`}
                role="option"
                aria-selected={i === active}
                type="button"
                onPointerEnter={() => setActive(i)}
                onClick={() => {
                  setClosed(true);
                  onChoose(r);
                }}
                className={`block w-full rounded-xl px-3 py-2 text-start transition-colors duration-100 ${i === active ? 'bg-[#dfe4eb]' : ''}`}
              >
                <span className="font-semibold">{r.column.act ? r.column.label : r.column.cite}</span>{' '}
                <span className="text-[#4b5260]">{r.column.act ? r.topic.title : r.column.label}</span>
                <span className="block text-[0.8125rem] text-[#4b5260]">
                  {r.versions.length
                    ? `In the ${r.versions.map((x) => (x.inst === 'act' ? 'Act' : new Date(x.from).getUTCFullYear())).join(' and ')} text`
                    : 'Matches the label'}
                </span>
              </button>
            ))
          ) : away ? (
            <p className="px-3 py-2.5 text-[0.9375rem]">
              {away.text}{' '}
              <a href={away.href} className="font-semibold underline underline-offset-4">
                {away.link}
              </a>
            </p>
          ) : (
            <p className="px-3 py-2.5 text-[0.9375rem] text-pretty">
              Nothing in these instruments mentions “{query.trim()}”. They are the Consumer Protection Act, 2019 (sections 34, 47, 58,
              94, 101), the Jurisdiction Rules, 2021 and the E-Commerce Rules, 2020 with their 2020 corrigendum and the 2021 and 2026
              amendments.
            </p>
          )}
        </div>
      )}
    </div>
  );
});

/** DOM labels placed where the space draws things; positioned on each frame, rendered only when the state changes. */
function SpaceLabels({ sc, topic, t: tExact, inspected, hover, cursor, group, pendingStyle }) {
  const els = useRef(new Map());
  // Rebuild the label set only when its content changes (the value that applies), not on every frame of a drag.
  const valueKey = topic.id === 'jurisdiction' ? topic.columns.map((c) => valueAt(c, tExact).applies).join() : '';
  const t = topic.id === 'jurisdiction' ? tExact : 0;
  // "Held": an instrument's labels follow its state on the date — not yet made (none), made and waiting, in force.
  const held = pendingStyle === 'held';
  const seamState = (ver) => (tExact >= ver.from ? 2 : tExact >= D(INSTRUMENTS[ver.inst].made) ? 1 : 0);
  const seamKey = held ? topic.columns.map((c) => c.versions.map(seamState).join('')).join() : '';
  const items = useMemo(() => {
    const list = [];
    // Citations along the front of the plinth, under each column, like a museum rail.
    const zoomed = Boolean(group || inspected || topic.id !== 'ecommerce');
    for (const c of topic.columns) {
      if (!zoomed && c !== hover && c !== cursor && (!group || c.group !== group)) continue;
      if (group && c.group !== group && c !== inspected) continue;
      const short = c.act ? c.label.replace(' Commission', '') : c.cite.replace('r. ', '');
      list.push({ key: `c-${c.id}`, at: () => sc.project(c.x, -0.42, 0.95 + (c === inspected ? 4.4 : 0)), w: 7 * short.length + 10, cls: 'rail', node: short, center: true, c });
    }
    for (const s of sc.groupSpans ?? []) {
      if (topic.id !== 'ecommerce' || inspected) continue;
      const full = `${s.group.label} · ${s.group.heading.replace(/\.$/, '')}`;
      list.unshift({ key: `g-${s.group.id}`, at: () => sc.project(s.x0, -0.95, 0.95), span: () => { const a = sc.project(s.x0, -0.95, 0.95); const b = sc.project(s.x1, -0.95, 0.95); return a && b ? b.x - a.x : 0; }, w: 7.2 * full.length, wShort: 60, cls: 'group', node: full, short: s.group.label });
    }
    if (inspected) {
      // nothing: the reading card names the parent
    } else if (topic.parent) {
      list.push({ key: 'parent', at: () => sc.project(sc.bounds.x1 + 0.4, 0.5, -1.0), w: 300, right: true, cls: 'parent', node: <>Behind: {topic.parent.label}<br />commencement not in this research set</> });
    } else {
      list.push({ key: 'act-lane', at: () => sc.project(sc.bounds.x1 + 0.4, 0.5, -1.55), w: 260, right: true, cls: 'parent', node: <>Behind: the Act’s own figures<br />(ss. 34, 47, 58)</> });
    }
    // One label per instrument seam, at the right end of the provisions it changes.
    const seen = new Set();
    for (const c of [...topic.columns].reverse()) {
      for (const ver of c.versions) {
        if (ver.how === 'made' || seen.has(ver.inst)) continue;
        seen.add(ver.inst);
        const inst = INSTRUMENTS[ver.inst];
        const st = held ? seamState(ver) : 2;
        if (st === 0) continue;
        const text = st === 1 ? `${inst.gsr} · from ${fmt(ver.from)} · not in force yet` : `${inst.gsr} · ${ver.how} · ${fmt(ver.from)}`;
        list.push({ key: `s-${ver.inst}`, at: () => sc.project(c.x + 0.7, sc.yAt(ver.from), 0.5), w: Math.round(text.length * 6.4 + 18), cls: 'seam', node: text, color: inst.color });
      }
    }
    if (inspected) {
      // The core's strata, annotated beside it.
      for (const ver of inspected.versions) {
        const top = Math.min(ver.to, T_MAX);
        const mid = (ver.from + top) / 2;
        const inst = INSTRUMENTS[ver.inst];
        const st = held ? seamState(ver) : 2;
        if (st === 0) continue;
        if (st === 1) {
          // Its footprint: the date it begins, and that it is not in force yet.
          list.push({ key: `v-${ver.key}`, at: () => sc.project(inspected.x + 0.62, sc.yAt(ver.from), 4.4), w: 190, cls: 'core', color: inst.color, node: <><span className="block font-semibold">From {fmtShort(ver.from)}: not in force yet</span><span className="block opacity-80">{inst.short}</span></> });
          continue;
        }
        list.push({
          key: `v-${ver.key}`,
          at: () => sc.project(inspected.x + 0.62, sc.yAt(mid), 4.4),
          w: 170,
          cls: 'core',
          node: (
            <>
              <span className="block font-semibold">{ver.how === 'made' ? 'As made' : ver.how === 'prescribed' ? 'Rules' : `${ver.how[0].toUpperCase()}${ver.how.slice(1)}`}, {new Date(ver.from).getUTCFullYear()}</span>
              <span className="block opacity-80">{inst.short}</span>
            </>
          ),
          color: inst.color,
        });
      }
    }
    if (topic.id === 'jurisdiction') {
      // Callouts: one per Commission, stacked at the right, each joined by a leader line to the face the date cuts.
      topic.columns.forEach((c, k) => {
        const v = valueAt(c, t);
        if (v.applies === 'none' || v.applies === 'dormant') return;
        const front = v.applies === 'rules';
        list.push({
          key: `callout-${c.id}`,
          callout: k,
          target: () => sc.project(c.x, sc.yAt(sc.t), front ? 0.5 : -1.95 + 0.5),
          w: 250,
          cls: 'callout',
          node: (
            <>
              <span className="block text-[0.75rem] font-semibold text-[#5d6575]">{c.label} · {front ? c.ruleCite : c.actCite}</span>
              <span className="law block text-[1.0625rem] leading-snug">{front ? c.value.rules : c.value.act}</span>
              {front && (
                <span className="mt-1 block text-[0.75rem] text-[#5d6575]">
                  Behind it, displaced: <s>{c.value.act}</s> ({c.actCite})
                </span>
              )}
            </>
          ),
        });
      });
    }
    const focusCol = hover ?? cursor;
    if (focusCol && focusCol !== inspected) {
      list.push({ key: 'hover', at: () => sc.project(focusCol.x, sc.yAt(sc.t) + 0.3, 0.5), w: 240, cls: 'hover', node: <><span className="font-semibold">{focusCol.act ? focusCol.label : focusCol.cite}</span> {focusCol.act ? '' : focusCol.label}</> });
    }
    return list;
  }, [sc, topic, inspected, hover, cursor, valueKey, group, seamKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const lines = useRef(new Map());
  // Callout heights are read once when the labels change, never while placing: reading a height after writing a
  // position forces a layout, and placing runs on every rendered frame (that was the long frame on a topic switch).
  const heights = useRef(new Map());
  // What each label last received, so a frame writes only what changed. Cleared when the labels change (React may
  // have rewritten them).
  const last = useRef(new Map());
  useLayoutEffect(() => {
    last.current.clear();
    for (const it of items) if (it.callout != null) heights.current.set(it.key, els.current.get(it.key)?.offsetHeight ?? 64);
  }, [items]);
  const put = (key, el, transform, visible, text) => {
    const was = last.current.get(key) ?? {};
    if (text != null && was.text !== text) el.firstChild.textContent = text;
    if (visible && was.transform !== transform) el.style.transform = transform;
    if (was.visible !== visible) el.style.visibility = visible ? 'visible' : 'hidden';
    last.current.set(key, { transform: visible ? transform : was.transform, visible, text: text ?? was.text });
  };
  const place = useCallback(() => {
    const placed = [];
    let calloutY = (sc.safe?.t ?? 150) + 8;
    const hits = (b) => placed.some((p) => !(b.x2 < p.x1 || b.x1 > p.x2 || b.y2 < p.y1 || b.y1 > p.y2));
    for (const it of items) {
      const el = els.current.get(it.key);
      if (!el) continue;
      if (it.callout != null) {
        // Fixed slots at the right; the line runs from the callout to the cut face.
        const x = Math.round(sc.w - (sc.safe?.r ?? 40) + 24);
        const y = Math.round(calloutY);
        calloutY += (heights.current.get(it.key) ?? 64) + 12; // stacked by their own heights: never on top of each other
        put(it.key, el, `translate(${x}px, ${y}px)`, true);
        const tgt = it.target();
        const ln = lines.current.get(it.key);
        if (ln && tgt) {
          const v = `${x},${y + 22},${Math.round(tgt.x)},${Math.round(tgt.y)}`;
          if (ln.dataset.v !== v) {
            ln.dataset.v = v;
            ln.setAttribute('x1', x);
            ln.setAttribute('y1', y + 22);
            ln.setAttribute('x2', Math.round(tgt.x));
            ln.setAttribute('y2', Math.round(tgt.y));
          }
        }
        continue;
      }
      const p = it.at();
      if (!p) {
        put(it.key, el, null, false);
        continue;
      }
      let w = it.w;
      let text = null;
      if (it.cls === 'group') {
        const span = it.span();
        const full = span >= it.w * 0.9;
        text = full ? it.node : it.short;
        w = full ? it.w : it.wShort;
      }
      // Right-aligned labels end at their anchor (the section's right edge); no label runs off the stage or under the
      // reading card's side.
      const x = it.center ? p.x - w / 2 : it.right ? Math.min(p.x, sc.w - 16) - w : Math.min(p.x, sc.w - (sc.safe?.r ?? 16) - w);
      const b = { x1: x, y1: p.y - 10, x2: x + w, y2: p.y + 10 };
      const force = it.cls !== 'rail' || it.c === inspected || it.c === hover || it.c === cursor;
      if (!force && hits(b)) {
        put(it.key, el, null, false, text);
        continue;
      }
      placed.push(b);
      put(it.key, el, `translate(${Math.round(x)}px, ${Math.round(p.y)}px) translateY(-50%)`, true, text);
    }
  }, [items, inspected, hover, cursor]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(place, [place]);
  useEffect(() => sc.onRender(place), [sc, place]);

  const cls = {
    rail: 'text-[0.75rem] font-semibold text-[#9aa3b2] text-center tabular',
    group: 'text-[0.8125rem] font-semibold text-[#c5ccd8] whitespace-nowrap',
    parent: 'text-[0.75rem] leading-snug text-[#8a94a6] whitespace-nowrap text-end',
    seam: 'text-[0.75rem] font-semibold whitespace-nowrap rounded-full bg-[#0d1016]/80 px-2 py-0.5',
    core: 'text-[0.75rem] leading-tight rounded-md bg-[#0d1016]/85 px-2 py-1 text-[#e8eaee] border-s-4',
    hover: 'text-[0.8125rem] whitespace-nowrap rounded-lg bg-[#f3f5f8] px-2.5 py-1 text-[#0d1016] shadow-lg',
    callout: 'w-[15.5rem] rounded-xl bg-[#f3f5f8] px-3 py-2 text-[#0d1016] shadow-[0_12px_32px_-12px_rgb(0_0_0/0.7)]',
  };
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <svg className="absolute inset-0 size-full">
        {items
          .filter((it) => it.callout != null)
          .map((it) => (
            <g key={it.key}>
              <line ref={(el) => (el ? lines.current.set(it.key, el) : lines.current.delete(it.key))} stroke="#f3f5f8" strokeWidth="1" strokeOpacity="0.7" />
            </g>
          ))}
      </svg>
      {items.map((it) => (
        <div
          key={it.key}
          ref={(el) => {
            last.current.delete(it.key);
            if (el) els.current.set(it.key, el);
            else els.current.delete(it.key);
          }}
          className={`invisible absolute top-0 left-0 will-change-transform ${cls[it.cls]}`}
          style={{ width: it.center || it.right ? it.w : undefined, color: it.cls === 'seam' ? it.color : undefined, borderColor: it.cls === 'core' ? it.color : undefined }}
        >
          {it.cls === 'group' ? <span>{it.node}</span> : it.node}
        </div>
      ))}
    </div>
  );
}

const Legend = memo(function Legend({ pendingStyle }) {
  const rows = [
    ['solid', 'In force (below the date: its history)'],
    ['muted', 'Replaced'],
    pendingStyle === 'held' ? ['foot', 'Made, not yet in force: begins at the dashed line'] : ['outline', 'Not yet in force (above the date)'],
    ['hatch', 'Enacted; in-force date not recorded here'],
  ];
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[0.75rem] text-[#9aa3b2]">
      {rows.map(([k, l]) => (
        <li key={k} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={`inline-block ${k === 'foot' ? 'h-0 w-3.5 border-t-2 border-dashed border-[#c5ccd8]' : 'size-3 rounded-[2px]'} ${k === 'solid' ? 'bg-[#2fae86]' : k === 'muted' ? 'bg-[#4a515d]' : k === 'outline' ? 'border border-[#c5ccd8]' : k === 'foot' ? '' : 'bg-[repeating-linear-gradient(45deg,#8a94a6_0_2px,#4d5566_2px_5px)]'}`}
          />
          {l}
        </li>
      ))}
    </ul>
  );
});

/** P-3 study: the switch between the two treatments of law not yet in force. */
const PendingChoice = memo(function PendingChoice({ value, onChange, name }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span aria-hidden="true" className="text-[0.75rem] font-semibold text-[#7d8697]">
        Law not yet in force (P-3 study)
      </span>
      <Choice legend="How law not yet in force is drawn (P-3 study)" name={name} value={value} onChange={onChange} options={PENDING_STYLES} />
    </div>
  );
});

const TOPIC_OPTIONS = [
  ['ecommerce', 'Platform duties'],
  ['jurisdiction', 'Value limits'],
];
const VIEW_OPTIONS = [
  ['section', 'Section'],
  ['elevation', 'Elevation'],
];
const ZOOM_OPTIONS = [['all', 'All rules'], ...TOPICS.ecommerce.groups.map((g) => [g.id, g.label])];

export default function Layers() {
  const reduced = useReducedMotion();
  const id = useId();
  const [topicId, setTopicId] = useState('ecommerce');
  const topic = TOPICS[topicId];
  const [t, setT] = useState(TODAY);
  const [view, setView] = useState('section');
  const [pendingStyle, setPendingStyle] = useState(() => (hashQuery().get('p3') === 'strata' ? 'strata' : 'held'));
  const [inspectedId, setInspectedId] = useState(null);
  const [group, setGroup] = useState(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [hover, setHover] = useState(null);
  const [cursor, setCursor] = useState(null);
  const [scene, setScene] = useState(null);
  const [note, setNote] = useState('');
  const [announce, setAnnounce] = useState('');
  const stage = useRef(null);
  const host = useRef(null);
  const questionRef = useRef(null);
  const controlsRef = useRef(null);
  const bottomRef = useRef(null);
  const cardHeading = useRef(null);
  const inspected = topic.columns.find((c) => c.id === inspectedId) ?? null;
  const results = useMemo(() => searchStrata(query), [query]);
  const matches = useMemo(() => {
    if (query.trim().length < 2 || !results.length) return null;
    const set = new Set(results.filter((r) => r.topic === topic).map((r) => r.column));
    return set.size ? set : null;
  }, [results, topic, query]);
  const [safe, setSafe] = useState(null);
  const lastSafe = useRef(null);
  const elevationProjector = useElevationProjector(stage, safe);
  const projector = view === 'section' ? scene : elevationProjector;
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 1024px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  // ---------- the 3D section: loaded only if WebGL works; otherwise the elevation is the view ----------
  useEffect(() => {
    if (view !== 'section') return undefined;
    if (!webglAvailable()) {
      setNote('This browser could not start 3D graphics, so the strata are shown as a flat elevation. It holds the same layers, dates and texts.');
      setView('elevation');
      return undefined;
    }
    let live = true;
    let ro;
    import('./StrataScene.js')
      .then((mod) => {
        if (!live || !host.current) return;
        const s = new mod.StrataScene(host.current, { mobile: window.innerWidth < 760 });
        s.setReduced(reduced);
        s.setPendingStyle(pendingStyle);
        s.resize();
        s.setTopic(TOPICS[topicId], { instant: reduced });
        s.setDate(t, { instant: true });
        window.__strata = s; // research hooks: the tests read the scene's state; the measurement its start time
        window.__strataReadyAt = performance.now();
        ro = new ResizeObserver(() => s.resize());
        ro.observe(host.current);
        setScene(s);
      })
      .catch(() => {
        setNote('The 3D module could not be loaded, so the strata are shown as a flat elevation.');
        setView('elevation');
      });
    return () => {
      live = false;
      ro?.disconnect();
      setScene((s) => {
        s?.dispose();
        return null;
      });
    };
  }, [view]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => scene?.setReduced(reduced), [scene, reduced]);
  useEffect(() => scene?.setPendingStyle(pendingStyle), [scene, pendingStyle]);
  useLayoutEffect(() => {
    if (!stage.current) return undefined;
    const measure = () => {
      const S = stage.current.getBoundingClientRect();
      const bottomOf = (r) => (r.current ? r.current.getBoundingClientRect().bottom - S.top : 0);
      const narrow = S.width < 640;
      const top = Math.max(bottomOf(questionRef), S.width >= 1024 ? bottomOf(controlsRef) : 0) + 18;
      const bottom = bottomRef.current && S.width >= 640 ? S.bottom - bottomRef.current.getBoundingClientRect().top + 44 : 56;
      const m = { l: narrow ? 52 : 206, r: narrow ? 14 : topicId === 'jurisdiction' && S.width >= 1024 ? 330 : 40, t: Math.round(top), b: Math.round(bottom) };
      // Only a real change re-renders and reframes: opening a provision used to render everything a second time here.
      const old = lastSafe.current;
      if (!old || old.l !== m.l || old.r !== m.r || Math.abs(old.t - m.t) >= 2 || Math.abs(old.b - m.b) >= 2) {
        lastSafe.current = m;
        setSafe(m);
      }
      if (scene && scene.safe !== lastSafe.current) scene.setSafe(lastSafe.current);
    };
    measure();
    const ro = new ResizeObserver(measure);
    for (const r of [stage, questionRef, controlsRef, bottomRef]) if (r.current) ro.observe(r.current);
    return () => ro.disconnect();
    // Opening a provision changes no overlay that bounds the scene (the ResizeObserver reports any that do), so it is
    // not a reason to measure here: doing so forced the new card's layout inside the click.
  }, [scene, topicId, view]);
  useEffect(() => {
    if (scene && scene.topic !== topic) scene.setTopic(topic, { instant: reduced });
  }, [scene, topic, reduced]);
  useEffect(() => {
    scene?.setFocus({ inspected, matches: inspected ? null : matches, group: inspected || matches ? null : group });
  }, [scene, inspected, matches, group]);

  // Dragging the blade sets the date exactly; a jump eases the plane through the strata, so each change is seen.
  const changeDate = useCallback(
    (v, { drag = false } = {}) => {
      const next = Math.max(T_MIN, Math.min(T_MAX, v));
      setT(next);
      scene?.setDate(next, { instant: drag || reduced });
    },
    [scene, reduced],
  );
  const jump = useCallback((v) => changeDate(v), [changeDate]);

  // A spoken summary after the date settles.
  useEffect(() => {
    const k = setTimeout(() => setAnnounce(`${fmt(t)}. ${summaryAt(topic, t)}`), 450);
    return () => clearTimeout(k);
  }, [t, topic]);

  const inspect = useCallback((c) => {
    setInspectedId(c ? c.id : null);
    if (c) requestAnimationFrame(() => cardHeading.current?.focus({ preventScroll: true }));
  }, []);

  // Bring an element into view below the sticky lab bar — only ever in response to the reader's own choice.
  const reveal = useCallback(
    (el) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      const top = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
      if (r.top < top - 1 || r.top > window.innerHeight * 0.6) window.scrollBy({ top: r.top - top - 8, behavior: reduced ? 'auto' : 'smooth' });
    },
    [reduced],
  );
  const revealCard = useCallback(() => requestAnimationFrame(() => reveal(document.getElementById('core-title')?.closest('article'))), [reveal]);
  const latest = useRef({});
  latest.current = { t, topicId, wide };
  const choose = useCallback((r) => {
    const { t, topicId } = latest.current;
    if (r.topic.id !== topicId) {
      setTopicId(r.topic.id);
      setGroup(null);
    }
    // Move the date to a time when a matching text is in force, if it is not already.
    const vs = r.versions.length ? r.versions : r.column.versions;
    const now = vs.find((x) => x.from <= t && t < x.to);
    if (!now) {
      const next = vs.find((x) => x.from > t) ?? vs.at(-1);
      jump(next.from);
    }
    setInspectedId(r.column.id);
    requestAnimationFrame(() => cardHeading.current?.focus({ preventScroll: true }));
    if (!latest.current.wide) revealCard();
  }, [jump, revealCard]);
  const closeCard = useCallback(() => inspect(null), [inspect]);
  const readFromTable = useCallback(
    (c) => {
      inspect(c);
      // Wide: the core and its card are in the stage. Phones: the card is below the stage.
      if (latest.current.wide) reveal(stage.current);
      else revealCard();
    },
    [inspect, reveal, revealCard],
  );
  const pickTopic = useCallback(
    (v) => {
      setTopicId(v);
      setInspectedId(null);
      setGroup(null);
      setCursor(null);
      if (!latest.current.wide) reveal(stage.current);
    },
    [reveal],
  );
  const pickView = useCallback((v) => {
    setNote('');
    setView(v);
  }, []);
  const pickZoom = useCallback((v) => setGroup(v === 'all' ? null : v), []);

  // ---------- pointer: orbit by dragging, zoom by wheel or pinch, pick a column by clicking ----------
  const pointer = useRef({ down: null, moved: false, pts: new Map(), dist: 0 });
  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointer.current.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    pointer.current.moved = false;
  };
  const onPointerMove = (e) => {
    const P = pointer.current;
    const r = e.currentTarget.getBoundingClientRect();
    const prev = P.pts.get(e.pointerId);
    if (!prev) {
      if (scene && view === 'section') setHover(scene.pick(e.clientX - r.left, e.clientY - r.top));
      return;
    }
    const cur = { x: e.clientX, y: e.clientY };
    P.pts.set(e.pointerId, cur);
    if (P.pts.size === 2) {
      const [a, b] = [...P.pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (P.dist) scene?.zoom(P.dist / d);
      P.dist = d;
      P.moved = true;
      return;
    }
    if (Math.hypot(cur.x - prev.x, cur.y - prev.y) > 0.5) {
      if (Math.abs(cur.x - prev.x) + Math.abs(cur.y - prev.y) > 2) P.moved = true;
      if (P.moved) scene?.orbit(cur.x - prev.x, cur.y - prev.y);
    }
  };
  const onPointerUp = (e) => {
    const P = pointer.current;
    P.pts.delete(e.pointerId);
    if (P.pts.size < 2) P.dist = 0;
    if (P.moved || !scene) return;
    const r = e.currentTarget.getBoundingClientRect();
    const c = scene.pick(e.clientX - r.left, e.clientY - r.top);
    inspect(c && c === inspected ? null : c);
  };
  useEffect(() => {
    const el = host.current;
    if (!el || view !== 'section') return undefined;
    const onWheel = (e) => {
      e.preventDefault();
      scene?.zoom(Math.exp(e.deltaY * 0.0011));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [scene, view]);

  // ---------- keyboard on the section ----------
  const onKeyDown = (e) => {
    const cols = topic.columns;
    const i = cursor ? cols.indexOf(cursor) : inspected ? cols.indexOf(inspected) : -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const n = cols[(i + (e.key === 'ArrowRight' ? 1 : -1) + cols.length) % cols.length] ?? cols[0];
      setCursor(n);
      if (inspected) inspect(n);
      setAnnounce(`${n.act ? n.label : n.cite}, ${n.label}. ${versionAt(n, t) ? 'In force' : 'Not in force'} on ${fmt(t)}. Enter to read it.`);
    } else if (e.key === 'Enter' && (cursor || inspected)) {
      e.preventDefault();
      inspect(cursor ?? inspected);
    } else if (e.key === 'Escape') {
      if (inspected) inspect(null);
      else setCursor(null);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const ev = topic.events;
      const next = e.key === 'ArrowUp' ? ev.find((x) => x.t > t + DAY / 2) : [...ev].reverse().find((x) => x.t < t - DAY / 2);
      if (next) jump(next.t);
    }
  };

  const summary = summaryAt(topic, t);
  const tLater = useDeferredValue(t);
  const cardQuery = query.trim().length >= 2 ? query.trim() : '';
  const groups = topic.id === 'ecommerce' ? topic.groups : [];

  return (
    <div>
      <section aria-label="The strata" className="relative bg-[#0d1016] text-[#e8eaee]">
        <div
          ref={stage}
          role="group"
          aria-roledescription="legal strata"
          aria-label={`${topic.title}. Left and right arrows choose a provision, Enter reads it, Escape closes it; up and down arrows move the date to the next or previous legal event.`}
          tabIndex={0}
          onKeyDown={onKeyDown}
          className="relative h-[calc(100svh-9.5rem)] min-h-[38rem] overflow-hidden outline-none focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-[#8fb2ff] max-sm:h-[calc(100svh-10rem)] max-sm:min-h-[32rem]"
        >
          <div
            ref={host}
            className={`absolute inset-0 ${hover ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'}`}
            onPointerDown={view === 'section' ? onPointerDown : undefined}
            onPointerMove={view === 'section' ? onPointerMove : undefined}
            onPointerUp={view === 'section' ? onPointerUp : undefined}
            onPointerCancel={view === 'section' ? onPointerUp : undefined}
            onPointerLeave={() => setHover(null)}
          >
            {view === 'elevation' && <Elevation topic={topic} t={t} projector={elevationProjector} inspected={inspected} matches={matches} onPick={(c) => inspect(c === inspected ? null : c)} pendingStyle={pendingStyle} />}
          </div>
          {view === 'section' && scene && <SpaceLabels sc={scene} topic={topic} t={t} inspected={inspected} hover={hover} cursor={cursor} group={group} pendingStyle={pendingStyle} />}
          {projector && <TimeBlade projector={projector} t={t} onChange={changeDate} onJump={jump} events={topic.events} compact={(safe?.l ?? 206) < 100} label="Date: move the plane through the strata" />}
          {view === 'section' && !scene && !note && <p className="absolute inset-0 flex items-center justify-center text-[#9aa3b2]">Laying down the strata…</p>}

          {/* The question, answered for the chosen date */}
          <div ref={questionRef} className="pointer-events-none absolute start-[max(1rem,3vw)] top-5 max-w-[min(44rem,58vw)] max-sm:max-w-[calc(100%-2rem)] sm:top-7">
            <p className="text-[0.8125rem] font-semibold tracking-normal text-[#9aa3b2]">{topic.title}</p>
            <h2 className="display mt-1 text-[clamp(1.75rem,3.6vw,3.25rem)] leading-[0.98] text-balance">
              Which version applies on <span className="text-[#f3f5f8] underline decoration-[#f3f5f8]/40 decoration-2 underline-offset-[6px]">{fmt(t)}</span>?
            </h2>
            <p data-summary className="mt-2 max-w-[38rem] text-[0.9375rem] leading-snug text-[#c5ccd8] text-pretty max-sm:hidden">{summary}</p>
            <div className="mt-2.5 max-sm:hidden">
              <Legend pendingStyle={pendingStyle} />
              {/* The study switch sits with the legend it changes, where the reading card never covers it. */}
              <div className="pointer-events-auto mt-2 w-fit max-lg:hidden">
                <PendingChoice value={pendingStyle} onChange={setPendingStyle} name={`${id}-p3`} />
              </div>
            </div>
          </div>

          {/* Controls: search first, then which law, then how to look */}
          <div ref={controlsRef} className="absolute end-[max(1rem,2vw)] top-5 flex flex-col items-end gap-2 max-lg:hidden sm:top-7">
            <Search id={id} query={query} setQuery={setQuery} results={results} active={active} setActive={setActive} onChoose={choose} />
            <div className="flex flex-wrap justify-end gap-2">
              <Choice legend="Law" name={`${id}-topic`} value={topicId} onChange={pickTopic} options={TOPIC_OPTIONS} />
              <Choice legend="View" name={`${id}-view`} value={view} onChange={pickView} options={VIEW_OPTIONS} />
            </div>
            {groups.length > 0 && !inspected && (
              <Choice legend="Zoom to a rule" name={`${id}-zoom`} value={group ?? 'all'} onChange={pickZoom} options={ZOOM_OPTIONS} />
            )}
          </div>

          {/* Key dates: the instrument's story as chapters; each one moves the plane there */}
          <nav ref={bottomRef} aria-label="Key dates" className="absolute start-[max(1rem,3vw)] end-[max(1rem,2vw)] bottom-3 flex items-end justify-between gap-4 max-sm:hidden">
            <ol className="flex flex-wrap gap-1">
              <li aria-hidden="true" className="flex min-h-9 items-center pe-1 text-[0.75rem] font-semibold text-[#7d8697]">Key dates</li>
              {topic.events.map((ev) => {
                const on = Math.abs(ev.t - t) < DAY;
                const inst = ev.inst ? INSTRUMENTS[ev.inst] : null;
                return (
                  <li key={ev.at + ev.label}>
                    <button type="button" aria-current={on ? 'date' : undefined} aria-label={`${fmt(ev.t)}: ${ev.label}`} title={fmtShort(ev.t)} onClick={() => jump(ev.t)} className={`flex min-h-9 items-center gap-1.5 rounded-full px-2.5 text-[0.75rem] leading-tight font-semibold whitespace-nowrap transition-colors duration-150 ${on ? 'bg-[#f3f5f8] text-[#0d1016]' : 'bg-[#161b24] text-[#c5ccd8] hover:bg-[#232936]'}`}>
                      <span aria-hidden="true" className="size-2 rounded-full" style={{ background: inst ? inst.color : '#f3f5f8' }} />
                      {ev.label}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          {/* Inspection: the core's reading card (desktop: beside the core; phones: below the stage) */}
          {inspected && wide && (
            <div className="absolute end-[max(1rem,2vw)] top-[9.5rem] bottom-4 w-[min(33rem,44vw)] rounded-2xl bg-paper p-5 text-ink shadow-[0_24px_80px_-20px_rgb(0_0_0/0.8)]">
              <CoreCard topic={topic} column={inspected} t={tLater} query={cardQuery} onClose={closeCard} headingRef={cardHeading} pendingStyle={pendingStyle} />
            </div>
          )}
          {note && <p className="absolute start-1/2 top-1/2 max-w-md -translate-x-1/2 rounded-xl bg-[#1b202a] px-4 py-3 text-sm text-pretty">{note}</p>}
          <p className="sr-only" aria-live="polite">
            {announce}
          </p>
        </div>
      </section>

      {/* Controls and reading below the stage on smaller screens */}
      <div className="bg-[#0d1016] px-4 pb-4 text-[#e8eaee] lg:hidden">
        <p data-summary className="pt-3 text-[0.9375rem] leading-snug text-[#c5ccd8] text-pretty sm:hidden">{summary}</p>
        <div className="mt-3 flex flex-col gap-2">
          <Search id={`${id}-m`} query={query} setQuery={setQuery} results={results} active={active} setActive={setActive} onChoose={choose} />
          <div className="flex flex-wrap gap-2">
            <Choice legend="Law" name={`${id}-topic-m`} value={topicId} onChange={pickTopic} options={TOPIC_OPTIONS} />
            <Choice legend="View" name={`${id}-view-m`} value={view} onChange={pickView} options={VIEW_OPTIONS} />
          </div>
          {groups.length > 0 && (
            <nav aria-label="Zoom to a rule (small screens)" className="flex flex-wrap gap-1">
              {[{ id: null, label: 'All' }, ...groups].map((g) => (
                <button key={g.label} type="button" aria-pressed={group === g.id} onClick={() => setGroup(g.id)} className={`min-h-9 rounded-full px-3 text-[0.8125rem] font-semibold ${group === g.id ? 'bg-[#f3f5f8] text-[#0d1016]' : 'bg-[#1b202a] text-[#c5ccd8]'}`}>
                  {g.label}
                </button>
              ))}
            </nav>
          )}
          <nav aria-label="Key dates" className="sm:hidden">
            <ol className="flex flex-wrap gap-1">
              {topic.events.map((ev) => (
                <li key={ev.at + ev.label}>
                  <button type="button" aria-current={Math.abs(ev.t - t) < DAY ? 'date' : undefined} aria-label={`${fmt(ev.t)}: ${ev.label}`} onClick={() => jump(ev.t)} className={`flex min-h-10 items-center gap-1.5 rounded-full px-3 text-[0.8125rem] font-semibold ${Math.abs(ev.t - t) < DAY ? 'bg-[#f3f5f8] text-[#0d1016]' : 'bg-[#161b24] text-[#c5ccd8]'}`}>
                    <span aria-hidden="true" className="size-2 rounded-full" style={{ background: ev.inst ? INSTRUMENTS[ev.inst].color : '#f3f5f8' }} />
                    {ev.label}
                  </button>
                </li>
              ))}
            </ol>
          </nav>
          <Legend pendingStyle={pendingStyle} />
          <div className="lg:hidden">
            <PendingChoice value={pendingStyle} onChange={setPendingStyle} name={`${id}-p3-m`} />
          </div>
        </div>
        {inspected && !wide && (
          <div className="mt-4 rounded-2xl bg-paper p-4 text-ink">
            <CoreCard topic={topic} column={inspected} t={tLater} query={cardQuery} onClose={closeCard} headingRef={cardHeading} pendingStyle={pendingStyle} />
          </div>
        )}
      </div>

      <StrataAsText topic={topic} t={tLater} onRead={readFromTable} />
    </div>
  );
}

/** The accessible equivalent: every provision, its strata with dates and instruments, and its state on the date. */
const StrataAsText = memo(function StrataAsText({ topic, t, onRead }) {
  return (
    <section aria-labelledby="strata-text" className="mx-auto max-w-[96rem] px-4 py-10 sm:px-6">
      <h2 id="strata-text" className="display text-[2rem] leading-none">
        The strata as text
      </h2>
      <p className="mt-2 max-w-3xl text-ink-2 text-pretty">
        Every provision in this section, each version with the instrument that made it and the dates it was in force, and its
        state on {fmt(t)}. The same information as the space above, without graphics.{isAhead(t) ? ` ${AHEAD_NOTE}` : ''}
      </p>
      <div className="mt-5 overflow-x-auto" role="region" aria-label="The strata as a table (scrolls sideways)" tabIndex={0}>
        <table className="w-full min-w-[44rem] text-[0.9375rem]">
          <thead>
            <tr className="text-start text-ink-2">
              <th scope="col" className="py-2 pe-4 text-start font-semibold">Provision</th>
              <th scope="col" className="py-2 pe-4 text-start font-semibold">Versions, oldest first</th>
              <th scope="col" className="py-2 text-start font-semibold">On {fmt(t)}</th>
            </tr>
          </thead>
          <tbody>
            {topic.columns.map((c) => {
              const now = versionAt(c, t);
              return (
                <tr key={c.id} className="border-t border-rule align-top">
                  <th scope="row" className="py-2.5 pe-4 text-start font-normal">
                    <button type="button" onClick={() => onRead(c)} className="inline-flex min-h-7 items-center text-start font-semibold underline underline-offset-4">
                      {c.act ? c.label : c.cite}
                    </button>
                    <span className="block text-sm text-ink-2">{c.act ? `${c.actCite}; ${c.ruleCite}` : c.label}</span>
                  </th>
                  <td className="py-2.5 pe-4">
                    <ul className="space-y-0.5">
                      {c.act && <li>Act, enacted 9 August 2019; in force from 20 July 2020</li>}
                      {c.versions.map((x) => (
                        <li key={x.key}>
                          {fmt(x.from)}
                          {x.to === Infinity ? ' onwards' : ` to ${fmt(x.to - DAY)}`}: {x.how === 'made' ? 'as made' : x.how} — {INSTRUMENTS[x.inst].short}
                          {INSTRUMENTS[x.inst].gsr ? ` (${INSTRUMENTS[x.inst].gsr})` : ''}
                        </li>
                      ))}
                      {c.insertion && <li>{fmt(c.insertion.from)} onwards: clause inserted — {INSTRUMENTS[c.insertion.inst].short}</li>}
                      {c.corrigendum && <li>{fmt(c.corrigendum.at)}: corrigendum ({c.corrigendum.letters})</li>}
                    </ul>
                  </td>
                  <td className="py-2.5">
                    {c.act
                      ? (() => {
                          const r = c.versions[0];
                          return t >= r.from ? `Rules apply; the Act’s figure is displaced` : t >= c.act.inForce ? 'The Act’s figure applies' : t >= c.act.from ? 'Enacted, not in force' : 'Not enacted';
                        })()
                      : now
                        ? `In force (${now.how === 'made' ? 'as made' : now.how})${isAhead(t) && now.from > TODAY ? ', as scheduled' : ''}`
                        : c.versions[0].from > t
                          ? stateAt(c.versions[0], t) === 'pending'
                            ? 'Made, not yet in force'
                            : 'Not yet made'
                          : 'Replaced'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-4 max-w-3xl text-sm text-ink-2 text-pretty">
        All passages are verbatim from registered sources whose verification is pending. Short labels such as “Grievance officer’s
        time limits” are navigation labels written for this research, not legal text. Later amendments to the Act and the Jurisdiction
        Rules are not yet checked (V-03, V-09).
      </p>
    </section>
  );
});
