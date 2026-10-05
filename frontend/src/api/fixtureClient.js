// Fixture API client (W03-10). Serves contract-shaped JSON from src/fixtures/ instead of calling the API
// (MEP §7 Week 3). W04-11 replaces it with the real client; screens use only these three methods.
// It never classifies: the response is the selected sample, whatever the text says.
import { SITUATION_MAX, SITUATION_MIN, situationLength } from '../content/situation.js';
import legalAid from '../fixtures/legal-aid.json';
import lifeEvents from '../fixtures/life-events.json';
import meta from '../fixtures/meta.json';
import consumerQuestions from '../fixtures/questions-LE-CONS-0001.json';
import accept from '../fixtures/situation-accept.json';
import clarify from '../fixtures/situation-clarify.json';
import outOfScope from '../fixtures/situation-out-of-scope.json';

export const SAMPLE_RESPONSES = ['accept', 'clarify', 'out_of_scope', 'error'];
const SITUATIONS = { accept, clarify, out_of_scope: outOfScope };
const QUESTIONS = { 'LE-CONS-0001': consumerQuestions };

/** `kind`: "network" (could not reach the service) or "validation" (the request was refused). */
export class ApiError extends Error {
  constructor(kind, message) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
  }
}

const copy = (value) => structuredClone(value);

export function createFixtureClient({ sample = 'accept' } = {}) {
  return {
    async submitSituation({ text, consentToImprove }) {
      const length = situationLength(text);
      if (length < SITUATION_MIN || length > SITUATION_MAX || typeof consentToImprove !== 'boolean') {
        throw new ApiError('validation', `text must be ${SITUATION_MIN}–${SITUATION_MAX} characters`);
      }
      if (sample === 'error') throw new ApiError('network', 'sample error: the service could not be reached');
      return copy({ ...(SITUATIONS[sample] ?? accept), meta });
    },

    async confirmSituation(_situationId, lifeEventId) {
      if (lifeEventId === null) return copy({ life_event: null, questions: [], meta });
      const event = lifeEvents.life_events.find((e) => e.id === lifeEventId);
      if (!event) throw new ApiError('validation', `unknown life event ${lifeEventId}`);
      return copy({
        life_event: { id: event.id, display_name: event.display_name },
        questions: QUESTIONS[event.id] ?? [],
        meta,
      });
    },

    async listLifeEvents() {
      return copy(lifeEvents);
    },
  };
}

/** A realistic description for review links that open a screen directly (sample text, not a real case). */
export const SAMPLE_DESCRIPTION =
  'I bought a mixer grinder online. It stopped working after two days. The seller says the warranty does not ' +
  'cover it and refuses to replace it or refund my money.';

/** The `POST /situations` body for a sample, synchronously (review links only). */
export const sampleSituation = (sample) => copy({ ...(SITUATIONS[sample] ?? accept), meta });

/** The confirm body for the consumer life event, synchronously (review links only). */
export const sampleConfirmation = () =>
  copy({
    life_event: { id: 'LE-CONS-0001', display_name: 'Defective product / refund refused' },
    questions: consumerQuestions,
    meta,
  });

/** The legal-aid pointer (sample until the API carries the reviewed text; see src/fixtures/README.md). */
export const LEGAL_AID = legalAid;
