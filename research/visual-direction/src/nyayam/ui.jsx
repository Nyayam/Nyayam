// Shared pieces of the Nyayam prototype: the law's hierarchy trail, the three voices (the law, Nyayam's explanation,
// provenance), and the one colour system for relations. Concept — not approved.
import { headingOf, partOf } from './data/law.js';

/** One colour per family of relation, on every page; each colour carries a word too (never colour alone). */
export const FAMILIES = {
  define: { label: 'Defines or refers to', color: '#4b5260' },
  protect: { label: 'Protects or enforces', color: '#0b6e64' },
  limit: { label: 'Limits or carves out', color: '#8a5100' },
  off: { label: 'Switches off or suspends', color: '#a3195b' },
};
const FAMILY_OF = {
  defines: 'define',
  'refers to': 'define',
  compare: 'define',
  continues: 'define',
  mentions: 'define',
  'mentioned by': 'define',
  protects: 'protect',
  enforces: 'protect',
  'parallel power': 'protect',
  extends: 'protect',
  'cannot be suspended': 'protect',
  'carves out': 'limit',
  'shields laws': 'limit',
  'lets Parliament modify': 'limit',
  'switches off': 'off',
  'suspends enforcement': 'off',
  'can suspend': 'off',
};
export const familyOf = (type) => FAMILIES[FAMILY_OF[type] ?? 'define'];
export const familyKey = (type) => FAMILY_OF[type] ?? 'define';

/** Nyayam's own words are always labelled. */
export function Draft({ className = '' }) {
  return <span className={`draft-label ${className}`}>Draft — not reviewed</span>;
}

/** The law's hierarchy, as lawyers read it: Constitution › Part › group › Article. */
export function Trail({ article, tail }) {
  const part = article ? partOf(article) : null;
  return (
    <nav aria-label="Where this is in the law" className="text-[0.875rem] text-ink-2">
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
        <li>
          <a href="#/constitution" className="trail-link">
            The Constitution
          </a>
        </li>
        {part && (
          <li className="trail-step">
            <a href={`#/constitution?part=${part.id}`} className="trail-link">
              Part {part.id}
              <span className="trail-long">{' '}{part.title}</span>
            </a>
          </li>
        )}
        {article?.group && <li className="trail-step trail-group">{article.group}</li>}
        {article && (
          <li className="trail-step">
            {tail ? (
              <a href={`#/constitution/${article.n}`} className="trail-link">
                Article {article.n}
              </a>
            ) : (
              <span aria-current="page" className="font-semibold text-ink">
                Article {article.n}
              </span>
            )}
          </li>
        )}
        {tail && (
          <li className="trail-step">
            <span aria-current="page" className="font-semibold text-ink">
              {tail}
            </span>
          </li>
        )}
      </ol>
    </nav>
  );
}

/** A link to another Article that names what that Article does to this one. */
export function RelationLink({ to, type, children }) {
  const f = familyOf(type);
  return (
    <a href={`#/constitution/${to.n}`} className="relation-link group" style={{ '--rel': f.color }}>
      <span className="relation-type">{type}</span>
      <span className="relation-target">
        Article {to.n}
        <span className="font-normal text-ink-2"> {headingOf(to)}</span>
      </span>
      {children}
    </a>
  );
}

export function ArticleLink({ article, children, className = '' }) {
  return (
    <a href={`#/constitution/${article.n}`} className={`text-link ${className}`}>
      {children ?? `Article ${article.n}`}
    </a>
  );
}
