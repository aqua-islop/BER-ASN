    /**
     * 13. INISIALISASI APLIKASI SAAT HALAMAN DIMUAT
     */
    async function initApp() {
      try {
        await loadBuiltinPackagesFromManifest();
        await loadAppStorage();
        await migrateLegacyBuiltinPackages();
      } catch (err) {
        console.error('Init storage error:', err);
        AppState.packages = getBuiltinPackages();
      }
      navigateTo('dashboard');
    }

    // BER-ASN: kendali tombol Back Android/browser.
    let isHandlingAppPopState = false;

    function handleAppBackNavigation() {
      const modal = document.getElementById('custom-modal');
      if (modal && !modal.classList.contains('hidden')) {
        closeModal();
        return;
      }

      const examOverlay = document.getElementById('exam-overlay');
      if (examOverlay && !examOverlay.classList.contains('hidden')) {
        // Tetap gunakan dialog keluar/jeda yang sama dengan tombol X ujian.
        confirmExitExam();
        return;
      }

      // Urutan pembahasan: Pembahasan -> Riwayat Skor -> Dashboard.
      if (AppState.currentView === 'review') {
        navigateTo('scores');
        return;
      }

      if (AppState.currentView !== 'dashboard') {
        navigateTo('dashboard');
      }
      // Di dashboard tanpa dialog, Back dibiarkan ke perilaku native Android/browser.
    }

    function armBackNavigationGuard(force = false) {
      try {
        if (force || !history.state || history.state.berasnBackGuard !== true) {
          history.pushState({ berasnBackGuard: true }, '', location.href);
        }
      } catch (error) {
        console.warn('BER-ASN back navigation:', error);
      }
    }

    // Jangan pasang entri history saat aplikasi baru dibuka di dashboard.
    // Entri hanya dibuat ketika pengguna masuk ke halaman/modal/ujian internal.
    window.addEventListener('popstate', () => {
      isHandlingAppPopState = true;
      try {
        handleAppBackNavigation();
      } finally {
        isHandlingAppPopState = false;

        const modal = document.getElementById('custom-modal');
        const modalOpen = !!modal && !modal.classList.contains('hidden');
        const examOverlay = document.getElementById('exam-overlay');
        const examOpen = !!examOverlay && !examOverlay.classList.contains('hidden');
        const stillInsideApp = AppState.currentView !== 'dashboard' || modalOpen || examOpen;

        // Pasang ulang hanya jika setelah Back pengguna masih berada di dalam
        // halaman/modal/ujian. Jangan tinggalkan entri tersembunyi di dashboard.
        if (stillInsideApp) armBackNavigationGuard();
      }
    });

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initApp);
    } else {
      initApp();
    }
