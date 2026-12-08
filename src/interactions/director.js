// The Director runs scripted, in-world interactions: camera shots, orbits, first-person
// view, auto-walking, subtitles, speech bubbles and timed animations.
// Usage (from any place's interaction.js):
//   run: async (d) => { await d.walkTo([new V(0,0,5)]); await d.shot(camPos, lookAt, 1.5); await d.say('Name', 'Hello!'); }
import * as THREE from 'three';
import { camera } from '../core/engine.js';
import { $, V, clamp } from '../core/utils.js';
import { player } from '../characters/player.js';
import { AudioSys } from '../audio/audio.js';
import { SFX } from '../audio/sfx.js';
import { G } from '../core/state.js';

const ABORT = Symbol('abort');
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const TALK = 1.6;                    // how much longer speech lingers (bubbles, captions and the beat after them)
const tmp = new V();

// Characters whose lines still show as captions (everything else is treated as narration and skipped).
const VOICES = new Set(['Mr. Ashworth', 'Madam Chair Opal Whitby', 'Chef Wanda', 'The Night Cook', 'The Bookseller', 'From behind the register', 'The Guest Book']);
export const D = {
  active: false, aborted: false, mode: null, auto: null, tweens: [], bubbles: [],
  lookNow: new V(0, 3, 0), // where the camera is currently looking (kept in sync by the loop)
  cam: { from: new V(), to: new V(), lookFrom: new V(), lookTo: new V(), t: 0, dur: 1 },
  orb: null, povIdle: 0, onEnd: null,

  /** Run an interaction script. Ignored if one is already running. */
  async run(fn) {
    if (this.active) return;
    this.active = true; this.aborted = false; this.mode = null; player.g.visible = true;   // the indoor camera may have hidden you
    document.body.classList.add('scene');
    try { await fn(this); }
    catch (e) { if (e !== ABORT) console.error(e); }
    finally { this.end(); }
  },
  end() {
    this.active = false; this.mode = null; this.auto = null; this.tweens.length = 0;
    this.hideCaption(); $('choices').classList.remove('show'); this._pick = null; for (const b of this.bubbles) b.el.remove(); this.bubbles.length = 0;
    document.body.classList.remove('scene'); player.g.visible = true; this.justEnded = 1.2;
    { const f = $('fade'); f.style.transition = 'opacity .5s ease'; f.style.opacity = 0; }
    const cb = this.onEnd; this.onEnd = null; cb && cb();
  },
  /** Esc: abort the current scene. */
  skip() { if (this.active) { this.aborted = true; this._adv && this._adv(); } },
  /** E: finish typing the caption, or advance to the next beat. */
  advance() { if (this._typing) this._typing.finish(); else if (this._adv) this._adv(); },
  check() { if (this.aborted) throw ABORT; },

  wait(s) {
    if (performance.now() - (this.lastBubble || -1e9) < 900) s *= TALK;      // a beat after a speech bubble: give people time to read
    return new Promise((res, rej) => { const t0 = performance.now(); const tick = () => { if (this.aborted) return rej(ABORT); if (performance.now() - t0 >= s * 1000) return res(); requestAnimationFrame(tick); }; tick(); });
  },
  /** Wait until E is pressed (or `max` seconds pass). */
  waitKey(max = 999) {
    return new Promise((res, rej) => { const t0 = performance.now(); let done = false; this._adv = () => { done = true; }; const tick = () => { if (this.aborted) { this._adv = null; return rej(ABORT); } if (done || performance.now() - t0 > max * 1000) { this._adv = null; return res(); } requestAnimationFrame(tick); }; tick(); });
  },
  /** Animate fn(t) for t in 0..1 over dur seconds. */
  tween(dur, fn) {
    return new Promise((res, rej) => this.tweens.push({ t: 0, dur, fn, res, rej }));
  },
  /** Run fn(dt, elapsed) every frame until it returns true or `max` seconds pass. */
  every(fn, max = 30) {
    return new Promise((res, rej) => { let el = 0; this.tweens.push({ t: 0, dur: max, res, rej, each: dt => { el += dt; return fn(dt, el); } }); });
  },

  /* ---------------- camera ---------------- */
  shot(pos, look, dur = 1.4) {
    this.mode = 'shot'; const c = this.cam;
    c.from.copy(camera.position); c.lookFrom.copy(this.lookNow); c.to.copy(pos); c.lookTo.copy(look); c.t = 0; c.dur = Math.max(.01, dur);
    SFX.whoosh(.4);
    return this.wait(dur);
  },
  orbit(center, radius, height, a0, a1, dur, lookY = 3) {
    this.mode = 'orbit'; this.orb = { center: center.clone(), radius, height, a0, a1, t: 0, dur, lookY, from: camera.position.clone(), lookFrom: this.lookNow.clone() };
    return this.wait(dur);
  },
  /** Camera follows an object at a fixed world offset. */
  follow(obj, offset, lookOff = new V(0, 1.2, 0)) { this.mode = 'follow'; this.fol = { obj, offset, lookOff }; },
  /** First-person view from the player's eyes; drag to look. */
  pov() { this.mode = 'pov'; this.povIdle = 0; player.g.visible = false; },

  /** Called by the game loop every frame. Returns true when the director owns the camera. */
  update(dt, cam) {
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const tw = this.tweens[i];
      if (this.aborted) { this.tweens.splice(i, 1); tw.rej(ABORT); continue; }
      tw.t += dt;
      if (tw.each) { if (tw.each(dt) || tw.t >= tw.dur) { this.tweens.splice(i, 1); tw.res(); } continue; }
      const k = clamp(tw.t / tw.dur, 0, 1); tw.fn && tw.fn(k);
      if (k >= 1) { this.tweens.splice(i, 1); tw.res(); }
    }
    for (const b of this.bubbles) {
      b.obj.getWorldPosition(tmp).add(b.off);
      tmp.project(camera);
      const vis = tmp.z < 1 && Math.abs(tmp.x) < 1.2 && Math.abs(tmp.y) < 1.2;
      b.el.style.opacity = vis ? 1 : 0;
      b.el.style.transform = `translate(-50%,-100%) translate(${(tmp.x * .5 + .5) * innerWidth}px,${(-tmp.y * .5 + .5) * innerHeight}px)`;
    }
    if (!this.mode) return false;
    if (this.mode === 'shot') {
      const c = this.cam; c.t += dt; const e = ease(clamp(c.t / c.dur, 0, 1));
      camera.position.lerpVectors(c.from, c.to, e); this.lookNow.lerpVectors(c.lookFrom, c.lookTo, e); camera.lookAt(this.lookNow);
    } else if (this.mode === 'orbit') {
      const o = this.orb; o.t += dt; const k = clamp(o.t / o.dur, 0, 1), a = o.a0 + (o.a1 - o.a0) * k;
      tmp.set(o.center.x + Math.sin(a) * o.radius, o.height, o.center.z + Math.cos(a) * o.radius);
      const blend = clamp(o.t / 1.2, 0, 1), eb = ease(blend);
      camera.position.lerpVectors(o.from, tmp, eb);
      this.lookNow.lerpVectors(o.lookFrom, new V(o.center.x, o.lookY, o.center.z), eb); camera.lookAt(this.lookNow);
    } else if (this.mode === 'follow') {
      const f = this.fol; f.obj.getWorldPosition(tmp);
      camera.position.lerp(tmp.clone().add(f.offset), 1 - Math.exp(-4 * dt));
      this.lookNow.lerp(tmp.add(f.lookOff), 1 - Math.exp(-6 * dt)); camera.lookAt(this.lookNow);
    } else if (this.mode === 'pov') {
      if (G.clock - cam.lastDrag > 2.5) cam.yaw += dt * .12;
      const eye = player.pos.clone().add(new V(0, 1.72, 0));
      camera.position.lerp(eye, 1 - Math.exp(-8 * dt));
      const elev = clamp(.35 - cam.pitch, -1.0, .8);
      const dir = new V(-Math.sin(cam.yaw) * Math.cos(elev), Math.sin(elev), -Math.cos(cam.yaw) * Math.cos(elev));
      this.lookNow.copy(camera.position).add(dir); camera.lookAt(this.lookNow);
    }
    return true;
  },

  /* ---------------- player motion ---------------- */
  /** Walk the player through waypoints (collisions still apply). */
  walkTo(points, speed = 3.2) {
    const pts = points.map(p => p.clone());
    return new Promise((res, rej) => { this.auto = { pts, speed, res, rej, t: 0 }; });
  },
  /** Called by the loop: returns the desired horizontal velocity while auto-walking. */
  autoStep(dt) {
    const a = this.auto; if (!a) return null;
    if (this.aborted) { this.auto = null; a.rej(ABORT); return null; }
    a.t += dt;
    const tgt = a.pts[0]; const dx = tgt.x - player.pos.x, dz = tgt.z - player.pos.z, d = Math.hypot(dx, dz);
    if (d < .25 || a.t > 7) { if (a.t > 7) { player.pos.x = tgt.x; player.pos.z = tgt.z; } a.pts.shift(); a.t = 0; if (!a.pts.length) { this.auto = null; a.res(); return { x: 0, z: 0 }; } return this.autoStep(0); }
    const sp = Math.min(a.speed, d * 4);
    return { x: dx / d * sp, z: dz / d * sp };
  },
  /** Turn the player to face a world point. */
  face(p, dur = .4) {
    const from = player.g.rotation.y; let to = Math.atan2(p.x - player.pos.x, p.z - player.pos.z); let da = Math.atan2(Math.sin(to - from), Math.cos(to - from));
    return this.tween(dur, k => { player.g.rotation.y = from + da * ease(k); });
  },

  /* ---------------- words ---------------- */
  say(speaker, text, hold) {
    // Only people speak in captions. Narration (no speaker, or a place name like "The Fireplace")
    // is skipped, with a short beat so the shot still lingers. Set D.narration = true to bring it back.
    if (!this.narration && !VOICES.has(speaker)) { this.hideCaption(); return this.wait(Math.min(1.6, .6 + (hold ?? 0) * .3)); }
    const el = $('caption'); $('capWho').textContent = speaker || ''; $('capWho').style.display = speaker ? '' : 'none';
    const out = $('capText'); out.textContent = ''; el.classList.add('show');
    hold = (hold ?? 1.4 + text.length * .028) * TALK;
    return new Promise((res, rej) => {
      let i = 0, done = false, acc = 0; const me = this;
      const t0 = performance.now(); let doneAt = 0;
      const finish = () => { i = text.length; out.textContent = text; me._typing = null; doneAt = performance.now(); };
      this._typing = { finish };
      let after = 0; let adv = false; this._adv = () => { adv = true; };
      const tick = (now) => {
        if (me.aborted) { me._typing = null; me._adv = null; return rej(ABORT); }
        const el = (now - t0) / 1000;
        if (i < text.length) { const ni = Math.min(text.length, Math.floor(el * 42)); if (ni > i) { if (Math.floor(ni / 6) > Math.floor(i / 6)) SFX.blip(); i = ni; out.textContent = text.slice(0, i); } if (i >= text.length) { me._typing = null; doneAt = now; } }
        else { if (!doneAt) doneAt = now; if (adv || (now - doneAt) / 1000 > hold) { me._adv = null; return res(); } }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  },
  /** Ask a question with clickable choices (or keys 1-9). With `text: true` the player can also type
   *  an answer. Resolves with the chosen index, or { text } when they typed something. */
  choose(options, { prompt = '', who = '', text = false, placeholder = 'Or type anything…' } = {}) {
    if (document.pointerLockElement) document.exitPointerLock?.();          // choices are clicked
    const box = $('choices'); box.innerHTML = '';
    $('capWho').textContent = who; $('capWho').style.display = who ? '' : 'none';
    $('capText').textContent = prompt; $('caption').classList.add('show'); this._typing = null;
    return new Promise((res, rej) => {
      const done = v => { box.classList.remove('show'); box.innerHTML = ''; this._pick = null; SFX.tick(); res(v); };
      options.forEach((o, i) => { const b = document.createElement('button'); b.className = 'choice'; const k = document.createElement('kbd'); k.textContent = i + 1; b.append(k, document.createTextNode(' ' + o)); b.onclick = e => { e.stopPropagation(); done(i); }; box.appendChild(b); });
      if (text) {
        const f = document.createElement('form'); f.className = 'chooseText';
        const inp = document.createElement('input'); inp.type = 'text'; inp.placeholder = placeholder; inp.maxLength = 80; inp.autocomplete = 'off';
        const go = document.createElement('button'); go.type = 'submit'; go.textContent = 'Ask';
        f.append(inp, go); f.onsubmit = e => { e.preventDefault(); const v = inp.value.trim(); if (v) done({ text: v }); };
        inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') this.skip(); if (/^[1-9]$/.test(e.key) && !inp.value) { e.preventDefault(); this._pick && this._pick(+e.key - 1); } });
        box.appendChild(f); setTimeout(() => inp.focus(), 60);
      }
      box.classList.add('show'); this._pick = i => { if (i < options.length) done(i); };
      const tick = () => { if (this.aborted) { box.classList.remove('show'); this._pick = null; return rej(ABORT); } if (this._pick) requestAnimationFrame(tick); }; tick();
    });
  },
  pick(i) { this._pick && this._pick(i); },
  hideCaption() { $('caption').classList.remove('show'); this._typing = null; },
  /** Speech bubble above a 3D object for `dur` seconds (doesn't block). */
  bubble(obj, text, dur = 3, yOff = 2.5) {
    dur = Math.max(dur * TALK, 1.8 + text.split(/\s+/).length * .32); this.lastBubble = performance.now();
    const el = document.createElement('div'); el.className = 'bubble'; el.textContent = text; document.body.appendChild(el);
    const b = { el, obj, off: new V(0, yOff, 0) }; this.bubbles.push(b); SFX.pop();
    setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); const i = this.bubbles.indexOf(b); if (i >= 0) this.bubbles.splice(i, 1); }, 300); }, dur * 1000);
    return this.wait(Math.min(dur, .6)).catch(() => {});
  },
  sound(name, ...a) { SFX[name] && SFX[name](...a); },
  /** Put the camera exactly here this frame (for cameras a script drives itself, e.g. the sleigh ride). */
  place(pos, look) { this.mode = 'shot'; const c = this.cam; c.from.copy(pos); c.to.copy(pos); c.lookFrom.copy(look); c.lookTo.copy(look); c.t = c.dur = 1; },
  /** Fade the screen to black (to = 1) or back (to = 0). Used to hide teleports. */
  fade(to = 1, dur = .6) { const el = $('fade'); el.style.transition = `opacity ${dur}s ease`; el.style.opacity = to; return this.wait(dur); },
};
