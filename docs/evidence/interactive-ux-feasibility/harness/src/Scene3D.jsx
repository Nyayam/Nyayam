// DISPOSABLE — three.js 2.5D journey path (decorative, aria-hidden); camera eases to the current step.
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { reduce } from './motion-common.jsx';

export default function Scene3D({ steps, current }) {
  const ref = useRef(null); const api = useRef({});
  useEffect(() => {
    const el = ref.current; const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(el.clientWidth, 220); el.appendChild(r.domElement);
    const gl = r.getContext(); const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    window.__webgl = gl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(45, el.clientWidth / 220, 0.1, 100);
    scene.add(new THREE.AmbientLight(0xffffff, 1.2)); const dl = new THREE.DirectionalLight(0xffffff, 1.5); dl.position.set(2, 4, 3); scene.add(dl);
    const cards = steps.map((s, i) => {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const g = cv.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#0f172a'; g.font = 'bold 34px sans-serif'; g.fillText(`${i + 1}. ${s.title}`.slice(0, 28), 24, 80);
      const m = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 0.08), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(cv) }));
      m.position.set(i * 2.6, Math.sin(i * 0.7) * 0.4, -i * 0.8); m.rotation.y = -0.35; scene.add(m); return m;
    });
    let tx = 0, raf; const target = new THREE.Vector3();
    const tick = t => {
      cam.position.x += (tx - cam.position.x) * (reduce() ? 1 : 0.08); cam.position.y = 1.2; cam.position.z = 4.5 - cam.position.x * 0.3;
      target.set(cam.position.x + 0.5, 0, cam.position.z - 4.5); cam.lookAt(target);
      cards.forEach((c, i) => { c.position.y = Math.sin(i * 0.7 + (reduce() ? 0 : t / 900)) * 0.4; });
      r.render(scene, cam); raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    api.current.go = id => { const i = steps.findIndex(s => s.id === id); if (i >= 0) tx = i * 2.6; };
    return () => { cancelAnimationFrame(raf); r.dispose(); el.innerHTML = ''; };
  }, [steps.length]);
  useEffect(() => { api.current.go?.(current); }, [current]);
  return <div ref={ref} aria-hidden="true" className="mb-4 overflow-hidden rounded-lg bg-slate-900/5" data-testid="scene3d" />;
}
