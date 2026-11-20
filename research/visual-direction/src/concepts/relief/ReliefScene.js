// The Constitution in Relief: the spatial layer. three.js (WebGLRenderer), imperative, rendered on demand.
// It never decides meaning: it receives a state and turns it into heights. Ground position = where an Article
// lives; elevation = relevance to the focus (Connections lens) or the year of an amendment (History lens).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const BG = new THREE.Color('#eceef1');
const INK = new THREE.Color('#15171c');
const WHITE = new THREE.Color('#ffffff');
const PLATE_H = 0.4;
const LIFT = { focus: 9, connected: 5.6, neighbour: 1.3, search: 2.4, part: 1.6 };
const YEAR0 = 1950;
const YEAR_K = 0.3; // world units per year in the History lens
const MAX_RAISED = 96; // raised Articles drawn with a plumb line and footprint

/** Exponential approach: frame-rate independent, never overshoots. */
const approach = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));

function roundedRect(w, d, r) {
  const s = new THREE.Shape();
  s.moveTo(r, 0);
  s.lineTo(w - r, 0);
  s.quadraticCurveTo(w, 0, w, r);
  s.lineTo(w, d - r);
  s.quadraticCurveTo(w, d, w - r, d);
  s.lineTo(r, d);
  s.quadraticCurveTo(0, d, 0, d - r);
  s.lineTo(0, r);
  s.quadraticCurveTo(0, 0, r, 0);
  return s;
}

export class ReliefScene {
  constructor(host, model, { mobile = false } = {}) {
    this.model = model;
    this.host = host;
    this.mobile = mobile;
    this.reduced = false;
    this.listeners = new Set();
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(mobile ? 1.5 : 2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = !mobile;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    renderer.domElement.className = 'absolute inset-0 size-full touch-none';
    host.appendChild(renderer.domElement);
    this.renderer = renderer;

    const scene = new THREE.Scene();
    scene.background = BG;
    scene.fog = new THREE.Fog(BG, 120, 320);
    this.scene = scene;
    this.camera = new THREE.PerspectiveCamera(30, 1, 1, 3000);

    scene.add(new THREE.HemisphereLight(0xffffff, 0xd6d9df, 1.9));
    const sun = new THREE.DirectionalLight(0xffffff, 1.35);
    sun.position.set(-50, 110, 70);
    sun.castShadow = !mobile;
    Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 10, far: 320 });
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0008;
    sun.shadow.radius = 3;
    scene.add(sun);

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshLambertMaterial({ color: '#f4f5f7' }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Territories: one raised plate per Part, tinted by family. All 26 are one merged mesh (one draw call); each Part
    // keeps its vertex range, so its lift and tint are written into the shared buffers only when they change.
    let start = 0;
    const plateGeos = model.parts.map((p) => {
      const geo = new THREE.ExtrudeGeometry(roundedRect(p.w, p.d, 0.9), { depth: PLATE_H, bevelEnabled: false, curveSegments: 6 });
      geo.rotateX(Math.PI / 2);
      geo.translate(p.x, PLATE_H, p.z);
      return geo;
    });
    this.plates = model.parts.map((p, i) => {
      const count = plateGeos[i].attributes.position.count;
      const plate = { part: p, start, count, y: 0, ty: 0, dim: 0, tdim: 0, base: new THREE.Color(p.family.tint), drawn: null };
      start += count;
      return plate;
    });
    const plateGeo = mergeGeometries(plateGeos);
    for (const g of plateGeos) g.dispose();
    plateGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(start * 3), 3).setUsage(THREE.DynamicDrawUsage));
    plateGeo.attributes.position.setUsage(THREE.DynamicDrawUsage);
    this.plateBaseY = Float32Array.from({ length: start }, (_, v) => plateGeo.attributes.position.getY(v));
    this.plateMesh = new THREE.Mesh(plateGeo, new THREE.MeshLambertMaterial({ vertexColors: true }));
    this.plateMesh.receiveShadow = true;
    scene.add(this.plateMesh);

    // Articles: one instanced, rounded block each.
    const n = model.articles.length;
    const geo = new RoundedBoxGeometry(1, 1, 1, 2, 0.12);
    geo.translate(0, 0.5, 0);
    this.blocks = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: '#ffffff' }), n);
    this.blocks.castShadow = !mobile;
    this.blocks.receiveShadow = !mobile;
    scene.add(this.blocks);
    this.inst = model.articles.map((a) => {
      const fam = new THREE.Color(a.partRef.family.color);
      const rest = a.omitted ? new THREE.Color('#d3d6db') : fam.clone().lerp(WHITE, 0.32);
      return { a, lift: 0, tlift: 0, sy: 1, tsy: 1, emph: 0, temph: 0, dim: 0, tdim: 0, fam, rest };
    });

    // Overview arcs: every textual reference, its height = how far it reaches in reading order.
    this.arcGeo = new THREE.BufferGeometry();
    this.arcMat = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.09, depthWrite: false });
    this.arcLines = new THREE.LineSegments(this.arcGeo, this.arcMat);
    scene.add(this.arcLines);
    const arcPos = [];
    for (const r of model.arcs) {
      const p = r.from;
      const q = r.to;
      const y0 = PLATE_H + p.h;
      const y1 = PLATE_H + q.h;
      let prev = null;
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        const pt = [p.x + (q.x - p.x) * t, y0 + (y1 - y0) * t + 4 * r.height * t * (1 - t), p.z + (q.z - p.z) * t];
        if (prev) arcPos.push(...prev, ...pt);
        prev = pt;
      }
    }
    this.arcGeo.setAttribute('position', new THREE.Float32BufferAttribute(arcPos, 3));
    this.arcOpacity = 0.09;
    this.tArcOpacity = 0.09;

    // Focus layer: plumb lines home, footprints, connection tubes.
    this.plumbGeo = new THREE.BufferGeometry();
    this.plumbGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_RAISED * 6), 3).setUsage(THREE.DynamicDrawUsage));
    this.plumb = new THREE.LineSegments(this.plumbGeo, new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.45 }));
    scene.add(this.plumb);
    this.footprints = new THREE.InstancedMesh(new THREE.RingGeometry(0.62, 0.78, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: INK }), MAX_RAISED);
    this.footprints.count = 0;
    scene.add(this.footprints);
    this.tubeUniform = { value: 0 };
    const tubeMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    tubeMat.onBeforeCompile = (sh) => {
      sh.uniforms.uDraw = this.tubeUniform;
      sh.vertexShader = `attribute float along;\nvarying float vAlong;\n${sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vAlong = along;')}`;
      sh.fragmentShader = `uniform float uDraw;\nvarying float vAlong;\n${sh.fragmentShader.replace('void main() {', 'void main() {\n  if (vAlong > uDraw) discard;')}`;
    };
    tubeMat.customProgramCacheKey = () => 'relief-tube';
    this.tubeMesh = new THREE.Mesh(this.emptyTube(), tubeMat);
    this.tubeMesh.receiveShadow = true;
    scene.add(this.tubeMesh);
    this.tubeDraw = 0;
    this.tTubeDraw = 0;

    // History lens: one ring per amendment event, at the height of its year; a movable year plane.
    const events = [];
    for (const a of model.articles) for (const e of a.events) events.push({ a, e, color: new THREE.Color(a.partRef.family.color) });
    this.events = events;
    this.rings = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 20), new THREE.MeshLambertMaterial({ color: '#ffffff' }), Math.max(1, events.length));
    this.rings.castShadow = !mobile;
    scene.add(this.rings);
    this.ringShow = 0;
    this.tRingShow = 0;
    this.yearPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(model.bounds.w + 30, model.bounds.d + 30).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#1d5fc4', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
    );
    scene.add(this.yearPlane);
    const pw = (model.bounds.w + 30) / 2;
    const pd = (model.bounds.d + 30) / 2;
    const edge = new THREE.BufferGeometry().setFromPoints([[-pw, -pd], [pw, -pd], [pw, pd], [-pw, pd], [-pw, -pd]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
    this.yearEdge = new THREE.Line(edge, new THREE.LineBasicMaterial({ color: '#1d5fc4', transparent: true, opacity: 0.55 }));
    this.yearPlane.add(this.yearEdge);
    // Stems: a thin line from each amended Article up to its latest ring, so its rings read as one column.
    this.stemGeo = new THREE.BufferGeometry();
    this.stemGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(model.articles.length * 6), 3).setUsage(THREE.DynamicDrawUsage));
    this.stems = new THREE.LineSegments(this.stemGeo, new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.28 }));
    scene.add(this.stems);
    // A year ruler at the front-left corner: 1950 at the ground, a tick each decade.
    this.ruler = { x: -model.bounds.w / 2 - 4, z: model.bounds.d / 2 + 4 };
    const rp = [this.ruler.x, PLATE_H + 0.3, this.ruler.z, this.ruler.x, PLATE_H + 0.3 + (2024 - YEAR0) * YEAR_K, this.ruler.z];
    for (let yr = YEAR0; yr <= 2020; yr += 10) {
      const y = PLATE_H + 0.3 + (yr - YEAR0) * YEAR_K;
      rp.push(this.ruler.x, y, this.ruler.z, this.ruler.x + 1.6, y, this.ruler.z);
    }
    this.rulerLines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.7 }));
    this.rulerLines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
    this.rulerLines.visible = false;
    scene.add(this.rulerLines);
    // Their instances and vertices move every frame, so a bounding volume computed once would be stale: never cull them.
    for (const o of [this.blocks, this.footprints, this.plumb, this.rings, this.stems, this.plateMesh, this.tubeMesh]) o.frustumCulled = false;
    this.yearY = 0;
    this.tYearY = 0;

    // Camera: a target on the ground, a distance, a tilt from vertical, a fixed bearing (looking "up the page").
    this.cam = { x: 0, z: 2, d: 175, tilt: 0.92, az: 0 };
    this.tcam = { ...this.cam };
    this.w = Math.max(1, host.clientWidth);
    this.h = Math.max(1, host.clientHeight);
    this.state = { level: 'whole', lens: 'connections', angle: 'angled', matches: null, act: null, year: 2024 };
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.last = performance.now();
    this.raf = 0;
    // Compile every shader now (all objects are still visible), so the first focus or lens change never stalls on it.
    renderer.compile(scene, this.camera);
    this.applyState(this.state, { instant: true });
    this.resize();
  }

  // ---------- state → targets ----------
  plateTop(a) {
    const p = this.plates[a.partRef.index];
    return PLATE_H + p.y;
  }

  applyState(state, { instant = false, beat = 3 } = {}) {
    this.state = state;
    this.beat = beat;
    this.dirty = true;
    const { level, lens, matches, act, part, article } = state;
    const history = lens === 'history';
    const focusPart = part ?? article?.partRef ?? null;
    const related = new Map(); // index → kind
    if (article && !history && beat >= 2) {
      related.set(article.index, 'focus');
      if (beat >= 3) {
        for (const t of article.out) related.set(t.index, related.get(t.index) ?? 'connected');
        for (const t of article.in) related.set(t.index, related.get(t.index) ?? 'connected');
        const list = article.partRef.articles;
        const k = list.indexOf(article);
        for (const nb of [list[k - 1], list[k + 1]]) if (nb && !related.has(nb.index)) related.set(nb.index, 'neighbour');
      }
    }
    const matchSet = matches ? new Set(matches.map((m) => m.index)) : null;
    const actSet = history && act ? new Set([...act.articles].map((a) => a.index)) : null;

    for (const p of this.plates) {
      const inFocus = focusPart && p.part === focusPart;
      p.ty = inFocus && level !== 'whole' && !history ? LIFT.part * (level === 'part' ? 1 : 0.6) : 0;
      p.tdim = (focusPart && !inFocus && level !== 'whole' && !history) || (matchSet && !history) ? 0.55 : 0;
    }
    for (const it of this.inst) {
      const kind = related.get(it.a.index);
      let lift = 0;
      let emph = 0;
      let dim = 0;
      if (history) {
        it.tsy = 0.14;
        if (actSet) dim = actSet.has(it.a.index) ? 0 : 0.75;
      } else {
        it.tsy = 1;
        if (kind === 'focus') [lift, emph] = [LIFT.focus, 1];
        else if (kind === 'connected') [lift, emph] = [LIFT.connected, 1];
        else if (kind === 'neighbour') [lift, emph] = [LIFT.neighbour, 0.6];
        else if (matchSet) {
          if (matchSet.has(it.a.index)) [lift, emph] = [LIFT.search, 1];
          else dim = 0.8;
        } else if (article && beat >= 2) dim = 0.82;
        else if (focusPart && level !== 'whole' && it.a.partRef !== focusPart) dim = 0.7;
        else if (focusPart && level !== 'whole') emph = 0.5;
      }
      it.tlift = lift;
      it.temph = emph;
      it.tdim = dim;
    }
    this.tArcOpacity = history ? 0 : article && beat >= 2 ? 0.03 : level === 'part' ? 0.035 : matchSet ? 0.045 : 0.09;
    this.tRingShow = history ? 1 : 0;
    this.tYearY = history ? PLATE_H + 0.3 + (state.year - YEAR0) * YEAR_K : 0;
    this.yearPlane.material.opacity = history ? 0.035 : 0;
    this.buildTubes(article && !history && beat >= 3 ? article : null);
    this.tTubeDraw = article && !history && beat >= 3 ? 1 : 0;
    this.frame(state, beat);
    if (instant || this.reduced) this.snap();
    this.kick();
  }

  /** Camera framing by projection: the smallest distance at which the points land inside a safe rectangle of
   *  the view (normalised device coordinates), re-centred on that rectangle. Works for any layout and aspect. */
  fit(points, tilt, safe) {
    const cam = this.fitCam ?? (this.fitCam = new THREE.PerspectiveCamera());
    cam.fov = this.camera.fov;
    cam.aspect = this.w / Math.max(1, this.h);
    cam.near = 0.5;
    cam.far = 5000;
    cam.updateProjectionMatrix();
    const tanH = Math.tan((cam.fov * Math.PI) / 360);
    const v = new THREE.Vector3();
    const extent = (x, z, d) => {
      cam.position.set(x, 1.5 + d * Math.cos(tilt), z + d * Math.sin(tilt));
      cam.lookAt(x, 1.5, z);
      cam.updateMatrixWorld();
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
    let x = points.reduce((t, p) => t + p[0], 0) / points.length;
    let z = points.reduce((t, p) => t + p[2], 0) / points.length;
    let d = 100;
    for (let round = 0; round < 4; round++) {
      let lo = 6;
      let hi = 1500;
      for (let k = 0; k < 24; k++) {
        const mid = (lo + hi) / 2;
        const e = extent(x, z, mid);
        if (e.x1 - e.x0 <= safe.r - safe.l && e.y1 - e.y0 <= safe.t - safe.b) hi = mid;
        else lo = mid;
      }
      d = hi;
      const e = extent(x, z, d);
      x += ((e.x0 + e.x1) / 2 - (safe.l + safe.r) / 2) * d * tanH * cam.aspect;
      z -= (((e.y0 + e.y1) / 2 - (safe.b + safe.t) / 2) * d * tanH) / Math.max(0.35, Math.cos(tilt));
    }
    return { x, z, d };
  }

  frame(state, beat) {
    const { level, lens, angle, article, part } = state;
    const narrow = this.w < 640;
    const safe = (m) => ({ l: -1 + (2 * m.left) / this.w, r: 1 - (2 * m.right) / this.w, t: 1 - (2 * m.top) / this.h, b: -1 + (2 * m.bottom) / this.h });
    const corners = (ps, y = 0) => ps.flatMap((p) => [[p.x, y, p.z], [p.x + p.w, y, p.z], [p.x, y, p.z + p.d], [p.x + p.w, y, p.z + p.d]]);
    const caption = narrow ? 190 : 150;
    let tilt;
    let pts;
    let m;
    if (lens === 'history') {
      tilt = 1.1;
      const top = PLATE_H + 0.3 + (2024 - YEAR0) * YEAR_K;
      pts = [...corners(this.model.parts), ...corners(this.model.parts, top), [this.ruler.x, 0, this.ruler.z], [this.ruler.x, top, this.ruler.z]];
      m = { top: narrow ? 100 : 70, right: 24, bottom: 36, left: 60 };
    } else if (article && beat >= 2) {
      // The focus with its Part for context, and (third beat) everything it connects to, at their raised heights.
      tilt = 0.98;
      const top = (a, lift) => [a.x, PLATE_H + LIFT.part * 0.6 + lift + a.h + 1, a.z];
      pts = [...corners([article.partRef]), top(article, LIFT.focus + 3)];
      if (beat >= 3) for (const t of [...article.out, ...article.in]) pts.push([t.x, 0, t.z], top(t, LIFT.connected + 1.5));
      m = { top: narrow ? 150 : 96, right: narrow ? 24 : 220, bottom: caption + 16, left: narrow ? 24 : 40 };
    } else if (part || article) {
      tilt = 0.86;
      const p = part ?? article.partRef;
      pts = [...corners([p]), ...corners([p], PLATE_H + LIFT.part + 3)];
      m = { top: narrow ? 100 : 70, right: 32, bottom: article ? caption + 16 : 56, left: 32 };
    } else {
      tilt = 0.92;
      pts = [...corners(this.model.parts), ...corners(this.model.parts, 3)];
      m = { top: narrow ? 100 : 64, right: 20, bottom: 40, left: 20 };
    }
    if (angle === 'above' && lens !== 'history') tilt = 0.06;
    const f = this.fit(pts, tilt, safe(m));
    // Close views keep a little of the surroundings in sight, so a Part never fills the whole space.
    if (lens !== 'history' && (part || article)) f.d = Math.max(f.d, article && beat >= 2 ? 50 : 58);
    this.tcam = { ...this.tcam, ...f, tilt };
  }

  /** A placeholder tube geometry: one degenerate triangle beyond any draw threshold (keeps the shader compilable). */
  emptyTube() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(9), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(9), 3));
    g.setAttribute('along', new THREE.Float32BufferAttribute([2, 2, 2], 1));
    return g;
  }

  buildTubes(article) {
    this.tubeSpecs = [];
    this.tubesBuilt = false;
    this.tubeMesh.geometry.dispose();
    this.tubeMesh.geometry = this.emptyTube();
    if (!article) return;
    for (const t of article.out) this.tubeSpecs.push({ a: article, b: t, color: INK });
    for (const t of article.in) this.tubeSpecs.push({ a: t, b: article, color: new THREE.Color(t.partRef.family.color) });
  }

  /** Every connection as one tube from the middle of one raised block to the other, merged into a single mesh. */
  mergeTubes() {
    const geos = this.tubeSpecs.map((sp) => {
      const ia = this.inst[sp.a.index];
      const ib = this.inst[sp.b.index];
      const pa = new THREE.Vector3(sp.a.x, this.plateTop(sp.a) + ia.lift + sp.a.h * ia.sy * 0.5, sp.a.z);
      const pb = new THREE.Vector3(sp.b.x, this.plateTop(sp.b) + ib.lift + sp.b.h * ib.sy * 0.5, sp.b.z);
      const mid = pa.clone().lerp(pb, 0.5);
      mid.y += 2 + pa.distanceTo(pb) * 0.12;
      const g = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(pa, mid, pb), 48, 0.11, 6, false).toNonIndexed();
      const n = g.attributes.position.count;
      const color = new Float32Array(n * 3);
      for (let v = 0; v < n; v++) sp.color.toArray(color, v * 3);
      g.setAttribute('color', new THREE.BufferAttribute(color, 3));
      g.setAttribute('along', new THREE.BufferAttribute(Float32Array.from({ length: n }, (_, v) => g.attributes.uv.getX(v)), 1));
      g.deleteAttribute('uv');
      return g;
    });
    this.tubeMesh.geometry.dispose();
    this.tubeMesh.geometry = geos.length ? mergeGeometries(geos) : this.emptyTube();
    for (const g of geos) g.dispose();
    this.tubesBuilt = true;
  }

  writePlates() {
    const pos = this.plateMesh.geometry.attributes.position;
    const col = this.plateMesh.geometry.attributes.color;
    const c = this.tmpPlateC ?? (this.tmpPlateC = new THREE.Color());
    for (const p of this.plates) {
      if (p.drawn && p.drawn.y === p.y && p.drawn.dim === p.dim) continue;
      c.copy(p.base).lerp(BG, p.dim * 0.8);
      for (let v = p.start; v < p.start + p.count; v++) {
        pos.setY(v, this.plateBaseY[v] + p.y);
        col.setXYZ(v, c.r, c.g, c.b);
      }
      p.drawn = { y: p.y, dim: p.dim };
      pos.needsUpdate = true;
      col.needsUpdate = true;
    }
  }

  snap() {
    for (const p of this.plates) [p.y, p.dim] = [p.ty, p.tdim];
    this.writePlates();
    for (const it of this.inst) [it.lift, it.sy, it.emph, it.dim] = [it.tlift, it.tsy, it.temph, it.tdim];
    this.arcOpacity = this.tArcOpacity;
    this.ringShow = this.tRingShow;
    this.yearY = this.tYearY;
    this.tubeDraw = this.tTubeDraw;
    Object.assign(this.cam, this.tcam);
    this.dirty = true;
  }

  // ---------- frame loop (on demand) ----------
  // The clock starts when the loop wakes from rest; while running, it advances by rAF timestamps only
  // (mixing performance.now() and rAF timestamps can give a negative step, which runs animations backwards).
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
    let changed = false;
    // `eps`: how close is close enough to stop (world units, or a fraction for colours and opacity).
    const go = (cur, tgt, rate, eps = 0.002) => {
      const v = this.reduced ? tgt : approach(cur, tgt, rate, dt);
      if (Math.abs(v - tgt) > eps) moving = true;
      const next = Math.abs(v - tgt) > eps / 4 ? v : tgt;
      if (next !== cur) changed = true;
      return next;
    };
    for (const p of this.plates) {
      p.y = go(p.y, p.ty, 6);
      p.dim = go(p.dim, p.tdim, 6);
    }
    this.writePlates();
    for (const it of this.inst) {
      it.lift = go(it.lift, it.tlift, it.tlift > it.lift ? 5 : 7);
      it.sy = go(it.sy, it.tsy, 7);
      it.emph = go(it.emph, it.temph, 7);
      it.dim = go(it.dim, it.tdim, 7);
    }
    this.arcOpacity = go(this.arcOpacity, this.tArcOpacity, 6);
    this.ringShow = go(this.ringShow, this.tRingShow, 5);
    this.yearY = go(this.yearY, this.tYearY, 8);
    this.tubeDraw = go(this.tubeDraw, this.tTubeDraw, this.tTubeDraw > this.tubeDraw ? 3.2 : 9);
    if (this.tubeSpecs?.length && !this.tubesBuilt && this.tTubeDraw > 0) moving = true;
    // Objects change only when something other than the camera moved (or the state was just set).
    if (changed || this.dirty || (this.tubeSpecs?.length && !this.tubesBuilt)) {
      this.updateObjects();
      this.dirty = false;
    }
    // The camera stops when the remaining motion is below a pixel: relative to its distance, not absolute.
    const d = this.cam.d;
    this.cam.x = go(this.cam.x, this.tcam.x, 4.2, d * 0.0008);
    this.cam.z = go(this.cam.z, this.tcam.z, 4.2, d * 0.0008);
    this.cam.d = go(this.cam.d, this.tcam.d, 4.2, d * 0.0008);
    this.cam.tilt = go(this.cam.tilt, this.tcam.tilt, 4.2, 0.0004);
    this.render();
    if (moving) this.raf = requestAnimationFrame((t) => this.tick(t));
    else this.running = false;
  }

  updateObjects() {
    const m = this.tmpM ?? (this.tmpM = new THREE.Matrix4());
    const c = this.tmpC ?? (this.tmpC = new THREE.Color());
    // Plumb lines and footprints for raised Articles: written into fixed buffers, no allocation per frame.
    const plumb = this.plumbGeo.attributes.position;
    let raised = 0;
    for (const it of this.inst) {
      const a = it.a;
      const base = this.plateTop(a);
      const h = a.h * it.sy;
      m.makeScale(1.04, Math.max(0.02, h), 1.04).setPosition(a.x, base + it.lift, a.z);
      this.blocks.setMatrixAt(a.index, m);
      c.copy(it.rest).lerp(it.fam, it.emph).lerp(BG, it.dim * 0.85);
      this.blocks.setColorAt(a.index, c);
      if (it.lift > 2 && raised < MAX_RAISED) {
        plumb.setXYZ(raised * 2, a.x, base, a.z);
        plumb.setXYZ(raised * 2 + 1, a.x, base + it.lift, a.z);
        m.makeTranslation(a.x, base + 0.03, a.z);
        this.footprints.setMatrixAt(raised, m);
        raised += 1;
      }
    }
    this.blocks.instanceMatrix.needsUpdate = true;
    this.blocks.instanceColor.needsUpdate = true;
    plumb.needsUpdate = true;
    this.plumbGeo.setDrawRange(0, raised * 2);
    this.footprints.count = raised;
    this.footprints.instanceMatrix.needsUpdate = true;

    // Overview arcs are static (context only; they fade when something is in focus).
    this.arcMat.opacity = this.arcOpacity;
    this.arcLines.visible = this.arcOpacity > 0.001;

    // Connection tubes: built once the raised blocks have settled, then drawn in progressively.
    if (this.tubeSpecs?.length && !this.tubesBuilt && this.tTubeDraw > 0 && this.inst.every((it) => Math.abs(it.lift - it.tlift) < 0.02)) {
      this.mergeTubes();
      if (!this.reduced) this.tubeDraw = 0;
    }
    this.tubeUniform.value = this.tubeDraw;
    this.tubeMesh.visible = Boolean(this.tubesBuilt && this.tubeDraw > 0.01);

    // History: rings, stems, the year plane and the ruler. Skipped entirely while the lens is off.
    const showing = this.ringShow > 0.01;
    this.yearPlane.visible = showing;
    this.rulerLines.visible = this.ringShow > 0.5;
    this.rings.visible = showing;
    this.stems.visible = showing;
    if (!showing) return;
    const act = this.state.act;
    const year = this.state.year;
    const stem = this.stemGeo.attributes.position;
    const top = this.stemTop ?? (this.stemTop = new Map());
    top.clear();
    this.events.forEach(({ a, e, color }, i) => {
      const visible = e.year <= year;
      const s = visible ? this.ringShow : 0.0001;
      m.makeScale(s, s, s).setPosition(a.x, (PLATE_H + 0.3 + (e.year - YEAR0) * YEAR_K) * this.ringShow, a.z);
      this.rings.setMatrixAt(i, m);
      const selected = act && act.key === e.key;
      if (selected) c.copy(INK);
      else if (act) c.copy(color).lerp(BG, 0.82);
      else c.copy(color);
      this.rings.setColorAt(i, c);
      if (visible) top.set(a, Math.max(top.get(a) ?? 0, e.year));
    });
    this.rings.instanceMatrix.needsUpdate = true;
    if (this.rings.instanceColor) this.rings.instanceColor.needsUpdate = true;
    let k = 0;
    for (const [a, yr] of top) {
      const it = this.inst[a.index];
      stem.setXYZ(k * 2, a.x, this.plateTop(a) + a.h * it.sy, a.z);
      stem.setXYZ(k * 2 + 1, a.x, (PLATE_H + 0.3 + (yr - YEAR0) * YEAR_K) * this.ringShow, a.z);
      k += 1;
    }
    stem.needsUpdate = true;
    this.stemGeo.setDrawRange(0, k * 2);
    this.yearPlane.position.y = this.yearY;
  }

  render() {
    const { x, z, d, tilt, az } = this.cam;
    const target = new THREE.Vector3(x, 1.5, z);
    this.camera.position.set(x + d * Math.sin(tilt) * Math.sin(az), 1.5 + d * Math.cos(tilt), z + d * Math.sin(tilt) * Math.cos(az));
    this.camera.lookAt(target);
    this.scene.fog.near = d * 0.75;
    this.scene.fog.far = d * 2.1;
    this.renderer.render(this.scene, this.camera);
    for (const fn of this.listeners) fn();
  }

  resize() {
    this.w = this.host.clientWidth;
    this.h = this.host.clientHeight;
    this.renderer.setSize(this.w, this.h, false);
    this.camera.aspect = this.w / Math.max(1, this.h);
    this.camera.updateProjectionMatrix();
    this.frame(this.state, this.beat ?? 3);
    this.snapCamera();
    this.updateObjects();
    this.render();
  }

  snapCamera() {
    Object.assign(this.cam, this.tcam);
  }

  // ---------- interaction ----------
  /** World position on screen, for DOM labels; null when behind the camera. */
  project(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    if (v.z > 1) return null;
    return { x: (v.x * 0.5 + 0.5) * this.w, y: (-v.y * 0.5 + 0.5) * this.h };
  }

  articleTop(a) {
    const it = this.inst[a.index];
    return { x: a.x, y: this.plateTop(a) + it.lift + a.h * it.sy, z: a.z };
  }

  pick(px, py) {
    this.blocks.computeBoundingSphere();
    this.pointer.set((px / this.w) * 2 - 1, -(py / this.h) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = this.raycaster.intersectObject(this.blocks, false)[0];
    if (hit && hit.instanceId != null) return { article: this.model.articles[hit.instanceId] };
    const hitPlate = this.raycaster.intersectObject(this.plateMesh, false)[0];
    if (hitPlate) {
      const v = hitPlate.face.a;
      const p = this.plates.find((q) => v >= q.start && v < q.start + q.count);
      if (p) return { part: p.part };
    }
    return null;
  }

  /** Drag: the ground under the pointer follows it (world units per pixel at the target, foreshortened in depth). */
  pan(dx, dy) {
    const k = (2 * this.cam.d * Math.tan((this.camera.fov * Math.PI) / 360)) / Math.max(1, this.h);
    this.tcam.x -= dx * k;
    this.tcam.z -= dy * k / Math.max(0.35, Math.cos(this.cam.tilt));
    this.cam.x = this.tcam.x;
    this.cam.z = this.tcam.z;
    this.kick();
  }

  zoom(factor) {
    this.tcam.d = Math.min(900, Math.max(16, this.tcam.d * factor));
    this.kick();
  }

  setReduced(on) {
    this.reduced = on;
    if (on) this.snap();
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
    this.renderer.forceContextLoss(); // browsers allow few WebGL contexts: release this one now, not at garbage collection
    this.renderer.domElement.remove();
  }
}
