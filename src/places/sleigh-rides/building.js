// SLEIGH RIDES: one sleigh that takes you between four stops: Luke's, the gazebo, the bookshop
// and the Dragonfly Inn. Each stop has a little green sign. This file builds the sleigh, the signs
// and works out the stops and the route between any two of them (see interaction.js for the ride).
import * as THREE from 'three';
import { scene } from '../../core/engine.js';
import { DARK, SNOW, box, mesh, signMesh, signTex, std } from '../../core/materials.js';
import { PI, V, deg } from '../../core/utils.js';
import { GILMORE, colliders, lightSpots } from '../../core/state.js';
import { wreath } from '../../world/kit.js';
import { makeSleigh } from '../../characters/sleigh.js';
import { LUKES } from '../lukes/building.js';
import { BOOKSHOP } from '../bookshop/building.js';
import { INN } from '../dragonfly-inn/building.js';

const LANE = 21.8;                                   // the sleigh drives the outer lane of the ring road
const ring = (a, r) => new V(Math.sin(a) * r, 0, Math.cos(a) * r);
const angleOf = p => Math.atan2(p.x, p.z);
const tangent = a => Math.atan2(Math.cos(a), -Math.sin(a));   // heading when driving with increasing angle

function stopOnRing(id, name, a, { standR = 24.0, signR = 24.5, signA = deg(6), look }) {
  return { id, name, a, via: [], pos: ring(a, LANE), rot: tangent(a), stand: ring(a, standR), sign: ring(a + signA, signR), signRot: a + PI, look: look || ring(a, 40) };
}
/** A stop off the ring: the sleigh leaves the ring at angle `a` and follows `via` out to `pos`. */
function stopOff(id, name, a, via, pos, rot, stand, sign, signRot, look) { return { id, name, a, via, pos, rot, stand, sign, signRot, look }; }
// Main Street and the inn road are both 7 m wide and centred on x = 0: the sleigh drives right down the middle.
export const STOPS = [
  // where you start: on Main Street by the welcome sign
  stopOff('start', 'Main Street', deg(0), [new V(0, 0, 30)], new V(0, 0, 74), 0, new V(2.6, 0, 72.6), new V(6.6, 0, 75.8), -PI / 2 + .3, new V(0, 0, 30)),
  // the shop stops sit a few steps along the street, so the shop doors stay free
  stopOnRing('lukes', "Luke's", angleOf(LUKES.doorWorld) - deg(10), { standR: 23.4, signA: deg(-5) }),
  stopOnRing('gazebo', 'The Gazebo', deg(90), { standR: 16.6, signR: 16.2, signA: deg(-7), look: new V(0, 0, 0) }),
  stopOnRing('books', 'The Bookshop', angleOf(BOOKSHOP.doorWorld) + deg(10), { standR: 23.0, signA: deg(5) }),
  // the Gilmore house, out past the pond
  stopOff('gilmore', 'The Gilmore House', deg(280), [new V(-31, 0, 4), new V(-40.5, 0, 14)], new V(-41.6, 0, 21.8), 0, new V(-43.8, 0, 23.4), new V(-39.6, 0, 18.4), PI / 2, new V(GILMORE.x, 0, GILMORE.z)),
  stopOff('inn', 'The Dragonfly Inn', deg(180), [new V(0, 0, -28), new V(0, 0, -60)], new V(0, 0, -95.5), 0, new V(2.5, 0, -97.6), new V(5.8, 0, -93.2), -.4, INN.porch.clone()),
];
for (const s of STOPS) if (s.id === 'gazebo') s.signRot = s.a;   // the gazebo sign faces the green

/** Waypoints from one stop to another: out to the ring, round it the short way, then out to the stop. */
export function route(A, B) {
  const pts = [A.pos.clone()];
  const arc = (a0, a1) => { let da = a1 - a0; da = Math.atan2(Math.sin(da), Math.cos(da)); const n = Math.max(1, Math.ceil(Math.abs(da) / deg(4))); for (let i = 1; i <= n; i++) pts.push(ring(a0 + da * i / n, LANE)); };
  for (const p of A.via.slice().reverse()) pts.push(p.clone());
  if (A.via.length) pts.push(ring(A.a, LANE));
  arc(A.a, B.a);
  for (const p of B.via) pts.push(p.clone());
  pts.push(B.pos.clone());
  // densify + measure
  const out = [pts[0]], len = [0];
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], d = a.distanceTo(b); if (d < .01) continue; const n = Math.ceil(d / 1.5); for (let k = 1; k <= n; k++) { const p = a.clone().lerp(b, k / n); len.push(len[len.length - 1] + p.distanceTo(out[out.length - 1])); out.push(p); } }
  return { pts: out, len, total: len[len.length - 1],
    at(s) { s = Math.max(0, Math.min(this.total, s)); let i = 1; while (i < len.length - 1 && len[i] < s) i++; const k = (s - len[i - 1]) / Math.max(1e-6, len[i] - len[i - 1]); return out[i - 1].clone().lerp(out[i], k); } };
}

/* ---------------- the sleigh ---------------- */
export const RIDE = makeSleigh({ riders: false });
RIDE.col = { type: 'box', x: 0, z: 0, hw: .95, hd: 3.0, rot: 0 }; colliders.push(RIDE.col);
RIDE.place = (p, rot) => { RIDE.g.position.copy(p); RIDE.g.rotation.y = rot; RIDE.g.updateMatrixWorld(true); const c = p.clone().addScaledVector(new V(Math.sin(rot), 0, Math.cos(rot)), -.9); RIDE.col.x = c.x; RIDE.col.z = c.z; RIDE.col.rot = rot; };
RIDE.seat = () => RIDE.g.localToWorld(new V(0, 0, -2.6));
RIDE.at = STOPS[0]; RIDE.place(STOPS[0].pos, STOPS[0].rot);   // waiting on Main Street when you arrive

/* ---------------- a sign at every stop ---------------- */
const TEX = signTex([{ t: 'SLEIGH RIDES', size: 86, y: .36, ls: 6, color: '#f4e6c3' }, { t: "Town · Luke's · Books · Gilmores · Inn", size: 44, y: .72, color: '#e8cf8a', family: 'Nunito', weight: 800 }], { w: 1024, h: 340, bg: '#1f3b33', border: '#e8cf8a', radius: 22 });
for (const s of STOPS) {
  const g = new THREE.Group(); g.position.copy(s.sign); g.rotation.y = s.signRot; scene.add(g);
  mesh(new THREE.CylinderGeometry(.08, .1, 2.6, 8), DARK, 0, 1.3, 0, g);
  box(1.9, .66, .06, std(0x1f3b33), 0, 2.25, 0, g, false); signMesh(TEX, 1.86, .62, g, 0, 2.25, .04, .5); signMesh(TEX, 1.86, .62, g, 0, 2.25, -.04, .5).rotation.y = PI;
  box(1.95, .08, .1, SNOW, 0, 2.6, 0, g, false); wreath(g, 0, 1.55, .1, .22, true);
  colliders.push({ type: 'circle', x: s.sign.x, z: s.sign.z, r: .2 });
  lightSpots.push({ pos: s.sign.clone().add(new V(0, 2.5, 0)), color: 0xffc07a, int: 5 });
}
