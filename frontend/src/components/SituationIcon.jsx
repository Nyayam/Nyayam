// Situation icons (W03-10 direction 2): one quiet line icon per supported situation, so a situation is
// recognised before its name is read. Drawn here (no icon font, no external assets: C6), 1.75 px stroke to
// sit beside semibold text, currentColor. Decorative: the situation name always carries the meaning.

const PATHS = {
  // Defective product / refund refused: a parcel.
  CONS: (
    <>
      <path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5v-9Z" />
      <path d="M3.5 7.5 12 12l8.5-4.5M12 12v9" />
      <path d="m7.75 5.25 8.5 4.5" />
    </>
  ),
  // Salary not paid: a pay slip with the rupee sign.
  WAGE: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2.5" />
      <path d="M9 7.5h6M9 10.5h6M11 7.5c2 0 2 3 0 3H9l4.5 5" />
    </>
  ),
  // Tenant security deposit: a home and its key.
  TEN: (
    <>
      <path d="M3.5 11 12 4l8.5 7" />
      <path d="M5.5 9.5V20h6" />
      <circle cx="16" cy="15" r="2.5" />
      <path d="M17.8 16.8 20.5 19.5M19 18.3l1-1" />
    </>
  ),
  // Online fraud / cyber complaint: a phone with a warning.
  CYB: (
    <>
      <rect x="6" y="2.75" width="12" height="18.5" rx="2.5" />
      <path d="M12 8.5v4.5M12 16h.01" />
    </>
  ),
  // Filing a police complaint: a written report.
  POL: (
    <>
      <path d="M14 3H7a2.5 2.5 0 0 0-2.5 2.5v13A2.5 2.5 0 0 0 7 21h10a2.5 2.5 0 0 0 2.5-2.5V8.5L14 3Z" />
      <path d="M14 3v5.5h5.5M8.5 13h7M8.5 16.5h4.5" />
    </>
  ),
  // None of these / something else: an open circle with a question mark.
  NONE: (
    <>
      <circle cx="12" cy="12" r="8.75" strokeDasharray="3 2.6" />
      <path d="M9.75 9.5a2.4 2.4 0 1 1 3.4 2.2c-.7.35-1.15.9-1.15 1.7v.35M12 16.75h.01" />
    </>
  ),
};

/** The key for a life-event id (LE-CONS-0001 → CONS); unknown ids get the open-circle icon. */
const keyOf = (id) => (id ? (id.split('-')[1] ?? 'NONE') : 'NONE');

export default function SituationIcon({ id, className = 'size-6' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`shrink-0 fill-none stroke-current stroke-[1.75] [stroke-linecap:round] [stroke-linejoin:round] ${className}`}
    >
      {PATHS[keyOf(id)] ?? PATHS.NONE}
    </svg>
  );
}

/** The thread mark: two nodes joined by a line (the Nyayam signature). `onNight` for dark grounds. */
export function ThreadMark({ className = 'size-7', onNight = false }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 28 28" className={`shrink-0 ${className}`}>
      <path
        d="M7 19.5C11 19.5 12 8.5 21 8.5"
        className={`fill-none stroke-2 [stroke-linecap:round] ${onNight ? 'stroke-thread-on-night' : 'stroke-thread'}`}
      />
      <circle cx="7" cy="19.5" r="3.25" className={onNight ? 'fill-on-night' : 'fill-navy'} />
      <circle cx="21" cy="8.5" r="3.25" className={onNight ? 'fill-thread-on-night' : 'fill-thread'} />
    </svg>
  );
}
