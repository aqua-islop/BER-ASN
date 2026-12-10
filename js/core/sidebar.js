    /**
     * SIDEBAR KIRI (tablet & PC): bisa disembunyikan/ditampilkan.
     * - >= 1024px (PC, tablet landscape): sidebar mendorong konten.
     * - 768-1023px (tablet portrait): sidebar menimpa konten + scrim gelap.
     * - < 768px (HP): tidak dipakai, tetap bottom navigation.
     * Wallpaper tidak ikut berubah ukuran (selalu layar penuh).
     */
    const SIDEBAR_STORAGE_KEY = 'berasn_sidebar_open_v1';
    const SIDEBAR_PUSH_MIN_WIDTH = 1024;
    const SIDEBAR_MIN_WIDTH = 768;

    function sidebarSavedPreference() {
      try {
        const v = localStorage.getItem(SIDEBAR_STORAGE_KEY);
        return v === '1' ? true : v === '0' ? false : null;
      } catch (_) { return null; }
    }

    function sidebarDefaultOpen() {
      return window.innerWidth >= SIDEBAR_PUSH_MIN_WIDTH;
    }

    function applySidebarState(open) {
      const wide = window.innerWidth >= SIDEBAR_MIN_WIDTH;
      const overlayMode = wide && window.innerWidth < SIDEBAR_PUSH_MIN_WIDTH;
      const body = document.body;
      body.classList.toggle('sidebar-open', Boolean(open));

      const scrim = document.getElementById('sidebar-scrim');
      if (scrim) scrim.classList.toggle('hidden', !(open && overlayMode));

      const handle = document.getElementById('sidebar-open-btn');
      if (handle) {
        handle.classList.toggle('hidden', open || !wide);
        handle.classList.toggle('flex', !open && wide);
      }
    }

    function setSidebarOpen(open, persist = true) {
      applySidebarState(open);
      if (persist) {
        try { localStorage.setItem(SIDEBAR_STORAGE_KEY, open ? '1' : '0'); } catch (_) {}
      }
    }

    function isSidebarOpen() {
      return document.body.classList.contains('sidebar-open');
    }

    function initSidebar() {
      const saved = sidebarSavedPreference();
      // Tablet portrait selalu mulai tertutup (overlay) agar konten tidak sempit.
      const startOpen = window.innerWidth < SIDEBAR_PUSH_MIN_WIDTH
        ? false
        : (saved === null ? sidebarDefaultOpen() : saved);
      applySidebarState(startOpen);

      // Pilih menu di mode overlay -> tutup otomatis.
      document.querySelectorAll('#desktop-sidebar .nav-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          if (window.innerWidth < SIDEBAR_PUSH_MIN_WIDTH) setSidebarOpen(false, false);
        });
      });

      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && isSidebarOpen() && window.innerWidth < SIDEBAR_PUSH_MIN_WIDTH) {
          setSidebarOpen(false, false);
        }
      });

      // Rotasi / resize: sesuaikan mode tanpa menimpa pilihan tersimpan.
      let lastWide = window.innerWidth >= SIDEBAR_PUSH_MIN_WIDTH;
      window.addEventListener('resize', () => {
        const nowWide = window.innerWidth >= SIDEBAR_PUSH_MIN_WIDTH;
        if (nowWide !== lastWide) {
          lastWide = nowWide;
          const pref = sidebarSavedPreference();
          applySidebarState(nowWide ? (pref === null ? true : pref) : false);
        } else {
          applySidebarState(isSidebarOpen());
        }
      });
    }

    initSidebar();
