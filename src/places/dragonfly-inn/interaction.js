// Everything you can do at the Dragonfly Inn (the sleigh there lives in places/sleigh-rides/),
// plus innTick(): the front door that opens as you walk up, the dollhouse camera inside,
// the fire, the weathervane and the swinging sign.
import { V, PI, clamp } from '../../core/utils.js';
import * as THREE from 'three';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, onEnd } from '../../interactions/helpers.js';
import { INN, INN_VANE } from './building.js';
import { G } from '../../core/state.js';
import { player } from '../../characters/player.js';
import { sitDown } from '../../game/logic.js';
import { cam } from '../../game/input.js';
import { D } from '../../interactions/director.js';
import { scene } from '../../core/engine.js';
import { std, SPHERE } from '../../core/materials.js';
import { burst, floatIcons, smoke } from '../../fx/effects.js';
import { person, SKINS } from '../../characters/npcs.js';
import { colliders } from '../../core/state.js';
import { box, mesh } from '../../core/materials.js';

const H = INN, L = H.L, FL = H.FL;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } } };

/* ---------------- per-frame ---------------- */
let wasIn = false, camEase = 0, saved = null, easeFrom = 0;
export function innTick(dt) {
  const t = G.clock;
  // fire flicker (only matters when you can see it, but it's cheap)
  idlePeople(t);
  for (const [i, f] of H.fire.flames.entries()) { const s = f.userData.s * (H.fire.boost || 1); f.scale.set(1 + Math.sin(t * 9 + i) * .08, s / f.userData.s * (1 + Math.sin(t * 13 + i * 2) * .18 + Math.sin(t * 7.3 + i) * .1), 1); f.position.y = FL + f.userData.base * (H.fire.boost || 1) * .95; }
  H.fire.glowM.material.opacity = .75 + Math.sin(t * 11) * .12 + Math.sin(t * 5.7) * .08;
  if (INN_VANE.v) INN_VANE.v.rotation.y = Math.sin(t * .23) * 1.2 + Math.sin(t * .71) * .25;
  if (INN_VANE.sign) INN_VANE.sign.rotation.x = Math.sin(t * 1.2) * .05;
  // front door
  for (const dr of H.doors) {
    const near = G.state === 'play' && Math.hypot(player.pos.x - dr.at.x, player.pos.z - dr.at.z) < dr.r;
    const prev = dr.t; dr.t = clamp(dr.t + (near ? 1 : -1) * dt * 2.4, 0, 1);
    if (prev === 0 && dr.t > 0) SFX.creak();
    dr.hinge.rotation.y = dr.open * dr.t * dr.t * (3 - 2 * dr.t);
  }
  // dollhouse view inside
  const inside = G.state === 'play' && H.inside(player.pos);
  if (inside !== wasIn) {
    wasIn = inside; H.isIn = inside; H.refresh();
    if (inside) { saved = { pitch: cam.pitch, dist: cam.dist }; camEase = 1; easeFrom = G.clock; }
    else if (saved) { camEase = -1; easeFrom = G.clock; }
  }
  if (camEase && !D.active) {
    if (cam.lastDrag > easeFrom) camEase = 0;
    else { const tp = camEase > 0 ? 1.0 : saved.pitch, td = camEase > 0 ? 8.0 : saved.dist, k = 1 - Math.exp(-3 * dt);
      cam.pitch += (tp - cam.pitch) * k; cam.dist += (td - cam.dist) * k;
      if (Math.abs(tp - cam.pitch) < .01 && Math.abs(td - cam.dist) < .05) camEase = 0; }
  }
}

/* ---------------- outside ---------------- */
addInteraction({ id: 'innsign', title: 'The Dragonfly Inn', pos: H.sign.localToWorld(new V(0, 0, 1.6)), r: 2.0, prompt: 'Read the inn’s sign',
  run: async d => {
    await d.face(H.sign.position);
    await d.shot(H.sign.localToWorld(new V(1.2, 2.2, 4.2)), H.sign.localToWorld(new V(0, 2.1, 0)), 1.3);
    await d.say('The Dragonfly Inn', 'Rooms, fireside, kitchen. A little copper dragonfly turns on the cupola, pointing whichever way the wind is going to be interesting.');
    await d.say('The Dragonfly Inn', 'Someone has hung a tiny wreath on the sign post, then another on the mailbox, then clearly ran out of places and kept going.');
  } });

/* ---------------- the people who run the place (original characters) ---------------- */
// Mr. Ashworth: the desk clerk. Grey three-piece suit, perfect posture, treats the guest book like a sacred text.
const CLERK = (() => {
  const n = person({ coat: 0x3d4250, sleeve: 0x3d4250, legs: 0x3d4250, boots: 0x16181d, hair: 0x2a2220, skin: SKINS[0], scale: 1.04 });
  box(.2, .3, .02, std(0xf4f1ea), 0, 1.36, .29, n.body, false);                     // shirt
  box(.07, .26, .02, std(0x7d2430), 0, 1.33, .305, n.body, false);                   // tie
  box(.09, .06, .02, std(0x7d2430), 0, 1.47, .305, n.body, false);
  box(.05, .04, .02, std(0xd9a93e, { m: .8, r: .3 }), -.16, 1.42, .29, n.body, false); // pocket square-ish pin
  n.g.position.copy(L(3.3, FL, -2.4)); n.home = H.rot - PI / 2; n.g.rotation.y = n.home; n.g.userData.dynamic = true;
  colliders.push({ type: 'circle', x: n.g.position.x, z: n.g.position.z, r: .35 });
  return n;
})();
// Chef Wanda: short, round, flour on her apron, three pots going and an opinion about all of them.
const CHEF = (() => {
  const n = person({ coat: 0xf6f3ea, sleeve: 0xf6f3ea, legs: 0x3a3a44, boots: 0x2a2a30, hair: 0x8a4a2a, bun: true, skin: SKINS[1], apron: true, scale: .84 });
  n.body.children[0].scale.set(1.5, 1.04, 1.42);                                     // a round torso
  for (const a of n.arms) a.position.x *= 1.32;
  mesh(new THREE.CylinderGeometry(.2, .2, .22, 14), std(0xfbfaf6), 0, 2.06, -.02, n.body, false);   // chef's hat
  mesh(SPHERE, std(0xfbfaf6), 0, 2.23, -.02, n.body, false).scale.set(.27, .14, .27);
  for (let i = 0; i < 5; i++) mesh(SPHERE, std(0xffffff, { r: 1 }), (Math.random() - .5) * .4, .95 + Math.random() * .5, .36, n.body, false).scale.setScalar(.03); // flour
  n.g.position.copy(L(6.1, FL, -4.85)); n.home = H.rot + PI; n.g.rotation.y = n.home; n.g.userData.dynamic = true;
  colliders.push({ type: 'circle', x: n.g.position.x, z: n.g.position.z, r: .42 });
  const spoon = mesh(new THREE.CylinderGeometry(.015, .015, .5, 6), std(0xc9a070), 0, -.75, .1, n.arms[1], false); spoon.rotation.x = .4;
  return n;
})();
let talking = null;
function idlePeople(t) {
  if (talking !== CHEF) { const a = CHEF.arms[1]; a.rotation.x = -1.0 + Math.sin(t * 4) * .14; a.rotation.z = -.3 + Math.cos(t * 4) * .14; CHEF.arms[0].rotation.x = -.5; CHEF.body.position.y = Math.abs(Math.sin(t * 4)) * .02; CHEF.body.rotation.z = Math.sin(t * 2) * .03; }
  if (talking !== CLERK) { const w = Math.sin(t * .7) > .3; CLERK.arms[1].rotation.x = w ? -.9 + Math.sin(t * 6) * .06 : -.15; CLERK.arms[0].rotation.x = w ? -.7 : -.1; CLERK.body.rotation.x = w ? .12 : 0; }
}
async function faceTo(d, n, p) { const from = n.g.rotation.y, to = Math.atan2(p.x - n.g.position.x, p.z - n.g.position.z), da = Math.atan2(Math.sin(to - from), Math.cos(to - from)); await d.tween(.35, k => { n.g.rotation.y = from + da * k; }); }
function talkTo(d, n) { talking = n; onEnd(d, () => { talking = null; n.g.rotation.y = n.home; n.body.rotation.set(0, 0, 0); n.arms.forEach(a => a.rotation.set(0, 0, a.position.x > 0 ? .18 : -.18)); }); }
const wave = (d, n, dur = .8) => d.every((dt, t) => { n.arms[1].rotation.x = -2.4; n.arms[1].rotation.z = Math.sin(t * 12) * .3; return t > dur; }, dur + .1).then(() => { n.arms[1].rotation.set(0, 0, .18); }).catch(() => {});

/* ---------------- front desk: Mr. Ashworth + bell + guest book ---------------- */
// camera over the guest's shoulder, looking down at the open guest book
const bookCam = (back = 1) => H.book.position.clone().add(new V(-.36 * back - .05, .44 * back + .1, .04));
const GB = 'sh-inn-guestbook';
addInteraction({ id: 'innbell', title: 'The Front Desk', pos: H.deskFront, r: 1.5, prompt: 'Ring the bell for Mr. Ashworth',
  run: async d => {
    const pl = H.bell.userData.plunger;
    talkTo(d, CLERK);
    await d.walkTo([H.deskFront]); await d.face(H.bell.position);
    await d.shot(L(-.4, FL + 2.0, -.2), L(2.9, FL + 1.35, -2.4), 1.2);
    await d.tween(.12, k => { pl.position.y = .15 - k * .04; }); SFX.ding(); await d.tween(.15, k => { pl.position.y = .11 + k * .04; });
    await faceTo(d, CLERK, player.pos); CLERK.body.rotation.x = .25; await d.wait(.35); CLERK.body.rotation.x = 0;
    d.bubble(CLERK.g, 'Good evening!', 1.8, 2.5);
    await d.say('Mr. Ashworth', 'Good evening, and welcome to the Dragonfly Inn. I am Mr. Ashworth. One ring is plenty, by the way. Two is a fire. Three is a complaint.');
    for (let round = 0; round < 4; round++) {
      const c = await d.choose(['Do you have a room tonight?', 'Sign the guest book', 'Read the guest book', 'What should I do here?', 'That’s all, thanks'], { prompt: round ? 'Anything else?' : 'How may I help?', who: 'Mr. Ashworth', text: true, placeholder: 'Or say something to Mr. Ashworth…' });
      if (c === 4) { d.bubble(CLERK.g, 'Enjoy your evening.', 1.8, 2.5); await d.say('Mr. Ashworth', 'Enjoy your evening. Mind the third stair. It squeaks, and it knows it.'); return; }
      if (typeof c === 'object') { await d.say('Mr. Ashworth', `“${c.text.replace(/[“”"]/g, '')}.” I have made a note of it. In pencil, so we may revise it together later.`); continue; }
      if (c === 0) {
        await d.say('Mr. Ashworth', 'We have exactly one room left: the Snow Room. Fireplace, claw-foot tub, and a window seat with a view of the pines that has caused at least two proposals.');
        const k = await d.choose(['I’ll take it', 'Just looking, thanks'], { who: 'Mr. Ashworth', prompt: 'Shall I fetch the key?' });
        if (k === 0) { SFX.kaching(); floatIcons(CLERK.g.position.clone().add(new V(0, 2.3, 0)), '🔑', '#fff', 1, { size: .3 }); await d.say('Mr. Ashworth', 'Splendid. Room six, at the top of the stairs. Breakfast is at eight. Chef Wanda takes it personally if you are late, so I would not be late.'); }
        else await d.say('Mr. Ashworth', 'Of course. The room will be here, being lovely, should you change your mind.');
        continue;
      }
      if (c === 3) { await d.say('Mr. Ashworth', 'The fire in the sitting room is excellent. The tree takes ornaments. The cocoa is in the kitchen.'); await d.say('Mr. Ashworth', 'And if Chef Wanda offers you something to taste, say yes. Saying no has never once worked.'); continue; }
      const book = store.get(GB, []); const BK = H.book.userData; BK.draw(book);
      await d.shot(bookCam(), H.book.position.clone().add(new V(.02, 0, 0)), 1.1);
      if (c === 2) {
        if (!book.length) await d.say('Mr. Ashworth', 'Nobody has signed it yet tonight. The first page says “Welcome. Stay warm.” I wrote that. I am quite proud of it.');
        else { await d.wait(1.2); for (const e of book.slice(-3).reverse()) await d.say('The Guest Book', `${e.name}${e.note ? ': “' + e.note + '”' : ''}`, 2.0);
          await d.say('Mr. Ashworth', book.length === 1 ? 'One signature so far. Excellent penmanship, if I may say.' : `${book.length} signatures so far. I read every single one. Twice.`); }
        await d.shot(L(-.4, FL + 2.0, -.2), L(2.9, FL + 1.35, -2.4), .8); continue;
      }
      SFX.rustle();
      await d.say('Mr. Ashworth', 'He turns the book round and offers you the pen with a little bow, like it is a sword.', 1.0);
      const who = await d.choose(['Sign as “A traveler from Stars Hollow”', 'Sign with a doodle of a snowman'], { prompt: 'How do you want to sign it?', text: true, placeholder: 'Or type your name…' });
      const name = typeof who === 'object' ? who.text : who === 0 ? 'A traveler from Stars Hollow' : '☃ (a snowman doodle)';
      const n = await d.choose(['“Thanks for the cocoa!”', '“Best fireplace in Connecticut.”', 'No note'], { prompt: 'Leave a note next to it?', text: true, placeholder: 'Or write your own note…' });
      const note = typeof n === 'object' ? n.text : ['Thanks for the cocoa!', 'Best fireplace in Connecticut.', ''][n];
      book.push({ name, note, at: Date.now() }); store.set(GB, book);
      // write it in, letter by letter, with the pen following along
      await d.shot(bookCam(.8), H.book.position.clone(), .7);
      const pen = BK.pen, rest = pen.position.clone(), line = Math.min(book.length - 1, 2);
      onEnd(d, () => { pen.position.copy(rest); pen.rotation.set(0, 0, 0); BK.draw(store.get(GB, [])); });
      await d.tween(.4, k => pen.position.lerpVectors(rest, BK.lineAt(line, 0), k));
      SFX.rustle();
      await d.every((dt, t) => { const k = Math.min(1, t / 2.6); BK.draw(book, k); const p = BK.lineAt(line, k); pen.position.set(p.x, p.y + Math.abs(Math.sin(t * 22)) * .012, p.z + Math.sin(t * 17) * .006); pen.rotation.z = Math.sin(t * 22) * .15; if (Math.random() < .08) SFX.blip(); return t >= 2.6; }, 2.8);
      await d.tween(.35, k => pen.position.lerpVectors(BK.lineAt(line, 1), rest, k)); pen.rotation.set(0, 0, 0); BK.draw(book);
      floatIcons(H.book.position.clone().add(new V(0, .15, 0)), '✎', '#e8cf8a', 2, { size: .2 });
      await d.wait(.8);
      await d.say('Mr. Ashworth', `“${name}.” Guest number ${book.length}. He blots it carefully, as if the ink might try to escape.`);
      await d.shot(L(-.4, FL + 2.0, -.2), L(2.9, FL + 1.35, -2.4), .8);
    }
  } });

/* ---------------- kitchen: Chef Wanda ---------------- */
// side-on two-shot from the middle of the kitchen: you on the left, Wanda's face on the right
const chefShot = (d, dur = 1.1) => d.shot(L(7.6, FL + 1.75, -2.25), L(5.8, FL + 1.1, -4.25), dur);
let chefVisits = 0;
addInteraction({ id: 'innchef', title: 'The Kitchen', pos: L(5.5, 0, -3.6), r: 1.4, priority: .2, prompt: 'Talk to Chef Wanda',
  run: async d => {
    talkTo(d, CHEF);
    await d.walkTo([L(5.4, 0, -3.5)]); await d.face(CHEF.g.position);
    await faceTo(d, CHEF, player.pos);
    await chefShot(d);
    wave(d, CHEF);
    d.bubble(CHEF.g, chefVisits++ ? 'You again! Good.' : 'Hello, hello!', 1.8, 2.2);
    await d.say('Chef Wanda', chefVisits > 1 ? 'Back already? Good. People who come back to a kitchen are my favorite kind of people.' : 'A guest in my kitchen! Nobody comes in here unless they want something. Do you want something? Of course you do. Everybody does.');
    for (let round = 0; round < 4; round++) {
      const c = await d.choose(['What are you making?', 'Can I help?', 'Can I have a cookie?', 'I should let you work'], { prompt: round ? 'What else?' : 'What do you say?', who: 'Chef Wanda', text: true, placeholder: 'Or say something to Wanda…' });
      if (c === 3) { d.bubble(CHEF.g, 'Take a cookie on the way!', 2, 2.2); await d.say('Chef Wanda', 'Go, go. Take a cookie on the way out. Take two. Do not tell Mr. Ashworth, he counts them.'); return; }
      if (typeof c === 'object') { await d.say('Chef Wanda', `“${c.text.replace(/[“”"]/g, '')}”? Ha! I like you. Tell me again when the cocoa boils, I can only listen to one thing and three pots at a time.`); continue; }
      if (c === 0) { await d.say('Chef Wanda', 'Potato leek soup, cocoa from real chocolate, not the powder, never the powder, and cranberries for tomorrow.'); await d.say('Chef Wanda', 'And gingerbread, if the oven behaves. It never behaves. We have an understanding.'); continue; }
      if (c === 2) { const left = H.kitchen.cookies.filter(x => x.visible).length;
        await d.say('Chef Wanda', left ? 'They are on the rack by the island. Brown butter, chocolate, a little sea salt. One bite and you will think about it in July.' : 'Somebody ate every single one! I wonder who. (She looks right at you.) I will make more. I always make more.'); continue; }
      // help: stir the cocoa
      await d.say('Chef Wanda', 'Help? Nobody ever asks! Here, take the spoon. Stir the cocoa, slowly, in circles. If you stop, it gets a skin and then we are both sad.');
      const P = H.kitchen.pots[1];
      await d.walkTo([L(7.5, 0, -4.6)]); await d.face(P.g.position);
      await d.shot(L(8.6, FL + 2.0, -3.0), P.g.position.clone().add(new V(0, .3, 0)), .9);
      SFX.bubble(3); smoke(P.top, 6, 0xffffff, { gap: .3, rise: .45, op: .3, life: 2 });
      await d.every((dt, t) => { player.arms[1].rotation.x = -1.2; player.arms[1].rotation.z = Math.sin(t * 6) * .35; return t > 2.6; }, 3).catch(() => {});
      player.arms[1].rotation.set(0, 0, 0);
      floatIcons(P.top, '☕', '#fff', 2, { size: .28 });
      await d.say('Chef Wanda', 'Look at that wrist! Smooth, steady, no splashing. If you ever want a job, I start people on potatoes. Everybody starts on potatoes.');
      await d.walkTo([L(5.4, 0, -3.5)]); await d.face(CHEF.g.position); await chefShot(d);
    }
  } });

/* ---------------- sitting room: the fire ---------------- */
// A toasting stick from your hand to just above the flames, with a marshmallow that browns (or burns).
function marshmallow(d) {
  const tip = L(-8.95, FL + .74, .3);
  const grp = new THREE.Group(); scene.add(grp);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(.012, .016, 1, 6).translate(0, .5, 0), std(0x6a4a2a, { r: .8 })); grp.add(stick);
  const mm = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, .1, 14), new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: .8 })); mm.rotation.z = PI / 2; grp.add(mm);
  const flames = [0, 1, 2].map(i => { const f = new THREE.Mesh(new THREE.ConeGeometry(.045 - i * .01, .16 - i * .03, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.2, .3), transparent: true, opacity: .9 })); f.visible = false; grp.add(f); return f; });
  onEnd(d, () => scene.remove(grp));
  const WHITE = new THREE.Color(0xfffaf0), GOLDEN = new THREE.Color(0xd9963e), BURNT = new THREE.Color(0x24160e);
  const hand = () => { const f = new V(Math.sin(player.g.rotation.y), 0, Math.cos(player.g.rotation.y)), r = new V(f.z, 0, -f.x); return player.pos.clone().addScaledVector(f, .35).addScaledVector(r, -.25).add(new V(0, 1.05, 0)); };
  let reach = 0, ang = 0;
  const place = () => { const a = hand(), b = a.clone().lerp(tip, .25 + .75 * reach), dir = b.clone().sub(a); stick.position.copy(a); stick.scale.y = dir.length(); stick.quaternion.setFromUnitVectors(new V(0, 1, 0), dir.normalize());
    mm.position.copy(b); flames.forEach((f, i) => f.position.copy(b).add(new V((i - 1) * .03, .07 + i * .02, 0))); player.arms[1].rotation.x = -1.1 * reach - .1; };
  place();
  return { tip,
    reach(k) { reach = k; place(); },
    spin(dt) { ang += dt * 2.2; mm.rotation.x = ang; },
    toast(k, burn = false) { mm.material.color.copy(WHITE).lerp(GOLDEN, burn ? 1 : k); if (burn) mm.material.color.lerp(BURNT, (k - .6) / .4); },
    ignite(on) { flames.forEach(f => f.visible = on); },
    flicker(t) { flames.forEach((f, i) => { f.scale.set(1 + Math.sin(t * 20 + i) * .2, 1 + Math.sin(t * 27 + i * 2) * .35, 1); }); },
  };
}
addInteraction({ id: 'innfire', title: 'The Sitting Room', pos: L(-6.7, 0, 1.4), r: 1.3, priority: .3, prompt: 'Warm up by the fire',
  run: async d => {
    onEnd(d, () => { H.fire.boost = 1; });
    await d.walkTo([L(-6.9, 0, 1.6)]);
    sitDown({ pos: L(-7.6, 0, 2.0), h: FL + .52, rot: H.rot - 2.44, name: 'the armchair by the fire' });
    await d.shot(L(-5.2, FL + 1.9, 3.6), L(-9.2, FL + .9, -.2), 1.6);
    SFX.crackle(10);
    await d.tween(1.2, k => { H.fire.boost = 1 + k * .35; });
    await d.say('The Fireplace', 'The fire pops, settles, and throws a warm square of light across the rug. Your boots start to steam a little. This is the correct amount of cozy.');
    const c = await d.choose(['Toast a marshmallow slowly, golden all over', 'Set it on fire on purpose', 'Just watch the flames'], { prompt: 'There’s a bag of marshmallows on the hearth.', text: true, placeholder: 'Or do something else…' });
    const fireTop = L(-9.3, FL + .9, 0);
    if (c === 0 || c === 1) {
      d.hideCaption(); const M = marshmallow(d), tip = M.tip;
      await d.shot(L(-7.25, FL + 1.05, -.35), L(-9.05, FL + .55, .35), 1.2);
      await d.tween(1.0, k => M.reach(k));
      SFX.crackle(c ? 5 : 7);
      if (c === 0) {
        await d.every((dt, t) => { M.spin(dt); M.toast(Math.min(1, t / 4.5)); return t > 4.6; }, 5).catch(() => {});
        smoke(tip.clone(), 3, 0xffffff, { gap: .3, rise: .3, op: .25, life: 1.4 });
        floatIcons(tip.clone().add(new V(0, .15, 0)), '✨', '#ffd27a', 4, { size: .2 });
        await d.say('The Fireplace', 'Slow turns, a little higher than the flames, a lot of patience. Perfect: golden all over, crisp outside, molten inside. You will tell people about this marshmallow.');
      } else {
        await d.every((dt, t) => { M.spin(dt); M.toast(Math.min(1, t / 1.2) * .6); return t > 1.2; }, 1.4).catch(() => {});
        SFX.crackle(2); M.ignite(true); burst(tip.clone(), 0xff8a3a, 20, .8, 1, .06);
        await d.every((dt, t) => { M.flicker(t); M.toast(.6 + Math.min(1, t / 2) * .4, true); return t > 2.2; }, 2.4).catch(() => {});
        await d.say('', 'Whoosh! A tiny torch on a stick.', .4);
        M.ignite(false); smoke(tip.clone(), 6, 0x777777, { gap: .15, rise: .4, op: .4, life: 1.6 }); SFX.whoosh(.6);
        await d.say('The Fireplace', 'You blow it out, peel off the charred bit, and eat it with zero regrets. Some people have no patience. You have style.');
      }
      await d.tween(.6, k => M.reach(1 - k));
    }
    else if (c === 2) { await d.shot(L(-7.4, FL + 1.25, 1.4), L(-9.3, FL + .7, 0), 2.2); await d.wait(2.5); await d.say('The Fireplace', 'You lose track of time. The logs shift and glow orange underneath, and the room smells like pine and wool socks.'); }
    else { await d.say('The Fireplace', `You decide to ${c.text.replace(/[.!]+$/, '')}. The fire crackles, which you choose to take as approval.`); }
  } });

/* ---------------- the tree: hang an ornament (they stay) ---------------- */
const OR = 'sh-inn-ornaments';
const ORN = { red: std(0xc0262d, { r: .2, m: .5 }), gold: std(0xd9a93e, { r: .25, m: .85 }), snow: std(0xf6f8ff, { r: .5 }), blue: std(0x3b6ac9, { r: .2, m: .5 }) };
function hangOrnament(o, i) {
  const k = o.k ?? .15 + ((i * .37) % 1) * .7, a = o.a ?? i * 2.39996, y = .7 + k * 2.4, r = (1.12 - k * .95) * 1.06;
  const p = new V(Math.cos(a) * r, y, Math.sin(a) * r), g = new THREE.Group(); g.position.copy(p); H.ornaments.add(g);
  if (o.type === 'gold') { const s = new THREE.Mesh(new THREE.OctahedronGeometry(.09), ORN.gold); s.scale.y = 1.3; g.add(s); }
  else if (o.type === 'snow') { for (let j = 0; j < 3; j++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.22, .02, .02), ORN.snow); b.rotation.z = j * PI / 3; g.add(b); } g.rotation.y = a; }
  else { const s = new THREE.Mesh(SPHERE, o.type === 'wish' ? ORN.blue : ORN.red); s.scale.setScalar(.085); g.add(s); }
  return g;
}
store.get(OR, []).forEach((o, i) => hangOrnament(o, i));
addInteraction({ id: 'inntree', title: 'The Sitting Room Tree', pos: H.treeAt.clone().add(new V(1.5, 0, -1.4)), r: 1.4, prompt: 'Hang an ornament on the tree',
  run: async d => {
    await d.face(H.treeAt);
    await d.shot(H.treeAt.clone().add(new V(2.4, 2.4, -2.6)), H.treeAt.clone().add(new V(0, 1.7, 0)), 1.3);
    const list = store.get(OR, []);
    const c = await d.choose(['A red glass ball', 'A little gold star', 'A paper snowflake'], { prompt: list.length ? `The basket of ornaments by the tree. ${list.length} already hung tonight.` : 'There’s a basket of ornaments by the tree, and a note: “Guests, help yourselves. Hang one for luck.”', text: true, placeholder: 'Or write a wish on a blue one…' });
    const o = typeof c === 'object' ? { type: 'wish', wish: c.text } : { type: ['red', 'gold', 'snow'][c] };
    d.hideCaption();
    // pick a branch on the side facing you, at about eye height
    o.a = Math.atan2(player.pos.z - H.treeAt.z, player.pos.x - H.treeAt.x) + (Math.random() - .5) * 1.0; o.k = .3 + Math.random() * .25;
    list.push(o); store.set(OR, list);
    const g = hangOrnament(o, list.length - 1), end = g.position.clone(), wp = H.ornaments.localToWorld(end.clone());
    const out = wp.clone().sub(H.treeAt).setY(0).normalize();
    await d.walkTo([wp.clone().addScaledVector(out, .95).setY(0)]); await d.face(wp);
    const side = new V(out.z, 0, -out.x);
    await d.shot(wp.clone().addScaledVector(out, 1.75).addScaledVector(side, 1.5).add(new V(0, .45, 0)), wp.clone().addScaledVector(out, .25), 1.0);
    const f = new V(Math.sin(player.g.rotation.y), 0, Math.cos(player.g.rotation.y));
    const start = H.ornaments.worldToLocal(player.pos.clone().addScaledVector(f, .4).add(new V(0, 1.25, 0)));
    g.position.copy(start); g.scale.setScalar(.8);
    await d.tween(.35, k => { player.arms[1].rotation.x = -k * 1.9; });
    SFX.chimeUp();
    await d.tween(1.1, k => { const e = k * k * (3 - 2 * k); g.position.lerpVectors(start, end, e); g.position.y += Math.sin(e * PI) * .35; g.rotation.y = e * PI * 2; g.scale.setScalar(.8 + .2 * e); player.arms[1].rotation.x = -1.9 - .5 * Math.sin(e * PI); });
    // a little settle-swing on the branch
    await d.every((dt, t) => { g.rotation.z = Math.sin(t * 9) * .3 * Math.exp(-t * 2.5); return t > 1.2; }, 1.3).catch(() => {});
    g.rotation.z = 0; player.arms[1].rotation.set(0, 0, .18);
    burst(wp, o.type === 'gold' ? 0xffd36b : 0xffffff, 18, .8, 1.2, .08); SFX.sparkle();
    await d.say('The Tree', o.type === 'wish' ? `You write “${o.wish}” on a blue ball and hang it where the lights hit it best. It stays up there, even after you leave.` : 'You find the perfect branch, which takes longer than it should, and hang it. It stays there, even after you leave.');
  } });

/* ---------------- kitchen: lift the lids ---------------- */
const POTS = [
  { name: 'The soup pot', line: 'Potato leek with a crust of melted cheese drifting on top. It smells like a hug that went to cooking school.' },
  { name: 'The cocoa', line: 'Real cocoa, thick enough to stand a spoon in. A ladle and a tower of mugs wait next to it, which you are choosing to read as an invitation.', icon: '☕' },
  { name: 'The little pot', line: 'Cranberries popping one at a time, like tiny, very polite fireworks. Sauce for tomorrow, or for whoever finds a spoon first.' },
];
addInteraction({ id: 'innstove', title: 'The Kitchen', pos: L(7.7, 0, -4.4), r: 1.2, prompt: 'Lift the lids on the stove',
  run: async d => {
    const pots = H.kitchen.pots;
    onEnd(d, () => pots.forEach(p => { p.lid.position.set(0, p.lid.userData.h0, 0); p.lid.rotation.z = 0; }));
    await d.walkTo([L(7.7, 0, -4.6)]); await d.face(pots[1].g.position);
    await d.shot(L(6.9, FL + 2.6, -1.9), L(7.0, FL + 1.2, -5.7), 1.3);
    await d.say('The Kitchen', 'Three pots on the stove, all simmering. Chef Wanda waves her spoon at you: “Lift whatever you like, just put the lids back. I am watching.”');
    const tried = new Set();
    for (;;) {
      const opts = POTS.map((p, i) => (tried.has(i) ? '✓ ' : '') + 'Lift the lid: ' + p.name.toLowerCase()).concat('That’s enough tasting');
      const c = await d.choose(opts, { prompt: tried.size ? 'Another one?' : 'Which lid?' });
      if (c === 3) break;
      const P = pots[c], h0 = P.lid.userData.h0; tried.add(c);
      d.hideCaption(); const top = P.g.position.clone().add(new V(0, P.h, 0));
      await d.shot(top.clone().add(new V(.42, .72, .66)), top.clone().add(new V(0, -.04, -.02)), .8);
      SFX.clink(); await d.tween(.45, k => { P.lid.position.y = h0 + k * .32; P.lid.position.x = -k * .42; P.lid.position.z = -k * .12; P.lid.rotation.z = k * .9; });
      SFX.bubble(3); smoke(P.top.clone().add(new V(0, .1, -.15)), 4, 0xffffff, { gap: .4, grow: .3, rise: .35, op: .1, life: 1.6 });
      d.every((dt, t) => { P.food.children.forEach((b, i) => { if (i) { b.position.y = .012 + Math.abs(Math.sin(t * 4 + b.userData.ph)) * .02; b.rotation.y += dt * .6; } }); P.food.rotation.y += dt * .25; return t > 4; }, 4.2).catch(() => {});
      if (POTS[c].icon) floatIcons(P.top, POTS[c].icon, '#fff', 1, { size: .3 });
      await d.say(POTS[c].name, POTS[c].line);
      await d.tween(.35, k => { P.lid.position.y = h0 + (1 - k) * .32; P.lid.position.x = -(1 - k) * .42; P.lid.position.z = -(1 - k) * .12; P.lid.rotation.z = (1 - k) * .9; }); SFX.clink();
      await d.shot(L(6.9, FL + 2.6, -1.9), L(7.0, FL + 1.2, -5.7), .7);
      if (tried.size === 3) { await d.say('The Kitchen', 'You have now tasted everything. If anyone asks, you were checking the seasoning. Professionally.'); break; }
    }
  } });

/* ---------------- kitchen: cookies ---------------- */
let restock = false;
addInteraction({ id: 'inncookies', title: 'The Kitchen', pos: L(7.0, 0, .9), r: 1.4, prompt: 'Sneak a cookie off the cooling rack',
  run: async d => {
    const C = H.kitchen.cookies, left = C.filter(c => c.visible);
    await d.walkTo([L(6.6, 0, .85)]); await d.face(H.kitchen.cookieAt);
    await d.shot(L(5.2, FL + 2.0, 1.9), H.kitchen.cookieAt, 1.1);
    if (!left.length) {
      if (!restock) { restock = true; await d.say('The Kitchen', 'The rack is empty. Crumbs only. From the stove, without turning round, Chef Wanda says: “I know it was you.”'); return; }
      restock = false; SFX.ding(); C.forEach(c => { c.visible = true; c.scale.setScalar(.01); }); await d.tween(.5, k => C.forEach(c => c.scale.setScalar(Math.max(.01, k))));
      smoke(H.kitchen.cookieAt.clone().add(new V(0, .1, 0)), 5, 0xffffff, { gap: .2, rise: .4, op: .3 });
      await d.say('The Kitchen', 'Chef Wanda slides a fresh tray onto the rack without a word, then points the spoon at you. “Those are for everyone. EVERYONE.”'); return;
    }
    const c = left[left.length - 1], from = c.position.clone(), to = c.parent.worldToLocal(player.pos.clone().add(new V(0, 1.6, 0)));
    SFX.rustle(); await d.tween(.45, k => c.position.lerpVectors(from, to, k)); c.visible = false; c.position.copy(from);
    SFX.pop(); floatIcons(player.pos.clone().add(new V(0, 1.9, 0)), '🍪', '#fff', 2, { size: .22 });
    const n = left.length - 1;
    await d.say('The Kitchen', n > 8 ? 'Brown butter and chocolate, still soft in the middle. Over by the stove, Chef Wanda very loudly does not notice.' : n > 3 ? `Another one. There are ${n} left, which is still plenty, mathematically speaking.` : n > 0 ? `${n} left. The rack is starting to look suspiciously thin. Maybe rearrange them so it looks fuller.` : 'The last cookie. You have officially eaten the evidence.');
  } });

/* ---------------- porch ---------------- */
addInteraction({ id: 'innporch', title: 'The Porch', pos: L(0, 0, 8.6), r: 1.3, prompt: 'Stop on the porch steps and look back at the road',
  run: async d => {
    await d.walkTo([L(0, 0, 8.4)]); await d.face(L(0, 0, 30));
    await d.shot(L(-2.2, FL + 2.0, 6.9), L(2, 1.6, 26), 1.6);
    const s0 = G.snowIntensity; G.snowIntensity = 2.2; onEnd(d, () => { G.snowIntensity = Math.max(1, s0); });
    await d.say('The Porch', 'The road back to town is a line of lamps through the pines. The snow is coming down in big lazy flakes, the kind that look fake in movies.');
    await d.say('The Porch', 'Behind you, through the door, the fire pops and someone’s radio switches to a song you know all the words to.');
  } });
