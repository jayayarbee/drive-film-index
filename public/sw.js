// Minimal service worker for Drive Film Index.
//
// Scope is intentionally narrow: this app's core value is *live* data from
// Supabase, so we don't try to cache API responses or film/account data —
// that would risk showing stale storage numbers or missing recent additions.
// What we do cache is the static app shell (the offline fallback page and
// icons), so the PWA installs cleanly on iOS and doesn't show a broken white
// screen if the network blips mid-navigation.

const CACHE_NAME = 'dfi-shell-v1';
const SHELL_ASSETS = ['/offline.html', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Only handle navigations (page loads); let everything else (API calls,
  // Supabase requests, Next.js data fetches) go straight to the network.
  if (request.mode !== 'navigate') return;

  event.respondWith(
    fetch(request).catch(() => caches.match('/offline.html'))
  );
});
