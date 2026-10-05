import { useId, useRef, useState } from 'react';
import SituationIcon from './SituationIcon.jsx';
import { AlertIcon, CheckIcon } from './icons.jsx';
import { BUTTON } from './styles.js';

export const NONE_OF_THESE = 'none';

/**
 * Choosing a situation (E6-2): rich cards over a native radio group in a <fieldset> (native primitives,
 * DEC-049 left open). Each card is one target: its label stretches over it. The radio itself is visually
 * hidden but stays the focusable, announced control; the card shows its focus ring.
 *
 * Every option stays visible and nothing is pre-selected. A selected card changes in four ways at once (a
 * filled check badge, a navy outline, a tint, and a slight lift), so the state never depends on colour.
 * The change is CSS feedback motion (120 ms; the badge scales in from 0.25), instant under reduced motion.
 * Submitting without a choice shows an error and focuses the first option.
 *
 * `options`: [{ value, label, description? }] with life-event ids as values (they pick the icon).
 * `onSubmit(value)` receives the chosen id, or null for "None of these".
 */
export default function SituationChoices({
  labelledBy,
  legend,
  legendRef,
  options,
  columns = options.length >= 3 ? 2 : 1,
  submitLabel = 'Continue',
  pending = false,
  onSubmit,
  children,
}) {
  const id = useId();
  const [value, setValue] = useState('');
  const [missing, setMissing] = useState(false);
  const firstRef = useRef(null);
  const errorId = `${id}-error`;
  const all = [...options, { value: NONE_OF_THESE, label: 'None of these', description: 'Something else happened.' }];

  function submit(event) {
    event.preventDefault();
    if (!value) {
      setMissing(true);
      firstRef.current?.focus();
      return;
    }
    onSubmit(value === NONE_OF_THESE ? null : value);
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-8">
      <fieldset aria-labelledby={labelledBy} aria-describedby={missing ? errorId : undefined}>
        {legend && (
          <legend className="mb-4">
            <h2 ref={legendRef} tabIndex={-1} className="text-step font-semibold text-ink outline-none">
              {legend}
            </h2>
          </legend>
        )}
        {missing && (
          <p id={errorId} className="mb-4 flex items-start gap-2 font-medium text-danger">
            <AlertIcon />
            Choose an option to continue.
          </p>
        )}
        <div className={`grid gap-3 ${columns === 2 ? 'md:grid-cols-2' : ''}`}>
          {all.map((option, index) => {
            const optionId = `${id}-${index}`;
            const isNone = option.value === NONE_OF_THESE;
            return (
              <div
                key={option.value}
                className={`group relative flex items-start gap-4 rounded-tile p-4 pe-12 transition-[background-color,box-shadow,translate] duration-(--duration-feedback) ease-standard sm:p-5 sm:pe-14 ${
                  isNone ? 'bg-transparent shadow-[inset_0_0_0_1px_var(--color-control)]' : 'bg-surface shadow-rest'
                } hover:shadow-lift has-checked:-translate-y-0.5 has-checked:bg-surface-selected has-checked:shadow-[0_0_0_2px_var(--color-navy),var(--shadow-lift)] has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus`}
              >
                <input
                  ref={index === 0 ? firstRef : undefined}
                  id={optionId}
                  type="radio"
                  name={id}
                  value={option.value}
                  checked={value === option.value}
                  onChange={() => {
                    setValue(option.value);
                    setMissing(false);
                  }}
                  aria-describedby={option.description ? `${optionId}-description` : undefined}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`flex size-11 shrink-0 items-center justify-center rounded-chip transition-colors duration-(--duration-feedback) ${
                    isNone ? 'text-ink-muted' : 'bg-sunken text-navy group-has-checked:bg-navy group-has-checked:text-white'
                  }`}
                >
                  <SituationIcon id={isNone ? null : option.value} />
                </span>
                <span className="min-w-0 pt-0.5">
                  {/* The label stretches over the whole card, so the card is one target. */}
                  <label
                    htmlFor={optionId}
                    className="block cursor-pointer font-semibold text-ink after:absolute after:inset-0 after:rounded-tile after:content-['']"
                  >
                    {option.label}
                  </label>
                  {option.description && (
                    <span
                      id={`${optionId}-description`}
                      className="mt-1 block text-sm text-ink-muted text-pretty"
                      data-copy="draft"
                    >
                      {option.description}
                    </span>
                  )}
                </span>
                {/* The radio's visible state: an empty ring, then a filled check badge that scales in. */}
                <span
                  aria-hidden="true"
                  className="absolute end-4 top-4 flex size-6 items-center justify-center rounded-chip shadow-[inset_0_0_0_2px_var(--color-control)] transition-[background-color,box-shadow] duration-(--duration-feedback) group-has-checked:bg-navy group-has-checked:shadow-none sm:end-5 sm:top-5"
                >
                  <span className="flex scale-25 text-white opacity-0 transition-[scale,opacity] duration-(--duration-feedback) ease-standard group-has-checked:scale-100 group-has-checked:opacity-100">
                    <CheckIcon />
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      </fieldset>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <button type="submit" className={BUTTON.primary} disabled={pending}>
          {submitLabel}
        </button>
        {children}
      </div>
    </form>
  );
}
