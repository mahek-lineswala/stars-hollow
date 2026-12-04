import * as THREE from 'three';
import { PI, V, clamp, deg, rand } from '../../core/utils.js';
import { scene } from '../../core/engine.js';
import { BOWRED, DARK, GLASS_LIT, GOLD, PLANE, SNOW, SPHERE, WREATH, box, cylBetween, glow, mesh, std } from '../../core/materials.js';
import { LATTICE, wreath } from '../../world/kit.js';
import { G, SEATS, colliders, heightZones } from '../../core/state.js';
import { addBulb, stringLights } from '../../core/bulbs.js';

/* ============================ GAZEBO (two-tier, bunting, bell) ============================ */
export const GAZ_TOP = 0.85; export const GAZ_FADE = [];
export function ribbon(curve, width, droop = .1, segs = 22) {
  const pos = [], idx = [];
  for (let i = 0; i <= segs; i++) { const t = i / segs, p = curve.getPoint(t); pos.push(p.x, p.y + width / 2, p.z, p.x, p.y - width / 2 - droop * Math.sin(PI * t), p.z); }
  for (let i = 0; i < segs; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
{
  const g = new THREE.Group(); g.rotation.y = PI / 8; scene.add(g); g.updateMatrixWorld(true);
  const white = std(0xf6f3ec, { r: .6 }), roofM = std(0x5a5e6d, { r: .8, flat: true });
  const fadeM = m => { const c = m.clone(); c.transparent = true; GAZ_FADE.push(c); return c; };
  const roofT = fadeM(roofM), snowT = fadeM(SNOW), whiteT = fadeM(white), winT = fadeM(GLASS_LIT[2]);
  const RED = new THREE.MeshStandardMaterial({ color: 0xb01f2a, roughness: .8, side: THREE.DoubleSide });
  const latt = new THREE.MeshStandardMaterial({ map: LATTICE.clone(), roughness: .9 }); latt.map.repeat.set(10, 1); latt.map.needsUpdate = true;
  mesh(new THREE.CylinderGeometry(4.3, 4.4, GAZ_TOP, 8), [latt, std(0xcfbea4, { r: .8 }), white], 0, GAZ_TOP / 2, 0, g);
  mesh(new THREE.CylinderGeometry(4.5, 4.5, .12, 8), white, 0, GAZ_TOP, 0, g);
  const postH = 3.0, eaveY = GAZ_TOP + postH, P = [];
  for (let k = 0; k < 8; k++) { const th = k / 8 * PI * 2; P.push(new V(Math.sin(th) * 4.05, 0, Math.cos(th) * 4.05)); }
  P.forEach((p, k) => {
    mesh(new THREE.CylinderGeometry(.12, .15, postH, 12), white, p.x, GAZ_TOP + postH / 2, p.z, g);
    box(.36, .18, .36, white, p.x, GAZ_TOP + .09, p.z, g, false); box(.34, .16, .34, white, p.x, eaveY - .08, p.z, g, false);
    const wp = g.localToWorld(p.clone()); colliders.push({ type: 'circle', x: wp.x, z: wp.z, r: .25 });
    for (let i = 0; i < 34; i++) { const t = i / 34, a = t * PI * 2 * 6; const q = new V(p.x + Math.cos(a) * .19, GAZ_TOP + .2 + t * (postH - .4), p.z + Math.sin(a) * .19); g.localToWorld(q); addBulb(q, 'warm', { s: .75 }); }
    const q = P[(k + 1) % 8], mid = p.clone().lerp(q, .5), len = p.distanceTo(q);
    // decorative arch between columns
    const ag = new THREE.Group(); ag.position.set(mid.x, eaveY - .5, mid.z); ag.rotation.y = Math.atan2(-(q.z - p.z), q.x - p.x); g.add(ag);
    const arc = new THREE.Mesh(new THREE.TorusGeometry(len / 2 - .12, .045, 6, 20, PI), white); arc.scale.y = .5 / (len / 2 - .12); ag.add(arc);
    box(len - .2, .1, .08, white, 0, .48, 0, ag, false);
    // red bunting swag + lights along its hem
    const A = new V(p.x, eaveY - .32, p.z), B = new V(q.x, eaveY - .32, q.z), M = A.clone().lerp(B, .5); M.y -= .55; M.x *= 1.04; M.z *= 1.04;
    const curve = new THREE.QuadraticBezierCurve3(A, M, B);
    mesh(ribbon(curve, .34, .12), RED, 0, 0, 0, g, false);
    for (let i = 1; i < 12; i++) { const t = i / 12, cp = curve.getPoint(t); cp.y -= .2 + .12 * Math.sin(PI * t); cp.multiplyScalar(1).setX(cp.x * 1.01).setZ(cp.z * 1.01); g.localToWorld(cp); addBulb(cp, 'warm', { s: .7 }); }
    box(.3, .3, .1, RED, p.x * 1.03, eaveY - .3, p.z * 1.03, g, false).lookAt(g.localToWorld(new V(0, eaveY - .3, 0)));
    if (k !== 7) {
      const ang = Math.atan2(q.x - p.x, q.z - p.z);
      const rail = new THREE.Group(); rail.position.copy(mid); rail.rotation.y = ang; g.add(rail); rail.updateMatrixWorld(true);
      box(.12, .12, len, white, 0, GAZ_TOP + 1.0, 0, rail, false); box(.14, .06, len, SNOW, 0, GAZ_TOP + 1.08, 0, rail, false);
      box(.1, .1, len, white, 0, GAZ_TOP + .2, 0, rail, false);
      for (let i = 1; i < 12; i++) box(.05, .8, .05, white, 0, GAZ_TOP + .6, -len / 2 + len * i / 12, rail, false);
      mesh(new THREE.CylinderGeometry(.07, .07, len - .3, 6).rotateX(PI / 2), WREATH, 0, GAZ_TOP + .93, .1, rail, false);
      stringLights(rail, new V(0, GAZ_TOP + 1.12, -len / 2 + .2), new V(0, GAZ_TOP + 1.12, len / 2 - .2), .2, 'warm', 0);
      wreath(rail, 0, GAZ_TOP + .55, .1, .2, false);
    }
  });
  // lower roof, drum, upper roof
  const base = eaveY + .28;
  mesh(new THREE.CylinderGeometry(5.3, 5.3, .36, 8, 1, true), whiteT, 0, eaveY + .1, 0, g);
  mesh(new THREE.CylinderGeometry(2.5, 5.35, 1.25, 8), roofT, 0, base + .625, 0, g);
  mesh(new THREE.CylinderGeometry(2.56, 4.56, .88, 8), snowT, 0, base + .37 + .44 + .02, 0, g, false);
  const drumY = base + 1.25;
  mesh(new THREE.CylinderGeometry(2.3, 2.3, .8, 8), whiteT, 0, drumY + .4, 0, g);
  for (let k = 0; k < 8; k++) { const th = (k + .5) / 8 * PI * 2; const pl = new THREE.Mesh(PLANE, winT); pl.scale.set(1.1, .45, 1); pl.position.set(Math.sin(th) * 2.14, drumY + .4, Math.cos(th) * 2.14); pl.rotation.y = th; g.add(pl); }
  const drumTop = drumY + .8;
  mesh(new THREE.CylinderGeometry(2.88, 2.88, .2, 8, 1, true), whiteT, 0, drumTop + .02, 0, g);
  const apex = drumTop + 1.5;
  mesh(new THREE.ConeGeometry(2.85, 1.5, 8), roofT, 0, drumTop + .75, 0, g);
  mesh(new THREE.ConeGeometry(2.85 * .7 * 1.03, 1.05, 8), snowT, 0, apex - .525 + .04, 0, g, false);
  mesh(new THREE.CylinderGeometry(.48, .48, .6, 8), whiteT, 0, apex + .15, 0, g);
  mesh(new THREE.ConeGeometry(.68, .62, 8), roofT, 0, apex + .76, 0, g);
  mesh(new THREE.ConeGeometry(.45, .35, 8), snowT, 0, apex + .9, 0, g, false);
  mesh(SPHERE, GOLD, 0, apex + 1.12, 0, g, false).scale.setScalar(.12);
  mesh(new THREE.ConeGeometry(.04, .4, 6), GOLD, 0, apex + 1.38, 0, g, false);
  for (let k = 0; k < 8; k++) {
    const th = k / 8 * PI * 2, th2 = (k + 1) / 8 * PI * 2, sv = (r, y, t = th) => new V(Math.sin(t) * r, y, Math.cos(t) * r);
    stringLights(g, sv(5.38, base + .02), sv(2.55, base + 1.27), .3, 'warm', 0);
    stringLights(g, sv(5.38, base - .05), sv(5.38, base - .05, th2), .22, 'warm', .3);
    stringLights(g, sv(2.9, drumTop + .05), sv(.1, apex + .02), .28, 'warm', 0);
    stringLights(g, sv(2.9, drumTop - .02), sv(2.9, drumTop - .02, th2), .22, 'warm', .2);
    for (let i = 0; i < 11; i++) { // icicle strands
      const t = (i + .5) / 11, top = sv(5.38, base - .1).lerp(sv(5.38, base - .1, th2), t); const n = 2 + Math.floor(rand() * 3);
      for (let j = 0; j < n; j++) { const b = top.clone(); b.y -= .12 + j * .16; g.localToWorld(b); addBulb(b, 'white', { s: .6 }); }
    }
  }
  // hanging bell
  const bellPts = [[.34, 0], [.31, .04], [.24, .12], [.19, .25], [.17, .38], [.13, .46], [.06, .5], [0, .51]].map(([x, y]) => new THREE.Vector2(x, y));
  const bell = mesh(new THREE.LatheGeometry(bellPts, 20), new THREE.MeshStandardMaterial({ color: 0x9a7a3a, metalness: .85, roughness: .35, side: THREE.DoubleSide }), 0, eaveY - 1.05, 0, g, false);
  mesh(SPHERE, std(0x5a4a2a, { m: .6 }), 0, eaveY - 1.02, 0, g, false).scale.setScalar(.07);
  box(.04, .9, .04, DARK, 0, eaveY - .1, 0, g, false);
  box(.36, .12, .12, BOWRED, 0, eaveY - .5, 0, g, false);
  G.GAZ_BELL = bell; bell.userData.dynamic = true;
  // stairs with railings, lit newel posts, planters
  for (let i = 0; i < 3; i++) { box(3.0, GAZ_TOP - i * .28, .5, white, 0, (GAZ_TOP - i * .28) / 2, 4.3 + i * .48, scene); box(2.9, .04, .3, SNOW, 0, GAZ_TOP - i * .28 + .02, 4.38 + i * .48, scene, false); }
  for (const s of [-1, 1]) {
    const x = s * 1.6;
    box(.16, 1.05, .16, white, x, GAZ_TOP + .5, 4.1, scene);
    box(.22, 1.2, .22, white, x, .6, 5.6, scene);
    box(.3, .3, .3, DARK, x, 1.35, 5.6, scene, false);
    mesh(new THREE.BoxGeometry(.22, .22, .22), glow(1.5, 1.05, .5), x, 1.35, 5.6, scene, false);
    mesh(new THREE.ConeGeometry(.24, .2, 4), DARK, x, 1.6, 5.6, scene, false).rotation.y = PI / 4;
    const A = new V(x, GAZ_TOP + 1.02, 4.1), B = new V(x, 1.15, 5.6);
    mesh(cylBetween(A, B, .05, .05, 6), white, 0, 0, 0, scene, false);
    mesh(cylBetween(A.clone().add(new V(0, .06, 0)), B.clone().add(new V(0, .06, 0)), .045, .045, 6), SNOW, 0, 0, 0, scene, false);
    for (let i = 1; i < 6; i++) { const t = i / 6, y0 = GAZ_TOP - Math.floor(t * 3) * .28; const z = 4.1 + t * 1.5; const top = A.y + (B.y - A.y) * t; box(.05, top - Math.max(y0, .3), .05, white, x, (top + Math.max(y0, .3)) / 2, z, scene, false); }
    stringLights(null, A.clone().add(new V(0, .12, 0)), B.clone().add(new V(0, .12, 0)), .18, 'warm', 0);
    colliders.push({ type: 'box', x: s * 1.62, z: 4.9, hw: .12, hd: .8, rot: 0 });
    // planter + spiral topiary
    const px = s * 2.5, pz = 5.5;
    mesh(new THREE.CylinderGeometry(.42, .32, .55, 14), std(0x7a2e2a, { r: .7 }), px, .28, pz, scene);
    mesh(new THREE.CylinderGeometry(.4, .4, .06, 14), SNOW, px, .56, pz, scene, false);
    [[.42, .9], [.32, 1.5], [.22, 1.98]].forEach(([r, y]) => mesh(SPHERE, std(0x1e4d31, { r: 1, flat: true }), px, y, pz, scene).scale.setScalar(r));
    for (let i = 0; i < 40; i++) { const t = i / 40, a = t * PI * 2 * 4; const rr = .44 - t * .24; addBulb(new V(px + Math.cos(a) * rr, .7 + t * 1.45, pz + Math.sin(a) * rr), 'warm', { s: .7 }); }
    colliders.push({ type: 'circle', x: px, z: pz, r: .5 });
    SEATS.push({ pos: new V(s * .75, 0, 4.32), h: GAZ_TOP, rot: 0, name: 'the gazebo steps' });
  }
  colliders.push({ type: 'ring', x: 0, z: 0, r: 3.9, t: .22, gapA: 0, gapHalf: deg(19) });
  heightZones.push((x, z) => {
    if (Math.abs(x) < 1.5 && z >= 3.95 && z < 5.6) return GAZ_TOP * clamp(1 - (z - 3.95) / 1.55, 0, 1);
    return Math.hypot(x, z) < 4.0 ? GAZ_TOP : null;
  });
  const gl = new THREE.PointLight(0xffb870, 18, 15, 1.6); gl.position.set(0, eaveY - 1.3, 0); scene.add(gl);
  // pennant strings out to four lamps
  const pen = [], tri = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-.16, 0), new THREE.Vector2(.16, 0), new THREE.Vector2(0, -.4)]));
  for (const ad of [45, 135, 225, 315]) {
    const a = deg(ad), A = new V(Math.sin(a) * 5.0, eaveY + .15, Math.cos(a) * 5.0), B = new V(Math.sin(a) * 16.2, 3.95, Math.cos(a) * 16.2);
    const n = Math.round(A.distanceTo(B) / .5), line = [];
    for (let i = 0; i <= n; i++) { const t = i / n, p = A.clone().lerp(B, t); p.y -= 1.1 * 4 * t * (1 - t); line.push(p); if (i > 0 && i < n) pen.push({ p, r: a + PI / 2, c: i % 2 }); }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 40, .012, 4), DARK, 0, 0, 0, scene, false);
  }
  for (const c of [0, 1]) {
    const list = pen.filter(q => q.c === c), im = new THREE.InstancedMesh(tri, new THREE.MeshStandardMaterial({ color: c ? 0xe9b43a : 0xb01f2a, roughness: .8, side: THREE.DoubleSide }), list.length), m = new THREE.Matrix4();
    list.forEach((q, i) => { m.compose(q.p, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, q.r, 0)), new V(1, 1, 1)); im.setMatrixAt(i, m); }); scene.add(im);
  }
}

