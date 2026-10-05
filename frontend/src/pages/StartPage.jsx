import { useId } from 'react';
import { useLocation, useNavigate } from 'react-router';
import PageHeading from '../components/PageHeading.jsx';
import { BUTTON } from '../components/buttonStyles.js';
import { ShieldIcon } from '../components/icons.jsx';
import { DISCLAIMER } from '../content/disclaimer.js';
import { PII_WARNING } from '../content/situation.js';
import { useDisclaimer } from '../flow/disclaimer.js';

/**
 * First use (E6-8, FR14; wireframes §0): a page, not a modal. The approved disclaimer, what happens next and
 * the privacy warning, then one action. The disclaimer also stays in the footer of every page.
 */
export default function StartPage() {
  const { acknowledge } = useDisclaimer();
  const navigate = useNavigate();
  const location = useLocation();
  const stepsId = useId();

  function start() {
    acknowledge();
    navigate(location.state?.from ?? '/describe');
  }

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <PageHeading>Before you start</PageHeading>
        <p className="border-l-4 border-navy pl-4 text-section text-ink">{DISCLAIMER}</p>
      </div>

      <section aria-labelledby={stepsId} className="space-y-3">
        <h2 id={stepsId} className="text-section font-semibold text-ink">
          What happens next
        </h2>
        <ol aria-labelledby={stepsId} className="space-y-3">
          {[
            'Describe what happened, in your own words.',
            'Confirm which situation it is.',
            'Answer a few questions and see your route, one step at a time.',
          ].map((text, index) => (
            <li key={text} className="flex gap-3">
              <span
                aria-hidden="true"
                className="flex size-7 shrink-0 items-center justify-center rounded-chip border border-ink-muted text-sm font-semibold text-ink"
              >
                {index + 1}
              </span>
              <span className="pt-0.5 text-ink">{text}</span>
            </li>
          ))}
        </ol>
      </section>

      <p className="flex items-start gap-2 text-ink">
        <ShieldIcon />
        <span>
          <strong className="font-semibold">Keep it anonymous.</strong> {PII_WARNING}
        </span>
      </p>

      <button type="button" className={BUTTON.primary} onClick={start}>
        I understand, continue
      </button>
    </div>
  );
}
