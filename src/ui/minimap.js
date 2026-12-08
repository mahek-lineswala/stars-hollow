// Minimap, top left under the place name: outlines of the walkable town and the buildings, the pond,
// every place's name, and you as an arrow. It turns with the camera, so "up" is always the way you're
// looking. The outlines are drawn once into an offscreen canvas; each frame only re-blits that image
// and redraws the labels and the arrow (at ~30 fps, and not at all when hidden).
import { colliders, walkable, interactables, G } from '../core/state.js';
import { D } from '../interactions/director.js';
import { player } from '../characters/player.js';
import { cam } from '../game/input.js';
import { POND } from '../places/pond/building.js';

const SIZE = 190, R = 36;                                   // map is SIZE css px across, shows R metres either side of you
const NAMES = { lukes: 'Luke’s', dooses: 'Doose’s', books: 'Bookshop', patty: 'Miss Patty’s', kims: 'Kim’s Antiques', theater: 'Theater', church: 'Church',
  als: 'Al’s Pancakes', soda: 'Soda Shoppe', lorelai: 'Gilmore House', gazebo: 'Gazebo', tree: 'Town Tree', bridge: 'Pond', sign: 'Welcome Sign', huss: 'Open Court', innsign: 'Dragonfly Inn', angels: 'Snowy Field' };
const X0 = -100, X1 = 55, Z0 = -135, Z1 = 105, RES = 3;    // static layer: world bounds and pixels per metre

let el, ctx, base, places = null, dpr = 1, frame = 0;
const css = `#minimap{position:fixed;left:20px;top:66px;z-index:10;width:${SIZE}px;height:${SIZE}px;border-radius:50%;overflow:hidden;
  background:radial-gradient(circle,rgba(24,30,66,.93),rgba(10,13,32,.95));border:2px solid rgba(233,185,73,.55);box-shadow:0 8px 24px rgba(0,0,0,.35);transition:opacity .4s;pointer-events:none}
#minimap.off{opacity:0}#minimap canvas{width:100%;height:100%}
#minimap .n{position:absolute;left:50%;top:5px;transform:translateX(-50%);font:800 10px Nunito,sans-serif;color:#e9b949;letter-spacing:.1em}`;

function buildBase() {
  base = document.createElement('canvas'); base.width = (X1 - X0) * RES; base.height = (Z1 - Z0) * RES;
  const b = base.getContext('2d'); b.lineCap = 'round';
  // walkable ground: soft fill, then its outline (edges between walkable and not)
  const W = (x, z) => walkable(x, z);
  b.fillStyle = 'rgba(160,180,240,.16)';
  for (let x = X0; x < X1; x++) for (let z = Z0; z < Z1; z++) if (W(x + .5, z + .5)) b.fillRect((x - X0) * RES, (z - Z0) * RES, RES, RES);
  b.strokeStyle = 'rgba(205,220,255,.95)'; b.lineWidth = 2; b.beginPath();
  for (let x = X0; x < X1; x++) for (let z = Z0; z < Z1; z++) { const w = W(x + .5, z + .5); if (!w) continue;
    const px = (x - X0) * RES, pz = (z - Z0) * RES;
    if (!W(x - .5, z + .5)) { b.moveTo(px, pz); b.lineTo(px, pz + RES); } if (!W(x + 1.5, z + .5)) { b.moveTo(px + RES, pz); b.lineTo(px + RES, pz + RES); }
    if (!W(x + .5, z - .5)) { b.moveTo(px, pz); b.lineTo(px + RES, pz); } if (!W(x + .5, z + 1.5)) { b.moveTo(px, pz + RES); b.lineTo(px + RES, pz + RES); } }
  b.stroke();
  // the pond
  b.strokeStyle = 'rgba(140,210,255,.9)'; b.fillStyle = 'rgba(120,190,255,.18)'; b.lineWidth = 1.6; b.beginPath();
  b.ellipse((POND.x - X0) * RES, (POND.z - Z0) * RES, (POND.rx || 8) * RES, (POND.rz || 12) * RES, -(POND.rot || 0), 0, Math.PI * 2); b.fill(); b.stroke();
  // buildings: the big box colliders, outlined
  b.strokeStyle = 'rgba(255,236,190,.85)'; b.fillStyle = 'rgba(255,236,190,.12)'; b.lineWidth = 1.2;
  for (const c of colliders) { if (c.type !== 'box' || c.hw * c.hd < 2.2) continue;
    b.save(); b.translate((c.x - X0) * RES, (c.z - Z0) * RES); b.rotate(-(c.rot || 0)); b.beginPath(); b.rect(-c.hw * RES, -c.hd * RES, c.hw * 2 * RES, c.hd * 2 * RES); b.fill(); b.stroke(); b.restore(); }
}

function init() {
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  el = document.createElement('div'); el.id = 'minimap'; el.className = 'off'; el.innerHTML = '<canvas></canvas><div class="n">N</div>';
  document.body.appendChild(el);
  const cv = el.querySelector('canvas'); dpr = Math.min(2, devicePixelRatio || 1); cv.width = SIZE * dpr; cv.height = SIZE * dpr; ctx = cv.getContext('2d');
  buildBase();
  places = []; const seen = new Set();
  for (const it of interactables) { const nm = NAMES[it.id]; if (nm && !seen.has(nm)) { seen.add(nm); places.push({ nm, x: it.pos.x, z: it.pos.z }); } }
  addEventListener('keydown', e => { if ((e.key === 'm' || e.key === 'M') && !e.target.closest?.('input,textarea')) el.dataset.hide = el.dataset.hide ? '' : '1'; });
}

/** Called every frame from the loop. */
export function updateMinimap() {
  if (!el) init();
  const show = G.state === 'play' && !D.active && !el.dataset.hide && !document.body.classList.contains('finale');
  el.classList.toggle('off', !show);
  if (!show || (frame++ & 1)) return;
  const c = ctx, s = SIZE / (2 * R), y = cam.yaw, cos = Math.cos(y), sin = Math.sin(y), px = player.pos.x, pz = player.pos.z;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, SIZE, SIZE);
  // outlines: rotate so the camera's forward is up, scale to metres, centre on you
  c.save(); c.translate(SIZE / 2, SIZE / 2); c.rotate(y); c.scale(s, s); c.translate(-px, -pz);
  c.drawImage(base, X0, Z0, X1 - X0, Z1 - Z0); c.restore();
  // names, kept upright
  c.font = '700 9.5px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const taken = [];                                          // nearest first; skip a name that would overlap one already drawn
  const vis = places.map(p => { const dx = p.x - px, dz = p.z - pz; return { p, d: dx * dx + dz * dz, sx: SIZE / 2 + (dx * cos - dz * sin) * s, sy: SIZE / 2 + (dx * sin + dz * cos) * s }; }).sort((a, b) => a.d - b.d);
  for (const { p, sx, sy } of vis) {
    if (Math.hypot(sx - SIZE / 2, sy - SIZE / 2) > SIZE / 2 - 10) continue;
    const w = c.measureText(p.nm).width + 4, box = [sx - w / 2, sy - 14, sx + w / 2, sy - 2];
    if (taken.some(t => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1])) { c.fillStyle = '#e9b949'; c.beginPath(); c.arc(sx, sy, 1.6, 0, Math.PI * 2); c.fill(); continue; }
    taken.push(box);
    c.fillStyle = '#e9b949'; c.beginPath(); c.arc(sx, sy, 2, 0, Math.PI * 2); c.fill();
    c.lineWidth = 3; c.strokeStyle = 'rgba(8,10,28,.9)'; c.strokeText(p.nm, sx, sy - 8); c.fillStyle = '#fff4dc'; c.fillText(p.nm, sx, sy - 8);
  }
  // north marker sits on the rim in the direction of -z
  const nx = SIZE / 2 + (0 * cos - (-1) * sin) * (SIZE / 2 - 9), ny = SIZE / 2 + (0 * sin + (-1) * cos) * (SIZE / 2 - 9);
  const n = el.querySelector('.n'); n.style.left = nx + 'px'; n.style.top = ny - 6 + 'px';
  // you: an arrow pointing the way you're facing
  const r = player.g.rotation.y, fx = Math.sin(r), fz = Math.cos(r), ax = fx * cos - fz * sin, az = fx * sin + fz * cos, a = Math.atan2(az, ax);
  c.save(); c.translate(SIZE / 2, SIZE / 2); c.rotate(a + Math.PI / 2);
  c.fillStyle = 'rgba(233,185,73,.25)'; c.beginPath(); c.arc(0, 0, 11, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ff5a4e'; c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -8); c.lineTo(6, 6); c.lineTo(0, 3); c.lineTo(-6, 6); c.closePath(); c.fill(); c.stroke();
  c.restore();
}
