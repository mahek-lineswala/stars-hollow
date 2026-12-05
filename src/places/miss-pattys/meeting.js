// THE TOWN MEETING at Miss Patty's: you take a folding chair in the dance studio, the chair of the
// town council bangs her gavel, and the town debates three very silly motions. You vote (or make
// a speech), hands go up, and the gavel decides. The hall is a set built out past the hills;
// the scene fades in and out of it. All motions and characters here are original.
import * as THREE from 'three';
import { scene, camera } from '../../core/engine.js';
import { D as DIR } from '../../interactions/director.js';
import { DARK, GOLD, PLANE, SNOW, SPHERE, box, canvasTex, glow, mesh, signMesh, std } from '../../core/materials.js';
import { PI, V, pick, rand } from '../../core/utils.js';
import { INDOORS, lightSpots } from '../../core/state.js';
import { person, SKINS } from '../../characters/npcs.js';
import { player } from '../../characters/player.js';
import { cam } from '../../game/input.js';
import { SFX } from '../../audio/sfx.js';
import { onEnd } from '../../interactions/helpers.js';
import { floatIcons, burst } from '../../fx/effects.js';
import { tick } from '../../ui/checklist.js';

/* ---------------- the hall ---------------- */
const HX = -170, HZ = 160, W = 16, D = 12, CH = 4.6;
const hall = new THREE.Group(); hall.position.set(HX, 0, HZ); scene.add(hall); hall.updateMatrixWorld(true);
const L = (x, y, z) => hall.localToWorld(new V(x, y, z));
{
  const rep = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };
  const wood = new THREE.MeshStandardMaterial({ roughness: .5, map: rep(canvasTex(256, 256, (x, w, h) => { for (let i = 0; i < 8; i++) { const c = 150 + Math.floor(rand() * 30); x.fillStyle = `rgb(${c + 40},${c},${c - 50})`; x.fillRect(0, i * 32, w, 32); x.fillStyle = 'rgba(60,30,10,.35)'; x.fillRect(0, i * 32, w, 2); } }), 5, 4) });
  const pink = std(0xf2d4d8, { r: .9 }), trim = std(0xfbf7f0), ceil = std(0xf7efe6);
  const slab = (w, h, d, m, x, y, z) => box(w, h, d, m, x, y, z, hall, false);
  const fl = mesh(new THREE.PlaneGeometry(W, D), wood, 0, .01, 0, hall, false); fl.rotation.x = -PI / 2; fl.receiveShadow = true;
  slab(W, CH, .2, pink, 0, CH / 2, -D / 2); slab(W, CH, .2, pink, 0, CH / 2, D / 2);
  slab(.2, CH, D, pink, -W / 2, CH / 2, 0); slab(.2, CH, D, pink, W / 2, CH / 2, 0);
  slab(W, .2, D, ceil, 0, CH, 0);
  for (const z of [-D / 2 + .11, D / 2 - .11]) slab(W, .9, .04, trim, 0, .45, z);
  // ballet barre + mirrors on the left wall
  const mirror = new THREE.MeshStandardMaterial({ color: 0xbfd0e0, roughness: .05, metalness: .9 });
  for (let i = 0; i < 4; i++) { const m = mesh(PLANE, mirror, -W / 2 + .12, 2.0, -4 + i * 2.7, hall, false); m.scale.set(2.4, 2.2, 1); m.rotation.y = PI / 2; slab(.06, 2.4, .08, trim, -W / 2 + .14, 2.0, -4 + i * 2.7 + 1.24); }
  mesh(new THREE.CylinderGeometry(.04, .04, D - 1, 8), std(0xc9a070, { r: .4 }), -W / 2 + .45, 1.05, 0, hall, false).rotation.x = PI / 2;
  // windows on the right wall (night outside)
  const night = new THREE.MeshBasicMaterial({ map: canvasTex(64, 96, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0f1834'); g.addColorStop(1, '#2a3a68'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; for (let k = 0; k < 20; k++) x.fillRect(rand() * w, rand() * h, 1.5, 1.5); }) });
  for (const z of [-3, 1, 4.4]) { const n = mesh(PLANE, night, W / 2 - .12, 2.2, z, hall, false); n.scale.set(1.3, 1.8, 1); n.rotation.y = -PI / 2; slab(.06, 1.95, 1.45, trim, W / 2 - .1, 2.2, z); slab(.25, .08, 1.6, trim, W / 2 - .2, 1.25, z); }
  // banner over the stage
  const ban = canvasTex(1024, 220, (x, w, h) => { x.fillStyle = '#2f5a45'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e8cf8a'; x.lineWidth = 8; x.strokeRect(14, 14, w - 28, h - 28); x.fillStyle = '#f4e6c3'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 88px Fraunces, serif'; x.fillText('TOWN MEETING', w / 2, h * .42); x.font = '800 34px Nunito'; x.letterSpacing = '10px'; x.fillText('DECEMBER · ALL WELCOME · COOKIES AFTER', w / 2, h * .78); });
  signMesh(ban, 6.4, 1.38, hall, 0, 3.55, -D / 2 + .12, .35);
  // paper snowflakes on strings + garland
  for (let i = 0; i < 14; i++) { const x = -7 + i, z = -2 + (i % 3) * 2.2; mesh(new THREE.CylinderGeometry(.005, .005, .7, 4), DARK, x, CH - .35, z, hall, false); const s = new THREE.Group(); s.position.set(x, CH - .8, z); hall.add(s); for (let j = 0; j < 3; j++) { const b = box(.3, .025, .01, std(0xffffff, { r: .6 }), 0, 0, 0, s, false); b.rotation.z = j * PI / 3; } s.rotation.y = rand() * PI; }
  // front table, podium, a little flag
  slab(4.4, .08, 1.0, std(0x6a4a33, { r: .6 }), 0, .82, -4.3); slab(4.4, .8, .05, std(0x2f5a45), 0, .42, -3.82);
  for (const s of [-1, 1]) slab(.08, .8, .9, std(0x6a4a33), s * 2.1, .4, -4.3);
  for (const x of [-1.4, -.3, 1.4]) { mesh(new THREE.CylinderGeometry(.04, .04, .18, 10), std(0xf4efe6), x, .95, -4.25, hall, false); }
  box(.9, 1.2, .6, std(0x6a4a33, { r: .6 }), 2.9, .6, -3.6, hall, false); box(1.0, .08, .7, std(0x7a5a43), 2.9, 1.22, -3.62, hall, false);
  // cookie table at the back
  slab(3.0, .06, .8, std(0xfbf7f0), 0, .8, 5.3); slab(3.0, .74, .04, std(0xc0262d), 0, .4, 4.9);
  mesh(new THREE.CylinderGeometry(.22, .22, .55, 14), std(0xb5bcc4, { m: .7, r: .3 }), -.9, 1.1, 5.3, hall, false);
  for (let i = 0; i < 10; i++) mesh(new THREE.CylinderGeometry(.07, .07, .02, 10), std(0xc98a4a), .2 + (i % 5) * .17, .84, 5.15 + Math.floor(i / 5) * .17, hall, false);
  // folding chairs: 4 rows of 6, aisle in the middle
  const chairM = std(0x8a8f99, { r: .5, m: .5 });
  for (const z of [-1.2, .5, 2.2, 3.9]) for (const x of [-3.6, -2.6, -1.6, 1.0, 2.0, 3.0]) { const c = new THREE.Group(); c.position.set(x, 0, z); hall.add(c); box(.5, .04, .45, chairM, 0, .46, 0, c, false); box(.5, .45, .04, chairM, 0, .72, .22, c, false); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.03, .46, .03, chairM, sx * .22, .23, sz * .2, c, false); }
  for (const [x, y, z, int] of [[-3, 3.6, -2, 12], [3, 3.6, -2, 12], [-3, 3.6, 3, 10], [3, 3.6, 3, 10]]) lightSpots.push({ pos: L(x, y, z), color: 0xffe2b8, int });
  // a lamp glow on the ceiling so it never looks dark
  for (const x of [-4, 0, 4]) { const b = mesh(SPHERE, glow(2.0, 1.6, 1.1), x, CH - .25, 0, hall, false); b.scale.set(.35, .12, .35); }
}
INDOORS.push({ name: 'Town Meeting', inside: p => Math.abs(p.x - HX) < W / 2 && Math.abs(p.z - HZ) < D / 2, toast: '🔨 Town meeting at Miss Patty’s' });

/* ---------------- the town ---------------- */
const COATS = [0x7a2a30, 0x2f5a45, 0x3b5a9a, 0x6b3a5a, 0xb8622e, 0x4a4f5c, 0x8a6a3a, 0x2b3a5a, 0x9e3b2e, 0x5a7a4a];
const crowd = [];
const SEATS_AT = [];
for (const z of [-1.2, .5, 2.2, 3.9]) for (const x of [-3.6, -2.6, -1.6, 1.0, 2.0, 3.0]) SEATS_AT.push([x, z]);
const PLAYER_SEAT = [1.0, -1.2];
for (const [x, z] of SEATS_AT) {
  if (x === PLAYER_SEAT[0] && z === PLAYER_SEAT[1]) continue;
  if (rand() < .2) continue;                                         // a few empty chairs
  const hat = pick([null, 'beanie', 'cap', 'muffs', null]);
  const n = person({ coat: pick(COATS), hair: pick([0x2a1d16, 0x5a3020, 0x9a9a9a, 0xd9b46a, 0x1a1a1a]), skin: pick(SKINS), legs: pick([0x2a2a30, 0x3d4250, 0x4a3a2a]), hat, hatC: pick(COATS), scarf: rand() < .5 ? pick(COATS) : undefined, scale: .92 + rand() * .14 });
  n.g.position.copy(L(x, 0, z)).setY(.46 - .6); n.g.rotation.y = PI; n.legs[0].rotation.x = n.legs[1].rotation.x = -1.4;
  n.g.visible = false; crowd.push(n);
}
// Madam Chair Opal Whitby: silver bun, plum cardigan, reading glasses on a chain, a gavel she has named.
const OPAL = (() => {
  const n = person({ coat: 0x6b3a6a, sleeve: 0x6b3a6a, hair: 0xd8d8d8, bun: true, skin: SKINS[0], legs: 0x3a3040, len: .55, scarf: 0xe8cf8a });
  for (const s of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(.06, .012, 6, 14), GOLD, s * .085, 1.8, .26, n.body, false); }
  box(.06, .012, .012, GOLD, 0, 1.8, .26, n.body, false);
  const gavel = new THREE.Group(); gavel.position.set(0, -.55, .05); n.arms[1].add(gavel);
  mesh(new THREE.CylinderGeometry(.02, .02, .35, 6), std(0x6a4a33), 0, 0, .12, gavel, false).rotation.x = PI / 2;
  mesh(new THREE.CylinderGeometry(.06, .06, .18, 10), std(0x5a3a22), 0, 0, .3, gavel, false).rotation.z = PI / 2;
  n.g.position.copy(L(.4, 0, -4.9)); n.g.rotation.y = 0; n.g.visible = false;
  return n;
})();
const people = [...crowd, OPAL];
people.forEach(n => n.g.userData.dynamic = true);

/* ---------------- motions (original) ---------------- */
const MOTIONS = [
  { text: 'Motion: that the snowman on the green be given his own reserved parking spot, on the grounds that he has lived here longer than most of us.',
    pro: 'He never moves! Ideal parker!', con: 'He does not own a car, Bernice.', lean: .6,
    aye: 'Carried! Public Works will paint a tiny parking space with a tiny carrot on it.', nay: 'Defeated. The snowman will go on parking wherever he likes, as he always has.' },
  { text: 'Motion: that the pond be officially renamed “Lake Marvelous” for the month of December.',
    pro: 'It is festive!', con: 'It is a puddle with ambitions.', lean: .45,
    aye: 'Carried! New signs go up Monday. The ducks have not been consulted.', nay: 'Defeated. The pond remains the pond, which honestly seems relieved.' },
  { text: 'Motion: that carolers be allowed to sing after nine p.m., provided they sing quietly.',
    pro: 'Quiet caroling is still caroling!', con: 'Quiet caroling is just whispering at people’s doors.', lean: .5,
    aye: 'Carried! Whisper-caroling is now legal after nine. Heaven help us all.', nay: 'Defeated. Carolers must stop at nine sharp, mid-verse if necessary.' },
  { text: 'Motion: a town-wide hot cocoa break, every day at three o’clock. All businesses close for fifteen minutes.',
    pro: 'Productivity through marshmallows!', con: 'And who runs the cocoa stand during the cocoa break?', lean: .65,
    aye: 'Carried! At three o’clock the whole town stops. Even the clock tower is taking a break.', nay: 'Defeated. You may still drink cocoa at three. It is simply no longer the law.' },
  { text: 'Motion: that the sleigh horse no longer wear sunglasses at night, as it is “confusing to tourists.”',
    pro: 'He cannot see in them!', con: 'He looks incredible in them!', lean: .35,
    aye: 'Carried. The horse has been informed. He took it well.', nay: 'Defeated! The horse keeps the sunglasses. The horse remains incredible.' },
  { cookie: true, text: 'And now, the great cookie question. What shall be the town’s official Christmas cookie?',
    pro: 'Gingerbread! It has a face!', con: 'Sugar cookies! They have sprinkles!' },
];

/* ---------------- the scene ---------------- */
const seatOf = () => ({ pos: L(PLAYER_SEAT[0], 0, PLAYER_SEAT[1]), h: .46, rot: PI, name: 'a folding chair' });
const raise = (list, up) => { for (const n of list) { n.arms[1].rotation.x = up ? -2.7 : 0; n.arms[1].rotation.z = up ? .15 : .18; } };
async function bang(d, times = 1) {
  for (let i = 0; i < times; i++) { await d.tween(.12, k => { OPAL.arms[1].rotation.x = -1.6 + k * .9; }); SFX.gavel(1); await d.tween(.12, k => { OPAL.arms[1].rotation.x = -.7 - k * .9; }); }
  OPAL.arms[1].rotation.x = -.5;
}
const WIDE = () => [L(1.2, 3.5, -6.0 + .5), L(.5, 1.0, 2.0)];          // over Opal's shoulder at the crowd
const FRONT = () => [L(2.7, 1.75, -2.0), L(.3, 1.55, -4.9)];             // beside your seat, looking up at Opal
const HANDS = () => [L(-.2, 3.0, -3.2), L(0, 1.4, 1.8)];

export async function townMeeting(d) {
  const back = { pos: player.pos.clone(), rot: player.g.rotation.y, yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist };
  await d.fade(1, .6);
  people.forEach(n => n.g.visible = true);
  const seat = seatOf(); player.sitting = seat; player.pos.set(seat.pos.x, seat.h - .6, seat.pos.z); player.g.position.copy(player.pos); player.g.rotation.y = PI;
  onEnd(d, () => {
    people.forEach(n => n.g.visible = false); raise(crowd, false);
    if (player.sitting === seat) player.sitting = null;
    player.pos.copy(back.pos); player.g.position.copy(back.pos); player.g.rotation.y = back.rot; cam.yaw = back.yaw; cam.pitch = back.pitch; cam.dist = back.dist; cam.target.copy(back.pos).add(new V(0, 1.45, 0));
    // snap the camera home so it doesn't fly back across the map
    camera.position.copy(cam.target).add(new V(Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), Math.cos(cam.yaw) * Math.cos(cam.pitch)).multiplyScalar(cam.dist)); camera.lookAt(cam.target); DIR.lookNow.copy(cam.target); DIR.justEnded = 0;
  });
  { const [p, l] = WIDE(); d.place(p, l); }
  await d.wait(.2); d.fade(0, .8); SFX.murmur(3);
  // the crowd fidgets the whole time
  d.every((dt, t) => { crowd.forEach((n, i) => { n.body.rotation.y = Math.sin(t * .8 + i) * .12; n.body.rotation.z = Math.sin(t * .5 + i * 2) * .03; }); return false; }, 600).catch(() => {});
  await d.say('', 'Miss Patty’s dance studio, with every folding chair in town lined up between the mirrors. It smells like coffee, wet boots and somebody’s casserole.');
  OPAL.arms[1].rotation.x = -.5;
  await bang(d, 3);
  d.bubble(OPAL.g, 'Order! Order!', 1.6, 2.4);
  await d.say('Madam Chair Opal Whitby', 'This meeting of the town council will now come to order. That means you, Harold. Put the casserole down.');
  { const [p, l] = FRONT(); await d.shot(p, l, 1.4); }
  await d.say('Madam Chair Opal Whitby', 'We have a guest tonight! Welcome. Guests may vote, because I said so, and I am the one holding the gavel. Her name is Margaret. The gavel. Not me.');

  const list = MOTIONS.filter(m => !m.cookie).sort(() => rand() - .5).slice(0, 2).concat(MOTIONS.find(m => m.cookie));
  const results = [];
  for (const [i, m] of list.entries()) {
    { const [p, l] = i % 2 ? FRONT() : WIDE(); await d.shot(p, l, 1.1); }
    await d.say('Madam Chair Opal Whitby', m.text);
    const a = pick(crowd), b = pick(crowd.filter(x => x !== a));
    await d.bubble(a.g, m.pro, 2.6, 2.3); await d.wait(.9);
    await d.bubble(b.g, m.con, 2.6, 2.3); SFX.murmur(1.6, .8); await d.wait(1.3);
    let vote, speech = null;
    if (m.cookie) {
      const c = await d.choose(['Gingerbread', 'Sugar cookie', 'Abstain'], { who: 'Your vote', prompt: 'Gingerbread or sugar cookie?', text: true, placeholder: 'Or make an impassioned speech…' });
      if (typeof c === 'object') { speech = c.text; vote = 2; } else vote = c;
    } else {
      const c = await d.choose(['Aye', 'Nay', 'Abstain'], { who: 'Your vote', prompt: 'All those in favor?', text: true, placeholder: 'Or make a speech before you vote…' });
      if (typeof c === 'object') { speech = c.text; vote = 0; } else vote = c;
    }
    if (speech) {
      player.arms[1].rotation.x = -2.6; await d.wait(.4);
      await d.say('Madam Chair Opal Whitby', `The chair recognizes our guest, who says: “${speech.replace(/[“”"]/g, '')}”`);
      SFX.applause(1.8, .7); player.arms[1].rotation.x = 0;
      await d.say('Madam Chair Opal Whitby', 'Moving. Truly moving. Let the record show there was a sniffle in row three.');
    }
    // the count
    const lean = m.cookie ? .5 : m.lean, n = crowd.length;
    let ayes = 0; const hands = crowd.map(() => rand() < lean); hands.forEach(h => { if (h) ayes++; });
    let yours = m.cookie ? (vote === 2 ? 0 : vote === 0 ? 1 : -1) : (vote === 0 ? 1 : vote === 1 ? -1 : 0);
    if (speech) { for (let k = 0; k < 3; k++) { const j = hands.findIndex(h => !h); if (j >= 0) { hands[j] = true; ayes++; } } if (m.cookie) yours = rand() < .5 ? 1 : -1; }
    let A = ayes + (yours > 0 ? 1 : 0), N = (n - ayes) + (yours < 0 ? 1 : 0);
    { const [p, l] = HANDS(); await d.shot(p, l, 1.0); }
    await d.say('Madam Chair Opal Whitby', m.cookie ? 'All those for gingerbread, raise your hands!' : 'All those in favor, raise your hands!', .6);
    raise(crowd.filter((_, j) => hands[j]), true); if (yours > 0) player.arms[1].rotation.x = -2.7; SFX.rustle();
    await d.wait(1.6);
    raise(crowd, false); player.arms[1].rotation.x = 0;
    await d.say('Madam Chair Opal Whitby', m.cookie ? 'And for sugar cookies!' : 'Opposed?', .6);
    raise(crowd.filter((_, j) => !hands[j]), true); if (yours < 0) player.arms[1].rotation.x = -2.7; SFX.rustle();
    await d.wait(1.6);
    raise(crowd, false); player.arms[1].rotation.x = 0;
    if (A === N) {
      await d.say('Madam Chair Opal Whitby', `${A} to ${N}. A tie! The chair, as is tradition, breaks it.`);
      if (rand() < .5) A++; else N++;
    }
    { const [p, l] = WIDE(); await d.shot(p, l, .8); }
    await bang(d, 1);
    const pass = A > N;
    if (m.cookie) {
      const w = pass ? 'Gingerbread' : 'Sugar cookie';
      floatIcons(L(0, 3, -1), pass ? '🍪' : '⭐', '#fff', 6, { spread: 3, size: .35 });
      await d.say('Madam Chair Opal Whitby', `${A} to ${N}. The official Christmas cookie of this town is... ${w}! The losing side may continue eating whatever they like, quietly, in the back.`);
      results.push(w);
    } else {
      if (pass) burst(L(0, 2.6, 1), 0xffd36b, 26, 2, 1.5, .09);
      await d.say('Madam Chair Opal Whitby', `${A} to ${N}. ${pass ? m.aye : m.nay}`);
      results.push(pass);
    }
    SFX.applause(1.2 + rand(), .6);
  }
  tick('meeting');
  // any other business
  { const [p, l] = FRONT(); await d.shot(p, l, 1.0); }
  await d.say('Madam Chair Opal Whitby', 'Is there any other business?');
  const h = pick(crowd); h.arms[1].rotation.x = -2.7;
  await d.bubble(h.g, 'What about the parking situation at the—', 2.0, 2.3);
  await bang(d, 2); h.arms[1].rotation.x = 0;
  await d.say('Madam Chair Opal Whitby', 'No other business! Meeting adjourned. Cookies are in the back. The good ones are already gone, Harold.');
  SFX.applause(2.4); SFX.murmur(2.5);
  await d.wait(1.4);
  await d.fade(1, .6);
  // the onEnd above puts you back outside Miss Patty's; the director fades back in
  const sum = results.map(r => r === true ? 'passed' : r === false ? 'failed' : r).join(', ');
  try { localStorage.setItem('sh-last-meeting', JSON.stringify({ at: Date.now(), sum })); } catch { }
}
