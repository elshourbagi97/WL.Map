/* AeroCalc PWA offline support.
   The app shell and Leaflet library are cached for offline use after the first
   successful online visit. Map tiles are cached as they are viewed online;
   an entire region is not pre-downloaded.
*/
const VERSION = 'aerocalc-v8-1-offline';
const SHELL = `${VERSION}-shell`;
const TILES = `${VERSION}-tiles`;
const TILE_LIMIT = 2500;
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png'
];
const LIBRARIES = [
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    await cache.addAll(CORE);
    // Best-effort pre-cache of the external map library. A temporary CDN
    // failure must not prevent the app shell from installing.
    await Promise.all(LIBRARIES.map(async url => {
      try {
        const response = await fetch(url, { mode: 'cors', cache: 'reload' });
        if (response && response.ok) await cache.put(url, response.clone());
      } catch (_) {}
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('aerocalc-') && ![SHELL, TILES].includes(k)).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

async function trimTiles(cache) {
  const keys = await cache.keys();
  if (keys.length > TILE_LIMIT) await Promise.all(keys.slice(0, keys.length - TILE_LIMIT).map(k => cache.delete(k)));
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;
  try {
    const response = await fetch(request);
    if (response && response.ok) await cache.put(request, response.clone());
    return response;
  } catch (_) {
    return hit || new Response('Offline: this resource has not been cached yet.', { status: 503, statusText: 'Offline resource unavailable' });
  }
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isEsriTile = url.hostname === 'server.arcgisonline.com' && url.pathname.includes('/MapServer/tile/');
  const isLibrary = url.hostname === 'unpkg.com' || url.hostname === 'cdnjs.cloudflare.com';

  if (isEsriTile) {
    event.respondWith((async () => {
      const cache = await caches.open(TILES);
      const cached = await cache.match(req);
      if (cached) return cached;
      try {
        const response = await fetch(req);
        if (response && (response.ok || response.type === 'opaque')) {
          await cache.put(req, response.clone());
          await trimTiles(cache);
        }
        return response;
      } catch (_) {
        return cached || new Response('', { status: 503, statusText: 'Offline map tile not saved' });
      }
    })());
    return;
  }

  if (isLibrary) {
    event.respondWith(cacheFirst(req, SHELL));
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith((async () => {
      const cache = await caches.open(SHELL);
      if (req.mode === 'navigate') {
        try {
          const response = await fetch(req);
          if (response && response.ok) await cache.put('./index.html', response.clone());
          return response;
        } catch (_) {
          return (await cache.match(req)) || (await cache.match('./index.html')) || Response.error();
        }
      }
      const cached = await cache.match(req);
      if (cached) return cached;
      try {
        const response = await fetch(req);
        if (response && response.ok) await cache.put(req, response.clone());
        return response;
      } catch (_) {
        return new Response('Offline: this resource has not been cached yet.', { status: 503, statusText: 'Offline resource unavailable' });
      }
    })());
  }
});
