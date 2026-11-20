// "The words become law": the Preamble as it was hand-lettered in 1949, lifting away as the reader scrolls to show
// the same words as the current edition prints them — with the two phrases the 1976 amendment substituted. The
// scroll position only reports progress; nothing moves the page. Under reduced motion (or without WebGL) the two
// states switch at one point instead of dissolving; the button switches them at any time. WebGL is the optional layer
// of DEC-066: loaded only when this scene approaches, never in the first load, with this fallback always working.
import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../motion/index.js';
import { IMAGES } from './images.js';
import { IN_FORCE_FROM, PREAMBLE } from './story.js';

const clamp = (x) => Math.min(1, Math.max(0, x));
// Scroll progress through the section → how far the page has lifted (0 = all ink, 1 = all print).
const lift = (p) => clamp((p - 0.12) / 0.58);

function Printed({ marked }) {
  return (
    <div className="hp-print" data-marked={marked ? '' : undefined}>
      <p className="hp-print-text" data-src={PREAMBLE.source}>
        {PREAMBLE.parts.map((p, i) => {
          if (typeof p === 'string') return p;
          if (p.word) return <strong key={i}>{p.t}</strong>;
          return (
            <span key={i} className="hp-amend">
              {p.t}
              <span data-ed="" className="hp-amend-year">
                <span className="sr-only"> (substituted in </span>1976<span className="sr-only">)</span>
              </span>
            </span>
          );
        })}
      </p>
    </div>
  );
}

export default function Manuscript() {
  const reduced = useReducedMotion();
  const ref = useRef(null);
  const canvasRef = useRef(null);
  const imgRef = useRef(null);
  const inkRef = useRef(null);
  const [gl, setGl] = useState(false); // the WebGL page is drawing
  const [progress, setProgress] = useState(0); // 0..1 through the section
  const [manual, setManual] = useState(null); // 'hand' | 'print' when the reader chose with the button
  const shown = manual ?? (lift(progress) >= 0.5 ? 'print' : 'hand');
  // How far the page has lifted: continuous with WebGL and motion, a single step otherwise.
  const amount = manual ? (manual === 'print' ? 1 : 0) : gl && !reduced ? lift(progress) : shown === 'print' ? 1 : 0;

  // Report scroll progress while the section is on screen.
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      setProgress(clamp(-r.top / Math.max(1, r.height - window.innerHeight)));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        window.addEventListener('scroll', onScroll, { passive: true });
        measure();
      } else {
        window.removeEventListener('scroll', onScroll);
        setManual(null); // leaving the section hands control back to scrolling
      }
    });
    io.observe(el);
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  // Load the renderer only when the section is near, and only when it will be used.
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return undefined;
    let cancelled = false;
    let ro;
    const io = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const img = imgRef.current;
        if (!img.complete) {
          await new Promise((res) => {
            img.addEventListener('load', res, { once: true });
            img.addEventListener('error', res, { once: true });
          });
        }
        if (cancelled || !img.naturalWidth) return; // the page image did not load: the still page and button stay
        // Decode the page off the main thread before the texture upload. Uploading the <img> itself decoded and
        // converted it on the main thread, in the same task as the renderer's start: the page's longest frame at
        // 6× CPU on a phone. A bitmap made from the file's bytes (the same URL, from the cache) is decoded in the
        // background; one made from the <img> is not. Where that fails, decode the <img> first instead.
        let source = img;
        try {
          source = await createImageBitmap(await (await fetch(img.currentSrc || img.src)).blob());
        } catch {
          await img.decode().catch(() => {});
        }
        const { createInk } = await import('./ink.js');
        if (cancelled || !canvasRef.current) {
          source.close?.();
          return;
        }
        const ink = createInk(canvasRef.current, source, { onLost: () => setGl(false) });
        if (!ink) {
          source.close?.();
          return;
        }
        inkRef.current = ink;
        ro = new ResizeObserver(() => ink.resize());
        ro.observe(canvasRef.current.parentElement);
        setGl(true);
      },
      { rootMargin: '120% 0px' },
    );
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
      ro?.disconnect();
      inkRef.current?.destroy();
      inkRef.current = null;
      setGl(false);
    };
  }, [reduced]);

  useEffect(() => {
    if (gl) inkRef.current?.draw(amount);
  }, [gl, amount]);

  const img = IMAGES['manuscript-preamble'];
  return (
    <section ref={ref} className="hp-hand" aria-labelledby="hp-hand-title" data-shown={shown} data-gl={gl && !reduced ? '' : undefined}>
      <div className="hp-hand-stage">
        <div className="hp-hand-head">
          <p className="hp-kicker">26 November 1949 → today</p>
          <h2 id="hp-hand-title" className="hp-hand-title">
            From the hand, the law.
          </h2>
        </div>
        <figure className="hp-hand-figure">
          <div className="hp-hand-frame">
            <Printed marked={shown === 'print'} />
            {/* Phones take the 720 px page: the frame is about 330 px wide and the canvas draws at most 2 px per
                pixel, so the larger file only costs upload time (it is also the WebGL texture). */}
            <picture>
              <source media="(max-width: 599px)" srcSet={img.small} />
              <img
                ref={imgRef}
                className="hp-hand-img"
                src={img.small}
                srcSet={img.srcSet}
                sizes="(min-width: 1024px) 44vh, 92vw"
                width={img.w}
                height={img.h}
                alt={img.alt}
                loading="lazy"
                decoding="async"
              />
            </picture>
            <canvas ref={canvasRef} className="hp-hand-canvas" aria-hidden="true" />
          </div>
          <figcaption className="hp-hand-cap">
            <span className="hp-hand-state" aria-live="polite">
              {shown === 'hand' ? '1949 · hand-lettered, illuminated' : 'Today · in print, two phrases amended in 1976'}
            </span>
            <button type="button" className="hp-hand-toggle" onClick={() => setManual(shown === 'hand' ? 'print' : 'hand')}>
              {shown === 'hand' ? 'Show the printed text' : 'Show the hand-written page'}
            </button>
          </figcaption>
        </figure>
      </div>
      <div className="hp-hand-trail">
        <details className="hp-record hp-hand-record">
          <summary>Sources</summary>
          <p>
            Hand-written: {img.credit}{' '}
            <a href={img.page} className="hp-cite-link" rel="noreferrer">
              Wikimedia Commons
            </a>
          </p>
          <p>Printed: the Constitution of India as on 1 May 2024, the Preamble (page 32), with its two notes:</p>
          <ol className="hp-notes">
            {PREAMBLE.footnotes.map((f) => (
              <li key={f} data-src={PREAMBLE.source}>
                {f}
              </li>
            ))}
          </ol>
          <p>
            In force from the day {IN_FORCE_FROM.locator} names: <q data-article={IN_FORCE_FROM.n}>{IN_FORCE_FROM.q}</q>.
          </p>
        </details>
      </div>
    </section>
  );
}
