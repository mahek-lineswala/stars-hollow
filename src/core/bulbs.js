import { G } from './state.js';
import * as THREE from 'three';
import { PI, R, V, clamp, pick, rand } from './utils.js';
import { camera, scene } from './engine.js';

/* ============================ LIGHT BULBS (instanced) ============================ */
export const bulbs = [];
export const PAL = {
  warm: [new THREE.Color(1.75, 1.2, .62), new THREE.Color(1.6, 1.12, .66)],
  white: [new THREE.Color(1.55, 1.42, 1.18)],
  multi: [new THREE.Color(2.1, .25, .22), new THREE.Color(.28, 1.7, .48), new THREE.Color(.36, .62, 2.2), new THREE.Color(2.0, 1.3, .25), new THREE.Color(1.9, .4, 1.45)],
  candy: [new THREE.Color(2.1, .25, .22), new THREE.Color(1.7, 1.55, 1.38)],
};
export function addBulb(p, pal = 'warm', o = {}) {
  bulbs.push({ p: p.clone(), c: pick(PAL[pal]).clone(), mode: o.mode || 0, ph: rand() * PI * 2, sp: R(1.2, 3.2), s: o.s || 1, group: o.group || 'town', order: o.order || 0, idx: o.idx || 0, on: o.group === 'tree' ? 0.03 : 1 });
}
export function stringLights(obj, a, b, spacing = 0.28, pal = 'warm', sag = 0.15, o = {}) {
  const A = a.clone(), B = b.clone(); if (obj) { obj.localToWorld(A); obj.localToWorld(B); }
  const n = Math.max(1, Math.round(A.distanceTo(B) / spacing));
  for (let i = (o.skipFirst ? 1 : 0); i <= n; i++) { const t = i / n; const p = A.clone().lerp(B, t); p.y -= sag * 4 * t * (1 - t); addBulb(p, pal, { ...o, idx: (o.idx || 0) + i }); }
}
export function scallops(obj, a, b, seg = 1.4, pal = 'warm', sag = 0.16, spacing = 0.22, o = {}) {
  const n = Math.max(1, Math.round(a.distanceTo(b) / seg));
  for (let i = 0; i < n; i++) stringLights(obj, a.clone().lerp(b, i / n), a.clone().lerp(b, (i + 1) / n), spacing, pal, sag, { ...o, skipFirst: i > 0 });
}
export let townBulbs, treeBulbs;
export function buildBulbs() {
  const geo = new THREE.SphereGeometry(0.05, 8, 6);
  const mk = list => {
    const im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff }), list.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new V();
    list.forEach((b, i) => { s.setScalar(b.s); m.compose(b.p, q, s); im.setMatrixAt(i, m); im.setColorAt(i, b.c); });
    im.instanceColor.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; scene.add(im); return { im, list };
  };
  townBulbs = mk(bulbs.filter(b => b.group === 'town'));
  treeBulbs = mk(bulbs.filter(b => b.group === 'tree'));
}
export const tmpC = new THREE.Color();
export function updateBulbs(t) {
  for (const B of [townBulbs, treeBulbs]) {
    const { im, list } = B;
    for (let i = 0; i < list.length; i++) {
      const b = list[i]; let k;
      if (b.mode === 1) k = ((Math.floor(t * G.chase) + b.idx) % 3 === 0) ? 1.25 : 0.3;
      else if (b.mode === 2) k = 1;
      else k = 0.72 + 0.28 * Math.sin(t * b.sp + b.ph);
      const dd = b.p.distanceTo(camera.position); const near = .28 + .72 * clamp((dd - 1.5) / 10, 0, 1);
      tmpC.copy(b.c).multiplyScalar(k * b.on * near); im.setColorAt(i, tmpC);
    }
    im.instanceColor.needsUpdate = true;
  }
}

