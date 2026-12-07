// Zunora Store (iPhone): Grundgerüst offline verfügbar halten. Server-Daten werden nie zwischengespeichert.
const CACHE = 'zstore-ios-3';
const DATEIEN = ['index.html', 'app.css', 'app.js', 'mehr.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(DATEIEN)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  // nur die eigenen alten Speicher löschen (der Messenger unter ../app/ hat eigene Speicher auf derselben Adresse)
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('zstore-ios-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // Server-Abrufe immer frisch
  if (!u.pathname.includes('/iphone/')) return;                             // alles außerhalb des Stores (z. B. der Messenger) gar nicht anfassen
  // Erst Netz (immer neuste Fassung), ohne Internet aus dem Zwischenspeicher
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, k)); } return r; })
    .catch(() => caches.match(e.request).then((m) => m || caches.match('index.html'))));
});
