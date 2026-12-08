// Keeping it smooth without touching how it looks:
//  - far-away small things (townsfolk, props, building interiors) are skipped when they're past the
//    fog, by moving them to a camera layer that isn't drawn (so it never fights game code that
//    toggles .visible)
import * as THREE from 'three';
import { camera, scene } from '../core/engine.js';

/* ---------------- distance culling ---------------- */
const CULL = 135;
let cands = null, cullT = 0;
const wp = new THREE.Vector3(), box = new THREE.Box3(), sph = new THREE.Sphere();
function collect() {
  cands = [];
  for (const o of scene.children) {
    if (o.isLight || o.isCamera || o.isInstancedMesh || o.isPoints || o.userData.noCull || o.matrixAutoUpdate === false) continue;
    box.setFromObject(o); if (box.isEmpty()) continue; box.getBoundingSphere(sph);
    if (sph.radius > 30) continue;                                   // big things (terrain, sky) always draw
    o.getWorldPosition(wp);
    cands.push({ o, r: sph.radius, off: sph.center.clone().sub(wp), out: false });
  }
}
function setLayer(o, out) { o.traverse(c => { if (c.isMesh || c.isSprite || c.isLine || c.isPoints) { if (out) c.layers.set(1); else c.layers.set(0); } }); }

/** Called once per frame from the loop, before rendering. */
export function perfTick() {
  // distance culling, a few times a second
  if (!cands) collect();
  if ((cullT += 1) % 12 === 0) for (const c of cands) {
    c.o.getWorldPosition(wp); wp.add(c.off);
    const out = wp.distanceTo(camera.position) > CULL + c.r;
    if (out !== c.out) { c.out = out; setLayer(c.o, out); }
  }
}
