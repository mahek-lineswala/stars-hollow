import { $, R, rand } from '../core/utils.js';
import { openCard } from '../ui/ui.js';

/* ============================ AUDIO ============================ */
export const AudioSys = {
  ctx: null, musicOn: true, useBox: true,
  init() {
    if (this.ctx) return; const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.master = ctx.createGain(); this.master.gain.value = .9; this.master.connect(ctx.destination);
    this.music = ctx.createGain(); this.music.gain.value = .32; this.music.connect(this.master);
    this.sfx = ctx.createGain(); this.sfx.gain.value = .8; this.sfx.connect(this.master);
    const len = ctx.sampleRate * 2.8, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    this.rev = ctx.createConvolver(); this.rev.buffer = ir; const wet = ctx.createGain(); wet.gain.value = .45; this.rev.connect(wet); wet.connect(this.master);
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; this.noise = nb;
    // wind
    const w = ctx.createBufferSource(); w.buffer = nb; w.loop = true; const wf = ctx.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 380;
    const wg = ctx.createGain(); wg.gain.value = .05; w.connect(wf); wf.connect(wg); wg.connect(this.master); w.start();
    const lfo = ctx.createOscillator(); lfo.frequency.value = .08; const lg = ctx.createGain(); lg.gain.value = 180; lfo.connect(lg); lg.connect(wf.frequency); lfo.start();
    this.songI = 0; this.noteI = 0; this.nextT = ctx.currentTime + .6;
    setInterval(() => this.schedule(), 60);
  },
  mtof: m => 440 * Math.pow(2, (m - 69) / 12),
  box(f, time, dur, vel = .5, dest) {
    const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), g2 = c.createGain();
    o.type = 'sine'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 4.01;
    g.gain.setValueAtTime(0, time); g.gain.linearRampToValueAtTime(vel, time + .006); g.gain.exponentialRampToValueAtTime(.001, time + Math.max(.8, dur * 2.2));
    g2.gain.setValueAtTime(vel * .25, time); g2.gain.exponentialRampToValueAtTime(.001, time + .25);
    o.connect(g); o2.connect(g2); g.connect(dest); g2.connect(dest); g.connect(this.rev); g2.connect(this.rev);
    o.start(time); o2.start(time); o.stop(time + dur * 2.3 + .9); o2.stop(time + .3);
  },
  pad(f, time, dur, vel = .08) {
    const c = this.ctx, g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
    g.gain.setValueAtTime(0, time); g.gain.linearRampToValueAtTime(vel, time + .25); g.gain.setValueAtTime(vel, time + dur * .7); g.gain.linearRampToValueAtTime(0, time + dur + .4);
    for (const dt of [-4, 4]) { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = dt; o.connect(lp); o.start(time); o.stop(time + dur + .5); }
    lp.connect(g); g.connect(this.music); g.connect(this.rev);
  },
  songs: [
    { bpm: 104, mel: [[76,1],[76,1],[76,2],[76,1],[76,1],[76,2],[76,1],[79,1],[72,1.5],[74,.5],[76,4],[77,1],[77,1],[77,1.5],[77,.5],[77,1],[76,1],[76,1],[76,.5],[76,.5],[76,1],[74,1],[74,1],[76,1],[74,2],[79,2],
      [76,1],[76,1],[76,2],[76,1],[76,1],[76,2],[76,1],[79,1],[72,1.5],[74,.5],[76,4],[77,1],[77,1],[77,1.5],[77,.5],[77,1],[76,1],[76,1],[76,.5],[76,.5],[79,1],[79,1],[77,1],[74,1],[72,4],[0,4]],
      bass: [48,48,48,48,53,48,55,55,48,48,48,48,53,48,55,48,48], bar: 4 },
    { bpm: 92, mel: [[79,1.5],[81,.5],[79,1],[76,3],[79,1.5],[81,.5],[79,1],[76,3],[86,2],[86,1],[83,3],[84,2],[84,1],[79,3],[81,2],[81,1],[84,1.5],[83,.5],[81,1],[79,1.5],[81,.5],[79,1],[76,3],
      [81,2],[81,1],[84,1.5],[83,.5],[81,1],[79,1.5],[81,.5],[79,1],[76,3],[86,2],[86,1],[89,1.5],[86,.5],[83,1],[84,3],[88,3],[84,1.5],[79,.5],[76,1],[79,1.5],[77,.5],[74,1],[72,3],[0,3]],
      bass: [48,48,48,48,43,43,48,48,53,48,48,48,53,48,48,48,43,43,48,48,48,43,48,48], bar: 3 },
  ],
  schedule() {
    const c = this.ctx; if (!c) return;
    while (this.nextT < c.currentTime + .3) {
      const s = this.songs[this.songI], spb = 60 / s.bpm;
      if (this.noteI === 0) { this.songStart = this.nextT; let tt = 0; s.bass.forEach((b, i) => { if (this.musicOn && this.useBox) { this.pad(this.mtof(b), this.songStart + tt, s.bar * spb, .05); this.pad(this.mtof(b + 7), this.songStart + tt, s.bar * spb, .03); } tt += s.bar * spb; }); }
      const [m, beats] = s.mel[this.noteI];
      if (m && this.musicOn && this.useBox) this.box(this.mtof(m), this.nextT, beats * spb, .18, this.music);
      this.nextT += beats * spb; this.noteI++;
      if (this.noteI >= s.mel.length) { this.noteI = 0; this.songI = (this.songI + 1) % this.songs.length; this.nextT += 1.5; }
    }
  },
  crunch(v = 1) {
    const c = this.ctx; if (!c) return; const s = c.createBufferSource(); s.buffer = this.noise; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = R(900, 1500); f.Q.value = .9;
    const g = c.createGain(), t = c.currentTime; g.gain.setValueAtTime(.0, t); g.gain.linearRampToValueAtTime(.16 * v, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + .11);
    s.connect(f); f.connect(g); g.connect(this.sfx); s.start(t, rand() * 1.5, .13);
  },
  bell(v) { const c = this.ctx; if (!c || v < .01) return; const t = c.currentTime; for (let i = 0; i < 2; i++) this.box(R(2400, 4200), t + i * .03, .08, .05 * v, this.sfx); },
  chime() { const c = this.ctx; if (!c) return; const t = c.currentTime; [84, 88, 91, 96].forEach((m, i) => this.box(this.mtof(m), t + i * .09, .4, .22, this.sfx)); },
  tick() { const c = this.ctx; if (!c) return; this.box(this.mtof(91), c.currentTime, .1, .08, this.sfx); },
  fanfare() { const c = this.ctx; if (!c) return; const t = c.currentTime; [72, 76, 79, 84, 88, 91, 96].forEach((m, i) => this.box(this.mtof(m), t + i * .12, .8, .2, this.sfx)); [48, 55, 60, 64].forEach(m => this.pad(this.mtof(m), t, 4, .06)); },
};
export const bgm = $('bgm'); bgm.volume = .55;
export function musicStatus() {
  $('mToggle').textContent = AudioSys.musicOn ? 'Music: on' : 'Music: off';
  $('mStat').textContent = AudioSys.useBox ? 'Now playing: music-box carols (built in).' : 'Now playing: ' + (bgm.dataset.name || 'music.mp3') + ' (looping).';
}
export function tryTrack() { return bgm.play().then(() => { AudioSys.useBox = false; musicStatus(); }).catch(() => { AudioSys.useBox = true; musicStatus(); }); }
export function toggleMusic() {
  AudioSys.musicOn = !AudioSys.musicOn; $('musicBtn').classList.toggle('off', !AudioSys.musicOn);
  if (AudioSys.music) AudioSys.music.gain.setTargetAtTime(AudioSys.musicOn ? .32 : 0, AudioSys.ctx.currentTime, .3);
  if (!AudioSys.useBox) AudioSys.musicOn ? bgm.play().catch(() => {}) : bgm.pause();
  musicStatus();
}
$('musicBtn').onclick = () => { AudioSys.tick(); openCard('Soundtrack', 'Music', 'Music-box carols play by default. To use your own song, put an audio file named music.mp3 next to index.html, or choose a file from your computer below. It loops while you walk.', '♪', 'Done', null, 'musicExtra'); musicStatus(); };
$('mToggle').onclick = () => toggleMusic();
$('mPick').onclick = () => $('mFile').click();
$('mFile').onchange = e => { const f = e.target.files[0]; if (!f) return; bgm.src = URL.createObjectURL(f); bgm.dataset.name = f.name; AudioSys.musicOn = true; $('musicBtn').classList.remove('off'); if (AudioSys.music) AudioSys.music.gain.value = .32; tryTrack(); };

