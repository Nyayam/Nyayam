import { useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router';
import ChoiceForm from '../components/ChoiceForm.jsx';
import LegalAidPointer from '../components/LegalAidPointer.jsx';
import PageHeading from '../components/PageHeading.jsx';
import RequestFailed from '../components/RequestFailed.jsx';
import { BUTTON } from '../components/buttonStyles.js';
import { useSituationFlow } from '../flow/state.js';
import useConfirmChoice from './useConfirmChoice.js';

const toChoices = (options) => options.map((o) => ({ value: o.life_event_id, label: o.display_name }));
const SAVE_FAILED = 'We could not save your choice right now. Try again.';

function DescribeAgain() {
  return (
    <Link to="/describe" className={BUTTON.secondary}>
      Describe it differently
    </Link>
  );
}

/**
 * Decision screens (E6-2; wireframes §2), one per `decision`. The citizen always confirms: nothing proceeds on
 * its own, nothing is pre-selected and the confidence is never shown. No motion (MEP §8 stage 3, baseline §6.3).
 */
export default function UnderstandPage() {
  const { result } = useSituationFlow();
  const choice = useConfirmChoice();
  if (!result) return <Navigate to="/describe" replace />;
  if (result.decision === 'accept') return <Accept result={result} choice={choice} />;
  if (result.decision === 'clarify') return <Clarify result={result} choice={choice} />;
  return <OutOfScope result={result} choice={choice} />;
}

function Accept({ result, choice }) {
  const proposed = result.proposed_life_event;
  const [showOptions, setShowOptions] = useState(false);
  const optionsHeading = useRef(null);
  useEffect(() => {
    if (showOptions) optionsHeading.current?.focus();
  }, [showOptions]);

  return (
    <div className="space-y-6">
      <PageHeading>Is this your situation?</PageHeading>
      <div className="rounded-card border border-border bg-surface p-5 shadow-card">
        <p className="text-sm text-ink-muted">It sounds like</p>
        <p className="mt-1 text-step font-semibold text-ink">{proposed.display_name}</p>
      </div>
      {choice.failed && <RequestFailed>{SAVE_FAILED}</RequestFailed>}
      {showOptions ? (
        <ChoiceForm
          legend="Which is closest to your situation?"
          legendRef={optionsHeading}
          options={toChoices(result.options.filter((o) => o.life_event_id !== proposed.id))}
          pending={choice.pending}
          onSubmit={choice.confirm}
        >
          <DescribeAgain />
        </ChoiceForm>
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row">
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
  );
}

function Clarify({ result, choice }) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <PageHeading id="clarify-heading">Which is closest to your situation?</PageHeading>
        <p className="text-ink-muted">Your description could fit more than one situation. Choose the closest.</p>
      </div>
      {choice.failed && <RequestFailed>{SAVE_FAILED}</RequestFailed>}
      <ChoiceForm
        labelledBy="clarify-heading"
        options={toChoices(result.options)}
        pending={choice.pending}
        onSubmit={choice.confirm}
      >
        <DescribeAgain />
      </ChoiceForm>
    </div>
  );
}

function OutOfScope({ result, choice }) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <PageHeading>This might not be covered yet</PageHeading>
        <p className="text-ink">
          What you described does not seem to match the situations Nyayam covers. If one of these is close,
          choose it.
        </p>
      </div>
      {choice.failed && <RequestFailed>{SAVE_FAILED}</RequestFailed>}
      <ChoiceForm
        legend="Closest situations"
        options={toChoices(result.options)}
        pending={choice.pending}
        onSubmit={choice.confirm}
      >
        <DescribeAgain />
      </ChoiceForm>
      <LegalAidPointer />
    </div>
  );
}
