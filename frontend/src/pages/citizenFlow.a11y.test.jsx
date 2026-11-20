// axe-core on every W03-10 screen and state (component level; the browser suite adds colour contrast).
import { act, fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, it } from 'vitest';
import { createFixtureClient } from '../api/fixtureClient.js';
import { describeAndSubmit, expectNoAxeViolations, renderApp } from '../test-utils.jsx';

beforeEach(() => window.sessionStorage.clear());

describe('axe: no violations', () => {
  it('first-use disclaimer', async () => {
    const { container } = renderApp('/start', { disclaimerSeen: false });
    await expectNoAxeViolations(container);
  });

  it('situation input, empty and with an error', async () => {
    const { container } = renderApp('/describe');
    await expectNoAxeViolations(container);
    await describeAndSubmit('a');
    await expectNoAxeViolations(container);
  });

  it('situation input after a failed check', async () => {
    const { container } = renderApp('/describe', { client: createFixtureClient({ sample: 'error' }) });
    await describeAndSubmit();
    await expectNoAxeViolations(container);
  });

  it.each(['accept', 'clarify', 'out_of_scope'])('decision screen "%s"', async (sample) => {
    const { container } = renderApp('/describe', { client: createFixtureClient({ sample }) });
    await describeAndSubmit();
    await expectNoAxeViolations(container);
  });

  it('decision screen with the options shown and a missing choice', async () => {
    const { container } = renderApp('/describe', { client: createFixtureClient({ sample: 'accept' }) });
    await describeAndSubmit();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'No, show other options' })));
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Continue' })));
    await expectNoAxeViolations(container);
  });

  it('manual choice, not covered and confirmed', async () => {
    const { container } = renderApp('/choose', { client: createFixtureClient() });
    await screen.findAllByRole('radio');
    await expectNoAxeViolations(container);
    fireEvent.click(screen.getByRole('radio', { name: 'None of these' }));
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Continue' })));
    await expectNoAxeViolations(container);
  });
});
