import * as THREE from 'three';
import { scene } from '../core/engine.js';
import { GLOWTEX, GOLD, SPHERE, mesh } from '../core/materials.js';
import { $, V } from '../core/utils.js';
import { GAZ_TOP } from '../places/gazebo/building.js';
import { LUKES } from '../places/lukes/building.js';
import { SHOPS } from '../world/kit.js';
import { LORELAI } from '../places/gilmore-house/building.js';
import { BRIDGE_TOP } from '../places/pond/building.js';
import { SNOWMAN } from '../places/green/props.js';

/* ============================ ORNAMENTS (quest) ============================ */
export const ORN_COLORS = [0xd62839, 0xe9b949, 0x3fa7d6, 0x59c26a, 0xc86bd9, 0xf08a3c];
export const ornaments = [];
export function ornament(p, i) {
  const g = new THREE.Group(); g.position.copy(p); scene.add(g);
  const col = new THREE.Color(ORN_COLORS[i]);
  const ball = new THREE.Mesh(SPHERE, new THREE.MeshStandardMaterial({ color: col, metalness: .6, roughness: .22, emissive: col, emissiveIntensity: .55 })); ball.scale.setScalar(.27); g.add(ball);
  mesh(new THREE.CylinderGeometry(.07, .08, .1, 10), GOLD, 0, .3, 0, g, false);
  mesh(new THREE.TorusGeometry(.045, .015, 6, 12), GOLD, 0, .37, 0, g, false);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOWTEX, color: col, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.setScalar(1.8); g.add(halo);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.06, .35, 16, 10, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.y = 8; g.add(beam);
  ornaments.push({ g, base: p.y, found: false, col, i, t: 0 });
}
export const ornSpots = [
  new V(-1.4, GAZ_TOP + 1.0, -1.3),
  LUKES.orn.clone(),
  SHOPS.church.group.localToWorld(new V(-3.4, 1.0, SHOPS.church.d / 2 + 1.8)),
  LORELAI.group.localToWorld(new V(-3.6, 1.0, LORELAI.d / 2 + 4.4)),
  BRIDGE_TOP.clone().add(new V(0, 1.1, 0)),
  SNOWMAN.localToWorld(new V(1.3, 1.0, .6)),
];
ornSpots.forEach(ornament);
$('ornDots').innerHTML = ORN_COLORS.map(c => `<span class="o" style="color:#${c.toString(16).padStart(6, '0')}"></span>`).join('');

