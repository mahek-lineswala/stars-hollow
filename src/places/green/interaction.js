import { V, PI } from '../../core/utils.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction } from '../../interactions/helpers.js';
import { SNOWMAN as S } from './props.js';
import { player } from '../../characters/player.js';
import { floatIcons } from '../../fx/effects.js';

addInteraction({ id: 'snowman', title: 'A Very Official Snowman', pos: S.position.clone(), r: 2.8, prompt: 'Say hi to the snowman',
  run: async d => {
    const u = S.userData;
    const walk = d.walkTo([S.localToWorld(new V(0, 0, 1.9))]);
    await d.shot(S.localToWorld(new V(2.7, 1.9, 3.4)), S.localToWorld(new V(0, 1.5, .9)), 1.5); await walk;
    await d.face(S.position);
    await d.tween(.3, k => u.eyes.forEach(e => { e.scale.y = .04 * (1 - Math.sin(k * PI) * .9); }));
    SFX.squeak(); d.bubble(u.head, 'Oh! A visitor!', 2.2, .75); await d.wait(.6);
    for (let i = 0; i < 3; i++) {
      SFX.boop(i);
      await d.tween(.42, k => { const h = Math.sin(k * PI), sq = k < .2 ? (.2 - k) * 1.2 : 0;
        u.bodyG.position.y = h * .45; u.bodyG.scale.set(1 + sq, 1 - sq + h * .07, 1 + sq);
        u.arms[0].rotation.z = Math.sin(k * PI * 2) * .6; u.arms[1].rotation.z = -Math.sin(k * PI * 2) * .6; });
    }
    SFX.pop(); await d.tween(.9, k => { u.hat.position.y = .28 + Math.sin(k * PI) * .95; u.hat.rotation.y = k * PI * 4; });
    await d.tween(.6, k => { u.nose.rotation.z = Math.sin(k * PI * 6) * .35; });
    d.bubble(u.head, 'Hug?', 2.0, .75); await d.wait(1.1);
    SFX.chimeUp(); floatIcons(S.localToWorld(new V(0, 2.3, 1.1)), '♥', '#ff7aa8', 10, { spread: 1 });
    await d.tween(.9, k => { const e = Math.sin(k * PI / 2); u.bodyG.rotation.x = e * .2; u.arms[0].rotation.z = -e * .9; u.arms[1].rotation.z = e * .9;
      player.arms.forEach(a => { a.rotation.x = -1.3 * e; }); player.body.rotation.x = .22 * e; });
    await d.every(() => { player.arms.forEach(a => { a.rotation.x = -1.3; }); player.body.rotation.x = .22; return false; }, 1.3).catch(() => {});
    floatIcons(S.localToWorld(new V(0, 2.4, .8)), '❄', '#dff0ff', 6, { spread: 1.2 });
    await d.tween(.6, k => { const e = 1 - k; u.bodyG.rotation.x = e * .2; u.arms[0].rotation.z = -e * .9; u.arms[1].rotation.z = e * .9; player.arms.forEach(a => { a.rotation.x = -1.3 * e; }); player.body.rotation.x = .22 * e; });
    d.bubble(u.head, 'Best. Night. Ever.', 2.2, .75);
    await d.say('', 'He is much colder than expected. Totally worth it.');
    u.bodyG.position.y = 0; u.bodyG.scale.set(1, 1, 1); u.nose.rotation.z = 0;
  } });
