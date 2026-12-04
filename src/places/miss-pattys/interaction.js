import { V } from '../../core/utils.js';
import { SHOPS } from '../../world/kit.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, visit, doorGlow, onEnd } from '../../interactions/helpers.js';
import * as THREE from 'three';
import { person } from '../../characters/npcs.js';
import { std } from '../../core/materials.js';
import { scene } from '../../core/engine.js';
import { floatIcons } from '../../fx/effects.js';
import { townMeeting } from './meeting.js';

const B = SHOPS.patty;
const WALTZ = [[67, 1], [71, 1], [74, 1], [79, 2], [74, 1], [72, 1], [76, 1], [79, 1], [84, 2], [79, 1], [74, 1], [78, 1], [81, 1], [86, 2], [81, 1], [79, 3], [0, 1]];
addInteraction({ id: 'patty', title: "Miss Patty's School of Ballet", pos: B.doorWorld, r: 4.6, prompt: "Go to Miss Patty's",
  run: async d => {
    await visit(d, B);
    const c = await d.choose(['Peek in at the ballet rehearsal', 'Go to tonight’s town meeting', 'Never mind'], { prompt: 'A sign on the door: “Rehearsal until 7. TOWN MEETING TONIGHT. Bring a chair if you have opinions.”' });
    if (c === 2) return;
    if (c === 1) return townMeeting(d);
    SFX.doorBell(); doorGlow(d, B, 12); await d.wait(.4);
    // two little dancers twirl out onto the step
    const dancers = [-1, 1].map((s, i) => {
      const n = person({ coat: i ? 0xf2b8c8 : 0xc9b8f2, hair: i ? 0x5a3020 : 0xd9b46a, bun: true, skin: i ? 0xd9a47e : 0xf1c7a5, legs: 0xf4efe6, boots: 0xf2b8c8, scale: .62 });
      const tutu = new THREE.Mesh(new THREE.CylinderGeometry(.25, .55, .22, 18, 1, true), new THREE.MeshStandardMaterial({ color: i ? 0xf7cdd9 : 0xdccdf7, side: THREE.DoubleSide, roughness: .9 })); tutu.position.y = .95; n.body.add(tutu);
      n.g.position.copy(B.group.localToWorld(new V(s * .7, 0, B.d / 2 + .5))); n.g.rotation.y = B.group.rotation.y; n.g.scale.setScalar(.001); for (const a of n.arms) a.rotation.z = (a.position.x > 0 ? 1 : -1) * 2.6;
      return n;
    });
    onEnd(d, () => dancers.forEach(n => scene.remove(n.g)));
    await d.tween(.5, k => dancers.forEach(n => n.g.scale.setScalar(.62 * k)));
    const len = SFX.piano(WALTZ, 150);
    d.bubble(dancers[0].g, 'Five, six, seven, eight!', 2.4, 1.4);
    d.every((dt, t) => { dancers.forEach((n, i) => { n.g.rotation.y += dt * (5 + i); n.body.position.y = Math.abs(Math.sin(t * 4 + i)) * .12; }); if (Math.random() < .05) floatIcons(dancers[0].g.position.clone().add(new V(0, 1.4, 0)), '♪', '#ffe2a0', 1); return t > len; }, len + .2).catch(() => {});
    await d.say("Miss Patty's", 'Dance studio by day, town-meeting hall by night. The holiday recital is rehearsing on a piano that is slightly, lovingly out of tune.');
    await d.wait(Math.max(0, len - 4));
    await d.tween(.4, k => dancers.forEach(n => n.g.scale.setScalar(.62 * (1 - k) + .001)));
  } });
