import { useId } from 'react';
import { Link } from 'react-router';
import { normaliseSituation } from '../content/situation.js';
import { useSituationFlow } from '../flow/state.js';
import { TEXT_LINK } from './styles.js';

const LIMIT = 160;

/**
 * The citizen's own words, carried onto the next screens (U1: situation first). Long descriptions are
 * shortened here; the full text is one link away ("Edit your description"). Nothing renders without text.
 */
export default function DescriptionRecap() {
  const { draft } = useSituationFlow();
  const id = useId();
  const text = normaliseSituation(draft);
  if (!text) return null;
  const chars = [...text];
  const shown = chars.length > LIMIT ? `${chars.slice(0, LIMIT).join('').trimEnd()}…` : text;
  return (
    <section aria-labelledby={id} className="border-s-2 border-border ps-4">
      <h2 id={id} className="text-sm text-ink-muted">
        Your description
      </h2>
      <p className="mt-1 text-ink">“{shown}”</p>
      <Link to="/describe" className={`${TEXT_LINK} mt-1 inline-block text-sm`}>
        Edit your description
      </Link>
    </section>
  );
}
