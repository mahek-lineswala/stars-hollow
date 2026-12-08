// Al's Pancake World: you try flipping a pancake on the griddle cart out front. It goes very high.
// It comes down on your head.
import * as THREE from 'three';
import { V } from '../../core/utils.js';
import { SHOPS } from '../../world/kit.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, visit, doorGlow, onEnd } from '../../interactions/helpers.js';
import { std, box, mesh } from '../../core/materials.js';
import { smoke, burst, floatIcons } from '../../fx/effects.js';
import { player } from '../../characters/player.js';
import { scene } from '../../core/engine.js';

const B = SHOPS.als;
const P = (() => {
  const g = new THREE.Group(); g.userData.dynamic = true;
  // griddle cart on the right
  const cart = new THREE.Group(); cart.position.set(1.9, 0, B.d / 2 + 1.25); g.add(cart);
  box(1.0, .8, .6, std(0xb8b8be, { r: .4, m: .6 }), 0, .4, 0, cart); box(.9, .04, .5, std(0x1c1c20, { r: .5, m: .5 }), 0, .82, 0, cart, false);
  const PAN = std(0xd9a04a, { r: .6 }), pg = new THREE.CylinderGeometry(.13, .13, .025, 16);
  for (const x of [-.25, 0]) mesh(pg, PAN, x, .85, .02, cart, false);
  const flip = mesh(pg, PAN, .25, .85, .02, cart, false);                      // the one you flip
  const spat = new THREE.Group(); spat.position.set(.25, .86, .02); cart.add(spat); box(.2, .01, .16, std(0x9aa0aa, { m: .8, r: .3 }), 0, 0, 0, spat, false); box(.03, .02, .32, std(0x2a2a2a), 0, .01, .24, spat, false);
  const voice = new THREE.Object3D(); voice.position.set(0, 2.4, B.d / 2 - .2); g.add(voice);
  return { g, cart, flip, spat, voice };
})();

addInteraction({ id: 'als', title: "Al's Pancake World", pos: B.doorWorld, r: 4.4, prompt: "Flip a pancake at Al's",
  run: async d => {
    B.group.add(P.g);
    const flipHome = new V(.25, .85, .02); P.cart.add(P.flip); P.flip.position.copy(flipHome); P.flip.rotation.set(0, 0, 0);
    onEnd(d, () => { B.group.remove(P.g); P.cart.add(P.flip); P.flip.position.copy(flipHome); P.flip.rotation.set(0, 0, 0); player.pose = null; });
    await visit(d, B);
    SFX.sizzle(3); doorGlow(d, B);
    const W = (o, x, y, z) => o.localToWorld(new V(x, y, z));
    // the griddle: one confident flip
    d.place(W(P.cart, 1.1, 1.55, 1.3), W(P.cart, .1, .9, 0)); await d.wait(.4);
    smoke(W(P.cart, 0, 1.0, 0), 6, 0xffffff, { gap: .2, rise: .5, op: .3, life: 1.5 }); SFX.sizzle(1.5);
    await d.tween(.25, k => { P.spat.rotation.x = -.5 * k; });
    // launch: way up, tumbling, then down onto your head
    const top = W(P.cart, .25, 7.5, .3), head = () => player.g.position.clone().add(new V(0, 2.07, 0));
    const start = W(P.cart, .25, .87, .02);
    scene.attach(P.flip); SFX.whoosh(.6);
    P.spat.rotation.x = 0;
    d.shot(W(P.cart, -1.6, 2.4, 3.6), top.clone().setY(4), .9);
    await d.tween(.9, k => { const e = 1 - (1 - k) * (1 - k); P.flip.position.lerpVectors(start, top, e); P.flip.rotation.x += .35; P.flip.rotation.z += .12; });
    d.shot(player.g.position.clone().add(new V(2.2, 2.4, 2.6)), player.g.position.clone().add(new V(0, 1.9, 0)), 1.0);
    await d.tween(1.0, k => { const e = k * k; P.flip.position.lerpVectors(top, head(), e); P.flip.rotation.x += .3 * (1 - k); P.flip.rotation.z += .1 * (1 - k); });
    P.flip.rotation.set(0, 0, 0); SFX.plop(1.4); burst(head(), 0xffe0a0, 12, 1.2, 2, .05); smoke(head(), 4, 0xffffff, { rise: .4, op: .3, life: 1.2 });
    // it stays there
    await d.every(() => { P.flip.position.copy(head()); return false; }, .5).catch(() => {});
    d.bubble(player.g, '…it’s warm.', 2.0, 2.6);
    await d.every(() => { P.flip.position.copy(head()); P.flip.rotation.y += .01; return false; }, 2.0).catch(() => {});
    floatIcons(head().add(new V(0, .3, 0)), '★', '#ffd36b', 5, { spread: .8, size: .25 });
    d.bubble(P.voice, 'That’s a dollar fifty.', 2.0, 0);
    await d.every(() => { P.flip.position.copy(head()); return false; }, 2.0).catch(() => {});
  } });
