// Results of "Find". A question the index holds is named before the reader goes: the question Nyayam matched, the
// place that answers it, and the words that made the match — so a wrong match is visible, not silently followed.
// Otherwise a list of places, each saying what Nyayam has for it; when nothing matches, it says so and why. It never
// guesses or generates.
import { useEffect, useMemo, useState } from 'react';
import { hashQuery } from '../lab/router.js';
import { ask, describePlace, hrefFor, searchTexts } from './data/ask.js';
import { getArticle, headingOf } from './data/law.js';
import { REVIEW } from './data/questions.js';
import AskField from './AskField.jsx';

const quoted = (ws) => (ws.length > 1 ? `${ws.slice(0, -1).map((w) => `“${w}”`).join(', ')} and “${ws.at(-1)}”` : `“${ws[0]}”`);

function Match({ m, lead }) {
  return (
    <a href={hrefFor(m.entry.to)} className={lead ? 'match match-lead' : 'match'}>
      <span className="match-q">{m.entry.asks}</span>
      <span className="match-where">{describePlace(m.entry.to)}</span>
      {lead && <span className="match-go">Read the answer →</span>}
    </a>
  );
}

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
            {describePlace(r.to)}
          </a>
        </p>
      )}
      {r.kind === 'match' && (
        <section aria-labelledby="match-h" className="mt-8 max-w-3xl">
          <h2 id="match-h" className="match-kicker">
            The closest question Nyayam holds
          </h2>
          <Match m={r.best} lead />
          <p className="mt-3 text-[0.9375rem] text-ink-2 text-pretty">
            Matched because your question mentions {quoted(r.best.words)}. The questions Nyayam can answer are written in advance, not generated. <span className="draft-label">{REVIEW[r.best.entry.review]}</span>
          </p>
          {r.also.length > 0 && (
            <>
              <h3 className="mt-8 text-[0.9375rem] font-semibold">Also close</h3>
              <ul className="mt-2">
                {r.also.map((m) => (
                  <li key={m.entry.id}>
                    <Match m={m} />
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="mt-8 text-[0.9375rem]">
            Not what you meant?{' '}
            <a href="#/understand" className="text-link">
              Start from the Constitution
            </a>
          </p>
        </section>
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
          <p className="mt-4 flex flex-wrap gap-x-6">
            <a href="#/understand" className="text-link">
              Start from the Constitution
            </a>
            <a href="#/constitution" className="text-link">
              Browse every Article
            </a>
          </p>
        </section>
      )}
    </div>
  );
}
