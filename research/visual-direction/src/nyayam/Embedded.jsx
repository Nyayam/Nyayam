// The research worlds, re-homed as views of legal objects. Each embeds an existing concept:
//   Where it lives  — the Constitution in Relief, opened on an Article (or the whole Constitution), without its
//                     History lens (footnotes parsed automatically; retired from the product, NYAYAM_EXPERIENCE_AUDIT §G);
//   Over time       — Layers, for the E-Commerce Rules;
//   A situation     — what you can do first (Route), then by when (the Complaint Clock, without its retired
//                     whole-procedure overview), then how it fits together (the Situation Map).
// The worlds keep their own instruments; the product supplies the place, the trail and the way back.
import { Suspense, lazy, useEffect, useId, useState } from 'react';
import { CONCEPTS } from '../lab/concepts.js';
import { NODES } from '../data/situation.js';
import { getArticle, headingOf } from './data/law.js';
import { Trail } from './ui.jsx';

const load = (id) => lazy(CONCEPTS.find((c) => c.id === id).load);
const Relief = lazy(() => import('../concepts/relief/Relief.jsx'));
const Layers = load('layers');
const SituationMap = load('situation-map');
const Route = load('route');
const Clock = load('clock');

const Loading = () => <p className="page py-16 text-ink-2">Loading…</p>;

export function Atlas({ n }) {
  const article = n ? getArticle(n) : null;
  useEffect(() => {
    document.title = `${article ? `Where Article ${article.n} lives` : 'The atlas'} — Nyayam (concept)`;
  }, [article]);
  return (
    <div>
      <div className="page page-tight">
        <Trail article={article} tail={article ? 'Where it lives' : 'The atlas'} />
        <h1 className="display-tight mt-4 text-[clamp(2rem,4.4vw,3.25rem)] leading-none">{article ? `Where Article ${article.n} lives` : 'The Constitution as a map'}</h1>
        <p className="mt-2 max-w-3xl text-[1.0625rem] text-pretty">
          {article
            ? `Each Part is a territory; each Article is a block in reading order. Article ${article.n} is raised, with the Articles that mention it or that it mentions. The atlas shows location and links by number; the Article page explains.`
            : 'Each Part is a territory; each Article is a block in reading order. Choose an Article to raise what connects to it.'}
        </p>
        {article && (
          <p className="mt-3">
            <a href={`#/constitution/${article.n}`} className="text-link">
              Back to Article {article.n}: {headingOf(article)}
            </a>
          </p>
        )}
      </div>
      <Suspense fallback={<Loading />}>
        <Relief article={article?.n ?? null} history={false} />
      </Suspense>
    </div>
  );
}

export function Rules() {
  useEffect(() => {
    document.title = 'E-Commerce Rules over time — Nyayam (concept)';
  }, []);
  return (
    <div>
      <div className="page page-tight">
        <nav aria-label="Where this is in the law" className="text-[0.875rem] text-ink-2">
          <ol className="flex flex-wrap gap-x-1.5">
            <li>Consumer Protection Act, 2019</li>
            <li className="trail-step">The Consumer Protection (E-Commerce) Rules, 2020</li>
            <li className="trail-step">
              <span aria-current="page" className="font-semibold text-ink">
                Over time
              </span>
            </li>
          </ol>
        </nav>
        <h1 className="display-tight mt-4 text-[clamp(2rem,4.4vw,3.25rem)] leading-none">The E-Commerce Rules, over time</h1>
        <p className="mt-2 max-w-3xl text-[1.0625rem] text-pretty">What an online platform must do changes with the date: the Rules were corrected in 2020, amended in 2021, and rewritten across ten provisions from 1 January 2027. Move the date to see which version applies.</p>
      </div>
      <Suspense fallback={<Loading />}>
        <Layers />
      </Suspense>
    </div>
  );
}

// The citizen's questions in the order they come: what can I do, by when, and how does it all fit together.
const SITUATION_VIEWS = [
  ['route', 'Where to file, and whether you are in time', Route, 'Which Commission, where, and the two-year limit — from what you paid, where, and when.'],
  ['clock', 'What happens after you file', Clock, 'The deadlines that start once a complaint is filed, who must act, and what happens if they don’t.', { views: ['follow', 'plan'] }],
  ['connects', 'How it all fits together', SituationMap, 'Rights, steps, authorities, documents and time limits for this situation, and how they relate.'],
];

export function Situation() {
  const uid = useId();
  const [view, setView] = useState('route');
  const sit = NODES.find((x) => x.kind === 'situation');
  useEffect(() => {
    document.title = `${sit.label} — Nyayam (concept)`;
  }, [sit.label]);
  const [, , View, about, props] = SITUATION_VIEWS.find(([k]) => k === view);
  return (
    <div>
      <div className="page page-tight">
        <nav aria-label="Where this is" className="text-[0.875rem] text-ink-2">
          <ol className="flex flex-wrap gap-x-1.5">
            <li>
              <a href="#/understand" className="trail-link">
                Start from what happened
              </a>
            </li>
            <li className="trail-step">
              <span aria-current="page" className="font-semibold text-ink">
                {sit.label}
              </span>
            </li>
          </ol>
        </nav>
        <h1 className="display-tight mt-4 text-[clamp(2rem,4.4vw,3.25rem)] leading-none">A faulty product, and the seller refuses a refund</h1>
        <p className="mt-2 max-w-3xl text-[1.0625rem] text-pretty">{sit.detail} The law here is the Consumer Protection Act, 2019 and the rules made under it.</p>
        <fieldset className="lenses mt-5">
          <legend className="lenses-legend">See it as</legend>
          <div className="lenses-row">
            {SITUATION_VIEWS.map(([k, label]) => (
              <label key={k} className="lens" data-on={view === k ? '' : undefined}>
                <input type="radio" className="sr-only" name={`${uid}-view`} checked={view === k} onChange={() => setView(k)} />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="lens-intro">{about}</p>
        <p className="text-[0.9375rem]">
          If you bought it online, the platform’s own duties are in the{' '}
          <a href="#/rules/e-commerce" className="text-link">
            E-Commerce Rules
          </a>
          , which change over time.
        </p>
      </div>
      <Suspense fallback={<Loading />}>
        <View key={view} {...props} />
      </Suspense>
    </div>
  );
}
