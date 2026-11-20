import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import App from './App.jsx';
import { DISCLAIMER } from './content/disclaimer.js';

const renderAt = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );

describe('App shell', () => {
  it('renders the start page inside the landmarks', () => {
    renderAt('/start');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Before you start');
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });

  it('shows the approved disclaimer on every page (FR14)', () => {
    renderAt('/');
    expect(screen.getByTestId('disclaimer')).toHaveTextContent(DISCLAIMER);
    renderAt('/does-not-exist');
    expect(screen.getAllByTestId('disclaimer').at(-1)).toHaveTextContent(DISCLAIMER);
  });

  it('offers a skip link to the main content', () => {
    renderAt('/');
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main');
  });

  it('renders a not-found page for unknown routes', () => {
    renderAt('/nowhere');
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });
});

describe('brand mark (the logo from the research app: a bracket and a red dot)', () => {
  it.each(['/', '/start', '/describe', '/does-not-exist'])('is in the header on %s and leads home', (path) => {
    renderAt(path);
    const home = screen.getByRole('link', { name: 'Nyayam, home' });
    expect(home).toHaveAttribute('href', '/');
    expect(home).toHaveTextContent('Nyayam');
    const mark = home.querySelector('svg');
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(mark.querySelector('circle')).toHaveClass('fill-brand');
  });
});
