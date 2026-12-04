import { V } from '../../core/utils.js';
import { SHOPS } from '../../world/kit.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, visit, doorGlow, onEnd } from '../../interactions/helpers.js';
import { LUKES } from './building.js';
import { G, SEATS } from '../../core/state.js';
import { player } from '../../characters/player.js';
import { COOK } from '../../characters/npcs.js';
import { sitDown } from '../../game/logic.js';
import { smoke, floatIcons } from '../../fx/effects.js';
import { box, mesh, std } from '../../core/materials.js';
import * as THREE from 'three';

const L = LUKES;
addInteraction({ id: 'lukes', title: "Luke's", pos: L.doorWorld, r: 3.6, prompt: "Walk up to Luke's",
  run: async d => {
    await visit(d, L, { side: -3.5, dist: 7.5, stand: 2.6 });
    const sp = new V(); G.SIGN_SWING.getWorldPosition(sp);
    await d.shot(sp.clone().add(L.group.localToWorld(new V(2.1, 0, .5)).sub(L.group.position)).add(new V(0, -.2, 0)), sp, 1.4);
    d.every((dt, t) => { G.SIGN_SWING.rotation.x = Math.sin(t * 3) * .18 * Math.max(0, 1 - t / 3); return t > 3; }, 3.1).catch(() => {});
    await d.say("Luke's", 'The sign creaks in the wind. The old WILLIAMS HARDWARE lettering is still up top; nobody ever took it down.');
    SFX.doorBell();
    await d.say("Luke's", 'The door is open. Walk in: strongest coffee in Connecticut, a strict no-cell-phones rule, and Christmas lights that were very much not the owner’s idea.');
  } });

let mug = null;
addInteraction({ id: 'coffee', title: "Luke's", pos: L.counter, r: 1.9, prompt: 'Order a coffee',
  run: async d => {
    const stools = SEATS.filter(s => s.name === 'a counter stool');
    const st = stools.reduce((a, b) => (a.pos.distanceTo(player.pos) < b.pos.distanceTo(player.pos) ? a : b));
    const lx = L.group.worldToLocal(st.pos.clone()).x;
    await d.walkTo([L.group.localToWorld(new V(lx, 0, .1))]);
    sitDown(st);
    await d.shot(L.group.localToWorld(new V(lx + 1.6, 2.1, -3.0)), L.group.localToWorld(new V(lx, 1.3, -.8)), 1.4);
    COOK.tx = lx; COOK.t = 99; COOK.face = 0;
    await d.wait(1.6);
    SFX.pour();
    if (!mug) {
      mug = new THREE.Group(); L.group.add(mug);
      mesh(new THREE.CylinderGeometry(.075, .065, .16, 14), std(0xf4efe6, { r: .4 }), 0, .08, 0, mug, false);
      mesh(new THREE.CylinderGeometry(.065, .065, .01, 14), std(0x2a160c, { r: .2 }), 0, .155, 0, mug, false);
      const h = new THREE.Mesh(new THREE.TorusGeometry(.04, .012, 6, 12), std(0xf4efe6, { r: .4 })); h.position.set(.085, .08, 0); h.rotation.y = Math.PI / 2; mug.add(h);
    }
    mug.position.set(lx, 1.08, -1.6 + .25); mug.scale.setScalar(.01);
    await d.tween(.4, k => mug.scale.setScalar(Math.max(.01, k)));
    const top = L.group.localToWorld(new V(lx, 1.3, -1.35));
    smoke(top, 10, 0xffffff, { gap: .35, grow: .5, rise: .35, op: .35, life: 2 });
    d.bubble(COOK.g, "Here. Black. Don't ask for decaf.", 2.8, 2.3);
    await d.wait(1.2);
    await d.say("Luke's · the counter", 'It arrives scalding, in a mug roughly the size of a flowerpot. There is pie under the glass dome. Refills are free. Small talk is not.');
    floatIcons(top, '☕', '#fff', 1, { size: .3 });
    COOK.t = 2;
  } });

addInteraction({ id: 'register', title: "Luke's", pos: L.register, r: 1.5, prompt: 'Read the sign by the register',
  run: async d => {
    await d.shot(L.group.localToWorld(new V(1.0, 2.2, -2.2)), L.group.localToWorld(new V(.4, 2.45, -4.19)), 1.2);
    SFX.tick();
    await d.say('House rules', 'A small, very official sign: a phone with a red line through it. Underneath, in marker: “this means you.”');
    await d.say('House rules', 'A second note says the pie is not a meal. Nobody has ever obeyed the second note.');
  } });
