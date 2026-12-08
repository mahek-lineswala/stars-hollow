import * as THREE from 'three';
// Everything you can do at Lorelai's house, plus houseTick(): doors that open as you walk up,
// and the close over-the-shoulder camera while you're inside (game/indoor-cam.js).
// The zone name, snow fade and entry toast come from the INDOORS entry in building.js.
import { V, PI, clamp } from '../../core/utils.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, onEnd } from '../../interactions/helpers.js';
import { LORELAI as H } from './building.js';
import { G, SEATS, lightSpots } from '../../core/state.js';
import { player } from '../../characters/player.js';
import { sitDown } from '../../game/logic.js';
import { indoorCam } from '../../game/indoor-cam.js';
import { showLetter } from '../../ui/letter.js';
import { noteInteraction } from '../../ui/checklist.js';
import { cam } from '../../game/input.js';
import { D } from '../../interactions/director.js';
import { camera, scene } from '../../core/engine.js';
import { burst, floatIcons, smoke } from '../../fx/effects.js';

const FL = H.FL, L = H.L;

/* ---------------- per-frame: doors + inside camera ---------------- */
let wasIn = false;
export function houseTick(dt) {
  const inside = G.state === 'play' && H.inside(player.pos);
  for (const dr of H.doors) {
    const near = G.state === 'play' && Math.hypot(player.pos.x - dr.at.x, player.pos.z - dr.at.z) < dr.r;
    const prev = dr.t; dr.t = clamp(dr.t + (near ? 1 : -1) * dt * 2.4, 0, 1);
    if (prev === 0 && dr.t > 0) SFX.creak();
    dr.hinge.rotation.y = dr.open * dr.t * dr.t * (3 - 2 * dr.t);
  }
  if (inside !== wasIn) { wasIn = inside; H.isIn = inside; H.refresh(); }
  // close over-the-shoulder camera inside (see game/indoor-cam.js)
  indoorCam('gilmore', inside, dt);
  mailTick(dt);
}

/* ---------------- unread mail: flag up, a red envelope peeking out, a bobbing "You've got mail" tag ----------------
   Shown until you've checked the mailbox once (remembered in the browser). The tag is one sprite with a
   tiny canvas texture, and the whole thing only animates while you're close enough to see it. */
const MAILKEY = 'sh-mail-read';
let mailRead = (() => { try { return localStorage.getItem(MAILKEY) === '1'; } catch { return false; } })();
const mailTag = (() => {
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 96; const x = cv.getContext('2d');
  x.fillStyle = 'rgba(16,20,44,.82)'; x.beginPath(); x.roundRect(4, 8, 312, 72, 36); x.fill(); x.strokeStyle = '#e9b949'; x.lineWidth = 3; x.stroke();
  x.fillStyle = '#b3172b'; x.fillRect(26, 26, 46, 34); x.strokeStyle = '#fff3d6'; x.lineWidth = 3; x.beginPath(); x.moveTo(26, 26); x.lineTo(49, 46); x.lineTo(72, 26); x.stroke();
  x.fillStyle = '#e9b949'; x.beginPath(); x.arc(49, 47, 5, 0, 7); x.fill();
  x.fillStyle = '#fff6e0'; x.font = '800 30px Nunito, sans-serif'; x.textBaseline = 'middle'; x.fillText('You’ve got mail!', 88, 45);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.scale.set(2.1, .63, 1); sp.position.copy(H.mailbox.pos).add(new V(0, 2.3, 0)); sp.userData.dynamic = true; sp.renderOrder = 8; scene.add(sp); return sp; })();
let mailT = 0;
function setMailUnread(on) {
  const M = H.mailbox; mailTag.visible = on; M.letter.visible = on;
  M.letter.position.set(0, 1.15, on ? .34 : .3); M.letter.rotation.set(0, 0, 0); M.flag.rotation.x = on ? 0 : PI / 2;
}
setMailUnread(!mailRead);
function mailTick(dt) {
  if (mailRead || D.active) return;
  const M = H.mailbox, d2 = (player.pos.x - M.pos.x) ** 2 + (player.pos.z - M.pos.z) ** 2;
  if (d2 > 45 * 45) return;                                     // too far away to notice
  mailT += dt;
  mailTag.position.y = 2.3 + Math.sin(mailT * 2.4) * .1;     // bob
  const s = 1 + Math.max(0, Math.sin(mailT * 4.8)) * .06; mailTag.scale.set(2.1 * s, .63 * s, 1);
  M.letter.rotation.z = Math.sin(mailT * 3.1) * .08;            // the envelope wiggles in the slot
  M.flag.rotation.x = Math.sin(mailT * 5.2) * .12;              // and the flag waggles
  if ((mailT % 3) < dt) burst(M.pos.clone().add(new V(0, 1.45, .35)), 0xffd36b, 8, .5, .3, .05);
}

/* ---------------- outside ---------------- */
addInteraction({ id: 'lorelai', title: 'The Gilmore House', pos: L(-1, 0, 7.1), r: 1.6, prompt: 'Stop on the porch and smell the snow',
  run: async d => {
    await d.walkTo([L(-1, 0, 7.0)]);
    await d.face(L(-1, 0, 14));
    await d.shot(L(.2, FL + 1.3, 5.5), L(-3.0, 3.6, 16), 1.6);
    const s0 = G.snowIntensity; G.snowIntensity = 2.4; onEnd(d, () => { G.snowIntensity = Math.max(1, s0); });
    SFX.windChime();
    await d.say('', 'You close your eyes and breathe in. Cold air, pine needles, woodsmoke from a chimney somewhere down the lane.');
    await d.say('The Gilmore House', 'Some people swear they can smell snow before it falls. Standing on this porch tonight, you would believe them.');
    SFX.phoneRing(2);
    await d.say('The Gilmore House', 'Inside, a phone starts ringing. Then a second one. Somebody is clearly ordering from three takeout places at once.');
  } });

addInteraction({ id: 'jeep', title: "Lorelai's Jeep", pos: H.jeep.pos.clone(), r: 3.4, prompt: 'Check out the Jeep',
  run: async d => {
    const J = H.jeep, c = J.pos;
    onEnd(d, () => { J.setLights(0); J.g.position.y = 0; });
    const walk = d.walkTo([J.g.localToWorld(new V(-1.9, 0, 1.6))]);
    const a0 = Math.atan2(camera.position.x - c.x, camera.position.z - c.z);
    const orb = d.orbit(c, 6.8, 2.5, a0, a0 + PI * .6, 7, 1.1);
    await walk; await d.face(c);
    SFX.honk(); d.bubble(J.g, 'Beep beep!', 1.6, 2.6);
    await d.tween(.5, k => J.setLights(k));
    await d.say("Lorelai's Jeep", 'A tan Jeep with a snowy hard top, parked a little crooked, exactly where it always is.');
    SFX.engine(2.4);
    d.every((dt, t) => { J.g.position.y = Math.sin(t * 45) * .012 * Math.min(1, t); return t > 2.4; }, 2.5).then(() => { J.g.position.y = 0; }).catch(() => {});
    await d.say("Lorelai's Jeep", 'The engine coughs, thinks it over, and rumbles to life. It has strong opinions about cold mornings. So does its owner.');
    await orb;
    await d.tween(.6, k => J.setLights(1 - k));
  } });

addInteraction({ id: 'mailbox', title: 'The Gilmore Mailbox', pos: H.mailbox.pos.clone(), r: 2.0, prompt: 'Check the mailbox',
  run: async d => {
    const M = H.mailbox, Lt = M.letter, rest = new V(0, 1.15, .3);
    mailRead = true; try { localStorage.setItem(MAILKEY, '1'); } catch { } mailTag.visible = false; Lt.visible = false; Lt.position.copy(rest); Lt.rotation.set(0, 0, 0); M.flag.rotation.x = PI / 2;
    onEnd(d, () => setMailUnread(false));
    await d.walkTo([M.g.localToWorld(new V(0, 0, 1.3))]); await d.face(M.pos);
    await d.shot(M.g.localToWorld(new V(1.4, 1.7, 2.4)), M.g.localToWorld(new V(0, 1.15, 0)), 1.2);
    SFX.creak(); await d.tween(.4, k => { M.flag.rotation.x = PI / 2 * (1 - k); });
    // a red envelope slides out, then lifts up and turns toward you while the camera leans in
    Lt.visible = true; SFX.rustle();
    await d.tween(.55, k => { const e = k * k * (3 - 2 * k); Lt.position.set(0, 1.15 + e * .05, .3 + e * .4); });
    d.shot(M.g.localToWorld(new V(1.35, 1.55, .25)), M.g.localToWorld(new V(0, 1.36, .8)), .9);
    await d.tween(.8, k => { const e = k * k * (3 - 2 * k); Lt.position.set(0, 1.2 + e * .22, .7 + e * .15); Lt.rotation.x = e * 1.25; });
    SFX.chimeUp && SFX.chimeUp();
    await showLetter({
      cover: 'Merry Christmas',
      lines: ['Dearest Lorelai and Rory,', 'Wishing you both a very merry Christmas and a peaceful New Year.', 'Your father has already lit the fire and is pretending not to look forward to seeing you.', '*Friday night dinner is still on. Seven o’clock sharp.', 'Do try to wear something with sleeves.'],
      sign: 'With love, Mom & Dad', from: 'Emily & Richard Gilmore · Hartford',
    });
    d.bubble(player.g, 'Friday night dinner is still on!', 2.2, 2.4);
    await d.tween(.5, k => { Lt.position.y = 1.42 - k * .27; Lt.position.z = .85 - k * .55; Lt.rotation.x = 1.25 * (1 - k); });
    Lt.visible = false; SFX.creak(); await d.tween(.35, k => { M.flag.rotation.x = PI / 2 * k; });
    await d.wait(1.2);
  } });

/* ---------------- inside ---------------- */
addInteraction({ id: 'stairs', title: 'The Staircase', pos: L(-4.2, 0, 3.7), r: 1.3, prompt: 'Look up the stairs',
  run: async d => {
    H.ceil = true; H.refresh(); onEnd(d, () => { H.ceil = false; H.refresh(); });
    await d.face(L(-5.2, 0, 0));
    await d.shot(L(-3.8, FL + 1.25, 4.5), L(-5.25, FL + 3.0, -2.5), 1.3);
    SFX.creak();
    await d.say('The Staircase', 'The third step creaks, and so does the ninth. Upstairs is Lorelai’s room, currently buried under every outfit she considered for tonight.');
    await d.say('The Staircase', 'Probably best not to go up there. Some doors are better left closed until after the holidays.');
  } });

addInteraction({ id: 'movienight', title: 'The Living Room', pos: L(1.6, 0, 2.75), r: 1.9, prompt: 'Start a movie night',
  run: async d => {
    onEnd(d, () => { H.tv.set(0); H.food.visible = false; });
    await d.walkTo([L(2.15, 0, 2.75)]);
    sitDown({ pos: L(1.4, 0, 2.75), h: FL + .55, rot: H.rot + PI / 2, name: 'the couch' });
    await d.shot(L(-.35, FL + 2.0, 4.15), L(5.3, FL + .9, 2.5), 1.6);
    SFX.tick(); await d.tween(.4, k => H.tv.set(k));
    d.every((dt, t) => { if (Math.random() < .25) H.tv.set(.7 + Math.random() * .5, [0x9fc4ff, 0xffd9a0, 0xbfffd0, 0xffffff][Math.floor(t * 1.3) % 4]); return false; }, 60).catch(() => {});
    H.food.visible = true; H.food.scale.setScalar(.01); SFX.popcorn(14);
    await d.tween(.5, k => H.food.scale.setScalar(Math.max(.01, k)));
    floatIcons(L(2.95, FL + 1.1, 2.75), '🍿', '#fff', 3, { size: .28 });
    await d.say('Movie Night', 'House rules: the movie is optional, the commentary is mandatory, and nobody has ever eaten a vegetable on this couch.');
    await d.say('Movie Night', 'Chinese food, a pizza, and a bowl of popcorn for balance. Somebody hits pause to argue about the plot before the opening credits are over.');
  } });

addInteraction({ id: 'gcoffee', title: 'The Kitchen', pos: L(4.55, 0, -3.1), r: 1.5, prompt: 'Brew a pot of coffee',
  run: async d => {
    const C = H.coffee, M = C.g, K = C.carafe, mug = C.mug, W = (x, y, z) => M.localToWorld(new V(x, y, z));
    const ease = k => k * k * (3 - 2 * k), back = k => 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
    onEnd(d, () => { if (mug.parent !== M) M.attach(mug); C.reset(); player.pose = null; });
    // aim the single stream mesh from a to b (both in the machine's local space)
    const up = new V(0, -1, 0), dir = new V();
    const aim = (a, b, wob) => { const s = C.stream; s.visible = true; s.position.copy(a); dir.subVectors(b, a); const len = dir.length(); s.quaternion.setFromUnitVectors(up, dir.normalize()); s.scale.set(wob, len, wob); };
    await d.walkTo([L(4.5, 0, -3.05)]); await d.face(L(5.45, 0, -3.05));
    d.place(L(5.2, FL + 1.85, -1.55), W(0, .3, 0));                // cut to the side (a slide from behind would pass through you)
    await d.shot(L(4.9, FL + 1.7, -1.95), W(0, .3, 0), 1.0);
    // 1. power on, then a slow push in while it brews: drip stream, rising coffee, a curl of steam
    C.power(true); SFX.tick(); await d.wait(.35);
    d.shot(W(.42, .45, .52), W(0, .22, .02), 3.4);
    SFX.pour();
    const drip0 = new V(0, .44, .04), drip1 = new V(0, .27, .04);
    await d.every((dt, t) => { const k = Math.min(1, t / 3.2); C.fill.scale.y = Math.max(.01, .9 * ease(k)); aim(drip0, drip1.clone().setY(.07 + .19 * ease(k) + .02), .7 + .35 * Math.sin(t * 38)); return t > 3.2; }, 3.6);
    C.stream.visible = false; smoke(W(0, .62, 0), 6, 0xffffff, { gap: .25, grow: .5, rise: .35, op: .3, life: 2 });
    // 2. the mug slides over to the warming plate
    const mugTo = new V(-.2, 0, .2); SFX.clink && SFX.clink();
    d.shot(W(-.05, .42, .7), W(-.12, .14, .1), 1.6);
    await d.tween(.6, k => { mug.position.lerpVectors(C.mugHome, mugTo, back(k)); });
    // 3. lift the carafe, tilt, pour; the cup fills while the pot empties a little
    const k0 = K.position.clone(), k1 = new V(-.02, .2, .17);
    await d.tween(.45, k => K.position.lerpVectors(k0, k1, ease(k)));
    await d.tween(.35, k => { K.rotation.z = .95 * ease(k); });
    SFX.pour(); const spout = new V(), cupTop = new V(mugTo.x, .1, mugTo.z);
    await d.every((dt, t) => { const k = Math.min(1, t / 1.4);
      spout.set(-.095, .2, 0).applyEuler(K.rotation).add(K.position); aim(spout, cupTop, .9 + .25 * Math.sin(t * 30));
      C.mfill.position.y = .01 + .085 * ease(k); C.fill.scale.y = .9 - .35 * k; return t > 1.4; }, 1.6);
    C.stream.visible = false;
    await d.tween(.3, k => { K.rotation.z = .95 * (1 - ease(k)); });
    await d.tween(.4, k => K.position.lerpVectors(k1, k0, ease(k)));
    smoke(W(mugTo.x, .2, mugTo.z), 4, 0xffffff, { gap: .3, rise: .3, op: .3, life: 1.6 });
    // 4. pick it up and take that first, too-hot sip
    await d.shot(L(5.2, FL + 1.55, -2.25), L(4.5, FL + 1.35, -3.05), .9);
    const home = mug.position.clone(); scene.attach(mug); const from = mug.position.clone(), q0 = mug.quaternion.clone();
    const fwd = new V(Math.sin(player.g.rotation.y), 0, Math.cos(player.g.rotation.y)), right = new V(fwd.z, 0, -fwd.x);
    const mouth = player.g.localToWorld(new V(0, 1.6, .26));
    let armK = 0; player.pose = () => player.arms.forEach((a, i) => { if (i === 0) return; a.rotation.x = -.35 - 1.4 * armK; a.rotation.z = .18 - .43 * armK; });
    await d.tween(.6, k => { const e = ease(k); armK = e; mug.position.lerpVectors(from, mouth, e); mug.quaternion.copy(q0); mug.rotateOnWorldAxis(right, -1.0 * e); });
    SFX.sip(); smoke(mouth.clone().add(new V(0, .2, 0)), 3, 0xffffff, { gap: .3, rise: .3, op: .25, life: 1.2 }); floatIcons(mouth.clone().add(new V(0, .35, 0)), '☕', '#fff', 1, { size: .3 });
    C.mfill.position.y -= .02; await d.wait(.7);
    d.bubble(player.g, 'Ahh. Perfect.', 2.1, 1.8);
    await d.tween(.5, k => { const e = ease(k); armK = 1 - e; mug.position.lerpVectors(mouth, from, e); mug.quaternion.copy(q0); mug.rotateOnWorldAxis(right, -1.0 * (1 - e)); });
    M.attach(mug); mug.position.copy(home); mug.quaternion.identity(); player.pose = null;
    C.power(false); await d.wait(.6);
  } });

addInteraction({ id: 'fridge', title: 'The Kitchen', pos: L(1.15, 0, -3.3), r: 1.4, prompt: 'Open the fridge',
  run: async d => {
    onEnd(d, () => H.fridge.open(0));
    await d.walkTo([L(.85, 0, -2.9)]); await d.face(L(1.15, 0, -4.3));
    d.place(L(3.35, FL + 1.85, -2.2), L(1.1, FL + 1.05, -4.1));
    await d.shot(L(2.95, FL + 1.75, -2.5), L(1.1, FL + 1.05, -4.1), 1.2);
    SFX.creak(); await d.tween(.5, k => H.fridge.open(k));
    await d.say('The Fridge', 'One lemon. Three mismatched condiments. A takeout menu, filed in here on purpose so nobody can lose it.');
    await d.say('The Fridge', 'The freezer is where the real food lives: ice cream, more ice cream, and a bag of peas that only gets used as an ice pack.');
    await d.tween(.45, k => H.fridge.open(1 - k)); SFX.clink();
  } });

const treeIt = addInteraction({ id: 'htree', title: 'The Christmas Tree', pos: L(4.95, 0, 4.3), r: 2.0, prompt: 'Plug in the tree lights',
  run: async d => {
    await d.face(L(4.95, 0, 4.3));
    await d.shot(L(2.0, FL + 1.7, 2.3), L(4.95, FL + 1.35, 4.3), 1.4);
    if (!H.tree.lit) {
      SFX.tick(); await d.wait(.4); SFX.chimeUp();
      await d.tween(2.2, k => H.tree.light(k)); H.tree.lit = true; treeIt.prompt = 'Admire the tree';
      burst(L(4.95, FL + 2.75, 4.3), 0xffd36b, 40, 2);
      await d.say('The Christmas Tree', 'The lights come on in a slow, happy wave. The tree leans a little to the left and has far too many ornaments, and every one of them comes with a story.');
    } else {
      await d.shot(L(3.6, FL + 2.2, 3.1), L(4.95, FL + 2.4, 4.3), 1.2);
      await d.say('The Christmas Tree', 'Paper snowflakes, a glitter star, and a lopsided macaroni ornament from second grade that gets the best branch every single year.');
    }
  } });

addInteraction({ id: 'rory', title: "Rory's Room", pos: L(-3.6, 0, -3.25), r: 1.6, prompt: "Look at Rory's bookshelf",
  run: async d => {
    await d.face(L(-4.4, 0, -3.25));
    await d.shot(L(-1.6, FL + 1.75, -1.9), L(-4.37, FL + 1.2, -3.3), 1.3);
    SFX.rustle();
    await d.say("Rory's Room", 'Books on the shelves, books on the desk, books stacked under the bed, all in a system that makes perfect sense to exactly one person.');
    await d.say("Rory's Room", 'A reading list is pinned to the corkboard. Most of it is already crossed off, and it is only December.');
  } });

/* ---------------- Rory's desk: sit down and the note on the corkboard catches your eye ---------------- */
const roryChair = SEATS.find(st => st.name === "Rory's desk chair");
if (roryChair) roryChair.onSit = async d => {
  noteInteraction({ id: 'rorydesk' });
  const N = H.roryNote, spot = { pos: L(.25, FL + 1.25, -3.35), color: 0xffd9a0, int: 0 };
  lightSpots.push(spot);
  onEnd(d, () => { N.draw(); N.mesh.rotation.z = 0; player.pose = null; const i = lightSpots.indexOf(spot); if (i >= 0) lightSpots.splice(i, 1); });
  N.draw(0);                                               // the writing starts as a faint blur
  await d.wait(.45);
  await d.shot(L(-1.5, FL + 1.55, -2.9), L(.3, FL + 1.35, -3.85), 1.2);
  // the desk lamp clicks on
  SFX.tick(); await d.tween(.4, k => { spot.int = 1.8 * k; });
  // she sits back and looks up at the board while the camera drifts in over her shoulder
  let lean = 0; player.pose = () => { player.body.rotation.x = -.12 * lean; };
  d.tween(.8, k => { lean = k * k * (3 - 2 * k); });
  await d.shot(L(-.25, FL + 1.85, -3.67), N.at, 2.3);
  // reading it, one word at a time (a soft gold underline follows along)
  for (let i = 1; i <= N.words; i++) { N.draw(i, 1); await d.wait(i === N.words ? .5 : .3); }
  N.draw(); SFX.sparkle(); burst(N.at, 0xffd36b, 14, .5, .4, .03);
  await d.tween(.9, k => { N.mesh.rotation.z = Math.sin(k * PI * 3) * .06 * (1 - k); });
  await d.wait(1.1);
  // pull back to see her face
  await d.shot(L(-.05, FL + 1.5, -2.9), L(-.45, FL + 1.25, -3.85), 1.2);
  d.bubble(player.g, 'Ha. Fair point.', 1.9, 2.2);
  await d.tween(.6, k => { lean = 1 - k; });
  await d.wait(1.8);
};
