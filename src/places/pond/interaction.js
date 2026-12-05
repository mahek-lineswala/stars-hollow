import * as THREE from 'three';
import { V, PI } from '../../core/utils.js';
import { SFX } from '../../audio/sfx.js';
import { addInteraction, onEnd } from '../../interactions/helpers.js';
import { POND, BRIDGE_TOP } from './building.js';
import { NPCS } from '../../characters/npcs.js';
import { player } from '../../characters/player.js';
import { camera, renderer } from '../../core/engine.js';
import { lightSpots } from '../../core/state.js';
import { canvasTex } from '../../core/materials.js';
import { GLOWTEX } from '../../core/materials.js';
import { sky } from '../../world/sky.js';
import { tick } from '../../ui/checklist.js';

/* ---------------- stars, shooting stars and wishes (all live in the sky dome, which follows the camera) ---------------- */
const STARS = sky.children.find(c => c.isPoints);
const glowSprite = (color, size, op = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOWTEX, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false })); s.scale.setScalar(size); s.renderOrder = 5; return s; };
// wishes you've made become little gold stars over the pond, and stay there
const WK = 'sh-wishes';
const wishes = (() => { try { return JSON.parse(localStorage.getItem(WK)) || []; } catch { return []; } })();
const wishDir = i => { const a = POND.a + PI + (i * 0.37 % 1 - .5) * 1.2, y = .55 + (i * .23 % 1) * .3; return new V(Math.sin(a) * Math.sqrt(1 - y * y), y, Math.cos(a) * Math.sqrt(1 - y * y)); };
const wishStar = i => { const s = glowSprite(0xffe2a0, 3.2); s.position.copy(wishDir(i)).multiplyScalar(340); sky.add(s); return s; };
wishes.forEach((w, i) => wishStar(i));

/* Night on the bridge is dark: while a bridge scene runs, open up the exposure a little and hang a soft
   moonlight fill over the bridge. The fill is just another entry in the shared light pool (no new
   THREE.Light, so no shader recompiles); both are undone when the scene ends. */
function brighten(d, out) {
  const spot = { pos: BRIDGE_TOP.clone().addScaledVector(out, -1.6).add(new V(0, 2.6, 0)), color: 0xdfe6ff, int: 16 };
  lightSpots.push(spot);
  const e0 = renderer.toneMappingExposure;
  d.every((dt, t) => { renderer.toneMappingExposure = e0 + Math.min(1, t / 1.2) * .32; return false; }, 600).catch(() => {});
  onEnd(d, () => { renderer.toneMappingExposure = e0; const i = lightSpots.indexOf(spot); if (i >= 0) lightSpots.splice(i, 1); });
}
/* A faint Milky Way band, made once and reused (one plane, one small canvas texture). */
let milky = null;
function milkyWay() {
  if (milky) return milky;
  const tex = canvasTex(1024, 256, (x, w, h) => {
    // a soft, uneven haze (lots of faint overlapping blobs), then a fine dust of tiny stars
    for (let i = 0; i < 260; i++) { const cx = Math.random() * w, cy = h / 2 + (Math.random() - .5) * h * .35 * (1 - Math.abs(cx / w - .5)), r = 18 + Math.random() * 46;
      const gr = x.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, `rgba(${170 + Math.random() * 40 | 0},${180 + Math.random() * 30 | 0},255,.05)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(cx - r, cy - r, r * 2, r * 2); }
    for (let i = 0; i < 1400; i++) { const yy = h / 2 + (Math.random() + Math.random() + Math.random() - 1.5) * h * .3; x.fillStyle = `rgba(255,255,255,${.15 + Math.random() * .45})`; const s = Math.random() < .9 ? .7 : 1.3; x.fillRect(Math.random() * w, yy, s, s); }
    x.globalCompositeOperation = 'destination-in'; const fx = x.createLinearGradient(0, 0, w, 0); fx.addColorStop(0, 'rgba(0,0,0,0)'); fx.addColorStop(.25, '#000'); fx.addColorStop(.75, '#000'); fx.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = fx; x.fillRect(0, 0, w, h);
    const fy = x.createLinearGradient(0, 0, 0, h); fy.addColorStop(0, 'rgba(0,0,0,0)'); fy.addColorStop(.5, '#000'); fy.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = fy; x.fillRect(0, 0, w, h);
  });
  milky = new THREE.Mesh(new THREE.PlaneGeometry(560, 120), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false, side: THREE.DoubleSide }));
  milky.renderOrder = 4; sky.add(milky); return milky;
}

async function stargaze(d, out) {
  const axis = new V(out.z, 0, -out.x);
  const extra = [], mw = milkyWay(); onEnd(d, () => { extra.forEach(x => sky.remove(x)); STARS.material.size = 1.6; STARS.material.opacity = .85; player.pose = null; mw.material.opacity = 0; mw.visible = false; });
  // lean back and look up
  let look = 0; player.pose = () => { player.body.rotation.x = -.22 * look; };
  const up = BRIDGE_TOP.clone().addScaledVector(out, 40).add(new V(0, 23, 0));   // mostly sky, a few treetops at the bottom
  await d.shot(BRIDGE_TOP.clone().addScaledVector(out, -1.2).addScaledVector(axis, 2.6).add(new V(0, 1.15, 0)), up, 1.6);
  // the stars come out properly, with a soft band of Milky Way across the middle of the view
  { const f = up.clone().sub(camera.position).normalize(); mw.position.copy(f).multiplyScalar(300); mw.lookAt(0, 0, 0); mw.rotateZ(.45); mw.visible = true; }
  const tw = [];
  for (let i = 0; i < 24; i++) { const dir = up.clone().sub(camera.position).normalize().add(new V((Math.random() - .5) * 1.1, (Math.random() - .5) * .7, (Math.random() - .5) * 1.1)).normalize(); const s = glowSprite(0xdfe8ff, 1.2 + Math.random() * 1.6, 0); s.position.copy(dir).multiplyScalar(330); s.userData.ph = Math.random() * 6; sky.add(s); extra.push(s); tw.push(s); }
  d.every((dt, t) => { look = Math.min(1, t / 1.2); STARS.material.size = 1.6 + Math.min(1, t / 2) * .35; STARS.material.opacity = .85 + Math.min(1, t / 2) * .15;
    tw.forEach(s => { s.material.opacity = Math.min(1, t / 2.5) * (.35 + .35 * Math.sin(t * 3 + s.userData.ph)); }); mw.material.opacity = Math.min(1, t / 3) * .45; return false; }, 120).catch(() => {});
  SFX.windChime();
  await d.say('', 'You tip your head back. Away from the streetlamps there are thousands of them, more stars than you knew the sky could hold.');
  // a shooting star streaks across
  await d.wait(.6);
  const F = up.clone().sub(camera.position).normalize(), R = new V().crossVectors(F, new V(0, 1, 0)).normalize(), U = new V().crossVectors(R, F).normalize();
  const A = F.clone().addScaledVector(R, -.55).addScaledVector(U, .32).normalize(), B = F.clone().addScaledVector(R, .5).addScaledVector(U, -.18).normalize();
  const head = glowSprite(0xffffff, 7), trail = []; sky.add(head); extra.push(head);
  for (let i = 0; i < 18; i++) { const t = glowSprite(0xcfe0ff, 5 - i * .22, 0); sky.add(t); extra.push(t); trail.push(t); }
  SFX.whoosh(1.2); SFX.sparkle();
  await d.every((dt, t) => { const k = Math.min(1, t / 1.15), e = k * k * (3 - 2 * k);
    head.position.copy(A).lerp(B, e).normalize().multiplyScalar(320); head.material.opacity = Math.sin(k * PI) * 1.2;
    trail.forEach((s, i) => { const kk = Math.max(0, e - (i + 1) * .018); s.position.copy(A).lerp(B, kk).normalize().multiplyScalar(320); s.material.opacity = Math.sin(k * PI) * (1 - i / 18) * .8; });
    return t > 1.3; }, 1.5);
  head.visible = false; trail.forEach(s => s.visible = false);
  SFX.chimeUp();
  const c = await d.choose(['A white Christmas, every year', 'Everyone I love, together, tonight', 'Infinite coffee. Forever.'], { who: 'A shooting star!', prompt: 'Quick, make a wish!', text: true, placeholder: 'Or whisper your own wish…' });
  const wish = typeof c === 'object' ? c.text : ['A white Christmas, every year', 'Everyone I love, together, tonight', 'Infinite coffee. Forever.'][c];
  d.hideCaption();
  // the wish floats up out of your hands and becomes a new star
  wishes.push({ wish, at: Date.now() }); try { localStorage.setItem(WK, JSON.stringify(wishes)); } catch { }
  const star = wishStar(wishes.length - 1), to = star.position.clone(), from = camera.position.clone().sub(sky.position).add(F.clone().multiplyScalar(6)).add(new V(0, -1.2, 0));
  const orb = glowSprite(0xffe2a0, 1.2); sky.add(orb); extra.push(orb); star.visible = false;
  SFX.chimeUp();
  await d.every((dt, t) => { const k = Math.min(1, t / 2.6), e = 1 - Math.pow(1 - k, 3); orb.position.copy(from).lerp(to, e); orb.scale.setScalar(1.2 + e * 2); orb.material.opacity = .9 - e * .2; return t > 2.6; }, 2.8);
  orb.visible = false; star.visible = true; SFX.sparkle();
  tick('wish');
  await d.say('Christmas Eve', `You wish for ${wish.replace(/[.!]+$/, '').replace(/^./, m => m.toLowerCase())}. Somewhere above the pond, a brand new star blinks on, and it will still be there next time you look.`);
}

addInteraction({ id: 'bridge', title: 'The Little Bridge', pos: BRIDGE_TOP.clone(), r: 3.2, prompt: 'Stop on the bridge',
  run: async d => {
    await d.walkTo([BRIDGE_TOP.clone()]);
    const out = POND.g.localToWorld(new V(0, 0, 6)).sub(BRIDGE_TOP).setY(0).normalize();
    await d.face(BRIDGE_TOP.clone().add(out));
    brighten(d, out);
    const side = new V(out.z, 0, -out.x);
    await d.shot(BRIDGE_TOP.clone().addScaledVector(out, -2.4).addScaledVector(side, 2.6).add(new V(0, 2.4, 0)), BRIDGE_TOP.clone().addScaledVector(out, 9).add(new V(0, 1.4, 0)), 1.0);
    SFX.windChime();
    const sk = NPCS.find(n => n.kind === 'skate'); if (sk) d.bubble(sk.g, 'Evening! Ice is perfect!', 2.6, 2.2);
    await d.wait(.4);                                    // a beat on the view, then straight up to the stars
    await stargaze(d, out);
  } });
