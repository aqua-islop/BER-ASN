/**
 * REGISTRI PAKET SOAL BAWAAN
 *
 * Paket utama: js/data/default-package.js (DEFAULT_PACKAGE).
 * Paket tambahan dimuat otomatis dari js/data/packages.json oleh package-loader.js.
 *
 * Untuk menambah, mengganti nama, atau menghapus paket bawaan:
 * 1. Tambahkan/edit/hapus file paket di folder js/data/.
 * 2. Perbarui daftar nama file pada js/data/packages.json.
 * 3. Pertahankan ID paket agar progres/riwayat yang terkait tidak terputus.
 *
 * Perubahan paket saja tidak memerlukan kenaikan versi aplikasi.
 * Perubahan UI, logika aplikasi, atau loader/service worker tetap memerlukan
 * pembaruan versi aplikasi.
 */
const EXTRA_BUILTIN_PACKAGES = [];

function getBuiltinPackages() {
  return [DEFAULT_PACKAGE, ...EXTRA_BUILTIN_PACKAGES];
}
