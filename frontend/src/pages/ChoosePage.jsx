import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import ChoiceForm from '../components/ChoiceForm.jsx';
import PageHeading from '../components/PageHeading.jsx';
import RequestFailed from '../components/RequestFailed.jsx';
import { BUTTON } from '../components/buttonStyles.js';
import { useApiClient } from '../flow/state.js';
import useConfirmChoice from './useConfirmChoice.js';

/**
 * Choose the situation from the list (`GET /life-events`; wireframes §1 "Or choose your situation"). Always
 * available, including when the description could not be checked (risk R4).
 */
export default function ChoosePage() {
  const { client } = useApiClient();
  const choice = useConfirmChoice();
  const [events, setEvents] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    client.listLifeEvents().then(
      (response) => current && setEvents(response.life_events),
      () => current && setLoadFailed(true),
    );
    return () => {
      current = false;
    };
  }, [client, attempt]);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <PageHeading id="choose-heading">Choose your situation</PageHeading>
        <p className="text-ink-muted">Pick the one closest to what happened.</p>
      </div>
      {loadFailed && (
        <RequestFailed>
          <p>We could not load the list of situations.</p>
          <button
            type="button"
            className={`${BUTTON.secondary} mt-3`}
            onClick={() => {
              setLoadFailed(false);
              setAttempt((n) => n + 1);
            }}
          >
            Try again
          </button>
        </RequestFailed>
      )}
      {choice.failed && <RequestFailed>We could not save your choice right now. Try again.</RequestFailed>}
      {events === null && !loadFailed && <p className="text-ink-muted">Loading situations…</p>}
      {events && (
        <ChoiceForm
          labelledBy="choose-heading"
          options={events.map((e) => ({ value: e.id, label: e.display_name, description: e.description }))}
          pending={choice.pending}
          onSubmit={choice.confirm}
        >
          <Link to="/describe" className={BUTTON.secondary}>
            Describe it in your own words
          </Link>
        </ChoiceForm>
      )}
    </div>
  );
}
