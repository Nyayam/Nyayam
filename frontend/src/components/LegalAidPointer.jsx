import { useId } from 'react';
import { LEGAL_AID } from '../api/fixtureClient.js';
import { HEADING, PANEL } from './styles.js';

/**
 * Legal-aid pointer (U16: out-of-scope, fallback and completion screens). Its text is reviewed content from
 * the knowledge release; until the API carries it, the fixture's sample text is shown (src/fixtures/README.md).
 */
export default function LegalAidPointer() {
  const id = useId();
  return (
    <section aria-labelledby={id} className={PANEL}>
      <h2 id={id} className={HEADING}>
        Free legal help
      </h2>
      <p className="mt-1 font-medium text-ink" data-copy="draft">
        {LEGAL_AID.name}
      </p>
      <p className="mt-1 text-ink-muted" data-copy="draft">
        {LEGAL_AID.description}
      </p>
    </section>
  );
}
