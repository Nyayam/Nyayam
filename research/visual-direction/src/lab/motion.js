// Reduced motion for the research lab: the device setting OR the lab's own toggle (remembered per viewer).
// Every concept reads `useReducedMotion()`; GSAP and three.js transitions become instant when it is true.
import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const KEY = 'nyayam-lab.reduceMotion';
const QUERY = '(prefers-reduced-motion: reduce)';

function readToggle() {
  try {
    return window.localStorage.getItem(KEY) === 'on';
  } catch {
    return false;
  }
}

export const MotionContext = createContext({ reduced: false, system: false, toggle: false, setToggle: () => {} });

export function useMotionState() {
  const [system, setSystem] = useState(() => typeof window.matchMedia === 'function' && window.matchMedia(QUERY).matches);
  const [toggle, setToggleState] = useState(readToggle);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const q = window.matchMedia(QUERY);
    const on = () => setSystem(q.matches);
    q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
  }, []);
  const reduced = system || toggle;
  useEffect(() => {
    document.documentElement.dataset.reducedMotion = reduced ? 'true' : 'false';
  }, [reduced]);
  return useMemo(
    () => ({
      reduced,
      system,
      toggle,
      setToggle(on) {
        try {
          if (on) window.localStorage.setItem(KEY, 'on');
          else window.localStorage.removeItem(KEY);
        } catch {
          /* storage unavailable: lasts for this page view */
        }
        setToggleState(on);
      },
    }),
    [reduced, system, toggle],
  );
}

export const useReducedMotion = () => useContext(MotionContext).reduced;
export const useMotionPreference = () => useContext(MotionContext);
