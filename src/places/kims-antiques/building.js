import * as THREE from 'three';
import { SHOPS } from '../../world/kit.js';
import { box, mesh } from '../../core/materials.js';
import { shop } from '../../world/kit.js';
import { std } from '../../core/materials.js';
import { PI } from '../../core/utils.js';

shop('kims', 102, { w: 7.2, d: 6.8, h: 5.6, color: 0xd6b76a, roof: 'front', rh: 2.7, porch: true, shop: false, groundWins: [-2.3, 2.3], pal: 'warm', shutters: std(0x3b4d3a),
  sign: { lines: [{ t: "KIM'S ANTIQUES", size: 104, y: .52, ls: 4 }], bg: '#3a2f2a', border: '#c9a45a', y: 3.35, sw: 4.6, sh: .6 } });

// Rocking chair on the porch (rocks when you visit)
export const ROCKER = (() => {
  const K = SHOPS.kims, g = new THREE.Group(); g.position.set(-2.1, .5, K.d / 2 + 1.1); g.rotation.y = .5; K.group.add(g);
  const wood = std(0x6b4026, { r: .7 }), cush = std(0xb02a3a, { r: .9 });
  const rock = new THREE.Group(); g.add(rock); g.userData.dynamic = true;
  box(.6, .06, .55, wood, 0, .42, 0, rock); box(.56, .06, .5, cush, 0, .47, 0, rock, false);
  box(.6, .75, .06, wood, 0, .82, -.26, rock);
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.6, .03, 4, 16, .9), wood); r.rotation.set(0, PI / 2, PI * 1.5 - .45); r.position.set(s * .27, .62, .05); rock.add(r);
    for (const z of [-.2, .2]) box(.04, .38, .04, wood, s * .27, .22, z, rock, false); box(.05, .05, .5, wood, s * .3, .66, 0, rock, false); }
  return { g, rock };
})();
