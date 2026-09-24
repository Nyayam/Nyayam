import * as THREE from 'three';
const r = new THREE.WebGLRenderer(); const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial())); r.render(s, new THREE.PerspectiveCamera());
