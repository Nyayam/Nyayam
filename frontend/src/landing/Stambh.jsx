// The Lion Capital from Sarnath, standing beside the bridge's six lines (./stambh.js; DEC-066). The photograph is
// content, so it keeps its description for screen readers while the lit canvas shows it; the label names the object
// and credits the photograph (CC BY-SA 4.0), as a museum label would. Without WebGL the photograph itself stands.
import { IMAGES } from './images.js';
import { useLazyScene } from './lazyScene.js';

const PHOTO = IMAGES['sarnath-lion-capital'];

const start = (box, canvas, options) =>
  import('./stambh.js').then(({ createStambh }) => createStambh(box, canvas, { ...options, photo: PHOTO }));

export default function Stambh({ reduced }) {
  // Ready a screen ahead, so the light can come down with the lines when they arrive.
  const { box, canvas, live } = useLazyScene(start, reduced, '100% 0px');
  return (
    <figure className="hp-stambh">
      <div ref={box} className="hp-stambh-object" data-live={live ? '' : undefined}>
        <img
          className="hp-stambh-still"
          src={PHOTO.src}
          srcSet={PHOTO.srcSet}
          sizes="(min-width: 1024px) 16rem, 13rem"
          width={PHOTO.w}
          height={PHOTO.h}
          alt={PHOTO.alt}
          loading="lazy"
          decoding="async"
        />
        <canvas ref={canvas} className="hp-stambh-canvas" aria-hidden="true" />
      </div>
      <figcaption className="hp-stambh-label">
        {PHOTO.caption} Sarnath Museum.{' '}
        <a href={PHOTO.page} className="hp-cite-link" rel="noreferrer">
          Photograph: Chrisi1964, CC BY-SA 4.0
        </a>
      </figcaption>
    </figure>
  );
}
