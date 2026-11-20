// Micro-scene in three.js with WebGPURenderer (WebGPU where available, otherwise its WebGL 2 backend).
// Identical scene code to three-webgl.js; only the import and the renderer differ.
import * as THREE from 'three/webgpu';
import { TRANSITION_MS, arcPoints, ease, microScene, mixHex } from './scene.js';

export async function mount(container) {
  const s = microScene();
  const renderer = new THREE.WebGPURenderer({ antialias: true });
  await renderer.init();
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setClearColor(new THREE.Color(0xeef0f2), 1);
  container.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xeef0f2, 90, 210);
  const camera = new THREE.PerspectiveCamera(32, container.clientWidth / container.clientHeight, 1, 400);
  camera.position.set(...s.camera.from);
  const target = new THREE.Vector3(...s.targetFrom);
  camera.lookAt(target);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8dbe0, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-30, 60, 40);
  scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 200), new THREE.MeshLambertMaterial({ color: 0xf5f6f7 }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const mesh = new THREE.InstancedMesh(box, new THREE.MeshLambertMaterial(), s.blocks.length);
  const m = new THREE.Matrix4();
  const c = new THREE.Color();
  const place = (k) => {
    s.blocks.forEach((b, i) => {
      const lift = (s.lifted.get(i) ?? 0) * k;
      m.makeScale(1.05, b.h, 1.05).setPosition(b.x, lift, b.z);
      mesh.setMatrixAt(i, m);
      const rgb = mixHex(b.color, s.lifted.has(i) ? 1 : 1 - 0.75 * k);
      c.setRGB(rgb[0], rgb[1], rgb[2]);
      mesh.setColorAt(i, c);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
  };
  place(0);
  scene.add(mesh);
  const pos = [];
  for (const r of s.arcs) {
    const pts = arcPoints({ x: s.blocks[r.a].x, z: s.blocks[r.a].z }, { x: s.blocks[r.b].x, z: s.blocks[r.b].z }, r.height);
    for (let i = 0; i < pts.length - 1; i++) pos.push(...pts[i], ...pts[i + 1]);
  }
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: 0x15171c, transparent: true, opacity: 0.22 });
  scene.add(new THREE.LineSegments(lineGeo, lineMat));

  const t0 = performance.now();
  await renderer.renderAsync(scene, camera);
  const firstFrameMs = performance.now() - t0;
  const from = new THREE.Vector3(...s.camera.from);
  const to = new THREE.Vector3(...s.camera.to);
  const tFrom = new THREE.Vector3(...s.targetFrom);
  const tTo = new THREE.Vector3(...s.targetTo);

  return {
    backend: renderer.backend?.isWebGPUBackend ? 'WebGPU' : 'WebGL 2 (fallback backend)',
    firstFrameMs,
    run() {
      return new Promise((resolve) => {
        const start = performance.now();
        const step = (now) => {
          const k = ease(Math.min(1, (now - start) / TRANSITION_MS));
          place(k);
          lineMat.opacity = 0.22 * (1 - 0.7 * k);
          camera.position.lerpVectors(from, to, k);
          target.lerpVectors(tFrom, tTo, k);
          camera.lookAt(target);
          renderer.render(scene, camera);
          if (k < 1) requestAnimationFrame(step);
          else resolve();
        };
        requestAnimationFrame(step);
      });
    },
    dispose() {
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
