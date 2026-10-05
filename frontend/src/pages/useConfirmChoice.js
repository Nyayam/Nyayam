import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useApiClient, useSituationFlow } from '../flow/state.js';

/**
 * Sends the citizen's choice (`POST /situations/{id}/confirm`) and moves on: to the confirmed situation, or
 * to the not-covered page for "none of these". `failed` is true when the request could not be made.
 */
export default function useConfirmChoice() {
  const { client } = useApiClient();
  const { result, setConfirmed } = useSituationFlow();
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function confirm(lifeEventId) {
    setPending(true);
    setFailed(false);
    try {
      const confirmed = await client.confirmSituation(result?.situation_id ?? null, lifeEventId);
      setConfirmed(confirmed);
      navigate(confirmed.life_event ? '/confirmed' : '/not-covered');
    } catch {
      setFailed(true);
      setPending(false);
    }
  }

  return { confirm, pending, failed };
}
