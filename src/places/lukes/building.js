// Luke's diner: a corner storefront in the old Williams Hardware building.
// Outside: cream name board, brick pilasters, blue panelling, curtained windows framed in lights,
// a recessed glass door up two steps, topiary urns and a shingled roof edge with garland.
// Inside: teal walls, the coffee bar (mug cubbies, chalkboard, pass-through, tiled menu wall),
// wooden stools, retro chrome tables, hardware-store tools on the wall and a staircase with stockings.
import * as THREE from 'three';
import { SHOPS, face, onRing, windowAt, wreath } from '../../world/kit.js';
import { scene } from '../../core/engine.js';
import { DARK, GOLD, PLANE, SNOW, SPHERE, WREATH, BOWRED, box, canvasTex, cylBetween, glow, mesh, signMesh, signTex, std } from '../../core/materials.js';
import { PI, V, R, pick, rand } from '../../core/utils.js';
import { G, SEATS, colliders, lightSpots, occluders, INDOORS } from '../../core/state.js';
import { addBulb, scallops, stringLights } from '../../core/bulbs.js';

export const LUKES = (() => {
  const w = 13, d = 11, H = 8.2, CH = 4.3;
  const p = onRing(204, d);
  const g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = p.rot; scene.add(g); g.updateMatrixWorld(true);
  const L2W = (x, y, z) => g.localToWorld(new V(x, y, z));
  const col = (lx, lz, hw, hd) => { const c = L2W(lx, 0, lz); const o = { type: 'box', x: c.x, z: c.z, hw, hd, rot: p.rot }; colliders.push(o); return o; };
  const circ = (lx, lz, r) => { const c = L2W(lx, 0, lz); colliders.push({ type: 'circle', x: c.x, z: c.z, r }); };
  const W = (bw, bh, bd, mats, x, y, z, parent = g) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mats); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); occluders.push(m); return m; };

  // ---------- materials ----------
  const teal = std(0x4f9a9a, { r: .85 }), cream = std(0xf1e6cf, { r: .8 }), trim = std(0xf4efe6, { r: .6 });
  const brickTex = canvasTex(256, 256, (x, W2, H2) => { x.fillStyle = '#8a3b2c'; x.fillRect(0, 0, W2, H2); for (let r = 0; r < 16; r++) for (let c = -1; c < 9; c++) { x.fillStyle = ['#94422f', '#7e3527', '#9a4a36', '#843a2a'][(r * 7 + c * 3) & 3]; x.fillRect(c * 32 + (r % 2) * 16 + 1, r * 16 + 1, 30, 14); } });
  brickTex.wrapS = brickTex.wrapT = THREE.RepeatWrapping; brickTex.repeat.set(1, 3);
  const brick = new THREE.MeshStandardMaterial({ map: brickTex, roughness: .95 });
  const blueTex = canvasTex(256, 128, (x, W2, H2) => { x.fillStyle = '#5f8fb8'; x.fillRect(0, 0, W2, H2); for (let i = 0; i < W2; i += 14) { x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(i, 0, 2, H2); x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(i + 3, 0, 2, H2); } });
  blueTex.wrapS = THREE.RepeatWrapping; blueTex.repeat.set(4, 1);
  const bluePanel = new THREE.MeshStandardMaterial({ map: blueTex, roughness: .7 }), blue = std(0x5f8fb8, { r: .7 });
  const clapTex = canvasTex(128, 256, (x, W2, H2) => { x.fillStyle = '#ece2c6'; x.fillRect(0, 0, W2, H2); for (let i = 0; i < H2; i += 22) { x.fillStyle = 'rgba(80,60,30,.25)'; x.fillRect(0, i, W2, 3); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(0, i + 3, W2, 2); } });
  clapTex.wrapS = clapTex.wrapT = THREE.RepeatWrapping; clapTex.repeat.set(6, 4);
  const clap = new THREE.MeshStandardMaterial({ map: clapTex, roughness: .85 });
  const chrome = std(0xcfd3da, { r: .22, m: .9 }), red = std(0xa3222c, { r: .45 }), mustard = std(0xc99a2e, { r: .5 }), wood = std(0x6e4a30, { r: .7 });

  // ---------- shell ----------
  for (const s of [-1, 1]) { W(.3, CH, d, s > 0 ? [brick, teal, brick, brick, brick, brick] : [teal, brick, brick, brick, brick, brick], s * (w / 2 - .15), CH / 2, 0); col(s * (w / 2 - .15), 0, .15, d / 2); }
  W(w - .6, CH, .3, [brick, brick, brick, brick, teal, brick], 0, CH / 2, -d / 2 + .15); col(0, -d / 2 + .15, w / 2, .15);
  W(w, H - CH, d, [clap, clap, clap, cream, clap, clap], 0, CH + (H - CH) / 2, 0);
  box(w + .5, .3, d + .5, trim, 0, H + .12, 0, g); box(w + .35, .2, d + .35, SNOW, 0, H + .34, 0, g, false);
  scallops(g, new V(-w / 2 - .25, H - .04, d / 2 + .3), new V(w / 2 + .25, H - .04, d / 2 + .3), 1.3, 'warm', .2);
  // upper-storey windows
  const front = face(g, 'front', w, d);
  for (let i = 0; i < 4; i++) windowAt(front, -w / 2 + w * (i + .5) / 4, 6.4, 1.0, 1.4, { trim, candle: true, wreath: true, wreathChance: .5 });

  // ---------- storefront ----------
  const fz = d / 2 - .15, RD = 1.0, DX = 1.3; // recess depth and half-width
  // window bays: blue bulkhead, glass, green curtains framed with lights, blue transom
  const curtainTex = canvasTex(256, 256, (x, W2, H2) => { const gr = x.createLinearGradient(0, 0, W2, 0); for (let i = 0; i <= 12; i++) gr.addColorStop(i / 12, i % 2 ? '#1f6b44' : '#2f8a58'); x.fillStyle = gr; x.fillRect(0, 0, W2, H2); const v = x.createLinearGradient(0, 0, 0, H2); v.addColorStop(0, 'rgba(255,220,150,.25)'); v.addColorStop(1, 'rgba(0,0,0,.15)'); x.fillStyle = v; x.fillRect(0, 0, W2, H2); });
  curtainTex.wrapS = THREE.RepeatWrapping; curtainTex.repeat.set(3, 1);
  const curtainM = new THREE.MeshBasicMaterial({ map: curtainTex, color: new THREE.Color(.95, .95, .85), side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const x0 = s * DX, x1 = s * w / 2, cx = (x0 + x1) / 2, len = Math.abs(x1 - x0);
    W(len, .9, .3, [bluePanel, bluePanel, bluePanel, bluePanel, bluePanel, teal], cx, .45, fz);
    W(len, CH - 3.25, .3, [blue, blue, blue, blue, blue, teal], cx, 3.25 + (CH - 3.25) / 2, fz);
    col(cx, fz, len / 2, .15);
    // brick pilasters
    for (const px of [x1 - s * .25, x0 + s * .22]) { const pl = box(.5, 3.9, .5, brick, px, 1.95, fz + .1, g); occluders.push(pl); }
    const a = x0 + s * .5, b = x1 - s * .55, gw = Math.abs(b - a), gx = (a + b) / 2;
    const gl = new THREE.Mesh(PLANE, new THREE.MeshStandardMaterial({ color: 0xd6e6ff, transparent: true, opacity: .14, roughness: .05, metalness: .2, depthWrite: false })); gl.scale.set(gw, 2.3, 1); gl.position.set(gx, 2.05, fz + .16); g.add(gl);
    box(gw + .1, .08, .1, std(0x3a3f4a, { m: .5 }), gx, .92, fz + .17, g, false); box(gw + .1, .08, .1, std(0x3a3f4a, { m: .5 }), gx, 3.2, fz + .17, g, false);
    box(.07, 2.3, .08, std(0x3a3f4a, { m: .5 }), gx, 2.05, fz + .17, g, false);
    const cu = new THREE.Mesh(PLANE, curtainM); cu.scale.set(gw - .1, 2.2, 1); cu.position.set(gx, 2.05, fz - .05); g.add(cu);
    // valance inside
    box(gw, .3, .08, std(0x1f6b44, { r: 1 }), gx, 3.05, fz - .12, g, false);
    // lights framing the window
    stringLights(g, new V(a, .98, fz + .22), new V(a, 3.12, fz + .22), .2, 'warm', 0);
    stringLights(g, new V(a, 3.12, fz + .22), new V(b, 3.12, fz + .22), .2, 'warm', 0);
    stringLights(g, new V(b, 3.12, fz + .22), new V(b, .98, fz + .22), .2, 'warm', 0);
    lightSpots.push({ pos: L2W(gx, 2.2, fz + 1.4), color: 0xffc27a, int: 8 });
  }
  // recessed entry: side walls, header, glass door + side lights
  for (const s of [-1, 1]) { W(.2, CH, RD, [bluePanel, bluePanel, blue, blue, blue, blue], s * DX, CH / 2, fz - RD / 2 + .15); col(s * DX, fz - RD / 2 + .15, .1, RD / 2); }
  W(DX * 2, CH - 2.75, .3, [blue, blue, blue, blue, blue, teal], 0, 2.75 + (CH - 2.75) / 2, fz);
  const dz = fz - RD + .1, ALU = std(0xb9bec6, { r: .3, m: .8 });
  for (const s of [-1, 1]) { // side lights
    box(.06, 2.6, .08, ALU, s * 1.22, 1.3, dz, g, false); box(.06, 2.6, .08, ALU, s * .58, 1.3, dz, g, false);
    const sl = new THREE.Mesh(PLANE, new THREE.MeshBasicMaterial({ color: new THREE.Color(.9, .75, .5), transparent: true, opacity: .55 })); sl.scale.set(.58, 2.45, 1); sl.position.set(s * .9, 1.3, dz); g.add(sl);
    col(s * .92, dz, .32, .1);
  }
  box(2.5, .08, .1, ALU, 0, 2.62, dz, g, false);
  box(2.6, .15, RD + .1, std(0x9a9ea8), 0, .075, fz - RD / 2 + .15, g);
  box(3.2, .08, .7, std(0x9a9ea8), 0, .04, fz + .5, g);
  const hinge = new THREE.Group(); hinge.position.set(.55, 0, dz); hinge.userData.dynamic = true; g.add(hinge);
  box(1.1, 2.55, .06, ALU, -.55, 1.28, 0, hinge, false);
  const dg = new THREE.Mesh(PLANE, new THREE.MeshBasicMaterial({ color: new THREE.Color(.95, .78, .5), transparent: true, opacity: .6, side: THREE.DoubleSide })); dg.scale.set(.9, 2.25, 1); dg.position.set(-.55, 1.3, .035); hinge.add(dg);
  box(.04, .3, .05, DARK, -1.0, 1.2, .07, hinge, false);
  wreath(hinge, -.55, 1.9, .07, .25);
  const DOOR = { hinge, col: col(0, dz, .5, .12) };
  // name board
  const band = signTex([{ t: 'WILLIAMS HARDWARE', size: 128, y: .55, ls: 12, color: '#b88a3a', family: 'Georgia, serif', weight: 800 }], { w: 2048, h: 220, bg: '#efe3c2', border: '#c7b48a', radius: 6 });
  box(9.6, 1.0, .2, std(0xd9c9a0), 0, 3.95, .2, front);
  signMesh(band, 9.4, .9, front, 0, 3.95, .31, .22);
  for (const s of [-1, 1]) { box(.22, .32, .22, DARK, s * 5.1, 3.25, .4, front, false); const lp = new V(s * 5.1, 3.25, .52); front.localToWorld(lp); addBulb(lp, 'warm', { s: 1.4, mode: 2 }); }
  // shingled pent roof with garland and lights
  const shing = canvasTex(128, 128, (x) => { x.fillStyle = '#4a3a34'; x.fillRect(0, 0, 128, 128); for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { x.fillStyle = ['#56443c', '#3e302b', '#4f3e37'][(r + c) % 3]; x.fillRect(c * 16 + (r % 2) * 8, r * 16, 15, 14); } });
  shing.wrapS = shing.wrapT = THREE.RepeatWrapping; shing.repeat.set(8, 1);
  const pr = box(w + .6, .12, 1.2, new THREE.MeshStandardMaterial({ map: shing, roughness: .95 }), 0, 4.72, .55, front); pr.rotation.x = .38;
  box(w + .5, .1, 1.1, SNOW, 0, 4.8, .52, front, false).rotation.x = .38;
  mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new V(-w / 2 - .2, 4.45, 1.15), new V(w / 2 + .2, 4.45, 1.15)), 8, .09, 6), WREATH, 0, 0, 0, front, false);
  scallops(front, new V(-w / 2 - .2, 4.4, 1.22), new V(w / 2 + .2, 4.4, 1.22), 1.2, 'multi', .14);
  // white urns with spiral topiaries
  for (const s of [-1, 1]) {
    const ug = new THREE.Group(); ug.position.set(s * 1.85, 0, .55); front.add(ug); ug.updateMatrixWorld(true);
    const urn = [[.12, 0], [.22, .05], [.16, .12], [.18, .3], [.32, .55], [.34, .62], [.3, .64]].map(([a, b]) => new THREE.Vector2(a, b));
    mesh(new THREE.LatheGeometry(urn, 18), std(0xf1ece2, { r: .5 }), 0, 0, 0, ug);
    mesh(new THREE.CylinderGeometry(.04, .05, .5, 6), wood, 0, .85, 0, ug, false);
    for (let k = 0; k < 4; k++) mesh(SPHERE, std(0x1e4d31, { r: 1, flat: true }), 0, 1.05 + k * .38, 0, ug).scale.set(.3 - k * .05, .19, .3 - k * .05);
    for (let k = 0; k < 40; k++) { const t = k / 40, a2 = t * PI * 8, rr = .3 - t * .17; const bp = new V(Math.cos(a2) * rr, .95 + t * 1.45, Math.sin(a2) * rr); ug.localToWorld(bp); addBulb(bp, 'warm', { s: .6 }); }
    const c = front.localToWorld(new V(s * 1.85, 0, .55)); colliders.push({ type: 'circle', x: c.x, z: c.z, r: .38 });
  }
  // the hanging bracket sign (original design) on the right pilaster
  {
    const sx = 6.25, sy = 3.45, IRON = std(0x1b1b20, { r: .5, m: .6 });
    box(.05, .05, 1.55, IRON, sx, sy, .78, front, false);
    mesh(cylBetween(new V(sx, sy - .7, .2), new V(sx, sy, 1.0), .025, .025, 5), IRON, 0, 0, 0, front, false);
    const sc = new THREE.Mesh(new THREE.TorusGeometry(.17, .018, 6, 18, PI * 1.6), IRON); sc.rotation.y = PI / 2; sc.position.set(sx, sy - .2, .45); front.add(sc);
    for (const z of [.5, 1.25]) box(.02, .22, .02, IRON, sx, sy - .12, z, front, false);
    const tex = canvasTex(640, 400, (x, W2, H2) => {
      const R2 = 60; x.fillStyle = '#2d2a26'; x.beginPath(); x.roundRect(8, 8, W2 - 16, H2 - 16, R2); x.fill();
      x.fillStyle = '#efdcae'; x.beginPath(); x.roundRect(24, 24, W2 - 48, H2 - 48, R2 - 14); x.fill();
      x.strokeStyle = '#3f5c46'; x.lineWidth = 7; x.beginPath(); x.roundRect(46, 46, W2 - 92, H2 - 92, R2 - 30); x.stroke();
      x.fillStyle = '#7a2a1e'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 600 150px Fraunces, serif'; x.fillText("Luke's", W2 / 2, H2 * .45);
      x.fillStyle = '#3f5c46'; x.font = '800 34px Nunito, sans-serif'; x.letterSpacing = '12px'; x.fillText('COFFEE · DINER', W2 / 2 + 6, H2 * .76); x.letterSpacing = '0px';
    });
    const board = new THREE.Group(); board.position.set(sx, sy - .62, .88); board.rotation.y = PI / 2; front.add(board); board.userData.dynamic = true;
    box(1.28, .8, .05, std(0x2d2a26), 0, 0, 0, board, false);
    for (const s of [1, -1]) { const m = signMesh(tex, 1.25, .78, board, 0, 0, s * .03, .35); if (s < 0) m.rotation.y = PI; }
    G.SIGN_SWING = board;
  }

  // ---------- interior ----------
  const tiles = canvasTex(256, 256, (x) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = ['#56627a', '#4c586e', '#5b677e'][(i * 3 + j) % 3]; x.fillRect(i * 32, j * 32, 32, 32); } for (let k = 0; k < 900; k++) { x.fillStyle = `rgba(255,255,255,${Math.random() * .12})`; x.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); } });
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; tiles.repeat.set(5, 4);
  const fl = new THREE.Mesh(PLANE, new THREE.MeshStandardMaterial({ map: tiles, roughness: .6, polygonOffset: true, polygonOffsetFactor: -6 }));
  fl.rotation.x = -PI / 2; fl.scale.set(w - .6, d - .6, 1); fl.position.y = .025; fl.receiveShadow = true; g.add(fl);
  const back = -d / 2 + .3; // back wall inner face

  // back bar: cabinets, machines, pies, register
  const BB = { x0: -6.0, x1: 4.6 }, bbz = back + .35;
  box(BB.x1 - BB.x0, 1.0, .65, wood, (BB.x0 + BB.x1) / 2, .5, bbz, g); box(BB.x1 - BB.x0 + .1, .05, .7, std(0xeae4d6, { r: .35 }), (BB.x0 + BB.x1) / 2, 1.02, bbz, g, false);
  col((BB.x0 + BB.x1) / 2, bbz, (BB.x1 - BB.x0) / 2, .35);
  const machine = new V(1.6, 1.45, bbz);
  box(.7, .75, .45, std(0x9aa0a8, { r: .25, m: .8 }), machine.x, 1.42, bbz, g, false); box(.72, .1, .47, DARK, machine.x, 1.84, bbz, g, false);
  for (const x of [1.15, 2.05]) mesh(new THREE.CylinderGeometry(.09, .1, .26, 12), std(0x2a1a12, { r: .2 }), x, 1.18, bbz + .1, g, false);
  box(.5, .55, .4, std(0x2b2d33, { r: .4, m: .5 }), 3.0, 1.32, bbz, g, false);
  box(.35, .3, .3, std(0xc9ccd2, { m: .8, r: .3 }), -5.4, 1.2, bbz, g, false);
  // pass-through window to the kitchen
  { const kx = -.4; box(1.9, .1, .12, trim, kx, 2.7, back + .02, g, false); box(1.9, .1, .12, trim, kx, 1.2, back + .02, g, false); for (const s of [-1, 1]) box(.1, 1.6, .12, trim, kx + s * .95, 1.95, back + .02, g, false);
    const kt = canvasTex(256, 200, (x, W2, H2) => { const gr = x.createLinearGradient(0, 0, 0, H2); gr.addColorStop(0, '#ffe7b8'); gr.addColorStop(1, '#c9874a'); x.fillStyle = gr; x.fillRect(0, 0, W2, H2); x.fillStyle = 'rgba(60,40,30,.55)'; x.fillRect(0, 70, W2, 6); x.fillRect(0, 140, W2, 6); for (let i = 0; i < 9; i++) { x.fillStyle = ['#c9ccd2', '#8a5a2a', '#f4efe6'][i % 3]; x.fillRect(14 + i * 26, 40, 18, 30); x.fillRect(20 + i * 25, 110, 14, 30); } });
    const kp = new THREE.Mesh(PLANE, new THREE.MeshBasicMaterial({ map: kt, color: new THREE.Color(1.0, .95, .9) })); kp.scale.set(1.8, 1.4, 1); kp.position.set(kx, 1.95, back + .01); g.add(kp); }
  // chalkboard special
  { const ch = canvasTex(512, 360, (x, W2, H2) => { x.fillStyle = '#6b4a2e'; x.fillRect(0, 0, W2, H2); x.fillStyle = '#22312a'; x.fillRect(16, 16, W2 - 32, H2 - 32); x.textAlign = 'center'; x.fillStyle = '#f1ead6'; x.font = 'italic 600 40px Fraunces'; x.fillText("Today's Special", W2 / 2, 78);
      x.font = '800 62px Nunito'; x.fillStyle = '#fbf3da'; x.fillText('SANTA', W2 / 2, 170); x.fillText('BURGER', W2 / 2, 236); x.font = 'italic 600 34px Fraunces'; x.fillStyle = '#ffd7a0'; x.fillText('+ candy cane coffee', W2 / 2, 300); });
    signMesh(ch, 1.3, .92, g, -2.45, 2.35, back + .02, .12); }
  // white subway-tile menu wall with the no-phones sign
  { const tl = canvasTex(256, 192, (x, W2, H2) => { x.fillStyle = '#f2f0ea'; x.fillRect(0, 0, W2, H2); x.strokeStyle = 'rgba(0,0,0,.12)'; x.lineWidth = 2; for (let r = 0; r < 12; r++) for (let c = -1; c < 9; c++) x.strokeRect(c * 32 + (r % 2) * 16, r * 16, 32, 16); });
    const tw = new THREE.Mesh(PLANE, new THREE.MeshStandardMaterial({ map: tl, roughness: .4 })); tw.scale.set(3.0, 1.75, 1); tw.position.set(2.3, 1.95, back + .01); g.add(tw);
    const np = canvasTex(256, 256, (x) => { x.fillStyle = '#f7f3ea'; x.beginPath(); x.arc(128, 128, 124, 0, PI * 2); x.fill(); x.fillStyle = '#26262b'; x.beginPath(); x.roundRect(98, 58, 60, 140, 12); x.fill(); x.fillStyle = '#8fd0ff'; x.fillRect(106, 74, 44, 92);
      x.strokeStyle = '#c4202b'; x.lineWidth = 22; x.beginPath(); x.arc(128, 128, 100, 0, PI * 2); x.stroke(); x.beginPath(); x.moveTo(58, 58); x.lineTo(198, 198); x.stroke(); });
    const npm = new THREE.Mesh(new THREE.CircleGeometry(.3, 32), new THREE.MeshStandardMaterial({ map: np, emissive: 0xffffff, emissiveMap: np, emissiveIntensity: .15 })); npm.position.set(1.5, 2.15, back + .03); g.add(npm);
    const nt = signTex([{ t: 'NO CELL PHONES', size: 64, y: .5, color: '#c4202b', family: 'Nunito', weight: 800 }], { w: 512, h: 96, bg: '#f7f3ea', radius: 4 }); signMesh(nt, .9, .17, g, 1.5, 1.7, back + .03, .1);
    const menu = signTex([{ t: 'MENU', size: 56, y: .14, color: '#f1ead6', family: 'Nunito', weight: 800 }, { t: 'coffee · pie · burgers', size: 36, y: .34, color: '#f1ead6', style: 'italic' }, { t: 'eggs any style', size: 36, y: .52, color: '#f1ead6', style: 'italic' }, { t: 'chili fries · soup', size: 36, y: .7, color: '#f1ead6', style: 'italic' }, { t: 'no substitutions', size: 30, y: .88, color: '#ffb3a8', style: 'italic' }], { w: 400, h: 400, bg: '#26262b', radius: 8 });
    signMesh(menu, .8, .8, g, 2.8, 2.1, back + .03, .15); signMesh(menu, .8, .8, g, 3.65, 2.1, back + .03, .15); }
  // blue mug cubbies with garland
  const MUGS = [0xb3172b, 0xe9b949, 0x2f6b4f, 0xf4efe6, 0x3fa7d6, 0xe07a3a, 0x7a3b5a];
  for (const cx of [-4.3, 2.4]) {
    const sh = new THREE.Group(); sh.position.set(cx, 3.35, back + .16); g.add(sh); sh.updateMatrixWorld(true);
    const bl = std(0x3d7fae, { r: .7 });
    box(2.6, 1.15, .3, bl, 0, 0, 0, sh);
    for (let r = 0; r < 4; r++) box(2.6, .04, .32, bl, 0, -.57 + r * .38, .02, sh, false);
    for (let c = 0; c < 8; c++) box(.04, 1.15, .32, bl, -1.3 + c * .371, 0, .02, sh, false);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) { const mg = mesh(new THREE.CylinderGeometry(.11, .095, .22, 12), std(pick(MUGS), { r: .4 }), -1.11 + c * .371, -.45 + r * .38, .1, sh, false); const hd = new THREE.Mesh(new THREE.TorusGeometry(.055, .018, 6, 10), mg.material); hd.position.set(-1.11 + c * .371 + .12, -.45 + r * .38, .1); sh.add(hd); }
    mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new V(-1.35, .62, .1), new V(1.35, .62, .1)), 6, .09, 6), WREATH, 0, 0, 0, sh, false);
    for (let i = 0; i <= 14; i++) { const bp = new V(-1.3 + 2.6 * i / 14, .66, .2); sh.localToWorld(bp); addBulb(bp, 'warm', { s: .65 }); }
  }
  wreath(g, -.4, 3.4, back + .05, .3);
  // the counter: teal beadboard front, white top, scalloped lights
  const cz = -2.5, cx0 = -5.7, cx1 = 3.6, clen = cx1 - cx0, ccx = (cx0 + cx1) / 2;
  const bead = canvasTex(256, 128, (x, W2, H2) => { x.fillStyle = '#4f9bb0'; x.fillRect(0, 0, W2, H2); x.fillStyle = 'rgba(0,0,0,.22)'; for (let i = 0; i < W2; i += 16) x.fillRect(i, 0, 3, H2); x.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 4; i < W2; i += 16) x.fillRect(i, 0, 2, H2); });
  bead.wrapS = THREE.RepeatWrapping; bead.repeat.set(7, 1);
  const beadM = new THREE.MeshStandardMaterial({ map: bead, roughness: .7 }), tealM = std(0x4f9bb0, { r: .7 });
  mesh(new THREE.BoxGeometry(clen, 1.02, .7), [tealM, tealM, tealM, tealM, beadM, tealM], ccx, .51, cz, g);
  box(clen + .2, .06, .92, std(0xeae4d6, { r: .35 }), ccx, 1.05, cz, g); box(clen + .2, .04, .94, chrome, ccx, 1.01, cz, g, false);
  col(ccx, cz, clen / 2 + .1, .47);
  for (let i = 0; i <= 40; i++) { const t = i / 40, pp = new V(cx0 + clen * t, .97 - .1 * Math.sin(PI * ((i % 5) / 5)), cz + .48); g.localToWorld(pp); addBulb(pp, 'warm', { s: .6 }); }
  // things on the counter
  box(.55, .38, .38, std(0x8a5a2a, { r: .6 }), -4.9, 1.27, cz - .1, g, false); box(.5, .06, .3, std(0xd9b46a, { m: .5, r: .4 }), -4.9, 1.47, cz - .1, g, false);
  { const tg = new THREE.Group(); tg.position.set(-4.3, 1.08, cz - .15); g.add(tg); tg.updateMatrixWorld(true);
    for (let i = 0; i < 3; i++) mesh(new THREE.ConeGeometry(.18 - i * .05, .22, 8), std(0x1b4a33, { flat: true }), 0, .12 + i * .13, 0, tg, false);
    for (let i = 0; i < 14; i++) { const t = i / 14, a2 = t * PI * 6, rr = .16 * (1 - t) + .02; const bp = new V(Math.cos(a2) * rr, .05 + t * .4, Math.sin(a2) * rr); tg.localToWorld(bp); addBulb(bp, 'multi', { s: .45 }); } }
  // cakes on the two ends of the counter (no stool in front of either, so they never block the view):
  // a layer cake on the right corner, a lattice cherry pie on the left, each on a stand under a glass dome
  {
    const glassM = new THREE.MeshPhysicalMaterial({ color: 0xf2f6ff, transparent: true, opacity: .18, roughness: .04, metalness: 0, transmission: 0, depthWrite: false, side: THREE.DoubleSide });
    const stand = (x, z) => { const st = new THREE.Group(); st.position.set(x, 1.08, z); g.add(st);
      mesh(new THREE.CylinderGeometry(.12, .15, .03, 20), chrome, 0, .015, 0, st, false); mesh(new THREE.CylinderGeometry(.03, .045, .16, 12), chrome, 0, .1, 0, st, false);
      mesh(new THREE.CylinderGeometry(.24, .23, .025, 28), std(0xf7f4ee, { r: .25 }), 0, .19, 0, st, false);
      mesh(new THREE.SphereGeometry(.27, 24, 12, 0, PI * 2, 0, PI / 2), glassM, 0, .2, 0, st, false).scale.y = 1.25;
      mesh(SPHERE, chrome, 0, .55, 0, st, false).scale.setScalar(.03);
      return st; };
    // layer cake with a slice cut out so you can see the layers
    { const st = stand(3.3, cz - .08), c = new THREE.Group(); c.position.y = .205; c.rotation.y = .6; st.add(c);
      const cut = PI / 3.5, R0 = .17, H0 = .22, FROST = std(0xfbf4ea, { r: .8 }), SPONGE = std(0xe9c48a, { r: .95 }), JAM = std(0xb3263a, { r: .5 });
      mesh(new THREE.CylinderGeometry(R0, R0, H0, 36, 1, false, cut, PI * 2 - cut), FROST, 0, H0 / 2, 0, c, false);
      // the cut faces: sponge / cream / jam / sponge / frosting top, drawn as stripes
      const lay = new THREE.CanvasTexture((() => { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const x = cv.getContext('2d');
        const bands = [['#fbf4ea', 10], ['#e9c48a', 40], ['#b3263a', 6], ['#fbf4ea', 10], ['#e9c48a', 40], ['#fbf4ea', 22]]; let y = 128;
        for (const [col, h] of bands) { y -= h; x.fillStyle = col; x.fillRect(0, y, 64, h); } x.fillStyle = 'rgba(120,80,30,.15)'; for (let k = 0; k < 120; k++) x.fillRect(Math.random() * 64, 30 + Math.random() * 90, 2, 2); return cv; })());
      lay.colorSpace = THREE.SRGBColorSpace;
      const faceM = new THREE.MeshStandardMaterial({ map: lay, roughness: .9, side: THREE.DoubleSide });
      for (const a of [0, cut]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(R0, H0), faceM); f.position.set(Math.sin(a) * R0 / 2, H0 / 2, Math.cos(a) * R0 / 2); f.rotation.y = a + PI / 2; c.add(f); }
      for (let i = 0; i < 14; i++) { const a = cut + (i + .5) / 14 * (PI * 2 - cut); mesh(SPHERE, FROST, Math.sin(a) * (R0 - .02), H0 + .012, Math.cos(a) * (R0 - .02), c, false).scale.set(.022, .018, .022); if (i % 2) mesh(SPHERE, JAM, Math.sin(a) * (R0 - .02), H0 + .035, Math.cos(a) * (R0 - .02), c, false).scale.setScalar(.014); }
      for (let i = 0; i < 18; i++) { const a = cut + (i + .5) / 18 * (PI * 2 - cut); mesh(SPHERE, FROST, Math.sin(a) * R0, .012, Math.cos(a) * R0, c, false).scale.set(.018, .014, .018); }
      mesh(SPHERE, std(0xd8d0e0, { r: .4, m: .3 }), 0, H0 + .02, 0, c, false).scale.set(.035, .02, .035);   // sugar snowflake
    }
    // lattice cherry pie with one slice gone
    { const st = stand(-5.47, cz - .08), p2 = new THREE.Group(); p2.position.y = .205; p2.rotation.y = -.4; st.add(p2);
      const cut = PI / 4, CR = std(0xd9a25a, { r: .8 }), CH2 = std(0x9e1426, { r: .35 }), TIN = std(0xb8bcc4, { r: .35, m: .7 });
      mesh(new THREE.CylinderGeometry(.19, .15, .05, 32, 1, true), TIN, 0, .025, 0, p2, false);
      mesh(new THREE.CylinderGeometry(.175, .175, .045, 32, 1, false, cut, PI * 2 - cut), CH2, 0, .028, 0, p2, false);
      for (let i = 0; i < 30; i++) { const a = cut + (i + .5) / 30 * (PI * 2 - cut); mesh(SPHERE, CR, Math.sin(a) * .18, .05, Math.cos(a) * .18, p2, false).scale.set(.022, .016, .022); }
      for (let k = -2; k <= 2; k++) for (const r of [0, PI / 2]) { const len = 2 * Math.sqrt(Math.max(0, .17 ** 2 - (k * .06) ** 2)); const b = box(len, .012, .022, CR, 0, .054, 0, p2, false);
        const o = new V(0, 0, k * .06).applyAxisAngle(new V(0, 1, 0), r); b.position.set(o.x, .054, o.z); b.rotation.y = r; }
      // hide the lattice over the missing slice with the dish's cut face (cherry filling showing)
      for (const a of [0, cut]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(.175, .045), std(0x7a0f1c, { r: .5 })); f.position.set(Math.sin(a) * .0875, .028, Math.cos(a) * .0875); f.rotation.y = a + PI / 2; p2.add(f); }
      const gap = new THREE.Mesh(new THREE.CylinderGeometry(.176, .176, .03, 16, 1, false, -.02, cut + .04), std(0xf7f4ee, { r: .25 })); gap.position.y = .06; p2.add(gap);
    }
  }
  // light over the stools so you can see faces at the counter
  for (const x of [-2.6, 1.4]) lightSpots.push({ pos: L2W(x, 2.7, cz + 1.1), color: 0xffd9a8, int: 3.5 });
  for (const x of [-3.4, -1.3, .8, 2.2]) { box(.14, .12, .08, chrome, x, 1.14, cz + .2, g, false); mesh(new THREE.CylinderGeometry(.04, .045, .16, 8), std(0x8a4a1a, { r: .2 }), x + .22, 1.16, cz + .2, g, false); }
  // the cash register sits on the back bar now (the cake has the counter corner)
  box(.42, .3, .34, std(0x9a7a3a, { m: .7, r: .35 }), 4.05, 1.2, bbz, g, false); box(.3, .12, .02, glow(.9, .7, .3), 4.05, 1.33, bbz + .18, g, false);
  // wooden stools with red seats
  const stoolZ = cz + .85;
  for (let i = 0; i < 8; i++) {
    const x = -5.2 + i * 1.12;
    mesh(new THREE.CylinderGeometry(.21, .21, .1, 16), std(0x8a1f28, { r: .5 }), x, .78, stoolZ, g);
    mesh(new THREE.CylinderGeometry(.22, .2, .06, 16), wood, x, .71, stoolZ, g, false);
    for (let k = 0; k < 4; k++) { const a2 = k / 4 * PI * 2 + PI / 4; mesh(cylBetween(new V(x + Math.cos(a2) * .14, .7, stoolZ + Math.sin(a2) * .14), new V(x + Math.cos(a2) * .22, 0, stoolZ + Math.sin(a2) * .22), .025, .03, 5), wood, 0, 0, 0, g, false); }
    mesh(new THREE.TorusGeometry(.17, .015, 4, 14), wood, x, .3, stoolZ, g, false).rotation.x = PI / 2;
    SEATS.push({ pos: L2W(x, 0, stoolZ), h: .84, rot: p.rot + PI, name: 'a counter stool', order: 'coffee' });   // sitting here, E orders
  }
  // retro tables: speckled tops with chrome edges, chrome chairs in red and mustard vinyl
  const speck = canvasTex(128, 128, (x) => { x.fillStyle = '#e9e6de'; x.fillRect(0, 0, 128, 128); for (let k = 0; k < 500; k++) { x.fillStyle = ['rgba(90,90,100,.35)', 'rgba(180,150,120,.35)'][k % 2]; x.fillRect(Math.random() * 128, Math.random() * 128, 2, 1); } });
  const topM = new THREE.MeshStandardMaterial({ map: speck, roughness: .35 });
  const TABLES = [[-4.4, .6], [-4.4, 3.3], [-1.9, 1.9], [2.1, 1.9], [4.4, .6], [4.4, 3.3]];
  TABLES.forEach(([tx, tz], ti) => {
    mesh(new THREE.CylinderGeometry(.55, .55, .05, 24), topM, tx, .76, tz, g); mesh(new THREE.TorusGeometry(.55, .028, 6, 28), chrome, tx, .76, tz, g, false).rotation.x = PI / 2;
    mesh(new THREE.CylinderGeometry(.045, .045, .72, 8), chrome, tx, .38, tz, g, false); mesh(new THREE.CylinderGeometry(.3, .32, .04, 14), chrome, tx, .02, tz, g, false);
    mesh(new THREE.CylinderGeometry(.045, .045, .16, 8), std(0xc63a2a, { r: .3 }), tx - .1, .86, tz, g, false); mesh(new THREE.CylinderGeometry(.045, .045, .16, 8), std(0xe6c24a, { r: .3 }), tx + .03, .86, tz, g, false);
    box(.14, .12, .06, chrome, tx + .16, .85, tz, g, false); mesh(new THREE.CylinderGeometry(.04, .04, .09, 8), std(0xf4efe6), tx + .05, .83, tz + .14, g, false);
    const n = ti === 2 || ti === 3 ? 4 : 3;
    for (let k = 0; k < n; k++) {
      const a2 = (k / n) * PI * 2 + (ti % 2 ? .4 : 0), cxp = tx + Math.sin(a2) * .82, czp = tz + Math.cos(a2) * .82;
      const ch = new THREE.Group(); ch.position.set(cxp, 0, czp); ch.rotation.y = a2 + PI; g.add(ch);
      const vin = (ti + k) % 3 === 0 ? mustard : red;
      box(.44, .09, .42, vin, 0, .47, 0, ch); box(.42, .36, .07, vin, 0, .82, -.2, ch);
      for (const s of [-1, 1]) { box(.025, .5, .025, chrome, s * .2, .78, -.22, ch, false); box(.025, .025, .42, chrome, s * .2, .02, 0, ch, false); box(.025, .45, .025, chrome, s * .2, .23, .2, ch, false); box(.025, .45, .025, chrome, s * .2, .23, -.2, ch, false); }
    }
    circ(tx, tz, .62);
  });
  // left wall: old hardware-store shelves and hanging tools
  { const sx = -w / 2 + .45;
    const sh = new THREE.Group(); sh.position.set(sx, 0, -.3); sh.rotation.y = PI / 2; g.add(sh);
    box(2.4, 2.2, .35, std(0x3d7f8a, { r: .7 }), 0, 2.3, -.05, sh);
    for (let r = 0; r < 4; r++) box(2.4, .04, .37, std(0x2f6b74), 0, 1.25 + r * .55, 0, sh, false);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { const bw = R(.15, .32), bh = R(.15, .4); box(bw, bh, .2, std(pick([0x9a3b2a, 0xd9b46a, 0x3f5c46, 0xc9ccd2, 0x6b4a2e, 0xe9dfc8]), { r: .6 }), -1.0 + c * .4, 1.3 + r * .55 + bh / 2, .03, sh, false); }
    const tools = new THREE.Group(); tools.position.set(-w / 2 + .32, 0, 2.6); tools.rotation.y = PI / 2; g.add(tools);
    box(2.6, 1.3, .04, std(0x6b4a2e, { r: .8 }), 0, 2.4, 0, tools, false);
    const metal = std(0x8a8e96, { r: .35, m: .8 });
    for (let k = 0; k < 7; k++) { const tx = -1.05 + k * .35;
      if (k % 3 === 0) { box(.05, .55, .02, metal, tx, 2.35, .04, tools, false); box(.16, .06, .02, metal, tx, 2.62, .04, tools, false); }
      else if (k % 3 === 1) { mesh(new THREE.CylinderGeometry(.15, .15, .02, 16).rotateX(PI / 2), std(0x3a3a40, { m: .6, r: .4 }), tx, 2.4, .04, tools, false); box(.04, .3, .02, wood, tx, 2.05, .04, tools, false); }
      else { box(.07, .4, .02, wood, tx, 2.25, .04, tools, false); box(.22, .1, .03, metal, tx, 2.5, .04, tools, false); } }
    box(.5, .4, .04, std(0x2a2a30), -w / 2 + .33, 3.3, 1.0, g, false).rotation.y = PI / 2;
  }
  // clock
  { const clk = canvasTex(256, 256, (x) => { x.fillStyle = '#fbf7ee'; x.beginPath(); x.arc(128, 128, 120, 0, PI * 2); x.fill(); x.strokeStyle = '#26262b'; x.lineWidth = 10; x.stroke(); x.fillStyle = '#26262b'; for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; x.fillRect(124 + Math.sin(a) * 96, 124 - Math.cos(a) * 96, 8, 8); } x.lineWidth = 8; x.beginPath(); x.moveTo(128, 128); x.lineTo(128, 60); x.moveTo(128, 128); x.lineTo(176, 150); x.stroke(); });
    const cm = new THREE.Mesh(new THREE.CircleGeometry(.3, 32), new THREE.MeshStandardMaterial({ map: clk })); cm.position.set(4.0, 3.5, back + .03); g.add(cm); }
  // pendant lamps: white drums over the counter, domes over the tables
  for (const x of [-4.0, -1.3, 1.4]) { box(.015, .6, .015, DARK, x, CH - .3, cz, g, false); mesh(new THREE.CylinderGeometry(.28, .28, .32, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0xf6f3ec, side: THREE.DoubleSide, emissive: 0xfff0d0, emissiveIntensity: .35 }), x, CH - .75, cz, g, false); mesh(SPHERE, glow(1.5, 1.15, .65), x, CH - .8, cz, g, false).scale.setScalar(.09); }
  for (const [x, z] of [[-4.4, 1.9], [0, 1.9], [4.4, 1.9]]) { box(.015, .9, .015, DARK, x, CH - .45, z, g, false); mesh(new THREE.SphereGeometry(.3, 16, 8, 0, PI * 2, 0, PI / 2), new THREE.MeshStandardMaterial({ color: 0xf4efe6, side: THREE.DoubleSide, roughness: .6 }), x, CH - .95, z, g, false); mesh(SPHERE, glow(1.5, 1.1, .6), x, CH - 1.0, z, g, false).scale.setScalar(.09); }
  // staircase on the right wall with stockings hung on the banister
  {
    const stepW = 1.05, sx = w / 2 - .3 - stepW / 2, n = 10, rise = .36, run = .34, wood2 = std(0x5a3a26, { r: .65 }), white = std(0xf1e6cf, { r: .7 }), z0 = -.7;
    for (let i = 0; i < n; i++) { const h = (i + 1) * rise, z = z0 - i * run; box(stepW, h, run, wood2, sx, h / 2, z, g); box(stepW + .02, .04, run + .02, std(0x7a2a2a, { r: .9 }), sx, h + .02, z, g, false); }
    const bx = sx - stepW / 2 - .02, A = new V(bx, 1.25, z0 + .18), B = new V(bx, 3.9, z0 - 8 * run);
    box(.14, 1.3, .14, wood2, bx, .65, z0 + .18, g); mesh(SPHERE, wood2, bx, 1.33, z0 + .18, g, false).scale.setScalar(.1);
    mesh(cylBetween(A, B, .045, .045, 8), wood2, 0, 0, 0, g, false);
    for (let i = 1; i < 9; i++) { const z = z0 - i * run, top = A.y + (B.y - A.y) * ((A.z - z) / (A.z - B.z)); box(.04, top - i * rise, .04, white, bx, (top + i * rise) / 2, z, g, false); }
    mesh(new THREE.TubeGeometry(new THREE.LineCurve3(A.clone().add(new V(0, .06, 0)), B.clone().add(new V(0, .06, 0))), 4, .06, 6), WREATH, 0, 0, 0, g, false);
    for (let i = 0; i <= 30; i++) { const pp = A.clone().lerp(B, i / 30).add(new V(-.05, .1, 0)); g.localToWorld(pp); addBulb(pp, 'warm', { s: .7 }); }
    box(.3, .18, .08, BOWRED, bx - .08, 1.15, z0 + .18, g, false);
    [[0xb02a3a, 0xf4efe6], [0x2f6b4f, 0xf4efe6], [0xf4efe6, 0xb02a3a], [0xb02a3a, 0x2f6b4f], [0x2f6b4f, 0xe9b43a]].forEach(([c, cuff], i) => {
      const t = .12 + i * .17, pp = A.clone().lerp(B, t), st = new THREE.Group(); st.position.set(bx - .1, pp.y - .05, pp.z); st.rotation.y = -PI / 2 + (i % 2 ? .15 : -.15); g.add(st);
      box(.02, .12, .02, DARK, 0, -.02, 0, st, false); box(.24, .12, .1, std(cuff, { r: 1 }), 0, -.12, 0, st, false);
      box(.2, .38, .09, std(c, { r: 1 }), 0, -.37, 0, st, false); box(.3, .14, .09, std(c, { r: 1 }), .06, -.58, 0, st, false);
      box(.06, .06, .095, std(cuff, { r: 1 }), -.06, -.4, 0, st, false); box(.06, .06, .095, std(cuff, { r: 1 }), .06, -.3, 0, st, false);
    });
    col(sx, z0 - 4.5 * run, .6, 5 * run + .15);
    var STAIRS = { foot: new V(bx - 1.0, 0, z0 - .2), rail: new V(bx, 2.2, z0 - 1.0) };
  }
  // little tree by the front window + coat rack by the door
  { const tg = new THREE.Group(); tg.position.set(-5.7, 0, 4.5); g.add(tg); tg.updateMatrixWorld(true);
    for (let i = 0; i < 3; i++) mesh(new THREE.ConeGeometry(.7 - i * .18, .9, 9), std(0x1b4a33, { flat: true }), 0, .55 + i * .5, 0, tg);
    for (let i = 0; i < 40; i++) { const t = i / 40, a2 = t * PI * 2 * 4, rr = .62 * (1 - t) + .05; const bp = new V(Math.cos(a2) * rr, .2 + t * 1.6, Math.sin(a2) * rr); tg.localToWorld(bp); addBulb(bp, 'multi', { s: .8 }); }
    mesh(SPHERE, GOLD, 0, 2.0, 0, tg, false).scale.setScalar(.09); circ(-5.7, 4.5, .6); }
  { mesh(new THREE.CylinderGeometry(.03, .03, 1.8, 6), wood, -2.3, .9, 3.9, g, false); for (const a2 of [0, 2, 4]) box(.3, .03, .03, wood, -2.3 + Math.cos(a2) * .12, 1.75, 3.9 + Math.sin(a2) * .12, g, false).rotation.y = a2;
    mesh(new THREE.CapsuleGeometry(.13, .5, 4, 8), std(0x3a4a6a), -2.3, 1.35, 4.02, g, false); circ(-2.3, 3.9, .25); }
  // lights
  for (const [x, z] of [[-2.5, -1.5], [2.5, 1.5]]) { const l = new THREE.PointLight(0xffc48a, 13, 13, 1.4); l.position.copy(L2W(x, 3.4, z)); scene.add(l); }
  lightSpots.push({ pos: L2W(0, 2.8, d / 2 + 1.6), color: 0xffb46a, int: 12 });

  const K = { cz, stoolZ, cookZ: cz - 1.2, cookX: [-5.0, 3.0], back, machine, noPhone: new V(1.5, 2.15, back + .03) };
  return {
    g, group: g, w, d, porch: false, K, DOOR, STAIRS,
    doorWorld: L2W(0, 0, d / 2 + 1.3), doorInside: L2W(0, 0, dz - 1.6),
    counter: L2W(-.7, 0, stoolZ + .5), register: L2W(3.0, 0, stoolZ + .4),
    stockings: L2W(STAIRS.foot.x, 0, STAIRS.foot.z), banister: L2W(STAIRS.rail.x, STAIRS.rail.y, STAIRS.rail.z),
    signWorld: L2W(6.25, 0, d / 2 + 1.6),
    inside(pos) { const q = g.worldToLocal(pos.clone()); return Math.abs(q.x) < w / 2 - .2 && q.z > -d / 2 && q.z < fz - RD; },
  };
})();
SHOPS.lukes = LUKES;
INDOORS.push({ name: "Inside Luke's", inside: LUKES.inside, toast: "☕ Inside Luke's · no cell phones, please" });
