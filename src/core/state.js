
/* ============================ WORLD STATE ============================ */
export const colliders = [];   // {type:'circle'|'box'|'ring', ...}
export const occluders = [];   // meshes the camera shouldn't clip through
export const lightSpots = [];  // {pos, color, int} candidates for pooled point lights
export const interactables = []; // {id,pos,r,prompt,kicker,title,text,icon}
export const SEATS = []; export let _G_GAZ_BELL;
export const heightZones = []; // fn(x,z)=> height|null
export const iceZones = [];

export function walkable(x, z) {
  return Math.hypot(x, z) < 44 || (Math.abs(x) < 18 && z > 0 && z < 94) || inGilmoreLot(x, z) || inLot(x, z);
}
export function heightAt(x, z) {
  let h = 0; for (const f of heightZones) { const v = f(x, z); if (v !== null && v > h) h = v; } return h;
}

export const G = { chase: 7, state: 'loading', clock: 0, puffT: 0, puffI: 0, lightingT: -1, snowIntensity: 1, nearest: null, introT: 0, poolT: 0, found: 0, SIGN_SWING: null, GAZ_BELL: null, treeLit: false, introStart: 0 };


// Walk-in interiors: { name, inside(pos), toast } (used for zone names, snow and entry toasts)
export const INDOORS = [];

// Lorelai's house sits at the end of its own lane, east of Main Street. The lane and yard are walkable,
// and trees keep `pad` units clear of them (see world/trees.js).
export const GILMORE = { x: 47, z: 51.5 };
export const GILMORE_LOT = [{ x0: 3, x1: 34, z0: 48.3, z1: 52.7 }, { x0: 30.5, x1: 58, z0: 38, z1: 66 }]; // lane, yard
// Extra walkable lots out of town (e.g. the Dragonfly Inn grounds): { x0, x1, z0, z1, name }.
// Trees keep clear of them too. Places push their lot here before world/trees.js runs.
export const LOTS = [];
export function inLot(x, z, pad = 0) { return LOTS.find(r => x > r.x0 - pad && x < r.x1 + pad && z > r.z0 - pad && z < r.z1 + pad) || null; }
export function inGilmoreLot(x, z, pad = 0) { return GILMORE_LOT.some(r => x > r.x0 - pad && x < r.x1 + pad && z > r.z0 - pad && z < r.z1 + pad); }
