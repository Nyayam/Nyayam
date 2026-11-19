// The opening's centrepiece (DEC-066): the illuminated Preamble page, with its four ideals lifting off in gold
// (./hero.js). Decorative: the Preamble itself is read later on the page. The still image of the real page shows
// at once; the WebGL scene loads only after the page has loaded, when the browser is idle and the box is on
// screen, never in the first load. Without WebGL, or if the GPU drops it, the still image stays.
import { useEffect, useRef, useState } from 'react';
import { IMAGES } from './images.js';

const PAGE = IMAGES['manuscript-preamble'];

export default function Hero({ reduced }) {
  const box = useRef(null);
  const canvas = useRef(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const el = box.current;
    let cancelled = false;
    let scene = null;
    const start = () => {
      import('./hero.js')
        .then(async ({ createHero }) => {
          if (cancelled) return;
          scene = await createHero(el, canvas.current, {
            reduced,
            page: PAGE,
            onReady: () => !cancelled && setLive(true),
            onLost: () => !cancelled && setLive(false),
          });
          if (cancelled) scene?.destroy();
        })
        .catch(() => {}); // the still image stays
    };
    const whenIdle = () => {
      const idle = window.requestIdleCallback ?? ((f) => window.setTimeout(f, 200));
      idle(start);
    };
    const onScreen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      onScreen.disconnect();
      if (document.readyState === 'complete') whenIdle();
      else window.addEventListener('load', whenIdle, { once: true });
    });
    onScreen.observe(el);
    return () => {
      cancelled = true;
      onScreen.disconnect();
      window.removeEventListener('load', whenIdle);
      scene?.destroy();
      setLive(false);
    };
  }, [reduced]);

  return (
    <div ref={box} className="hp-hero" data-live={live ? '' : undefined} aria-hidden="true">
      <img className="hp-hero-still" src={PAGE.small ?? PAGE.src} width={PAGE.w} height={PAGE.h} alt="" loading="lazy" decoding="async" />
      <canvas ref={canvas} className="hp-hero-canvas" />
    </div>
  );
}
