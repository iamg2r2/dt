// Renderer, fixed three-quarter camera, lighting and gentle presenter controls.
import * as THREE from 'three';
import { C } from './kit.js';
import { CLOUD } from '../assets/sky.js';

const AZ = 0.47, EL = 0.64;
const FIT = [];
for (const x of [-20, 20]) for (const z of [-11.4, 10.6]) FIT.push(new THREE.Vector3(x, -0.6, z));
FIT.push(new THREE.Vector3(CLOUD.x, CLOUD.y + 2.7, CLOUD.z), new THREE.Vector3(-19, 10.6, -3.2), new THREE.Vector3(16, 9.6, -7.5), new THREE.Vector3(4.6, 10.4, -5.4));

export function makeStage(host) {
  const small = Math.min(screen.width, screen.height) < 700;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.6 : 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C.sky);
  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 1, 300);
  scene.add(new THREE.HemisphereLight(0xfff6e6, 0xa7b4e8, 1.85));
  const sun = new THREE.DirectionalLight(0xffe6bd, 1.9);
  sun.position.set(-13, 27, 17); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1536 : 3072);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 26, bottom: -26, near: 5, far: 75 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; sun.shadow.radius = 3.5;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xbfe4ff, 0.45); fill.position.set(18, 9, 6); scene.add(fill);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(160, 120), new THREE.ShadowMaterial({ color: 0x0d6f86, opacity: 0.26 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -5; sea.receiveShadow = true; scene.add(sea);

  const view = { mode: 'auto', zoom: 1, az: 0 };
  const cur = { x: 0, y: 0, zoom: 1, az: 0, init: false };
  let W = 1, H = 1;
  function resize() {
    W = Math.max(1, host.clientWidth); H = Math.max(1, host.clientHeight);
    renderer.setSize(W, H, false);
  }
  new ResizeObserver(resize).observe(host); resize();

  const dir = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), p = new THREE.Vector3();
  function frame(focus, dt) {
    const az = AZ + cur.az;
    dir.set(Math.sin(az) * Math.cos(EL), Math.sin(EL), Math.cos(az) * Math.cos(EL));
    right.set(Math.cos(az), 0, -Math.sin(az)); up.crossVectors(dir, right);
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
    for (const q of FIT) { const x = q.dot(right), y = q.dot(up); a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); }
    const aspect = W / H, halfH = Math.max((d - c) / 2, (b - a) / 2 / aspect) * 0.995;
    let tx = (a + b) / 2, ty = (c + d) / 2, zoom = 1;
    let f = view.mode === 'auto' ? focus : view.mode === 'car' ? view.car : view.mode === 'centre' ? { x: 7.5, y: 2.4, z: -3.5, zoom: 1.9 } : null;
    if (f) {
      p.set(f.x, f.y, f.z); zoom = f.zoom;
      if (aspect < 1.35 && view.mode === 'auto') zoom *= 1 + (1.35 - aspect) * 0.9;
      tx = p.dot(right); ty = p.dot(up);
    } else if (aspect < 1.1) zoom = 1.04;
    zoom *= view.zoom;
    const k = cur.init ? 1 - Math.exp(-dt * 2.6) : 1; cur.init = true;
    cur.x += (tx - cur.x) * k; cur.y += (ty - cur.y) * k; cur.zoom += (zoom - cur.zoom) * k; cur.az += (view.az - cur.az) * Math.min(1, k * 2.5);
    const h = halfH / cur.zoom, w = h * aspect;
    Object.assign(camera, { left: -w, right: w, top: h, bottom: -h }); camera.updateProjectionMatrix();
    const target = right.clone().multiplyScalar(cur.x).addScaledVector(up, cur.y);
    camera.position.copy(target).addScaledVector(dir, 90); camera.lookAt(target); camera.updateMatrixWorld();
  }
  const project = v => { p.copy(v).project(camera); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H }; };
  return { renderer, scene, camera, view, frame, project, size: () => ({ W, H }), snap: () => cur.init = false };
}

/** Merge unmoving meshes that share a material, to cut draw calls. */
export function bake(group, merge) {
  group.updateMatrixWorld(true);
  const inv = group.matrixWorld.clone().invert(), buckets = new Map(), gone = [];
  group.traverse(o => {
    if (!o.isMesh || o.material.transparent || o.material.map) return;
    const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(inv.clone().multiply(o.matrixWorld));
    for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n);
    const key = o.material.uuid + o.castShadow;
    if (!buckets.has(key)) buckets.set(key, { mat: o.material, cast: o.castShadow, list: [] });
    buckets.get(key).list.push(g); gone.push(o);
  });
  gone.forEach(o => o.removeFromParent());
  for (const b of buckets.values()) { const m = new THREE.Mesh(merge(b.list), b.mat); m.castShadow = b.cast; m.receiveShadow = true; group.add(m); }
}
