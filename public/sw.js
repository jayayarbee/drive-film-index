// Minimal service worker for Drive Media Index.
//
// Scope is intentionally narrow: this app's core value is *live* data from
// Supabase, so we don't try to cache API responses or film/account data —
// that would risk showing stale storage numbers or missing recent additions.
// What we do cache is the static app shell (the offline fallback page and
// icons), so the PWA installs cleanly on iOS and doesn't show a broken white
// screen if the network blips mid-navigation.

const CACHE_NAME = 'dfi-shell-v4';
const SHELL_ASSETS = [
  '/offline.html',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png',
  '/icons/dmi-maskable-512.png',
  '/icons/dmi-icon-adaptive.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith('dfi-shell-') && k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Only handle navigations (page loads); let everything else (API calls,
  // Supabase requests, Next.js data fetches) go straight to the network.
  if (request.mode !== 'navigate' || request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith(
    fetch(request).catch(async () => {
      const cache = await caches.open(CACHE_NAME);
      return await cache.match('/offline.html') ?? new Response('Drive Media Index is offline.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    })
  );
});
