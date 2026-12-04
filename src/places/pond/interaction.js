import { V } from '../../core/utils.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction } from '../../interactions/helpers.js';
import { POND, BRIDGE_TOP } from './building.js';
import { NPCS } from '../../characters/npcs.js';

addInteraction({ id: 'bridge', title: 'The Little Bridge', pos: BRIDGE_TOP.clone(), r: 3.2, prompt: 'Stop on the bridge',
  run: async d => {
    await d.walkTo([BRIDGE_TOP.clone()]);
    const out = POND.g.localToWorld(new V(0, 0, 6)).sub(BRIDGE_TOP).setY(0).normalize();
    await d.face(BRIDGE_TOP.clone().add(out));
    await d.shot(BRIDGE_TOP.clone().addScaledVector(out, -3.2).add(new V(0, 2.6, 0)), BRIDGE_TOP.clone().addScaledVector(out, 8).add(new V(0, 2.5, 0)), 2.0);
    SFX.windChime();
    const sk = NPCS.find(n => n.kind === 'skate'); if (sk) d.bubble(sk.g, 'Evening! Ice is perfect!', 2.6, 2.2);
    await d.say('The Little Bridge', 'The frozen pond glitters under the moon. Locals swear this is the most romantic spot in town. The ducks, wisely, have gone somewhere warmer.');
  } });
