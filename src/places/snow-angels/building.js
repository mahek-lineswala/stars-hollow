// The snowy field by the Gilmores' drive: where Pippa challenges you to a snow-angel race
// (lie down, flap your arms and legs as fast as you can), then you lie back and watch the snow fall.
import * as THREE from 'three';
import { scene } from '../../core/engine.js';
import { colliders } from '../../core/state.js';
import { V, PI } from '../../core/utils.js';
import { person } from '../../characters/npcs.js';

export const ANGEL = new V(-59.5, 0, -1.5);

// the rival, in a green beanie, waiting in the field
export const PIPPA = person({ coat: 0x7a4a22, skin: 0xd9a27a, hair: 0x2a1a12, hat: 'beanie', hatC: 0x1f5a45, pom: 0xf4efe6, legs: 0x2a2f3a, scarf: 0xb3172b, mitts: 0x1f5a45 });
PIPPA.home = ANGEL.clone().add(new V(1.6, 0, 1.2)); PIPPA.g.position.copy(PIPPA.home); PIPPA.g.rotation.y = -PI / 2.4;
colliders.push({ type: 'circle', x: PIPPA.home.x, z: PIPPA.home.z, r: .4 });

// snow-angel imprints left in the snow (one shared texture, a few reused planes)
const angelTex = (() => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 10, 128, 128, 128); g.addColorStop(0, 'rgba(70,85,150,.85)'); g.addColorStop(1, 'rgba(80,95,160,.55)'); x.fillStyle = g;
  x.beginPath(); x.ellipse(128, 70, 26, 28, 0, 0, PI * 2); x.fill();                                   // head
  x.beginPath(); x.moveTo(128, 90); x.arc(128, 120, 120, -PI * .93, -PI * .07); x.closePath(); x.fill(); // wings (arm sweep)
  x.beginPath(); x.moveTo(128, 130); x.arc(128, 130, 118, PI * .22, PI * .78); x.closePath(); x.fill();  // skirt (leg sweep)
  x.beginPath(); x.ellipse(128, 140, 34, 60, 0, 0, PI * 2); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const imprints = [];
export function leaveAngel(pos, yaw, strength) {
  let m = imprints.length < 6 ? null : imprints.shift();
  if (!m) { m = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 2.05), new THREE.MeshBasicMaterial({ map: angelTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6 })); m.rotation.x = -PI / 2; m.userData.dynamic = true; m.renderOrder = 2; scene.add(m); }
  m.position.set(pos.x, .025, pos.z); m.rotation.z = yaw; m.material.opacity = .35 + .65 * Math.min(1, strength); imprints.push(m);
}
