// DEC-065: the approved landing page ("The Hand and the Word") is the product's first screen, and its buttons lead
// into the citizen flow. The research app's Constitution pages are not part of the product, so nothing links there.
import { screen } from '@testing-library/react';
import axe from 'axe-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DISCLAIMER } from '../content/disclaimer.js';
import { renderApp } from '../test-utils.jsx';

// jsdom has no IntersectionObserver; every browser the product supports does. The scenes then stay in their first
// state, which is what these tests need.
class NoObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', NoObserver);
  window.sessionStorage.clear();
});

async function openLanding() {
  const view = renderApp('/', { disclaimerSeen: false });
  // The page is a lazy chunk; its first heading arrives when the chunk has loaded.
  await screen.findByRole('heading', { level: 1, name: /we, the people of india/i }, { timeout: 10000 });
  return view;
}

const hrefs = () => screen.getAllByRole('link').map((a) => a.getAttribute('href'));

describe('landing page (DEC-065)', () => {
  it('is the first screen, before the first-use disclaimer', async () => {
    await openLanding();
    expect(screen.queryByRole('heading', { name: 'Before you start' })).toBeNull();
  });

  it('leads into the citizen flow at /start, from the top and from the end', async () => {
    await openLanding();
    const starts = screen.getAllByRole('link', { name: /start with your situation/i });
    expect(starts).toHaveLength(2);
    for (const link of starts) expect(link).toHaveAttribute('href', '/start');
  });

  it('sends the refund question, the product’s first situation, into the flow; other questions are text', async () => {
    await openLanding();
    expect(screen.getByRole('link', { name: /won.t refund a faulty product/i })).toHaveAttribute('href', '/start');
    expect(screen.getByText('Can I say what I think?').closest('a')).toBeNull();
  });

  it('has no links into the research app or to Constitution pages', async () => {
    await openLanding();
    const internal = hrefs().filter((h) => !/^https?:\/\//.test(h));
    expect(internal.filter((h) => h.startsWith('#/') || h.includes('constitution'))).toEqual([]);
    expect(new Set(internal)).toEqual(new Set(['#main', '/', '/start']));
  });

  it('opens external links only as source citations, without a referrer', async () => {
    await openLanding();
    const external = screen.getAllByRole('link').filter((a) => /^https?:\/\//.test(a.getAttribute('href')));
    expect(external.length).toBeGreaterThan(0);
    for (const link of external) {
      expect(link).toHaveClass('hp-cite-link');
      expect(link.getAttribute('rel')).toContain('noreferrer');
    }
  });

  it('names Articles without linking them', async () => {
    await openLanding();
    expect(screen.getAllByText(/Article 19\(1\)\(a\)/).length).toBeGreaterThan(0);
    expect(screen.queryByRole('link', { name: /Article 19/ })).toBeNull();
  });

  it('keeps the disclaimer in the footer (FR14)', async () => {
    await openLanding();
    expect(screen.getByTestId('disclaimer')).toHaveTextContent(DISCLAIMER);
  });

  it('has no axe violations at serious or critical level', async () => {
    const { container } = await openLanding();
    // Colour contrast needs layout, which jsdom does not do; the E2E suite checks it in a browser.
    const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    const serious = result.violations.filter((v) => ['serious', 'critical'].includes(v.impact));
    expect(serious.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  }, 60000); // axe over the whole story takes several seconds in jsdom
});

describe('landing page in the product frame', () => {
  it('sets the document title', async () => {
    document.title = 'What happened? | Nyayam';
    await openLanding();
    expect(document.title).toBe('Nyayam');
  });

  it('can take focus at its first heading after an in-app navigation', async () => {
    await openLanding();
    expect(screen.getByRole('heading', { level: 1 })).toHaveAttribute('tabindex', '-1');
  });
});

describe('the opening centrepiece (DEC-066)', () => {
  it('is decorative, with the real Preamble page as its still image until WebGL starts', async () => {
    await openLanding();
    const hero = document.querySelector('.hp-hero');
    expect(hero).toHaveAttribute('aria-hidden', 'true');
    const still = hero.querySelector('img');
    expect(still).toHaveAttribute('alt', '');
    expect(still.getAttribute('src')).toMatch(/manuscript-preamble/);
    expect(hero).not.toHaveAttribute('data-live'); // jsdom: no WebGL, nothing started
  });
});

describe('the Lion Capital beside the six lines (DEC-066)', () => {
  it('stands in the same row as the lines, as content with a description', async () => {
    await openLanding();
    const row = document.querySelector('.hp-bridge-arc');
    expect(row.querySelector('.hp-arc')).not.toBeNull();
    const figure = row.querySelector('figure.hp-stambh');
    expect(figure).not.toBeNull();
    const img = screen.getByRole('img', { name: /lion capital from sarnath/i });
    expect(figure).toContainElement(img);
    expect(img.getAttribute('alt')).toMatch(/bell-shaped lotus base/);
    expect(figure.querySelector('canvas')).toHaveAttribute('aria-hidden', 'true');
    expect(figure.querySelector('.hp-stambh-object')).not.toHaveAttribute('data-live'); // jsdom: no WebGL
  });

  it('is labelled as the museum object and credits the photograph under its licence', async () => {
    await openLanding();
    const label = document.querySelector('.hp-stambh figcaption');
    expect(label).toHaveTextContent('The Lion Capital, Sarnath, Mauryan period, about 250 BCE. Sarnath Museum.');
    const credit = screen.getByRole('link', { name: 'Photograph: Chrisi1964, CC BY-SA 4.0' });
    expect(label).toContainElement(credit);
    expect(credit).toHaveAttribute('href', 'https://commons.wikimedia.org/wiki/File:Sarnath_capital.jpg');
    expect(credit.getAttribute('rel')).toContain('noreferrer');
  });
});
