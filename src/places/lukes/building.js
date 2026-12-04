import * as THREE from 'three';
import { SHOPS, face, onRing, windowAt, wreath } from '../../world/kit.js';
import { scene } from '../../core/engine.js';
import { DARK, GLASS_LIT, GOLD, PLANE, SNOW, SPHERE, WREATH, box, canvasTex, cylBetween, glow, mesh, signMesh, signTex, std } from '../../core/materials.js';
import { PI, V, pick } from '../../core/utils.js';
import { G, SEATS, colliders, lightSpots, occluders, INDOORS } from '../../core/state.js';
import { addBulb, scallops } from '../../core/bulbs.js';

/* ============================ LUKE'S (walk-in diner) ============================ */
export const LUKES = (() => {
  const w = 11, d = 9, H = 6.4, CH = 3.9; const p = onRing(203, d);
  const g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = p.rot; scene.add(g); g.updateMatrixWorld(true);
  const brick = std(0x95483a, { r: .9 }), mint = std(0x9fcfc2, { r: .85 }), trim = std(0xf4efe6), cream = std(0xf1e6cf, { r: .8 });
  const chrome = std(0xc9ccd2, { r: .25, m: .9 }), maroon = std(0x7a1f2a, { r: .5 }), red = std(0xb2262f, { r: .45 }), wood = std(0x7a5236, { r: .7 });
  const col = (lx, lz, hw, hd) => { const c = g.localToWorld(new V(lx, 0, lz)); colliders.push({ type: 'box', x: c.x, z: c.z, hw, hd, rot: p.rot }); };
  const W = (bw, bh, bd, mats, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mats); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); occluders.push(m); return m; };
  // shell
  for (const s of [-1, 1]) { W(.3, CH, d, s > 0 ? [brick, mint, brick, brick, brick, brick] : [mint, brick, brick, brick, brick, brick], s * (w / 2 - .15), CH / 2, 0); col(s * (w / 2 - .15), 0, .15, d / 2); }
  W(w - .6, CH, .3, [brick, brick, brick, brick, mint, brick], 0, CH / 2, -d / 2 + .15); col(0, -d / 2 + .15, w / 2, .15);
  W(w, H - CH, d, [brick, brick, brick, cream, brick, brick], 0, CH + (H - CH) / 2, 0);
  box(w + .14, .4, d + .14, std(0x5f5c66), 0, .2, 0, g).scale.y = .5;
  // front wall with big windows and a doorway
  const fz = d / 2 - .15, fm = [brick, brick, brick, brick, brick, mint], DW = .85;
  for (const s of [-1, 1]) {
    const x0 = s * DW, x1 = s * w / 2, cx = (x0 + x1) / 2, len = Math.abs(x1 - x0);
    W(len, .9, .3, fm, cx, .45, fz); W(len, CH - 3.2, .3, fm, cx, 3.2 + (CH - 3.2) / 2, fz);
    for (const px of [x1 - s * .15, x0 + s * .15, s * 3.15]) W(.3, CH, .3, fm, px, CH / 2, fz);
    col(cx, fz, len / 2, .15);
    for (const [a, b] of [[x0 + s * .3, s * 3.0], [s * 3.3, x1 - s * .3]]) {
      const gl = new THREE.Mesh(PLANE, new THREE.MeshStandardMaterial({ color: 0xd6e6ff, transparent: true, opacity: .14, roughness: .05, metalness: .2, side: THREE.DoubleSide, depthWrite: false }));
      gl.scale.set(Math.abs(b - a), 2.3, 1); gl.position.set((a + b) / 2, 2.05, fz + .02); g.add(gl);
      box(Math.abs(b - a), .06, .08, trim, (a + b) / 2, 2.05, fz + .05, g, false);
    }
  }
  W(DW * 2, CH - 2.75, .3, fm, 0, 2.75 + (CH - 2.75) / 2, fz);
  // door (swung open, inward)
  const hinge = new THREE.Group(); hinge.position.set(-DW + .05, 0, fz - .2); hinge.rotation.y = PI - .12; g.add(hinge);
  box(1.55, 2.6, .06, std(0x2f3a2a, { r: .6 }), .78, 1.3, 0, hinge, false);
  const dg = new THREE.Mesh(PLANE, GLASS_LIT[0]); dg.scale.set(.9, 1.1, 1); dg.position.set(.78, 1.75, .04); hinge.add(dg);
  // roof cap + lights
  box(w + .5, .28, d + .5, trim, 0, H + .1, 0, g); box(w + .35, .2, d + .35, SNOW, 0, H + .32, 0, g, false);
  box(w + .1, .14, .1, trim, 0, CH + .02, d / 2 + .06, g, false);
  scallops(g, new V(-w / 2 - .25, H - .05, d / 2 + .3), new V(w / 2 + .25, H - .05, d / 2 + .3), 1.3, 'warm', .2);
  // upper-storey windows + old hardware sign
  const front = face(g, 'front', w, d);
  for (let i = 0; i < 4; i++) windowAt(front, -w / 2 + w * (i + .5) / 4, 5.25, .9, 1.1, { trim, candle: true });
  const hw = signTex([{ t: 'WILLIAMS HARDWARE', size: 120, y: .52, ls: 10, color: '#efe3c4', family: 'Nunito', weight: 800 }], { bg: '#5a2a20', radius: 4 });
  signMesh(hw, 7.6, .55, front, 0, 4.25, .05, .18);
  wreath(front, 0, 3.32, .1, .26);
  for (const s of [-1, 1]) { box(.16, .26, .16, DARK, s * 1.25, 2.6, .12, front, false); const bp = new V(s * 1.25, 2.6, .22); front.localToWorld(bp); addBulb(bp, 'warm', { s: 1.1, mode: 2 }); }
  // ---- hanging bracket sign (original design) ----
  {
    const sx = -1.55, sy = 3.55, IRON = std(0x1b1b20, { r: .5, m: .6 });
    box(.05, .05, 1.55, IRON, sx, sy, .78, front, false);
    mesh(cylBetween(new V(sx, sy - .7, .02), new V(sx, sy, 1.0), .025, .025, 5), IRON, 0, 0, 0, front, false);
    const sc = new THREE.Mesh(new THREE.TorusGeometry(.17, .018, 6, 18, PI * 1.6), IRON); sc.rotation.y = PI / 2; sc.position.set(sx, sy - .2, .3); front.add(sc);
    const tip = new THREE.Mesh(new THREE.TorusGeometry(.07, .016, 6, 12, PI * 1.5), IRON); tip.rotation.y = PI / 2; tip.position.set(sx, sy + .06, 1.55); front.add(tip);
    for (const z of [.45, 1.25]) box(.02, .22, .02, IRON, sx, sy - .12, z, front, false);
    const tex = canvasTex(640, 400, (x, W2, H2) => {
      const R2 = 60; x.fillStyle = '#2d2a26'; x.beginPath(); x.roundRect(8, 8, W2 - 16, H2 - 16, R2); x.fill();
      x.fillStyle = '#efdcae'; x.beginPath(); x.roundRect(24, 24, W2 - 48, H2 - 48, R2 - 14); x.fill();
      x.strokeStyle = '#3f5c46'; x.lineWidth = 7; x.beginPath(); x.roundRect(46, 46, W2 - 92, H2 - 92, R2 - 30); x.stroke();
      x.fillStyle = '#7a2a1e'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = 'italic 600 150px Fraunces, serif'; x.fillText("Luke's", W2 / 2, H2 * .45);
      x.fillStyle = '#3f5c46'; x.font = '800 34px Nunito, sans-serif'; x.letterSpacing = '12px'; x.fillText('COFFEE · DINER', W2 / 2 + 6, H2 * .76); x.letterSpacing = '0px';
    });
    const board = new THREE.Group(); board.position.set(sx, sy - .62, .85); board.rotation.y = PI / 2; front.add(board);
    box(1.28, .8, .05, std(0x2d2a26), 0, 0, 0, board, false);
    for (const s of [1, -1]) { const m = signMesh(tex, 1.25, .78, board, 0, 0, s * .03, .35); if (s < 0) m.rotation.y = PI; }
    box(.04, .04, .35, IRON, sx, sy + .28, .2, front, false);
    const lampP = new V(sx, sy + .16, .55); front.localToWorld(lampP); addBulb(lampP, 'warm', { s: 1.4, mode: 2 });
    G.SIGN_SWING = board; board.userData.dynamic = true;
  }
  // ---- interior ----
  const ck = canvasTex(256, 256, (x) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#1e2024' : '#e9e4d8'; x.fillRect(i * 32, j * 32, 32, 32); } });
  ck.wrapS = ck.wrapT = THREE.RepeatWrapping; ck.repeat.set(5, 4);
  const fl = new THREE.Mesh(PLANE, new THREE.MeshStandardMaterial({ map: ck, roughness: .35, metalness: .05, polygonOffset: true, polygonOffsetFactor: -6 }));
  fl.rotation.x = -PI / 2; fl.scale.set(w - .6, d - .6, 1); fl.position.y = .025; fl.receiveShadow = true; g.add(fl);
  // counter
  const cz = -1.6, cx0 = -4.7, cx1 = 2.5, clen = cx1 - cx0, ccx = (cx0 + cx1) / 2;
  const bead = canvasTex(256, 128, (x, W2, H2) => { x.fillStyle = '#4f9bb0'; x.fillRect(0, 0, W2, H2); x.fillStyle = 'rgba(0,0,0,.22)'; for (let i = 0; i < W2; i += 16) x.fillRect(i, 0, 3, H2); x.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 4; i < W2; i += 16) x.fillRect(i, 0, 2, H2); });
  bead.wrapS = THREE.RepeatWrapping; bead.repeat.set(5, 1);
  const beadM = new THREE.MeshStandardMaterial({ map: bead, roughness: .7 }), tealM = std(0x4f9bb0, { r: .7 });
  mesh(new THREE.BoxGeometry(clen, 1.02, .7), [tealM, tealM, tealM, tealM, beadM, tealM], ccx, .51, cz, g);
  box(clen + .2, .06, .9, std(0xe9e1cf, { r: .35 }), ccx, 1.05, cz, g);
  box(clen + .2, .04, .92, chrome, ccx, 1.01, cz, g, false);
  col(ccx, cz, clen / 2 + .1, .45);
  for (let i = 0; i <= 26; i++) { const pp = new V(cx0 + clen * i / 26, .96, cz + .47); pp.y -= .12 * Math.sin(PI * ((i % 4) / 4)); g.localToWorld(pp); addBulb(pp, 'multi', { s: .7 }); }
  mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new V(cx0, .98, cz + .47), new V(cx1, .98, cz + .47)), 4, .05, 6), WREATH, 0, 0, 0, g, false);
  // stools
  for (let i = 0; i < 6; i++) {
    const x = -4.1 + i * 1.12, z = cz + .85;
    mesh(new THREE.CylinderGeometry(.22, .25, .04, 14), chrome, x, .02, z, g, false);
    mesh(new THREE.CylinderGeometry(.035, .035, .68, 8), chrome, x, .36, z, g, false);
    mesh(new THREE.CylinderGeometry(.2, .2, .1, 16), maroon, x, .74, z, g);
    SEATS.push({ pos: g.localToWorld(new V(x, 0, z)), h: .8, rot: p.rot + PI, name: 'a counter stool' });
    mesh(new THREE.TorusGeometry(.2, .02, 6, 16), chrome, x, .7, z, g, false).rotation.x = PI / 2;
  }
  // pie stand + coffee things on counter
  mesh(new THREE.CylinderGeometry(.22, .1, .18, 16), chrome, .9, 1.17, cz, g, false);
  mesh(new THREE.CylinderGeometry(.2, .2, .07, 16), std(0xd59a52, { r: .8 }), .9, 1.29, cz, g, false);
  mesh(new THREE.SphereGeometry(.25, 16, 10, 0, PI * 2, 0, PI / 2), new THREE.MeshStandardMaterial({ color: 0xe8f0ff, transparent: true, opacity: .25, roughness: .05, depthWrite: false }), .9, 1.26, cz, g, false);
  for (const x of [-3.6, -2.1, -.3]) { mesh(new THREE.CylinderGeometry(.05, .045, .1, 10), std(0xf4efe6), x, 1.13, cz + .2, g, false); }
  mesh(new THREE.CylinderGeometry(.04, .04, .14, 8), std(0xe0e0e0, { m: .6, r: .3 }), -1.2, 1.15, cz - .1, g, false);
  box(.4, .3, .32, std(0x9a9da6, { m: .7, r: .3 }), 2.0, 1.23, cz - .1, g, false);
  // back bar
  box(8.6, 1.0, .65, std(0x6c4a33, { r: .7 }), -.7, .5, -d / 2 + .65, g);
  box(8.8, .05, .72, std(0xe9e1cf, { r: .35 }), -.7, 1.02, -d / 2 + .65, g, false);
  col(-.7, -d / 2 + .65, 4.4, .35);
  box(.9, .7, .45, chrome, 1.2, 1.4, -d / 2 + .6, g, false); box(.92, .12, .47, red, 1.2, 1.8, -d / 2 + .6, g, false);
  for (const x of [.9, 1.5]) { mesh(new THREE.CylinderGeometry(.09, .1, .25, 12), std(0x2a1a12, { r: .2 }), x, 1.15, -d / 2 + .85, g, false); }
  box(.5, .3, .35, chrome, 3.1, 1.2, -d / 2 + .6, g, false);
  box(.7, .55, .4, std(0x2b2d33, { r: .4, m: .5 }), -3.6, 1.32, -d / 2 + .6, g, false);
  // mug shelf (blue cubbies)
  const shelf = new THREE.Group(); shelf.position.set(-1.6, 2.35, -d / 2 + .42); g.add(shelf);
  const blue = std(0x3d7fae, { r: .7 });
  box(2.4, 1.2, .26, blue, 0, 0, -.02, shelf); const mugC = [0xb3172b, 0xe9b949, 0x2f6b4f, 0xf4efe6, 0x3fa7d6, 0xe07a3a];
  for (let r = 0; r < 4; r++) box(2.4, .04, .28, blue, 0, -.6 + r * .4, .02, shelf, false);
  for (let c = 0; c < 7; c++) box(.04, 1.2, .28, blue, -1.2 + c * .4, 0, .02, shelf, false);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) mesh(new THREE.CylinderGeometry(.08, .07, .17, 10), std(pick(mugC), { r: .4 }), -1 + c * .4, -.48 + r * .4, .07, shelf, false);
  const wall = new THREE.Group(); wall.position.set(0, 0, -d / 2 + .31); g.add(wall);
  // chalkboard
  const chalk = canvasTex(512, 380, (x, W2, H2) => { x.fillStyle = '#6b4a2e'; x.fillRect(0, 0, W2, H2); x.fillStyle = '#22312a'; x.fillRect(18, 18, W2 - 36, H2 - 36); x.fillStyle = '#f1ead6'; x.textAlign = 'center';
    x.font = '800 40px Nunito'; x.fillText("TODAY'S SPECIAL", W2 / 2, 80); x.font = 'italic 600 52px Fraunces'; x.fillStyle = '#ffd7a0'; x.fillText('Cranberry pancakes', W2 / 2, 170); x.font = 'italic 600 40px Fraunces'; x.fillStyle = '#f1ead6'; x.fillText('pie of the day: apple', W2 / 2, 245); x.fillText('cocoa · $2', W2 / 2, 305); });
  signMesh(chalk, 1.4, 1.04, wall, -4.1, 2.55, 0, .12);
  // no-phones sign
  const np = canvasTex(256, 256, (x) => { x.fillStyle = '#f7f3ea'; x.beginPath(); x.arc(128, 128, 124, 0, PI * 2); x.fill(); x.fillStyle = '#26262b'; x.beginPath(); x.roundRect(98, 58, 60, 140, 12); x.fill(); x.fillStyle = '#8fd0ff'; x.fillRect(106, 74, 44, 92);
    x.strokeStyle = '#c4202b'; x.lineWidth = 22; x.beginPath(); x.arc(128, 128, 100, 0, PI * 2); x.stroke(); x.beginPath(); x.moveTo(58, 58); x.lineTo(198, 198); x.stroke(); });
  const npm = new THREE.Mesh(new THREE.CircleGeometry(.28, 32), new THREE.MeshStandardMaterial({ map: np, emissive: 0xffffff, emissiveMap: np, emissiveIntensity: .15 })); npm.position.set(.4, 2.45, 0); wall.add(npm);
  // clock + framed pictures
  const clk = canvasTex(256, 256, (x) => { x.fillStyle = '#fbf7ee'; x.beginPath(); x.arc(128, 128, 120, 0, PI * 2); x.fill(); x.strokeStyle = '#26262b'; x.lineWidth = 10; x.stroke(); x.fillStyle = '#26262b'; for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; x.fillRect(124 + Math.sin(a) * 96, 124 - Math.cos(a) * 96, 8, 8); } x.lineWidth = 8; x.beginPath(); x.moveTo(128, 128); x.lineTo(128, 60); x.moveTo(128, 128); x.lineTo(176, 150); x.stroke(); });
  const cm = new THREE.Mesh(new THREE.CircleGeometry(.3, 32), new THREE.MeshStandardMaterial({ map: clk })); cm.position.set(3.9, 2.9, 0); wall.add(cm);
  const frameC = [0x8a6a44, 0x2d2a26, 0xb59a6a];
  for (let i = 0; i < 4; i++) { const fx = 2.0 + (i % 2) * .8, fy = 2.2 + Math.floor(i / 2) * .75; box(.6, .5, .04, std(pick(frameC)), fx, fy, .01, wall, false); box(.48, .38, .02, std(pick([0x7c9a8a, 0xc9b48a, 0x8aa0b8, 0xb07a6a])), fx, fy, .04, wall, false); }
  for (const s of [-1]) for (let i = 0; i < 3; i++) { const fr = new THREE.Group(); fr.position.set(s * (w / 2 - .31), 2.4 + (i % 2) * .3, -2.4 + i * 1.9); fr.rotation.y = -s * PI / 2; g.add(fr); box(.7, .55, .04, std(pick(frameC)), 0, 0, 0, fr, false); box(.56, .42, .02, std(pick([0x7c9a8a, 0xc9b48a, 0x8aa0b8, 0xb07a6a])), 0, 0, .03, fr, false); }
  wreath(wall, 0, 3.35, .05, .3);
  // pendant lamps
  for (const x of [-3.4, -1.1, 1.2]) {
    box(.02, .6, .02, DARK, x, CH - .3, cz, g, false);
    const sh = mesh(new THREE.SphereGeometry(.3, 16, 8, 0, PI * 2, 0, PI / 2), new THREE.MeshStandardMaterial({ color: 0xf4efe6, side: THREE.DoubleSide, roughness: .6 }), x, CH - .62, cz, g, false);
    mesh(SPHERE, glow(1.6, 1.15, .6), x, CH - .66, cz, g, false).scale.setScalar(.09);
  }
  // tables + red chairs along the windows
  for (const tx of [-3.9, -2.0, 2.1, 4.0]) {
    const tz = 2.7;
    mesh(new THREE.CylinderGeometry(.5, .5, .05, 20), std(0xf2ece0, { r: .4 }), tx, .76, tz, g);
    mesh(new THREE.TorusGeometry(.5, .025, 6, 24), chrome, tx, .76, tz, g, false).rotation.x = PI / 2;
    mesh(new THREE.CylinderGeometry(.04, .04, .74, 8), chrome, tx, .38, tz, g, false);
    mesh(new THREE.CylinderGeometry(.28, .3, .04, 14), chrome, tx, .02, tz, g, false);
    for (const s of [-1, 1]) {
      const ch = new THREE.Group(); ch.position.set(tx + s * .78, 0, tz); ch.rotation.y = -s * PI / 2; g.add(ch);
      box(.44, .08, .44, red, 0, .47, 0, ch); box(.44, .5, .07, red, 0, .78, -.2, ch);
      for (const a of [-1, 1]) for (const b of [-1, 1]) box(.03, .45, .03, chrome, a * .19, .23, b * .19, ch, false);
    }
    mesh(new THREE.CylinderGeometry(.04, .04, .12, 8), std(0xc63a2a), tx - .12, .85, tz, g, false);
    mesh(new THREE.CylinderGeometry(.04, .04, .12, 8), std(0xe6c24a), tx + .02, .85, tz, g, false);
    const tc = g.localToWorld(new V(tx, 0, tz)); colliders.push({ type: 'circle', x: tc.x, z: tc.z, r: .6 });
  }
  // staircase up to the apartment, with stockings hung on the banister
  {
    const stepW = 1.05, sx = 4.63, n = 10, rise = .36, run = .33, wood2 = std(0x5a3a26, { r: .65 }), white = std(0xf1e6cf, { r: .7 });
    for (let i = 0; i < n; i++) { const h = (i + 1) * rise, z = -.3 - i * run; box(stepW, h, run, wood2, sx, h / 2, z, g); box(stepW + .02, .04, run + .02, std(0x7a2a2a, { r: .9 }), sx, h + .02, z, g, false); }
    const bx = 4.1, A = new V(bx, 1.25, -.12), B = new V(bx, 3.85, -.3 - 8 * run);
    box(.14, 1.3, .14, wood2, bx, .65, -.12, g); mesh(SPHERE, wood2, bx, 1.33, -.12, g, false).scale.setScalar(.1);
    mesh(cylBetween(A, B, .045, .045, 8), wood2, 0, 0, 0, g, false);
    for (let i = 1; i < 9; i++) { const z = -.3 - i * run, top = A.y + (B.y - A.y) * ((-.12 - z) / (-.12 - B.z)); box(.04, top - i * rise, .04, white, bx, (top + i * rise) / 2, z, g, false); }
    mesh(new THREE.TubeGeometry(new THREE.LineCurve3(A.clone().add(new V(0, .06, 0)), B.clone().add(new V(0, .06, 0))), 4, .06, 6), WREATH, 0, 0, 0, g, false);
    for (let i = 0; i <= 30; i++) { const p = A.clone().lerp(B, i / 30).add(new V(-.05, .1, 0)); g.localToWorld(p); addBulb(p, 'warm', { s: .7 }); }
    box(.3, .18, .08, std(0xb02a3a), bx - .08, 1.15, -.12, g, false);
    const SC = [[0xb02a3a, 0xf4efe6], [0x2f6b4f, 0xf4efe6], [0xf4efe6, 0xb02a3a], [0xb02a3a, 0x2f6b4f], [0x2f6b4f, 0xe9b43a]];
    SC.forEach(([c, cuff], i) => {
      const t = .12 + i * .17, p = A.clone().lerp(B, t), st = new THREE.Group(); st.position.set(bx - .1, p.y - .05, p.z); st.rotation.y = -Math.PI / 2 + (i % 2 ? .15 : -.15); g.add(st);
      box(.02, .12, .02, DARK, 0, -.02, 0, st, false);
      box(.24, .12, .1, std(cuff, { r: 1 }), 0, -.12, 0, st, false);
      box(.2, .38, .09, std(c, { r: 1 }), 0, -.37, 0, st, false);
      box(.3, .14, .09, std(c, { r: 1 }), .06, -.58, 0, st, false);
      box(.06, .06, .095, std(cuff, { r: 1 }), -.06, -.4, 0, st, false); box(.06, .06, .095, std(cuff, { r: 1 }), .06, -.3, 0, st, false);
    });
    col(sx, -.3 - 4.5 * run, .6, 5 * run + .1);
  }
  // little diner tree + coat rack
  { const tg = new THREE.Group(); tg.position.set(-4.55, 0, .9); g.add(tg); tg.updateMatrixWorld(true);
    for (let i = 0; i < 3; i++) mesh(new THREE.ConeGeometry(.7 - i * .18, .9, 9), std(0x1b4a33, { flat: true }), 0, .55 + i * .5, 0, tg);
    for (let i = 0; i < 40; i++) { const t = i / 40, a = t * PI * 2 * 4, r = .62 * (1 - t) + .05; const bp = new V(Math.cos(a) * r, .2 + t * 1.6, Math.sin(a) * r); tg.localToWorld(bp); addBulb(bp, 'multi', { s: .8 }); }
    mesh(SPHERE, GOLD, 0, 2.0, 0, tg, false).scale.setScalar(.09);
    const tc = g.localToWorld(new V(-4.55, 0, .9)); colliders.push({ type: 'circle', x: tc.x, z: tc.z, r: .6 }); }
  { mesh(new THREE.CylinderGeometry(.03, .03, 1.8, 6), wood, -1.5, .9, 3.9, g, false); for (const a of [0, 2, 4]) { const hk = box(.3, .03, .03, wood, -1.5 + Math.cos(a) * .12, 1.75, 3.9 + Math.sin(a) * .12, g, false); hk.rotation.y = a; }
    mesh(new THREE.CapsuleGeometry(.13, .5, 4, 8), std(0x6e5a3a), -1.5, 1.35, 4.02, g, false); }
  // light
  const il = new THREE.PointLight(0xffc48a, 16, 13, 1.4); il.position.copy(g.localToWorld(new V(-1, 3.2, -.2))); scene.add(il);
  lightSpots.push({ pos: g.localToWorld(new V(0, 2.8, d / 2 + 1.6)), color: 0xffb46a, int: 12 });

  return {
    g, w, d, group: g,
    doorWorld: g.localToWorld(new V(0, 0, d / 2 + 2.2)),
    counter: g.localToWorld(new V(-1.1, 0, cz + 1.0)),
    stockings: g.localToWorld(new V(3.4, 0, -1.3)), banister: g.localToWorld(new V(4.1, 2.2, -1.5)),
    register: g.localToWorld(new V(2.0, 0, cz + 1.0)),
    orn: g.localToWorld(new V(-2.9, 1.45, cz)),
    inside(pos) { const q = g.worldToLocal(pos.clone()); return Math.abs(q.x) < w / 2 - .2 && q.z > -d / 2 && q.z < d / 2 - .2; },
  };
})();
SHOPS.lukes = LUKES;
INDOORS.push({ name: "Inside Luke's", inside: LUKES.inside, toast: "☕ Inside Luke's · no cell phones, please" });

