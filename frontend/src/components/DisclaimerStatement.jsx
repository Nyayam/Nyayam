import { DISCLAIMER } from '../content/disclaimer.js';

/**
 * The approved disclaimer (report §18.1, FR14), never reworded. `lead`: an editorial statement on the
 * welcome page, set in the display serif; `compact`: the footer of every page.
 */
export default function DisclaimerStatement({ variant = 'compact' }) {
  if (variant === 'lead') {
    return <p className="font-display text-lead leading-relaxed text-ink text-pretty sm:text-[1.375rem] sm:leading-9">{DISCLAIMER}</p>;
  }
  return (
    <p className="text-sm text-ink-muted text-pretty" data-testid="disclaimer">
      {DISCLAIMER}
    </p>
  );
}
