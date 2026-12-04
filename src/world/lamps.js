import * as THREE from 'three';
import { scene } from '../core/engine.js';
import { BOWRED, DARK, GLOWTEX, SNOW, TORUS, WREATH, box, glow, mesh } from '../core/materials.js';
import { PI, V, deg } from '../core/utils.js';
import { colliders, lightSpots } from '../core/state.js';

/* ============================ LAMPS / BARE TREES / PINES ============================ */
export function lamp(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  mesh(new THREE.CylinderGeometry(.2, .26, .4, 8), DARK, 0, .2, 0, g);
  mesh(new THREE.CylinderGeometry(.07, .09, 3.3, 8), DARK, 0, 1.8, 0, g);
  box(.42, .08, .42, DARK, 0, 3.45, 0, g, false);
  mesh(new THREE.BoxGeometry(.3, .44, .3), glow(1.45, 1.0, .48), 0, 3.72, 0, g, false);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.04, .48, .04, DARK, sx * .17, 3.72, sz * .17, g, false);
  mesh(new THREE.ConeGeometry(.33, .32, 4), DARK, 0, 4.1, 0, g, false).rotation.y = PI / 4;
  mesh(new THREE.ConeGeometry(.24, .18, 4), SNOW, 0, 4.2, 0, g, false).rotation.y = PI / 4;
  mesh(TORUS, WREATH, 0, 2.5, 0, g, false).scale.set(.26, .26, .26);
  box(.2, .12, .06, BOWRED, 0, 2.27, .1, g, false);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ map: GLOWTEX, color: new THREE.Color(.34, .22, .1), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  pool.rotation.x = -PI / 2; pool.position.y = .04; g.add(pool);
  colliders.push({ type: 'circle', x, z, r: .3 });
  lightSpots.push({ pos: new V(x, 3.4, z), color: 0xffb066, int: 12 });
}
for (let i = 0; i < 12; i++) { const a = deg(15 + i * 30); lamp(Math.sin(a) * 16.2, Math.cos(a) * 16.2); }
for (const z of [30, 44, 58, 72, 86]) { lamp(4.6, z); lamp(-4.6, z + 7); }

