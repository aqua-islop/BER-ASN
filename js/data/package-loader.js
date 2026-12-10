/**
 * Memuat paket bawaan tambahan berdasarkan js/data/packages.json.
 * Dipanggil sebelum loadAppStorage() agar paket tersedia saat rekonsiliasi data.
 */
async function loadBuiltinPackagesFromManifest() {
  const manifestUrl = new URL('./data/packages.json', document.currentScript?.src || location.href);
  let manifest;

  try {
    const response = await fetch(manifestUrl, { cache: 'no-store' });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    manifest = await response.json();
  } catch (error) {
    console.warn('BER-ASN: manifest paket tidak dapat dimuat; memakai paket bawaan yang sudah tersedia.', error);
    return;
  }

  if (!manifest || !Array.isArray(manifest.packages)) {
    console.warn('BER-ASN: format packages.json tidak valid.');
    return;
  }

  const loaded = new Set();
  for (const file of manifest.packages) {
    if (typeof file !== 'string' || !/^[a-zA-Z0-9_-]+\.js$/.test(file)) {
      console.warn('BER-ASN: nama file paket tidak valid, dilewati:', file);
      continue;
    }
    if (loaded.has(file)) continue;
    loaded.add(file);

    try {
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = new URL('./data/' + file, manifestUrl).href;
        script.onload = resolve;
        script.onerror = () => reject(new Error('Gagal memuat ' + file));
        document.head.appendChild(script);
      });
    } catch (error) {
      console.warn('BER-ASN: paket tambahan gagal dimuat:', file, error);
    }
  }
}
