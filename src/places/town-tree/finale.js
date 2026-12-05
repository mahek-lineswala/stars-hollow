// THE FINALE: once the whole walkthrough is done, the town tree is the last stop.
// The square goes quiet, the countdown, the tree lights up, fireworks over the green, a carol,
// a slow crane shot over the whole town, and a big "Merry Christmas" to end on.
import { V, PI } from '../../core/utils.js';
import { SFX } from '../../audio/sfx.js';
import { onEnd } from '../../interactions/helpers.js';
import { TREE } from './building.js';
import { G } from '../../core/state.js';
import { lightTree } from '../../game/logic.js';
import { player } from '../../characters/player.js';
import { playCarol } from '../../audio/audio.js';
import { tick } from '../../ui/checklist.js';
import { show } from '../../fx/fireworks.js';

const T = new V(TREE.x, 0, TREE.z);

function endCard() {
  const el = document.createElement('div'); el.id = 'finale';
  el.innerHTML = `<div class="fi-in">
    <div class="fi-k">Christmas Eve · Stars Hollow</div>
    <h1>Merry Christmas</h1>
    <div class="fi-s">from everyone on the green, at Luke’s, at the inn, and on the little bridge</div>
    <div class="fi-st">✦ every stop on the walk, done ✦</div>
    <button class="pill" id="fiBtn">Keep wandering</button></div>`;
  document.body.appendChild(el);
  return new Promise(res => { el.querySelector('#fiBtn').onclick = () => { el.classList.add('out'); setTimeout(() => el.remove(), 900); res(); }; });
}

export async function finale(d) {
  const toT = T.clone().sub(player.pos).setY(0).normalize();
  const snow0 = G.snowIntensity; onEnd(d, () => { G.snowIntensity = Math.max(1, snow0); });
  // walk up close, the whole town around you
  await d.walkTo([T.clone().addScaledVector(toT, -7.5)]); await d.face(T);
  await d.shot(T.clone().addScaledVector(toT, -16).add(new V(0, 2.4, 0)), T.clone().add(new V(0, 5, 0)), 2.6);
  SFX.murmur(3, .8);
  await d.wait(1.2);
  if (!G.treeLit) {
    for (const n of ['Three', 'Two', 'One']) { d.bubble(player.g, n + '…', .8, 2.2); SFX.tick(); await d.wait(1.0); }
    lightTree();
  } else { SFX.chimeUp(); }
  // the carol starts, the camera rises, fireworks go up over the green
  const carol = await playCarol(32); onEnd(d, carol.stop); if (!carol.len) SFX.carol();
  SFX.applause(3, .8); G.snowIntensity = 2.6;
  const a0 = Math.atan2(-toT.x, -toT.z);
  const orbit = d.orbit(T, 15, 6, a0, a0 + PI * 1.1, 11, 6);
  show(T, 14, { h0: 11, h1: 19, rate: .34 });                      // the big show (fx/fireworks.js)
  await orbit;
  // the long pull back over the whole town
  await d.shot(new V(0, 34, 48), T.clone().add(new V(0, 2, 0)), 5.0);
  tick('finale');
  d.hideCaption();
  await endCard();
}
