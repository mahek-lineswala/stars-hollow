// What happens when you talk to each townsperson.
import * as THREE from 'three';
import { V, PI } from '../core/utils.js';
import { SFX } from '../audio/sfx.js';
import { interactables } from '../core/state.js';
import { twoShot, onEnd } from '../interactions/helpers.js';
import { playCarol } from '../audio/audio.js';
import { floatIcons, burst } from '../fx/effects.js';
import { player } from './player.js';
import { DOG, NPCS } from './npcs.js';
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
  'A Backwards Skater': async (d, n) => {
    d.follow(n.g, new V(3.2, 2.4, 3.2)); await d.wait(.6);
    d.bubble(n.g, 'Forwards is terrifying.', 2.2, 2.3);
    await d.say('A Backwards Skater', '“I can only skate backwards. Please don’t ask me to explain.” He glides off looking over his shoulder, completely serene.');
  },
  'A Small Skater': async (d, n) => {
    d.follow(n.g, new V(2.6, 1.8, 2.6)); await d.wait(.6);
    SFX.boop(1); d.bubble(n.g, 'Eleven times! A record!', 2.4, 1.6);
    await d.tween(.5, k => { n.body.rotation.x = Math.sin(k * PI) * .9; }); n.body.rotation.x = 0; SFX.pop();
    await d.say('A Small Skater', 'She shows you how she falls down (it is a very good fall) and pops right back up, beaming.');
  },
  'An Elderly Gentleman': async (d, n) => {
    d.follow(n.g, new V(3.2, 2.5, 3.2)); await d.wait(.6);
    d.bubble(n.g, 'Sixty winters on this pond.', 2.4, 2.4);
    await d.say('An Elderly Gentleman', '“The ice was better in eighty-seven. Don’t tell the ice I said so.” He tips his top hat and carries on at his own stately pace.');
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

/* ---------------- petting the dog ---------------- */
// The dog walker's dog has his own prompt. You crouch down, he turns round, sits, and you pick how to say hello.
interactables.push({ id: 'dog', npc: DOG, pos: DOG.g.position.clone(), r: 1.7, priority: .2, prompt: 'Pet the dog', kicker: 'Town Square', title: 'The Dog', icon: '🐕', run: d => petDog(d) });
async function petDog(d) {
  const W = NPCS.find(n => n.dog); if (W) W.face = 99; DOG.hold = true;
  const legs0 = DOG.legs.map(l => l.rotation.x);
  let ck = 0; const crouch = k => { ck = k; }; player.pose = () => { player.body.position.y = -.38 * ck; player.legs.forEach(l => l.rotation.x = -1.25 * ck); player.body.rotation.x = .15 * ck; };
  onEnd(d, () => { if (W) W.face = 0; DOG.hold = false; DOG.g.rotation.x = DOG.g.rotation.z = 0; DOG.g.position.y = 0; DOG.head.rotation.set(0, 0, 0); DOG.tail.rotation.y = 0; DOG.legs.forEach((l, i) => l.rotation.x = legs0[i]);
    player.pose = null; player.arms.forEach(a => a.rotation.set(0, 0, a.position.x > 0 ? .18 : -.18)); });
  const dp = DOG.g.position.clone(), dir = player.pos.clone().sub(dp).setY(0); if (dir.lengthSq() < .01) dir.set(0, 0, 1); dir.normalize();
  // stand a proper arm's length away: the dog is ~.6 long nose-to-chest once he turns to you
  const spot = dp.clone().addScaledVector(dir, 1.3);
  await d.walkTo([spot]); player.pos.x = spot.x; player.pos.z = spot.z; await d.face(dp);
  // he turns round to you, tail going
  const r0 = DOG.g.rotation.y, r1 = Math.atan2(player.pos.x - dp.x, player.pos.z - dp.z), dr = Math.atan2(Math.sin(r1 - r0), Math.cos(r1 - r0));
  const side = new V(dir.z, 0, -dir.x), mid = dp.clone().lerp(player.pos, .5);
  d.shot(mid.clone().addScaledVector(side, 3.3).addScaledVector(dir, -.6).add(new V(0, 1.35, 0)), mid.clone().addScaledVector(dir, -.15).add(new V(0, .55, 0)), 1.1);
  SFX.yip();
  await d.tween(.45, k => { DOG.g.rotation.y = r0 + dr * k; DOG.tail.rotation.y = Math.sin(k * 30) * .7; crouch(k); });
  // sit
  await d.tween(.35, k => { DOG.g.rotation.x = -.32 * k; DOG.g.position.y = .07 * k; DOG.legs[2].rotation.x = DOG.legs[3].rotation.x = -1.1 * k; });
  const wag = (t, s = 1) => { DOG.tail.rotation.y = Math.sin(t * 26) * .8 * s; };
  const c = await d.choose(['Scratch behind his ears', 'Give him a belly rub', 'Ask if he wants a treat'], { prompt: 'He looks up at you like you are the best thing that has happened all day.', who: 'The Dog', text: true, placeholder: 'Or tell him something…' });
  d.hideCaption();
  const ARM = player.arms[1];
  if (c === 0) {
    SFX.pant(2.4);
    await d.every((dt, t) => { ARM.rotation.x = -1.25 + Math.sin(t * 9) * .22; ARM.rotation.z = .25 + Math.sin(t * 9) * .1; DOG.head.rotation.z = Math.sin(t * 9) * .22; DOG.head.rotation.x = -.25; wag(t); if (Math.random() < .03) floatIcons(dp.clone().add(new V(0, .9, 0)), '♥', '#ff8fb1', 1, { size: .2 }); return t > 2.6; }, 2.8);
    DOG.legs[2].rotation.x = -1.1 + .4; floatIcons(dp.clone().add(new V(0, .9, 0)), '♥', '#ff8fb1', 4, { size: .22 });
    await d.say('The Dog', 'You find the exact right spot behind his ears. His back leg starts thumping on its own. He is no longer in charge of it.');
  } else if (c === 1) {
    SFX.yip();
    await d.tween(.55, k => { DOG.g.rotation.x = -.32 * (1 - k); DOG.g.rotation.z = 1.45 * k; DOG.g.position.y = .14 * k; DOG.legs.forEach(l => l.rotation.x = -.4 * k); });
    SFX.pant(2.4);
    await d.every((dt, t) => { ARM.rotation.x = -1.05 + Math.sin(t * 7) * .15; ARM.rotation.z = .3 + Math.sin(t * 7) * .25; DOG.legs.forEach((l, i) => l.rotation.x = -.4 + Math.sin(t * 12 + i) * .35); DOG.head.rotation.x = Math.sin(t * 3) * .2; wag(t); return t > 2.6; }, 2.8);
    floatIcons(dp.clone().add(new V(0, .7, 0)), '♥', '#ff8fb1', 5, { size: .22 });
    await d.tween(.45, k => { DOG.g.rotation.z = 1.45 * (1 - k); DOG.g.position.y = .14 * (1 - k); });
    await d.say('The Dog', 'He flops straight over, sweater and all, four paws in the air. This is the best day of his life. He says that every day.');
  } else if (c === 2) {
    floatIcons(player.pos.clone().add(new V(0, 1.1, 0)), '🦴', '#fff', 1, { size: .3 }); SFX.yip();
    await d.tween(.4, k => { DOG.g.rotation.x = -.32 - .7 * k; DOG.legs[0].rotation.x = DOG.legs[1].rotation.x = -1.2 * k; });   // sits up and begs
    await d.every((dt, t) => { DOG.legs[0].rotation.x = DOG.legs[1].rotation.x = -1.2 + Math.sin(t * 10) * .25; wag(t, 1.2); return t > 1.2; }, 1.3);
    ARM.rotation.x = -1.3; SFX.pop(); await d.wait(.2); ARM.rotation.x = 0;
    await d.tween(.55, k => { DOG.g.rotation.x = -1.02 * (1 - k); DOG.legs[0].rotation.x = DOG.legs[1].rotation.x = -1.2 * (1 - k); DOG.g.position.y = Math.sin(k * PI) * .45; DOG.g.rotation.y = r1 + k * PI * 2; });
    SFX.woof(); floatIcons(dp.clone().add(new V(0, .9, 0)), '✦', '#ffd36b', 5, { size: .2 });
    await d.say('The Dog', 'He sits up and begs with both paws, takes the treat very politely, then does a full spin of joy. The walker sighs: “Now he’ll expect that every time.”');
  } else {
    await d.tween(.4, k => { DOG.head.rotation.z = .45 * k; });
    await d.wait(.6); SFX.yip(); wag(0);
    await d.say('The Dog', `You tell him: “${c.text.replace(/[“”"]/g, '')}.” He tilts his head all the way to one side, thinks about it very hard, then licks your mitten.`);
  }
  await d.tween(.4, k => crouch(1 - k));
}
