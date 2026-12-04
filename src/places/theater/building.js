import * as THREE from 'three';
import { shop } from '../../world/kit.js';
import { SNOW, box, signMesh, signTex, std } from '../../core/materials.js';
import { stringLights } from '../../core/bulbs.js';
import { V } from '../../core/utils.js';

shop('theater', 129, { w: 8.5, d: 7, h: 6, color: 0x6a2a38, roof: 'flat', shop: true, pal: 'warm', extra: (g, f, o) => {
  const mq = new THREE.Group(); mq.position.set(0, 3.2, .8); f.add(mq);
  box(6.4, 1.2, 1.5, std(0x1d1a22, { r: .5, m: .3 }), 0, 0, 0, mq);
  box(6.5, .14, 1.6, SNOW, 0, .67, 0, mq, false);
  const tex = signTex([{ t: 'BLACK, WHITE & READ', size: 92, y: .36, ls: 6, color: '#1d1a22', family: 'Nunito', weight: 800 }, { t: 'HOLIDAY DOUBLE FEATURE · FREE COCOA', size: 48, y: .74, color: '#a8202b', family: 'Nunito', weight: 800 }], { bg: '#fff6e0', radius: 6 });
  signMesh(tex, 5.8, .95, mq, 0, 0, .76, .9);
  mq.updateMatrixWorld(true);
  stringLights(mq, new V(-3.1, .55, .8), new V(3.1, .55, .8), .3, 'warm', 0, { mode: 1 });
  stringLights(mq, new V(-3.1, -.55, .8), new V(3.1, -.55, .8), .3, 'warm', 0, { mode: 1, idx: 1 });
  for (const s of [-1, 1]) stringLights(mq, new V(s * 3.22, -.55, .8), new V(s * 3.22, .55, .8), .3, 'warm', 0, { mode: 1, idx: 2 });
} });
