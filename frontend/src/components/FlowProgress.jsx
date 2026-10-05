import { FLOW_STEPS } from '../flow/state.js';
import { CheckIcon } from './icons.jsx';

const SUMMARIES = ['Tell us what happened', 'Check the situation', 'A few short questions', 'Your step-by-step route'];

/**
 * Where the citizen is in the flow. One list, two layouts:
 * - below lg, a four-part path above the content (bars + labels);
 * - from lg, a vertical rail in the left column (nodes, connectors, summaries and "You are here"), the
 *   visual language the journey rail of W05-08 extends.
 *
 * The stage is always given in text ("Step n of 4", "You are here") and by aria-current="step"; colour and
 * movement repeat it and never carry it alone. The shell keeps this component mounted across pages, so when
 * the stage changes the fill and the marker move (CSS transitions, --duration-enter-exit 240 ms, the M0
 * "highlighting the current step" use; instant under reduced motion). `current` is -1 before the flow starts.
 */
export default function FlowProgress({ current }) {
  const started = current >= 0;
  return (
    <section aria-label="Progress" className={started ? '' : 'hidden lg:block'}>
      <p className="mb-2 text-sm text-ink-muted lg:mb-5">
        {started ? `Step ${current + 1} of ${FLOW_STEPS.length}` : 'Your path'}
      </p>
      <ol className="grid grid-cols-4 gap-1.5 lg:block">
        {FLOW_STEPS.map((label, index) => {
          const state = index < current ? 'done' : index === current ? 'current' : 'upcoming';
          const last = index === FLOW_STEPS.length - 1;
          return (
            <li
              key={label}
              aria-current={state === 'current' ? 'step' : undefined}
              className="relative min-w-0 lg:flex lg:gap-3 lg:pb-7 lg:last:pb-0"
            >
              {/* Phone and tablet: a bar per stage. */}
              <span aria-hidden="true" className="block h-1 overflow-hidden rounded-chip bg-border lg:hidden">
                <span
                  className={`block h-full origin-left transition-[scale,background-color] duration-(--duration-enter-exit) ease-standard ${
                    state === 'upcoming' ? 'scale-x-0' : 'scale-x-100'
                  } ${state === 'current' ? 'bg-saffron' : 'bg-navy'}`}
                />
              </span>

              {/* Desktop: a node and the connector to the next stage. */}
              <span aria-hidden="true" className="relative hidden shrink-0 lg:block">
                <span
                  className={`flex size-6 items-center justify-center rounded-chip border-2 transition-[background-color,border-color] duration-(--duration-enter-exit) ease-standard ${
                    state === 'done'
                      ? 'border-navy bg-navy text-white'
                      : state === 'current'
                        ? 'border-saffron bg-surface'
                        : 'border-ink-muted bg-surface'
                  }`}
                >
                  {state === 'done' && <CheckIcon />}
                  {state === 'current' && <span className="size-2.5 rounded-chip bg-saffron" />}
                </span>
                {!last && (
                  <span className="absolute left-[11px] top-7 h-[calc(100%+0.25rem)] w-0.5 overflow-hidden bg-border">
                    <span
                      className={`block h-full origin-top bg-navy transition-[scale] duration-(--duration-enter-exit) ease-standard ${
                        state === 'done' ? 'scale-y-100' : 'scale-y-0'
                      }`}
                    />
                  </span>
                )}
              </span>

              <span className="mt-1.5 block min-w-0 lg:mt-0">
                <span
                  className={`block text-sm leading-tight lg:text-body ${
                    state === 'current' ? 'font-semibold text-ink' : 'text-ink-muted'
                  }`}
                >
                  {label}
                </span>
                <span className="hidden text-sm text-ink-muted lg:block">{SUMMARIES[index]}</span>
                {state === 'current' && (
                  <span className="mt-1 hidden text-sm font-semibold text-saffron-text lg:block">You are here</span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
