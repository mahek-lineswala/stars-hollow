// A first-time "here's where everything is" overlay: no reading, just pointers to the icons.
// Shows every time you start walking; the ? button brings it back any time.
import { $ } from '../core/utils.js';

const KEY = 'sh-coach-seen';
const TIPS = [
  { el: 'listBtn', icon: '✓', text: 'Your Christmas Eve route' },
  { el: 'lookBtn', icon: '🧥', text: 'Change your outfit' },
  { el: 'musicBtn', icon: '♪', text: 'Pick a song · volume' },
  { el: 'helpBtn', icon: '?', text: 'Controls' },
];

export function showCoach(force = false) {
  try { if (!force && localStorage.getItem(KEY)) return; } catch { }
  if ($('coach')) return;
  const box = document.createElement('div'); box.id = 'coach';
  document.body.appendChild(box); document.body.classList.add('coaching');
  const add = (cls, css, html = '') => { const e = document.createElement('div'); e.className = cls; Object.assign(e.style, css); e.innerHTML = html; box.appendChild(e); return e; };

  // icons at the top right: elbow lines down and to the left, each label a step lower than the last
  const rects = TIPS.map(t => $(t.el)?.getBoundingClientRect()).filter(Boolean);
  if (rects.length) {
    const left = Math.min(...rects.map(r => r.left)) - 26;
    TIPS.forEach((t, i) => {
      const r = $(t.el)?.getBoundingClientRect(); if (!r) return;
      const cx = r.left + r.width / 2, top = r.bottom + 8, y = r.bottom + 34 + i * 48, delay = .05 + i * .06 + 's';
      add('co-ring', { left: r.left - 5 + 'px', top: r.top - 5 + 'px', width: r.width + 10 + 'px', height: r.height + 10 + 'px', animationDelay: delay });
      add('co-v', { left: cx - 1 + 'px', top: top + 'px', height: y - top + 'px', animationDelay: delay });
      add('co-h', { left: left + 'px', top: y - 1 + 'px', width: cx - left + 'px', animationDelay: delay });
      add('co-dot', { left: left - 4 + 'px', top: y - 4 + 'px', animationDelay: delay });
      add('co-tip', { right: innerWidth - left + 12 + 'px', top: y - 17 + 'px', animationDelay: delay }, `<b>${t.icon}</b>${t.text}`);
    });
  }
  // where you are (top left)
  const z = $('zone')?.getBoundingClientRect();
  if (z) {
    const x = z.left + 26;
    add('co-v', { left: x + 'px', top: z.bottom + 8 + 'px', height: '40px', animationDelay: '.3s' });
    add('co-tip', { left: x - 14 + 'px', top: z.bottom + 52 + 'px', animationDelay: '.3s' }, '<b>📍</b>Where you are');
  }
  // the next-stop pill (top middle)
  const np = $('nextPill')?.getBoundingClientRect();
  if (np && np.width) {
    const x = np.left + np.width / 2;
    add('co-ring', { left: np.left - 5 + 'px', top: np.top - 5 + 'px', width: np.width + 10 + 'px', height: np.height + 10 + 'px', borderRadius: '999px', animationDelay: '.35s' });
    const below = Math.max(...TIPS.map((t, i) => ($(t.el)?.getBoundingClientRect().bottom || 0) + 34 + i * 48)) + 40;   // under the icon labels so nothing overlaps
    add('co-v', { left: x + 'px', top: np.bottom + 8 + 'px', height: below - np.bottom - 8 + 'px', animationDelay: '.35s' });
    const tip = add('co-tip', { left: x + 'px', top: below + 'px', animationDelay: '.35s' }, '<b>★</b>Your next stop · follow the gold star');
    tip.style.left = x - tip.offsetWidth / 2 + 'px';
  }
  // how to move + the button to close
  add('co-keys', { animationDelay: '.4s' }, '<span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> walk</span><span>click, then move the mouse to look</span><span><kbd>E</kbd> when something glows</span>');
  const ok = document.createElement('button'); ok.className = 'pill co-ok'; ok.textContent = 'Got it'; ok.style.animationDelay = '.5s'; box.appendChild(ok);

  const close = () => {
    try { localStorage.setItem(KEY, '1'); } catch { }
    box.classList.add('out'); document.body.classList.remove('coaching'); removeEventListener('keydown', onKey, true);
    setTimeout(() => box.remove(), 400);
  };
  const onKey = e => { if (['Enter', 'Escape', 'KeyE', 'Space'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); close(); } };
  ok.onclick = close; box.onclick = e => { if (e.target === box) close(); };
  addEventListener('keydown', onKey, true);
}
