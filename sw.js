// Keeps the app and recently seen map tiles on the phone, so reopening is fast.
const APP = 'waffer-app-v64', TILES = 'waffer-tiles-v3', MAX_TILES = 600;
const SHELL = ['./', 'index.html', 'style.css', 'pricing.js', 'app.js', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'map-style.json', ...['uber', 'careem', 'bolt', 'jeeny', 'kaiian', 'sama', 'ecoride'].map(n => `logos/${n}.jpg`),
  'https://unpkg.com/maplibre-gl@5.24.2/dist/maplibre-gl.css', 'https://unpkg.com/maplibre-gl@5.24.2/dist/maplibre-gl.js', 'https://unpkg.com/@mapbox/mapbox-gl-rtl-text@0.3.0/dist/mapbox-gl-rtl-text.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(APP).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== APP && k !== TILES).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
async function trim() { const c = await caches.open(TILES); const ks = await c.keys(); for (let i = 0; i < ks.length - MAX_TILES; i++) await c.delete(ks[i]); }
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // map tiles and fonts: cache first (OpenFreeMap tile URLs carry a version, so cached tiles stay correct)
  if (u.hostname === 'tile.openstreetmap.org' || (u.hostname === 'tiles.openfreemap.org' && u.pathname !== '/planet')) {
    e.respondWith(caches.open(TILES).then(async c => {
      const hit = await c.match(e.request); if (hit) return hit;
      const r = await fetch(e.request); if (r.ok) { c.put(e.request, r.clone()); trim(); } return r;
    }));
    return;
  }
  if (u.origin === location.origin || u.hostname === 'unpkg.com') {
    // network first for the app itself (so updates show), cache as fallback
    e.respondWith(fetch(e.request).then(r => { if (r.ok) caches.open(APP).then(c => c.put(e.request, r.clone())); return r; })
      .catch(() => caches.match(e.request)));
  }
});
