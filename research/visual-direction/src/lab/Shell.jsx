import { useEffect, useId } from 'react';
import { CONCEPTS } from './concepts.js';
import { useMotionPreference } from './motion.js';

/** The status every concept carries, everywhere it is shown. */
export function Stamp({ className = '', tone = 'light' }) {
  // On a dark surface the stamp's red is lightened so it keeps its contrast (measured by axe in the e2e suite).
  const color = tone === 'dark' ? 'border-[#ff8a7a] text-[#ff8a7a]' : 'border-stamp text-stamp';
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-[3px] border-2 px-2 py-0.5 text-[0.8125rem] leading-tight font-semibold ${color} ${className}`}
    >
      <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3 fill-current">
        <path d="M6 0a6 6 0 1 0 0 12A6 6 0 0 0 6 0Zm-.8 2.6h1.6v4H5.2v-4Zm.8 6.8a.95.95 0 1 1 0-1.9.95.95 0 0 1 0 1.9Z" />
      </svg>
      Concept — not approved
    </span>
  );
}

/** The lab's mark: a dot (a person) meeting a bracket (the law). */
export function LabMark({ className = 'size-6' }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className}>
      <path d="M8 3H4v18h4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="square" />
      <circle cx="15" cy="12" r="4.2" className="fill-stamp" />
    </svg>
  );
}

function MotionToggle() {
  const { system, toggle, setToggle } = useMotionPreference();
  const id = useId();
  return (
    <label htmlFor={id} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
      <input
        id={id}
        type="checkbox"
        className="size-4 accent-ink"
        checked={system || toggle}
        disabled={system}
        onChange={(e) => setToggle(e.target.checked)}
      />
      Reduce motion
    </label>
  );
}

export function LabBar({ path }) {
  return (
    <header className="sticky top-0 z-40 border-b border-rule bg-paper/95 backdrop-blur-[2px]">
      <div className="mx-auto flex max-w-[96rem] flex-wrap items-center gap-x-6 gap-y-1 px-4 py-1.5 sm:px-6">
        <a href="#/lab" className="flex min-h-11 items-center gap-2 rounded-sm text-lg">
          <LabMark />
          <span className="display text-xl">Nyayam</span>
          <span className="text-ink-2">Research Lab</span>
        </a>
        <p className="hidden text-sm text-ink-2 lg:block">Internal visual research on fixture and research data.</p>
        <nav aria-label="Concepts" className="order-3 -mx-1 flex w-full gap-1 overflow-x-auto pb-1 lg:order-none lg:ms-auto lg:w-auto lg:pb-0">
          {CONCEPTS.map((c) => {
            const current = path === `/${c.id}`;
            return (
              <a
                key={c.id}
                href={`#/${c.id}`}
                aria-current={current ? 'page' : undefined}
                className={`flex min-h-10 shrink-0 items-center rounded-full px-3 text-sm whitespace-nowrap transition-colors ${
                  current ? 'bg-ink text-paper' : 'text-ink hover:bg-table'
                }`}
              >
                {c.title}
              </a>
            );
          })}
        </nav>
        <div className="ms-auto flex items-center gap-4 lg:ms-0">
          <a href="#/" className="flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">
            The Nyayam prototype
          </a>
          <MotionToggle />
        </div>
      </div>
    </header>
  );
}

/**
 * The frame around every concept: what it is, the question it answers, its medium and status, then the
 * working prototype, then what it tests. The prototype owns the full width.
 */
export function ConceptFrame({ concept, children, notes }) {
  useEffect(() => {
    document.title = `${concept.title} — Nyayam Research Lab`;
  }, [concept.title]);
  if (concept.immersive) {
    // Immersive concepts: one slim line of identity, then the space itself; the explanation follows the experience.
    return (
      <article aria-labelledby="concept-title">
        <header className="bg-[#0d1016] text-[#e8eaee]">
          <div className="mx-auto flex max-w-[96rem] flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 sm:px-6">
            <Stamp tone="dark" />
            <h1 id="concept-title" className="display text-[1.375rem] leading-none">
              {concept.title}
            </h1>
            <span className="text-sm text-[#9aa3b2]">
              {concept.territory}
              {concept.future && ' (future scope, north-star concept)'}
            </span>
          </div>
        </header>
        {children}
        <footer className="mx-auto max-w-[96rem] border-t border-rule px-4 py-8 sm:px-6">
          <dl className="grid gap-6 text-sm md:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="font-semibold">The comprehension problem</dt>
              <dd className="mt-1 text-ink-2 text-pretty">{concept.problem}</dd>
            </div>
            <div>
              <dt className="font-semibold">Why this technology</dt>
              <dd className="mt-1 text-ink-2 text-pretty">{concept.why}</dd>
            </div>
            <div>
              <dt className="font-semibold">Accessible equivalent</dt>
              <dd className="mt-1 text-ink-2 text-pretty">{concept.equivalent}</dd>
            </div>
            <div>
              <dt className="font-semibold">Data and status</dt>
              <dd className="mt-1 text-ink-2 text-pretty">{concept.data} Not legal advice.</dd>
            </div>
          </dl>
          {notes}
        </footer>
      </article>
    );
  }
  return (
    <article aria-labelledby="concept-title">
      <header className="mx-auto max-w-[96rem] px-4 pt-8 pb-6 sm:px-6 lg:pt-12">
        <div className="flex flex-wrap items-center gap-3">
          <Stamp />
          <span className="text-sm text-ink-2">
            {concept.territory}
            {concept.future && ' (future scope, north-star concept)'}
          </span>
        </div>
        <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
          <div>
            <h1 id="concept-title" className="display-tight text-hero text-balance">
              {concept.title}
            </h1>
            <p className="mt-3 max-w-2xl text-2xl leading-snug text-balance sm:text-[1.75rem]">{concept.question}</p>
          </div>
          <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-semibold">The comprehension problem</dt>
              <dd className="mt-0.5 text-ink-2 text-pretty">{concept.problem}</dd>
            </div>
            <div>
              <dt className="font-semibold">Medium</dt>
              <dd className="mt-0.5 text-ink-2">{concept.medium.join(', ')}</dd>
            </div>
          </dl>
        </div>
      </header>
      {children}
      <footer className="mx-auto mt-12 max-w-[96rem] border-t border-rule px-4 py-8 sm:px-6">
        <dl className="grid gap-6 text-sm md:grid-cols-3">
          <div>
            <dt className="font-semibold">Why this technology</dt>
            <dd className="mt-1 text-ink-2 text-pretty">{concept.why}</dd>
          </div>
          <div>
            <dt className="font-semibold">Accessible equivalent</dt>
            <dd className="mt-1 text-ink-2 text-pretty">{concept.equivalent}</dd>
          </div>
          <div>
            <dt className="font-semibold">Data and status</dt>
            <dd className="mt-1 text-ink-2 text-pretty">
              {concept.data} Plain-language text is a draft paraphrase that no legal reviewer has checked. Not legal
              advice.
            </dd>
          </div>
        </dl>
        {notes}
      </footer>
    </article>
  );
}

/** A small citation: which instrument, which provision, and its verification state. */
export function Cite({ children, className = '' }) {
  return <span className={`text-[0.8125rem] text-ink-2 ${className}`}>{children}</span>;
}
