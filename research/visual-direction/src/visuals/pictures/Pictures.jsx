// The Constitution in pictures: every Article drawn, so it can be understood before it is read. Concept — not
// approved; research data (the 1 May 2024 edition); the pictures are read from the words by rule and are not legally
// verified; the sentences in Nyayam's voice are drafts, not reviewed, and not legal advice.
//
// #/see       — the wall: all 506 entries, each marked by what its first sentence does, by Part.
// #/see/21    — one Article: its question, its picture, one sentence; its exact words one tap away.
//
// The illustrated Articles (scenes.jsx) tell their rule as a short moving scene. Every other Article is drawn from its
// own sentences (AutoPicture.jsx, shape.js): the same few marks everywhere, so a reader who has learnt them can read
// any Article's picture.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { stagger, waapi } from 'animejs';
import { ARTICLES, PARTS, getArticle, headingOf, loadTexts, partOf } from '../../nyayam/data/law.js';
import { Draft } from '../../nyayam/ui.jsx';
import { Stamp } from '../../lab/Shell.jsx';
import { useReducedMotion } from '../../lab/motion.js';
import { useHashRoute } from '../../lab/router.js';
import AutoPicture, { PickContext, ROLE_NAME } from './AutoPicture.jsx';
import { Gate, KindMark } from './marks.jsx';
import { SCENES } from './scenes.jsx';
import { KINDS, shapeOf } from './shape.js';
import './pictures.css';

// ---------- data ----------

let shapes = null;
/** Every Article's picture model, built once from the edition's texts (loaded on demand). */
function loadShapes() {
  shapes ??= loadTexts().then((texts) => new Map(ARTICLES.map((a) => [a.n, shapeOf({ ...a, text: texts.get(a.n) ?? '' })])));
  return shapes;
}

const ORDER = ['prohibit', 'right', 'rule', 'power', 'aim', 'create', 'define', 'saving', 'abolish', 'statement', 'omitted'];

// ---------- one Article ----------

/** The Article's words as printed, with the chosen part marked. */
function LawText({ shape, picked }) {
  const text = shape.text;
  let range = null;
  if (picked) {
    if (picked.at) range = picked.at;
    else {
      const i = text.indexOf(picked.words);
      if (i >= 0) range = [i, i + picked.words.length];
    }
  }
  const markRef = useRef(null);
  useEffect(() => {
    markRef.current?.scrollIntoView({ block: 'nearest' });
  }, [range?.[0], range?.[1]]);
  return (
    <div className="pv-law law" id="pv-law">
      {range ? (
        <>
          {text.slice(0, range[0])}
          <mark ref={markRef}>{text.slice(range[0], range[1])}</mark>
          {text.slice(range[1])}
        </>
      ) : (
        text
      )}
    </div>
  );
}

/** The marks this picture uses, named: the picture's only legend. */
function Legend({ shape }) {
  const kinds = ORDER.filter((k) => shape.clauses.some((c) => c.kind === k));
  const gates = shape.clauses.some((c) => c.provisos.length || c.sentences.some((s) => s.parts.some((p) => p.role === 'except')));
  return (
    <ul className="pv-legend" aria-label="The marks in this picture">
      {kinds.map((k) => (
        <li key={k} data-kind={k}>
          <KindMark kind={k} className="size-4" />
          {KINDS[k].name}
        </li>
      ))}
      {gates && (
        <li data-kind="gate">
          <Gate className="size-4" />
          Exception
        </li>
      )}
    </ul>
  );
}

function ArticleView({ n, all }) {
  const article = getArticle(n);
  const shape = article ? all.get(article.n) : null;
  const scene = article ? SCENES[article.n] : null;
  const reduced = useReducedMotion();
  const [mode, setMode] = useState(scene ? 'story' : 'sentences');
  const [picked, setPicked] = useState(null);
  const [reading, setReading] = useState(false);
  const [run, setRun] = useState(0);
  const pick = useCallback((p) => setPicked(p), []);

  useEffect(() => {
    if (article) document.title = `Article ${article.n} in pictures — Nyayam (concept)`;
  }, [article]);

  if (!article || !shape)
    return (
      <div className="pv-page">
        <h1 className="display text-[2.5rem]">No such Article</h1>
        <p className="mt-3">
          <a className="text-link" href="#/see">
            See every Article
          </a>
        </p>
      </div>
    );

  const part = partOf(article);
  const k = article.index;
  const prev = ARTICLES[k - 1] ?? null;
  const next = ARTICLES[k + 1] ?? null;
  const story = scene && mode === 'story';

  // A wide screen: the question, its sentence and the chosen words in a column held beside the picture, so the picture
  // is on the first screen. A phone: the question, the picture, then the rest, with the chosen words held at the
  // bottom of the screen.
  return (
    <div className="pv-page pv-article">
      <div className="pv-side">
      <header className="pv-head">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Stamp />
          <p className="pv-eyebrow">
            Article {article.n} · Part {part.id}, {part.title}
          </p>
        </div>
        <h1 className="pv-title display">{scene ? scene.question : headingOf(article)}</h1>
        {scene && <p className="pv-heading law">{headingOf(article)}</p>}
        {scene && (
          <div className="pv-modes" role="group" aria-label="How to show it">
            <button type="button" aria-pressed={mode === 'story'} onClick={() => setMode('story')}>
              The scene
            </button>
            <button type="button" aria-pressed={mode === 'sentences'} onClick={() => setMode('sentences')}>
              Sentence by sentence
            </button>
          </div>
        )}
      </header>

      <div className="pv-caption" id="pv-caption">
        {story ? (
          <p className="pv-sentence">
            {scene.sentence} <Draft />
          </p>
        ) : (
          <Legend shape={shape} />
        )}
      </div>

      <p className="pv-words" aria-live="polite" data-picked={picked ? '' : undefined}>
        {picked ? (
          <>
            <span className="pv-words-role">{ROLE_NAME[picked.role] ?? 'These words'}</span>
            <q className="law">{picked.words}</q>
          </>
        ) : (
          <span className="text-ink-2">Choose any part of the picture to see its exact words.</span>
        )}
      </p>

      <div className="pv-actions">
        {!reduced && (
          <button type="button" className="pv-button" onClick={() => setRun((r) => r + 1)}>
            Play again
          </button>
        )}
        <button type="button" className="pv-button" aria-expanded={reading} aria-controls="pv-law" onClick={() => setReading((v) => !v)}>
          {reading ? 'Hide the law' : 'Read the law'}
        </button>
        <a className="text-link" href={`#/constitution/${article.n}`}>
          Explore it in depth
        </a>
      </div>
      {reading && <LawText shape={shape} picked={picked} />}
      {shape.note && <p className="pv-note">{shape.note}</p>}

      <nav className="pv-nav" aria-label="Other Articles">
        {prev ? (
          <a href={`#/see/${prev.n}`} className="pv-step" rel="prev">
            <span aria-hidden="true">←</span> Article {prev.n}
          </a>
        ) : (
          <span />
        )}
        <a href="#/see" className="text-link">
          Every Article
        </a>
        {next ? (
          <a href={`#/see/${next.n}`} className="pv-step" rel="next">
            Article {next.n} <span aria-hidden="true">→</span>
          </a>
        ) : (
          <span />
        )}
      </nav>
      </div>

      <figure className="pv-figure" data-story={story ? '' : undefined} aria-describedby="pv-caption">
        <PickContext.Provider value={pick}>
          {story ? <scene.Picture key={`s${run}`} reduced={reduced} /> : <AutoPicture key={`a${run}`} shape={shape} reduced={reduced} />}
        </PickContext.Provider>
      </figure>
    </div>
  );
}

// ---------- the wall ----------

function Wall({ all }) {
  const reduced = useReducedMotion();
  const [only, setOnly] = useState(null);
  const ref = useRef(null);
  const counts = useMemo(() => {
    const c = Object.fromEntries(ORDER.map((k) => [k, 0]));
    for (const s of all.values()) c[s.kind]++;
    return c;
  }, [all]);
  useEffect(() => {
    document.title = 'The Constitution in pictures — Nyayam (concept)';
  }, []);
  // The tiles arrive in reading order, Part by Part (compositor-only: opacity and scale through WAAPI).
  useEffect(() => {
    if (reduced || !ref.current) return undefined;
    const tiles = [...ref.current.querySelectorAll('.pv-tile')].slice(0, 160);
    const anim = waapi.animate(tiles, { opacity: [0, 1], scale: [0.6, 1], duration: 420, delay: stagger(5), ease: 'outQuart' });
    return () => anim.revert();
  }, [reduced]);

  return (
    <div className="pv-page">
      <header className="pv-head">
        <Stamp />
        <h1 className="pv-title display">What does each Article do?</h1>
        <p className="pv-lede">Every Article, marked by what its first sentence does. Choose one to see it drawn.</p>
      </header>
      <div className="pv-filter" role="group" aria-label="Show only Articles that">
        {ORDER.filter((k) => counts[k]).map((k) => (
          <button key={k} type="button" data-kind={k} aria-pressed={only === k} onClick={() => setOnly((v) => (v === k ? null : k))}>
            <KindMark kind={k} className="size-4" />
            {KINDS[k].name}
            <span className="pv-count tabular">{counts[k]}</span>
          </button>
        ))}
      </div>
      <div ref={ref} className="pv-wall" data-only={only ?? undefined}>
        {PARTS.map((p) => (
          <section key={p.id} aria-labelledby={`pv-part-${p.id}`} className="pv-part">
            <h2 id={`pv-part-${p.id}`} className="pv-part-title">
              <span className="pv-part-id">Part {p.id}</span> {p.title}
            </h2>
            <ol className="pv-tiles">
              {p.articles.map((a) => {
                const s = all.get(a.n);
                return (
                  <li key={a.n} className="pv-tile" data-kind={s.kind} data-scene={SCENES[a.n] ? '' : undefined}>
                    <a href={`#/see/${a.n}`} aria-label={`Article ${a.n}, ${KINDS[s.kind].name}: ${headingOf(a)}`}>
                      <KindMark kind={s.kind} className="size-4" />
                      <span className="tabular">{a.n}</span>
                    </a>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}

export default function Pictures() {
  const path = useHashRoute();
  const n = path.startsWith('/see/') ? decodeURIComponent(path.slice('/see/'.length)) : null;
  const [all, setAll] = useState(null);
  useEffect(() => {
    let live = true;
    loadShapes().then((m) => live && setAll(m));
    return () => {
      live = false;
    };
  }, []);
  if (!all) return <p className="pv-page text-ink-2">Loading the Constitution…</p>;
  return n ? <ArticleView key={n} n={n} all={all} /> : <Wall all={all} />;
}
