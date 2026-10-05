import { useId } from 'react';
import { LEGAL_AID } from '../api/fixtureClient.js';

/**
 * Legal-aid pointer (U16: out-of-scope, fallback and completion screens): an anchored block on a recessed
 * ground, set apart by tone rather than a box. Its text is reviewed content from the knowledge release; until
 * the API carries it, the fixture's sample entry is shown (src/fixtures/README.md).
 */
export default function LegalAidPointer() {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex gap-4 rounded-tile bg-sunken p-5 sm:p-6">
      <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-chip bg-surface text-navy shadow-rest">
        <svg viewBox="0 0 24 24" className="size-6 fill-none stroke-current stroke-[1.75] [stroke-linecap:round] [stroke-linejoin:round]">
          <path d="M12 3.5v17M5 7.5h14M5 7.5 2.75 13a2.6 2.6 0 0 0 4.5 0L5 7.5ZM19 7.5 16.75 13a2.6 2.6 0 0 0 4.5 0L19 7.5ZM8.5 20.5h7" />
        </svg>
      </span>
      <div className="min-w-0">
        <h2 id={id} className="text-section font-semibold text-ink">
          Free legal help
        </h2>
        <p className="mt-1 font-medium text-ink" data-copy="draft">
          {LEGAL_AID.name}
        </p>
        <p className="mt-1 text-ink-muted text-pretty" data-copy="draft">
          {LEGAL_AID.description}
        </p>
      </div>
    </section>
  );
}
