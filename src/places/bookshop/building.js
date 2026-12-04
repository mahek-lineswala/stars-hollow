import * as THREE from 'three';
import { SHOPS } from '../../world/kit.js';
import { mesh, box, std, SPHERE, DARK } from '../../core/materials.js';
import { PI, V } from '../../core/utils.js';
import { shop } from '../../world/kit.js';

shop('books', 49, { w: 6.5, d: 6.5, h: 6.2, color: 0x3d5878, roof: 'front', rh: 2.6, shop: true, pal: 'warm', roofColor: 0x2e2f3a,
  sign: { lines: [{ t: 'Stars Hollow Books', size: 110, y: .5, style: 'italic' }], bg: '#f3ead6', border: '#3d5878', sw: 5.2 }, extra: (g, f) => {} });

// The bookshop cat, curled up on the doorstep (animated by interaction.js)
export const CAT = (() => {
  const B = SHOPS.books, g = new THREE.Group(); B.group.add(g); g.position.set(-.95, .2, B.d / 2 + .45);
  const fur = std(0xd9893a, { r: 1 }), wht = std(0xf4efe6, { r: 1 });
  const body = mesh(SPHERE, fur, 0, .15, 0, g); body.scale.set(.17, .14, .26);
  mesh(SPHERE, wht, 0, .12, .12, g, false).scale.set(.1, .09, .08);
  const head = new THREE.Group(); head.position.set(0, .3, .2); g.add(head);
  mesh(SPHERE, fur, 0, 0, 0, head).scale.setScalar(.12);
  for (const s of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(.045, .09, 4), fur, s * .065, .1, 0, head, false); e.rotation.z = -s * .25; mesh(SPHERE, std(0x2f5d2f), s * .045, .02, .1, head, false).scale.set(.022, .028, .01); }
  mesh(SPHERE, std(0xe88a9a), 0, -.02, .115, head, false).scale.setScalar(.015);
  const tail = new THREE.Group(); tail.position.set(0, .12, -.22); g.add(tail);
  mesh(new THREE.CapsuleGeometry(.03, .3, 4, 6), fur, 0, .12, -.08, tail, false).rotation.x = -.6;
  return { g, head, tail, body };
})();
