/* =========================================================
   Habits – Service Worker
   Sorgt dafür, dass die App offline startet.
   Strategie „stale-while-revalidate“: Dateien kommen sofort aus dem
   Cache, im Hintergrund wird die neueste Version geladen. Nach einem
   Update auf GitHub Pages ist die neue Version also spätestens beim
   übernächsten Öffnen der App da – ohne dass du hier etwas ändern musst.
   ========================================================= */
const CACHE = 'habits-v1';

const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.webmanifest',
  './icons/favicon.svg',
  './icons/favicon-32.png',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-192.png',
  './icons/maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('habits-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Seitenaufrufe (auch mit ?parametern) → immer die App-Seite
  if (req.mode === 'navigate') {
    event.respondWith(staleWhileRevalidate(event, './index.html'));
    return;
  }
  event.respondWith(staleWhileRevalidate(event, req));
});

async function staleWhileRevalidate(event, key) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(key, { ignoreSearch: true });

  const network = fetch(key, { cache: 'no-cache' })
    .then((res) => {
      if (res && res.ok) cache.put(key, res.clone());
      return res;
    })
    .catch(() => null);

  if (cached) {
    event.waitUntil(network); // im Hintergrund aktualisieren
    return cached;
  }
  const res = await network;
  return res || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
