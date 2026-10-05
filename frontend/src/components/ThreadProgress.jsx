import { FLOW_STEPS } from '../flow/state.js';
import { CheckIcon } from './icons.jsx';

/**
 * The journey thread: where the citizen is, where they have been, what comes next. A line with four nodes;
 * the travelled part is the thread colour, the rest is a quiet line. Every state is also text: "Step n of 4",
 * "You are here", and "Done"/"Next" for screen readers; aria-current="step" marks the current stage.
 *
 * Phones show the nodes and the current stage's name; from md every stage is labelled. The shell keeps this
 * mounted across pages, so on a stage change the thread fills to the next node (CSS, 240 ms enter-exit
 * token, the M0 "highlighting the current step" use; instant under reduced motion). W05-08 turns the same
 * thread vertical for the step-by-step route.
 */
export default function ThreadProgress({ current }) {
  return (
    <section aria-label="Progress" className="w-full md:w-[34rem]">
      <p className="mb-2 text-sm font-medium text-ink md:mb-1 md:text-xs md:font-normal md:text-ink-muted">
        <span>
          Step {current + 1} of {FLOW_STEPS.length}
        </span>
        <span className="md:hidden">: {FLOW_STEPS[current]}</span>
      </p>
      <ol className="grid grid-cols-4">
        {FLOW_STEPS.map((label, index) => {
          const state = index < current ? 'done' : index === current ? 'current' : 'upcoming';
          const last = index === FLOW_STEPS.length - 1;
          return (
            <li key={label} aria-current={state === 'current' ? 'step' : undefined} className="relative min-w-0">
              <span aria-hidden="true" className="relative flex h-6 items-center">
                {/* The line to the next node: travelled (thread) or ahead (quiet). */}
                {!last && (
                  <span className="absolute inset-x-0 start-3 top-1/2 h-0.5 -translate-y-1/2 overflow-hidden rounded-chip bg-line">
                    <span
                      className={`block h-full origin-left bg-thread transition-[scale] duration-(--duration-enter-exit) ease-standard rtl:origin-right ${
                        state === 'done' ? 'scale-x-100' : 'scale-x-0'
                      }`}
                    />
                  </span>
                )}
                <span
                  className={`relative z-10 flex items-center justify-center rounded-chip transition-[background-color,box-shadow,width,height] duration-(--duration-enter-exit) ease-standard ${
                    state === 'done'
                      ? 'size-5 bg-thread text-white'
                      : state === 'current'
                        ? 'size-6 bg-surface shadow-[0_0_0_2px_var(--color-thread)]'
                        : 'size-3 bg-surface shadow-[0_0_0_2px_var(--color-control)]'
                  }`}
                >
                  {state === 'done' && <CheckIcon />}
                  {state === 'current' && <span className="size-2.5 rounded-chip bg-thread" />}
                </span>
              </span>
              {/* One label per stage: visible from md, read by screen readers everywhere. */}
              <span
                className={`sr-only md:not-sr-only md:mt-1.5 md:block md:pe-2 md:text-sm md:leading-tight ${
                  state === 'current' ? 'md:font-semibold md:text-ink' : 'md:text-ink-muted'
                }`}
              >
                {label}
              </span>
              <span className="sr-only">
                {state === 'current' ? 'You are here' : state === 'done' ? 'Done' : 'Next'}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
