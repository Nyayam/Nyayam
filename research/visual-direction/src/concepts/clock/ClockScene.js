// Complaint Clock: deadlines as a place you move through. three.js (WebGLRenderer), imperative, rendered on demand.
//   X — time (calendar days; the future is ahead)        Z — whose turn it is (one lane per actor)
//   Y — gates only: a deadline stands up across its lane while it is ahead of you, and lies down once it has passed.
// Today is where you stand: a line across every lane with a low glass sheet. In Follow you look forward from it, so
// the distance to a gate is the time left and the nearest deadline is the largest thing in view. A period is a lit
// strip on the floor from the event that starts it to its gate; the part behind you is spent. The gate's form is what
// the Act says happens at that edge. Hatched floor is time that exists only if something not yet known happens (an
// extension granted, a late appeal excused, an order after the target). Dashed means the date is assumed.
import * as THREE from 'three';
import { ACTORS, DAY, periodState } from './deadlines.js';

const BG = new THREE.Color('#e9edf2');
const FLOOR = new THREE.Color('#f4f6f8');
const LANE_A = new THREE.Color('#e9edf2');
const LANE_B = new THREE.Color('#e2e7ed');
const INK = new THREE.Color('#15171c');
const SPENT = new THREE.Color('#c4cad3');
const PAPER = new THREE.Color('#ffffff');
const TODAY = new THREE.Color('#1d4ed8');
const K = 0.16; // world units per day
const LANE = 2.4; // lane pitch
const STRIP = 1.5; // strip width in a lane
const SLAB = 0.06; // strip thickness
const GATE = 1.7; // a gate's height
const LOW = 0.95; // a gate where the Act states no consequence
const approach = (cur, tgt, rate, dt) => cur + (tgt - cur) * (1 - Math.exp(-rate * dt));

function hatchTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 32, 32);
  g.strokeStyle = '#15171c';
  g.lineWidth = 3;
  for (let i = -32; i <= 32; i += 11) {
    g.beginPath();
    g.moveTo(i, 32);
    g.lineTo(i + 32, 0);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export class ClockScene {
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
    r.shadowMap.autoUpdate = false; // redrawn only when something that casts a shadow moves
    r.domElement.setAttribute('aria-hidden', 'true');
    r.domElement.className = 'absolute inset-0 size-full touch-none';
    host.appendChild(r.domElement);
    this.renderer = r;
    this.scene = new THREE.Scene();
    this.scene.background = BG;
    this.scene.fog = new THREE.Fog(BG, 60, 160);
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.3, 800);
    this.w = Math.max(1, host.clientWidth);
    this.h = Math.max(1, host.clientHeight);

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xd3d9e1, 1.75));
    const sun = new THREE.DirectionalLight(0xffffff, 1.15);
    sun.castShadow = !mobile;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0006;
    Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 30, bottom: -30, near: 1, far: 140 });
    this.sun = sun;
    this.scene.add(sun, sun.target);

    // Today divides each strip: what has been used (behind you) and what is left (ahead).
    this.behind = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
    this.ahead = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
    this.unit = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0);
    this.post = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    this.aheadMat = new THREE.MeshLambertMaterial({ color: 0xffffff, clippingPlanes: [this.ahead] });
    this.spentMat = new THREE.MeshLambertMaterial({ color: 0xffffff, clippingPlanes: [this.behind] });
    this.hatch = hatchTexture();
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: FLOOR }));
    this.floor.receiveShadow = !mobile;
    this.scene.add(this.floor);
    this.ground = new THREE.Group(); // lane bands and month lines: rebuilt with the procedure
    this.scene.add(this.ground);
    this.extras = new THREE.Group(); // hatched floor and tethers: rebuilt when dates or focus change
    this.scene.add(this.extras);

    // Today: a line across the floor and a low sheet of glass, as tall as a gate.
    this.plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: TODAY, transparent: true, opacity: 0.035, depthWrite: false, side: THREE.DoubleSide }));
    this.scene.add(this.plane);
    this.planeEdge = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: TODAY }));
    this.planeEdge.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3));
    this.planeEdge.frustumCulled = false;
    this.scene.add(this.planeEdge);
    this.todayBar = new THREE.Mesh(this.post, new THREE.MeshBasicMaterial({ color: TODAY }));
    this.scene.add(this.todayBar);

    this.t = 0;
    this.tt = 0;
    this.cam = { x: 0, y: 0.5, z: 0, d: 30, az: -1.2, el: 0.45 };
    this.tcam = { ...this.cam };
    this.mode = 'follow';
    this.focusItem = null;
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.items = [];
    this.raf = 0;
    this.last = null;
    this.v = new THREE.Vector3();
    this.m4 = new THREE.Matrix4();
    this.r4 = new THREE.Matrix4();
    this.s4 = new THREE.Matrix4();
    this.c = new THREE.Color();
    this.colors = Object.fromEntries(ACTORS.map((a) => [a.id, new THREE.Color(a.color)]));
    // Materials and shared geometry live as long as the scene. Disposing a material and creating its twin makes
    // three.js delete the shader program and compile it again: that was the long frame after entering a date.
    this.mats = {
      laneA: new THREE.MeshLambertMaterial({ color: LANE_A }),
      laneB: new THREE.MeshLambertMaterial({ color: LANE_B }),
      month: new THREE.LineBasicMaterial({ color: '#b9c1cc' }),
      gate: new THREE.MeshLambertMaterial({ color: 0xffffff }),
      frame: new THREE.LineDashedMaterial({ color: INK, dashSize: 0.16, gapSize: 0.11 }),
      outline: new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.45 }),
      dashed: new THREE.LineDashedMaterial({ color: INK, dashSize: 0.16, gapSize: 0.11, transparent: true, opacity: 0.75 }),
      dims: new THREE.LineBasicMaterial({ color: INK }),
      disc: new THREE.MeshLambertMaterial({ color: 0xffffff }),
      ring: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    };
    this.matCache = new Map();
    this.discGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.12, 32).translate(0, 0.06, 0);
    this.ringGeo = new THREE.RingGeometry(0.26, 0.36, 40).rotateX(-Math.PI / 2);
    this.geom = true;
  }

  /** A material made once per look (hatching in a colour at an opacity; a tether, solid or dashed, at an opacity). */
  cached(key, make) {
    let m = this.matCache.get(key);
    if (!m) this.matCache.set(key, (m = make()));
    return m;
  }

  xOf(t) {
    return ((t - this.clock.filed) / DAY) * K;
  }

  // ---------- the procedure ----------
  setClock(clock, { instant = false } = {}) {
    const first = !this.clock;
    this.clock = clock;
    const actors = ACTORS.filter((a) => !a.testingOnly || clock.testing);
    const n = actors.length;
    this.laneZ = Object.fromEntries(actors.map((a, i) => [a.id, (i - (n - 1) / 2) * LANE]));
    this.actors = actors;
    const x0 = this.xOf(clock.start);
    const x1 = this.xOf(clock.end);
    this.bounds = { x0, x1, z0: -((n - 1) / 2) * LANE - LANE / 2, z1: ((n - 1) / 2) * LANE + LANE / 2 };
    const B = this.bounds;
    this.floor.scale.set(x1 - x0 + 400, 1, B.z1 - B.z0 + 200);
    this.floor.position.set((x0 + x1) / 2, 0, 0);
    for (const c of [...this.ground.children]) {
      c.geometry.dispose();
      this.ground.remove(c);
    }
    actors.forEach((a, i) => {
      const band = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 + 60, 0.01, LANE - 0.2), i % 2 ? this.mats.laneB : this.mats.laneA);
      band.position.set((x0 + x1) / 2 + 10, 0.005, this.laneZ[a.id]);
      band.receiveShadow = !this.mobile;
      this.ground.add(band);
    });
    const m = [];
    const d = new Date(clock.start);
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + 1);
    this.monthStarts = [];
    while (d.getTime() <= clock.end) {
      const x = this.xOf(d.getTime());
      m.push(x, 0.012, B.z0, x, 0.012, B.z1);
      this.monthStarts.push(d.getTime());
      d.setUTCMonth(d.getUTCMonth() + 1);
    }
    const months = new THREE.LineSegments(new THREE.BufferGeometry(), this.mats.month);
    months.geometry.setAttribute('position', new THREE.Float32BufferAttribute(m, 3));
    this.ground.add(months);

    // Overlapping periods of one actor share the lane side by side (review and appeal both run from the order).
    const slot = {};
    for (const a of actors) {
      const list = clock.periods.filter((p) => p.actor === a.id).sort((p, q) => p.start - q.start);
      const ends = [];
      for (const p of list) {
        let k = ends.findIndex((e) => e <= p.start);
        if (k < 0) k = ends.length;
        ends[k] = p.extension?.end ?? p.end;
        slot[p.id] = { k, of: 0 };
      }
      for (const p of list) slot[p.id].of = ends.length;
    }
    const old = new Map((this.items ?? []).map((it) => [it.key, it]));
    this.items = [];
    for (const p of clock.periods) {
      const prev = old.get(`p-${p.id}`);
      const { k, of } = slot[p.id];
      const w = of > 1 ? STRIP / of - 0.08 : STRIP;
      const z = this.laneZ[p.actor] + (of > 1 ? (k - (of - 1) / 2) * (STRIP / of) : 0);
      const it = { key: `p-${p.id}`, kind: 'period', p, a: this.xOf(p.start), b: this.xOf(p.end), z, w };
      Object.assign(it, { ca: prev?.ca ?? it.a, cb: prev?.cb ?? it.b, cz: prev?.cz ?? z, cw: prev?.cw ?? w, fall: prev?.fall ?? 0 });
      this.items.push(it);
    }
    for (const e of clock.events) {
      const prev = old.get(`e-${e.id}`);
      const it = { key: `e-${e.id}`, kind: 'event', e, a: this.xOf(e.at), z: this.laneZ[e.actor] - STRIP / 2 - 0.42 };
      Object.assign(it, { ca: prev?.ca ?? it.a, cz: prev?.cz ?? it.z });
      this.items.push(it);
    }
    this.periodItems = this.items.filter((i) => i.kind === 'period');
    this.eventItems = this.items.filter((i) => i.kind === 'event');
    if (this.focusItem) this.focusItem = this.items.find((i) => i.key === this.focusItem.key) ?? null;
    this.buildMeshes();
    this.frame();
    if (first || instant || this.reduced) this.snap();
    this.geom = true;
    this.dirty = true;
    if (first) {
      // Compile every program once, with the instances filled in (instance colours change the shader).
      this.update();
      this.renderer.compile(this.scene, this.camera);
    }
    this.kick();
  }

  buildMeshes() {
    for (const o of [this.ahd, this.spent, this.gates, this.frames, this.outlines, this.dashed, this.dims, this.discs, this.rings]) {
      if (!o) continue;
      this.scene.remove(o);
      if (o.isInstancedMesh) o.dispose();
      else o.geometry.dispose();
    }
    const np = this.periodItems.length;
    const ne = this.eventItems.length;
    // Each strip twice: the time ahead of today (clipped behind it) and the time already used (clipped ahead of it).
    this.ahd = new THREE.InstancedMesh(this.unit, this.aheadMat, np);
    this.spent = new THREE.InstancedMesh(this.unit, this.spentMat, np);
    this.gates = new THREE.InstancedMesh(this.post, this.mats.gate, np * 2);
    this.gateOwner = new Int32Array(np * 2);
    for (const o of [this.ahd, this.spent, this.gates]) {
      o.castShadow = o === this.gates && !this.mobile;
      o.receiveShadow = !this.mobile;
      o.frustumCulled = false;
      this.scene.add(o);
    }
    const lines = (material) => {
      const g = new THREE.LineSegments(new THREE.BufferGeometry(), material);
      g.frustumCulled = false;
      this.scene.add(g);
      return g;
    };
    this.frames = lines(this.mats.frame); // gates drawn as frames: a target, an extendable period, no stated consequence
    this.outlines = lines(this.mats.outline); // strips whose start is a known date
    this.dashed = lines(this.mats.dashed); // strips whose start is assumed
    this.dims = lines(this.mats.dims); // dimension lines: today to each running gate
    this.discs = new THREE.InstancedMesh(this.discGeo, this.mats.disc, ne);
    this.discs.castShadow = !this.mobile;
    this.discs.frustumCulled = false;
    this.scene.add(this.discs);
    this.rings = new THREE.InstancedMesh(this.ringGeo, this.mats.ring, ne);
    this.rings.frustumCulled = false;
    this.scene.add(this.rings);
  }

  // ---------- state ----------
  setDate(t, { instant = false } = {}) {
    this.tt = t;
    if (instant || this.reduced) this.t = t;
    this.frame();
    // Dragging is direct: gates take their state at once (keys and jumps let them turn), and in Follow the camera
    // keeps today where it is on screen while the world slides under it: one frame per pointer move.
    if (instant && this.periodItems) {
      for (const it of this.periodItems) it.fall = this.fallTarget(it);
      this.fell = true;
    }
    if (instant && this.mode === 'follow' && !this.focusItem) this.snapCamera();
    this.dirty = true;
    this.kick();
  }

  setMode(mode) {
    this.mode = mode;
    this.frame();
    this.dirty = true;
    this.kick();
  }

  setFocus(item) {
    this.focusItem = item;
    this.frame();
    this.geom = true;
    this.dirty = true;
    this.kick();
  }

  setSafe(m) {
    this.safe = m;
    this.frame();
    if (!this.framed) {
      this.snapCamera();
      this.framed = true;
    }
    this.kick();
  }

  /** Framing. Follow: from just behind today, looking forward over the next two months. Whole: the procedure from
   *  above, as a map. Focus: today and the selected period or event, from the side, so start and deadline both read. */
  frame() {
    if (!this.clock) return;
    const tx = this.xOf(this.tt);
    const B = this.bounds;
    const m = this.safe ?? { l: 40, r: 40, t: 140, b: 80 };
    let a;
    let b;
    let az;
    let el;
    let top = GATE;
    if (this.focusItem) {
      const it = this.focusItem;
      const ix0 = it.kind === 'period' ? this.xOf(it.p.start) : this.xOf(it.e.at);
      const ix1 = it.kind === 'period' ? this.xOf(it.p.extension?.end ?? it.p.end) : ix0;
      a = Math.min(tx, ix0) - 7 * K;
      b = Math.max(tx, ix1) + 7 * K;
      [az, el] = [-0.55, 0.62];
    } else if (this.mode === 'whole') {
      [a, b] = [B.x0, B.x1];
      [az, el] = [-0.18, 0.95];
      top = 0.3;
    } else {
      a = tx - 3 * K;
      b = tx + (this.w < 640 ? 42 : 62) * K;
      [az, el] = this.w < 640 ? [-1.05, 0.55] : [-1.2, 0.42];
    }
    const pts = [];
    for (const x of [a, b]) for (const z of [B.z0, B.z1]) for (const y of [0, top]) pts.push([x, y, z]);
    this.tcam = { ...this.tcam, ...this.fit(pts, az, el, m), az, el };
  }

  fit(points, az, el, m) {
    const cam = (this.fitCam ??= new THREE.PerspectiveCamera());
    cam.fov = this.camera.fov;
    cam.aspect = this.w / this.h;
    cam.near = 0.3;
    cam.far = 3000;
    cam.updateProjectionMatrix();
    const safe = { l: -1 + (2 * m.l) / this.w, r: 1 - (2 * m.r) / this.w, t: 1 - (2 * m.t) / this.h, b: -1 + (2 * m.b) / this.h };
    const v = new THREE.Vector3();
    const tanH = Math.tan((cam.fov * Math.PI) / 360);
    let x = points.reduce((s, p) => s + p[0], 0) / points.length;
    let y = 0.4;
    let z = 0;
    const place = (d) => {
      cam.position.set(x + d * Math.cos(el) * Math.sin(az), y + d * Math.sin(el), z + d * Math.cos(el) * Math.cos(az));
      cam.lookAt(x, y, z);
      cam.updateMatrixWorld();
    };
    const extent = (d) => {
      place(d);
      const e = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, behind: false };
      for (const p of points) {
        v.set(p[0], p[1], p[2]).project(cam);
        if (v.z > 1 || v.z < -1) e.behind = true;
        e.x0 = Math.min(e.x0, v.x);
        e.x1 = Math.max(e.x1, v.x);
        e.y0 = Math.min(e.y0, v.y);
        e.y1 = Math.max(e.y1, v.y);
      }
      return e;
    };
    const ax = new THREE.Vector3();
    const ay = new THREE.Vector3();
    const az3 = new THREE.Vector3();
    let d = 30;
    for (let round = 0; round < 5; round++) {
      let lo = 2;
      let hi = 1200;
      for (let k = 0; k < 26; k++) {
        const mid = (lo + hi) / 2;
        const e = extent(mid);
        if (!e.behind && e.x1 - e.x0 <= safe.r - safe.l && e.y1 - e.y0 <= safe.t - safe.b) hi = mid;
        else lo = mid;
      }
      d = hi;
      const e = extent(d);
      cam.matrixWorld.extractBasis(ax, ay, az3);
      // Shift the look-at point in the camera's own plane so the projected box sits centred in the safe area.
      const sx = ((e.x0 + e.x1) / 2 - (safe.l + safe.r) / 2) * d * tanH * cam.aspect;
      const sy = ((e.y0 + e.y1) / 2 - (safe.b + safe.t) / 2) * d * tanH;
      x += ax.x * sx + ay.x * sy;
      y += ax.y * sx + ay.y * sy;
      z += ax.z * sx + ay.z * sy;
    }
    return { d, x, y, z };
  }

  snapCamera() {
    Object.assign(this.cam, this.tcam);
  }

  snap() {
    this.t = this.tt;
    for (const it of this.items) {
      it.ca = it.a;
      it.cz = it.z;
      if (it.kind === 'period') {
        it.cb = it.b;
        it.cw = it.w;
        it.fall = this.fallTarget(it);
      }
    }
    this.snapCamera();
  }

  /** A gate lies down once its day is over (or once the period closed early). */
  fallTarget(it) {
    const p = it.p;
    return this.tt >= (p.closedAt ?? p.end) + DAY / 2 ? 1 : 0;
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
    // Ease, then land exactly: stopping within eps of the target could leave today short of the day it was sent to.
    const go = (cur, tgt, rate, eps) => {
      const v = this.reduced ? tgt : approach(cur, tgt, rate, dt);
      if (Math.abs(v - tgt) > eps) {
        moving = true;
        return v;
      }
      return tgt;
    };
    const pt = this.t;
    this.t = go(this.t, this.tt, 9, DAY * 0.05);
    if (this.t !== pt) this.dirty = true;
    for (const it of this.items) {
      const before = it.ca + it.cz + (it.cb ?? 0) + (it.cw ?? 0);
      it.ca = go(it.ca, it.a, 6, 0.004);
      it.cz = go(it.cz, it.z, 6, 0.004);
      if (it.kind === 'period') {
        it.cb = go(it.cb, it.b, 6, 0.004);
        it.cw = go(it.cw, it.w, 6, 0.004);
        const f = it.fall;
        it.fall = go(it.fall, this.fallTarget(it), 7, 0.002);
        if (it.fall !== f) this.dirty = this.fell = true;
      }
      // Something moved: strips, events, hatching and tethers are redrawn. A gate turning redraws the gates alone.
      if (it.ca + it.cz + (it.cb ?? 0) + (it.cw ?? 0) !== before) this.dirty = this.geom = true;
    }
    for (const k of ['x', 'y', 'z', 'd', 'az', 'el']) this.cam[k] = go(this.cam[k], this.tcam[k], 5, k === 'az' || k === 'el' ? 0.0005 : 0.002);
    if (this.dirty) {
      this.update();
      this.dirty = false;
    }
    this.render();
    if (moving) this.raf = requestAnimationFrame((t) => this.tick(t));
    else this.running = false;
  }

  /** Is this item part of what is being inspected (itself, the event that starts it, or the periods it starts)? */
  related(it) {
    const f = this.focusItem;
    if (!f || f === it) return true;
    if (f.kind === 'event' && it.kind === 'period') return it.p.trigger === f.e.id;
    if (f.kind === 'period' && it.kind === 'event') return f.p.trigger === it.e.id;
    return false;
  }

  /** Every frame today moves: the plane, the clipping, and the dimensions. The rest only when something changed. */
  update() {
    const t = this.t;
    const tx = this.xOf(t);
    this.behind.constant = tx;
    this.ahead.constant = -tx;
    const B = this.bounds;
    const z0 = B.z0 - 0.2;
    const z1 = B.z1 + 0.2;
    const ph = GATE + 0.25;
    this.plane.scale.set(1, ph, z1 - z0);
    this.plane.position.set(tx, ph / 2, (z0 + z1) / 2);
    this.planeEdge.geometry.attributes.position.array.set([tx, ph, z0, tx, ph, z1, tx, 0, z0, tx, ph, z0, tx, 0, z1, tx, ph, z1]);
    this.planeEdge.geometry.attributes.position.needsUpdate = true;
    this.todayBar.scale.set(0.09, 0.03, z1 - z0);
    this.todayBar.position.set(tx, 0, (z0 + z1) / 2);
    // The sun follows today in steps (its shadow camera spans months), so shadows are redrawn rarely.
    if (this.geom || this.sunX == null || Math.abs(tx - this.sunX) > 8) {
      this.sunX = tx;
      this.sun.position.set(tx - 18, 34, -26);
      this.sun.target.position.set(tx + 14, 0, 0);
      this.renderer.shadowMap.needsUpdate = true;
    }
    // A period's look depends on its state; the states change only when today crosses a start or a deadline.
    let sig = '';
    for (const it of this.periodItems) sig += periodState(it.p, t)[0];
    if (this.geom || this.fell || sig !== this.stateSig) {
      this.stateSig = sig;
      this.updateWorld(t, this.geom);
      this.renderer.shadowMap.needsUpdate = true;
    }
    // Today to each running gate, as a drafting dimension: its length is the time left.
    const dims = this.dimsBuf ?? (this.dimsBuf = []);
    dims.length = 0;
    const yy = SLAB + 0.02;
    for (let i = 0; i < this.periodItems.length; i++) {
      const it = this.periodItems[i];
      const st = sig[i];
      if ((st !== 'r' && st !== 'e') || !this.related(it)) continue;
      const end = st === 'e' ? this.xOf(it.p.extension.end) : it.cb;
      const zz = it.cz - it.cw / 2 - 0.12;
      dims.push(tx, yy, zz, end, yy, zz, tx, yy, zz - 0.18, tx, yy, zz + 0.18, end, yy, zz - 0.18, end, yy, zz + 0.18);
    }
    this.setLines(this.dims, dims, false);
    this.geom = this.fell = false;
  }

  setLines(obj, arr, dash) {
    const g = obj.geometry;
    const pos = g.attributes.position;
    if (!pos || pos.array.length < arr.length) g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Math.max(arr.length, 6) * 2), 3).setUsage(THREE.DynamicDrawUsage));
    g.attributes.position.array.set(arr);
    g.attributes.position.needsUpdate = true;
    g.setDrawRange(0, arr.length / 3);
    if (dash) obj.computeLineDistances();
  }

  /** Strips, gates, outlines, events; and, when positions or focus changed, the hatching and tethers. */
  updateWorld(t, moved) {
    const { m4: m, r4: r, s4: s, c } = this;
    const frame = [];
    const solid = [];
    const dashed = [];
    let gi = 0;
    // A point of a frame gate standing at x, turned down toward the past by `fall` (0 standing, 1 flat).
    const gatePoint = (x, z, y, fall, out) => {
      const th = (fall * Math.PI) / 2;
      out.push(x - y * Math.sin(th), 0.02 + y * Math.cos(th), z);
    };
    this.periodItems.forEach((it, i) => {
      const p = it.p;
      const st = periodState(p, t);
      const dim = this.related(it) ? 0 : 0.62;
      const len = Math.max(0.04, it.cb - it.ca);
      m.makeScale(len, SLAB, it.cw).setPosition(it.ca, 0, it.cz);
      this.ahd.setMatrixAt(i, m);
      this.spent.setMatrixAt(i, m);
      // Ahead of today: the actor's colour if running, paler if it has not started, grey once over.
      if (st === 'running') c.copy(this.colors[p.actor]);
      else if (st === 'waiting') c.copy(this.colors[p.actor]).lerp(PAPER, 0.62);
      else c.copy(SPENT);
      this.ahd.setColorAt(i, c.lerp(BG, dim));
      this.spent.setColorAt(i, c.copy(SPENT).lerp(BG, dim * 0.6));
      // Outline: dashed when the period starts from an assumed date.
      const o = p.triggerEvent.basis === 'assumed' ? dashed : solid;
      const y = SLAB + 0.004;
      const za = it.cz - it.cw / 2;
      const zb = it.cz + it.cw / 2;
      if (!dim) o.push(it.ca, y, za, it.cb, y, za, it.cb, y, za, it.cb, y, zb, it.cb, y, zb, it.ca, y, zb, it.ca, y, zb, it.ca, y, za);

      // The gate at the deadline: the edge the Act describes.
      const gx = it.cb;
      const gc = st === 'passed' || st === 'done' || st === 'extension' ? SPENT : INK;
      const gw = it.cw + 0.36;
      r.makeRotationZ((it.fall * Math.PI) / 2);
      if (p.edge === 'deemed' || p.edge === 'proceeds' || p.edge === 'condonable') {
        const pieces = p.edge === 'condonable' ? [[-gw * 0.34, gw * 0.32], [gw * 0.34, gw * 0.32]] : [[0, gw]];
        for (const [dz, wz] of pieces) {
          s.makeScale(0.13, GATE, wz);
          m.multiplyMatrices(r, s).setPosition(gx, 0.02, it.cz + dz);
          this.gates.setMatrixAt(gi, m);
          this.gates.setColorAt(gi, c.copy(gc).lerp(BG, dim));
          this.gateOwner[gi++] = i;
        }
      } else if (!dim) {
        const hgt = p.edge === 'none' ? LOW : GATE;
        const pts = [];
        for (const [zz, yy] of [[za - 0.18, 0], [za - 0.18, hgt], [zb + 0.18, hgt], [zb + 0.18, 0]]) gatePoint(gx, zz, yy, it.fall, pts);
        frame.push(...pts.slice(0, 6), ...pts.slice(3, 9), ...pts.slice(6, 12));
      }
    });
    this.gates.count = gi;
    for (const o of [this.ahd, this.spent, this.gates]) {
      o.instanceMatrix.needsUpdate = true;
      if (o.instanceColor) o.instanceColor.needsUpdate = true;
    }
    this.setLines(this.frames, frame, true);
    this.setLines(this.outlines, solid, false);
    this.setLines(this.dashed, dashed, true);

    // Events: a disc for a known date (ink: entered by you; the actor's colour: fixed by the Act); a ring alone for
    // an assumed date.
    this.eventItems.forEach((it, i) => {
      const e = it.e;
      const dim = this.related(it) ? 0 : 0.62;
      const k = e.basis === 'assumed' ? 1e-4 : 1;
      m.makeScale(k, k, k).setPosition(it.ca, 0, it.cz);
      this.discs.setMatrixAt(i, m);
      this.discs.setColorAt(i, c.copy(e.basis === 'law' ? this.colors[e.actor] : INK).lerp(BG, dim));
      m.makeTranslation(it.ca, 0.015, it.cz);
      this.rings.setMatrixAt(i, m);
      this.rings.setColorAt(i, c.copy(INK).lerp(BG, dim));
    });
    for (const o of [this.discs, this.rings]) {
      o.instanceMatrix.needsUpdate = true;
      if (o.instanceColor) o.instanceColor.needsUpdate = true;
    }
    if (moved) this.buildExtras();
  }

  /** Tethers and hatched floor: few objects, rebuilt only when positions or focus change. Geometry is new each
   *  time; texture and materials are shared (the hatching repeats through the geometry's UVs). */
  buildExtras() {
    for (const o of [...this.extras.children]) {
      o.geometry.dispose();
      this.extras.remove(o);
    }
    const hatched = (xa, xb, z, w, color, opacity) => {
      if (xb - xa < 0.02) return;
      const g = new THREE.PlaneGeometry(xb - xa, w).rotateX(-Math.PI / 2);
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (xb - xa)) / 0.5, (uv.getY(i) * w) / 0.5);
      const op = Math.round(opacity * 20) / 20;
      const mat = this.cached(`h|${color.getHexString()}|${op}`, () => new THREE.MeshBasicMaterial({ color, map: this.hatch, transparent: true, opacity: op, depthWrite: false }));
      const mesh = new THREE.Mesh(g, mat);
      mesh.position.set((xa + xb) / 2, SLAB * 0.6, z);
      this.extras.add(mesh);
    };
    for (const it of this.periodItems) {
      const p = it.p;
      const op = this.related(it) ? 1 : 0.35;
      if (p.extension) hatched(it.cb, it.cb + this.xOf(p.extension.end) - this.xOf(p.end), it.cz, it.cw, this.colors[p.actor], 0.6 * op);
      // A late appeal has no outer limit in the Act: the hatching fades rather than ending at a line.
      if (p.edge === 'condonable') for (let k = 0; k < 3; k++) hatched(it.cb + k * 10 * K, it.cb + (k + 1) * 10 * K, it.cz, it.cw, this.colors[p.actor], (0.55 - k * 0.17) * op);
      if (p.edge === 'reasons') {
        const order = this.clock.ev.order;
        if (order && order.at > p.end) hatched(it.cb, this.xOf(order.at), it.cz, it.cw, INK, 0.45 * op);
      }
    }
    for (const it of this.eventItems) {
      const e = it.e;
      const op = this.related(it) ? 0.85 : 0.23;
      const assumed = e.basis === 'assumed';
      const mat = this.cached(`t|${assumed}|${op}`, () => (assumed ? new THREE.LineDashedMaterial({ color: INK, dashSize: 0.14, gapSize: 0.1, transparent: true, opacity: op }) : new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: op })));
      for (const p of e.starts) {
        const pi = this.periodItems.find((q) => q.p.id === p.id);
        if (!pi) continue;
        const a = new THREE.Vector3(it.ca, 0.05, it.cz);
        const b = new THREE.Vector3(pi.ca, SLAB + 0.01, pi.cz - pi.cw / 2);
        const mid = a.clone().lerp(b, 0.5);
        mid.y += 0.2 + a.distanceTo(b) * 0.08;
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(new THREE.QuadraticBezierCurve3(a, mid, b).getPoints(20)), mat);
        if (assumed) line.computeLineDistances();
        this.extras.add(line);
      }
    }
  }

  render() {
    const { x, y, z, d, az, el } = this.cam;
    this.camera.position.set(x + d * Math.cos(el) * Math.sin(az), y + d * Math.sin(el), z + d * Math.cos(el) * Math.cos(az));
    this.camera.lookAt(x, y, z);
    this.camera.updateMatrixWorld();
    this.scene.fog.near = d * 1.1;
    this.scene.fog.far = d * 3.6;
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
  project(x, y, z) {
    const v = this.v.set(x, y, z).project(this.camera);
    if (v.z > 1 || v.z < -1) return null;
    return { x: (v.x * 0.5 + 0.5) * this.w, y: (-v.y * 0.5 + 0.5) * this.h };
  }

  /** The top of today's sheet at the far lane edge: the handle's line comes down to here. */
  todayHandle() {
    return this.project(this.xOf(this.t), GATE + 0.25, this.bounds.z0 - 0.2);
  }

  periodItem(p) {
    return this.periodItems?.find((q) => q.p.id === p.id);
  }

  /** Where a gate's label sits: above the gate while it stands; at its tip once it lies down. */
  gateAnchor(p) {
    const it = this.periodItem(p);
    if (!it) return null;
    const hgt = (p.edge === 'none' ? LOW : GATE) + 0.12;
    const th = (it.fall * Math.PI) / 2;
    return this.project(it.cb - hgt * Math.sin(th), 0.02 + hgt * Math.cos(th), it.cz - it.cw / 2 - 0.18);
  }

  /** The middle of the dimension from today to a running gate. */
  dimAnchor(p) {
    const it = this.periodItem(p);
    if (!it) return null;
    const end = periodState(p, this.t) === 'extension' ? this.xOf(p.extension.end) : it.cb;
    return this.project((this.xOf(this.t) + end) / 2, SLAB, it.cz - it.cw / 2 - 0.12);
  }

  eventAnchor(e) {
    const it = this.eventItems?.find((q) => q.e.id === e.id);
    return it ? this.project(it.ca, 0.02, it.cz - 0.35) : null;
  }

  /** Just behind today on the lane's centre line: lane names sit in the spent past, never over what is ahead. */
  laneAnchor(actorId) {
    return this.project(this.xOf(this.t) - 0.35, 0.02, this.laneZ[actorId] + 0.1);
  }

  monthAnchor(m) {
    return this.project(this.xOf(m), 0.02, this.bounds.z1 + 0.35);
  }

  /** How many days one screen pixel is worth along the time axis near today (for dragging the world). */
  daysPerPixel() {
    const tx = this.xOf(this.t);
    const a = this.project(tx, 0, 0);
    const b = this.project(tx + 7 * K, 0, 0);
    if (!a || !b) return 0.3;
    return 7 / Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
  }

  pick(px, py) {
    this.pointer.set((px / this.w) * 2 - 1, -(py / this.h) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    for (const o of [this.ahd, this.spent, this.gates, this.discs]) o.computeBoundingSphere();
    const tx = this.xOf(this.t);
    // Clipped halves: a hit only counts on the side of today where that half is drawn.
    const hit = this.raycaster.intersectObjects([this.gates, this.discs, this.ahd, this.spent], false).find((h) => (h.object === this.ahd ? h.point.x >= tx : h.object === this.spent ? h.point.x <= tx : true));
    if (hit) {
      if (hit.object === this.discs) return this.eventItems[hit.instanceId];
      if (hit.object === this.gates) return this.periodItems[this.gateOwner[hit.instanceId]];
      return this.periodItems[hit.instanceId];
    }
    // Assumed events have no body and frame gates are lines: pick those by screen distance.
    let best = null;
    let bd = 24;
    for (const it of this.eventItems) {
      const p = this.project(it.ca, 0.02, it.cz);
      if (!p) continue;
      const dd = Math.hypot(p.x - px, p.y - py);
      if (dd < bd) [best, bd] = [it, dd];
    }
    for (const it of this.periodItems) {
      const p = this.gateAnchor(it.p);
      if (!p) continue;
      const dd = Math.hypot(p.x - px, p.y - py);
      if (dd < bd) [best, bd] = [it, dd];
    }
    return best;
  }

  zoom(f) {
    this.tcam.d = Math.max(4, Math.min(400, this.tcam.d * f));
    this.kick();
  }

  setReduced(on) {
    this.reduced = on;
    if (on && this.clock) this.snap();
    this.geom = true;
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
    this.hatch.dispose();
    for (const mat of [...Object.values(this.mats), ...this.matCache.values(), this.aheadMat, this.spentMat]) mat.dispose();
    for (const g of [this.unit, this.post, this.discGeo, this.ringGeo]) g.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}

export const WORLD = { K, LANE, STRIP, GATE };
