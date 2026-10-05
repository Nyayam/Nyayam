import { useId } from 'react';
import { Link } from 'react-router';
import { normaliseSituation } from '../content/situation.js';
import { useSituationFlow } from '../flow/state.js';
import { TEXT_LINK } from './styles.js';

const LIMIT = 240;

/**
 * "In your words": the citizen's own description, carried onto the next screens (U1: situation first). It
 * is set in the display serif, the voice of story, on a recessed surface. Long descriptions are shortened
 * here; the full text is one link away. On desktop the thread runs out of it (`threaded`), toward what
 * Nyayam understood. Nothing renders without text.
 */
export default function StoryQuote({ threaded = false }) {
  const { draft } = useSituationFlow();
  const id = useId();
  const text = normaliseSituation(draft);
  if (!text) return null;
  const chars = [...text];
  const shown = chars.length > LIMIT ? `${chars.slice(0, LIMIT).join('').trimEnd()}…` : text;
  return (
    <section aria-labelledby={id} className="relative">
      <div className="rounded-tile bg-sunken p-5 sm:p-6">
        <h2 id={id} className="text-sm font-semibold text-ink-muted">
          In your words
        </h2>
        <blockquote className="mt-2 font-display text-lead leading-relaxed text-ink text-pretty">“{shown}”</blockquote>
        <Link to="/describe" className={`${TEXT_LINK} mt-3 inline-flex min-h-target items-center text-sm`}>
          Edit your description
        </Link>
      </div>
      {threaded && (
        <span aria-hidden="true" className="absolute -end-10 top-10 hidden h-0.5 w-10 bg-thread lg:block">
          <span className="absolute -end-1 -top-1 size-2.5 rounded-chip bg-thread" />
        </span>
      )}
    </section>
  );
}
