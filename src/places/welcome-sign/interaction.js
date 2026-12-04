import { V } from '../../core/utils.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction } from '../../interactions/helpers.js';
import { SIGNPOS } from './building.js';

addInteraction({ id: 'sign', title: 'Welcome to Stars Hollow', pos: SIGNPOS.clone().add(new V(1.5, 0, 1.8)), r: 4, prompt: 'Read the town sign',
  run: async d => {
    const walk = d.walkTo([SIGNPOS.clone().add(new V(1.2, 0, 2.8))]);
    await d.shot(SIGNPOS.clone().add(new V(3.2, 1.6, 6.5)), SIGNPOS.clone().add(new V(0, 1.9, 0)), 1.4); await walk;
    SFX.windChime();
    await d.shot(SIGNPOS.clone().add(new V(1.6, 1.9, 3.4)), SIGNPOS.clone().add(new V(0, 1.85, 0)), 3.0);
    await d.say('Stars Hollow, Connecticut', 'Founded 1779. A small town where everybody knows everybody, town meetings are a contact sport, and Christmas is taken very, very seriously.');
    await d.say('', 'Follow Main Street up to the square. The gazebo is the one with all the lights.');
  } });
