import { V } from '../../core/utils.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction } from '../../interactions/helpers.js';
import { TREE } from './building.js';
import { G } from '../../core/state.js';
import { lightTree } from '../../game/logic.js';
import { player } from '../../characters/player.js';

const T = new V(TREE.x, 0, TREE.z);
const it = addInteraction({ id: 'tree', title: 'The Town Tree', pos: T.clone(), r: 5.6, prompt: 'Look at the town tree',
  run: async d => {
    const toT = T.clone().sub(player.pos).setY(0).normalize();
    if (G.treeLit) {
      const a0 = Math.atan2(player.pos.x - T.x, player.pos.z - T.z);
      const o = d.orbit(T, 11, 4.5, a0, a0 + Math.PI * .9, 8, 5);
      await d.say('The Town Tree', 'Fully lit and glowing over the whole square. Merry Christmas, Stars Hollow.'); await o; return;
    }
    if (G.found < 6) {
      await d.shot(player.pos.clone().addScaledVector(toT, -2.5).add(new V(0, 1.2, 0)), T.clone().add(new V(0, 6.5, 0)), 2.2);
      await d.say('The Town Tree', `It is waiting for its ornaments: ${G.found} of 6 found. They glow, and their light beams poke up over the rooftops.`);
      await d.say('', 'Try the gazebo, the shops on the square, the bridge, the snowman and Main Street.');
      return;
    }
    await d.shot(T.clone().addScaledVector(toT, -14).add(new V(0, 3.2, 0)), T.clone().add(new V(0, 4.5, 0)), 2.0);
    await d.say('The Green', 'All six ornaments are back. The whole town gathers on the green, holding its breath.');
    await d.say('', 'Three... two... one...', 1.0);
    lightTree(); it.prompt = 'Admire the town tree';
    const a0 = Math.atan2(-toT.x, -toT.z);
    const o = d.orbit(T, 13, 5, a0, a0 + Math.PI * 1.2, 10, 5);
    await d.wait(3.6);
    await d.say('Stars Hollow', 'Merry Christmas! A carol starts up by the gazebo, the diner stays open late for cocoa, and the snow keeps falling.');
    await o;
  } });
