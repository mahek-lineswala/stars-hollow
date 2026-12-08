// "Huss huss huss": walk up to the lonely baller, he tells you how it is in this town, then the two of
// you do the duo dance to a little synthesised phonk loop (no recorded audio), and he sinks one.
import * as THREE from 'three';
import { V, PI } from '../../core/utils.js';
import { SFX } from '../../audio/sfx.js';
import { duck, VOL } from '../../audio/audio.js';
import { addInteraction, onEnd } from '../../interactions/helpers.js';
import { player } from '../../characters/player.js';
import { lightSpots, G } from '../../core/state.js';
import { burst, smoke } from '../../fx/effects.js';
import { COURT, L, BALLER, BALL, HUSS, hussTag } from './building.js';

const ease = k => k * k * (3 - 2 * k);
/** Put a character's rig back to neutral (the dance leaves arms out and the body tilted otherwise). */
const unpose = r => { r.body.position.y = 0; r.body.rotation.set(0, 0, 0); r.arms.forEach((a, i) => a.rotation.set(0, 0, i ? .18 : -.18)); if (r.legs) r.legs.forEach(l => l.rotation.set(0, 0, 0)); };
const SONG = 'Huss Huss Huss Phonk.mp3';           // lives in public/ (served at the site root, copied into dist on build)
const head = () => BALLER.g.position.clone().add(new V(0, 2.15, 0));
const breathe = (d, n = 3, gap = .38, size = 1) => d.every((dt, t) => {
  const i = Math.floor(t / gap); if (i < n && i !== breathe.last) { breathe.last = i; hussTag(head(), size); SFX.huss(); smoke(head().add(new V(0, -.3, 0)), 1, 0xffffff, { rise: .3, op: .12, life: .7, grow: .3 }); }
  return t > n * gap + .1; }, 4).then(() => { breathe.last = -1; });
breathe.last = -1;

addInteraction({ id: 'huss', title: 'The Open Court', pos: L(.6, 0, 1.6), r: 2.6, prompt: 'Watch the guy dribbling',
  run: async d => {
    const n = BALLER, spot = { pos: L(0, 3.2, 1.2), color: 0xff4d8a, int: 0 };
    lightSpots.push(spot);
    onEnd(d, () => { HUSS.mode = 'idle'; player.pose = null; unpose(player); duck(false); const i = lightSpots.indexOf(spot); if (i >= 0) lightSpots.splice(i, 1); G.poolT = 0;
      n.g.position.copy(n.home); n.g.rotation.y = 0; unpose(n); });
    await d.walkTo([L(.4, 0, 1.9)]); await d.face(n.g.position);
    // 1. the lonely wide shot: him, the hoop, and the party lights far behind
    await d.shot(L(3.6, 1.6, 3.2), L(.4, 1.2, -1.2), 1.1);
    d.bubble(n.g, 'In this town, everybody is at the Christmas party.', 2.8, 2.6); await d.wait(2.6);
    // 2. hard cut to a close-up: just breathing
    d.place(L(1.15, 2.05, 1.05), head().add(new V(0, -.2, 0))); await breathe(d, 3, .38, .55);
    // 3. back out
    d.place(L(2.6, 1.5, 2.4), L(.5, 1.2, -.6)); d.bubble(n.g, 'Everybody… except me.', 2.2, 2.6); await d.wait(2.2);
    d.place(L(1.15, 2.05, 1.05), head().add(new V(0, -.2, 0))); await breathe(d, 3, .34, .65);
    // 4. he clocks you: you're not at the party either. Duo time.
    d.place(L(2.6, 1.5, 2.4), L(.5, 1.2, -.6)); d.bubble(n.g, 'You’re not at the party either? Come on. Huss.', 2.4, 2.6); await d.wait(2.2);
    HUSS.mode = 'dance';
    const P1 = L(-.65, 0, .2), P2 = L(.65, 0, .2), faceAng = 0;
    BALL.position.copy(L(1.9, .12, -.6));                                                    // ball parked on the court
    d.fade(1, .25); await d.wait(.3);
    player.pos.copy(P1); player.g.position.copy(P1); player.g.rotation.y = faceAng; n.g.position.copy(P2); n.g.rotation.y = faceAng;
    d.place(L(0, 1.35, 4.6), L(0, 1.15, 0)); d.fade(0, .3);
    // the beat + the dance: bounce on every beat, arm pumps, a shoulder lean; "huss" tags on the 2 and 4
    // the song from public/ (143.5 bpm, first beat at 0.093 s, drop at ~3 s); the dance is locked to the
    // song's own clock, so it stays on beat even if a frame stutters. Falls back to the synth loop.
    duck(true);
    const song = new Audio(encodeURI('/' + SONG)); song.volume = Math.min(1, .9 * VOL.v + .1);
    let len, beat = 60 / 143.55, off = .093, clock;
    try { await song.play(); len = (isFinite(song.duration) && song.duration > 1 ? song.duration : 17.5) - .15; clock = () => song.currentTime; }
    catch { len = SFX.hussBeat(4, 100); beat = .6; off = 0; const t0 = performance.now(); clock = () => (performance.now() - t0) / 1000; }
    onEnd(d, () => { song.pause(); });
    let bt = -1;
    const dance = (r, t, side) => {
      const ph = Math.max(0, t - off) / beat, drop = t < 3 ? .45 : 1, k = Math.abs(Math.sin(PI * ph)) * drop, alt = Math.floor(ph) % 2 ? 1 : -1;
      r.body.position.y = -.06 + k * .09; r.body.rotation.z = Math.sin(PI * ph / 2) * .12 * side;
      r.arms[0].rotation.x = -1.2 + (alt > 0 ? -.5 * k : .25 * k); r.arms[1].rotation.x = -1.2 + (alt < 0 ? -.5 * k : .25 * k);
      r.arms[0].rotation.z = -.35; r.arms[1].rotation.z = .35;
      if (r.legs) { r.legs[0].rotation.x = alt > 0 ? -.25 * k : 0; r.legs[1].rotation.x = alt < 0 ? -.25 * k : 0; }
    };
    let pt = 0; player.pose = () => dance(player, pt, -1);
    await d.every(() => {
      const t = clock(); pt = t; dance(n, t, 1);
      spot.int = t < 3 ? 4 : 6 + 6 * Math.abs(Math.sin(PI * (t - off) / beat)); spot.color = [0xff4d8a, 0x7ad8ff, 0xb6ff8a, 0xffd36b][Math.floor((t - off) / (beat * 2)) % 4];
      const b = Math.floor((t - off) / beat); if (b !== bt) { bt = b; if (b % 2 === 1) { hussTag(head(), 1.1, 0xffe27a); hussTag(player.g.position.clone().add(new V(0, 2.15, 0)), 1.1, 0x9fe7ff); } if (b % 2 === 0) G.poolT = 0; }
      return t > len || song.ended; }, len + 2);
    song.pause(); player.pose = null; unpose(player); duck(false);
    // 5. he picks the ball back up and sinks one
    d.place(L(3.4, 1.7, 2.6), L(0, 2.2, -2.2));
    const from = n.g.position.clone().add(new V(.3, 1.8, 0)), to = L(0, 2.98, -2.62);
    await d.tween(.25, k => { n.arms[0].rotation.x = n.arms[1].rotation.x = -2.6 * k; BALL.position.copy(from); });
    await d.tween(1.0, k => { BALL.position.lerpVectors(from, to, k); BALL.position.y += Math.sin(k * PI) * 1.6; BALL.rotation.x += .2; });
    SFX.swish(); burst(to, 0xffd36b, 16, .6, .5, .05);
    await d.tween(.5, k => { BALL.position.copy(to); BALL.position.y -= 2.85 * ease(k); });
    d.bubble(n.g, 'Huss.', 1.8, 2.6); await breathe(d, 3, .3, 1);
    await d.wait(.6);
  } });
