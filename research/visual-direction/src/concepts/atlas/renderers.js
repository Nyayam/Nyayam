// Two renderers with one interface, so the Atlas can fall back and so the research can compare them:
//   three.js WebGPURenderer — WebGPU where the browser has it, otherwise its WebGL 2 backend;
//   Canvas 2D — no GPU API at all.
// Both render ON DEMAND: a frame is drawn only when the camera, the data or the highlight changes.
import { arcPoints } from './layout.js';

export const BG = '#eef1f4';
const DIM = 0.16; // how much of its colour a dimmed point keeps

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
const BG_RGB = hexToRgb(BG);
const mix = (c, k) => c.map((v, i) => v * k + BG_RGB[i] * (1 - k));

/** Highlight state → per-node emphasis: 1 normal, 2 selected or related, DIM when something else is selected. */
function emphasis(nodes, hl) {
  const e = new Float32Array(nodes.length).fill(1);
  if (hl.selected == null && !hl.match) return e;
  for (let i = 0; i < nodes.length; i++) {
    const related = i === hl.selected || hl.out.has(i) || hl.in.has(i) || (hl.match && hl.match.has(i));
    e[i] = related ? 2 : DIM;
  }
  return e;
}

/** A ribbon (two triangles per segment) of constant screen width along a polyline. */
function ribbon(points, halfWidth, out, colorsOut, rgb) {
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * halfWidth;
    const ny = (dx / len) * halfWidth;
    const quad = [
      [x0 + nx, y0 + ny], [x0 - nx, y0 - ny], [x1 + nx, y1 + ny],
      [x1 + nx, y1 + ny], [x0 - nx, y0 - ny], [x1 - nx, y1 - ny],
    ];
    for (const [x, y] of quad) {
      out.push(x, -y, 0.5);
      colorsOut.push(...rgb);
    }
  }
}

export async function createThreeRenderer(canvas) {
  const THREE = await import('three/webgpu');
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true });
  await renderer.init();
  const name = renderer.backend?.isWebGPUBackend ? 'WebGPU' : 'WebGL 2';
  renderer.setClearColor(new THREE.Color(BG), 1);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  camera.position.z = 10;

  let nodes = [];
  let edges = [];
  let points = null;
  let base = null;
  let hiMesh = null;
  let ring = null;
  let hl = { selected: null, out: new Set(), in: new Set(), match: null };
  let lastZoom = 1;
  const circle = new THREE.CircleGeometry(1, 14);
  const pointMat = new THREE.MeshBasicMaterial();
  const synthMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#c3c8d0') });
  const lineMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.26 });
  const hiMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#15171c') });

  let scaleZoom = 1;
  let realCount = 0;
  let synthMesh = null;
  // Real Articles are re-scaled on zoom (constant size on screen); the synthetic load-test field is a separate,
  // static mesh, so a zoom never touches it (measured: re-scaling 50,000 instances per zoom step cost frames).
  function placePoints(zoom) {
    const k = Math.min(7, Math.max(3.5, 4.6 * zoom)) / zoom / 4.6;
    const m = new THREE.Matrix4();
    for (let i = 0; i < realCount; i++) {
      const n = nodes[i];
      const s = (n.omitted ? 3.2 : 4.6) * k;
      m.makeScale(s, s, 1).setPosition(n.x, -n.y, 0);
      points.setMatrixAt(i, m);
    }
    points.instanceMatrix.needsUpdate = true;
    scaleZoom = zoom;
  }
  function buildPoints() {
    for (const mesh of [points, synthMesh]) {
      if (mesh) {
        scene.remove(mesh);
        mesh.dispose();
      }
    }
    realCount = nodes.findIndex((n) => n.synthetic);
    if (realCount === -1) realCount = nodes.length;
    points = new THREE.InstancedMesh(circle, pointMat, realCount);
    placePoints(lastZoom);
    scene.add(points);
    synthMesh = null;
    if (realCount < nodes.length) {
      synthMesh = new THREE.InstancedMesh(circle, synthMat, nodes.length - realCount);
      const m = new THREE.Matrix4();
      for (let i = realCount; i < nodes.length; i++) {
        m.makeScale(1.6, 1.6, 1).setPosition(nodes[i].x, -nodes[i].y, -0.1);
        synthMesh.setMatrixAt(i - realCount, m);
      }
      synthMesh.instanceMatrix.needsUpdate = true;
      scene.add(synthMesh);
    }
    colorPoints();
  }

  function colorPoints() {
    const e = emphasis(nodes.slice(0, realCount), hl);
    const c = new THREE.Color();
    for (let i = 0; i < realCount; i++) {
      const rgb = mix(hexToRgb(nodes[i].color), e[i] < 0.5 ? DIM : 1); // Float32: compare, never ===
      c.setRGB(rgb[0], rgb[1], rgb[2]);
      points.setColorAt(i, c);
    }
    if (points.instanceColor) points.instanceColor.needsUpdate = true;
  }

  function buildBase() {
    if (base) {
      scene.remove(base);
      base.geometry.dispose();
    }
    const pos = [];
    const col = [];
    for (const [a, b] of edges) {
      const pts = arcPoints(nodes[a], nodes[b], nodes[a].synthetic ? 4 : 14);
      const rgb = nodes[a].synthetic ? [0.7, 0.72, 0.76] : [0.09, 0.1, 0.12];
      for (let i = 0; i < pts.length - 1; i++) {
        pos.push(pts[i][0], -pts[i][1], 0, pts[i + 1][0], -pts[i + 1][1], 0);
        col.push(...rgb, ...rgb);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    base = new THREE.LineSegments(g, lineMat);
    scene.add(base);
  }

  function buildHighlight(zoom) {
    if (hiMesh) {
      scene.remove(hiMesh);
      hiMesh.geometry.dispose();
      hiMesh = null;
    }
    if (ring) {
      scene.remove(ring);
      ring.geometry.dispose();
      ring = null;
    }
    if (hl.selected == null) return;
    const pos = [];
    const col = [];
    const half = 1.4 / zoom;
    edges.forEach(([a, b]) => {
      if (a === hl.selected) ribbon(arcPoints(nodes[a], nodes[b]), half, pos, col, [0.08, 0.09, 0.11]);
      else if (b === hl.selected) ribbon(arcPoints(nodes[a], nodes[b]), half, pos, col, hexToRgb(nodes[a].color));
    });
    if (pos.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      hiMesh = new THREE.Mesh(g, hiMat);
      scene.add(hiMesh);
    }
    const n = nodes[hl.selected];
    ring = new THREE.Mesh(new THREE.RingGeometry(7.5, 9.5, 40), ringMat);
    ring.position.set(n.x, -n.y, 0.8);
    ring.scale.setScalar(1.15 / zoom);
    scene.add(ring);
  }

  return {
    name,
    setScene(scene_) {
      nodes = scene_.nodes;
      edges = scene_.edges;
      buildPoints();
      buildBase();
      buildHighlight(lastZoom);
    },
    setHighlight(h) {
      hl = h;
      lineMat.opacity = hl.selected != null || hl.match ? 0.12 : 0.26;
      colorPoints();
      buildHighlight(lastZoom);
    },
    render(cam, w, h, dpr) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      camera.left = -w / 2 / cam.z;
      camera.right = w / 2 / cam.z;
      camera.top = h / 2 / cam.z;
      camera.bottom = -h / 2 / cam.z;
      camera.position.x = cam.cx;
      camera.position.y = -cam.cy;
      camera.updateProjectionMatrix();
      if (Math.abs(cam.z - lastZoom) / lastZoom > 0.12) {
        lastZoom = cam.z;
        if (hl.selected != null) buildHighlight(lastZoom);
      }
      if (Math.abs(cam.z - scaleZoom) / scaleZoom > 0.08) placePoints(cam.z);
      renderer.render(scene, camera);
    },
    dispose() {
      renderer.dispose();
    },
  };
}

export function createCanvasRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');
  let nodes = [];
  let edges = [];
  let basePath = null;
  let synthPath = null;
  let hl = { selected: null, out: new Set(), in: new Set(), match: null };
  let em = new Float32Array(0);
  const dimColor = (hex) => {
    const [r, g, b] = mix(hexToRgb(hex), DIM).map((v) => Math.round(v * 255));
    return `rgb(${r},${g},${b})`;
  };
  return {
    name: 'Canvas 2D',
    setScene(s) {
      nodes = s.nodes;
      edges = s.edges;
      basePath = new Path2D();
      synthPath = new Path2D();
      for (const [a, b] of edges) {
        const synth = nodes[a].synthetic;
        const pts = arcPoints(nodes[a], nodes[b], synth ? 4 : 14);
        const p = synth ? synthPath : basePath;
        p.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]);
      }
      em = emphasis(nodes, hl);
    },
    setHighlight(h) {
      hl = h;
      em = emphasis(nodes, hl);
    },
    render(cam, w, h, dpr) {
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = BG;
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.scale(cam.z, cam.z);
      ctx.translate(-cam.cx, -cam.cy);
      ctx.lineWidth = 1 / cam.z;
      ctx.strokeStyle = 'rgba(195,200,208,0.5)';
      ctx.stroke(synthPath);
      ctx.strokeStyle = hl.selected != null || hl.match ? 'rgba(21,23,28,0.12)' : 'rgba(21,23,28,0.26)';
      ctx.stroke(basePath);
      if (hl.selected != null) {
        ctx.lineWidth = 2.8 / cam.z;
        for (const [a, b] of edges) {
          if (a !== hl.selected && b !== hl.selected) continue;
          const pts = arcPoints(nodes[a], nodes[b]);
          ctx.strokeStyle = a === hl.selected ? '#15171c' : nodes[a].color;
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
          ctx.stroke();
        }
      }
      const k = Math.min(7, Math.max(3.5, 4.6 * cam.z)) / cam.z / 4.6;
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (n.synthetic) {
          ctx.fillStyle = n.color;
          ctx.fillRect(n.x - 1.4, n.y - 1.4, 2.8, 2.8);
          continue;
        }
        ctx.fillStyle = em[i] < 0.5 ? dimColor(n.color) : n.color;
        ctx.beginPath();
        ctx.arc(n.x, n.y, (n.omitted ? 3.2 : 4.6) * k, 0, Math.PI * 2);
        ctx.fill();
      }
      if (hl.selected != null) {
        const n = nodes[hl.selected];
        ctx.lineWidth = 2.4 / cam.z;
        ctx.strokeStyle = '#15171c';
        ctx.beginPath();
        ctx.arc(n.x, n.y, 10 / cam.z, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    },
    dispose() {},
  };
}
