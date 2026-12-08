import * as THREE from 'three';
import { scene } from '../core/engine.js';
import { DARK, GOLD, SPHERE, box, cylBetween, glow, mesh, std } from '../core/materials.js';
import { PI, V } from '../core/utils.js';

/* ============================ SLEIGH ============================ */
/** Build a sleigh + horse. riders: false leaves the back seat empty (for the player). */
export function makeSleigh({ riders = true } = {}) {
  const sleigh = { g: new THREE.Group(), legs: [] };
  const g = sleigh.g; scene.add(g); g.userData.dynamic = true; g.userData.bakeAll = true;
  const red = std(0x9e1c24, { r: .45, m: .2 }), brown = std(0x5a3622, { r: .8 }), dark = std(0x2a1d18, { r: .9 });
  // sleigh body (behind, local -z)
  const sb = new THREE.Group(); sb.position.z = -2.2; g.add(sb);
  box(1.5, .55, 2.2, red, 0, .85, 0, sb); box(1.5, .9, .18, red, 0, 1.25, -1.05, sb); box(1.5, .45, .18, red, 0, 1.05, 1.05, sb);
  box(1.42, .12, 1.3, std(0x1f4a35), 0, 1.2, -.3, sb); box(1.4, .5, .15, std(0x2f5a45), 0, 1.45, -.85, sb);
  for (const s of [-1, 1]) {
    const c = new THREE.CatmullRomCurve3([new V(s * .6, .38, -1.2), new V(s * .6, .3, .6), new V(s * .6, .5, 1.3), new V(s * .6, .9, 1.45)]);
    mesh(new THREE.TubeGeometry(c, 20, .05, 6), GOLD, 0, 0, 0, sb, false);
    box(.06, .45, .06, GOLD, s * .6, .6, -.6, sb, false); box(.06, .45, .06, GOLD, s * .6, .6, .6, sb, false);
    box(.14, .2, .14, DARK, s * .8, 1.55, 1.05, sb, false);
    const lp = new THREE.Mesh(SPHERE, glow(2.8, 1.8, .7)); lp.scale.setScalar(.09); lp.position.set(s * .8, 1.55, 1.05); sb.add(lp);
  }
  // riders (generic, bundled up)
  const rider = (x, coat, hatH) => {
    mesh(new THREE.CapsuleGeometry(.24, .35, 4, 10), std(coat), x, 1.65, -.45, sb);
    mesh(SPHERE, std(0xf0c9a8), x, 2.15, -.45, sb, false).scale.setScalar(.18);
    mesh(new THREE.CylinderGeometry(.17, .19, hatH, 12), DARK, x, 2.32 + hatH / 2 - .05, -.45, sb, false);
  };
  if (riders) { rider(-.35, 0x2b3a5a, .32); rider(.35, 0x6b2a3a, .1); }
  mesh(new THREE.CapsuleGeometry(.24, .35, 4, 10), std(0x1d2230), 0, 1.75, .6, sb);
  mesh(SPHERE, std(0xf0c9a8), 0, 2.25, .6, sb, false).scale.setScalar(.18);
  mesh(new THREE.CylinderGeometry(.16, .16, .38, 12), DARK, 0, 2.5, .6, sb, false);
  mesh(new THREE.CylinderGeometry(.28, .28, .03, 12), DARK, 0, 2.33, .6, sb, false);
  // shafts
  for (const s of [-1, 1]) mesh(cylBetween(new V(s * .55, 1.0, -1.0), new V(s * .55, 1.25, 1.2), .03, .03), brown, 0, 0, 0, g, false);
  // horse (front, local +z)
  const h = new THREE.Group(); h.position.z = .6; g.add(h); sleigh.horse = h;
  const coat = std(0x5c3a26, { r: .7 });
  mesh(new THREE.CapsuleGeometry(.4, 1.1, 6, 12), coat, 0, 1.5, 0, h).rotation.x = PI / 2;
  const neck = mesh(new THREE.CapsuleGeometry(.22, .6, 4, 10), coat, 0, 2.05, .85, h); neck.rotation.x = .7;
  const head = box(.3, .32, .7, coat, 0, 2.45, 1.25, h); head.rotation.x = .35;
  box(.12, .5, .5, dark, 0, 2.25, .75, h, false).rotation.x = .7;
  for (const s of [-1, 1]) box(.07, .18, .06, coat, s * .1, 2.68, 1.05, h, false);
  mesh(new THREE.TorusGeometry(.33, .07, 8, 16), red, 0, 1.85, .65, h, false).rotation.x = .9;
  for (let i = 0; i < 6; i++) { const a = PI + (i / 5 - .5) * 2.2; mesh(SPHERE, GOLD, Math.sin(a) * .36, 1.85 + Math.cos(a) * .2, .55 + Math.cos(a) * .2, h, false).scale.setScalar(.06); }
  box(.8, .08, .7, red, 0, 1.92, -.05, h, false);
  mesh(cylBetween(new V(0, 1.55, -.75), new V(0, .85, -1.0), .07, .03), dark, 0, 0, 0, h, false);
  for (const [lx, lz] of [[-.22, .5], [.22, .5], [-.22, -.5], [.22, -.5]]) {
    const leg = new THREE.Group(); leg.position.set(lx, 1.25, lz); h.add(leg);
    mesh(new THREE.CylinderGeometry(.07, .06, 1.1, 6), coat, 0, -.55, 0, leg); box(.14, .14, .16, dark, 0, -1.12, .02, leg, false);
    sleigh.legs.push(leg);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return sleigh;
}

// The sleigh that circles the square.
export const sleigh = Object.assign(makeSleigh(), { s: 1.2, r: 19.5 });
