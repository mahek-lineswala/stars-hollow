// Small building blocks reused by place and character interactions.
import * as THREE from 'three';
import { scene } from '../core/engine.js';
import { V } from '../core/utils.js';
import { interactables, lightSpots, G } from '../core/state.js';
import { player } from '../characters/player.js';

/** Register something the player can interact with (press E nearby). */
export function addInteraction(o) { interactables.push(o); return o; }

/** Walk up to a building's door while the camera frames its front. */
export async function visit(d, B, { side = 2.6, dist = 8.5, height = 2.7, lookY = 2.6, stand = 2.0 } = {}) {
  const g = B.group, porch = B.porch ? 2.5 : 0;
  const spot = g.localToWorld(new V(0, 0, B.d / 2 + porch + stand));
  const walk = d.walkTo([spot]);
  await d.shot(g.localToWorld(new V(side, height, B.d / 2 + porch + dist)), g.localToWorld(new V(0, lookY, B.d / 2)), 1.6);
  await walk;
  await d.face(g.localToWorld(new V(0, 0, B.d / 2)));
}

/** Warm light spilling from a door (as if it opened). Removed when the scene ends. */
export function doorGlow(d, B, intensity = 10) {
  const g = B.group, porch = B.porch ? 2.5 : 0;
  // an entry in the shared light pool rather than a new THREE light (a new light recompiles every shader)
  const l = { pos: g.localToWorld(new V(0, 1.4, B.d / 2 + .6 + porch * .2)), color: 0xffc27a, int: intensity * 1.2 };
  lightSpots.push(l); G.poolT = 0;
  const prev = d.onEnd; d.onEnd = () => { const i = lightSpots.indexOf(l); if (i >= 0) lightSpots.splice(i, 1); G.poolT = 0; prev && prev(); };
  return l;
}

/** Two-shot framing the player and a character. */
export async function twoShot(d, obj, { dist = 3.4, h = 1.9, dur = 1.2 } = {}) {
  const P = new V(); obj.getWorldPosition(P); const Q = player.pos.clone();
  const mid = P.clone().add(Q).multiplyScalar(.5), dir = P.clone().sub(Q).setY(0).normalize(), perp = new V(dir.z, 0, -dir.x);
  const camPos = mid.clone().addScaledVector(perp, dist).addScaledVector(dir, -1.0).add(new V(0, h, 0));
  await d.shot(camPos, mid.clone().add(new V(0, 1.45, 0)), dur);
}

/** Add `fn` to run when the current scene ends (cleanup). */
export function onEnd(d, fn) { const prev = d.onEnd; d.onEnd = () => { fn(); prev && prev(); }; }
