// A tiny hash router: the lab is a static review build, so routes live in the hash (#/atlas).
import { useEffect, useState } from 'react';

const read = () => (window.location.hash.replace(/^#/, '') || '/').split('?')[0];

export function useHashRoute() {
  const [path, setPath] = useState(read);
  useEffect(() => {
    const on = () => {
      setPath(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return path;
}

/** The query part of the hash (#/relief?q=Article%2021), for links that open a concept in a given state. */
export const hashQuery = () => new URLSearchParams(window.location.hash.split('?')[1] ?? '');

/** The query part of the hash, kept current: a new search on the same page (#/ask?q=…) is a new page. */
export function useHashQuery() {
  const [q, setQ] = useState(() => window.location.hash.split('?')[1] ?? '');
  useEffect(() => {
    const on = () => setQ(window.location.hash.split('?')[1] ?? '');
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return q;
}
