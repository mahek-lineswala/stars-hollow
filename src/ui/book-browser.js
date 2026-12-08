// Book browser: an open-book panel for a bookshop section.
// Left page: the shop's curated shelf + live picks from the Open Library API.
// Right page: the selected book (cover from Open Library when online, otherwise a drawn cover).
import { SECTIONS } from '../places/bookshop/books.js';
import { SFX } from '../audio/sfx.js';

const OL = 'https://openlibrary.org';
const cache = new Map();
async function getJSON(url) {
  if (cache.has(url)) return cache.get(url);
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 7000);
  try { const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) throw new Error(r.status); const j = await r.json(); cache.set(url, j); return j; }
  finally { clearTimeout(t); }
}
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const hue = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };

let root, resolveClose = null, current = null;
function build() {
  root = el('div'); root.id = 'bk'; root.className = 'hidden';
  root.innerHTML = `<div class="bk-book"><button class="bk-x" aria-label="Close">✕</button>
    <div class="bk-page bk-left"><div class="bk-kick">Stars Hollow Books</div><h2 class="bk-title"></h2><p class="bk-intro"></p>
      <div class="bk-tabs"></div><div class="bk-h">On the shelf</div><div class="bk-list bk-cur"></div>
      <div class="bk-h">More like this <span class="bk-src">via Open Library</span></div><div class="bk-list bk-ol"><span class="bk-note">Pulling a few from the stacks…</span></div></div>
    <div class="bk-page bk-right"><div class="bk-cover"></div><h3 class="bk-bt"></h3><div class="bk-ba"></div><p class="bk-bb"></p><div class="bk-links"></div></div></div>`;
  document.body.appendChild(root);
  root.querySelector('.bk-x').onclick = close;
  root.addEventListener('pointerdown', e => { if (e.target === root) close(); });
  addEventListener('keydown', e => { if (!root.classList.contains('hidden') && e.code === 'Escape') { e.stopImmediatePropagation(); close(); } }, true);
}
function close() { if (!root || root.classList.contains('hidden')) return; root.classList.add('hidden'); SFX.rustle(); const r = resolveClose; resolveClose = null; r && r(); }

function coverEl(book, coverId) {
  const box = el('div', 'bk-cv');
  if (coverId) { const img = new Image(); img.alt = book.t; img.src = `https://covers.openlibrary.org/b/id/${coverId}-M.jpg`; img.onerror = () => { img.remove(); box.append(drawn(book)); }; box.append(img); }
  else box.append(drawn(book));
  return box;
}
function drawn(book) {
  const d = el('div', 'bk-drawn'); d.style.background = `linear-gradient(160deg,hsl(${hue(book.t)} 38% 34%),hsl(${(hue(book.t) + 30) % 360} 42% 22%))`;
  d.append(el('div', 'bk-dt', book.t), el('div', 'bk-da', book.a || '')); return d;
}
async function showBook(book, { coverId = null, key = null } = {}) {
  current = book; SFX.rustle();
  const R = root.querySelector('.bk-right'); R.classList.remove('turn'); void R.offsetWidth; R.classList.add('turn');
  const cv = root.querySelector('.bk-cover'); cv.replaceChildren(coverEl(book, coverId));
  root.querySelector('.bk-bt').textContent = book.t;
  root.querySelector('.bk-ba').textContent = [book.a, book.y].filter(Boolean).join(' · ');
  root.querySelector('.bk-bb').textContent = book.b || 'Found deeper in the stacks, courtesy of Open Library.';
  const links = root.querySelector('.bk-links'); links.replaceChildren();
  const addLink = k => { const a = el('a', 'bk-link', 'Open on Open Library ↗'); a.href = OL + k; a.target = '_blank'; a.rel = 'noopener'; links.append(a); };
  if (key) addLink(key);
  root.querySelectorAll('.bk-item').forEach(b => b.classList.toggle('on', b._book === book));
  if (!coverId || !key) { // look up the curated book on Open Library for a cover + link
    try {
      const j = await getJSON(`${OL}/search.json?title=${encodeURIComponent(book.t)}&author=${encodeURIComponent(book.a || '')}&limit=1&fields=key,cover_i`);
      const doc = j.docs && j.docs[0]; if (!doc || current !== book) return;
      if (doc.cover_i && !coverId) cv.replaceChildren(coverEl(book, doc.cover_i));
      if (doc.key && !key) addLink(doc.key);
    } catch (e) { /* offline: keep the drawn cover */ }
  }
}
function item(book, meta) { const b = el('button', 'bk-item'); b._book = book; b.append(el('span', 'bk-it', book.t), el('span', 'bk-ia', book.a || '')); b.onclick = () => showBook(book, meta); return b; }

async function loadOL(section) {
  const box = root.querySelector('.bk-ol');
  try {
    const j = await getJSON(`${OL}/subjects/${section.subject}.json?limit=40`);
    const have = new Set(section.books.map(b => b.t.toLowerCase()));
    const works = (j.works || []).filter(w => w.title && !have.has(w.title.toLowerCase())).sort(() => Math.random() - .5).slice(0, 8);
    if (root.querySelector('.bk-title').textContent !== section.name) return;
    box.replaceChildren(...works.map(w => item({ t: w.title, a: (w.authors || []).map(a => a.name).slice(0, 2).join(', '), y: w.first_publish_year }, { coverId: w.cover_id, key: w.key })));
    if (!works.length) box.replaceChildren(el('span', 'bk-note', 'Nothing new on this shelf right now.'));
  } catch (e) { box.replaceChildren(el('span', 'bk-note', 'Open Library is out of reach, so it’s just the shop’s own shelf for now.')); }
}
function setSection(section, selectTitle) {
  root.querySelector('.bk-title').textContent = section.name;
  root.querySelector('.bk-intro').textContent = section.intro;
  const tabs = root.querySelector('.bk-tabs'); tabs.replaceChildren(...SECTIONS.map(s => { const t = el('button', 'bk-tab' + (s === section ? ' on' : ''), s.name); t.onclick = () => { SFX.tick(); setSection(s); }; return t; }));
  root.querySelector('.bk-cur').replaceChildren(...section.books.map(b => item(b)));
  root.querySelector('.bk-ol').replaceChildren(el('span', 'bk-note', 'Pulling a few from the stacks…'));
  loadOL(section);
  showBook(section.books.find(b => b.t === selectTitle) || section.books[0]);
}
/** Look up any book on Open Library by free text. Returns { book, meta } or null. */
export async function searchOpenLibrary(q) {
  try {
    const j = await getJSON(`${OL}/search.json?q=${encodeURIComponent(q)}&limit=5&fields=key,title,author_name,first_publish_year,cover_i`);
    const doc = (j.docs || []).find(x => x.title); if (!doc) return null;
    return { book: { t: doc.title, a: (doc.author_name || []).slice(0, 2).join(', '), y: doc.first_publish_year }, meta: { coverId: doc.cover_i, key: doc.key } };
  } catch (e) { return null; }
}
/** Open the browser on a section. Resolves when the player closes it. */
export function openBooks(sectionId, selectTitle, extra) {
  if (document.pointerLockElement) document.exitPointerLock?.();
  if (!root) build();
  const s = SECTIONS.find(x => x.id === sectionId) || SECTIONS[0];
  setSection(s, selectTitle); if (extra) showBook(extra.book, extra.meta || {}); root.classList.remove('hidden'); SFX.rustle();
  return new Promise(r => { resolveClose = r; });
}
export function closeBooks() { close(); }
