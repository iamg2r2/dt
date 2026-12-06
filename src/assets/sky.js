// Floating cubes (which become the service record), the cloud/AI node, and effects around the car.
import * as THREE from 'three';
import { C, box, ball, torus, group, mat, ownMat, canvasPanel, radialTexture, lerp, ease, clamp } from '../core/kit.js';

export const CLOUD = new THREE.Vector3(-3.2, 8.6, -6.2);

export const BLOCKS = [
  { title: 'Vehicle identity', sub: 'service history reference', color: 0x4d8fe8 },
  { title: 'Warranty', sub: 'verified', color: 0x8b6bc8 },
  { title: 'Parts provenance', sub: 'origin recorded', color: 0xff9a3d },
  { title: 'Repair authorisation', sub: 'approved', color: 0xf76d5e },
  { title: 'Service record', sub: 'completed', color: 0x42c77a }
];
const HOME = [[-17.8, 5.4, -4.5], [-13.4, 9.3, -7], [-9, 4.6, -10], [15.8, 8.4, -7.5], [17.8, 5.4, 1]];
export const chainPos = i => new THREE.Vector3(-19 + i * 3.05, 8.6 + i * 0.1, -3.2 - i * 0.45);

export function makeCubes() {
  const root = new THREE.Group();
  const cubes = BLOCKS.map((b, i) => {
    const g = group(root);
    const m = ownMat(C.cream);
    box(g, 1.5, 1.5, 1.5, m, 0, 0, 0, 0.26);
    const face = canvasPanel(g, 0.95, 0.95, 128, 128, (c, W, H) => {
      c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(64, 64, 60, 0, 7); c.fill();
      c.fillStyle = '#3c4268'; c.font = '800 76px "Baloo 2", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 1), 64, 70);
    });
    face.mesh.material.transparent = true; face.mesh.position.z = 0.762;
    const cv = face.mesh; cv.geometry = new THREE.CircleGeometry(0.46, 32);
    return { g, m, face: cv, redraw: face.redraw, col: new THREE.Color(b.color), cream: new THREE.Color(C.cream) };
  });
  const links = BLOCKS.slice(1).map(() => { const g = group(root); for (let j = 0; j < 3; j++) { const t = torus(g, 0.25, 0.075, mat(C.butter, { emissive: 0x6a4a00 }), (j - 1) * 0.36, 0, 0); if (j === 1) t.rotation.x = Math.PI / 2; } return g; });
  // two spare cubes keep the sky composed
  const extra = [[-15.6, 3.8, -9.5, 0.8], [18.2, 7.6, -2.5, 0.7]].map(([x, y, z, s]) => { const m = box(root, s, s, s, C.creamD, x, y, z, 0.16); m.userData.y = y; return m; });

  function update(s, time) {
    cubes.forEach((c, i) => {
      const k = clamp(s.chain[i] || 0), e = ease(k);
      const a = new THREE.Vector3(...HOME[i]); a.y += Math.sin(time * 0.8 + i * 1.9) * 0.22;
      const b = chainPos(i);
      c.g.position.lerpVectors(a, b, e); c.g.position.y += Math.sin(k * Math.PI) * 1.6;
      c.g.rotation.set((1 - e) * 0.25, lerp(0.5 + i * 0.7, 0.18, e), (1 - e) * 0.12);
      c.m.color.copy(c.cream).lerp(c.col, e);
      c.m.emissive.copy(c.col).multiplyScalar(s.flash === i ? 0.35 + 0.25 * Math.sin(time * 9) : 0);
      c.face.visible = k > 0.6;
      c.g.scale.setScalar(0.78 + 0.22 * e);
    });
    links.forEach((l, i) => {
      const k = clamp(((s.chain[i + 1] || 0) - 0.85) / 0.15);
      l.visible = k > 0;
      const a = chainPos(i), b = chainPos(i + 1);
      l.position.lerpVectors(a, b, 0.5); l.scale.setScalar(ease(k));
      l.rotation.set(0, Math.atan2(-(b.z - a.z), b.x - a.x), Math.atan2(b.y - a.y, b.x - a.x));
    });
    extra.forEach((m, i) => { m.position.y = m.userData.y + Math.sin(time * 0.7 + i * 3) * 0.25; m.rotation.y = time * 0.12 + i; });
  }
  return { root, update, redraw: () => cubes.forEach(c => c.redraw()) };
}

export function makeCloud() {
  const root = new THREE.Group(); root.position.copy(CLOUD);
  const puff = ownMat(0xfffaf0, { emissive: 0x333028 });
  const body = group(root);
  [[0, 0, 0, 1.3], [1.35, -0.28, 0.1, 0.98], [-1.35, -0.3, 0, 1.02], [0.65, 0.68, -0.2, 0.88], [-0.6, 0.55, -0.1, 0.8], [2.2, -0.6, 0, 0.6], [-2.22, -0.62, 0.1, 0.62], [0, -0.55, 0.45, 0.9]].forEach(([x, y, z, r]) => ball(body, r, puff, x, y, z, 24).castShadow = false);
  const coreM = ownMat(0xcfd2e0, { emissive: 0x000000, roughness: 0.4 });
  const core = group(root, 0, -0.12, 1.5); core.rotation.order = 'YXZ'; core.rotation.set(-0.6, 0.47, 0);
  ball(core, 0.58, coreM, 0, 0, 0, 28).castShadow = false;
  const chip = canvasPanel(core, 0.74, 0.74, 128, 128, (g) => { g.clearRect(0, 0, 128, 128); g.fillStyle = '#3c4268'; g.font = '800 70px "Baloo 2", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('AI', 64, 70); });
  chip.mesh.material.transparent = true; chip.mesh.material.depthWrite = false; chip.mesh.position.z = 0.6;
  const spin = [0, 1].map(i => { const t = torus(root, 0.92 + i * 0.24, 0.04, mat(i ? 0x8b6bc8 : 0x2f9bff, { emissive: i ? 0x30205a : 0x0a3a66 }), 0, -0.12, 1.5); t.castShadow = false; return t; });
  const arc = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0x42c77a })); arc.position.set(0, -0.12, 1.55); root.add(arc);
  const cols = [0xff5a47, 0x2f9bff, 0xffb800, 0x9b5de5];
  const dots = Array.from({ length: 36 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.15), new THREE.MeshBasicMaterial({ color: cols[i % 4] })); root.add(m); return m; });
  let lastArc = -1;
  function update(s, time) {
    root.position.y = CLOUD.y + Math.sin(time * 0.7) * 0.13;
    const on = s.on;
    coreM.color.setHex(on > 0.05 ? 0xbff4ff : 0xcfd2e0);
    coreM.emissive.setHex(0x1a7f99).multiplyScalar(on * (0.55 + 0.25 * Math.sin(time * 5)));
    chip.mesh.visible = true;
    spin.forEach((t, i) => { t.visible = on > 0.05; t.rotation.set(1.15 + Math.sin(time * (1.1 + i * 0.5)) * 0.5, time * (i ? -1.7 : 2.2) * (s.analyse ? 1 : 0.25), 0); t.scale.setScalar(on); });
    dots.forEach((d, i) => {
      d.visible = s.analyse > 0.01;
      if (!d.visible) return;
      // scattered data points are drawn inward and sorted into a ring as analysis progresses
      const p = clamp(s.progress), a = i / dots.length * Math.PI * 2 + time * (0.5 + (i % 3) * 0.2 * (1 - p));
      const wild = 1 - p, rad = 1.72 + wild * (0.5 + (i * 37 % 11) / 9);
      d.position.set(Math.cos(a) * rad, -0.12 + Math.sin(a) * rad * 0.82 + wild * Math.sin(time * 3 + i) * 0.35, 1.65);
      d.rotation.set(time * 2 + i, time + i, 0); d.scale.setScalar(s.analyse);
    });
    const q = Math.round(clamp(s.progress) * 60) / 60;
    arc.visible = s.analyse > 0.01 && q > 0;
    if (arc.visible && q !== lastArc) { arc.geometry.dispose(); arc.geometry = new THREE.TorusGeometry(1.42, 0.075, 8, 60, q * Math.PI * 2); arc.rotation.z = Math.PI / 2; lastArc = q; }
  }
  return { root, update, redraw: () => chip.redraw() };
}

export function makeCarFx() {
  const root = new THREE.Group();
  const tex = radialTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)');
  const steam = Array.from({ length: 16 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); root.add(s); return s; });
  const waves = [-0.55, 0, 0.55].map(() => {
    const geo = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 24 }, () => new THREE.Vector3()));
    const pts = Array.from({ length: 24 }, (_, i) => new THREE.Vector3(0, i / 23 * 1.5, 0));
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.065, 6), new THREE.MeshBasicMaterial({ color: 0xff8a4c, transparent: true, depthWrite: false })); root.add(m); m.userData.base = m.geometry.attributes.position.array.slice(); return m;
  });
  function update(heat, pos, time) {
    root.visible = heat > 0.01; if (!root.visible) return;
    root.position.copy(pos);
    steam.forEach((s, i) => {
      const k = (time * 0.42 + i / steam.length) % 1;
      s.position.set(Math.sin(i * 7.1 + time) * 0.3 * (0.4 + k) + k * 0.3, k * 3.0, Math.cos(i * 3.3) * 0.45);
      s.scale.setScalar(0.3 + k * 1.15);
      s.material.opacity = heat * Math.sin(k * Math.PI) * 0.8;
    });
    waves.forEach((w, j) => {
      const a = w.geometry.attributes.position, base = w.userData.base;
      for (let i = 0; i < a.count; i++) a.array[i * 3] = base[i * 3] + Math.sin(base[i * 3 + 1] * 7 - time * 6 + j * 2) * 0.13;
      a.needsUpdate = true;
      const k = (time * 0.55 + j * 0.33) % 1;
      w.position.set(-0.45 + j * 0.45, 0.1 + k * 0.7, (j - 1) * 0.45);
      w.material.opacity = Math.min(1, heat * Math.sin(k * Math.PI) * 1.2);
    });
  }
  return { root, update };
}
