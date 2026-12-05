import { $, R, rand } from '../core/utils.js';
import { openCard, toast } from '../ui/ui.js';

/* ============================ AUDIO ============================ */
export const AudioSys = {
  ctx: null, musicOn: true, useBox: true,
  init() {
    if (this.ctx) return; const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.master = ctx.createGain(); this.master.gain.value = .9; this.master.connect(ctx.destination);
    this.music = ctx.createGain(); this.music.gain.value = .32 * VOL.v; this.music.connect(this.master);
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
/* ---------------- soundtrack: your own songs from the songs/ folder ---------------- */
// Add a song: drop the file into songs/ and add a line here. The first one plays when you start walking.
export const PLAYLIST = [
  { file: "Gilmore Girls Music - La La Song's.mp3", title: 'La La Song', artist: 'Gilmore Girls' },
  { file: "Andy Williams - It's the Most Wonderful Time of the Year (Official Audio).mp3", title: "It's the Most Wonderful Time of the Year", artist: 'Andy Williams' },
  { file: 'Mariah Carey - All I Want for Christmas Is You (Make My Wish Come True Edition).mp3', title: 'All I Want for Christmas Is You', artist: 'Mariah Carey' },
  { file: 'The Ronettes - Sleigh Ride (Official Music Video).mp3', title: 'Sleigh Ride', artist: 'The Ronettes' },
  { file: 'Ariana Grande - Last Christmas (Audio).mp3', title: 'Last Christmas', artist: 'Ariana Grande' },
  { file: 'Glee - Jingle Bell Rock (Official Fireplace Video).mp3', title: 'Jingle Bell Rock', artist: 'Glee' },
  { file: 'Joy To The World (Live At The Helix In Dublin, Ireland 2013).mp3', title: 'Joy to the World (live)', artist: 'Dublin, 2013' },
];
// What the carolers sing, and where in the track they start (seconds).
export const CAROL_TRACK = { file: 'Joy To The World (Live At The Helix In Dublin, Ireland 2013).mp3', start: 25 };
const songUrl = f => 'songs/' + encodeURI(f).replace(/#/g, '%23').replace(/\?/g, '%3F');
// Music volume (0..1) from the slider in the music card; remembered between visits.
export const VOL = { v: (() => { try { const s = parseFloat(localStorage.getItem('sh-music-vol')); return isNaN(s) ? .8 : s; } catch { return .8; } })() };
const BGM = () => .7 * VOL.v;
export const bgm = $('bgm'); bgm.volume = BGM();
export function setVolume(v) {
  VOL.v = Math.max(0, Math.min(1, v)); bgm.volume = BGM();
  if (AudioSys.music && AudioSys.ctx) AudioSys.music.gain.setTargetAtTime(AudioSys.musicOn ? .32 * VOL.v : 0, AudioSys.ctx.currentTime, .1);
  try { localStorage.setItem('sh-music-vol', VOL.v); } catch { }
  const s = $('mVol'); if (s && +s.value !== Math.round(VOL.v * 100)) s.value = Math.round(VOL.v * 100);
  const l = $('mVolPct'); if (l) l.textContent = Math.round(VOL.v * 100) + '%';
  if (s) s.style.setProperty('--fill', Math.round(VOL.v * 100) + '%');
}
let songI = 0, custom = false, failed = false;

export function musicStatus() {
  $('mToggle').textContent = AudioSys.musicOn ? 'Music: on' : 'Music: off';
  $('mStat').textContent = failed ? 'Couldn’t play that song (is it in the songs folder?), so the music-box carols are playing.' : 'Now playing: ' + (custom ? bgm.dataset.name : PLAYLIST[songI].title + ' · ' + PLAYLIST[songI].artist);
  document.querySelectorAll('.song').forEach(b => b.classList.toggle('on', !custom && !failed && +b.dataset.i === songI));
}
function renderSongs() {
  const box = $('songList'); if (!box) return; box.innerHTML = '';
  PLAYLIST.forEach((sg, i) => { const b = document.createElement('button'); b.className = 'song'; b.dataset.i = i;
    const t = document.createElement('span'); t.className = 'st'; t.textContent = sg.title; const a = document.createElement('span'); a.className = 'sa'; a.textContent = sg.artist;
    b.append(t, a); b.onclick = () => { AudioSys.musicOn = true; $('musicBtn').classList.remove('off'); loadSong(i, true); }; box.appendChild(b); });
  musicStatus();
}
export function loadSong(i, play = true) {
  songI = (i + PLAYLIST.length) % PLAYLIST.length; custom = false;
  bgm.src = songUrl(PLAYLIST[songI].file); bgm.dataset.name = PLAYLIST[songI].title;
  musicStatus(); if (play) tryTrack();
}
bgm.addEventListener('ended', () => { if (!custom) loadSong(songI + 1); else bgm.play().catch(() => {}); });
export function tryTrack() {
  if (!AudioSys.musicOn) return Promise.resolve();
  return bgm.play().then(() => {
    failed = false; AudioSys.useBox = false; musicStatus();
    if (!custom) toast('♪ ' + PLAYLIST[songI].title + ' · ' + PLAYLIST[songI].artist, 2600);
  }).catch(() => { failed = true; AudioSys.useBox = true; musicStatus(); });
}
export function toggleMusic() {
  AudioSys.musicOn = !AudioSys.musicOn; $('musicBtn').classList.toggle('off', !AudioSys.musicOn);
  if (AudioSys.music) AudioSys.music.gain.setTargetAtTime(AudioSys.musicOn ? .32 * VOL.v : 0, AudioSys.ctx.currentTime, .3);
  if (!AudioSys.useBox) AudioSys.musicOn ? bgm.play().catch(() => {}) : bgm.pause();
  musicStatus();
}
// Fade the background music down (e.g. while the carolers sing) and back up.
let duckTimer;
export function duck(on) {
  clearInterval(duckTimer); const target = on ? .07 * VOL.v : BGM();
  duckTimer = setInterval(() => { const v = bgm.volume + (target - bgm.volume) * .15; bgm.volume = Math.abs(v - target) < .01 ? target : v; if (bgm.volume === target) clearInterval(duckTimer); }, 50);
  if (AudioSys.music && AudioSys.ctx) AudioSys.music.gain.setTargetAtTime(on ? .04 * VOL.v : (AudioSys.musicOn ? .32 * VOL.v : 0), AudioSys.ctx.currentTime, .3);
}
/** Play the carolers' song from CAROL_TRACK.start for `seconds`. Resolves { len, stop }; len is 0 if the file is missing. */
export function playCarol(seconds = 24) {
  const a = new Audio(songUrl(CAROL_TRACK.file)); a.volume = 0; a.preload = 'auto';
  let stopped = false, fadeT;
  const fade = (to, dur) => { clearInterval(fadeT); const from = a.volume, t0 = performance.now(); fadeT = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / (dur * 1000)); a.volume = from + (to - from) * k; if (k >= 1) clearInterval(fadeT); }, 40); };
  const stop = () => { if (stopped) return; stopped = true; fade(0, 1.2); setTimeout(() => a.pause(), 1300); duck(false); };
  return new Promise(res => {
    const fail = () => res({ len: 0, stop: () => {} });
    const timeout = setTimeout(fail, 4000);
    a.addEventListener('error', () => { clearTimeout(timeout); fail(); }, { once: true });
    a.addEventListener('loadedmetadata', () => {
      a.currentTime = Math.min(CAROL_TRACK.start, Math.max(0, a.duration - seconds));
      a.play().then(() => { clearTimeout(timeout); duck(true); fade(.85, 1.5); setTimeout(stop, seconds * 1000); res({ len: seconds, stop }); }).catch(() => { clearTimeout(timeout); fail(); });
    }, { once: true });
  });
}
$('musicBtn').onclick = () => { AudioSys.tick(); openCard('Soundtrack', 'Music', 'Pick a song from your songs folder. They play one after another and loop back round.', '♪', 'Done', null, 'musicExtra'); renderSongs(); };
$('mToggle').onclick = () => toggleMusic();
$('mPrev').onclick = () => loadSong(songI - 1);
$('mNext').onclick = () => loadSong(songI + 1);
$('mPick').onclick = () => $('mFile').click();
$('mFile').onchange = e => { const f = e.target.files[0]; if (!f) return; custom = true; bgm.src = URL.createObjectURL(f); bgm.dataset.name = f.name; AudioSys.musicOn = true; $('musicBtn').classList.remove('off'); if (AudioSys.music) AudioSys.music.gain.value = .32 * VOL.v; tryTrack(); };
$('mVol').oninput = e => setVolume(e.target.value / 100);
setVolume(VOL.v);
loadSong(0, false);
