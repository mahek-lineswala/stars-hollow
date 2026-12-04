// Stars Hollow Books: a big walk-in bookshop (brick front, white name band,
// striped awnings, open door with fanlight) full of real shelves of books.
import * as THREE from 'three';
import { SHOPS, onRing, face, windowAt, wreath } from '../../world/kit.js';
import { scene } from '../../core/engine.js';
import { DARK, GOLD, PLANE, SNOW, SPHERE, WREATH, BOWRED, box, canvasTex, cylBetween, glow, mesh, signMesh, signTex, std } from '../../core/materials.js';
import { PI, V, R, pick, rand } from '../../core/utils.js';
import { SEATS, colliders, lightSpots, occluders, INDOORS } from '../../core/state.js';
import { addBulb, scallops, stringLights } from '../../core/bulbs.js';

export const SECTION_SPOTS = {};
export const DOOR = { hinge: null, col: null }; // the front door (opened by interaction.js) // section id -> { stand, look, cam } in world space

export const BOOKSHOP = (() => {
  const w = 13, d = 11, H = 7.6, CH = 4.4;
  const p = onRing(50, d);
  const g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = p.rot; scene.add(g); g.updateMatrixWorld(true);
  const brick = std(0x8e3a2c, { r: .92 }), green = std(0x2c4a3b, { r: .85 }), cream = std(0xf1e8d6, { r: .8 }), trim = std(0xf4efe6, { r: .6 });
  const wood = std(0x5c3b26, { r: .7 }), woodL = std(0x7a5236, { r: .7 });
  const L2W = (x, y, z) => g.localToWorld(new V(x, y, z));
  const col = (lx, lz, hw, hd, rot = 0) => { const c = L2W(lx, 0, lz); colliders.push({ type: 'box', x: c.x, z: c.z, hw, hd, rot: p.rot + rot }); };
  const W = (bw, bh, bd, mats, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mats); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); occluders.push(m); return m; };

  // ---------- shell ----------
  for (const s of [-1, 1]) { W(.3, CH, d, s > 0 ? [brick, green, brick, brick, brick, brick] : [green, brick, brick, brick, brick, brick], s * (w / 2 - .15), CH / 2, 0); col(s * (w / 2 - .15), 0, .15, d / 2); }
  W(w - .6, CH, .3, [brick, brick, brick, brick, green, brick], 0, CH / 2, -d / 2 + .15); col(0, -d / 2 + .15, w / 2, .15);
  W(w, H - CH, d, [brick, brick, brick, cream, brick, brick], 0, CH + (H - CH) / 2, 0);
  box(w + .14, .2, d + .14, std(0x5f5c66), 0, .1, 0, g);
  // ceiling beams
  for (let i = -2; i <= 2; i++) box(w - .6, .22, .22, woodL, 0, CH - .11, i * 2.1, g, false);

  // ---------- front: big display windows, open door with fanlight ----------
  const fz = d / 2 - .15, fm = [brick, brick, brick, brick, brick, green], DW = .9;
  for (const s of [-1, 1]) {
    const x0 = s * DW, x1 = s * w / 2, cx = (x0 + x1) / 2, len = Math.abs(x1 - x0);
    W(len, .75, .3, fm, cx, .375, fz); W(len, CH - 3.35, .3, fm, cx, 3.35 + (CH - 3.35) / 2, fz);
    for (const px of [x1 - s * .15, x0 + s * .15]) W(.3, CH, .3, fm, px, CH / 2, fz);
    col(cx, fz, len / 2, .15);
    const a = x0 + s * .3, b = x1 - s * .3;
    const gl = new THREE.Mesh(PLANE, new THREE.MeshStandardMaterial({ color: 0xd6e6ff, transparent: true, opacity: .12, roughness: .05, metalness: .2, side: THREE.DoubleSide, depthWrite: false }));
    gl.scale.set(Math.abs(b - a), 2.6, 1); gl.position.set((a + b) / 2, 2.05, fz + .02); g.add(gl);
    for (let k = 1; k < 4; k++) box(.06, 2.6, .08, trim, a + (b - a) * k / 4, 2.05, fz + .05, g, false);
    box(Math.abs(b - a) + .1, .08, .1, trim, (a + b) / 2, .76, fz + .05, g, false); box(Math.abs(b - a) + .1, .08, .1, trim, (a + b) / 2, 3.36, fz + .05, g, false);
  }
  W(DW * 2, CH - 3.0, .3, fm, 0, 3.0 + (CH - 3.0) / 2, fz);
  const front = face(g, 'front', w, d);
  // door surround + fanlight
  for (const s of [-1, 1]) box(.22, 3.0, .14, trim, s * (DW + .05), 1.5, .07, front);
  const fan = new THREE.Mesh(new THREE.CircleGeometry(.85, 24, 0, PI), glow(1.4, 1.0, .55)); fan.position.set(0, 2.3, .03); fan.scale.y = .62; front.add(fan);
  for (let i = 1; i < 6; i++) { const a = i / 6 * PI; box(.03, .5, .02, trim, Math.cos(a) * .42, 2.3 + Math.sin(a) * .32, .05, front, false).rotation.z = a - PI / 2; }
  box(1.9, .1, .1, trim, 0, 2.3, .07, front, false);
  const hinge = new THREE.Group(); hinge.position.set(DW - .05, 0, fz - .2); hinge.rotation.y = 0; hinge.userData.dynamic = true; g.add(hinge);
  { const c = L2W(0, 0, fz - .15); DOOR.col = { type: 'box', x: c.x, z: c.z, hw: DW, hd: .2, rot: p.rot, off: false }; colliders.push(DOOR.col); DOOR.hinge = hinge; }
  box(1.7, 2.28, .06, std(0xf4efe6, { r: .5 }), -.85, 1.14, 0, hinge, false);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) { const pl = new THREE.Mesh(PLANE, glow(1.1, .85, .55)); pl.scale.set(.5, .32, 1); pl.position.set(-1.25 + c * .78, 1.25 + r * .36, .04); hinge.add(pl); }
  box(2.4, .16, 1.0, std(0x8a8c96), 0, .08, .5, front);
  wreath(front, -DW - .55, 2.6, .12, .24);
  // white name band
  const band = signTex([{ t: 'STARS HOLLOW BOOKS', size: 112, y: .55, ls: 14, color: '#1f2a24' }], { w: 2048, h: 180, bg: '#f4efe6', radius: 4 });
  box(w + .1, .8, .2, trim, 0, 3.95, .1, front);
  signMesh(band, w - .4, .7, front, 0, 3.95, .21, .28);
  // striped awnings over the windows
  const stripes = canvasTex(256, 64, (x, W2, H2) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#f4efe6' : '#1e1e24'; x.fillRect(i * 16, 0, 16, H2); } });
  stripes.wrapS = THREE.RepeatWrapping; stripes.repeat.set(3, 1);
  for (const s of [-1, 1]) {
    const cx = s * (DW + w / 2) / 2, len = w / 2 - DW - .2;
    const aw = box(len, .05, 1.2, new THREE.MeshStandardMaterial({ map: stripes, roughness: .9 }), cx, 3.25, .55, front); aw.rotation.x = .42;
    box(len - .1, .05, 1.1, SNOW, cx, 3.32, .53, front, false).rotation.x = .42;
    const val = box(len, .2, .03, new THREE.MeshStandardMaterial({ map: stripes, roughness: .9 }), cx, 2.92, 1.1, front, false);
    scallops(front, new V(cx - len / 2, 2.85, 1.13), new V(cx + len / 2, 2.85, 1.13), 1.1, 'warm', .12);
    // window box with evergreens and berries
    box(len * .8, .3, .32, std(0x24402e), cx, .6, .2, front);
    for (let i = 0; i < 9; i++) { const x = cx - len * .37 + len * .74 * i / 8; mesh(new THREE.ConeGeometry(.12, .34, 6), std(0x1e4d31, { flat: true }), x, .9, .2, front, false); mesh(SPHERE, BOWRED, x + .06, .82, .3, front, false).scale.setScalar(.035); }
  }
  // upper storey: shuttered windows + cornice
  for (let i = 0; i < 4; i++) windowAt(front, -w / 2 + w * (i + .5) / 4, 5.9, 1.0, 1.35, { trim, shutters: std(0x2c3a34), candle: true, wreath: true, wreathChance: .6 });
  box(w + .5, .3, d + .5, trim, 0, H + .12, 0, g); box(w + .35, .2, d + .35, SNOW, 0, H + .34, 0, g, false);
  scallops(g, new V(-w / 2 - .25, H - .02, d / 2 + .3), new V(w / 2 + .25, H - .02, d / 2 + .3), 1.3, 'warm', .2);
  // planters by the door
  for (const s of [-1, 1]) {
    const x = s * 1.45; mesh(new THREE.CylinderGeometry(.32, .26, .5, 12), std(0xb8a57a, { r: 1 }), x, .25, .55, front);
    for (let k = 0; k < 3; k++) mesh(new THREE.ConeGeometry(.3 - k * .08, .4, 8), std(0x1e4d31, { flat: true }), x, .7 + k * .28, .55, front, false);
    box(.22, .12, .06, BOWRED, x, .62, .85, front, false);
    for (let k = 0; k < 18; k++) { const t = k / 18, a = t * PI * 6, r = .3 - t * .24; const bp = new V(x + Math.cos(a) * r, .55 + t * .85, .55 + Math.sin(a) * r); front.localToWorld(bp); addBulb(bp, 'warm', { s: .6 }); }
    const c = front.localToWorld(new V(x, 0, .55)); colliders.push({ type: 'circle', x: c.x, z: c.z, r: .38 });
  }
  // hanging oval sign on a bracket (right of the door)
  {
    const IRON = std(0x1b1b20, { r: .5, m: .6 }), sx = 1.95, sy = 3.0;
    box(.05, .05, 1.1, IRON, sx, sy, .55, front, false); mesh(cylBetween(new V(sx, sy - .5, .02), new V(sx, sy, .75), .02, .02, 5), IRON, 0, 0, 0, front, false);
    const tex = canvasTex(400, 520, (x, W2, H2) => { x.fillStyle = '#2b2b30'; x.beginPath(); x.ellipse(W2 / 2, H2 / 2, W2 / 2 - 6, H2 / 2 - 6, 0, 0, PI * 2); x.fill(); x.fillStyle = '#f4efe6'; x.beginPath(); x.ellipse(W2 / 2, H2 / 2, W2 / 2 - 20, H2 / 2 - 20, 0, 0, PI * 2); x.fill();
      x.fillStyle = '#1f2a24'; x.textAlign = 'center'; x.font = 'italic 600 52px Fraunces, serif'; x.fillText('Stars Hollow', W2 / 2, 140);
      x.fillStyle = '#8e3a2c'; x.fillRect(W2 / 2 - 70, 200, 140, 110); x.fillStyle = '#f4efe6'; x.fillRect(W2 / 2 - 4, 200, 8, 110); x.strokeStyle = '#1f2a24'; x.lineWidth = 4; x.strokeRect(W2 / 2 - 70, 200, 140, 110);
      x.fillStyle = '#1f2a24'; x.font = '800 44px Nunito, sans-serif'; x.letterSpacing = '6px'; x.fillText('BOOKSHOP', W2 / 2 + 3, 390); x.letterSpacing = '0px'; });
    const bd = new THREE.Group(); bd.position.set(sx, sy - .55, .65); bd.rotation.y = PI / 2; front.add(bd);
    for (const s of [1, -1]) { const m = signMesh(tex, .72, .94, bd, 0, 0, s * .02, .3); if (s < 0) m.rotation.y = PI; }
    for (const z of [.4, .9]) box(.015, .1, .015, IRON, sx, sy - .05, z, front, false);
  }
  // sandwich-board chalkboard on the sidewalk
  {
    const sb = new THREE.Group(); sb.position.set(-2.6, 0, 1.6); sb.rotation.y = .35; front.add(sb);
    const ch = canvasTex(320, 480, (x, W2, H2) => { x.fillStyle = '#6b4a2e'; x.fillRect(0, 0, W2, H2); x.fillStyle = '#25332c'; x.fillRect(14, 14, W2 - 28, H2 - 28); x.textAlign = 'center';
      x.fillStyle = '#f1ead6'; x.font = '800 30px Nunito'; x.fillText('HOLIDAY HOURS', W2 / 2, 70); x.font = 'italic 600 34px Fraunces'; x.fillStyle = '#ffd7a0'; x.fillText('open late', W2 / 2, 120);
      x.fillStyle = '#f1ead6'; x.font = 'italic 600 30px Fraunces'; x.fillText('Classics shelf', W2 / 2, 200); x.fillText('restocked!', W2 / 2, 238); x.fillText('cocoa · gift wrap', W2 / 2, 310); x.fillStyle = '#ff9b9b'; x.fillText('cat on duty', W2 / 2, 400); });
    for (const s of [1, -1]) { const pnl = new THREE.Group(); pnl.position.z = s * .12; pnl.rotation.x = s * -.16; sb.add(pnl); box(.66, 1.0, .04, std(0x6b4a2e), 0, .55, 0, pnl); const m = signMesh(ch, .58, .88, pnl, 0, .58, s * .03, .2); if (s < 0) m.rotation.y = PI; }
    const c = front.localToWorld(new V(-2.6, 0, 1.6)); colliders.push({ type: 'circle', x: c.x, z: c.z, r: .45 });
  }

  // ---------- interior ----------
  const planks = canvasTex(256, 256, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = ['#7a5236', '#6e4a30', '#84593a', '#72503a'][i % 4]; x.fillRect(0, i * 32, 256, 32); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, i * 32, 256, 2); x.fillRect((i * 97) % 256, i * 32, 2, 32); } });
  planks.wrapS = planks.wrapT = THREE.RepeatWrapping; planks.repeat.set(4, 4);
  const fl = new THREE.Mesh(PLANE, new THREE.MeshStandardMaterial({ map: planks, roughness: .55, polygonOffset: true, polygonOffsetFactor: -6 }));
  fl.rotation.x = -PI / 2; fl.scale.set(w - .6, d - .6, 1); fl.position.y = .025; fl.receiveShadow = true; g.add(fl);
  const rugT = canvasTex(256, 160, (x, W2, H2) => { x.fillStyle = '#7a2230'; x.fillRect(0, 0, W2, H2); x.strokeStyle = '#d9b46a'; x.lineWidth = 6; x.strokeRect(14, 14, W2 - 28, H2 - 28); x.strokeStyle = '#2c4a3b'; x.lineWidth = 10; x.strokeRect(30, 30, W2 - 60, H2 - 60);
    x.fillStyle = '#d9b46a'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(W2 / 2, H2 / 2, 8 + i * 10, 0, PI * 2); x.strokeStyle = i % 2 ? '#d9b46a' : '#2c4a3b'; x.lineWidth = 4; x.stroke(); } });
  const rug = new THREE.Mesh(PLANE, new THREE.MeshStandardMaterial({ map: rugT, roughness: 1, polygonOffset: true, polygonOffsetFactor: -8 })); rug.rotation.x = -PI / 2; rug.scale.set(4.2, 2.6, 1); rug.position.set(0, .03, -.6); g.add(rug);

  // book spines (one instanced mesh for the whole shop)
  const books = [], COLS = [0x7a2230, 0x2c4a3b, 0x1f3550, 0xb8863b, 0x5a2a4a, 0x8a5a2a, 0x2f2f36, 0xe9dfc8, 0x3f6f6a, 0x9a3b2a, 0x4a5a2a, 0xc9b48a, 0x6b2a3a, 0x2a4a6a];
  const shelfUnits = [];
  function shelfUnit(cx, cz, len, rotY, rows, rowH = .42, depth = .4, opts = {}) {
    const u = new THREE.Group(); u.position.set(cx, 0, cz); u.rotation.y = rotY; g.add(u); u.updateMatrixWorld(true);
    const Ht = rows * rowH + .14;
    box(len + .08, Ht, .04, wood, 0, Ht / 2, -depth / 2, u);
    for (const s of [-1, 1]) box(.06, Ht, depth, wood, s * (len / 2 + .01), Ht / 2, 0, u);
    for (let r = 0; r <= rows; r++) box(len, .04, depth, woodL, 0, .1 + r * rowH, 0, u, false);
    box(len + .14, .1, depth + .06, wood, 0, Ht + .02, .02, u, false);
    const nUp = Math.max(1, Math.round(len / 1.0)); for (let k = 1; k < nUp; k++) box(.04, Ht, depth, wood, -len / 2 + len * k / nUp, Ht / 2, 0, u, false);
    for (let r = 0; r < rows; r++) {
      let x = -len / 2 + .05; const y0 = .12 + r * rowH;
      while (x < len / 2 - .08) {
        const bw = R(.035, .085), bh = R(.24, rowH - .07), bd = R(.24, depth - .06);
        if (rand() < .06) { x += R(.08, .25); continue; }
        const lean = rand() < .05 ? R(-.25, .25) : 0;
        books.push({ u, pos: new V(x + bw / 2, y0 + bh / 2, -depth / 2 + .02 + bd / 2), scale: new V(bw, bh, bd), rotZ: lean, c: pick(COLS) });
        x += bw + .004;
      }
    }
    shelfUnits.push(u); return u;
  }
  // wall shelving
  shelfUnit(0, -d / 2 + .52, w - .9, 0, 8);
  shelfUnit(-w / 2 + .52, -1.6, 7.0, PI / 2, 8);
  shelfUnit(w / 2 - .52, -2.3, 5.6, -PI / 2, 8);
  col(0, -d / 2 + .52, w / 2, .25); col(-w / 2 + .52, -1.6, .25, 3.55); col(w / 2 - .52, -2.3, .25, 2.85);
  // freestanding double-sided islands
  for (const s of [-1, 1]) {
    shelfUnit(s * 2.4 - .21, -1.2, 3.6, -PI / 2, 4); shelfUnit(s * 2.4 + .21, -1.2, 3.6, PI / 2, 4);
    box(.9, .06, 3.8, woodL, s * 2.4, 1.86, -1.2, g, false);
    col(s * 2.4, -1.2, .45, 1.85);
    // top-of-island display: a few books standing face-out
    for (let k = 0; k < 4; k++) { const bk = box(.05, .3, .22, std(pick(COLS)), s * 2.4, 2.05, -2.5 + k * .85, g, false); bk.rotation.y = PI / 2; }
  }
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .8 }), books.length);
  const m4 = new THREE.Matrix4(), tc = new THREE.Color(), q = new THREE.Quaternion();
  books.forEach((b, i) => { q.setFromEuler(new THREE.Euler(0, 0, b.rotZ)); m4.compose(b.pos, q, b.scale); m4.premultiply(b.u.matrixWorld); im.setMatrixAt(i, m4); tc.setHex(b.c).offsetHSL(0, 0, R(-.06, .06)); im.setColorAt(i, tc); });
  im.castShadow = false; im.receiveShadow = true; scene.add(im);
  // gold band on spines (a little sparkle on the shelves)
  // rolling ladder on the back wall
  { const rl = box(w - 1.2, .04, .04, std(0xb8863b, { m: .8, r: .3 }), 0, 3.5, -d / 2 + .8, g, false);
    const lad = new THREE.Group(); lad.position.set(-2.8, 0, -d / 2 + 1.25); lad.rotation.x = -.18; g.add(lad);
    for (const s of [-1, 1]) box(.05, 3.6, .05, woodL, s * .25, 1.8, 0, lad, false);
    for (let k = 0; k < 11; k++) box(.5, .035, .05, woodL, 0, .25 + k * .32, 0, lad, false);
    col(-2.8, -d / 2 + 1.25, .3, .2); }
  // section signs hung on the shelves
  const SIGNS = [
    ['classics', 'Classics', 0, 3.72, -d / 2 + .78, 0, 3.0],
    ['fiction', 'Fiction & Literature', -w / 2 + .78, 3.72, -3.4, PI / 2, 2.4],
    ['mystery', 'Mystery & Crime', -w / 2 + .78, 3.72, .2, PI / 2, 2.2],
    ['poetry', 'Poetry & Plays', w / 2 - .78, 3.72, -3.6, -PI / 2, 2.2],
    ['children', "Children's Corner", w / 2 - .78, 3.72, -1.0, -PI / 2, 2.2],
    ['history', 'History & Ideas', -2.4, 2.4, .75, 0, 1.6],
    ['love', 'Love Stories', 2.4, 2.4, .75, 0, 1.6],
  ];
  for (const [id, label, x, y, z, ry, sw] of SIGNS) {
    const sg = new THREE.Group(); sg.position.set(x, y, z); sg.rotation.y = ry; g.add(sg);
    const tex = signTex([{ t: label, size: 92, y: .54, style: 'italic', color: '#f4efe6' }], { w: 1024, h: 200, bg: '#2c4a3b', border: '#d9b46a', radius: 18 });
    box(sw + .08, .46, .04, std(0xd9b46a, { m: .5, r: .4 }), 0, 0, -.02, sg, false);
    signMesh(tex, sw, .42, sg, 0, 0, .01, .35);
    sg.updateMatrixWorld(true);
    const dir = new V(Math.sin(ry), 0, Math.cos(ry));
    SECTION_SPOTS[id] = {
      stand: L2W(x + dir.x * 1.6, 0, z + dir.z * 1.6),
      look: L2W(x, 1.9, z),
      cam: L2W(x + dir.x * 3.6 + dir.z * 1.2, 2.3, z + dir.z * 3.6 - dir.x * 1.2),
    };
  }
  // front tables: Holiday Reads + Staff Picks
  const tables = { holiday: [-2.7, 3.0], staff: [2.6, 3.0] };
  for (const [id, [tx, tz]] of Object.entries(tables)) {
    box(1.8, .06, 1.0, woodL, tx, .82, tz, g); for (const a of [-1, 1]) for (const b of [-1, 1]) box(.06, .8, .06, wood, tx + a * .8, .4, tz + b * .42, g, false);
    for (let k = 0; k < 6; k++) { const sx = tx - .6 + (k % 3) * .6, sz = tz - .22 + Math.floor(k / 3) * .44; let y = .85; const n = 2 + Math.floor(rand() * 4);
      for (let j = 0; j < n; j++) { const bh = R(.04, .07); const bk = box(R(.32, .4), bh, R(.22, .28), std(pick(COLS), { r: .8 }), sx, y + bh / 2, sz, g, false); bk.rotation.y = R(-.2, .2); y += bh; } }
    col(tx, tz, .95, .55);
    const card = signTex([{ t: id === 'holiday' ? 'Holiday Reads' : 'Staff Picks', size: 84, y: .5, style: 'italic', color: '#2a2233' }], { w: 512, h: 160, bg: '#fbf5ea', border: '#b8322d', radius: 10 });
    const cg = new THREE.Group(); cg.position.set(tx, 1.15, tz + .45); g.add(cg); box(.04, .3, .04, DARK, 0, -.17, 0, cg, false); signMesh(card, .7, .22, cg, 0, 0, 0, .3);
    SECTION_SPOTS[id] = { stand: L2W(tx, 0, tz + 1.4), look: L2W(tx, .9, tz), cam: L2W(tx + 1.4, 2.2, tz + 2.6) };
  }
  // a little tree on the holiday table
  { const tg = new THREE.Group(); tg.position.set(-2.7, .85, 2.75); g.add(tg); tg.updateMatrixWorld(true);
    for (let i = 0; i < 3; i++) mesh(new THREE.ConeGeometry(.28 - i * .07, .35, 9), std(0x1b4a33, { flat: true }), 0, .2 + i * .2, 0, tg, false);
    for (let i = 0; i < 24; i++) { const t = i / 24, a = t * PI * 2 * 3, r = .26 * (1 - t) + .03; const bp = new V(Math.cos(a) * r, .1 + t * .62, Math.sin(a) * r); tg.localToWorld(bp); addBulb(bp, 'multi', { s: .55 }); } }
  // counter + register
  { box(.7, 1.0, 2.4, std(0x4a3022, { r: .6 }), 5.0, .5, 2.6, g); box(.85, .06, 2.55, std(0x2c4a3b, { r: .4 }), 5.0, 1.03, 2.6, g, false);
    box(.4, .26, .32, std(0x9a7a3a, { m: .7, r: .35 }), 5.05, 1.2, 2.1, g, false); box(.3, .12, .02, glow(.9, .7, .3), 5.05, 1.33, 2.0, g, false);
    for (let k = 0; k < 3; k++) box(.3, .06, .22, std(pick(COLS)), 5.0, 1.09 + k * .06, 3.2, g, false);
    col(5.0, 2.6, .38, 1.25); }
  // reading nook: armchair, lamp, side table
  { const ch = new THREE.Group(); ch.position.set(-5.3, 0, 3.9); ch.rotation.y = 2.2; g.add(ch);
    const vel = std(0x6b2a3a, { r: 1 });
    box(.85, .42, .8, vel, 0, .3, 0, ch); box(.85, .75, .18, vel, 0, .85, -.32, ch); for (const s of [-1, 1]) box(.16, .55, .8, vel, s * .42, .55, 0, ch);
    box(.75, .12, .65, std(0x7a3a4a, { r: 1 }), 0, .55, .05, ch, false);
    const cpos = g.localToWorld(new V(-5.3, 0, 3.9)); colliders.push({ type: 'circle', x: cpos.x, z: cpos.z, r: .5 });
    SEATS.push({ pos: ch.localToWorld(new V(0, 0, .12)), h: .62, rot: p.rot + 2.2, name: 'the reading armchair' });
    mesh(new THREE.CylinderGeometry(.22, .25, .04, 14), DARK, -5.9, .02, 3.1, g, false); mesh(new THREE.CylinderGeometry(.02, .02, 1.5, 6), GOLD, -5.9, .77, 3.1, g, false);
    mesh(new THREE.CylinderGeometry(.16, .26, .28, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0xf1dcb0, side: THREE.DoubleSide, emissive: 0xffc070, emissiveIntensity: .6 }), -5.9, 1.55, 3.1, g, false);
    mesh(new THREE.CylinderGeometry(.25, .25, .04, 16), woodL, -4.6, .55, 4.7, g, false); mesh(new THREE.CylinderGeometry(.04, .04, .55, 6), wood, -4.6, .27, 4.7, g, false);
    for (let k = 0; k < 3; k++) box(.24, .05, .18, std(pick(COLS)), -4.6, .6 + k * .05, 4.7, g, false);
    const rug2 = new THREE.Mesh(PLANE, new THREE.MeshStandardMaterial({ map: rugT, roughness: 1, polygonOffset: true, polygonOffsetFactor: -8 })); rug2.rotation.x = -PI / 2; rug2.scale.set(2, 1.4, 1); rug2.position.set(-4.8, .03, 3.6); rug2.rotation.z = .5; g.add(rug2); }
  // garland along the shelf tops, pendant lamps, wreath
  for (const [a, b] of [[[-w / 2 + .7, 3.55, -d / 2 + .75], [w / 2 - .7, 3.55, -d / 2 + .75]], [[-w / 2 + .75, 3.55, -5], [-w / 2 + .75, 3.55, 1.8]], [[w / 2 - .75, 3.55, -5], [w / 2 - .75, 3.55, .4]]]) scallops(g, new V(...a), new V(...b), 1.4, 'warm', .25, .25);
  for (const [x, z] of [[-3.6, -2.8], [3.6, -2.8], [-1.2, 1.2], [1.2, 1.2], [0, -2.8]]) {
    box(.015, .7, .015, DARK, x, CH - .35, z, g, false);
    mesh(new THREE.CylinderGeometry(.08, .28, .26, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0x2c4a3b, side: THREE.DoubleSide, roughness: .5, metalness: .4 }), x, CH - .82, z, g, false);
    mesh(SPHERE, glow(1.5, 1.1, .6), x, CH - .9, z, g, false).scale.setScalar(.08);
  }
  for (const [x, z] of [[-3, -1.5], [3, 1.5]]) { const l = new THREE.PointLight(0xffc890, 14, 13, 1.4); l.position.copy(L2W(x, 3.6, z)); scene.add(l); }
  lightSpots.push({ pos: L2W(0, 2.8, d / 2 + 1.6), color: 0xffb46a, int: 12 });
  const shop = {
    id: 'books', group: g, w, d, porch: false,
    doorWorld: L2W(0, 0, d / 2 + 2.2),
    counter: L2W(4.2, 0, 2.6), nook: L2W(-4.6, 0, 3.4),
    inside(pos) { const v = g.worldToLocal(pos.clone()); return Math.abs(v.x) < w / 2 - .2 && v.z > -d / 2 && v.z < d / 2 - .2; },
  };
  INDOORS.push({ name: 'Stars Hollow Books', inside: shop.inside, toast: '📚 Stars Hollow Books · browse any section' });
  return shop;
})();
SHOPS.books = BOOKSHOP;

// The bookshop cat, curled up on the doorstep (animated by interaction.js)
export const CAT = (() => {
  const B = BOOKSHOP, g = new THREE.Group(); B.group.add(g); g.position.set(-.72, .16, B.d / 2 + .55); g.scale.setScalar(1.25); g.userData.dynamic = true;
  { const c = B.group.localToWorld(new V(-.72, 0, B.d / 2 + .55)); colliders.push({ type: 'circle', x: c.x, z: c.z, r: .28 }); }
  const fur = std(0xd9893a, { r: 1 }), wht = std(0xf4efe6, { r: 1 });
  const body = mesh(SPHERE, fur, 0, .15, 0, g); body.scale.set(.17, .14, .26);
  mesh(SPHERE, wht, 0, .12, .12, g, false).scale.set(.1, .09, .08);
  const head = new THREE.Group(); head.position.set(0, .3, .2); g.add(head);
  mesh(SPHERE, fur, 0, 0, 0, head).scale.setScalar(.12);
  for (const s of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(.045, .09, 4), fur, s * .065, .1, 0, head, false); e.rotation.z = -s * .25; mesh(SPHERE, std(0x2f5d2f), s * .045, .02, .1, head, false).scale.set(.022, .028, .01); }
  mesh(SPHERE, std(0xe88a9a), 0, -.02, .115, head, false).scale.setScalar(.015);
  const tail = new THREE.Group(); tail.position.set(0, .12, -.22); g.add(tail);
  mesh(new THREE.CapsuleGeometry(.03, .3, 4, 6), fur, 0, .12, -.08, tail, false).rotation.x = -.6;
  return { g, head, tail, body };
})();
