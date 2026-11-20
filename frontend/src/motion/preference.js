// Reduced-motion preference (W02-08; UX constraint C5, baseline U14).
//
// Effective preference = the operating-system setting OR the in-app toggle. The toggle can only add
// reduction; it never turns motion back on when the device asks for less. The toggle is remembered in
// localStorage (a per-viewer convenience); every storage access is guarded because storage can be
// unavailable (private windows, blocked site data).
import { createContext, useContext } from 'react';

export const STORAGE_KEY = 'ks.reduceMotion';
export const SYSTEM_QUERY = '(prefers-reduced-motion: reduce)';

export function readToggle() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'on';
  } catch {
    return false;
  }
}

export function writeToggle(on) {
  try {
    if (on) window.localStorage.setItem(STORAGE_KEY, 'on');
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage unavailable: the choice lasts for this page view only.
  }
}

export function systemPrefersReduced() {
  return typeof window.matchMedia === 'function' && window.matchMedia(SYSTEM_QUERY).matches;
}

export const MotionPreferenceContext = createContext({
  reduced: false,
  system: false,
  toggle: false,
  setToggle: () => {},
});

/** `true` when motion must be reduced (system setting or in-app toggle). */
export function useReducedMotion() {
  return useContext(MotionPreferenceContext).reduced;
}

/** The full preference, for the toggle control. */
export function useMotionPreference() {
  return useContext(MotionPreferenceContext);
}
