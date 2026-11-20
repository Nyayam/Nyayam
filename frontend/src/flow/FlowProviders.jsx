import { useMemo, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { SAMPLE_RESPONSES, createFixtureClient } from '../api/fixtureClient.js';
import { DisclaimerContext, readSeen, useDisclaimer, writeSeen } from './disclaimer.js';
import { ApiClientContext, SituationFlowContext } from './state.js';

/**
 * State for the citizen flow: the API client (fixtures until W04-11, or `client` in tests), the first-use
 * acknowledgement, and the in-memory situation state.
 */
export default function FlowProviders({ client, children }) {
  const location = useLocation();
  const [sample, setSample] = useState(() => {
    const requested = new URLSearchParams(location.search).get('sample');
    return SAMPLE_RESPONSES.includes(requested) ? requested : 'accept';
  });
  const api = useMemo(
    () => (client ? { client, sample: null, setSample } : { client: createFixtureClient({ sample }), sample, setSample }),
    [client, sample],
  );

  const [seen, setSeen] = useState(readSeen);
  const disclaimer = useMemo(
    () => ({
      seen,
      acknowledge: () => {
        writeSeen();
        setSeen(true);
      },
    }),
    [seen],
  );

  const [draft, setDraft] = useState('');
  const [consent, setConsent] = useState(false);
  const [result, setResult] = useState(null);
  const [confirmed, setConfirmed] = useState(null);
  const flow = useMemo(
    () => ({ draft, setDraft, consent, setConsent, result, setResult, confirmed, setConfirmed }),
    [draft, consent, result, confirmed],
  );

  return (
    <ApiClientContext.Provider value={api}>
      <DisclaimerContext.Provider value={disclaimer}>
        <SituationFlowContext.Provider value={flow}>{children}</SituationFlowContext.Provider>
      </DisclaimerContext.Provider>
    </ApiClientContext.Provider>
  );
}

/** Flow routes need the first-use disclaimer to have been acknowledged; otherwise show it first. */
export function RequireDisclaimer() {
  const { seen } = useDisclaimer();
  const location = useLocation();
  return seen ? <Outlet /> : <Navigate to="/start" replace state={{ from: location.pathname }} />;
}
