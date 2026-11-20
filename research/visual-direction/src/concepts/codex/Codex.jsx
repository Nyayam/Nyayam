// The Constitution, opened (#/codex) — research lab, concept, not approved.
// The Constitution as an index drawer: every Article a card in reading order, every Part a section with its tab. Open
// a Part and its cards riffle apart, so each Article's build shows (heading, clauses, sub-clauses, provisos); pull an
// Article out to read it line by line; follow a thread from the words that name another Article to that Article.
// Scales: the Constitution → a Part → an Article → a line, and each move of the camera is one of those changes of
// scale, or a journey along the drawer to where a thread leads.
//
// The scene (./CodexScene.js: three.js WebGPURenderer; WebGPU, or its WebGL 2 backend) carries shape, place and state;
// the DOM carries every word: labels projected onto the scene each frame, and the panel, which is also the keyboard
// navigator and the complete text equivalent. Without WebGPU or WebGL 2 the panel alone does the same job.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from '../../lab/motion.js';
import { hashQuery } from '../../lab/router.js';
import { loadTexts } from '../../nyayam/data/law.js';
import { linesOf, markerOf } from './lines.js';
import { D, H, MARGIN_LEFT, buildModel, findCard, placeOnCard, poseOf } from './model.js';

const pct = (x) => (x >= 0.1 ? `${Math.round(x * 100)} %` : x >= 0.005 ? `${(x * 100).toFixed(1)} %` : 'under 0.5 %');
const plural = (n, one, many = `${one}s`) => `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}`;
const ROLE_LABEL = ['Text', 'Clause', 'Sub-clause', 'Proviso', 'Explanation', 'Heading'];

/** The state in the address: #/codex?a=19&l=3 (an Article and a line), #/codex?p=III (a Part). */
function readAddress(model) {
  const q = hashQuery();
  const card = q.get('a') ? findCard(model, q.get('a')) : null;
  if (card) {
    const line = q.has('l') ? Number(q.get('l')) : -1;
    return Number.isInteger(line) && line >= 0 && line < card.lineCount ? { scale: 'clause', part: card.partRef.index, card: card.index, line } : { scale: 'article', part: card.partRef.index, card: card.index, line: -1 };
  }
  const part = model.parts.find((p) => p.id === q.get('p'));
  if (part) return { scale: 'part', part: part.index, card: -1, line: -1 };
  return { scale: 'whole', part: -1, card: -1, line: -1 };
}
function writeAddress(model, v) {
  const q = new URLSearchParams();
  if (v.card >= 0) q.set('a', model.cards[v.card].n);
  else if (v.part >= 0) q.set('p', model.parts[v.part].id);
  if (v.scale === 'clause') q.set('l', String(v.line));
  const s = q.toString();
  window.history.replaceState(null, '', `#/codex${s ? `?${s}` : ''}`);
}

/** Labels on the scene: plain DOM, placed by projection, written only when they change, dropped (never overlapped) by priority. */
function makeLabeller(root) {
  const pool = new Map();
  return (items, w, h) => {
    items.sort((a, b) => b.pri - a.pri);
    const placed = [];
    const used = new Set();
    for (const it of items) {
      const lw = it.w ?? it.text.length * (it.size ?? 7.2) + 14;
      const lh = it.h ?? 22;
      let x = it.x - (it.align === 'start' ? 0 : it.align === 'end' ? lw : lw / 2);
      let y = it.y - lh;
      let text = it.text;
      if (it.edge) {
        // A thread's far end off the stage: pinned to the edge it leaves by, pointing the way.
        const off = x < 4 ? 'left' : x + lw > w - 4 ? 'right' : y < 4 ? 'up' : y + lh > h - 4 ? 'down' : null;
        if (off) {
          x = Math.max(4, Math.min(w - lw - 4, x));
          y = Math.max(4, Math.min(h - lh - 4, y));
          text = off === 'left' ? `← ${it.text}` : off === 'right' ? `${it.text} →` : off === 'up' ? `↑ ${it.text}` : `↓ ${it.text}`;
        }
      } else if (x + lw < 0 || x > w || y + lh < 0 || y > h) continue;
      const r = { x0: x, x1: x + lw, y0: y, y1: y + lh };
      if (placed.some((p) => !(r.x1 < p.x0 || r.x0 > p.x1 || r.y1 < p.y0 || r.y0 > p.y1))) continue;
      placed.push(r);
      used.add(it.key);
      let rec = pool.get(it.key);
      if (!rec) {
        const el = document.createElement('span');
        el.setAttribute('aria-hidden', 'true');
        root.appendChild(el);
        rec = { el, text: null, cls: null, tr: null, hidden: true };
        pool.set(it.key, rec);
      }
      if (rec.text !== text) rec.el.textContent = rec.text = text;
      const cls = `codex-label ${it.cls ?? ''}`;
      if (rec.cls !== cls) rec.el.className = rec.cls = cls;
      const tr = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
      if (rec.tr !== tr) rec.el.style.transform = rec.tr = tr;
      if (rec.hidden) rec.el.hidden = rec.hidden = false;
    }
    for (const [k, rec] of pool) if (!used.has(k) && !rec.hidden) rec.el.hidden = rec.hidden = true;
  };
}

export default function Codex() {
  const model = useMemo(buildModel, []);
  const reduced = useReducedMotion();
  const [view, setView] = useState(() => readAddress(model));
  const [hover, setHover] = useState({ part: -1, card: -1 });
  const [status, setStatus] = useState('loading');
  const [info, setInfo] = useState(null);
  const [texts, setTexts] = useState(null);
  const [find, setFind] = useState('');
  const [findNote, setFindNote] = useState('');
  const stage = useRef(null);
  const canvas = useRef(null);
  const labelsRoot = useRef(null);
  const sceneRef = useRef(null);
  const viewRef = useRef(view);
  const textsRef = useRef(null);
  const hoverRef = useRef(hover);
  const phone = useMemo(() => window.matchMedia('(max-width: 899px)').matches, []);
  // viewRef changes only where the view does (go, an address): a render while a transition is pending must not undo it.
  hoverRef.current = hover;
  textsRef.current = texts;

  // The exact words load when an Article is opened (the drawer itself needs only lengths) — or before: once a Part is
  // open, in the browser's idle time, so that parsing them (722 KB) does not land in the first frames of pulling a
  // card out (measured: the longest frame of that move at 6x CPU).
  useEffect(() => {
    if (texts || view.scale === 'whole') return undefined;
    let live = true;
    const load = () => loadTexts().then((m) => live && setTexts(m));
    if (view.card >= 0 || !('requestIdleCallback' in window)) {
      load();
      return () => {
        live = false;
      };
    }
    // Idle callbacks also come between the frames of a move: wait until the drawer has stopped moving.
    let id = 0;
    const poll = setInterval(() => {
      if (sceneRef.current?.busy) return;
      clearInterval(poll);
      id = window.requestIdleCallback(load, { timeout: 4000 });
    }, 200);
    return () => {
      live = false;
      clearInterval(poll);
      if (id) window.cancelIdleCallback(id);
    };
  }, [view.scale, view.card, texts]);

  // The stage sits just below the lab's sticky bar (one or two rows, by width), measured, not assumed.
  const root = useRef(null);
  useEffect(() => {
    const bar = document.querySelector('header.sticky');
    if (!bar || !root.current) return undefined;
    const set = () => root.current?.style.setProperty('--codex-top', `${Math.round(bar.getBoundingClientRect().height)}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(bar);
    return () => ro.disconnect();
  }, []);

  // ---------- labels, every frame the scene draws ----------
  const drawLabels = useCallback(() => {
    const s = sceneRef.current;
    const root = labelsRoot.current;
    if (!s || !root) return;
    root.__label ??= makeLabeller(root);
    const v = viewRef.current;
    const hv = hoverRef.current;
    const u = s.values();
    // The stage's size as the scene last measured it (ResizeObserver): measuring here would force a layout of the
    // whole page inside the frame, right after the panel re-renders (measured: 148 ms at 6x CPU).
    const { w, h } = s.size();
    const items = [];
    const at = (c, lx, ly, lz) => {
      const p = placeOnCard(poseOf(c, u), lx, ly, lz);
      return s.project(p[0], p[1], p[2]);
    };
    // Part tabs: every Part at the whole scale; the opened one and its neighbours closer in.
    model.parts.forEach((p, i) => {
      const first = p.cards[0];
      if (!first) return;
      const q = at(first, -first.t / 2, H / 2 + 1.5, -D / 2 + 1.0 + (i % 5) * 1.3);
      if (!q.front) return;
      const hot = i === hv.part || i === v.part;
      const reading = v.scale === 'article' || v.scale === 'clause';
      // On a journey along a thread every Part passed is named; that is what the journey is for.
      if (v.scale === 'whole' || s.travelling || (reading ? i === v.part : hot || Math.abs(i - v.part) <= 1)) {
        items.push({ key: `p${p.id}`, text: hot || v.scale !== 'whole' ? `Part ${p.id} · ${p.title}` : p.id, x: q.x, y: q.y, pri: hot ? 100 : 10 + p.words / model.words * 40, cls: hot ? 'is-part is-hot' : 'is-part', size: hot ? 7.4 : 8 });
      }
    });
    if (v.scale === 'part') {
      const part = model.parts[v.part];
      // The Constitution's own groups (Chapters, headings), over their first card.
      if (v.scale === 'part') {
        for (const g of part.groupsUsed) {
          if (!g.name) continue;
          const q = at(g.first, -g.first.t / 2, H / 2 + 2.7, -D / 2 + 0.3);
          if (q.front) items.push({ key: `g${g.global}`, text: g.name, x: q.x, y: q.y, pri: 60, cls: 'is-group', align: 'start' });
        }
      }
      // Each card's number on its top edge.
      for (const c of part.cards) {
        const q = at(c, -c.t / 2, H / 2 + 0.55, -D / 2 + 0.95);
        if (!q.front) continue;
        const hot = c.index === hv.card;
        items.push({ key: `c${c.n}`, text: hot ? `${c.n} ${c.heading}` : c.n, x: q.x, y: q.y, pri: hot ? 90 : 30 - c.k * 0.01, cls: `is-card${hot ? ' is-hot' : ''}${c.omitted ? ' is-omitted' : ''}` });
      }
    }
    if ((v.scale === 'article' || v.scale === 'clause') && v.card >= 0) {
      const c = model.cards[v.card];
      // Split once per card, not every frame.
      const cache = (root.__words ??= new Map());
      if (textsRef.current && !cache.has(c.n)) cache.set(c.n, linesOf(textsRef.current.get(c.n) ?? ''));
      const words = cache.get(c.n) ?? null;
      // The markers of its lines, beside the lines on the card.
      for (let i = 0; i < c.lineCount; i++) {
        const l = model.lines[c.line0 + i];
        const mark = words?.[i] ? markerOf(words[i].line) : '';
        if (!mark) continue;
        // In the card's own left margin, as the edition sets its clause markers.
        const q = at(c, -c.t / 2, l.y0 - l.pitch * 0.5, -D / 2 + MARGIN_LEFT * 0.88);
        if (q.front) items.push({ key: `m${i}`, text: mark, x: q.x, y: q.y + 10, pri: v.line === i ? 80 : l.role === 1 ? 45 : 35 - i * 0.01, cls: `is-mark${v.line === i ? ' is-hot' : ''}`, align: 'end', size: 7.6 });
      }
      // Where each thread leads, at its other end (pinned to the edge of the stage when it is out of view); not where
      // the pulled card itself hides that end.
      const corners = [
        [-D / 2, H / 2],
        [D / 2, -H / 2],
      ].map(([z, y]) => at(c, -c.t / 2, y, z));
      const behind = (q) => q.x > Math.min(corners[0].x, corners[1].x) && q.x < Math.max(corners[0].x, corners[1].x) && q.y > Math.min(corners[0].y, corners[1].y) && q.y < Math.max(corners[0].y, corners[1].y);
      const seen = new Set();
      for (const t of model.threads) {
        const outward = t.from === c && (v.scale !== 'clause' || t.lineIndex === v.line);
        const inward = t.to === c && v.scale === 'article';
        if (!outward && !inward) continue;
        const other = outward ? t.to : t.from;
        const key = `${outward ? 'o' : 'i'}${other.n}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const q = at(other, -other.t / 2, H / 2 + 0.8, 0);
        if (q.front && behind(q)) continue;
        const qq = q.front ? q : { x: q.x < w / 2 ? -999 : w + 999, y: h / 2 };
        items.push({ key: `t${key}`, text: `${outward ? 'names' : 'named by'} Article ${other.n}`, x: qq.x, y: qq.y, pri: 70, cls: outward ? 'is-out' : 'is-in', edge: true });
      }
    }
    root.__label(items, w, h);
  }, [model]);

  // ---------- the scene ----------
  useEffect(() => {
    let live = true;
    let scene = null;
    const forceWebGL = hashQuery().get('gl') === 'webgl2';
    const hasGPU = 'gpu' in navigator;
    let hasGL2 = false;
    try {
      hasGL2 = Boolean(document.createElement('canvas').getContext('webgl2'));
    } catch {
      hasGL2 = false;
    }
    if (!hasGPU && !hasGL2) {
      setStatus('fallback');
      return undefined;
    }
    const t0 = performance.now();
    import('./CodexScene.js')
      .then(({ createScene }) => createScene(canvas.current, model, { forceWebGL, phone, reduced, onFrame: () => drawLabels(), onLost: () => live && setStatus('lost') }))
      .then((s) => {
        if (!live) {
          s.dispose();
          return;
        }
        scene = s;
        sceneRef.current = s;
        const el = stage.current;
        const fit = () => {
          const r = el.getBoundingClientRect();
          s.resize(Math.max(1, r.width), Math.max(1, r.height), Math.min(window.devicePixelRatio || 1, phone ? 1.75 : 2));
        };
        fit();
        const ro = new ResizeObserver(fit);
        ro.observe(el);
        s.__ro = ro;
        const v = viewRef.current;
        s.go({ ...v }, { instant: true });
        setInfo({ backend: s.backend, compileMs: Math.round(s.compileMs), readyMs: Math.round(performance.now() - t0) });
        setStatus('ready');
        // For the lab's measurements and tests: where a card's face is on the stage now.
        const faceRect = (n) => {
          const c = findCard(model, n);
          if (!c) return null;
          const pose = poseOf(c, s.values());
          const pts = [
            [-D / 2, H / 2],
            [D / 2, H / 2],
            [-D / 2, -H / 2],
            [D / 2, -H / 2],
          ].map(([z, y]) => {
            const p = placeOnCard(pose, -c.t / 2, y, z);
            return s.project(p[0], p[1], p[2]);
          });
          const xs = pts.map((p) => p.x);
          const ys = pts.map((p) => p.y);
          return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
        };
        window.__codex = { scene: s, model, backend: s.backend, compileMs: s.compileMs, readyMs: performance.now() - t0, faceRect };
      })
      .catch((e) => {
        console.warn('Codex: no GPU renderer', e);
        if (live) setStatus('fallback');
      });
    return () => {
      live = false;
      scene?.__ro?.disconnect();
      scene?.dispose();
      sceneRef.current = null;
      delete window.__codex;
    };
    // The renderer is created once; reduced motion is read again on every move.
  }, [model, phone, drawLabels]); // eslint-disable-line react-hooks/exhaustive-deps

  // The panel's new contents are laid out first; the drawer starts moving on the next frame. Laying out new text
  // (shaping it) is the one long frame of a move (measured: about 60 ms at 6x CPU, 10 ms at 1x); before the move it is a
  // moment's latency, during it a visible hitch.
  const pending = useRef(null);
  useEffect(() => {
    const v = pending.current;
    if (!v) return undefined;
    pending.current = null;
    const id = requestAnimationFrame(() => sceneRef.current?.go(v));
    return () => cancelAnimationFrame(id);
  }, [view]);

  // An address changed from outside (a link to #/codex?a=358, Back): go there.
  useEffect(() => {
    const on = () => {
      const v = readAddress(model);
      viewRef.current = v;
      pending.current = v;
      setView(v);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, [model]);

  // Every state change: to the address, to the scene.
  const go = useCallback(
    (next) => {
      const v = { line: -1, ...next };
      writeAddress(model, v);
      viewRef.current = v;
      pending.current = v;
      setView(v);
    },
    [model],
  );
  const goPart = (k) => go({ scale: 'part', part: k, card: -1, along: 0 });
  const goCard = (c) => go({ scale: 'article', part: c.partRef.index, card: c.index });
  const goLine = (c, i) => go({ scale: 'clause', part: c.partRef.index, card: c.index, line: i });
  const up = useCallback(() => {
    const v = viewRef.current;
    if (v.scale === 'clause') go({ ...v, scale: 'article', line: -1 });
    else if (v.scale === 'article') go({ scale: 'part', part: v.part, card: -1, along: Math.max(0, model.cards[v.card].xr - model.parts[v.part].x0 - 6) });
    else if (v.scale === 'part') go({ scale: 'whole', part: -1, card: -1, along: 0 });
  }, [go, model]);
  const hoverTo = (part, card = -1) => {
    setHover({ part, card });
    sceneRef.current?.hover(part, card);
  };

  // ---------- pointer and keys on the stage ----------
  // Bound once; actions are read through a ref, so a re-render never drops a drag in progress.
  const act = useRef(null);
  act.current = { go, goPart, goCard, goLine, up, hoverTo };
  useEffect(() => {
    const el = stage.current;
    if (!el) return undefined;
    let down = null;
    let pinch = null;
    const pointers = new Map();
    let moveFrame = 0;
    const local = (e) => {
      const r = el.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const onMove = (e) => {
      pointers.set(e.pointerId, local(e));
      const s = sceneRef.current;
      if (!s) return;
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch == null) pinch = d;
        else if (d < pinch * 0.7) {
          pinch = null;
          act.current.up();
        }
        return;
      }
      if (down) {
        const [x, y] = local(e);
        const dx = x - down.x;
        const dy = y - down.y;
        if (!down.dragging && Math.hypot(dx, dy) > 6) down.dragging = true;
        if (down.dragging) {
          // Along the drawer, under the finger: a drag of n pixels moves the drawer n pixels.
          s.slide(-(x - down.lx) * s.unitsPerPixel());
          down.lx = x;
          down.ly = y;
        }
        return;
      }
      if (e.pointerType !== 'mouse' || moveFrame) return;
      moveFrame = requestAnimationFrame(() => {
        moveFrame = 0;
        const [x, y] = pointers.get(e.pointerId) ?? [0, 0];
        const hit = s.pick(x, y);
        const v = viewRef.current;
        if (v.scale === 'whole') act.current.hoverTo(hit ? hit.card.partRef.index : -1);
        else if (v.scale === 'part') act.current.hoverTo(v.part, hit && hit.card.partRef.index === v.part ? hit.card.index : -1);
        el.style.cursor = hit ? 'pointer' : '';
      });
    };
    const onDown = (e) => {
      pointers.set(e.pointerId, local(e));
      if (pointers.size > 1) {
        down = null;
        return;
      }
      const [x, y] = local(e);
      down = { x, y, lx: x, ly: y, dragging: false };
      // A pointer can already be gone (released, or cancelled by the browser); capturing it then throws.
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* no capture: the drag still ends on pointerup over the stage */
      }
    };
    const onUp = (e) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = null;
      const d = down;
      down = null;
      if (!d || d.dragging) return;
      const s = sceneRef.current;
      if (!s) return;
      const hit = s.pick(d.x, d.y);
      const v = viewRef.current;
      if (!hit) {
        if (v.scale === 'clause') act.current.go({ ...v, scale: 'article', line: -1 });
        return;
      }
      const c = hit.card;
      if (v.scale === 'whole') act.current.goPart(c.partRef.index);
      else if (v.scale === 'part') {
        if (c.partRef.index === v.part) act.current.goCard(c);
        else act.current.goPart(c.partRef.index);
      } else if (c.index === v.card) {
        if (hit.line >= 0) act.current.goLine(c, hit.line);
      } else act.current.goCard(c);
    };
    const onLeave = () => {
      if (viewRef.current.scale !== 'article' && viewRef.current.scale !== 'clause') act.current.hoverTo(-1, -1);
    };
    const onWheel = (e) => {
      const s = sceneRef.current;
      if (!s) return;
      if (s.slide((e.deltaY + e.deltaX) * s.unitsPerPixel())) e.preventDefault();
    };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('pointerleave', onLeave);
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      cancelAnimationFrame(moveFrame);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('pointerleave', onLeave);
      el.removeEventListener('wheel', onWheel);
    };
  }, [phone]);

  const onStageKey = (e) => {
    const v = viewRef.current;
    const sibling = (d) => {
      if (v.scale === 'part') return goPart((v.part + d + model.parts.length) % model.parts.length);
      if (v.scale === 'article') {
        const c = model.cards[v.card + d];
        if (c) goCard(c);
        return undefined;
      }
      if (v.scale === 'clause') {
        const c = model.cards[v.card];
        const i = v.line + d;
        if (i >= 0 && i < c.lineCount) goLine(c, i);
      }
      return undefined;
    };
    if (e.key === 'Escape') up();
    else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') sibling(1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') sibling(-1);
    else if (e.key === 'Enter' && v.scale === 'whole') goPart(Math.max(0, hover.part));
    else return;
    e.preventDefault();
  };

  const onFind = (e) => {
    e.preventDefault();
    const c = findCard(model, find);
    if (c) {
      setFindNote('');
      goCard(c);
    } else setFindNote(find.trim() ? `There is no Article ${find.trim()} in this edition.` : '');
  };

  // ---------- what the panel says ----------
  const part = view.part >= 0 ? model.parts[view.part] : null;
  const card = view.card >= 0 ? model.cards[view.card] : null;
  const words = card && texts ? linesOf(texts.get(card.n) ?? '') : null;
  const announce =
    view.scale === 'whole'
      ? `The whole Constitution: ${model.parts.length} Parts, ${model.cards.length} Articles.`
      : view.scale === 'part'
        ? `Part ${part.id}, ${part.title}: ${plural(part.cards.length, 'Article')}.`
        : view.scale === 'article'
          ? `Article ${card.n}, ${card.heading}: ${plural(card.lineCount, 'line')}.`
          : `Article ${card.n}, ${words?.[view.line] ? markerOf(words[view.line].line) || 'line' : 'line'} ${view.line + 1}.`;

  return (
    <div ref={root} className="codex">
      <div className="codex-stagewrap">
        <div
          ref={stage}
          className="codex-stage"
          tabIndex={0}
          role="group"
          aria-roledescription="drawer of the Constitution's Articles"
          aria-label="The Constitution as a drawer of cards. The panel lists everything it shows."
          aria-describedby="codex-keys"
          onKeyDown={onStageKey}
        >
          <canvas ref={canvas} className="codex-canvas" aria-hidden="true" />
          <div ref={labelsRoot} className="codex-labels" />
          {status === 'loading' && <p className="codex-note">Setting out the drawer…</p>}
          {(status === 'fallback' || status === 'lost') && (
            <p className="codex-note codex-fallback">
              {status === 'lost' ? 'The graphics device was lost.' : 'This view needs WebGPU or WebGL 2, which this browser does not offer.'} The panel lists the same Parts, Articles, lines and threads.
            </p>
          )}
        </div>
        <p id="codex-keys" className="codex-keys">
          {phone ? 'Swipe sideways along the drawer · tap to open · pinch to step back' : 'Click to open · drag or scroll along an opened Part · ← → next · Esc steps back'}
          {info && (
            <span className="codex-backend">
              {' '}
              · drawn with {info.backend}
              {reduced && ' · reduced motion: every move is instant'}
            </span>
          )}
        </p>
      </div>

      <aside className="codex-panel" aria-label="The Constitution, as text">
        <p className="sr-only" aria-live="polite">
          {announce}
        </p>
        <nav aria-label="Where you are" className="codex-trail">
          <ol>
            <li>
              {view.scale === 'whole' ? <span aria-current="location">The Constitution</span> : <button type="button" onClick={() => go({ scale: 'whole', part: -1, card: -1, along: 0 })}>The Constitution</button>}
            </li>
            {part && (
              <li>
                {view.scale === 'part' ? <span aria-current="location">Part {part.id}</span> : <button type="button" onClick={() => goPart(part.index)}>Part {part.id}</button>}
              </li>
            )}
            {card && (
              <li>
                {view.scale === 'article' ? <span aria-current="location">Article {card.n}</span> : <button type="button" onClick={() => goCard(card)}>Article {card.n}</button>}
              </li>
            )}
            {view.scale === 'clause' && (
              <li>
                <span aria-current="location">{(words?.[view.line] && markerOf(words[view.line].line)) || `Line ${view.line + 1}`}</span>
              </li>
            )}
          </ol>
        </nav>

        {view.scale === 'whole' && (
          <section aria-labelledby="codex-h">
            <h2 id="codex-h" className="codex-h2">
              The Constitution of India
            </h2>
            <p className="codex-lede">
              {model.parts.length} Parts and {model.cards.length} Articles ({model.inForce} in force, {model.cards.length - model.inForce} omitted), as printed in the edition of 1 May 2024. Each card is as thick as its Article is long. Above them, a thread for each of the {model.threads.length} places where an Article’s own words name another Article ({model.pairs} pairs).
            </p>
            <form className="codex-find" role="search" onSubmit={onFind}>
              <label htmlFor="codex-find">Go to an Article</label>
              <div>
                <input id="codex-find" value={find} onChange={(e) => setFind(e.target.value)} inputMode="text" autoComplete="off" placeholder="21, 243ZT…" />
                <button type="submit">Go</button>
              </div>
              {findNote && <p role="status">{findNote}</p>}
            </form>
            <ol className="codex-list">
              {model.parts.map((p) => (
                <li key={p.id}>
                  <button type="button" className={`codex-item${hover.part === p.index ? ' is-hot' : ''}`} onClick={() => goPart(p.index)} onMouseEnter={() => hoverTo(p.index)} onMouseLeave={() => hoverTo(-1)} onFocus={() => hoverTo(p.index)} onBlur={() => hoverTo(-1)}>
                    <span className="codex-item-n">Part {p.id}</span>
                    <span className="codex-item-t">{p.title}</span>
                    <span className="codex-item-s">
                      {plural(p.cards.length, 'Article')} · {pct(p.words / model.words)} of the words · names others {p.threadsOut.length}× · named {p.threadsIn.length}×
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </section>
        )}

        {view.scale === 'part' && part && (
          <section aria-labelledby="codex-h">
            <h2 id="codex-h" className="codex-h2">
              <span className="codex-kicker">Part {part.id}</span> {part.title}
            </h2>
            <p className="codex-lede">
              {plural(part.cards.length, 'Article')}, {part.inForce} in force; {pct(part.words / model.words)} of the Constitution’s words. Its Articles name Articles in other Parts {part.threadsOut.length} times
              <Key kind="out" />, and are named from other Parts {part.threadsIn.length} times
              <Key kind="in" />.
            </p>
            <PartLinks model={model} part={part} onPart={goPart} />
            <p className="codex-step">
              <button type="button" onClick={() => goPart((part.index - 1 + model.parts.length) % model.parts.length)}>
                ← Part {model.parts[(part.index - 1 + model.parts.length) % model.parts.length].id}
              </button>
              <button type="button" onClick={() => goPart((part.index + 1) % model.parts.length)}>
                Part {model.parts[(part.index + 1) % model.parts.length].id} →
              </button>
            </p>
            {part.groupsUsed.map((g) => (
              <div key={g.global} className="codex-group">
                {g.name && <h3 className="codex-h3">{g.name}</h3>}
                <ol className="codex-list">
                  {part.cards
                    .filter((c) => c.group0 === g.global)
                    .map((c) => (
                      <li key={c.n}>
                        <button type="button" className={`codex-item is-article${hover.card === c.index ? ' is-hot' : ''}${c.omitted ? ' is-omitted' : ''}`} onClick={() => goCard(c)} onMouseEnter={() => hoverTo(part.index, c.index)} onMouseLeave={() => hoverTo(part.index, -1)} onFocus={() => hoverTo(part.index, c.index)} onBlur={() => hoverTo(part.index, -1)}>
                          <span className="codex-item-n">{c.n}</span>
                          <span className="codex-item-t">
                            {c.heading}
                            {c.omitted && ' (omitted)'}
                          </span>
                        </button>
                      </li>
                    ))}
                </ol>
              </div>
            ))}
          </section>
        )}

        {(view.scale === 'article' || view.scale === 'clause') && card && (
          <ArticlePanel model={model} card={card} words={words} line={view.scale === 'clause' ? view.line : -1} onLine={(i) => goLine(card, i)} onArticle={(c) => goCard(c)} onBack={() => go({ ...view, scale: 'article', line: -1 })} />
        )}

        <p className="codex-source">
          Source: {model.cards.length ? 'The Constitution of India, as on 1 May 2024 (Legislative Department).' : ''} Research fixture, extracted automatically and checked structurally, not legally verified. Threads are an Article’s own words naming another Article by number; no other relationship is inferred. Not legal advice.
        </p>
      </aside>
    </div>
  );
}

function Key({ kind }) {
  return <span className={`codex-key is-${kind}`} aria-hidden="true" />;
}

/** The Parts a Part's threads reach, and the Parts that reach it — counted, each a way to go there. */
function PartLinks({ model, part, onPart }) {
  const count = (list, side) => {
    const m = new Map();
    for (const t of list) {
      const p = t[side].partRef;
      m.set(p, (m.get(p) ?? 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].index - b[0].index);
  };
  const out = count(part.threadsOut, 'to');
  const inn = count(part.threadsIn, 'from');
  if (!out.length && !inn.length) return <p className="codex-text">No Article in this Part names an Article elsewhere, and none elsewhere names one of its Articles.</p>;
  return (
    <div className="codex-links">
      {[
        ['out', 'Its words name', out],
        ['in', 'Named from', inn],
      ].map(([kind, label, list]) =>
        list.length ? (
          <div key={kind}>
            <h3 className="codex-h3">
              <Key kind={kind} /> {label}
            </h3>
            <ul className="codex-chips">
              {list.map(([p, n]) => (
                <li key={p.id}>
                  <button type="button" onClick={() => onPart(p.index)}>
                    Part {p.id} <span className="codex-chip-n">{n}×</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null,
      )}
    </div>
  );
}

function ArticlePanel({ model, card, words, line, onLine, onArticle, onBack }) {
  const out = [...new Set(model.threads.filter((t) => t.from === card).map((t) => t.to))];
  const inn = [...new Set(model.threads.filter((t) => t.to === card).map((t) => t.from))];
  const k = card.partRef.cards.indexOf(card);
  const prev = model.cards[card.index - 1];
  const next = model.cards[card.index + 1];
  const lineThreads = (i) => model.threads.filter((t) => t.from === card && t.lineIndex === i);
  if (line >= 0) {
    const l = model.lines[card.line0 + line];
    const w = words?.[line];
    return (
      <section aria-labelledby="codex-h">
        <h2 id="codex-h" className="codex-h2">
          <span className="codex-kicker">Article {card.n}</span> {(w && markerOf(w.line)) || `Line ${line + 1}`}
        </h2>
        <p className="codex-meta">
          {ROLE_LABEL[l.role]} · line {line + 1} of {card.lineCount}
        </p>
        <blockquote className="codex-words is-large">{w ? w.line : 'Loading the words…'}</blockquote>
        {lineThreads(line).length > 0 && (
          <div>
            <h3 className="codex-h3">
              <Key kind="out" /> These words name
            </h3>
            <ul className="codex-follow">
              {lineThreads(line).map((t) => (
                <li key={t.to.n}>
                  <button type="button" onClick={() => onArticle(t.to)}>
                    Follow to Article {t.to.n} <span className="codex-follow-h">{t.to.heading} · Part {t.to.partRef.id}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="codex-step">
          <button type="button" onClick={() => line > 0 && onLine(line - 1)} disabled={line === 0}>
            ← Previous line
          </button>
          <button type="button" onClick={() => line < card.lineCount - 1 && onLine(line + 1)} disabled={line === card.lineCount - 1}>
            Next line →
          </button>
        </p>
        <p className="codex-step">
          <button type="button" onClick={onBack}>
            The whole of Article {card.n}
          </button>
          <a href={`#/constitution/${card.n}`} className="codex-explorer">
            Read it in the Explorer →
          </a>
        </p>
      </section>
    );
  }
  return (
    <section aria-labelledby="codex-h">
      <h2 id="codex-h" className="codex-h2">
        <span className="codex-kicker">Article {card.n}</span> {card.heading}
      </h2>
      <p className="codex-meta">
        Part {card.partRef.id}
        {card.group ? ` · ${card.group}` : ''} · card {k + 1} of {card.partRef.cards.length} · {plural(card.lineCount, 'line')} · {card.len.toLocaleString('en-IN')} characters
        {card.omitted ? ' · omitted' : ''}
      </p>
      <ol className="codex-lines" aria-label="Its lines, as printed">
        {words
          ? words.map((w, i) => {
              const th = lineThreads(i);
              return (
                <li key={i}>
                  <button type="button" className={`codex-line role-${model.lines[card.line0 + i]?.role ?? 0}`} onClick={() => onLine(i)}>
                    <span className="codex-words">{w.line}</span>
                    {th.length > 0 && (
                      <span className="codex-names">
                        <Key kind="out" /> names {th.map((t) => `Article ${t.to.n}`).join(', ')}
                      </span>
                    )}
                  </button>
                </li>
              );
            })
          : Array.from({ length: card.lineCount }, (_, i) => (
              <li key={i}>
                <span className="codex-line is-loading">Loading the words…</span>
              </li>
            ))}
      </ol>
      {(out.length > 0 || inn.length > 0) && (
        <div className="codex-links">
          {[
            ['out', 'It names', out],
            ['in', 'Named by', inn],
          ].map(([kind, label, list]) =>
            list.length ? (
              <div key={kind}>
                <h3 className="codex-h3">
                  <Key kind={kind} /> {label}
                </h3>
                <ul className="codex-follow">
                  {list.map((c) => (
                    <li key={c.n}>
                      <button type="button" onClick={() => onArticle(c)}>
                        Follow to Article {c.n} <span className="codex-follow-h">{c.heading} · Part {c.partRef.id}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null,
          )}
        </div>
      )}
      {!out.length && !inn.length && <p className="codex-text">Its words name no other Article by number, and no Article names it.</p>}
      <p className="codex-step">
        {prev && (
          <button type="button" onClick={() => onArticle(prev)}>
            ← Article {prev.n}
          </button>
        )}
        {next && (
          <button type="button" onClick={() => onArticle(next)}>
            Article {next.n} →
          </button>
        )}
      </p>
      <p className="codex-step">
        <a href={`#/constitution/${card.n}`} className="codex-explorer">
          Read it in the Explorer →
        </a>
      </p>
    </section>
  );
}
