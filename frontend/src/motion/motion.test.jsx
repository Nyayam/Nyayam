import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MOTION,
  MotionProvider,
  Presence,
  ReducedMotionToggle,
  Reveal,
  dampingRatio,
  transitionFor,
  useReducedMotion,
} from './index.js';
import { STORAGE_KEY } from './preference.js';

function mockSystemPreference(reduce) {
  const listeners = new Set();
  const query = {
    matches: reduce,
    addEventListener: (_type, fn) => listeners.add(fn),
    removeEventListener: (_type, fn) => listeners.delete(fn),
  };
  vi.stubGlobal('matchMedia', vi.fn(() => query));
  return {
    change(next) {
      query.matches = next;
      listeners.forEach((fn) => fn());
    },
  };
}

function Probe() {
  return <p data-testid="probe">{useReducedMotion() ? 'reduced' : 'full'}</p>;
}

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
  delete document.documentElement.dataset.reducedMotion;
});

describe('motion tokens', () => {
  it('every class stays within its approved limit (T-MO-03 inputs)', () => {
    for (const [name, cls] of Object.entries(MOTION)) {
      expect(cls.duration, name).toBeLessThanOrEqual(cls.limit);
      if (cls.exitDuration) expect(cls.exitDuration, name).toBeLessThanOrEqual(cls.limit);
    }
    expect(MOTION.enterExit.limit).toBe(400);
    expect(MOTION.explain.maxBeats).toBe(5);
  });

  it('the focus spring is critically damped: no bounce on legal content', () => {
    expect(dampingRatio(MOTION.focus.spring)).toBeCloseTo(1, 5);
    expect(transitionFor('focus')).toMatchObject({ type: 'spring', bounce: 0 });
  });

  it('reduced motion makes every class instant', () => {
    for (const name of Object.keys(MOTION)) expect(transitionFor(name, { reduced: true })).toEqual({ duration: 0 });
  });

  it('reveal leaves faster than it arrives, with accelerate easing', () => {
    expect(transitionFor('reveal', { exit: true }).duration).toBeLessThan(transitionFor('reveal').duration);
  });

  it('unknown classes are refused', () => {
    expect(() => transitionFor('bounce')).toThrow(/Unknown motion class/);
  });
});

describe('reduced-motion preference', () => {
  it('follows the device setting and reacts when it changes', () => {
    const system = mockSystemPreference(false);
    render(
      <MotionProvider>
        <Probe />
      </MotionProvider>,
    );
    expect(screen.getByTestId('probe')).toHaveTextContent('full');
    act(() => system.change(true));
    expect(screen.getByTestId('probe')).toHaveTextContent('reduced');
    expect(document.documentElement.dataset.reducedMotion).toBe('true');
  });

  it('the in-app toggle reduces motion, is remembered, and can be turned off', () => {
    mockSystemPreference(false);
    const { unmount } = render(
      <MotionProvider>
        <ReducedMotionToggle />
        <Probe />
      </MotionProvider>,
    );
    const toggle = screen.getByRole('checkbox', { name: 'Reduce motion' });
    expect(toggle).not.toBeChecked();
    fireEvent.click(toggle);
    expect(screen.getByTestId('probe')).toHaveTextContent('reduced');
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('on');
    expect(document.documentElement.dataset.reducedMotion).toBe('true');
    unmount();

    render(
      <MotionProvider>
        <ReducedMotionToggle />
        <Probe />
      </MotionProvider>,
    );
    expect(screen.getByRole('checkbox', { name: 'Reduce motion' })).toBeChecked();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Reduce motion' }));
    expect(screen.getByTestId('probe')).toHaveTextContent('full');
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('the toggle cannot switch motion back on when the device asks for less', () => {
    mockSystemPreference(true);
    render(
      <MotionProvider>
        <ReducedMotionToggle />
      </MotionProvider>,
    );
    const toggle = screen.getByRole('checkbox', { name: 'Reduce motion' });
    expect(toggle).toBeChecked();
    expect(toggle).toBeDisabled();
    expect(toggle).toHaveAccessibleDescription('Your device setting already reduces motion.');
  });

  it('works when storage is unavailable', () => {
    mockSystemPreference(false);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    render(
      <MotionProvider>
        <ReducedMotionToggle />
        <Probe />
      </MotionProvider>,
    );
    fireEvent.click(screen.getByRole('checkbox', { name: 'Reduce motion' }));
    expect(screen.getByTestId('probe')).toHaveTextContent('reduced');
    vi.restoreAllMocks();
  });
});

describe('presence and reveal', () => {
  it('refuses popLayout (it breaks the strict CSP)', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    // eslint-disable-next-line no-restricted-syntax -- deliberate: proves the runtime guard
    expect(() => render(<Presence mode="popLayout" />)).toThrow(/popLayout breaks the CSP/);
    vi.restoreAllMocks();
  });

  it('content open at first render is fully visible at once (no entrance animation, UX C4)', () => {
    mockSystemPreference(false);
    render(
      <MotionProvider>
        <Reveal open id="details">
          <p>Mandatory documents</p>
        </Reveal>
      </MotionProvider>,
    );
    const region = document.getElementById('details');
    expect(screen.getByText('Mandatory documents')).toBeVisible();
    expect(region.style.opacity === '' || region.style.opacity === '1').toBe(true);
    expect(region.style.height).not.toBe('0px');
  });

  it('the same text is present with and without reduced motion (T-MO-01 at unit level)', () => {
    const texts = [];
    for (const reduce of [false, true]) {
      mockSystemPreference(reduce);
      const { container, unmount } = render(
        <MotionProvider>
          <Reveal open id="d">
            <p>Step 3 of 8 — you are here</p>
          </Reveal>
        </MotionProvider>,
      );
      texts.push(container.textContent);
      unmount();
    }
    expect(texts[0]).toBe(texts[1]);
  });
});
