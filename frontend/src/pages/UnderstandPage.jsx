import { useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router';
import BackLink from '../components/BackLink.jsx';
import ChoiceForm from '../components/ChoiceForm.jsx';
import DescriptionRecap from '../components/DescriptionRecap.jsx';
import LegalAidPointer from '../components/LegalAidPointer.jsx';
import Notice from '../components/Notice.jsx';
import PageHeading from '../components/PageHeading.jsx';
import { BUTTON, LEAD, PANEL } from '../components/styles.js';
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

/** Back link, title, optional intro and the citizen's own words: the same top on every decision screen. */
function DecisionTop({ headingId, title, intro }) {
  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <BackLink to="/describe" />
        <PageHeading id={headingId}>{title}</PageHeading>
        {intro && (
          <p className={LEAD} data-copy="draft">
            {intro}
          </p>
        )}
      </div>
      <DescriptionRecap />
    </div>
  );
}

/**
 * Decision screens (E6-2; wireframes §2), one per `decision`. The citizen always confirms: nothing proceeds on
 * its own, nothing is pre-selected and the confidence is never shown. No motion on the content (MEP §8
 * stage 3, baseline §6.3); only the selection feedback of the choices.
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
    <div className="space-y-8">
      <DecisionTop title="Is this your situation?" />
      <div className={`${PANEL} border-s-4 border-s-navy`}>
        <p className="text-sm text-ink-muted">It sounds like</p>
        <p className="mt-1 text-step font-semibold text-ink text-balance">{displayName(proposed.display_name)}</p>
      </div>
      {choice.failed && (
        <Notice tone="error" alert>
          {SAVE_FAILED}
        </Notice>
      )}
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
    <div className="space-y-8">
      <DecisionTop
        headingId="clarify-heading"
        title="Which is closest to your situation?"
        intro="Your description could fit more than one situation. Choose the closest."
      />
      {choice.failed && (
        <Notice tone="error" alert>
          {SAVE_FAILED}
        </Notice>
      )}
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
    <div className="space-y-8">
      <DecisionTop
        title="This might not be covered yet"
        intro="What you described does not seem to match the situations Nyayam covers. If one of these is close, choose it."
      />
      {choice.failed && (
        <Notice tone="error" alert>
          {SAVE_FAILED}
        </Notice>
      )}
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
