// The Constitution, as its own table of contents: Parts, their groups, every Article. Explained Articles are marked.
// The atlas is one link away for the same thing as a map.
import { useEffect, useMemo } from 'react';
import { hashQuery } from '../lab/router.js';
import { EDITION, IN_FORCE, PARTS, SOURCE, headingOf, recordOf } from './data/law.js';
import { Trail } from './ui.jsx';

export default function ConstitutionIndex() {
  const open = useMemo(() => hashQuery().get('part') ?? 'III', []);
  useEffect(() => {
    document.title = 'The Constitution — Nyayam (concept)';
    const el = document.getElementById(`part-${open}`);
    if (el && hashQuery().get('part')) el.scrollIntoView({ block: 'start' });
  }, [open]);
  return (
    <div className="page">
      <Trail />
      <header className="mt-5 max-w-3xl">
        <h1 className="display-tight text-hero">The Constitution of India</h1>
        <p className="mt-3 text-lg text-pretty">
          {PARTS.length} Parts and {IN_FORCE} Articles in force, as printed in {EDITION.replace('The Constitution of India, ', 'the edition ')}. Every Article has a page with its exact words; the ones marked <span className="explained-tag">explained</span> also have a plain reading, their structure, connections, history and situations, all as drafts.
        </p>
        <p className="mt-3">
          <a href="#/constitution/atlas" className="text-link">
            See it as a map instead
          </a>
        </p>
      </header>
      <ol className="parts">
        {PARTS.map((p) => {
          const live = p.articles.filter((a) => !a.omitted);
          const groups = [...new Set(p.articles.map((a) => a.group ?? ''))];
          return (
            <li key={p.id} id={`part-${p.id}`} className="part">
              <details open={p.id === open}>
                <summary className="part-summary">
                  <span className="part-id tabular">Part {p.id}</span>
                  <span className="part-title">{p.title}</span>
                  <span className="part-count">{p.omitted ? 'Omitted' : `${live.length} Article${live.length === 1 ? '' : 's'}`}</span>
                </summary>
                {groups.map((g) => (
                  <div key={g} className="part-group">
                    {g && <h2 className="part-group-title">{g}</h2>}
                    <ul className="part-articles">
                      {p.articles
                        .filter((a) => (a.group ?? '') === g)
                        .map((a) => (
                          <li key={a.n}>
                            <a href={`#/constitution/${a.n}`} className={`article-row ${a.omitted ? 'is-omitted' : ''}`}>
                              <span className="article-row-n tabular">{a.n}</span>
                              <span className="article-row-h">{a.omitted ? `${headingOf(a)} (omitted)` : headingOf(a)}</span>
                              {recordOf(a) && <span className="explained-tag">explained</span>}
                            </a>
                          </li>
                        ))}
                    </ul>
                  </div>
                ))}
              </details>
            </li>
          );
        })}
      </ol>
      <p className="mt-10 max-w-3xl text-[0.875rem] text-ink-2 text-pretty">
        Source: {SOURCE.title}. {SOURCE.status}
      </p>
    </div>
  );
}
