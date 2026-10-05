import { useEffect, useMemo, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import {
  SAMPLE_DESCRIPTION,
  SAMPLE_RESPONSES,
  createFixtureClient,
  sampleConfirmation,
  sampleSituation,
} from '../api/fixtureClient.js';
import { DisclaimerContext, readSeen, useDisclaimer, writeSeen } from './disclaimer.js';
import { ApiClientContext, SituationFlowContext } from './state.js';

/** Review links (fixtures only): `?seed=` opens a screen in a given state without clicking through. */
const SEEDS = ['example', 'confirmed', 'too-short', 'too-long'];

function seedState(seed, sample) {
  if (seed === 'too-short') return { draft: 'ab' };
  if (seed === 'too-long') return { draft: `${SAMPLE_DESCRIPTION} `.repeat(8).trim() };
  if (seed === 'example') return { draft: SAMPLE_DESCRIPTION, result: sampleSituation(sample) };
  if (seed === 'confirmed') {
    return { draft: SAMPLE_DESCRIPTION, result: sampleSituation('accept'), confirmed: sampleConfirmation() };
  }
  return {};
}

/**
 * State for the citizen flow: the API client (fixtures until W04-11, or `client` in tests), the first-use
 * acknowledgement, the in-memory situation state, and the review aids that exist only on fixtures.
 */
export default function FlowProviders({ client, children }) {
  const location = useLocation();
  const [initial] = useState(() => {
    const params = new URLSearchParams(location.search);
    const requested = params.get('sample');
    const sample = SAMPLE_RESPONSES.includes(requested) ? requested : 'accept';
    const seed = !client && SEEDS.includes(params.get('seed')) ? params.get('seed') : null;
    return { sample, seed, ...seedState(seed, sample) };
  });

  const [sample, setSample] = useState(initial.sample);
  const [copyReview, setCopyReview] = useState(false);
  useEffect(() => {
    document.documentElement.dataset.copyReview = copyReview ? 'true' : 'false';
  }, [copyReview]);
  const api = useMemo(
    () =>
      client
        ? { client, sample: null, setSample, copyReview, setCopyReview, seed: null }
        : { client: createFixtureClient({ sample }), sample, setSample, copyReview, setCopyReview, seed: initial.seed },
    [client, sample, copyReview, initial.seed],
  );

  const [seen, setSeen] = useState(() => readSeen() || initial.seed !== null);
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

  const [draft, setDraft] = useState(initial.draft ?? '');
  const [consent, setConsent] = useState(false);
  const [result, setResult] = useState(initial.result ?? null);
  const [confirmed, setConfirmed] = useState(initial.confirmed ?? null);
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
  return seen ? <Outlet /> : <Navigate to="/" replace state={{ from: location.pathname }} />;
}
