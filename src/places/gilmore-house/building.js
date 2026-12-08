// LORELAI'S HOUSE: a walk-in Gilmore house just west of the square, beside the pond and the bridge.
// Positions outside the house were laid out for its first spot east of Main Street; gpos() (core/state.js) moves them.
// Exterior: blue-grey clapboard, a front cross-gable, wraparound porch with lights and garland,
// every front window outlined in warm bulbs, snowy bushes, and the tan Jeep parked in the drive.
// Interior: foyer + staircase, living room, Rory's room (back left, through her door) and the kitchen (back right).
// Inside, the ceiling and walls stay up and the camera goes over the shoulder: see game/indoor-cam.js.
// Anything that moves, hides or animates is marked userData.dynamic so core/optimize.js leaves it unmerged.
import * as THREE from 'three';
import { scene } from '../../core/engine.js';
import { BOWRED, DARK, GLASS_DARK, GLASS_LIT, GLOWTEX, GOLD, PLANE, SNOW, SPHERE, WREATH, box, canvasTex, cylBetween, glow, mesh, std } from '../../core/materials.js';
import { PI, V, pick, rand } from '../../core/utils.js';
import { GILMORE, gpos, INDOORS, SEATS, colliders, heightZones, lightSpots, occluders } from '../../core/state.js';
import { addBulb, bulbs, scallops, stringLights, townBulbs } from '../../core/bulbs.js';
import { LATTICE, wreath } from '../../world/kit.js';
import { clearHills, flat, ROAD, WALK } from '../../world/ground.js';
import { lamp } from '../../world/lamps.js';

const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick2 = (r, arr) => arr[Math.floor(r() * arr.length)];

export const LORELAI = (() => {
  const HX = GILMORE.x, HZ = GILMORE.z, ROT = GILMORE.rot;       // the front faces east, toward the pond
  const W = 12, D = 10, T = .25, FL = .45, CH = 3.4, CY = FL + CH, H = 6.9;
  // The whole house is stretched S times across the floor (heights stay put) so there's room to walk
  // around with the close shoulder camera. Furniture groups are scaled back as they're added, so
  // chairs, the couch, shelves and the tree keep their real proportions and just get more space.
  const S = 1.35;
  const g = new THREE.Group(); g.position.set(HX, 0, HZ); g.rotation.y = ROT; g.scale.set(S, 1, S); scene.add(g);
  const up = new THREE.Group(); up.userData.dynamic = true; up.userData.mergeInside = true; g.add(up); // upper floor + roofs
  { const add = g.add.bind(g);                                      // un-stretch furniture groups as they go in
    g.add = (...os) => { for (const o of os) if (o.isGroup && o !== up && !o.userData.face && !o.userData.keepS) o.scale.set(o.scale.x / S, o.scale.y, o.scale.z / S); return add(...os); }; }
  const dyn = o => { o.userData.dynamic = true; return o; };
  g.updateMatrixWorld(true);
  const occ = [];                                                   // this house's camera occluders
  let KX = 0;                                                        // x offset while building the kitchen (see below)
  const L = (x, y, z) => g.localToWorld(new V(x + KX, y, z));
  const col = (x, z, hw, hd, k = S) => { const c = L(x, 0, z); colliders.push({ type: 'box', x: c.x, z: c.z, hw: hw * k, hd: hd * k, rot: ROT }); };
  const circ = (x, z, r) => { const c = L(x, 0, z); colliders.push({ type: 'circle', x: c.x, z: c.z, r }); };
  const seat = (x, z, h, face, name) => SEATS.push({ pos: L(x, 0, z), h, rot: ROT + face, name });

  /* ---------------- materials ---------------- */
  const rep = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };
  const clapTex = rep(canvasTex(256, 256, (x, w) => { for (let i = 0; i < 8; i++) { const y = i * 32, gr = x.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.8, '#e4e8f0'); gr.addColorStop(1, '#9ea6b8'); x.fillStyle = gr; x.fillRect(0, y, w, 32); } }), 3, 9);
  const CLAP = new THREE.MeshStandardMaterial({ color: 0x8f9fb5, map: clapTex, roughness: .85 });
  const TRIM = std(0xf6f3ec), ROOF = std(0x4a4f5c, { r: .8 }), FOUND = std(0x6d6870, { r: .95 });
  const MINT = std(0xa8c6b0, { r: .9 }), CREAM = std(0xe4d3ae, { r: .9 }), YEL = std(0xe8cf8a, { r: .9 }), BLUEW = std(0xbccbdf, { r: .9 }), CEIL = std(0xf2ece0);
  const woodTex = rep(canvasTex(256, 256, (x, w, h) => { for (let i = 0; i < 8; i++) { const c = 112 + Math.floor(rand() * 34); x.fillStyle = `rgb(${c + 46},${c + 2},${c - 44})`; x.fillRect(0, i * 32, w, 32); x.fillStyle = 'rgba(40,20,10,.4)'; x.fillRect(0, i * 32, w, 2); x.fillRect(rand() * w, i * 32, 2, 32); } for (let k = 0; k < 500; k++) { x.fillStyle = 'rgba(60,30,15,.09)'; x.fillRect(rand() * w, rand() * h, rand() * 46, 1); } }), 4, 4);
  const WOOD = new THREE.MeshStandardMaterial({ map: woodTex, roughness: .55 });
  const tileTex = rep(canvasTex(128, 128, (x) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#dcc78a' : '#f6eed6'; x.fillRect(i * 32, j * 32, 32, 32); } }), 5, 5);
  const carpetTex = rep(canvasTex(64, 64, (x, w, h) => { x.fillStyle = '#7d8aa3'; x.fillRect(0, 0, w, h); for (let k = 0; k < 300; k++) { x.fillStyle = `rgba(255,255,255,${rand() * .08})`; x.fillRect(rand() * w, rand() * h, 1, 1); } }), 6, 6);
  const NIGHT = new THREE.MeshBasicMaterial({ map: canvasTex(64, 96, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0f1834'); gr.addColorStop(1, '#2a3a68'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.75)'; for (let k = 0; k < 26; k++) x.fillRect(rand() * w, rand() * h, 1.5, 1.5); }) });
  const books = canvasTex(512, 128, (x, w, h) => {
    x.fillStyle = '#2a1d16'; x.fillRect(0, 0, w, h);
    const cols = ['#8c2b2b', '#2f5d48', '#2d4a73', '#c9a24a', '#e9e1cf', '#6b3a5a', '#b8622e', '#3d3d48', '#8aa0b8', '#5c7a3a'];
    for (let xx = 2; xx < w - 8;) { const bw = 9 + rand() * 14, bh = h * (.68 + rand() * .3); x.fillStyle = pick(cols); x.fillRect(xx, h - bh, bw, bh); x.fillStyle = 'rgba(255,215,140,.55)'; x.fillRect(xx + 2, h - bh + 10, bw - 4, 2); x.fillRect(xx + 2, h - 14, bw - 4, 2); xx += bw + 1 + (rand() < .1 ? 8 : 0); }
  });
  const BOOKM = [DARK, DARK, DARK, DARK, new THREE.MeshStandardMaterial({ map: books, roughness: .8 }), DARK];
  const mats = (px, nx, pz, nz, top = TRIM, bot = TRIM) => [px, nx, top, bot, pz, nz];

  /** A wall/slab from (x0,y0,z0) to (x1,y1,z1) in house coordinates. */
  function wall(x0, x1, z0, z1, y0, y1, m, { parent = g, collide = true, occl = true } = {}) {
    const me = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
    me.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); me.castShadow = me.receiveShadow = true; parent.add(me);
    if (occl) occ.push(me);
    if (collide) col((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2);
    return me;
  }
  function face(px, pz, rot, parent = g) { const f = new THREE.Group(); f.userData.face = true; f.position.set(px, 0, pz); f.rotation.y = rot; parent.add(f); f.updateMatrixWorld(true); return f; }

  /** Outside window: lit glass, white muntins, sill with snow, optional outline of warm bulbs. */
  function winOut(f, x, y, w, h, lights = true, dark = false) {
    box(w + .22, h + .22, .08, TRIM, x, y, .04, f, false);
    const gl = new THREE.Mesh(PLANE, dark ? GLASS_DARK : pick(GLASS_LIT)); gl.scale.set(w, h, 1); gl.position.set(x, y, .085); f.add(gl);
    box(.05, h, .03, TRIM, x, y, .1, f, false); box(w, .05, .03, TRIM, x, y + h * .08, .1, f, false);
    box(w + .34, .08, .22, TRIM, x, y - h / 2 - .12, .1, f, false); box(w + .28, .06, .2, SNOW, x, y - h / 2 - .06, .12, f, false);
    box(w + .36, .1, .12, TRIM, x, y + h / 2 + .15, .07, f, false);
    if (lights) { const e = .2, z = .17, l = x - w / 2 - e, r = x + w / 2 + e, b = y - h / 2 - .1, t = y + h / 2 + e + .06;
      stringLights(f, new V(l, b, z), new V(l, t, z), .2, 'warm', 0); stringLights(f, new V(l, t, z), new V(r, t, z), .2, 'warm', 0, { skipFirst: true }); stringLights(f, new V(r, t, z), new V(r, b, z), .2, 'warm', 0, { skipFirst: true }); }
  }
  /** Inside window: night sky, muntins, cream curtains and a valance. */
  function winIn(f, x, y, w, h) {
    box(w + .2, h + .2, .05, TRIM, x, y, .025, f, false);
    const gl = new THREE.Mesh(PLANE, NIGHT); gl.scale.set(w, h, 1); gl.position.set(x, y, .055); f.add(gl);
    box(.05, h, .03, TRIM, x, y, .07, f, false); box(w, .05, .03, TRIM, x, y + h * .08, .07, f, false);
    const CUR = std(0xf1e6cf, { r: 1 });
    for (const s of [-1, 1]) box(w * .26, h + .35, .05, CUR, x + s * (w / 2 + .02), y - .08, .12, f, false);
    box(w + .5, .24, .08, std(0xb5483e, { r: 1 }), x, y + h / 2 + .24, .12, f, false);
    box(w + .3, .06, .16, TRIM, x, y - h / 2 - .08, .08, f, false);
  }
  /** Bookshelf unit (front faces its local +z). */
  function shelf(parent, x, z, rot, w, h, dp, rows, wood = std(0x6a4a33, { r: .7 })) {
    const s = new THREE.Group(); s.position.set(x, FL, z); s.rotation.y = rot; parent.add(s);
    box(w, h, .04, wood, 0, h / 2, -dp / 2 + .02, s); for (const sx of [-1, 1]) box(.05, h, dp, wood, sx * (w / 2 - .025), h / 2, 0, s);
    for (let r = 0; r <= rows; r++) box(w, .04, dp, wood, 0, .06 + r * (h - .1) / rows, 0, s, false);
    for (let r = 0; r < rows; r++) { const rh = (h - .1) / rows; const b = new THREE.Mesh(new THREE.BoxGeometry(w - .14, rh * .78, dp * .75), BOOKM); b.position.set(0, .08 + r * rh + rh * .39, .02); s.add(b); }
    return s;
  }
  function chair(x, z, rot, wood, cush) {
    const c = new THREE.Group(); c.position.set(x + KX, FL, z); c.rotation.y = rot; g.add(c);
    box(.46, .06, .44, wood, 0, .45, 0, c); if (cush) box(.42, .05, .4, cush, 0, .5, .01, c, false);
    for (const a of [-1, 1]) for (const b of [-1, 1]) box(.04, .45, .04, wood, a * .2, .225, b * .19, c, false);
    for (const a of [-1, 1]) box(.04, .55, .04, wood, a * .2, .75, -.2, c, false);
    box(.44, .1, .04, wood, 0, 1.0, -.2, c, false); box(.44, .06, .03, wood, 0, .78, -.2, c, false);
    circ(x, z, .26); return c;
  }

  /* ================= SHELL (ground floor) ================= */
  // base slab: foundation outside, wood floor on top
  { const m = new THREE.Mesh(new THREE.BoxGeometry(W + .12, FL, D + .12), [FOUND, FOUND, WOOD, FOUND, FOUND, FOUND]); m.position.y = FL / 2; m.receiveShadow = true; g.add(m); }
  { const kt = new THREE.Mesh(PLANE, new THREE.MeshStandardMaterial({ map: tileTex, roughness: .4, polygonOffset: true, polygonOffsetFactor: -4 })); kt.rotation.x = -PI / 2; kt.scale.set(5.05, 4.65, 1); kt.position.set(3.22, FL + .005, -2.43); kt.receiveShadow = true; g.add(kt); }
  { const rc = new THREE.Mesh(PLANE, new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4 })); rc.rotation.x = -PI / 2; rc.scale.set(5.05, 4.65, 1); rc.position.set(-2.03, FL + .005, -2.43); rc.receiveShadow = true; g.add(rc); }   // Rory's carpet
  // front wall (door opening x -1.6..-0.4)
  const FM = mats(TRIM, TRIM, CLAP, MINT);
  wall(-W / 2, -1.6, D / 2 - T, D / 2, 0, CY, FM); wall(-.4, W / 2, D / 2 - T, D / 2, 0, CY, FM);
  wall(-1.6, -.4, D / 2 - T, D / 2, FL + 2.45, CY, FM, { collide: false }); wall(-1.6, -.4, D / 2 - T, D / 2, 0, FL, FM, { collide: false });
  // back wall: Rory's room on the left, the kitchen on the right
  wall(-W / 2, .6, -D / 2, -D / 2 + T, 0, CY, mats(TRIM, TRIM, BLUEW, CLAP)); wall(.6, W / 2, -D / 2, -D / 2 + T, 0, CY, mats(TRIM, TRIM, YEL, CLAP));
  // side walls
  wall(-W / 2, -W / 2 + T, -D / 2, D / 2, 0, CY, mats(MINT, CLAP, TRIM, TRIM));
  wall(W / 2 - T, W / 2, 0, D / 2, 0, CY, mats(CLAP, MINT, TRIM, TRIM)); wall(W / 2 - T, W / 2, -D / 2, 0, 0, CY, mats(CLAP, YEL, TRIM, TRIM));
  for (const [cx, cz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) box(.24, CY, .24, TRIM, cx * (W / 2 + .01), CY / 2, cz * (D / 2 + .01), g, false);

  /* ---------------- interior partitions ---------------- */
  // living | Rory's room + kitchen (z = 0): her door on the left, an arch into the kitchen on the right
  const P = (x0, x1, back) => wall(x0, x1, -.1, .1, 0, CY, mats(TRIM, TRIM, MINT, back));
  P(-4.65, -3.15, BLUEW); P(-2.05, .6, BLUEW); P(.6, 1.7, YEL); P(3.5, W / 2 - T, YEL);
  wall(-3.15, -2.05, -.1, .1, FL + 2.35, CY, mats(TRIM, TRIM, MINT, BLUEW), { collide: false });   // over Rory's door
  function arch(cx, wo) {
    const r = wo / 2, yS = FL + 2.2, sh = new THREE.Shape();
    sh.moveTo(-r, 0); sh.lineTo(-r, CY - yS); sh.lineTo(r, CY - yS); sh.lineTo(r, 0); sh.absarc(0, 0, r, 0, PI, false);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: .2, bevelEnabled: false, curveSegments: 20 }); geo.translate(0, 0, -.1);
    const m = mesh(geo, [MINT, TRIM], cx, yS, 0, g); occ.push(m);
    for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(r, .045, 6, 24, PI), TRIM, cx, yS, s * .11, g, false);
    for (const s of [-1, 1]) box(.1, 2.2, .26, TRIM, cx + s * r, FL + 1.1, 0, g, false);
  }
  arch(2.6, 1.8);                                                   // living room -> kitchen
  wall(.5, .7, -D / 2 + T, -.1, 0, CY, mats(YEL, BLUEW, TRIM, TRIM));            // Rory's room | kitchen
  wall(-4.75, -4.55, -D / 2 + T, -.1, 0, CY, mats(BLUEW, MINT, TRIM, TRIM));       // wall under the stairs (Rory's side)
  // living-room crown molding + baseboards
  for (const y of [CY - .08, FL + .06]) { const hh = y > 2 ? .16 : .12;
    box(W - T * 2 - 1.2, hh, .06, TRIM, .6, y, D / 2 - T - .03, g, false); box(.06, hh, D / 2 - T - .1, TRIM, W / 2 - T - .03, y, (D / 2 - T) / 2 + .05, g, false); box(10.3, hh, .06, TRIM, .55, y, .13, g, false); }

  /* ---------------- staircase (front-left, rising toward the back) ---------------- */
  { const n = 14, z0 = 3.0, z1 = -4.75, run = (z0 - z1) / n, rise = CH / n, tread = std(0x7a4f32, { r: .6 });
    for (let i = 0; i < n; i++) { const hh = (i + 1) * rise; const s = new THREE.Mesh(new THREE.BoxGeometry(1.0, hh, run), [TRIM, TRIM, tread, TRIM, TRIM, TRIM]); s.position.set(-5.25, FL + hh / 2, z0 - (i + .5) * run); s.castShadow = s.receiveShadow = true; g.add(s); }
    const RAIL = std(0x5a3622, { r: .5 }), yAt = z => FL + (z0 - z) / (z0 - z1) * CH;
    box(.16, 1.25, .16, RAIL, -4.7, FL + .62, z0 + .05, g); mesh(SPHERE, RAIL, -4.7, FL + 1.3, z0 + .05, g, false).scale.setScalar(.1);
    mesh(cylBetween(new V(-4.7, FL + 1.18, z0 + .05), new V(-4.7, yAt(-.1) + .95, -.1), .035, .035, 6), RAIL, 0, 0, 0, g, false);
    for (let z = z0 - .25; z > 0; z -= .28) { const top = yAt(z) + .92, bot = FL + rise * Math.ceil((z0 - z) / run); box(.04, top - bot, .04, TRIM, -4.7, (top + bot) / 2, z, g, false); }
    col(-5.17, (z0 + z1) / 2, .62, (z0 - z1) / 2 + .02);
  }

  /* ================= LIVING ROOM ================= */
  const SOFA = std(0xd8ccb0, { r: 1 }), LEATHER = std(0x6b3a26, { r: .55 }), WD = std(0x6e4a30, { r: .65 }), PLAID = std(0xa8323a, { r: 1 });
  { const rug = canvasTex(256, 192, (x, w, h) => { x.fillStyle = '#7a2a28'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d9b46a'; x.lineWidth = 8; x.strokeRect(14, 14, w - 28, h - 28); x.strokeStyle = '#26324f'; x.lineWidth = 6; x.strokeRect(28, 28, w - 56, h - 56);
      x.fillStyle = '#26324f'; x.beginPath(); x.ellipse(w / 2, h / 2, 54, 36, 0, 0, PI * 2); x.fill(); x.fillStyle = '#d9b46a'; x.beginPath(); x.ellipse(w / 2, h / 2, 30, 18, 0, 0, PI * 2); x.fill();
      for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(230,200,150,.35)'; x.fillRect(40 + rand() * (w - 80), 40 + rand() * (h - 80), 6, 6); } });
    const r = new THREE.Mesh(PLANE, new THREE.MeshStandardMaterial({ map: rug, roughness: 1, polygonOffset: true, polygonOffsetFactor: -6 })); r.rotation.x = -PI / 2; r.rotation.z = PI / 2; r.scale.set(3.2, 2.6, 1); r.position.set(2.45, FL + .012, 2.75); r.receiveShadow = true; g.add(r); }
  // the big slipcovered couch, facing the TV on the right wall
  { const s = new THREE.Group(); s.position.set(1.25, FL, 2.75); s.rotation.y = PI / 2; g.add(s);
    box(2.5, .34, .92, SOFA, 0, .26, 0, s); box(2.56, .14, .96, SOFA, 0, .08, 0, s, false);
    for (let i = -1; i <= 1; i++) { box(.8, .16, .78, SOFA, i * .82, .5, .05, s); const bc = box(.8, .5, .18, SOFA, i * .82, .8, -.27, s); bc.rotation.x = -.12; }
    box(2.5, .66, .24, SOFA, 0, .72, -.38, s); for (const sx of [-1, 1]) box(.26, .58, .94, SOFA, sx * 1.33, .5, 0, s);
    const p1 = box(.42, .4, .14, PLAID, -.85, .78, -.12, s, false); p1.rotation.set(-.25, 0, .15); const p2 = box(.42, .4, .14, std(0x2f5d48, { r: 1 }), .85, .78, -.12, s, false); p2.rotation.set(-.25, 0, -.12);
    box(.3, .05, .9, PLAID, 1.33, .82, .05, s, false); box(.3, .5, .05, PLAID, 1.33, .58, .49, s, false);
    col(1.25, 2.75, .5, 1.47, 1); }
  // coffee table + clutter
  { const x = 2.95, z = 2.75; box(.72, .06, 1.35, WD, x, FL + .44, z, g); for (const a of [-1, 1]) for (const b of [-1, 1]) box(.06, .42, .06, WD, x + a * .3, FL + .21, z + b * .6, g, false);
    box(.32, .08, .42, std(0x2d4a73), x - .1, FL + .51, z - .3, g, false); box(.28, .06, .36, std(0xc9a24a), x - .1, FL + .58, z - .3, g, false);
    mesh(new THREE.CylinderGeometry(.06, .05, .12, 12), std(0xf4efe6, { r: .4 }), x + .12, FL + .53, z + .2, g, false); box(.3, .02, .4, std(0xb54a3e), x + .05, FL + .48, z + .42, g, false).rotation.y = .3;
    col(x, z, .4, .7); }
  // TV cabinet + chunky TV + a stack of videotapes
  const tvScreen = new THREE.MeshStandardMaterial({ color: 0x0c0f14, emissive: 0x000000, roughness: .2 }); tvScreen.userData.live = true;
  { box(.55, .7, 1.6, WD, 5.47, FL + .35, 2.75, g); box(.5, .6, .8, std(0x232427, { r: .5 }), 5.44, FL + 1.0, 2.75, g);
    const sc = dyn(new THREE.Mesh(PLANE, tvScreen)); sc.scale.set(.66, .46, 1); sc.rotation.y = -PI / 2; sc.position.set(5.185, FL + 1.02, 2.75); g.add(sc);
    for (let i = 0; i < 5; i++) box(.2, .04, .12, std(pick([0x1d1d22, 0x2a2a30])), 5.4, FL + .72 + i * .045, 2.1 + rand() * .02, g, false);
    box(.3, .08, .24, DARK, 5.35, FL + .74, 3.4, g, false); col(5.47, 2.75, .3, .82); }
  // armchair (leather) + rocking chair, both seats
  { const ang = Math.atan2(2.8, -1.5), a = new THREE.Group(); a.position.set(2.7, FL, 4.25); a.rotation.y = ang; g.add(a);
    box(.95, .38, .9, LEATHER, 0, .3, 0, a); box(.8, .14, .7, LEATHER, 0, .55, .05, a); box(.95, .75, .22, LEATHER, 0, .8, -.36, a); for (const s of [-1, 1]) box(.2, .55, .9, LEATHER, s * .44, .55, 0, a);
    circ(2.7, 4.25, .55); seat(2.7, 4.25, FL + .55, ang, 'the armchair'); }
  { const rc = new THREE.Group(); rc.position.set(5.15, FL, .9); const ra = Math.atan2(-2.4, 1.85); rc.rotation.y = ra; g.add(rc); const RW = std(0xb08850, { r: .6 });
    for (const s of [-1, 1]) { const rk = mesh(new THREE.TorusGeometry(1.4, .03, 5, 18, .9), RW, s * .22, 1.42, 0, rc, false); rk.rotation.set(0, PI / 2, -PI / 2 - .45); }
    box(.48, .05, .46, RW, 0, .46, 0, rc); box(.44, .05, .42, PLAID, 0, .5, 0, rc, false);
    for (const s of [-1, 1]) { box(.04, .45, .04, RW, s * .22, .24, .2, rc, false); box(.04, .45, .04, RW, s * .22, .24, -.2, rc, false); box(.04, 1.0, .04, RW, s * .22, .95, -.22, rc, false); }
    for (let i = -2; i <= 2; i++) box(.03, .5, .03, RW, i * .085, .95, -.22, rc, false); box(.5, .06, .05, RW, 0, 1.45, -.22, rc, false);
    circ(5.15, .9, .4); seat(5.15, .9, FL + .52, ra, 'the rocking chair'); }
  // lamps
  const SHADE = std(0xf5e2b8, { r: .8, e: 0xffc070, ei: .55 });
  function lampAt(x, z, hgt, big) { mesh(new THREE.CylinderGeometry(.03, .03, hgt, 8), GOLD, x, FL + hgt / 2, z, g, false); mesh(new THREE.CylinderGeometry(.13, .13, .03, 12), GOLD, x, FL + .015, z, g, false);
    mesh(new THREE.CylinderGeometry(big ? .2 : .14, big ? .3 : .2, big ? .34 : .24, 16, 1, true), SHADE, x, FL + hgt + .05, z, g, false); mesh(SPHERE, glow(1.7, 1.25, .7), x, FL + hgt, z, g, false).scale.setScalar(.06); }
  lampAt(.1, 4.4, 1.55, true); circ(.1, 4.4, .2);
  box(.5, .55, .5, WD, 1.25, FL + .275, .95, g); lampAt(1.25, .95, .85, false); col(1.25, .95, .27, .27);
  // bookshelf on the partition, coat rack with the red coat by the door
  shelf(g, -4.0, .35, 0, 1.15, 2.3, .4, 5); col(-4.0, .35, .6, .22, 1);
  { const x = -2.45, z = 4.35, CW = std(0x5a3a26); mesh(new THREE.CylinderGeometry(.03, .03, 1.85, 6), CW, x, FL + .92, z, g, false); mesh(new THREE.CylinderGeometry(.22, .25, .04, 12), CW, x, FL + .02, z, g, false);
    [[0xb5232f, 0], [0x5b3f73, 2.1], [0x2e4f6e, 4.2]].forEach(([c, a]) => { const ct = mesh(new THREE.CapsuleGeometry(.13, .5, 4, 8), std(c, { r: 1 }), x + Math.cos(a) * .14, FL + 1.35, z + Math.sin(a) * .14, g, false); ct.rotation.z = Math.cos(a) * .12; });
    mesh(new THREE.TorusGeometry(.1, .03, 6, 12), std(0x2f5d48), x, FL + 1.75, z, g, false).rotation.x = PI / 2; circ(x, z, .3); }
  // framed photos
  for (const [x, y, z, ry] of [[-.6, 2.4, .11, 0], [.2, 2.7, .11, 0], [5.74, 2.5, 4.1, -PI / 2], [5.74, 2.6, 1.3, -PI / 2]]) { const f = new THREE.Group(); f.position.set(x, FL + y - .45, z); f.rotation.y = ry; g.add(f); box(.5, .4, .03, std(pick([0x8a6a44, 0x2d2a26, 0xb59a6a])), 0, 0, 0, f, false); box(.4, .3, .02, std(pick([0x7c9a8a, 0xc9b48a, 0x8aa0b8, 0xb07a6a])), 0, 0, .02, f, false); }

  /* ---------------- the living-room Christmas tree (lights start unplugged) ---------------- */
  const tb0 = bulbs.length;
  { const x = 4.95, z = 4.3, tg = new THREE.Group(); tg.position.set(x, FL, z); g.add(tg); tg.updateMatrixWorld(true);
    mesh(new THREE.CylinderGeometry(.06, .08, .4, 8), std(0x4a3020), 0, .2, 0, tg); mesh(new THREE.CylinderGeometry(.32, .28, .26, 12), std(0x9a2a2a), 0, .13, 0, tg);
    for (let i = 0; i < 4; i++) mesh(new THREE.ConeGeometry(.95 - i * .2, .9, 10), std(0x1d4a34, { flat: true }), 0, .65 + i * .5, 0, tg);
    const star = mesh(new THREE.OctahedronGeometry(.13), std(0xffd36b, { e: 0xffb84a, ei: .9, m: .5, r: .3 }), 0, 2.72, 0, tg, false); star.scale.y = 1.3;
    const oc = [0xd62839, 0xe9b949, 0x3fa7d6, 0xf4efe6, 0xc86bd9];
    for (let i = 0; i < 22; i++) { const t = rand(), a = rand() * PI * 2, r = (1 - t) * .85 + .08; mesh(SPHERE, std(pick(oc), { m: .5, r: .25 }), Math.cos(a) * r, .45 + t * 2.1, Math.sin(a) * r, tg, false).scale.setScalar(.06); }
    for (let i = 0; i < 90; i++) { const t = i / 90, a = t * PI * 2 * 6, r = (1 - t) * .9 + .06; addBulb(tg.localToWorld(new V(Math.cos(a) * r, .4 + t * 2.15, Math.sin(a) * r)), 'multi', { s: .7 }); }
    [[0xb3172b, .45, .3], [0x2f6b4f, -.35, .55], [0xe9b949, .1, -.5], [0x3d7fae, -.6, -.1]].forEach(([c, px, pz], i) => { const s = .28 + i * .05; box(s, s * .8, s, std(c), px, s * .4, pz, tg); box(s + .01, s * .8 + .01, .05, GOLD, px, s * .4, pz, tg, false); });
    circ(x, z, .75); }
  const treeBulbs = bulbs.slice(tb0); for (const b of treeBulbs) b.on = .03;

  /* ================= KITCHEN (back right, where the dining room used to be) =================
     Sage-green cabinets, a white retro range, a fridge buried in magnets. Laid out in its original
     coordinates and shifted +KX into place: gK carries the meshes, and L/col/circ/seat/chair add KX. */
  KX = 5.25;
  const gK = new THREE.Group(); gK.userData.keepS = true; gK.position.x = KX; g.add(gK);
  { const add = gK.add.bind(gK); gK.add = (...os) => { for (const o of os) if (o.isGroup && !o.userData.keepS) o.scale.set(o.scale.x / S, o.scale.y, o.scale.z / S); return add(...os); }; }
  const TOP = std(0xe9e2cf, { r: .45 }), ENAMEL = std(0xf3efe4, { r: .35 }), CHROME = std(0xd5d8de, { m: .85, r: .25 }), IRON = std(0x2a2a2e, { r: .6, m: .4 });
  // one cabinet-front texture: panelled doors, drawers and little brass knobs (shared by every lower cabinet)
  const cabTex = canvasTex(256, 128, (x, w, h) => { x.fillStyle = '#9fb79b'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) { const cx = i * 64; x.strokeStyle = '#7d9679'; x.lineWidth = 4; x.strokeRect(cx + 6, 6, 52, 24); x.strokeRect(cx + 6, 38, 52, 84); x.fillStyle = '#b4c9b0'; x.fillRect(cx + 12, 44, 40, 72);
      x.fillStyle = '#c9a24a'; x.beginPath(); x.arc(cx + 32, 18, 3.5, 0, 7); x.fill(); x.beginPath(); x.arc(cx + (i % 2 ? 12 : 52), 70, 3.5, 0, 7); x.fill(); } });
  const CABF = new THREE.MeshStandardMaterial({ map: cabTex, roughness: .7 }), CAB = std(0x9fb79b, { r: .75 });
  // glass-front upper cabinet: arched windows with red and white dishes behind
  const upTex = canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#9fb79b'; x.fillRect(0, 0, w, h);
    for (const cx of [32, 96]) { x.fillStyle = '#3a4a3c'; x.beginPath(); x.moveTo(cx - 22, 116); x.lineTo(cx - 22, 40); x.arc(cx, 40, 22, PI, 0); x.lineTo(cx + 22, 116); x.fill();
      x.fillStyle = '#d93a3a'; x.fillRect(cx - 16, 92, 12, 18); x.fillStyle = '#f3efe4'; x.fillRect(cx + 2, 88, 13, 22); x.fillStyle = '#f3efe4'; x.fillRect(cx - 16, 58, 30, 4); x.fillStyle = '#e9b949'; x.beginPath(); x.arc(cx, 50, 7, 0, 7); x.fill();
      x.strokeStyle = '#7d9679'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx, 18); x.lineTo(cx, 116); x.stroke(); } });
  const UPF = new THREE.MeshStandardMaterial({ map: upTex, roughness: .5 });
  const cabinet = (x0, x1, z, d, front) => { const w = x1 - x0, cx = (x0 + x1) / 2; box(w, .9, d, front, cx, FL + .45, z, gK); box(w + .04, .05, d + .04, TOP, cx, FL + .925, z, gK); col(cx, z, w / 2, d / 2); };
  cabinet(-1.4, .475, -4.39, .68, [CAB, CAB, CAB, CAB, CABF, CAB]);                     // sink run under the window
  cabinet(-3.6, -2.2, -4.39, .68, [CAB, CAB, CAB, CAB, CABF, CAB]);                     // between the fridge and the range
  box(.68, .9, 1.85, [CAB, CABF, CAB, CAB, CAB, CAB], .15, FL + .45, -3.18, gK); box(.72, .05, 1.9, TOP, .15, FL + .925, -3.18, gK); col(.15, -3.18, .36, .95);
  box(.36, .75, 1.85, [CAB, UPF, CAB, CAB, CAB, CAB], .32, FL + 1.95, -3.18, gK, false);
  box(1.3, .75, .36, [CAB, CAB, CAB, CAB, UPF, CAB], -2.9, FL + 1.95, -4.57, gK, false);
  box(1.36, .05, .4, CAB, -2.9, FL + 2.35, -4.55, gK, false);
  // sink under the window, takeout menus fanned on the counter
  box(.6, .04, .4, std(0x9aa0aa, { m: .7, r: .3 }), -.9, FL + .95, -4.39, gK, false); mesh(cylBetween(new V(-.9, FL + .95, -4.65), new V(-.9, FL + 1.3, -4.5), .02, .02), CHROME, 0, 0, 0, gK, false);
  for (let i = 0; i < 4; i++) box(.22, .015, .3, std(pick([0xf4efe6, 0xe9b949, 0xd9473a])), -.15 + rand() * .06, FL + .96 + i * .016, -4.36, gK, false).rotation.y = rand() - .5;
  // the white retro range with its hood, and a kettle on the back burner
  { const R = new THREE.Group(); R.position.set(-1.8, FL, -4.37); gK.add(R);
    const ovTex = canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#f3efe4'; x.fillRect(0, 0, w, h); x.fillStyle = '#2b2d33'; x.fillRect(22, 44, 84, 52); x.fillStyle = 'rgba(255,190,120,.25)'; x.fillRect(28, 50, 72, 40);
      x.fillStyle = '#b8bcc4'; x.fillRect(18, 32, 92, 6); for (let i = 0; i < 5; i++) { x.fillStyle = '#2b2d33'; x.beginPath(); x.arc(20 + i * 22, 16, 6, 0, 7); x.fill(); } x.fillStyle = '#d5d8de'; x.fillRect(4, 118, 120, 6); });
    box(.76, .88, .66, [ENAMEL, ENAMEL, ENAMEL, ENAMEL, new THREE.MeshStandardMaterial({ map: ovTex, roughness: .35 }), ENAMEL], 0, .44, 0, R);
    box(.78, .04, .68, std(0xe9e4d8, { r: .3 }), 0, .9, 0, R, false); box(.76, .42, .06, ENAMEL, 0, 1.13, -.3, R, false);
    for (const [a, b] of [[-.18, -.14], [.18, -.14], [-.18, .14], [.18, .14]]) mesh(new THREE.CylinderGeometry(.1, .1, .02, 12), IRON, a, .93, b, R, false);
    const ket = mesh(new THREE.SphereGeometry(.11, 12, 8), std(0xd9643a, { r: .35 }), .18, 1.02, -.14, R, false); ket.scale.y = .85; mesh(new THREE.TorusGeometry(.07, .012, 4, 10, PI), IRON, .18, 1.1, -.14, R, false);
    // hood: a four-sided taper up to a chimney
    const hood = mesh(new THREE.CylinderGeometry(.24, .54, .46, 4, 1, true), ENAMEL, 0, CY - FL - 1.15, -.08, R, false); hood.rotation.y = PI / 4; hood.material = ENAMEL; hood.scale.z = .75;
    box(.36, .7, .28, ENAMEL, 0, CY - FL - .58, -.18, R, false); mesh(SPHERE, glow(1.5, 1.2, .8), 0, CY - FL - 1.4, -.08, R, false).scale.set(.09, .02, .09);
    col(-1.8, -4.37, .4, .35); }
  // hanging pot rack over the table: an iron frame on two chains with copper pans
  { const P = new THREE.Group(); P.position.set(-2.25, CY - .62, -2.05); gK.add(P); const COP = std(0xb8703a, { m: .6, r: .35 });
    for (const s of [-1, 1]) { box(1.1, .03, .03, IRON, 0, 0, s * .22, P, false); box(.03, .03, .47, IRON, s * .55, 0, 0, P, false); mesh(new THREE.CylinderGeometry(.008, .008, .62, 4), IRON, s * .45, .31, 0, P, false); }
    [[-.38, .17, .09], [-.1, .22, .11], [.18, .16, .08], [.42, .2, .1]].forEach(([x, drop, r], i) => { mesh(new THREE.CylinderGeometry(.006, .006, drop, 4), IRON, x, -drop / 2, i % 2 ? .22 : -.22, P, false);
      const pan = mesh(new THREE.CylinderGeometry(r, r * .9, r * .8, 12), COP, x, -drop - r * .45, i % 2 ? .22 : -.22, P, false); pan.rotation.z = (i % 2 ? 1 : -1) * .12; }); }
  // the table: floral cloth, red plates, purple goblets and a pumpkin teapot, four yellow vinyl chairs, a braided rug
  const tableRug = canvasTex(128, 128, (x, w, h) => { for (let r = 64; r > 0; r -= 6) { x.fillStyle = ['#b89a6a', '#7c5c3c', '#a8b48a', '#d8c39a', '#8c6a4a'][(r / 6) % 5 | 0]; x.beginPath(); x.arc(64, 64, r, 0, 7); x.fill(); } });
  { const rug = mesh(new THREE.CircleGeometry(1.45, 28), new THREE.MeshStandardMaterial({ map: tableRug, roughness: 1, polygonOffset: true, polygonOffsetFactor: -6 }), -2.25, FL + .013, -2.05, gK, false); rug.rotation.x = -PI / 2; }
  { const T = new THREE.Group(); T.position.set(-2.25, FL, -2.05); gK.add(T);
    const cloth = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#f5ecd6'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) { const px = rand() * w, py = rand() * h, c = pick(['#d9643a', '#c8233a', '#e9b949', '#b0548a']); x.fillStyle = '#6f8f4f'; x.beginPath(); x.ellipse(px + 7, py + 4, 7, 3, .6, 0, 7); x.fill();
        x.fillStyle = c; for (let k = 0; k < 5; k++) { const a = k / 5 * PI * 2; x.beginPath(); x.arc(px + Math.cos(a) * 5, py + Math.sin(a) * 5, 4, 0, 7); x.fill(); } x.fillStyle = '#f6d98a'; x.beginPath(); x.arc(px, py, 2.5, 0, 7); x.fill(); } });
    const CL = new THREE.MeshStandardMaterial({ map: cloth, roughness: .95 });
    box(1.56, .3, 1.02, CL, 0, .63, 0, T); for (const a of [-1, 1]) for (const b of [-1, 1]) box(.05, .48, .05, CHROME, a * .66, .24, b * .4, T, false);
    for (const [px, pz] of [[-.4, .25], [.4, -.25]]) mesh(new THREE.CylinderGeometry(.14, .11, .02, 16), std(0xb3172b, { r: .4 }), px, .79, pz, T, false);
    const GOB = std(0x5a2a7a, { r: .2, m: .3 }); for (const [px, pz] of [[-.15, -.2], [.05, -.28], [.25, .2]]) { mesh(new THREE.CylinderGeometry(.04, .02, .08, 8), GOB, px, .86, pz, T, false); mesh(new THREE.CylinderGeometry(.006, .006, .06, 4), GOB, px, .81, pz, T, false); }
    const pk = mesh(SPHERE, std(0xe07a2a, { r: .5 }), 0, .86, .02, T, false); pk.scale.set(.13, .1, .13); mesh(new THREE.CylinderGeometry(.015, .02, .06, 6), std(0x4a6a2a), 0, .97, .02, T, false);
    col(-2.25, -2.05, .8, .52, 1); }
  const VIN = std(0xe8c24a, { r: .45 }), VIN2 = std(0xf2d670, { r: .6 });
  for (const [x, z, r] of [[-3.15, -2.05, PI / 2], [-1.35, -2.05, -PI / 2], [-2.6, -1.25, PI], [-1.9, -2.85, 0]]) { chair(x, z, r, VIN, VIN2); seat(x, z, FL + .5, r, 'a kitchen chair'); }
  { const x = -2.25, z = -2.05;   // the green dome pendant stays
    mesh(new THREE.CylinderGeometry(.01, .01, .5, 4), DARK, x, CY - .25, z + .45, gK, false); mesh(new THREE.SphereGeometry(.2, 14, 8, 0, PI * 2, 0, PI / 2), std(0x2f5d48, { r: .5 }), x, CY - .5, z + .45, gK, false); mesh(SPHERE, glow(1.7, 1.3, .8), x, CY - .55, z + .45, gK, false).scale.setScalar(.06); }
  // a fern on a white pedestal by the doorway
  { const Pd = new THREE.Group(); Pd.position.set(-4.12, FL, -.6); gK.add(Pd); const WH = std(0xf3efe4, { r: .5 });
    mesh(new THREE.CylinderGeometry(.12, .15, .7, 10), WH, 0, .35, 0, Pd); box(.32, .04, .32, WH, 0, .72, 0, Pd, false); mesh(new THREE.CylinderGeometry(.15, .11, .22, 10), std(0xb8603a, { r: .8 }), 0, .85, 0, Pd, false);
    const LEAF = std(0x3f7a3a, { r: .9, flat: true }); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; mesh(SPHERE, LEAF, Math.cos(a) * .14, 1.05 + rand() * .08, Math.sin(a) * .14, Pd, false).scale.set(.16, .09, .16); }
    for (let i = 0; i < 4; i++) mesh(SPHERE, std(0xe86a8a), (rand() - .5) * .3, 1.12, (rand() - .5) * .3, Pd, false).scale.setScalar(.045);
    circ(-4.12, -.6, .22); }

  // the coffee maker (the most important appliance in the house): warming plate, glass carafe that can
  // lift and pour, drip stream, a mug waiting off to the side. Front faces into the kitchen.
  const coffee = (() => { const C = new THREE.Group(); C.position.set(.18, FL + .95, -3.0); C.rotation.y = -PI / 2; gK.add(C);
    const BK = std(0x1c1c20, { r: .45 }), glass = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .16, roughness: .05, depthWrite: false });
    box(.3, .04, .34, BK, 0, .02, 0, C); box(.3, .52, .12, BK, 0, .3, -.11, C); box(.3, .09, .32, BK, 0, .56, 0, C, false);
    box(.22, .3, .02, new THREE.MeshStandardMaterial({ color: 0x9fd0ff, transparent: true, opacity: .35, depthWrite: false }), 0, .32, -.172, C, false);   // water window
    mesh(new THREE.CylinderGeometry(.1, .07, .07, 14), BK, 0, .49, .04, C, false); mesh(new THREE.CylinderGeometry(.08, .08, .01, 14), std(0x3a3a40), 0, .045, .04, C, false);
    const ledM = new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0x330000 }); box(.03, .02, .01, ledM, .1, .02, .172, C, false);
    // carafe (its own pivot so it can pour)
    const K = dyn(new THREE.Group()); K.position.set(0, .05, .04); C.add(K);
    mesh(new THREE.CylinderGeometry(.095, .085, .22, 14, 1, true), glass, 0, .11, 0, K, false); box(.025, .14, .025, BK, .115, .12, 0, K, false); box(.05, .02, .025, BK, .095, .19, 0, K, false); box(.05, .02, .025, BK, .095, .06, 0, K, false);
    mesh(new THREE.CylinderGeometry(.1, .1, .025, 14), BK, 0, .225, 0, K, false);
    const fill = mesh(new THREE.CylinderGeometry(.085, .082, .2, 14).translate(0, .1, 0), std(0x4a240e, { r: .15, e: 0x1a0a04, ei: .6 }), 0, .005, 0, K, false); fill.scale.y = .01;
    // drip / pour stream: one thin cylinder, re-aimed each frame while it's in use
    const stream = dyn(mesh(new THREE.CylinderGeometry(.008, .008, 1, 5).translate(0, -.5, 0), std(0x3a1e10, { r: .1 }), 0, .45, .04, C, false)); stream.visible = false;
    // the mug waits off to the side (local -x is to the left of the machine as you face it)
    const mug = dyn(new THREE.Group()), MUGHOME = new V(-.36, 0, .14); mug.position.copy(MUGHOME); C.add(mug);
    mesh(new THREE.CylinderGeometry(.055, .048, .11, 14, 1, true), std(0xd23b3b, { r: .4 }), 0, .055, 0, mug, false); mesh(new THREE.CircleGeometry(.048, 14), std(0xd23b3b), 0, .002, 0, mug, false).rotation.x = -PI / 2;
    mesh(new THREE.TorusGeometry(.03, .01, 5, 10), std(0xd23b3b, { r: .4 }), .062, .06, 0, mug, false);
    const mfill = mesh(new THREE.CircleGeometry(.05, 14), std(0x3a1e10, { r: .15 }), 0, .01, 0, mug, false); mfill.rotation.x = -PI / 2;
    return { g: C, carafe: K, fill, stream, mug, mugHome: MUGHOME, mfill, steam: L(.14, FL + 1.55, -3.0),
      power(on) { ledM.emissive.setHex(on ? 0xff2a1a : 0x330000); ledM.color.setHex(on ? 0xff4a3a : 0x330000); },
      reset() { fill.scale.y = .01; K.position.set(0, .05, .04); K.rotation.set(0, 0, 0); stream.visible = false; mug.position.copy(MUGHOME); mug.rotation.set(0, 0, 0); mfill.position.y = .01; this.power(false); } }; })();

  // retro two-door fridge, buried in magnets, notes, photos and takeout menus; the bottom door opens
  const fridge = (() => { const F = new THREE.Group(); F.position.set(-4.12, FL, -4.36); gK.add(F);
    const FC = std(0xf1ead8, { r: .4 });
    const clutter = (seed, wide) => canvasTex(256, wide ? 320 : 160, (x, w, h) => { x.fillStyle = '#f1ead8'; x.fillRect(0, 0, w, h);
      const r0 = mulberry(seed), col = () => pick2(r0, ['#f7e27a', '#ffb3c6', '#9fd0ff', '#ffffff', '#b8e0a0', '#ffd0a0']);
      for (let i = 0; i < (wide ? 16 : 8); i++) { const pw = 40 + r0() * 46, ph = 30 + r0() * 50, px = 10 + r0() * (w - pw - 20), py = 10 + r0() * (h - ph - 20);
        x.save(); x.translate(px + pw / 2, py + ph / 2); x.rotate((r0() - .5) * .35);
        const kind = r0(); if (kind < .3) { x.fillStyle = '#fff'; x.fillRect(-pw / 2, -ph / 2, pw, ph); x.fillStyle = pick2(r0, ['#6a8cb8', '#c0785a', '#5a8a5a', '#b88ab8']); x.fillRect(-pw / 2 + 4, -ph / 2 + 4, pw - 8, ph - 12); }
        else { x.fillStyle = col(); x.fillRect(-pw / 2, -ph / 2, pw, ph); x.fillStyle = 'rgba(60,50,70,.55)'; for (let l = -ph / 2 + 9; l < ph / 2 - 4; l += 7) x.fillRect(-pw / 2 + 5, l, (pw - 10) * (.5 + r0() * .5), 2); }
        x.restore(); x.fillStyle = pick2(r0, ['#d62839', '#2d6ab0', '#e9b949', '#3fa76b', '#8a4ac0']); x.beginPath(); x.arc(px + pw / 2, py + 4, 6, 0, 7); x.fill(); }
      if (wide) { x.fillStyle = '#f4a6c8'; x.fillRect(150, 20, 86, 62); x.fillStyle = '#a86a3a'; x.fillRect(178, 14, 30, 10); x.fillStyle = 'rgba(80,40,60,.6)'; for (let l = 34; l < 76; l += 8) x.fillRect(158, l, 64, 2);
        x.font = '700 26px Nunito, sans-serif'; ['#d62839', '#e9b949', '#2d6ab0', '#3fa76b'].forEach((c, i) => { x.fillStyle = c; x.fillText('JOY'[i] || '!', 30 + i * 22, h - 30); }); } });
    const doorMat = t => [FC, FC, FC, FC, new THREE.MeshStandardMaterial({ map: t, roughness: .45 }), FC];
    // freezer block on top; the fridge below is a real open box (sides, back, floor) so you can see inside
    box(.86, .66, .7, FC, 0, 1.64, -.02, F); box(.86, .1, .7, IRON, 0, .05, -.01, F, false);
    for (const sx of [-1, 1]) box(.04, 1.22, .7, FC, sx * .41, .71, -.02, F, false);
    box(.86, 1.22, .04, FC, 0, .71, -.35, F, false);
    box(.88, .04, .72, CHROME, 0, 1.97, -.02, F, false);
    box(.84, .58, .05, doorMat(clutter(7, false)), 0, 1.62, .355, F, false); box(.03, .28, .04, CHROME, .36, 1.55, .4, F, false);   // freezer door (stays shut)
    const inner = dyn(box(.78, 1.16, .02, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.02, .99, .9) }), 0, .7, -.32, F, false));
    for (const y of [.5, .88]) box(.78, .02, .6, std(0xdfe7ee), 0, y, 0, F, false);
    const food = [[0xffffff, -.2, .6, .07, .18], [0xd62839, .05, .58, .03, .14], [0xf2d43a, .22, .54, .04, .06], [0xf4efe6, -.18, .97, .1, .14], [0x6b8a2a, .12, .95, .03, .12], [0xc9a24a, .26, .93, .04, .09], [0xb3172b, -.05, .16, .12, .2]];
    for (const [c, x, y, r, h] of food) mesh(new THREE.CylinderGeometry(r, r, h, 8), std(c, { r: .5 }), x, y, .05, F, false);
    box(.2, .14, .14, std(0xf4efe6), .16, .17, .05, F, false); box(.21, .02, .15, std(0xb3172b), .16, .23, .05, F, false);   // takeout carton
    const hinge = dyn(new THREE.Group()); hinge.position.set(-.425, 0, .33); F.add(hinge);
    box(.84, 1.2, .05, doorMat(clutter(23, true)), .42, .72, .025, hinge, false); box(.03, .5, .04, CHROME, .78, .95, .07, hinge, false);
    inner.visible = false; col(-4.12, -4.36, .44, .38, 1);
    return { open(k) { hinge.rotation.y = -1.9 * k; inner.visible = k > .02; } }; })();
  KX = 0;

  /* ================= RORY'S ROOM (back left, where the kitchen used to be; door off the living room) ================= */
  {
    // bed under the window
    const bx = -2.0, QUILT = canvasTex(128, 128, (x) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#3d6aa0' : '#f1ead8'; x.fillRect(i * 32, j * 32, 32, 32); x.fillStyle = 'rgba(180,60,60,.6)'; x.fillRect(i * 32 + 13, j * 32 + 13, 6, 6); } });
    box(1.22, .3, 2.06, WD, bx, FL + .15, -3.7, g); box(1.12, .24, 2.0, std(0xf4efe6), bx, FL + .42, -3.7, g); box(1.18, .08, 1.45, new THREE.MeshStandardMaterial({ map: QUILT, roughness: 1 }), bx, FL + .58, -3.35, g);
    box(.8, .14, .38, std(0xffffff, { r: 1 }), bx, FL + .62, -4.45, g, false); box(1.22, .95, .08, WD, bx, FL + .55, -4.67, g); col(bx, -3.7, .62, 1.05);
    // shelves of books on the wall under the stairs, stacks on the floor
    shelf(g, -4.37, -3.9, PI / 2, 1.25, 2.3, .4, 6); shelf(g, -4.37, -2.55, PI / 2, 1.25, 2.3, .4, 6); col(-4.37, -3.23, .22, 1.3 * S, 1);
    for (const [x, z, n] of [[-3.7, -1.9, 6], [-1.0, -4.5, 4], [-3.6, -4.5, 5]]) for (let i = 0; i < n; i++) box(.34 + rand() * .06, .07, .25 + rand() * .05, std(pick([0x8c2b2b, 0x2f5d48, 0x2d4a73, 0xc9a24a, 0xe9e1cf])), x + (rand() - .5) * .04, FL + .035 + i * .07, z, g, false).rotation.y = rand() * .3;
    // desk against the kitchen wall: boxy computer, desk lamp, corkboard
    box(.66, .05, 1.4, WD, .15, FL + .76, -3.85, g); for (const a of [-1, 1]) box(.6, .74, .05, WD, .15, FL + .37, -3.85 + a * .66, g, false); col(.15, -3.85, .34, .72);
    box(.4, .36, .4, std(0xd9d4c4), .25, FL + .97, -4.1, g, false); const mon = new THREE.Mesh(PLANE, std(0x29405a, { e: 0x3a6a9a, ei: .6 })); mon.scale.set(.3, .24, 1); mon.rotation.y = -PI / 2; mon.position.set(.045, FL + .98, -4.1); g.add(mon);
    box(.18, .02, .42, std(0xd9d4c4), 0, FL + .79, -4.1, g, false);
    mesh(new THREE.CylinderGeometry(.015, .015, .4, 6), DARK, .3, FL + .98, -3.35, g, false); mesh(new THREE.ConeGeometry(.12, .14, 12, 1, true), SHADE, .25, FL + 1.18, -3.35, g, false);
    box(.03, .7, 1.0, std(0xa8784a, { r: 1 }), .485, FL + 1.75, -3.85, g, false);
    for (let i = 0; i < 6; i++) if (i < 2 || i > 3) box(.01, .14 + rand() * .08, .16 + rand() * .06, std(pick([0xf4efe6, 0xffe08a, 0x9fd0ff, 0xffb0b0])), .465, FL + 1.55 + (i % 2) * .3 + rand() * .05, -4.2 + Math.floor(i / 2) * .3, g, false);
    // the note pinned in the middle of the corkboard (its handwriting can be "read" word by word)
    { const words = "Who cares if I'm pretty if I fail my finals?".split(' '), cv = document.createElement('canvas'); cv.width = 384; cv.height = 256;
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const draw = (shown = words.length, glowK = 0) => { const x = cv.getContext('2d'); x.fillStyle = '#fff6c9'; x.fillRect(0, 0, 384, 256); x.fillStyle = 'rgba(120,150,200,.35)'; for (let l = 60; l < 256; l += 34) x.fillRect(0, l, 384, 2);
        x.fillStyle = 'rgba(214,40,57,.4)'; x.fillRect(38, 0, 2, 256); x.font = 'italic 600 38px Fraunces, Georgia, serif'; x.textBaseline = 'alphabetic';
        let px = 52, py = 88; words.forEach((w, i) => { const ww = x.measureText(w + ' ').width; if (px + ww > 370) { px = 52; py += 68; }
          x.fillStyle = i < shown ? '#2a2440' : 'rgba(42,36,64,.12)'; x.fillText(w, px, py); if (i < shown && i === shown - 1 && glowK) { x.fillStyle = `rgba(233,185,73,${.35 * glowK})`; x.fillRect(px - 2, py + 6, x.measureText(w).width + 4, 5); } px += ww; });
        tex.needsUpdate = true; };
      draw();
      const note = dyn(new THREE.Mesh(PLANE, new THREE.MeshStandardMaterial({ map: tex, roughness: .9, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .12 })));
      note.scale.set(.42 / S, .28, 1); note.rotation.y = -PI / 2; note.position.set(.45, FL + 1.75, -3.85); g.add(note);
      mesh(SPHERE, std(0xd62839, { r: .3 }), .44, FL + 1.87, -3.85, g, false).scale.set(.022 / S, .022, .022 / S);
      var roryNote = { mesh: note, words: words.length, draw, at: L(.45, FL + 1.75, -3.85) }; }
    chair(-.45, -3.85, PI / 2, std(0xf4efe6, { r: .6 }), null); seat(-.45, -3.85, FL + .5, PI / 2, "Rory's desk chair");
    const rug = mesh(new THREE.CircleGeometry(.9, 24), new THREE.MeshStandardMaterial({ color: 0xc9a9b8, roughness: 1, polygonOffset: true, polygonOffsetFactor: -6 }), -1.95, FL + .012, -1.9, g, false); rug.rotation.x = -PI / 2;
  }

  /* ---------------- ground-floor windows, inside and out ---------------- */
  const OUT = { front: face(0, D / 2, 0), back: face(0, -D / 2, PI), left: face(-W / 2, 0, -PI / 2), right: face(W / 2, 0, PI / 2) };
  const IN = { front: face(0, D / 2 - T, PI), back: face(0, -D / 2 + T, 0), left: face(-W / 2 + T, 0, PI / 2), right: face(W / 2 - T, 0, -PI / 2) };
  const GY = FL + 1.5;
  for (const x of [-4.0, 1.9, 4.5]) { winOut(OUT.front, x, GY, .95, 1.4); winIn(IN.front, -x, GY, .95, 1.4); }
  for (const z of [4.1, -1.2]) { winOut(OUT.right, -z, GY, .95, 1.4, false); winIn(IN.right, z, GY, .95, 1.4); }
  winOut(OUT.left, 4.0, GY, .95, 1.4, false); winIn(IN.left, -4.0, GY, .95, 1.4); winOut(OUT.left, -2.5, GY, .95, 1.4, false);
  winOut(OUT.back, 2.0, FL + 1.85, .9, .9, false); winIn(IN.back, -2.0, FL + 1.85, .9, .9);     // Rory's window, over the bed
  winOut(OUT.back, -4.35, FL + 1.85, .9, .9, false); winIn(IN.back, 4.35, FL + 1.85, .9, .9); // kitchen window over the sink
  // wreaths and lanterns flanking the front door
  wreath(OUT.front, -2.9, FL + 1.75, .12, .3, true); wreath(OUT.front, .9, FL + 1.75, .12, .3, true);
  for (const x of [-2.0, 0]) { box(.16, .26, .16, DARK, x, FL + 1.85, .12, OUT.front, false); addBulb(OUT.front.localToWorld(new V(x, FL + 1.85, .22)), 'warm', { s: 1.15, mode: 2 }); }
  for (const s of [-1, 1]) box(.14, 2.6, .1, TRIM, -1 + s * .67, FL + 1.25, .05, OUT.front, false); box(1.5, .16, .12, TRIM, -1, FL + 2.53, .06, OUT.front, false);

  /* ---------------- doors (open automatically when you walk up) ---------------- */
  const doors = [];
  { const hinge = dyn(new THREE.Group()); hinge.userData.keepS = true; hinge.position.set(-1.6, FL, D / 2 - T / 2); g.add(hinge); hinge.updateMatrixWorld(true);
    const DM = std(0xf4f0e6, { r: .55 }); box(1.2, 2.43, .07, DM, .6, 1.215, 0, hinge);
    for (const s of [-1, 1]) { const gl = new THREE.Mesh(PLANE, GLASS_LIT[2]); gl.scale.set(.6, .7, 1); gl.position.set(.6, 1.72, s * .04); if (s < 0) gl.rotation.y = PI; hinge.add(gl); }
    box(.06, .06, .16, GOLD, 1.05, 1.05, 0, hinge, false); wreath(hinge, .6, 1.72, .07, .26, false);
    doors.push({ hinge, at: L(-1, 0, D / 2), r: 2.4, open: PI / 2 * .94, t: 0 }); }
  { const hinge = dyn(new THREE.Group()); hinge.userData.keepS = true; hinge.position.set(-3.15, FL, 0); g.add(hinge);   // Rory's door, off the living room
    box(1.1, 2.35, .06, std(0xe9eef4, { r: .6 }), .55, 1.175, 0, hinge); box(.05, .05, .14, GOLD, .98, 1.05, 0, hinge, false);
    const sign = new THREE.Mesh(PLANE, new THREE.MeshStandardMaterial({ map: canvasTex(128, 64, (x, w, h) => { x.fillStyle = '#f7f1e3'; x.fillRect(0, 0, w, h); x.fillStyle = '#2d4a73'; x.font = 'italic 600 34px Fraunces, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Rory', w / 2, h / 2 + 2); }) }));
    sign.scale.set(.36, .18, 1); sign.position.set(.55, 1.6, .035); hinge.add(sign);
    doors.push({ hinge, at: L(-2.6, 0, 0), r: 2.2, open: PI / 2 * .94, t: 0 }); }

  /* ================= UPPER FLOOR + ROOFS (hidden while you're inside) ================= */
  const ub0 = bulbs.length;
  wall(-W / 2, W / 2, -D / 2, D / 2, CY, H, mats(CLAP, CLAP, ROOF, CEIL, CLAP, CLAP), { parent: up, collide: false });
  box(W + .12, .18, D + .12, TRIM, 0, CY, 0, up, false);
  for (const [cx, cz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) box(.24, H - CY, .24, TRIM, cx * (W / 2 + .01), (CY + H) / 2, cz * (D / 2 + .01), up, false);
  const OU = { front: face(0, D / 2, 0, up), back: face(0, -D / 2, PI, up), left: face(-W / 2, 0, -PI / 2, up), right: face(W / 2, 0, PI / 2, up) };
  const UY = CY + 1.5;
  for (const x of [-4.4, -2.3, -.2]) winOut(OU.front, x, UY, .9, 1.2);
  winOut(OU.front, 3.3, UY, 1.05, 1.25);
  for (const z of [2.5, -2.5]) { winOut(OU.right, -z, UY, .9, 1.2, false); winOut(OU.left, z, UY, .9, 1.2, false); }
  for (const x of [-3, 0, 3]) winOut(OU.back, -x, UY, .9, 1.2, false);
  // main side-gabled roof
  { const rh = 3.0, ov = .45, a = Math.atan2(rh, D / 2), Ls = Math.hypot(D / 2, rh) + ov;
    const sh = new THREE.Shape([new THREE.Vector2(-D / 2, 0), new THREE.Vector2(D / 2, 0), new THREE.Vector2(0, rh)]);
    const pg = new THREE.ExtrudeGeometry(sh, { depth: W, bevelEnabled: false }); pg.translate(0, 0, -W / 2); pg.rotateY(PI / 2);
    occ.push(mesh(pg, CLAP, 0, H, 0, up));
    for (const s of [-1, 1]) {
      const c = new V(0, H + rh / 2, s * D / 4).add(new V(0, -Math.sin(a), s * Math.cos(a)).multiplyScalar(ov / 2)).add(new V(0, Math.cos(a) * .09, s * Math.sin(a) * .09));
      box(W + ov * 2, .17, Ls, ROOF, 0, c.y, c.z, up).rotation.x = s * a;
      box(W + ov * 2 - .1, .14, Ls * .96, SNOW, 0, c.y + Math.cos(a) * .15, c.z + s * Math.sin(a) * .15, up, false).rotation.x = s * a;
      box(W + ov * 2, .2, .1, TRIM, 0, H - Math.sin(a) * ov - .02, s * (D / 2 + Math.cos(a) * ov), up, false);
    }
    // a brick chimney on the left
    box(.8, 2.6, .8, std(0x8a4a3a, { r: .9 }), -4.2, H + 2.4, -1.4, up); box(.95, .14, .95, std(0x5f5c66), -4.2, H + 3.72, -1.4, up, false); box(.9, .12, .9, SNOW, -4.2, H + 3.82, -1.4, up, false);
  }
  // front cross-gable over the right-hand bay (the house's signature peak)
  { const GX = 3.3, GW = 5.0, rg = 2.55, gov = .35, a2 = Math.atan2(rg, GW / 2), Lg = Math.hypot(GW / 2, rg) + gov, Dg = D / 2 + gov;
    const sh = new THREE.Shape([new THREE.Vector2(-GW / 2, 0), new THREE.Vector2(GW / 2, 0), new THREE.Vector2(0, rg)]);
    occ.push(mesh(new THREE.ExtrudeGeometry(sh, { depth: D / 2 + .02, bevelEnabled: false }), CLAP, GX, H, 0, up));
    for (const s of [-1, 1]) {
      const c = new V(GX + s * GW / 4, H + rg / 2, 0).add(new V(s * Math.cos(a2), -Math.sin(a2), 0).multiplyScalar(gov / 2)).add(new V(-s * Math.sin(a2) * .09, Math.cos(a2) * .09, 0));
      box(Lg, .17, Dg, ROOF, c.x, c.y, Dg / 2, up).rotation.z = -s * a2;
      box(Lg * .96, .14, Dg - .1, SNOW, c.x - s * Math.sin(a2) * .15, c.y + Math.cos(a2) * .15, Dg / 2, up, false).rotation.z = -s * a2;
      box(Lg, .2, .1, TRIM, c.x, c.y - .06, Dg + .02, up, false).rotation.z = -s * a2;
    }
    const gf = face(0, D / 2 + .03, 0, up); winOut(gf, GX, H + .85, .7, .6);
  }
  const upperBulbs = bulbs.slice(ub0);

  /* ================= WRAPAROUND PORCH ================= */
  const PZ1 = D / 2 + 2.6, WX = -8.6, DECK = std(0xd9d4ca, { r: .8 });
  { const dm = [FOUND, FOUND, DECK, FOUND, FOUND, FOUND];
    const d1 = new THREE.Mesh(new THREE.BoxGeometry(12.4, FL, 2.6), dm); d1.position.set(.2, FL / 2, D / 2 + 1.3); d1.receiveShadow = true; g.add(d1);
    const d2 = new THREE.Mesh(new THREE.BoxGeometry(2.6, FL, 9.2), dm); d2.position.set(-7.3, FL / 2, 3.0); d2.receiveShadow = true; g.add(d2);
    const lat = (len) => { const t = LATTICE.clone(); t.needsUpdate = true; t.repeat.set(len / 1.6, 1); return new THREE.MeshStandardMaterial({ map: t, roughness: .9 }); };
    box(15.0, FL - .04, .03, lat(15), -1.1, FL / 2, PZ1 + .01, g, false); box(.03, FL - .04, 9.2, lat(9.2), WX - .01, FL / 2, 3.0, g, false); box(.03, FL - .04, 2.6, lat(2.6), 6.41, FL / 2, D / 2 + 1.3, g, false);
    // steps
    box(2.0, .3, .32, std(0x9a9ca4), -1, .15, PZ1 + .16, g); box(2.0, .15, .32, std(0x9a9ca4), -1, .075, PZ1 + .48, g);
    box(1.9, .03, .28, SNOW, -1, .31, PZ1 + .16, g, false); }
  // railings with balusters
  const balTex = canvasTex(256, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#f6f3ec'; for (let i = 0; i < 8; i++) x.fillRect(8 + i * 32, 0, 9, h); });
  function rail(ax, az, bx, bz) {
    const len = Math.hypot(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2, ry = Math.abs(bx - ax) > .01 ? 0 : PI / 2;
    const rg = new THREE.Group(); rg.position.set(mx, FL, mz); rg.rotation.y = ry; g.add(rg);
    box(len, .08, .12, TRIM, 0, .92, 0, rg, false); box(len, .06, .1, TRIM, 0, .12, 0, rg, false); box(len, .05, .15, SNOW, 0, .98, 0, rg, false);
    const t = balTex.clone(); t.needsUpdate = true; t.wrapS = THREE.RepeatWrapping; t.repeat.set(len / 1.25, 1);
    const p = new THREE.Mesh(PLANE, new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: .5, side: THREE.DoubleSide, roughness: .8 })); p.scale.set(len, .78, 1); p.position.y = .52; rg.add(p);
    if (ry) col(mx, mz, .08, len / 2); else col(mx, mz, len / 2, .08);
  }
  const PZ = PZ1 - .15, PX = WX + .15;
  for (const [a, b] of [[PX, -5.3], [-5.3, -2.15], [.15, 3.3], [3.3, 6.25]]) rail(a, PZ, b, PZ);
  rail(6.25, PZ, 6.25, D / 2 + .12);
  for (const [a, b] of [[PZ, 4.2], [4.2, 1.2], [1.2, -1.45]]) rail(PX, a, PX, b);
  rail(PX, -1.45, -6.1, -1.45);
  for (const [x, z] of [[PX, PZ], [-5.3, PZ], [-2.15, PZ], [.15, PZ], [3.3, PZ], [6.25, PZ], [6.25, D / 2 + .12], [PX, 4.2], [PX, 1.2], [PX, -1.45], [-6.1, -1.45]]) {
    box(.22, 2.62, .22, TRIM, x, FL + 1.31, z, g); box(.3, .12, .3, TRIM, x, FL + .06, z, g, false); circ(x, z, .16);
    box(.18, .13, .05, BOWRED, x, FL + 2.2, z + .12, g, false);
  }
  // porch roofs, snow, garland swags + multicolor lights
  { const fr = box(15.3, .16, 2.95, std(0x4a4f5c, { r: .8 }), -1.05, 3.15, D / 2 + 1.475, g); fr.rotation.x = .1;
    box(15.2, .1, 2.85, SNOW, -1.05, 3.27, D / 2 + 1.46, g, false).rotation.x = .1;
    const wr = box(2.95, .16, 7.0, std(0x4a4f5c, { r: .8 }), -7.475, 3.15, 1.7, g); wr.rotation.z = .1;
    box(2.85, .1, 6.9, SNOW, -7.46, 3.27, 1.7, g, false).rotation.z = .1;
    box(15.3, .22, .08, TRIM, -1.05, 2.93, PZ1 + .35, g, false); box(.08, .22, 9.7, TRIM, WX - .35, 2.93, 3.05, g, false);
    const EY = 2.84;
    const garland = (a, b, seg, sag) => { const n = Math.max(1, Math.round(a.distanceTo(b) / seg)), pts = [];
      for (let i = 0; i < n; i++) { const A = a.clone().lerp(b, i / n), B = a.clone().lerp(b, (i + 1) / n); for (let k = i ? 1 : 0; k <= 8; k++) { const t = k / 8, p = A.clone().lerp(B, t); p.y -= sag * 4 * t * (1 - t); pts.push(p); } if (i) box(.22, .16, .06, BOWRED, A.x, A.y - .02, A.z, g, false); }
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, .07, 6, false), WREATH, 0, 0, 0, g, false); };
    garland(new V(-8.7, EY, PZ1 + .4), new V(6.6, EY, PZ1 + .4), 1.6, .32); garland(new V(WX - .4, EY, PZ1 + .4), new V(WX - .4, EY, -1.8), 1.6, .32);
    scallops(g, new V(-8.7, EY, PZ1 + .5), new V(6.6, EY, PZ1 + .5), 1.6, 'multi', .32, .2); scallops(g, new V(WX - .5, EY, PZ1 + .4), new V(WX - .5, EY, -1.8), 1.6, 'multi', .32, .2); }
  // wicker porch chairs (seats)
  for (const x of [2.1, 4.5]) { const c = new THREE.Group(); c.position.set(x, FL, 6.35); g.add(c); const WK = std(0xece3cc, { r: .9 });
    box(.62, .38, .58, WK, 0, .3, 0, c); box(.56, .1, .5, PLAID, 0, .52, .02, c, false); box(.62, .62, .12, WK, 0, .78, -.24, c); for (const s of [-1, 1]) box(.1, .3, .58, WK, s * .31, .6, 0, c);
    circ(x, 6.35, .36); seat(x, 6.35, FL + .52, 0, 'a porch chair'); }

  /* ================= YARD ================= */
  function bush(x, z, s) {
    mesh(SPHERE, std(0x22422f, { r: 1, flat: true }), x, .5 * s, z, g).scale.set(.95 * s, .72 * s, .8 * s);
    mesh(SPHERE, SNOW, x, .88 * s, z, g, false).scale.set(.72 * s, .26 * s, .6 * s);
    for (let i = 0; i < 9; i++) { const a = rand() * PI * 2, e = rand() * 1.2; addBulb(L(x + Math.cos(a) * Math.cos(e) * .95 * s, .5 * s + Math.sin(e) * .7 * s, z + Math.sin(a) * Math.cos(e) * .8 * s), 'white', { s: .8 }); }
    circ(x, z, .55 * s);
  }
  for (const x of [-8.0, -6.5, -5.0, -3.4, 1.0, 2.6, 4.2, 5.8]) bush(x, PZ1 + .75, .9 + rand() * .3);
  for (const z of [6.0, 3.6, 1.2, -1.0]) bush(WX - .8, z, .9 + rand() * .3);
  // front walk + path lights, the lane, the drive
  const at = (x, z) => { const p = gpos(x, z); return [p.x, -p.z]; };                 // layout coords -> plane translate
  flat(new THREE.PlaneGeometry(11, 4.4).translate(...at(27.5, 50.5), 0), ROAD, .012, 1);      // short drive out to the square
  flat(new THREE.PlaneGeometry(4.2, 16.8).translate(...at(32.5, 56.7), 0), ROAD, .013, 1);
  flat(new THREE.PlaneGeometry(10, 3.8).translate(...at(39.5, 63.2), 0), ROAD, .013, 1);   // drive runs clear of the (bigger) house
  { const sx = 47 - (PZ1 + .64) * S; flat(new THREE.PlaneGeometry(sx - 34.6, 1.8).translate(...at((sx + 34.6) / 2, 50.5), 0), WALK, .02, 2); }
  for (const wx of [34.95, 35.6]) for (const dz of [-1.15, 1.15]) { const q = gpos(wx, 50.5 + dz), p = new V(q.x, 0, q.z);
    const pg = new THREE.Group(); pg.position.copy(p); scene.add(pg); mesh(new THREE.CylinderGeometry(.04, .05, .45, 6), DARK, 0, .22, 0, pg, false); mesh(new THREE.BoxGeometry(.14, .14, .14), glow(1.6, 1.15, .6), 0, .5, 0, pg, false); mesh(new THREE.ConeGeometry(.13, .1, 4), DARK, 0, .62, 0, pg, false).rotation.y = PI / 4; }
  { const a = gpos(33.2, 47.4), b = gpos(33.2, 55.6); lamp(a.x, a.z); lamp(b.x, b.z); }

  /* ---------------- the Jeep ---------------- */
  const jeep = (() => {
    const jp = gpos(38.6, 63.2), J = dyn(new THREE.Group()); J.userData.bakeAll = true; J.position.set(jp.x, 0, jp.z); J.rotation.y = -PI / 2 + PI; scene.add(J); J.updateMatrixWorld(true);
    const TAN = std(0xbaa683, { r: .55, m: .15 }), BLK = std(0x1e1f22, { r: .8 }), CHR = std(0xc9ccd2, { r: .25, m: .9 }), DG = std(0x1a2230, { r: .15, m: .3 });
    box(1.86, .72, 2.5, TAN, 0, .95, -.45, J); box(1.64, .44, 1.35, TAN, 0, 1.08, 1.43, J); box(1.72, .12, .22, TAN, 0, 1.3, .76, J, false);
    const grille = canvasTex(256, 128, (x, w, h) => { x.fillStyle = '#b9a582'; x.fillRect(0, 0, w, h); x.fillStyle = '#1a1a1c'; for (let i = 0; i < 7; i++) { x.beginPath(); x.roundRect(52 + i * 22, 22, 11, 84, 5); x.fill(); } });
    mesh(new THREE.BoxGeometry(1.4, .64, .08), [TAN, TAN, TAN, TAN, new THREE.MeshStandardMaterial({ map: grille, roughness: .6 }), TAN], 0, .98, 2.13, J);
    const HL = new THREE.MeshStandardMaterial({ color: 0xfff3d0, emissive: 0xfff0c8, emissiveIntensity: .12, roughness: .2 });
    const halos = [], beams = [];
    for (const s of [-1, 1]) {
      mesh(new THREE.TorusGeometry(.16, .035, 6, 18), CHR, s * .54, 1.02, 2.18, J, false);
      mesh(new THREE.CircleGeometry(.15, 18), HL, s * .54, 1.02, 2.19, J, false);
      const hs = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOWTEX, color: 0xfff0c8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); hs.scale.setScalar(1.3); hs.position.set(s * .54, 1.02, 2.3); J.add(hs); halos.push(hs);
      const bm = new THREE.Mesh(new THREE.ConeGeometry(.9, 5, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      bm.rotation.x = -PI / 2; bm.position.set(s * .54, .95, 2.2 + 2.5); J.add(bm); beams.push(bm);
      box(.3, .12, 1.15, BLK, s * 1.0, 1.0, 1.45, J, false); box(.24, .12, 1.0, BLK, s * .98, 1.0, -1.3, J, false);
      box(.12, .22, .04, std(0xc4202b, { e: 0x5a0a0a, ei: 1 }), s * .8, 1.02, -1.71, J, false);
      box(.06, .16, .2, BLK, s * .98, 1.45, .62, J, false);
      for (const wz of [1.45, -1.3]) { const w = mesh(new THREE.CylinderGeometry(.42, .42, .34, 18), std(0x18181a, { r: .9 }), s * .92, .42, wz, J); w.rotation.z = PI / 2;
        const hb = mesh(new THREE.CylinderGeometry(.22, .22, .36, 12), CHR, s * .92, .42, wz, J, false); hb.rotation.z = PI / 2; }
      const sw = new THREE.Mesh(PLANE, DG); sw.scale.set(1.55, .48, 1); sw.rotation.y = s * PI / 2; sw.position.set(s * .915, 1.78, -.6); J.add(sw);
    }
    box(1.98, .18, .26, BLK, 0, .55, 2.25, J); box(1.9, .18, .22, BLK, 0, .6, -1.78, J);
    box(1.82, .78, 2.05, TAN, 0, 1.69, -.62, J);
    const ws = box(1.74, .78, .06, TAN, 0, 1.68, .46, J); ws.rotation.x = -.2;
    const wg = new THREE.Mesh(PLANE, DG); wg.scale.set(1.5, .6, 1); wg.position.set(0, 1.69, .5); wg.rotation.x = -.2; J.add(wg);
    const rw = new THREE.Mesh(PLANE, DG); rw.scale.set(1.4, .45, 1); rw.rotation.y = PI; rw.position.set(0, 1.8, -1.651); J.add(rw);
    const sp = mesh(new THREE.CylinderGeometry(.4, .4, .3, 18), std(0x18181a, { r: .9 }), 0, 1.15, -1.95, J); sp.rotation.x = PI / 2;
    const spc = mesh(new THREE.CylinderGeometry(.3, .3, .32, 14), TAN, 0, 1.15, -1.95, J, false); spc.rotation.x = PI / 2;
    const plate = canvasTex(256, 128, (x, w, h) => { x.fillStyle = '#d6e4f2'; x.fillRect(0, 0, w, h); x.strokeStyle = '#1f2f55'; x.lineWidth = 6; x.strokeRect(4, 4, w - 8, h - 8); x.fillStyle = '#1f2f55'; x.textAlign = 'center'; x.font = '800 22px Nunito, sans-serif'; x.fillText('CONNECTICUT', w / 2, 30); x.font = '800 60px Nunito, sans-serif'; x.fillText('COFFEE', w / 2, 98); });
    const pl = new THREE.Mesh(PLANE, new THREE.MeshStandardMaterial({ map: plate })); pl.scale.set(.5, .25, 1); pl.position.set(0, .62, 2.39); J.add(pl);
    box(1.5, .06, 1.15, SNOW, 0, 1.33, 1.45, J, false); box(1.7, .08, 1.9, SNOW, 0, 2.12, -.62, J, false);
    const pos = J.position.clone(); colliders.push({ type: 'box', x: pos.x, z: pos.z, hw: 1.02, hd: 2.15, rot: J.rotation.y });
    lightSpots.push({ pos: J.localToWorld(new V(0, 3, 0)), color: 0xffb46a, int: 8 });
    return { g: J, pos, setLights(k) { HL.emissiveIntensity = .12 + k * 2.6; halos.forEach(h => { h.material.opacity = .9 * k; }); beams.forEach(b => { b.material.opacity = .12 * k; }); } };
  })();

  /* ---------------- the mailbox at the end of the lane ---------------- */
  const mailbox = (() => {
    const mp = gpos(31.6, 53.6), M = dyn(new THREE.Group()); M.position.set(mp.x, 0, mp.z); M.rotation.y = PI + PI; scene.add(M); M.updateMatrixWorld(true);
    const MB = std(0x26332c, { r: .5, m: .3 });
    box(.12, 1.05, .12, std(0x5a3a26), 0, .52, 0, M); box(.34, .22, .56, MB, 0, 1.12, .05, M); const cy = mesh(new THREE.CylinderGeometry(.17, .17, .56, 14), MB, 0, 1.22, .05, M); cy.rotation.x = PI / 2;
    box(.3, .06, .5, SNOW, 0, 1.4, .05, M, false);
    const nm = new THREE.Mesh(PLANE, new THREE.MeshStandardMaterial({ map: canvasTex(256, 64, (x, w, h) => { x.fillStyle = '#f4efe6'; x.fillRect(0, 0, w, h); x.fillStyle = '#26332c'; x.font = '800 40px Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('GILMORE', w / 2, h / 2 + 2); }) }));
    nm.scale.set(.5, .12, 1); nm.rotation.y = -PI / 2; nm.position.set(-.18, 1.12, .05); M.add(nm);
    const flag = new THREE.Group(); flag.position.set(.19, 1.08, -.1); M.add(flag); box(.02, .32, .05, BOWRED, 0, .14, 0, flag, false); box(.02, .1, .14, BOWRED, 0, .26, .06, flag, false); flag.rotation.x = PI / 2;
    const letter = new THREE.Group(); letter.position.set(0, 1.15, .3); M.add(letter); letter.visible = false;   // a red Christmas-card envelope
    box(.22, .02, .3, std(0xb3172b, { r: .7 }), 0, 0, 0, letter, false); box(.16, .021, .03, std(0xf4efe6), 0, .001, .1, letter, false); mesh(new THREE.CylinderGeometry(.03, .03, .025, 12), GOLD, 0, .01, -.02, letter, false);
    colliders.push({ type: 'circle', x: M.position.x, z: M.position.z, r: .3 });
    return { g: M, pos: M.position.clone(), flag, letter };
  })();

  /* ---------------- height zones: porch, steps and the raised floor ---------------- */
  heightZones.push((x, z) => {
    let dx = x - HX, dz = z - HZ, lx = dx * Math.cos(ROT) - dz * Math.sin(ROT), lz = dx * Math.sin(ROT) + dz * Math.cos(ROT);
    lx /= S; lz /= S;
    if (Math.abs(lx) < W / 2 && lz > -D / 2 && lz < D / 2) return FL;
    if (lx > -6.2 && lx < 6.4 && lz >= D / 2 && lz <= PZ1) return FL;
    if (lx > WX && lx <= -6 && lz > -1.6 && lz <= PZ1) return FL;
    if (lx > -2 && lx < 0 && lz > PZ1 && lz <= PZ1 + .64) return lz <= PZ1 + .32 ? .3 : .15;
    return null;
  });

  /* ---------------- lights ---------------- */
  const il = new THREE.PointLight(0xffd2a0, 13, 17, 1.3); il.position.copy(L(1.6, CY - .35, 2.6)); scene.add(il);
  for (const [x, y, z, c, int] of [[2.6, CY - .6, 2.6, 0xffc890, 9], [-2, CY - .6, -2.4, 0xffe0b0, 8], [3.3, CY - .6, -2.6, 0xffc890, 7], [-1, 2.6, 6.0, 0xffb46a, 7]]) lightSpots.push({ pos: L(x, y, z), color: c, int });

  for (const m of occ) occluders.push(m);
  // shrink a set of bulbs to nothing (or back) in the shared instanced mesh
  const M4 = new THREE.Matrix4(), QI = new THREE.Quaternion(), SV = new V(), idx = new Map();
  function hideBulbs(list, hide) {
    if (!townBulbs) return; if (!idx.size) townBulbs.list.forEach((b, i) => idx.set(b, i));
    for (const b of list) { const i = idx.get(b); if (i === undefined) continue; M4.compose(b.p, QI, SV.setScalar(hide ? 0 : b.s)); townBulbs.im.setMatrixAt(i, M4); }
    townBulbs.im.instanceMatrix.needsUpdate = true;
  }
  const api = {
    group: g, up, w: W, d: D, rot: ROT, FL, CY, L, doors, jeep, mailbox, coffee, fridge, upperBulbs, treeBulbs,
    tv: { set(k, c = 0x9fc4ff) { tvScreen.emissive.setHex(c).multiplyScalar(k); tvScreen.color.setHex(k > .05 ? 0x223040 : 0x0c0f14); } },
    food: null, isIn: false, ceil: false, roryNote,
    doorWorld: L(-1, 0, PZ1 + 1.2),
    inside(p) { const q = g.worldToLocal(p.clone()); return (Math.abs(q.x) < W / 2 - T && q.z > -D / 2 + .05 && q.z < D / 2 - T + .05); },
    /** Inside, the ceiling and walls stay up: the shoulder camera works with them (walls push it in). */
    refresh() {
      up.visible = true; hideBulbs(upperBulbs, false);
      for (const m of occ) if (!occluders.includes(m)) occluders.push(m);
    },
    tree: { lit: false, light(k) { treeBulbs.forEach((b, i) => { b.on = Math.max(.03, Math.min(1, (k - i / treeBulbs.length) * 6)); }); } },
  };
  // movie-night food (hidden until the scene)
  { const F = dyn(new THREE.Group()); F.position.copy(L(2.95, FL + .47, 2.75)); F.rotation.y = ROT; scene.add(F); F.visible = false;
    box(.5, .05, .5, std(0xc9a070, { r: 1 }), 0, .03, .3, F, false);
    for (const [x, z] of [[-.1, -.25], [.12, -.1], [.0, -.45]]) { box(.14, .16, .12, std(0xf4f0e6, { r: .8 }), x, .08, z, F, false); box(.142, .03, .122, std(0xb3172b), x, .12, z, F, false); }
    mesh(new THREE.CylinderGeometry(.16, .11, .12, 14), std(0x2d4a73), .2, .06, .1, F, false);
    for (let i = 0; i < 14; i++) mesh(SPHERE, std(0xfff2c8, { r: 1 }), .2 + (rand() - .5) * .18, .13 + rand() * .06, .1 + (rand() - .5) * .18, F, false).scale.setScalar(.035);
    api.food = F; }
  { const pts = []; for (let x = -18; x <= 23; x += 5) for (let z = -19; z <= 19; z += 5) pts.push(new V(HX + x, 1, HZ + z)); clearHills(pts); }
  INDOORS.push({ name: 'Inside the Gilmore House', inside: p => api.inside(p), toast: '🏠 The Gilmore house · coffee in the kitchen, movies on the couch' });
  return api;
})();
