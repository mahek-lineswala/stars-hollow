import { V, PI } from '../../core/utils.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, onEnd } from '../../interactions/helpers.js';
import { SNOWMAN as S, SNOWMAN2 as S2 } from './props.js';
import { player } from '../../characters/player.js';
import { floatIcons, burst } from '../../fx/effects.js';
import { duck, VOL } from '../../audio/audio.js';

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

/* ---------------- the other snowman twerks ----------------
   He turns his back, plants his stick hands on his "knees", bends over, and the bottom snowball pops
   up and back on every half-beat (squash and stretch), throwing gold and pink sparks each time. */
addInteraction({ id: 'twerk', title: 'The Other Snowman', pos: S2.position.clone(), r: 2.8, prompt: 'Hype up the other snowman',
  run: async d => {
    const u = S2.userData, home = S2.rotation.y;
    const reset = () => { S2.rotation.y = home; u.bodyG.rotation.set(0, 0, 0); u.bodyG.position.set(0, 0, 0); u.butt.position.set(0, 0, 0); u.butt.rotation.set(0, 0, 0); u.butt.scale.set(1, 1, 1);
      u.mid.rotation.set(0, 0, 0); u.head.rotation.set(0, 0, 0); u.arms.forEach(a => a.rotation.set(0, 0, 0)); u.hat.rotation.set(0, 0, 0); duck(false); };
    d.onEnd = (prev => () => { reset(); prev && prev(); })(d.onEnd);
    const walk = d.walkTo([S2.localToWorld(new V(0, 0, 2.2))]);
    await d.shot(S2.localToWorld(new V(2.4, 1.8, 3.4)), S2.localToWorld(new V(0, 1.4, 0)), 1.2); await walk; await d.face(S2.position);
    d.bubble(u.head, 'Oh, you want a show?', 2.0, .75); await d.wait(1.6);
    // turn round to face away from you
    SFX.squeak(); await d.tween(.6, k => { S2.rotation.y = home + PI * (k * k * (3 - 2 * k)); });
    // bend over, hands to knees
    await d.tween(.45, k => { const e = k * k * (3 - 2 * k); u.bodyG.rotation.x = .65 * e; u.mid.rotation.x = .15 * e; u.head.rotation.x = -.45 * e;
      u.arms.forEach((a, i) => { a.rotation.z = (i ? 2.2 : -2.2) * e; a.rotation.x = -.5 * e; }); });
    // camera low and behind him, so the bottom snowball is centre stage
    d.place(S2.localToWorld(new V(-2.7, 1.2, -1.5)), S2.localToWorld(new V(0, .85, 0)));   // (he's turned round: -z is your side now)
    // public/dilbar.mp3 from 18 s to the end (~11 s, 136 bpm, first beat 0.186 s in); the pops follow the
    // song's own clock so they land on the beat. Falls back to the synth loop if the file won't play.
    duck(true);
    const song = new Audio('/dilbar.mp3'), START = 18; song.volume = Math.min(1, .9 * VOL.v + .1);
    let len, half = 60 / 136 / 2, off = .186, clock;
    try {
      await new Promise((res, rej) => { if (song.readyState >= 1) res(); else { song.addEventListener('loadedmetadata', res, { once: true }); song.addEventListener('error', rej, { once: true }); setTimeout(rej, 4000); } });
      song.currentTime = START; await song.play();
      len = (isFinite(song.duration) ? song.duration - START : 11) - .1; clock = () => song.currentTime - START;
    } catch { len = SFX.hussBeat(4, 116); half = 60 / 116 / 2; off = 0; const t0 = performance.now(); clock = () => (performance.now() - t0) / 1000; }
    onEnd(d, () => song.pause());
    let last = -1;
    await d.every(() => { const t = Math.max(0, clock() - off);
      const ph = (t / half) % 1, pop = Math.sin(ph * PI);                 // one pop per half-beat
      const up = pop * pop;
      u.butt.position.y = .1 * up - .02; u.butt.position.z = -.12 * up; u.butt.rotation.x = -.35 * up;      // up and back
      u.butt.scale.set(1 + .08 * (1 - up), 1 - .1 * (1 - up) + .06 * up, 1 + .08 * (1 - up));               // squash on the drop
      u.bodyG.position.y = -.03 * up; u.mid.rotation.z = Math.sin(t * PI / half / 2) * .06; u.hat.rotation.z = Math.sin(t * 9) * .08;
      const n = Math.floor(t / half);
      if (n !== last) { last = n;
        const p = S2.localToWorld(new V(0, .6, -.55));
        burst(p, n % 2 ? 0xffd36b : 0xff6fb0, 18, 2.2, 2.2, .13);
        if (n % 4 === 0) { burst(p, 0xffffff, 10, 2.8, 1.5, .1); SFX.sparkle(); } }
      return t + off > len || song.ended; }, len + 2);
    song.pause();
    // big finish: one last pop with a shower of sparks, then he stands up, satisfied
    const p = S2.localToWorld(new V(0, .7, -.5));
    burst(p, 0xffd36b, 50, 3.4, 2.5, .14); burst(p, 0xff6fb0, 40, 3, 2.5, .13); burst(p, 0x7ad8ff, 30, 2.6, 2, .12); SFX.chimeUp();
    duck(false);
    await d.tween(.5, k => { const e = 1 - k; u.bodyG.rotation.x = .65 * e; u.mid.rotation.x = .15 * e; u.head.rotation.x = -.45 * e; u.butt.position.set(0, 0, 0); u.butt.rotation.x = 0; u.butt.scale.set(1, 1, 1);
      u.arms.forEach((a, i) => { a.rotation.z = (i ? 2.2 : -2.2) * e; a.rotation.x = -.5 * e; }); });
    await d.tween(.5, k => { S2.rotation.y = home + PI * (1 - k * k * (3 - 2 * k)); });
    d.shot(S2.localToWorld(new V(2.4, 1.8, 3.4)), S2.localToWorld(new V(0, 1.4, 0)), .8);
    d.bubble(u.head, 'Don’t tell the other snowman.', 2.4, .75); await d.wait(2.4);
  } });
