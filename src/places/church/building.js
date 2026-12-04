import * as THREE from 'three';
import { shop, SHOPS } from '../../world/kit.js';
import { GLASS_LIT, GOLD, PLANE, SNOW, SPHERE, box, mesh, std } from '../../core/materials.js';
import { PI, V } from '../../core/utils.js';
import { stringLights } from '../../core/bulbs.js';
import { occluders } from '../../core/state.js';

shop('church', 155, { w: 8, d: 11, h: 7.2, color: 0xf4f1ea, roof: 'front', rh: 3.6, noDoor: false, doorW: 1.9, doorColor: 0x8c2c2c, pal: 'white', roofColor: 0x40434f, groundWins: [-2.6, 2.6],
  extra: (g, f, o) => {
    const t = new THREE.Group(); t.position.set(0, o.h, o.d / 2 - 1.5); g.add(t);
    box(2.6, o.rh + 2.4, 2.6, std(0xf4f1ea), 0, (o.rh + 2.4) / 2, 0, t);
    const by = o.rh + 2.4; box(2.9, .25, 2.9, std(0xf4f1ea), 0, by + .1, 0, t);
    for (const a of [-1, 1]) for (const b of [-1, 1]) box(.38, 1.8, .38, std(0xf4f1ea), a * .86, by + 1.1, b * .86, t);
    const bl = new THREE.PointLight(0xffc48a, 4, 4, 1.5); bl.position.set(0, by + 1.4, 0); t.add(bl);
    box(2.4, .2, 2.4, std(0xf4f1ea), 0, by + 2.1, 0, t);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(1.5, 5.2, 4), std(0x40434f)); sp.rotation.y = PI / 4; sp.position.y = by + 4.75; sp.castShadow = true; t.add(sp);
    const ss = new THREE.Mesh(new THREE.ConeGeometry(.75, 2.6, 4), SNOW); ss.rotation.y = PI / 4; ss.position.y = by + 4.75 + 1.32; t.add(ss);
    mesh(SPHERE, GOLD, 0, by + 7.45, 0, t, false).scale.setScalar(.16);
    t.updateMatrixWorld(true);
    for (const c of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) stringLights(t, new V(c[0] * 1.08, by + 2.2, c[1] * 1.08), new V(0, by + 7.3, 0), .3, 'white', 0);
    const rw = new THREE.Mesh(new THREE.CircleGeometry(.55, 24), GLASS_LIT[0]); rw.position.set(0, o.h + 1.0, .03); f.add(rw);
    const bellPts = [[.42, 0], [.38, .05], [.29, .15], [.23, .3], [.21, .46], [.15, .56], [.07, .6], [0, .61]].map(([x, y]) => new THREE.Vector2(x, y));
    const bell = new THREE.Mesh(new THREE.LatheGeometry(bellPts, 18), new THREE.MeshStandardMaterial({ color: 0x9a7a3a, metalness: .85, roughness: .35, side: THREE.DoubleSide }));
    const piv = new THREE.Group(); piv.position.set(0, by + 1.75, 0); t.add(piv); bell.position.y = -.62; piv.add(bell); o.bell = piv; piv.userData.dynamic = true;
    occluders.push(t.children[0]);
  } });
