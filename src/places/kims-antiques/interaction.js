// Kim's Antiques: you sit in the rocking chair on the porch and rock, very happily. The owner bursts
// out of the door with a price-tag gun. You sat in it, you bought it. Then she tags you too.
import * as THREE from 'three';
import { V, PI } from '../../core/utils.js';
import { SHOPS } from '../../world/kit.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, visit, doorGlow, onEnd } from '../../interactions/helpers.js';
import { std, box } from '../../core/materials.js';
import { floatIcons, burst } from '../../fx/effects.js';
import { player } from '../../characters/player.js';
import { person, walkAnim, SKINS } from '../../characters/npcs.js';
import { scene } from '../../core/engine.js';
import { ROCKER } from './building.js';

const B = SHOPS.kims;
// the owner: stern, cardigan, bun, a price-tag gun
const OWNER = person({ coat: 0x5a2a3a, len: .7, hair: 0x1c1a1a, bun: true, skin: SKINS[4], legs: 0x24242a, scarf: 0x2a2a30 });
OWNER.g.visible = false;
box(.08, .14, .2, std(0xe9b43a, { r: .5 }), 0, -.6, .08, OWNER.arms[1], false);       // the tag gun
// price tags: small canvas sprites with a string hole
const tagTex = (txt, bg, fg) => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = bg; x.beginPath(); x.moveTo(40, 8); x.lineTo(248, 8); x.lineTo(248, 120); x.lineTo(40, 120); x.lineTo(6, 64); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 4; x.stroke(); x.fillStyle = '#f6f1e4'; x.beginPath(); x.arc(34, 64, 9, 0, PI * 2); x.fill(); x.stroke();
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; let fs = 54; x.font = `900 ${fs}px Nunito, sans-serif`; while (x.measureText(txt).width > 190 && fs > 24) { fs -= 3; x.font = `900 ${fs}px Nunito, sans-serif`; }
  x.fillText(txt, 146, 66); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const TAGS = [['SOLD $45', '#f6e7b8', '#b3172b'], ['ANTIQUE', '#f6e7b8', '#3a2a20'], ['AS IS', '#ffd9e2', '#8a1f3a'], ['NO REFUNDS', '#e0f0ff', '#1f3a6a']]
  .map(([t, b, f]) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagTex(t, b, f), depthTest: true })); s.scale.set(.5, .25, 1); s.userData.dynamic = true; return s; });

addInteraction({ id: 'kims', title: "Kim's Antiques", pos: B.doorWorld, r: 4.6, prompt: 'Try the rocking chair at Kim’s',
  run: async d => {
    const rock = ROCKER.rock, resetArms = n => n.arms.forEach((a, i) => a.rotation.set(0, 0, i ? .18 : -.18));
    const stuck = [];                                     // [sprite, fn → world position]
    let sitK = 0, rockA = 0, cheer = 0, stand = null;
    const seat = () => rock.localToWorld(new V(0, .5, -.1)).add(new V(0, -.6, 0));
    const yaw = () => { const q = new THREE.Quaternion(); ROCKER.g.getWorldQuaternion(q); return new THREE.Euler().setFromQuaternion(q, 'YXZ').y; };
    onEnd(d, () => { player.pose = null; player.g.rotation.order = 'XYZ'; player.g.rotation.set(0, player.g.rotation.y, 0); player.body.rotation.set(0, 0, 0); resetArms(player);
      rock.rotation.x = 0; for (const [s] of stuck) scene.remove(s); OWNER.g.visible = false; resetArms(OWNER); OWNER.body.position.y = 0; for (const l of OWNER.legs) l.rotation.x = 0; });
    await visit(d, B, { side: -3, dist: 7 });
    const W = (x, y, z) => B.group.localToWorld(new V(x, y, z)), RL = (x, y, z) => ROCKER.g.localToWorld(new V(x, y, z));
    // 1. a quick cut: you settle into the rocker
    stand = player.pos.clone();
    await d.fade(1, .35);
    player.g.rotation.order = 'YXZ';
    player.pose = () => {
      const s = seat(), y = yaw();
      player.g.position.lerpVectors(stand, s, sitK); player.g.rotation.set(rock.rotation.x * sitK, y, 0);
      player.legs[0].rotation.x = player.legs[1].rotation.x = -1.4 * sitK + Math.sin(rockA * 2) * .15 * cheer;
      player.arms[0].rotation.x = player.arms[1].rotation.x = -.35 * sitK - 1.2 * cheer; player.arms[0].rotation.z = -.18 - .5 * cheer; player.arms[1].rotation.z = .18 + .5 * cheer;
      player.body.rotation.x = -.06 * sitK; player.blob.visible = false;
      for (const [sp, at] of stuck) sp.position.copy(at());
    };
    sitK = 1; d.place(RL(1.4, 1.9, 3.0), RL(0, .95, 0)); await d.wait(.1);
    await d.fade(0, .35);
    // 2. rock. happily. faster and faster.
    let creakAt = 0;
    const rockFor = (dur, speed, amp, fn) => d.every((dt, t) => { rockA += dt * speed(t); rock.rotation.x = Math.sin(rockA) * amp(t);
      if (Math.sin(rockA) > .95 && t > creakAt) { creakAt = t + .5; SFX.creak(); } fn && fn(dt, t); return t > dur; }, dur + .2);
    d.bubble(player.g, 'Ooh. This is the one.', 1.8, 2.0);
    await rockFor(2.0, () => 2.4, () => .16);
    creakAt = 0; floatIcons(player.g.position.clone().add(new V(0, 1.9, 0)), '♪', '#ffd36b', 4, { spread: .6, size: .22 });
    await rockFor(1.6, t => 2.4 + t * 2.5, () => .24, (dt, t) => { cheer = Math.min(1, t * 2); });
    // 3. the door BANGS open
    SFX.doorBell(); SFX.thud(1.1); doorGlow(d, B);
    const door = W(.2, .5, B.d / 2 - .1), spot = RL(1.05, 0, .25);
    OWNER.g.position.copy(door); OWNER.g.visible = true; resetArms(OWNER);
    d.shot(W(1.6, 2.1, B.d / 2 + 5.6), W(-1.1, 1.1, B.d / 2 + 1.4), .7);
    const run = spot.clone().sub(door); run.y = 0; const dist = run.length(); run.normalize(); OWNER.g.rotation.y = Math.atan2(run.x, run.z);
    await d.every((dt, t) => { const k = Math.min(1, t * 4.5 / dist); OWNER.g.position.copy(door).addScaledVector(run, dist * k); walkAnim(OWNER, 4.5, dt, .7);
      rockA += dt * 3; rock.rotation.x = Math.sin(rockA) * .24 * (1 - k); cheer = 1 - k; return k >= 1; }, 3);
    rock.rotation.x = 0; cheer = 0; for (const l of OWNER.legs) l.rotation.x = 0;
    const toP = seat().sub(OWNER.g.position); OWNER.g.rotation.y = Math.atan2(toP.x, toP.z);
    d.bubble(OWNER.g, 'You sat.', 1.2, 2.55); await d.wait(1.1);
    d.bubble(OWNER.g, 'You bought.', 1.4, 2.55); await d.wait(1.2);
    // 4. the tag gun: chair first, then you
    const aim = async (i, at, raise = 1.45) => {
      const from = () => OWNER.arms[1].localToWorld(new V(0, -.7, .15)), sp = TAGS[i];
      await d.tween(.18, k => { OWNER.arms[1].rotation.x = -raise * k; });
      SFX.tagGun(); scene.add(sp); const a = from(), mid = a.clone().lerp(at(), .5).add(new V(0, .25, 0));
      await d.tween(.22, k => { const p = a.clone().lerp(mid, k), q = mid.clone().lerp(at(), k); sp.position.copy(p.lerp(q, k)); sp.material.rotation = (1 - k) * 4; });
      sp.material.rotation = (Math.random() - .5) * .3; stuck.push([sp, at]); SFX.thud(.35); burst(at(), 0xf6e7b8, 6, .5, 1.5, .03);
      d.wait(.15).then(() => { OWNER.arms[1].rotation.x = -.2; }).catch(() => {});
      await d.wait(.35);
    };
    d.shot(RL(1.0, 1.8, 2.6), RL(.5, .95, .15), .5);
    await aim(0, () => rock.localToWorld(new V(.15, 1.05, -.2)), 1.2);
    d.bubble(OWNER.g, 'Forty-five dollars.', 1.4, 2.55); await d.wait(1.1);
    // she looks at you. she looks at the tag gun.
    await d.shot(RL(.95, 1.7, 2.1), RL(.2, 1.1, 0), .5);
    await d.wait(.5);
    const P = (x, y, z) => () => player.body.localToWorld(new V(x, y, z));
    await aim(1, P(0, 1.2, .38), 1.0);
    await aim(2, P(.05, 2.1, .1), 1.9);
    await aim(3, P(-.42, 1.05, .25), .9);
    d.shot(RL(1.4, 1.9, 3.0), RL(.4, 1.0, .3), .6);
    d.bubble(player.g, '…I’m an antique now?', 1.9, 2.05); await d.wait(1.9);
    OWNER.arms[1].rotation.x = 0;
    d.bubble(OWNER.g, 'As is. No refunds.', 2.0, 2.55); await d.wait(2.0);
    // she leaves; you stay put a moment longer. then a fade, and you're back on your feet
    const back = door.clone().sub(OWNER.g.position); back.y = 0; OWNER.g.rotation.y = Math.atan2(back.x, back.z);
    const from = OWNER.g.position.clone();
    await d.every((dt, t) => { const k = Math.min(1, t * 2.4 / dist); OWNER.g.position.copy(from).lerp(door, k); walkAnim(OWNER, 2.4, dt); return k >= 1; }, 3);
    OWNER.g.visible = false; SFX.doorBell();
    await d.fade(1, .35); sitK = 0; for (const [s] of stuck) scene.remove(s); stuck.length = 0; player.pose = null; player.g.rotation.order = 'XYZ'; player.g.rotation.set(0, player.g.rotation.y, 0); resetArms(player);
    await d.wait(.15); await d.fade(0, .35);
  } });
