// Inline SVG icons (no icon font, no external assets: constraint C6). Decorative: the text beside them
// carries the meaning. They use currentColor and are sized in em, so they follow the text.

export function AlertIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="mt-0.5 size-[1.1em] shrink-0 fill-current">
      <path d="M10 1.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Zm-.9 4.3h1.8v5.6H9.1V5.8Zm.9 9.1a1.15 1.15 0 1 1 0-2.3 1.15 1.15 0 0 1 0 2.3Z" />
    </svg>
  );
}

export function ShieldIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="mt-0.5 size-[1.1em] shrink-0 fill-current">
      <path d="M10 1 3 3.8v5.1c0 4.4 3 8.3 7 9.6 4-1.3 7-5.2 7-9.6V3.8L10 1Zm0 2.1 5.2 2v3.8c0 3.4-2.2 6.5-5.2 7.7-3-1.2-5.2-4.3-5.2-7.7V5.1L10 3.1Z" />
    </svg>
  );
}

export function CheckIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="size-[0.9em] shrink-0 fill-none stroke-current stroke-[2.5]">
      <path d="m4.5 10.5 3.5 3.5 7.5-8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BackIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="size-[1em] shrink-0 fill-none stroke-current stroke-2 rtl:-scale-x-100">
      <path d="M12.5 4.5 7 10l5.5 5.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
