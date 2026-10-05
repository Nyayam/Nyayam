import { DISCLAIMER } from '../content/disclaimer.js';

/**
 * The approved disclaimer (report §18.1, FR14), never reworded. `lead`: the prominent statement on the
 * first-use page; `compact`: the footer of every page.
 */
export default function DisclaimerStatement({ variant = 'compact' }) {
  if (variant === 'lead') {
    return <p className="border-l-4 border-navy ps-4 text-section text-ink lg:text-step">{DISCLAIMER}</p>;
  }
  return (
    <p className="text-sm text-ink-muted" data-testid="disclaimer">
      {DISCLAIMER}
    </p>
  );
}
