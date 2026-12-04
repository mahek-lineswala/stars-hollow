import { V } from '../../core/utils.js';
import { SHOPS } from '../../world/kit.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, visit, doorGlow, onEnd } from '../../interactions/helpers.js';
import { G } from '../../core/state.js';
import { burst } from '../../fx/effects.js';

const B = SHOPS.theater;
addInteraction({ id: 'theater', title: 'Black, White & Read', pos: B.doorWorld, r: 4.6, prompt: 'Check the marquee',
  run: async d => {
    await visit(d, B, { side: 1.5, dist: 7.5, height: 2.2, lookY: 3.2 });
    G.chase = 24; onEnd(d, () => { G.chase = 7; });
    SFX.projector(4); SFX.popcorn(16); doorGlow(d, B, 9);
    const door = B.group.localToWorld(new V(0, 1.6, B.d / 2 + .6));
    for (let i = 0; i < 4; i++) setTimeout(() => burst(door, 0xfff2c0, 14, 1.6, 3.5, .1), i * 450);
    await d.say('Black, White & Read', 'The marquee lights race each other. Tonight: a black-and-white holiday double feature, with free cocoa for anyone who sits through both.');
    await d.say('Black, White & Read', 'Half movie theater, half bookshop. You can rent a classic and buy the novel it was based on in one trip.');
  } });
