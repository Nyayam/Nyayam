import { useId, useRef, useState } from 'react';
import { BUTTON } from './buttonStyles.js';
import { AlertIcon } from './icons.jsx';

export const NONE_OF_THESE = 'none';

/**
 * One choice from a list, as a native radio group in a <fieldset> (native primitives, DEC-049). Every option
 * stays visible; nothing is pre-selected; the selected one shows a filled radio, a navy border and a tint, so
 * the state never depends on colour alone. Submitting without a choice shows an error and focuses the first
 * option. The group is named by `labelledBy` (an existing heading) or by its own `legend` heading.
 *
 * `options`: [{ value, label, description? }]. `onSubmit(value)` receives the chosen value, or null for
 * "None of these" when `noneOfThese` is set.
 */
export default function ChoiceForm({
  labelledBy,
  legend,
  legendRef,
  options,
  noneOfThese = true,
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
  const all = noneOfThese ? [...options, { value: NONE_OF_THESE, label: 'None of these' }] : options;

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
    <form onSubmit={submit} noValidate className="space-y-6">
      <fieldset aria-labelledby={labelledBy} aria-describedby={missing ? errorId : undefined}>
        {legend && (
          <legend className="mb-3">
            <h2 ref={legendRef} tabIndex={-1} className="text-step font-semibold text-ink outline-none">
              {legend}
            </h2>
          </legend>
        )}
        {missing && (
          <p id={errorId} className="mb-3 flex items-start gap-2 font-medium text-danger">
            <AlertIcon />
            Choose an option to continue.
          </p>
        )}
        <div className="space-y-2">
          {all.map((option, index) => {
            const optionId = `${id}-${index}`;
            return (
              <div
                key={option.value}
                className="relative flex items-start gap-3 rounded-control border border-ink-muted bg-surface px-4 py-3 has-checked:border-navy has-checked:bg-surface-selected has-checked:ring-1 has-checked:ring-navy"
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
                  className="relative z-10 mt-0.5 size-5 shrink-0 accent-navy"
                />
                <div className="min-w-0">
                  {/* The label stretches over the whole row, so the row is one 44 px+ target. */}
                  <label
                    htmlFor={optionId}
                    className="font-medium text-ink after:absolute after:inset-0 after:cursor-pointer after:content-['']"
                  >
                    {option.label}
                  </label>
                  {option.description && (
                    <p id={`${optionId}-description`} className="mt-0.5 text-sm text-ink-muted">
                      {option.description}
                    </p>
                  )}
                </div>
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
