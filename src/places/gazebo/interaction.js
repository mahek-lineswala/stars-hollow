import { V } from '../../core/utils.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction } from '../../interactions/helpers.js';
import { camera } from '../../core/engine.js';
import { player } from '../../characters/player.js';
import { cam } from '../../game/input.js';

addInteraction({ id: 'gazebo', title: 'The Gazebo', pos: new V(0, 0, 0), r: 6.2, prompt: 'Admire the town from the gazebo',
  run: async d => {
    const inside = Math.hypot(player.pos.x, player.pos.z) < 3.7;
    const pts = [];
    if (!inside && player.pos.z < 5.5) pts.push(new V(Math.sign(player.pos.x || 1) * 7.5, 0, 6.5));
    if (!inside) pts.push(new V(0, 0, 6.8), new V(0, 0, 3.2));
    pts.push(new V(0, 0, .5));
    const walk = d.walkTo(pts);
    const a0 = Math.atan2(camera.position.x, camera.position.z);
    const orbit = d.orbit(new V(0, 0, 0), 15, 7, a0, a0 + Math.PI * 2, 11, 3);
    SFX.windChime();
    await d.say('The Gazebo', 'The beating heart of Stars Hollow. Proposals, troubadour sets and festivals with questionable themes all end up right here.');
    await d.say('The Gazebo', 'Tonight it is wrapped in garland, red bunting and a frankly irresponsible number of fairy lights.');
    await walk; await orbit;
    cam.yaw = Math.PI; cam.pitch = .3; d.pov(); SFX.gong();
    await d.say('', 'Look around: drag to look. Press E when you want to step back down.', .1);
    await d.waitKey(600);
  } });
