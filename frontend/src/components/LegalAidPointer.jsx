import { useId } from 'react';
import { LEGAL_AID } from '../api/fixtureClient.js';

/**
 * Legal-aid pointer (U16: out-of-scope, fallback and completion screens). Its text is reviewed content from
 * the knowledge release; until the API carries it, the fixture's sample text is shown (src/fixtures/README.md).
 */
export default function LegalAidPointer() {
  const id = useId();
  return (
    <section aria-labelledby={id} className="rounded-card border border-border bg-surface p-5">
      <h2 id={id} className="text-section font-semibold text-ink">
        Free legal help
      </h2>
      <p className="mt-1 font-medium text-ink">{LEGAL_AID.name}</p>
      <p className="mt-1 text-ink-muted">{LEGAL_AID.description}</p>
    </section>
  );
}
