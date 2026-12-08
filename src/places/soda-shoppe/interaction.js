// Olde Fashioned Soda Shoppe: a giant peppermint float on the counter fills, fizzes up and overflows,
// the cherry pops off like a cork, you take one long sip… and get a brain freeze so hard you're frozen
// solid in a block of ice until it cracks.
import * as THREE from 'three';
import { V, PI } from '../../core/utils.js';
import { SHOPS } from '../../world/kit.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, visit, doorGlow, onEnd } from '../../interactions/helpers.js';
import { std, box, mesh, SPHERE } from '../../core/materials.js';
import { burst, floatIcons, smoke } from '../../fx/effects.js';
import { player } from '../../characters/player.js';
import { scene } from '../../core/engine.js';

const B = SHOPS.soda;
const P = (() => {
  const g = new THREE.Group(); g.position.set(1.8, 0, B.d / 2 + 1.25); g.userData.dynamic = true;
  box(1.0, .95, .6, std(0xe9c4c0, { r: .6 }), 0, .475, 0, g); box(1.06, .05, .66, std(0xf4f1ea, { r: .3 }), 0, .975, 0, g, false);
  const glass = mesh(new THREE.CylinderGeometry(.16, .11, .5, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .25, roughness: .05, depthWrite: false, side: THREE.DoubleSide }), 0, 1.25, 0, g, false);
  mesh(new THREE.CylinderGeometry(.11, .11, .02, 18), std(0xdfe6ee, { r: .1 }), 0, 1.0, 0, g, false);
  const soda = mesh(new THREE.CylinderGeometry(.15, .11, .48, 18).translate(0, .24, 0), std(0xff8fb0, { r: .2, e: 0x5a1a2a, ei: .4 }), 0, 1.01, 0, g, false); soda.scale.y = .01;
  // foam blobs that grow and spill over the rim
  const FOAM = std(0xfff6f8, { r: .7 }), foam = [];
  for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2, f = mesh(SPHERE, FOAM, Math.cos(a) * .11, 1.5, Math.sin(a) * .11, g, false); f.scale.setScalar(.001); f.userData.a = a; foam.push(f); }
  const top = mesh(SPHERE, FOAM, 0, 1.52, 0, g, false); top.scale.setScalar(.001);
  const cherry = new THREE.Group(); cherry.position.set(0, 1.62, 0); g.add(cherry); mesh(SPHERE, std(0xc8102e, { r: .25 }), 0, 0, 0, cherry, false).scale.setScalar(.045);
  mesh(new THREE.CylinderGeometry(.004, .004, .08, 4), std(0x4a6a2a), .01, .06, 0, cherry, false).rotation.z = -.3; cherry.scale.setScalar(.001);
  const stripe = (() => { const c = document.createElement('canvas'); c.width = 16; c.height = 64; const x = c.getContext('2d'); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#d62839'; x.fillRect(0, i * 8, 16, 8); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const straw = mesh(new THREE.CylinderGeometry(.012, .012, .62, 8), new THREE.MeshStandardMaterial({ map: stripe, roughness: .5 }), .05, 1.45, .03, g, false); straw.rotation.z = -.25;
  const ice = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.35, .9).translate(0, 1.175, 0), new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: .45, roughness: .05, metalness: .1, depthWrite: false }));
  ice.userData.dynamic = true;
  const voice = new THREE.Object3D(); voice.position.set(-1.8, 2.3, -1.1); g.add(voice);
  return { g, soda, foam, top, cherry, straw, ice, voice };
})();

addInteraction({ id: 'soda', title: 'Olde Fashioned Soda Shoppe', pos: B.doorWorld, r: 4.4, prompt: 'Order a peppermint float',
  run: async d => {
    const reset = () => { P.soda.scale.y = .01; P.foam.forEach(f => { f.scale.setScalar(.001); f.position.set(Math.cos(f.userData.a) * .11, 1.5, Math.sin(f.userData.a) * .11); }); P.top.scale.setScalar(.001); P.cherry.scale.setScalar(.001); P.cherry.position.set(0, 1.62, 0); };
    B.group.add(P.g); reset();
    onEnd(d, () => { B.group.remove(P.g); scene.remove(P.ice); reset(); player.pose = null; player.body.position.x = 0; });
    await visit(d, B);
    SFX.doorBell(); doorGlow(d, B);
    const W = (x, y, z) => P.g.localToWorld(new V(x, y, z));
    await d.shot(W(.55, 1.55, 1.1), W(0, 1.3, 0), 1.1);
    // pour: pink soda rises with fizz
    SFX.fizz(2.4);
    await d.tween(1.4, k => { P.soda.scale.y = Math.max(.01, k); if (Math.random() < .3) burst(W((Math.random() - .5) * .2, 1.05 + k * .45, 0), 0xffd0de, 2, .3, -.4, .025); });
    // ice cream drops in, foam erupts and spills down the outside of the glass
    SFX.plop(1.2); await d.tween(.5, k => { P.top.scale.setScalar(.13 * k); });
    SFX.fizz(1.6);
    await d.tween(1.6, k => { P.foam.forEach((f, i) => { const kk = Math.min(1, Math.max(0, k * 1.4 - i * .02)); f.scale.setScalar(.07 + .03 * Math.sin(i)); f.scale.multiplyScalar(kk);
      f.position.set(Math.cos(f.userData.a) * (.13 + .05 * kk), 1.52 - kk * kk * (.25 + .2 * ((i * 7) % 3) / 3), Math.sin(f.userData.a) * (.13 + .05 * kk)); }); P.top.scale.setScalar(.13 + .04 * k); });
    // the cherry appears… and pops off like a cork
    await d.tween(.3, k => { P.cherry.scale.setScalar(k); });
    await d.wait(.3); SFX.pop(); SFX.pop();
    const c0 = P.cherry.position.clone(), c1 = new V(.9, 1.0, .9);
    d.shot(W(.9, 1.9, 2.0), W(.3, 1.5, .4), .8);
    await d.tween(.8, k => { P.cherry.position.lerpVectors(c0, c1, k); P.cherry.position.y += Math.sin(k * PI) * .9; P.cherry.rotation.z += .3; });
    SFX.plop(.7);
    // one long sip
    await d.shot(player.g.position.clone().add(new V(1.6, 1.9, 1.8)), player.g.position.clone().add(new V(0, 1.6, 0)), .9);
    let lean = 0; player.pose = () => { player.body.rotation.x = .25 * lean; player.arms[1].rotation.x = -.9 * lean; };
    await d.tween(.4, k => { lean = k; }); SFX.slurp(); await d.tween(1.0, k => { P.soda.scale.y = 1 - k * .7; }); SFX.slurp();
    await d.tween(.25, k => { lean = 1 - k; });
    // BRAIN FREEZE: frozen solid from the boots up
    await d.wait(.35);
    P.ice.position.copy(player.g.position); P.ice.rotation.y = player.g.rotation.y; P.ice.scale.set(1, .01, 1); scene.add(P.ice);
    SFX.crack(); floatIcons(player.g.position.clone().add(new V(0, 2.4, 0)), '❄', '#dff0ff', 8, { spread: 1.2 });
    await d.tween(.6, k => { P.ice.scale.y = Math.max(.01, k); });
    smoke(player.g.position.clone().add(new V(0, 1.2, 0)), 6, 0xdff4ff, { gap: .15, rise: .3, op: .35, life: 1.6 });
    d.place(player.g.position.clone().add(new V(2.2, 1.6, 2.4)), player.g.position.clone().add(new V(0, 1.2, 0)));
    // shivering inside the ice
    let shiv = 0; player.pose = () => { player.body.position.x = Math.sin(performance.now() / 22) * .02 * shiv; };
    shiv = 1; await d.wait(1.6);
    // crack… crack… SHATTER
    SFX.crack(); P.ice.rotation.z = .02; await d.wait(.5); SFX.crack(); P.ice.rotation.z = -.02; await d.wait(.4);
    scene.remove(P.ice); SFX.crack(); SFX.clink();
    const c = player.g.position.clone().add(new V(0, 1.2, 0)); burst(c, 0xdff4ff, 40, 3, 3, .09); burst(c, 0xffffff, 25, 2.4, 3, .06);
    shiv = 0; player.pose = null; player.body.position.x = 0; player.body.rotation.x = 0;
    d.bubble(player.g, 'Worth it.', 1.8, 2.5); await d.wait(1.4);
    d.bubble(P.voice, 'Please don’t freeze on the premises.', 2.4, 0); await d.wait(2.2);
  } });
