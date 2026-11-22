// Every Article, drawn from its sentences (shape.js): one row per clause, who → what they must, may or must not do →
// what, with the exceptions as gates and the provisos as branches. Concept — not approved.
//
// Each label is the first words of the law's own span; choosing it shows the whole span (PickContext). A clause draws
// itself once, when it first scrolls into view: its figures are drawn stroke by stroke (createDrawable), the arrow
// runs out from the actor, then the words arrive. Only transforms, opacity and stroke offsets move. With reduced
// motion, every clause is shown drawn.
import { createContext, memo, useContext, useEffect, useRef, useState } from 'react';
import { createDrawable, createTimeline, stagger } from 'animejs';
import { ActorFigure, ConnectorSvg, Gate, KindMark } from './marks.jsx';
import { KINDS, actorOf, labelOf } from './shape.js';

/** Set by the page: what to do when a part of the picture is chosen. */
export const PickContext = createContext(() => {});

// What each opening phrase does to its clause, in the picture's own words (not the law's).
export const MOD_NAME = { override: 'Overrides', subject: 'Yields to', scope: 'Where', condition: 'When', target: 'Leaves room in' };
export const ROLE_NAME = {
  ...MOD_NAME,
  actor: 'Who',
  verb: 'The verb',
  action: 'What',
  except: 'Except',
  item: 'Listed',
  tail: 'Then',
  proviso: 'But',
  explanation: 'Explanation',
};

const ITEMS_SHOWN = 10;

export function Part({ part, role, max = 4, className = '', children }) {
  const pick = useContext(PickContext);
  return (
    <button type="button" className={`ap-part ${className}`} data-role={role} onClick={() => pick({ words: part.words, at: part.at, role })}>
      {children}
      <span className="ap-label">{labelOf(part.words, max)}</span>
    </button>
  );
}

function Sentence({ s }) {
  const get = (r) => s.parts.find((p) => p.role === r);
  const mods = s.parts.filter((p) => p.role in MOD_NAME && p.role !== 'target');
  const [actor, verb, action, except, target] = ['actor', 'verb', 'action', 'except', 'target'].map(get);
  const plain = !actor && !verb && !target;
  return (
    <div className="ap-sentence" data-kind={s.kind}>
      {mods.length > 0 && (
        <div className="ap-mods">
          {mods.map((p) => (
            <Part key={p.at[0]} part={p} role={p.role} max={5} className="ap-mod">
              <span className="ap-mod-name">{MOD_NAME[p.role]}</span>
            </Part>
          ))}
        </div>
      )}
      {plain ? (
        <div className="ap-row ap-row-plain">{action && <Part part={action} role="action" max={12} />}</div>
      ) : (
        <div className="ap-row">
          <div className="ap-who">
            {target ? (
              <Part part={target} role="target" max={5}>
                <Gate className="size-10" />
              </Part>
            ) : actor ? (
              <Part part={actor} role="actor">
                <ActorFigure actor={actorOf(actor.words)} />
              </Part>
            ) : (
              <span className="ap-part ap-spark" aria-hidden="true">
                <KindMark kind={s.kind} className="size-10" />
              </span>
            )}
          </div>
          <div className="ap-verb">
            <ConnectorSvg kind={s.kind} />
            {verb && <Part part={verb} role="verb" max={5} className="ap-verb-words" />}
          </div>
          <div className="ap-what">
            {action && (
              <Part part={action} role="action" max={7}>
                {s.kind === 'create' && <ActorFigure actor={actorOf(action.words)} className="size-10" />}
              </Part>
            )}
            {except && (
              <Part part={except} role="except" max={7} className="ap-except">
                <Gate />
              </Part>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** One clause's drawing: the order the eye should follow, then the words. */
function play(el) {
  const q = (sel) => [...el.querySelectorAll(sel)];
  const tl = createTimeline({
    autoplay: false,
    defaults: { ease: 'outQuart', duration: 380 },
    onComplete: () => {
      el.dataset.play = 'done';
    },
  });
  // A step is added only when the clause has something for it (a clause without an exception has no gate to open).
  const step = (sel, params, at, set = false) => {
    const t = q(sel);
    if (t.length) tl[set ? 'set' : 'add'](t, params, at);
  };
  const strokes = q('.ap-figure > *, .ap-gate > *');
  if (strokes.length) tl.add(createDrawable(strokes), { draw: ['0 0', '0 1'], duration: 700, ease: 'inOutQuad' }, 0);
  step('.ap-arrow', { scaleX: 0 }, 0, true);
  step('.ap-mod', { opacity: [0, 1], translateY: [-6, 0], delay: stagger(70) }, 0);
  step('.ap-who > *', { opacity: [0, 1], duration: 240 }, 0);
  step('.ap-arrow', { scaleX: [0, 1], duration: 420, ease: 'inOutCubic' }, 320);
  step('.ap-verb-words', { opacity: [0, 1], duration: 260 }, 520);
  step('.ap-what > .ap-part:not(.ap-except), .ap-row-plain > *', { opacity: [0, 1], translateX: [-10, 0] }, 640);
  step('.ap-except', { opacity: [0, 1], translateX: [-8, 0] }, 900);
  step('.ap-items > li', { opacity: [0, 1], scale: [0.92, 1], delay: stagger(45) }, 860);
  step('.ap-tail, .ap-proviso, .ap-explanation', { opacity: [0, 1], translateX: [12, 0], delay: stagger(90) }, 1000);
  // The first frame is the drawing's start, before anything is shown: no flash of the finished picture.
  tl.seek(0);
  el.dataset.play = 'run';
  tl.play();
  return tl;
}

const Clause = memo(function Clause({ c, reduced }) {
  const ref = useRef(null);
  const [all, setAll] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (reduced || !el) return undefined;
    let tl = null;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        tl = play(el);
      },
      { rootMargin: '0px 0px -12% 0px' },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      tl?.revert();
    };
  }, [reduced]);
  const items = all ? c.items : c.items.slice(0, ITEMS_SHOWN);
  return (
    <li ref={ref} className="ap-clause" data-kind={c.kind} data-play={reduced ? undefined : 'wait'}>
      <p className="ap-head">
        {c.label && <span className="ap-num">{c.label}</span>}
        <span className="ap-kind">
          <KindMark kind={c.kind} className="size-4" />
          {KINDS[c.kind].name}
        </span>
      </p>
      {c.kind === 'omitted' ? (
        <p className="ap-omitted">Omitted from the text.</p>
      ) : (
        c.sentences.map((s, i) => <Sentence key={i} s={s} />)
      )}
      {c.items.length > 0 && (
        <ul className="ap-items">
          {items.map((it) => (
            <li key={it.at[0]}>
              {it.omitted ? (
                <span className="ap-part ap-item-omitted">
                  <span className="ap-item-label">{it.label}</span>
                  <span className="ap-label">omitted</span>
                </span>
              ) : (
                <Part part={it} role="item" max={6}>
                  <span className="ap-item-label">{it.label}</span>
                </Part>
              )}
            </li>
          ))}
          {c.items.length > ITEMS_SHOWN && !all && (
            <li>
              <button type="button" className="ap-more" onClick={() => setAll(true)}>
                {c.items.length - ITEMS_SHOWN} more
              </button>
            </li>
          )}
        </ul>
      )}
      {c.tail.map((t) => (
        <div key={t.at[0]} className="ap-tail">
          <Part part={t} role="tail" max={8} />
        </div>
      ))}
      {c.provisos.map((p) => (
        <div key={p.at[0]} className="ap-proviso">
          <span className="ap-branch" aria-hidden="true" />
          <Part part={p} role="proviso" max={8}>
            <Gate />
          </Part>
        </div>
      ))}
      {c.explanations.map((p) => (
        <div key={p.at[0]} className="ap-explanation">
          <Part part={p} role="explanation" max={8} />
        </div>
      ))}
    </li>
  );
});

export default function AutoPicture({ shape, reduced }) {
  if (shape.kind === 'omitted')
    return (
      <div className="ap-empty">
        <KindMark kind="omitted" className="size-12" />
        <p>This Article has been omitted from the Constitution. Its number stays, with nothing in force.</p>
      </div>
    );
  return (
    <ol className="ap" aria-label={`Article ${shape.n}, clause by clause`}>
      {shape.clauses.map((c) => (
        <Clause key={c.id} c={c} reduced={reduced} />
      ))}
    </ol>
  );
}
