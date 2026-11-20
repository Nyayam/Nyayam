// The opening's centrepiece (the lead's request, 20 Nov 2026; DEC-066): the illuminated Preamble page of the
// hand-written Constitution, in the dark, under a moving light — the way a museum lights a manuscript.
//
// Real material only (IMAGE_PROVENANCE.md, `manuscript-preamble`): nothing is drawn that is not on the page. The
// relief comes from the scan itself (its brightness read as height), so the ink and the painted gold catch the
// light. After the opening words arrive, the light finds the manuscript's own "WE, THE PEOPLE OF INDIA", then
// JUSTICE, LIBERTY, EQUALITY and FRATERNITY where the calligrapher wrote them, and opens out over the page. Then it
// follows the pointer (fine pointers) or drifts with scrolling (touch). Under reduced motion it draws the open,
// resting light once and never moves.
//
// One full-frame triangle and one fragment shader, through OGL (as ink.js). It draws only while something moves and
// stops completely otherwise. Returns null when WebGL is unavailable; the caller keeps the still image.
import { Mesh, Program, Renderer, Texture, Triangle } from 'ogl';
import { webglAvailable } from './webgl.js';

// Where the lines are on the scan (fractions of width and height, y from the top). Measured from word boxes that
// Windows OCR returned for the 1336 x 1800 scan on 20 Nov 2026, and checked by eye.
const SPOTS = {
  title: { x: 0.53, y: 0.27, rx: 0.3, ry: 0.07 },
  people: { x: 0.43, y: 0.372, rx: 0.3, ry: 0.038 }, // from the illuminated W to "INDIA"
  ideals: [
    { x: 0.295, y: 0.469, rx: 0.115, ry: 0.03 }, // JUSTICE
    { x: 0.3, y: 0.498, rx: 0.115, ry: 0.03 }, // LIBERTY
    { x: 0.312, y: 0.559, rx: 0.12, ry: 0.03 }, // EQUALITY
    { x: 0.33, y: 0.618, rx: 0.14, ry: 0.03 }, // FRATERNITY
  ],
  rest: { x: 0.52, y: 0.52, rx: 0.5, ry: 0.42 },
};

// The light's path: [spot, move ms, hold ms, strength].
const PATH = [
  [SPOTS.title, 1000, 700, 0.75],
  [SPOTS.people, 1100, 1100, 1],
  ...SPOTS.ideals.map((s) => [s, 650, 520, 1]),
  [SPOTS.rest, 1400, 0, 0.82],
];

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
uniform sampler2D tMap;
uniform vec2 uTexel;     // one texel of the scan
uniform vec4 uView;      // the part of the page in the box: x0, y0, x1, y1 (page fractions, y down)
uniform vec4 uFade;      // how far each box edge dissolves into the night: left, right, top, bottom
uniform vec2 uLight;     // the light's centre on the page (y down)
uniform vec2 uRadius;    // its spread
uniform float uLevel;    // its strength
uniform float uAmbient;  // the page in the dark
uniform vec3 uNight;
varying vec2 vUv;

float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

void main() {
  vec2 box = vec2(vUv.x, 1.0 - vUv.y);
  vec2 p = mix(uView.xy, uView.zw, box);
  float inside = step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0);
  vec2 t = vec2(p.x, 1.0 - p.y);
  vec3 tex = texture2D(tMap, t).rgb;

  // Relief from the scan: brightness as height, so strokes and gilding stand out under a raking light.
  float h = luma(tex);
  float hx = luma(texture2D(tMap, t + vec2(uTexel.x, 0.0)).rgb);
  float hy = luma(texture2D(tMap, t + vec2(0.0, uTexel.y)).rgb);
  vec3 n = normalize(vec3((h - hx) * 5.0, (h - hy) * 5.0, 1.0));

  vec2 lt = vec2(uLight.x, 1.0 - uLight.y);
  vec3 L = normalize(vec3((lt - t) * vec2(1.6, 1.6), 0.5));
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  vec2 d = (p - uLight) / uRadius;
  float pool = exp(-dot(d, d) * 1.7) * uLevel;
  float diffuse = max(dot(n, L), 0.0);
  float gold = smoothstep(0.06, 0.18, tex.r - tex.b) * smoothstep(0.34, 0.62, h);
  float glint = pow(max(dot(n, H), 0.0), 34.0) * gold;

  vec3 warm = vec3(1.0, 0.95, 0.86);
  vec3 lit = tex * (uAmbient + pool * (0.3 + 0.95 * diffuse)) * warm + vec3(1.0, 0.84, 0.52) * glint * pool * 1.5;

  float fade = smoothstep(0.0, uFade.x, box.x) * smoothstep(0.0, uFade.y, 1.0 - box.x)
             * smoothstep(0.0, uFade.z, box.y) * smoothstep(0.0, uFade.w, 1.0 - box.y);
  gl_FragColor = vec4(mix(uNight, lit, fade * inside), 1.0);
}`;

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const NIGHT = [14 / 255, 16 / 255, 20 / 255]; // --hp-night

/** The light at time `ms` into its path: { x, y, rx, ry, level }, and whether the path has ended. */
function onPath(ms) {
  let t = ms;
  let from = { ...PATH[0][0], level: 0 };
  for (const [spot, move, hold, level] of PATH) {
    const to = { ...spot, level };
    if (t < move) {
      const k = easeInOut(clamp01(t / Math.max(1, move)));
      return { light: mix(from, to, k), done: false };
    }
    t -= move;
    if (t < hold) return { light: to, done: false };
    t -= hold;
    from = to;
  }
  return { light: from, done: true };
}

function mix(a, b, k) {
  const out = {};
  for (const key of Object.keys(b)) out[key] = a[key] + (b[key] - a[key]) * k;
  return out;
}

/**
 * Build the scene in `canvas`, sized to `box`. Calls `onReady` after the first frame and `onLost` if the GPU
 * drops the context. Returns { destroy } or null.
 */
export async function createHero(box, canvas, { reduced, page, onReady, onLost }) {
  if (!webglAvailable()) return null;
  let renderer;
  try {
    renderer = new Renderer({ canvas, alpha: false, antialias: false, dpr: Math.min(window.devicePixelRatio || 1, 2) });
  } catch {
    return null;
  }
  const gl = renderer.gl;
  const loseContext = () => gl.getExtension('WEBGL_lose_context')?.loseContext();

  let image;
  try {
    const sharp = box.clientWidth * (window.devicePixelRatio || 1) > 700;
    image = new Image();
    image.decoding = 'async';
    image.src = sharp ? page.src : (page.small ?? page.src);
    await image.decode();
  } catch {
    loseContext();
    return null;
  }

  const program = new Program(gl, {
    vertex,
    fragment,
    uniforms: {
      tMap: { value: new Texture(gl, { image, generateMipmaps: false }) },
      uTexel: { value: [1 / image.naturalWidth, 1 / image.naturalHeight] },
      uView: { value: [0, 0, 1, 1] },
      uFade: { value: [0.3, 0.06, 0.08, 0.1] },
      uLight: { value: [SPOTS.title.x, SPOTS.title.y] },
      uRadius: { value: [SPOTS.title.rx, SPOTS.title.ry] },
      uLevel: { value: 0 },
      uAmbient: { value: 0 },
      uNight: { value: NIGHT },
    },
  });
  const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });
  const pageAspect = image.naturalWidth / image.naturalHeight;
  const u = program.uniforms;

  // ------------------------------------------------------------------ framing
  // Beside the words (a tall box) the whole width of the page shows; under them on a phone (a wider box) the
  // light's lines fill it. The page is centred on its text, and its edges dissolve into the night.
  const frame = () => {
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    const aspect = w / h;
    const tall = aspect < 1;
    const visibleH = tall ? 0.9 : 0.58;
    const visibleW = (aspect * visibleH) / pageAspect;
    const cx = tall ? 0.52 : 0.46;
    const cy = tall ? 0.5 : 0.5;
    u.uView.value = [cx - visibleW / 2, cy - visibleH / 2, cx + visibleW / 2, cy + visibleH / 2];
    u.uFade.value = tall ? [0.32, 0.08, 0.1, 0.12] : [0.1, 0.1, 0.14, 0.16];
  };

  // ------------------------------------------------------------------ motion
  const startedAt = performance.now();
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const target = { ...SPOTS.rest, level: 0.82, ambient: 0.13 };
  const current = { ...target };
  let pathDone = reduced;
  let pointerSpot = null; // the pointer's spot on the page while it is over the box
  let scrollShift = 0;
  let visible = true;
  let raf = 0;
  let running = false;
  let first = true;

  const apply = (s) => {
    u.uLight.value = [s.x, s.y];
    u.uRadius.value = [s.rx, s.ry];
    u.uLevel.value = s.level;
    u.uAmbient.value = s.ambient;
  };

  function step(now) {
    if (!pathDone) {
      const { light, done } = onPath(now - startedAt);
      const ambient = 0.13 * clamp01((now - startedAt) / 1600);
      Object.assign(current, light, { ambient });
      pathDone = done;
      apply(current);
      return true;
    }
    const goal = pointerSpot ?? { ...SPOTS.rest, y: SPOTS.rest.y + scrollShift * 0.25, level: 0.82 - scrollShift * 0.3 };
    Object.assign(target, goal, { ambient: 0.13 });
    let moving = false;
    for (const key of Object.keys(target)) {
      const diff = target[key] - current[key];
      if (Math.abs(diff) > 1e-4) {
        current[key] += diff * 0.075;
        moving = true;
      } else current[key] = target[key];
    }
    apply(current);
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

  // ------------------------------------------------------------------ inputs
  const onPointer = (e) => {
    if (!pathDone) return;
    const r = box.getBoundingClientRect();
    const bx = (e.clientX - r.left) / r.width;
    const by = (e.clientY - r.top) / r.height;
    if (bx < -0.05 || bx > 1.05 || by < -0.05 || by > 1.05) {
      if (pointerSpot) {
        pointerSpot = null;
        wake();
      }
      return;
    }
    const [x0, y0, x1, y1] = u.uView.value;
    pointerSpot = { x: x0 + (x1 - x0) * bx, y: y0 + (y1 - y0) * by, rx: 0.2, ry: 0.13, level: 1 };
    wake();
  };
  const onScroll = () => {
    const r = box.getBoundingClientRect();
    scrollShift = clamp01(-r.top / Math.max(1, r.height));
    if (pathDone) wake();
  };
  const resize = new ResizeObserver(() => {
    frame();
    wake();
  });
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
  });
  const lost = (e) => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    onLost?.();
  };

  frame();
  if (reduced) apply(current);
  resize.observe(box);
  seen.observe(box);
  canvas.addEventListener('webglcontextlost', lost);
  if (!reduced) {
    if (!coarse) window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
  }
  wake();

  return {
    destroy() {
      cancelAnimationFrame(raf);
      resize.disconnect();
      seen.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('scroll', onScroll);
      loseContext();
    },
  };
}
