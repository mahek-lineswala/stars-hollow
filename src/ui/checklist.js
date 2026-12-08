// THE CHRISTMAS EVE WALKTHROUGH: an ordered route through the whole town, start to finish.
//  · a "next stop" pill at the top shows the current step, an arrow pointing to it and how far it is
//  · a glowing star + light beam floats over the place you're headed (visible through buildings)
//  · the list icon (or L) opens the full route; steps tick themselves off as you do them
//  · the last step is the town tree, which plays the finale once everything else is done
// Steps can be done in any order; the "next" one is always the first that isn't done yet.
// Progress is saved in the browser. To change the route, edit STEPS below.
import * as THREE from 'three';
import { $, V, PI } from '../core/utils.js';
import { toast } from './ui.js';
import { scene, camera } from '../core/engine.js';
import { GLOWTEX } from '../core/materials.js';
import { G, interactables } from '../core/state.js';

// `at`: the interaction to point at. 'SLEIGH' = wherever the sleigh is parked. A function can choose.
let lastP = null;
const sleighOr = id => () => (lastP && lastP.z < -80) ? 'SLEIGH' : id;   // out at the inn? point at the sleigh first
const STEPS = [
  { ch: 'Arriving', key: 'sign', text: 'Say hello to the welcome sign', at: 'sign', ids: ['sign'] },
  { ch: 'Arriving', key: 'sleigh', text: 'Hop on the sleigh into town', at: 'SLEIGH', ids: ['sleigh-*'] },
  { ch: 'Around the square', key: 'lukes', text: 'Step inside Luke’s', at: 'lukes', ids: ['lukes'] },
  { ch: 'Around the square', key: 'coffee', text: 'Order at the counter (Santa Burger!)', at: 'coffee', ids: ['coffee'] },
  { ch: 'Around the square', key: 'dog', text: 'Pet the dog in the sweater', at: 'dog', ids: ['npc:The Dog'] },
  { ch: 'Around the square', key: 'church', text: 'Ring the church bell', at: 'church', ids: ['church'] },
  { ch: 'Around the square', key: 'bookseller', text: 'Ask the bookseller for a book', at: 'bookseller', ids: ['bookseller'] },
  { ch: 'Around the square', key: 'cat', text: 'Say hello to the bookshop cat', at: 'cat', ids: ['cat'] },
  { ch: 'Around the square', key: 'busker', text: 'Give the busker some change', at: 'npc:The Busker', ids: ['npc:The Busker'] },
  { ch: 'Around the square', key: 'dooses', text: 'Pick up an apple at Doose’s Market', at: 'dooses', ids: ['dooses'] },
  { ch: 'Around the square', key: 'meeting', text: 'Vote at the town meeting', at: 'patty', ids: [] },
  { ch: 'By the pond', key: 'wish', text: 'Wish on a shooting star from the bridge', at: 'bridge', ids: [] },
  { ch: 'By the pond', key: 'gilmore', text: 'Movie night at the Gilmore house', at: 'movienight', ids: ['movienight'] },
  { ch: 'By the pond', key: 'huss', text: 'Huss huss huss on the open court', at: 'huss', ids: ['huss'] },
  { ch: 'Out to the inn', key: 'inn', text: 'Take the sleigh to the Dragonfly Inn', at: 'SLEIGH', ids: [] },
  { ch: 'Out to the inn', key: 'chef', text: 'Help Chef Wanda in the kitchen', at: 'innchef', ids: ['innchef'] },
  { ch: 'Out to the inn', key: 'marsh', text: 'Toast a marshmallow by the fire', at: 'innfire', ids: ['innfire'] },
  { ch: 'The big finish', key: 'gazebo', text: 'Sleigh back to the gazebo', at: sleighOr('gazebo'), ids: ['gazebo'] },
  { ch: 'The big finish', key: 'carolers', text: 'Listen to the carolers', at: 'npc:The Carolers', ids: ['npc:The Carolers'] },
  { ch: 'The big finish', key: 'finale', text: 'Light the town tree', at: 'tree', ids: [], final: true },
];
const TOTAL = STEPS.length;
// OPTIONAL EXTRAS: everything else there is to find. They don't count toward the main route or the finale,
// they're just listed under the route so you know there's more to do. Ticked the same way (by id).
const EXTRAS = [
  { ch: 'Around town', key: 'x-snowman', text: 'Say hi to the very official snowman', ids: ['snowman'] },
  { ch: 'Around town', key: 'x-twerk', text: 'Hype up the other snowman', ids: ['twerk'] },
  { ch: 'Around town', key: 'x-lukessign', text: 'Look up at Luke’s sign', ids: ['lukes-sign'] },
  { ch: 'Around town', key: 'x-stockings', text: 'Find the stockings at Luke’s', ids: ['stockings'] },
  { ch: 'Around town', key: 'x-register', text: 'Read the sign by Luke’s register', ids: ['register'] },
  { ch: 'Around town', key: 'x-kims', text: 'Try the rocking chair at Kim’s Antiques', ids: ['kims'] },
  { ch: 'Around town', key: 'x-als', text: 'Flip a pancake at Al’s Pancake World', ids: ['als'] },
  { ch: 'Around town', key: 'x-soda', text: 'Order a peppermint float', ids: ['soda'] },
  { ch: 'Around town', key: 'x-theater', text: 'Catch the silent matinee at Black, White & Read', ids: ['theater'] },
  { ch: 'Around town', key: 'x-tree', text: 'Admire the town tree (fireworks!)', ids: ['tree'] },
  { ch: 'At the Gilmores’', key: 'x-mail', text: 'Check the mailbox', ids: ['mailbox'] },
  { ch: 'At the Gilmores’', key: 'x-angels', text: 'Win the snow-angel race, then watch the snow', ids: ['angels'] },
  { ch: 'At the Gilmores’', key: 'x-porch', text: 'Smell the snow on the porch', ids: ['lorelai'] },
  { ch: 'At the Gilmores’', key: 'x-jeep', text: 'Start up the Jeep', ids: ['jeep'] },
  { ch: 'At the Gilmores’', key: 'x-gcoffee', text: 'Brew a pot of coffee', ids: ['gcoffee'] },
  { ch: 'At the Gilmores’', key: 'x-fridge', text: 'Open the fridge', ids: ['fridge'] },
  { ch: 'At the Gilmores’', key: 'x-htree', text: 'Plug in the tree lights', ids: ['htree'] },
  { ch: 'At the Gilmores’', key: 'x-stairs', text: 'Look up the staircase', ids: ['stairs'] },
  { ch: 'At the Gilmores’', key: 'x-rory', text: 'Browse Rory’s bookshelf', ids: ['rory'] },
  { ch: 'At the Gilmores’', key: 'x-desk', text: 'Sit at Rory’s desk', ids: ['rorydesk'] },
  { ch: 'At the inn', key: 'x-innsign', text: 'Read the inn’s sign', ids: ['innsign'] },
  { ch: 'At the inn', key: 'x-innbell', text: 'Ring the bell and sign the guest book', ids: ['innbell'] },
  { ch: 'At the inn', key: 'x-inntree', text: 'Hang an ornament on the tree', ids: ['inntree'] },
  { ch: 'At the inn', key: 'x-innstove', text: 'Lift the lids on the stove', ids: ['innstove'] },
  { ch: 'At the inn', key: 'x-cookies', text: 'Sneak a cookie off the rack', ids: ['inncookies'] },
  { ch: 'At the inn', key: 'x-innporch', text: 'Look back at the road from the porch', ids: ['innporch'] },
];
const KEY = 'sh-walkthrough';
let done = (() => { try { return new Set(JSON.parse(localStorage.getItem(KEY)) || []); } catch { return new Set(); } })();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...done])); } catch { } };
export const current = () => STEPS.find(s => !done.has(s.key)) || null;
export const readyForFinale = () => STEPS.every(s => s.final || done.has(s.key));

/* ---------------- DOM: list button, the route panel, the "next stop" pill ---------------- */
const btn = document.createElement('button');
btn.id = 'listBtn'; btn.className = 'iconbtn'; btn.title = 'Christmas Eve walkthrough (L)';
btn.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6h11M9 12h11M9 18h11"/><path d="M3.5 6l1.2 1.2L7 4.8M3.5 12l1.2 1.2L7 10.8"/><circle cx="5" cy="18" r="1.3"/></svg><b id="listBadge"></b>';
$('topRight').insertBefore(btn, $('topRight').firstChild);

const panel = document.createElement('aside');
panel.id = 'xlist'; panel.className = 'closed';
panel.innerHTML = `
  <div class="xl-pin"></div>
  <div class="xl-head"><div class="xl-k">A Christmas Eve walk through</div><h3>Stars Hollow</h3>
    <div class="xl-prog"><div class="xl-bar"><i id="xlBar"></i></div><span id="xlCount"></span></div></div>
  <div class="xl-body" id="xlBody"></div>
  <div class="xl-foot"><span id="xlFoot"></span><button id="xlReset" title="Start the walk over">reset</button></div>`;
document.body.appendChild(panel);

const pill = document.createElement('button');
pill.id = 'nextPill'; pill.innerHTML = '<span class="np-arrow" id="npArrow"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 3l7 16-7-4-7 4z" fill="currentColor"/></svg></span><span class="np-txt"><span class="np-k" id="npK"></span><span id="npT"></span></span><span class="np-d" id="npD"></span>';
pill.onclick = () => toggleList(true);
$('hud').appendChild(pill);

function render() {
  const n = STEPS.filter(s => done.has(s.key)).length, cur = current();
  $('xlCount').textContent = `${n} / ${TOTAL}`; $('xlBar').style.width = (n / TOTAL * 100) + '%';
  $('listBadge').textContent = n < TOTAL ? TOTAL - n : '★'; $('listBadge').classList.toggle('all', n === TOTAL);
  const left = EXTRAS.filter(e => !done.has(e.key)).length;
  $('xlFoot').textContent = n === TOTAL ? (left ? `Merry Christmas! ${left} extra${left > 1 ? 's' : ''} still to find.` : 'Merry Christmas. You saw all of it.') : cur?.final ? 'Everything’s done. Off to the tree.' : 'Follow the gold star. The sleigh goes everywhere.';
  let html = '', ch = '';
  STEPS.forEach((s, i) => {
    if (s.ch !== ch) { ch = s.ch; html += `<div class="xl-st">${ch}</div>`; }
    const st = done.has(s.key) ? ' on' : s === cur ? ' cur' : '';
    html += `<div class="xl-it${st}"><span class="xl-box"><i>${i + 1}</i><svg viewBox="0 0 20 20"><path d="M4 10.5l4 4 8-9"/></svg></span><span class="xl-t">${s.text}</span>${s === cur ? '<span class="xl-w">next</span>' : ''}</div>`;
  });
  const nx = EXTRAS.filter(e => done.has(e.key)).length;
  html += `<div class="xl-xh"><span>Optional extras</span><b>${nx} / ${EXTRAS.length}</b></div><div class="xl-xn">More to find around town, if you're not ready for Christmas Eve to end.</div>`;
  ch = '';
  for (const e of EXTRAS) {
    if (e.ch !== ch) { ch = e.ch; html += `<div class="xl-st xl-sx">${ch}</div>`; }
    html += `<div class="xl-it xl-x${done.has(e.key) ? ' on' : ''}"><span class="xl-box"><i>✦</i><svg viewBox="0 0 20 20"><path d="M4 10.5l4 4 8-9"/></svg></span><span class="xl-t">${e.text}</span></div>`;
  }
  $('xlBody').innerHTML = html;
  pill.classList.toggle('gone', !cur);
  if (cur) { $('npK').textContent = `${STEPS.indexOf(cur) + 1}/${TOTAL}`; $('npT').textContent = cur.text; }
}
render();

export function toggleList(force) {
  const open = force ?? panel.classList.contains('closed');
  panel.classList.toggle('closed', !open); btn.classList.toggle('on', open);
  if (open) panel.querySelector('.xl-it.cur')?.scrollIntoView({ block: 'center' });
}
btn.onclick = () => toggleList();
$('xlReset').onclick = () => { if (!done.size) return; done = new Set(); save(); render(); };
addEventListener('keydown', e => { if (e.code === 'KeyL' && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) toggleList(); if (e.code === 'Escape') toggleList(false); });

/** Tick a step off by its key (e.g. 'meeting'). The finale step only ticks via the finale itself. */
export function tick(key) {
  if (done.has(key)) return; const s = STEPS.find(i => i.key === key); if (!s) return;
  done.add(key); save(); render();
  btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop');
  const nx = current();
  toast(nx ? `✓ ${s.text}  ·  next: ${nx.text}` : `✓ ${s.text}`, 3200);
}
/** Called when any interaction starts. */
export function noteInteraction(it) {
  const id = it.npc ? 'npc:' + it.title : it.id;
  for (const e of EXTRAS) if (!done.has(e.key) && e.ids.includes(id)) {
    done.add(e.key); save(); render(); const left = EXTRAS.filter(x => !done.has(x.key)).length;
    toast(`✦ Extra found: ${e.text}${left ? `  ·  ${left} left` : '  ·  all extras found!'}`, 2800); }
  for (const s of STEPS) if (!s.final && s.ids.some(k => k === id || (k.endsWith('*') && id.startsWith(k.slice(0, -1))))) tick(s.key);
}

/* ---------------- the gold star over where you're going ---------------- */
const beacon = new THREE.Group(); beacon.visible = false; scene.add(beacon); beacon.userData.dynamic = true;
const STARM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.9, .7), depthTest: false, transparent: true });
const star = new THREE.Mesh(new THREE.OctahedronGeometry(.32), STARM); star.scale.y = 1.35; star.renderOrder = 20; beacon.add(star);
const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOWTEX, color: 0xffd36b, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false })); halo.scale.setScalar(2.2); halo.renderOrder = 19; beacon.add(halo);
const beam = new THREE.Mesh(new THREE.CylinderGeometry(.05, .18, 26, 8, 1, true).translate(0, 13, 0), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
beacon.add(beam);

function targetOf(s) {
  let at = typeof s.at === 'function' ? s.at() : s.at;
  if (at === 'SLEIGH') return interactables.find(i => i.id?.startsWith('sleigh-') && i.r > 3)?.pos || null;   // the parked sleigh's prompt is the big one
  if (at.startsWith('npc:')) return interactables.find(i => i.npc && i.title === at.slice(4))?.pos || null;
  return interactables.find(i => i.id === at)?.pos || null;
}
let tAcc = 0, lastKey = '';
/** Called every frame from the game loop. */
export function updateWalkthrough(dt, D, player, cam) {
  lastP = player.pos; const s = current(), inScene = D.active || G.state !== 'play';
  const p = s && targetOf(s);
  beacon.visible = !!p && !inScene; pill.classList.toggle('hide', inScene);
  if (!p) { $('npD').textContent = ''; return; }
  tAcc += dt;
  const dist = Math.hypot(p.x - player.pos.x, p.z - player.pos.z);
  beacon.position.set(p.x, 3.0 + Math.sin(tAcc * 2.2) * .18, p.z); star.rotation.y += dt * 1.6;
  const near = dist < 4; beam.visible = !near; halo.material.opacity = near ? .45 : .8;
  // arrow: 0 = straight ahead of the camera
  const fwd = Math.atan2(-Math.sin(cam.yaw), -Math.cos(cam.yaw)), to = Math.atan2(p.x - player.pos.x, p.z - player.pos.z);
  let rel = to - fwd; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
  $('npArrow').style.transform = `rotate(${-rel}rad)`;
  $('npD').textContent = near ? 'here' : dist > 45 && s.at !== 'SLEIGH' ? `${Math.round(dist)} m · take the sleigh` : `${Math.round(dist)} m`;
  if (s.key !== lastKey) { lastKey = s.key; pill.classList.remove('new'); void pill.offsetWidth; pill.classList.add('new'); }
}
