import { V } from '../../core/utils.js';
import { SHOPS } from '../../world/kit.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, visit, doorGlow, onEnd } from '../../interactions/helpers.js';
import { CAT } from './building.js';
import { floatIcons } from '../../fx/effects.js';

const B = SHOPS.books;
addInteraction({ id: 'books', title: 'Stars Hollow Books', pos: B.doorWorld, r: 4.2, prompt: 'Visit the bookshop (and its cat)',
  run: async d => {
    await visit(d, B, { side: -1.5, dist: 6.5 });
    const c = CAT.g; await d.shot(c.localToWorld(new V(.9, .75, 1.7)), c.localToWorld(new V(0, .25, 0)), 1.3);
    await d.tween(.8, k => { CAT.head.position.y = .3 + Math.sin(k * Math.PI / 2) * .08; CAT.head.rotation.x = -.3 * Math.sin(k * Math.PI); });
    await d.tween(1.0, k => { CAT.body.scale.set(.17, .14 - Math.sin(k * Math.PI) * .03, .26 + Math.sin(k * Math.PI) * .08); });
    SFX.meow(); floatIcons(c.localToWorld(new V(0, .55, .2)), '♥', '#ff8fb1', 4, { size: .22 });
    d.every((dt, t) => { CAT.tail.rotation.z = Math.sin(t * 5) * .5; return t > 4; }).catch(() => {});
    SFX.purr(2.5);
    await d.say('Stars Hollow Books', 'The shop cat wakes up long enough to judge your taste in books, decides it is acceptable, and starts purring.');
    SFX.doorBell(); doorGlow(d, B);
    await d.say('Stars Hollow Books', "Inside: floor-to-ceiling shelves and a hand-lettered staff-picks shelf that's mostly very long Russian novels.");
    CAT.head.position.y = .3; CAT.head.rotation.x = 0;
  } });
