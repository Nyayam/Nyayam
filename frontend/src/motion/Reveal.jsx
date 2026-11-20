import * as m from 'motion/react-m';
import Presence from './Presence.jsx';
import { useReducedMotion } from './preference.js';
import { transitionFor } from './tokens.js';

/**
 * Reveal class (180–240 ms): the body of a native disclosure. The trigger (a real <button
 * aria-expanded aria-controls={id}>) lives in the component; this only animates the region.
 * Open at first render → shown without animation. Reduced motion → instant.
 */
export default function Reveal({ open, id, className, children }) {
  const reduced = useReducedMotion();
  return (
    <Presence>
      {open && (
        <m.div
          key="reveal"
          id={id}
          className={className}
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1, transition: transitionFor('reveal', { reduced }) }}
          exit={{ height: 0, opacity: 0, transition: transitionFor('reveal', { reduced, exit: true }) }}
          style={{ overflow: 'hidden' }}
        >
          {children}
        </m.div>
      )}
    </Presence>
  );
}
