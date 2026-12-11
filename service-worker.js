/* BER-ASN PWA Service Worker */
const APP_VERSION = '2026.12.11.2';
const CACHE_NAME = `berasn-app-${APP_VERSION}`;
const SCOPE_URL = self.registration.scope;
const INDEX_URL = new URL('index.html', SCOPE_URL).href;
const VERSION_URL = new URL('version.json', SCOPE_URL).href;
const MANIFEST_URL = new URL('js/data/packages.json', SCOPE_URL).href;

const ASSET_PATHS = [
  'css/style.css',
  'js/tailwind-config.js',
  'js/core/config.js',
  'js/data/registry.js',
  'js/data/package-loader.js',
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
  MANIFEST_URL,
  new URL('icons/icon-192.png', SCOPE_URL).href,
  new URL('icons/icon-512.png', SCOPE_URL).href,
  VERSION_URL
];

function cleanUrl(value) {
  const url = new URL(value);
  url.search = '';
  url.hash = '';
  return url.href;
}

async function getManifestPackageUrls(cacheManifestResponse = null) {
  let response = cacheManifestResponse;
  if (!response) response = await fetch(MANIFEST_URL, { cache: 'no-store' });
  if (!response || !response.ok) throw new Error('Manifest paket tidak tersedia');
  const manifest = await response.clone().json();
  if (!manifest || !Array.isArray(manifest.packages)) throw new Error('Format manifest paket tidak valid');

  const files = [...new Set(manifest.packages)].filter(file =>
    typeof file === 'string' && /^[a-zA-Z0-9_-]+\.js$/.test(file)
  );
  return files.map(file => new URL('js/data/' + file, SCOPE_URL).href);
}

async function fetchFresh(url) {
  const response = await fetch(url + (url.includes('?') ? '&' : '?') + 'refresh=' + Date.now(), { cache: 'no-store' });
  if (!response.ok) throw new Error('Gagal mengambil ' + url + ' (' + response.status + ')');
  return response;
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    for (const url of SHELL_URLS) {
      try {
        const response = await fetchFresh(url);
        await cache.put(cleanUrl(url), response.clone());
      } catch (error) {
        // File opsional dapat terisi pada kunjungan online berikutnya.
        console.warn('BER-ASN cache install:', url, error);
      }
    }

    try {
      const manifestResponse = await fetchFresh(MANIFEST_URL);
      await cache.put(MANIFEST_URL, manifestResponse.clone());
    } catch (error) {
      console.warn('BER-ASN: katalog paket belum tersimpan.', error);
    }

    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    const current = await caches.open(CACHE_NAME);
    // Preserve downloaded package scripts while replacing the old app shell cache.
    for (const name of names.filter(item => item.startsWith('berasn-app-') && item !== CACHE_NAME)) {
      const oldCache = await caches.open(name);
      for (const request of await oldCache.keys()) {
        const url = new URL(request.url);
        if (url.pathname.includes('/js/data/') && url.pathname.endsWith('.js')) {
          if (!(await current.match(request))) {
            const response = await oldCache.match(request);
            if (response) await current.put(request, response);
          }
        }
      }
      await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data?.type === 'BERASN_GET_VERSION') {
    event.ports?.[0]?.postMessage({ ok: true, version: APP_VERSION });
    return;
  }
  if (event.data?.type === 'BERASN_CACHE_PACKAGE') {
    const port = event.ports?.[0];
    event.waitUntil((async () => {
      try {
        const url = new URL(event.data.url, SCOPE_URL);
        if (url.origin !== self.location.origin || !url.pathname.startsWith(new URL('js/data/', SCOPE_URL).pathname)) throw new Error('URL paket tidak valid');
        const response = await fetchFresh(url.href);
        const cache = await caches.open(CACHE_NAME);
        await cache.put(cleanUrl(url.href), response.clone());
        port?.postMessage({ ok: true });
      } catch (error) {
        port?.postMessage({ ok: false, message: String(error) });
      }
    })());
    return;
  }
  if (event.data?.type !== 'BERASN_APPLY_UPDATE') return;
  const port = event.ports?.[0];

  event.waitUntil((async () => {
    try {
      const cache = await caches.open(CACHE_NAME);
      const [pageResponse, versionResponse, manifestResponse] = await Promise.all([
        fetchFresh(INDEX_URL),
        fetchFresh(VERSION_URL),
        fetchFresh(MANIFEST_URL)
      ]);
      const versionInfo = await versionResponse.clone().json();
      if (String(versionInfo.version) !== String(event.data.version)) throw new Error('Version mismatch');

      const allAssetUrls = ASSET_PATHS.map(path => new URL(path, SCOPE_URL).href);
      const assetResponses = await Promise.all(allAssetUrls.map(async url => [url, await fetchFresh(url)]));

      // Simpan aset hanya setelah seluruh aset inti dan paket baru berhasil diunduh.
      for (const [url, response] of assetResponses) await cache.put(url, response.clone());
      await cache.put(MANIFEST_URL, manifestResponse.clone());
      await cache.put(INDEX_URL, pageResponse.clone());
      await cache.put(SCOPE_URL, pageResponse.clone());
      await cache.put(VERSION_URL, versionResponse.clone());

      port?.postMessage({ ok: true, version: versionInfo.version });
    } catch (error) {
      port?.postMessage({ ok: false, message: String(error) });
    }
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    const clean = cleanUrl(request.url);

    if (clean === VERSION_URL || clean === MANIFEST_URL) {
      event.respondWith((async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const fresh = await fetch(request, { cache: 'no-store' });
          if (fresh.ok) {
            await cache.put(clean, fresh.clone());
            return fresh;
          }
        } catch (_) {}
        return (await cache.match(clean)) || Response.error();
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
          if (fresh.ok) {
            await cache.put(INDEX_URL, fresh.clone());
            return fresh;
          }
          return fresh;
        } catch (_) {
          return Response.error();
        }
      })());
      return;
    }

    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(clean);
      try {
        const fresh = await fetch(request);
        if (fresh.ok) {
          await cache.put(clean, fresh.clone());
          return fresh;
        }
        return cached || fresh;
      } catch (_) {
        return cached || Response.error();
      }
    })());
    return;
  }

  if (['cdn.tailwindcss.com', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'].includes(url.hostname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      try {
        const response = await fetch(request);
        if (response && (response.ok || response.type === 'opaque')) await cache.put(request, response.clone());
        return response;
      } catch (_) {
        return cached || Response.error();
      }
    })());
  }
});
