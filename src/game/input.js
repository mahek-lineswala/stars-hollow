import { D } from '../interactions/director.js';
import { G } from '../core/state.js';
import { act, jump, start } from './logic.js';
import { cardOpen, closeCard, openWardrobe } from '../ui/ui.js';
import { toggleMusic } from '../audio/audio.js';
import { $, V, clamp } from '../core/utils.js';
import { canvas } from '../core/engine.js';

/* ============================ INPUT ============================ */
export const keys = {};
addEventListener('keydown', e => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (e.repeat) return; keys[e.code] = true;
  if (G.state !== 'play') { if ((e.code === 'Enter' || e.code === 'Space') && G.state === 'title') start(); return; }
  if (D.active) { if (['KeyE', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); D.advance(); } if (e.code === 'Escape') D.skip(); if (/^Digit[1-9]$/.test(e.code)) D.pick(+e.code.slice(5) - 1); return; }
  if (cardOpen) { if (['KeyE', 'Enter', 'Space', 'Escape'].includes(e.code)) { e.preventDefault(); closeCard(); } return; }
  if (e.code === 'KeyE' || e.code === 'Enter') { e.preventDefault(); act(); }
  if (e.code === 'Space') { e.preventDefault(); jump(); }
  if (e.code === 'KeyM') toggleMusic();
  if (e.code === 'KeyO') openWardrobe();
});
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

export const cam = { yaw: 0, pitch: .32, dist: 7.5, target: new V(), lastDrag: -10, side: 0, lift: 0, zoom: null, minDist: null };
export const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0, mag: 0 }, look = { id: null, x: 0, y: 0 };
canvas.addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch' && e.clientX < innerWidth * .45 && joy.id === null && G.state === 'play') {
    joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; const j = $('joy'); j.style.display = 'block'; j.style.left = e.clientX + 'px'; j.style.top = e.clientY + 'px';
  } else if (look.id === null) { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; }
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => {
  if (e.pointerId === joy.id) {
    let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy; const l = Math.hypot(dx, dy), max = 50; if (l > max) { dx *= max / l; dy *= max / l; }
    joy.x = dx / max; joy.y = -dy / max; joy.mag = Math.min(1, l / max); $('joyKnob').style.transform = `translate(${dx}px,${dy}px)`;
  } else if (e.pointerId === look.id) {
    const k = e.pointerType === 'touch' ? 1.4 : 1;
    cam.yaw -= (e.clientX - look.x) * .0055 * k; cam.pitch = clamp(cam.pitch + (e.clientY - look.y) * .0042 * k, .04, 1.15);
    look.x = e.clientX; look.y = e.clientY; cam.lastDrag = G.clock;
  }
});
export const endPtr = e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = joy.mag = 0; $('joy').style.display = 'none'; $('joyKnob').style.transform = ''; } if (e.pointerId === look.id) look.id = null; };
canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);
addEventListener('wheel', e => { const [lo, hi] = cam.zoom || [3.5, 15]; cam.dist = clamp(cam.dist + e.deltaY * .008, lo, hi); }, { passive: true });
$('actBtn').onclick = () => D.active ? D.advance() : cardOpen ? closeCard() : act();
$('jumpBtn').onclick = () => jump();

