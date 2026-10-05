// Micro-scene in React Three Fiber (three.js WebGL under a React reconciler). frameloop="demand": a frame is
// drawn only when invalidated, as in the other versions.
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { TRANSITION_MS, arcPoints, ease, microScene, mixHex } from './scene.js';

function Scene({ s, api, onFirstFrame }) {
  const mesh = useRef();
  const lineMat = useRef();
  const anim = useRef(null);
  const first = useRef(true);
  const { camera, invalidate } = useThree();
  const box = useMemo(() => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), []);
  const lineGeo = useMemo(() => {
    const pos = [];
    for (const r of s.arcs) {
      const pts = arcPoints({ x: s.blocks[r.a].x, z: s.blocks[r.a].z }, { x: s.blocks[r.b].x, z: s.blocks[r.b].z }, r.height);
      for (let i = 0; i < pts.length - 1; i++) pos.push(...pts[i], ...pts[i + 1]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return g;
  }, [s]);
  const m = useMemo(() => new THREE.Matrix4(), []);
  const c = useMemo(() => new THREE.Color(), []);
  const vec = useMemo(() => ({ from: new THREE.Vector3(...s.camera.from), to: new THREE.Vector3(...s.camera.to), tf: new THREE.Vector3(...s.targetFrom), tt: new THREE.Vector3(...s.targetTo), t: new THREE.Vector3() }), [s]);

  const place = (k) => {
    s.blocks.forEach((b, i) => {
      m.makeScale(1.05, b.h, 1.05).setPosition(b.x, (s.lifted.get(i) ?? 0) * k, b.z);
      mesh.current.setMatrixAt(i, m);
      const rgb = mixHex(b.color, s.lifted.has(i) ? 1 : 1 - 0.75 * k);
      c.setRGB(rgb[0], rgb[1], rgb[2]);
      mesh.current.setColorAt(i, c);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.instanceColor.needsUpdate = true;
  };

  useLayoutEffect(() => {
    place(0);
    camera.lookAt(vec.tf);
    invalidate();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    api.run = () =>
      new Promise((resolve) => {
        anim.current = { start: performance.now(), resolve };
        invalidate();
      });
  }, [api, invalidate]);

  useFrame(() => {
    if (first.current) {
      first.current = false;
      requestAnimationFrame(onFirstFrame);
    }
    if (!anim.current) return;
    const k = ease(Math.min(1, (performance.now() - anim.current.start) / TRANSITION_MS));
    place(k);
    lineMat.current.opacity = 0.22 * (1 - 0.7 * k);
    camera.position.lerpVectors(vec.from, vec.to, k);
    vec.t.lerpVectors(vec.tf, vec.tt, k);
    camera.lookAt(vec.t);
    if (k < 1) invalidate();
    else {
      anim.current.resolve();
      anim.current = null;
    }
  });

  return (
    <>
      <color attach="background" args={['#eef0f2']} />
      <fog attach="fog" args={['#eef0f2', 90, 210]} />
      <hemisphereLight args={[0xffffff, 0xd8dbe0, 2.2]} />
      <directionalLight position={[-30, 60, 40]} intensity={1.6} />
      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[260, 200]} />
        <meshLambertMaterial color="#f5f6f7" />
      </mesh>
      <instancedMesh ref={mesh} args={[box, undefined, s.blocks.length]}>
        <meshLambertMaterial />
      </instancedMesh>
      <lineSegments geometry={lineGeo}>
        <lineBasicMaterial ref={lineMat} color="#15171c" transparent opacity={0.22} />
      </lineSegments>
    </>
  );
}

export async function mount(container) {
  const s = microScene();
  const api = {};
  const host = document.createElement('div');
  host.style.width = '100%';
  host.style.height = '100%';
  container.appendChild(host);
  const root = createRoot(host);
  await new Promise((resolve) => {
    root.render(
      <Canvas frameloop="demand" dpr={[1, 2]} gl={{ antialias: true }} camera={{ fov: 32, near: 1, far: 400, position: s.camera.from }}>
        <Scene s={s} api={api} onFirstFrame={resolve} />
      </Canvas>,
    );
  });
  return {
    backend: 'WebGL 2 (via R3F)',
    run: () => api.run(),
    dispose() {
      root.unmount();
      host.remove();
    },
  };
}
