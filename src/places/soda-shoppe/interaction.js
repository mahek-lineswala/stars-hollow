import { V } from '../../core/utils.js';
import { SHOPS } from '../../world/kit.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, visit, doorGlow, onEnd } from '../../interactions/helpers.js';
import { burst } from '../../fx/effects.js';

const B = SHOPS.soda;
addInteraction({ id: 'soda', title: 'Olde Fashioned Soda Shoppe', pos: B.doorWorld, r: 4.4, prompt: 'Order a peppermint float',
  run: async d => {
    await visit(d, B);
    SFX.doorBell(); doorGlow(d, B); await d.wait(.3); SFX.fizz(2.2);
    const p = B.group.localToWorld(new V(0, 1.4, B.d / 2 + 1.2));
    for (let i = 0; i < 5; i++) setTimeout(() => burst(p, i % 2 ? 0xffb3c8 : 0xffffff, 16, 1.2, -1.2, .12), i * 320);
    await d.say('Olde Fashioned Soda Shoppe', 'One peppermint float, fizzing pink and white. It is run with enormous seriousness, and yes, there are rules about which booth you may sit in.');
  } });
