// The Constitution's front door (#/understand): where the homepage's story hands over to understanding
// (NYAYAM_EXPERIENCE_AUDIT §M). Not a list of 471 Articles: one field to find, four questions to start with, the
// Preamble as the Constitution's own statement of itself, and the whole document as a map that opens into its
// contents. It continues the homepage's warm paper (its "living framework" ground), so the step from story to
// product is a change of task, not of world. Concept — not approved.
import { useEffect, useId, useMemo, useState } from 'react';
import { PREAMBLE } from '../../../../frontend/src/landing/story.js'; // the landing page's own text (one copy)
import AskField from './AskField.jsx';
import { ENTRY_QUESTIONS, FIND_EXAMPLES } from './data/door.js';
import { ARTICLES, IN_FORCE, PARTS, getArticle, headingOf, recordOf } from './data/law.js';
import { Draft } from './ui.jsx';

/** The Preamble as the edition prints it today; the two phrases substituted in 1976 are marked. */
function Preamble() {
  return (
    <p className="door-preamble-text law" data-src={PREAMBLE.source}>
      {PREAMBLE.parts.map((p, i) => {
        if (typeof p === 'string') return p;
        if (p.word) return <strong key={i}>{p.t}</strong>;
        return (
          <span key={i} className="door-amend">
            {p.t}
            <span className="door-amend-year" data-ed="">
              <span className="sr-only"> (substituted in </span>1976<span className="sr-only">)</span>
            </span>
          </span>
        );
      })}
    </p>
  );
}

/** The whole Constitution, one mark per entry, Part by Part; a Part chosen in the list is lit in the map. */
function WholeConstitution() {
  const uid = useId();
  const [hot, setHot] = useState(null);
  const explained = useMemo(() => new Set(ARTICLES.filter((a) => recordOf(a)).map((a) => a.n)), []);
  return (
    <div className="door-whole">
      <figure className="door-map" aria-describedby={`${uid}-cap`}>
        <div className="door-map-grid" aria-hidden="true">
          {PARTS.map((p) => (
            <span key={p.id} className="door-map-part" data-hot={hot === p.id ? '' : undefined}>
              {p.articles.map((a) => (
                <span key={a.n} className="door-cell" data-k={a.omitted ? 'omitted' : explained.has(a.n) ? 'explained' : undefined} />
              ))}
            </span>
          ))}
        </div>
        <figcaption id={`${uid}-cap`} className="door-map-cap">
          {PARTS.length} Parts, {ARTICLES.length} entries: one mark each, in reading order. Hollow marks are omitted Articles; the four dark ones are explained here.
        </figcaption>
      </figure>
      <details className="door-parts">
        <summary>All {PARTS.length} Parts</summary>
        <ol className="door-parts-list">
          {PARTS.map((p) => {
            const live = p.articles.filter((a) => !a.omitted).length;
            return (
              <li key={p.id}>
                <a href={`#/constitution?part=${p.id}`} className="door-part" onMouseEnter={() => setHot(p.id)} onMouseLeave={() => setHot(null)} onFocus={() => setHot(p.id)} onBlur={() => setHot(null)}>
                  <span className="door-part-id tabular">Part {p.id}</span>
                  <span className="door-part-title">{p.title}</span>
                  <span className="door-part-n">{p.omitted ? 'omitted' : `${live}`}</span>
                </a>
              </li>
            );
          })}
        </ol>
      </details>
      <p className="mt-4">
        <a href="#/constitution" className="text-link">
          Every Article, Part by Part
        </a>
      </p>
    </div>
  );
}

export default function Door() {
  useEffect(() => {
    document.title = 'Understand the Constitution — Nyayam (concept)';
  }, []);
  return (
    <div className="door">
      <section className="door-hero" aria-labelledby="door-title">
        <div className="door-wrap">
          <p className="door-kicker">The Constitution of India</p>
          <h1 id="door-title" className="door-title">
            What would you like to understand?
          </h1>
          <p className="door-lede">
            {IN_FORCE} Articles in force, each in its exact words. Ask in your own words, or start with a question below.
          </p>
          <div className="door-find">
            <AskField size="small" id="door-ask" />
          </div>
          <p className="door-examples">
            <span className="text-ink-2">For example:</span>{' '}
            {FIND_EXAMPLES.map((q, i) => (
              <span key={q}>
                {i > 0 && <span aria-hidden="true"> · </span>}
                <a href={`#/ask?q=${encodeURIComponent(q)}`} className="text-link">
                  {q}
                </a>
              </span>
            ))}
          </p>
        </div>
      </section>

      <section className="door-section" aria-labelledby="door-start">
        <div className="door-wrap">
          <h2 id="door-start" className="door-h2">
            Start with a question
          </h2>
          <ul className="door-questions">
            {ENTRY_QUESTIONS.map((e) => {
              const a = getArticle(e.n);
              return (
                <li key={e.n}>
                  <a href={`#/constitution/${a.n}?q=${e.q}`} className="door-q">
                    <span className="door-q-ask">{e.ask}</span>
                    <span className="door-q-where">
                      Article {a.n} · {headingOf(a)}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
          <p className="door-note">
            Each opens the Article with its exact words first and the words that answer the question marked. The answers are Nyayam’s plain reading: <Draft />
          </p>
        </div>
      </section>

      <section className="door-section door-paper" aria-labelledby="door-preamble">
        <div className="door-wrap">
          <h2 id="door-preamble" className="door-h2">
            The Preamble
          </h2>
          <Preamble />
          <p className="door-cite">The Preamble as printed in the 1 May 2024 edition. The two marked phrases were substituted by the Forty-second Amendment (1976).</p>
        </div>
      </section>

      <section className="door-section" aria-labelledby="door-whole">
        <div className="door-wrap">
          <h2 id="door-whole" className="door-h2">
            The whole Constitution
          </h2>
          <WholeConstitution />
        </div>
      </section>

      <section className="door-section" aria-labelledby="door-happened">
        <div className="door-wrap">
          <h2 id="door-happened" className="door-h2">
            Start from what happened
          </h2>
          <ul className="door-questions">
            <li>
              <a href="#/situations/defective-product" className="door-q">
                <span className="door-q-ask">The shop won’t refund a faulty product.</span>
                <span className="door-q-where">Where to file, by when, and the law it rests on</span>
              </a>
            </li>
          </ul>
          <p className="door-note">The prototype holds one situation so far, and the E-Commerce Rules as they change over time.</p>
        </div>
      </section>
    </div>
  );
}
