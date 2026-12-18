// Service worker: makes Stars Hollow installable and lets the game itself open offline.
//  · the page: network first (so a new deploy shows up on the next launch), cached copy when offline
//  · icons, fonts, manifest: served from the cache, refreshed in the background
//  · songs and the video: left to the browser as normal (audio/video use range requests, which don't cache well)
// Bump VERSION after changing anything here to drop the old cache.
const VERSION = 'sh-v1';
const CORE = ['/', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION)
    .then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {}))))       // one missing file mustn't break the install
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const isMedia = url => /\.(mp3|mp4|m4a|ogg|wav|webm)$/i.test(url.pathname);

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (isMedia(url) || req.headers.has('range')) return;                  // songs + video: straight to the network

  if (req.mode === 'navigate') {
    e.respondWith(fetch(req)
      .then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put('/', copy)); return res; })
      .catch(() => caches.match('/')));
    return;
  }
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(req);
    const fresh = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || fresh;
  }));
});
