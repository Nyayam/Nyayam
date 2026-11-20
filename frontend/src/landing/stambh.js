// The Lion Capital from Sarnath beside "They fought. … We should understand it." (the lead's request, 20 Nov 2026;
// DEC-066). The object itself, cut from its museum wall (IMAGE_PROVENANCE.md, `sarnath-lion-capital`; CC BY-SA 4.0),
// stands on the page beside the six lines. It waits in greyscale, like the photographs beside the first four lines;
// as the lines arrive, one under the other, a warm light comes down the capital with them: the lions' faces with
// "They fought.", the manes, the legs, the drum with its wheel, the lotus, and with "We should understand it." the
// whole capital stands in its own colour. A fine pointer over it then moves the light. The stone's relief comes
// from the photograph itself. Shown as the archaeological object, never as the State Emblem: whole, with its lotus
// base, no motto.
//
// One full-frame triangle and one fragment shader through OGL, as hero.js, drawn over the page (transparent). It
// draws only while something moves. Under reduced motion, or if the reader is already past it when the scene is
// ready, it draws the resting light at once. Returns null without WebGL; the caller keeps the photograph.
import { Mesh, Program, Renderer, Texture, Triangle } from 'ogl';
import { webglAvailable } from './webgl.js';

// Where the light rests, line by line (fractions of the cut-out, y from the top), read from the image.
export const STAGES = [
  { y: 0.09, rx: 0.42, ry: 0.11 }, // They fought.        the lions' faces
  { y: 0.25, rx: 0.5, ry: 0.13 }, //  They debated.       the manes
  { y: 0.45, rx: 0.42, ry: 0.12 }, // They drafted.       the legs and paws
  { y: 0.645, rx: 0.5, ry: 0.1 }, //  They adopted it.    the drum: wheel, bull, elephant
  { y: 0.86, rx: 0.48, ry: 0.13 }, // We live under it.   the lotus
];
export const REST = { y: 0.46, rx: 0.9, ry: 0.75 }; // We should understand it.   the whole capital
export const LINE_MS = 280; // the arc's own step between lines (landing.css, .hp-arc-line)
export const LEAD_MS = 150; // a line is legible this long after it starts to arrive
const SETTLE_MS = 700;
const FRONT = 0.05; // the colour reaches just past the light
/** How long the whole sequence takes, from the first line to the resting light. */
export const SEQUENCE_MS = LEAD_MS + STAGES.length * LINE_MS + SETTLE_MS;

const clamp01 = (t) => Math.min(1, Math.max(0, t));
const smooth = (t) => t * t * (3 - 2 * t);

/**
 * The scene at `ms` after the lines begin to arrive: where the light is, how far the colour has come down, and how
 * much of the resting light there is. Pure, so it can be tested.
 */
export function sequenceAt(ms) {
  const t = ms - LEAD_MS;
  const last = STAGES.length * LINE_MS; // the sixth line
  if (t >= last + SETTLE_MS) return { ...REST, front: 1.2, level: 0.7, rest: 1 };
  if (t >= last) {
    const k = smooth(clamp01((t - last) / SETTLE_MS));
    const a = STAGES[STAGES.length - 1];
    const front = a.y + FRONT;
    return {
      y: a.y + (REST.y - a.y) * k,
      rx: a.rx + (REST.rx - a.rx) * k,
      ry: a.ry + (REST.ry - a.ry) * k,
      front: front + (1.2 - front) * k,
      level: 1 - 0.3 * k,
      rest: k,
    };
  }
  if (t < 0) return { ...STAGES[0], front: -0.1, level: 0, rest: 0 };
  const f = t / LINE_MS;
  const i = Math.min(STAGES.length - 1, Math.floor(f));
  const a = STAGES[i];
  const b = STAGES[Math.min(STAGES.length - 1, i + 1)];
  const k = smooth(f - i);
  const y = a.y + (b.y - a.y) * k;
  return {
    y,
    rx: a.rx + (b.rx - a.rx) * k,
    ry: a.ry + (b.ry - a.ry) * k,
    front: y + FRONT,
    level: smooth(clamp01(t / 400)),
    rest: 0,
  };
}

const vertex = /* glsl */ `
attribute vec2 uv;
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const fragment = /* glsl */ `
precision highp float;
uniform sampler2D tMap;   // the cut-out, premultiplied
uniform vec2 uTexel;
uniform vec2 uLight;      // the light (fractions, y down)
uniform vec2 uRadius;
uniform float uLevel;     // the light's strength
uniform float uFront;     // the colour has come down to here (y, fractions)
uniform float uRest;      // 0..1: the resting light over the whole capital
varying vec2 vUv;

float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
vec3 straight(vec4 c) { return c.a > 0.0 ? c.rgb / c.a : vec3(0.0); }

void main() {
  vec4 src = texture2D(tMap, vUv);
  if (src.a < 0.002) { gl_FragColor = vec4(0.0); return; }
  vec3 tex = straight(src);
  vec2 p = vec2(vUv.x, 1.0 - vUv.y);

  // Relief from the photograph: carved stone under a raking light.
  float h = luma(tex);
  float hx = luma(straight(texture2D(tMap, vUv + vec2(uTexel.x, 0.0))));
  float hy = luma(straight(texture2D(tMap, vUv + vec2(0.0, uTexel.y))));
  vec3 n = normalize(vec3((h - hx) * 3.0, (h - hy) * 3.0, 1.0));
  vec2 lt = vec2(uLight.x, 1.0 - uLight.y);
  vec3 L = normalize(vec3((lt - vUv) * 1.2, 0.6));
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  vec2 d = (p - uLight) / uRadius;
  float pool = exp(-dot(d, d) * 1.4) * uLevel;
  float diffuse = max(dot(n, L), 0.0);
  float chroma = max(tex.r, max(tex.g, tex.b)) - min(tex.r, min(tex.g, tex.b));
  float polish = smoothstep(0.3, 0.7, h) * (1.0 - smoothstep(0.18, 0.45, chroma) * 0.6);
  float sheen = pow(max(dot(n, H), 0.0), 24.0) * polish;

  // Greyscale until the colour comes down to it, as the photographs beside the lines.
  float developed = 1.0 - smoothstep(uFront - 0.06, uFront + 0.02, p.y);
  vec3 grey = vec3(h);
  vec3 base = mix(grey, tex, developed);

  float light = pool * (1.0 - uRest) + uRest * 0.35;
  vec3 lit = base * (1.0 + light * (0.18 + 0.32 * diffuse) - pool * 0.06)
           + vec3(1.0, 0.9, 0.74) * sheen * (pool * 0.6 + uRest * 0.12);
  lit = min(lit, vec3(1.0));
  gl_FragColor = vec4(lit * src.a, src.a);
}`;

/** Builds the scene in `canvas`, sized to `box`. */
export async function createStambh(box, canvas, { reduced, photo, onReady, onLost }) {
  if (!webglAvailable()) return null;
  let renderer;
  try {
    renderer = new Renderer({
      canvas,
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      dpr: Math.min(window.devicePixelRatio || 1, 2),
    });
  } catch {
    return null;
  }
  const gl = renderer.gl;
  gl.clearColor(0, 0, 0, 0);
  const loseContext = () => gl.getExtension('WEBGL_lose_context')?.loseContext();

  let image;
  try {
    const sharp = box.clientHeight * (window.devicePixelRatio || 1) > 780;
    image = new Image();
    image.decoding = 'async';
    image.src = sharp ? photo.src : (photo.small ?? photo.src);
    await image.decode();
  } catch {
    loseContext();
    return null;
  }

  const program = new Program(gl, {
    vertex,
    fragment,
    uniforms: {
      tMap: { value: new Texture(gl, { image, generateMipmaps: false, premultiplyAlpha: true }) },
      uTexel: { value: [1 / image.naturalWidth, 1 / image.naturalHeight] },
      uLight: { value: [0.5, STAGES[0].y] },
      uRadius: { value: [STAGES[0].rx, STAGES[0].ry] },
      uLevel: { value: 0 },
      uFront: { value: -0.1 },
      uRest: { value: 0 },
    },
  });
  const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });
  const u = program.uniforms;

  const frame = () => {
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (w && h) renderer.setSize(w, h);
  };

  // ------------------------------------------------------------------ motion
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const rested = { x: 0.5, ...sequenceAt(Infinity) };
  const waiting = { x: 0.5, ...sequenceAt(-Infinity) };
  // If the reader is already past the point where the lines arrive, there is nothing to wait for.
  const past = () => box.getBoundingClientRect().top < window.innerHeight * 0.7;
  let began = reduced || past() ? -Infinity : null; // when the lines began (performance.now), once
  let pointer = null;
  let visible = true;
  let raf = 0;
  let running = false;
  let first = true;
  const current = { ...(began === null ? waiting : rested) };

  function goal(now) {
    if (began === null) return waiting;
    const seq = { x: 0.5, ...sequenceAt(now - began) };
    if (pointer && seq.rest >= 1) return { ...seq, ...pointer, level: 1, rest: 0.55 };
    return seq;
  }

  function step(now) {
    const target = goal(now);
    const playing = began !== null && now - began < SEQUENCE_MS;
    let moving = playing;
    for (const key of Object.keys(target)) {
      const diff = target[key] - current[key];
      // The sequence is eased already; once it has played, the pointer's light comes and goes with a lag.
      if (!playing && began !== null && !reduced && Math.abs(diff) > 1e-4) {
        current[key] += diff * 0.12;
        moving = true;
      } else current[key] = target[key];
    }
    u.uLight.value = [current.x, current.y];
    u.uRadius.value = [current.rx, current.ry];
    u.uLevel.value = current.level;
    u.uFront.value = current.front;
    u.uRest.value = current.rest;
    return moving;
  }

  function tick(now) {
    const moving = step(now);
    renderer.render({ scene: mesh });
    if (first) {
      first = false;
      onReady?.();
    }
    if (moving && visible) raf = requestAnimationFrame(tick);
    else {
      running = false;
      box.dataset.motion = 'idle';
    }
  }

  function wake() {
    if (running || !visible) return;
    running = true;
    box.dataset.motion = 'moving';
    raf = requestAnimationFrame(tick);
  }

  const onPointer = (e) => {
    const r = box.getBoundingClientRect();
    const bx = (e.clientX - r.left) / r.width;
    const by = (e.clientY - r.top) / r.height;
    const over = bx >= -0.05 && bx <= 1.05 && by >= 0 && by <= 1;
    if (!over) {
      if (pointer) {
        pointer = null;
        wake();
      }
      return;
    }
    pointer = { x: bx, y: by, rx: 0.42, ry: 0.2 };
    wake();
  };
  const resize = new ResizeObserver(() => {
    frame();
    wake();
  });
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
  });
  // The lines arrive when their block is well inside the viewport (scroll.js, useSeen); so does the light.
  const cue = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting || began !== null) return;
      began = performance.now();
      cue.disconnect();
      wake();
    },
    { rootMargin: '0px 0px -30% 0px' },
  );
  const lost = (e) => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    onLost?.();
  };

  frame();
  resize.observe(box);
  seen.observe(box);
  if (began === null) cue.observe(box);
  canvas.addEventListener('webglcontextlost', lost);
  if (!reduced && !coarse) window.addEventListener('pointermove', onPointer, { passive: true });
  wake();

  return {
    destroy() {
      cancelAnimationFrame(raf);
      resize.disconnect();
      seen.disconnect();
      cue.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      window.removeEventListener('pointermove', onPointer);
      loseContext();
    },
  };
}
