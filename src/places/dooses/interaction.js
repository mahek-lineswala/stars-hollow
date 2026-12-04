import { V } from '../../core/utils.js';
import { SHOPS } from '../../world/kit.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, visit, doorGlow, onEnd } from '../../interactions/helpers.js';
import { floatIcons } from '../../fx/effects.js';

const B = SHOPS.dooses;
addInteraction({ id: 'dooses', title: "Doose's Market", pos: B.doorWorld, r: 4.6, prompt: "Step up to Doose's",
  run: async d => {
    await visit(d, B);
    SFX.doorBell(); doorGlow(d, B); await d.wait(.5);
    SFX.kaching(); floatIcons(B.group.localToWorld(new V(0, 2.4, B.d / 2 + .5)), '¢', '#ffd36b', 5);
    await d.say("Doose's Market", 'Fresh bread, a suspiciously tidy canned-goods aisle and a window display built to the exact specifications of the Town Beautification Committee.');
    await d.say('From behind the register', '“Exact change is appreciated. Exact change is expected.”');
  } });
