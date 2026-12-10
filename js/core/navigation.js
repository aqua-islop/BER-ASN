    /**
     * 5. NAVIGASI HALAMAN UTAMA
     */
    function navigateTo(view) {
      const previousView = AppState.currentView;
      AppState.currentView = view;

      document.querySelectorAll('.nav-btn').forEach(btn => {
        const navTarget = btn.getAttribute('data-nav');
        const active = navTarget === view || (view === 'review' && navTarget === 'scores');
        btn.classList.toggle('bg-blue-600', active);
        btn.classList.toggle('text-white', active);
        btn.classList.toggle('shadow-md', active);
        btn.classList.toggle('text-slate-300', !active);
      });

      document.querySelectorAll('.mnav-btn').forEach(btn => {
        const navTarget = btn.getAttribute('data-mnav');
        const active = navTarget === view || (view === 'review' && navTarget === 'scores');
        btn.classList.toggle('text-blue-600', active);
        btn.classList.toggle('bg-blue-50', active);
        btn.classList.toggle('text-slate-500', !active);
      });

      renderCurrentView();
      window.scrollTo({ top: 0, behavior: 'smooth' });

      // Riwayat internal hanya dipasang saat meninggalkan dashboard.
      // Saat kembali manual ke dashboard, buang entri pengaman agar Back berikutnya
      // langsung menjadi aksi native Android/browser.
      if (view !== 'dashboard') {
        if (!isHandlingAppPopState) armBackNavigationGuard();
      } else if (
        previousView !== 'dashboard' &&
        !isHandlingAppPopState &&
        history.state?.berasnBackGuard === true
      ) {
        history.back();
      }
    }

    function renderCurrentView() {
      const container = document.getElementById('app-content');
      if (!container) return;

      try {
        switch (AppState.currentView) {
          case 'packages':
            container.innerHTML = renderPackagesView();
            setupPackagesSwipe();
            break;
          case 'upload':
            container.innerHTML = renderUploadView();
            setupUploadSwipe();
            setupDropzone();
            break;
          case 'scores':
            container.innerHTML = renderScoresView();
            setupScoresSwipe();
            break;
          case 'review':
            container.innerHTML = renderReviewView();
            break;
          case 'dashboard':
          default:
            container.innerHTML = renderDashboardView();
            break;
        }
      } catch (err) {
        console.error('Render error:', err);
        container.innerHTML = `<div class="p-4 bg-rose-50 text-rose-800 text-sm">Terjadi kendala saat menampilkan halaman: ${escapeHtml(err.message)}</div>`;
      }
    }
