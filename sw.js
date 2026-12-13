// Service worker : l'app fonctionne hors ligne une fois ouverte.
// - Coquille (HTML, JS, CSS, icônes) : mise en cache à l'installation.
// - Tout le reste (dont content/) : réseau d'abord, cache en secours,
//   pour que les corrections de contenu arrivent sans attendre une nouvelle version.
// Changer VERSION à chaque modification de la coquille.
const VERSION = 'dialingo-v1';
const COQUILLE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'src/styles.css',
  'src/app.js',
  'src/engine/contenu.js',
  'src/engine/exercices.js',
  'src/engine/normaliser.js',
  'src/engine/progression.js',
  'src/engine/rendu.js',
  'src/engine/validation.js',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'content/langues.json',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(COQUILLE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req)
      .then((rep) => {
        if (rep.ok) {
          const copie = rep.clone();
          caches.open(VERSION).then((c) => c.put(req, copie));
        }
        return rep;
      })
      .catch(() => caches.match(req).then((r) => r ?? caches.match('index.html'))),
  );
});
