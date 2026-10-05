import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { TITLE } from './styles.js';

/**
 * The page's <h1>. It sets the document title and, after an in-app navigation, takes focus, so screen-reader
 * and keyboard users start at the top of the new screen (wireframes §0). On the first page load focus is
 * left alone, so the first Tab still reaches the skip link. `title` names the page when the heading's
 * children are not plain text; `className` replaces the default title style.
 */
export default function PageHeading({ id, title, className = TITLE, children }) {
  const ref = useRef(null);
  const { key } = useLocation();
  const name = title ?? children;

  useEffect(() => {
    document.title = `${name} | Nyayam`;
  }, [name]);

  useEffect(() => {
    if (key !== 'default') ref.current?.focus();
  }, [key]);

  return (
    <h1 ref={ref} id={id} tabIndex={-1} className={`${className} outline-none`}>
      {children}
    </h1>
  );
}
