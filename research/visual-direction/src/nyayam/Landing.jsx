// Nyayam has one landing page: the product's (frontend/src/landing; DEC-065, DEC-066), with the lit Preamble in the
// opening, the hand-written page lifting into print, and the Lion Capital beside the six lines. The lab shows that
// page itself, from the product's own files, so there is never a second version to drift. The lab's earlier copy
// ("The Hand and the Word" as approved on 7 Oct 2026) was removed on 21 Nov 2026; it is in git history.
//
// Adapters, nothing else: the page reads reduced motion from the product's context, given here the lab's own setting
// (system or the lab's switch); and its links use react-router, given here a hash router like the lab's.
import { useEffect } from 'react';
import { HashRouter, useLocation } from 'react-router';
import LandingPage from '../../../../frontend/src/landing/LandingPage.jsx';
import { MotionPreferenceContext } from '../../../../frontend/src/motion/preference.js';
import { useMotionPreference } from '../lab/motion.js';

/** react-router moves the hash with pushState, which fires no hashchange; the lab's router listens for one. */
function TellTheLab() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (pathname !== '/') window.dispatchEvent(new HashChangeEvent('hashchange'));
  }, [pathname]);
  return null;
}

export default function Landing() {
  const motion = useMotionPreference();
  return (
    <MotionPreferenceContext.Provider value={motion}>
      <HashRouter>
        <LandingPage />
        <TellTheLab />
      </HashRouter>
    </MotionPreferenceContext.Provider>
  );
}
