// The motion module (W02-08; MEP §11.2). Components import motion ONLY from here (ESLint enforces it).
//
// - `m`: lightweight motion components; their features load lazily through MotionProvider.
// - `Presence`: AnimatePresence with initial={false}, "sync" or "wait" only (no popLayout).
// - `Reveal`: the reveal class for disclosures.
// - `transitionFor(class, { reduced })`: the only way to get a duration/easing.
// - GSAP: only approved complex sequences, in ./sequences/, loaded with dynamic import().
export * as m from 'motion/react-m';
export { default as MotionProvider } from './MotionProvider.jsx';
export { default as Presence } from './Presence.jsx';
export { default as Reveal } from './Reveal.jsx';
export { default as ReducedMotionToggle } from './ReducedMotionToggle.jsx';
export { useMotionPreference, useReducedMotion } from './preference.js';
export { EASING, MOTION, dampingRatio, transitionFor } from './tokens.js';
