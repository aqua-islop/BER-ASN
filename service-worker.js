/* BER-ASN PWA Service Worker */
const APP_VERSION = '2026.12.10.11';
const CACHE_NAME = `berasn-app-${APP_VERSION}`;
const SCOPE_URL = self.registration.scope;
const INDEX_URL = new URL('index.html', SCOPE_URL).href;
const VERSION_URL = new URL('version.json', SCOPE_URL).href;
// File CSS & JS hasil pemisahan index.html (wajib ikut di-cache agar tetap jalan offline).
const ASSET_PATHS = [
  'css/style.css',
  'js/tailwind-config.js',
  'js/core/config.js',
  'js/data/default-package.js',
  'js/data/registry.js',
  'js/data/paket-skd-1-1.js',
  'js/core/state.js',
  'js/core/storage.js',
  'js/core/utils.js',
  'js/core/navigation.js',
  'js/core/sidebar.js',
  'js/views/dashboard.js',
  'js/views/packages.js',
  'js/views/upload.js',
  'js/views/history.js',
  'js/views/review.js',
  'js/exam/mode-modal.js',
  'js/exam/engine.js',
  'js/main.js',
  'js/pwa-update.js'
];
const SHELL_URLS = [
  new URL('./', SCOPE_URL).href,
  INDEX_URL,
  new URL('manifest.webmanifest', SCOPE_URL).href,
  ...ASSET_PATHS.map(path => new URL(path, SCOPE_URL).href),
  new URL('icons/icon-192.png', SCOPE_URL).href,
  new URL('icons/icon-512.png', SCOPE_URL).href,
  VERSION_URL
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Cache shell; index is refreshed explicitly on every new release.
    for (const url of SHELL_URLS) {
      try {
        const request = url === INDEX_URL ? new Request(url + '?pwa=' + APP_VERSION, {cache:'reload'}) : new Request(url, {cache:'reload'});
        const response = await fetch(request);
        if (response.ok) await cache.put(url, response.clone());
      } catch (_) { /* A later online visit can fill missing optional shell files. */ }
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('berasn-app-') && name !== CACHE_NAME).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data?.type !== 'BERASN_APPLY_UPDATE') return;
  const port = event.ports?.[0];
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(CACHE_NAME);
      const [pageResponse, versionResponse] = await Promise.all([
        fetch(INDEX_URL + '?update=' + Date.now(), {cache:'no-store'}),
        fetch(VERSION_URL + '?update=' + Date.now(), {cache:'no-store'})
      ]);
      if (!pageResponse.ok || !versionResponse.ok) throw new Error('Update fetch failed');
      const versionInfo = await versionResponse.clone().json();
      if (String(versionInfo.version) !== String(event.data.version)) throw new Error('Version mismatch');
      const assetResponses = await Promise.all(ASSET_PATHS.map(path => {
        const assetUrl = new URL(path, SCOPE_URL).href;
        return fetch(assetUrl + '?update=' + Date.now(), {cache:'no-store'}).then(res => {
          if (!res.ok) throw new Error('Asset fetch failed: ' + path);
          return [assetUrl, res];
        });
      }));
      for (const [assetUrl, res] of assetResponses) await cache.put(assetUrl, res.clone());
      await cache.put(INDEX_URL, pageResponse.clone());
      await cache.put(SCOPE_URL, pageResponse.clone());
      await cache.put(VERSION_URL, versionResponse.clone());
      port?.postMessage({ok:true, version:versionInfo.version});
    } catch (error) {
      port?.postMessage({ok:false, message:String(error)});
    }
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin) {
    if (url.href.split('?')[0] === VERSION_URL) {
      event.respondWith((async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const fresh = await fetch(request, {cache:'no-store'});
          if (fresh.ok) { await cache.put(VERSION_URL, fresh.clone()); return fresh; }
        } catch (_) {}
        return (await cache.match(VERSION_URL)) || Response.error();
      })());
      return;
    }
    if (request.mode === 'navigate') {
      event.respondWith((async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = (await cache.match(INDEX_URL)) || (await cache.match(SCOPE_URL));
        if (cached) return cached;
        try {
          const fresh = await fetch(request);
          if (fresh.ok) { await cache.put(INDEX_URL, fresh.clone()); return fresh; }
          return fresh;
        } catch (_) { return Response.error(); }
      })());
      return;
    }
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request, {ignoreSearch:true});
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch (_) { return cached || Response.error(); }
    })());
    return;
  }
  // Cache CDN assets after their first successful online load (Tailwind, Mammoth, fonts).
  if (['cdn.tailwindcss.com','cdnjs.cloudflare.com','fonts.googleapis.com','fonts.gstatic.com'].includes(url.hostname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      try {
        const response = await fetch(request);
        if (response && (response.ok || response.type === 'opaque')) await cache.put(request, response.clone());
        return response;
      } catch (_) { return cached || Response.error(); }
    })());
  }
});
