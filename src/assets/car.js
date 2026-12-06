import * as THREE from 'three';
import { C, box, cyl, ball, torus, group, ownMat, mat, contact, radialTexture } from '../core/kit.js';
import { makeHead } from './characters.js';

export const SENSORS = {
  temp:    { name: 'Engine temperature', short: 'Engine temp', color: 0xff5a47, pos: [1.12, 1.2, 0.12], info: 'Measures how hot the engine coolant and block are running.' },
  coolant: { name: 'Coolant level', short: 'Coolant', color: 0x2f9bff, pos: [1.66, 1.18, -0.52], info: 'Detects when the coolant reservoir drops below a safe level.' },
  battery: { name: 'Battery voltage', short: 'Battery', color: 0xffb800, pos: [1.52, 1.14, 0.62], info: 'Tracks the electrical supply that powers the vehicle systems.' },
  tyre:    { name: 'Tyre pressure', short: 'Tyre pressure', color: 0x9b5de5, pos: [1.35, 0.48, 1.27], info: 'A sensor in the wheel reports the air pressure inside the tyre.' }
};
export const TCU_POS = [-1.18, 1.66, 0.28];
export const ANTENNA_POS = [-0.95, 2.62, 0];

export function makeCar() {
  const root = new THREE.Group();
  const body = group(root);              // bobbing sprung mass
  const shadow = contact(root, 5.6, 3.6, 0, 0, 0.14, 0.4);
  const paint = ownMat(C.coral), paintD = ownMat(C.coralD), roofM = ownMat(C.cream);
  const glassM = ownMat(C.glass, { transparent: true, opacity: 0.42, roughness: 0.2, depthWrite: false });
  const shell = [paint, paintD, roofM];

  // tub: rear body and open engine bay
  box(body, 2.75, 0.8, 2.16, paint, -0.72, 0.8, 0, 0.28);
  box(body, 1.55, 0.26, 2.0, C.metalD, 1.33, 0.53, 0, 0.08);
  for (const s of [-1, 1]) box(body, 1.6, 0.58, 0.2, paint, 1.33, 0.86, s * 0.98, 0.09);
  box(body, 0.26, 0.66, 2.16, paint, 2.04, 0.79, 0, 0.12);
  box(body, 0.18, 0.22, 1.9, C.cream, 2.17, 0.55, 0, 0.08);
  box(body, 0.18, 0.22, 1.9, C.cream, -2.12, 0.55, 0, 0.08);
  for (const s of [-1, 1]) {
    ball(body, 0.17, mat(0xfff2a8, { emissive: 0x806a20 }), 2.15, 0.9, s * 0.72).scale.x = 0.5;
    box(body, 0.08, 0.2, 0.34, C.red, -2.12, 0.92, s * 0.74, 0.03);
  }
  box(body, 0.06, 0.2, 0.8, C.navy, 2.18, 0.84, 0, 0.02);
  // door line, handle, mirrors
  box(body, 0.05, 0.62, 0.03, C.coralD, -0.5, 0.86, 1.085, 0.01);
  box(body, 0.26, 0.07, 0.06, C.cream, -0.2, 1.0, 1.1, 0.03);
  for (const s of [-1, 1]) box(body, 0.16, 0.22, 0.28, paintD, 0.5, 1.32, s * 1.17, 0.07);

  // engine bay contents
  box(body, 0.78, 0.38, 0.86, C.metal, 1.12, 0.86, 0.04, 0.1);
  for (let i = 0; i < 3; i++) box(body, 0.12, 0.1, 0.7, C.metalD, 0.9 + i * 0.22, 1.07, 0.04, 0.04);
  box(body, 0.12, 0.42, 1.35, C.navy, 1.82, 0.86, 0, 0.04);
  const tank = ownMat(0xe8f6ff, { transparent: true, opacity: 0.6 });
  cyl(body, 0.19, 0.19, 0.4, tank, 1.66, 0.9, -0.52);
  const coolantFill = cyl(body, 0.16, 0.16, 0.34, mat(0x3fb6ff), 1.66, 0.88, -0.52);
  cyl(body, 0.09, 0.09, 0.07, C.navy, 1.66, 1.13, -0.52);
  box(body, 0.4, 0.34, 0.38, C.navy, 1.52, 0.84, 0.62, 0.05);
  for (const s of [-0.1, 0.1]) cyl(body, 0.045, 0.045, 0.1, C.butter, 1.52 + s, 1.04, 0.62, 10);

  // bonnet, hinged at the windscreen
  const hinge = group(body, 0.58, 1.2, 0);
  const bonnetM = ownMat(C.coral); shell.push(bonnetM);
  box(hinge, 1.56, 0.13, 2.12, bonnetM, 0.78, 0.02, 0, 0.065);
  box(hinge, 1.2, 0.05, 0.16, roofM, 0.8, 0.1, 0, 0.02);

  // cabin
  const cabin = group(body);
  box(cabin, 1.95, 0.17, 1.98, roofM, -0.66, 2.2, 0, 0.085);
  for (const s of [-1, 1]) {
    const a = box(cabin, 0.13, 1.02, 0.13, paint, 0.4, 1.66, s * 0.9, 0.05); a.rotation.z = 0.42;
    box(cabin, 0.13, 0.92, 0.13, paint, -0.55, 1.67, s * 0.92, 0.05);
    const c = box(cabin, 0.22, 0.98, 0.13, paint, -1.62, 1.66, s * 0.9, 0.05); c.rotation.z = -0.18;
    box(cabin, 0.9, 0.72, 0.03, glassM, -0.07, 1.65, s * 0.91, 0.01).castShadow = false;
    box(cabin, 0.98, 0.72, 0.03, glassM, -1.08, 1.65, s * 0.91, 0.01).castShadow = false;
  }
  const ws = box(cabin, 0.04, 1.0, 1.75, glassM, 0.4, 1.66, 0, 0.01); ws.rotation.z = 0.42; ws.castShadow = false;
  const rw = box(cabin, 0.04, 0.95, 1.75, glassM, -1.63, 1.66, 0, 0.01); rw.rotation.z = -0.18; rw.castShadow = false;
  box(cabin, 0.3, 0.14, 1.7, C.navy, 0.42, 1.24, 0, 0.05);
  const dashLamp = ball(cabin, 0.07, ownMat(0x555566), 0.36, 1.34, 0.45, 10);
  box(cabin, 0.2, 0.62, 0.62, C.plum, -0.75, 1.45, 0.38, 0.1);
  box(cabin, 0.2, 0.62, 0.62, C.plum, -0.75, 1.45, -0.42, 0.1);
  const seated = group(cabin, -0.38, 1.62, 0.38);
  makeHead(seated, C.hair).scale.setScalar(0.74);
  box(seated, 0.34, 0.36, 0.46, C.butter, -0.04, -0.34, 0, 0.14);
  // shark-fin antenna
  const fin = box(body, 0.34, 0.22, 0.09, paintD, ANTENNA_POS[0], 2.36, 0, 0.04); fin.rotation.z = 0.35;
  ball(body, 0.07, C.butter, ANTENNA_POS[0] - 0.08, 2.52, 0, 10);

  // telematics control unit
  const tcu = group(body, ...TCU_POS);
  const tcuM = ownMat(0x35d0c0, { emissive: 0x000000 });
  box(tcu, 0.52, 0.26, 0.42, tcuM, 0, 0, 0, 0.07);
  box(tcu, 0.3, 0.04, 0.24, C.navy, 0, 0.15, 0, 0.015);
  const tcuLed = ball(tcu, 0.05, ownMat(0x666677), 0.18, 0.15, 0.14, 8);

  // wheels
  const wheels = [];
  for (const x of [1.35, -1.38]) for (const s of [-1, 1]) {
    box(body, 1.18, 0.2, 0.2, paintD, x, 1.02, s * 1.05, 0.09);
    const w = group(root, x, 0.48, s * 1.04);
    const tyre = cyl(w, 0.47, 0.47, 0.34, C.tyre, 0, 0, 0, 28); tyre.rotation.x = Math.PI / 2;
    torus(w, 0.38, 0.075, C.tyre, 0, 0, s * 0.15);
    const hub = cyl(w, 0.24, 0.24, 0.38, C.cream, 0, 0, 0, 20); hub.rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) { const sp = box(w, 0.4, 0.06, 0.03, C.metal, 0, 0, s * 0.2, 0.012); sp.rotation.z = i * Math.PI / 3; }
    wheels.push(w);
  }

  // sensor indicators, drawn above the body so they stay legible
  const haloTex = radialTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)');
  const sensors = {}, hit = [];
  for (const [id, d] of Object.entries(SENSORS)) {
    const g = group(id === 'tyre' ? root : body, ...d.pos);
    const m = new THREE.MeshBasicMaterial({ color: d.color, transparent: true, depthTest: false });
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), m); dot.renderOrder = 12;
    const rimM = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide, transparent: true, depthTest: false });
    const rim = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 12), rimM); rim.renderOrder = 11;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.19, 0.25, 32), new THREE.MeshBasicMaterial({ color: d.color, transparent: true, depthTest: false, side: THREE.DoubleSide }));
    ring.renderOrder = 10;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: d.color, transparent: true, depthTest: false })); halo.renderOrder = 9;
    const target = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
    target.userData.sensor = id; hit.push(target);
    g.add(halo, rim, dot, ring, target);
    sensors[id] = { g, dot, rim, ring, halo, m, base: new THREE.Color(d.color) };
  }
  const red = new THREE.Color(C.red);

  function update(s, time, camera) {
    hinge.rotation.z = s.bonnet * 0.98;
    for (const w of wheels) w.rotation.z = -s.roll / 0.47;
    body.position.y = s.driving ? Math.sin(time * 9) * 0.018 : 0;
    body.position.x = s.shake ? Math.sin(time * 46) * 0.018 * s.shake : 0;
    seated.visible = s.driverInside;
    shadow.visible = s.y < 0.3;
    // x-ray: fade the shell so the engine bay and control unit can be seen
    const x = s.xray;
    for (const m of shell) {
      const o = 1 - x * (m === bonnetM ? 0.74 : m === roofM ? 0.55 : 0.5);
      if (m.transparent !== x > 0.01) { m.transparent = x > 0.01; m.needsUpdate = true; }
      m.opacity = o; m.depthWrite = o > 0.9;
    }
    const blink = 0.5 + 0.5 * Math.sin(time * 8);
    dashLamp.material.color.setHex(s.warning ? C.red : 0x555566);
    dashLamp.material.emissive.setHex(s.warning && blink > 0.5 ? 0xaa1111 : 0);
    tcuM.emissive.setHex(0x0d8a7c).multiplyScalar(s.tcu * (0.5 + 0.5 * blink));
    tcu.scale.setScalar(1 + s.tcu * 0.12 * blink);
    tcuLed.material.color.setHex(s.tcu ? 0x8dff9a : 0x666677);
    coolantFill.scale.y = s.coolant; coolantFill.position.y = 0.71 + 0.17 * s.coolant;
    Object.entries(sensors).forEach(([id, n], i) => {
      const vis = s.sensors[id] || 0, hot = s.hot[id] || 0, sel = s.selected === id;
      const a = Math.max(vis, hot, sel ? 1 : 0);
      n.g.visible = a > 0.01;
      n.m.color.copy(n.base).lerp(red, hot);
      n.ring.material.color.copy(n.m.color); n.halo.material.color.copy(n.m.color);
      const k = (time * (hot ? 1.8 : 0.8) + i * 0.27) % 1;
      const pulsing = hot > 0.3 || sel || s.pulse;
      n.ring.quaternion.copy(camera.quaternion);
      n.ring.quaternion.premultiply(n.g.getWorldQuaternion(new THREE.Quaternion()).invert());
      n.ring.scale.setScalar(pulsing ? 0.9 + k * (hot ? 2.4 : 1.5) : 1);
      n.ring.material.opacity = a * (pulsing ? 1 - k : 0.8);
      n.dot.scale.setScalar(a * (1 + hot * 0.25 * blink + (sel ? 0.3 : 0)));
      n.rim.scale.copy(n.dot.scale); n.m.opacity = a; n.rim.material.opacity = a;
      n.halo.scale.setScalar(0.55 + hot * 0.7 + (sel ? 0.4 : 0));
      n.halo.material.opacity = a * (0.4 + hot * 0.45);
    });
  }
  return { root, update, sensors, hit };
}
