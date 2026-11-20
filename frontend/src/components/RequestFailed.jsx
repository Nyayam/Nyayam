import { useEffect, useRef } from 'react';
import { AlertIcon } from './icons.jsx';

/**
 * A request that could not be made: what happened and how to recover. It takes focus when it appears, so
 * keyboard and screen-reader users land on it (the button they pressed was disabled while the request ran).
 */
export default function RequestFailed({ children }) {
  const ref = useRef(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div
      ref={ref}
      role="alert"
      tabIndex={-1}
      className="flex items-start gap-2 rounded-control border border-danger bg-surface p-4 text-ink"
    >
      <span className="text-danger">
        <AlertIcon />
      </span>
      <div>{children}</div>
    </div>
  );
}
