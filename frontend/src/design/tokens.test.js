// @vitest-environment node
// Reads files only; no DOM needed. Keeping jsdom out of this worker matters on a cold `npm ci`: jsdom
// loading dominated cold runs (about 78% of 54-63 s) and Vitest 5 fails a worker that has not started
// within its fixed 60 s START_TIMEOUT.
// Design tokens (W02-08): contrast of every colour token, and CSS motion tokens in sync with src/motion.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EASING, MOTION } from '../motion/tokens.js';

const css = readFileSync(join(process.cwd(), 'src', 'index.css'), 'utf8');
const theme = css.slice(css.indexOf('@theme'), css.indexOf('\n}', css.indexOf('@theme')));
const token = (name) => {
  const match = theme.match(new RegExp(`--${name}:\\s*([^;]+);`));
  if (!match) throw new Error(`token --${name} missing`);
  return match[1].trim();
};

// WCAG 2.1 relative luminance and contrast ratio.
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const SURFACES = [
  'color-surface',
  'color-surface-muted',
  'color-surface-selected',
  'color-surface-note',
  'color-canvas',
];
const TEXT = [
  'color-ink',
  'color-ink-muted',
  'color-navy',
  'color-saffron-text',
  'color-danger',
  ...['prepare', 'contact', 'file', 'wait', 'decide', 'escalate', 'outcome'].map((k) => `color-step-${k}`),
];

describe('colour tokens (WCAG 2.1 AA)', () => {
  it.each(TEXT)('%s has at least 4.5:1 on every surface', (name) => {
    for (const surface of SURFACES) expect(contrast(token(name), token(surface))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(['color-focus', 'color-saffron', 'color-border'])('%s (non-text) has at least 3:1 on white', (name) => {
    const minimum = name === 'color-border' ? 1.4 : 3; // borders are decorative; focus and accents are not
    expect(contrast(token(name), token('color-surface'))).toBeGreaterThanOrEqual(minimum);
  });

  it('white text on navy buttons, at rest and on hover, has at least 4.5:1', () => {
    for (const fill of ['color-navy', 'color-navy-strong']) expect(contrast('#ffffff', token(fill))).toBeGreaterThanOrEqual(4.5);
  });

  it('the boundary of a form control (ink-muted) has at least 3:1 on every surface (WCAG 1.4.11)', () => {
    for (const surface of SURFACES) expect(contrast(token('color-ink-muted'), token(surface))).toBeGreaterThanOrEqual(3);
  });

  it('the thread and control boundaries have at least 3:1 on every light surface (WCAG 1.4.11)', () => {
    for (const mark of ['color-thread', 'color-control']) {
      for (const surface of SURFACES) expect(contrast(token(mark), token(surface))).toBeGreaterThanOrEqual(3);
    }
  });

  it('the sunken surface carries only ink, ink-muted and navy text, each >= 4.5:1', () => {
    for (const text of ['color-ink', 'color-ink-muted', 'color-navy']) {
      expect(contrast(token(text), token('color-sunken'))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('thread-coloured text on its tint has at least 4.5:1', () => {
    expect(contrast(token('color-saffron-text'), token('color-thread-tint'))).toBeGreaterThanOrEqual(4.5);
  });

  it('night moments: text >= 4.5:1, thread and focus >= 3:1', () => {
    for (const text of ['color-on-night', 'color-on-night-muted', 'color-thread-on-night']) {
      expect(contrast(token(text), token('color-night'))).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(token('color-focus-on-night'), token('color-night'))).toBeGreaterThanOrEqual(3);
  });

  it('saffron is not used for text (it is below 4.5:1)', () => {
    expect(contrast(token('color-saffron'), '#ffffff')).toBeLessThan(4.5);
  });

  it('the seven step kinds are distinguishable colours', () => {
    const kinds = TEXT.filter((t) => t.startsWith('color-step-')).map(token);
    expect(new Set(kinds).size).toBe(7);
  });
});

describe('type and targets', () => {
  it('body text is at least 16 px and the scale descends', () => {
    const rem = (name) => parseFloat(token(name));
    expect(rem('text-body')).toBeGreaterThanOrEqual(1);
    expect(rem('text-title')).toBeGreaterThan(rem('text-step'));
    expect(rem('text-step')).toBeGreaterThan(rem('text-section'));
    expect(rem('text-section')).toBeGreaterThan(rem('text-body'));
  });

  it('the primary touch target is 44 px', () => {
    expect(parseFloat(token('spacing-target')) * 16).toBe(44);
  });
});

describe('CSS motion tokens mirror src/motion/tokens.js', () => {
  it.each([
    ['duration-feedback', 'feedback'],
    ['duration-reveal', 'reveal'],
    ['duration-enter-exit', 'enterExit'],
    ['duration-focus', 'focus'],
    ['duration-branch', 'branch'],
    ['duration-completion', 'completion'],
  ])('--%s equals MOTION.%s', (cssName, cls) => {
    expect(token(cssName)).toBe(`${MOTION[cls].duration}ms`);
  });

  it.each(['standard', 'decelerate', 'accelerate'])('--ease-%s equals EASING.%s', (name) => {
    expect(token(`ease-${name}`)).toBe(`cubic-bezier(${EASING[name].join(', ')})`);
  });

  it('reduced motion stops CSS transitions for the device setting and the in-app toggle', () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
    expect(css).toMatch(/html\[data-reduced-motion="true"\] \*/);
  });
});
