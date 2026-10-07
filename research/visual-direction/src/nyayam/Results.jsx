// Results of "Ask or find" when there is no single place: a list of places, each saying what Nyayam has for it.
// When nothing matches, it says so and why — it never guesses.
import { useEffect, useMemo, useState } from 'react';
import { hashQuery } from '../lab/router.js';
import { ask, hrefFor, searchTexts } from './data/ask.js';
import { getArticle, headingOf } from './data/law.js';
import AskField from './AskField.jsx';

export default function Results() {
  const q = useMemo(() => hashQuery().get('q') ?? '', []);
  const first = useMemo(() => ask(q), [q]);
  const [r, setR] = useState(first);
  useEffect(() => {
    document.title = `“${q}” — Nyayam (concept)`;
    if (first.kind !== 'text') return undefined;
    let live = true;
    searchTexts(first.words).then((x) => live && setR(x));
    return () => {
      live = false;
    };
  }, [q, first]);
  return (
    <div className="page">
      <h1 className="display-tight text-hero">“{q}”</h1>
      <div className="mt-5 max-w-2xl">
        <AskField size="small" initial={q} id="results-ask" />
      </div>
      {r.kind === 'text' && <p className="mt-6 text-ink-2">Searching the texts…</p>}
      {r.kind === 'place' && (
        <p className="mt-6 text-lg">
          <a href={hrefFor(r.to)} className="text-link">
            Go to the best match
          </a>
        </p>
      )}
      {r.kind === 'list' && (
        <section aria-labelledby="results-h" className="mt-8">
          <h2 id="results-h" className="text-lg font-semibold">
            Articles whose {r.where} contains {r.words.map((w) => `“${w}”`).join(' and ')}
          </h2>
          <ul className="mt-3 divide-y divide-rule border-y border-rule">
            {r.hits.map((h) => {
              const a = getArticle(h.n);
              return (
                <li key={h.n}>
                  <a href={`#/constitution/${h.n}`} className="article-row">
                    <span className="article-row-n tabular">{h.n}</span>
                    <span className="article-row-h">{headingOf(a)}</span>
                    {h.explained ? <span className="explained-tag">explained</span> : <span className="text-[0.8125rem] text-ink-2">exact text</span>}
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {r.kind === 'none' && (
        <section className="mt-8 max-w-2xl" aria-live="polite">
          <p className="text-lg">{r.reason}</p>
          <p className="mt-3 text-ink-2 text-pretty">
            This research prototype holds the Constitution (every Article’s exact text, four explained), one consumer situation, and the E-Commerce Rules over time. It does not answer open questions and does not give legal advice.
          </p>
          <p className="mt-4">
            <a href="#/constitution" className="text-link">
              Browse the Constitution
            </a>
          </p>
        </section>
      )}
    </div>
  );
}
