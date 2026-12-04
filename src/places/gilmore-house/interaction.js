import { V } from '../../core/utils.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, visit, doorGlow, onEnd } from '../../interactions/helpers.js';
import * as THREE from 'three';
import { LORELAI as B } from './building.js';
import { scene } from '../../core/engine.js';

addInteraction({ id: 'lorelai', title: 'The Gilmore House', pos: B.doorWorld, r: 4.8, prompt: 'Walk up to the porch',
  run: async d => {
    await visit(d, B, { side: 3, dist: 9, height: 3.2 });
    const l = new THREE.PointLight(0xffd6a0, 0, 10, 1.5); l.position.copy(B.group.localToWorld(new V(0, 2.4, B.d / 2 + 1.5))); scene.add(l); onEnd(d, () => scene.remove(l));
    d.every((dt, t) => { l.intensity = (Math.sin(t * 9) > 0 ? 8 : 2) * Math.min(1, t * 2); return t > 3; }, 3.1).then(() => { l.intensity = 7; }).catch(() => {});
    SFX.phoneRing(2);
    await d.say('The Gilmore House', 'Somewhere inside, a phone rings. Then a second one. Someone is clearly ordering takeout from three places at once.');
    await d.say('The Gilmore House', 'Blue-grey clapboard, a wraparound porch, wreaths on everything, and a fridge with absolutely nothing in it.');
  } });
