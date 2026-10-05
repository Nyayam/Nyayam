import { useEffect, useRef } from 'react';
import { AlertIcon, CheckIcon, ShieldIcon } from './icons.jsx';

const TONES = {
  // Information sits on a recessed tint without a border; a failure keeps a danger outline on white, so the
  // two never look alike, and neither looks like an input.
  privacy: { icon: ShieldIcon, frame: 'bg-sunken', mark: 'text-navy' },
  error: { icon: AlertIcon, frame: 'bg-surface shadow-[inset_0_0_0_1.5px_var(--color-danger)]', mark: 'text-danger' },
  success: { icon: CheckIcon, frame: 'bg-sunken', mark: 'text-navy' },
};

/**
 * A short message with an icon, in one of three tones. The icon repeats the tone; the text carries the
 * meaning. `alert` makes it an urgent announcement that also takes focus when it appears, for failures:
 * the button the citizen pressed was disabled while the request ran, so focus would otherwise be lost.
 */
export default function Notice({ tone = 'privacy', alert = false, className = '', children, ...rest }) {
  const ref = useRef(null);
  useEffect(() => {
    if (alert) ref.current?.focus();
  }, [alert]);
  const { icon: Icon, frame, mark } = TONES[tone];
  return (
    <div
      ref={ref}
      role={alert ? 'alert' : undefined}
      tabIndex={alert ? -1 : undefined}
      className={`flex items-start gap-3 rounded-control px-4 py-3.5 text-ink ${frame} ${className}`}
      {...rest}
    >
      <span className={`flex pt-0.5 ${mark}`}>
        <Icon />
      </span>
      <div className="min-w-0 text-pretty">{children}</div>
    </div>
  );
}
