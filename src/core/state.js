
/* ============================ WORLD STATE ============================ */
export const colliders = [];   // {type:'circle'|'box'|'ring', ...}
export const occluders = [];   // meshes the camera shouldn't clip through
export const lightSpots = [];  // {pos, color, int} candidates for pooled point lights
export const interactables = []; // {id,pos,r,prompt,kicker,title,text,icon}
export const SEATS = []; export let _G_GAZ_BELL;
export const heightZones = []; // fn(x,z)=> height|null
export const iceZones = [];

export function walkable(x, z) {
  return Math.hypot(x, z) < 44 || (Math.abs(x) < 18 && z > 0 && z < 94);
}
export function heightAt(x, z) {
  let h = 0; for (const f of heightZones) { const v = f(x, z); if (v !== null && v > h) h = v; } return h;
}

export const G = { chase: 7, state: 'loading', clock: 0, puffT: 0, puffI: 0, lightingT: -1, snowIntensity: 1, nearest: null, introT: 0, poolT: 0, found: 0, SIGN_SWING: null, GAZ_BELL: null, treeLit: false, introStart: 0 };


// Walk-in interiors: { name, inside(pos), toast } (used for zone names, snow and entry toasts)
export const INDOORS = [];
