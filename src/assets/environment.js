// The static miniature island: ground, road, planting and street furniture.
import * as THREE from 'three';
import { C, box, cyl, ball, capsule, group, mat, ownMat, contact, sign } from '../core/kit.js';
import { ROAD, TOW_HOME } from '../core/paths.js';

export const ISLAND = { x0: -19.5, x1: 19.5, z0: -11, z1: 10.2 };

function ribbon(curve, width, y, material, offset = 0) {
  const N = 220, pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, p = curve.getPointAt(u), t = curve.getTangentAt(u), nx = -t.z, nz = t.x;
    const x = Math.max(ISLAND.x0, Math.min(ISLAND.x1, p.x));
    pos.push(x + nx * (offset - width / 2), y, p.z + nz * (offset - width / 2), x + nx * (offset + width / 2), y, p.z + nz * (offset + width / 2));
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, material); m.receiveShadow = true; return m;
}

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function tree(parent, x, z, s = 1, color = C.leaf) {
  const g = group(parent, x, 0, z);
  contact(g, 3.6 * s, 3 * s, 0.2, 0.1, 0.06, 0.34);
  cyl(g, 0.2 * s, 0.32 * s, 1.5 * s, C.trunk, 0, 0.75 * s, 0, 10);
  const crown = group(g, 0, 2.15 * s, 0);
  const blobs = [[0, 0, 0, 1.12], [0.72, -0.18, 0.24, 0.68], [-0.68, -0.12, 0.1, 0.72], [0.1, 0.66, -0.1, 0.7], [-0.2, -0.28, 0.66, 0.6]];
  blobs.forEach(([a, b, c, r], i) => { const m = ball(crown, r * s, i === 3 ? C.leafL : color, a * s, b * s, c * s, 12); m.scale.y = 0.9; });
  return crown;
}
function shrub(parent, x, z, s = 1, color = C.leafL) {
  ball(parent, 0.42 * s, color, x, 0.28 * s, z, 10); ball(parent, 0.3 * s, C.leaf, x + 0.36 * s, 0.2 * s, z + 0.1, 10);
}
function flower(parent, x, z, c) { cyl(parent, 0.025, 0.025, 0.24, C.grassD, x, 0.14, z, 6); ball(parent, 0.095, c, x, 0.3, z, 8); }

export function makeEnvironment() {
  const root = new THREE.Group();
  const still = group(root);
  const w = ISLAND.x1 - ISLAND.x0, d = ISLAND.z1 - ISLAND.z0, cz = (ISLAND.z0 + ISLAND.z1) / 2;
  box(still, w, 1.2, d, C.soil, 0, -0.62, cz, 0.2);
  box(still, w - 0.3, 0.16, d - 0.3, C.grass, 0, -0.06, cz, 0.07);
  // chunky cream kerb blocks around the edge
  const blocks = (n, f) => { for (let i = 0; i < n; i++) f(i, i % 5 === 3 ? C.butter : i % 2 ? C.cream : C.creamD); };
  const nx = 22, sx = w / nx;
  for (const z of [ISLAND.z0, ISLAND.z1]) blocks(nx, (i, c) => { const gap = Math.abs(ROAD.getPointAt(i < nx / 2 ? 0 : 1).z - z) < 3; box(still, sx - 0.07, 0.72, 0.85, c, ISLAND.x0 + sx * (i + 0.5), -0.14, z, 0.2); });
  const nz = 12, sz = d / nz;
  for (const x of [ISLAND.x0, ISLAND.x1]) blocks(nz, (i, c) => {
    const z = ISLAND.z0 + sz * (i + 0.5), onRoad = Math.abs(z - ROAD.getPointAt(x < 0 ? 0 : 1).z) < 2.7;
    box(still, 0.85, onRoad ? 0.5 : 0.72, sz - 0.07, c, x, onRoad ? -0.3 : -0.14, z, 0.18);
  });
  // road
  still.add(ribbon(ROAD, 5.5, 0.045, mat(C.roadEdge, { side: THREE.DoubleSide })));
  still.add(ribbon(ROAD, 4.8, 0.07, mat(C.road, { side: THREE.DoubleSide })));
  for (let u = 0.035; u < 0.97; u += 0.047) {
    const p = ROAD.getPointAt(u), t = ROAD.getTangentAt(u);
    const m = box(still, 0.9, 0.03, 0.15, C.white, p.x, 0.085, p.z, 0.01); m.rotation.y = Math.atan2(-t.z, t.x); m.castShadow = false;
  }
  // forecourt, bay apron and paths
  box(still, 14.4, 0.09, 4.6, C.creamD, 9.2, 0.055, 0.4, 0.04);
  box(still, 7.6, 0.1, 5.4, 0xdcd6e6, 11.4, 0.065, -3.9, 0.04);
  for (let i = 0; i < 7; i++) box(still, 0.55, 0.115, 0.16, i % 2 ? C.navy : C.butter, 8.5 + i * 0.95, 0.07, -1.25, 0.02);
  box(still, 6.6, 0.09, 4.0, C.creamD, TOW_HOME.x + 0.2, 0.055, TOW_HOME.z, 0.04);
  for (const [x, z] of [[-7.6, -0.8], [-6.4, -2.2], [-5, -3.3], [-3.4, -4.1], [-1.7, -4.4], [0, -4.2]]) cyl(still, 0.55, 0.55, 0.1, C.cream, x, 0.06, z, 14);

  // towing depot kiosk
  const k = group(still, -16.6, 0, -4.6);
  contact(k, 5, 4);
  box(k, 3, 2.2, 2.4, C.peach, 0, 1.1, 0, 0.4);
  box(k, 3.4, 0.5, 2.8, C.coral, 0, 2.4, 0, 0.24);
  ball(k, 0.55, C.cream, 0, 2.7, 0).scale.y = 0.65;
  box(k, 1.1, 0.8, 0.1, C.glass, -0.5, 1.3, 1.21, 0.1); box(k, 0.7, 1.4, 0.1, C.cream, 0.85, 0.75, 1.21, 0.1);
  sign(k, 'TOWING CO.', 2.5, 0.46, '#fff0d2', '#d9534c', 0, 2.4, 1.43);

  // road sign and lamps
  const rs = group(still, -9.4, 0, 8.7);
  for (const x of [-0.8, 0.8]) cyl(rs, 0.07, 0.07, 1.2, C.metalD, x, 0.6, 0, 8);
  box(rs, 2.5, 0.8, 0.18, C.blue, 0, 1.35, 0, 0.12);
  sign(rs, 'SERVICE 1 km →', 2.3, 0.6, '#4d8fe8', '#fffaf0', 0, 1.35, 0.1);
  for (const [x, z] of [[-16.5, 2.9], [-0.9, 8.4], [17.4, 1.8], [8.6, 8.6]]) {
    contact(still, 1, 1, x, z);
    cyl(still, 0.09, 0.13, 2.7, C.plum, x, 1.35, z, 10); box(still, 0.75, 0.16, 0.3, C.plum, x + 0.22, 2.7, z, 0.07);
    ball(still, 0.19, mat(0xfff3b0, { emissive: 0x8a7420 }), x + 0.48, 2.54, z, 12);
  }
  // roadside bench, picnic table, cones, tyres, crates
  const bench = group(still, 3.4, 0, 8.5);
  contact(bench, 2.8, 1.4);
  box(bench, 2, 0.18, 0.7, C.orange, 0, 0.55, 0, 0.07); box(bench, 2, 0.6, 0.15, C.orange, 0, 0.98, 0.34, 0.07);
  for (const x of [-0.8, 0.8]) box(bench, 0.18, 0.5, 0.55, C.navy, x, 0.27, 0, 0.05);
  const tb = group(still, 12.8, 0, 8.4);
  contact(tb, 2.6, 2.6); cyl(tb, 0.1, 0.14, 0.9, C.metalD, 0, 0.45, 0); cyl(tb, 0.82, 0.82, 0.14, C.pink, 0, 0.95, 0);
  cyl(tb, 0.05, 0.05, 1.2, C.cream, 0, 1.6, 0); const um = cyl(tb, 0.06, 1.35, 0.55, C.butter, 0, 2.38, 0, 10); um.castShadow = true;
  for (const x of [-1.3, 1.3]) { cyl(tb, 0.32, 0.32, 0.2, C.blue, x, 0.55, 0.2); cyl(tb, 0.08, 0.08, 0.5, C.navy, x, 0.25, 0.2); }
  for (let i = 0; i < 3; i++) { const t = cyl(still, 0.48, 0.48, 0.24, C.tyre, 17.3, 0.2 + i * 0.25, -2.2, 18); cyl(still, 0.22, 0.22, 0.26, C.metalD, 17.3, 0.2 + i * 0.25, -2.2, 14); }
  for (const [x, z, s] of [[17.6, -4.2, 0.9], [16.6, -4.8, 0.65]]) { contact(still, 1.8, 1.8, x, z); box(still, s, s, s, C.peach, x, s / 2, z, 0.1); }

  // fences
  for (let x = -18.4; x < -9; x += 1.15) { box(still, 0.2, 0.75, 0.2, C.white, x, 0.4, -9.8, 0.07); box(still, 1.15, 0.12, 0.09, C.white, x + 0.55, 0.52, -9.8, 0.03); }

  const crowns = [
    tree(root, -17.2, 1.4, 1.1), tree(root, -10.6, -7.6, 1.35), tree(root, -6.4, -9, 0.9, C.leafL), tree(root, 17.5, -8.6, 1.3),
    tree(root, 1.2, -9.4, 1.05), tree(root, 9.6, 9.2, 0.65), tree(root, -13, -9.2, 0.75, C.leafL)
  ];
  for (const [x, z, s] of [[-18, 3.2, 1], [-12.4, 9, 0.8], [-3.6, 8.9, 0.9], [6.4, 9.1, 0.75], [2.2, 9.2, 0.7], [18.2, 0, 0.9], [-8.4, -4.6, 1.1], [-3.4, -7.4, 0.9], [-2.1, -1.2, 0.6], [0.8, -2.9, 0.85], [-18, -7, 1.2], [4.2, -9.6, 0.9], [-12.6, 2.4, 0.65], [18.1, -6.6, 0.8]]) shrub(still, x, z, s);
  const tones = [C.pink, C.butter, C.white, C.coral, C.plum];
  for (let i = 0; i < 90; i++) {
    const x = -18.5 + rnd() * 20, z = rnd() > 0.35 ? -9.8 + rnd() * 9 : 8 + rnd() * 1.7;
    if ((Math.abs(x - TOW_HOME.x) < 3.8 && Math.abs(z - TOW_HOME.z) < 2.5) || (z > -0.5 && z < 7.4)) continue;
    flower(still, x, z, tones[i % tones.length]);
  }
  for (let i = 0; i < 70; i++) {
    const x = -18.6 + rnd() * 37, z = rnd() > 0.4 ? -10 + rnd() * 6 : 8 + rnd() * 1.6;
    if (x > 1.5 && z < 2 && z > -8) continue;
    const m = ball(still, 0.14 + rnd() * 0.12, C.grassD, x, 0.02, z, 7); m.scale.y = 0.35;
  }
  // drifting petals-like clouds below the island edge
  function update(time) { crowns.forEach((c, i) => { c.rotation.z = Math.sin(time * 0.9 + i * 1.7) * 0.022; }); }
  return { root, still, update };
}
