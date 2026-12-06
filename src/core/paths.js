// Named routes through the diorama. Scenarios sample these to place actors.
import * as THREE from 'three';
const V = (x, z) => new THREE.Vector3(x, 0, z);
const curve = pts => { const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal'); c.arcLengthDivisions = 300; return c; };

export const ROAD = curve([[-21.5, 6.6], [-15, 6.3], [-10, 4.9], [-4, 4.5], [2, 4.9], [8, 5.4], [14, 4.7], [21.5, 6.2]]);

export const SPOT = { x: -5.2, z: 5.0 };           // where the car breaks down
export const BAY = { x: 11.3, z: -3.2 };           // where it is repaired
export const TOW_HOME = { x: -13.6, z: -1.2 };
export const MECH_HOME = [13.9, -0.9];
export const MECH_DESK = [7.5, -1.75];
export const MECH_CAR = [-2.25, 5.35];
export const DRIVER_ROADSIDE = [-6.6, 7.5];
export const DRIVER_WAIT = [3.0, 1.0];

export const R = {
  carCruise: curve([[-20, 6.5], [-16, 6.35], [-13, 5.8]]),
  carStop: curve([[-13, 5.8], [-9.5, 4.8], [-7.2, 4.7], [SPOT.x, SPOT.z]]),
  towOut: curve([[TOW_HOME.x, TOW_HOME.z], [-11, -0.9], [-8.6, 1.4], [-6, 2.5], [-3, 2.8], [-1, 4.4], [1.2, 5.0]]),
  towBack: curve([[1.2, 5.0], [4, 5.1], [6.4, 3.9], [8, 2.4], [10, 2.0]]),
  towAway: curve([[10, 2.0], [12.5, 2.4], [15, 4.2], [18, 5.5], [21.5, 6.2]]),
  carIn: curve([[4.5, 2.05], [6.6, 1.5], [8.2, -0.5], [9.4, -2.7], [BAY.x, BAY.z]]),
  carOut: curve([[BAY.x, BAY.z], [13.6, -2.9], [15.4, -0.9], [15.7, 1.9], [16.1, 4.3], [17.0, 5.25]])
};

export function sample(c, k) {
  const u = Math.min(1, Math.max(0, k));
  const p = c.getPointAt(u), t = c.getTangentAt(u);
  return { x: p.x, z: p.z, h: Math.atan2(-t.z, t.x) }; // heading for models facing +x
}
/** Walk along a polyline; returns position, facing and distance covered. */
export function walk(points, k) {
  const L = []; let total = 0;
  for (let i = 1; i < points.length; i++) { const d = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]); L.push(d); total += d; }
  let d = Math.min(1, Math.max(0, k)) * total, i = 0;
  while (i < L.length - 1 && d > L[i]) { d -= L[i]; i++; }
  const a = points[i], b = points[i + 1], f = L[i] ? d / L[i] : 0;
  return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, h: Math.atan2(b[0] - a[0], b[1] - a[1]), dist: k * total, moving: k > 0 && k < 1 };
}
export const face = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]); // heading for characters facing +z
