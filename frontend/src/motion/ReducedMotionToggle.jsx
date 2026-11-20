import { useId } from 'react';
import { useMotionPreference } from './preference.js';

/**
 * In-app "Reduce motion" switch (UX constraint C5). A native checkbox (DEC-049: native primitives), a
 * 44 px target, and a visible explanation when the device setting already reduces motion.
 */
export default function ReducedMotionToggle() {
  const { system, toggle, setToggle } = useMotionPreference();
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div className="flex flex-wrap items-center gap-x-3">
      <label htmlFor={id} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-ink">
        <input
          id={id}
          type="checkbox"
          className="size-5 accent-navy"
          checked={system || toggle}
          disabled={system}
          aria-describedby={system ? hintId : undefined}
          onChange={(event) => setToggle(event.target.checked)}
        />
        Reduce motion
      </label>
      {system && (
        <span id={hintId} className="text-sm text-ink-muted">
          Your device setting already reduces motion.
        </span>
      )}
    </div>
  );
}
