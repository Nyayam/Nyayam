// Motion tokens (W02-08): one motion language, from the approved class table
// (MEP §11.2; INTERACTIVE_UX_FEASIBILITY_REPORT §13.5). Durations are in milliseconds; `limit` is the
// class maximum that T-MO-03 checks. The CSS custom properties in src/index.css mirror these values,
// and a test keeps the two in sync.

/** Cubic-bézier easings: arrive decelerating, leave accelerating, move with the standard curve. */
export const EASING = Object.freeze({
  standard: [0.2, 0, 0, 1],
  decelerate: [0, 0, 0, 1],
  accelerate: [0.3, 0, 1, 1],
  easeOut: [0.25, 1, 0.5, 1],
  easeInOut: [0.45, 0, 0.55, 1],
});

/**
 * Motion classes. Only these exist; a component picks a class, never a raw duration.
 * `explain` needs a separate approval (M1, Gate 4 + comprehension study) and is citizen-triggered only.
 */
export const MOTION = Object.freeze({
  feedback: { duration: 120, limit: 150, easing: 'easeOut', tool: 'css' },
  reveal: { duration: 200, exitDuration: 180, limit: 240, easing: 'decelerate', exitEasing: 'accelerate' },
  enterExit: { duration: 240, stagger: 30, limit: 400, easing: 'standard' },
  focus: { duration: 300, limit: 350, spring: { stiffness: 400, damping: 40, mass: 1 } }, // damping ratio 1: no bounce
  branch: { duration: 260, limit: 300, easing: 'easeInOut' },
  explain: { duration: 400, limit: 450, maxBeats: 5, easing: 'easeInOut' },
  completion: { duration: 360, limit: 400, easing: 'easeOut' },
});

/** Damping ratio of a spring; 1 means critically damped (no overshoot). */
export function dampingRatio({ stiffness, damping, mass = 1 }) {
  return damping / (2 * Math.sqrt(stiffness * mass));
}

/**
 * Framer Motion transition for a class. With reduced motion every transition is instant, so the same
 * content appears in the same state without movement (U14, T-MO-01).
 */
export function transitionFor(name, { reduced = false, exit = false } = {}) {
  const cls = MOTION[name];
  if (!cls) throw new Error(`Unknown motion class "${name}"`);
  if (reduced) return { duration: 0 };
  if (cls.spring) return { type: 'spring', bounce: 0, ...cls.spring };
  const duration = exit && cls.exitDuration ? cls.exitDuration : cls.duration;
  const easing = exit && cls.exitEasing ? cls.exitEasing : cls.easing;
  return { duration: duration / 1000, ease: EASING[easing] };
}
