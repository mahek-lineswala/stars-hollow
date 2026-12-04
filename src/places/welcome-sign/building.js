import * as THREE from 'three';
import { PI, V } from '../../core/utils.js';
import { scene } from '../../core/engine.js';
import { BOWRED, DARK, GOLD, SNOW, SPHERE, TORUS, WREATH, box, mesh, signMesh, signTex, std } from '../../core/materials.js';
import { LATTICE, wreath } from '../../world/kit.js';
import { addBulb, stringLights } from '../../core/bulbs.js';
import { colliders, lightSpots } from '../../core/state.js';
import { snowman } from '../green/props.js';

/* ---- welcome sign: the sign, a snowman family either side, and plenty of Christmas ---- */
export const SIGNPOS = new V(-6.2, 0, 81);
export const SIGN = (() => {
  const g = new THREE.Group(); g.position.copy(SIGNPOS); g.rotation.y = .45; scene.add(g); g.updateMatrixWorld(true);
  const L = (x, y, z) => g.localToWorld(new V(x, y, z));
  const white = std(0xf6f3ec);
  for (const s of [-1, 1]) { box(.32, 3.6, .32, white, s * 1.9, 1.8, 0, g); mesh(SPHERE, white, s * 1.9, 3.75, 0, g, false).scale.setScalar(.2); }
  box(3.9, .18, .4, white, 0, 3.5, 0, g);
  const lat = new THREE.MeshStandardMaterial({ map: LATTICE.clone(), roughness: .9 }); lat.map.repeat.set(2, 1); lat.map.needsUpdate = true;
  box(3.5, .7, .08, lat, 0, .5, 0, g, false); box(3.5, .5, .08, lat, 0, 3.08, 0, g, false);
  // the name in the same font as the title screen
  const tex = signTex([{ t: 'Stars Hollow', size: 190, y: .43, ls: 2, color: '#f1e8cf', family: '"SH Title", Fraunces, serif', weight: 400 }, { t: 'FOUNDED · 1779', size: 46, y: .8, ls: 12, color: '#e8cf8a', family: 'Nunito', weight: 800 }], { w: 1024, h: 420, bg: '#2a3b55', border: '#e9e1c8', radius: 10 });
  box(3.5, 1.6, .14, white, 0, 1.85, 0, g); signMesh(tex, 3.3, 1.4, g, 0, 1.85, .08, .5);
  for (const s of [-1, 1]) stringLights(g, new V(s * 2.08, .1, .2), new V(s * 2.08, 3.7, .2), .2, 'warm', 0);
  stringLights(g, new V(-2.08, 3.7, .2), new V(2.08, 3.7, .2), .2, 'warm', 0);

  /* Christmas: garland swag on the top beam, a wreath on top, bows on the posts */
  for (let i = 0; i < 18; i++) { const t = i / 17, x = -1.95 + t * 3.9, y = 3.32 - Math.sin(t * PI * 3) ** 2 * .22;
    mesh(SPHERE, WREATH, x, y, .24, g, false).scale.set(.15, .12, .12); if (i % 2) addBulb(L(x, y - .06, .36), 'multi', { s: .9 }); }
  wreath(g, 0, 4.05, .12, .36, true);
  for (const s of [-1, 1]) { box(.34, .18, .08, BOWRED, s * 1.9, 3.1, .2, g, false); for (const k of [-1, 1]) box(.08, .3, .05, BOWRED, s * 1.9 + k * .07, 2.9, .2, g, false).rotation.z = k * .3; }

  /* a snow drift for everyone to stand in */
  const sn = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 8, 0, PI * 2, 0, PI / 2), SNOW); sn.scale.set(5.6, .5, 1.6); g.add(sn);

  /* little decorated trees in planters at the posts */
  const miniTree = (x, z, s) => {
    const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); g.add(t);
    box(.6, .5, .6, std(0x7d2430, { r: .7 }), 0, .25, 0, t); box(.66, .08, .66, std(0xf6f3ec), 0, .52, 0, t, false);
    for (let i = 0; i < 3; i++) mesh(new THREE.ConeGeometry(.55 - i * .13, .7, 9), std(0x1e4a33, { r: .9, flat: true }), 0, .85 + i * .42, 0, t);
    mesh(new THREE.OctahedronGeometry(.1), std(0xffd36b, { e: 0xffb030, ei: 1.5 }), 0, 2.0, 0, t, false);
    for (let i = 0; i < 22; i++) { const k = i / 22, a = k * PI * 2 * 3.3, r = (.55 - k * .42); addBulb(L(x + Math.cos(a) * r * s, (.6 + k * 1.3) * s, z + Math.sin(a) * r * s), 'warm', { s: .7 }); }
  };
  miniTree(-2.45, .45, .9); miniTree(2.45, .45, .9);

  /* presents and candy canes in the snow */
  const PRES = [[0xc0262d, 0xe8cf8a], [0x2f5a45, 0xc0262d], [0x3b5a9a, 0xf6f3ec], [0xe8cf8a, 0x7d2430]];
  for (const [x, z, w, h, k, r] of [[-1.15, .7, .45, .38, 0, .3], [-.65, .85, .32, .28, 1, -.2], [.75, .8, .4, .34, 2, .15], [1.2, .62, .3, .45, 3, -.35], [.15, .95, .26, .22, 1, .6]]) {
    const p = new THREE.Group(); p.position.set(x, .24, z); p.rotation.y = r; g.add(p);
    box(w, h, w, std(PRES[k][0], { r: .6 }), 0, h / 2, 0, p, false); box(w + .02, h + .02, .07, std(PRES[k][1]), 0, h / 2, 0, p, false); box(.07, h + .02, w + .02, std(PRES[k][1]), 0, h / 2, 0, p, false);
    for (const s of [-1, 1]) mesh(TORUS, std(PRES[k][1]), s * .06, h + .05, 0, p, false).scale.set(.06, .06, .05);
  }
  const cane = (x, z, rot) => { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = rot; g.add(c);
    for (let i = 0; i < 6; i++) box(.06, .14, .06, i % 2 ? std(0xf6f3ec) : BOWRED, 0, .1 + i * .14, 0, c, false);
    const hook = new THREE.Mesh(new THREE.TorusGeometry(.1, .03, 6, 12, PI), std(0xf6f3ec)); hook.position.set(.1, .92, 0); c.add(hook); };
  cane(-3.1, 1.15, .3); cane(-.2, 1.3, -.6); cane(3.2, 1.2, 2.6);

  /* the snowman family: a big one on the right, little ones either side */
  const big = snowman(...xz(L(3.15, 0, .55)), .45 - .35);
  const small = [[-3.35, .25, .62, .5], [-2.75, 1.05, .5, .2], [3.85, -.25, .55, -.2], [4.05, .9, .45, -.5]].map(([x, z, s, r]) => {
    const m = snowman(...xz(L(x, 0, z)), .45 + r); m.scale.setScalar(s); return m; });
  // tiny scarves in different colours so the little ones aren't all the same
  small.forEach((m, i) => { const sc = [0x3b5a9a, 0x2f5a45, 0xe8cf8a, 0x6b3a5a][i]; m.userData.mid.children.filter(c => c.material === BOWRED).forEach(c => { c.material = std(sc, { r: .7 }); }); });
  colliders.pop(); colliders.pop(); colliders.pop(); colliders.pop();     // little ones are tiny: no colliders

  colliders.push({ type: 'box', x: SIGNPOS.x, z: SIGNPOS.z, hw: 2.1, hd: .35, rot: .45 });
  for (const s of [-1, 1]) { const c = L(s * 2.45, 0, .45); colliders.push({ type: 'circle', x: c.x, z: c.z, r: .4 }); }
  lightSpots.push({ pos: L(0, 2.6, 2.6), color: 0xffc07a, int: 12 }, { pos: L(3.2, 2.2, 2.0), color: 0xffd0a0, int: 6 });
  return { g, L, big, small };
})();
function xz(p) { return [p.x, p.z]; }
