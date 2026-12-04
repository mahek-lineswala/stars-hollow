import { V } from '../../core/utils.js';
import { SHOPS } from '../../world/kit.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, visit, doorGlow, onEnd } from '../../interactions/helpers.js';
import { smoke } from '../../fx/effects.js';

const B = SHOPS.als;
addInteraction({ id: 'als', title: "Al's Pancake World", pos: B.doorWorld, r: 4.4, prompt: "Read Al's menu",
  run: async d => {
    await visit(d, B);
    SFX.sizzle(3); SFX.doorBell(); doorGlow(d, B);
    smoke(B.group.localToWorld(new V(0, 2.4, B.d / 2 + .4)), 8, 0xfff0e0, { gap: .3 });
    smoke(B.group.localToWorld(new V(1.5, B.h + 2.4, 0)), 10, 0xdfe4f0, { gap: .35, grow: 1.6, rise: .8, life: 3 });
    await d.say("Al's Pancake World", 'Something sizzles in the kitchen. Despite the name, nobody has seen a pancake here in years. This month’s menu theme is anyone’s guess.');
  } });
