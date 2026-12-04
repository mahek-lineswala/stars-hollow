import * as THREE from 'three';
import { scene } from '../../core/engine.js';
import { GLOWTEX, SNOW, SPHERE, box, mesh, std } from '../../core/materials.js';
import { PI, R, V, clamp, pick } from '../../core/utils.js';
import { addBulb } from '../../core/bulbs.js';
import { colliders } from '../../core/state.js';

/* ============================ BIG TREE ============================ */
export const TREE = { x: 0, z: -10.5 };
export let treeLight, starMat, starHalo;
{
  const g = new THREE.Group(); g.position.set(TREE.x, 0, TREE.z); scene.add(g); g.updateMatrixWorld(true);
  mesh(new THREE.CylinderGeometry(.35, .45, 1.2, 8), std(0x4a3222), 0, .6, 0, g);
  const green = std(0x1b4a33, { r: .95, flat: true });
  const tiers = 5; const tierY = i => .9 + i * 1.5;
  for (let i = 0; i < tiers; i++) {
    const r = 3.3 - i * .6, h = 2.7, y = tierY(i) + h / 2;
    mesh(new THREE.ConeGeometry(r, h, 11), green, 0, y, 0, g).rotation.y = i;
    mesh(new THREE.ConeGeometry(r * .5, h * .42, 11), SNOW, 0, y + h * .29 + .03, 0, g, false).rotation.y = i;
  }
  const topY = tierY(tiers - 1) + 2.7;
  const radiusAt = y => { const i = clamp(Math.floor((y - .9) / 1.5), 0, tiers - 1); const base = tierY(i); const r = 3.3 - i * .6; return r * (1 - (y - base) / 2.7) + .06; };
  // ornaments
  const ornM = [std(0xb3172b, { r: .25, m: .6 }), std(0xd8a838, { r: .25, m: .8 }), std(0xc9ced8, { r: .2, m: .9 }), std(0x1f5ca8, { r: .25, m: .6 })];
  for (let i = 0; i < 60; i++) { const y = R(1.2, topY - 1.2), a = R(0, PI * 2), rr = radiusAt(y) * .92; mesh(SPHERE, pick(ornM), Math.cos(a) * rr, y, Math.sin(a) * rr, g, false).scale.setScalar(R(.1, .17)); }
  // spiral bulbs (unlit until the quest is done)
  const N = 380;
  for (let i = 0; i < N; i++) { const t = i / N, y = 1.1 + t * (topY - 1.6), a = t * PI * 2 * 11; const rr = radiusAt(y) * .98; addBulb(new V(TREE.x + Math.cos(a) * rr, y, TREE.z + Math.sin(a) * rr), 'multi', { group: 'tree', order: t, s: 1.25 }); }
  // star
  const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .22 : .55, a = i / 10 * PI * 2 + PI / 2; const px = Math.cos(a) * r, py = Math.sin(a) * r; i ? sh.lineTo(px, py) : sh.moveTo(px, py); }
  starMat = new THREE.MeshStandardMaterial({ color: 0xe6b84a, metalness: .6, roughness: .3, emissive: 0xffc860, emissiveIntensity: 0 });
  const star = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .14, bevelEnabled: true, bevelSize: .03, bevelThickness: .03 }), starMat); star.position.set(0, topY + .35, -.07); g.add(star);
  starHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOWTEX, color: 0xffd080, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  starHalo.scale.setScalar(4); starHalo.position.set(0, topY + .35, 0); g.add(starHalo);
  // gifts
  const gc = [0xb3172b, 0x1f6b45, 0xe9d8b4, 0x2a4f8f, 0xd9a93e];
  for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2 + .3, rr = 2.9, s = R(.45, .8); const gb = box(s, s * R(.7, 1), s, std(gc[i % 5], { r: .6 }), Math.cos(a) * rr, s / 2, Math.sin(a) * rr, g); gb.rotation.y = R(0, PI);
    box(s + .02, s * .12, s * .16 + .02, std(gc[(i + 2) % 5]), Math.cos(a) * rr, s * .5, Math.sin(a) * rr, g, false).rotation.y = gb.rotation.y; }
  colliders.push({ type: 'circle', x: TREE.x, z: TREE.z, r: 3.25 });
  treeLight = new THREE.PointLight(0xffb070, 0, 22, 1.4); treeLight.position.set(TREE.x, 4, TREE.z + 3); scene.add(treeLight);
  TREE.topY = topY;
}

