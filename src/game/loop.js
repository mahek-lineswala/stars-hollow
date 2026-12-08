import { SHOPS } from '../world/kit.js';
import { D } from '../interactions/director.js';
import { INDOORS } from '../core/state.js';
import { $, PI, R, V, clamp, isTouch } from '../core/utils.js';
import { G, SEATS, heightAt, iceZones, interactables, occluders, walkable } from '../core/state.js';
import { cardOpen, openCard, setZone, toast } from '../ui/ui.js';
import { cam, joy, keys } from './input.js';
import { player, setOutfit } from '../characters/player.js';
import { camOffset, introFrom, lightTree, ray, resolve, sitDown, standUp, start, updatePool, zoneName } from './logic.js';
import { sleigh } from '../characters/sleigh.js';
import { NPCS, npcCols, updateNPCs } from '../characters/npcs.js';
import { AudioSys, bgm } from '../audio/audio.js';
// Sleigh-bell jingle is ambience only when none of your songs is playing.
const songPlaying = () => !bgm.paused && !AudioSys.useBox && AudioSys.musicOn;
import { burst, footprint, puffs, updateSparkles, updateFloaters } from '../fx/effects.js';
import { updateFireworks } from '../fx/fireworks.js';
import { perfTick } from './perf.js';
import { hussTick } from '../places/huss-court/building.js';
import { updateMinimap } from '../ui/minimap.js';
import { buildBulbs, treeBulbs, updateBulbs } from '../core/bulbs.js';
import { TREE, starHalo, starMat, treeLight } from '../places/town-tree/building.js';
import { camera, composer, scene } from '../core/engine.js';
import { sky } from '../world/sky.js';
import { LUKES } from '../places/lukes/building.js';
import { houseTick } from '../places/gilmore-house/interaction.js';
import { innTick } from '../places/dragonfly-inn/interaction.js';
import { showCoach } from '../ui/coach.js';
import { updateWalkthrough } from '../ui/checklist.js';
import { snowMat, updateSnow } from '../fx/snow.js';
import { GAZ_FADE } from '../places/gazebo/building.js';
import { POOL, moon } from '../world/lighting.js';
import { SNOW } from '../core/materials.js';

/* ============================ MAIN LOOP ============================ */
export const tmpV = new V(), tmpV2 = new V();
export let stepAcc = 0, stepSide = 1, bellT = 0, wasInLukes = false;
export function update(dt) {
  G.clock += dt;
  // ---------------- player ----------------
  let ix = 0, iz = 0;
  if (G.state === 'play' && !cardOpen && !D.active) {
    if (keys.KeyW || keys.ArrowUp) iz += 1; if (keys.KeyS || keys.ArrowDown) iz -= 1;
    if (keys.KeyD || keys.ArrowRight) ix += 1; if (keys.KeyA || keys.ArrowLeft) ix -= 1;
    ix += joy.x; iz += joy.y;
  }
  let il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
  if (player.sitting && il > .3) standUp();
  if (player.sitting) { ix = iz = 0; il = 0; }
  const run = keys.ShiftLeft || keys.ShiftRight || joy.mag > .96;
  const spd = run ? 6.4 : 3.4;
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
  let tvx = (fx * iz + rx * ix) * spd, tvz = (fz * iz + rz * ix) * spd;
  const au = D.active ? D.autoStep(dt) : null;
  if (au) { tvx = au.x; tvz = au.z; il = Math.hypot(au.x, au.z) > .1 ? 1 : 0; if (il && player.sitting) standUp(); }
  const onIce = iceZones.some(f => f(player.pos.x, player.pos.z)) && player.pos.y < .2;
  const acc = onIce ? 1.4 : 11;
  player.vel.x += (tvx - player.vel.x) * (1 - Math.exp(-acc * dt));
  player.vel.z += (tvz - player.vel.z) * (1 - Math.exp(-acc * dt));
  const np = player.pos.clone(); np.x += player.vel.x * dt; np.z += player.vel.z * dt;
  if (!walkable(np.x, np.z)) { if (walkable(np.x, player.pos.z)) np.z = player.pos.z; else if (walkable(player.pos.x, np.z)) np.x = player.pos.x; else { np.x = player.pos.x; np.z = player.pos.z; } }
  // dynamic sleigh colliders
  sleigh.cols = sleigh.cols || [{ type: 'circle', r: 1.1 }, { type: 'circle', r: 1.2 }, { type: 'circle', r: 1.0 }];
  resolve(np, .32); resolve(np, .32);
  for (const c of [...sleigh.cols, ...npcCols]) { const dx = np.x - c.x, dz = np.z - c.z, d = Math.hypot(dx, dz), m = c.r + .32; if (d < m && d > 1e-5) { np.x = c.x + dx / d * m; np.z = c.z + dz / d * m; } }
  const moved = Math.hypot(np.x - player.pos.x, np.z - player.pos.z) / Math.max(dt, 1e-4);
  player.pos.x = np.x; player.pos.z = np.z;
  const gh = heightAt(player.pos.x, player.pos.z);
  if (!player.grounded) { player.vy -= 18 * dt; player.pos.y += player.vy * dt; if (player.pos.y <= gh) { player.pos.y = gh; player.vy = 0; player.grounded = true; AudioSys.crunch(1.2); footprint(player.pos.x - .13, gh, player.pos.z, player.g.rotation.y); footprint(player.pos.x + .13, gh, player.pos.z, player.g.rotation.y); } }
  else { if (gh < player.pos.y - .45) player.grounded = false; else player.pos.y += (gh - player.pos.y) * Math.min(1, dt * 16); }
  player.g.position.copy(player.pos);
  if (il > .05) { const target = Math.atan2(tvx, tvz); let da = target - player.g.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); player.g.rotation.y += da * Math.min(1, dt * 10); }
  // animation
  const sp = Math.min(moved, 7);
  player.phase += dt * (2.2 + sp * 1.55);
  const amp = clamp(sp / 3.4, 0, 1) * (run ? .85 : .6) * (onIce ? .3 : 1);
  const sw = Math.sin(player.phase) * amp;
  player.legs[0].rotation.x = sw; player.legs[1].rotation.x = -sw;
  player.arms[0].rotation.x = -sw * .9; player.arms[1].rotation.x = sw * .9;
  player.body.position.y = Math.abs(Math.cos(player.phase)) * .06 * amp + Math.sin(G.clock * 2.2) * .012;
  player.body.rotation.x = amp * (run ? .14 : .06);
  if (!player.grounded) { player.legs[0].rotation.x = .5; player.legs[1].rotation.x = -.3; player.arms[0].rotation.x = -1.6; player.arms[1].rotation.x = -1.6; }
  player.blob.position.set(player.pos.x, gh + .03, player.pos.z); player.blob.scale.setScalar(1 - clamp((player.pos.y - gh) * .3, 0, .6));
  if (player.sitting) { const S = player.sitting; player.pos.set(S.pos.x, S.h - .6, S.pos.z); player.vel.set(0, 0, 0); player.vy = 0; player.grounded = true; player.g.position.copy(player.pos);
    let da = S.rot - player.g.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); player.g.rotation.y += da * Math.min(1, dt * 10);
    player.legs[0].rotation.x = player.legs[1].rotation.x = -1.4; player.arms[0].rotation.x = player.arms[1].rotation.x = -.35; player.body.rotation.x = -.04; player.body.position.y = Math.sin(G.clock * 2.2) * .01; player.blob.visible = false; }
  else player.blob.visible = true;
  if (player.pose) player.pose();      // a scene holding a pose (crouching, lifting a mug…) gets the last word
  // footsteps
  if (sp > .5 && player.grounded && !onIce) {
    stepAcc += dt * (2.2 + sp * 1.55) / PI;
    if (stepAcc >= 1) { stepAcc -= 1; stepSide *= -1; const ry = player.g.rotation.y; footprint(player.pos.x + Math.cos(ry) * .13 * stepSide, gh, player.pos.z - Math.sin(ry) * .13 * stepSide, ry); AudioSys.crunch(run ? 1.1 : .8); }
  }
  // breath
  G.puffT -= dt;
  if (G.puffT < 0 && G.state === 'play') { G.puffT = R(2, 3); const p = puffs[G.puffI++ % puffs.length]; p.life = 1.5; const ry = player.g.rotation.y; p.s.position.set(player.pos.x + Math.sin(ry) * .35, player.pos.y + 1.72, player.pos.z + Math.cos(ry) * .35); p.v = new V(Math.sin(ry) * .35, .25, Math.cos(ry) * .35); }
  for (const p of puffs) if (p.life > 0) { p.life -= dt; const k = 1 - p.life / 1.5; p.s.position.addScaledVector(p.v, dt); p.s.scale.setScalar(.15 + k * .6); p.s.material.opacity = Math.sin(k * PI) * .35; }

  // ---------------- sleigh ----------------
  sleigh.s += dt * 2.6 / sleigh.r;
  const sx = Math.sin(sleigh.s) * sleigh.r, sz = Math.cos(sleigh.s) * sleigh.r;
  sleigh.g.position.set(sx, 0, sz); sleigh.g.rotation.y = Math.atan2(Math.cos(sleigh.s), -Math.sin(sleigh.s));
  sleigh.legs.forEach((l, i) => l.rotation.x = Math.sin(G.clock * 7 + (i === 0 || i === 3 ? 0 : PI)) * .45);
  sleigh.horse.position.y = Math.abs(Math.sin(G.clock * 7)) * .05;
  { const fwd = new V(Math.sin(sleigh.g.rotation.y), 0, Math.cos(sleigh.g.rotation.y)); [1.0, -.6, -2.2].forEach((o, i) => { sleigh.cols[i].x = sx + fwd.x * o; sleigh.cols[i].z = sz + fwd.z * o; }); }
  bellT -= dt; if (bellT < 0) { bellT = R(.12, .3); const d = Math.hypot(sx - player.pos.x, sz - player.pos.z); if (G.state !== 'loading' && !songPlaying()) AudioSys.bell(clamp(1 - d / 26, 0, 1)); }

  // ---------------- tree lighting ceremony ----------------
  if (G.lightingT >= 0) {
    G.lightingT += dt;
    const k = G.lightingT / 3.2;
    for (const b of treeBulbs.list) b.on = clamp((k - b.order) * 6, .03, 1);
    starMat.emissiveIntensity = clamp((G.lightingT - 3) * 2, 0, 3.2);
    starHalo.material.opacity = clamp((G.lightingT - 3) * .8, 0, .9);
    treeLight.intensity = clamp(k, 0, 1) * 40;
    if (G.lightingT > 3.2 && G.lightingT - dt <= 3.2) { burst(new V(TREE.x, TREE.topY + .4, TREE.z), 0xffd070, 120, 6); G.snowIntensity = 1.6; }
    if (G.lightingT > 8) G.lightingT = -1;
  }
  if (G.treeLit) starHalo.scale.setScalar(4 + Math.sin(G.clock * 2) * .4);

  // ---------------- interaction prompt ----------------
  G.nearest = null;
  if (G.state === 'play' && !D.active) {
    let best = 1;
    for (const it of interactables) { const raw = Math.hypot(player.pos.x - it.pos.x, player.pos.z - it.pos.z) / it.r; if (raw >= 1) continue; const d = raw - (it.priority || 0); if (d < best) { best = d; G.nearest = it; } }
    if (player.sitting) { const S = player.sitting, here = S.order && interactables.find(i => i.id === S.order);
      G.nearest = here ? Object.create(here, { prompt: { value: 'Order something else' } }) : { id: 'stand', prompt: 'Stand up' }; }
    if (G.nearest) $('promptText').textContent = G.nearest.prompt;
    $('prompt').classList.toggle('show', !!G.nearest && !cardOpen);
    $('actBtn').classList.toggle('show', isTouch && (!!G.nearest || cardOpen));
    $('actBtn').textContent = cardOpen ? 'OK' : 'Look';
    setZone(zoneName(player.pos));
  }

  // ---------------- camera ----------------
  const dirCam = D.update(dt, cam);
  if (G.state === 'title' || G.state === 'loading') {
    const a = G.clock * .06 + .6;
    camera.position.set(Math.sin(a) * 34, 13 + Math.sin(G.clock * .2) * 1.5, Math.cos(a) * 34);
    camera.lookAt(0, 3.5, 0); D.lookNow.set(0, 3.5, 0);
  } else if (dirCam) {
    cam.target.copy(player.pos).add(new V(0, 1.45, 0));
  } else {
    // over-the-shoulder offset (indoors): shift the look point right of the head, but never through a wall
    tmpV.copy(player.pos).add(new V(0, 1.45 + (cam.lift || 0), 0));
    if (cam.side > .01) { const rgt = new V(Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)); ray.set(tmpV, rgt); ray.far = cam.side + .3;
      const sh = ray.intersectObjects(occluders, false)[0]; tmpV.addScaledVector(rgt, sh ? Math.max(0, sh.distance - .3) : cam.side); }
    cam.target.lerp(tmpV, 1 - Math.exp(-9 * dt));
    if (G.state === 'play' && il > .1 && iz > .2 && G.clock - cam.lastDrag > 1.2) { const want = player.g.rotation.y + PI; let da = want - cam.yaw; da = Math.atan2(Math.sin(da), Math.cos(da)); cam.yaw += da * dt * .9 * Math.abs(ix) ; }
    let dist = cam.dist;
    const dir = camOffset(cam.yaw, cam.pitch, 1);
    ray.set(cam.target, dir); ray.far = dist;
    const hit = ray.intersectObjects(occluders, false)[0]; if (hit) dist = Math.max(cam.minDist ? .2 : 1.6, hit.distance - (cam.minDist ? .22 : .35));
    // indoors with your back to a wall: the camera tucks right in, so hide the player rather than film the inside of their hat
    if (cam.minDist && !D.active) player.g.visible = dist > .75;
    // ...and if you're facing out of a corner, swing round behind you where there's room
    if (cam.minDist && !D.active && dist < 1.1 && G.clock - cam.lastDrag > 1.2) { let da = player.g.rotation.y + PI - cam.yaw; da = Math.atan2(Math.sin(da), Math.cos(da)); cam.yaw += da * Math.min(1, dt * 2.5); }
    const desired = cam.target.clone().addScaledVector(dir, dist);
    desired.y = Math.max(desired.y, heightAt(desired.x, desired.z) + .35);
    if (G.state === 'intro') {
      G.introT = (performance.now() - G.introStart) / 3600; const e = G.introT < 1 ? 1 - Math.pow(1 - G.introT, 3) : 1;
      camera.position.lerpVectors(introFrom.pos, desired, e);
      tmpV2.lerpVectors(introFrom.look, cam.target, e); camera.lookAt(tmpV2);
      if (G.introT >= 1) beginPlay();
    } else {
      camera.position.lerp(desired, 1 - Math.exp(-(D.justEnded > 0 ? 3 : 12) * dt)); camera.lookAt(cam.target); D.lookNow.copy(cam.target);
    }
  }
  sky.position.copy(camera.position);
  { const room = G.state === 'play' ? INDOORS.find(r => r.inside(player.pos)) : null; snowMat.uniforms.uOp.value += ((room ? 0 : 1) - snowMat.uniforms.uOp.value) * Math.min(1, dt * 4);
    if (room && room !== wasInLukes && !D.active) toast(room.toast); wasInLukes = room || false; }
  houseTick(dt);                       // Gilmore house: doors + shoulder camera inside
  updateWalkthrough(dt, D, player, cam); // next-stop pill + the gold star over where you're headed
  innTick(dt);                         // Dragonfly Inn: door, shoulder camera, fire, weathervane
  if (G.GAZ_BELL) G.GAZ_BELL.rotation.z = Math.sin(G.clock * 1.1) * .05;
  if (G.SIGN_SWING) G.SIGN_SWING.rotation.x = Math.sin(G.clock * 1.3) * .05;
  { const inside = G.state === 'play' && Math.hypot(player.pos.x, player.pos.z) < 4.6 && camera.position.y > 3.2; for (const m of GAZ_FADE) { m.opacity += ((inside ? .18 : 1) - m.opacity) * Math.min(1, dt * 5); m.depthWrite = m.opacity > .95; } }

  // shadows + light pool follow the area of interest
  const focus = G.state === 'title' || G.state === 'loading' ? new V(0, 0, 0) : player.pos;
  moon.position.set(focus.x - 22, 40, focus.z - 26); moon.target.position.set(focus.x, 0, focus.z);
  G.poolT -= dt; if (G.poolT < 0) { G.poolT = .4; updatePool(G.state === 'title' || G.state === 'loading' ? new V(0, 0, 0) : camera.position.clone().lerp(player.pos, .6)); }
  for (const l of POOL) l.intensity += ((l.userData.target || 0) - l.intensity) * Math.min(1, dt * 3);

  updateNPCs(dt, G.clock); updateFloaters(dt); if (D.justEnded > 0) D.justEnded -= dt; updateBulbs(G.clock); updateSnow(dt, G.clock); updateSparkles(dt); updateFireworks(dt); hussTick(dt); updateMinimap();
  G.snowIntensity += (1 - G.snowIntensity) * dt * .1;
}
export function beginPlay() {
  G.state = 'play';
  $('hud').classList.remove('hidden');
  $('lower').classList.remove('hidden');
  setTimeout(() => $('lower').classList.add('hidden'), 3500);
  setTimeout(() => $('hint').style.opacity = 0, 16000);
  if (isTouch) $('hint').innerHTML = 'left thumb: walk · right side: look';
  // pointers to the icons, every time you start: wait for the opening moment to finish, then show them
  const tryCoach = () => (G.state === 'play' && !D.active) ? showCoach(true) : setTimeout(tryCoach, 200);
  setTimeout(tryCoach, 900);                   // pointers about a second after you start walking
}

export let last = performance.now();
export function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  update(dt); perfTick(); composer.render();
  requestAnimationFrame(loop);
}

/* ============================ BOOT ============================ */
buildBulbs();
scene.traverse(o => { if (o.isMesh && o.material === SNOW) o.castShadow = false; });
updatePool(new V());
export async function boot() {
  requestAnimationFrame(loop);
  setTimeout(() => { $('loader').classList.add('hidden'); $('title').classList.remove('hidden'); G.state = 'title'; }, 600);
}
window.__game = { get BOOK() { return SHOPS.books; }, D, interactables, sitDown, SEATS, NPCS, setOutfit, LUKES, player, cam, get state() { return G.state; }, start, lightTree, setFound: n => { G.found = n; } };

