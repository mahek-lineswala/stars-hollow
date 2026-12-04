import * as THREE from 'three';
import { PI, R, V } from '../core/utils.js';
import { scene } from '../core/engine.js';
import { GLOWTEX, SOFTTEX } from '../core/materials.js';

/* ============================ FX: footprints, breath, sparkles ============================ */
export const FP_N = 90; export let fpI = 0;
export const footprints = new THREE.InstancedMesh(new THREE.CircleGeometry(.1, 10).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x7d8ab0, transparent: true, opacity: .32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6 }), FP_N);
{ const m = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < FP_N; i++) footprints.setMatrixAt(i, m); }
footprints.frustumCulled = false; scene.add(footprints);
export function footprint(x, y, z, ry) { const m = new THREE.Matrix4().compose(new V(x, y + .04, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new V(1, 1, 1.7)); footprints.setMatrixAt(fpI, m); footprints.instanceMatrix.needsUpdate = true; fpI = (fpI + 1) % FP_N; }

export const puffs = [];
for (let i = 0; i < 4; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFTTEX, color: 0xdfe8ff, transparent: true, opacity: 0, depthWrite: false })); scene.add(s); puffs.push({ s, life: 0 }); }
export let _G_puffI = 0, _G_puffT = 0;

export const sparkles = [];
export function burst(p, color, n = 40, spread = 3, grav = 2.5, size = .14) {
  const pos = new Float32Array(n * 3), vel = [];
  for (let i = 0; i < n; i++) { pos.set([p.x, p.y, p.z], i * 3); vel.push(new V(R(-1, 1), R(.5, 2), R(-1, 1)).normalize().multiplyScalar(R(1, spread))); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: new THREE.Color(color).multiplyScalar(3), size, map: GLOWTEX, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(pts); sparkles.push({ pts, vel, life: 1.4, max: 1.4, grav });
}
export function updateSparkles(dt) {
  for (let j = sparkles.length - 1; j >= 0; j--) {
    const s = sparkles[j]; s.life -= dt; const a = s.pts.geometry.attributes.position;
    for (let i = 0; i < s.vel.length; i++) { s.vel[i].y -= s.grav * dt; s.vel[i].multiplyScalar(1 - dt * 1.2); a.array[i * 3] += s.vel[i].x * dt; a.array[i * 3 + 1] += s.vel[i].y * dt; a.array[i * 3 + 2] += s.vel[i].z * dt; }
    a.needsUpdate = true; s.pts.material.opacity = Math.max(0, s.life / s.max);
    if (s.life <= 0) { scene.remove(s.pts); s.pts.geometry.dispose(); sparkles.splice(j, 1); }
  }
}


/* ---- icon sprites (hearts, notes, steam) that drift upward and fade ---- */
const iconTex = {};
function iconTexture(ch, color) {
  const k = ch + color; if (iconTex[k]) return iconTex[k];
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = color; x.font = '700 96px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 64, 72);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (iconTex[k] = t);
}
export const floaters = [];
export function floatIcons(p, ch = '♥', color = '#ff7aa8', n = 6, { spread = .6, rise = .9, life = 2, size = .35 } = {}) {
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTexture(ch, color), transparent: true, depthWrite: false }));
    s.position.copy(p).add(new V((Math.random() - .5) * spread, Math.random() * .3, (Math.random() - .5) * spread)); s.scale.setScalar(size * (.7 + Math.random() * .6)); scene.add(s);
    floaters.push({ s, v: new V((Math.random() - .5) * .3, rise * (.7 + Math.random() * .6), (Math.random() - .5) * .3), life: life * (.7 + Math.random() * .5), max: life, delay: i * .12 });
  }
}
export function smoke(p, n = 6, color = 0xeef2ff, opts = {}) {
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFTTEX, color, transparent: true, opacity: 0, depthWrite: false }));
    s.position.copy(p).add(new V((Math.random() - .5) * .2, 0, (Math.random() - .5) * .2)); s.scale.setScalar(.15); scene.add(s);
    floaters.push({ s, v: new V((Math.random() - .5) * .15, (opts.rise || .45) * (.7 + Math.random() * .6), (Math.random() - .5) * .15), life: opts.life || 2.2, max: opts.life || 2.2, delay: i * (opts.gap || .25), grow: opts.grow || .9, smoke: true, op: opts.op || .45 });
  }
}
export function updateFloaters(dt) {
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    if (f.delay > 0) { f.delay -= dt; f.s.visible = false; continue; } f.s.visible = true;
    f.life -= dt; f.s.position.addScaledVector(f.v, dt); f.s.position.x += Math.sin(f.life * 4) * dt * .1;
    const k = 1 - f.life / f.max;
    if (f.smoke) { f.s.scale.setScalar(.15 + k * f.grow); f.s.material.opacity = Math.sin(Math.min(1, k) * Math.PI) * f.op; }
    else f.s.material.opacity = Math.min(1, f.life * 1.5);
    if (f.life <= 0) { scene.remove(f.s); f.s.material.dispose(); floaters.splice(i, 1); }
  }
}
