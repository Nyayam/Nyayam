// The landing page is a lazy chunk (App.jsx). If it cannot load (a dropped connection, a deploy that replaced the
// chunk), the first screen must still lead into the citizen flow instead of going blank.
import { screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { renderApp } from './test-utils.jsx';

vi.mock('./landing/LandingPage.jsx', () => {
  throw new Error('the landing chunk could not be loaded');
});

beforeEach(() => {
  window.sessionStorage.clear();
  vi.spyOn(console, 'error').mockImplementation(() => {}); // React reports the caught error
});

it('a landing page that cannot load still offers the way into the flow', async () => {
  renderApp('/', { disclaimerSeen: false });
  const start = await screen.findByRole('link', { name: 'Start with your situation' });
  expect(start).toHaveAttribute('href', '/start');
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Nyayam');
});
