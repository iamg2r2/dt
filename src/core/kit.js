// Shared palette, materials and procedural geometry helpers.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const C = {
  sky: 0x45d3cb, skyDeep: 0x2fb9bd, cream: 0xfff0d2, creamD: 0xf3d9ab, white: 0xfffaf0,
  butter: 0xffd968, peach: 0xffbd84, orange: 0xff9a3d, coral: 0xf76d5e, coralD: 0xd9534c,
  grass: 0xa6d65a, grassD: 0x86bf47, leaf: 0x9bcf3f, leafL: 0xb9e052, trunk: 0xb9774a,
  road: 0x7f7f9c, roadEdge: 0xf6e3bd, soil: 0xe8b985, aqua: 0x7fe3df, blue: 0x4d8fe8,
  navy: 0x3c4268, plum: 0x8b6bc8, pink: 0xf59ab0, skin: 0xffcfa6, hair: 0x5a3a34,
  metal: 0xaab4c4, metalD: 0x6f7890, tyre: 0x39384a, glass: 0xa9e6f5, red: 0xff4f45, green: 0x42c77a
};

const cache = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!cache.has(key)) {
    cache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0.02, ...opts }));
  }
  return cache.get(key);
}
export const ownMat = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.02, ...opts });

const geoCache = new Map();
const cached = (key, make) => { if (!geoCache.has(key)) geoCache.set(key, make()); return geoCache.get(key); };

function mesh(geo, m, x, y, z, parent) {
  const o = new THREE.Mesh(geo, typeof m === 'number' ? mat(m) : m);
  o.position.set(x, y, z);
  o.castShadow = true; o.receiveShadow = true;
  if (parent) parent.add(o);
  return o;
}
export function box(parent, w, h, d, color, x = 0, y = 0, z = 0, r = 0.12) {
  const rr = Math.min(r, w / 2.05, h / 2.05, d / 2.05);
  const g = cached(`b${w},${h},${d},${rr}`, () => new RoundedBoxGeometry(w, h, d, 3, rr));
  return mesh(g, color, x, y, z, parent);
}
export function cyl(parent, rt, rb, h, color, x = 0, y = 0, z = 0, seg = 24) {
  return mesh(cached(`c${rt},${rb},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), color, x, y, z, parent);
}
export function ball(parent, r, color, x = 0, y = 0, z = 0, seg = 20) {
  return mesh(cached(`s${r},${seg}`, () => new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.7 | 0))), color, x, y, z, parent);
}
export function capsule(parent, r, len, color, x = 0, y = 0, z = 0) {
  return mesh(cached(`k${r},${len}`, () => new THREE.CapsuleGeometry(r, len, 5, 12)), color, x, y, z, parent);
}
export function torus(parent, R, r, color, x = 0, y = 0, z = 0, arc = Math.PI * 2) {
  return mesh(cached(`t${R},${r},${arc}`, () => new THREE.TorusGeometry(R, r, 14, 48, arc)), color, x, y, z, parent);
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); if (parent) parent.add(g); return g;
}

/** Soft radial texture used for contact shadows, halos and steam. */
export function radialTexture(inner, outer) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 63);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let aoTex;
/** Fake ambient occlusion: a soft dark blot laid on the ground. */
export function contact(parent, w, d, x = 0, z = 0, y = 0.03, strength = 0.32) {
  aoTex ||= radialTexture('rgba(60,45,80,1)', 'rgba(60,45,80,0)');
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, opacity: strength, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 1;
  if (parent) parent.add(m);
  return m;
}
export function canvasPanel(parent, w, h, pxW, pxH, draw) {
  const c = document.createElement('canvas'); c.width = pxW; c.height = pxH;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  if (parent) parent.add(m);
  const redraw = (...a) => { draw(ctx, pxW, pxH, ...a); tex.needsUpdate = true; };
  redraw();
  return { mesh: m, redraw };
}
export function sign(parent, text, w, h, bg, fg, x, y, z) {
  const p = canvasPanel(parent, w, h, Math.round(w * 128), Math.round(h * 128), (g, W, H) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    let s = H * 0.62; g.font = `800 ${s}px "Baloo 2", sans-serif`;
    const tw = g.measureText(text).width; if (tw > W * 0.9) { s *= W * 0.9 / tw; g.font = `800 ${s}px "Baloo 2", sans-serif`; }
    g.fillText(text, W / 2, H * 0.54);
  });
  p.mesh.position.set(x, y, z); return p;
}

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
export const easeOut = k => 1 - Math.pow(1 - k, 3);
export const easeIn = k => k * k * k;
/** Eased progress of t through the window [a, b]. */
export const seg = (t, a, b, f = ease) => f(clamp((t - a) / (b - a)));
export const within = (t, a, b) => t >= a && t < b;
