// Over-the-shoulder camera for walking around inside the Gilmore house and the Dragonfly Inn.
// Close and low behind the player, shifted right so they sit left of frame, with the ceiling
// and walls left in place (walls still push the camera in so it never ends up outside).
// Each building's tick calls indoorCam(inside, dt); whichever one you're in drives the rig.
import { G } from '../core/state.js';
import { D } from '../interactions/director.js';
import { cam } from './input.js';
import { player } from '../characters/player.js';

export const OTS = { pitch: .17, dist: 3.0, side: .72, lift: .12 };
const OUT = { side: 0, lift: 0 };
let owner = null, saved = null, easeFrom = 0, easing = 0;

/** Call every frame from a building's tick with whether the player is inside that building. */
export function indoorCam(id, inside, dt) {
  if (inside && owner !== id) {                       // just walked in
    if (!owner) saved = { pitch: cam.pitch, dist: cam.dist };
    owner = id; easing = 1; easeFrom = G.clock;
    cam.zoom = [1.8, 5.5]; cam.minDist = .45;
  } else if (!inside && owner === id) {               // just walked out
    owner = null; easing = -1; easeFrom = G.clock;
    cam.zoom = null; cam.minDist = null; player.g.visible = true;
  }
  if (owner && owner !== id) return;                  // the other building is in charge
  if (!easing || D.active) return;
  const k = 1 - Math.exp(-3.2 * dt), into = easing > 0;
  const tp = into ? OTS.pitch : saved?.pitch ?? .32, td = into ? OTS.dist : saved?.dist ?? 7.5;
  const ts = into ? OTS.side : OUT.side, tl = into ? OTS.lift : OUT.lift;
  cam.side = (cam.side || 0) + (ts - (cam.side || 0)) * k;
  cam.lift = (cam.lift || 0) + (tl - (cam.lift || 0)) * k;
  // a mouse drag hands pitch/zoom back to the player, but the shoulder offset keeps easing
  if (cam.lastDrag <= easeFrom) { cam.pitch += (tp - cam.pitch) * k; cam.dist += (td - cam.dist) * k; }
  if (Math.abs(ts - cam.side) < .01 && (cam.lastDrag > easeFrom || (Math.abs(tp - cam.pitch) < .01 && Math.abs(td - cam.dist) < .05))) {
    cam.side = ts; cam.lift = tl; easing = 0;
  }
}
