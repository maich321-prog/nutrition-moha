// sw.js : le "service worker" garde l'appli dans le téléphone pour qu'elle marche sans internet.
// Avec internet, l'appli prend toujours la dernière version du site.
// Augmenter VERSION (v2 → v3…) seulement si on ajoute ou renomme un fichier.
const VERSION = 'v3';
const CACHE = 'nutrition-moha-' + VERSION;

const FICHIERS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './data.js',
  './planning.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

// Installation : on met tous les fichiers en mémoire
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)));
  self.skipWaiting();
});

// Activation : on efface les anciennes versions
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(cles =>
      Promise.all(cles.filter(c => c !== CACHE).map(c => caches.delete(c)))
    )
  );
  self.clients.claim();
});

// Chaque demande : d'abord internet (pour avoir la dernière version),
// et si pas de réseau, la copie gardée en mémoire.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then(rep => {
        const copie = rep.clone();
        caches.open(CACHE).then(c => c.put(e.request, copie));
        return rep;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
