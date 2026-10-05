// Shared visual primitives (W03-10, direction 2). Every screen draws from these classes; values come from the
// tokens in src/index.css. Two voices: display serif for meaning and story (titles, the citizen's words,
// situation names), system sans for the interface.
//
// Motion here is CSS only and uses the motion tokens: colour and elevation feedback in --duration-feedback
// (120 ms) and a 0.96 press scale. Under reduced motion every transition is instant (src/index.css).

/** Page container: the width every page aligns to. */
export const CONTAINER = 'mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-10';

const PRESSABLE =
  'transition-[background-color,border-color,color,box-shadow,scale] duration-(--duration-feedback) ease-standard active:scale-[0.96]';

const BUTTON_BASE =
  'inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-chip px-6 py-2.5 text-center text-body font-semibold ' +
  `sm:w-auto disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 ${PRESSABLE}`;

export const BUTTON = {
  /** One per screen: the action that moves the citizen forward. */
  primary: `${BUTTON_BASE} bg-navy text-white shadow-rest hover:bg-navy-strong hover:shadow-lift`,
  /** The alternative to the primary action: quiet, on the surface. */
  secondary: `${BUTTON_BASE} bg-surface text-navy shadow-rest ring-1 ring-control/60 hover:ring-navy`,
};

/** An inline text link (inside a sentence, or a quiet action beside a button). */
export const TEXT_LINK =
  'font-medium text-navy underline decoration-1 underline-offset-4 [text-underline-position:from-font] hover:decoration-2';

/** Hero line on a night ground (welcome). */
export const HERO = 'font-display text-hero-sm font-semibold tracking-tight text-balance text-on-night sm:text-hero';

/** Page title: display serif, the screen's main idea. */
export const TITLE =
  'font-display text-headline-sm font-semibold tracking-tight text-balance text-navy outline-none lg:text-headline';

/** The paragraph under a title. */
export const LEAD = 'text-lead text-ink-muted text-pretty';

/** Section heading (sans): structure inside a page. */
export const HEADING = 'text-section font-semibold text-ink';

/** Section heading with editorial weight (serif), for the big moments of a page. */
export const SECTION_TITLE = 'font-display text-step font-semibold tracking-tight text-navy text-balance sm:text-[1.625rem] sm:leading-tight';

/** The primary surface: raised, generous radius. */
export const SHEET = 'rounded-sheet bg-surface shadow-sheet';

/** A raised tile at rest. */
export const TILE = 'rounded-tile bg-surface shadow-rest';
