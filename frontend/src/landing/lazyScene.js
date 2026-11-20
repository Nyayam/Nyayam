// How the landing page starts its WebGL scenes (DEC-066): only after the page has loaded, when the browser is idle
// and the scene's box is on screen — never in the first load. Until then, and whenever WebGL is unavailable or the
// GPU drops the context, the scene's still fallback stays. `start(box, canvas, { reduced, onReady, onLost })`
// returns a promise of { destroy } or null. `margin` (a rootMargin) starts a scene that far before its box arrives.
import { useEffect, useRef, useState } from 'react';

export function useLazyScene(start, reduced, margin = '0px') {
  const box = useRef(null);
  const canvas = useRef(null);
  const [live, setLive] = useState(false);
  const startRef = useRef(start);

  useEffect(() => {
    startRef.current = start;
  });

  useEffect(() => {
    const el = box.current;
    let cancelled = false;
    let scene = null;
    let cancelIdle = () => {};
    const begin = () => {
      if (cancelled) return;
      startRef
        .current(el, canvas.current, {
          reduced,
          onReady: () => !cancelled && setLive(true),
          onLost: () => !cancelled && setLive(false),
        })
        .then((s) => {
          scene = s;
          if (cancelled) scene?.destroy();
        })
        .catch(() => {}); // the still fallback stays
    };
    // A start still waiting for idle time is cancelled with the page: it would start a scene nobody sees.
    const whenIdle = () => {
      if (window.requestIdleCallback) {
        const id = window.requestIdleCallback(begin);
        cancelIdle = () => window.cancelIdleCallback(id);
      } else {
        const id = window.setTimeout(begin, 200);
        cancelIdle = () => window.clearTimeout(id);
      }
    };
    const onScreen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      onScreen.disconnect();
      if (document.readyState === 'complete') whenIdle();
      else window.addEventListener('load', whenIdle, { once: true });
    }, { rootMargin: margin });
    onScreen.observe(el);
    return () => {
      cancelled = true;
      cancelIdle();
      onScreen.disconnect();
      window.removeEventListener('load', whenIdle);
      scene?.destroy();
      setLive(false);
    };
  }, [reduced, margin]);

  return { box, canvas, live };
}
