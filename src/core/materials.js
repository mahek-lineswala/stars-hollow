import * as THREE from 'three';
import { PI, V, rand } from './utils.js';

/* ============================ MATERIALS / HELPERS ============================ */
export const matCache = new Map();
export function std(color, o = {}) {
  const k = color + '|' + JSON.stringify(o);
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.85, metalness: o.m ?? 0, flatShading: !!o.flat,
    ...(o.e !== undefined ? { emissive: o.e, emissiveIntensity: o.ei ?? 1 } : {}) }));
  return matCache.get(k);
}
export const glow = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
export const SNOW = std(0xf3f6ff, { r: 0.75 });
export const DARK = std(0x1c1e26, { r: 0.6, m: 0.4 });
export const WREATH = std(0x1d4a2c, { r: 0.9 });
export const BOWRED = std(0xc0262d, { r: 0.5 });
export const GOLD = std(0xd9a93e, { r: 0.3, m: 0.85 });
export const homeWin = (c1, c2, cur) => canvasTex(128, 160, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, c1); gr.addColorStop(1, c2); x.fillStyle = gr; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(255,240,210,.35)'; x.beginPath(); x.ellipse(w / 2, h * .25, w * .32, h * .14, 0, 0, PI * 2); x.fill();
  x.fillStyle = cur; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(w * .32, h * .4, w * .16, h); x.lineTo(0, h); x.fill(); x.beginPath(); x.moveTo(w, 0); x.quadraticCurveTo(w * .68, h * .4, w * .84, h); x.lineTo(w, h); x.fill();
  x.fillStyle = 'rgba(60,30,20,.35)'; x.fillRect(0, 0, w, 10); });
export const GLASS_LIT = [['#ffd79a', '#d9873e', '#a8323a'], ['#ffe2b0', '#c97a3a', '#2f5d48'], ['#ffd28a', '#e0954a', '#f1e6d0'], ['#ffcc88', '#b96a32', '#6b3a5a']]
  .map(([a, b, c]) => new THREE.MeshBasicMaterial({ map: homeWin(a, b, c), color: new THREE.Color(1.05, .98, .92) }));
export const SHOPWIN = [0, 1, 2, 3].map(k => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.08, 1, .94), map: canvasTex(256, 160, (x, w, h) => {
  const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffe0a8'); gr.addColorStop(1, '#d98a44'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(255,250,235,.45)'; for (let i = 0; i < 3; i++) { x.beginPath(); x.ellipse(40 + i * 88, 12, 28, 10, 0, 0, PI * 2); x.fill(); }
  const cols = ['#b3172b', '#2f6b4f', '#e9b949', '#3d7fae', '#f4efe6', '#7a3b5a', '#d06a2a'];
  for (let r = 0; r < 3; r++) { const y = 52 + r * 40; x.fillStyle = 'rgba(70,38,22,.85)'; x.fillRect(0, y + 22, w, 5);
    for (let xx = 6; xx < w - 12;) { const bw = 8 + rand() * 18, bh = 10 + rand() * 14; x.fillStyle = cols[Math.floor(rand() * cols.length)]; x.fillRect(xx, y + 22 - bh, bw, bh); xx += bw + 3 + rand() * 6; } }
  x.strokeStyle = '#1f4a2c'; x.lineWidth = 6; x.beginPath(); for (let i = 0; i <= 8; i++) { const xx = i * w / 8; i ? x.quadraticCurveTo(xx - w / 16, 34, xx, 18) : x.moveTo(0, 18); } x.stroke();
  x.fillStyle = 'rgba(40,20,10,.22)'; x.fillRect(0, h - 26, w, 26); }) }));
export const GLASS_DARK = std(0x1a2140, { r: 0.2, m: 0.3, e: 0x0d1430, ei: 1 });
export const PLANE = new THREE.PlaneGeometry(1, 1);
export const TORUS = new THREE.TorusGeometry(1, 0.34, 8, 22);
export const SPHERE = new THREE.SphereGeometry(1, 16, 12);

export function box(w, h, d, mat, x, y, z, parent, shadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true;
  parent.add(m); return m;
}
export function mesh(geo, mat, x, y, z, parent, shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
}
export function cylBetween(a, b, r1, r2, seg = 6) {
  const dir = b.clone().sub(a); const len = dir.length();
  const g = new THREE.CylinderGeometry(r2, r1, len, seg, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), dir.normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return g;
}
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function radialTex(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  return canvasTex(128, 128, (x, w, h) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, inner); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, w, h); });
}
export const GLOWTEX = radialTex();
export const SOFTTEX = canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });

export function signTex(lines, o = {}) {
  const W = o.w || 1024, H = o.h || 256;
  return canvasTex(W, H, (x) => {
    x.fillStyle = o.bg || '#1d2b44';
    const r = o.radius ?? 24; x.beginPath(); x.roundRect(6, 6, W - 12, H - 12, r); x.fill();
    if (o.border) { x.lineWidth = 8; x.strokeStyle = o.border; x.beginPath(); x.roundRect(22, 22, W - 44, H - 44, Math.max(4, r - 12)); x.stroke(); }
    for (const l of lines) {
      let size = l.size; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = l.color || '#f6ead0';
      do { x.font = `${l.style || ''} ${l.weight || 600} ${size}px ${l.family || 'Fraunces, serif'}`; size -= 4; } while (x.measureText(l.t).width > W * 0.86 && size > 10);
      if (l.ls) x.letterSpacing = l.ls + 'px';
      x.fillText(l.t, W / 2, l.y * H); x.letterSpacing = '0px';
    }
  });
}
export function signMesh(tex, w, h, parent, x, y, z, glowAmt = 0.45) {
  const m = new THREE.Mesh(PLANE, new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: glowAmt, roughness: 0.7 }));
  m.scale.set(w, h, 1); m.position.set(x, y, z); parent.add(m); return m;
}

