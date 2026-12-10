    /**
     * 11. MODAL PEMILIHAN MODE UJIAN SKD / SKB & PENAMPIL HTML INTERAKTIF
     */
    function selectSkdStartMode(mode) {
      AppState.selectedSkdStartMode = mode;
      document.querySelectorAll('.skd-mode-btn').forEach(btn => {
        const isMatch = btn.getAttribute('data-mode') === mode;
        btn.classList.toggle('border-blue-500', isMatch);
        btn.classList.toggle('bg-blue-100', isMatch);
        btn.classList.toggle('border-slate-200', !isMatch);
        btn.classList.toggle('bg-white', !isMatch);
        btn.classList.toggle('hover:bg-blue-50', !isMatch);
      });
    }

    function openStartExamModal(pkgId) {
      const pkg = AppState.packages.find(p => p.id === pkgId);
      if (!pkg) return;

      if (pkg.rawHtml) {
        openHtmlExamViewer(pkg.id);
        return;
      }

      const examType = getPackageExamType(pkg);
      if (examType === 'SKB') {
        openModal(
          'Mulai Simulasi SKB',
          `
            <div class="space-y-3">
              <p class="text-sm text-slate-700">Anda akan mengerjakan paket <strong>${escapeHtml(pkg.title)}</strong> (${pkg.questions.length} soal).</p>
              <div class="p-3 bg-teal-50 text-xs text-teal-900">
                Durasi Pengerjaan: <strong>${formatDurationHours(pkg.durationMinutes || 90)}</strong> / Sistem Penilaian Benar +5, Salah 0.
              </div>
            </div>
          `,
          [
            { label: 'Batal' },
            {
              label: 'Mulai Ujian Sekarang',
              className: 'px-4 py-2 text-xs sm:text-sm font-bold bg-teal-600 text-white hover:bg-teal-700 transition',
              onClick: () => startExamSession(pkg.id, 'FULL')
            }
          ]
        );
        return;
      }

      AppState.selectedSkdStartMode = 'FULL';
      openModal(
        'Pilih Mode Simulasi SKD',
        `
          <div class="space-y-2.5">
            <p class="text-xs text-slate-500 mb-2">Paket: <strong>${escapeHtml(pkg.title)}</strong></p>

            <button type="button" data-mode="FULL" onclick="selectSkdStartMode('FULL')" class="skd-mode-btn w-full p-3 border-2 border-blue-500 bg-blue-100 text-left transition">
              <div class="font-bold text-xs sm:text-sm text-slate-900">Simulasi SKD Lengkap (110 Soal)</div>
              <div class="text-xs text-slate-600">TWK + TIU + TKP / Durasi 1 jam 40 menit</div>
            </button>

            <div class="grid grid-cols-3 gap-2">
              <button type="button" data-mode="TWK" onclick="selectSkdStartMode('TWK')" class="skd-mode-btn p-2.5 border-2 border-slate-200 bg-white hover:bg-blue-50 text-center transition">
                <div class="font-bold text-xs text-blue-700">Fokus TWK</div>
                <div class="text-[11px] text-slate-500">30 Menit</div>
              </button>
              <button type="button" data-mode="TIU" onclick="selectSkdStartMode('TIU')" class="skd-mode-btn p-2.5 border-2 border-slate-200 bg-white hover:bg-blue-50 text-center transition">
                <div class="font-bold text-xs text-indigo-700">Fokus TIU</div>
                <div class="text-[11px] text-slate-500">35 Menit</div>
              </button>
              <button type="button" data-mode="TKP" onclick="selectSkdStartMode('TKP')" class="skd-mode-btn p-2.5 border-2 border-slate-200 bg-white hover:bg-blue-50 text-center transition">
                <div class="font-bold text-xs text-purple-700">Fokus TKP</div>
                <div class="text-[11px] text-slate-500">35 Menit</div>
              </button>
            </div>
          </div>
        `,
        [
          { label: 'Batal' },
          {
            label: 'Mulai Ujian',
            className: 'px-4 py-2 text-xs sm:text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 transition',
            onClick: () => startExamSession(pkg.id, AppState.selectedSkdStartMode || 'FULL')
          }
        ]
      );
    }

    function openHtmlExamViewer(pkgId) {
      const pkg = AppState.packages.find(p => p.id === pkgId);
      if (!pkg || !pkg.rawHtml) return;

      AppState.activeHtmlPackageId = pkg.id;
      const overlay = document.getElementById('html-viewer-overlay');
      const titleEl = document.getElementById('html-viewer-title');
      const iframe = document.getElementById('html-exam-iframe');

      if (titleEl) titleEl.textContent = pkg.title;
      if (iframe) iframe.srcdoc = pkg.rawHtml;
      if (overlay) overlay.classList.remove('hidden');
    }

    function closeHtmlExamViewer() {
      const overlay = document.getElementById('html-viewer-overlay');
      const iframe = document.getElementById('html-exam-iframe');
      if (overlay) overlay.classList.add('hidden');
      if (iframe) iframe.srcdoc = '';
      AppState.activeHtmlPackageId = null;
    }

    function finishHtmlExamAndRecordScore() {
      const pkg = AppState.packages.find(p => p.id === AppState.activeHtmlPackageId);
      const examType = getPackageExamType(pkg);
      const pkgTitle = pkg ? pkg.title : 'Ujian HTML Interaktif';
      closeHtmlExamViewer();
      openManualScoreModal(examType);
      setTimeout(() => {
        const input = document.getElementById('manual-pkg-title');
        if (input) input.value = pkgTitle;
      }, 40);
    }
