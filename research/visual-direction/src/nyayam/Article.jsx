// The Article Explorer: one Constitution Article, understood in layers of depth. The page reads in the order a person
// needs it (NYAYAM_EXPERIENCE_AUDIT §N): the Article → its exact words (first; on a phone within the first screen) →
// the questions it answers → a plain reading → deeper views. A deeper view is offered only when this Article has
// something for it, and is named by the question it answers. The law's words stay in the centre of every view.
// Works for every Article: with a teaching record (19, 21, 14, 32) it explains; without one it shows the exact text and
// what can be derived from it, and says once what it lacks.
import { memo, startTransition, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { hashQuery } from '../lab/router.js';
import { useReducedMotion } from '../lab/motion.js';
import { EDITION, SOURCE, getArticle, headingOf, lineRolesOf, loadTexts, mentionedBy, mentions, neighbours, partOf, recordOf, textIfLoaded } from './data/law.js';
import Desk, { Note, Quote } from './Desk.jsx';
import { Anatomy, AutoRelations, AutoStructure, CasesGap, GroundsGrid, Locator, Practice, Relations, TimeRail } from './Lenses.jsx';
import { ArticleLink, Draft, RelationLink, Trail, familyOf } from './ui.jsx';

// The ways of reading. The keys stay stable (they are in addresses: ?lens=structure); each view's title is the
// question it answers, worded for the Article in front of the reader.
export const LENSES = ['read', 'meaning', 'structure', 'connections', 'time', 'practice'];

/** The views this Article actually has something for, in reading order. */
export function viewsOf(article, rec) {
  const v = [{ k: 'read', title: 'The exact words', sub: 'The 1 May 2024 edition, with defined words, cross-references and amendment marks pointed out beside them.' }];
  if (rec) {
    if (rec.clauses.some((c) => c.gloss)) v.push({ k: 'meaning', title: 'In plain words, clause by clause', sub: 'Nyayam’s plain reading beside each clause — a draft, not reviewed. Where they differ, the law’s words count.' });
    if (rec.structure) v.push({ k: 'structure', title: `${rec.structure.title}?`, sub: 'Which words give a right, which limit it, and on what grounds. Choose a mark to see its exact words in the text.' });
    else if (rec.anatomy) v.push({ k: 'structure', title: rec.anatomy.title, sub: 'The parts of the sentence: who is bound, who is protected, what is guaranteed. Choose a part to see it in the text.' });
    if (rec.relations?.length) v.push({ k: 'connections', title: `What else in the Constitution acts on Article ${article.n}?`, sub: 'Other Articles that define, protect, enforce, limit or switch it off — each in its own words.' });
    if (rec.history.steps.some((x) => x.changes.length)) v.push({ k: 'time', title: 'How did its words change?', sub: 'The text at each amendment, from the edition’s own footnotes. What the sources do not give is shown as a gap.' });
    if (rec.practice?.length) v.push({ k: 'practice', title: 'What could it look like in a life?', sub: 'Illustrative situations against the words they engage: what the text settles, what it leaves open, who decides. They are not decided cases.' });
  } else if (mentions(article).length || mentionedBy(article).length) {
    v.push({ k: 'connections', title: 'What it mentions, and what mentions it', sub: 'Only mentions of another Article by its number. What each one does to this Article is not yet set out.' });
  }
  return v;
}

/** The Article as clauses: from its teaching record, or from the edition's printed lines (once loaded). */
function clausesOf(a, rec, text) {
  if (rec) return rec.clauses;
  if (text == null) return [];
  return lineRolesOf(text).map((l, i) => {
    const m = l.line.match(/^\[?\((\d+[A-Z]?|[a-z]{1,4})\)/);
    return { id: `l${i}`, label: i === 0 ? '' : m ? `(${m[1]})` : '', role: i === 0 ? 'heading-auto' : l.role, p: [l.line], auto: true };
  });
}

const ROLE_WORD = { lead: 'Gives', freedom: 'Right', omitted: 'Omitted', limit: 'Limit', 'limit-item': 'Limit', rule: 'Rule', right: 'Right', power: 'Power', extension: 'Power', guarantee: 'Guarantee', clause: 'Clause', 'sub-clause': 'Sub-clause', proviso: 'Proviso', explanation: 'Explanation' };

export default function ArticlePage({ n }) {
  const article = getArticle(n);
  const rec = article ? recordOf(article) : null;
  const reduced = useReducedMotion();
  const uid = useId();
  const params = useMemo(() => hashQuery(), []);
  const q0 = rec?.questions?.find((x) => x.id === params.get('q')) ?? null;
  // A question marks its words in the text as it is; the view that explains it further is offered, not imposed, so
  // the law stays the first thing under the answer.
  const [lens, setLensState] = useState(() => (LENSES.includes(params.get('lens')) ? params.get('lens') : 'read'));
  const [question, setQuestion] = useState(q0?.id ?? null);
  const [arrived, setArrived] = useState(Boolean(q0)); // came with a question: its answer leads the page
  // Clauses named in the address (?at=1a,2: Find's match names them) take precedence over the question's own.
  const [focus, setFocus] = useState(() => ({ clauses: params.get('at')?.split(',').filter(Boolean) ?? q0?.clauses ?? [], words: [], key: null }));
  const steps = rec?.history.steps ?? [];
  const [step, setStep] = useState(Math.max(0, steps.length - 1));
  const [situation, setSituation] = useState(rec?.practice?.[0]?.id ?? null);
  const lawRef = useRef(null);

  // Without a teaching record, the text comes from the full edition, loaded on demand.
  const [text, setText] = useState(() => (article && !rec ? textIfLoaded(article.n) : null));
  useEffect(() => {
    if (!article || rec || text != null) return undefined;
    let live = true;
    loadTexts().then((m) => live && setText(m.get(article.n) ?? ''));
    return () => {
      live = false;
    };
  }, [article, rec, text]);
  const clauses = useMemo(() => (article ? clausesOf(article, rec, text) : []), [article, rec, text]);
  const clauseById = useMemo(() => Object.fromEntries(clauses.map((c) => [c.id, c])), [clauses]);
  const views = useMemo(() => (article ? viewsOf(article, rec) : []), [article, rec]);
  // An address can name a view this Article does not have (?lens=time on Article 21): the exact words are shown.
  const view = views.find((v) => v.k === lens) ?? views[0];

  // The address keeps the view shown and the question, so a link opens exactly this view.
  useEffect(() => {
    if (!article || !view) return;
    const p = new URLSearchParams();
    if (view.k !== 'read') p.set('lens', view.k);
    if (question) p.set('q', question);
    const s = p.toString();
    window.history.replaceState(null, '', `#/constitution/${article.n}${s ? `?${s}` : ''}`);
    // For the comprehension study's log (src/study): which view and question a participant read.
    window.dispatchEvent(new CustomEvent('nyayam:view', { detail: { n: article.n, view: view.k, question } }));
  }, [article, view, question]);
  useEffect(() => {
    if (article) document.title = `Article ${article.n}, ${headingOf(article)} — Nyayam (concept)`;
  }, [article]);

  // A view's figure (the grid, the relations, the rail) arrives one frame after its words: two smaller layouts instead
  // of one long one, which was the page's worst frame at 6x CPU (measured: the figure is most of that layout).
  const [figureView, setFigureView] = useState(() => view?.k);
  useEffect(() => {
    if (!view || figureView === view.k) return undefined;
    const id = requestAnimationFrame(() => startTransition(() => setFigureView(view.k)));
    return () => cancelAnimationFrame(id);
  }, [view, figureView]);

  // A new view re-builds every clause row. As a transition, React builds it in short slices instead of one long task
  // (the slowest interaction measured on this page, NYAYAM_EXPERIENCE_AUDIT §A).
  const setLens = useCallback((v) => {
    startTransition(() => {
      setLensState(v);
      setFocus({ clauses: [], words: [], key: null });
    });
  }, []);
  const ask = useCallback(
    (q) => {
      startTransition(() => {
        setQuestion(q.id);
        setFocus({ clauses: q.clauses, words: [], key: null });
      });
    },
    [],
  );
  /** Choose a deeper view: the page goes back up to the words, now read that way. */
  const choose = useCallback(
    (k) => {
      setArrived(false);
      setQuestion(null);
      setLens(k);
      requestAnimationFrame(() => {
        lawRef.current?.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
        lawRef.current?.focus({ preventScroll: true });
      });
    },
    [setLens, reduced],
  );
  const jump = (id) => {
    const el = document.getElementById(id);
    el?.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
    el?.focus({ preventScroll: true });
  };
  /** A mark chosen in a figure lights its words in the text; if those words are off screen, bring them into view. */
  const focusFromFigure = (f) => {
    setFocus(f);
    requestAnimationFrame(() => {
      const el = f.clauses?.[0] && document.getElementById(`clause-${f.clauses[0]}`);
      const r = el?.getBoundingClientRect();
      if (r && (r.top < 0 || r.top > window.innerHeight - 80)) el.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
    });
  };
  // In practice, the chosen situation lights the clauses it engages.
  useEffect(() => {
    if (view?.k !== 'practice' || !rec?.practice?.length || question) return;
    const cur = rec.practice.find((p) => p.id === situation) ?? rec.practice[0];
    setFocus({ clauses: cur.clauses, words: [], key: null });
  }, [view, situation, rec, question]);

  if (!article) {
    return (
      <div className="page">
        <Trail />
        <h1 className="display mt-6 text-hero">There is no Article {n}</h1>
        <p className="mt-3 text-lg">The Constitution as printed in the 1 May 2024 edition has no Article with that number.</p>
        <p className="mt-6">
          <a href="#/constitution" className="text-link">
            See every Article
          </a>
        </p>
      </div>
    );
  }

  const shown = view.k;
  const figure = figureView === shown ? shown : null;
  const termsSeen = new Set();
  const firstTermClause = {};
  for (const c of clauses) for (const t of rec?.terms ?? []) if (!termsSeen.has(t.words) && c.p.some((x) => JSON.stringify(x).includes(t.words))) termsSeen.add(t.words) && (firstTermClause[t.words] = c.id);

  // ---------- what each clause row shows, per view ----------
  const marksFor = (c) => {
    const m = focus.words.filter((w) => w.clause === c.id).map((w) => ({ words: w.words, kind: 'focus' }));
    if (shown === 'read' && rec) {
      for (const t of rec.terms) m.push({ words: t.words, kind: 'term' });
      for (const r of rec.internal) if (r.from === c.id) m.push({ words: r.words, kind: 'ref' });
    }
    if (shown === 'structure' && rec?.anatomy) for (const p of rec.anatomy.parts) if (p.clause === c.id) m.push({ words: p.words, kind: 'part' });
    return m;
  };

  const gutterFor = (c) => {
    if (c.role === 'heading' || c.role === 'heading-auto') return null;
    const label = c.label ? <span className="g-label tabular">{c.label}</span> : null;
    if (shown === 'structure') {
      const word = ROLE_WORD[c.role];
      const lim = c.limits ? ` ${c.limits.map((id) => clauseById[id]?.label).join(' ')}` : '';
      return (
        <>
          {label}
          {word && (
            <span className={`g-role role-word-${c.role}`}>
              {word}
              {c.role === 'limit' ? ` on${lim}` : ''}
            </span>
          )}
        </>
      );
    }
    if (shown === 'time' && rec) {
      const years = steps.filter((s) => s.changes.some((ch) => ch.clause === c.id || ch.also?.includes(c.id))).map((s) => s.label);
      return (
        <>
          {label}
          {years.length > 0 && <span className="g-role">Changed {years.join(', ')}</span>}
        </>
      );
    }
    if (shown === 'connections' && rec) {
      const here = rec.relations.filter((r) => r.clause === c.id);
      return (
        <>
          {label}
          {here.map((r) => (
            <span key={r.n} className="g-arrival" style={{ '--rel': familyOf(r.type).color }}>
              ← Article {r.n}
            </span>
          ))}
        </>
      );
    }
    return label;
  };

  const marginFor = (c) => {
    if (c.role === 'heading' || c.role === 'heading-auto' || !rec) return null;
    if (shown === 'read') {
      const notes = [];
      for (const t of rec.terms) {
        if (firstTermClause[t.words] !== c.id) continue;
        notes.push(
          <div key={t.words} className="aid">
            <p className="aid-title">
              “{t.words}” is defined in <ArticleLink article={getArticle(t.n)}>{t.locator}</ArticleLink> <span className="text-ink-2">({t.scope})</span>
            </p>
            <Quote locator={t.locator}>{t.quote}</Quote>
          </div>,
        );
      }
      for (const r of rec.internal.filter((x) => x.from === c.id)) {
        const to = clauseById[r.to];
        notes.push(
          <p key={r.words} className="aid aid-title">
            “{r.words}” points to{' '}
            <button type="button" className="text-link" onClick={() => setFocus({ clauses: [r.to, c.id], words: [], key: null })}>
              {to.name ? `${to.label} ${to.name.toLowerCase()}` : `clause ${to.label}`}
            </button>
          </p>,
        );
      }
      const amended = steps.filter((s) => s.changes.some((ch) => ch.clause === c.id || ch.also?.includes(c.id)));
      if (amended.length)
        notes.push(
          <p key="amended" className="aid aid-title">
            Square brackets: words changed by an amendment ({amended.map((s) => s.label).join(', ')}).{' '}
            <button type="button" className="text-link" onClick={() => choose('time')}>
              See them change
            </button>
          </p>,
        );
      return notes.length ? <div className="space-y-3">{notes}</div> : null;
    }
    if (shown === 'meaning') return c.gloss ? <Note>{c.gloss}</Note> : null;
    if (shown === 'structure') {
      if (rec.structure && c.role === 'freedom') {
        const by = rec.structure.cells.filter((x) => x.col === c.id);
        const lim = [...new Set(by.map((x) => clauseById[x.clause].label))];
        return (
          <Note>
            May be limited by clause {lim.join(', ')}, on {by.length} ground{by.length === 1 ? '' : 's'}.
          </Note>
        );
      }
      if (rec.structure && c.role === 'limit') {
        const by = rec.structure.cells.filter((x) => x.clause === c.id);
        return by.length ? (
          <Note>
            Limits {c.limits.map((id) => `${clauseById[id].label} ${clauseById[id].name.toLowerCase()}`).join(' and ')}: {by.length} ground{by.length === 1 ? '' : 's'}.
          </Note>
        ) : null;
      }
      if (c.role === 'omitted') return <Note>No longer a freedom: omitted with effect from 20 June 1979.</Note>;
      return null;
    }
    if (shown === 'connections') {
      // Which Articles act on this clause. Their own words are quoted once, in the figure above, not again here.
      const here = rec.relations.filter((r) => r.clause === c.id);
      return here.length ? (
        <ul className="space-y-1">
          {here.map((r) => (
            <li key={r.n}>
              <RelationLink to={getArticle(r.n)} type={r.type} />
            </li>
          ))}
        </ul>
      ) : null;
    }
    if (shown === 'time') {
      const ch = steps[step]?.changes.filter((x) => x.clause === c.id || x.also?.includes(c.id)) ?? [];
      return ch.length ? (
        <div className="space-y-2">
          {ch.map((x) => (
            <p key={x.mark} className="aid">
              <span className="law">{x.footnote}</span>
              <span className="block text-[0.8125rem] text-ink-2">Footnote {x.mark}, printed page {x.page}</span>
              {x.earlier === null && <span className="block text-[0.8125rem] text-ink-2">The words it replaced are not quoted.</span>}
            </p>
          ))}
        </div>
      ) : step === steps.length - 1 ? (
        (() => {
          const by = steps.filter((s) => s.changes.some((x) => x.clause === c.id || x.also?.includes(c.id)));
          return by.length ? <p className="aid text-[0.875rem] text-ink-2">Underlined: changed in {by.map((s) => s.label).join(' and ')}.</p> : null;
        })()
      ) : null;
    }
    return null;
  };

  const activeQ = rec?.questions?.find((x) => x.id === question) ?? null;
  const qIndex = activeQ ? rec.questions.indexOf(activeQ) : -1;
  const deeper = views.filter((v) => v.k !== 'read');
  const noHistory = rec && !views.some((v) => v.k === 'time') ? rec.history.none : null;
  // The deeper view that explains this answer further, when the Article has it and it is not already shown.
  const seeAs = activeQ && activeQ.lens !== shown ? views.find((v) => v.k === activeQ.lens && v.k !== 'read') ?? null : null;
  const pick = (x) => {
    setArrived(false);
    ask(x);
  };

  const close = () => {
    setArrived(false);
    setQuestion(null);
    setFocus({ clauses: [], words: [], key: null });
  };
  const answer = activeQ && (
    <>
      {arrived ? (
        // Arriving with a question: its close sits beside it, so the law below starts within a phone's first screen.
        <div className="answer-top">
          <p className="answer-q">{activeQ.q}</p>
          <button type="button" className="answer-close" aria-label="Close the question" onClick={close}>
            Close
          </button>
        </div>
      ) : (
        <p className="answer-q">{activeQ.q}</p>
      )}
      <p className="answer-a">{activeQ.answer}</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Draft />
        <span className="text-[0.8125rem] text-ink-2">The words it rests on are marked in the text{arrived ? ' below' : ' above'}.</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn-next" onClick={() => document.getElementById(`clause-${activeQ.clauses[0]}`)?.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' })}>
          Show me the words
        </button>
        {seeAs && (
          <button type="button" className="btn-quiet" onClick={() => choose(seeAs.k)}>
            Go deeper: {seeAs.title}
          </button>
        )}
        {!arrived && qIndex > 0 && (
          <button type="button" className="btn-quiet" onClick={() => pick(rec.questions[qIndex - 1])}>
            Previous question
          </button>
        )}
        {!arrived && qIndex < rec.questions.length - 1 && (
          <button type="button" className="btn-quiet" onClick={() => pick(rec.questions[qIndex + 1])}>
            Next question: {rec.questions[qIndex + 1].q}
          </button>
        )}
        {!arrived && (
          <button type="button" className="btn-quiet" onClick={close}>
            Close the question
          </button>
        )}
      </div>
    </>
  );

  return (
    <article aria-labelledby="article-title" className="page art">
      <Trail article={article} />

      <header className="art-head">
        <h1 id="article-title" className="display-tight article-number">
          Article {article.n}
        </h1>
        <p className="law article-heading">{headingOf(article)}</p>
        {rec ? (
          <nav aria-label="On this page" className="art-jump">
            {rec.questions?.length > 0 && (
              <button type="button" className="jump-link" onClick={() => jump(`${uid}-qs-h`)}>
                {rec.questions.length} questions it answers
              </button>
            )}
            <button type="button" className="jump-link" onClick={() => jump(`${uid}-plain-h`)}>
              In plain words
            </button>
            {deeper.length > 0 && (
              <button type="button" className="jump-link" onClick={() => jump(`${uid}-deeper-h`)}>
                Go deeper
              </button>
            )}
          </nav>
        ) : (
          <p className="article-meaning-missing">Not yet explained in this prototype. The exact text, its place in the Constitution and the Articles it mentions are below.</p>
        )}
      </header>

      {arrived && activeQ && (
        <section aria-label="The question you came with" className="answer answer-lead" aria-live="polite">
          {answer}
        </section>
      )}

      <section ref={lawRef} tabIndex={-1} aria-labelledby={`${uid}-law-h`} className="art-law">
        <h2 id={`${uid}-law-h`} className="sr-only">
          The text of Article {article.n}
          {shown !== 'read' ? `, read as: ${view.title}` : ''}
        </h2>
        {shown === 'read' ? (
          <p className="law-kicker">The law’s own words, as printed in the 1 May 2024 edition</p>
        ) : (
          <>
            <div className="viewbar">
              <p className="viewbar-title">
                <span className="viewbar-kicker">Reading it as</span> {view.title}
              </p>
              <button type="button" className="btn-quiet" onClick={() => choose('read')}>
                Back to the exact words
              </button>
            </div>
            <p className="lens-intro">{view.sub}</p>
          </>
        )}

        {figure === 'structure' && (rec?.structure ? <GroundsGrid rec={rec} clauseById={clauseById} onFocus={focusFromFigure} focusKey={focus.key} /> : rec?.anatomy ? <Anatomy rec={rec} onFocus={focusFromFigure} focusKey={focus.key} /> : <AutoStructure clauses={clauses} />)}
        {figure === 'connections' && (rec ? <Relations article={article} rec={rec} /> : <AutoRelations article={article} />)}
        {figure === 'time' && <TimeRail rec={rec} step={step} setStep={setStep} name={`${uid}-step`} />}
        {figure === 'practice' && (
          <Practice
            rec={rec}
            active={situation}
            setActive={(v) => {
              setQuestion(null);
              setSituation(v);
            }}
            clauseById={clauseById}
            name={`${uid}-sit`}
          />
        )}

        <div className="desk-head" aria-hidden="true">
          <span>{shown === 'structure' ? 'Role' : shown === 'time' ? 'Changed' : shown === 'connections' ? 'Acts on it' : 'Clause'}</span>
          <span>The law’s own words</span>
          <span>{shown === 'read' ? 'Reading aids' : shown === 'time' ? 'The edition’s footnotes' : shown === 'connections' ? 'From other Articles' : 'Nyayam’s explanation'}</span>
        </div>
        {clauses.length ? <Desk clauses={clauses} rec={rec} lens={shown} focus={focus} marksFor={marksFor} gutterFor={gutterFor} marginFor={marginFor} step={step} /> : <p className="py-6 text-ink-2">Loading the text…</p>}
        {noHistory && shown === 'read' && <p className="law-note">{noHistory}</p>}
        {shown !== 'read' && (
          <p className="mt-6">
            <button type="button" className="btn-quiet" onClick={() => choose('read')}>
              Back to the exact words
            </button>
          </p>
        )}
      </section>

      {rec?.questions?.length > 0 && (
        <section aria-labelledby={`${uid}-qs-h`} className="art-section questions">
          <h2 id={`${uid}-qs-h`} tabIndex={-1} className="art-section-title">
            Questions this page answers
          </h2>
          <ol className="questions-list">
            {rec.questions.map((x) => (
              <li key={x.id}>
                <button type="button" className="question" aria-pressed={x.id === question} onClick={() => pick(x)}>
                  {x.q}
                </button>
              </li>
            ))}
          </ol>
          {activeQ && !arrived && (
            <div className="answer" aria-live="polite">
              {answer}
            </div>
          )}
        </section>
      )}

      {rec && (
        <section aria-labelledby={`${uid}-plain-h`} className="art-section">
          <h2 id={`${uid}-plain-h`} tabIndex={-1} className="art-section-title">
            In plain words
          </h2>
          <div className="article-meaning">
            <p>{rec.meaning}</p>
            <Draft />
          </div>
          {views.some((v) => v.k === 'meaning') && (
            <p className="mt-3">
              <button type="button" className="text-link min-h-11" onClick={() => choose('meaning')}>
                Read every clause in plain words
              </button>
            </p>
          )}
        </section>
      )}

      <section aria-labelledby={`${uid}-deeper-h`} className="art-section deeper">
        <h2 id={`${uid}-deeper-h`} tabIndex={-1} className="art-section-title">
          {deeper.length ? 'Go deeper' : 'What this page has'}
        </h2>
        {deeper.length > 0 && (
          <ul className="deeper-list">
            {deeper.map((v) => (
              <li key={v.k}>
                <button type="button" className="deeper-item" data-view={v.k} aria-pressed={shown === v.k} onClick={() => choose(v.k)}>
                  <span className="deeper-title">{v.title}</span>
                  <span className="deeper-sub">{v.sub}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <NotYet article={article} rec={rec} />
      </section>

      <Onward article={article} rec={rec} uid={uid} />
      <Sources article={article} rec={rec} />
    </article>
  );
}

/** What the page does not have yet, said once (never as an empty view). */
function NotYet({ article, rec }) {
  if (rec) return <CasesGap rec={rec} />;
  return (
    <div className="gap-box">
      <h3 className="font-semibold">Not on this page yet</h3>
      <ul className="mt-1 list-disc space-y-1 ps-5 text-pretty">
        <li>A plain reading: Article {article.n} has no reviewed or draft explanation in this prototype.</li>
        <li>Its history: the edition marks amended words with square brackets, as you can see in the text. Their footnotes have not yet been checked by hand for this Article, so no history is shown: a footnote can belong to a neighbouring Article.</li>
        <li>Important cases: Nyayam holds no reviewed case material yet.</li>
      </ul>
    </div>
  );
}

/** Where to go next and where it lives: the same for every view, so not re-rendered on a switch. */
const Onward = memo(function Onward({ article, rec, uid }) {
  const part = partOf(article);
  const { prev, next } = neighbours(article);
  return (
    <>
      <section aria-labelledby={`${uid}-next`} className="onward">
        <h2 id={`${uid}-next`} className="onward-title">
          Where to go next
        </h2>
        <ul className="onward-list">
          {(rec?.next ?? []).map((x) => {
            const to = getArticle(x.n);
            return (
              <li key={x.n}>
                <a href={`#/constitution/${to.n}`} className="onward-link">
                  <span className="onward-n">Article {to.n}</span>
                  <span className="onward-h">{headingOf(to)}</span>
                  <span className="onward-why">{x.why}</span>
                </a>
              </li>
            );
          })}
          {prev && (
            <li>
              <a href={`#/constitution/${prev.n}`} className="onward-link">
                <span className="onward-n">Before it: Article {prev.n}</span>
                <span className="onward-h">{headingOf(prev)}</span>
              </a>
            </li>
          )}
          {next && (
            <li>
              <a href={`#/constitution/${next.n}`} className="onward-link">
                <span className="onward-n">After it: Article {next.n}</span>
                <span className="onward-h">{headingOf(next)}</span>
              </a>
            </li>
          )}
        </ul>
      </section>

      <section aria-labelledby={`${uid}-where`} className="where">
        <h2 id={`${uid}-where`} className="onward-title">
          Where it lives
        </h2>
        <p className="mt-2 text-[0.9375rem] text-pretty">
          Part {part.id}, {part.title}
          {article.group ? `, in the group “${article.group}”` : ''}: entry {neighbours(article).k + 1} of {neighbours(article).count}. The bar shows the Constitution’s {26} Parts, each as wide as the number of Articles in it.
        </p>
        <div className="mt-3">
          <Locator article={article} />
        </div>
        <p className="mt-4">
          <a href={`#/constitution/${article.n}/atlas`} className="btn-next">
            Open the atlas at Article {article.n}
          </a>
          <span className="ms-3 text-[0.875rem] text-ink-2">The whole Constitution as a map, with what connects to this Article raised.</span>
        </p>
      </section>
    </>
  );
});

/** What this page has and lacks, said once, plainly. */
function Holds({ rec }) {
  const items = [
    ['The exact text', true],
    ['A plain reading (draft)', Boolean(rec)],
    ['Its structure', Boolean(rec?.structure || rec?.anatomy)],
    ['Typed connections', Boolean(rec)],
    ['History from the footnotes', Boolean(rec)],
    ['Illustrative situations', Boolean(rec?.practice?.length)],
    ['Important cases', false],
  ];
  return (
    <ul className="holds" aria-label="What this page has">
      {items.map(([label, yes]) => (
        <li key={label} data-yes={yes ? '' : undefined}>
          <span aria-hidden="true" className="holds-mark" />
          <span className="sr-only">{yes ? 'Has: ' : 'Not yet: '}</span>
          {label}
        </li>
      ))}
    </ul>
  );
}

const Sources = memo(function Sources({ article, rec }) {
  return (
    <section aria-labelledby="sources-h" className="sources">
      <h2 id="sources-h" className="font-semibold">
        Sources and status
      </h2>
      <dl className="sources-list">
        <div>
          <dt>The text</dt>
          <dd>
            {EDITION}: {SOURCE.title}, {SOURCE.publisher}. Retrieved {SOURCE.retrieved}; SHA-256 {SOURCE.sha256.slice(0, 12)}…. Research fixture, not yet a registered Nyayam source; checked structurally, not legally verified.
          </dd>
        </div>
        {rec && (
          <div>
            <dt>The history</dt>
            <dd>{rec.history.source}</dd>
          </div>
        )}
        <div>
          <dt>Nyayam’s words</dt>
          <dd>Every plain reading, relation type, structure note, question, answer and situation on this page is a draft that no legal reviewer has checked. It is not legal advice. Where it differs from the text, the text counts.</dd>
        </div>
        <div>
          <dt>What this page has</dt>
          <dd>
            <Holds rec={rec} />
          </dd>
        </div>
      </dl>
    </section>
  );
});
