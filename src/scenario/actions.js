// Reusable pieces of choreography shared by both worlds.
import * as THREE from 'three';
import { R, sample, walk, face, SPOT } from '../core/paths.js';
import { seg, clamp, lerp } from '../core/kit.js';
import { BED } from '../assets/towtruck.js';
import { CLOUD } from '../assets/sky.js';
import { ANCHOR } from '../assets/centre.js';

export const v = (x, y, z) => new THREE.Vector3(x, y, z);
export const cloudAt = (dx = 0, dy = 0, dz = 0) => v(CLOUD.x + dx, CLOUD.y + dy, CLOUD.z + dz);
export const AI_CORE = () => cloudAt(0, -0.12, 1.5);
export { ANCHOR, SPOT };

export function carPoint(s, [x, y, z]) {
  const c = s.car, cs = Math.cos(c.h), sn = Math.sin(c.h);
  return v(c.x + (x * cs + z * sn) * c.scale, c.y + y * c.scale, c.z + (-x * sn + z * cs) * c.scale);
}
export const over = (a, y = 2.9) => v(a.x, y, a.z);

export function drive(actor, curve, t, a, b, f) {
  const k = seg(t, a, b, f), p = sample(curve, k);
  if (t >= a) { actor.x = p.x; actor.z = p.z; actor.h = p.h; actor.roll = k * curve.getLength(); actor.driving = t < b; }
  return k;
}
/** Move a person along points during [a,b], then optionally turn and act. */
export function go(p, pts, t, a, b, then, lookAt) {
  if (t < a) return;
  const w = walk(pts, clamp((t - a) / (b - a)));
  p.visible = true; p.x = w.x; p.z = w.z; p.dist = w.dist; p.moving = t < b; p.h = w.h; p.act = 'idle';
  if (t >= b) { if (lookAt) p.h = face([p.x, p.z], lookAt); if (then) p.act = then; }
}
export function place(p, xz, lookAt, act = 'idle') { p.visible = true; p.x = xz[0]; p.z = xz[1]; p.act = act; p.moving = false; if (lookAt) p.h = face(xz, lookAt); }

function onBed(tow) {
  const cs = Math.cos(tow.h), sn = Math.sin(tow.h);
  return { x: tow.x + BED.x * cs, z: tow.z - BED.x * sn, y: BED.y - 0.1, h: tow.h };
}
const blendCar = (car, a, b, k, hop = 0) => { car.x = lerp(a.x, b.x, k); car.z = lerp(a.z, b.z, k); car.y = lerp(a.y, b.y, k) + Math.sin(k * Math.PI) * hop; car.h = lerp(a.h, b.h, k); };

/** Truck leaves the depot, collects the car and brings it to the forecourt. */
export function towRecovery(s, t, t0) {
  const { tow, car } = s;
  tow.beacon = t >= t0 && t < t0 + 17;
  drive(tow, R.towOut, t, t0, t0 + 7);
  tow.tilt = seg(t, t0 + 7, t0 + 8) - seg(t, t0 + 10, t0 + 11);
  if (t >= t0 + 8) {
    const k = seg(t, t0 + 8, t0 + 10.4), end = sample(R.towOut, 1);
    blendCar(car, { x: SPOT.x, z: SPOT.z, y: 0, h: sample(R.carStop, 1).h }, onBed({ ...tow, x: end.x, z: end.z, h: end.h }), k, 0.25);
    car.roll += k * 6;
  }
  if (t >= t0 + 11.2) {
    drive(tow, R.towBack, t, t0 + 11.2, t0 + 17);
    Object.assign(car, onBed(tow));
  }
}
/** Car rolls off the bed at the forecourt, then the truck pulls away. */
export function unload(s, t, t0) {
  const { tow, car } = s, end = sample(R.towBack, 1), park = { ...end };
  Object.assign(tow, { x: park.x, z: park.z, h: park.h });
  tow.tilt = seg(t, t0, t0 + 0.7) - seg(t, t0 + 2.2, t0 + 2.8);
  const k = seg(t, t0 + 0.6, t0 + 2.2), start = sample(R.carIn, 0);
  blendCar(car, onBed({ ...park }), { x: start.x, z: start.z, y: 0, h: start.h }, k, 0.2);
  if (t >= t0 + 2.6) {
    const q = drive(tow, R.towAway, t, t0 + 2.6, t0 + 5.2);
    tow.scale = 1 - seg(q, 0.62, 1); tow.visible = tow.scale > 0.02; tow.beacon = false;
  }
}
export function intoBay(s, t, a, b) { drive(s.car, R.carIn, t, a, b); if (t >= a) s.car.y = 0; }

export const tag = (s, id, at, html, o = {}) => s.tags.push({ id, at, html, ...o });
export const link = (s, curve, color, reveal, o = {}) => s.links.push({ curve, color, reveal, ...o });
export const flow = (s, curve, color, start, o = {}) => s.flows.push({ curve, color, start, travel: 2.4, ...o });
export const focusOn = (s, x, y, z, zoom) => { s.focus = { x, y, z, zoom }; };
export const know = (s, key, text, level) => { s.knows[key] = [text, level]; };
