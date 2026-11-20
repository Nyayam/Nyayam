// The Codex scene: three.js WebGPURenderer — WebGPU where the browser has it, otherwise its WebGL 2 backend — with
// every card, line of text and thread placed on the GPU. One data texture holds each card's place (closed and opened);
// a handful of uniforms hold the state (which Part is opened, which card is pulled out, what the threads show).
// A transition animates uniforms only: no geometry is rebuilt and nothing is uploaded after the first frame, and the
// threads stay attached to the words that make them while the cards move, because they are placed by the same rule.
// poseOf() in ./model.js is that rule in JavaScript (picking, labels, framing). Change one, change the other.
// Rendering is on demand: a frame is drawn only while something moves.
import * as THREE from 'three/webgpu';
import { Fn, abs, cameraPosition, clamp, cos, cross, float, floor, fract, fwidth, hash, instanceIndex, int, ivec2, max, mix, normalGeometry, normalize, positionGeometry, select, sin, smoothstep, textureLoad, uniform, uv, varyingProperty, vec3, vec4, attribute, dot, min } from 'three/tsl';
import { COLORS, D, H, LIFT, MARGIN, PULL_Z, TURN, placeOnCard, poseOf } from './model.js';

const rgb = (hex) => new THREE.Color(hex);
// A colour as a shader constant (linear RGB). vec3() of a THREE.Color is not a colour: it evaluates to zero.
const col = (hex) => {
  const c = new THREE.Color(hex);
  return vec3(c.r, c.g, c.b);
};
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const SEG = 40; // segments per thread

export async function createScene(canvas, model, { forceWebGL = false, phone = false, reduced = false, onFrame, onLost } = {}) {
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL, alpha: false });
  await renderer.init();
  const backend = renderer.backend?.isWebGPUBackend ? 'WebGPU' : 'WebGL 2';
  renderer.setClearColor(rgb(COLORS.ground), 1);
  renderer.onDeviceLost = (info) => onLost?.(info);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(phone ? 38 : 30, 1, 0.3, 1500);

  const { cards, lines, threads, parts } = model;
  const N = cards.length;

  // ---------- data: each card's place ----------
  const tex = new Float32Array(N * 4 * 2);
  for (const c of cards) {
    tex.set([c.x0, c.t, c.partRef.index, c.xr], c.index * 4);
    tex.set([c.omitted ? 1 : 0, c.k, c.group0, c.lineCount], (N + c.index) * 4);
  }
  const dataTex = new THREE.DataTexture(tex, N, 2, THREE.RGBAFormat, THREE.FloatType);
  dataTex.minFilter = THREE.NearestFilter;
  dataTex.magFilter = THREE.NearestFilter;
  dataTex.needsUpdate = true;
  const row0 = (i) => textureLoad(dataTex, ivec2(int(i), int(0)));
  const row1 = (i) => textureLoad(dataTex, ivec2(int(i), int(1)));

  // ---------- state ----------
  const U = {
    fA: uniform(-1), rA: uniform(0), shA: uniform(0),
    fB: uniform(-1), rB: uniform(0), shB: uniform(0),
    pulled: uniform(-1), pull: uniform(0),
    dim: uniform(0), // how much the cards outside the opened Part recede
    hoverPart: uniform(-1), hoverCard: uniform(-1),
    tAll: uniform(1), tPart: uniform(-1), tCard: uniform(-1), tLine: uniform(-1), // what the threads show
    focusLine: uniform(-1), lineFade: uniform(0),
    width: uniform(0.0011), // half-width per unit of distance from the camera
  };
  const near = (a, b) => abs(a.sub(b)).lessThan(0.5);

  // The rule, on the GPU: a card's x, its turn and how far it is pulled out (see poseOf in ./model.js).
  const pose = Fn(([idx]) => {
    const d = row0(idx);
    const x0 = d.x;
    const part = d.z;
    const inA = near(part, U.fA);
    const inB = near(part, U.fB);
    const offA = select(inA, d.w.sub(x0), select(part.greaterThan(U.fA), U.shA, float(0))).mul(U.rA);
    const offB = select(inB, d.w.sub(x0), select(part.greaterThan(U.fB), U.shB, float(0))).mul(U.rB);
    const pulledK = select(near(float(idx), U.pulled), U.pull, float(0));
    const riffleK = select(inA, U.rA, float(0)).add(select(inB, U.rB, float(0)));
    const turn = riffleK.mul(TURN).mul(float(1).sub(pulledK)).add(pulledK.mul(Math.PI / 2));
    return vec4(x0.add(offA).add(offB), turn, pulledK, part);
  });
  // A point in a card's own frame, in the world: turned about the card's upright, then pulled towards the reader.
  const place = Fn(([p, local]) => {
    const cs = cos(p.y);
    const sn = sin(p.y);
    return vec3(p.x.add(local.x.mul(cs)).add(local.z.mul(sn)), local.y.add(p.z.mul(LIFT)), local.x.mul(sn).negate().add(local.z.mul(cs)).add(p.z.mul(PULL_Z)));
  });

  // ---------- cards ----------
  const box = new THREE.BoxGeometry(1, 1, 1);
  const cardGeo = new THREE.InstancedBufferGeometry();
  cardGeo.index = box.index;
  for (const k of ['position', 'normal', 'uv']) cardGeo.setAttribute(k, box.getAttribute(k));
  cardGeo.instanceCount = N;
  const cardMat = new THREE.MeshBasicNodeMaterial();
  const vShade = varyingProperty('float', 'vShade');
  const vTone = varyingProperty('vec3', 'vTone');
  cardMat.positionNode = Fn(() => {
    const idx = int(instanceIndex);
    const d = row0(idx);
    const d1 = row1(idx);
    const p = pose(idx);
    const local = positionGeometry.mul(vec3(d.y, H, D));
    // Light from in front of the drawer, above and to the left; the normal turns with the card.
    const n = normalGeometry;
    const cs = cos(p.y);
    const sn = sin(p.y);
    const nw = normalize(vec3(n.x.mul(cs).add(n.z.mul(sn)), n.y, n.x.mul(sn).negate().add(n.z.mul(cs))));
    const light = max(dot(nw, normalize(vec3(-0.35, 0.55, 0.76))), 0);
    vShade.assign(float(0.7).add(light.mul(0.32)).add(hash(float(idx).add(3)).sub(0.5).mul(0.035)));
    const paper = col(COLORS.paper);
    const ground = col(COLORS.ground);
    const omitted = d1.x;
    const outside = select(near(p.w, U.fA), float(0), float(1));
    const hoverP = select(near(p.w, U.hoverPart), float(1), float(0));
    const hoverC = select(near(float(idx), U.hoverCard), float(1), float(0));
    let tone = mix(paper, ground, omitted.mul(0.55));
    tone = mix(tone, ground, outside.mul(U.dim).mul(0.6));
    tone = mix(tone, vec3(1, 0.93, 0.78), max(hoverP.mul(0.45), hoverC.mul(0.7)));
    vTone.assign(tone);
    return place(p, local);
  })();
  cardMat.colorNode = Fn(() => vTone.mul(vShade))();
  const cardMesh = new THREE.Mesh(cardGeo, cardMat);
  cardMesh.frustumCulled = false;
  scene.add(cardMesh);

  // ---------- lines of text on the cards' faces ----------
  const L = lines.length;
  const lineGeo = new THREE.InstancedBufferGeometry();
  const plane = new THREE.PlaneGeometry(1, 1);
  lineGeo.index = plane.index;
  lineGeo.setAttribute('position', plane.getAttribute('position'));
  lineGeo.setAttribute('uv', plane.getAttribute('uv'));
  const lA = new Float32Array(L * 4); // card, y0, y1, z0
  const lB = new Float32Array(L * 4); // width, rows, last, role
  const lC = new Float32Array(L * 4); // global index, pitch, mentions, 0
  lines.forEach((l, i) => {
    lA.set([l.card, l.y0, l.y1, l.z0], i * 4);
    lB.set([l.w, l.rows, l.last, l.role], i * 4);
    lC.set([i, l.pitch, l.mentions.length ? 1 : 0, 0], i * 4);
  });
  lineGeo.setAttribute('lA', new THREE.InstancedBufferAttribute(lA, 4));
  lineGeo.setAttribute('lB', new THREE.InstancedBufferAttribute(lB, 4));
  lineGeo.setAttribute('lC', new THREE.InstancedBufferAttribute(lC, 4));
  lineGeo.instanceCount = L;
  const lineMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  lineMat.polygonOffset = true;
  lineMat.polygonOffsetFactor = -2;
  lineMat.polygonOffsetUnits = -2;
  const vLineDim = varyingProperty('float', 'vLineDim');
  lineMat.positionNode = Fn(() => {
    const a = attribute('lA', 'vec4');
    const b = attribute('lB', 'vec4');
    const c = attribute('lC', 'vec4');
    const idx = int(a.x);
    const d = row0(idx);
    const p = pose(idx);
    const local = vec3(d.y.mul(-0.5).sub(0.012), mix(a.z, a.y, positionGeometry.y.add(0.5)), a.w.add(b.x.mul(positionGeometry.x.add(0.5))));
    // Outside the opened Part the lines recede with their cards; with a clause in focus, the others step back.
    const outside = select(near(p.w, U.fA), float(0), float(1));
    const otherLine = select(near(c.x, U.focusLine), float(0), float(1)).mul(U.lineFade);
    vLineDim.assign(max(outside.mul(U.dim).mul(0.75), otherLine.mul(0.72)));
    return place(p, local);
  })();
  lineMat.colorNode = col(COLORS.ink);
  lineMat.opacityNode = Fn(() => {
    const b = attribute('lB', 'vec4');
    const c = attribute('lC', 'vec4');
    const rows = b.y;
    const role = b.w;
    const q = uv();
    // Set as lines of text: one bar per row, word gaps from a hash, the last row as long as its words.
    const yr = float(1).sub(q.y).mul(rows);
    const row = floor(yr);
    const f = fract(yr);
    const heading = near(role, float(5));
    const lo = select(heading, float(0.12), float(0.22));
    const hi = select(heading, float(0.78), float(0.64));
    const fw = max(fwidth(yr), 0.0001);
    const bar = smoothstep(lo.sub(fw), lo.add(fw), f).mul(float(1).sub(smoothstep(hi.sub(fw), hi.add(fw), f)));
    const isLast = row.greaterThanEqual(rows.sub(1));
    const across = q.x;
    const endFrac = select(isLast, b.z, float(1));
    const words = b.x.mul(1.75);
    const wf = fract(across.mul(words).add(hash(row.add(c.x.mul(31)))));
    const gap = smoothstep(0.86, 0.93, wf);
    const fx = max(fwidth(across.mul(words)), 0.0001);
    const inLine = float(1).sub(smoothstep(endFrac.sub(fx.mul(0.2)), endFrac, across));
    // Far away the bars blur into a grey of the same weight, instead of shimmering.
    const coverage = bar.mul(float(1).sub(gap)).mul(inLine);
    const far = clamp(fw.mul(2.2).sub(0.6), 0, 1);
    const ink = mix(coverage, inLine.mul(0.42), far);
    const strength = select(heading, float(0.95), select(near(role, float(3)).or(near(role, float(4))), float(0.62), float(0.82)));
    return ink.mul(strength).mul(float(1).sub(vLineDim));
  })();
  const lineMesh = new THREE.Mesh(lineGeo, lineMat);
  lineMesh.frustumCulled = false;
  lineMesh.renderOrder = 1;
  scene.add(lineMesh);

  // ---------- Part tabs: a divider at the start of every Part ----------
  const tabGeo = new THREE.InstancedBufferGeometry();
  tabGeo.index = box.index;
  for (const k of ['position', 'normal', 'uv']) tabGeo.setAttribute(k, box.getAttribute(k));
  const tabA = new Float32Array(parts.length * 4);
  parts.forEach((p, i) => tabA.set([p.cards[0]?.index ?? 0, i, -D / 2 + 1.0 + (i % 5) * 1.3, 0], i * 4));
  tabGeo.setAttribute('tA', new THREE.InstancedBufferAttribute(tabA, 4));
  tabGeo.instanceCount = parts.length;
  const tabMat = new THREE.MeshBasicNodeMaterial();
  const vTab = varyingProperty('vec3', 'vTab');
  tabMat.positionNode = Fn(() => {
    const a = attribute('tA', 'vec4');
    const idx = int(a.x);
    const p = pose(idx);
    const d = row0(idx);
    const local = positionGeometry.mul(vec3(0.06, 0.8, 1.05)).add(vec3(d.y.mul(-0.5).sub(0.04), H / 2 + 0.4, a.z));
    const hot = select(near(a.y, U.hoverPart).or(near(a.y, U.fA)), float(1), float(0));
    const light = max(dot(normalGeometry, normalize(vec3(-0.35, 0.55, 0.76))), 0);
    vTab.assign(mix(col('#9a9fab'), col('#1d2027'), hot).mul(float(0.82).add(light.mul(0.25))));
    return place(p, local);
  })();
  tabMat.colorNode = vTab;
  const tabMesh = new THREE.Mesh(tabGeo, tabMat);
  tabMesh.frustumCulled = false;
  scene.add(tabMesh);

  // ---------- the drawer's floor ----------
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 0.35, D + 1.4), new THREE.MeshBasicNodeMaterial({ color: rgb('#d6d1c6') }));
  scene.add(floorMesh);
  const fitFloor = () => {
    const first = parts[0].x0 - 1.2;
    const last = parts.at(-1).x1 + 1.2 + U.rA.value * U.shA.value + U.rB.value * U.shB.value;
    floorMesh.scale.x = last - first;
    floorMesh.position.set((first + last) / 2, -H / 2 - 0.2, 0);
  };
  fitFloor();

  // ---------- threads: from the words that name an Article to the Article named ----------
  const T = threads.length;
  const thGeo = new THREE.InstancedBufferGeometry();
  const sAttr = new Float32Array((SEG + 1) * 2);
  const sideAttr = new Float32Array((SEG + 1) * 2);
  const idxs = [];
  for (let j = 0; j <= SEG; j++) {
    sAttr.set([j / SEG, j / SEG], j * 2);
    sideAttr.set([-1, 1], j * 2);
    if (j < SEG) idxs.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2);
  }
  thGeo.setIndex(idxs);
  thGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEG + 1) * 2 * 3), 3));
  thGeo.setAttribute('aS', new THREE.BufferAttribute(sAttr, 1));
  thGeo.setAttribute('aSide', new THREE.BufferAttribute(sideAttr, 1));
  const thA = new Float32Array(T * 4); // from card, to card, line's local y, line's global index
  threads.forEach((t, i) => thA.set([t.from.index, t.to.index, (t.line.y0 + t.line.y1) / 2, model.lines.indexOf(t.line)], i * 4));
  thGeo.setAttribute('thA', new THREE.InstancedBufferAttribute(thA, 4));
  thGeo.instanceCount = T;
  const thMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const vThColor = varyingProperty('vec3', 'vThColor');
  const vThAlpha = varyingProperty('float', 'vThAlpha');
  thMat.positionNode = Fn(() => {
    const a = attribute('thA', 'vec4');
    const s = attribute('aS', 'float');
    const side = attribute('aSide', 'float');
    const fi = int(a.x);
    const ti = int(a.y);
    const pf = pose(fi);
    const pt = pose(ti);
    const df = row0(fi);
    const dt = row0(ti);
    // Ends: the top of each card; on a card pulled out to be read, the words themselves (from) or its heading (to).
    const fromPulled = select(near(a.x, U.pulled), U.pull, float(0));
    const toPulled = select(near(a.y, U.pulled), U.pull, float(0));
    const topF = vec3(0, H / 2, 0);
    const wordsF = vec3(df.y.mul(-0.5).sub(0.03), a.z, D / 2 - MARGIN * 0.4);
    const topT = vec3(0, H / 2, 0);
    const headT = vec3(dt.y.mul(-0.5).sub(0.03), H / 2 - MARGIN * 1.2, -D / 2 + MARGIN * 0.4);
    const p0 = place(pf, mix(topF, wordsF, fromPulled));
    const p3 = place(pt, mix(topT, headT, toPulled));
    const span = abs(p3.x.sub(p0.x));
    const h = min(float(1.4).add(span.mul(0.2)), 42);
    // From a pulled card a thread leaves the line's right end sideways, then rises; into it, it arrives from the left.
    const p1 = p0.add(vec3(fromPulled.mul(2.6), h, 0));
    const p2 = p3.add(vec3(toPulled.mul(-2.6), h, 0));
    const u1 = float(1).sub(s);
    const pos = p0.mul(u1.mul(u1).mul(u1)).add(p1.mul(u1.mul(u1).mul(s).mul(3))).add(p2.mul(u1.mul(s).mul(s).mul(3))).add(p3.mul(s.mul(s).mul(s)));
    const tan = p1.sub(p0).mul(u1.mul(u1).mul(3)).add(p2.sub(p1).mul(u1.mul(s).mul(6))).add(p3.sub(p2).mul(s.mul(s).mul(3)));
    const toCam = cameraPosition.sub(pos);
    const sideDir = normalize(cross(tan, toCam));
    // What the threads show: all, faintly (the whole Constitution); a Part's; a card's; one line's.
    const fromPart = pf.w;
    const toPart = pt.w;
    const outP = near(fromPart, U.tPart).and(near(toPart, U.tPart).not());
    const inP = near(toPart, U.tPart).and(near(fromPart, U.tPart).not());
    const withinP = near(toPart, U.tPart).and(near(fromPart, U.tPart));
    const outC = near(a.x, U.tCard);
    const inC = near(a.y, U.tCard);
    const cardOn = U.tCard.greaterThan(-0.5);
    const lineOn = U.tLine.greaterThan(-0.5);
    const isOut = select(cardOn, outC, outP);
    const isIn = select(cardOn, inC, inP);
    const strong = select(cardOn, outC.or(inC), outP.or(inP).or(withinP));
    let alpha = max(U.tAll.mul(0.11), select(strong, float(0.9), float(0)));
    alpha = select(lineOn.and(near(a.w, U.tLine).not()).and(outC), alpha.mul(0.22), alpha);
    vThAlpha.assign(alpha);
    vThColor.assign(select(isOut, col(COLORS.out), select(isIn, col(COLORS.in), col(COLORS.ink))));
    // A constant width on screen (about 1.5 to 3 px), tapering towards the Article named: the direction of the reference.
    const w = U.width.mul(toCam.length()).mul(mix(float(1), float(0.45), s)).mul(select(strong, float(1.6), float(1)));
    return pos.add(sideDir.mul(side).mul(w));
  })();
  thMat.colorNode = vThColor;
  thMat.opacityNode = vThAlpha;
  const thMesh = new THREE.Mesh(thGeo, thMat);
  thMesh.frustumCulled = false;
  thMesh.renderOrder = 2;
  scene.add(thMesh);

  // ---------- camera ----------
  const cam = { pos: new THREE.Vector3(0, 60, 160), target: new THREE.Vector3(), view: { x: 0, y: 0 } };
  let size = { w: 1, h: 1 };
  const applyCamera = () => {
    camera.position.copy(cam.pos);
    camera.lookAt(cam.target);
    camera.updateMatrixWorld();
  };
  function resize(w, h, dpr, view = { x: 0, y: 0 }) {
    size = { w, h };
    cam.view = view;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Frame into the part of the stage the panels leave free: shift the projection, not the camera.
    if (view.x || view.y) camera.setViewOffset(w, h, view.x, view.y, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    request();
  }

  // ---------- animation: uniform and camera tweens, on demand ----------
  const tweens = [];
  let camTween = null;
  let raf = 0;
  let frames = 0; // frames drawn (for the lab's measurements: none should be drawn while nothing moves)
  let instant = false; // the first placement, and reduced motion: every change lands at once
  const now = () => performance.now();
  function tween(node, to, dur, delay = 0) {
    for (let i = tweens.length - 1; i >= 0; i--) if (tweens[i].node === node) tweens.splice(i, 1);
    if (reduced || instant || dur <= 0) {
      node.value = to;
      return;
    }
    tweens.push({ node, from: node.value, to, start: now() + delay, dur });
  }
  function moveCamera(pos, target, dur, lift = 0, delay = 0) {
    if (reduced || instant || dur <= 0) {
      cam.pos.copy(pos);
      cam.target.copy(target);
      camTween = null;
      return;
    }
    camTween = { p0: cam.pos.clone(), p1: pos.clone(), t0: cam.target.clone(), t1: target.clone(), start: now() + delay, dur, lift };
  }
  function step() {
    raf = 0;
    const t = now();
    let busy = false;
    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      const k = Math.min(1, Math.max(0, (t - tw.start) / tw.dur));
      tw.node.value = tw.from + (tw.to - tw.from) * ease(k);
      if (k >= 1) tweens.splice(i, 1);
      else busy = true;
    }
    if (camTween) {
      const k = Math.min(1, Math.max(0, (t - camTween.start) / camTween.dur));
      const e = ease(k);
      cam.pos.lerpVectors(camTween.p0, camTween.p1, e);
      cam.target.lerpVectors(camTween.t0, camTween.t1, e);
      // A long journey rises above the drawer, so the reader sees what lies between.
      if (camTween.lift) cam.pos.y += camTween.lift * Math.sin(Math.PI * e);
      if (k >= 1) camTween = null;
      else busy = true;
    }
    fitFloor();
    applyCamera();
    renderer.render(scene, camera);
    frames += 1;
    onFrame?.();
    if (busy) raf = requestAnimationFrame(step);
  }
  function request() {
    if (!raf) raf = requestAnimationFrame(step);
  }
  const anyMotion = () => {
    if (!raf && (tweens.length || camTween)) raf = requestAnimationFrame(step);
    else request();
  };

  // ---------- the state machine: what is open, what is pulled out, what the threads show ----------
  const st = { scale: 'whole', part: -1, card: -1, line: -1, along: 0 };
  const values = () => ({ fA: U.fA.value, rA: U.rA.value, shA: U.shA.value, fB: U.fB.value, rB: U.rB.value, shB: U.shB.value, pulled: U.pulled.value, pull: U.pull.value });
  const finalValues = (partIdx, cardIdx) => ({ fA: partIdx, rA: partIdx >= 0 ? 1 : 0, shA: partIdx >= 0 ? parts[partIdx].shift : 0, fB: -1, rB: 0, shB: 0, pulled: cardIdx, pull: cardIdx >= 0 ? 1 : 0 });

  function openPart(k, dur) {
    if (k === U.fA.value) {
      tween(U.rA, k >= 0 ? 1 : 0, dur);
      return;
    }
    // The open Part closes while the next one opens: two slots, so the cards never jump.
    U.fB.value = U.fA.value;
    U.rB.value = U.rA.value;
    U.shB.value = U.shA.value;
    U.fA.value = k;
    U.rA.value = 0;
    U.shA.value = k >= 0 ? parts[k].shift : 0;
    tween(U.rA, k >= 0 ? 1 : 0, dur);
    tween(U.rB, 0, dur);
  }
  function pullCard(i, dur, delay = 0) {
    if (i === U.pulled.value) {
      tween(U.pull, i >= 0 ? 1 : 0, dur, delay);
      return;
    }
    if (U.pulled.value >= 0 && U.pull.value > 0.01 && !reduced && !instant) {
      // Put the card back before another comes out.
      const back = U.pulled.value;
      tween(U.pull, 0, dur * 0.45);
      setTimeout(() => {
        if (U.pulled.value !== back) return;
        U.pulled.value = i;
        U.pull.value = 0;
        tween(U.pull, i >= 0 ? 1 : 0, dur * 0.7);
        anyMotion();
      }, dur * 0.45 + delay);
      return;
    }
    U.pulled.value = i;
    U.pull.value = 0;
    tween(U.pull, i >= 0 ? 1 : 0, dur, delay);
  }

  // Framing: where the camera stands for each scale, computed from the final state.
  const vfov = () => (camera.fov * Math.PI) / 180;
  const freeAspect = () => (size.w - 2 * Math.abs(cam.view.x)) / Math.max(1, size.h - 2 * Math.abs(cam.view.y));
  const fitDistance = (w, h) => {
    const tv = Math.tan(vfov() / 2);
    const th = tv * freeAspect();
    const freeH = (size.h - 2 * Math.abs(cam.view.y)) / size.h;
    return Math.max(h / 2 / (tv * freeH), w / 2 / th);
  };
  // The reader stands in front of the drawer at every scale; a change of scale is a step closer or further, a change of
  // place a step along it. Only the threads' journeys rise above it.
  function frameWhole(along = st.along) {
    // High enough to see the cards' top edges: how thick each Article is, how much of the whole each Part is.
    const dir = new THREE.Vector3(0, 0.78, 1).normalize();
    if (phone) {
      // A phone sees a stretch of the drawer at a time, and moves along it.
      const span = 46;
      const x = parts[0].x0 + span / 2 - 2 + along;
      const target = new THREE.Vector3(x, 1.5, 0);
      return { pos: target.clone().addScaledVector(dir, fitDistance(span, H * 4)), target };
    }
    const target = new THREE.Vector3(0, 6, 0);
    return { pos: target.clone().addScaledVector(dir, fitDistance(model.length * 1.04, H * 6)), target };
  }
  const partSpan = (p) => Math.min(p.opened + 7, phone ? 22 : 50);
  function framePart(k, along = 0) {
    const p = parts[k];
    const span = partSpan(p);
    const x = p.x0 - 4 + span / 2 + Math.max(0, Math.min(along, p.opened + 7 - span));
    const target = new THREE.Vector3(x, 1.6, 0);
    const dir = new THREE.Vector3(0, 0.3, 1).normalize();
    return { pos: target.clone().addScaledVector(dir, fitDistance(span, H * 2.1)), target };
  }
  function frameCard(i, line = -1) {
    const c = cards[i];
    const pose = poseOf(c, finalValues(c.partRef.index, i));
    if (line >= 0) {
      const l = lines[c.line0 + line];
      const p = placeOnCard(pose, -c.t / 2, (l.y0 + l.y1) / 2, l.z0 + l.w / 2);
      const target = new THREE.Vector3(p[0], p[1], p[2]);
      return { pos: target.clone().add(new THREE.Vector3(0, 0.3, fitDistance(D * 1.05, Math.max(3.6, (l.y0 - l.y1) * 2.6)))), target };
    }
    // The card on the reader's left; its Part's row continues on the right, where its threads land.
    const face = placeOnCard(pose, -c.t / 2, 0, 0);
    const target = new THREE.Vector3(face[0] + (phone ? D * 0.2 : D * 0.68), face[1] - 0.4, face[2]);
    return { pos: target.clone().add(new THREE.Vector3(0, 1.6, fitDistance(phone ? D * 1.25 : D * 2.45, H * 1.2))), target };
  }
  const travel = (a, b) => {
    const d = a.distanceTo(b);
    return reduced ? 0 : Math.min(2300, 650 + 420 * Math.log2(1 + d / 18));
  };

  /** Go to a state: { scale: 'whole' | 'part' | 'article' | 'clause', part, card, line, along }. */
  function go(next, { instant: now = false } = {}) {
    instant = now;
    const s = { ...st, line: -1, ...next };
    const partIdx = s.scale === 'whole' ? -1 : s.card >= 0 ? cards[s.card].partRef.index : s.part;
    const cardIdx = s.scale === 'article' || s.scale === 'clause' ? s.card : -1;
    let frame;
    if (s.scale === 'whole') frame = frameWhole(s.along);
    else if (s.scale === 'part') frame = framePart(partIdx, s.along);
    else frame = frameCard(cardIdx, s.scale === 'clause' ? s.line : -1);
    const dur = travel(cam.pos, frame.pos);
    const far = Math.abs(cam.target.x - frame.target.x);
    const changingPart = partIdx !== U.fA.value;
    openPart(partIdx, Math.max(500, dur * 0.8));
    pullCard(cardIdx, Math.max(420, dur * 0.55), changingPart && cardIdx >= 0 ? dur * 0.5 : 0);
    tween(U.dim, s.scale === 'whole' ? 0 : 1, dur);
    tween(U.lineFade, s.scale === 'clause' ? 1 : 0, Math.max(300, dur * 0.6));
    U.focusLine.value = s.scale === 'clause' && cardIdx >= 0 ? cards[cardIdx].line0 + s.line : -1;
    // What the threads show at this scale.
    tween(U.tAll, s.scale === 'whole' ? 1 : 0, dur);
    U.tPart.value = s.scale === 'part' ? partIdx : -1;
    U.tCard.value = cardIdx;
    U.tLine.value = s.scale === 'clause' ? cards[cardIdx].line0 + s.line : -1;
    tween(U.width, s.scale === 'whole' ? 0.0011 : 0.0013, dur);
    // A long journey rises in proportion to its length, so the Parts it crosses come into view (and are labelled).
    moveCamera(frame.pos, frame.target, dur, far > 40 ? Math.min(phone ? 40 : 60, far * 0.32) : 0);
    Object.assign(st, s, { part: partIdx, card: cardIdx });
    instant = false;
    anyMotion();
    return dur;
  }

  /** Along the drawer, at the whole or Part scale (a drag, the wheel, a swipe): `dx` in world units. */
  function slide(dx) {
    if (st.scale === 'whole' && phone) {
      st.along = Math.max(0, Math.min(model.length - 40, st.along + dx));
      const f = frameWhole();
      moveCamera(f.pos, f.target, 0);
    } else if (st.scale === 'part') {
      const p = parts[st.part];
      st.along = Math.max(0, Math.min(Math.max(0, p.opened + 7 - partSpan(p)), st.along + dx));
      const f = framePart(st.part, st.along);
      moveCamera(f.pos, f.target, 0);
    } else return false;
    request();
    return true;
  }

  function hover(partIdx, cardIdx = -1) {
    U.hoverPart.value = partIdx ?? -1;
    U.hoverCard.value = cardIdx ?? -1;
    if (st.scale === 'whole') U.tPart.value = partIdx ?? -1;
    if (st.scale === 'part') U.tCard.value = cardIdx ?? -1;
    request();
  }

  // ---------- picking, with the same rule the GPU uses ----------
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pick(px, py) {
    ndc.set((px / size.w) * 2 - 1, -(py / size.h) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const o = ray.ray.origin;
    const dir = ray.ray.direction;
    const u = values();
    let best = null;
    let bestT = Infinity;
    let bestHit = null;
    for (const c of cards) {
      const pose = poseOf(c, u);
      // Into the card's frame: undo the pull and the position, then the turn about its upright.
      const cs = Math.cos(pose.turn);
      const sn = Math.sin(pose.turn);
      const px = o.x - pose.x;
      const py = o.y - pose.k * LIFT;
      const pz = o.z - pose.k * PULL_Z;
      const ox = px * cs - pz * sn;
      const oz = px * sn + pz * cs;
      const dx = dir.x * cs - dir.z * sn;
      const dz = dir.x * sn + dir.z * cs;
      const lo = [-c.t / 2 - 0.02, -H / 2, -D / 2];
      const hi = [c.t / 2 + 0.02, H / 2, D / 2];
      const O = [ox, py, oz];
      const R = [dx, dir.y, dz];
      let t0 = 0;
      let t1 = bestT;
      let hit = true;
      for (let k = 0; k < 3; k++) {
        if (Math.abs(R[k]) < 1e-9) {
          if (O[k] < lo[k] || O[k] > hi[k]) hit = false;
        } else {
          let a = (lo[k] - O[k]) / R[k];
          let b = (hi[k] - O[k]) / R[k];
          if (a > b) [a, b] = [b, a];
          t0 = Math.max(t0, a);
          t1 = Math.min(t1, b);
        }
        if (t0 > t1) hit = false;
      }
      if (hit && t0 < bestT) {
        bestT = t0;
        best = c;
        bestHit = [O[0] + R[0] * t0, O[1] + R[1] * t0, O[2] + R[2] * t0];
      }
    }
    if (!best) return null;
    // The line of text under the pointer, on a card's face.
    const [hx, hy, hz] = bestHit;
    const onFace = hx < -best.t / 2 + 0.05;
    const line = onFace ? lines.slice(best.line0, best.line0 + best.lineCount).findIndex((l) => hy <= l.y0 + l.pitch * 0.3 && hy >= l.y1 - l.pitch * 0.3 && hz >= l.z0 - 0.3) : -1;
    return { card: best, line };
  }

  /** World units per CSS pixel at the point the camera looks at: a drag moves the drawer exactly under the finger. */
  const unitsPerPixel = () => (2 * cam.pos.distanceTo(cam.target) * Math.tan(vfov() / 2)) / Math.max(1, size.h);

  /** A world point on screen, in CSS pixels of the stage; `z` < 1 means in front of the camera. */
  const v = new THREE.Vector3();
  function project(x, y, z) {
    v.set(x, y, z).project(camera);
    return { x: ((v.x + 1) / 2) * size.w, y: ((1 - v.y) / 2) * size.h, front: v.z < 1 && v.z > -1 };
  }

  // Compile every material before the first frame: no shader compiles in the first transition.
  applyCamera();
  const t0 = performance.now();
  await renderer.compileAsync(scene, camera);
  const compileMs = performance.now() - t0;

  return {
    backend,
    compileMs,
    state: st,
    values,
    go,
    slide,
    hover,
    pick,
    project,
    unitsPerPixel,
    size: () => size,
    resize,
    request,
    get busy() {
      return Boolean(tweens.length || camTween);
    },
    /** Travelling along a thread, above the drawer. */
    get travelling() {
      return Boolean(camTween?.lift);
    },
    info: () => ({ frames, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }),
    dispose() {
      cancelAnimationFrame(raf);
      for (const o of [cardGeo, lineGeo, tabGeo, thGeo, box, plane, floorMesh.geometry]) o.dispose();
      for (const m of [cardMat, lineMat, tabMat, thMat, floorMesh.material]) m.dispose();
      dataTex.dispose();
      renderer.dispose();
    },
  };
}
