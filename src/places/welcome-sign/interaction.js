// The welcome sign: a slow look at the sign and its snowman family, then a choice:
// take a photo with the sign (the snowmen pose too), say hi to the snowmen, or head into town.
import { V, PI } from '../../core/utils.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, onEnd } from '../../interactions/helpers.js';
import { SIGN, SIGNPOS } from './building.js';
import { player } from '../../characters/player.js';
import { G } from '../../core/state.js';
import { burst, floatIcons } from '../../fx/effects.js';

const L = SIGN.L;
function flash() {
  const f = document.createElement('div');
  f.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:.95;z-index:20;pointer-events:none;transition:opacity .6s ease';
  document.body.appendChild(f); requestAnimationFrame(() => requestAnimationFrame(() => { f.style.opacity = 0; })); setTimeout(() => f.remove(), 800);
}
const hop = (d, m, delay = 0, n = 2) => d.every((dt, t) => { const k = Math.max(0, t - delay); m.userData.bodyG.position.y = Math.abs(Math.sin(k * 7)) * .25 * (k < n * .45 ? 1 : 0); return k > n * .45 + .1; }, delay + n * .45 + .3).catch(() => {});
const waveArm = (d, m, dur = 1.4) => d.every((dt, t) => { m.userData.arms[1].rotation.z = Math.sin(t * 10) * .45 + .3; return t > dur; }, dur + .2).then(() => { m.userData.arms[1].rotation.z = 0; }).catch(() => {});

addInteraction({ id: 'sign', title: 'Welcome to Stars Hollow', pos: L(0, 0, 2.6), r: 3.6, prompt: 'Visit the town sign',
  run: async d => {
    const all = [SIGN.big, ...SIGN.small];
    onEnd(d, () => all.forEach(m => { m.userData.bodyG.position.y = 0; m.userData.arms.forEach(a => a.rotation.z = 0); }));
    // stand off to the left so you never block the sign
    const spot = L(-2.7, 0, 3.3);
    const walk = d.walkTo([spot]);
    await d.shot(L(.6, 2.4, 9.5), L(.2, 1.7, 0), 1.6);
    await walk; await d.face(L(0, 0, 0));
    SFX.windChime();
    // slow push-in on the sign, the whole family in frame
    await d.shot(L(.35, 2.05, 6.6), L(.2, 1.75, 0), 3.2);
    await d.say('Stars Hollow, Connecticut', 'Founded 1779. A small town where everybody knows everybody, town meetings are a contact sport, and Christmas is taken very, very seriously.');
    await d.shot(L(2.4, 1.6, 3.6), L(3.4, 1.3, .3), 1.4);
    waveArm(d, SIGN.big);
    await d.say('', 'Someone built a whole snowman family to guard the sign. The big one has a proper top hat. The little ones have opinions about scarves.');
    for (;;) {
      await d.shot(L(.35, 2.05, 6.6), L(.2, 1.75, 0), 1.0);
      const c = await d.choose(['Take a photo with the sign', 'Say hi to the snowmen', 'Head into town'], { prompt: 'What now?' });
      if (c === 2) break;
      if (c === 0) {
        const pose = L(-.6, 0, 1.55);
        await d.walkTo([pose]); await d.face(L(0, 0, 8));
        await d.shot(L(.15, 1.75, 6.0), L(.1, 1.6, 0), 1.0);
        await d.say('', 'Everybody squeeze in. Say “cocoa!”', .6);
        all.forEach((m, i) => hop(d, m, i * .08, 1));
        await d.every((dt, t) => { player.arms[0].rotation.x = player.arms[1].rotation.x = -2.6; player.arms[0].rotation.z = -.3; player.arms[1].rotation.z = .3; return t > .7; }, .9).catch(() => {});
        SFX.tick(); flash(); burst(L(0, 2.2, 1.2), 0xffffff, 30, 2.2, 1.2, .08);
        await d.wait(.7); player.arms.forEach(a => a.rotation.set(0, 0, a.position.x > 0 ? .18 : -.18));
        G.photos = (G.photos || 0) + 1;
        await d.say('', G.photos > 1 ? `Photo number ${G.photos}. The big snowman blinked in this one too. He always blinks.` : 'Click. Perfect: you, the sign, five snowmen and a lot of fairy lights. The big snowman blinked, obviously.');
        await d.walkTo([spot]); await d.face(L(0, 0, 0));
      } else {
        await d.shot(L(.4, 1.5, 4.4), L(.2, .9, .6), 1.1);
        SFX.sparkle();
        all.forEach((m, i) => hop(d, m, i * .15, 2));
        waveArm(d, SIGN.big, 1.6);
        floatIcons(L(-3.1, 1.6, .7), '♥', '#ff7aa8', 3, { size: .25 }); floatIcons(L(3.9, 1.6, .4), '♥', '#ff7aa8', 3, { size: .25 });
        await d.wait(1.2);
        await d.say('', 'The little ones hop, the big one waves. You are fairly sure snowmen are not supposed to do that. You decide not to mention it to anyone.');
      }
    }
    await d.shot(L(1.8, 2.6, 7.5), new V(0, 3, 30), 1.6);
    await d.say('', 'Follow Main Street up to the square. The gazebo is the one with all the lights.');
  } });
