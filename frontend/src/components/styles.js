// Shared visual primitives (W03-10): one place for the classes that buttons, links, fields, choices and
// panels use, so every screen draws from the same system. Values come from the tokens in src/index.css.
//
// Motion here is CSS only and uses the motion tokens: colour feedback in --duration-feedback (120 ms) and a
// 0.96 press scale. Under reduced motion every transition is instant (src/index.css).

const PRESSABLE =
  'transition-[background-color,border-color,color,scale] duration-(--duration-feedback) ease-standard active:scale-[0.96]';

const BUTTON_BASE =
  'inline-flex min-h-target w-full items-center justify-center gap-2 rounded-control px-5 py-2 text-center font-semibold ' +
  `sm:w-auto disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 ${PRESSABLE}`;

export const BUTTON = {
  /** One per screen: the action that moves the citizen forward. */
  primary: `${BUTTON_BASE} bg-navy text-white hover:bg-navy-strong`,
  /** The alternative to the primary action. */
  secondary: `${BUTTON_BASE} border border-ink-muted bg-surface text-navy hover:bg-surface-muted`,
};

/** An inline text link (inside a sentence, or a quiet action below a form). */
export const TEXT_LINK =
  'font-medium text-navy underline decoration-1 underline-offset-4 transition-[text-decoration-thickness] hover:decoration-2';

/** Multi-line text input. The boundary is ink-muted (3:1 on every surface, WCAG 1.4.11). */
export const FIELD =
  'block w-full resize-y rounded-control border border-ink-muted bg-surface px-4 py-3 text-body text-ink ' +
  'transition-[border-color] duration-(--duration-feedback) aria-invalid:border-2 aria-invalid:border-danger';

/** A choice row: border and tint change with the selection; the filled radio carries it too. */
export const CHOICE =
  'relative flex items-start gap-3 rounded-control border border-ink-muted bg-surface px-4 py-3 ' +
  'transition-[background-color,border-color,box-shadow] duration-(--duration-feedback) ease-standard ' +
  'hover:border-navy has-checked:border-navy has-checked:bg-surface-selected has-checked:ring-1 has-checked:ring-navy';

/** A quiet panel that groups related content (no shadow: structure, not elevation). */
export const PANEL = 'rounded-card border border-border bg-surface p-5';

/** Page title: the type scale's title step, display size from the lg breakpoint. */
export const TITLE =
  'text-title font-semibold tracking-tight text-navy text-balance outline-none lg:text-display';

/** The paragraph under a page title: one step larger, muted, no single-word last line. */
export const LEAD = 'text-section text-ink-muted text-pretty';

/** Section heading inside a page. */
export const HEADING = 'text-section font-semibold text-ink';
