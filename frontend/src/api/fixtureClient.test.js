// The fixture API client (W03-10) and the fixtures' shape against docs/API_SPECIFICATION.md §2 and §5.
import { describe, expect, it } from 'vitest';
import { DISCLAIMER } from '../content/disclaimer.js';
import lifeEvents from '../fixtures/life-events.json';
import legalAid from '../fixtures/legal-aid.json';
import { ApiError, SAMPLE_RESPONSES, createFixtureClient } from './fixtureClient.js';

const LIFE_EVENT_ID = /^LE-[A-Z]{2,4}-\d{4}$/;
const TEXT = 'The mixer I bought online stopped working and the seller refuses a refund';

describe('fixtures follow the API contract', () => {
  it.each(['accept', 'clarify', 'out_of_scope'])('POST /situations sample "%s"', async (sample) => {
    const response = await createFixtureClient({ sample }).submitSituation({ text: TEXT, consentToImprove: false });
    expect(response.decision).toBe(sample);
    expect(response.situation_id).toMatch(/^sit_/);
    expect(response.options.length).toBeGreaterThan(0);
    expect(response.options.length).toBeLessThanOrEqual(3);
    for (const option of response.options) {
      expect(option.life_event_id).toMatch(LIFE_EVENT_ID);
      expect(option.display_name.length).toBeGreaterThan(0);
    }
    expect(response.meta.disclaimer).toBe(DISCLAIMER);
    if (sample === 'accept') expect(response.proposed_life_event.id).toMatch(LIFE_EVENT_ID);
  });

  it('GET /life-events lists the five MVP situations (DEC-002)', async () => {
    const response = await createFixtureClient().listLifeEvents();
    expect(response).toEqual(lifeEvents);
    expect(response.life_events).toHaveLength(5);
    for (const event of response.life_events) {
      expect(event.id).toMatch(LIFE_EVENT_ID);
      expect(Object.keys(event).sort()).toEqual(['description', 'display_name', 'id', 'slug']);
    }
  });

  it('the legal-aid pointer is marked as sample content awaiting review', () => {
    expect(legalAid.sample).toBe(true);
    expect(Object.keys(legalAid).sort()).toEqual(['description', 'name', 'sample']);
  });
});

describe('fixture client behaviour', () => {
  it('offers the three decisions and an error sample', () => {
    expect(SAMPLE_RESPONSES).toEqual(['accept', 'clarify', 'out_of_scope', 'error']);
  });

  it('rejects what the server would reject (3 to 1,000 characters after trimming)', async () => {
    const client = createFixtureClient();
    await expect(client.submitSituation({ text: '  a ', consentToImprove: false })).rejects.toMatchObject({
      kind: 'validation',
    });
    await expect(client.submitSituation({ text: 'x'.repeat(1001), consentToImprove: false })).rejects.toBeInstanceOf(
      ApiError,
    );
  });

  it('the error sample fails like a network error', async () => {
    const client = createFixtureClient({ sample: 'error' });
    await expect(client.submitSituation({ text: TEXT, consentToImprove: false })).rejects.toMatchObject({
      kind: 'network',
    });
  });

  it('confirming returns the life event and its questions; "none of these" returns no life event', async () => {
    const client = createFixtureClient();
    const confirmed = await client.confirmSituation('sit_fixture', 'LE-CONS-0001');
    expect(confirmed.life_event).toEqual({ id: 'LE-CONS-0001', display_name: 'Defective product / refund refused' });
    expect(confirmed.questions.length).toBeGreaterThan(0);
    const none = await client.confirmSituation('sit_fixture', null);
    expect(none.life_event).toBeNull();
    await expect(client.confirmSituation('sit_fixture', 'LE-XX-9999')).rejects.toMatchObject({ kind: 'validation' });
  });

  it('returns copies, so a screen cannot change the fixtures', async () => {
    const client = createFixtureClient();
    const first = await client.submitSituation({ text: TEXT, consentToImprove: false });
    first.options.length = 0;
    const second = await client.submitSituation({ text: TEXT, consentToImprove: false });
    expect(second.options.length).toBeGreaterThan(0);
  });
});
