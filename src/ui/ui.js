import { $, isTouch } from '../core/utils.js';
import { AudioSys } from '../audio/audio.js';
import { OUTFITS, player, setOutfit } from '../characters/player.js';
import { G } from '../core/state.js';

/* ============================ UI ============================ */
export let _G_state = 'loading', cardOpen = false, cardCb = null;
export function openCard(k, title, text, icon, btn = 'Continue', cb = null, extra = null) {
  for (const id of ['musicExtra', 'lookExtra']) $(id).hidden = id !== extra;
  $('cardKicker').textContent = k; $('cardTitle').textContent = title; $('cardText').textContent = text; $('cardIcon').textContent = icon; $('cardBtn').textContent = btn;
  $('card').classList.remove('hidden'); cardOpen = true; cardCb = cb; AudioSys.tick();
}
export function closeCard() { if (!cardOpen) return; $('card').classList.add('hidden'); cardOpen = false; const cb = cardCb; cardCb = null; cb && cb(); }
$('cardBtn').onclick = closeCard;
$('card').addEventListener('pointerdown', e => { if (e.target.id === 'card') closeCard(); });
export function renderLooks() {
  document.querySelectorAll('.lookRow').forEach(row => {
    row.innerHTML = OUTFITS.map((o, i) => { const h = c => '#' + c.toString(16).padStart(6, '0');
      return `<button class="look${i === player.outfit ? ' on' : ''}" data-i="${i}"><span class="sw" style="background:linear-gradient(135deg,${h(o.coat)} 0 52%,${h(o.scarf)} 52% 72%,${h(o.hatC)} 72%)"></span><span>${o.name}</span></button>`; }).join('');
    row.querySelectorAll('.look').forEach(b => b.onclick = e => { e.stopPropagation(); setOutfit(+b.dataset.i, G.state === 'play'); AudioSys.tick(); });
  });
}
renderLooks();
{ let saved = 0; try { saved = +(localStorage.getItem('sh_outfit') || 0) % 3; } catch (e) {} setOutfit(saved || 0); }
export const openWardrobe = () => openCard('Wardrobe', 'Choose Your Look', 'Three winter outfits. Swap any time; press O to open this again.', '🧣', 'Done', null, 'lookExtra');
$('lookBtn').onclick = openWardrobe;
$('helpBtn').onclick = () => openCard('How to play', 'Controls', isTouch
  ? 'Left thumb: drag to walk (push all the way to run). Right side: drag to look around. Tap the round button to interact, and the small one to jump. Find all 6 glowing ornaments, then light the town tree on the green.'
  : 'WASD or arrow keys to walk, Shift to run, Space to jump. Drag with the mouse to look around, scroll to zoom. Press E near places and people to interact, and near benches, the gazebo steps or Luke’s stools to sit. M toggles music, O changes your outfit. Luke’s door is open: walk in. Find all 6 glowing ornaments, then light the town tree on the green.', '❄');
export let toastTimer;
export function toast(msg, ms = 2800) { $('toastText').textContent = msg; $('toast').classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('show'), ms); }
export let zoneCur = '';
export function setZone(z) { if (z === zoneCur) return; zoneCur = z; const el = $('zone'); el.classList.add('swap'); setTimeout(() => { $('zoneName').textContent = z; el.classList.remove('swap'); }, 220); }

