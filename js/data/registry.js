    /**
     * REGISTRI PAKET SOAL BAWAAN TAMBAHAN
     *
     * Paket bawaan utama ada di js/data/default-package.js (DEFAULT_PACKAGE).
     * Paket bawaan lain didaftarkan di sini lewat EXTRA_BUILTIN_PACKAGES, sehingga
     * otomatis masuk ke Bank Soal setiap aplikasi dibuka (tanpa perlu diunggah lagi,
     * dan ikut terbawa saat aplikasi dibungkus menjadi APK).
     *
     * Cara menambah paket baru:
     *   1. Buat file js/data/<nama-paket>.js berisi const objek paket (isDefault: true,
     *      id unik) dan di akhir file panggil: EXTRA_BUILTIN_PACKAGES.push(<objekPaket>);
     *   2. Tambahkan <script src="./js/data/<nama-paket>.js"> di index.html
     *      (setelah registry.js dan sebelum js/core/state.js).
     *   3. Tambahkan path file itu ke ASSET_PATHS di service-worker.js.
     *   4. Naikkan versi di index.html, version.json, dan service-worker.js.
     */
    const EXTRA_BUILTIN_PACKAGES = [];

    function getBuiltinPackages() {
      return [DEFAULT_PACKAGE, ...EXTRA_BUILTIN_PACKAGES];
    }
