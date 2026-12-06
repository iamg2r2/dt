import * as THREE from 'three';
import { C, box, cyl, torus, group, ownMat, contact, sign } from '../core/kit.js';

export const BED = { x: -0.95, y: 1.17 };   // where a loaded car sits, in truck space

export function makeTowTruck() {
  const root = new THREE.Group();
  const shadow = contact(root, 7.4, 3.6, -0.1, 0, 0.14, 0.4);
  const body = group(root);
  box(body, 6.1, 0.34, 1.7, C.navy, -0.15, 0.72, 0, 0.1);
  box(body, 1.65, 1.55, 2.2, C.butter, 2.18, 1.66, 0, 0.36);
  box(body, 0.5, 0.72, 2.2, C.butter, 3.02, 1.2, 0, 0.2);
  const glass = ownMat(C.glass, { roughness: 0.25 });
  box(body, 0.08, 0.62, 1.7, glass, 3.0, 1.96, 0, 0.03);
  for (const s of [-1, 1]) { box(body, 0.9, 0.58, 0.06, glass, 2.22, 1.98, s * 1.1, 0.03); box(body, 1.5, 0.14, 0.04, C.coral, 2.18, 1.34, s * 1.11, 0.02); box(body, 0.1, 0.18, 0.34, ownMat(0xfff2a8, { emissive: 0x806a20 }), 3.28, 1.18, s * 0.72, 0.03); }
  const bed = group(body, 1.25, 0.98, 0);
  box(bed, 4.5, 0.18, 2.45, C.metal, -2.3, 0, 0, 0.07);
  for (const s of [-1, 1]) box(bed, 4.5, 0.18, 0.12, C.orange, -2.3, 0.14, s * 1.2, 0.05);
  box(bed, 0.16, 0.95, 2.3, C.orange, -0.05, 0.5, 0, 0.06);
  const lamp = ownMat(C.orange, { emissive: 0x000000 });
  const beacon = box(body, 0.34, 0.2, 1.1, lamp, 2.1, 2.56, 0, 0.09);
  for (const s of [-1, 1]) { const p = sign(body, 'TOW', 0.95, 0.36, '#fff0d2', '#d9534c', 2.2, 1.0, s * 1.13); if (s < 0) p.mesh.rotation.y = Math.PI; }
  const wheels = [];
  for (const x of [2.35, -1.35, -2.55]) for (const s of [-1, 1]) {
    const w = group(root, x, 0.52, s * 1.08);
    cyl(w, 0.5, 0.5, 0.36, C.tyre).rotation.x = Math.PI / 2;
    torus(w, 0.4, 0.08, C.tyre, 0, 0, s * 0.16);
    cyl(w, 0.22, 0.22, 0.42, C.cream).rotation.x = Math.PI / 2;
    box(w, 0.34, 0.07, 0.03, C.metalD, 0, 0, s * 0.22, 0.012);
    wheels.push(w);
  }
  function update(s, time) {
    root.visible = s.visible;
    root.position.set(s.x, 0, s.z); root.rotation.y = s.h;
    root.scale.setScalar(s.scale);
    bed.rotation.z = s.tilt * 0.22;
    for (const w of wheels) w.rotation.z = -s.roll / 0.5;
    body.position.y = s.driving ? Math.sin(time * 11) * 0.02 : 0;
    const on = s.beacon && Math.sin(time * 9) > 0;
    lamp.emissive.setHex(on ? 0xcc5500 : 0); beacon.scale.y = on ? 1.15 : 1;
  }
  return { root, update, shadow };
}
