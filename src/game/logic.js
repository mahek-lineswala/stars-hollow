import * as THREE from 'three';
import { D } from '../interactions/director.js';
import { GILMORE_LOT, INDOORS, inLot } from '../core/state.js';
import { player } from '../characters/player.js';
import { G, colliders, heightAt, interactables, lightSpots } from '../core/state.js';
import { cardOpen, openCard, toast } from '../ui/ui.js';
import { AudioSys, tryTrack } from '../audio/audio.js';
import { burst } from '../fx/effects.js';
import { $, V, clamp } from '../core/utils.js';
import { LUKES } from '../places/lukes/building.js';
import { POND } from '../places/pond/building.js';
import { POOL } from '../world/lighting.js';
import { camera } from '../core/engine.js';
import { cam } from './input.js';
import { noteInteraction } from '../ui/checklist.js';

/* ============================ GAME LOGIC ============================ */
export let _G_found = 0, _G_treeLit = false, _G_lightingT = -1, _G_nearest = null;
export function jump() { if (player.sitting) return standUp(); if (player.grounded && G.state === 'play' && !cardOpen && !D.active) { player.vy = 6.2; player.grounded = false; } }
export function sitDown(st) { player.sitting = st; player.vel.set(0, 0, 0); AudioSys.tick(); toast('Sitting on ' + st.name + ' · E or move to stand', 3000); }
export function standUp() { const st = player.sitting; if (!st) return; player.sitting = null; player.pos.x += Math.sin(st.rot) * .65; player.pos.z += Math.cos(st.rot) * .65; player.pos.y = heightAt(player.pos.x, player.pos.z); }
export function act() {
  if (cardOpen || D.active) return;
  if (player.sitting && !(player.sitting.order && G.nearest && G.nearest.id === player.sitting.order)) return standUp();
  if (!G.nearest) return;
  const it = G.nearest;
  if (it.id === 'seat') { sitDown(it.seat); if (it.seat.onSit) D.run(d => it.seat.onSit(d)); return; }
  if (it.npc) it.npc.face = 6;
  noteInteraction(it);
  if (it.run) D.run(d => it.run(d, it));
}
export function lightTree() {
  G.treeLit = true; G.lightingT = 0; AudioSys.fanfare(); toast('🎄 Merry Christmas, Stars Hollow!', 5000);
  const ti = interactables.find(i => i.id === 'tree'); ti.prompt = 'Admire the town tree';
}

export function zoneName(p) {
  for (const r of INDOORS) if (r.inside(p)) return r.name;
  { const lot = inLot(p.x, p.z); if (lot) return lot.name; }
  { const [yard, drive] = GILMORE_LOT; if (p.x > yard.x0 && p.x < yard.x1 && p.z > yard.z0 && p.z < yard.z1) return 'The Gilmore House';
    if (p.x > drive.x0 && p.x < drive.x1 && p.z > drive.z0 && p.z < drive.z1) return 'The Drive to the Gilmores'; }
  for (const it of interactables) if (['lukes', 'dooses', 'books', 'patty', 'kims', 'theater', 'church', 'als', 'soda', 'lorelai'].includes(it.id) && Math.hypot(p.x - it.pos.x, p.z - it.pos.z) < 4.2) return it.title;
  if (Math.hypot(p.x - POND.x, p.z - POND.z) < 8) return 'The Pond';
  const r = Math.hypot(p.x, p.z);
  if (r < 4.5) return 'The Gazebo';
  if (p.z > 24 && Math.abs(p.x) < 18) return 'Main Street';
  if (r < 15.4) return 'The Green';
  if (r < 25) return 'Town Square';
  return 'Stars Hollow';
}

/* ---- collisions ---- */
export function resolve(p, rad) {
  for (const c of colliders) {
    if (c.off) continue;
    if (c.type === 'circle') {
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + rad;
      if (d < m && d > 1e-5) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; }
    } else if (c.type === 'box') {
      const dx = p.x - c.x, dz = p.z - c.z, cs = Math.cos(c.rot), sn = Math.sin(c.rot);
      let lx = cs * dx - sn * dz, lz = sn * dx + cs * dz;
      if (Math.abs(lx) > c.hw + rad || Math.abs(lz) > c.hd + rad) continue;
      const cx = clamp(lx, -c.hw, c.hw), cz = clamp(lz, -c.hd, c.hd); const ex = lx - cx, ez = lz - cz, d = Math.hypot(ex, ez);
      if (d > 1e-5) { if (d < rad) { lx = cx + ex / d * rad; lz = cz + ez / d * rad; } else continue; }
      else { const px = c.hw - Math.abs(lx), pz = c.hd - Math.abs(lz); if (px < pz) lx = Math.sign(lx || 1) * (c.hw + rad); else lz = Math.sign(lz || 1) * (c.hd + rad); }
      p.x = c.x + cs * lx + sn * lz; p.z = c.z - sn * lx + cs * lz;
    } else if (c.type === 'ring') {
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz);
      if (Math.abs(d - c.r) < c.t + rad && d > 1e-5) {
        let da = Math.atan2(dx, dz) - c.gapA; da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) < c.gapHalf) continue;
        const nd = d < c.r ? c.r - c.t - rad : c.r + c.t + rad; p.x = c.x + dx / d * nd; p.z = c.z + dz / d * nd;
      }
    }
  }
}

/* ---- camera occlusion ---- */
export const ray = new THREE.Raycaster();
export function camOffset(yaw, pitch, dist) { return new V(Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist); }

/* ---- light pool ---- */
export let _G_poolT = 0;
export function updatePool(center) {
  const sorted = lightSpots.map(s => ({ s, d: s.pos.distanceToSquared(center) })).sort((a, b) => a.d - b.d);
  POOL.forEach((l, i) => { const e = sorted[i]; if (!e) return; l.position.copy(e.s.pos); l.color.setHex(e.s.color); l.userData.target = e.s.int * clamp(1 - Math.sqrt(e.d) / 34, 0, 1); });
}

/* ============================ START / INTRO ============================ */
export let _G_clock = 0, _G_introT = 0, _G_introStart = 0;
export const introFrom = { pos: new V(), look: new V() };
export function start() {
  if (G.state !== 'title') return;
  AudioSys.init(); AudioSys.tick(); tryTrack();
  G.state = 'intro'; G.introT = 0; G.introStart = performance.now();
  introFrom.pos.copy(camera.position); introFrom.look.set(0, 3, 0);
  $('title').classList.add('hidden');
  cam.yaw = 0; cam.pitch = .26; cam.dist = 7.5;
  cam.target.copy(player.pos).add(new V(0, 1.5, 0));
}
$('startBtn').onclick = start;

