// DISPOSABLE — worst-case extras: canvas particles + GSAP-animated SVG connectors + CSS 3D tilt.
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { reduce } from './motion-common.jsx';

export function Particles({ n = 400 }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current, ctx = c.getContext('2d'); let raf; const dpr = devicePixelRatio;
    const resize = () => { c.width = innerWidth * dpr; c.height = innerHeight * dpr; }; resize(); addEventListener('resize', resize);
    const ps = Array.from({ length: n }, () => ({ x: Math.random() * c.width, y: Math.random() * c.height, vx: Math.random() - 0.5, vy: Math.random() - 0.5 }));
    const tick = () => {
      ctx.clearRect(0, 0, c.width, c.height); ctx.fillStyle = 'rgba(29,78,216,.25)';
      for (const p of ps) { p.x = (p.x + p.vx * dpr + c.width) % c.width; p.y = (p.y + p.vy * dpr + c.height) % c.height; ctx.beginPath(); ctx.arc(p.x, p.y, 2 * dpr, 0, 6.283); ctx.fill(); }
      raf = requestAnimationFrame(tick);
    };
    if (!reduce()) tick();
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', resize); };
  }, [n]);
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 h-full w-full" />;
}

export function Connectors({ n = 15 }) {
  const ref = useRef(null);
  useEffect(() => {
    if (reduce()) return;
    const t = gsap.to(ref.current.querySelectorAll('path'), { strokeDashoffset: -40, duration: 1.2, repeat: -1, ease: 'none', stagger: 0.05 });
    return () => t.kill();
  }, []);
  return <svg ref={ref} aria-hidden="true" viewBox={`0 0 400 ${n * 60}`} className="w-full" style={{ height: n * 30 }}>
    {Array.from({ length: n }, (_, i) => <path key={i} d={`M20 ${i * 60 + 10} C 200 ${i * 60 - 30}, 200 ${i * 60 + 70}, 380 ${i * 60 + 30}`} stroke="#1d4ed8" strokeWidth="3" fill="none" strokeDasharray="8 6" />)}</svg>;
}

export function Flip3DToggle() {
  const [on, setOn] = useState(false);
  useEffect(() => { document.querySelectorAll('article[data-step]').forEach(a => { a.classList.add('flip3d'); a.classList.toggle('on', on); }); }, [on]);
  return <button className="mt-4 rounded border px-3 py-1" data-testid="flip3d" onClick={() => setOn(v => !v)}>Tilt cards (3D)</button>;
}
