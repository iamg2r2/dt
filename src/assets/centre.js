// Service centre: reception pod with diagnostic wall screen, open workshop bay, rooftop receiver.
import * as THREE from 'three';
import { C, box, cyl, ball, torus, group, mat, ownMat, contact, sign, canvasPanel, clamp } from '../core/kit.js';

export const ANCHOR = {
  antenna: new THREE.Vector3(4.6, 9.6, -5.25),
  screen: new THREE.Vector3(4.6, 2.5, -2.85),
  screenTop: new THREE.Vector3(4.6, 3.8, -2.85),
  bay: new THREE.Vector3(11.4, 4.6, -3.4),
  parts: new THREE.Vector3(14.6, 1.9, -6.0),
  warranty: new THREE.Vector3(8.7, 1.8, -5.9),
  pay: new THREE.Vector3(1.5, 1.4, -1.9)
};

function drawScreen(g, W, H, s) {
  const f = (w, px) => { g.font = `${w} ${px}px "Nunito", sans-serif`; };
  g.fillStyle = '#26305a'; g.fillRect(0, 0, W, H);
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  if (!s || s.mode === 'idle') {
    g.fillStyle = '#7d8ac0'; f(800, 40); g.textAlign = 'center';
    g.fillText('Service desk', W / 2, H / 2 - 18); f(700, 28); g.fillText('No vehicle information', W / 2, H / 2 + 30); return;
  }
  if (s.mode === 'call') {
    g.fillStyle = '#ffd968'; f(800, 38); g.fillText('Phone call note', 30, 62);
    g.fillStyle = '#e8ecff'; f(700, 30);
    g.fillText('“My car has stopped.”', 30, 122); g.fillText('Location: described by voice', 30, 172);
    g.fillStyle = '#7d8ac0'; g.fillText('Fault: unknown', 30, 232); g.fillText('Readings: none', 30, 278); g.fillText('Parts needed: unknown', 30, 324);
    return;
  }
  if (s.mode === 'found') {
    g.fillStyle = '#ffd968'; f(800, 38); g.fillText('Mechanic’s findings', 30, 62);
    g.fillStyle = '#e8ecff'; f(700, 30); g.fillText('Typed in after inspection', 30, 112);
    g.fillText('Engine overheating', 30, 190); g.fillText('Coolant low', 30, 238);
    g.fillStyle = '#ff9a8c'; g.fillText('Parts: still to be checked', 30, 310); return;
  }
  if (s.mode === 'done') {
    g.fillStyle = '#42c77a'; g.beginPath(); g.arc(W / 2, 135, 74, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 18; g.lineCap = 'round'; g.beginPath(); g.moveTo(W / 2 - 36, 138); g.lineTo(W / 2 - 8, 166); g.lineTo(W / 2 + 40, 108); g.stroke();
    g.fillStyle = '#fff'; f(800, 40); g.textAlign = 'center'; g.fillText('Repair complete', W / 2, 280); f(700, 27); g.fillStyle = '#b9c4ff'; g.fillText(s.note || 'Service history updated', W / 2, 330); return;
  }
  if (s.mode === 'ready') {
    g.fillStyle = '#ffb800'; g.fillRect(0, 0, W, 66);
    g.fillStyle = '#26305a'; f(800, 34); g.fillText('EARLY WARNING', 24, 45);
    f(700, 24); g.textAlign = 'right'; g.fillText('the car has not failed', W - 20, 43); g.textAlign = 'left';
    g.fillStyle = '#b9c4ff'; f(700, 24); g.fillText('Cooling risk rising. Preparing in advance:', 24, 102);
    ['Genuine part reserved', 'Warranty pre-checked', 'Workshop bay held', 'Mechanic assigned', 'Tow truck on standby'].forEach((x, i) => {
      const y = 152 + i * 52, on = i < (s.ticks || 0);
      g.fillStyle = on ? '#42c77a' : '#46518a'; g.beginPath(); g.arc(44, y - 8, 17, 0, 7); g.fill();
      if (on) { g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(36, y - 8); g.lineTo(42, y - 2); g.lineTo(53, y - 16); g.stroke(); }
      g.fillStyle = on ? '#fff' : '#7d8ac0'; f(800, 28); g.fillText(x, 76, y);
    });
    return;
  }
  // live alert
  g.fillStyle = '#ff5a47'; g.fillRect(0, 0, W, 66);
  g.fillStyle = '#fff'; f(800, 34); g.fillText('VEHICLE ALERT', 24, 45);
  f(700, 24); g.textAlign = 'right'; g.fillText('car not yet here', W - 20, 43); g.textAlign = 'left';
  // temperature trend
  g.fillStyle = '#b9c4ff'; f(700, 22); g.fillText('Engine temperature (illustrative)', 24, 102);
  g.strokeStyle = '#46518a'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(24, 120 + i * 40); g.lineTo(370, 120 + i * 40); g.stroke(); }
  const pts = [90, 91, 90, 92, 93, 95, 98, 103, 109, 114, 118];
  const n = clamp(s.chart) * (pts.length - 1);
  g.strokeStyle = '#ff7b63'; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath();
  let px = 24, py = 240 - (pts[0] - 85) * 3.4; g.moveTo(px, py);
  for (let i = 1; i <= Math.ceil(n); i++) { const k = Math.min(1, n - i + 1), v = pts[i - 1] + (pts[i] - pts[i - 1]) * k; px = 24 + (i - 1 + k) * 34; py = 240 - (v - 85) * 3.4; g.lineTo(px, py); }
  g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(px, py, 8, 0, 7); g.fill();
  f(800, 30); g.fillText(Math.round(85 + (240 - py) / 3.4) + '°C', Math.min(px - 20, 300), py - 14);
  // map
  g.fillStyle = '#a6d65a'; g.fillRect(396, 88, 220, 168);
  g.strokeStyle = '#7f7f9c'; g.lineWidth = 20; g.beginPath(); g.moveTo(396, 215); g.bezierCurveTo(470, 140, 520, 235, 616, 150); g.stroke();
  g.fillStyle = '#ffd968'; g.fillRect(568, 98, 34, 28);
  if (s.map > 0) { g.fillStyle = '#ff5a47'; const y = 182 - (1 - clamp(s.map)) * 50; g.beginPath(); g.arc(456, y - 28, 17, 0, 7); g.fill(); g.beginPath(); g.moveTo(442, y - 20); g.lineTo(456, y + 6); g.lineTo(470, y - 20); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(456, y - 29, 6, 0, 7); g.fill(); }
  const rows = [['Probable fault', 'Engine overheating'], ['Coolant', 'Low'], [s.row3 || 'Bay and part', s.row3v || 'Already held']];
  rows.forEach(([a, b], i) => { if (s.rows <= i) return; const y = 295 + i * 40; g.fillStyle = '#b9c4ff'; f(700, 24); g.fillText(a, 24, y); g.fillStyle = '#fff'; f(800, 27); g.fillText(b, 260, y); });
}

export function makeCentre() {
  const root = new THREE.Group();
  contact(root, 11, 8, 4.6, -5, 0.07, 0.4); contact(root, 10, 7, 11.5, -4.8, 0.13, 0.28);

  // reception pod: a rounded cream capsule with a deep orange portal
  const pod = group(root, 4.6, 0, -5.4);
  box(pod, 6.6, 0.5, 4.4, C.creamD, 0, 0.25, 0.1, 0.2);
  box(pod, 5.9, 4.2, 0.4, C.peach, 0, 2.5, -1.7, 0.18);          // back wall
  for (const s of [-1, 1]) {
    box(pod, 0.85, 3.7, 3.7, C.cream, s * 2.78, 2.25, -0.05, 0.4);
    const win = box(pod, 0.2, 1.4, 1.2, C.orange, s * 3.24, 2.4, 0.1, 0.1); box(pod, 0.1, 1.05, 0.85, C.glass, s * 3.34, 2.4, 0.1, 0.1);
  }
  // plump upper capsule with a ringed porthole and side window pods
  const dome = ball(pod, 2.25, C.cream, 0, 5.45, -0.25, 48); dome.scale.set(1.36, 1.04, 0.86);
  const seam = torus(pod, 2.27, 0.045, C.creamD, 0, 5.45, -0.25); seam.rotation.y = Math.PI / 2; seam.scale.set(0.86, 1.04, 1);
  const port = group(pod, 0.15, 6.0, 1.62); port.rotation.x = -0.12;
  cyl(port, 0.98, 0.98, 0.16, C.navy, 0, 0, 0, 40).rotation.x = Math.PI / 2;
  torus(port, 1.02, 0.25, C.orange, 0, 0, 0.14); torus(port, 0.79, 0.07, C.butter, 0, 0, 0.16);
  for (const y of [0.18, -0.3]) box(port, 1.25, 0.07, 0.2, C.plum, 0, y, 0.15, 0.03);
  [[-0.38, 0.38, C.aqua], [0.05, 0.36, C.pink], [0.4, 0.4, C.butter], [-0.28, -0.12, C.coral]].forEach(([x, y, c]) => box(port, 0.26, 0.3, 0.16, c, x, y, 0.17, 0.05));
  box(port, 0.42, 0.28, 0.08, mat(0xbff4ff, { emissive: 0x2a7f99 }), 0.22, -0.09, 0.19, 0.03);
  for (const s of [-1, 1]) {
    const w = group(pod, s * 2.85, 5.35, 0.15);
    box(w, 0.8, 1.55, 1.35, C.orange, 0, 0, 0, 0.3); box(w, 0.12, 1.0, 0.8, C.glass, s * 0.42, 0, 0, 0.06); box(w, 0.4, 0.8, 0.1, C.glass, 0, 0, 0.69, 0.05);
  }
  box(pod, 6.5, 0.42, 4.3, C.orange, 0, 4.05, 0, 0.2);
  // portal frame
  for (const s of [-1, 1]) box(pod, 0.52, 3.5, 0.55, C.orange, s * 2.52, 2.1, 1.9, 0.24);
  box(pod, 5.5, 0.55, 0.6, C.orange, 0, 3.85, 1.9, 0.26);
  box(pod, 4.7, 0.62, 0.22, C.orange, 0, 4.58, 2.05, 0.1);
  sign(pod, 'CITY CARE SERVICE', 4.4, 0.48, '#ff9a3d', '#fffaf0', 0, 4.58, 2.17);
  // big diagnostic wall screen
  for (const s of [-1.5, 1.5]) cyl(pod, 0.09, 0.11, 1.2, C.metalD, s, 1.0, 2.42, 10);
  box(pod, 4.05, 2.58, 0.18, C.navy, 0, 2.5, 2.46, 0.09);
  const screen = canvasPanel(pod, 3.82, 2.37, 640, 398, drawScreen);
  screen.mesh.position.set(0, 2.5, 2.57);
  box(pod, 2.3, 0.16, 0.72, C.orange, -0.2, 0.9, 3.2, 0.07);
  box(pod, 2.0, 0.55, 0.5, C.cream, -0.2, 0.56, 3.15, 0.1);
  box(pod, 0.7, 0.07, 0.34, C.navy, 0.1, 1.02, 3.28, 0.03);
  // desk, workstation, plants, shelves
  box(pod, 3.0, 0.2, 0.9, C.orange, -0.2, 1.25, 0.55, 0.08);
  box(pod, 2.7, 0.75, 0.7, C.cream, -0.2, 0.84, 0.55, 0.12);
  box(pod, 0.7, 0.07, 0.4, C.navy, -0.5, 1.39, 0.55, 0.03);
  box(pod, 0.62, 0.46, 0.08, C.navy, -1.25, 1.66, 0.45, 0.03).rotation.y = 0.45;
  cyl(pod, 0.13, 0.1, 0.26, C.coral, 0.9, 1.48, 0.55, 10); ball(pod, 0.2, C.leaf, 0.9, 1.76, 0.55, 10);
  for (const s of [-1, 1]) { box(pod, 0.75, 0.12, 0.55, C.plum, s * 2.0, 2.9, -1.3, 0.04); box(pod, 0.24, 0.34, 0.24, s > 0 ? C.butter : C.aqua, s * 2.1, 3.12, -1.3, 0.06); }
  // roof receiver mast
  cyl(pod, 0.95, 1.15, 0.3, C.butter, 0, 7.8, -0.2);
  cyl(pod, 0.5, 0.65, 0.22, C.white, 0, 8.02, -0.2);
  cyl(pod, 0.14, 0.2, 0.9, C.coral, 0, 8.5, -0.2);
  const lampM = ownMat(C.cream, { emissive: 0x000000 });
  const head = group(pod, 0, 9.15, 0);
  cyl(head, 0.52, 0.52, 0.7, C.cream).rotation.x = Math.PI / 2;
  torus(head, 0.47, 0.13, C.orange, 0, 0, 0.36);
  const lens = ball(head, 0.3, lampM, 0, 0, 0.34);
  ball(head, 0.13, C.coral, 0, 0.62, 0);
  const rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.055, 8, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false })); m.position.set(4.6, 9.15, -5.0); root.add(m); return m; });

  // workshop bay
  const bay = group(root, 11.5, 0, -5.6);
  box(bay, 7.3, 4.0, 0.45, C.butter, 0, 2.0, -1.45, 0.18);
  for (const x of [-3.6, 3.6]) for (const z of [-1.3, 3.7]) { box(bay, 0.42, 4.1, 0.42, C.coral, x, 2.05, z, 0.18); box(bay, 0.62, 0.3, 0.62, C.cream, x, 0.18, z, 0.1); }
  box(bay, 7.9, 0.5, 1.7, C.coral, 0, 4.32, -0.9, 0.24);
  box(bay, 7.5, 0.28, 0.9, C.cream, 0, 4.72, -1.0, 0.13);
  for (const x of [-3.6, 3.6]) box(bay, 0.3, 0.3, 4.6, C.coral, x, 4.18, 1.4, 0.13);
  box(bay, 7.5, 0.36, 0.3, C.coral, 0, 4.2, 3.7, 0.14);
  sign(bay, 'WORKSHOP BAY 1', 3.7, 0.42, '#fff0d2', '#d9534c', 0, 4.34, -0.03);
  const lights = [-2.2, 0, 2.2].map(x => { const m = ownMat(0xded8cc, { emissive: 0x000000 }); box(bay, 1.2, 0.16, 0.3, m, x, 4.0, 3.7, 0.07); return m; });
  // lift rails
  for (const z of [1.4, 3.5]) box(bay, 4.2, 0.07, 0.45, C.blue, -0.2, 0.14, z, 0.03);
  // tool wall
  box(bay, 2.5, 1.5, 0.1, C.cream, -0.7, 2.3, -1.17, 0.05);
  for (let i = 0; i < 6; i++) { const t = box(bay, 0.11, 0.7 - (i % 3) * 0.12, 0.08, i % 2 ? C.metalD : C.coral, -1.6 + i * 0.36, 2.3, -1.08, 0.03); box(bay, 0.24, 0.13, 0.09, C.metalD, -1.6 + i * 0.36, 2.66 - (i % 3) * 0.06, -1.08, 0.04); }
  // parts rack
  const rack = group(bay, 2.35, 0, -0.65);
  for (const y of [0.75, 1.65, 2.55]) box(rack, 2.0, 0.1, 0.75, C.plum, 0, y, 0, 0.04);
  for (const x of [-0.98, 0.98]) box(rack, 0.1, 2.8, 0.75, C.plum, x, 1.4, 0, 0.04);
  [[-0.6, 1.05, C.peach], [0.05, 1.05, C.aqua], [0.65, 1.0, C.peach], [-0.55, 2.9, C.butter], [0.6, 2.88, C.pink], [0.55, 1.95, C.cream]].forEach(([x, y, c]) => box(rack, 0.5, 0.45, 0.5, c, x, y, 0, 0.08));
  const partM = ownMat(0x3fb6ff, { emissive: 0x000000 });
  const part = group(rack, -0.32, 1.98, 0.08); box(part, 0.62, 0.5, 0.5, partM, 0, 0, 0, 0.1); box(part, 0.2, 0.12, 0.2, C.cream, 0, 0.3, 0, 0.04);
  // warranty cabinet
  const cab = group(bay, -2.85, 0, -0.75);
  box(cab, 0.95, 2.0, 0.7, C.aqua, 0, 1.0, 0, 0.1);
  for (const y of [0.5, 1.1, 1.7]) box(cab, 0.4, 0.09, 0.06, C.navy, 0, y, 0.37, 0.03);
  // payment kiosk, drum, jack
  const pay = group(root, 1.0, 0, -1.9);
  contact(pay, 1.5, 1.5, 0, 0, 0.12);
  box(pay, 0.7, 1.1, 0.55, C.plum, 0, 0.65, 0, 0.14); box(pay, 0.6, 0.4, 0.12, C.cream, 0, 1.38, 0.1, 0.05); sign(pay, 'PAY', 0.5, 0.28, '#fff0d2', '#8b6bc8', 0, 1.38, 0.17);
  for (const [x, z, c] of [[15.9, -6.6, C.blue], [16.5, -5.8, C.coral]]) { contact(root, 1.4, 1.4, x, z); cyl(root, 0.4, 0.4, 1.05, c, x, 0.58, z); cyl(root, 0.43, 0.43, 0.09, C.cream, x, 0.8, z); }
  box(root, 0.9, 0.55, 0.5, C.coral, 15.7, 0.35, -2.9, 0.1); box(root, 0.95, 0.08, 0.55, C.metal, 15.7, 0.66, -2.9, 0.03);

  let lastKey = '';
  function update(s, time) {
    const key = JSON.stringify(s.screen);
    if (key !== lastKey) { screen.redraw(s.screen); lastKey = key; }
    const blink = 0.5 + 0.5 * Math.sin(time * 7);
    lampM.emissive.setHex(0xff4a2a).multiplyScalar(s.alert * blink);
    lampM.color.setHex(s.alert ? 0xffb09a : C.cream);
    lens.scale.setScalar(1 + s.alert * 0.22 * blink);
    rings.forEach((r, i) => { const k = (time * 0.9 + i / 3) % 1; r.visible = s.receive > 0.01; r.scale.setScalar(0.5 + k * 1.9); r.material.opacity = (1 - k) * s.receive; });
    lights.forEach((m, i) => { const on = s.ready > (i + 0.5) / 3.5; m.emissive.setHex(on ? 0x35c96e : 0); m.color.setHex(on ? 0xb8ffd0 : 0xded8cc); });
    partM.emissive.setHex(0x1466aa).multiplyScalar(s.part ? 0.4 + blink * 0.6 : 0);
    part.position.z = 0.08 + s.part * 0.38;
  }
  return { root, update, redraw: () => { lastKey = ''; } };
}
