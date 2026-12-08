// The open court: a cleared patch of snow at the edge of town with a hoop and one lamp, where a guy
// in a hoodie dribbles alone while everyone else is at the Christmas party ("huss, huss, huss").
// Everything static here gets merged at load; only the ball, him and the floating "huss" tags move.
import * as THREE from 'three';
import { scene } from '../../core/engine.js';
import { colliders, lightSpots, G, LOTS } from '../../core/state.js';
import { V, PI } from '../../core/utils.js';
import { std, box, mesh, canvasTex, SPHERE, DARK, glow } from '../../core/materials.js';
import { person } from '../../characters/npcs.js';
import { player } from '../../characters/player.js';
import { SFX } from '../../audio/sfx.js';
import { smoke } from '../../fx/effects.js';
import { camera } from '../../core/engine.js';

// a clearing just south of the Gilmores' drive (its own walkable lot, so trees and hills leave it open)
export const COURT = new V(-50, 0, -2);
export const FIELD = { x0: -64, x1: -40, z0: -11, z1: 7, name: 'The Snowy Field' };
LOTS.push(FIELD);
const ANG = 0;                                               // the court faces north, toward the house
const g = new THREE.Group(); g.position.copy(COURT); g.rotation.y = ANG; scene.add(g);
export const L = (x, y, z) => g.localToWorld(new V(x, y, z));
g.updateMatrixWorld(true);

// packed-snow court with painted lines (one plane, one small texture)
{ const tex = canvasTex(256, 192, (x, w, h) => { x.fillStyle = '#5d6684'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 400; i++) x.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    x.strokeStyle = '#e9edf8'; x.lineWidth = 4; x.strokeRect(8, 8, w - 16, h - 16); x.beginPath(); x.arc(w / 2, 8, 60, 0, PI); x.stroke(); x.strokeRect(w / 2 - 34, 8, 68, 70);
    x.beginPath(); x.arc(w / 2, 78, 22, 0, PI); x.stroke(); x.strokeStyle = '#e9b949'; x.beginPath(); x.arc(w / 2, h - 8, 30, PI, 0); x.stroke(); });
  const c = new THREE.Mesh(new THREE.PlaneGeometry(9, 7), new THREE.MeshStandardMaterial({ map: tex, roughness: .9, polygonOffset: true, polygonOffsetFactor: -4 }));
  c.rotation.x = -PI / 2; c.position.set(0, .02, 0); c.receiveShadow = true; g.add(c);
  // snowbanks around the edge
  const SN = std(0xeef2ff, { r: .9, flat: true });
  for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2, r = 5.4 + Math.random() * .4; if (Math.abs(Math.sin(a)) < .25 && Math.cos(a) > 0) continue;
    mesh(SPHERE, SN, Math.sin(a) * r * 1.1, .05, Math.cos(a) * r * .85, g).scale.set(.8 + Math.random() * .5, .35, .7); }
}
// the hoop at the back of the court
{ const IR = std(0x2a2d35, { r: .5, m: .5 });
  mesh(new THREE.CylinderGeometry(.08, .1, 3.3, 8), IR, 0, 1.65, -3.6, g); box(.1, .1, .7, IR, 0, 3.15, -3.3, g, false);
  const bb = canvasTex(128, 96, (x, w, h) => { x.fillStyle = '#f4f6fb'; x.fillRect(0, 0, w, h); x.strokeStyle = '#c8233a'; x.lineWidth = 5; x.strokeRect(3, 3, w - 6, h - 6); x.strokeRect(40, 44, 48, 36); });
  box(1.5, 1.05, .06, [IR, IR, IR, IR, new THREE.MeshStandardMaterial({ map: bb, roughness: .4 }), IR], 0, 3.25, -2.95, g, false);
  const rim = mesh(new THREE.TorusGeometry(.24, .02, 6, 18), std(0xe0601e, { r: .4, m: .3 }), 0, 2.95, -2.62, g, false); rim.rotation.x = PI / 2;
  const net = mesh(new THREE.CylinderGeometry(.24, .15, .38, 12, 3, true), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: .7 }), 0, 2.76, -2.62, g, false);
  colliders.push({ type: 'circle', x: L(0, 0, -3.6).x, z: L(0, 0, -3.6).z, r: .3 });
}
// one lamp, and a little hand-painted sign
{ const IR = std(0x1c1f26, { r: .6 });
  mesh(new THREE.CylinderGeometry(.06, .08, 4.4, 8), IR, 4.4, 2.2, -2.2, g); box(.9, .08, .1, IR, 4.0, 4.35, -2.2, g, false);
  mesh(new THREE.ConeGeometry(.28, .22, 10, 1, true), IR, 3.6, 4.25, -2.2, g, false); mesh(SPHERE, glow(1.8, 1.4, .9), 3.6, 4.16, -2.2, g, false).scale.setScalar(.1);
  lightSpots.push({ pos: L(3.2, 3.6, -1.6), color: 0xffd9a8, int: 16 });
  const st = canvasTex(256, 128, (x, w, h) => { x.fillStyle = '#2f4a6b'; x.fillRect(0, 0, w, h); x.fillStyle = '#f6e7b8'; x.font = '800 38px Nunito, sans-serif'; x.textAlign = 'center'; x.fillText('OPEN COURT', w / 2, 56); x.font = '600 24px Nunito, sans-serif'; x.fillText('no party required', w / 2, 96); });
  box(1.3, .65, .05, [IR, IR, IR, IR, new THREE.MeshStandardMaterial({ map: st, roughness: .8 }), IR], -4.6, 1.3, 1.2, g, false).rotation.y = .5;
  mesh(new THREE.CylinderGeometry(.04, .04, 1.1, 6), IR, -4.6, .55, 1.2, g, false);
  colliders.push({ type: 'circle', x: L(4.4, 0, -2.2).x, z: L(4.4, 0, -2.2).z, r: .25 });
}

/* ---------------- the baller ---------------- */
export const BALLER = person({ coat: 0x3b4d7a, skin: 0xc68a5e, hair: 0x1d1410, hat: 'cap', hatC: 0xd23b3b, legs: 0x2a2f3a, boots: 0xf4f1ea, sleeve: 0x3b4d7a, mitts: 0xc68a5e, scale: 1.02 });
BALLER.home = L(.6, 0, -.6); BALLER.g.position.copy(BALLER.home); BALLER.g.rotation.y = ANG;   // facing the town (local +z)
colliders.push({ type: 'circle', x: BALLER.home.x, z: BALLER.home.z, r: .45 });

// the ball (its own little texture with the seams)
const ballTex = canvasTex(128, 64, (x, w, h) => { x.fillStyle = '#d9651e'; x.fillRect(0, 0, w, h); x.strokeStyle = '#2a1508'; x.lineWidth = 3; for (const xx of [w / 4, w / 2, w * 3 / 4]) { x.beginPath(); x.moveTo(xx, 0); x.lineTo(xx, h); x.stroke(); } x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke(); });
export const BALL = new THREE.Mesh(new THREE.SphereGeometry(.12, 14, 10), new THREE.MeshStandardMaterial({ map: ballTex, roughness: .7 }));
BALL.castShadow = true; BALL.userData.dynamic = true; scene.add(BALL);

/* ---------------- floating "huss" tags: one cached texture, a small reused pool ---------------- */
const hussTex = (() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const x = cv.getContext('2d');
  x.font = 'italic 900 64px Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 10; x.strokeStyle = 'rgba(20,24,48,.85)'; x.strokeText('huss', 128, 50); x.fillStyle = '#fff6e0'; x.fillText('huss', 128, 50);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const tags = [];
for (let i = 0; i < 8; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: hussTex, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; s.userData.dynamic = true; s.renderOrder = 7; scene.add(s); tags.push({ s, life: 0, v: new V() }); }
export function hussTag(p, size = 1, color = 0xffffff) {
  const t = tags.find(q => q.life <= 0) || tags[0];
  t.s.position.copy(p).add(new V((Math.random() - .5) * .3, 0, (Math.random() - .5) * .3)); t.s.scale.set(.8 * size, .3 * size, 1); t.s.material.color.setHex(color);
  t.v.set((Math.random() - .5) * .25, .55, (Math.random() - .5) * .25); t.life = 1.3; t.s.visible = true;
}

/* ---------------- idle: dribbling alone, "huss, huss, huss" every few seconds ---------------- */
export const HUSS = { mode: 'idle', t: 0, breathT: 2, lastBounce: 0 };
const hand = new V();
export function hussTick(dt) {
  for (const t of tags) if (t.life > 0) { t.life -= dt; t.s.position.addScaledVector(t.v, dt); t.s.material.opacity = Math.min(1, t.life * 2) * Math.min(1, (1.3 - t.life) * 6); if (t.life <= 0) t.s.visible = false; }
  const dCam = camera.position.distanceTo(COURT); if (dCam > 90) return;          // nobody's watching: skip the animation
  HUSS.t += dt;
  if (HUSS.mode !== 'idle') return;                                               // a scene is driving him
  const n = BALLER, T = .56, ph = (HUSS.t % T) / T;
  const y = .13 + .82 * Math.abs(Math.cos(PI * ph));
  n.arms[1].rotation.x = -.55 - .4 * Math.cos(PI * 2 * ph); n.arms[0].rotation.x = -.15; n.body.rotation.x = .12; n.body.position.y = -.02 + Math.abs(Math.sin(PI * ph)) * .03;
  n.legs[0].rotation.x = -.25; n.legs[1].rotation.x = .15;
  hand.set(.36, 0, .32).applyAxisAngle(new V(0, 1, 0), n.g.rotation.y).add(n.g.position); BALL.position.set(hand.x, y, hand.z); BALL.rotation.x += dt * 6;
  const near = player.pos.distanceTo(COURT) < 14;
  if (ph < HUSS.lastBounce && near) SFX.dribble(.7);                              // a bounce every cycle
  HUSS.lastBounce = ph;
  if ((HUSS.breathT -= dt) <= 0) {
    HUSS.breathT = 3.2 + Math.random() * 2;
    const head = n.g.position.clone().add(new V(0, 2.1, 0));
    [0, 380, 760].forEach(ms => setTimeout(() => { if (HUSS.mode !== 'idle') return; hussTag(head, .9); if (near) SFX.huss(.8); smoke(head.clone().add(new V(0, -.3, 0)), 1, 0xffffff, { rise: .3, op: .15, life: .8 }); }, ms));
  }
}
