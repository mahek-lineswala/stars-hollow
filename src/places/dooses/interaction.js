// Doose's Market: a perfect apple pyramid by the door. You take ONE apple from the bottom row.
// The whole display wobbles, then avalanches across the sidewalk, apples bouncing and rolling everywhere.
// You freeze. "…oopsie." The grocer bursts out of the door yelling WHY, and you're paying for all thirty.
// The 30 apples are one InstancedMesh (one draw call).
import * as THREE from 'three';
import { V } from '../../core/utils.js';
import { duck } from '../../audio/audio.js';
import { SHOPS } from '../../world/kit.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, visit, doorGlow, onEnd } from '../../interactions/helpers.js';
import { std, box, mesh } from '../../core/materials.js';
import { floatIcons } from '../../fx/effects.js';
import { player } from '../../characters/player.js';
import { person, walkAnim, SKINS } from '../../characters/npcs.js';
import { scene } from '../../core/engine.js';

const B = SHOPS.dooses, R = .085;
const P = (() => {
  const g = new THREE.Group(); g.position.set(2.0, 0, B.d / 2 + 1.25); g.userData.dynamic = true;
  const wood = std(0x8a5a32, { r: .8 });
  box(1.0, .55, .7, wood, 0, .275, 0, g); box(1.04, .04, .74, std(0x6a4224, { r: .8 }), 0, .56, 0, g, false);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(.5, .22), new THREE.MeshStandardMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 56; const x = c.getContext('2d');
    x.fillStyle = '#f6ecd0'; x.fillRect(0, 0, 128, 56); x.fillStyle = '#b3172b'; x.font = '800 22px Nunito, sans-serif'; x.textAlign = 'center'; x.fillText('APPLES', 64, 25); x.font = '700 16px Nunito, sans-serif'; x.fillStyle = '#2a2a2a'; x.fillText('DO NOT TOUCH', 64, 46);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(), roughness: .8 }));
  sign.position.set(0, .32, .356); g.add(sign);
  // pyramid layout: 4x4, 3x3, 2x2, 1 on top of the crate
  const home = [];
  for (let L = 0; L < 4; L++) { const n = 4 - L; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) home.push(new V((i - (n - 1) / 2) * R * 2.05, .58 + R + L * R * 1.45, (j - (n - 1) / 2) * R * 2.05)); }
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(R, 10, 8), std(0xffffff, { r: .45 }), home.length);
  const c = new THREE.Color(); home.forEach((p, i) => im.setColorAt(i, c.setHex(i % 5 === 2 ? 0x8fbf3a : 0xc8202e)));
  im.castShadow = true; im.frustumCulled = false; g.add(im);
  const voice = new THREE.Object3D(); voice.position.set(-2.0, 2.3, -1.1); g.add(voice);
  return { g, im, home, voice };
})();
// the one apple you actually take, held in your hand
const HELD = (() => { const g = new THREE.Group(); g.userData.dynamic = true; mesh(new THREE.SphereGeometry(R, 12, 10), std(0xc8202e, { r: .45 }), 0, 0, 0, g, false);
  box(.012, .04, .012, std(0x4a3020), 0, R + .015, 0, g, false); box(.05, .008, .025, std(0x3f8a32), .025, R + .02, 0, g, false); return g; })();
// the grocer: waits inside until you've ruined everything
const GROCER = person({ coat: 0x3d5a8a, len: .5, apron: true, hat: 'cap', hatC: 0xb3172b, hair: 0x3a2a20, skin: SKINS[1], legs: 0x2a2c34 });
GROCER.g.visible = false;
// a vintage chrome mic on a stand, for one very specific song
const MIC = (() => { const g = new THREE.Group(); g.userData.dynamic = true; const chrome = std(0xd8dde4, { r: .25, m: .9 }), blk = std(0x1a1a1e, { r: .6 });
  mesh(new THREE.CylinderGeometry(.16, .2, .04, 20), blk, 0, .02, 0, g, false);
  mesh(new THREE.CylinderGeometry(.012, .012, 1.62, 10), chrome, 0, .83, 0, g, false);
  mesh(new THREE.CylinderGeometry(.045, .038, .14, 16), chrome, 0, 1.7, 0, g, false);
  mesh(new THREE.SphereGeometry(.05, 16, 12), std(0xa9b0b8, { r: .5, m: .7 }), 0, 1.79, 0, g, false);
  box(.07, .02, .02, blk, 0, 1.63, 0, g, false); return g; })();
// the 80s music-video look: a soft lavender haze, blooming edges, slightly washed colours
let HZ = null;
function haze(on) {
  const cv = document.querySelector('canvas');
  if (!HZ) { HZ = document.createElement('div'); HZ.style.cssText = 'position:fixed;inset:0;z-index:30;pointer-events:none;opacity:0;transition:opacity .5s;background:radial-gradient(ellipse at 50% 42%,rgba(255,255,255,0) 38%,rgba(226,214,255,.45) 78%,rgba(240,234,255,.75) 100%);mix-blend-mode:screen'; document.body.appendChild(HZ); }
  HZ.style.opacity = on ? 1 : 0;
  if (cv) { cv.style.transition = 'filter .5s'; cv.style.filter = on ? 'saturate(.78) contrast(.9) brightness(1.08) hue-rotate(-8deg)' : ''; }
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S1 = new V(1, 1, 1);
const AX = new V(1, 0, 0);
const put = (i, p, rot) => { Q.setFromAxisAngle(AX, rot || 0); M.compose(p, Q, S1); P.im.setMatrixAt(i, M); };

addInteraction({ id: 'dooses', title: "Doose's Market", pos: B.doorWorld, r: 4.6, prompt: 'Take an apple at Doose’s',
  run: async d => {
    const N = P.home.length, pos = P.home.map(p => p.clone()), vel = P.home.map(() => new V()), spin = new Float32Array(N);
    const draw = () => { for (let i = 0; i < N; i++) put(i, pos[i], spin[i]); P.im.instanceMatrix.needsUpdate = true; };
    const pick = 3;
    B.group.add(P.g); draw();
    const hand = (n, o = new V(0, -.6, .02)) => n.arms[1].localToWorld(o.clone());
    let held = null;                                                     // who's holding the apple
    const tick = () => { if (held) HELD.position.copy(hand(held)); };
    const resetArms = n => n.arms.forEach((a, i) => a.rotation.set(0, 0, i ? .18 : -.18));
    let song = null;
    onEnd(d, () => { haze(false); scene.remove(MIC); if (song) { song.pause(); song = null; duck(false); } B.group.remove(P.g); scene.remove(HELD); held = null; player.pose = null; player.body.rotation.set(0, 0, 0); resetArms(player);
      GROCER.g.visible = false; resetArms(GROCER); GROCER.body.position.y = 0; GROCER.body.rotation.set(0, 0, 0); for (const l of GROCER.legs) l.rotation.set(0, 0, 0); GROCER.body.rotation.set(0, 0, 0); });
    await visit(d, B);
    const W = (x, y, z) => P.g.localToWorld(new V(x, y, z));
    // step up to the crate
    await d.walkTo([W(-.1, 0, 1.0)]).catch(() => {}); await d.face(W(0, 0, 0));
    const pp = player.g.position.clone(), fw = new V(Math.sin(player.g.rotation.y), 0, Math.cos(player.g.rotation.y)), side = new V(fw.z, 0, -fw.x);
    const at = (s, f, y) => pp.clone().addScaledVector(side, s).addScaledVector(fw, f).add(new V(0, y, 0));
    await d.shot(at(1.9, 1.1, 1.35), at(.2, .55, .85), 1.0);
    // 1. lean in and reach for one apple on the bottom row
    let lean = 0, reach = 0, lift = 0, oops = 0, give = 0, t0 = 0;
    player.pose = () => {
      const [L, Rt] = player.arms; t0 += 1 / 60;
      player.body.rotation.x = .38 * lean - .08 * oops;
      Rt.rotation.x = -.75 * reach - 2.0 * lift - 1.4 * give; Rt.rotation.z = .18 - .5 * lift + .2 * give;
      if (oops) { L.rotation.x = -2.55 * oops; L.rotation.z = -.18 + .62 * oops; Rt.rotation.x = Rt.rotation.x * (1 - oops) - 2.55 * oops; Rt.rotation.z = Rt.rotation.z * (1 - oops) - .62 * oops;
        player.body.position.y = -.06 * oops; player.body.rotation.z = Math.sin(t0 * 9) * .04 * oops; }
      tick();
    };
    await d.tween(.55, k => { lean = reach = k * k * (3 - 2 * k); });
    // the apple rolls out of the pyramid into your palm
    const from = pos[pick].clone(), palm = P.g.worldToLocal(hand(player)), mid = from.clone().lerp(palm, .5).add(new V(0, .06, 0));
    await d.tween(.45, k => { const a = from.clone().lerp(mid, k), b = mid.clone().lerp(palm, k); pos[pick].copy(a.lerp(b, k)); spin[pick] = -k * 3; draw(); });
    pos[pick].set(0, -50, 0); draw(); scene.add(HELD); held = player; tick(); SFX.squeak();
    // 2. stand up and admire it
    d.shot(at(1.0, 1.7, 1.75), at(.1, 0, 1.6), .9);
    await d.tween(.6, k => { const e = k * k * (3 - 2 * k); lean = reach = 1 - e; lift = e; });
    await d.every((dt, t) => { HELD.rotation.y += dt * 2.2; return t > .5; }, .6);
    d.bubble(player.g, 'Perfect.', 1.3, 2.5);
    await d.every((dt, t) => { HELD.rotation.y += dt * 2.2; return t > 1.0; }, 1.1);
    // …the pyramid has noticed
    d.shot(at(1.5, .2, 1.25), at(0, 1.0, .75), .4);
    await d.every((dt, t) => { HELD.rotation.y += dt * 2.2; for (let i = 0; i < N; i++) if (i !== pick) pos[i].x = P.home[i].x + Math.sin(t * 40 + i) * .006 * t; draw(); return t > 1.1; }, 1.2);
    // 3. avalanche
    d.shot(at(2.2, -3.0, 2.3), at(0, 1.0, .5), 1.2);
    for (let i = 0; i < N; i++) if (i !== pick) { const o = P.home[i].clone().setY(0); vel[i].set(o.x * 4.5 + (Math.random() - .5) * .8, .6 + Math.random() * 1.1, Math.abs(o.z) * 2 + .5 + Math.random() * 1.1); }
    let boops = 0;
    const roll = (dt) => {
      for (let i = 0; i < N; i++) { if (i === pick) continue; const p = pos[i], v = vel[i];
        v.y -= 9.8 * dt; p.addScaledVector(v, dt);
        const floor = (Math.abs(p.x) < .5 && Math.abs(p.z) < .35) ? .58 + R : R;          // crate top or the sidewalk
        if (p.y < floor) { p.y = floor; if (v.y < -1.2 && boops < 40 && Math.random() < .5) { boops++; SFX.plop(Math.min(1, -v.y / 4)); } v.y = -v.y * .42; v.x *= .82; v.z *= .82; }
        if (p.y <= floor + .001) { v.x *= 1 - dt * 1.8; v.z *= 1 - dt * 1.8; }
        spin[i] += Math.hypot(v.x, v.z) * dt / R; }
      draw(); };
    await d.every((dt, t) => { roll(dt); return t > 2.6; }, 2.8);
    // 4. oopsie: hands to cheeks, apple still in one of them
    const face = at(0, 0, 1.65);
    d.shot(at(1.6, 1.3, 1.75), face, .5);
    await d.tween(.35, k => { roll(1 / 60); oops = k * k * (3 - 2 * k); });
    floatIcons(face.clone().add(new V(.25, .35, 0)), '💦', '#9fd0ff', 3, { spread: .3, size: .22 });
    d.bubble(player.g, '…oopsie.', 1.8, 2.5);
    await d.every(dt => { roll(dt); return false; }, 1.7).catch(() => {});
    // 5. the grocer bursts out
    SFX.doorBell(); doorGlow(d, B);
    const door = B.group.localToWorld(new V(-.2, 0, B.d / 2 - .2)), stop = at(1.45, .25, 0);
    GROCER.g.position.copy(door); GROCER.g.visible = true; resetArms(GROCER);
    const wide = () => d.place(at(.75, -4.2, 2.1), at(.75, 0, 1.55));
    wide();
    const run = stop.clone().sub(door), dist = run.length(); run.normalize();
    GROCER.g.rotation.y = Math.atan2(run.x, run.z);
    await d.every((dt, t) => { const k = Math.min(1, t * 5.5 / dist); GROCER.g.position.copy(door).addScaledVector(run, dist * k); walkAnim(GROCER, 5.5, dt, .9);
      GROCER.arms[0].rotation.z = -.18 - .5; GROCER.arms[1].rotation.z = .18 + .5; roll(dt); return k >= 1; }, 3);
    for (const l of GROCER.legs) l.rotation.x = 0;
    const toP = player.g.position.clone().sub(GROCER.g.position); GROCER.g.rotation.y = Math.atan2(toP.x, toP.z);
    d.face(GROCER.g.position, .3).catch(() => {});
    // WHY. WHY. WHY.
    const yell = async (txt, size, dur) => {
      d.bubble(GROCER.g, txt, dur, 2.65); const el = document.body.lastElementChild;
      if (el && el.classList.contains('bubble')) { el.style.fontSize = size; el.style.fontWeight = '900'; el.style.color = '#b3172b'; }
      SFX.thud(.6);
      await d.every((dt, t) => { const f = Math.sin(t * 26);
        GROCER.arms[0].rotation.x = GROCER.arms[1].rotation.x = -2.7 + f * .35; GROCER.arms[0].rotation.z = -.5 - f * .25; GROCER.arms[1].rotation.z = .5 + f * .25;
        GROCER.body.position.y = Math.abs(Math.sin(t * 13)) * .14; GROCER.body.rotation.z = Math.sin(t * 7) * .06; return t > dur * .85; }, dur);
    };
    await yell('WHY?!', '20px', 1.0);
    await yell('WHY?!!', '24px', 1.0);
    d.shot(GROCER.g.position.clone().add(toP.clone().normalize().multiplyScalar(2.9)).add(new V(0, 1.85, 0)), GROCER.g.position.clone().add(new V(0, 1.6, 0)), .35);
    await yell('WHY WOULD YOU DO THAT?!', '26px', 2.0);
    GROCER.body.position.y = 0; GROCER.body.rotation.z = 0;
    // 6. you sheepishly hand back the one apple
    wide();
    await d.tween(.5, k => { const e = k * k * (3 - 2 * k); oops = 1 - e; give = e; GROCER.arms[1].rotation.x = -2.7 + 1.35 * e; GROCER.arms[0].rotation.x = -2.7 * (1 - e); GROCER.arms[0].rotation.z = -.18; GROCER.arms[1].rotation.z = .18; });
    d.bubble(player.g, '…here. You can have this one back.', 2.0, 2.5); await d.wait(1.3);
    held = GROCER; tick(); SFX.blip();
    await d.tween(.35, k => { give = 1 - k; });
    await d.wait(.4);
    for (let k = 0; k < 4; k++) setTimeout(() => SFX.kaching(), k * 220);
    floatIcons(GROCER.g.position.clone().add(new V(0, 2.3, 0)), '¢', '#ffd36b', 10, { spread: 1.0 });
    d.bubble(GROCER.g, 'Thirty apples. $14.50. Exact change.', 2.6, 2.65); await d.wait(2.6);
    d.bubble(player.g, '…', 1.2, 2.5); await d.wait(1.0);
    // 7. "It's okay. I was kidding." …and then HE Rickrolls YOU: a vintage mic, an 80s music-video haze, a camera just for him
    d.place(at(2.2, -4.6, 2.2), at(.9, 0, 1.3));
    d.bubble(GROCER.g, 'It’s okay. I was kidding.', 2.0, 2.65); await d.wait(1.4);
    // he turns to face the street: this one's for the camera
    const gp = GROCER.g.position.clone(), gy0 = GROCER.g.rotation.y, gy1 = Math.atan2(-fw.x, -fw.z);
    let dy = gy1 - gy0; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    await d.tween(.35, k => { GROCER.g.rotation.y = gy0 + dy * k; });
    const gf = new V(-fw.x, 0, -fw.z), gs = new V(gf.z, 0, -gf.x);
    MIC.position.copy(gp).addScaledVector(gf, .42); MIC.rotation.y = gy1 + Math.PI; MIC.scale.set(1, .01, 1); scene.add(MIC);
    SFX.pop();
    // the music-video shot: medium close-up from the front, slightly below eye level, slowly drifting in
    const camA = gp.clone().addScaledVector(gf, 2.1).addScaledVector(gs, -.35).add(new V(0, 1.55, 0)), camB = gp.clone().addScaledVector(gf, 1.75).addScaledVector(gs, -.2).add(new V(0, 1.6, 0));
    const look = gp.clone().addScaledVector(gf, .1).add(new V(0, 1.68, 0));
    d.place(camA, look); haze(true);
    player.pose = () => {                       // you: frozen, arms half out, mouth open
      player.arms[0].rotation.x = player.arms[1].rotation.x = -.35; player.arms[0].rotation.z = -.45; player.arms[1].rotation.z = .45; player.body.rotation.x = -.06; tick(); };
    await d.tween(.35, k => { MIC.scale.y = .01 + .99 * (1 - Math.pow(1 - k, 3)); });
    song = new Audio(encodeURI('/rickroll.mp3')); song.volume = .9; duck(true);
    const started = await song.play().then(() => true, () => false);
    const BEAT = 60 / 113.2, OFF = .19, len = Math.max(5.5, started && isFinite(song.duration) ? song.duration : 5.8);
    let clock = 0, lastBeat = -1;
    d.shot(camB, look, len).catch(() => {});                 // a slow push-in for the whole song
    const [gL, gR] = GROCER.arms;
    await d.every((dt) => {
      clock = started && !song.ended ? song.currentTime : clock + dt;                // if the clip is short, keep dancing to 5.5 s
      const ph = (clock - OFF) / BEAT, b = Math.floor(ph), f = ph - b, s = Math.sin(ph * Math.PI), fin = clock > len - BEAT * 2.2;
      if (b !== lastBeat) { lastBeat = b; if (b >= 0 && b % 2 === 0) floatIcons(gp.clone().add(new V(0, 2.25, 0)).addScaledVector(gs, b % 4 ? .5 : -.5), b % 4 ? '♫' : '♪', '#ffffff', 1, { spread: .3 }); }
      // the sway: shoulders roll side to side on the beat, a little dip on each one, head tilted, very sincere
      GROCER.body.rotation.z = s * .1; GROCER.body.rotation.y = -s * .14; GROCER.body.rotation.x = -.04;
      GROCER.body.position.y = -Math.abs(Math.sin(f * Math.PI)) * .05;
      if (fin) { gR.rotation.x = -1.5; gR.rotation.z = .05; gL.rotation.x = -1.0; gL.rotation.z = -.05; }      // point straight down the lens
      else {
        gL.rotation.x = -1.15 + Math.sin(ph * Math.PI * 2) * .06; gL.rotation.z = .22;                         // one hand loosely on the mic
        gR.rotation.x = -.55 - Math.max(0, s) * .45; gR.rotation.z = .35 + Math.abs(s) * .25;                  // the other swinging by the hip
      }
      return clock >= len;
    }, len + 3);
    if (song) song.pause(); song = null; duck(false); haze(false);
    GROCER.body.rotation.set(0, 0, 0); GROCER.body.position.y = 0; resetArms(GROCER);
    player.pose = () => tick(); player.body.rotation.set(0, 0, 0); resetArms(player);
    await d.tween(.25, k => { MIC.scale.y = 1 - k * .99; }); scene.remove(MIC);
    // back to the street: he turns round like nothing happened
    await d.tween(.3, k => { GROCER.g.rotation.y = gy1 - dy * k; });
    d.place(at(2.2, -4.6, 2.2), at(.9, 0, 1.5));
    d.bubble(GROCER.g, 'Happy holidays.', 1.6, 2.65); await d.wait(1.2);
    d.bubble(player.g, '…Did I just get Rickrolled by a grocer?', 3.0, 2.5); await d.wait(3.2);
  } });
