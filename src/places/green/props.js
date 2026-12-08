import * as THREE from 'three';
import { scene } from '../../core/engine.js';
import { BOWRED, DARK, SNOW, SPHERE, box, cylBetween, mesh, std } from '../../core/materials.js';
import { PI, V, deg } from '../../core/utils.js';
import { BARK } from '../../world/trees.js';
import { SEATS, colliders } from '../../core/state.js';

/* ============================ PROPS ============================ */
export function snowman(x, z, ry = 0) {
  // Built from nested groups so interactions can animate it (hop, wave, hat pop, blink).
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  const bodyG = new THREE.Group(); g.add(bodyG);
  const butt = new THREE.Group(); bodyG.add(butt);                 // the bottom snowball (its own pivot, so it can move)
  mesh(SPHERE, SNOW, 0, .55, 0, butt).scale.setScalar(.62);
  const mid = new THREE.Group(); mid.position.y = 1.35; bodyG.add(mid);
  mesh(SPHERE, SNOW, 0, 0, 0, mid).scale.setScalar(.45);
  for (let i = 0; i < 3; i++) mesh(SPHERE, DARK, 0, -.15 + i * .17, .43, mid, false).scale.setScalar(.045);
  mesh(new THREE.TorusGeometry(.3, .08, 8, 16), BOWRED, 0, .37, 0, mid, false).rotation.x = PI / 2;
  box(.16, .4, .06, BOWRED, .14, .17, .3, mid, false).rotation.z = .2;
  const arms = [];
  for (const s of [-1, 1]) { const ag = new THREE.Group(); ag.position.set(s * .35, .05, 0); mid.add(ag); mesh(cylBetween(new V(0, 0, 0), new V(s * .6, .45, 0), .035, .02, 5), BARK, 0, 0, 0, ag, false);
    mesh(cylBetween(new V(s * .45, .34, 0), new V(s * .62, .6, 0), .02, .012, 4), BARK, 0, 0, 0, ag, false); arms.push(ag); }
  const head = new THREE.Group(); head.position.y = 1.98; bodyG.add(head);
  mesh(SPHERE, SNOW, 0, 0, 0, head).scale.setScalar(.32);
  const nose = new THREE.Group(); nose.position.set(0, 0, .3); head.add(nose);
  mesh(new THREE.ConeGeometry(.06, .35, 8), std(0xe0701e), 0, 0, .15, nose, false).rotation.x = PI / 2;
  const eyes = [];
  for (const s of [-1, 1]) { const e = mesh(SPHERE, DARK, s * .11, .08, .28, head, false); e.scale.setScalar(.04); eyes.push(e); mesh(SPHERE, std(0xf2a0b0), s * .17, -.04, .26, head, false).scale.set(.05, .03, .02); }
  for (let i = 0; i < 5; i++) mesh(SPHERE, DARK, (i - 2) * .055, -.12 - Math.cos((i - 2) * .6) * .03 + .03, .29, head, false).scale.setScalar(.022);
  const hat = new THREE.Group(); hat.position.y = .28; head.add(hat);
  mesh(new THREE.CylinderGeometry(.28, .28, .04, 16), DARK, 0, 0, 0, hat, false);
  mesh(new THREE.CylinderGeometry(.19, .19, .36, 16), DARK, 0, .19, 0, hat, false);
  mesh(new THREE.CylinderGeometry(.195, .195, .07, 16), BOWRED, 0, .06, 0, hat, false);
  colliders.push({ type: 'circle', x, z, r: .6 });
  eyes.forEach(e => { e.userData.keep = true; });          // they blink, so they stay separate when the rest is baked
  g.userData = { bodyG, butt, mid, head, hat, nose, arms, eyes, dynamic: true, bakeAll: true };
  return g;
}
export const SNOWMAN = snowman(Math.sin(deg(100)) * 8.6, Math.cos(deg(100)) * 8.6, deg(100));
export const SNOWMAN2 = snowman(Math.sin(deg(262)) * 8.8, Math.cos(deg(262)) * 8.8, deg(262));   // the one who twerks
// (the snowman by the welcome sign now lives in places/welcome-sign/building.js)
export function bench(ang, r) {
  const a = deg(ang), x = Math.sin(a) * r, z = Math.cos(a) * r;
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = a + PI; scene.add(g);
  const wood = std(0x2f4a3a, { r: .8 });
  box(1.9, .08, .55, wood, 0, .48, 0, g); box(1.9, .5, .07, wood, 0, .78, -.26, g);
  box(1.9, .07, .5, SNOW, 0, .55, 0, g, false);
  for (const s of [-1, 1]) box(.08, .5, .5, DARK, s * .85, .25, 0, g);
  colliders.push({ type: 'box', x, z, hw: 1, hd: .35, rot: a + PI });
  for (const sx of [-.45, .45]) { if (ang === 82 && sx < 0) continue; SEATS.push({ pos: new V(x + Math.cos(a + PI) * sx, 0, z - Math.sin(a + PI) * sx), h: .5, rot: a + PI, name: 'the bench' }); }
}
for (const a of [45, 82, 128, 232, 278, 318]) bench(a, 13.9);

