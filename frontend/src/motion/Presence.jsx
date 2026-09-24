import { AnimatePresence } from 'motion/react';

const ALLOWED_MODES = new Set(['sync', 'wait']);

/**
 * The only way components use AnimatePresence.
 * - `initial` is always false: children present at first render never animate in, so essential content
 *   is visible immediately (UX constraint C4, T-UX-03). Only later additions animate.
 * - `mode="popLayout"` is refused: it injects a <style> element that the strict CSP blocks (UX report §7).
 */
export default function Presence({ mode = 'sync', children, onExitComplete }) {
  if (!ALLOWED_MODES.has(mode)) {
    throw new Error(`Presence mode "${mode}" is not allowed; use "sync" or "wait" (popLayout breaks the CSP).`);
  }
  return (
    <AnimatePresence mode={mode} initial={false} onExitComplete={onExitComplete}>
      {children}
    </AnimatePresence>
  );
}
