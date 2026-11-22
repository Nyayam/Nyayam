// The Constitution in pictures: every Article drawn, so it can be understood before it is read. Concept — not
// approved; research data (the 1 May 2024 edition); the pictures are read from the words by rule and are not legally
// verified; the sentences in Nyayam's voice are drafts, not reviewed, and not legal advice.
//
// #/see       — the wall: all 506 entries, each marked by what its first sentence does, by Part.
// #/see/21    — one Article, read by scrolling: its exact words clause by clause, each clause drawn beside its
//               words as it is read (ScrollArticle.jsx).
//
// The illustrated Articles (scenes.jsx) run one scene across their clauses. Every other Article is drawn clause by
// clause from its own sentences (Tableau.jsx, shape.js): the same few marks everywhere, so a reader who has learnt
// them can read any Article's drawings.
import { startTransition, useEffect, useMemo, useState } from 'react';
import { ARTICLES, PARTS, getArticle, headingOf, loadTexts, partOf } from '../../nyayam/data/law.js';
import { Draft } from '../../nyayam/ui.jsx';
import { Stamp } from '../../lab/Shell.jsx';
import { useReducedMotion } from '../../lab/motion.js';
import { useHashRoute } from '../../lab/router.js';
import ScrollArticle from './ScrollArticle.jsx';
import { Gate, KindMark } from './marks.jsx';
import { SCENES } from './scenes.jsx';
import { KINDS, shapeOf } from './shape.js';
import './pictures.css';

// ---------- data ----------

// Measured at 6x CPU (scripts/probe-pictures.mjs): building all 506 pictures at once is a task of about 110 ms. So an
// Article's page builds only its own picture, and the wall builds the marks in small batches between frames.
const shapes = new Map();
/** One Article's picture model, built from the edition's text when first needed. */
function shapeFor(texts, a) {
  let s = shapes.get(a.n);
  if (!s) {
    s = shapeOf({ ...a, text: texts.get(a.n) ?? '' });
    shapes.set(a.n, s);
  }
  return s;
}

let kinds = null;
/** What every Article's first sentence does, for the wall: built 40 Articles at a time, yielding between batches. */
function loadKinds(texts) {
  kinds ??= (async () => {
    const out = new Map();
    for (let i = 0; i < ARTICLES.length; i += 40) {
      for (const a of ARTICLES.slice(i, i + 40)) out.set(a.n, shapeFor(texts, a).kind);
      await new Promise((r) => setTimeout(r, 0));
    }
    return out;
  })();
  return kinds;
}

const ORDER = ['prohibit', 'right', 'rule', 'power', 'aim', 'create', 'define', 'saving', 'abolish', 'statement', 'omitted'];

// ---------- one Article ----------

/** The marks this Article's drawings use, named: the only legend. */
function Legend({ shape }) {
  const kinds = ORDER.filter((k) => shape.clauses.some((c) => c.kind === k));
  const gates = shape.clauses.some((c) => c.provisos.length || c.sentences.some((s) => s.parts.some((p) => p.role === 'except')));
  return (
    <ul className="pv-legend" aria-label="The marks in these drawings">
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

function ArticleView({ n, texts }) {
  const article = getArticle(n);
  const shape = useMemo(() => (article ? shapeFor(texts, article) : null), [article, texts]);
  const scene = article ? SCENES[article.n] : null;
  const reduced = useReducedMotion();

  useEffect(() => {
    if (article) document.title = `Article ${article.n}, drawn — Nyayam (concept)`;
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

  return (
    <div className="pv-page pv-article">

      {shape.kind === 'omitted' ? (
        <>
        <header className="pv-head">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Stamp />
            <p className="pv-eyebrow">
              Article {article.n} · Part {part.id}, {part.title}
            </p>
          </div>
          <h1 className="pv-title display">{scene ? scene.question : headingOf(article)}</h1>
          {scene && <p className="pv-heading law">{headingOf(article)}</p>}
          {shape.kind !== 'omitted' && !reduced && <p className="pv-cue">Scroll: each clause is drawn as you read it.</p>}
        </header>
        <div className="ap-empty">
          <KindMark kind="omitted" className="size-12" />
          <p>This Article has been omitted from the Constitution. Its number stays, with nothing in force.</p>
        </div>
        </>
      ) : (
        <ScrollArticle shape={shape} scene={scene} reduced={reduced}>
        <header className="pv-head">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Stamp />
            <p className="pv-eyebrow">
              Article {article.n} · Part {part.id}, {part.title}
            </p>
          </div>
          <h1 className="pv-title display">{scene ? scene.question : headingOf(article)}</h1>
          {scene && <p className="pv-heading law">{headingOf(article)}</p>}
          {shape.kind !== 'omitted' && !reduced && <p className="pv-cue">Scroll: each clause is drawn as you read it.</p>}
        </header>
        </ScrollArticle>
      )}

      <div className="pv-after">
        {scene && (
          <p className="pv-sentence">
            <span className="pv-after-label">In short</span> {scene.sentence} <Draft />
          </p>
        )}
        {shape.kind !== 'omitted' && <Legend shape={shape} />}
        {shape.note && <p className="pv-note">{shape.note}</p>}
        <p>
          <a className="text-link" href={`#/constitution/${article.n}`}>
            Explore Article {article.n} in depth
          </a>
        </p>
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
    </div>
  );
}

// ---------- the wall ----------

// The wall does not animate its tiles in: that would be decoration (the plan's rule 5), and at 6x CPU the entrance of
// 160 tiles cost a 50-60 ms task every frame for half a second (measured). Filtering by a mark is its one motion.
function Wall({ texts }) {
  const [only, setOnly] = useState(null);
  const [marks, setMarks] = useState(null);
  useEffect(() => {
    let live = true;
    // The wall's 506 tiles render as a transition: React builds them in short slices, not one long task.
    loadKinds(texts).then((m) => live && startTransition(() => setMarks(m)));
    return () => {
      live = false;
    };
  }, [texts]);
  const counts = useMemo(() => {
    const c = Object.fromEntries(ORDER.map((k) => [k, 0]));
    for (const k of marks?.values() ?? []) c[k]++;
    return c;
  }, [marks]);
  useEffect(() => {
    document.title = 'The Constitution in pictures — Nyayam (concept)';
  }, []);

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
      {!marks && <p className="mt-6 text-ink-2">Reading the Constitution…</p>}
      <div className="pv-wall" data-only={only ?? undefined}>
        {marks && PARTS.map((p) => (
          <section key={p.id} aria-labelledby={`pv-part-${p.id}`} className="pv-part">
            <h2 id={`pv-part-${p.id}`} className="pv-part-title">
              <span className="pv-part-id">Part {p.id}</span> {p.title}
            </h2>
            <ol className="pv-tiles">
              {p.articles.map((a) => {
                const kind = marks.get(a.n);
                return (
                  <li key={a.n} className="pv-tile" data-kind={kind} data-scene={SCENES[a.n] ? '' : undefined}>
                    <a href={`#/see/${a.n}`} aria-label={`Article ${a.n}, ${KINDS[kind].name}: ${headingOf(a)}`}>
                      <KindMark kind={kind} className="size-4" />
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
  const [texts, setTexts] = useState(null);
  useEffect(() => {
    let live = true;
    loadTexts().then((m) => live && setTexts(m));
    return () => {
      live = false;
    };
  }, []);
  if (!texts) return <p className="pv-page text-ink-2">Loading the Constitution…</p>;
  return n ? <ArticleView key={n} n={n} texts={texts} /> : <Wall texts={texts} />;
}
