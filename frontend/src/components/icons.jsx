// Inline SVG icons (no icon font, no external assets: constraint C6). Decorative: the text beside them
// carries the meaning. Sized in em so they follow the text.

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
