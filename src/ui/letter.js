// A Christmas card you can open: the front cover swings open like a real card to show a handwritten
// note inside. Pure DOM + CSS (no canvas, no images), built once and reused.
//   await showLetter({ cover: 'Season’s Greetings', lines: ['Dear …', …], sign: 'Mom & Dad' })
// Resolves when the player closes it (click, E, Enter, Space or Esc).
import { SFX } from '../audio/sfx.js';

const CSS = `
#xcard{position:fixed;inset:0;z-index:40;display:grid;place-items:center;background:rgba(5,7,20,.55);opacity:0;transition:opacity .45s;pointer-events:none}
#xcard.show{opacity:1;pointer-events:auto}
#xcard .stage{perspective:1600px;transform:translateY(30px) scale(.9);transition:transform .7s cubic-bezier(.2,1.15,.35,1)}
#xcard.show .stage{transform:none}
#xcard .card{position:relative;width:min(380px,42vw,58vh);aspect-ratio:3/4;transform-style:preserve-3d;transition:transform 1.1s cubic-bezier(.45,0,.2,1)}
#xcard.open .card{transform:translateX(50%)}
#xcard .inside,#xcard .cover{position:absolute;inset:0;border-radius:6px;box-shadow:0 30px 60px rgba(0,0,0,.45)}
#xcard .inside{background:#fbf6ea linear-gradient(90deg,rgba(0,0,0,.06),transparent 8%);color:#3a2a2a;padding:9% 9% 8%;display:flex;flex-direction:column;gap:.55em;
  font-family:Fraunces,Georgia,serif;font-style:italic;font-size:clamp(11px,min(1.45vw,2.1vh),18px);line-height:1.42}
#xcard .inside .dear{font-size:1.12em}
#xcard .inside .line{opacity:0;transform:translateY(6px);transition:opacity .6s,transform .6s}
#xcard .inside .line.in{opacity:1;transform:none}
#xcard .inside .big{font-weight:600;font-style:normal;color:#9e1426;font-size:1.08em}
#xcard .inside .sign{margin-top:auto;text-align:right;font-size:1.15em}
#xcard .inside .sign small{display:block;font-size:.7em;opacity:.7;font-style:normal;letter-spacing:.08em;text-transform:uppercase}
#xcard .cover{transform-origin:left center;transform-style:preserve-3d;transition:transform 1.3s cubic-bezier(.45,0,.2,1)}
#xcard.open .cover{transform:rotateY(-172deg)}
#xcard .cover .f,#xcard .cover .b{position:absolute;inset:0;border-radius:6px;backface-visibility:hidden}
#xcard .cover .b{transform:rotateY(180deg);background:#f3ecdc;display:grid;place-items:center;color:#9e1426;font:italic 600 clamp(13px,min(1.6vw,2.4vh),20px) Fraunces,Georgia,serif;letter-spacing:.04em}
#xcard .cover .b span{border-top:1px solid rgba(158,20,38,.35);border-bottom:1px solid rgba(158,20,38,.35);padding:.5em 1em}
#xcard .cover .f{background:radial-gradient(circle at 50% 40%,#c8233a,#8e1222 75%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6%;color:#f6d98a;
  border:6px solid #8e1222;outline:2px solid #e8c56a;outline-offset:-14px}
#xcard .wreath{width:46%;aspect-ratio:1;border-radius:50%;border:14px dotted #2f6b4f;box-shadow:0 0 0 6px #1d4a34 inset,0 0 0 6px #1d4a34;position:relative}
#xcard .wreath:after{content:"";position:absolute;left:50%;bottom:-12px;width:30px;height:18px;margin-left:-15px;background:radial-gradient(circle,#e23b4b 40%,#a5162a 41% 70%,transparent 71%) left/50% 100% no-repeat,radial-gradient(circle,#e23b4b 40%,#a5162a 41% 70%,transparent 71%) right/50% 100% no-repeat}
#xcard .cover .t{font-family:'SH Title','Cormorant Garamond',Georgia,serif;font-size:clamp(26px,3.4vw,44px);text-align:center;line-height:1;text-shadow:0 2px 0 rgba(0,0,0,.25)}
#xcard .hint{position:absolute;left:0;right:0;bottom:-46px;text-align:center;font:600 13px Nunito,sans-serif;color:#fff;opacity:0;transition:opacity .5s}
#xcard.done .hint{opacity:.8}
@media (max-width:700px){#xcard .card{width:min(62vw,58vh)}#xcard.open .card{transform:translateX(0) scale(.9)}#xcard.open .cover{transform:rotateY(-172deg) translateX(0)}}
`;

let root = null;
function build() {
  if (root) return root;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  root = document.createElement('div'); root.id = 'xcard';
  root.innerHTML = `<div class="stage"><div class="card"><div class="inside"></div><div class="cover"><div class="f"><div class="wreath"></div><div class="t"></div></div><div class="b"><span>✦ Season’s Greetings ✦</span></div></div></div><div class="hint">click or press E to close</div></div>`;
  document.body.appendChild(root); return root;
}

const wait = ms => new Promise(r => setTimeout(r, ms));

export async function showLetter({ cover = 'Merry Christmas', lines = [], sign = '', from = '' }) {
  const el = build(), inside = el.querySelector('.inside');
  el.querySelector('.cover .t').textContent = cover;
  inside.innerHTML = '';
  const els = lines.map((t, i) => { const p = document.createElement('div'); p.className = 'line' + (i === 0 ? ' dear' : '') + (t.startsWith('*') ? ' big' : ''); p.textContent = t.replace(/^\*/, ''); inside.appendChild(p); return p; });
  const s = document.createElement('div'); s.className = 'line sign'; s.textContent = sign; if (from) { const sm = document.createElement('small'); sm.textContent = from; s.appendChild(sm); } inside.appendChild(s); els.push(s);
  el.classList.remove('open', 'done'); el.classList.add('show');
  let closed = false, finish;
  const done = new Promise(r => { finish = r; });
  const close = () => { if (closed) return; closed = true; SFX.rustle && SFX.rustle(); el.classList.remove('show'); removeEventListener('keydown', onKey, true); el.onclick = null; setTimeout(() => el.classList.remove('open'), 450); finish(); };
  const onKey = e => { if (['e', 'E', 'Enter', ' ', 'Escape'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); if (el.classList.contains('done') || e.key === 'Escape') close(); else skip = true; } };
  let skip = false;
  addEventListener('keydown', onKey, true);
  el.onclick = () => { if (el.classList.contains('done')) close(); else skip = true; };
  // the cover swings open, then the handwriting appears line by line
  await wait(650); if (closed) return done;
  SFX.rustle && SFX.rustle(); el.classList.add('open');
  await wait(skip ? 200 : 1000);
  for (const p of els) { if (closed) break; p.classList.add('in'); if (!skip) await wait(520); }
  el.classList.add('done');
  return done;
}
