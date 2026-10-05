import { useId } from 'react';
import { Link, Navigate } from 'react-router';
import BackLink from '../components/BackLink.jsx';
import DescriptionRecap from '../components/DescriptionRecap.jsx';
import PageHeading from '../components/PageHeading.jsx';
import { CheckIcon } from '../components/icons.jsx';
import { BUTTON, HEADING, PANEL } from '../components/styles.js';
import { displayName } from '../content/situation.js';
import { useSituationFlow } from '../flow/state.js';

/**
 * The transition after a choice: the situation is confirmed (in text and with an icon, not by colour), the
 * citizen's own words carry over, and the next stage is named. The progress rail in the shell advances from
 * "Confirm" to "Questions" (its M0 movement); this content appears at once, without motion (baseline §6.3:
 * the confirmation of the life event must be instantly readable). It never implies that a route exists yet.
 * The question screens are W04-10, so the prototype ends after this page.
 */
export default function ConfirmedPage() {
  const { confirmed, result } = useSituationFlow();
  const nextId = useId();
  if (!confirmed?.life_event) return <Navigate to="/describe" replace />;
  const { questions } = confirmed;

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <BackLink to={result ? '/understand' : '/choose'} />
        <p className="flex items-center gap-2 font-semibold text-navy">
          <span className="flex size-6 items-center justify-center rounded-chip bg-navy text-white">
            <CheckIcon />
          </span>
          Situation confirmed
        </p>
        <PageHeading>{displayName(confirmed.life_event.display_name)}</PageHeading>
      </div>

      <DescriptionRecap />

      <section aria-labelledby={nextId} className={`${PANEL} space-y-3`}>
        <h2 id={nextId} className={HEADING}>
          Next: a few short questions
        </h2>
        {questions.length > 0 ? (
          <>
            <p className="text-ink">
              {questions.length === 1 ? 'One question' : `${questions.length} questions`}, one at a time. You can
              answer “Not sure” to any of them.
            </p>
            <ul className="space-y-1.5 text-ink-muted" data-copy="draft">
              {questions.map((q) => (
                <li key={q.key} className="flex gap-2.5">
                  <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-chip bg-ink-muted" />
                  {q.text}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-ink">The sample data has no questions for this situation.</p>
        )}
        <p className="text-sm text-ink-muted" data-copy="draft">
          Your route is built from your answers, after the questions. Nothing has been worked out yet.
        </p>
      </section>

      <Link to="/preview/next" className={BUTTON.primary}>
        Continue to the questions
      </Link>
    </div>
  );
}
