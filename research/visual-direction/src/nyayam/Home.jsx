// The front door: a question first, then three ways in. The five validation situations are examples of one door,
// not the identity of the product. Concept — not approved.
import { useId, useState } from 'react';
import { ask, hrefFor } from './data/ask.js';
import { IN_FORCE, getArticle, headingOf } from './data/law.js';
import { EXPLAINED } from './data/articles.js';

const EXAMPLES = ['Is freedom of speech absolute?', 'What is Article 21?', 'Can my rights be suspended in an emergency?', 'I was told I need a licence to practise', 'The shop refused to refund a faulty product'];
// Where each example goes is fixed by the same look-up the field uses (checked in e2e/nyayam.spec.js).

/** The question field: used on the home page and, smaller, in the header. Enter goes to the best place for it. */
export function AskField({ size = 'large', initial = '', id: idProp }) {
  const auto = useId();
  const id = idProp ?? auto;
  const [q, setQ] = useState(initial);
  const go = (e) => {
    e.preventDefault();
    const r = ask(q);
    if (r.kind === 'place') window.location.hash = hrefFor(r.to).slice(1);
    else if (r.kind !== 'empty') window.location.hash = `/ask?q=${encodeURIComponent(q.trim())}`;
  };
  return (
    <form role="search" onSubmit={go} className={size === 'large' ? 'ask-large' : 'ask-small'}>
      <label htmlFor={id} className={size === 'large' ? 'ask-label' : 'sr-only'}>
        What would you like to understand?
      </label>
      <div className="ask-row">
        <input id={id} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={size === 'large' ? 'Ask, or name an Article' : 'Ask, or find an Article'} autoComplete="off" className="ask-input" />
        <button type="submit" className="ask-go">
          {size === 'large' ? 'Find it' : 'Find'}
        </button>
      </div>
    </form>
  );
}

export default function Home() {
  return (
    <div className="page home">
      <section aria-labelledby="home-title" className="home-hero">
        <h1 id="home-title" className="display-tight home-title">
          You can understand the law here.
        </h1>
        <p className="home-lede">
          Start with a question, an Article, or something that happened. Nyayam shows you the exact words of the law, what they mean, how they are built, and what they connect to.
        </p>
        <AskField id="home-ask" />
        <div className="home-examples">
          <p className="text-[0.875rem] text-ink-2">For example</p>
          <ul>
            {EXAMPLES.map((e) => {
              const r = ask(e);
              const href = r.kind === 'place' ? hrefFor(r.to) : `#/ask?q=${encodeURIComponent(e)}`;
              return (
                <li key={e}>
                  <a href={href} className="example-link">
                    {e}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section aria-labelledby="doors-title" className="doors">
        <h2 id="doors-title" className="sr-only">
          Three ways in
        </h2>
        <div className="door">
          <h3 className="door-title">Understand</h3>
          <p className="door-lede">A right, a limit, a word: the text, read slowly, with help beside it.</p>
          <ul className="door-list">
            {EXPLAINED.map((n) => {
              const a = getArticle(n);
              return (
                <li key={n}>
                  <a href={`#/constitution/${n}`} className="door-link">
                    <span className="door-link-n">Article {n}</span> {headingOf(a)}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="door">
          <h3 className="door-title">Explore</h3>
          <p className="door-lede">The Constitution, Part by Part, and the rules that change over time.</p>
          <ul className="door-list">
            <li>
              <a href="#/constitution" className="door-link">
                <span className="door-link-n">The Constitution</span> all {IN_FORCE} Articles in force, by Part
              </a>
            </li>
            <li>
              <a href="#/constitution?part=III" className="door-link">
                <span className="door-link-n">Part III</span> Fundamental Rights
              </a>
            </li>
            <li>
              <a href="#/constitution/atlas" className="door-link">
                <span className="door-link-n">The atlas</span> the whole Constitution as a map
              </a>
            </li>
            <li>
              <a href="#/rules/e-commerce" className="door-link">
                <span className="door-link-n">E-Commerce Rules</span> which version applies on a date
              </a>
            </li>
          </ul>
        </div>
        <div className="door">
          <h3 className="door-title">Start from what happened</h3>
          <p className="door-lede">Describe it in your own words; see which law it touches, what to do, and by when.</p>
          <ul className="door-list">
            <li>
              <a href="#/situations/defective-product" className="door-link">
                <span className="door-link-n">A faulty product</span> the seller refuses a refund
              </a>
            </li>
          </ul>
          <p className="mt-3 text-[0.875rem] text-ink-2 text-pretty">One of the five situations the production work is validating is in this research prototype. The others are not here yet.</p>
        </div>
      </section>
    </div>
  );
}
