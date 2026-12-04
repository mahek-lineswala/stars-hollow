// What happens when you talk to each townsperson.
import * as THREE from 'three';
import { V, PI } from '../core/utils.js';
import { SFX } from '../audio/sfx.js';
import { interactables } from '../core/state.js';
import { twoShot, onEnd } from '../interactions/helpers.js';
import { playCarol } from '../audio/audio.js';
import { floatIcons, burst } from '../fx/effects.js';
import { player } from './player.js';
import { DOG } from './npcs.js';
import { scene } from '../core/engine.js';
import { GOLD, mesh } from '../core/materials.js';

const SCRIPTS = {
  'The Carolers': async (d, n) => {
    await twoShot(d, n.g, { dist: 4.5, h: 1.6 });
    const carol = await playCarol(24); onEnd(d, carol.stop);
    const len = carol.len || SFX.carol();
    d.every((dt, t) => { if (Math.random() < .12) floatIcons(n.g.position.clone().add(new V((Math.random() - .5) * 2, 2.3, 0)), Math.random() < .5 ? '♪' : '♫', '#ffe2a0', 1); player.body.rotation.z = Math.sin(t * 2.6) * .08; return t > len; }, len + .2).catch(() => {});
    d.bubble(n.g, '♪ We wish you a merry Christmas ♪', 3, 2.6);
    await d.say('The Carolers', 'They are four verses into a carol that only has three. Nobody has the heart to tell them, and honestly the fourth verse is the best one.');
    await d.wait(Math.max(0, len - 5)); player.body.rotation.z = 0;
  },
  'The Busker': async (d, n) => {
    await twoShot(d, n.g);
    SFX.guitarTune();
    d.every((dt, t) => { n.arms[0].rotation.x = -.6 + Math.sin(t * 14) * .25; return t > 4.2; }, 4.3).catch(() => {});
    await d.wait(1.5);
    const coin = mesh(new THREE.CylinderGeometry(.06, .06, .015, 14), GOLD, 0, 0, 0, scene, false);
    const a = player.pos.clone().add(new V(0, 1.3, 0)), b = n.g.localToWorld(new V(.3, .2, .7));
    await d.tween(.7, k => { coin.position.lerpVectors(a, b, k); coin.position.y += Math.sin(k * PI) * .9; coin.rotation.x = k * 12; });
    SFX.clink(); scene.remove(coin); burst(b.add(new V(0, .1, 0)), 0xffd36b, 14, 1.2);
    d.bubble(n.g, 'Much obliged! This next one is about snowplows.', 2.8, 2.5);
    await d.say('The Busker', 'A guitar, a hat for tips and fingerless gloves. He plays every song in the same key, and somehow it works.');
  },
  'The Gazette Reader': async (d, n) => {
    await twoShot(d, n.g, { dist: 3, h: 1.4 });
    SFX.rustle(); await d.tween(.5, k => n.arms.forEach(a => { a.rotation.x = -1.2 + k * .7; }));
    d.bubble(n.g, 'Front page: the disputed snowman. Again.', 2.8, 2.1);
    await d.say('The Gazette Reader', 'Tonight’s paper is all about a disputed snowman, and the letters section is, frankly, out of control.');
    SFX.rustle(); await d.tween(.5, k => n.arms.forEach(a => { a.rotation.x = -.5 - k * .7; }));
  },
  'The Night Cook': async (d, n) => {
    await twoShot(d, n.g, { dist: 2.6, h: 1.6 });
    d.bubble(n.g, "Kitchen's open till the last snowplow goes by.", 2.8, 2.3);
    await d.say('The Night Cook', 'She slides a slice of pie toward you without being asked, then goes back to wiping a counter that is already spotless.');
  },
  'The Skater': async (d, n) => {
    d.follow(n.g, new V(3.5, 2.6, 3.5));
    await d.wait(1.0);
    SFX.sparkle(); d.bubble(n.g, 'Wheee!', 1.8, 2.3);
    await d.tween(1.4, k => { n.body.rotation.y = k * PI * 6; if (Math.random() < .3) burst(n.g.position.clone().add(new V(0, .2, 0)), 0xdff0ff, 4, 1.5, 2, .08); });
    n.body.rotation.y = 0;
    await d.say('The Skater', 'Round and round the frozen pond, perfectly calm, while you are still worried about the ice.');
  },
  'A Determined Shopper': async (d, n) => {
    await twoShot(d, n.g);
    SFX.rustle(); await d.tween(.5, k => n.arms.forEach(a => { a.rotation.x = -2.4 * k; }));
    d.bubble(n.g, "Last box of candy canes in Doose's. I fought for it.", 2.8, 2.5);
    floatIcons(n.g.position.clone().add(new V(0, 2.2, 0)), '✦', '#ffd36b', 4);
    await d.say('A Determined Shopper', '“I would do it again.” The shopping bags rustle triumphantly.');
    await d.tween(.4, k => n.arms.forEach(a => { a.rotation.x = -2.4 * (1 - k); }));
  },
  'Dog Walker': async (d, n) => {
    await twoShot(d, DOG.g, { dist: 3.2, h: 1.3 });
    for (let i = 0; i < 2; i++) { SFX.woof(); await d.tween(.45, k => { DOG.g.position.y = Math.sin(k * PI) * .4; DOG.tail.rotation.y = Math.sin(k * 40) * .8; }); }
    floatIcons(DOG.g.position.clone().add(new V(0, .9, 0)), '♥', '#ff8fb1', 5, { size: .25 });
    d.bubble(n.g, "He's not cold. He just likes the sweater.", 2.8, 2.5);
    await d.say('Dog Walker', 'The dog wears his tiny knitted sweater with enormous dignity, and would like to be told he is a good boy. You oblige.');
  },
  'An Old-Timer': async (d, n) => {
    await twoShot(d, n.g);
    await d.tween(.6, k => { n.body.rotation.x = Math.sin(k * PI) * .35; });
    d.bubble(n.g, "Snowed like this in '72. We skated to the post office.", 3, 2.7);
    await d.say('An Old-Timer', 'He tips his hat, tells you the town ran out of salt by noon that year, and keeps on walking.');
  },
};
for (const it of interactables) if (it.npc && SCRIPTS[it.title]) it.run = d => SCRIPTS[it.title](d, it.npc);
