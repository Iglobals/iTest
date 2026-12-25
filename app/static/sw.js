/* iTEST Progressive Web App Service Worker (Instant Shell + Stale-While-Revalidate + Web Push) */
const CACHE_NAME = 'itest-pwa-v10';
const PAGE_CACHE = 'itest-pages-v10';
const SHELL_ASSETS = [
  '/static/css/tokens.css?v=3.3',
  '/static/css/app.css?v=3.3',
  '/static/css/landing.css?v=3.3',
  '/static/css/landing-v3.css?v=3.5',
  '/static/css/omr-runtime.css?v=3.9',
  '/static/js/omr-content.js?v=1',
  '/static/js/omr-ui.js?v=3.6',
  '/static/brand/itest-2-tick-color.svg',
  '/static/brand/itest-2-tick-reverse.svg',
  '/static/brand/ies-logo.png',
  '/static/brand/itest-pwa-192.png'
];
const INSTANT_TAB_PATHS = new Set(['/dashboard', '/practice', '/mocks', '/performance', '/assistant']);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME && k !== PAGE_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/auth/') || url.pathname.startsWith('/exam/')) return;

  // Cache-first for static brand/font/CSS/JS assets
  if (url.pathname.startsWith('/static/')) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        }).catch(() => cached);
      })
    );
    return;
  }

  // Stale-While-Revalidate for the 5 main student tabs -> instant native-app tab switching (<30ms)
  if (INSTANT_TAB_PATHS.has(url.pathname) && !url.search) {
    event.respondWith(
      caches.open(PAGE_CACHE).then(async (cache) => {
        const cached = await cache.match(url.pathname);
        const networkPromise = fetch(req).then((res) => {
          if (res && res.status === 200 && (res.headers.get('content-type') || '').includes('text/html') && !res.redirected) {
            cache.put(url.pathname, res.clone());
          }
          return res;
        }).catch(() => null);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }
        const live = await networkPromise;
        return live || fetch(req);
      })
    );
    return;
  }

  // Network-first for all other HTML pages
  if (req.headers.get('accept') && req.headers.get('accept').includes('text/html')) {
    event.respondWith(
      fetch(req).catch(() => caches.match(req))
    );
  }
});

// Web Push Notification handler (Android Chrome + iOS Safari 16.4+ installed PWA)
self.addEventListener('push', (event) => {
  let payload = {
    title: 'iTEST',
    body: 'Time to practise your weak topics.',
    url: '/dashboard',
    tag: 'itest-notice'
  };
  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = Object.assign(payload, parsed);
    } catch (_) {
      payload.body = event.data.text();
    }
  }
  event.waitUntil(
    self.registration.showNotification(payload.title || 'iTEST', {
      body: payload.body || '',
      icon: '/static/brand/itest-pwa-192.png',
      badge: '/static/brand/itest-2-tick-favicon-32.png',
      tag: payload.tag || 'itest-notice',
      data: { url: payload.url || '/dashboard' },
      vibrate: [120, 60, 120]
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/dashboard';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
