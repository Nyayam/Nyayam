// First-use disclaimer state (E6-8, FR14). The acknowledgement lasts for the browser session
// (sessionStorage, DEC-047); every storage access is guarded because storage can be unavailable.
import { createContext, useContext } from 'react';

export const DISCLAIMER_SEEN_KEY = 'nyayam.disclaimerSeen';

export function readSeen() {
  try {
    return window.sessionStorage.getItem(DISCLAIMER_SEEN_KEY) === 'yes';
  } catch {
    return false;
  }
}

export function writeSeen() {
  try {
    window.sessionStorage.setItem(DISCLAIMER_SEEN_KEY, 'yes');
  } catch {
    // Storage unavailable: the acknowledgement lasts for this page view only.
  }
}

export const DisclaimerContext = createContext({ seen: false, acknowledge: () => {} });

export const useDisclaimer = () => useContext(DisclaimerContext);
