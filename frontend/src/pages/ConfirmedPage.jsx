import { Link, Navigate } from 'react-router';
import BackLink from '../components/BackLink.jsx';
import NextSteps from '../components/NextSteps.jsx';
import PageHeading from '../components/PageHeading.jsx';
import SituationIcon from '../components/SituationIcon.jsx';
import StoryQuote from '../components/StoryQuote.jsx';
import { CheckIcon } from '../components/icons.jsx';
import { BUTTON, CONTAINER } from '../components/styles.js';
import { displayName } from '../content/situation.js';
import { useSituationFlow } from '../flow/state.js';

/**
 * "We understood you" (the transition after a choice). The citizen sees their own words, the situation
 * Nyayam understood, that they stay in control, and what happens next, drawn as the thread. No confidence
 * score; nothing implies a route exists yet. The journey thread in the header advances to "A few questions"
 * (its M0 movement); this content appears at once, without motion (baseline §6.3). The question screens are
 * W04-10, so the prototype ends after this page.
 */
export default function ConfirmedPage() {
  const { confirmed, result } = useSituationFlow();
  if (!confirmed?.life_event) return <Navigate to="/describe" replace />;
  const { questions, life_event: event } = confirmed;
  const count = questions.length;

  return (
    <div className={`${CONTAINER} grid gap-x-20 gap-y-8 pt-4 sm:pt-8 lg:grid-cols-[19rem_minmax(0,1fr)] lg:pt-12`}>
      <div className="space-y-4 lg:col-start-2">
        <BackLink to={result ? '/understand' : '/choose'} />
        <p className="flex items-center gap-2.5 font-semibold text-ink">
          <span aria-hidden="true" className="flex size-6 items-center justify-center rounded-chip bg-thread text-white">
            <CheckIcon />
          </span>
          We understand what you’re dealing with.
        </p>
        <div className="flex items-start gap-4">
          <span aria-hidden="true" className="mt-1 hidden size-14 shrink-0 items-center justify-center rounded-chip bg-navy text-white sm:flex">
            <SituationIcon id={event.id} className="size-7" />
          </span>
          <PageHeading>{displayName(event.display_name)}</PageHeading>
        </div>
        <p className="text-lead text-ink-muted text-pretty" data-copy="draft">
          You stay in control. If this is not right, you can go back and change it at any point.
        </p>
      </div>

      <div className="lg:sticky lg:top-10 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-start lg:pt-14">
        <StoryQuote threaded />
      </div>

      <div className="space-y-10 lg:col-start-2">
        <div className="rounded-sheet bg-surface p-6 shadow-sheet sm:p-8">
          <NextSteps
            title="What happens next"
            steps={[
              {
                title: 'A few short questions',
                body:
                  count > 0
                    ? `${count === 1 ? 'One question' : `${count} questions`}, one at a time. You can answer “Not sure” to any of them.`
                    : 'The sample data has no questions for this situation.',
                draft: true,
              },
              {
                title: 'Your route, step by step',
                body: 'Your route is built from your answers, after the questions. Nothing has been worked out yet.',
                draft: true,
              },
              {
                title: 'What you can do',
                body: 'The steps, documents and time limits that usually apply, each with its official source.',
                draft: true,
              },
            ]}
          />
        </div>
        <Link to="/preview/next" className={BUTTON.primary}>
          Continue to the questions
        </Link>
      </div>
    </div>
  );
}
