// One clause, drawn on the stage that stays on screen beside the Article's words (ScrollArticle.jsx). Concept — not
// approved.
//
// The drawing follows the clause's sentence shape (shape.js): the kind of clause and the phrases that change it at
// the top; who acts, the arrow of what they must, may or must not do, and what, in the middle; the exception, the
// proviso and the listed items below. Every word on it is the clause's own (first words of each part, amendment
// marks left out). buildTableau() adds the clause's drawing to a timeline that the reader's scroll drives.
import { createDrawable, stagger } from 'animejs';
import { ACTOR_PATHS, Connector, KIND_PATHS } from './marks.jsx';
import { KINDS, actorOf, labelOf } from './shape.js';

const W = 600;
export const TABLEAU_H = 600;

/** The span's words, without amendment marks, cut into lines of at most `max` characters; an ellipsis if cut short. */
export function wrap(words, max, lines) {
  const all = labelOf(words, 10_000).split(' ').filter(Boolean);
  const out = [];
  let cur = '';
  let used = 0;
  for (const w of all) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length > max && cur) {
      out.push(cur);
      if (out.length === lines) break;
      cur = w;
    } else cur = next;
    used++;
  }
  if (out.length < lines && cur) out.push(cur);
  const shown = out.join(' ').split(' ').length;
  if (shown < all.length && out.length) out[out.length - 1] = `${out[out.length - 1].replace(/[,;:.]+$/, '')}…`;
  return out;
}

function Lines({ x, y, lines, size = 24, anchor = 'start', className = '' }) {
  return (
    <text x={x} y={y} fontSize={size} textAnchor={anchor} className={className}>
      {lines.map((l, i) => (
        <tspan key={i} x={x} dy={i ? size * 1.18 : 0}>
          {l}
        </tspan>
      ))}
    </text>
  );
}

const MOD = { override: 'Overrides', subject: 'Yields to', scope: 'Where', condition: 'When' };

/** The drawing of one clause, as its own SVG (hidden from assistive technology: its words are all in the text). */
export function Tableau({ clause, index, className = 'sa-svg' }) {
  const s = clause.sentences?.[0] ?? { kind: 'omitted', parts: [] };
  const kind = clause.kind;
  const get = (r) => s.parts.find((p) => p.role === r);
  const mods = s.parts.filter((p) => p.role in MOD).slice(0, 2);
  const [actor, verb, action, except, target] = ['actor', 'verb', 'action', 'except', 'target'].map(get);
  const plain = kind === 'omitted' || (!actor && !verb && !target);
  const y0 = 84 + mods.length * 54;

  // The lower band: the exception, the first proviso, then as many listed items as fit.
  let y1 = y0 + 262;
  const exceptAt = except ? y1 : null;
  if (except) y1 += 92;
  const proviso = clause.provisos[0];
  const provisoAt = proviso ? y1 : null;
  if (proviso) y1 += 92;
  const rows = Math.max(0, Math.floor((TABLEAU_H - 12 - y1) / 58));
  const fit = Math.min(clause.items.length, rows * 2);
  const items = clause.items.slice(0, clause.items.length > fit ? Math.max(0, fit - 1) : fit);
  const more = clause.items.length - items.length;
  // The drawing is as tall as what it holds, so a short clause sits in the middle of the stage, not at its top.
  const chips = items.length + (more > 0 ? 1 : 0);
  const bottom = plain ? y0 + 316 : y1 + Math.ceil(chips / 2) * 58 + 8;
  const height = Math.min(TABLEAU_H, Math.max(380, bottom));

  return (
    <svg viewBox={`0 0 ${W} ${height}`} className={className} aria-hidden="true">
    <g className="tb-layer" data-kind={kind} data-i={index}>
      <g className="tb-badge">
        <g transform="translate(20 16) scale(1.5)" className="tb-kind-mark">
          {KIND_PATHS[kind]}
        </g>
        <text x="64" y="44" fontSize="22" className="tb-kind">
          {KINDS[kind].name.toUpperCase()}
        </text>
        {clause.label && (
          <text x={W - 20} y="44" fontSize="26" textAnchor="end" className="tb-num">
            {clause.label}
          </text>
        )}
      </g>

      {mods.map((p, i) => (
        <g key={p.at[0]} className="tb-mod">
          <rect x="20" y={68 + i * 54} width={W - 40} height="44" rx="22" />
          <text x="40" y={97 + i * 54} fontSize="16" className="tb-mod-name">
            {MOD[p.role].toUpperCase()}
          </text>
          <Lines x={150} y={98 + i * 54} lines={wrap(p.words, 34, 1)} size={21} className="tb-serif" />
        </g>
      ))}

      {plain ? (
        <g className="tb-action">
          <rect x="20" y={y0} width={W - 40} height="300" rx="16" className="tb-card" />
          {kind === 'omitted' ? (
            <Lines x={W / 2} y={y0 + 160} lines={['Omitted from the text']} size={26} anchor="middle" className="tb-muted" />
          ) : (
            <Lines x={44} y={y0 + 48} lines={wrap(action?.words ?? '', 38, 8)} size={24} className="tb-serif" />
          )}
        </g>
      ) : (
        <>
          <g className="tb-who">
            {target ? (
              <g transform={`translate(${110 - 60} ${y0 + 46}) scale(5)`} className="tb-fig tb-gate">
                <path d="M4.5 21V5h3v16M19.5 21V5h-3v16M7.5 8l6 3v10" />
              </g>
            ) : actor ? (
              <g transform={`translate(${110 - 72} ${y0 + 34}) scale(3)`} className="tb-fig">
                {ACTOR_PATHS[actorOf(actor.words)]}
              </g>
            ) : (
              <g transform={`translate(${110 - 48} ${y0 + 58}) scale(4)`} className="tb-fig tb-kind-mark">
                {KIND_PATHS[kind]}
              </g>
            )}
            <Lines x={110} y={y0 + 214} lines={wrap((target ?? actor)?.words ?? '', 15, 2)} size={23} anchor="middle" className="tb-who-words" />
          </g>
          <g transform={`translate(198 ${y0 + 86}) scale(1.8)`} className="tb-connector">
            <Connector kind={kind} />
          </g>
          {verb && <Lines x={285} y={y0 + 64} lines={wrap(verb.words, 16, 2)} size={21} anchor="middle" className="tb-verb" />}
          <g className="tb-action">
            <rect x="384" y={y0 + 14} width="196" height="206" rx="16" className="tb-card" />
            {kind === 'create' && action && (
              <g transform={`translate(${482 - 36} ${y0 + 26}) scale(1.5)`} className="tb-fig">
                {ACTOR_PATHS[actorOf(action.words)]}
              </g>
            )}
            <Lines x={400} y={kind === 'create' ? y0 + 128 : y0 + 50} lines={wrap(action?.words ?? '', 15, kind === 'create' ? 3 : 6)} size={21} className="tb-serif" />
          </g>
        </>
      )}

      {except && (
        <g className="tb-except">
          <g transform={`translate(24 ${exceptAt + 2}) scale(2.6)`} className="tb-gate-icon">
            <path d="M4.5 21V5h3v16M19.5 21V5h-3v16" />
            <path className="tb-door" d="M7.5 8l6 3v10" />
          </g>
          <rect x="100" y={exceptAt} width={W - 120} height="76" rx="14" className="tb-card tb-card-except" />
          <text x="118" y={exceptAt + 26} fontSize="15" className="tb-mod-name">
            EXCEPT
          </text>
          <Lines x={118} y={exceptAt + 54} lines={wrap(except.words.replace(/^,?\s*(except|unless|save)\s+/i, ''), 40, 1)} size={21} className="tb-serif" />
        </g>
      )}

      {proviso && (
        <g className="tb-proviso">
          <path className="tb-branch" d={`M482 ${y0 + 222}V${provisoAt + 38}H${W - 20}`} />
          <rect x="20" y={provisoAt} width={W - 120} height="76" rx="14" className="tb-card tb-card-except" />
          <text x="38" y={provisoAt + 26} fontSize="15" className="tb-mod-name">
            BUT
          </text>
          <Lines x={38} y={provisoAt + 54} lines={wrap(proviso.words.replace(/^\[?Provided (further |also )?that\s*/, ''), 40, 1)} size={21} className="tb-serif" />
        </g>
      )}

      {items.map((it, i) => {
        const x = 20 + (i % 2) * 290;
        const y = y1 + Math.floor(i / 2) * 58;
        return (
          <g key={it.at[0]} className="tb-item">
            <rect x={x} y={y} width="270" height="48" rx="12" className={`tb-card ${it.omitted ? 'tb-card-omitted' : ''}`} />
            <text x={x + 14} y={y + 31} fontSize="19" className="tb-item-label">
              {it.label}
            </text>
            <Lines x={x + 54} y={y + 31} lines={it.omitted ? ['omitted'] : wrap(it.words, 20, 1)} size={19} className={it.omitted ? 'tb-muted' : 'tb-serif'} />
          </g>
        );
      })}
      {more > 0 && (
        <g className="tb-item">
          <rect x={20 + (items.length % 2) * 290} y={y1 + Math.floor(items.length / 2) * 58} width="270" height="48" rx="12" className="tb-card tb-card-omitted" />
          <text x={20 + (items.length % 2) * 290 + 135} y={y1 + Math.floor(items.length / 2) * 58 + 31} fontSize="19" textAnchor="middle" className="tb-muted">
            {`and ${more} more`}
          </text>
        </g>
      )}
    </g>
    </svg>
  );
}

// The beats of one clause, on a timeline of 1,000 units that the reader's scroll runs from start to end. The words in
// the text light up on the same beats as their part of the drawing.
export const BEAT = {
  in: [0, 110],
  mods: [70, 170],
  who: [110, 300],
  verb: [360, 160],
  action: [520, 160],
  lower: [680, 140],
  out: [890, 110],
};
const ROLE_BEAT = { override: 'mods', subject: 'mods', scope: 'mods', condition: 'mods', target: 'who', actor: 'who', verb: 'verb', action: 'action', except: 'lower', item: 'lower', proviso: 'lower', explanation: 'lower', tail: 'lower' };

/**
 * Add one clause to `tl`: its layer on the stage (`layer`) and its words in the text (`words`, elements carrying
 * data-role). The final clause stays on the stage; the others make way for the next.
 */
export function buildTableau(tl, layer, words, last) {
  const q = (sel) => [...layer.querySelectorAll(sel)];
  const add = (targets, params, [at, duration]) => {
    if (targets.length) tl.add(targets, { duration, ...params }, at);
  };
  const strokes = q('.tb-fig > *, .tb-gate-icon > *, .tb-connector path:not([stroke-dasharray]), .tb-branch');
  if (strokes.length) {
    const d = createDrawable(strokes);
    tl.set(d, { draw: '0 0' }, 0);
    tl.add(d, { draw: ['0 0', '0 1'], duration: 300, ease: 'inOutQuad' }, BEAT.who[0]);
  }
  add([layer], { opacity: [0, 1], translateY: [24, 0], ease: 'outQuad' }, BEAT.in);
  add(q('.tb-badge'), { opacity: [0, 1] }, BEAT.in);
  add(q('.tb-mod'), { opacity: [0, 1], translateX: [-18, 0], delay: stagger(40) }, BEAT.mods);
  add(q('.tb-who-words'), { opacity: [0, 1] }, [BEAT.who[0] + 140, 160]);
  add(q('.tb-connector'), { opacity: [0, 1] }, BEAT.verb);
  add(q('.tb-connector .ap-sign, .tb-connector .ap-head'), { opacity: [0, 1], scale: [0.4, 1] }, [BEAT.verb[0] + 100, 80]);
  add(q('.tb-verb'), { opacity: [0, 1], translateY: [8, 0] }, BEAT.verb);
  add(q('.tb-action'), { opacity: [0, 1], translateX: [-24, 0] }, BEAT.action);
  add(q('.tb-except, .tb-proviso'), { opacity: [0, 1], translateY: [16, 0] }, BEAT.lower);
  add(q('.tb-door'), { rotate: [0, -55] }, [BEAT.lower[0] + 60, 120]);
  add(q('.tb-item'), { opacity: [0, 1], scale: [0.85, 1], delay: stagger(14) }, BEAT.lower);
  if (!last) add([layer], { opacity: [1, 0], translateY: [0, -24], ease: 'inQuad' }, BEAT.out);

  lightWords(tl, words);
}

/** Light a clause's words in the text, part by part, on the drawing's beats. */
export function lightWords(tl, words) {
  const byBeat = {};
  for (const el of words) (byBeat[ROLE_BEAT[el.dataset.role] ?? 'lower'] ??= []).push(el);
  for (const [beat, els] of Object.entries(byBeat)) tl.add(els, { '--mark': [0, 1], ease: 'outQuad', duration: BEAT[beat][1], delay: stagger(16) }, BEAT[beat][0]);
  // The timeline spans the whole clause, so the words light at the same scroll position whether or not it is drawn.
  tl.add({ duration: 1 }, 999);
}
