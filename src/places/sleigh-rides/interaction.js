// The sleigh ride: at any stop, call the sleigh, pick where to go, and ride there while you sit
// in the back. It starts on a wide chase shot from behind, then swings round to the side for the
// cinematic part. The ride lasts as long as the distance (short hops ~5 s, out to the inn ~15 s).
import { V, PI, clamp } from '../../core/utils.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, onEnd } from '../../interactions/helpers.js';
import { G } from '../../core/state.js';
import { player } from '../../characters/player.js';
import { cam } from '../../game/input.js';
import { D } from '../../interactions/director.js';
import { camera } from '../../core/engine.js';
import { RIDE, STOPS, route } from './building.js';
import { tick } from '../../ui/checklist.js';

const smooth = t => t * t * (3 - 2 * t);
const ARRIVE = {
  start: ['Main Street', 'Back at the start of Main Street, by the welcome sign and its snowman family.'],
  gilmore: ['The Gilmore House', 'Pulled up at the end of the drive. The porch light is on, the Jeep is parked crooked, and the pond glitters just across the snow.'],
  lukes: ["Luke's", 'Dropped off right outside the diner. Through the window: coffee, pie, and the comforting clatter of a grill that never quite stops.'],
  gazebo: ['The Gazebo', 'Dropped off at the edge of the green. The gazebo glows in the middle of the square like the town’s own snow globe.'],
  books: ['The Bookshop', 'Right at the bookshop door. The windows are fogged up, and it smells like old paper from here.'],
  inn: ['The Dragonfly Inn', 'Snow on the roof, garland on every rail, and a porch that is clearly lying when it says “just stay for one cup.”'],
};
const ON_THE_WAY = [
  'Bells, runners hissing on snow, and the whole town sliding past the edge of your scarf.',
  'The driver clicks his tongue and the horse picks up a trot, very pleased with itself.',
  'Cold nose, cold hands, warm blanket. You would not trade this for anything.',
  'Every window you pass has a candle in it, like the town is lighting the way.',
];

const ITS = {};
for (const S of STOPS) ITS[S.id] = addInteraction({ id: 'sleigh-' + S.id, title: 'Sleigh Rides', pos: S.stand.clone(), r: 1.8, prompt: 'Take a sleigh ride',
  run: d => ride(d, S) });
// Where the sleigh is parked, its prompt covers the whole sleigh (either side, front or back);
// at the other stops it's just the sign.
function syncStops() {
  for (const S of STOPS) { const it = ITS[S.id]; if (!it) continue;
    if (RIDE.at === S) { it.pos.copy(RIDE.g.localToWorld(new V(0, 0, -.7))); it.r = 3.6; } else { it.pos.copy(S.stand); it.r = 1.8; } }
}
syncStops();

async function ride(d, here) {
  // 1. the sleigh comes to you if it's parked somewhere else
  if (RIDE.at !== here) {
    await d.fade(1, .35);
    RIDE.place(here.pos, here.rot); RIDE.at = here; syncStops();
    const v = stopView(here); d.place(v.pos, v.look);
    await d.fade(0, .5); SFX.jingle(1.2, .8); SFX.hoof(1);
    await d.say('Sleigh Rides', 'The sleigh jingles up to the stop. The driver tips his hat like this is the most important appointment of his night.', 1.0);
  } else {
    await d.face(RIDE.g.position);
    const v = stopView(here); await d.shot(v.pos, v.look, 1.0);
  }
  const dests = STOPS.filter(s => s !== here);
  const c = await d.choose(dests.map(s => s.name).concat('Never mind'), { prompt: 'Where to?', who: 'The Driver' });
  if (c === dests.length) return;
  const to = dests[c];

  // 2. climb in
  const sides = [1.6, -1.6].map(x => RIDE.g.localToWorld(new V(x, 0, -2.4))).sort((a, b) => a.distanceTo(player.pos) - b.distanceTo(player.pos));
  await d.walkTo([sides[0]]); await d.face(RIDE.seat());
  SFX.jingle(.5, .6);
  await d.fade(1, .35);
  const path = route(here, to), L = path.total;
  // the ride takes as long as the distance: ease up to a steady trot, ease down at the end
  const ACC = 1.8, CRUISE = 8.5, T = Math.max(5, L / CRUISE + ACC), VEL = L / (T - ACC);
  const sAt = t => t < ACC ? VEL * t * t / (2 * ACC) : t < T - ACC ? VEL * (t - ACC / 2) : L - VEL * (T - t) ** 2 / (2 * ACC);
  const seat = { pos: RIDE.seat(), h: 1.26, rot: RIDE.g.rotation.y, name: 'the sleigh' };
  player.sitting = seat;
  onEnd(d, () => { if (player.sitting === seat) player.sitting = null; });
  const pose = s => {
    const p = path.at(s), q = path.at(s + 1.2); let rot = Math.atan2(q.x - p.x, q.z - p.z);
    if (s >= L - .05) { const a = path.at(L - 1.2); rot = Math.atan2(p.x - a.x, p.z - a.z); }
    RIDE.place(p, rot); seat.pos.copy(RIDE.seat()); seat.rot = rot;
    player.pos.set(seat.pos.x, seat.h - .6, seat.pos.z); player.g.position.copy(player.pos); player.g.rotation.y = rot;
    return rot;
  };
  // camera: first a wide chase shot from behind so you see the whole sleigh pull away,
  // then it drifts round to the side for the cinematic part, and settles in front as you arrive
  const CHASE = Math.min(3.2, T * .4);
  const camAt = (t, rot) => {
    const P = RIDE.g.position, F = new V(Math.sin(rot), 0, Math.cos(rot)), Rt = new V(F.z, 0, -F.x);
    if (Rt.dot(P) > 0 && P.length() < 30) Rt.negate();                 // stay on the green side, away from the shopfronts
    const chase = P.clone().addScaledVector(F, -10.5).addScaledVector(Rt, 1.2).add(new V(0, 4.6, 0)), chaseLook = P.clone().addScaledVector(F, 2.5).add(new V(0, 1.0, 0));
    const u = clamp((t - CHASE) / Math.max(.5, T - CHASE - .4), 0, 1), phi = -1.35 + 1.95 * smooth(u);
    const cine = P.clone().addScaledVector(Rt, Math.cos(phi) * 6.2).addScaledVector(F, -1.2 + Math.sin(phi) * 6.2).add(new V(0, 2.5 - .6 * Math.sin(phi), 0)), cineLook = P.clone().addScaledVector(F, -.6).add(new V(0, 1.4, 0));
    const b = smooth(clamp((t - CHASE + .6) / 1.8, 0, 1));
    return { camPos: chase.lerp(cine, b), look: chaseLook.lerp(cineLook, b) };
  };
  let rot = pose(0); { const c0 = camAt(0, rot); d.place(c0.camPos, c0.look); camera.position.copy(c0.camPos); }
  await d.wait(.15); d.fade(0, .5);

  // 3. ride
  const lines = ON_THE_WAY.slice().sort(() => Math.random() - .5);
  d.say('', lines[0], 2.5).catch(() => {});
  let bellT = 0, said = 1, camNow = camera.position.clone(), lookNow = D.lookNow.clone();
  await d.every((dt, t) => {
    rot = pose(sAt(Math.min(t, T)));
    const sp = clamp(Math.min(t, T - t) / ACC, 0, 1);
    RIDE.legs.forEach((l, i) => l.rotation.x = Math.sin(t * 10 + (i === 0 || i === 3 ? 0 : PI)) * .55 * sp);
    RIDE.horse.position.y = Math.abs(Math.sin(t * 10)) * .06 * sp;
    bellT -= dt; if (bellT < 0) { bellT = .9; SFX.jingle(.9, .4 + sp * .6); SFX.hoof(.9); }
    if (said < 3 && t > T * said / 3 && T > 9) { d.say('', lines[said], 2.2).catch(() => {}); said++; }
    const c = camAt(t, rot);
    camNow.lerp(c.camPos, 1 - Math.exp(-4 * dt)); lookNow.lerp(c.look, 1 - Math.exp(-6 * dt));
    d.place(camNow, lookNow);
    return t >= T;
  }, T + .5);
  RIDE.legs.forEach(l => l.rotation.x = 0); RIDE.horse.position.y = 0;
  await d.wait(.6);

  // 4. hop out
  await d.fade(1, .35);
  RIDE.at = to; syncStops(); player.sitting = null;
  player.pos.set(to.stand.x, 0, to.stand.z); player.vel.set(0, 0, 0);
  const f = dirFrom(to.look, to.stand); player.g.rotation.y = Math.atan2(f.x, f.z); player.g.position.copy(player.pos);
  cam.yaw = Math.atan2(-f.x, -f.z); cam.pitch = .3; cam.dist = 7.5; cam.target.copy(player.pos).add(new V(0, 1.45, 0));
  d.place(player.pos.clone().addScaledVector(f, -6.5).add(new V(0, 2.6, 0)), player.pos.clone().addScaledVector(f, 4).add(new V(0, 1.6, 0)));
  await d.wait(.15); await d.fade(0, .5);
  if (to.id === 'inn') tick('inn');
  if (to.id === 'gazebo') tick('gazebo');
  const [who, text] = ARRIVE[to.id]; await d.say(who, text, 1.2);
}
// camera for choosing a destination: across the sleigh from the building, looking back at you and the sleigh
function stopView(S) { const f = dirFrom(S.look, S.stand), side = new V(f.z, 0, -f.x); return { pos: S.pos.clone().addScaledVector(f, -6.5).addScaledVector(side, 2.5).add(new V(0, 3.0, 0)), look: S.pos.clone().lerp(S.stand, .55).add(new V(0, 1.3, 0)) }; }
function dirFrom(target, from) { const v = new V(target.x - from.x, 0, target.z - from.z); return v.lengthSq() < 1e-6 ? new V(0, 0, 1) : v.normalize(); }
