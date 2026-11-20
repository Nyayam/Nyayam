import { LazyMotion, MotionConfig } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import {
  MotionPreferenceContext,
  SYSTEM_QUERY,
  readToggle,
  systemPrefersReduced,
  writeToggle,
} from './preference.js';

// Motion's animation features load after the first render in their own chunk (async LazyMotion), so they
// add nothing to the initial citizen bundle beyond the small `m` core (UX report §8; budget DEC-048).
// domMax includes layout animations, needed for the enter/exit/reorder class.
const loadFeatures = () => import('./features.js').then((module) => module.default);

/**
 * Wraps the app once (src/main.jsx). Provides the reduced-motion preference, tells Motion to respect it
 * (`reducedMotion="always"` when reduced, otherwise "user"), and sets `data-reduced-motion` on <html>
 * so CSS transitions stop as well. `strict` makes a stray full `motion.*` component throw in development.
 */
export default function MotionProvider({ children }) {
  const [system, setSystem] = useState(systemPrefersReduced);
  const [toggle, setToggleState] = useState(readToggle);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const query = window.matchMedia(SYSTEM_QUERY);
    const onChange = () => setSystem(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  const reduced = system || toggle;

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = reduced ? 'true' : 'false';
  }, [reduced]);

  const value = useMemo(
    () => ({
      reduced,
      system,
      toggle,
      setToggle: (on) => {
        writeToggle(on);
        setToggleState(on);
      },
    }),
    [reduced, system, toggle],
  );

  return (
    <MotionPreferenceContext.Provider value={value}>
      <LazyMotion features={loadFeatures} strict>
        <MotionConfig reducedMotion={reduced ? 'always' : 'user'}>{children}</MotionConfig>
      </LazyMotion>
    </MotionPreferenceContext.Provider>
  );
}
