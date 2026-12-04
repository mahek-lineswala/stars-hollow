import { V } from '../../core/utils.js';
import { SHOPS } from '../../world/kit.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, visit, doorGlow, onEnd } from '../../interactions/helpers.js';

const B = SHOPS.church;
addInteraction({ id: 'church', title: 'The White Church', pos: B.doorWorld, r: 4.8, prompt: 'Ring the church bell',
  run: async d => {
    await visit(d, B);
    await d.shot(B.group.localToWorld(new V(4, 1.6, B.d / 2 + 9)), B.group.localToWorld(new V(0, B.h + 5, B.d / 2 - 1.5)), 2.0);
    SFX.bellToll(3);
    d.every((dt, t) => { B.bell.rotation.x = Math.sin(t * 3.9) * .55 * Math.max(0, 1 - t / 5.5); return t > 5.5; }, 5.6).catch(() => {});
    await d.say('The White Church', 'The bell swings out across the green. At midnight on Christmas Eve it rings twelve times and the whole town turns up, even the ones who swear they won’t.');
  } });
