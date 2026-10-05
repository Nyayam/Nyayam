import { useId } from 'react';
import { useLocation, useNavigate } from 'react-router';
import DisclaimerStatement from '../components/DisclaimerStatement.jsx';
import Notice from '../components/Notice.jsx';
import PageHeading from '../components/PageHeading.jsx';
import { BUTTON, HEADING } from '../components/styles.js';
import { PII_WARNING } from '../content/situation.js';
import { useDisclaimer } from '../flow/disclaimer.js';

// Wording marked data-copy="draft" is design copy awaiting WS1 (microcopy) and WS4 (claims) review. The
// disclaimer and the privacy warning are approved text and are never reworded.
const DOES = [
  'Helps you name your situation.',
  'Shows the steps, documents and time limits that usually apply, from reviewed official sources.',
  'Points you to free legal help.',
];
const DOES_NOT = [
  'Give legal advice about your case.',
  'Act as your lawyer or represent you.',
  'Contact anyone or file anything for you.',
];
const NEXT = [
  'Describe what happened, in your own words.',
  'Confirm which situation it is.',
  'Answer a few questions and see your route, one step at a time.',
];

function Points({ title, items }) {
  const id = useId();
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className={HEADING}>
        {title}
      </h2>
      <ul className="mt-2 space-y-1.5" data-copy="draft">
        {items.map((item) => (
          <li key={item} className="flex gap-2.5 text-ink">
            <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-chip bg-ink-muted" />
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * First use (E6-8, FR14; wireframes §0): a page, not a modal. The approved disclaimer leads; then what
 * Nyayam is and is not, what happens next, and the privacy expectations; then one action. From lg the
 * rail beside the content shows the path, so the numbered list is only shown below lg.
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
    <div className="space-y-10">
      <div className="space-y-5">
        <PageHeading>Before you start</PageHeading>
        <DisclaimerStatement variant="lead" />
      </div>

      <div className="grid gap-8 sm:grid-cols-2">
        <Points title="What Nyayam does" items={DOES} />
        <Points title="What Nyayam does not do" items={DOES_NOT} />
      </div>

      <section aria-labelledby={stepsId} className="space-y-3 lg:hidden">
        <h2 id={stepsId} className={HEADING}>
          What happens next
        </h2>
        <ol aria-labelledby={stepsId} className="space-y-3">
          {NEXT.map((text, index) => (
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

      <Notice tone="privacy">
        <p>
          <strong className="font-semibold">Keep it anonymous.</strong> {PII_WARNING}
        </p>
        <p className="mt-1 text-ink-muted" data-copy="draft">
          What you write is not stored unless you choose to help improve Nyayam.
        </p>
      </Notice>

      <button type="button" className={BUTTON.primary} onClick={start}>
        I understand, continue
      </button>
    </div>
  );
}
