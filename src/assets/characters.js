import * as THREE from 'three';
import { C, box, cyl, ball, capsule, group, mat, contact } from '../core/kit.js';

export function makeHead(parent, hair) {
  const h = group(parent);
  ball(h, 0.36, C.skin, 0, 0, 0, 24);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.385, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), mat(hair));
  cap.rotation.x = -0.38; cap.position.y = 0.025; cap.castShadow = true; h.add(cap);
  ball(h, 0.2, hair, 0, 0.04, -0.22);
  for (const s of [-1, 1]) {
    ball(h, 0.045, C.hair, s * 0.13, -0.02, 0.335, 10).scale.y = 1.35;
    ball(h, 0.055, C.pink, s * 0.22, -0.12, 0.28, 10).scale.set(1, 0.6, 0.4);
    ball(h, 0.075, C.skin, s * 0.355, -0.02, 0, 10);
  }
  return h;
}

/** Chunky miniature person facing +z. */
export function makePerson({ shirt, trousers, hair, hat, bib, tool }) {
  const root = new THREE.Group();
  contact(root, 1.3, 1.3, 0, 0, 0.15, 0.4);
  const rig = group(root);
  const legs = [-1, 1].map(s => { const p = group(rig, s * 0.17, 0.62, 0); capsule(p, 0.125, 0.34, trousers, 0, -0.27, 0); box(p, 0.26, 0.17, 0.38, C.navy, 0, -0.52, 0.06, 0.07); return p; });
  const torso = group(rig, 0, 0.62, 0);
  capsule(torso, 0.31, 0.3, shirt, 0, 0.34, 0).scale.z = 0.82;
  if (bib) { box(torso, 0.42, 0.4, 0.14, trousers, 0, 0.26, 0.21, 0.06); for (const s of [-1, 1]) box(torso, 0.08, 0.3, 0.08, trousers, s * 0.16, 0.55, 0.22, 0.03); }
  const arms = [-1, 1].map(s => { const p = group(torso, s * 0.37, 0.52, 0); capsule(p, 0.095, 0.32, shirt, s * 0.03, -0.21, 0); ball(p, 0.1, C.skin, s * 0.04, -0.46, 0, 10); return p; });
  const head = group(torso, 0, 1.01, 0);
  makeHead(head, hair);
  if (hat) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.41, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), mat(hat)); d.position.y = 0.06; d.castShadow = true; head.add(d);
    box(head, 0.4, 0.07, 0.3, hat, 0, 0.19, 0.38, 0.03);
  }
  const phone = group(arms[1], 0.04, -0.5, 0.08);
  box(phone, 0.2, 0.34, 0.06, C.navy, 0, 0, 0, 0.025);
  box(phone, 0.15, 0.26, 0.012, mat(0x9ff0ff, { emissive: 0x2a8aa0 }), 0, 0, 0.034, 0.005);
  let kit = null;
  if (tool) { kit = group(arms[0], -0.05, -0.62, 0); box(kit, 0.2, 0.26, 0.52, C.coral, 0, 0, 0, 0.06); box(kit, 0.06, 0.1, 0.26, C.metalD, 0, 0.17, 0, 0.02); }
  const wrench = group(arms[1], 0.04, -0.58, 0.08);
  box(wrench, 0.07, 0.36, 0.05, C.metal, 0, 0, 0, 0.02); box(wrench, 0.19, 0.1, 0.06, C.metal, 0, -0.18, 0, 0.03);
  rig.scale.setScalar(1.08);

  function update(s, time) {
    root.visible = s.visible;
    if (!s.visible) return;
    root.position.set(s.x, 0, s.z); root.rotation.y = s.h;
    const step = s.moving ? Math.sin(s.dist * 5.2) : 0;
    legs[0].rotation.x = step * 0.65; legs[1].rotation.x = -step * 0.65;
    arms[0].rotation.set(-step * 0.55, 0, -0.08); arms[1].rotation.set(step * 0.55, 0, 0.08);
    rig.position.y = s.moving ? Math.abs(Math.cos(s.dist * 5.2)) * 0.07 : Math.sin(time * 2.1 + root.position.x) * 0.014;
    torso.rotation.x = 0; head.rotation.set(0, 0, 0);
    phone.visible = s.act === 'phone' || s.act === 'look';
    wrench.visible = s.act === 'work';
    if (kit) kit.visible = s.act !== 'work';
    if (s.act === 'phone') { arms[1].rotation.set(-2.35, 0, -0.35); head.rotation.z = -0.1; }
    if (s.act === 'look') { arms[1].rotation.set(-1.15, 0, -0.25); head.rotation.x = 0.32; }
    if (s.act === 'react') { arms[0].rotation.set(-2.5, 0, -0.55); arms[1].rotation.set(-2.5, 0, 0.55); head.rotation.y = Math.sin(time * 5) * 0.16; }
    if (s.act === 'inspect') { torso.rotation.x = 0.36; arms[1].rotation.set(-1.25 + Math.sin(time * 3) * 0.18, 0, 0); head.rotation.y = Math.sin(time * 1.7) * 0.28; }
    if (s.act === 'work') { torso.rotation.x = 0.28; arms[1].rotation.set(-1.35 + Math.sin(time * 10) * 0.36, 0, 0); arms[0].rotation.set(-0.9, 0, 0); }
    if (s.act === 'type') { arms[0].rotation.x = -1.0 + Math.sin(time * 9) * 0.1; arms[1].rotation.x = -1.0 - Math.sin(time * 9) * 0.1; head.rotation.x = -0.08; }
    if (s.act === 'wave') { arms[1].rotation.set(0, 0, 2.5 + Math.sin(time * 8) * 0.28); }
    if (s.act === 'shrug') { arms[0].rotation.set(-0.5, 0, -0.9); arms[1].rotation.set(-0.5, 0, 0.9); head.rotation.z = 0.16; }
  }
  return { root, update };
}
