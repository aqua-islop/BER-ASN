    /**
     * 3. PENYIMPANAN PERMANEN (INDEXEDDB + LOCALSTORAGE FALLBACK)
     */
    const DB_NAME = 'SimulasiCPNS_2026_DB';
    const DB_STORE = 'appdata';

    function openAppDatabase() {
      return new Promise((resolve, reject) => {
        if (!window.indexedDB) {
          reject(new Error('IndexedDB tidak didukung'));
          return;
        }
        const request = indexedDB.open(DB_NAME, 1);
        request.onupgradeneeded = (event) => {
          const db = event.target.result;
          if (!db.objectStoreNames.contains(DB_STORE)) {
            db.createObjectStore(DB_STORE);
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    }

    async function dbGetItem(key) {
      try {
        const db = await openAppDatabase();
        return await new Promise((resolve, reject) => {
          const tx = db.transaction(DB_STORE, 'readonly');
          const store = tx.objectStore(DB_STORE);
          const req = store.get(key);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
      } catch (e) {
        try {
          const raw = localStorage.getItem(key);
          return raw ? JSON.parse(raw) : null;
        } catch (_) {
          return null;
        }
      }
    }

    async function dbSetItem(key, value) {
      try {
        const db = await openAppDatabase();
        await new Promise((resolve, reject) => {
          const tx = db.transaction(DB_STORE, 'readwrite');
          const store = tx.objectStore(DB_STORE);
          const req = store.put(value, key);
          req.onsuccess = () => resolve();
          req.onerror = () => reject(req.error);
        });
      } catch (e) {
        try {
          localStorage.setItem(key, JSON.stringify(value));
        } catch (lsErr) {
          console.warn('Penyimpanan lokal penuh:', lsErr);
        }
      }
    }

    async function loadAppStorage() {
      const savedPkgs = await dbGetItem('cpns_packages_v2');
      if (Array.isArray(savedPkgs) && savedPkgs.length > 0) {
        const builtinPkgs = getBuiltinPackages();
        const builtinIds = new Set(builtinPkgs.map(p => p.id));
        const customPkgs = savedPkgs.filter(p => p && !builtinIds.has(p.id));
        AppState.packages = [...builtinPkgs, ...customPkgs];
      } else {
        AppState.packages = getBuiltinPackages();
      }

      const savedScores = await dbGetItem('cpns_scores_v2');
      AppState.scoreHistory = Array.isArray(savedScores) ? savedScores : [];

      const savedPaused = await dbGetItem('cpns_paused_exam_v1');
      AppState.pausedExam = (savedPaused && Array.isArray(savedPaused.questions) && savedPaused.questions.length > 0)
        ? savedPaused
        : null;

      const savedThemeBg = await dbGetItem('cpns_theme_bg_v1');
      AppState.themeBgImage = typeof savedThemeBg === 'string' && savedThemeBg.startsWith('data:image')
        ? savedThemeBg
        : null;
      applyThemeBackground();

      const savedGlassBorders = await dbGetItem('cpns_glass_border_v1');
      AppState.glassBorders = Boolean(savedGlassBorders);
      applyGlassBorders();

      updateSidebarCounters();
    }

    async function savePackagesToStorage() {
      await dbSetItem('cpns_packages_v2', AppState.packages);
      updateSidebarCounters();
    }

    async function saveScoresToStorage() {
      await dbSetItem('cpns_scores_v2', AppState.scoreHistory);
      updateSidebarCounters();
    }

    async function savePausedExamToStorage() {
      await dbSetItem('cpns_paused_exam_v1', AppState.pausedExam);
    }

    async function saveThemeBackgroundToStorage() {
      await dbSetItem('cpns_theme_bg_v1', AppState.themeBgImage);
      applyThemeBackground();
    }

    async function saveGlassBordersToStorage() {
      await dbSetItem('cpns_glass_border_v1', AppState.glassBorders);
      applyGlassBorders();
    }

    function applyGlassBorders() {
      if (document.body) {
        document.body.classList.toggle('glass-borders-on', Boolean(AppState.glassBorders));
      }
    }

    async function toggleGlassBorders() {
      AppState.glassBorders = !AppState.glassBorders;
      await saveGlassBordersToStorage();
      showToast(
        AppState.glassBorders
          ? 'Efek border buram transparan diaktifkan (ON).'
          : 'Efek border buram transparan dinonaktifkan (OFF).',
        'info'
      );
      renderCurrentView();
    }

    function applyThemeBackground() {
      const mainBg = document.getElementById('custom-theme-bg-main');
      const examBg = document.getElementById('custom-theme-bg-exam');
      const imgUrl = AppState.themeBgImage;

      [mainBg, examBg].forEach(el => {
        if (!el) return;
        if (imgUrl) {
          el.style.backgroundImage = `url("${imgUrl}")`;
          el.classList.remove('hidden');
        } else {
          el.style.backgroundImage = '';
          el.classList.add('hidden');
        }
      });
    }

    function updateSidebarCounters() {
      const pkgBadge = document.getElementById('sidebar-pkg-count');
      const scoreBadge = document.getElementById('sidebar-score-count');
      if (pkgBadge) pkgBadge.textContent = AppState.packages.length;
      if (scoreBadge) scoreBadge.textContent = AppState.scoreHistory.length;
    }
