import { useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router';
import BackLink from '../components/BackLink.jsx';
import LegalAidPointer from '../components/LegalAidPointer.jsx';
import Notice from '../components/Notice.jsx';
import PageHeading from '../components/PageHeading.jsx';
import SituationChoices from '../components/SituationChoices.jsx';
import SituationIcon from '../components/SituationIcon.jsx';
import StoryQuote from '../components/StoryQuote.jsx';
import { BUTTON, CONTAINER, LEAD } from '../components/styles.js';
import { displayName } from '../content/situation.js';
import { useSituationFlow } from '../flow/state.js';
import useConfirmChoice from './useConfirmChoice.js';

const toChoices = (options) => options.map((o) => ({ value: o.life_event_id, label: displayName(o.display_name) }));
const SAVE_FAILED = 'Your choice could not be saved right now. Try again.';

function DescribeAgain() {
  return (
    <Link to="/describe" className={BUTTON.secondary}>
      Describe it differently
    </Link>
  );
}

/**
 * The decision layout: on desktop the citizen's own words sit in a story column on the left, with the thread
 * running out of them toward the decision on the right; on phones the question comes first, then their words,
 * then the decision. Same structure for every decision.
 */
function DecisionLayout({ headingId, title, intro, children }) {
  return (
    <div className={`${CONTAINER} grid gap-x-20 gap-y-8 pt-4 sm:pt-8 lg:grid-cols-[19rem_minmax(0,1fr)] lg:pt-12`}>
      <div className="space-y-3 lg:col-start-2">
        <BackLink to="/describe" />
        <PageHeading id={headingId}>{title}</PageHeading>
        {intro && (
          <p className={LEAD} data-copy="draft">
            {intro}
          </p>
        )}
      </div>
      <div className="lg:sticky lg:top-10 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-start lg:pt-14">
        <StoryQuote threaded />
      </div>
      <div className="space-y-8 lg:col-start-2">{children}</div>
    </div>
  );
}

/**
 * Decision screens (E6-2; wireframes §2), one per `decision`. The citizen always confirms: nothing proceeds on
 * its own, nothing is pre-selected and the confidence is never shown. The questions and the confirmation are
 * instantly readable (baseline §6.3): only the selection feedback moves, plus the reveal of options the
 * citizen asked for.
 */
export default function UnderstandPage() {
  const { result } = useSituationFlow();
  const choice = useConfirmChoice();
  if (!result) return <Navigate to="/describe" replace />;
  if (result.decision === 'accept') return <Accept result={result} choice={choice} />;
  if (result.decision === 'clarify') return <Clarify result={result} choice={choice} />;
  return <OutOfScope result={result} choice={choice} />;
}

function Failed({ choice }) {
  return (
    choice.failed && (
      <Notice tone="error" alert>
        {SAVE_FAILED}
      </Notice>
    )
  );
}

function Accept({ result, choice }) {
  const proposed = result.proposed_life_event;
  const [showOptions, setShowOptions] = useState(false);
  const optionsHeading = useRef(null);
  useEffect(() => {
    if (showOptions) optionsHeading.current?.focus();
  }, [showOptions]);

  return (
    <DecisionLayout title="Is this your situation?">
      <div className="rounded-sheet bg-surface p-6 shadow-sheet sm:p-8">
        <p className="text-sm font-semibold text-ink-muted">It sounds like</p>
        <div className="mt-4 flex items-center gap-4 sm:gap-5">
          <span aria-hidden="true" className="flex size-14 shrink-0 items-center justify-center rounded-chip bg-navy text-white">
            <SituationIcon id={proposed.id} className="size-7" />
          </span>
          <p className="font-display text-[1.625rem] leading-tight font-semibold text-navy text-balance sm:text-[2rem]">
            {displayName(proposed.display_name)}
          </p>
        </div>
        {!showOptions && (
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              className={BUTTON.primary}
              disabled={choice.pending}
              onClick={() => choice.confirm(proposed.id)}
            >
              Yes, continue
            </button>
            <button type="button" className={BUTTON.secondary} onClick={() => setShowOptions(true)}>
              No, show other options
            </button>
          </div>
        )}
      </div>
      <Failed choice={choice} />
      {showOptions && (
        <div className="reveal-in">
          <SituationChoices
            legend="Which is closest to your situation?"
            legendRef={optionsHeading}
            options={toChoices(result.options.filter((o) => o.life_event_id !== proposed.id))}
            columns={1}
            pending={choice.pending}
            onSubmit={choice.confirm}
          >
            <DescribeAgain />
          </SituationChoices>
        </div>
      )}
    </DecisionLayout>
  );
}

function Clarify({ result, choice }) {
  return (
    <DecisionLayout
      headingId="clarify-heading"
      title="Which is closest to your situation?"
      intro="What you described could fit more than one situation. Choose the one that fits best."
    >
      <Failed choice={choice} />
      <SituationChoices
        labelledBy="clarify-heading"
        options={toChoices(result.options)}
        pending={choice.pending}
        onSubmit={choice.confirm}
      >
        <DescribeAgain />
      </SituationChoices>
    </DecisionLayout>
  );
}

function OutOfScope({ result, choice }) {
  return (
    <DecisionLayout
      title="This might not be covered yet"
      intro="What you described does not seem to match the situations Nyayam covers today. If one of these is close, choose it."
    >
      <Failed choice={choice} />
      <SituationChoices
        legend="Closest situations"
        options={toChoices(result.options)}
        pending={choice.pending}
        onSubmit={choice.confirm}
      >
        <DescribeAgain />
      </SituationChoices>
      <LegalAidPointer />
    </DecisionLayout>
  );
}
