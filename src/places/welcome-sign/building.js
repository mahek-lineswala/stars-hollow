import * as THREE from 'three';
import { PI, V } from '../../core/utils.js';
import { scene } from '../../core/engine.js';
import { SNOW, SPHERE, box, mesh, signMesh, signTex, std } from '../../core/materials.js';
import { LATTICE } from '../../world/kit.js';
import { stringLights } from '../../core/bulbs.js';
import { colliders, lightSpots } from '../../core/state.js';

/* ---- welcome sign ---- */
export const SIGNPOS = new V(-6.2, 0, 81);
{
  const g = new THREE.Group(); g.position.copy(SIGNPOS); g.rotation.y = .45; scene.add(g); g.updateMatrixWorld(true);
  const white = std(0xf6f3ec);
  for (const s of [-1, 1]) { box(.32, 3.6, .32, white, s * 1.9, 1.8, 0, g); mesh(SPHERE, white, s * 1.9, 3.75, 0, g, false).scale.setScalar(.2); }
  box(3.9, .18, .4, white, 0, 3.5, 0, g);
  const lat = new THREE.MeshStandardMaterial({ map: LATTICE.clone(), roughness: .9 }); lat.map.repeat.set(2, 1); lat.map.needsUpdate = true;
  box(3.5, .7, .08, lat, 0, .5, 0, g, false); box(3.5, .5, .08, lat, 0, 3.08, 0, g, false);
  const tex = signTex([{ t: 'STARS HOLLOW', size: 120, y: .42, ls: 8, color: '#e9e1c8' }, { t: 'FOUNDED · 1779', size: 50, y: .75, ls: 10, color: '#e9e1c8', family: 'Nunito', weight: 800 }], { w: 1024, h: 420, bg: '#2a3b55', border: '#e9e1c8', radius: 10 });
  box(3.5, 1.6, .14, white, 0, 1.85, 0, g); signMesh(tex, 3.3, 1.4, g, 0, 1.85, .08, .45);
  for (const s of [-1, 1]) stringLights(g, new V(s * 2.08, .1, .2), new V(s * 2.08, 3.7, .2), .2, 'warm', 0);
  stringLights(g, new V(-2.08, 3.7, .2), new V(2.08, 3.7, .2), .2, 'warm', 0);
  const sn = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, PI * 2, 0, PI / 2), SNOW); sn.scale.set(2.6, .55, 1.1); g.add(sn);
  colliders.push({ type: 'box', x: SIGNPOS.x, z: SIGNPOS.z, hw: 2.1, hd: .35, rot: .45 });
  lightSpots.push({ pos: new V(SIGNPOS.x + 1, 2.5, SIGNPOS.z + 2), color: 0xffc07a, int: 10 });
  // penguin-free zone ;)
}

