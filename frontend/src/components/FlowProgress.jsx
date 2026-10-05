import { FLOW_STEPS } from '../flow/state.js';

/**
 * Where the citizen is in the flow: "Step n of 4" in text, the current stage marked with aria-current="step",
 * and a four-part path above the labels (done: navy, current: saffron, upcoming: border). The colours repeat
 * what the text says; they never carry it alone. This grows into the journey rail of W05-08.
 */
export default function FlowProgress({ current }) {
  return (
    <section aria-label="Progress" className="mx-auto w-full max-w-2xl px-4 pb-3">
      <p className="mb-2 text-sm text-ink-muted">
        Step {current + 1} of {FLOW_STEPS.length}
      </p>
      <ol className="grid grid-cols-4 gap-1.5">
        {FLOW_STEPS.map((label, index) => {
          const state = index < current ? 'done' : index === current ? 'current' : 'upcoming';
          return (
            <li key={label} aria-current={state === 'current' ? 'step' : undefined} className="min-w-0">
              <span
                aria-hidden="true"
                className={`block h-1 rounded-chip ${
                  state === 'done' ? 'bg-navy' : state === 'current' ? 'bg-saffron' : 'bg-border'
                }`}
              />
              <span
                className={`mt-1.5 block text-sm leading-tight ${
                  state === 'current' ? 'font-semibold text-ink' : 'text-ink-muted'
                }`}
              >
                {label}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
