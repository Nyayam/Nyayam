// Test helpers for the citizen flow (W03-10): render the app at a path, with an optional API client.
import { act, fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { MemoryRouter } from 'react-router';
import { expect } from 'vitest';
import App from './App.jsx';
import { DISCLAIMER_SEEN_KEY } from './flow/disclaimer.js';

export function renderApp(path = '/', { client, disclaimerSeen = true } = {}) {
  if (disclaimerSeen) window.sessionStorage.setItem(DISCLAIMER_SEEN_KEY, 'yes');
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App client={client} />
    </MemoryRouter>,
  );
}

/** Type a description and submit it; resolves once the next screen has rendered. */
export async function describeAndSubmit(text = 'The mixer I bought online stopped working and the seller refuses a refund') {
  fireEvent.change(screen.getByRole('textbox', { name: 'What happened?' }), { target: { value: text } });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  });
}

/**
 * axe-core in jsdom. Colour contrast is skipped here (jsdom does not compute styles); the browser suite
 * (e2e/citizen-flow.spec.js) runs every rule, contrast included.
 */
export async function expectNoAxeViolations(container) {
  const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
  const summary = results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
  expect(summary).toEqual([]);
}
