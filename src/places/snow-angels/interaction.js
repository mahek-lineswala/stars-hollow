// Snow-angel race: you and Pippa lie down and flap arms and legs as fast as you can for 8 seconds
// (mash ← → / A D / tap). Watch from straight above, or press V for your own eyes looking up into
// the falling snow. Afterwards you just lie there and watch the snow until you press E.
import { V, PI } from '../../core/utils.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, onEnd } from '../../interactions/helpers.js';
import { player } from '../../characters/player.js';
import { burst, floatIcons, smoke } from '../../fx/effects.js';
import { ANGEL, PIPPA, leaveAngel } from './building.js';
import { NIGHT } from './sky.js';

const CSS = `#angelHud{position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:30;min-width:360px;padding:14px 20px 12px;border-radius:18px;background:rgba(12,16,40,.82);
  border:1.5px solid rgba(233,185,73,.5);color:#fff6e0;font:700 14px Nunito,sans-serif;text-align:center;opacity:0;transition:opacity .3s;pointer-events:none}
#angelHud.show{opacity:1;pointer-events:auto}
#angelHud h3{margin:0 0 8px;font:italic 600 22px Fraunces,Georgia,serif;color:#ffd36b}
#angelHud .row{display:flex;align-items:center;gap:10px;margin:6px 0}#angelHud .row b{width:58px;text-align:right}
#angelHud .bar{flex:1;height:12px;border-radius:8px;background:rgba(255,255,255,.12);overflow:hidden}#angelHud .bar i{display:block;height:100%;width:0;border-radius:8px;transition:width .1s}
#angelHud .you i{background:linear-gradient(90deg,#7ad8ff,#ffffff)}#angelHud .riv i{background:linear-gradient(90deg,#b6ff8a,#ffe27a)}
#angelHud .big{font:900 46px Nunito,sans-serif;color:#fff;margin:4px 0;text-shadow:0 3px 0 rgba(0,0,0,.3)}
#angelHud .hint{font-size:12px;opacity:.85;margin-top:6px}#angelHud button{margin-top:8px;font:800 12px Nunito,sans-serif;padding:6px 14px;border-radius:99px;border:0;background:#e9b949;color:#1a1d36;cursor:pointer}`;
let hud = null;
function ui() {
  if (hud) return hud;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  hud = document.createElement('div'); hud.id = 'angelHud';
  hud.innerHTML = `<h3>Snow Angel Showdown</h3><div class="big"></div><div class="row you"><b>You</b><div class="bar"><i></i></div></div><div class="row riv"><b>Pippa</b><div class="bar"><i></i></div></div><div class="hint"></div><button>👁 Switch view (V)</button>`;
  document.body.appendChild(hud); return hud;
}

// lying down / getting up, for any character rig (player or NPC)
const lie = (r, k, base, yaw) => { r.g.rotation.order = 'YXZ'; r.g.rotation.set(-PI / 2 * k, yaw, 0); r.g.position.y = base.y + .32 * k; };
const flap = (r, ph, amp) => { const s = (Math.sin(ph) + 1) / 2;       // 0..1 sweep
  r.arms[0].rotation.set(0, 0, -.18 - (2.4 * s) * amp); r.arms[1].rotation.set(0, 0, .18 + (2.4 * s) * amp);
  r.legs[0].rotation.set(0, 0, -.65 * s * amp); r.legs[1].rotation.set(0, 0, .65 * s * amp); };
const rest = r => { r.g.rotation.order = 'XYZ'; r.g.rotation.x = 0; r.g.rotation.z = 0; r.arms.forEach((a, i) => a.rotation.set(0, 0, i ? .18 : -.18)); r.legs.forEach(l => l.rotation.set(0, 0, 0)); r.body.rotation.set(0, 0, 0); };

addInteraction({ id: 'angels', title: 'The Snowy Field', pos: PIPPA.home.clone(), r: 2.6, prompt: 'Challenge Pippa to a snow-angel race',
  run: async d => {
    const h = ui(), big = h.querySelector('.big'), hint = h.querySelector('.hint'), barY = h.querySelector('.you i'), barR = h.querySelector('.riv i');
    const P1 = ANGEL.clone().add(new V(-1.25, 0, 0)), P2 = ANGEL.clone().add(new V(1.25, 0, 0)), yaw = 0;   // feet south, heads north
    let view = 'top', keyE = false; const presses = [];
    const head = (P) => P.clone().add(new V(0, .45, -1.55));
    const eye = () => P1.clone().add(new V(0, .75, -2.0));                   // just above her face, clear of the hat
    const setView = () => { if (view === 'top') d.place(ANGEL.clone().add(new V(0, 6.5, .9)), ANGEL.clone().add(new V(0, 0, -.6)));
      else { const e = eye(); d.place(e, e.clone().add(new V(.4, 7.5, -6))); } };
    const onKey = e => { const k = e.key.toLowerCase();
      if (['arrowleft', 'arrowright', 'a', 'd', ' '].includes(k)) { if (!e.repeat) presses.push(performance.now()); e.preventDefault(); e.stopPropagation(); }
      else if (k === 'v') { view = view === 'top' ? 'pov' : 'top'; setView(); e.stopPropagation(); }
      else if (k === 'e' || k === 'enter') { keyE = true; e.stopPropagation(); e.preventDefault(); } };
    const onTap = e => { if (e.target.closest('#angelHud button')) { view = view === 'top' ? 'pov' : 'top'; setView(); return; } presses.push(performance.now()); };
    const cleanup = () => { NIGHT.hide(); h.style.opacity = ''; removeEventListener('keydown', onKey, true); removeEventListener('pointerdown', onTap, true); h.classList.remove('show');
      player.pose = null; rest(player); rest(PIPPA); PIPPA.g.position.copy(PIPPA.home); PIPPA.g.rotation.y = -PI / 2.4; };
    onEnd(d, cleanup);
    // 1. the challenge
    await d.walkTo([P1.clone().add(new V(0, 0, .6))]); await d.face(PIPPA.g.position);
    await d.shot(ANGEL.clone().add(new V(3.4, 2.2, 4.2)), ANGEL.clone().add(new V(0, 1.1, 0)), 1.0);
    d.bubble(PIPPA.g, 'Snow angel race. Fastest arms and legs wins.', 2.6, 2.6); await d.wait(2.4);
    // walk Pippa over, both turn to face south, then fall back into the snow
    await d.tween(.8, k => { PIPPA.g.position.lerpVectors(PIPPA.home, P2, k); });
    player.pos.copy(P1); player.g.position.copy(P1); PIPPA.g.position.copy(P2);
    let kL = 0, ph = 0, phR = 0, amp = 0, ampR = 0;
    player.pose = () => { player.g.position.copy(P1); lie(player, kL, P1, yaw); flap(player, ph, amp); };
    d.bubble(PIPPA.g, 'Three… two…', 1.2, 2.6); await d.wait(.9);
    await d.tween(.55, k => { kL = k * k; lie(PIPPA, kL, P2, yaw); });
    SFX.thud(1); burst(ANGEL.clone().add(new V(0, .3, -.8)), 0xffffff, 30, 1.6, 2, .08); smoke(ANGEL.clone().add(new V(0, .2, -.8)), 6, 0xffffff, { rise: .3, op: .3 });
    // 2. the race
    addEventListener('keydown', onKey, true); addEventListener('pointerdown', onTap, true);
    h.classList.add('show'); setView();
    hint.textContent = 'Mash ← → (or A D, or tap) to flap!   ·   V to switch view';
    for (const n of ['3', '2', '1']) { big.textContent = n; SFX.boop(0); await d.wait(.6); }
    big.textContent = 'GO!'; SFX.boop(3); presses.length = 0;
    let you = 0, riv = 0, rate = 0, rRate = 0; const DUR = 8;
    await d.every((dt, t) => {
      // your speed: presses per second (smoothed); Pippa: a strong start, fades a bit, rallies at the end
      // your speed = key presses in the last 0.6 s, per second; Pippa is fast but beatable (~6.5/s)
      const now = performance.now(); while (presses.length && now - presses[0] > 600) presses.shift();
      rate += (Math.min(14, presses.length / .6) - rate) * Math.min(1, dt * 8);
      rRate = 6.2 + Math.sin(t * 1.3) * 1.2 + (t > 6 ? 1.2 : 0) + (Math.random() - .5) * .6;
      amp += ((rate > .5 ? 1 : 0) - amp) * Math.min(1, dt * 8); ampR = 1;
      ph += dt * rate * 2.2; phR += dt * rRate * 2.2;
      flap(PIPPA, phR, ampR); lie(PIPPA, 1, P2, yaw);
      you += rate * dt; riv += rRate * dt;
      barY.style.width = Math.min(100, you / 70 * 100) + '%'; barR.style.width = Math.min(100, riv / 70 * 100) + '%';
      big.textContent = Math.max(0, DUR - t).toFixed(1);
      if (Math.random() < dt * rate * .6) burst(head(P1).add(new V(0, -.3, .9)), 0xffffff, 3, .8, 2, .05);
      if (Math.random() < dt * rRate * .6) burst(head(P2).add(new V(0, -.3, .9)), 0xffffff, 3, .8, 2, .05);
      return t > DUR; }, DUR + 1);
    amp = 0; flap(PIPPA, 0, 0);
    // 3. result
    const won = you >= riv;
    big.textContent = won ? '🏆 YOU WIN' : 'PIPPA WINS'; SFX.chimeUp();
    burst((won ? P1 : P2).clone().add(new V(0, 1, -.8)), 0xffd36b, 40, 2.6, 2.5, .09);
    floatIcons((won ? P1 : P2).clone().add(new V(0, 1.4, -.8)), won ? '🏆' : '❄', '#ffd36b', 6, { spread: 1.2 });
    leaveAngel(P1.clone().add(new V(0, 0, -.75)), yaw, you / 60); leaveAngel(P2.clone().add(new V(0, 0, -.75)), yaw, riv / 60);
    d.bubble(PIPPA.g, won ? 'Rematch next Christmas.' : 'Champion. Again.', 2.4, 1.2); await d.wait(2.2);
    // 4. just lie there and watch the snow
    view = 'pov'; setView(); h.querySelector('h3').textContent = 'Watch the snow fall'; big.textContent = '❄';
    h.querySelector('h3').textContent = 'Watch the snow and the stars';
    hint.textContent = 'Lie back as long as you like   ·   V to switch view   ·   E to get up';
    barY.parentElement.parentElement.style.display = barR.parentElement.parentElement.style.display = 'none';
    keyE = false; h.style.transition = 'opacity 1.5s'; h.style.opacity = '';
    await d.every((dt, t) => { NIGHT.tick(dt, 1); if (t > 4) h.style.opacity = view === 'pov' ? '.25' : ''; return keyE; }, 600);   // fade the panel so the sky has the screen
    h.style.opacity = '';
    // 5. up again
    h.classList.remove('show'); barY.parentElement.parentElement.style.display = barR.parentElement.parentElement.style.display = ''; h.querySelector('h3').textContent = 'Snow Angel Showdown';
    d.place(ANGEL.clone().add(new V(3.4, 2.2, 4.2)), ANGEL.clone().add(new V(0, .8, 0)));
    await d.tween(.6, k => { kL = 1 - k; lie(PIPPA, kL, P2, yaw); NIGHT.tick(1 / 60, 0); });
    cleanup(); player.pos.copy(P1).add(new V(0, 0, .3));
    await d.tween(.8, k => { PIPPA.g.position.lerpVectors(P2, PIPPA.home, k); });
  } });
