// Everything you can do at Lorelai's house, plus houseTick(): doors that open as you walk up,
// and the dollhouse camera (roof + upstairs hide, camera tilts down) while you're inside.
// The zone name, snow fade and entry toast come from the INDOORS entry in building.js.
import { V, PI, clamp } from '../../core/utils.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, onEnd } from '../../interactions/helpers.js';
import { LORELAI as H } from './building.js';
import { G } from '../../core/state.js';
import { player } from '../../characters/player.js';
import { sitDown } from '../../game/logic.js';
import { cam } from '../../game/input.js';
import { D } from '../../interactions/director.js';
import { camera } from '../../core/engine.js';
import { burst, floatIcons, smoke } from '../../fx/effects.js';

const FL = H.FL, L = H.L;

/* ---------------- per-frame: doors + inside camera ---------------- */
let wasIn = false, camEase = 0, saved = null, easeFrom = 0;
export function houseTick(dt) {
  const inside = G.state === 'play' && H.inside(player.pos);
  for (const dr of H.doors) {
    const near = G.state === 'play' && Math.hypot(player.pos.x - dr.at.x, player.pos.z - dr.at.z) < dr.r;
    const prev = dr.t; dr.t = clamp(dr.t + (near ? 1 : -1) * dt * 2.4, 0, 1);
    if (prev === 0 && dr.t > 0) SFX.creak();
    dr.hinge.rotation.y = dr.open * dr.t * dr.t * (3 - 2 * dr.t);
  }
  if (inside !== wasIn) {
    wasIn = inside; H.isIn = inside; H.refresh();
    if (inside) { saved = { pitch: cam.pitch, dist: cam.dist }; camEase = 1; easeFrom = G.clock; }
    else if (saved) { camEase = -1; easeFrom = G.clock; }
  }
  // ease the camera to a high, tilted-down view inside (and back out); a mouse drag cancels the ease
  if (camEase && !D.active) {
    if (cam.lastDrag > easeFrom) camEase = 0;
    else { const tp = camEase > 0 ? 1.05 : saved.pitch, td = camEase > 0 ? 7.2 : saved.dist, k = 1 - Math.exp(-3 * dt);
      cam.pitch += (tp - cam.pitch) * k; cam.dist += (td - cam.dist) * k;
      if (Math.abs(tp - cam.pitch) < .01 && Math.abs(td - cam.dist) < .05) camEase = 0; }
  }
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
    const M = H.mailbox;
    await d.walkTo([M.g.localToWorld(new V(0, 0, 1.3))]); await d.face(M.pos);
    await d.shot(M.g.localToWorld(new V(1.4, 1.7, 2.4)), M.g.localToWorld(new V(0, 1.15, 0)), 1.2);
    SFX.creak(); await d.tween(.4, k => { M.flag.rotation.x = PI / 2 * (1 - k); });
    M.letter.visible = true; SFX.rustle(); await d.tween(.5, k => { M.letter.position.z = .3 + k * .35; M.letter.position.y = 1.15 + k * .08; });
    await d.say('The Mailbox', 'A Christmas card from the grandparents in Hartford, with a note underneath in perfect handwriting: Friday night dinner is still on. Formal attire.');
    await d.say('The Mailbox', 'Also a flyer for the town holiday pageant, and a newsletter with very strong opinions about sidewalk salt.');
    M.letter.visible = false; M.letter.position.set(0, 1.15, .3);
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

addInteraction({ id: 'gcoffee', title: 'The Kitchen', pos: L(-.7, 0, -3.1), r: 1.5, prompt: 'Brew a pot of coffee',
  run: async d => {
    const C = H.coffee;
    await d.walkTo([L(-.75, 0, -3.05)]); await d.face(L(.2, 0, -3.05));
    await d.shot(L(-1.5, FL + 1.85, -1.6), L(.15, FL + 1.1, -3.1), 1.3);
    C.power(true); SFX.tick(); await d.wait(.5);
    SFX.pour(); await d.tween(2.2, k => { C.fill.scale.y = Math.max(.01, k); });
    smoke(C.steam, 8, 0xffffff, { gap: .3, grow: .5, rise: .35, op: .3, life: 2 });
    C.mug.visible = true; C.mug.scale.setScalar(.01); await d.tween(.35, k => C.mug.scale.setScalar(Math.max(.01, k)));
    floatIcons(C.steam, '☕', '#fff', 1, { size: .3 });
    await d.say('The Kitchen', 'The coffee maker gurgles like it knows it is the most important appliance in this house. It is.');
    await d.say('The Kitchen', 'One cup to wake up, one for the walk to the living room, and one that technically counts as a refill.');
    C.power(false);
  } });

addInteraction({ id: 'fridge', title: 'The Kitchen', pos: L(-4.1, 0, -3.3), r: 1.4, prompt: 'Open the fridge',
  run: async d => {
    onEnd(d, () => H.fridge.open(0));
    await d.walkTo([L(-4.0, 0, -2.85)]); await d.face(L(-4.1, 0, -4.3));
    await d.shot(L(-2.7, FL + 1.75, -2.2), L(-4.1, FL + 1.0, -4.0), 1.2);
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

addInteraction({ id: 'rory', title: "Rory's Room", pos: L(-4.6, 0, -6.9), r: 1.6, prompt: "Look at Rory's bookshelf",
  run: async d => {
    await d.face(L(-5.4, 0, -6.9));
    await d.shot(L(-2.3, FL + 1.75, -5.7), L(-5.4, FL + 1.2, -7.0), 1.3);
    SFX.rustle();
    await d.say("Rory's Room", 'Books on the shelves, books on the desk, books stacked under the bed, all in a system that makes perfect sense to exactly one person.');
    await d.say("Rory's Room", 'A reading list is pinned to the corkboard. Most of it is already crossed off, and it is only December.');
  } });
