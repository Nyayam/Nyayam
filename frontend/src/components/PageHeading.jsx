import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

/**
 * The page's <h1>. It sets the document title and, after an in-app navigation, takes focus, so screen-reader
 * and keyboard users start at the top of the new screen (wireframes §0). On the first page load focus is
 * left alone, so the first Tab still reaches the skip link. Set in the landing page's display voice (DEC-065).
 */
export default function PageHeading({ id, children }) {
  const ref = useRef(null);
  const { key } = useLocation();

  useEffect(() => {
    document.title = `${children} | Nyayam`;
  }, [children]);

  useEffect(() => {
    if (key !== 'default') ref.current?.focus();
  }, [key]);

  return (
    <h1 ref={ref} id={id} tabIndex={-1} className="display text-title text-ink outline-none">
      {children}
    </h1>
  );
}
