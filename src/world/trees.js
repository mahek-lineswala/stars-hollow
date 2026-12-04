import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cylBetween, std } from '../core/materials.js';
import { PI, R, V, deg, rand } from '../core/utils.js';
import { scene } from '../core/engine.js';
import { addBulb } from '../core/bulbs.js';
import { colliders, inGilmoreLot, inLot, walkable } from '../core/state.js';

export const BARK = std(0x3b2b25, { r: 1 });
export function bareTree(x, z, s = 1, pal = 'warm') {
  const geos = [], segs = [];
  const top = new V(0, 2.3 * s, 0);
  geos.push(cylBetween(new V(0, 0, 0), top, .24 * s, .17 * s, 7));
  geos.push(cylBetween(top, new V(R(-.3, .3), 4.6 * s, R(-.3, .3)), .16 * s, .04 * s)); segs.push([top, new V(0, 4.6 * s, 0)]);
  const nb = 6;
  for (let i = 0; i < nb; i++) {
    const ang = i / nb * PI * 2 + R(-.3, .3), el = R(.45, .95), len = R(2.2, 3.1) * s;
    const st = new V(0, R(1.9, 2.9) * s, 0);
    const dir = new V(Math.cos(ang) * Math.cos(el), Math.sin(el), Math.sin(ang) * Math.cos(el));
    const en = st.clone().addScaledVector(dir, len);
    geos.push(cylBetween(st, en, .12 * s, .04 * s)); segs.push([st, en]);
    for (let j = 0; j < 2; j++) {
      const m = st.clone().lerp(en, R(.4, .75));
      const d2 = dir.clone().add(new V(R(-.7, .7), R(.2, .8), R(-.7, .7))).normalize();
      const e2 = m.clone().addScaledVector(d2, len * R(.35, .55));
      geos.push(cylBetween(m, e2, .05 * s, .015 * s, 5)); segs.push([m, e2]);
    }
  }
  const tm = new THREE.Mesh(mergeGeometries(geos), BARK); tm.position.set(x, 0, z); tm.castShadow = true; scene.add(tm);
  const o = new V(x, 0, z);
  for (const [a, b] of segs) { const n = Math.round(a.distanceTo(b) / .2); for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n).add(new V(R(-.12, .12), R(-.12, .12), R(-.12, .12))).add(o); addBulb(p, pal, { s: .75 }); } }
  for (let i = 0; i < 30; i++) { const t = i / 30, a = t * PI * 2 * 5; addBulb(new V(x + Math.cos(a) * .25 * s, .3 + t * 2 * s, z + Math.sin(a) * .25 * s), pal, { s: .75 }); }
  colliders.push({ type: 'circle', x, z, r: .35 * s });
}
for (const a of [25, 65, 115, 140, 220, 245, 295, 335]) bareTree(Math.sin(deg(a)) * 12, Math.cos(deg(a)) * 12, R(.9, 1.1));
for (const z of [34, 50, 64, 80]) { bareTree(7, z + 3, .9); bareTree(-7, z - 2, .9); }
for (const a of [37, 62, 88, 115, 141, 168, 191, 222, 243, 268]) { const r = 23.4; bareTree(Math.sin(deg(a)) * r, Math.cos(deg(a)) * r, .8); }

// pine forest (instanced)
{
  const tiers = [], snows = [];
  for (let i = 0; i < 3; i++) {
    const r = 2.2 - i * .55, h = 2.6, y = 1 + i * 1.3;
    tiers.push(new THREE.ConeGeometry(r, h, 8).translate(0, y + h / 2, 0));
    snows.push(new THREE.ConeGeometry(r * .5, h * .44, 8).translate(0, y + h - h * .22 + .03, 0));
  }
  tiers.push(new THREE.CylinderGeometry(.2, .25, 1.2, 6).translate(0, .6, 0));
  const gG = mergeGeometries(tiers.map(g => g.toNonIndexed())), sG = mergeGeometries(snows.map(g => g.toNonIndexed()));
  const pts = [];
  for (let i = 0; i < 2600 && pts.length < 520; i++) {
    const x = R(-130, 130), z = R(-130, 150);
    if (walkable(x, z) && !(Math.hypot(x, z) > 37 && Math.hypot(x, z) < 44 && rand() < .3)) continue;
    if (Math.abs(x) < 6 && z < -20) continue;
    if (inGilmoreLot(x, z, 3.5) || inLot(x, z, 3.5)) continue;           // keep the Gilmore lane + yard clear
    if (Math.abs(x) < 24 && z > 20 && z < 96) continue;
    if (walkable(x, z) && (Math.hypot(x + 27.6, z - 19.3) < 9 || Math.abs(x) < 20)) continue;
    let ok = true; for (const p of pts) if ((p.x - x) ** 2 + (p.z - z) ** 2 < 9) { ok = false; break; } if (!ok) continue;
    pts.push({ x, z, s: R(.8, 1.7), r: R(0, PI) });
    if (walkable(x, z)) colliders.push({ type: 'circle', x, z, r: .9 });
  }
  const gI = new THREE.InstancedMesh(gG, std(0x1a3d30, { r: 1, flat: true }), pts.length), sI = new THREE.InstancedMesh(sG, std(0xeef2ff, { r: .8, flat: true }), pts.length);
  const m = new THREE.Matrix4();
  pts.forEach((p, i) => { m.compose(new V(p.x, 0, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, p.r, 0)), new V(p.s, p.s * R(.9, 1.2), p.s)); gI.setMatrixAt(i, m); sI.setMatrixAt(i, m); });
  gI.castShadow = sI.castShadow = true; gI.receiveShadow = true; scene.add(gI, sI);
}

