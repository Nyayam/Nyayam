// Citizen-flow state shared by the screens. The situation text lives in memory only: it is never written
// to storage, so a reload forgets it (SECURITY_SPECIFICATION §6: the text is not stored by default).
import { createContext, useContext } from 'react';

export const SituationFlowContext = createContext(null);
export const ApiClientContext = createContext(null);

/** `{ draft, setDraft, consent, setConsent, result, setResult, confirmed, setConfirmed }` */
export const useSituationFlow = () => useContext(SituationFlowContext);

/**
 * `{ client, sample, setSample, copyReview, setCopyReview, seed }`. `sample` and `seed` are null when a real
 * client is injected: the review aids exist only on fixtures.
 */
export const useApiClient = () => useContext(ApiClientContext);

/** The four stages shown in the progress path; W04-10 and W05-08 fill in stages 3 and 4. */
export const FLOW_STEPS = ['Describe', 'Confirm', 'Questions', 'Your route'];

/** Stage index for each flow route (others show no progress path). */
export const STEP_BY_PATH = {
  '/describe': 0,
  '/understand': 1,
  '/choose': 1,
  '/not-covered': 1,
  '/confirmed': 2,
};

/** Routes that show the path with no current stage (before the flow starts). */
export const PATH_OVERVIEW = new Set(['/']);
