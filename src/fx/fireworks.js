// Fireworks: rockets that climb with a spark trail and burst into peonies, rings, gold willows
// and white crackle. Every spark lives in ONE shared Points mesh (one draw call, no allocations
// per frame); colours fade by writing the colour buffer. updateFireworks(dt) runs from the loop.
import * as THREE from 'three';
import { scene, camera } from '../core/engine.js';
import { GLOWTEX } from '../core/materials.js';
import { V } from '../core/utils.js';
import { SFX } from '../audio/sfx.js';

const MAX = 5000;
const P = new Float32Array(MAX * 3), C = new Float32Array(MAX * 3);
const vel = new Float32Array(MAX * 3), base = new Float32Array(MAX * 3), life = new Float32Array(MAX), max = new Float32Array(MAX), drag = new Float32Array(MAX), grav = new Float32Array(MAX), tw = new Uint8Array(MAX);
let n = 0, pts = null;
function ensure() {
  if (pts) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3).setUsage(THREE.DynamicDrawUsage));
  g.setDrawRange(0, 0);
  pts = new THREE.Points(g, new THREE.PointsMaterial({ size: .42, map: GLOWTEX, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  pts.frustumCulled = false; pts.userData.dynamic = true; pts.renderOrder = 6; scene.add(pts);
}
const col = new THREE.Color();
function spark(x, y, z, vx, vy, vz, l, hex, { d = 1.1, g = 3.2, k = 1.6, twinkle = false } = {}) {
  if (n >= MAX) return; const i = n++, j = i * 3;
  P[j] = x; P[j + 1] = y; P[j + 2] = z; vel[j] = vx; vel[j + 1] = vy; vel[j + 2] = vz;
  col.setHex(hex); base[j] = col.r * k; base[j + 1] = col.g * k; base[j + 2] = col.b * k;
  life[i] = max[i] = l; drag[i] = d; grav[i] = g; tw[i] = twinkle ? 1 : 0;
}
const PAL = [[0xff4d6d, 0xffd36b], [0x7ad8ff, 0xffffff], [0xb6ff8a, 0xffe27a], [0xff9ad8, 0xc89bff], [0xffb347, 0xff4d6d], [0x9fe7ff, 0x7a8cff]];
const rnd = (a, b) => a + Math.random() * (b - a);
// a random unit vector (uniform on the sphere)
const dir = o => { const u = rnd(-1, 1), a = rnd(0, Math.PI * 2), r = Math.sqrt(1 - u * u); o.set(r * Math.cos(a), u, r * Math.sin(a)); return o; };
const tmp = new V(), ax = new V(), ay = new V();

function explode(p, kind, [c1, c2]) {
  const s = rnd(7.5, 10.5);
  if (kind === 'ring') {                                // a flat ring at a random tilt, with a bright core
    dir(ax); ay.crossVectors(ax, dir(tmp)).normalize(); const m = 90;
    for (let i = 0; i < m; i++) { const a = i / m * Math.PI * 2; tmp.copy(ax).multiplyScalar(Math.cos(a)).addScaledVector(ay, Math.sin(a)).multiplyScalar(s);
      spark(p.x, p.y, p.z, tmp.x, tmp.y, tmp.z, rnd(1.4, 1.8), c1, { d: 1.3, g: 2.6, k: 2 }); }
    for (let i = 0; i < 30; i++) { dir(tmp).multiplyScalar(rnd(1, 3)); spark(p.x, p.y, p.z, tmp.x, tmp.y, tmp.z, 1.0, c2, { k: 2.4 }); }
  } else if (kind === 'willow') {                       // slow gold strands that droop and hang
    for (let i = 0; i < 150; i++) { dir(tmp).multiplyScalar(s * rnd(.55, .8)); spark(p.x, p.y, p.z, tmp.x, tmp.y, tmp.z, rnd(2.6, 3.4), 0xffc861, { d: 2.0, g: 2.2, k: 1.5, twinkle: Math.random() < .35 }); }
  } else {                                              // peony: a full sphere, two colours, with glitter
    for (let i = 0; i < 160; i++) { dir(tmp).multiplyScalar(s * rnd(.85, 1.05)); spark(p.x, p.y, p.z, tmp.x, tmp.y, tmp.z, rnd(1.5, 2.0), i % 3 ? c1 : c2, { d: 1.2, g: 3.0, k: 1.9 }); }
    if (kind === 'crackle') for (let i = 0; i < 90; i++) { dir(tmp).multiplyScalar(s * rnd(.3, .9)); spark(p.x, p.y, p.z, tmp.x, tmp.y, tmp.z, rnd(1.8, 2.6), 0xffffff, { d: 1.6, g: 2.4, k: 1.4, twinkle: true }); }
  }
  // a short bright flash at the centre
  for (let i = 0; i < 10; i++) { dir(tmp).multiplyScalar(.6); spark(p.x, p.y, p.z, tmp.x, tmp.y, tmp.z, .3, 0xffffff, { k: 4 }); }
}

const rockets = [];
const KINDS = ['peony', 'peony', 'ring', 'willow', 'crackle'];
/** Fire one rocket from `from` so it bursts near `to`. */
export function launch(from, to, kind = KINDS[Math.floor(Math.random() * KINDS.length)], pal = PAL[Math.floor(Math.random() * PAL.length)]) {
  ensure(); const T = rnd(1.0, 1.4);
  rockets.push({ p: from.clone(), v: to.clone().sub(from).divideScalar(T), t: 0, T, kind, pal, trailAcc: 0 });
  SFX.whoosh(.22);
}

/** A show around `center` for `dur` seconds: rockets rise from a ring on the ground and burst
 *  behind `center` as seen from the camera (so they're in shot). Returns a promise when it ends. */
export function show(center, dur = 10, { radius = 16, h0 = 11, h1 = 18, rate = .42 } = {}) {
  ensure();
  return new Promise(res => {
    let t = 0, next = 0; const look = new V();
    const step = dt => { t += dt; next -= dt;
      if (t < dur && next <= 0) {
        next = rate * rnd(.6, 1.4); const volley = Math.random() < .2 ? 3 : 1;
        for (let k = 0; k < volley; k++) {
          look.copy(center).sub(camera.position).setY(0).normalize();                 // away from the camera
          const side = new V(look.z, 0, -look.x), d = rnd(4, 14), lat = rnd(-11, 11);
          const to = center.clone().addScaledVector(look, d).addScaledVector(side, lat).setY(rnd(h0, h1));
          const from = to.clone().add(new V(rnd(-2, 2), 0, rnd(-2, 2))).setY(.5);
          launch(from, to);
        }
      }
      if (t > dur + 3.5) { shows.splice(shows.indexOf(step), 1); res(); }
    };
    shows.push(step);
  });
}
const shows = [];

/** Called every frame from the game loop. */
export function updateFireworks(dt) {
  if (!pts) return;
  for (let i = shows.length - 1; i >= 0; i--) shows[i](dt);
  for (let r = rockets.length - 1; r >= 0; r--) {
    const k = rockets[r]; k.t += dt; k.p.addScaledVector(k.v, dt); k.trailAcc += dt;
    while (k.trailAcc > .012) { k.trailAcc -= .012; spark(k.p.x, k.p.y, k.p.z, rnd(-.3, .3), rnd(-1.2, -.3), rnd(-.3, .3), rnd(.35, .6), 0xffd9a0, { d: 2, g: 1, k: 1.3 }); }
    if (k.t >= k.T) { explode(k.p, k.kind, k.pal); rockets.splice(r, 1);
      const dist = k.p.distanceTo(camera.position); setTimeout(() => SFX.boom(Math.max(.35, 1 - dist / 90)), Math.min(400, dist * 4));
      if (k.kind === 'crackle' || k.kind === 'willow') setTimeout(() => SFX.crackle(1.2), 500); }
  }
  // move, fade, and compact the live sparks (swap-remove the dead ones)
  const fl = Math.random;
  for (let i = 0; i < n; i++) {
    life[i] -= dt;
    if (life[i] <= 0) { const last = --n; if (i !== last) { const a = i * 3, b = last * 3;
        for (let c = 0; c < 3; c++) { P[a + c] = P[b + c]; vel[a + c] = vel[b + c]; base[a + c] = base[b + c]; }
        life[i] = life[last]; max[i] = max[last]; drag[i] = drag[last]; grav[i] = grav[last]; tw[i] = tw[last]; } i--; continue; }
    const j = i * 3, dk = Math.max(0, 1 - drag[i] * dt);
    vel[j] *= dk; vel[j + 1] = vel[j + 1] * dk - grav[i] * dt; vel[j + 2] *= dk;
    P[j] += vel[j] * dt; P[j + 1] += vel[j + 1] * dt; P[j + 2] += vel[j + 2] * dt;
    const f = Math.pow(life[i] / max[i], 1.4) * (tw[i] ? (fl() < .5 ? .25 : 1.4) : 1);
    C[j] = base[j] * f; C[j + 1] = base[j + 1] * f; C[j + 2] = base[j + 2] * f;
  }
  const g = pts.geometry; g.setDrawRange(0, n); g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
}
