import { V } from '../../core/utils.js';
import { SHOPS } from '../../world/kit.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, visit, doorGlow, onEnd } from '../../interactions/helpers.js';
import { LUKES } from './building.js';
import { G, SEATS } from '../../core/state.js';
import { player } from '../../characters/player.js';
import { COOK } from '../../characters/npcs.js';
import { sitDown } from '../../game/logic.js';
import { smoke, floatIcons, burst } from '../../fx/effects.js';
import { scene } from '../../core/engine.js';
import { box, mesh, std } from '../../core/materials.js';
import * as THREE from 'three';

const L = LUKES, K = LUKES.K;
const P = (x, y, z) => L.group.localToWorld(new V(x, y, z));
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
async function swing(d, open) {
  SFX.creak(); if (open) { SFX.doorBell(); L.DOOR.col.off = true; }
  await d.tween(.85, k => { L.DOOR.hinge.rotation.y = -1.45 * (open ? ease(k) : 1 - ease(k)); });
  if (!open) L.DOOR.col.off = false;
}
const DZ = L.d / 2 - 1.05; // door line
addInteraction({ id: 'lukes', title: "Luke's", pos: L.doorWorld, r: 1.9, prompt: "Open the door to Luke's",
  run: async d => {
    const walk = d.walkTo([P(0, 0, L.d / 2 + 1.1)]);
    await d.shot(P(-2.6, 2.6, L.d / 2 + 6.5), P(0, 2.2, L.d / 2), 1.4); await walk; await d.face(P(0, 0, 0));
    await swing(d, true); doorGlow(d, L, 9);
    const inWalk = d.walkTo([P(0, 0, DZ - .2), P(0, 0, DZ - 2.4)], 2.6);
    await d.wait(.7);
    await d.shot(P(.8, 2.6, -.6), P(0, 1.3, DZ - 1.0), 1.2); await inWalk;
    await swing(d, false);
    await d.say("Luke's", 'Warm, loud with the coffee machine, and smelling of bacon and pine. Take a stool at the counter to order, or grab a table.');
  } });
addInteraction({ id: 'lukes-out', title: "Luke's", pos: P(0, 0, DZ - 1.3), r: 1.4, prompt: "Leave Luke's",
  run: async d => {
    await d.walkTo([P(0, 0, DZ - 1.2)]); await d.face(P(0, 0, L.d));
    await d.shot(P(-.8, 2.6, -.6), P(0, 1.4, DZ), 1.0);
    await swing(d, true);
    const out = d.walkTo([P(0, 0, DZ + .4), P(0, 0, L.d / 2 + 1.8)], 2.6);
    await d.wait(.7); await d.shot(P(2.4, 2.4, L.d / 2 + 6), P(0, 1.4, L.d / 2), 1.0); await out;
    await swing(d, false);
  } });
addInteraction({ id: 'lukes-sign', title: "Luke's", pos: L.signWorld, r: 1.8, prompt: 'Look up at the sign',
  run: async d => {
    const sp = new V(); G.SIGN_SWING.getWorldPosition(sp);
    await d.face(sp);
    await d.shot(sp.clone().add(P(-2.0, 0, .9).sub(L.group.position)).add(new V(0, -.5, 0)), sp, 1.3);
    d.every((dt, t) => { G.SIGN_SWING.rotation.x = Math.sin(t * 3) * .18 * Math.max(0, 1 - t / 3); return t > 3; }, 3.1).catch(() => {});
    SFX.creak();
    await d.say("Luke's", 'The sign creaks in the wind. Above the windows the old WILLIAMS HARDWARE board is still up; nobody ever took it down.');
  } });

import { makeMug, makePie, makeSantaBurger } from './food.js';

let served = null; // what's currently on the counter in front of you
function serve(d, obj, lx) {
  if (served) L.group.remove(served);
  served = obj; obj.position.set(lx, 1.08, K.cz + .22); obj.scale.setScalar(.01); L.group.add(obj);
  return d.tween(.4, k => obj.scale.setScalar(Math.max(.01, k)));
}
/* ---------------- eating + drinking at the counter ---------------- */
// Lifts the mug (or the food off its plate) to your mouth, sips or bites, and puts it back down.
async function consume(d, obj, kind, lx) {
  const drink = kind === 'coffee' || kind === 'cane';
  // from across the counter, a little to the side, so you can see your face and the mug
  const side = () => d.shot(P(lx + 1.0, 1.8, 2 * K.cz - K.stoolZ - .2), P(lx + .05, 1.5, K.stoolZ), .9);
  await side();
  // the food sits on a plate (child 0): gather the rest into one group so it can be lifted
  let item = obj;
  if (!drink) { item = new THREE.Group(); obj.add(item); for (const c of obj.children.slice(1, -1)) item.add(c); }
  const surf = drink ? obj.children[1] : null, cream = kind === 'cane' ? obj.children[3] : null;
  const N = drink ? 4 : 4; let left = N;
  const f = () => new V(Math.sin(player.g.rotation.y), 0, Math.cos(player.g.rotation.y));
  const lift = async (fn, hold) => {
    const home = item.position.clone(), q0 = item.quaternion.clone(), par = item.parent, wp0 = item.getWorldPosition(new V());
    scene.attach(item); const from = item.position.clone(), qFrom = item.quaternion.clone();
    const mouth = player.g.localToWorld(new V(0, 1.6, .26)), right = new V(f().z, 0, -f().x);
    let armK = 0; player.pose = () => player.arms.forEach((a, i) => { if (drink && i === 0) return; a.rotation.x = -.35 - 1.4 * armK; a.rotation.z = (i ? -1 : 1) * .25 * armK; });
    await d.tween(.5, k => { const e = k * k * (3 - 2 * k); armK = e; item.position.lerpVectors(from, mouth, e); item.quaternion.copy(qFrom); if (drink) item.rotateOnWorldAxis(right, -1.05 * e); });
    await fn(); await d.wait(hold);
    await d.tween(.45, k => { const e = k * k * (3 - 2 * k); armK = 1 - e; item.position.lerpVectors(mouth, wp0, e); item.quaternion.copy(qFrom); if (drink) item.rotateOnWorldAxis(right, -1.05 * (1 - e)); });
    par.attach(item); item.position.copy(home); item.quaternion.copy(q0); player.pose = null;
  };
  const sip = () => lift(async () => { SFX.sip(); smoke(item.getWorldPosition(new V()).add(new V(0, .25, 0)), 2, 0xffffff, { gap: .3, rise: .3, op: .25, life: 1.2 });
    if (cream) cream.scale.multiplyScalar(.55); if (surf) surf.position.y -= .028; }, .55);
  const bite = () => lift(async () => { SFX.munch(3); burst(item.getWorldPosition(new V()), kind === 'pie' ? 0x9e1426 : 0xd9a25a, 8, .6, 1.2, .025);
    item.scale.multiplyScalar(.74); }, .7);
  try {
    for (;;) {
      const opts = drink ? ['Take a sip', 'Drink the whole thing', 'Leave it for now'] : ['Take a bite', 'Eat the whole thing', 'Save it for later'];
      const prompt = left === N ? (drink ? 'It is far too hot. You are going to drink it anyway.' : 'Where do you even start?') : left === 1 ? (drink ? 'Last sip.' : 'One bite left.') : (drink ? 'Another sip?' : 'Another bite?');
      const c = await d.choose(opts, { prompt });
      if (c === 2) { d.bubble(COOK.g, drink ? "I'll keep it warm." : "I'll wrap it.", 2, 2.3); await d.wait(1.2); return; }
      d.hideCaption();
      const times = c === 1 ? left : 1;
      for (let i = 0; i < times; i++) { await (drink ? sip() : bite()); left--; }
      if (left <= 0) break;
    }
    if (drink) {
      if (surf) surf.visible = false;
      d.bubble(COOK.g, 'Refill?', 1.6, 2.3); await d.wait(.9); SFX.pour();
      if (surf) { surf.visible = true; surf.position.y += .028 * N; }
      await d.say("Luke's · the counter", 'You set the empty mug down and it is already full again. Nobody asked. Nobody ever has to.');
    } else {
      item.visible = false; SFX.clink();
      d.bubble(COOK.g, 'Clean plate. Good.', 2, 2.3);
      await d.say("Luke's · the counter", kind === 'pie' ? 'Every crumb. You chase the last of the cherry filling around the plate with your fork, with no shame at all.' : 'Gone, beard and all. The Santa Burger has been defeated. You feel a little bad about the olive eyes.');
    }
  } finally { player.pose = null; }
}

addInteraction({ id: 'coffee', title: "Luke's", pos: L.counter, r: 2.0, prompt: 'Order at the counter',
  run: async d => {
    const stools = SEATS.filter(s => s.name === 'a counter stool');
    const st = stools.reduce((a, b) => (a.pos.distanceTo(player.pos) < b.pos.distanceTo(player.pos) ? a : b));
    const lx = L.group.worldToLocal(st.pos.clone()).x;
    if (player.sitting !== st) { await d.walkTo([P(lx, 0, K.stoolZ + .85)]); sitDown(st); }
    await d.shot(P(lx + 1.6, 2.1, K.cz - 1.4), P(lx, 1.3, K.stoolZ), 1.4);
    COOK.tx = lx; COOK.t = 99; COOK.face = 0;
    await d.wait(1.2);
    d.bubble(COOK.g, "What'll it be?", 2.2, 2.3);
    const top = P(lx, 1.32, K.cz + .22);
    let pick = -1;
    for (let tries = 0; pick < 0; tries++) {
      const r = await d.choose(['Coffee! Coffee! Coffee!', 'Candy cane coffee', 'Santa Burger', 'Slice of cherry pie', 'Just looking'], { who: 'The Night Cook', text: true,
        prompt: tries ? 'Anything from the actual menu?' : "What'll it be? Pick from the menu, or just tell me.", placeholder: 'e.g. a santa burger please' });
      if (typeof r === 'number') pick = r;
      else { const t = r.text.toLowerCase();
        pick = /pie|cherry|dessert|sweet|slice/.test(t) ? 3 : /santa|burger|food|hungry|eat/.test(t) ? 2 : /candy|cane|peppermint|special|festive/.test(t) ? 1 : /coffee|cup|java|caffeine|black|refill/.test(t) ? 0 : /nothing|look|browse|no thanks|later/.test(t) ? 4 : -1;
        if (pick < 0) { d.bubble(COOK.g, tries ? "It's a diner. Coffee, burgers, pie." : "We don't do that here.", 2.4, 2.3); SFX.tick(); await d.wait(1.2); if (tries >= 2) pick = 4; } }
    }
    if (pick === 0) {
      SFX.pour(); await serve(d, makeMug(false), lx);
      smoke(top, 10, 0xffffff, { gap: .35, grow: .5, rise: .35, op: .35, life: 2 });
      d.bubble(COOK.g, "Black. Don't ask for decaf.", 2.6, 2.3);
      await d.say("Luke's · the counter", 'It arrives scalding, in a mug roughly the size of a flowerpot. Refills are free. Small talk is not.');
      await consume(d, served, 'coffee', lx);
    } else if (pick === 1) {
      SFX.pour(); await d.wait(.6); SFX.sparkle(); await serve(d, makeMug(true), lx);
      smoke(top, 8, 0xffffff, { gap: .4, grow: .45, rise: .35, op: .3, life: 2 });
      floatIcons(top.clone().add(new V(0, .2, 0)), '✦', '#ff9aa8', 5, { size: .18, spread: .3 });
      d.bubble(COOK.g, "Seasonal. Don't make it a thing.", 2.6, 2.3);
      await d.say("Luke's · the counter", 'Candy cane coffee: peppermint, a cloud of whipped cream and a whole candy cane hooked over the rim. It tastes exactly like December.');
      await consume(d, served, 'cane', lx);
    } else if (pick === 2) {
      SFX.sizzle(2.4); d.bubble(COOK.g, 'One Santa Burger, coming up.', 2.4, 2.3);
      smoke(P(K.machine.x, 1.9, K.machine.z), 10, 0xf0e8e0, { gap: .25, grow: .9, rise: .6 });
      await d.wait(2.4);
      { const b = makeSantaBurger(); b.rotation.y = Math.PI; await serve(d, b, lx); } SFX.clink();   // face toward the camera
      await d.shot(P(lx + .5, 1.75, K.cz - .9), P(lx, 1.15, K.cz + .22), 1.2);
      floatIcons(top, '♥', '#ff8fb1', 4, { size: .18, spread: .3 });
      await d.say("Luke's · the counter", 'The Santa Burger: a cream cheese beard, a ketchup hat and two little olive eyes. It should not work. It absolutely works.');
      await d.say('', 'It is a holiday tradition in Stars Hollow, and nobody is quite sure who started it.');
      await consume(d, served, 'burger', lx);
    } else if (pick === 3) {
      d.bubble(COOK.g, 'Last slice. Lucky you.', 2.2, 2.3); await d.wait(1.0);
      await serve(d, makePie(), lx); SFX.clink();
      await d.shot(P(lx + .5, 1.75, K.cz - .9), P(lx, 1.15, K.cz + .22), 1.2);
      await d.say("Luke's · the counter", 'Cherry pie, still a little warm, with a fork stuck in it and whipped cream that was definitely not measured.');
      await consume(d, served, 'pie', lx);
    } else {
      d.bubble(COOK.g, 'Take your time. Pie is on the counter.', 2.6, 2.3);
      await d.wait(1.6);
    }
    COOK.t = 2;
  } });

addInteraction({ id: 'stockings', title: "Luke's", pos: L.stockings, r: 1.7, prompt: 'Look at the stockings on the banister',
  run: async d => {
    await d.shot(P(L.STAIRS.foot.x - 1.6, 2.1, L.STAIRS.foot.z + 2.2), L.banister, 1.4);
    SFX.windChime();
    await d.say("Luke's · the stairs", 'Stockings hung on the banister instead of a chimney, the Stars Hollow way. Up these stairs is the apartment; down here, the garland is doing its best.');
  } });

addInteraction({ id: 'register', title: "Luke's", pos: L.register, r: 1.5, prompt: 'Read the sign by the register',
  run: async d => {
    await d.shot(P(K.noPhone.x + .5, 2.1, K.cz - .6), P(K.noPhone.x, K.noPhone.y - .1, K.noPhone.z), 1.2);
    SFX.tick();
    await d.say('House rules', 'A small, very official sign: a phone with a red line through it. Underneath, in marker: “this means you.”');
    await d.say('House rules', 'A second note says the pie is not a meal. Nobody has ever obeyed the second note.');
  } });
