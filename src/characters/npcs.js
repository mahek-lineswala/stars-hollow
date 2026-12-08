import * as THREE from 'three';
import { scene } from '../core/engine.js';
import { DARK, SPHERE, box, canvasTex, mesh, std } from '../core/materials.js';
import { PI, R, V, clamp, deg, pick, rand } from '../core/utils.js';
import { SEATS, colliders, interactables } from '../core/state.js';
import { player } from './player.js';
import { LUKES } from '../places/lukes/building.js';
import { POND } from '../places/pond/building.js';

/* ============================ TOWNSFOLK (original NPCs) ============================ */
export const NPCS = [], npcCols = [];
export const SKINS = [0xf1c7a5, 0xd9a47e, 0xa86f4c, 0x7a4b31, 0xeec1a0];
export function person(o) {
  const g = new THREE.Group(); scene.add(g); g.scale.setScalar(o.scale || 1); g.userData.dynamic = true;
  const M = c => std(c, { r: .8 });
  const body = new THREE.Group(); g.add(body);
  mesh(new THREE.CapsuleGeometry(.3, .42, 6, 14), M(o.coat), 0, 1.18, 0, body);
  if (o.len) mesh(new THREE.CylinderGeometry(.31, .4, 1, 14).translate(0, -.5, 0), M(o.coat), 0, 1.02, 0, body).scale.y = o.len;
  if (o.apron) { box(.44, .72, .05, M(0xf4f1ea), 0, 1.02, .29, body, false); box(.3, .25, .05, M(0xf4f1ea), 0, 1.42, .29, body, false); }
  mesh(SPHERE, M(o.skin), 0, 1.78, 0, body).scale.setScalar(.25);
  if (o.hair !== undefined) {
    mesh(SPHERE, M(o.hair), 0, 1.79, -.09, body).scale.set(.272, .27, .24);
    if (o.longHair) mesh(new THREE.CapsuleGeometry(.17, .2, 4, 10), M(o.hair), 0, 1.53, -.14, body).scale.set(1.3, 1, .7);
    if (o.bun) mesh(SPHERE, M(o.hair), 0, 2.0, -.14, body, false).scale.setScalar(.11);
  }
  const H = o.hat;
  if (H === 'beanie') { const h = mesh(new THREE.SphereGeometry(.275, 14, 8, 0, PI * 2, 0, PI / 2), M(o.hatC), 0, 1.82, 0, body); h.scale.y = 1.1; mesh(SPHERE, M(o.pom ?? 0xf4efe6), 0, 2.13, 0, body, false).scale.setScalar(.08); mesh(new THREE.TorusGeometry(.262, .05, 6, 18), M(o.pom ?? o.hatC), 0, 1.84, 0, body, false).rotation.x = PI / 2; }
  if (H === 'tophat') { mesh(new THREE.CylinderGeometry(.34, .34, .03, 16), DARK, 0, 1.98, 0, body, false); mesh(new THREE.CylinderGeometry(.2, .21, .38, 16), DARK, 0, 2.18, 0, body, false); }
  if (H === 'cap') { const c = mesh(SPHERE, M(o.hatC), 0, 1.93, .02, body, false); c.scale.set(.27, .12, .28); box(.3, .03, .14, M(o.hatC), 0, 1.89, .26, body, false); }
  if (H === 'muffs') { mesh(new THREE.TorusGeometry(.285, .03, 6, 18, PI), DARK, 0, 1.78, 0, body, false); for (const s of [-1, 1]) mesh(SPHERE, M(o.hatC), s * .28, 1.76, 0, body, false).scale.set(.08, .11, .11); }
  if (o.scarf) { mesh(new THREE.TorusGeometry(.2, .07, 8, 18), M(o.scarf), 0, 1.52, 0, body, false).rotation.x = PI / 2; box(.12, .36, .05, M(o.scarf), -.12, 1.33, .23, body, false); }
  for (const s of [-1, 1]) { mesh(SPHERE, DARK, s * .085, 1.8, .225, body, false).scale.setScalar(.03); mesh(SPHERE, std(0xe88a8a), s * .13, 1.72, .2, body, false).scale.set(.04, .025, .02); }
  const legs = [], arms = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(s * .13, .72, 0); g.add(leg);
    mesh(new THREE.CapsuleGeometry(.1, .4, 4, 8), M(o.legs), 0, -.3, 0, leg); box(.18, .15, .3, M(o.boots ?? 0x3a2a20), 0, -.63, .04, leg);
    legs.push(leg);
    const arm = new THREE.Group(); arm.position.set(s * .36, 1.42, 0); arm.rotation.z = s * .18; body.add(arm);
    mesh(new THREE.CapsuleGeometry(.085, .38, 4, 8), M(o.sleeve ?? o.coat), 0, -.25, 0, arm); mesh(SPHERE, M(o.mitts ?? o.skin), 0, -.52, 0, arm, false).scale.setScalar(.09);
    arms.push(arm);
  }
  g.userData.person = { body, legs, arms };              // baked into a few vertex-coloured meshes at load (core/optimize.js)
  return { g, body, legs, arms, phase: rand() * 10 };
}
export function walkAnim(n, speed, dt, amp = .55) {
  n.phase += dt * (2 + speed * 1.6); const sw = Math.sin(n.phase) * amp * clamp(speed / 1.5, 0, 1);
  n.legs[0].rotation.x = sw; n.legs[1].rotation.x = -sw; n.arms[0].rotation.x = -sw * .8; n.arms[1].rotation.x = sw * .8;
  n.body.position.y = Math.abs(Math.cos(n.phase)) * .04;
}
export function sitPose(n) { n.legs[0].rotation.x = n.legs[1].rotation.x = -1.4; }
export function addNPC(n, talk, r = 2.3) {
  NPCS.push(n);
  if (talk) interactables.push({ id: 'npc', npc: n, pos: n.g.position.clone(), r, prompt: talk[0], kicker: talk[1], title: talk[2], text: talk[3], icon: talk[4] || '💬' });
  return n;
}
export function makeDog(color) {
  const g = new THREE.Group(); scene.add(g); g.userData.dynamic = true; const M = std(color, { r: .9 });
  box(.26, .24, .62, M, 0, .42, 0, g); box(.28, .2, .4, std(0xb02a3a, { r: .9 }), 0, .46, -.02, g, false);
  const head = box(.22, .22, .26, M, 0, .62, .38, g); box(.12, .1, .14, M, 0, .58, .55, g, false);
  for (const s of [-1, 1]) box(.06, .14, .08, std(0x4a3222), s * .09, .76, .34, g, false);
  mesh(SPHERE, DARK, 0, .6, .63, g, false).scale.setScalar(.035);
  const legs = []; for (const [x, z] of [[-.09, .22], [.09, .22], [-.09, -.22], [.09, -.22]]) { const l = new THREE.Group(); l.position.set(x, .32, z); g.add(l); box(.07, .3, .07, M, 0, -.15, 0, l, false); legs.push(l); }
  const tail = box(.05, .05, .25, M, 0, .55, -.38, g, false); tail.rotation.x = .7;
  return { g, legs, tail, head, phase: 0 };
}
export const NOTE_TEX = canvasTex(128, 128, x => { x.fillStyle = '#ffe2a0'; x.font = '700 92px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('♪', 64, 70); });
export const notes = []; for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: NOTE_TEX, transparent: true, opacity: 0, depthWrite: false })); s.scale.setScalar(.35); scene.add(s); notes.push({ s, life: 0 }); }
export let noteI = 0, noteT = 0;

// --- carolers on the green
export const CAROL = [];
{
  const a = deg(300), r = 8.6, c = new V(Math.sin(a) * r, 0, Math.cos(a) * r), tan = new V(Math.cos(a), 0, -Math.sin(a));
  const looks = [{ coat: 0x7a2a3a, len: .55, hat: 'tophat', hair: 0x3a2a20, skin: SKINS[0], legs: 0x22242c, scarf: 0xf4efe6 },
    { coat: 0x2f5d48, len: .6, hat: 'beanie', hatC: 0xb02a3a, hair: 0x6a3a22, longHair: true, skin: SKINS[2], legs: 0x22242c, scarf: 0xe9b43a },
    { coat: 0x24324f, len: .55, hat: 'muffs', hatC: 0xf4efe6, hair: 0xd9b46a, longHair: true, skin: SKINS[4], legs: 0x4a4e5a, scarf: 0xb02a3a }];
  looks.forEach((o, i) => {
    const n = person(o); n.g.position.copy(c).addScaledVector(tan, (i - 1) * .95); n.g.rotation.y = a; n.kind = 'sing'; n.base = n.g.position.clone();
    for (const arm of n.arms) arm.rotation.x = -1.05;
    box(.36, .26, .05, std(0x8a1f28), 0, 1.22, .48, n.body, false).rotation.x = -.5;
    colliders.push({ type: 'circle', x: n.g.position.x, z: n.g.position.z, r: .4 }); CAROL.push(n);
    addNPC(n, i === 1 ? ['Listen to the carolers', 'On the green', 'The Carolers', "They're four verses into a carol that only has three. Nobody has the heart to tell them, and honestly, the fourth verse is the best one.", '🎶'] : null);
  });
}
// --- busker by the bookshop
{
  const a = deg(33), r = 23.2, n = person({ coat: 0x5a4a3a, len: .4, hat: 'beanie', hatC: 0x2f3a5a, pom: 0x2f3a5a, hair: 0x2a1d18, skin: SKINS[3], legs: 0x2b3655, scarf: 0x8a6a44, mitts: 0x3a3a40 });
  n.g.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); n.g.rotation.y = a + PI; n.kind = 'busk';
  const gt = new THREE.Group(); gt.position.set(-.05, 1.1, .33); gt.rotation.z = .9; n.body.add(gt);
  mesh(new THREE.CylinderGeometry(.22, .22, .1, 16).rotateX(PI / 2), std(0xa8682e, { r: .5 }), 0, -.1, 0, gt, false);
  mesh(new THREE.CylinderGeometry(.17, .17, .1, 16).rotateX(PI / 2), std(0xa8682e, { r: .5 }), 0, .17, 0, gt, false);
  mesh(new THREE.CircleGeometry(.06, 12), DARK, 0, .05, .055, gt, false);
  box(.06, .6, .04, std(0x3a2418), 0, .55, 0, gt, false);
  n.arms[1].rotation.x = -.9; n.arms[0].rotation.x = -.5;
  const hat = mesh(new THREE.SphereGeometry(.2, 12, 6, 0, PI * 2, PI / 2, PI / 2), std(0x2f3a5a), 0, .2, 0, scene, false); hat.position.copy(n.g.localToWorld(new V(.3, .16, .7)));
  colliders.push({ type: 'circle', x: n.g.position.x, z: n.g.position.z, r: .45 });
  addNPC(n, ['Listen to the busker', 'Outside the bookshop', 'The Busker', 'A guitar, a hat for tips and fingerless gloves. He plays every song in the same key and somehow it works. Tonight it is mostly carols, plus one very sincere song about snowplows.', '🎸']);
}
// --- reader on the bench
{
  const a = deg(82), r = 13.9, rot = a + PI, n = person({ coat: 0x6b6f7a, len: .5, hat: 'cap', hatC: 0x4a4038, skin: SKINS[1], hair: 0x9a9a9a, legs: 0x2a2a30, scarf: 0x2f5d48 });
  const c = new V(Math.sin(a) * r, 0, Math.cos(a) * r), side = new V(Math.cos(rot), 0, -Math.sin(rot));
  n.g.position.copy(c).addScaledVector(side, -.45).setY(.48 - .6); n.g.rotation.y = rot; n.kind = 'read'; sitPose(n);
  n.arms[0].rotation.x = n.arms[1].rotation.x = -1.2;
  box(.5, .36, .02, std(0xe9e4d6), 0, 1.25, .45, n.body, false).rotation.x = -.3;
  addNPC(n, ['Say hello', 'On a bench', 'The Gazette Reader', "Reading the town paper by lamplight. Tonight's front page is about a disputed snowman, and the letters section is, frankly, out of control.", '📰'], 2);
}
// --- cook behind Luke's counter
export const COOK = (() => {
  const n = person({ coat: 0x3a5a7a, sleeve: 0x3a5a7a, hat: null, hair: 0x5a3020, bun: true, skin: SKINS[2], legs: 0x2a2a30, apron: true });
  n.kind = 'cook'; n.t = 0; n.x = -2;
  addNPC(n, ['Chat with the cook', "Luke's · behind the counter", 'The Night Cook', "“Kitchen's open till the last snowplow goes by. Coffee's on the counter. Don't ask for decaf, it's a whole thing.” She slides a slice of pie toward you without being asked.", '🥧'], 2.6);
  return n;
})();
// --- skater on the pond
export const SKATER = (() => {
  const n = person({ coat: 0xb02a3a, len: .3, hat: 'beanie', hatC: 0xf4efe6, pom: 0xb02a3a, hair: 0x2a1d18, longHair: true, skin: SKINS[0], legs: 0x22242c, scarf: 0xf4efe6, mitts: 0xf4efe6 });
  n.kind = 'skate'; n.t = 0; n.rx = 5.4; n.rz = 3.8; n.cz = 6.4; n.sp = .3; n.pose = 'ballet'; npcCols.push(n.col = { r: .4, x: 0, z: 0 });
  addNPC(n, ['Watch the skater', 'The pond', 'The Skater', 'Round and round the frozen pond, perfectly calm, hands in a little ballet pose, while you are still worried about the ice.', '⛸️'], 2.5);
  return n;
})();
// --- three more skaters, each on their own loop so the ice never looks crowded
[
  { o: { coat: 0x2f5a45, len: .3, hat: 'cap', hatC: 0x1d2b44, hair: 0x5a3020, skin: SKINS[2], legs: 0x2a2a30, scarf: 0xe8cf8a }, rx: 4.6, rz: 3.2, cz: 6.0, sp: -.26, t: 2.2, pose: 'hands',
    talk: ['Say hello', 'The pond', 'A Backwards Skater', '“I can only skate backwards. Forwards is terrifying. Please don’t ask me to explain.” He glides off, looking over his shoulder, completely serene.', '⛸️'] },
  { o: { coat: 0xe8cf8a, len: .25, hat: 'beanie', hatC: 0xc0262d, pom: 0xffffff, hair: 0x8a4a2a, skin: SKINS[1], legs: 0x3b5a9a, mitts: 0xc0262d, scale: .7 }, rx: 4.0, rz: 2.8, cz: -6.2, sp: .22, t: 4.1, pose: 'wobble',
    talk: ['Say hello', 'The pond', 'A Small Skater', '“I fell down eleven times today! That’s a RECORD!” She says this with enormous pride, then falls down a twelfth time, on purpose, to show you.', '⛸️'] },
  { o: { coat: 0x4a4f5c, len: .6, hat: 'tophat', hatC: 0x1a1a1e, hair: 0xcfcfcf, skin: SKINS[0], legs: 0x2a2a30, scarf: 0x7a2a30 }, rx: 5.6, rz: 3.9, cz: -6.4, sp: .15, t: 5.4, pose: 'behind',
    talk: ['Say hello', 'The pond', 'An Elderly Gentleman', '“Sixty winters on this pond. The ice was better in eighty-seven, but don’t tell the ice I said so.” Hands clasped behind his back, he carries on at his own stately pace.', '⛸️'] },
].forEach(c => { const n = person(c.o); n.kind = 'skate'; n.t = c.t; n.rx = c.rx; n.rz = c.rz; n.cz = c.cz; n.sp = c.sp; n.pose = c.pose; npcCols.push(n.col = { r: .4, x: 0, z: 0 }); addNPC(n, c.talk, 2.3); });
// --- walkers around the square and on Main Street
export const DOG = makeDog(0xc89a5a);
[
  { o: { coat: 0x8a5a2a, len: .55, hat: 'beanie', hatC: 0x2f5d48, hair: 0x2a1d18, skin: SKINS[3], legs: 0x2b3655, scarf: 0xb02a3a }, r: 22.6, dir: 1, sp: 1.15, a: 1.2, bags: true,
    talk: ['Say hello', 'Town Square', 'A Determined Shopper', "“Doose's had the last box of candy canes. I fought for it. I'd do it again.” The shopping bags rustle triumphantly.", '🛍️'] },
  { o: { coat: 0x2f3a5a, len: .45, hat: 'muffs', hatC: 0xe9b43a, hair: 0x9a5a2a, longHair: true, skin: SKINS[1], legs: 0x5a5e6a, scarf: 0xe9b43a }, r: 23.15, dir: -1, sp: .95, a: 3.6, dog: true,
    talk: ['Say hello', 'Town Square', 'Dog Walker', "“He's not cold, he just likes the sweater.” The dog in question wears his tiny knitted sweater with enormous dignity.", '🐕'] },
  { o: { coat: 0x5a2a4a, len: .6, hat: 'tophat', hair: 0xd8d8d8, skin: SKINS[4], legs: 0x22242c, scarf: 0x2f5d48 }, line: true, sp: 1.0,
    talk: ['Say hello', 'Main Street', 'An Old-Timer', "“Snowed like this in '72. Town ran out of salt by noon and we skated to the post office.” He tips his hat and keeps walking.", '🎩'] },
].forEach(d => {
  const n = person(d.o); Object.assign(n, { kind: d.line ? 'line' : 'circle', r: d.r, dir: d.dir, sp: d.sp, ang: d.a, z: 40, zdir: 1, dog: d.dog });
  if (d.bags) for (const s of [-1, 1]) { const b = box(.28, .32, .14, std(s > 0 ? 0xb02a3a : 0x2f6b4f, { r: .9 }), 0, -.65, 0, n.arms[s > 0 ? 1 : 0], false); }
  npcCols.push(n.col = { r: .4, x: 0, z: 0 }); addNPC(n, d.talk, 2.1);
});
npcCols.push(DOG.col = { r: .35, x: 0, z: 0 });

export function updateNPCs(dt, t) {
  for (const n of NPCS) {
    if (n.face > 0) { n.face -= dt; const want = Math.atan2(player.pos.x - n.g.position.x, player.pos.z - n.g.position.z); let da = want - n.g.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); n.g.rotation.y += da * Math.min(1, dt * 6); }
    if (n.kind === 'sing') { n.body.position.y = Math.sin(t * 3 + n.phase) * .025; n.body.rotation.z = Math.sin(t * 1.6 + n.phase) * .04; }
    else if (n.kind === 'busk') { n.arms[0].rotation.x = -.6 + Math.sin(t * 9) * .18; n.body.rotation.z = Math.sin(t * 2) * .03; }
    else if (n.kind === 'read') { n.body.rotation.x = Math.sin(t * .8) * .02; }
    else if (n.kind === 'cook') {
      n.t -= dt; if (n.t < 0) { n.t = R(2, 5); n.tx = R(LUKES.K.cookX[0], LUKES.K.cookX[1]); }
      const lp = LUKES.g.worldToLocal(n.g.position.clone()); const dx = (n.tx ?? -2) - lp.x, step = clamp(dx, -1.1 * dt, 1.1 * dt);
      lp.set(lp.x + step, 0, LUKES.K.cookZ); n.g.position.copy(LUKES.g.localToWorld(lp));
      if (!(n.face > 0)) n.g.rotation.y = Math.abs(dx) > .05 ? LUKES.g.rotation.y + (dx > 0 ? PI / 2 : -PI / 2) : LUKES.g.rotation.y;
      walkAnim(n, Math.abs(dx) > .05 ? 1.1 : 0, dt);
      if (Math.abs(dx) <= .05) n.arms[0].rotation.x = -1.1 + Math.sin(t * 6) * .25;
    }
    else if (n.kind === 'skate') {
      if (!(n.face > 0)) n.t += dt * n.sp;
      // two loops, one on each side of the bridge (cz), so nobody skates under it
      const rx = n.rx, rz = n.rz, cz = n.cz || 0, dir = Math.sign(n.sp), lp = new V(Math.cos(n.t) * rx, 0, cz + Math.sin(n.t) * rz), wp = POND.g.localToWorld(lp);
      const lp2 = new V(Math.cos(n.t + .05 * dir) * rx, 0, cz + Math.sin(n.t + .05 * dir) * rz), wp2 = POND.g.localToWorld(lp2);
      n.g.position.copy(wp).setY(.03);
      if (!(n.face > 0)) n.g.rotation.y = Math.atan2(wp2.x - wp.x, wp2.z - wp.z) + (n.pose === 'hands' ? PI : 0);   // the backwards skater faces the other way
      const glide = Math.sin(t * 2.2 + n.rx), sw = n.pose === 'behind' ? .2 : .35; n.legs[0].rotation.x = glide * sw; n.legs[1].rotation.x = -glide * sw;
      if (n.pose === 'behind') { n.arms[0].rotation.set(.5, 0, .25); n.arms[1].rotation.set(.5, 0, -.25); n.body.rotation.x = .12; }
      else if (n.pose === 'wobble') { n.arms[0].rotation.z = -1.3 + Math.sin(t * 5) * .4; n.arms[1].rotation.z = 1.3 + Math.sin(t * 5.3) * .4; n.body.rotation.z = Math.sin(t * 3.1) * .14; }
      else if (n.pose === 'hands') { n.arms[0].rotation.z = -.5; n.arms[1].rotation.z = .5; n.body.rotation.z = glide * .06; }
      else { n.arms[0].rotation.z = -1.0; n.arms[1].rotation.z = 1.0; n.body.rotation.z = glide * .08; }
      n.col.x = wp.x; n.col.z = wp.z;
    }
    else if (n.kind === 'circle' || n.kind === 'line') {
      const near = Math.hypot(player.pos.x - n.g.position.x, player.pos.z - n.g.position.z) < 1.3 || n.face > 0;
      const sp = near ? 0 : n.sp;
      if (n.kind === 'circle') {
        n.ang += n.dir * sp / n.r * dt; const x = Math.sin(n.ang) * n.r, z = Math.cos(n.ang) * n.r;
        n.g.position.set(x, 0, z); if (!(n.face > 0)) n.g.rotation.y = Math.atan2(Math.cos(n.ang) * n.dir, -Math.sin(n.ang) * n.dir);
        if (n.dog && !DOG.hold) { const da = n.ang + n.dir * .07, dx = Math.sin(da) * (n.r - .7), dz = Math.cos(da) * (n.r - .7); DOG.g.position.set(dx, 0, dz); DOG.g.rotation.y = n.g.rotation.y; DOG.phase += dt * sp * 9; DOG.legs.forEach((l, i) => l.rotation.x = Math.sin(DOG.phase + (i % 2 ? PI : 0)) * .5); DOG.tail.rotation.y = Math.sin(t * 12) * .5; DOG.col.x = dx; DOG.col.z = dz; }
      } else {
        n.z += n.zdir * sp * dt; if (n.z > 86) { n.zdir = -1; } if (n.z < 30) { n.zdir = 1; }
        n.g.position.set(-3.9, 0, n.z); if (!(n.face > 0)) n.g.rotation.y += ((n.zdir > 0 ? 0 : PI) - n.g.rotation.y) * Math.min(1, dt * 4);
      }
      walkAnim(n, sp, dt); n.col.x = n.g.position.x; n.col.z = n.g.position.z;
    }
  }
  // music notes over the carolers
  noteT -= dt;
  if (noteT < 0) { noteT = .55; const c = pick(CAROL); const nt = notes[noteI++ % notes.length]; nt.life = 2.2; nt.s.position.copy(c.g.position).add(new V(R(-.3, .3), 2.4, R(-.3, .3))); nt.v = new V(R(-.2, .2), .55, R(-.2, .2)); }
  for (const nt of notes) if (nt.life > 0) { nt.life -= dt; nt.s.position.addScaledVector(nt.v, dt); nt.s.position.x += Math.sin(t * 3 + nt.life) * dt * .2; nt.s.material.opacity = Math.min(1, nt.life) * .9; }
  for (const it of interactables) if (it.npc) it.pos.copy(it.npc.g.position);
}

SEATS.forEach(st => { if (!st.order) interactables.push({ id: 'seat', seat: st, pos: st.pos, r: 1.0, prompt: 'Sit on ' + st.name }); });   // counter stools: you sit by ordering

