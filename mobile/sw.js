// Service worker de l'appli mobile GestionMPLH : l'appli fonctionne hors ligne
// (dernière copie des données gardée en cache, toujours chiffrée).
const CACHE = 'gmplh-mobile-v1';
const APPLI = ['./', 'index.html', 'appli.js', 'appli.css', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png', 'icone-maskable.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(APPLI)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Réseau d'abord (données et appli à jour), cache si pas de connexion.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req, { cache: 'no-store' }).then(rep => {
    if (rep.ok) { const copie = rep.clone(); caches.open(CACHE).then(c => c.put(req, copie)); }
    return rep;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
