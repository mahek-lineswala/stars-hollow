import * as THREE from 'three';
import { PI, V } from '../core/utils.js';
import { DARK, GLOWTEX, GOLD, SPHERE, box, mesh, std } from '../core/materials.js';
import { scene } from '../core/engine.js';
import { burst } from '../fx/effects.js';
import { AudioSys } from '../audio/audio.js';

/* ============================ PLAYER (original character, 3 outfits) ============================ */
export const player = { g: new THREE.Group(), pos: new V(0, 0, 90), vel: new V(), vy: 0, grounded: true, phase: 0, outfit: 0 };
export const OUTFITS = [
  { name: 'Mustard peacoat', coat: 0xc8932c, len: .62, scarf: 0x1f5a44, hat: 'beanie', hatC: 0x59606e, pom: 0xf1e6d0, legs: 0x2b3655, boots: 0x4a3022, mitts: 0x1f5a44, puffer: false },
  { name: 'Evergreen puffer', coat: 0x2f5d48, len: .3, scarf: 0xf1e6d0, hat: 'beanie', hatC: 0xf1e6d0, pom: 0xb8322d, legs: 0x1d1d24, boots: 0xb08a5a, mitts: 0xf1e6d0, puffer: true },
  { name: 'Navy & cranberry', coat: 0x24324f, len: .48, scarf: 0xb02a3a, hat: 'earmuffs', hatC: 0xf4efe6, pom: 0xb02a3a, legs: 0x6b6f7a, boots: 0x2a1d18, mitts: 0xb02a3a, puffer: false, sweater: 0xb02a3a },
];
export const PM = {};
for (const k of ['coat', 'ring', 'scarf', 'hat', 'pom', 'legs', 'boots', 'mitts', 'sweater']) PM[k] = new THREE.MeshStandardMaterial({ roughness: .82 });
PM.skin = std(0xf1c7a5, { r: .7 }); PM.hair = std(0x8a4426, { r: .7 });
{
  const g = player.g; scene.add(g);
  const body = new THREE.Group(); g.add(body); player.body = body;
  player.torso = mesh(new THREE.CapsuleGeometry(.3, .42, 6, 16), PM.coat, 0, 1.18, 0, body);
  player.skirt = mesh(new THREE.CylinderGeometry(.31, .42, 1, 16).translate(0, -.5, 0), PM.coat, 0, 1.02, 0, body);
  player.sweater = box(.15, .5, .06, PM.sweater, 0, 1.2, .285, body, false);
  player.buttons = new THREE.Group(); body.add(player.buttons);
  for (let i = 0; i < 3; i++) mesh(SPHERE, GOLD, .09, 1.32 - i * .16, .29, player.buttons, false).scale.setScalar(.03);
  player.puffer = new THREE.Group(); body.add(player.puffer);
  for (const y of [.98, 1.16, 1.34]) mesh(new THREE.TorusGeometry(.31, .055, 8, 24), PM.ring, 0, y, 0, player.puffer, false).rotation.x = PI / 2;
  mesh(SPHERE, PM.skin, 0, 1.78, 0, body).scale.setScalar(.25);
  mesh(SPHERE, PM.hair, 0, 1.79, -.09, body).scale.set(.275, .27, .24);
  mesh(new THREE.CapsuleGeometry(.17, .2, 4, 10), PM.hair, 0, 1.53, -.14, body).scale.set(1.3, 1, .7);
  for (const s of [-1, 1]) mesh(new THREE.CapsuleGeometry(.06, .26, 4, 8), PM.hair, s * .21, 1.62, .03, body, false).rotation.z = s * .12;
  player.bangs = mesh(SPHERE, PM.hair, 0, 1.93, .1, body, false); player.bangs.scale.set(.2, .08, .15); player.bangs.rotation.x = .5;
  player.beanie = new THREE.Group(); body.add(player.beanie);
  const hat = mesh(new THREE.SphereGeometry(.275, 16, 10, 0, PI * 2, 0, PI / 2), PM.hat, 0, 1.82, 0, player.beanie); hat.scale.y = 1.15;
  mesh(new THREE.TorusGeometry(.262, .055, 8, 20), PM.pom, 0, 1.84, 0, player.beanie, false).rotation.x = PI / 2;
  mesh(SPHERE, PM.pom, 0, 2.15, 0, player.beanie, false).scale.setScalar(.09);
  player.muffs = new THREE.Group(); body.add(player.muffs);
  mesh(new THREE.TorusGeometry(.285, .03, 6, 20, PI), PM.pom, 0, 1.78, 0, player.muffs, false);
  for (const s of [-1, 1]) mesh(SPHERE, PM.hat, s * .28, 1.76, 0, player.muffs, false).scale.set(.08, .11, .11);
  mesh(new THREE.TorusGeometry(.2, .075, 8, 20), PM.scarf, 0, 1.52, 0, body, false).rotation.x = PI / 2;
  box(.13, .4, .06, PM.scarf, .13, 1.32, .23, body, false).rotation.z = .15;
  for (const s of [-1, 1]) { mesh(SPHERE, DARK, s * .085, 1.8, .225, body, false).scale.setScalar(.03); mesh(SPHERE, std(0xf08a8a), s * .13, 1.72, .2, body, false).scale.set(.045, .03, .02); }
  mesh(SPHERE, std(0xe8a88a), 0, 1.75, .25, body, false).scale.setScalar(.035);
  mesh(new THREE.TorusGeometry(.045, .012, 4, 10, PI), std(0xa8423a), 0, 1.69, .235, body, false).rotation.z = PI;
  player.legs = []; player.arms = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(s * .13, .72, 0); g.add(leg);
    mesh(new THREE.CapsuleGeometry(.1, .4, 4, 8), PM.legs, 0, -.3, 0, leg); box(.18, .16, .3, PM.boots, 0, -.63, .04, leg);
    player.legs.push(leg);
    const arm = new THREE.Group(); arm.position.set(s * .36, 1.42, 0); arm.rotation.z = s * .18; body.add(arm);
    mesh(new THREE.CapsuleGeometry(.085, .38, 4, 8), PM.coat, 0, -.25, 0, arm); mesh(SPHERE, PM.mitts, 0, -.52, 0, arm, false).scale.setScalar(.095);
    player.arms.push(arm);
  }
  const sh = new THREE.Mesh(new THREE.CircleGeometry(.5, 24), new THREE.MeshBasicMaterial({ map: GLOWTEX, color: 0x000000, transparent: true, opacity: .35, depthWrite: false }));
  sh.rotation.x = -PI / 2; sh.position.y = .03; scene.add(sh); player.blob = sh;
}
export function setOutfit(i, fx) {
  const o = OUTFITS[i]; player.outfit = i;
  PM.coat.color.setHex(o.coat); PM.ring.color.setHex(o.coat).multiplyScalar(.72); PM.scarf.color.setHex(o.scarf); PM.hat.color.setHex(o.hatC); PM.pom.color.setHex(o.pom);
  PM.legs.color.setHex(o.legs); PM.boots.color.setHex(o.boots); PM.mitts.color.setHex(o.mitts); if (o.sweater) PM.sweater.color.setHex(o.sweater);
  player.skirt.scale.y = o.len; player.puffer.visible = o.puffer; player.torso.scale.set(o.puffer ? 1.12 : 1, 1, o.puffer ? 1.12 : 1);
  player.sweater.visible = !!o.sweater; player.buttons.visible = !o.puffer; player.buttons.position.x = o.sweater ? .04 : -.09;
  player.beanie.visible = o.hat === 'beanie'; player.muffs.visible = o.hat === 'earmuffs'; player.bangs.visible = o.hat !== 'beanie';
  document.querySelectorAll('.look').forEach(b => b.classList.toggle('on', +b.dataset.i === i));
  try { localStorage.setItem('sh_outfit', i); } catch (e) {}
  if (fx) { burst(player.pos.clone().add(new V(0, 1.2, 0)), o.coat, 40, 2.5); AudioSys.chime(); }
}


player.g.userData.dynamic = true; player.blob.userData.dynamic = true;
