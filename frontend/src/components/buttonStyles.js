// Button and link-button classes (W03-10). One primary action per screen; secondary for the alternative.
// 44 px minimum target (UX constraint C8); full width on phones, natural width from the sm breakpoint.
const BASE =
  'inline-flex min-h-target w-full items-center justify-center rounded-control px-5 py-2 text-center ' +
  'font-semibold transition-colors sm:w-auto disabled:cursor-not-allowed disabled:opacity-60';

export const BUTTON = {
  primary: `${BASE} bg-navy text-white hover:bg-navy-strong`,
  secondary: `${BASE} border border-ink-muted bg-surface text-navy hover:bg-surface-muted`,
};

/** An inline text link (navigation inside a sentence or below a form). */
export const TEXT_LINK = 'font-medium text-navy underline decoration-1 underline-offset-4 hover:decoration-2';
