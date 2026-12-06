// Data packets and the pathways they travel. Everything is a pure function of the
// stage state, so scrubbing, pausing and replaying always give the same picture.
import * as THREE from 'three';
import { radialTexture, clamp, ownMat, box, group } from '../core/kit.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const TRAIL = 12, DOTS = 46;
export function arcCurve(a, b, lift = 2) {
  const m1 = a.clone().lerp(b, 0.25), m2 = a.clone().lerp(b, 0.75);
  m1.y = Math.max(a.y, m1.y) + lift; m2.y = Math.max(b.y, m2.y) + lift;
  return new THREE.CubicBezierCurve3(a.clone(), m1, m2, b.clone());
}

export function makeNetwork(poolSize = 48, pathSize = 14) {
  const root = new THREE.Group();
  const haloTex = radialTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)');
  const cube = new RoundedBoxGeometry(1, 1, 1, 3, 0.24);
  const sph = new THREE.SphereGeometry(0.5, 10, 8);
  const basic = (o = {}) => new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, ...o });

  const packets = Array.from({ length: poolSize }, () => {
    const g = group(root);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthTest: false })); halo.renderOrder = 20;
    const core = new THREE.Mesh(cube, basic()); core.renderOrder = 23;
    const shine = new THREE.Mesh(cube, basic({ color: 0xffffff })); shine.renderOrder = 24; shine.scale.setScalar(0.42);
    const studs = [0xff5a47, 0x2f9bff, 0xffb800, 0x9b5de5].map((c, i) => { const m = new THREE.Mesh(sph, basic({ color: c })); m.position.set(i % 2 ? 0.62 : -0.62, i > 1 ? 0.62 : -0.62, 0.3); m.scale.setScalar(0.48); m.renderOrder = 25; core.add(m); return m; });
    g.add(halo, core, shine);
    const trail = Array.from({ length: TRAIL }, () => { const m = new THREE.Mesh(sph, basic()); m.renderOrder = 21; root.add(m); return m; });
    const ripple = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 32), basic({ side: THREE.DoubleSide })); ripple.renderOrder = 22; root.add(ripple);
    return { g, halo, core, shine, studs, trail, ripple };
  });

  // pathway beads are instanced: one draw call for the coloured beads, one for their rims
  const beads = (extra, order) => { const m = new THREE.InstancedMesh(sph, basic(extra), pathSize * DOTS); m.renderOrder = order; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(m); return m; };
  const rims = beads({ color: 0x3c4268, opacity: 0.28 }, 7), fills = beads({}, 8);
  const mtx = new THREE.Matrix4(), tint = new THREE.Color(), still = new THREE.Quaternion(), size = new THREE.Vector3();
  fills.setColorAt(0, tint);

  /** flows: {curve,color,start,every,until,travel,size,bundle}; links: {curve,color,reveal,fade,dashed} */
  function update(flows, links, t, time, camera) {
    let n = 0;
    for (const f of flows) {
      const count = f.every ? Math.floor((f.until - f.start) / f.every) + 1 : 1;
      for (let i = 0; i < count && n < packets.length; i++) {
        const t0 = f.start + i * (f.every || 0), k = (t - t0) / f.travel;
        if (k < 0 || k > 1.22) continue;
        const p = packets[n++], flying = k <= 1;
        const u = clamp(k), eu = u * u * (3 - 2 * u) * 0.65 + u * 0.35;
        const pos = f.curve.getPoint(eu), size = (f.size || 0.26) * 1.42;
        const pulse = 1 + Math.sin(time * 14 + i) * 0.13;
        p.g.visible = flying; p.g.position.copy(pos);
        p.core.material.color.set(f.color); p.core.scale.setScalar(size * pulse);
        p.core.rotation.set(time * 2.4 + i, time * 3.1, 0.5);
        p.shine.rotation.copy(p.core.rotation); p.shine.scale.setScalar(size * 0.42);
        p.studs.forEach(s => s.visible = !!f.bundle);
        p.halo.material.color.set(0xffffff); p.halo.scale.setScalar(size * 4.2 * pulse); p.halo.material.opacity = 0.85;
        p.trail.forEach((m, j) => {
          const uu = eu - (j + 1) * 0.021 * (f.tail || 1);
          m.visible = flying && uu > 0;
          if (!m.visible) return;
          m.position.copy(f.curve.getPoint(uu)); m.material.color.set(f.color);
          const q = 1 - j / TRAIL; m.scale.setScalar(size * 0.72 * q); m.material.opacity = q * 0.85;
        });
        const a = (k - 1) / 0.22;
        p.ripple.visible = k > 1;
        if (p.ripple.visible) { p.ripple.position.copy(f.curve.getPoint(1)); p.ripple.quaternion.copy(camera.quaternion); p.ripple.scale.setScalar(size * (1 + a * 3.4)); p.ripple.material.color.set(f.color); p.ripple.material.opacity = 1 - a; }
      }
    }
    for (; n < packets.length; n++) { const p = packets[n]; p.g.visible = false; p.ripple.visible = false; p.trail.forEach(m => m.visible = false); }

    let count = 0;
    for (const l of links.slice(0, pathSize)) {
      const fade = l.fade ?? 1;
      if (fade <= 0.01) continue;
      tint.set(l.color);
      for (let j = 0; j < DOTS; j++) {
        const q = (j + 0.5) / DOTS;
        if (q > l.reveal || (l.broken && Math.abs(q - 0.52) < 0.09)) continue;
        const drift = (q + (l.broken ? 0 : time * 0.035)) % 1;
        const pos = l.curve.getPoint(Math.min(drift, l.reveal));
        const w = (l.width || 0.13) * 1.15 * fade * (1 + 0.55 * Math.max(0, Math.sin((drift * 9 - time * 2.4) * Math.PI)) * (l.broken ? 0 : 1));
        fills.setMatrixAt(count, mtx.compose(pos, still, size.setScalar(w))); fills.setColorAt(count, tint);
        rims.setMatrixAt(count, mtx.compose(pos, still, size.setScalar(w * 1.55)));
        count++;
      }
    }
    for (const m of [fills, rims]) { m.count = count; m.instanceMatrix.needsUpdate = true; }
    if (fills.instanceColor) fills.instanceColor.needsUpdate = true;
  }
  return { root, update };
}
