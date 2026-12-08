// Black, White & Read: "one for the matinee?" and the whole world turns into a silent movie.
// Grain, flicker, a ragtime piano, title cards, a heroine who learns the cocoa is gone and faints
// like it's 1921. Iris out, THE END, colour comes back. (The cocoa was never gone.)
import { V, PI } from '../../core/utils.js';
import { SHOPS } from '../../world/kit.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, visit, doorGlow, onEnd } from '../../interactions/helpers.js';
import { G, lightSpots } from '../../core/state.js';
import { burst, smoke } from '../../fx/effects.js';
import { player } from '../../characters/player.js';
import { canvas } from '../../core/engine.js';
import * as THREE from 'three';

const B = SHOPS.theater;
const voice = new THREE.Object3D(); voice.position.set(2.2, 2.4, B.d / 2 + .2); B.group.add(voice);   // the box office window

// the film look: one overlay (grain + scratches + vignette + iris + title cards), built on first use
let F = null;
function film() {
  if (F) return F;
  const root = document.createElement('div');
  root.style.cssText = 'position:fixed;inset:0;z-index:44;pointer-events:none;opacity:0;transition:opacity .25s';
  const grain = document.createElement('canvas'); grain.width = 320; grain.height = 180;
  grain.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:.12;mix-blend-mode:screen';
  const vig = document.createElement('div'); vig.style.cssText = 'position:absolute;inset:0;background:radial-gradient(ellipse at 50% 50%,transparent 52%,rgba(0,0,0,.82) 100%)';
  const iris = document.createElement('div'); iris.style.cssText = 'position:absolute;inset:0';
  const card = document.createElement('div');
  card.style.cssText = 'position:absolute;inset:0;background:#0a0a0a;display:flex;align-items:center;justify-content:center;opacity:0';
  card.innerHTML = '<div style="border:3px double #e9e3d2;outline:1px solid #e9e3d2;outline-offset:8px;padding:34px 54px;max-width:70vw;text-align:center;color:#ece6d6;font:italic 600 clamp(20px,3.6vw,42px)/1.35 Georgia,\'Times New Roman\',serif;letter-spacing:.04em;text-shadow:0 0 6px rgba(255,255,255,.25)"><div style="font-size:.6em;opacity:.8;margin-bottom:10px">❦</div><div class="t"></div><div style="font-size:.6em;opacity:.8;margin-top:10px">❦</div></div>';
  root.append(card, grain, vig, iris); document.body.appendChild(root);
  const gx = grain.getContext('2d'), img = gx.createImageData(320, 180);
  let acc = 0, lines = [];
  F = {
    root, card, iris, r: 1,
    // grain, dust and scratches at ~18 fps; the image flickers in brightness like an old print
    tick(dt) {
      acc += dt; if (acc < 1 / 18) return; acc = 0;
      const a = img.data; for (let i = 0; i < a.length; i += 4) { const v = Math.random() < .5 ? 0 : Math.random() * 255; a[i] = a[i + 1] = a[i + 2] = v; a[i + 3] = 255; }
      gx.putImageData(img, 0, 0);
      if (Math.random() < .3) lines.push({ x: Math.random() * 320, life: 2 + Math.random() * 6 });
      gx.fillStyle = 'rgba(255,255,255,.9)'; lines = lines.filter(l => { gx.fillRect(l.x, 0, 1, 180); l.x += (Math.random() - .5) * 3; return --l.life > 0; });
      gx.fillStyle = '#000'; for (let i = 0; i < 4; i++) if (Math.random() < .5) gx.fillRect(Math.random() * 320, Math.random() * 180, 1 + Math.random() * 3, 1 + Math.random() * 2);
      const b = .88 + Math.random() * .2;
      canvas.style.filter = `grayscale(1) sepia(.28) contrast(1.4) brightness(${b.toFixed(2)})`;
      card.style.filter = `brightness(${(b + .05).toFixed(2)})`;
      // the frame jitters a pixel or two, like film slipping in the gate
      canvas.style.transform = Math.random() < .25 ? `translateY(${(Math.random() * 2.4 - 1.2).toFixed(1)}px)` : '';
      F.setIris(F.r);
    },
    setIris(r) { F.r = r; iris.style.background = r >= 1 ? 'none' : `radial-gradient(circle at 50% 50%,transparent ${(r * 75).toFixed(1)}vmax,#000 ${(r * 75 + .4).toFixed(1)}vmax)`; },
    on() { root.style.opacity = 1; },
    off() { root.style.opacity = 0; card.style.opacity = 0; F.setIris(1); canvas.style.filter = ''; canvas.style.transform = ''; },
  };
  return F;
}

addInteraction({ id: 'theater', title: 'Black, White & Read', pos: B.doorWorld, r: 4.6, prompt: 'Catch the matinee',
  run: async d => {
    const f = film();
    let music = null, mode = 'idle', t = 0, faint = 0, stand = null;
    const reset = () => { player.pose = null; player.g.rotation.order = 'XYZ'; player.g.rotation.set(0, player.g.rotation.y, 0); player.body.rotation.set(0, 0, 0);
      player.arms.forEach((a, i) => a.rotation.set(0, 0, i ? .18 : -.18)); };
    G.chase = 24;
    onEnd(d, () => { G.chase = 7; f.off(); music && music.stop(); reset(); });
    await visit(d, B, { side: 1.5, dist: 7.5, height: 2.2, lookY: 3.2 });
    SFX.popcorn(6); doorGlow(d, B, 9);
    const door = B.group.localToWorld(new V(0, 1.6, B.d / 2 + .6));
    for (let i = 0; i < 3; i++) setTimeout(() => burst(door, 0xfff2c0, 14, 1.6, 3.5, .1), i * 450);
    d.bubble(voice, 'One for the matinee? Today’s a silent picture.', 2.4, 0); await d.wait(2.2);
    // turn round to face the street: the theater front becomes the backdrop of the "set"
    const pp = player.g.position.clone(), out = B.group.localToWorld(new V(0, 0, B.d / 2 + 20)).sub(pp).setY(0).normalize(), side = new V(out.z, 0, -out.x);
    await d.face(pp.clone().addScaledVector(out, 5));
    stand = pp.clone();
    // a key light on the "set", so the star isn't a silhouette against the lobby doors
    const key = { pos: pp.clone().addScaledVector(out, 2.2).add(new V(0, 2.4, 0)), color: 0xfff4e0, int: 9 }; lightSpots.push(key); G.poolT = 0;
    onEnd(d, () => { const i = lightSpots.indexOf(key); if (i >= 0) lightSpots.splice(i, 1); G.poolT = 0; });
    // the pose machine: every "act" of the film is a mode
    player.g.rotation.order = 'YXZ';
    player.pose = () => {
      const [L, R] = player.arms, dt = 1 / 60; t += dt;
      if (mode === 'strut') {            // a jaunty sped-up stroll on the spot, tipping an imaginary hat
        const s = Math.sin(t * 16); player.legs[0].rotation.x = s * .7; player.legs[1].rotation.x = -s * .7; player.body.position.y = Math.abs(Math.cos(t * 16)) * .1;
        L.rotation.x = -s * .9; R.rotation.x = -2.6 + Math.sin(t * 8) * .25; R.rotation.z = -.35; player.body.rotation.z = Math.sin(t * 8) * .06;
      } else if (mode === 'gasp') {      // hands flung to cheeks, little hops
        L.rotation.x = R.rotation.x = -2.55; L.rotation.z = .45; R.rotation.z = -.45; player.body.position.y = Math.abs(Math.sin(t * 11)) * .22; player.body.rotation.x = -.12; player.body.rotation.z = 0;
        player.legs[0].rotation.x = player.legs[1].rotation.x = 0;
      } else if (mode === 'swoon') {     // back of the hand to the forehead, the other arm flung out, then TIMBER
        R.rotation.x = -2.75; R.rotation.z = -.95; L.rotation.x = -.6; L.rotation.z = -1.2; player.body.rotation.x = -.18 - .1 * Math.sin(t * 3); player.body.rotation.z = 0; player.body.position.y = 0;
        player.legs[0].rotation.x = player.legs[1].rotation.x = 0;
        const e = faint * faint;
        player.g.rotation.set(-1.45 * e, player.g.rotation.y, 0); player.g.position.copy(stand).add(new V(0, .32 * e, 0)).addScaledVector(out, .25 * e);
      }
    };
    const card = async (html, dur) => { f.card.querySelector('.t').innerHTML = html; f.card.style.opacity = 1; SFX.projector(.3); await d.every(dt => { f.tick(dt); return false; }, dur).catch(() => {}); f.card.style.opacity = 0; };
    const roll = (dur, fn) => d.every((dt, tt) => { f.tick(dt); fn && fn(dt, tt); return false; }, dur).catch(() => {});
    const stage = (dist, h, lookH, sx = 0) => d.place(pp.clone().addScaledVector(out, dist).addScaledVector(side, sx).add(new V(0, h, 0)), pp.clone().add(new V(0, lookH, 0)).addScaledVector(side, sx * .25));
    // the film starts: a flash of white leader, the projector rattles, colour drains away
    SFX.whoosh(.4); f.on(); f.tick(1);
    music = SFX.rag(2, 196);
    await card('STARS HOLLOW PICTURES<br><span style="font-size:.6em">presents</span><br>“A WINTER’S FOLLY”', 2.6);
    // act one: a stroll
    stage(3.3, 1.6, 1.35, .35); mode = 'strut'; t = 0;
    await roll(2.6);
    await card('Our heroine hears there is<br><b>FREE COCOA</b> inside!', 2.3);
    // act two: delight
    stage(3.0, 1.75, 1.7, -.5); mode = 'gasp'; t = 0; SFX.boop(2);
    await roll(.4); for (let i = 0; i < 3; i++) setTimeout(() => burst(pp.clone().add(new V(0, 2.3, 0)), 0xffffff, 8, .8, 1, .05), i * 250);
    await roll(1.6);
    await card('But ALAS!<br>The cocoa…<br>is <b>ALL GONE.</b>', 2.3);
    music.stop(); music = null; SFX.wahwah();
    // act three: the swoon. hold it… hold it… TIMBER.
    stage(4.0, 1.4, 1.0, 2.6); mode = 'swoon'; t = 0; faint = 0;
    await roll(1.6);
    await d.every((dt, tt) => { f.tick(dt); faint = Math.min(1, tt / .55); return faint >= 1; }, 1);
    SFX.thud(1.2); smoke(pp.clone().addScaledVector(out, .9).add(new V(0, .2, 0)), 8, 0xffffff, { rise: .3, op: .35, life: 1.2 }); burst(pp.clone().addScaledVector(out, .9).add(new V(0, .2, 0)), 0xffffff, 16, 1.4, 3, .06);
    await roll(1.0);
    // iris out on her, then THE END
    const lying = player.body.localToWorld(new V(0, .9, 0));
    d.place(lying.clone().addScaledVector(out, 2.6).addScaledVector(side, 1.2).add(new V(0, 1.3, 0)), lying);
    await d.every((dt, tt) => { f.tick(dt); f.setIris(1 - Math.min(1, tt / 1.3) * .93); return tt > 1.3; }, 1.4);
    await roll(.5);
    f.setIris(1); await card('THE END', 2.0);
    // the house lights come up: colour floods back
    await d.fade(1, .3); f.off(); mode = 'idle'; faint = 0; reset(); player.pos.copy(stand); player.g.position.copy(stand);
    d.place(B.group.localToWorld(new V(1.8, 2.0, B.d / 2 + 7.0)), pp.clone().add(new V(0, 1.4, 0)));
    await d.fade(0, .5);
    d.bubble(player.g, '…I need cocoa.', 1.6, 2.5); await d.wait(1.6);
    SFX.popcorn(3);
    d.bubble(voice, 'Cocoa’s free tonight, hon. It was never gone.', 2.6, 0); await d.wait(2.6);
  } });
