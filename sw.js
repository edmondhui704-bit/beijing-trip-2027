/* =====================================================================
 * 北京行程 2027 — Service Worker
 *  - App 外殼（HTML/CSS/JS/圖示）：快取優先 + 背景更新（可完全離線）
 *  - 地圖底圖：快取優先（看過的地圖區塊離線也能顯示），上限 600 張
 * 改版時把 VERSION 改掉即可讓所有裝置更新。
 * ===================================================================== */
const VERSION = '2026-12-30-v42';
const SHELL_CACHE = 'bjtrip-shell-' + VERSION;
const TILE_CACHE = 'bjtrip-tiles-v1';
const MAX_TILES = 1500;

const SHELL = [
  './',
  './index.html',
  './css/app.css',
  './css/leaflet.css',
  './css/MarkerCluster.css',
  './js/leaflet.js',
  './js/leaflet.markercluster.js',
  './js/config.js',
  './js/data.js',
  './js/links.js',
  './js/nearby.js',
  './js/flights.js',
  './js/luggage.js',
  './js/reminders.js',
  './js/opencc_t2cn.js',
  './js/app.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-96.png'
];

const abs = (u) => new URL(u, self.location.href).href;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(SHELL_CACHE);
      await cache.addAll(SHELL.map((u) => new Request(abs(u), { cache: 'reload' })));
      await self.skipWaiting();
    } catch (e) {
      try {
        const dc = await caches.open('bjtrip-sw-debug');
        await dc.put('/__install_error', new Response(String((e && e.stack) || e)));
      } catch (_) { /* ignore */ }
      throw e;
    }
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((k) => k.indexOf('bjtrip-shell-') === 0 && k !== SHELL_CACHE)
        .map((k) => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

function isTileHost(host) {
  return host === 'tile.openstreetmap.org' || /(^|\.)autonavi\.com$/.test(host);
}

async function trimTiles(cache) {
  const keys = await cache.keys();
  if (keys.length <= MAX_TILES) return;
  const extra = keys.length - MAX_TILES;
  for (let i = 0; i < extra; i++) await cache.delete(keys[i]);
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // ---- 同來源：App 外殼 ----
  if (url.origin === self.location.origin) {
    if (req.mode === 'navigate') {
      event.respondWith((async () => {
        const cache = await caches.open(SHELL_CACHE);
        const indexUrl = abs('./index.html');
        const cached = await cache.match(indexUrl);
        const network = fetch(req).then((r) => {
          if (r && r.ok) cache.put(indexUrl, r.clone());
          return r;
        }).catch(() => null);
        if (cached) {
          event.waitUntil(network);
          return cached;
        }
        const fresh = await network;
        return fresh || new Response('<h1>離線中</h1>', { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      })());
      return;
    }
    event.respondWith((async () => {
      const cache = await caches.open(SHELL_CACHE);
      const cached = await cache.match(req, { ignoreSearch: true });
      const network = fetch(req).then((r) => {
        if (r && r.ok) cache.put(req, r.clone());
        return r;
      }).catch(() => null);
      if (cached) {
        event.waitUntil(network);
        return cached;
      }
      const fresh = await network;
      return fresh || new Response('', { status: 504, statusText: 'offline' });
    })());
    return;
  }

  // ---- 地圖底圖：快取優先 ----
  if (isTileHost(url.hostname)) {
    event.respondWith((async () => {
      const cache = await caches.open(TILE_CACHE);
      const cached = await cache.match(req);
      if (cached) return cached;
      try {
        const fresh = await fetch(req);
        if (fresh && (fresh.ok || fresh.type === 'opaque')) {
          cache.put(req, fresh.clone()).then(() => trimTiles(cache)).catch(() => {});
        }
        return fresh;
      } catch (e) {
        return new Response('', { status: 504, statusText: 'offline' });
      }
    })());
  }
});
