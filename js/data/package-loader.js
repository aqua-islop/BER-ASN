/**
 * Katalog metadata paket dimuat saat aplikasi dibuka.
 * Payload tiap paket baru dimuat ketika pengguna menekan Unduh.
 */
const PACKAGE_MANIFEST_URL = new URL('./packages.json', document.currentScript.src);
let BUILTIN_PACKAGE_CATALOG = [];
const builtinPackageLoads = new Map();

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
  if (!('serviceWorker' in navigator)) return;
  try {
    const registration = await navigator.serviceWorker.ready;
    if (!registration.active) return;
    await new Promise((resolve, reject) => {
      const channel = new MessageChannel();
      channel.port1.onmessage = event => {
        if (event.data && event.data.ok) resolve();
        else reject(new Error('Cache paket gagal disimpan.'));
      };
      registration.active.postMessage({
        type: 'BERASN_CACHE_PACKAGE',
        url: new URL(entry.file, PACKAGE_MANIFEST_URL).href
      }, [channel.port2]);
    });
  } catch (error) {
    console.warn('BER-ASN: paket tersimpan di penyimpanan lokal, cache offline tambahan gagal.', error);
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
  if (builtinPackageLoads.has(id)) return builtinPackageLoads.get(id);

  // Restore a payload already evaluated in this page, while refilling Cache Storage.
  const alreadyLoaded = getBuiltinPackages().find(pkg => pkg.id === id);
  if (alreadyLoaded) {
    const response = await fetch(new URL(entry.file, PACKAGE_MANIFEST_URL).href, { cache: 'no-store' });
    if (!response.ok) throw new Error('Gagal mengunduh ulang data paket.');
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

async function removeBuiltinPackagePayload(id) {
  const entry = BUILTIN_PACKAGE_CATALOG.find(item => item.id === id);
  if (!entry || !('caches' in window)) return;
  const payloadUrl = new URL(entry.file, PACKAGE_MANIFEST_URL).href;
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
