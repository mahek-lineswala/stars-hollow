// THE DRAGONFLY INN: a big yellow country inn at the end of the north road, out past the edge of town.
// You get there by sleigh (the stop is where the north road leaves the square). It's walk-in:
// a front porch, a lobby with the front desk and stairs, a sitting room with a fireplace and a tree,
// and a kitchen with things simmering on the stove. Inside, the ceiling and walls stay up and the
// camera goes over your shoulder: see game/indoor-cam.js.
// Anything that moves, hides or animates is marked userData.dynamic so core/optimize.js leaves it unmerged.
import * as THREE from 'three';
import { scene } from '../../core/engine.js';
import { BOWRED, DARK, GLASS_LIT, GOLD, PLANE, SNOW, SPHERE, WREATH, box, canvasTex, cylBetween, glow, mesh, signMesh, signTex, std } from '../../core/materials.js';
import { PI, V, pick, rand } from '../../core/utils.js';
import { INDOORS, LOTS, SEATS, colliders, heightZones, lightSpots, occluders } from '../../core/state.js';
import { addBulb, bulbs, scallops, stringLights, townBulbs } from '../../core/bulbs.js';
import { wreath } from '../../world/kit.js';
import { flat, ROAD, WALK } from '../../world/ground.js';
import { lamp } from '../../world/lamps.js';

// The inn's grounds are walkable; trees keep clear of them (see core/state.js LOTS).
LOTS.push({ x0: -24, x1: 24, z0: -130, z1: -86, name: 'The Dragonfly Inn' });
LOTS.push({ x0: -4.3, x1: 4.3, z0: -90, z1: -38, name: 'The Road to the Inn' });   // the road itself is walkable too
// The horizon hills (world/ground.js) are huge random ellipsoids; push back any that would swallow the inn.
{ const HILL = std(0xcdd6f0, { r: 1 }), pts = [];
  for (let x = -26; x <= 26; x += 6.5) for (let z = -134; z <= -78; z += 7) pts.push(new V(x, 1, z));
  for (const h of scene.children) if (h.isMesh && h.material === HILL) {
    const dir = new V(h.position.x, 0, h.position.z).normalize();
    const hits = () => pts.some(p => ((p.x - h.position.x) / h.scale.x) ** 2 + ((p.y - h.position.y) / h.scale.y) ** 2 + ((p.z - h.position.z) / h.scale.z) ** 2 < 1.05);
    for (let i = 0; i < 40 && hits(); i++) h.position.addScaledVector(dir, 6);
  } }

// moving bits the inn's tick animates (weathervane, hanging sign)
export const INN_VANE = {};

export const INN = (() => {
  const HX = 0, HZ = -112, ROT = 0;                                   // front faces +z, back toward the woods
  const W = 20, D = 13, T = .25, FL = .5, CH = 3.6, CY = FL + CH, UP = CY + 3.3, RH = 3.6;
  const g = new THREE.Group(); g.position.set(HX, 0, HZ); g.rotation.y = ROT; scene.add(g); g.updateMatrixWorld(true);
  const up = new THREE.Group(); up.userData.dynamic = true; up.userData.mergeInside = true; g.add(up);   // upper floor, porch roof + roof (merged at load)
  const dyn = o => { o.userData.dynamic = true; return o; };
  const occ = [];
  const L = (x, y, z) => g.localToWorld(new V(x, y, z));
  const col = (x, z, hw, hd) => { const c = L(x, 0, z); colliders.push({ type: 'box', x: c.x, z: c.z, hw, hd, rot: ROT }); };
  const circ = (x, z, r) => { const c = L(x, 0, z); colliders.push({ type: 'circle', x: c.x, z: c.z, r }); };
  const seat = (x, z, h, face, name) => SEATS.push({ pos: L(x, 0, z), h, rot: ROT + face, name });

  /* ---------------- materials ---------------- */
  const rep = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };
  const clapTex = rep(canvasTex(256, 256, (x, w) => { for (let i = 0; i < 8; i++) { const y = i * 32, gr = x.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.8, '#efe6cf'); gr.addColorStop(1, '#b9a982'); x.fillStyle = gr; x.fillRect(0, y, w, 32); } }), 5, 10);
  const CLAP = new THREE.MeshStandardMaterial({ color: 0xf5d570, map: clapTex, roughness: .85, emissive: 0x6a4a10, emissiveIntensity: .35 });
  const TRIM = std(0xfbf7ee), ROOF = std(0x55606e, { r: .8 }), STONE = std(0x7c7570, { r: .95 }), SHUT = std(0x2f5a45, { r: .7 });
  const PAPER = new THREE.MeshStandardMaterial({ roughness: .9, map: rep(canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#efe3c6'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(160,110,70,.16)'; for (let i = 0; i < 4; i++) x.fillRect(i * 32 + 14, 0, 4, h); for (let k = 0; k < 40; k++) { x.fillStyle = 'rgba(170,70,70,.22)'; x.beginPath(); x.arc(rand() * w, rand() * h, 3, 0, PI * 2); x.fill(); } }), 6, 2) });
  const SAGE = std(0xbfcfb3, { r: .9 }), CEIL = std(0xf4eee2), TILE = new THREE.MeshStandardMaterial({ roughness: .6, map: rep(canvasTex(128, 128, x => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#2f3a4a' : '#efe8d8'; x.fillRect(i * 32, j * 32, 32, 32); } }), 6, 13) });
  const woodTex = rep(canvasTex(256, 256, (x, w, h) => { for (let i = 0; i < 8; i++) { const c = 104 + Math.floor(rand() * 30); x.fillStyle = `rgb(${c + 50},${c + 6},${c - 40})`; x.fillRect(0, i * 32, w, 32); x.fillStyle = 'rgba(40,20,10,.4)'; x.fillRect(0, i * 32, w, 2); x.fillRect(rand() * w, i * 32, 2, 32); } for (let k = 0; k < 500; k++) { x.fillStyle = 'rgba(60,30,15,.09)'; x.fillRect(rand() * w, rand() * h, rand() * 46, 1); } }), 6, 4);
  const WOOD = new THREE.MeshStandardMaterial({ map: woodTex, roughness: .55 });
  const DWOOD = std(0x5a3a26, { r: .6 }), RED = std(0x8e2630, { r: .8 }), CREAMF = std(0xe9dcc0, { r: .9 }), BRASS = std(0xc89a45, { r: .35, m: .8 });
  const NIGHT = new THREE.MeshBasicMaterial({ map: canvasTex(64, 96, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0f1834'); gr.addColorStop(1, '#2a3a68'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.8)'; for (let k = 0; k < 26; k++) x.fillRect(rand() * w, rand() * h, 1.5, 1.5); }) });

  function wall(x0, x1, z0, z1, y0, y1, m, { parent = g, collide = true, occl = true } = {}) {
    const me = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
    me.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); me.castShadow = me.receiveShadow = true; parent.add(me);
    if (occl) occ.push(me);
    if (collide) col((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2);
    return me;
  }
  function face(px, pz, rot, parent = g) { const f = new THREE.Group(); f.position.set(px, 0, pz); f.rotation.y = rot; parent.add(f); f.updateMatrixWorld(true); return f; }
  /** Outside window: lit glass, muntins, shutters, snowy sill, optional bulb outline + wreath. */
  function winOut(f, x, y, w, h, { lights = false, wr = false, shut = true } = {}) {
    box(w + .24, h + .24, .1, TRIM, x, y, .04, f, false);
    const gl = new THREE.Mesh(PLANE, glow(1.5, 1.05, .55)); gl.scale.set(w, h, 1); gl.position.set(x, y, .1); f.add(gl);
    box(.05, h, .03, TRIM, x, y, .12, f, false); box(w, .05, .03, TRIM, x, y + h * .08, .12, f, false);
    box(w + .4, .1, .26, TRIM, x, y - h / 2 - .12, .12, f, false); box(w + .32, .08, .22, SNOW, x, y - h / 2 - .04, .14, f, false);
    if (shut) for (const s of [-1, 1]) { box(w * .45, h + .12, .06, SHUT, x + s * (w / 2 + w * .27), y, .06, f, false); for (let k = 0; k < 5; k++) box(w * .38, .03, .02, std(0x264a39), x + s * (w / 2 + w * .27), y - h / 2 + .2 + k * (h - .3) / 4, .1, f, false); }
    if (lights) { const a = new V(x - w / 2 - .12, y - h / 2 - .12, .16), b = new V(x + w / 2 + .12, y + h / 2 + .12, .16); const p = [a, new V(a.x, b.y, .16), b, new V(b.x, a.y, .16), a]; for (let i = 0; i < 4; i++) stringLights(f, p[i], p[i + 1], .24, 'warm', 0, { skipFirst: i > 0 }); }
    if (wr) wreath(f, x, y + .05, .2, Math.min(w, h) * .26, false);
  }
  function winIn(f, x, y, w, h) {
    box(w + .2, h + .2, .06, TRIM, x, y, .03, f, false);
    const n = new THREE.Mesh(PLANE, NIGHT); n.scale.set(w, h, 1); n.position.set(x, y, .065); f.add(n);
    box(.04, h, .02, TRIM, x, y, .08, f, false); box(w, .04, .02, TRIM, x, y + h * .08, .08, f, false);
    box(w + .3, .07, .2, TRIM, x, y - h / 2 - .1, .1, f, false);
  }

  /* ---------------- ground: drive, turnaround, walk ---------------- */
  { const r = new THREE.PlaneGeometry(7, 18); r.translate(0, -(82 + 9), 0); flat(r, ROAD, .012, 1); }       // north road continues to the inn
  flat(new THREE.CircleGeometry(6.5, 40).translate(0, 96, 0), ROAD, .013, 1);                                // turnaround
  { const w = new THREE.PlaneGeometry(2.6, 4.5); w.translate(0, 99.2, 0); flat(w, WALK, .02, 2); }
  for (const [x, z] of [[4.6, -40], [-4.6, -52], [4.6, -64], [-4.6, -76], [4.6, -88], [-7.5, -99], [7.5, -99]]) lamp(x, z);

  /* ---------------- shell (ground floor) ---------------- */
  const X0 = -W / 2, X1 = W / 2, Z0 = -D / 2, Z1 = D / 2;
  wall(X0 - .1, X1 + .1, Z0 - .1, Z1 + .1, 0, FL, STONE, { collide: false });                    // foundation + floor
  mesh(new THREE.PlaneGeometry(W - T * 2, D - T * 2), WOOD, 0, FL + .005, 0, g, false).rotation.x = -PI / 2;
  const kfloor = mesh(new THREE.PlaneGeometry(5.75, D - T * 2), TILE, 7.0, FL + .008, 0, g, false); kfloor.rotation.x = -PI / 2; kfloor.receiveShadow = true;
  const DW = .75;                                                                                // half door width
  wall(X0, X1, Z0, Z0 + T, FL, CY, CLAP); wall(X0, X0 + T, Z0, Z1, FL, CY, CLAP); wall(X1 - T, X1, Z0, Z1, FL, CY, CLAP);
  wall(X0, -DW, Z1 - T, Z1, FL, CY, CLAP); wall(DW, X1, Z1 - T, Z1, FL, CY, CLAP); wall(-DW, DW, Z1 - T, Z1, FL + 2.45, CY, CLAP, { collide: false });
  // interior faces (wallpaper in lobby + sitting room, sage in the kitchen)
  const inner = (x0, x1, z0, z1, m) => wall(x0, x1, z0, z1, FL, CY, m, { collide: false, occl: false });
  inner(X0 + T, 4, Z0 + T, Z0 + T + .02, PAPER); inner(4, X1 - T, Z0 + T, Z0 + T + .02, SAGE);
  inner(X0 + T, X0 + T + .02, Z0 + T, Z1 - T, PAPER); inner(X1 - T - .02, X1 - T, Z0 + T, Z1 - T, SAGE);
  inner(X0 + T, -DW, Z1 - T - .02, Z1 - T, PAPER); inner(DW, 4, Z1 - T - .02, Z1 - T, PAPER); inner(4, X1 - T, Z1 - T - .02, Z1 - T, SAGE);
  // wainscot
  for (const [x0, x1, z0, z1] of [[X0 + T, 4, Z0 + T + .02, Z0 + T + .06], [X0 + T + .02, X0 + T + .06, Z0 + T, Z1 - T], [X0 + T, -DW, Z1 - T - .06, Z1 - T - .02], [DW, 4, Z1 - T - .06, Z1 - T - .02]]) wall(x0, x1, z0, z1, FL, FL + 1.0, TRIM, { collide: false, occl: false });
  // kitchen partition with a doorway near the front (z 2.4..4.4)
  wall(4, 4.2, Z0 + T, 2.4, FL, CY, PAPER); wall(4, 4.2, 4.4, Z1 - T, FL, CY, PAPER); wall(4, 4.2, 2.4, 4.4, FL + 2.4, CY, PAPER, { collide: false });
  // sitting room arch: two stubs and a beam at x = -3
  wall(-3.2, -3.0, Z0 + T, -3.6, FL, CY, PAPER); wall(-3.2, -3.0, 4.4, Z1 - T, FL, CY, PAPER); wall(-3.2, -3.0, -3.6, 4.4, CY - .55, CY, TRIM, { collide: false });
  // ceiling (part of the upper floor)
  wall(X0, X1, Z0, Z1, CY, CY + .25, CEIL, { parent: up, collide: false });

  /* ---------------- outside: windows, door, porch ---------------- */
  const fF = face(0, Z1 + .001, 0), fB = face(0, Z0 - .001, PI), fL = face(X0 - .001, 0, -PI / 2), fR = face(X1 + .001, 0, PI / 2);
  for (const x of [-7.6, -4.4, 4.4, 7.6]) winOut(fF, x, FL + 1.75, 1.3, 1.75, { lights: true, wr: Math.abs(x) < 5 });
  for (const x of [-5, 0, 5]) winOut(fB, x, FL + 1.75, 1.2, 1.6);
  for (const z of [-3, 3]) { winOut(fL, z, FL + 1.75, 1.2, 1.6); winOut(fR, z, FL + 1.75, 1.2, 1.6); }
  // front door: double-panel with sidelights and a fanlight
  box(DW * 2 + .5, 2.75, .12, TRIM, 0, FL + 1.3, .05, fF, false);
  for (const s of [-1, 1]) { const sl = new THREE.Mesh(PLANE, glow(1.4, 1.0, .5)); sl.scale.set(.28, 1.9, 1); sl.position.set(s * (DW + .02), FL + 1.2, .12); fF.add(sl); }
  { const fan = new THREE.Mesh(new THREE.CircleGeometry(.62, 20, 0, PI), glow(1.5, 1.05, .55)); fan.position.set(0, FL + 2.48, .12); fF.add(fan); }
  wreath(fF, 0, FL + 2.0, .3, .38, true);
  const doors = [];
  { const hinge = dyn(new THREE.Group()); hinge.position.set(-DW + .05, FL, Z1 - .1); g.add(hinge);
    const leaf = box(DW * 2 - .12, 2.4, .08, std(0x7d2430, { r: .55 }), DW - .06, 1.2, 0, hinge);
    for (const yy of [.55, 1.6]) box(DW * 2 - .5, .7, .03, std(0x6a1f29, { r: .55 }), DW - .06, yy, .05, hinge, false);
    box(.08, .16, .06, GOLD, DW * 2 - .35, 1.1, .08, hinge, false); box(.08, .16, .06, GOLD, DW * 2 - .35, 1.1, -.08, hinge, false);
    doors.push({ hinge, t: 0, open: -1.55, at: L(0, 0, Z1), r: 2.2 }); }

  // wraparound-style front porch (full width + a little round each side)
  const PZ0 = Z1, PZ1 = Z1 + 3.2, PX = W / 2 + .5;
  wall(-PX, PX, PZ0, PZ1, 0, FL, std(0xd8d2c4, { r: .9 }), { collide: false, occl: false });
  mesh(new THREE.PlaneGeometry(PX * 2, PZ1 - PZ0), WOOD, 0, FL + .006, (PZ0 + PZ1) / 2, g, false).rotation.x = -PI / 2;
  for (let i = 0; i < 3; i++) wall(-1.6, 1.6, PZ1 + i * .33, PZ1 + (i + 1) * .33, 0, FL - i * .17 - .17 + .001, std(0xd8d2c4, { r: .9 }), { collide: false, occl: false });
  const posts = [-PX + .15, -7, -3.5, -1.75, 1.75, 3.5, 7, PX - .15];
  for (const x of posts) { box(.22, 3.3, .22, TRIM, x, FL + 1.65, PZ1 - .15, g); circ(x, PZ1 - .15, .2); }
  // railings (gap at the steps)
  const rail = (x0, x1, z0, z1) => {
    const a = new V(x0, 0, z0), b = new V(x1, 0, z1), len = a.distanceTo(b), mid = a.clone().add(b).multiplyScalar(.5), ang = Math.atan2(b.x - a.x, b.z - a.z);
    const r = new THREE.Group(); r.position.set(mid.x, FL, mid.z); r.rotation.y = ang; g.add(r);
    box(.1, .08, len, TRIM, 0, .95, 0, r, false); box(.08, .06, len, TRIM, 0, .12, 0, r, false);
    for (let k = .2; k < len; k += .26) box(.05, .8, .05, TRIM, 0, .53, -len / 2 + k, r, false);
    // garland + bulbs along the top rail
    const gar = mesh(new THREE.CylinderGeometry(.09, .09, len, 6), WREATH, 0, 1.03, 0, r, false); gar.rotation.x = PI / 2;
    stringLights(r, new V(0, 1.08, -len / 2), new V(0, 1.08, len / 2), .3, 'multi', .08);
    if (Math.abs(x1 - x0) > .1) col((x0 + x1) / 2, z0, Math.abs(x1 - x0) / 2, .1); else col(x0, (z0 + z1) / 2, .1, Math.abs(z1 - z0) / 2);
  };
  rail(-PX + .15, -1.75, PZ1 - .15, PZ1 - .15); rail(1.75, PX - .15, PZ1 - .15, PZ1 - .15);
  rail(-PX + .15, -PX + .15, PZ0 + .1, PZ1 - .15); rail(PX - .15, PX - .15, PZ0 + .1, PZ1 - .15);
  // porch roof (hidden while you're inside)
  const b0 = bulbs.length;
  { const pr = new THREE.Group(); pr.position.set(0, FL + 3.3, (PZ0 + PZ1) / 2 + .1); pr.rotation.x = .16; up.add(pr);
    box(PX * 2 + .5, .16, PZ1 - PZ0 + .7, ROOF, 0, .1, 0, pr); box(PX * 2 + .4, .13, PZ1 - PZ0 + .5, SNOW, 0, .23, 0, pr, false);
    box(PX * 2 + .5, .28, .12, TRIM, 0, -.02, (PZ1 - PZ0) / 2 + .35, pr, false); }
  scallops(g, new V(-PX - .2, FL + 3.1, PZ1 + .4), new V(PX + .2, FL + 3.1, PZ1 + .4), 1.6, 'warm', .25);
  // porch swing bench + rocking chairs (sit-able)
  { const bench = (x, z, rot, wide) => { const b = new THREE.Group(); b.position.set(x, FL, z); b.rotation.y = rot; g.add(b);
      box(wide, .08, .55, WOOD, 0, .45, 0, b); box(wide, .5, .06, WOOD, 0, .75, -.25, b, false); for (const s of [-1, 1]) box(.06, .45, .5, DWOOD, s * wide / 2, .22, 0, b, false);
      box(wide * .55, .2, .35, RED, -wide * .18, .58, -.08, b, false); col(x, z, wide / 2, .3); };
    bench(-5.2, Z1 + .55, 0, 2.2); seat(-5.2, Z1 + .75, FL + .48, 0, 'the porch bench');
    bench(5.2, Z1 + .55, 0, 2.2); seat(5.2, Z1 + .75, FL + .48, 0, 'the porch bench'); }

  /* ---------------- upper floor + roof (in `up`) ---------------- */
  wall(X0, X1, Z0, Z1, CY + .25, UP, CLAP, { parent: up, collide: false });
  box(W + .3, .22, D + .3, TRIM, 0, CY + .16, 0, up, false);
  const uF = face(0, Z1 + .001, 0, up), uB = face(0, Z0 - .001, PI, up), uL = face(X0 - .001, 0, -PI / 2, up), uR = face(X1 + .001, 0, PI / 2, up);
  for (const x of [-7.6, -4.4, 0, 4.4, 7.6]) winOut(uF, x, CY + 1.65, 1.1, 1.5, { lights: x === 0, wr: true });
  for (const x of [-5, 0, 5]) winOut(uB, x, CY + 1.65, 1.1, 1.5);
  for (const z of [-3, 3]) { winOut(uL, z, CY + 1.65, 1.1, 1.5); winOut(uR, z, CY + 1.65, 1.1, 1.5); }
  // side-gable roof with front dormers
  { const ov = .5, a = Math.atan2(RH, D / 2), Lr = Math.hypot(D / 2, RH) + ov;
    const sh = new THREE.Shape([new THREE.Vector2(-D / 2, 0), new THREE.Vector2(D / 2, 0), new THREE.Vector2(0, RH)]);
    const pg = new THREE.ExtrudeGeometry(sh, { depth: W, bevelEnabled: false }); pg.translate(0, 0, -W / 2); pg.rotateY(PI / 2);
    const gab = mesh(pg, CLAP, 0, UP, 0, up); occ.push(gab);
    for (const s of [-1, 1]) {
      const c = new V(0, UP + RH / 2, s * D / 4).add(new V(0, -Math.sin(a), s * Math.cos(a)).multiplyScalar(ov / 2)).add(new V(0, Math.cos(a) * .09, s * Math.sin(a) * .09));
      const slab = box(W + ov * 2, .2, Lr, ROOF, 0, c.y, c.z, up); slab.rotation.x = s * a; occ.push(slab);
      const sn = box(W + ov * 2 - .1, .16, Lr * .95, SNOW, 0, c.y + Math.cos(a) * .17, c.z + s * Math.sin(a) * .17, up, false); sn.rotation.x = s * a;
    }
    const eY = UP - Math.sin(a) * ov;
    scallops(up, new V(X0 - ov, eY - .05, Z1 + Math.cos(a) * ov), new V(X1 + ov, eY - .05, Z1 + Math.cos(a) * ov), 1.5, 'warm', .22);
    stringLights(up, new V(X0 - .2, UP + .1, Z1 + .2), new V(X0 - .2, UP + RH + .1, 0), .3, 'warm', 0);
    stringLights(up, new V(X1 + .2, UP + .1, Z1 + .2), new V(X1 + .2, UP + RH + .1, 0), .3, 'warm', 0);
    for (const dx of [-5.5, 0, 5.5]) {
      const dg = new THREE.Group(); dg.position.set(dx, UP + RH * .28, D / 4 + .2); up.add(dg);
      box(1.7, 1.5, 1.8, CLAP, 0, .55, 0, dg); const dr = new THREE.Mesh(new THREE.ConeGeometry(1.4, .9, 4, 1), ROOF); dr.rotation.y = PI / 4; dr.position.y = 1.75; dr.scale.z = 1.1; dg.add(dr);
      const dsn = new THREE.Mesh(new THREE.ConeGeometry(1.05, .55, 4, 1), SNOW); dsn.rotation.y = PI / 4; dsn.position.y = 1.95; dg.add(dsn);
      dg.updateMatrixWorld(true); const df = face(0, .91, 0, dg); winOut(df, 0, .6, .7, .85, { lights: true, shut: false });
    }
    // chimney (left) + cupola
    box(1.1, 4.2, 1.1, std(0x8d4b3c, { r: .9 }), X0 + 2, UP + 2.4, -1.8, up); box(1.3, .2, 1.3, std(0x6d6870), X0 + 2, UP + 4.55, -1.8, up, false);
    const cup = new THREE.Group(); cup.position.set(2.5, UP + RH - .2, 0); up.add(cup);
    box(1.2, 1.1, 1.2, TRIM, 0, .55, 0, cup); for (const s of [-1, 1]) { const w = new THREE.Mesh(PLANE, glow(1.4, 1.0, .5)); w.scale.set(.6, .6, 1); w.position.set(0, .6, s * .61); if (s < 0) w.rotation.y = PI; cup.add(w); }
    const cr = new THREE.Mesh(new THREE.ConeGeometry(1.05, .9, 4), ROOF); cr.rotation.y = PI / 4; cr.position.y = 1.55; cup.add(cr);
    // a little copper dragonfly weathervane
    const vane = dyn(new THREE.Group()); vane.position.set(0, 2.1, 0); cup.add(vane);
    mesh(new THREE.CylinderGeometry(.02, .02, .6, 6), BRASS, 0, 0, 0, vane, false);
    const body = mesh(new THREE.CapsuleGeometry(.04, .5, 4, 8), std(0x3f8f7e, { r: .4, m: .6 }), 0, .32, 0, vane, false); body.rotation.z = PI / 2;
    for (const s of [-1, 1]) for (const k of [-1, 1]) { const wg = mesh(SPHERE, std(0x9fd6c8, { r: .3, m: .5 }), k * .06, .34, s * .18, vane, false); wg.scale.set(.06, .01, .17); }
    INN_VANE.v = vane;
  }
  const upperBulbs = bulbs.slice(b0);

  /* ---------------- sign out front ---------------- */
  const sign = new THREE.Group(); sign.position.copy(L(-6.4, 0, Z1 + 12.5)); sign.rotation.y = ROT + .35; scene.add(sign);
  { mesh(new THREE.CylinderGeometry(.09, .1, 3.2, 8), TRIM, -1.35, 1.6, 0, sign); mesh(new THREE.CylinderGeometry(.09, .1, 3.2, 8), TRIM, 1.35, 1.6, 0, sign);
    box(3.0, .12, .12, TRIM, 0, 3.05, 0, sign, false);
    const tex = canvasTex(1024, 512, (x, w, h) => {
      x.fillStyle = '#1f3b33'; x.beginPath(); x.roundRect(8, 8, w - 16, h - 16, 40); x.fill();
      x.strokeStyle = '#e8cf8a'; x.lineWidth = 10; x.beginPath(); x.roundRect(34, 34, w - 68, h - 68, 26); x.stroke();
      x.fillStyle = '#f4e6c3'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = '600 112px "SH Title", Fraunces, serif'; x.fillText('Dragonfly Inn', w / 2, h * .42);
      x.font = '800 40px Nunito'; x.letterSpacing = '12px'; x.fillText('ROOMS · FIRESIDE · KITCHEN', w / 2, h * .74); x.letterSpacing = '0px';
      // dragonfly
      x.save(); x.translate(w / 2, h * .16); x.fillStyle = '#9fd6c8'; for (const s of [-1, 1]) for (const k of [-1, 1]) { x.beginPath(); x.ellipse(s * 34, k * 8, 32, 9, s * k * .25, 0, PI * 2); x.fill(); } x.fillStyle = '#e8cf8a'; x.fillRect(-4, -18, 8, 42); x.beginPath(); x.arc(0, -20, 7, 0, PI * 2); x.fill(); x.restore();
    });
    const hang = dyn(new THREE.Group()); hang.position.set(0, 2.98, 0); sign.add(hang); INN_VANE.sign = hang;
    for (const s of [-1, 1]) box(.03, .3, .03, DARK, s * 1.1, -.15, 0, hang, false);
    box(2.5, 1.3, .08, std(0x1f3b33), 0, -.95, 0, hang);
    signMesh(tex, 2.4, 1.2, hang, 0, -.95, .05, .5); const back = signMesh(tex, 2.4, 1.2, hang, 0, -.95, -.05, .5); back.rotation.y = PI;
    box(2.6, .1, .14, SNOW, 0, -.27, 0, hang, false);
    stringLights(sign, new V(-1.35, 3.15, .1), new V(1.35, 3.15, .1), .22, 'warm', .12);
    const sp = sign.position; colliders.push({ type: 'circle', x: sp.x + Math.cos(sign.rotation.y) * -1.35, z: sp.z - Math.sin(sign.rotation.y) * -1.35, r: .2 }, { type: 'circle', x: sp.x + Math.cos(sign.rotation.y) * 1.35, z: sp.z - Math.sin(sign.rotation.y) * 1.35, r: .2 }); }

  /* ---------------- lobby ---------------- */
  // front desk (guest stands on the -x side)
  const DX = 2.5, DZ0 = -4.6, DZ1 = -.8;
  { const dk = new THREE.Group(); g.add(dk);
    box(.75, 1.1, DZ1 - DZ0, DWOOD, DX, FL + .55, (DZ0 + DZ1) / 2, dk); box(.95, .07, DZ1 - DZ0 + .2, WOOD, DX - .08, FL + 1.13, (DZ0 + DZ1) / 2, dk, false);
    for (let z = DZ0 + .45; z < DZ1; z += .9) box(.02, .8, .7, std(0x4a2f1f), DX - .385, FL + .55, z, dk, false);
    col(DX, (DZ0 + DZ1) / 2, .45, (DZ1 - DZ0) / 2 + .1);
    // brass desk lamp with a green shade
    mesh(new THREE.CylinderGeometry(.02, .02, .45, 6), BRASS, DX, FL + 1.38, DZ0 + .5, g, false);
    mesh(new THREE.CylinderGeometry(.1, .22, .16, 14, 1, true), std(0x2f6a4a, { r: .4, e: 0x1a4a30, ei: .6 }), DX, FL + 1.6, DZ0 + .5, g, false);
    lightSpots.push({ pos: L(DX - .6, FL + 1.8, DZ0 + .7), color: 0xffd9a0, int: 5 });
    // poinsettia
    mesh(new THREE.CylinderGeometry(.13, .1, .18, 10), std(0xb8862f), DX, FL + 1.25, DZ1 - .35, g, false);
    for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; const lf = mesh(SPHERE, std(i % 3 ? 0xc0262d : 0x1d4a2c, { r: .7 }), DX + Math.cos(a) * .14, FL + 1.42, DZ1 - .35 + Math.sin(a) * .14, g, false); lf.scale.set(.12, .03, .07); lf.rotation.y = -a; }
    // key cubbies on the wall behind
    const kb = new THREE.Group(); kb.position.set(3.93, 0, (DZ0 + DZ1) / 2); kb.rotation.y = -PI / 2; g.add(kb);
    box(2.6, 1.3, .14, DWOOD, 0, FL + 2.0, 0, kb, false);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { box(.36, .34, .06, std(0x3a2416), -1.05 + c * .42, FL + 1.58 + r * .42, .06, kb, false); if (rand() < .7) box(.05, .14, .03, BRASS, -1.05 + c * .42, FL + 1.55 + r * .42, .1, kb, false); }
  }
  // the bell + guest book (separate so scenes can animate them)
  const bell = dyn(new THREE.Group()); bell.position.copy(L(DX - .2, FL + 1.17, -2.0)); scene.add(bell);
  mesh(new THREE.CylinderGeometry(.11, .12, .03, 16), DARK, 0, .015, 0, bell, false);
  mesh(new THREE.SphereGeometry(.1, 16, 8, 0, PI * 2, 0, PI / 2), BRASS, 0, .03, 0, bell, false);
  const plunger = mesh(new THREE.CylinderGeometry(.012, .012, .06, 6), BRASS, 0, .15, 0, bell, false); bell.userData.plunger = plunger;
  const book = dyn(new THREE.Group()); book.position.copy(L(DX - .2, FL + 1.17, -3.2)); book.rotation.y = ROT + PI / 2 + .15; scene.add(book);
  box(.66, .02, .44, RED, 0, 0, 0, book, false);
  for (const s of [-1, 1]) { const pg = box(.31, .03, .41, std(0xf6efdc), s * .16, .02, 0, book, false); pg.rotation.z = s * -.04; }
  // the pages are one canvas so scenes can write on them (see interaction.js)
  const pageCv = document.createElement('canvas'); pageCv.width = 1024; pageCv.height = 680;
  const pageTex = new THREE.CanvasTexture(pageCv); pageTex.colorSpace = THREE.SRGBColorSpace; pageTex.anisotropy = 4;
  const pages = mesh(new THREE.PlaneGeometry(.62, .41), new THREE.MeshStandardMaterial({ map: pageTex, roughness: .9, emissive: 0xffffff, emissiveMap: pageTex, emissiveIntensity: .04 }), 0, .04, 0, book, false);
  pages.rotation.set(-PI / 2, 0, PI);
  const pen = dyn(new THREE.Group()); book.add(pen); pen.position.set(.25, .05, .1);
  mesh(new THREE.CylinderGeometry(.009, .006, .2, 8), std(0x1c1e26, { r: .3, m: .4 }), 0, 0, 0, pen, false).rotation.x = PI / 2;
  mesh(new THREE.CylinderGeometry(.0095, .0095, .03, 8), BRASS, 0, 0, -.07, pen, false).rotation.x = PI / 2;
  book.userData = { pageCv, pageTex, pen, dynamic: true,
    /** Draw the open book: welcome page on the left, the latest signatures on the right. `partial` writes the last line part-way. */
    draw(entries, partial = 1) {
      const x = pageCv.getContext('2d'), W2 = pageCv.width, H2 = pageCv.height;
      x.fillStyle = '#ece0c2'; x.fillRect(0, 0, W2, H2);
      const gr = x.createLinearGradient(W2 / 2 - 40, 0, W2 / 2 + 40, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.5, 'rgba(90,60,30,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(W2 / 2 - 40, 0, 80, H2);
      x.strokeStyle = 'rgba(80,110,160,.25)'; x.lineWidth = 2; for (let y = 162; y < H2 - 30; y += 82) { x.beginPath(); x.moveTo(40, y); x.lineTo(W2 / 2 - 40, y); x.moveTo(W2 / 2 + 40, y); x.lineTo(W2 - 40, y); x.stroke(); }
      x.fillStyle = '#7d2430'; x.textAlign = 'center'; x.font = '400 62px "SH Title", "Cormorant Garamond", serif'; x.fillText('Guests', W2 / 4, 100);
      x.fillStyle = '#2a1c14'; x.font = 'italic 600 46px "Cormorant Garamond", Fraunces, serif';
      ['Welcome to the', 'Dragonfly Inn.', 'Stay warm,', 'take a cookie.', '— A.'].forEach((l, i) => x.fillText(l, W2 / 4, 210 + i * 78));
      x.textAlign = 'left'; const list = entries.slice(-3);
      list.forEach((e, i) => { const last = i === list.length - 1, note = e.note ? '“' + e.note + '”' : '', total = e.name.length + note.length;
        const n = last ? Math.ceil(total * partial) : total, nameT = e.name.slice(0, n), noteT = note.slice(0, Math.max(0, n - e.name.length));
        x.fillStyle = last ? '#14204a' : '#2a1c14'; let sz = 56; do { x.font = `italic 600 ${sz}px "Cormorant Garamond", Fraunces, serif`; sz -= 2; } while (x.measureText(e.name).width > W2 / 2 - 110 && sz > 24);
        x.fillText(nameT, W2 / 2 + 60, 150 + i * 165);
        sz = 38; do { x.font = `italic 400 ${sz}px "Cormorant Garamond", Fraunces, serif`; sz -= 2; } while (x.measureText(note).width > W2 / 2 - 130 && sz > 18);
        x.fillStyle = last ? '#2a3a6a' : '#4a3a2a'; x.fillText(noteT, W2 / 2 + 90, 150 + i * 165 + 60); });
      if (!list.length) { x.fillStyle = 'rgba(58,42,32,.45)'; x.font = 'italic 400 36px "Cormorant Garamond", serif'; x.fillText('(nobody yet tonight)', W2 / 2 + 70, 140); }
      pageTex.needsUpdate = true;
    },
    /** Where on the right-hand page line i sits, in the book's local space (for the pen). */
    lineAt(i, k) { const u = (W2x(i, k)), v = (150 + Math.min(i, 2) * 165 + (k > .5 ? 50 : 0)) / 680; return new V(-(u - .5) * .62, .055, -(v - .5) * .41 + .02); },
  };
  function W2x(i, k) { return (512 + 60 + k * 380) / 1024; }
  // staircase along the back wall up to a landing (the floor above is the ceiling you see inside)
  { const st = new THREE.Group(); g.add(st);
    const SZ = Z0 + T + .6, RUN = .3, RISE = .3, N = 12, X0S = -2.75;
    const RUNNER = std(0x7d2430, { r: .9 }), PAINT = std(0xf3efe6, { r: .7 });
    for (let i = 0; i < N; i++) { const x = X0S + i * RUN, h = FL + (i + 1) * RISE;
      box(RUN + .04, .05, 1.2, WOOD, x, h - .025, SZ, st);                              // tread
      box(.03, RISE, 1.12, PAINT, x - RUN / 2 + .02, h - RISE / 2 - .03, SZ, st, false);  // riser
      box(RUN + .02, .012, .62, RUNNER, x, h + .002, SZ, st, false);                     // carpet runner
      box(.02, RISE, .62, RUNNER, x - RUN / 2 + .03, h - RISE / 2, SZ, st, false);
      box(.025, .025, .62, GOLD, x - RUN / 2 + .04, h - .01, SZ, st, false); }           // brass stair rods
    // the closed side of the stair (a painted stringer wall with a panel moulding)
    { const sh = new THREE.Shape([new THREE.Vector2(X0S - RUN / 2, 0), new THREE.Vector2(X0S - RUN / 2 + N * RUN, 0), new THREE.Vector2(X0S - RUN / 2 + N * RUN, N * RISE), new THREE.Vector2(X0S - RUN / 2, RISE * .6)]);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: .08, bevelEnabled: false }); const w = mesh(geo, PAINT, 0, FL, SZ + .6, st); w.receiveShadow = true;
      for (let i = 1; i < 4; i++) { const x0 = X0S + (i - 1) * RUN * 4 + .1; box(RUN * 3.4, RISE * 3.2 * i * .45 + .2, .02, std(0xe6dfd0, { r: .7 }), x0 + RUN * 1.7, FL + .5 + (i - 1) * .55, SZ + .69, st, false); } }
    // balusters, handrail and newel post
    const railH = .95, xs = X0S - RUN / 2, xe = X0S - RUN / 2 + N * RUN;
    for (let i = 0; i < N; i++) { const x = X0S + i * RUN, h = FL + (i + 1) * RISE; for (const dx of [-.07, .07]) mesh(new THREE.CylinderGeometry(.018, .022, railH, 6), PAINT, x + dx, h + railH / 2, SZ + .55, st, false); }
    const ra = new V(xs - .05, FL + RISE + railH + .05, SZ + .55), rb = new V(xe, FL + N * RISE + railH, SZ + .55);
    mesh(cylBetween(ra, rb, .05, .05), DWOOD, 0, 0, 0, st, false);
    mesh(new THREE.BoxGeometry(.2, 1.35, .2), PAINT, xs - .05, FL + .68, SZ + .55, st); mesh(new THREE.BoxGeometry(.26, .08, .26), DWOOD, xs - .05, FL + 1.39, SZ + .55, st, false); mesh(SPHERE, DWOOD, xs - .05, FL + 1.5, SZ + .55, st, false).scale.setScalar(.09);
    // greenery wrapped down the rail with a few warm lights
    for (let k = 0; k <= 16; k++) { const p = ra.clone().lerp(rb, k / 16); mesh(SPHERE, WREATH, p.x, p.y + .02, p.z, st, false).scale.set(.1, .08, .08); if (k % 2 === 0) addBulb(g.localToWorld(p.clone().add(new V(0, .05, .06))), 'warm', { s: .75 }); }
    box(.22, .18, .05, BOWRED, xs - .05, FL + 1.2, SZ + .66, st, false);
    // landing at the top with its own railing (so the stairs go somewhere)
    const LX0 = xe, LX1 = 3.95, LY = FL + N * RISE;
    box(LX1 - LX0, .25, 1.2, WOOD, (LX0 + LX1) / 2, LY - .125, SZ, st); box(LX1 - LX0, .25, .04, PAINT, (LX0 + LX1) / 2, LY - .125, SZ + .62, st, false);
    for (let x = LX0 + .12; x < LX1; x += .15) mesh(new THREE.CylinderGeometry(.018, .022, railH, 6), PAINT, x, LY + railH / 2, SZ + .55, st, false);
    box(LX1 - LX0, .07, .1, DWOOD, (LX0 + LX1) / 2, LY + railH, SZ + .55, st, false);
    // a small table with a lamp on the landing
    box(.5, .5, .35, DWOOD, LX1 - .5, LY + .25, SZ - .3, st, false); mesh(new THREE.CylinderGeometry(.1, .16, .22, 12), std(0xf2e6c8, { e: 0xffc070, ei: .6 }), LX1 - .5, LY + .66, SZ - .3, st, false);
    lightSpots.push({ pos: L(LX1 - .5, LY + .9, SZ), color: 0xffd2a0, int: 5 });
    col(-.6, SZ + .05, 2.3, .65); }
  // bench + coat rack by the door
  { box(1.6, .08, .45, WOOD, -2.0, FL + .45, Z1 - .6, g); box(1.6, .45, .05, WOOD, -2.0, FL + .68, Z1 - .38, g, false); col(-2.0, Z1 - .6, .8, .25); seat(-2.0, Z1 - .75, FL + .48, PI, 'the lobby bench');
    mesh(new THREE.CylinderGeometry(.04, .05, 1.8, 8), DWOOD, 1.9, FL + .9, Z1 - .5, g, false); for (let i = 0; i < 4; i++) { const a = i * PI / 2; mesh(new THREE.CylinderGeometry(.02, .02, .3, 6), BRASS, 1.9 + Math.cos(a) * .12, FL + 1.75, Z1 - .5 + Math.sin(a) * .12, g, false).rotation.set(Math.sin(a) * .9, 0, -Math.cos(a) * .9); }
    mesh(new THREE.CapsuleGeometry(.14, .5, 4, 8), RED, 2.05, FL + 1.3, Z1 - .5, g, false); mesh(new THREE.CapsuleGeometry(.12, .38, 4, 8), std(0x2b3a5a), 1.75, FL + 1.35, Z1 - .45, g, false);
    circ(1.9, Z1 - .5, .3); }
  // chandelier
  { const ch = new THREE.Group(); ch.position.set(0, CY - .9, 1); up.add(ch);
    mesh(new THREE.CylinderGeometry(.015, .015, .9, 6), BRASS, 0, .45, 0, ch, false); mesh(new THREE.TorusGeometry(.5, .03, 6, 24), BRASS, 0, 0, 0, ch, false).rotation.x = PI / 2;
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; const p = new V(Math.cos(a) * .5, .12, Math.sin(a) * .5); mesh(new THREE.CylinderGeometry(.025, .025, .12, 6), std(0xf6efe0), p.x, .06, p.z, ch, false); const cp = mesh(SPHERE, glow(2.2, 1.6, .8), p.x, .16, p.z, ch, false); cp.scale.setScalar(.04); } }
  lightSpots.push({ pos: L(0, CY - .6, 1), color: 0xffd2a0, int: 11 });
  // big rug
  { const rug = mesh(new THREE.PlaneGeometry(3.4, 4.6), new THREE.MeshStandardMaterial({ roughness: 1, map: canvasTex(128, 192, (x, w, h) => { x.fillStyle = '#7a2a30'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e3c98e'; x.lineWidth = 6; x.strokeRect(10, 10, w - 20, h - 20); x.strokeStyle = '#2f5a45'; x.lineWidth = 4; x.strokeRect(22, 22, w - 44, h - 44); x.fillStyle = '#e3c98e'; x.beginPath(); x.ellipse(w / 2, h / 2, 26, 40, 0, 0, PI * 2); x.fill(); }) }), 0, FL + .012, 2.6, g, false); rug.rotation.x = -PI / 2; rug.receiveShadow = true; }

  /* ---------------- sitting room (left): fireplace, armchairs, tree ---------------- */
  const FPX = X0 + T + .45;                                                                   // fireplace front face
  const fire = { flames: [], light: null, glowM: null };
  { // a real opening: back, two jambs and a lintel in stone, a sooty firebox inside
    const STONE2 = std(0xa09488, { r: .95 }), SOOT = std(0x1a100c, { r: 1 }), bx = X0 + T, fx = FPX + .45;   // back wall face, front face
    box(.2, 2.6, 2.8, STONE2, bx + .1, FL + 1.3, 0, g);
    for (const s of [-1, 1]) box(fx - bx - .2, 2.6, .65, STONE2, (bx + .2 + fx) / 2, FL + 1.3, s * 1.075, g);
    box(fx - bx - .2, 1.5, 1.5, STONE2, (bx + .2 + fx) / 2, FL + 1.85, 0, g);
    box(.02, 1.1, 1.5, SOOT, bx + .21, FL + .55, 0, g, false); for (const s of [-1, 1]) box(fx - bx - .2, 1.1, .02, SOOT, (bx + .2 + fx) / 2, FL + .55, s * .74, g, false);
    box(fx - bx - .2, .02, 1.5, SOOT, (bx + .2 + fx) / 2, FL + 1.09, 0, g, false); box(fx - bx - .2, .03, 1.5, std(0x2a2522), (bx + .2 + fx) / 2, FL + .015, 0, g, false);
    // andirons
    for (const s of [-1, 1]) { box(.5, .05, .05, DARK, FPX - .05, FL + .1, s * .45, g, false); box(.05, .25, .05, DARK, FPX + .2, FL + .18, s * .45, g, false); }
    col(X0 + T + .45, 0, .45, 1.4);
    box(1.1, .14, 3.2, DWOOD, FPX + .1, FL + 2.0, 0, g, false);                                // mantel
    box(.6, .06, 1.8, std(0x3a3a3a), FPX + .75, FL + .03, 0, g, false);                         // hearth
    for (const zz of [-.35, 0, .35]) { const lg = mesh(new THREE.CylinderGeometry(.08, .08, .9, 7), std(0x4a2e1e), FPX + .25, FL + .14, zz * .4, g, false); lg.rotation.x = PI / 2; lg.rotation.y = zz * 1.2; }
    const FLAME = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, .55, .1), transparent: true, opacity: .9 });
    const CORE = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 1.15, .3) });
    for (const [zz, s] of [[-.32, .62], [0, .85], [.3, .66], [.12, .48], [-.15, .48]]) { const f = dyn(mesh(new THREE.ConeGeometry(.12 * s, .55 * s, 7), zz === 0 ? CORE : FLAME, FPX + .28, FL + .3 + .27 * s, zz, g, false)); f.userData.base = .3 + .27 * s; f.userData.s = s; f.castShadow = false; fire.flames.push(f); }
    const fg = new THREE.Mesh(PLANE, new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (x, w, h) => { const gr = x.createRadialGradient(32, 40, 0, 32, 40, 32); gr.addColorStop(0, 'rgba(255,170,80,.9)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    fg.scale.set(2.4, 1.8, 1); fg.position.set(FPX + .5, FL + .7, 0); fg.rotation.y = PI / 2; g.add(fg); fire.glowM = dyn(fg);
    lightSpots.push({ pos: L(FPX + 1.3, FL + 1.0, 0), color: 0xff9a48, int: 16 });
    // mantel: garland, candles, stockings? no — a row of nutcracker-ish candles and a clock
    const garA = new V(FPX + .55, FL + 2.08, -1.55), garB = new V(FPX + .55, FL + 2.08, 1.55);
    scallops(g, garA, garB, .78, 'warm', .2, .16); const gm = mesh(cylBetween(garA, garB, .08, .08), WREATH, 0, 0, 0, g, false);
    for (const zz of [-1.1, -.8, .8, 1.1]) { box(.08, .3, .08, std(0xf5efe0), FPX + .25, FL + 2.22, zz, g, false); const p = L(FPX + .25, FL + 2.42, zz); addBulb(p, 'warm', { s: 1.1, mode: 2 }); }
    box(.18, .4, .32, DWOOD, FPX + .2, FL + 2.27, 0, g, false); const clk = mesh(new THREE.CircleGeometry(.11, 16), std(0xf4efe2), FPX + .3, FL + 2.3, 0, g, false); clk.rotation.y = PI / 2;
    // painting above
    const pt = mesh(PLANE, new THREE.MeshStandardMaterial({ roughness: .8, map: canvasTex(160, 110, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a3b66'); gr.addColorStop(1, '#c9a87a'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = '#e8f0ff'; x.beginPath(); x.moveTo(0, h * .7); x.quadraticCurveTo(w * .4, h * .5, w, h * .75); x.lineTo(w, h); x.lineTo(0, h); x.fill(); x.fillStyle = '#f0cf6e'; x.fillRect(w * .55, h * .48, 26, 18); x.fillStyle = '#1d4a2c'; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(10 + i * 14, h * .72); x.lineTo(16 + i * 14, h * .45); x.lineTo(22 + i * 14, h * .72); x.fill(); } }) }), X0 + T + .06, FL + 3.0, 0, g, false);
    pt.scale.set(1.7, 1.15, 1); pt.rotation.y = PI / 2; box(.06, 1.3, 1.85, GOLD, X0 + T + .03, FL + 3.0, 0, g, false); }
  // armchairs facing the fire + a sofa
  const chair = (x, z, rot, cush) => { const c = new THREE.Group(); c.position.copy(L(x, FL, z)); c.rotation.y = ROT + rot; scene.add(c);
    box(.9, .42, .85, cush, 0, .21, 0, c); box(.9, .85, .2, cush, 0, .62, -.35, c); for (const s of [-1, 1]) box(.16, .62, .85, cush, s * .45, .31, 0, c);
    box(.72, .12, .62, std(0xf1e6cc), 0, .48, .05, c, false); circ(x, z, .5); return c; };
  chair(-7.6, -2.0, -.7, std(0x2f5a45, { r: .9 })); seat(-7.6, -2.0, FL + .52, -.7, 'the armchair by the fire');
  chair(-7.6, 2.0, -2.44, std(0x7a2a30, { r: .9 })); seat(-7.6, 2.0, FL + .52, -2.44, 'the armchair by the fire');
  { const so = new THREE.Group(); so.position.copy(L(-4.6, FL, 0)); so.rotation.y = ROT - PI / 2; scene.add(so); const cm = std(0xd8c7a0, { r: .95 });
    box(2.4, .42, .9, cm, 0, .21, 0, so); box(2.4, .8, .22, cm, 0, .6, -.36, so); for (const s of [-1, 1]) box(.2, .6, .9, cm, s * 1.2, .3, 0, so);
    for (const s of [-1, 1]) box(.5, .4, .14, s < 0 ? RED : std(0x2f5a45), s * .75, .66, -.2, so, false).rotation.x = -.25;
    col(-4.6, 0, .45, 1.2); seat(-4.6, .6, FL + .5, -PI / 2, 'the sofa'); }
  // coffee table with a tray of mugs
  box(.7, .38, 1.3, DWOOD, -6.0, FL + .19, 0, g); col(-6.0, 0, .35, .65);
  for (const zz of [-.3, .1]) { mesh(new THREE.CylinderGeometry(.06, .05, .12, 10), std(0xf4efe6), -6.0, FL + .44, zz, g, false); }
  // the sitting-room tree (front-left corner)
  const TREEP = L(-8.3, FL, 4.6);
  const ornaments = dyn(new THREE.Group()); ornaments.position.copy(TREEP); scene.add(ornaments);
  { const t = new THREE.Group(); t.position.copy(TREEP); scene.add(t);
    mesh(new THREE.CylinderGeometry(.35, .3, .35, 10), BOWRED, 0, .17, 0, t);
    mesh(new THREE.CylinderGeometry(.08, .1, .5, 6), std(0x4a2e1e), 0, .5, 0, t, false);
    for (let i = 0; i < 4; i++) mesh(new THREE.ConeGeometry(1.2 - i * .24, 1.1, 9), std(0x1e4a33, { r: .9, flat: true }), 0, .95 + i * .62, 0, t);
    const st = mesh(new THREE.OctahedronGeometry(.16), glow(2.6, 2.0, .7), 0, 3.4, 0, t, false); st.scale.y = 1.3;
    for (let i = 0; i < 70; i++) { const k = i / 70, y = .7 + k * 2.55, r = (1.15 - k * .95) * 1.02, a = k * PI * 2 * 6; addBulb(new V(TREEP.x + Math.cos(a) * r, TREEP.y + y, TREEP.z + Math.sin(a) * r), 'multi', { s: .85 }); }
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + .4; box(.4, .3, .4, pick([BOWRED, std(0x2f5a45), GOLD, std(0x3b5a9a)]), Math.cos(a) * .9, .15, Math.sin(a) * .9, t); }
    circ(-8.3, 4.6, 1.1); }
  // reading lamp + bookcase on the back wall of the sitting room
  { box(2.4, 2.4, .5, DWOOD, -7.2, FL + 1.2, Z0 + T + .25, g); col(-7.2, Z0 + T + .25, 1.2, .25);
    const bt = canvasTex(256, 64, (x, w, h) => { x.fillStyle = '#2a1d16'; x.fillRect(0, 0, w, h); const cols = ['#8c2b2b', '#2f5d48', '#2d4a73', '#c9a24a', '#e9e1cf', '#6b3a5a']; for (let xx = 2; xx < w - 6;) { const bw = 6 + rand() * 9, bh = h * (.62 + rand() * .35); x.fillStyle = pick(cols); x.fillRect(xx, h - bh, bw, bh); xx += bw + 1; } });
    for (let r = 0; r < 4; r++) { const sh = mesh(PLANE, new THREE.MeshStandardMaterial({ map: bt, roughness: .8 }), -7.2, FL + .35 + r * .55, Z0 + T + .51, g, false); sh.scale.set(2.2, .48, 1); } }

  /* ---------------- kitchen (right) ---------------- */
  const KX = 7.0;
  const kitchen = {};
  { // back counter run with the range in the middle
    const bz = Z0 + T + .4;
    box(5.4, .95, .8, std(0xe9e3d3), KX, FL + .47, bz, g); box(5.5, .06, .86, std(0x3a3a40, { r: .4 }), KX, FL + .97, bz + .02, g, false); col(KX, bz, 2.75, .45);
    for (let x = KX - 2.4; x <= KX + 2.4; x += .8) box(.7, .75, .02, std(0xdcd5c3), x, FL + .45, bz + .41, g, false);
    box(1.6, 1.0, .85, std(0x2b2f38, { r: .5, m: .3 }), KX, FL + .5, bz + .03, g, false);                 // range
    box(1.5, .05, .8, std(0x16181d, { r: .5 }), KX, FL + 1.02, bz + .03, g, false);
    box(1.7, .9, .1, std(0x2b2f38, { r: .5, m: .3 }), KX, FL + 1.45, bz - .38, g, false);
    box(1.9, .5, .7, std(0x9aa3ad, { r: .35, m: .7 }), KX, FL + 2.55, bz, g, false);                       // hood
    // three pots
    const pot = (x, z, r, h, colr, lidC) => { const p = dyn(new THREE.Group()); p.position.copy(L(x, FL + 1.05, z)); scene.add(p);
      mesh(new THREE.CylinderGeometry(r, r * .95, h, 18, 1, true), new THREE.MeshStandardMaterial({ color: colr, roughness: .45, metalness: .2, side: THREE.DoubleSide }), 0, h / 2, 0, p, false);
      mesh(new THREE.CircleGeometry(r * .95, 18), std(colr, { r: .45 }), 0, .005, 0, p, false).rotation.x = -PI / 2;
      const food = dyn(new THREE.Group()); food.position.y = h - .05; p.add(food);
      const surf = mesh(new THREE.CircleGeometry(r * .93, 22), std(lidC.surf, { r: .6, e: lidC.surf, ei: .04 }), 0, 0, 0, food, false); surf.rotation.x = -PI / 2;
      for (let i = 0; i < lidC.n; i++) { const a = rand() * PI * 2, rr = Math.sqrt(rand()) * r * .75; const b = mesh(lidC.cube ? new THREE.BoxGeometry(1, 1, 1) : SPHERE, std(pick(lidC.bits), { r: .5 }), Math.cos(a) * rr, .01, Math.sin(a) * rr, food, false); b.scale.setScalar(lidC.size * (.7 + rand() * .6)); b.rotation.set(rand() * 3, rand() * 3, 0); b.userData.ph = rand() * 6; }
      const lid = dyn(new THREE.Group()); lid.position.y = h; lid.userData.h0 = h; p.add(lid);
      mesh(new THREE.CylinderGeometry(r * 1.03, r * 1.03, .03, 18), std(colr, { r: .4, m: .25 }), 0, .015, 0, lid, false); mesh(SPHERE, DARK, 0, .06, 0, lid, false).scale.setScalar(.04);
      for (const s of [-1, 1]) box(.12, .03, .05, DARK, s * (r + .05), h * .8, 0, p, false);
      return { g: p, lid, food, h, top: L(x, FL + 1.05 + h + .1, z) }; };
    kitchen.pots = [pot(KX - .4, bz + .2, .28, .42, 0x7d858f, { surf: 0xc99a52, bits: [0xe8cf86, 0xd9b45e, 0x5f8a3c], n: 22, size: .035, cube: true }),
      pot(KX + .42, bz + .2, .2, .26, 0x9e2b36, { surf: 0x6b3a22, bits: [0xffffff, 0xfbf3e6], n: 9, size: .03, cube: true }),
      pot(KX + .1, bz - .12, .14, .18, 0x4a6ab0, { surf: 0x9a1a2e, bits: [0xc0182e, 0xd8283c, 0x8a1020], n: 16, size: .022 })];
    lightSpots.push({ pos: L(KX, FL + 2.05, bz + .9), color: 0xfff0d6, int: 7 }, { pos: L(KX + 1.6, FL + 2.4, -2.2), color: 0xffe8c8, int: 10 });
    box(1.5, .03, .5, std(0xfff4dc, { e: 0xffe8b0, ei: .6 }), KX, FL + 2.29, bz + .05, g, false);   // light under the hood
    // shelves with jars above the counter
    for (const yy of [2.0, 2.55]) { box(1.4, .05, .3, WOOD, KX - 2.0, FL + yy, Z0 + T + .15, g, false); box(1.4, .05, .3, WOOD, KX + 2.0, FL + yy, Z0 + T + .15, g, false);
      for (let i = 0; i < 4; i++) { const jc = pick([0xd9a54a, 0x9e3b2e, 0xe9e1cf, 0x6b8a4a]); mesh(new THREE.CylinderGeometry(.06, .06, .2, 10), std(jc, { r: .3 }), KX - 2.5 + i * .3, FL + yy + .12, Z0 + T + .15, g, false); mesh(new THREE.CylinderGeometry(.06, .06, .2, 10), std(pick([0xd9a54a, 0x9e3b2e, 0xe9e1cf]), { r: .3 }), KX + 1.5 + i * .3, FL + yy + .12, Z0 + T + .15, g, false); } }
    // fridge on the right wall
    box(.8, 2.0, .8, std(0xe6e2d8, { r: .4 }), X1 - T - .45, FL + 1.0, -3.4, g); box(.03, .7, .04, std(0x9aa3ad, { m: .7 }), X1 - T - .87, FL + 1.3, -3.1, g, false); col(X1 - T - .45, -3.4, .42, .42);
    // island with the cooling rack of cookies
    box(2.8, .95, 1.2, std(0x6a8a9a, { r: .7 }), KX, FL + .47, -.4, g); box(3.0, .07, 1.35, WOOD, KX, FL + .98, -.4, g, false); col(KX, -.4, 1.5, .68);
    box(.9, .02, .6, std(0x9aa3ad, { m: .7 }), KX - .5, FL + 1.03, -.4, g, false);
    kitchen.cookies = [];
    for (let i = 0; i < 12; i++) { const c = dyn(mesh(new THREE.CylinderGeometry(.075, .075, .025, 12), std(0xc98a4a, { r: .9 }), KX - .82 + (i % 4) * .21, FL + 1.055, -.6 + Math.floor(i / 4) * .2, g, false)); mesh(SPHERE, std(0x3a2010), 0, .015, 0, c, false).scale.set(.02, .01, .02); kitchen.cookies.push(c); }
    kitchen.cookieAt = L(KX - .5, FL + 1.1, -.4);
    // rolling pin + flour
    mesh(new THREE.CylinderGeometry(.05, .05, .45, 10), std(0xd9b27a), KX + .7, FL + 1.06, -.5, g, false).rotation.z = PI / 2;
    { const fl = mesh(new THREE.CircleGeometry(.3, 16), std(0xffffff, { r: 1 }), KX + .7, FL + 1.025, -.3, g, false); fl.rotation.x = -PI / 2; }
    // hanging pot rack
    { const rk = new THREE.Group(); rk.position.set(KX, CY - .7, -.4); up.add(rk);
      box(2.2, .05, .05, DARK, 0, 0, -.3, rk, false); box(2.2, .05, .05, DARK, 0, 0, .3, rk, false);
      for (let i = 0; i < 5; i++) { const pp = mesh(new THREE.CylinderGeometry(.12, .1, .14, 12), std(0xb8733a, { r: .3, m: .8 }), -.9 + i * .45, -.3, i % 2 ? .3 : -.3, rk, false); }
    }
    lightSpots.push({ pos: L(KX, CY - .5, -1.2), color: 0xfff0d0, int: 11 });
    // a window over the sink side + a wreath
    const kf = face(X1 - T - .001, 0, -PI / 2); winIn(kf, -3, FL + 1.75, 1.2, 1.6);
  }
  // inside faces of the front windows
  { const fi = face(0, Z1 - T - .021, PI); for (const x of [-7.6, -4.4, 4.4, 7.6]) winIn(fi, -x, FL + 1.75, 1.3, 1.75);
    const bi = face(0, Z0 + T + .021, 0); for (const x of [5]) winIn(bi, x, FL + 1.75, 1.2, 1.6);
    const li = face(X0 + T + .021, 0, PI / 2); for (const z of [3]) winIn(li, -z, FL + 1.75, 1.2, 1.6); }

  /* ---------------- height zones ---------------- */
  heightZones.push((x, z) => {
    const lx = x - HX, lz = z - HZ;
    if (Math.abs(lx) < W / 2 + .1 && lz > -D / 2 && lz <= PZ1) return FL;
    if (Math.abs(lx) < PX && lz > Z1 && lz <= PZ1) return FL;
    if (Math.abs(lx) < 1.6 && lz > PZ1 && lz <= PZ1 + .99) return lz <= PZ1 + .33 ? .33 : lz <= PZ1 + .66 ? .17 : .03;
    return null;
  });

  /* ---------------- outside lights ---------------- */
  lightSpots.push({ pos: L(0, FL + 2.6, Z1 + 1.8), color: 0xffb46a, int: 9 }, { pos: L(-6, FL + 2.6, Z1 + 1.8), color: 0xffb46a, int: 6 }, { pos: L(6, FL + 2.6, Z1 + 1.8), color: 0xffb46a, int: 6 });
  for (const m of occ) occluders.push(m);

  /* ---------------- inside: ceiling + walls stay (shoulder camera) ---------------- */
  const M4 = new THREE.Matrix4(), QI = new THREE.Quaternion(), SV = new V(), idx = new Map();
  function hideBulbs(list, hide) {
    if (!townBulbs) return; if (!idx.size) townBulbs.list.forEach((b, i) => idx.set(b, i));
    for (const b of list) { const i = idx.get(b); if (i === undefined) continue; M4.compose(b.p, QI, SV.setScalar(hide ? 0 : b.s)); townBulbs.im.setMatrixAt(i, M4); }
    townBulbs.im.instanceMatrix.needsUpdate = true;
  }
  const api = {
    group: g, up, w: W, d: D, rot: ROT, FL, CY, L, doors, fire, kitchen, bell, book, ornaments, sign, DX,
    treeAt: TREEP, isIn: false,
    porch: L(0, 0, Z1 + 1.6), deskFront: L(DX - .95, 0, -2.6), fireSeat: L(-7.6, 0, 2.0), stove: L(KX - .1, 0, Z0 + T + 1.5), kitchenDoor: L(4.1, 0, 3.4),
    inside(p) { const q = g.worldToLocal(p.clone()); return Math.abs(q.x) < W / 2 - T && q.z > -D / 2 + T && q.z < D / 2 - T + .05; },
    /** Inside, the ceiling and walls stay up: the shoulder camera works with them (walls push it in). */
    refresh() {
      up.visible = true; hideBulbs(upperBulbs, false);
      for (const m of occ) if (!occluders.includes(m)) occluders.push(m);
    },
  };
  INDOORS.push({ name: 'Inside the Dragonfly Inn', inside: p => api.inside(p), toast: '🕯️ The Dragonfly Inn · fire in the sitting room, something simmering in the kitchen' });
  return api;
})();
