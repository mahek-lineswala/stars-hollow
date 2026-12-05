import { V } from '../../core/utils.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction } from '../../interactions/helpers.js';
import { TREE } from './building.js';
import { G } from '../../core/state.js';
import { lightTree } from '../../game/logic.js';
import { player } from '../../characters/player.js';
import { readyForFinale } from '../../ui/checklist.js';
import { finale } from './finale.js';
import { show } from '../../fx/fireworks.js';

const T = new V(TREE.x, 0, TREE.z);
const it = addInteraction({ id: 'tree', title: 'The Town Tree', pos: T.clone(), r: 5.6, prompt: 'Light the town tree',
  run: async d => {
    if (readyForFinale()) return finale(d);          // the last stop of the walkthrough
    const toT = T.clone().sub(player.pos).setY(0).normalize();
    if (G.treeLit) {
      const a0 = Math.atan2(player.pos.x - T.x, player.pos.z - T.z);
      // admiring it: a slow circle while fireworks go up behind the tree
      const o = d.orbit(T, 12, 4, a0, a0 + Math.PI * .9, 10, 6.5);
      show(T, 8.5, { h0: 9, h1: 15 }); SFX.chimeUp();
      await d.say('The Town Tree', 'Fully lit and glowing over the whole square. Merry Christmas, Stars Hollow.'); await o; return;
    }
    await d.shot(T.clone().addScaledVector(toT, -14).add(new V(0, 3.2, 0)), T.clone().add(new V(0, 4.5, 0)), 2.0);
    await d.say('The Green', 'The whole town gathers on the green for the tree lighting, holding its breath.');
    await d.say('', 'Three... two... one...', 1.0);
    lightTree(); it.prompt = 'Admire the town tree';
    const a0 = Math.atan2(-toT.x, -toT.z);
    const o = d.orbit(T, 13, 4.5, a0, a0 + Math.PI * 1.2, 11, 6.5);
    setTimeout(() => show(T, 9.5, { h0: 9, h1: 15 }), 900); SFX.applause && SFX.applause(2.5, .7);
    await d.wait(3.6);
    await d.say('Stars Hollow', 'Merry Christmas! A carol starts up by the gazebo, the diner stays open late for cocoa, and the snow keeps falling.');
    await o;
  } });
