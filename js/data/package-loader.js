/**
 * Katalog metadata paket dimuat saat aplikasi dibuka.
 * Payload tiap paket baru dimuat ketika pengguna menekan Unduh.
 */
const PACKAGE_MANIFEST_URL = new URL('./packages.json', document.currentScript.src);
let BUILTIN_PACKAGE_CATALOG = [];
const builtinPackageLoads = new Map();
const deletedBuiltinPackageIds = new Set();

async function loadBuiltinPackagesFromManifest() {
  try {
    const response = await fetch(PACKAGE_MANIFEST_URL.href, { cache: 'no-store' });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const manifest = await response.json();
    if (!manifest || !Array.isArray(manifest.packages)) throw new Error('Format katalog tidak valid');
    BUILTIN_PACKAGE_CATALOG = manifest.packages.filter(item =>
      item && typeof item.id === 'string' &&
      typeof item.file === 'string' && /^[a-zA-Z0-9_-]+\.js$/.test(item.file)
    );
  } catch (error) {
    console.warn('BER-ASN: katalog paket tidak dapat dimuat.', error);
    BUILTIN_PACKAGE_CATALOG = [];
  }
}

async function cacheBuiltinPackageScript(entry) {
  if (!('caches' in window)) return;
  const url = new URL(entry.file, PACKAGE_MANIFEST_URL).href;
  try {
    // Cache langsung dari halaman agar kompatibel dengan service worker versi lama.
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const appVersion = document.querySelector('meta[name="app-version"]')?.content || 'legacy';
    const cache = await caches.open('berasn-app-' + appVersion);
    await cache.put(url, response.clone());
  } catch (error) {
    // Script yang baru dimuat tetap tersimpan di IndexedDB; cache tambahan dicoba lagi nanti.
    console.warn('BER-ASN: cache offline tambahan paket belum berhasil.', error);
  }
}

function getBuiltinPackageCatalog() {
  return BUILTIN_PACKAGE_CATALOG.slice();
}

function isBuiltinPackageId(id) {
  return BUILTIN_PACKAGE_CATALOG.some(item => item.id === id);
}

async function loadBuiltinPackageById(id) {
  const entry = BUILTIN_PACKAGE_CATALOG.find(item => item.id === id);
  if (!entry) throw new Error('Paket tidak ditemukan di katalog.');
  const existing = AppState.packages.find(pkg => pkg.id === id);
  if (existing) return existing;
  if (deletedBuiltinPackageIds.has(id)) {
    if (!navigator.onLine) throw new Error('Paket sudah dihapus. Sambungkan internet untuk mengunduhnya kembali.');
    const url = new URL(entry.file, PACKAGE_MANIFEST_URL).href;
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) throw new Error('Gagal mengunduh ulang data paket.');
    try {
      const version = document.querySelector('meta[name="app-version"]')?.content || 'legacy';
      const cache = await caches.open('berasn-app-' + version);
      await cache.put(url, response.clone());
    } catch (error) { console.warn('BER-ASN: cache paket tidak tersedia.', error); }
    const loaded = getBuiltinPackages().find(pkg => pkg.id === id);
    if (!loaded) throw new Error('Data paket belum tersedia. Muat ulang aplikasi dan coba lagi.');
    deletedBuiltinPackageIds.delete(id);
    AppState.packages.push(loaded);
    await savePackagesToStorage();
    return loaded;
  }
  if (builtinPackageLoads.has(id)) return builtinPackageLoads.get(id);

  // Restore a payload already evaluated in this page, while refilling Cache Storage.
  const alreadyLoaded = getBuiltinPackages().find(pkg => pkg.id === id);
  if (alreadyLoaded) {
    // Objek masih tersedia di memori; cache tambahan diperbarui jika koneksi memungkinkan.
    await cacheBuiltinPackageScript(entry);
    AppState.packages.push(alreadyLoaded);
    await savePackagesToStorage();
    return alreadyLoaded;
  }

  const task = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL(entry.file, PACKAGE_MANIFEST_URL).href;
    script.onload = async () => {
      const pkg = getBuiltinPackages().find(item => item.id === id);
      if (!pkg) {
        reject(new Error('Data paket tidak cocok dengan metadata katalog.'));
        return;
      }
      await cacheBuiltinPackageScript(entry);
      AppState.packages.push(pkg);
      Promise.resolve(savePackagesToStorage()).then(() => resolve(pkg)).catch(reject);
    };
    script.onerror = () => reject(new Error('Gagal mengunduh data paket. Periksa koneksi internet.'));
    document.head.appendChild(script);
  }).finally(() => builtinPackageLoads.delete(id));

  builtinPackageLoads.set(id, task);
  return task;
}

async function migrateLegacyBuiltinPackages() {
  if (!('caches' in window)) return;
  for (const entry of BUILTIN_PACKAGE_CATALOG) {
    if (AppState.packages.some(pkg => pkg.id === entry.id)) continue;
    const url = new URL(entry.file, PACKAGE_MANIFEST_URL).href;
    let cached = false;
    try { cached = Boolean(await caches.match(url)); } catch (_) {}
    if (!cached) continue;
    try {
      await loadBuiltinPackageById(entry.id);
      console.info('BER-ASN: paket bawaan lama dipertahankan:', entry.id);
    } catch (error) {
      console.warn('BER-ASN: migrasi paket bawaan tertunda:', entry.id, error);
    }
  }
}

async function removeBuiltinPackagePayload(id) {
  const entry = BUILTIN_PACKAGE_CATALOG.find(item => item.id === id);
  if (!entry || !('caches' in window)) return;
  const payloadUrl = new URL(entry.file, PACKAGE_MANIFEST_URL).href;
  deletedBuiltinPackageIds.add(id);
  try {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('berasn-app-')).map(async name => {
      const cache = await caches.open(name);
      await cache.delete(payloadUrl);
    }));
  } catch (error) {
    console.warn('BER-ASN: cache paket tidak dapat dibersihkan; data utama sudah dihapus dari penyimpanan paket.', error);
  }
}
