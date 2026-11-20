// Layers: the strata as a geological block diagram. three.js (WebGLRenderer), imperative, rendered on demand.
//   X — provisions, grouped by rule.          Y (up) — time: a version is a block from the day it took effect to
//   Z — hierarchy: the parent Act behind,     the day it was replaced, so older text lies lower, like sediment.
//       the instrument that applies in front.
// The chosen date is a horizontal plane through the strata. Below it is history; the face it cuts is the law in
// force; above it is what has not happened yet (drawn as outlines only). Amendments are seams across exactly the
// columns they change. Every number shown with this scene is DOM text, placed by `project()`.
// P-3 study (setPendingStyle): "strata" draws a made-but-waiting text as an outlined stratum above the plane; "held"
// gives it no volume at all, only a dashed footprint and a dashed seam at the date it begins (dashed: scheduled; solid:
// happened), and draws nothing for a text not yet made.
import * as THREE from 'three';
import { DAY, INSTRUMENTS, T_MAX, T_MIN, YEAR, D, stateAt } from './strata.js';

export const BG = '#0d1016';
const BG_C = new THREE.Color(BG);
const PAPER = new THREE.Color('#f3f5f8');
const QUIET_CAP = new THREE.Color('#5b6372');
const YH = 1.55; // world units per year
const CW = 1; // column width and depth
const GAP = 0.07; // the groove between provisions of one rule: the face reads as one body of strata
const GROUP_GAP = 1.7;
const LANE_BACK = -1.55; // z of the parent Act's lane
const EXTRACT = 4.4; // how far an inspected core slides out of the section, towards the reader
export const yOf = (t) => ((t - T_MIN) / YEAR) * YH;
const Y_TOP = yOf(T_MAX);
const approach = (cur, tgt, rate, dt) => cur + (tgt - cur) * (1 - Math.exp(-rate * dt));
const EDGES = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);

/** Year lines (varves) on solid strata: a hairline every 1 January, so time can be counted on the blocks. */
function withVarves(material) {
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uYear0 = { value: yOf(D('2019-01-01')) };
    sh.uniforms.uYH = { value: YH };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vWorldY;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n  vWorldY = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vWorldY;\nuniform float uYear0;\nuniform float uYH;')
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n  float yr = (vWorldY - uYear0) / uYH;\n  float dist = min(fract(yr), 1.0 - fract(yr)) * uYH;\n  diffuseColor.rgb *= mix(0.72, 1.0, smoothstep(0.006, 0.022, dist));',
      );
  };
  material.customProgramCacheKey = () => 'strata-varves';
  return material;
}

/** Diagonal hatching: a layer whose in-force date is not recorded in this research set. */
function hatched(material) {
  material.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n  vW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n  float h = step(0.5, fract((vW.x + vW.y + vW.z) * 2.2));\n  diffuseColor.rgb *= mix(0.62, 1.0, h);');
  };
  material.customProgramCacheKey = () => 'strata-hatch';
  return material;
}

export class StrataScene {
  constructor(host, { mobile = false } = {}) {
    this.host = host;
    this.mobile = mobile;
    this.reduced = false;
    this.listeners = new Set();
    const r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(mobile ? 1.5 : 2, window.devicePixelRatio || 1));
    r.localClippingEnabled = true;
    r.shadowMap.enabled = !mobile;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.domElement.setAttribute('aria-hidden', 'true');
    r.domElement.className = 'absolute inset-0 size-full touch-none';
    host.appendChild(r.domElement);
    this.renderer = r;
    this.scene = new THREE.Scene();
    this.scene.background = BG_C;
    this.camera = new THREE.PerspectiveCamera(17, 1, 0.5, 1200); // a long lens: a measured section, not a dramatic one
    this.w = Math.max(1, host.clientWidth);
    this.h = Math.max(1, host.clientHeight);

    this.scene.add(new THREE.HemisphereLight(0xdfe7f2, 0x161a22, 1.25));
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(-30, 46, 40);
    key.castShadow = !mobile;
    Object.assign(key.shadow.camera, { left: -40, right: 40, top: 30, bottom: -10, near: 1, far: 160 });
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0006;
    this.scene.add(key);
    this.key = key;
    const rim = new THREE.DirectionalLight(0x9fb4d8, 0.5);
    rim.position.set(30, 20, -40);
    this.scene.add(rim);

    // The date: one clipping plane shared by every material. Solid strata keep what is below it, outlines what is above.
    this.below = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
    this.above = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    this.solidMat = withVarves(new THREE.MeshLambertMaterial({ color: 0xffffff, clippingPlanes: [this.below], clipShadows: true }));
    this.ghostMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false, clippingPlanes: [this.above] });
    this.edgeMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, clippingPlanes: [this.above] });
    this.capMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.seamMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    this.hatchMat = hatched(new THREE.MeshLambertMaterial({ color: '#59616f', clippingPlanes: [this.below] }));
    this.hatchGhostMat = new THREE.MeshBasicMaterial({ color: INSTRUMENTS.act.color, transparent: true, opacity: 0.08, depthWrite: false, clippingPlanes: [this.above] });
    this.footMat = new THREE.LineDashedMaterial({ vertexColors: true, dashSize: 0.16, gapSize: 0.1, clippingPlanes: [this.above] });
    this.pendingStyle = 'held';
    this.unit = unit;

    // The measuring board behind the section: a dark panel with a line every 1 January.
    this.board = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.1), new THREE.MeshLambertMaterial({ color: '#141821' }));
    this.board.receiveShadow = !mobile;
    this.scene.add(this.board);
    this.yearLines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#2a3140' }));
    this.scene.add(this.yearLines);
    this.plinth = new THREE.Mesh(new THREE.BoxGeometry(1, 0.5, 1), new THREE.MeshLambertMaterial({ color: '#1a1f29' }));
    this.plinth.receiveShadow = !mobile;
    this.scene.add(this.plinth);

    // The present: a sheet of light-catching glass with a hard edge.
    this.plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf3f5f8, transparent: true, opacity: 0.045, depthWrite: false, side: THREE.DoubleSide }));
    this.scene.add(this.plane);
    this.planeEdge = new THREE.LineLoop(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xf3f5f8, transparent: true, opacity: 0.85 }));
    this.scene.add(this.planeEdge);

    this.cam = { az: -0.5, el: 0.2, d: 60, tx: 0, ty: 6, tz: 0 };
    this.tcam = { ...this.cam };
    this.user = { az: 0, el: 0, zoom: 1 }; // the reader's own orbit and zoom, on top of the framing
    this.t = D('2026-10-05');
    this.tt = this.t;
    this.focus = { inspected: null, matches: null, group: null, hover: null };
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.tmpM = new THREE.Matrix4();
    this.tmpC = new THREE.Color();
    this.raf = 0;
    this.last = null;
  }

  // ---------- topic: lay out columns and build the instanced strata ----------
  setTopic(topic, { instant = false } = {}) {
    this.topic = topic;
    for (const o of [this.solid, this.ghost, this.edges, this.caps, this.seams, this.hatch, this.hatchGhost, this.feet, this.dashes]) {
      if (!o) continue;
      this.scene.remove(o);
      o.geometry !== this.unit && o.geometry.dispose();
      o.dispose?.();
    }
    // Columns left to right, a wider gap between rules. The value topic: three wide columns, apart, so the Act's
    // lane behind them can be seen.
    const wide = topic.columns.some((c) => c.act);
    const cw = wide ? 3.4 : CW;
    const gap = wide ? 3.2 : GAP;
    this.cw = cw;
    let x = 0;
    let prevGroup = null;
    for (const c of topic.columns) {
      if (prevGroup && c.group !== prevGroup) x += GROUP_GAP - gap;
      c.x = x + cw / 2;
      x += cw + gap;
      prevGroup = c.group;
    }
    const width = x - gap;
    for (const c of topic.columns) c.x -= width / 2;
    this.width = width;
    this.groupSpans = topic.groups.map((g) => {
      const cs = topic.columns.filter((c) => c.group === g.id);
      return { group: g, x0: cs[0].x - cw / 2, x1: cs.at(-1).x + cw / 2, columns: cs };
    });

    // Pieces: every stratum that occupies space. Front lane: the provision's versions; back lane: the Act.
    const pieces = [];
    const add = (p) => pieces.push({ ...p, grow: instant ? 1 : 0, dz: 0, tdz: 0, dim: 0, tdim: 0, col: new THREE.Color(), tcol: new THREE.Color() });
    for (const c of topic.columns) {
      for (const ver of c.versions) add({ kind: 'version', c, ver, inst: ver.inst, x: c.x, z: 0, w: cw, d: CW, y0: yOf(ver.from), y1: ver.to === Infinity ? Y_TOP : yOf(ver.to) });
      if (c.insertion) add({ kind: 'insertion', c, ver: c.insertion, inst: c.insertion.inst, x: c.x + cw / 2 + 0.13, z: 0.18, w: 0.22, d: 0.62, y0: yOf(c.insertion.from), y1: Y_TOP });
      if (c.act) {
        add({ kind: 'dormant', c, ver: c.act, inst: 'act', x: c.x, z: LANE_BACK - 0.4, w: cw, d: CW, y0: yOf(c.act.from), y1: yOf(c.act.inForce) });
        add({ kind: 'act', c, ver: c.act, inst: 'act', x: c.x, z: LANE_BACK - 0.4, w: cw, d: CW, y0: yOf(c.act.inForce), y1: Y_TOP });
      }
    }
    this.pieces = pieces;
    const solids = pieces.filter((p) => p.kind !== 'dormant');
    this.solidPieces = solids;
    this.solid = new THREE.InstancedMesh(this.unit, this.solidMat, solids.length);
    this.ghost = new THREE.InstancedMesh(this.unit, this.ghostMat, solids.length);
    this.solid.castShadow = !this.mobile;
    this.solid.receiveShadow = !this.mobile;
    // Hatched: enacted but not in force (the value topic), or a parent whose commencement is not recorded here.
    const hatchPieces = pieces.filter((p) => p.kind === 'dormant');
    if (topic.parent) hatchPieces.push({ kind: 'wall', inst: 'act', x: 0, z: LANE_BACK + 0.55, w: width + 1.2, d: 0.12, y0: yOf(D(INSTRUMENTS.act.made)), y1: Y_TOP, grow: instant ? 1 : 0, dz: 0, tdz: 0, dim: 0, tdim: 0 });
    this.hatchPieces = hatchPieces;
    this.hatch = new THREE.InstancedMesh(this.unit, this.hatchMat, Math.max(1, hatchPieces.length));
    this.hatchGhost = new THREE.InstancedMesh(this.unit, this.hatchGhostMat, Math.max(1, hatchPieces.length));
    this.hatch.castShadow = !this.mobile;
    // Outlines for everything above the plane (24 vertices per box).
    const edgeGeo = new THREE.BufferGeometry();
    edgeGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pieces.length * 72), 3).setUsage(THREE.DynamicDrawUsage));
    edgeGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pieces.length * 72), 3).setUsage(THREE.DynamicDrawUsage));
    this.edges = new THREE.LineSegments(edgeGeo, this.edgeMat);
    // Footprints ("held"): a dashed rectangle where a made-but-waiting text will begin (8 vertices per piece).
    const footGeo = new THREE.BufferGeometry();
    for (const [name, n] of [['position', 3], ['color', 3], ['lineDistance', 1]]) footGeo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(pieces.length * 8 * n), n).setUsage(THREE.DynamicDrawUsage));
    this.feet = new THREE.LineSegments(footGeo, this.footMat);
    // Cut faces at the plane, and seams where an instrument starts a new version.
    this.caps = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.05, 1), this.capMat, pieces.length);
    const seams = [];
    for (const c of topic.columns) {
      for (const ver of c.versions) if (ver.how !== 'made') seams.push({ c, ver, inst: ver.inst, at: ver.from, how: ver.how });
      if (c.insertion) seams.push({ c, ver: c.insertion, inst: c.insertion.inst, at: c.insertion.from, how: 'inserted', side: true });
      if (c.corrigendum) seams.push({ c, inst: 'corr', at: c.corrigendum.at, how: 'corrected', film: true });
    }
    this.seamList = seams;
    this.seams = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), this.seamMat, Math.max(1, seams.length));
    // "Held": a waiting seam is drawn as four dashes, legible from any distance (a footprint alone is nearly edge-on).
    this.dashes = new THREE.InstancedMesh(this.seams.geometry, this.seamMat, Math.max(1, seams.length * 4));
    for (const o of [this.solid, this.ghost, this.hatch, this.hatchGhost, this.edges, this.caps, this.seams, this.feet, this.dashes]) {
      o.frustumCulled = false;
      this.scene.add(o);
    }
    for (const p of pieces) p.col.copy(this.colorFor(p, this.t)), p.tcol.copy(p.col);

    // The board, the plinth and the plane span the section.
    const depth = (topic.columns.some((c) => c.act) ? -LANE_BACK : 0.6) + CW + EXTRACT * 0.2;
    this.bounds = { x0: -width / 2 - 0.8, x1: width / 2 + 0.8, z0: LANE_BACK - 0.9, z1: CW / 2 + 0.8, y0: yOf(T_MIN), y1: Y_TOP };
    const B = this.bounds;
    this.board.scale.set(B.x1 - B.x0 + 1.2, Y_TOP + 0.6, 1);
    this.board.position.set(0, Y_TOP / 2 - 0.3, B.z0 - 0.15);
    this.plinth.scale.set(B.x1 - B.x0 + 1.2, 1, B.z1 - B.z0 + 0.4);
    this.plinth.position.set(0, -0.25, (B.z0 + B.z1) / 2 + 0.05);
    const yl = [];
    for (let yr = 2019; yr <= 2027; yr++) {
      const y = yOf(D(`${yr}-01-01`));
      if (y < 0) continue;
      yl.push(B.x0 - 0.6, y, B.z0 - 0.09, B.x1 + 0.6, y, B.z0 - 0.09);
    }
    this.yearLines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(yl, 3));
    this.plane.scale.set(B.x1 - B.x0 + 0.6, 1, B.z1 - B.z0 + EXTRACT);
    this.plane.position.set(0, 0, (B.z0 + B.z1 + EXTRACT) / 2);
    const px = (B.x1 - B.x0 + 0.6) / 2;
    const pz0 = B.z0 - 0.0;
    const pz1 = B.z1 + EXTRACT;
    this.planeEdge.geometry.setFromPoints([new THREE.Vector3(-px, 0, pz0), new THREE.Vector3(px, 0, pz0), new THREE.Vector3(px, 0, pz1), new THREE.Vector3(-px, 0, pz1)]);
    this.key.shadow.camera.left = B.x0 - 4;
    this.key.shadow.camera.right = B.x1 + 4;
    this.key.shadow.camera.top = Y_TOP + 6;
    this.key.shadow.camera.updateProjectionMatrix();

    // Deposition: on arrival, the strata are laid down in the order the law was made.
    this.deposit = instant || this.reduced ? null : { start: performance.now(), dur: 1500 };
    this.focus = { inspected: null, matches: null, group: null, hover: null };
    this.frame();
    this.snapCamera();
    this.renderer.compile(this.scene, this.camera);
    this.dirty = true;
    this.geomDirty = true;
    this.kick();
  }

  // ---------- state ----------
  colorFor(p, t) {
    if (!p.base) {
      p.base = new THREE.Color(INSTRUMENTS[p.inst].color);
      p.quiet = p.base.clone().lerp(BG_C, 0.45);
      p.muted = p.base.clone().lerp(new THREE.Color('#3c4350'), 0.68);
    }
    if (p.kind === 'act') {
      // The Act's figure in force but displaced by the Rules in front of it: present, quieter.
      return p.c.versions.some((x) => x.from <= t && t < x.to) ? p.quiet : p.base;
    }
    return stateAt(p.ver, t) === 'superseded' ? p.muted : p.base;
  }

  /** Is this piece cut by the plane, i.e. is it a face of the law in force? */
  isCurrent(p, t) {
    if (p.kind === 'dormant') return t >= p.ver.from && t < p.ver.inForce;
    if (p.kind === 'act') return t >= p.ver.inForce;
    if (p.kind === 'wall') return false;
    return t >= p.ver.from && t < p.ver.to;
  }

  setDate(t, { instant = false } = {}) {
    this.tt = Math.max(T_MIN, Math.min(T_MAX, t));
    if (instant || this.reduced) this.t = this.tt;
    this.dirty = true;
    this.kick();
  }

  /** P-3 study: how a text that is made but not in force on the date is drawn ("strata" or "held"). */
  setPendingStyle(style) {
    if (style === this.pendingStyle) return;
    this.pendingStyle = style;
    this.dirty = true;
    this.kick();
  }

  setFocus(focus) {
    this.focus = { ...this.focus, ...focus };
    for (const p of this.pieces) {
      const c = p.c;
      const insp = this.focus.inspected;
      p.tdz = insp && c === insp ? EXTRACT : 0;
      const m = this.focus.matches;
      const g = this.focus.group;
      p.tdim = insp ? (c === insp ? 0 : 0.86) : m ? (m.has(c) ? 0 : 0.78) : g && c && c.group !== g ? 0.66 : 0;
    }
    this.frame();
    this.dirty = true;
    this.kick();
  }

  /** Camera framing by projection (as in the Relief): the smallest distance at which the points fit a safe area. */
  frame() {
    if (!this.topic) return;
    const insp = this.focus.inspected;
    const narrow = this.w < 640;
    let cols = this.topic.columns;
    if (insp) cols = [insp];
    else if (this.focus.matches?.size) cols = this.topic.columns.filter((c) => this.focus.matches.has(c));
    else if (this.focus.group) cols = this.topic.columns.filter((c) => c.group === this.focus.group);
    else if (narrow && this.topic.id === 'ecommerce') cols = this.topic.columns.filter((c) => c.group === 'r4');
    const x0 = Math.min(...cols.map((c) => c.x)) - this.cw;
    const x1 = Math.max(...cols.map((c) => c.x)) + this.cw + (insp ? 0.3 : 0);
    const z0 = insp ? EXTRACT - 0.8 : cols.some((c) => c.act) ? LANE_BACK - 1.0 : this.topic.parent ? LANE_BACK - 0.4 : -0.6;
    const z1 = insp ? EXTRACT + 0.8 : CW / 2 + 0.3;
    const pts = [];
    for (const x of [x0, x1]) for (const z of [z0, z1]) for (const y of [-1.2, Y_TOP + 0.3]) pts.push([x, y, z]);
    const az = insp ? -0.62 : this.topic.columns.some((c) => c.act) ? -0.72 : -0.3;
    const el = insp ? 0.1 : 0.22;
    // Safe area: the time blade on the left; the reading card on the right while inspecting; question on top.
    const base = this.safe ?? { l: 130, r: 40, t: 150, b: 60 };
    const m = { ...base, r: insp && !narrow ? Math.max(base.r, Math.min(580, this.w * 0.47)) : base.r };
    const f = this.fit(pts, az, el, m);
    this.tcam = { ...this.tcam, ...f, az, el };
  }

  fit(points, az, el, m) {
    const cam = this.fitCam ?? (this.fitCam = new THREE.PerspectiveCamera());
    cam.fov = this.camera.fov;
    cam.aspect = this.w / this.h;
    cam.near = 0.5;
    cam.far = 2000;
    cam.updateProjectionMatrix();
    const safe = { l: -1 + (2 * m.l) / this.w, r: 1 - (2 * m.r) / this.w, t: 1 - (2 * m.t) / this.h, b: -1 + (2 * m.b) / this.h };
    const v = new THREE.Vector3();
    const tanH = Math.tan((cam.fov * Math.PI) / 360);
    let tx = points.reduce((s, p) => s + p[0], 0) / points.length;
    let ty = points.reduce((s, p) => s + p[1], 0) / points.length;
    let tz = points.reduce((s, p) => s + p[2], 0) / points.length;
    const place = (d) => {
      cam.position.set(tx + d * Math.cos(el) * Math.sin(-az), ty + d * Math.sin(el), tz + d * Math.cos(el) * Math.cos(az));
      cam.lookAt(tx, ty, tz);
      cam.updateMatrixWorld();
    };
    const extent = (d) => {
      place(d);
      const e = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
      for (const p of points) {
        v.set(p[0], p[1], p[2]).project(cam);
        e.x0 = Math.min(e.x0, v.x);
        e.x1 = Math.max(e.x1, v.x);
        e.y0 = Math.min(e.y0, v.y);
        e.y1 = Math.max(e.y1, v.y);
      }
      return e;
    };
    let d = 60;
    for (let round = 0; round < 4; round++) {
      let lo = 4;
      let hi = 1600;
      for (let k = 0; k < 24; k++) {
        const mid = (lo + hi) / 2;
        const e = extent(mid);
        if (e.x1 - e.x0 <= safe.r - safe.l && e.y1 - e.y0 <= safe.t - safe.b) hi = mid;
        else lo = mid;
      }
      d = hi;
      const e = extent(d);
      const dx = (e.x0 + e.x1) / 2 - (safe.l + safe.r) / 2;
      const dy = (e.y0 + e.y1) / 2 - (safe.b + safe.t) / 2;
      cam.matrixWorld.extractBasis(this.ax ?? (this.ax = new THREE.Vector3()), this.ay ?? (this.ay = new THREE.Vector3()), this.az3 ?? (this.az3 = new THREE.Vector3()));
      const sx = dx * d * tanH * cam.aspect;
      const sy = dy * d * tanH;
      tx += this.ax.x * sx + this.ay.x * sy;
      ty += this.ax.y * sx + this.ay.y * sy;
      tz += this.ax.z * sx + this.ay.z * sy;
    }
    let lo = 4;
    let hi = 1600;
    for (let k = 0; k < 24; k++) {
      const mid = (lo + hi) / 2;
      const e = extent(mid);
      if (e.x0 >= safe.l && e.x1 <= safe.r && e.y0 >= safe.b && e.y1 <= safe.t) hi = mid;
      else lo = mid;
    }
    return { d: hi, tx, ty, tz };
  }

  snapCamera() {
    Object.assign(this.cam, this.tcam);
  }

  /** Screen margins (px) the DOM overlays occupy: the question, the controls, the time blade, the rails. */
  setSafe(m) {
    this.safe = m;
    this.frame();
    if (!this.framedOnce) {
      this.snapCamera();
      this.framedOnce = true;
    }
    this.dirty = true;
    this.kick();
  }

  // ---------- loop ----------
  kick() {
    if (this.raf) return;
    if (!this.running) this.last = null;
    this.running = true;
    this.raf = requestAnimationFrame((t) => this.tick(t));
  }

  tick(now) {
    this.raf = 0;
    const dt = this.last == null ? 1 / 60 : Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    let moving = false;
    // Ease towards the target and land on it exactly once close: the loop stops when nothing moves, and stopping short
    // left the date plane up to 0.6 day below a key date (on 31 December 2026 under a question about 1 January 2027).
    const go = (cur, tgt, rate, eps) => {
      const v = this.reduced ? tgt : approach(cur, tgt, rate, dt);
      if (Math.abs(v - tgt) > eps) {
        moving = true;
        return v;
      }
      return tgt;
    };
    // The date eases only for jumps (a key-date button); dragging sets it exactly (see setDate from the blade).
    const prevT = this.t;
    this.t = go(this.t, this.tt, 7, DAY * 0.6);
    if (this.t !== prevT) {
      this.dirty = true;
      // The plane passed an instrument's seam: that seam is the event; mark it for a moment (not under reduced motion).
      if (!this.reduced) for (const sm of this.seamList ?? []) if ((prevT < sm.at) !== (this.t < sm.at)) sm.flash = 1;
    }
    for (const sm of this.seamList ?? []) {
      if (sm.flash > 0) {
        sm.flash = Math.max(0, sm.flash - dt / 0.9);
        this.dirty = true;
        moving = true;
      }
    }
    if (this.deposit) {
      const k = (now - this.deposit.start) / this.deposit.dur;
      for (const p of [...this.pieces, ...this.hatchPieces]) {
        // Each stratum grows in the order of its start date: the section is laid down in legal time.
        const start = (p.y0 / Y_TOP) * 0.6;
        p.grow = ease(Math.max(0, Math.min(1, (k - start) / 0.4)));
      }
      if (k >= 1) this.deposit = null;
      this.dirty = true;
      this.geomDirty = true;
      moving = true;
    }
    for (const p of this.pieces) {
      const before = p.dz + p.dim;
      const dzBefore = p.dz;
      p.dz = go(p.dz, p.tdz, 6, 0.003);
      if (p.dz !== dzBefore) this.geomDirty = true;
      p.dim = go(p.dim, p.tdim, 8, 0.003);
      p.tcol.copy(this.colorFor(p, this.t));
      const dc = Math.abs(p.col.r - p.tcol.r) + Math.abs(p.col.g - p.tcol.g) + Math.abs(p.col.b - p.tcol.b);
      if (dc > 0.002) {
        p.col.lerp(p.tcol, this.reduced ? 1 : 1 - Math.exp(-9 * dt));
        moving = true;
        this.dirty = true;
      }
      if (p.dz + p.dim !== before) this.dirty = true;
    }
    for (const k of ['d', 'tx', 'ty', 'tz', 'az', 'el']) this.cam[k] = go(this.cam[k], this.tcam[k], 4.5, k === 'az' || k === 'el' ? 0.0005 : this.cam.d * 0.0008);
    if (this.dirty) {
      this.update();
      this.dirty = false;
    }
    this.render();
    if (moving) this.raf = requestAnimationFrame((t) => this.tick(t));
    else this.running = false;
  }

  update() {
    const t = this.t;
    const yp = yOf(t);
    this.below.constant = yp;
    this.above.constant = -yp;
    this.plane.position.y = yp;
    this.planeEdge.position.y = yp + 0.002;
    const m = this.tmpM;
    const c = this.tmpC;
    const held = this.pendingStyle === 'held';
    const box = (p) => {
      const y0 = p.y0;
      const y1 = p.y0 + (p.y1 - p.y0) * p.grow;
      return { y0, h: Math.max(0.001, y1 - y0) };
    };
    // Solid and outline instances for the front-lane versions and the Act's in-force pieces.
    this.solidPieces.forEach((p, i) => {
      const b = box(p);
      m.makeScale(p.w, b.h, p.d).setPosition(p.x, b.y0, p.z + p.dz);
      this.solid.setMatrixAt(i, m);
      this.ghost.setMatrixAt(i, m);
      c.copy(p.col).lerp(BG_C, p.dim * 0.8);
      this.solid.setColorAt(i, c);
      // Outline brightness above the plane: made-but-waiting text is drawn clearly; a future that has no instrument
      // yet on this date is a faint trace.
      const s = p.kind === 'act' ? 'in-force' : stateAt(p.ver, t);
      const a = s === 'in-force' ? 1 : held ? 0 : s === 'pending' ? 0.4 : 0.12;
      c.lerp(BG_C, 1 - a);
      this.ghost.setColorAt(i, c);
    });
    for (const o of [this.solid, this.ghost]) {
      o.instanceMatrix.needsUpdate = true;
      if (o.instanceColor) o.instanceColor.needsUpdate = true;
    }
    this.hatchPieces.forEach((p, i) => {
      const b = box(p);
      m.makeScale(p.w, b.h, p.d).setPosition(p.x, b.y0, p.z + (p.dz ?? 0));
      this.hatch.setMatrixAt(i, m);
      this.hatchGhost.setMatrixAt(i, m);
    });
    this.hatch.count = this.hatchPieces.length;
    this.hatchGhost.count = this.hatchPieces.length;
    this.hatch.instanceMatrix.needsUpdate = true;
    this.hatchGhost.instanceMatrix.needsUpdate = true;

    // Outlines (all pieces; clipped to above the plane by the material). Positions only when blocks moved.
    const pos = this.edges.geometry.attributes.position;
    const col = this.edges.geometry.attributes.color;
    const geom = this.geomDirty !== false;
    this.geomDirty = false;
    let vi = 0;
    for (const p of this.pieces) {
      const s = p.kind === 'version' || p.kind === 'insertion' ? stateAt(p.ver, t) : 'in-force';
      const a = held && (s === 'pending' || s === 'future') ? 0 : s === 'pending' ? 1 : s === 'future' ? 0.28 : 0.4;
      c.copy(p.col).lerp(BG_C, 1 - a).lerp(BG_C, p.dim * 0.85);
      if (!geom) {
        for (let k = 0; k < 24; k++) col.setXYZ(vi++, c.r, c.g, c.b);
        continue;
      }
      const b = box(p);
      const x0 = p.x - p.w / 2;
      const x1 = p.x + p.w / 2;
      const z0 = p.z + p.dz - p.d / 2;
      const z1 = p.z + p.dz + p.d / 2;
      const y0 = b.y0;
      const y1 = b.y0 + b.h;
      const corners = [
        [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1],
        [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1],
      ];
      for (const [i0, i1] of EDGES) {
        pos.setXYZ(vi, ...corners[i0]);
        col.setXYZ(vi++, c.r, c.g, c.b);
        pos.setXYZ(vi, ...corners[i1]);
        col.setXYZ(vi++, c.r, c.g, c.b);
      }
    }
    if (geom) pos.needsUpdate = true;
    col.needsUpdate = true;
    this.edges.geometry.setDrawRange(0, vi);

    // Footprints: rebuilt on each update while "held" (a few hundred numbers); the dashes are measured along each edge.
    let fi = 0;
    if (held) {
      const fp = this.feet.geometry.attributes.position;
      const fc = this.feet.geometry.attributes.color;
      const fd = this.feet.geometry.attributes.lineDistance;
      for (const p of this.pieces) {
        if ((p.kind !== 'version' && p.kind !== 'insertion') || stateAt(p.ver, t) !== 'pending' || p.grow < 0.02) continue;
        c.copy(p.col).lerp(BG_C, p.dim * 0.85);
        const x0 = p.x - p.w / 2 - 0.05;
        const x1 = p.x + p.w / 2 + 0.05;
        const z0 = p.z + p.dz - p.d / 2 - 0.05;
        const z1 = p.z + p.dz + p.d / 2 + 0.05;
        const corners = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
        for (let k = 0; k < 4; k++) {
          const [ax, az] = corners[k];
          const [bx, bz] = corners[(k + 1) % 4];
          fp.setXYZ(fi, ax, p.y0, az);
          fc.setXYZ(fi, c.r, c.g, c.b);
          fd.setX(fi++, 0);
          fp.setXYZ(fi, bx, p.y0, bz);
          fc.setXYZ(fi, c.r, c.g, c.b);
          fd.setX(fi++, Math.hypot(bx - ax, bz - az));
        }
      }
      fp.needsUpdate = fc.needsUpdate = fd.needsUpdate = true;
    }
    this.feet.geometry.setDrawRange(0, fi);

    // Cut faces: the law in force on this date. Paper for the text that applies; quieter for a displaced or dormant one.
    let ci = 0;
    this.current = [];
    for (const p of this.pieces) {
      if (!this.isCurrent(p, t) || p.grow < 1) continue;
      const displaced = p.kind === 'act' && p.c.versions.some((x) => x.from <= t && t < x.to);
      const dormant = p.kind === 'dormant';
      m.makeScale(p.w + 0.04, 1, p.d + 0.04).setPosition(p.x, yp, p.z + p.dz);
      this.caps.setMatrixAt(ci, m);
      c.copy(displaced || dormant ? QUIET_CAP : PAPER).lerp(BG_C, p.dim * 0.7);
      this.caps.setColorAt(ci++, c);
      this.current.push({ p, displaced, dormant });
    }
    this.caps.count = ci;
    this.caps.instanceMatrix.needsUpdate = true;
    if (this.caps.instanceColor) this.caps.instanceColor.needsUpdate = true;

    // Seams: an amending instrument's line through the columns it changes. Faint before it is made; drawn while it
    // waits to take effect; solid once it has.
    this.seamList.forEach((s, i) => {
      const y = yOf(s.at);
      const p = this.pieces.find((q) => q.c === s.c && (s.ver ? q.ver === s.ver : q.kind === 'version'));
      const dz = p?.dz ?? 0;
      // "Held": an instrument's seam appears only once it has taken effect; until then the footprint stands for it.
      const grown = (p?.grow ?? 1) > 0.02 && !(held && t < s.at);
      const w = s.side ? 0.32 : this.cw + 0.16;
      const x = s.side ? s.c.x + this.cw / 2 + 0.13 : s.c.x;
      const f = s.flash ?? 0;
      const h = (s.film ? 0.035 : 0.09) * (1 + 2.2 * f);
      m.makeScale(grown ? w : 0.0001, h, s.side ? 0.72 : CW + 0.16).setPosition(x, y - h / 2, (s.side ? 0.18 : 0) + dz);
      this.seams.setMatrixAt(i, m);
      const inst = INSTRUMENTS[s.inst];
      const made = t >= D(inst.made);
      const live = t >= s.at;
      c.set(inst.color).lerp(BG_C, live ? 0 : made ? 0.35 : 0.82).lerp(PAPER, f * 0.7).lerp(BG_C, (p?.dim ?? 0) * 0.8);
      this.seams.setColorAt(i, c);
    });
    this.seams.count = this.seamList.length;
    this.seams.instanceMatrix.needsUpdate = true;
    if (this.seams.instanceColor) this.seams.instanceColor.needsUpdate = true;

    // "Held": the seam of a made-but-waiting instrument, dashed (four dashes, three gaps) at the date it will take effect.
    let di = 0;
    if (held) {
      for (const s of this.seamList) {
        if (s.film || t >= s.at || t < D(INSTRUMENTS[s.inst].made)) continue;
        const p = this.pieces.find((q) => q.c === s.c && (s.ver ? q.ver === s.ver : q.kind === 'version'));
        if ((p?.grow ?? 1) < 0.02) continue;
        const w = s.side ? 0.32 : this.cw + 0.16;
        const x0 = (s.side ? s.c.x + this.cw / 2 + 0.13 : s.c.x) - w / 2;
        const u = w / 7;
        c.set(INSTRUMENTS[s.inst].color).lerp(BG_C, (p?.dim ?? 0) * 0.8);
        for (let k = 0; k < 4; k++) {
          m.makeScale(u, 0.09, s.side ? 0.72 : CW + 0.16).setPosition(x0 + (2 * k + 0.5) * u, yOf(s.at) - 0.045, (s.side ? 0.18 : 0) + (p?.dz ?? 0));
          this.dashes.setMatrixAt(di, m);
          this.dashes.setColorAt(di++, c);
        }
      }
    }
    this.dashes.count = di;
    if (di) {
      this.dashes.instanceMatrix.needsUpdate = true;
      this.dashes.instanceColor.needsUpdate = true;
    }
  }

  render() {
    const { az, el, d, tx, ty, tz } = this.cam;
    const A = az + this.user.az;
    const E = Math.max(0.02, Math.min(0.9, el + this.user.el));
    const dd = d * this.user.zoom;
    this.camera.position.set(tx + dd * Math.cos(E) * Math.sin(-A), ty + dd * Math.sin(E), tz + dd * Math.cos(E) * Math.cos(A));
    this.camera.lookAt(tx, ty, tz);
    this.camera.updateMatrixWorld();
    this.renderer.render(this.scene, this.camera);
    for (const fn of this.listeners) fn();
  }

  resize() {
    this.w = Math.max(1, this.host.clientWidth);
    this.h = Math.max(1, this.host.clientHeight);
    this.renderer.setSize(this.w, this.h, false);
    this.camera.aspect = this.w / this.h;
    this.camera.updateProjectionMatrix();
    this.frame();
    this.snapCamera();
    this.dirty = true;
    this.kick();
  }

  // ---------- reading the scene from the DOM ----------
  /** World height of a date (the time axis). */
  yAt(t) {
    return yOf(t);
  }

  project(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    if (v.z > 1) return null;
    return { x: (v.x * 0.5 + 0.5) * this.w, y: (-v.y * 0.5 + 0.5) * this.h };
  }

  /** The screen position of the time axis at date t (the front-left corner of the section). */
  axisAt(t) {
    return this.project(this.bounds.x0 - 0.3, yOf(t), CW / 2 + 0.2);
  }

  /** The date at a screen height on the time axis (inverse of axisAt, by bisection: it is monotonic). */
  dateAtScreenY(py) {
    let lo = T_MIN;
    let hi = T_MAX;
    for (let k = 0; k < 40; k++) {
      const mid = (lo + hi) / 2;
      const p = this.axisAt(mid);
      if (!p) break;
      if (p.y > py) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }

  columnTop(c) {
    const p = this.pieces.find((q) => q.c === c && (q.kind === 'version' || q.kind === 'act'));
    return { x: c.x, y: yOf(this.t), z: (p?.dz ?? 0) };
  }

  pick(px, py) {
    this.pointer.set((px / this.w) * 2 - 1, -(py / this.h) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    this.solid.computeBoundingSphere();
    this.ghost.computeBoundingSphere();
    const hits = this.raycaster.intersectObjects([this.solid, this.ghost], false);
    for (const h of hits) {
      const p = this.solidPieces[h.instanceId];
      if (!p || p.grow < 0.5) continue;
      // Respect the plane: a solid hit must be below it, an outline hit above it.
      const below = h.point.y <= yOf(this.t) + 0.001;
      if ((h.object === this.solid) === below) return p.c;
    }
    return null;
  }

  orbit(dx, dy) {
    this.user.az = Math.max(-0.7, Math.min(0.6, this.user.az - dx * 0.004));
    this.user.el = Math.max(-0.16, Math.min(0.5, this.user.el + dy * 0.003));
    this.kick();
  }

  zoom(f) {
    this.user.zoom = Math.max(0.45, Math.min(1.6, this.user.zoom * f));
    this.kick();
  }

  resetView() {
    this.user = { az: 0, el: 0, zoom: 1 };
    this.kick();
  }

  setReduced(on) {
    this.reduced = on;
    if (on) {
      this.t = this.tt;
      this.deposit = null;
      for (const p of [...(this.pieces ?? []), ...(this.hatchPieces ?? [])]) {
        p.grow = 1;
        p.dz = p.tdz;
        p.dim = p.tdim;
      }
      this.snapCamera();
    }
    this.dirty = true;
    this.kick();
  }

  onRender(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.listeners.clear();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}
