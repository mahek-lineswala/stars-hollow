import { V } from '../../core/utils.js';
import { SHOPS } from '../../world/kit.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, visit, doorGlow, onEnd } from '../../interactions/helpers.js';
import { ROCKER } from './building.js';

const B = SHOPS.kims;
addInteraction({ id: 'kims', title: "Kim's Antiques", pos: B.doorWorld, r: 4.6, prompt: "Look around Kim's Antiques",
  run: async d => {
    await visit(d, B, { side: -3, dist: 7 });
    await d.shot(B.group.localToWorld(new V(-.2, 2.0, B.d / 2 + 5)), ROCKER.g.localToWorld(new V(0, .6, 0)), 1.2);
    let creak = 0;
    d.every((dt, t) => { ROCKER.rock.rotation.x = Math.sin(t * 2.6) * .22 * Math.min(1, t); if (Math.floor(t * 2.6 / Math.PI) > creak) { creak++; SFX.creak(); } return t > 6; }, 6.2).catch(() => {});
    await d.say("Kim's Antiques", 'The rocking chair on the porch starts rocking on its own. It has a price tag. So does the porch light. Possibly the porch.');
    await d.say("Kim's Antiques", 'Everything in here is for sale, and closing time is strictly enforced. Strictly.');
  } });
