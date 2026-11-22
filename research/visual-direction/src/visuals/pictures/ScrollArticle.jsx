// An Article read by scrolling: its exact words, clause by clause, beside a stage that draws each clause as it is
// read. Concept — not approved.
//
// The scroll drives the motion (anime.js onScroll, synced): scrolling through a clause runs its drawing forward and
// lights its words in the same order (who, must / may / must not, what, the exception); scrolling back runs it back.
// An illustrated Article (scenes.jsx) plays its scene across all its clauses; every other Article gets one drawing per
// clause (Tableau.jsx). The words on the page are the law's own, in full; the stage only repeats their first words,
// so it is hidden from assistive technology. With reduced motion, nothing is driven: each clause is shown drawn beside
// its words.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createTimeline, onScroll } from 'animejs';
import { KindMark } from './marks.jsx';
import { TrackContext } from './scenes.jsx';
import { KINDS } from './shape.js';
import { Tableau, buildTableau, lightWords } from './Tableau.jsx';

/**
 * The clause's text as printed, from its start to where the next clause starts (`end`), cut where each drawn part
 * begins and ends. Together, the clauses' segments are the Article's text after its heading, every character of it.
 */
export function segmentsOf(text, c, end) {
  const parts = [];
  for (const s of c.sentences) for (const p of s.parts) parts.push({ role: p.role, at: p.at });
  for (const it of c.items) if (!it.omitted) parts.push({ role: 'item', at: it.at });
  for (const p of c.provisos) parts.push({ role: 'proviso', at: p.at });
  for (const p of c.explanations) parts.push({ role: 'explanation', at: p.at });
  for (const p of c.tail) parts.push({ role: 'tail', at: p.at });
  parts.sort((a, b) => a.at[0] - b.at[0]);
  const out = [];
  let cur = c.at[0];
  for (const p of parts) {
    if (p.at[0] < cur) continue; // never overlap
    if (p.at[0] > cur) out.push({ text: text.slice(cur, p.at[0]) });
    out.push({ text: text.slice(p.at[0], p.at[1]), role: p.role });
    cur = p.at[1];
  }
  if (end > cur) out.push({ text: text.slice(cur, end).trimEnd() });
  return out;
}

function ClauseWords({ text, c, end }) {
  const segs = useMemo(() => segmentsOf(text, c, end), [text, c, end]);
  return (
    <p className="sa-law law">
      {segs.map((s, i) =>
        s.role ? (
          <span key={i} className="sa-w" data-role={s.role}>
            {s.text}
          </span>
        ) : (
          s.text
        ),
      )}
    </p>
  );
}

// A clause runs from when its words are low on the screen to when they have been read past.
const RANGE = { enter: '85% top', leave: '30% bottom', sync: 0.35 };

export default function ScrollArticle({ shape, scene, reduced, children }) {
  const stage = useRef(null);
  const track = useRef(null);
  const [bar, setBar] = useState(0);
  const Picture = scene?.Picture;
  const clauses = shape.clauses;

  // The stage is held below the lab's bar, whatever its height on this screen.
  useLayoutEffect(() => {
    const measure = () => setBar(Math.round(document.querySelector('header.sticky')?.getBoundingClientRect().height ?? 0));
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  useEffect(() => {
    if (reduced || !track.current) return undefined;
    const steps = [...track.current.querySelectorAll('.sa-step')];
    const lines = steps.map((step, i) => {
      const tl = createTimeline({ defaults: { ease: 'linear' }, autoplay: onScroll({ target: step, ...RANGE }) });
      const words = [...step.querySelectorAll('.sa-w')];
      const layer = scene ? null : stage.current?.querySelector(`.tb-layer[data-i="${i}"]`);
      if (layer) buildTableau(tl, layer, words, i === steps.length - 1);
      else lightWords(tl, words);
      return tl;
    });
    return () => lines.forEach((tl) => tl.revert());
  }, [reduced, scene, shape]);

  // An illustrated Article with one clause still gets a long enough scroll for its scene to unfold.
  const stepHeight = scene ? `${Math.max(85, Math.round(200 / clauses.length))}svh` : undefined;

  return (
    <div className="sa" data-mode={reduced ? 'static' : 'sync'} data-scene={scene ? '' : undefined} style={{ '--bar': `${bar}px` }}>
      {/* The page's heading: above the stage on a phone, above the words beside the stage on a wide screen. */}
      <div className="sa-top">{children}</div>
      {(scene || !reduced) && (
        <div className="sa-stage" ref={stage} aria-hidden="true">
          {scene ? (
            <TrackContext.Provider value={reduced ? null : track}>
              <Picture reduced={reduced} />
            </TrackContext.Provider>
          ) : (
            clauses.map((c, i) => <Tableau key={c.id} clause={c} index={i} />)
          )}
        </div>
      )}
      <ol className="sa-steps" ref={track} aria-label={`Article ${shape.n}, clause by clause`}>
        {clauses.map((c, i) => (
          <li key={c.id} className="sa-step" data-kind={c.kind} style={stepHeight ? { minHeight: stepHeight } : undefined}>
            <div className="sa-card">
              <p className="sa-head">
                {c.label && <span className="sa-num">{c.label}</span>}
                <span className="sa-kind">
                  <KindMark kind={c.kind} className="size-4" />
                  {KINDS[c.kind].name}
                </span>
              </p>
              {c.kind === 'omitted' ? <p className="sa-law law text-ink-2">{shape.text.slice(c.at[0], clauses[i + 1]?.at[0] ?? shape.text.length).trimEnd()}</p> : <ClauseWords text={shape.text} c={c} end={clauses[i + 1]?.at[0] ?? shape.text.length} />}
              {reduced && !scene && <Tableau clause={c} index={i} className="sa-inline" />}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
