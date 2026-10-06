// The Article Explorer: one Constitution Article, taught. The exact words stay in the centre on every view; six ways
// of reading add one kind of understanding around them. Works for every Article: with a teaching record (19, 21, 14,
// 32) it explains; without one it shows the exact text and what can be derived from it, and says what it lacks.
import { memo, useCallback, useEffect, useId, useMemo, useState } from 'react';
import { hashQuery } from '../lab/router.js';
import { useReducedMotion } from '../lab/motion.js';
import { EDITION, SOURCE, getArticle, headingOf, lineRolesOf, loadTexts, neighbours, partOf, recordOf, textIfLoaded } from './data/law.js';
import Desk, { Note, Quote } from './Desk.jsx';
import { Anatomy, AutoRelations, AutoStructure, CasesGap, GroundsGrid, Locator, Practice, Relations, TimeRail } from './Lenses.jsx';
import { ArticleLink, Draft, RelationLink, Trail, familyOf } from './ui.jsx';

export const LENSES = [
  ['read', 'Read'],
  ['meaning', 'Meaning'],
  ['structure', 'Structure'],
  ['connections', 'Connections'],
  ['time', 'Over time'],
  ['practice', 'In practice'],
];
const INTRO = {
  read: 'The exact words of the 1 May 2024 edition. The margin points to defined words, cross-references and amendment marks.',
  meaning: 'Nyayam’s plain reading beside each clause — a draft, not reviewed. Where they differ, the law’s words count.',
  structure: 'How the Article is built: which words give a right, which limit it, and on what grounds.',
  connections: 'Other Articles that define, protect, enforce, limit or switch off this one — each in its own words.',
  time: 'How the text came to read this way, from the edition’s own footnotes. What the sources do not give is shown as a gap.',
  practice: 'Illustrative situations against the words they engage: what the text settles, what it leaves open, who decides.',
};
const NEXT_LENS = Object.fromEntries(LENSES.map(([k], i) => [k, LENSES[i + 1] ?? null]));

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
  const [lens, setLensState] = useState(() => (LENSES.some(([k]) => k === params.get('lens')) ? params.get('lens') : q0?.lens ?? 'read'));
  const [question, setQuestion] = useState(q0?.id ?? null);
  const [focus, setFocus] = useState(() => ({ clauses: q0?.clauses ?? params.get('at')?.split(',').filter(Boolean) ?? [], words: [], key: null }));
  const steps = rec?.history.steps ?? [];
  const [step, setStep] = useState(Math.max(0, steps.length - 1));
  const [situation, setSituation] = useState(rec?.practice?.[0]?.id ?? null);
  const [showQs, setShowQs] = useState(Boolean(q0));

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

  // The address keeps the way of reading and the question, so a link opens exactly this view.
  useEffect(() => {
    if (!article) return;
    const p = new URLSearchParams();
    if (lens !== 'read') p.set('lens', lens);
    if (question) p.set('q', question);
    const s = p.toString();
    window.history.replaceState(null, '', `#/constitution/${article.n}${s ? `?${s}` : ''}`);
  }, [article, lens, question]);
  useEffect(() => {
    if (article) document.title = `Article ${article.n}, ${headingOf(article)} — Nyayam (concept)`;
  }, [article]);

  const setLens = useCallback((v) => {
    setLensState(v);
    setFocus({ clauses: [], words: [], key: null });
  }, []);
  const ask = useCallback(
    (q) => {
      setShowQs(true);
      setQuestion(q.id);
      setLensState(q.lens);
      setFocus({ clauses: q.clauses, words: [], key: null });
      if (q.lens === 'practice' && rec?.practice?.length) setSituation((s) => s ?? rec.practice[0].id);
    },
    [rec],
  );
  // In practice, the chosen situation lights the clauses it engages.
  useEffect(() => {
    if (lens !== 'practice' || !rec?.practice?.length || question) return;
    const cur = rec.practice.find((p) => p.id === situation) ?? rec.practice[0];
    setFocus({ clauses: cur.clauses, words: [], key: null });
  }, [lens, situation, rec, question]);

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

  const termsSeen = new Set();
  const firstTermClause = {};
  for (const c of clauses) for (const t of rec?.terms ?? []) if (!termsSeen.has(t.words) && c.p.some((x) => JSON.stringify(x).includes(t.words))) termsSeen.add(t.words) && (firstTermClause[t.words] = c.id);

  // ---------- what each clause row shows, per way of reading ----------
  const marksFor = (c) => {
    const m = focus.words.filter((w) => w.clause === c.id).map((w) => ({ words: w.words, kind: 'focus' }));
    if (lens === 'read' && rec) {
      for (const t of rec.terms) m.push({ words: t.words, kind: 'term' });
      for (const r of rec.internal) if (r.from === c.id) m.push({ words: r.words, kind: 'ref' });
    }
    if (lens === 'structure' && rec?.anatomy) for (const p of rec.anatomy.parts) if (p.clause === c.id) m.push({ words: p.words, kind: 'part' });
    return m;
  };

  const gutterFor = (c) => {
    if (c.role === 'heading' || c.role === 'heading-auto') return null;
    const label = c.label ? <span className="g-label tabular">{c.label}</span> : null;
    if (lens === 'structure') {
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
    if (lens === 'time' && rec) {
      const years = steps.filter((s) => s.changes.some((ch) => ch.clause === c.id || ch.also?.includes(c.id))).map((s) => s.label);
      return (
        <>
          {label}
          {years.length > 0 && <span className="g-role">Changed {years.join(', ')}</span>}
        </>
      );
    }
    if (lens === 'connections' && rec) {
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
    if (c.role === 'heading' || c.role === 'heading-auto') return null;
    if (!rec) {
      if (lens === 'meaning' && c === clauses[1]) return <p className="note-missing">Not yet explained. This Article has no reviewed or draft explanation in this prototype, so none is shown.</p>;
      return null;
    }
    if (lens === 'read') {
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
            <button type="button" className="text-link" onClick={() => setLens('time')}>
              See them over time
            </button>
          </p>,
        );
      return notes.length ? <div className="space-y-3">{notes}</div> : null;
    }
    if (lens === 'meaning') return c.gloss ? <Note>{c.gloss}</Note> : null;
    if (lens === 'structure') {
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
    if (lens === 'connections') {
      const here = rec.relations.filter((r) => r.clause === c.id);
      return here.length ? (
        <div className="space-y-3">
          {here.map((r) => (
            <div key={r.n}>
              <RelationLink to={getArticle(r.n)} type={r.type} />
              <Quote locator={r.locator} family={r.type}>
                {r.quote}
              </Quote>
            </div>
          ))}
        </div>
      ) : null;
    }
    if (lens === 'time') {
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
  const lensName = LENSES.find(([k]) => k === lens)[1];

  return (
    <article aria-labelledby="article-title" className="page">
      <Trail article={article} />

      <header className="article-head">
        <div>
          <h1 id="article-title" className="display-tight article-number">
            Article {article.n}
          </h1>
          <p className="law article-heading">{headingOf(article)}</p>
        </div>
        <div>
          {rec ? (
            <div className="article-meaning">
              <p>{rec.meaning}</p>
              <Draft />
            </div>
          ) : (
            <p className="article-meaning-missing">Not yet explained in this prototype. The exact text, its place in the Constitution and the Articles it mentions are below.</p>
          )}
          <div className="max-sm:hidden">
            <Holds rec={rec} />
          </div>
        </div>
      </header>

      <section aria-labelledby={`${uid}-ways`} className="ways">
        <h2 id={`${uid}-ways`} className="sr-only">
          Ways of reading Article {article.n}
        </h2>
        <div className="ways-bar">
          <fieldset className="lenses">
            <legend className="lenses-legend">Read it as</legend>
            <div className="lenses-row">
              {LENSES.map(([k, label]) => (
                <label key={k} className="lens" data-on={lens === k ? '' : undefined}>
                  <input type="radio" className="sr-only" name={`${uid}-lens`} checked={lens === k} onChange={() => { setQuestion(null); setLens(k); }} />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          {rec?.questions?.length > 0 && (
            <button type="button" className="questions-toggle" aria-expanded={showQs} aria-controls={`${uid}-qs`} onClick={() => setShowQs((v) => !v)}>
              Questions this page answers
            </button>
          )}
        </div>
        {rec?.questions?.length > 0 && (
        <section id={`${uid}-qs`} aria-label="Questions this page answers" className="questions" hidden={!showQs}>
          <ol className="questions-list">
            {rec.questions.map((x) => (
              <li key={x.id}>
                <button type="button" className="question" aria-pressed={x.id === question} onClick={() => ask(x)}>
                  {x.q}
                </button>
              </li>
            ))}
          </ol>
          {activeQ && (
            <div className="answer" aria-live="polite">
              <p className="answer-q">{activeQ.q}</p>
              <p className="answer-a">{activeQ.answer}</p>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                <Draft />
                <span className="text-[0.8125rem] text-ink-2">Shown: {lensName}, with the words it rests on marked.</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className="btn-next" onClick={() => document.getElementById(`clause-${activeQ.clauses[0]}`)?.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' })}>
                  Show me the words
                </button>
                {qIndex > 0 && (
                  <button type="button" className="btn-quiet" onClick={() => ask(rec.questions[qIndex - 1])}>
                    Previous question
                  </button>
                )}
                {qIndex < rec.questions.length - 1 && (
                  <button type="button" className="btn-quiet" onClick={() => ask(rec.questions[qIndex + 1])}>
                    Next question: {rec.questions[qIndex + 1].q}
                  </button>
                )}
                <button type="button" className="btn-quiet" onClick={() => { setQuestion(null); setFocus({ clauses: [], words: [], key: null }); }}>
                  Close the question
                </button>
              </div>
            </div>
          )}
        </section>
      )}

        <p className="lens-intro">{INTRO[lens]}</p>

        {lens === 'structure' && (rec?.structure ? <GroundsGrid rec={rec} clauseById={clauseById} onFocus={setFocus} focusKey={focus.key} /> : rec?.anatomy ? <Anatomy rec={rec} onFocus={setFocus} focusKey={focus.key} /> : <AutoStructure clauses={clauses} />)}
        {lens === 'connections' && (rec ? <Relations article={article} rec={rec} /> : <AutoRelations article={article} />)}
        {lens === 'time' && (rec ? <TimeRail rec={rec} step={step} setStep={setStep} name={`${uid}-step`} /> : <p className="figure figure-caption">The edition marks amended words with square brackets, as you can see in the text. Their footnotes have not yet been checked by hand for this Article, so no history is shown: a footnote can belong to a neighbouring Article.</p>)}
        {lens === 'practice' && (rec?.practice?.length ? <Practice rec={rec} active={situation} setActive={(v) => { setQuestion(null); setSituation(v); }} clauseById={clauseById} name={`${uid}-sit`} /> : <p className="figure figure-caption">No illustrative situations have been written for this Article yet.</p>)}

        <div className="desk-head" aria-hidden="true">
          <span>{lens === 'structure' ? 'Role' : lens === 'time' ? 'Changed' : lens === 'connections' ? 'Acts on it' : 'Clause'}</span>
          <span>The law’s own words</span>
          <span>{lens === 'read' ? 'Reading aids' : lens === 'time' ? 'The edition’s footnotes' : lens === 'connections' ? 'From other Articles' : 'Nyayam’s explanation'}</span>
        </div>
        {clauses.length ? <Desk clauses={clauses} rec={rec} lens={lens} focus={focus} marksFor={marksFor} gutterFor={gutterFor} marginFor={marginFor} step={step} /> : <p className="py-6 text-ink-2">Loading the text…</p>}

        {lens === 'practice' && <CasesGap rec={rec} />}
        {NEXT_LENS[lens] && (
          <p className="mt-8">
            <button type="button" className="btn-next" onClick={() => { setQuestion(null); setLens(NEXT_LENS[lens][0]); document.getElementById(`${uid}-ways`)?.closest('section')?.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' }); }}>
              Next: {NEXT_LENS[lens][1]}
            </button>
          </p>
        )}
      </section>

      <Onward article={article} rec={rec} uid={uid} />
      <Sources article={article} rec={rec} />
    </article>
  );
}

/** Where to go next and where it lives: the same for every way of reading, so not re-rendered on a switch. */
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
          <dd>Every plain reading, relation type, structure note and situation on this page is a draft that no legal reviewer has checked. It is not legal advice. Where it differs from the text, the text counts.</dd>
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
