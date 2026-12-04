import * as THREE from 'three';
import { PI, V, deg, pick, rand } from '../core/utils.js';
import { BOWRED, DARK, GLASS_DARK, GLASS_LIT, GOLD, PLANE, SHOPWIN, SNOW, SPHERE, TORUS, WREATH, box, canvasTex, mesh, signMesh, signTex, std } from '../core/materials.js';
import { addBulb, scallops, stringLights } from '../core/bulbs.js';
import { scene } from '../core/engine.js';
import { colliders, lightSpots, occluders } from '../core/state.js';

/* ============================ BUILDING KIT ============================ */
export function face(g, where, w, d) {
  const f = new THREE.Group();
  if (where === 'front') f.position.set(0, 0, d / 2);
  if (where === 'right') { f.position.set(w / 2, 0, 0); f.rotation.y = PI / 2; }
  if (where === 'left') { f.position.set(-w / 2, 0, 0); f.rotation.y = -PI / 2; }
  g.add(f); f.updateMatrixWorld(true); return f;
}
export function wreath(parent, x, y, z, r = 0.3, lights = true) {
  mesh(TORUS, WREATH, x, y, z, parent, false).scale.set(r, r, r * 0.8);
  box(r * .55, r * .3, .06, BOWRED, x, y - r * .95, z + .07, parent, false);
  box(r * .12, r * .55, .05, BOWRED, x - r * .14, y - r * 1.3, z + .06, parent, false).rotation.z = .25;
  box(r * .12, r * .55, .05, BOWRED, x + r * .14, y - r * 1.3, z + .06, parent, false).rotation.z = -.25;
  for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; const p = new V(x + Math.cos(a) * r * 1.05, y + Math.sin(a) * r * 1.05, z + .1); parent.localToWorld(p); if (lights) addBulb(p, 'warm', { s: .7 }); }
}
export function windowAt(f, x, y, w, h, o = {}) {
  const trim = o.trim || std(0xf4efe6);
  box(w + .18, h + .18, .08, trim, x, y, .03, f, false);
  const lit = rand() < (o.lit ?? .78);
  const gl = new THREE.Mesh(PLANE, lit ? (o.shop ? pick(SHOPWIN) : pick(GLASS_LIT)) : GLASS_DARK); gl.scale.set(w, h, 1); gl.position.set(x, y, .075); f.add(gl);
  if (!o.shop) { box(.05, h, .03, DARK, x, y, .09, f, false); box(w, .05, .03, DARK, x, y + h * .1, .09, f, false); }
  box(w + .32, .08, .24, trim, x, y - h / 2 - .1, .1, f, false);
  box(w + .26, .07, .2, SNOW, x, y - h / 2 - .03, .12, f, false);
  if (o.shutters) { box(w * .42, h + .1, .05, o.shutters, x - w / 2 - w * .26, y, .05, f, false); box(w * .42, h + .1, .05, o.shutters, x + w / 2 + w * .26, y, .05, f, false); }
  if (lit && o.candle && rand() < .75) {
    box(.07, .26, .07, std(0xf5efe0), x, y - h / 2 + .16, .1, f, false);
    const p = new V(x, y - h / 2 + .34, .12); f.localToWorld(p); addBulb(p, 'warm', { s: 1.1, mode: 2 });
  }
  if (o.wreath && rand() < (o.wreathChance ?? .5)) wreath(f, x, y + .05, .14, Math.min(w, h) * .3, false);
}
export function door(f, x, w = 1.15, h = 2.35, color = 0x5b2328, o = {}) {
  const trim = o.trim || std(0xf4efe6);
  box(w + .3, h + .2, .1, trim, x, h / 2 + .1, .04, f);
  box(w, h, .08, std(color, { r: .6 }), x, h / 2, .08, f, false);
  const gl = new THREE.Mesh(PLANE, GLASS_LIT[2]); gl.scale.set(w * .55, h * .3, 1); gl.position.set(x, h * .72, .13); f.add(gl);
  box(.08, .08, .06, GOLD, x + w * .35, h * .45, .14, f, false);
  box(w + .9, .18, .9, std(0x8a8c96), x, .09, .45, f);
  wreath(f, x, h * .72, .2, .3);
  for (const s of [-1, 1]) { // door lanterns
    box(.16, .26, .16, DARK, x + s * (w / 2 + .42), h * .78, .14, f, false);
    const p = new V(x + s * (w / 2 + .42), h * .78, .24); f.localToWorld(p); addBulb(p, 'warm', { s: 1.15, mode: 2 });
  }
}

export function building(o) {
  const g = new THREE.Group(); g.position.set(o.x, 0, o.z); g.rotation.y = o.rot; scene.add(g); g.updateMatrixWorld(true);
  const { w, d, h } = o;
  const wall = std(o.color, { r: .9 }), trim = std(o.trim ?? 0xf4efe6), roofM = std(o.roofColor ?? 0x3d3f4c, { r: .8 });
  occluders.push(box(w, h, d, wall, 0, h / 2, 0, g));
  box(w + .14, .4, d + .14, std(0x5f5c66), 0, .2, 0, g);
  for (const s of [-1, 1]) box(.2, h, .2, trim, s * w / 2, h / 2, d / 2, g, false);
  const pal = o.pal || 'warm';
  const front = face(g, 'front', w, d);
  let eaveY = h;
  if (o.roof === 'front') {
    const rh = o.rh ?? w * .4, ov = .35, a = Math.atan2(rh, w / 2), L = Math.hypot(w / 2, rh) + ov;
    const sh = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, rh)]);
    const pg = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }); pg.translate(0, 0, -d / 2);
    occluders.push(mesh(pg, wall, 0, h, 0, g));
    for (const s of [-1, 1]) {
      const c = new V(s * w / 4, h + rh / 2, 0).add(new V(s * Math.cos(a), -Math.sin(a), 0).multiplyScalar(ov / 2)).add(new V(-s * Math.sin(a) * .09, Math.cos(a) * .09, 0));
      const slab = box(L, .17, d + ov * 2, roofM, c.x, c.y, 0, g); slab.rotation.z = -s * a;
      const sn = box(L * .96, .14, d + ov * 2 - .1, SNOW, c.x - s * Math.sin(a) * .15, c.y + Math.cos(a) * .15, 0, g, false); sn.rotation.z = -s * a;
      box(.14, .12, d + ov * 2, trim, c.x, c.y, 0, g, false).rotation.z = -s * a;
      // edge lights on gable front
      const eave = new V(s * (w / 2 + Math.cos(a) * ov), h - Math.sin(a) * ov + .12, d / 2 + ov + .02), ridge = new V(0, h + rh + .26, d / 2 + ov + .02);
      stringLights(g, eave, ridge, .26, pal, 0);
    }
    windowAt(front, 0, h + rh * .38, .7, .75, { lit: .9 });
    if (o.eaveScallops) scallops(g, new V(-w / 2, h - .1, d / 2 + .3), new V(w / 2, h - .1, d / 2 + .3), 1.3, pal, .18);
  } else if (o.roof === 'side') {
    const rh = o.rh ?? d * .36, ov = .4, a = Math.atan2(rh, d / 2), L = Math.hypot(d / 2, rh) + ov;
    const sh = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rh)]);
    const pg = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }); pg.translate(0, 0, -w / 2); pg.rotateY(PI / 2);
    occluders.push(mesh(pg, wall, 0, h, 0, g));
    for (const s of [-1, 1]) {
      const c = new V(0, h + rh / 2, s * d / 4).add(new V(0, -Math.sin(a), s * Math.cos(a)).multiplyScalar(ov / 2)).add(new V(0, Math.cos(a) * .09, s * Math.sin(a) * .09));
      const slab = box(w + ov * 2, .17, L, roofM, 0, c.y, c.z, g); slab.rotation.x = s * a;
      const sn = box(w + ov * 2 - .1, .14, L * .96, SNOW, 0, c.y + Math.cos(a) * .15, c.z + s * Math.sin(a) * .15, g, false); sn.rotation.x = s * a;
    }
    eaveY = h - Math.sin(a) * ov;
    scallops(g, new V(-w / 2 - ov, eaveY - .05, d / 2 + Math.cos(a) * ov), new V(w / 2 + ov, eaveY - .05, d / 2 + Math.cos(a) * ov), 1.35, pal, .2);
    if (o.dormers) for (const dx of o.dormers) {
      const dg = new THREE.Group(); dg.position.set(dx, h + rh * .3, d / 4 + .1); g.add(dg);
      box(1.2, 1.1, 1.4, wall, 0, .4, 0, dg); const dr = new THREE.Mesh(new THREE.ConeGeometry(1.05, .7, 4, 1), roofM); dr.rotation.y = PI / 4; dr.position.y = 1.3; dr.scale.z = 1.1; dg.add(dr);
      const dsn = new THREE.Mesh(new THREE.ConeGeometry(.8, .45, 4, 1), SNOW); dsn.rotation.y = PI / 4; dsn.position.y = 1.45; dg.add(dsn);
      dg.updateMatrixWorld(true); const df = face(dg, 'front', 1.2, 1.4); windowAt(df, 0, .45, .55, .7, { lit: .95, candle: true });
    }
  } else { // flat w/ cornice
    box(w, .9, d, wall, 0, h + .45, 0, g);
    box(w + .5, .28, d + .5, trim, 0, h + .9, 0, g);
    box(w + .1, .12, d + .1, std(0x8a5a44), 0, h + .3, d / 2 + .05, g, false);
    box(w + .35, .2, d + .35, SNOW, 0, h + 1.12, 0, g, false);
    scallops(g, new V(-w / 2 - .25, h + .74, d / 2 + .3), new V(w / 2 + .25, h + .74, d / 2 + .3), 1.3, pal, .22);
  }
  // facade
  const dx = o.doorX ?? 0;
  if (!o.noDoor) door(front, dx, o.doorW || 1.15, 2.35, o.doorColor ?? 0x5b2328, { trim });
  if (o.shop) {
    const sw = Math.min(2.6, (w / 2 - .9 - Math.abs(dx)) - .5);
    if (sw > .6) for (const s of [-1, 1]) windowAt(front, dx + s * (1.0 + sw / 2 + .25), 1.55, sw, 1.7, { shop: true, lit: 1, trim });
  } else if (o.groundWins) for (const gx of o.groundWins) windowAt(front, gx, 1.45, .9, 1.35, { trim, candle: true, shutters: o.shutters, wreath: o.wreaths, wreathChance: .8 });
  if (h > 4.6) {
    const n = Math.max(2, Math.floor(w / 2.1)), y2 = h > 6 ? 4.25 : 3.75;
    for (let i = 0; i < n; i++) windowAt(front, -w / 2 + w * (i + .5) / n, y2, .85, 1.15, { trim, candle: !o.shop, shutters: o.shutters, wreath: o.wreaths });
  }
  for (const side of ['left', 'right']) { const f = face(g, side, w, d); const n = Math.max(1, Math.floor(d / 3)); for (let i = 0; i < n; i++) { windowAt(f, -d / 2 + d * (i + .5) / n, 1.5, .85, 1.2, { trim, lit: .5 }); if (h > 4.6) windowAt(f, -d / 2 + d * (i + .5) / n, h > 6 ? 4.25 : 3.75, .85, 1.15, { trim, lit: .55 }); } }
  if (o.sign) {
    const tex = signTex(o.sign.lines, o.sign);
    const sw = o.sign.sw || Math.min(w * .82, 7), shh = o.sign.sh || .72, sy = o.sign.y || 2.95;
    box(sw + .2, shh + .2, .1, trim, 0, sy, .06, front, false);
    signMesh(tex, sw, shh, front, 0, sy, .12, .5);
  }
  if (o.awning) {
    const aw = box(w * .92, .07, 1.25, std(o.awning, { r: .9 }), 0, 2.62, .55, front); aw.rotation.x = .38;
    const sn = box(w * .9, .06, 1.2, SNOW, 0, 2.69, .56, front, false); sn.rotation.x = .38;
    box(w * .92, .22, .04, std(o.awning), 0, 2.32, 1.12, front, false);
    scallops(front, new V(-w * .46, 2.24, 1.16), new V(w * .46, 2.24, 1.16), 1.1, pal, .12);
  }
  if (o.porch) {
    const pd = 2.3;
    box(w + .4, .5, pd, std(0xd8d2c6), 0, .25, pd / 2, front);
    box(w + .2, .48, .04, new THREE.MeshStandardMaterial({ map: LATTICE, color: 0xffffff, roughness: .9 }), 0, .25, pd + .01, front, false);
    box(w + .8, .16, pd + .4, std(o.roofColor ?? 0x3d3f4c), 0, 2.85, pd / 2, front).rotation.x = -.08;
    box(w + .75, .1, pd + .35, SNOW, 0, 2.97, pd / 2, front, false).rotation.x = -.08;
    const posts = [-w / 2, -w / 6, w / 6, w / 2];
    for (const px of posts) { box(.2, 2.35, .2, trim, px, 1.65, pd - .1, front); wreath(front, px, 2.2, pd + .03, .2, false); }
    for (let i = 0; i < posts.length - 1; i++) if (i !== 1) { box(Math.abs(posts[i + 1] - posts[i]), .1, .1, trim, (posts[i] + posts[i + 1]) / 2, 1.4, pd - .1, front, false); box(Math.abs(posts[i + 1] - posts[i]), .06, .12, SNOW, (posts[i] + posts[i + 1]) / 2, 1.48, pd - .1, front, false);
      const n = 7; for (let k = 1; k < n; k++) box(.05, .82, .05, trim, posts[i] + (posts[i + 1] - posts[i]) * k / n, .97, pd - .1, front, false); }
    for (let k = 0; k < 3; k++) box(1.8, .16, .35, std(0x8a8c96), 0, .42 - k * .16, pd + .2 + k * .32, front);
    scallops(front, new V(-w / 2 - .3, 2.72, pd + .2), new V(w / 2 + .3, 2.72, pd + .2), 1.15, o.porchPal || pal, .18);
    for (const s of [-1, 1]) { const pp = new THREE.Group(); pp.position.set(s * 1.4, .5, pd - .5); front.add(pp); mesh(new THREE.CylinderGeometry(.22, .16, .3, 10), std(0x7b3b2a), 0, .15, 0, pp, false); mesh(SPHERE, std(0xb0182a, { r: .7 }), 0, .42, 0, pp, false).scale.set(.32, .2, .32); }
  }
  if (o.extra) o.extra(g, front, o);
  const pd = o.porch ? 2.5 : 0;
  const cw = g.localToWorld(new V(0, 0, pd / 2));
  colliders.push({ type: 'box', x: cw.x, z: cw.z, hw: w / 2 + .15, hd: (d + pd) / 2 + .15, rot: o.rot });
  const lp = g.localToWorld(new V(dx, 2.6, d / 2 + pd + 1.4)); lightSpots.push({ pos: lp, color: 0xffb46a, int: 14 });
  o.group = g; o.doorWorld = g.localToWorld(new V(dx, 0, d / 2 + pd + 2.2));
  return o;
}
export const LATTICE = canvasTex(256, 64, (x, w, h) => {
  x.fillStyle = '#2b2a36'; x.fillRect(0, 0, w, h); x.strokeStyle = '#f2eee6'; x.lineWidth = 5;
  for (let i = -h; i < w + h; i += 22) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke(); x.beginPath(); x.moveTo(i + h, 0); x.lineTo(i, h); x.stroke(); }
});
LATTICE.wrapS = LATTICE.wrapT = THREE.RepeatWrapping; LATTICE.repeat.set(6, 1);

/* ============================ TOWN SQUARE SHOPS ============================ */
export function onRing(ang, d) { const a = deg(ang), r = 25.4 + d / 2; return { x: Math.sin(a) * r, z: Math.cos(a) * r, rot: a + PI }; }
export const SHOPS = {}; export let _G_SIGN_SWING;
export function shop(id, ang, o) { const p = onRing(ang, o.d); SHOPS[id] = building({ ...o, ...p, id }); return SHOPS[id]; }

/* ============================ MAIN STREET HOUSES ============================ */
export function house(x, z, side, o) {
  const rot = side > 0 ? -PI / 2 : PI / 2;
  return building({ x, z, rot, w: 8, d: 8, h: 5.6, roof: 'front', rh: 3, groundWins: [-2.4, 2.4], wreaths: true, doorX: 0, ...o });
}
