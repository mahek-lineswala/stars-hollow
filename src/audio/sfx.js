// Sound effects, all synthesized with Web Audio (no audio files needed).
// Each function is safe to call before audio starts (it just does nothing).
import { AudioSys } from './audio.js';

const A = () => AudioSys.ctx;
const rnd = (a, b) => a + Math.random() * (b - a);
function env(g, t, a, peak, d, sustain = .0001) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(sustain, t + a + d); }
function tone(f, t, { type = 'sine', a = .005, d = .6, v = .2, rev = true, glide = 0, detune = 0, dest } = {}) {
  const c = A(); if (!c) return; const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * glide), t + a + d); o.detune.value = detune;
  env(g, t, a, v, d); o.connect(g); g.connect(dest || AudioSys.sfx); if (rev) g.connect(AudioSys.rev); o.start(t); o.stop(t + a + d + .1);
}
function noise(t, { f = 1000, q = 1, type = 'bandpass', a = .005, d = .2, v = .2, dest } = {}) {
  const c = A(); if (!c) return; const s = c.createBufferSource(); s.buffer = AudioSys.noise; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  const g = c.createGain(); env(g, t, a, v, d); s.connect(fl); fl.connect(g); g.connect(dest || AudioSys.sfx); s.start(t, Math.random(), a + d + .05);
}
const now = () => A() ? A().currentTime : 0;
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

export const SFX = {
  blip() { const t = now(); tone(rnd(1400, 1700), t, { type: 'triangle', d: .04, v: .025, rev: false }); },
  /** A firework bursting far off: a soft low thump with a short hiss. */
  boom(v = 1) { const t = now(); noise(t, { f: 140, q: .8, d: .7, v: .22 * v }); tone(70, t, { glide: .5, d: .5, v: .1 * v }); noise(t + .03, { f: 2600, q: 1.5, d: .25, v: .03 * v }); },
  pop() { const t = now(); tone(500, t, { glide: 2.2, d: .09, v: .08, rev: false }); },
  whoosh(v = .5) { const t = now(); const c = A(); if (!c) return; const s = c.createBufferSource(); s.buffer = AudioSys.noise; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = .7; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(1800, t + .35); f.frequency.exponentialRampToValueAtTime(400, t + .7);
    const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.06 * v, t + .3); g.gain.exponentialRampToValueAtTime(.0001, t + .75); s.connect(f); f.connect(g); g.connect(AudioSys.sfx); s.start(t, Math.random(), .8); },
  doorBell() { const t = now(); [0, .09, .2, .33].forEach((dt, i) => { tone(rnd(2600, 3400), t + dt, { d: .5, v: .07 }); tone(rnd(4000, 5200), t + dt + .01, { d: .3, v: .03 }); }); },
  kaching() { const t = now(); noise(t, { f: 3000, q: 2, d: .08, v: .25 }); tone(2093, t + .08, { d: .9, v: .12 }); tone(2637, t + .1, { d: .9, v: .1 }); },
  meow() { const t = now(); const c = A(); if (!c) return; const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(780, t + .18); o.frequency.linearRampToValueAtTime(430, t + .55);
    f.type = 'bandpass'; f.Q.value = 6; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(1600, t + .2); f.frequency.linearRampToValueAtTime(700, t + .55);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.12, t + .06); g.gain.exponentialRampToValueAtTime(.0001, t + .6); o.connect(f); f.connect(g); g.connect(AudioSys.sfx); g.connect(AudioSys.rev); o.start(t); o.stop(t + .65); },
  purr(dur = 1.5) { const t = now(); for (let i = 0; i < dur * 22; i++) noise(t + i / 22, { f: 140, q: 3, type: 'lowpass', d: .04, v: .08 }); },
  piano(notes, bpm = 140) { const t = now(), spb = 60 / bpm; let tt = 0; for (const [m, b] of notes) { if (m) { tone(mtof(m), t + tt, { type: 'triangle', d: b * spb * 1.6, v: .13 }); tone(mtof(m) * 2, t + tt, { d: b * spb, v: .03 }); } tt += b * spb; } return tt; },
  creak() { const t = now(); const c = A(); if (!c) return; const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(rnd(90, 120), t); o.frequency.linearRampToValueAtTime(rnd(150, 190), t + .4);
    f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 9; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.05, t + .1); g.gain.exponentialRampToValueAtTime(.0001, t + .45); o.connect(f); f.connect(g); g.connect(AudioSys.sfx); o.start(t); o.stop(t + .5); },
  projector(dur = 3) { const t = now(); for (let i = 0; i < dur * 24; i++) noise(t + i / 24, { f: 2200, q: 4, d: .02, v: .04 }); },
  popcorn(n = 14) { const t = now(); for (let i = 0; i < n; i++) noise(t + rnd(0, 2.2), { f: rnd(1500, 3500), q: 3, d: .03, v: .2 }); },
  bellToll(n = 3) { const t = now(); for (let i = 0; i < n; i++) { const tt = t + i * 1.6; [1, 2.0, 2.4, 3.0, 4.2].forEach((h, j) => tone(196 * h, tt, { d: 3.2 - j * .4, v: .14 / (j + 1) })); } },
  gong() { const t = now(); [1, 2.76, 5.4].forEach((h, j) => tone(330 * h, t, { d: 1.8, v: .05 / (j + 1) })); },
  sizzle(dur = 2) { const t = now(); for (let i = 0; i < dur * 30; i++) noise(t + i / 30 + rnd(0, .03), { f: rnd(4000, 8000), q: 1, d: .03, v: .06 }); },
  fizz(dur = 1.8) { const t = now(); for (let i = 0; i < dur * 40; i++) tone(rnd(2500, 6000), t + rnd(0, dur), { d: .02, v: .02, rev: false }); },
  phoneRing(n = 2) { const t = now(); for (let r = 0; r < n; r++) for (let i = 0; i < 20; i++) { const tt = t + r * 1.4 + i * .045; tone(i % 2 ? 1300 : 1600, tt, { type: 'square', d: .035, v: .035, rev: false }); } },
  windChime() { const t = now(); [84, 88, 91, 93, 96, 89].forEach(m => tone(mtof(m), t + rnd(0, 1.6), { d: 2.2, v: .06 })); },
  pour() { const t = now(); for (let i = 0; i < 40; i++) noise(t + i * .03, { f: 600 + i * 22, q: 6, d: .05, v: .05 }); tone(180, t, { glide: 2, d: 1.2, v: .02 }); },
  honk() { const t = now(); for (const [dt, d] of [[0, .14], [.22, .4]]) { tone(392, t + dt, { type: 'square', a: .01, d, v: .05, rev: false }); tone(494, t + dt, { type: 'square', a: .01, d, v: .04, rev: false }); } },
  engine(dur = 2) { const t = now(); for (let i = 0; i < dur * 18; i++) noise(t + i / 18, { f: 90 + i * 1.5, q: 2, type: 'lowpass', d: .07, v: i % 5 === 0 ? .2 : .12 }); tone(55, t, { type: 'sawtooth', a: .25, d: dur, v: .03, glide: 1.6 }); },
  clink() { const t = now(); tone(3200, t, { d: .25, v: .08 }); tone(4700, t, { d: .18, v: .05 }); },
  boop(i = 0) { const t = now(); tone(520 * Math.pow(1.19, i), t, { glide: 1.5, d: .14, v: .14, type: 'triangle' }); },
  squeak() { const t = now(); tone(900, t, { glide: 1.8, d: .12, v: .08, type: 'sine' }); tone(1350, t + .1, { glide: 1.6, d: .12, v: .07 }); },
  woof() { const t = now(); const c = A(); if (!c) return; const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(140, t + .16);
    f.type = 'lowpass'; f.frequency.value = 900; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.22, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .2); o.connect(f); f.connect(g); g.connect(AudioSys.sfx); g.connect(AudioSys.rev); o.start(t); o.stop(t + .25); noise(t, { f: 500, q: 1, d: .12, v: .1 }); },
  rustle() { const t = now(); for (let i = 0; i < 8; i++) noise(t + i * .05, { f: rnd(3000, 6000), q: .8, d: .06, v: .08 }); },
  strum(chord = [52, 57, 62, 67, 71, 76]) { const t = now(); chord.forEach((m, i) => { tone(mtof(m), t + i * .025, { type: 'triangle', d: 1.6, v: .07 }); tone(mtof(m) * 2, t + i * .025, { d: .5, v: .02 }); }); },
  guitarTune() { const prog = [[48, 55, 60, 64, 67], [53, 57, 60, 65, 69], [55, 59, 62, 67, 71], [48, 55, 60, 64, 72]]; prog.forEach((c, i) => setTimeout(() => this.strum(c), i * 850)); setTimeout(() => this.strum([48, 55, 60, 64, 67, 72]), 4 * 850); },
  carol() { // "We Wish You a Merry Christmas" (traditional), choir-like pad voices
    const mel = [[67, 1], [72, 1], [72, .5], [74, .5], [72, .5], [71, .5], [69, 1], [69, 1], [69, 1], [74, 1], [74, .5], [76, .5], [74, .5], [72, .5], [71, 1], [67, 1], [67, 1], [76, 1], [76, .5], [77, .5], [76, .5], [74, .5], [72, 1], [69, 1], [67, .5], [67, .5], [69, 1], [74, 1], [71, 1], [72, 2]];
    const t = now(), spb = 60 / 132; let tt = 0;
    for (const [m, b] of mel) { for (const [dm, v] of [[0, .07], [-12, .035], [-5, .02]]) { tone(mtof(m + dm), t + tt, { type: 'triangle', a: .06, d: b * spb * 1.3, v, detune: rnd(-8, 8) }); tone(mtof(m + dm), t + tt, { type: 'sine', a: .08, d: b * spb * 1.3, v: v * .7, detune: rnd(-12, 12) }); } tt += b * spb; }
    return tt;
  },
  chimeUp() { AudioSys.chime(); },
  tick() { AudioSys.tick(); },
  fanfare() { AudioSys.fanfare(); },
  sparkle() { const t = now(); for (let i = 0; i < 7; i++) tone(mtof(88 + Math.floor(rnd(0, 12))), t + i * .06, { d: .5, v: .05 }); },
  hop(i) { this.boop(i); },
  /** A big tuned church bell: a clapper strike, then the hum, prime, tierce, quint and nominal ringing out with a slow beat. */
  churchBell(n = 1, gap = 2.6) {
    const t0 = now(), f = 146.8;                                     // D3 prime
    const P = [[.5, .16, 9], [1, .14, 7], [1.19, .11, 6], [1.5, .06, 4.5], [2, .12, 5], [2.5, .05, 3.2], [3, .04, 2.4], [4.2, .025, 1.6]];
    for (let i = 0; i < n; i++) { const t = t0 + i * gap;
      noise(t, { f: 2600, q: .8, d: .06, v: .32 }); noise(t, { f: 700, q: 1.5, d: .18, v: .18 });
      for (const [h, v, d] of P) { tone(f * h, t, { a: .004, d, v }); tone(f * h + .8, t, { a: .004, d: d * .8, v: v * .5, rev: false }); } }
  },
  /** One sip of something hot. */
  sip() { const t = now(); noise(t, { f: 900, q: 2.5, a: .05, d: .32, v: .07 }); noise(t + .05, { f: 1800, q: 6, a: .04, d: .2, v: .03 }); tone(280, t + .32, { d: .08, v: .03, glide: .7, rev: false }); },
  /** A bite and a few chews. */
  munch(n = 3) { const t = now(); noise(t, { f: 3200, q: .9, d: .05, v: .16 }); for (let i = 1; i <= n; i++) noise(t + .2 + i * .17, { f: rnd(900, 1500), q: 2, d: .07, v: .07 }); },
  /** A small, happy dog: panting, or a little yip. */
  pant(dur = 1.5) { const t = now(); for (let i = 0; i < dur * 5; i++) noise(t + i * .2, { f: 1400, q: 1.2, a: .02, d: .08, v: .05 }); },
  yip() { const t = now(); tone(900, t, { type: 'triangle', d: .07, v: .08, glide: 1.4, rev: false }); tone(1150, t + .12, { type: 'triangle', d: .08, v: .07, glide: 1.3, rev: false }); },
  /** Sleigh bells jingling for `dur` seconds (only in scenes, e.g. the sleigh ride). */
  jingle(dur = 1, v = 1) { const t = now(); for (let i = 0; i < dur * 9; i++) for (let k = 0; k < 2; k++) tone(rnd(2600, 4400), t + i / 9 + rnd(0, .05), { d: .09, v: .035 * v, rev: k === 0 }); },
  hoof(dur = 1) { const t = now(); for (let i = 0; i < dur * 4.6; i++) noise(t + i / 4.6 + (i % 2) * .06, { f: 420, q: 3, d: .05, v: .16 }); },
  /** Front-desk bell: one bright ding. */
  ding() { const t = now(); tone(2794, t, { d: 1.4, v: .14 }); tone(4186, t, { d: .7, v: .05 }); tone(5588, t + .005, { d: .4, v: .03 }); },
  /** Wood fire crackling for `dur` seconds. */
  crackle(dur = 3) { const t = now(); for (let i = 0; i < dur * 14; i++) noise(t + rnd(0, dur), { f: rnd(1800, 5200), q: 4, d: rnd(.01, .04), v: rnd(.04, .14) }); noise(t, { f: 300, q: .5, a: .4, d: dur, v: .05, type: 'lowpass' }); },
  /** Gavel knocks on the meeting table. */
  gavel(n = 1) { const t = now(); for (let i = 0; i < n; i++) { noise(t + i * .28, { f: 700, q: 2, d: .07, v: .5 }); tone(160, t + i * .28, { d: .12, v: .18, glide: .6, rev: false }); } },
  /** Crowd murmur (many low voices) for `dur` seconds. */
  murmur(dur = 2, v = 1) { const t = now(); for (let i = 0; i < dur * 10; i++) noise(t + rnd(0, dur), { f: rnd(250, 700), q: 6, a: .06, d: rnd(.12, .3), v: .05 * v }); },
  /** Applause for `dur` seconds. */
  applause(dur = 2.5, v = 1) { const t = now(); for (let i = 0; i < dur * 70; i++) { const k = i / (dur * 70); noise(t + k * dur + rnd(0, .02), { f: rnd(1500, 4000), q: 1.5, d: .03, v: .09 * v * Math.min(1, (1 - k) * 3) }); } },
  /** Lid lifting off a pot + bubbling. */
  bubble(dur = 2) { const t = now(); for (let i = 0; i < dur * 8; i++) tone(rnd(300, 700), t + rnd(0, dur), { d: .06, v: .04, glide: 1.8, rev: false }); },
};
