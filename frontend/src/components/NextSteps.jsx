import { useId } from 'react';

/**
 * A vertical thread of stages: the first is where the citizen goes next (a thread node), the rest are ahead
 * (quiet nodes). Used for "What happens next"; the same structure becomes the step-by-step route in W05-08.
 * Order is information here, so it is an ordered list with the stage in text.
 *
 * `steps`: [{ title, body, data-copy? }].
 */
export default function NextSteps({ title, steps }) {
  const id = useId();
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="text-section font-semibold text-ink">
        {title}
      </h2>
      <ol aria-labelledby={id} className="mt-5">
        {steps.map((step, index) => {
          const next = index === 0;
          const last = index === steps.length - 1;
          return (
            <li key={step.title} className="relative flex gap-4 pb-7 last:pb-0">
              <span aria-hidden="true" className="relative flex w-6 shrink-0 justify-center">
                <span
                  className={`relative z-10 mt-0.5 rounded-chip ${
                    next ? 'size-5 bg-surface shadow-[0_0_0_2px_var(--color-thread)]' : 'size-3 mt-1.5 bg-canvas shadow-[0_0_0_2px_var(--color-control)]'
                  }`}
                >
                  {next && <span className="absolute inset-1 rounded-chip bg-thread" />}
                </span>
                {!last && <span className="absolute top-6 bottom-0 w-0.5 bg-line" />}
              </span>
              <div className="min-w-0">
                <p className={`font-semibold ${next ? 'text-ink' : 'text-ink-muted'}`}>
                  {step.title}
                  {next && <span className="ms-2 rounded-chip bg-thread-tint px-2 py-0.5 text-xs font-semibold text-saffron-text">Next</span>}
                </p>
                <p className="mt-1 text-ink-muted text-pretty" data-copy={step.draft ? 'draft' : undefined}>
                  {step.body}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
