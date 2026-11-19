// The one place the homepage uses the GPU: the hand-written Preamble (1949) lifting off the page, ink first, to show
// the same words as printed today beneath it. A single full-frame triangle, one texture, one fragment shader; it
// draws only when the reader's scroll position changes the progress — never in a loop. Loaded on demand
// (Manuscript.jsx), so OGL is not part of the page's first load; if WebGL is unavailable or the context is lost the
// page keeps the <img> and crossfades instead. Approved by the lead, 7 Oct 2026.
import { Mesh, Program, Renderer, Texture, Triangle } from 'ogl';

const vertex = /* glsl */ `
attribute vec2 uv;
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}`;

// Value-noise fbm decides where the page lifts first; a downward bias makes it lift from the top, the way the eye
// reads it. At the moving edge the ink runs a little (a small displacement) and pales into the paper beneath: the
// hand-written page fades into the print, it is not burned away (a dark edge read as burning in review).
const fragment = /* glsl */ `
precision highp float;
uniform sampler2D tMap;
uniform float uProgress;
uniform float uAspect;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int k = 0; k < 5; k++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}
void main() {
  vec2 p = vUv * vec2(7.0, 7.0 / uAspect);
  float field = fbm(p) * 0.62 + (1.0 - vUv.y) * 0.38;
  float t = uProgress * 1.36 - 0.18;
  float edge = 0.12;
  float keep = smoothstep(t, t + edge, field);
  float front = 1.0 - smoothstep(0.0, edge * 1.6, abs(field - t - edge * 0.5));
  vec2 run = (vec2(noise(vUv * 55.0), noise(vUv * 55.0 + 9.0)) - 0.5) * 0.006 * front;
  // The texture is uploaded as decoded, top row first (no flip at upload), so it is sampled upside down here.
  vec4 c = texture2D(tMap, vec2(vUv.x, 1.0 - vUv.y) + run);
  c.rgb = mix(c.rgb, vec3(0.965, 0.94, 0.88), front * 0.55);
  gl_FragColor = vec4(c.rgb, keep);
}`;

/**
 * Starts the renderer on `canvas` with the already-loaded `image` (an ImageBitmap, or a decoded <img>). Returns
 * { draw(progress), resize(), destroy() }, or null when WebGL cannot be used (the caller keeps its fallback).
 * The texture is not flipped at upload: flipping (and the pixel conversion it brings) would run on the main thread,
 * and browsers ignore the flip for an ImageBitmap anyway; the shader flips instead.
 */
/** Whether this browser can make a WebGL context, probed on a scratch canvas so that OGL never logs a failure. */
function webglAvailable() {
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2') || probe.getContext('webgl');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return Boolean(gl);
}

export function createInk(canvas, image, { onLost } = {}) {
  if (!webglAvailable()) return null; // the caller keeps its fallback (DEC-066)
  let renderer;
  try {
    renderer = new Renderer({ canvas, alpha: true, premultipliedAlpha: false, antialias: false, dpr: Math.min(window.devicePixelRatio || 1, 2) });
  } catch {
    return null;
  }
  const { gl } = renderer;
  if (!gl) return null;
  gl.clearColor(0, 0, 0, 0);
  const texture = new Texture(gl, { image, generateMipmaps: false, flipY: false, minFilter: gl.LINEAR, magFilter: gl.LINEAR });
  const aspect = (image.naturalWidth || image.width) / (image.naturalHeight || image.height);
  const program = new Program(gl, {
    vertex,
    fragment,
    uniforms: { tMap: { value: texture }, uProgress: { value: 0 }, uAspect: { value: aspect } },
    transparent: true,
  });
  const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });
  let last = -1;
  const draw = (progress, force = false) => {
    const p = Math.round(progress * 1000) / 1000;
    if (p === last && !force) return;
    last = p;
    program.uniforms.uProgress.value = p;
    renderer.render({ scene: mesh });
  };
  // The canvas fills its frame; measure the frame (OGL writes an inline size on the canvas itself). Nothing is drawn
  // until the caller's first draw(): the texture upload then runs in its own task, not in the one that started the
  // renderer and compiled the shader.
  const resize = () => {
    const r = canvas.parentElement.getBoundingClientRect();
    if (!r.width) return;
    renderer.setSize(r.width, r.height);
    if (last >= 0) draw(last, true);
  };
  const lost = (e) => {
    e.preventDefault();
    onLost?.();
  };
  canvas.addEventListener('webglcontextlost', lost);
  resize();
  return {
    draw,
    resize,
    destroy() {
      canvas.removeEventListener('webglcontextlost', lost);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      image.close?.(); // an ImageBitmap's pixels are released at once
    },
  };
}
