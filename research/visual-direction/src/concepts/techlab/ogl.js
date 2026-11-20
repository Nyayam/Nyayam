// Micro-scene in OGL: a thin WebGL layer, so instancing, lighting and fog are written by hand in GLSL.
import { Box, Camera, Geometry, Mesh, Plane, Program, Renderer, Transform } from 'ogl';
import { TRANSITION_MS, arcPoints, ease, microScene, mixHex } from './scene.js';

const FOG = 'uniform vec3 uFog; uniform vec2 uFogRange; varying float vDepth;';
const VERT_BLOCK = `
attribute vec3 position; attribute vec3 normal; attribute vec3 offset; attribute vec3 scale; attribute vec3 color;
uniform mat4 modelViewMatrix; uniform mat4 projectionMatrix;
varying vec3 vNormal; varying vec3 vColor; varying float vDepth;
void main() {
  vec3 p = position * scale + vec3(0.0, 0.5 * scale.y, 0.0) + offset;
  vNormal = normal; vColor = color;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const FRAG_BLOCK = `
precision highp float;
varying vec3 vNormal; varying vec3 vColor; ${FOG}
void main() {
  vec3 sun = normalize(vec3(-0.4, 0.8, 0.53));
  float hemi = 0.5 + 0.5 * vNormal.y;
  vec3 light = mix(vec3(0.85, 0.86, 0.88), vec3(1.0), hemi) * 0.72 + max(dot(vNormal, sun), 0.0) * 0.42;
  vec3 col = vColor * light;
  float f = smoothstep(uFogRange.x, uFogRange.y, vDepth);
  gl_FragColor = vec4(mix(col, uFog, f), 1.0);
}`;
const VERT_PLAIN = `
attribute vec3 position;
uniform mat4 modelViewMatrix; uniform mat4 projectionMatrix; varying float vDepth;
void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`;
const FRAG_PLAIN = `
precision highp float; uniform vec3 uColor; uniform float uAlpha; ${FOG}
void main() { float f = smoothstep(uFogRange.x, uFogRange.y, vDepth); gl_FragColor = vec4(mix(uColor, uFog, f), uAlpha); }`;

export async function mount(container) {
  const s = microScene();
  const renderer = new Renderer({ dpr: Math.min(2, window.devicePixelRatio || 1), antialias: true });
  const gl = renderer.gl;
  gl.clearColor(0.933, 0.941, 0.949, 1);
  container.appendChild(gl.canvas);
  renderer.setSize(container.clientWidth, container.clientHeight);
  const camera = new Camera(gl, { fov: 32, near: 1, far: 400, aspect: container.clientWidth / container.clientHeight });
  camera.position.set(...s.camera.from);
  camera.lookAt(s.targetFrom);
  const scene = new Transform();
  const fog = { uFog: { value: [0.933, 0.941, 0.949] }, uFogRange: { value: [90, 210] } };

  const ground = new Mesh(gl, { geometry: new Plane(gl, { width: 260, height: 200 }), program: new Program(gl, { vertex: VERT_PLAIN, fragment: FRAG_PLAIN, uniforms: { uColor: { value: [0.961, 0.965, 0.969] }, uAlpha: { value: 1 }, ...fog } }) });
  ground.rotation.x = -Math.PI / 2;
  ground.setParent(scene);

  const n = s.blocks.length;
  const offset = new Float32Array(n * 3);
  const scale = new Float32Array(n * 3);
  const color = new Float32Array(n * 3);
  const box = new Box(gl);
  const geometry = new Geometry(gl, {
    position: { size: 3, data: box.attributes.position.data },
    normal: { size: 3, data: box.attributes.normal.data },
    index: { data: box.attributes.index.data },
    offset: { instanced: 1, size: 3, data: offset },
    scale: { instanced: 1, size: 3, data: scale },
    color: { instanced: 1, size: 3, data: color },
  });
  const place = (k) => {
    s.blocks.forEach((b, i) => {
      offset.set([b.x, (s.lifted.get(i) ?? 0) * k, b.z], i * 3);
      scale.set([1.05, b.h, 1.05], i * 3);
      color.set(mixHex(b.color, s.lifted.has(i) ? 1 : 1 - 0.75 * k), i * 3);
    });
    geometry.attributes.offset.needsUpdate = true;
    geometry.attributes.scale.needsUpdate = true; // OGL uploads buffers only when flagged
    geometry.attributes.color.needsUpdate = true;
  };
  place(0);
  const blocks = new Mesh(gl, { geometry, program: new Program(gl, { vertex: VERT_BLOCK, fragment: FRAG_BLOCK, uniforms: { ...fog } }) });
  blocks.setParent(scene);

  const pos = [];
  for (const r of s.arcs) {
    const pts = arcPoints({ x: s.blocks[r.a].x, z: s.blocks[r.a].z }, { x: s.blocks[r.b].x, z: s.blocks[r.b].z }, r.height);
    for (let i = 0; i < pts.length - 1; i++) pos.push(...pts[i], ...pts[i + 1]);
  }
  const lineAlpha = { value: 0.22 };
  const lines = new Mesh(gl, {
    mode: gl.LINES,
    geometry: new Geometry(gl, { position: { size: 3, data: new Float32Array(pos) } }),
    program: new Program(gl, { vertex: VERT_PLAIN, fragment: FRAG_PLAIN, transparent: true, depthWrite: false, uniforms: { uColor: { value: [0.082, 0.09, 0.11] }, uAlpha: lineAlpha, ...fog } }),
  });
  lines.setParent(scene);

  renderer.render({ scene, camera });
  const lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

  return {
    backend: 'WebGL (OGL)',
    run() {
      return new Promise((resolve) => {
        const start = performance.now();
        const step = (now) => {
          const k = ease(Math.min(1, (now - start) / TRANSITION_MS));
          place(k);
          lineAlpha.value = 0.22 * (1 - 0.7 * k);
          camera.position.set(...lerp(s.camera.from, s.camera.to, k));
          camera.lookAt(lerp(s.targetFrom, s.targetTo, k));
          renderer.render({ scene, camera });
          if (k < 1) requestAnimationFrame(step);
          else resolve();
        };
        requestAnimationFrame(step);
      });
    },
    dispose() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      gl.canvas.remove();
    },
  };
}
