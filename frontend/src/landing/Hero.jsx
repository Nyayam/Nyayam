// The opening's centrepiece (DEC-066): the illuminated Preamble page under a moving light (./hero.js). Decorative:
// the Preamble itself is read later on the page. The still image of the real page shows at once; the WebGL scene
// starts after the page has loaded (./lazyScene.js). Without WebGL, or if the GPU drops it, the still image stays.
import { IMAGES } from './images.js';
import { useLazyScene } from './lazyScene.js';

const PAGE = IMAGES['manuscript-preamble'];
const start = (box, canvas, options) => import('./hero.js').then(({ createHero }) => createHero(box, canvas, { ...options, page: PAGE }));

export default function Hero({ reduced }) {
  const { box, canvas, live } = useLazyScene(start, reduced);
  return (
    <div ref={box} className="hp-hero" data-live={live ? '' : undefined} aria-hidden="true">
      <img className="hp-hero-still" src={PAGE.small ?? PAGE.src} width={PAGE.w} height={PAGE.h} alt="" loading="lazy" decoding="async" />
      <canvas ref={canvas} className="hp-hero-canvas" />
    </div>
  );
}
