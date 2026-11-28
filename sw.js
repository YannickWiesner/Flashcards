// Offline-Unterstützung: App-Dateien und nachgeladene Bibliotheken werden zwischengespeichert.
const CACHE = 'karteikarten-v3';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png',
  './lib/jszip.min.js', './lib/sql-asm.js', './lib/fzstd.js', './lib/pdf.min.js', './lib/pdf.worker.min.js',
  './lib/katex/katex.min.js', './lib/katex/katex.min.css', './lib/katex/contrib/auto-render.min.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // Nur eigene Dateien und Bibliotheks-CDNs zwischenspeichern – niemals Sync- oder KI-Anfragen
  const cdn = ['cdnjs.cloudflare.com', 'cdn.jsdelivr.net'].includes(u.hostname);
  if (u.origin !== self.location.origin && !cdn) return;
  if (r.mode === 'navigate') {
    // Seite: erst Netz (für Updates), sonst Cache
    e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', cp)); return res; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => {
    if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
    return res;
  })));
});
