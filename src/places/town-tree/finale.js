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
import { burst } from '../../fx/effects.js';
import { playCarol } from '../../audio/audio.js';
import { tick } from '../../ui/checklist.js';

const T = new V(TREE.x, 0, TREE.z);
const FW = [0xffd36b, 0xff5a6e, 0x7ad8ff, 0xb6ff8a, 0xffffff, 0xff9ad8];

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
  let fwT = 0, fired = 0;
  d.every((dt, t) => { fwT -= dt; if (fwT < 0 && t < 14) { fwT = .5 + Math.random() * .7; fired++;
      const p = T.clone().add(new V((Math.random() - .5) * 26, 16 + Math.random() * 10, (Math.random() - .5) * 26));
      const c = FW[fired % FW.length]; burst(p, c, 70, 5.5, .8, .2); if (fired % 2) burst(p, 0xffffff, 25, 3, .5, .12); SFX.pop(); setTimeout(() => SFX.whoosh(.25), 80); }
    return t > 15; }, 15.5).catch(() => {});
  await orbit;
  // the long pull back over the whole town
  await d.shot(new V(0, 34, 48), T.clone().add(new V(0, 2, 0)), 5.0);
  tick('finale');
  d.hideCaption();
  await endCard();
}
