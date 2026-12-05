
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
// The Gilmore house was first laid out east of Main Street, at LAYOUT. It now sits west of the
// square by the pond and the bridge, turned round (180°) to face them. gpos() maps a point from
// the original layout to where it is now, so the house's yard, drive and Jeep all move with it.
const LAYOUT = { x: 47, z: 51.5 };
export const GILMORE = { x: -61, z: 21, rot: Math.PI / 2 };
export function gpos(x, z) { return { x: GILMORE.x - (x - LAYOUT.x), z: GILMORE.z - (z - LAYOUT.z) }; }
export const GILMORE_LOT = [
  { x0: GILMORE.x - 14, x1: GILMORE.x + 16.5, z0: GILMORE.z - 14.5, z1: GILMORE.z + 13.5 },   // yard
  { x0: GILMORE.x + 15, x1: GILMORE.x + 24, z0: GILMORE.z - 2.6, z1: GILMORE.z + 4.6 },       // short drive out to the square
];
// Extra walkable lots out of town (e.g. the Dragonfly Inn grounds): { x0, x1, z0, z1, name }.
// Trees keep clear of them too. Places push their lot here before world/trees.js runs.
export const LOTS = [];
export function inLot(x, z, pad = 0) { return LOTS.find(r => x > r.x0 - pad && x < r.x1 + pad && z > r.z0 - pad && z < r.z1 + pad) || null; }
export function inGilmoreLot(x, z, pad = 0) { return GILMORE_LOT.some(r => x > r.x0 - pad && x < r.x1 + pad && z > r.z0 - pad && z < r.z1 + pad); }
