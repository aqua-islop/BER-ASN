    /**
     * 6. VIEW 1: BERANDA DASHBOARD UTAMA (RATA-RATA NILAI, GRAFIK, PROGRES TERJEDA, & GANTI TEMA)
     */
    function openPackagesWithTab(tab) {
      AppState.packagesTab = tab === 'SKB' ? 'SKB' : 'SKD';
      navigateTo('packages');
    }

    function openScoresWithTab(tab) {
      AppState.scoresTab = tab === 'SKB' ? 'SKB' : 'SKD';
      navigateTo('scores');
    }

    function renderMiniScoreChart(attempts, maxScore, strokeColor, fillColor, emptyText) {
      if (!attempts || attempts.length === 0) {
        return `
          <div class="bg-slate-50/90 border border-dashed border-slate-200 px-3 py-3 text-center text-xs text-slate-400">
            ${escapeHtml(emptyText)}
          </div>
        `;
      }

      const recent = attempts.slice(-8);
      const width = 320;
      const height = 74;
      const padX = 16;
      const padTop = 16;
      const padBottom = 14;
      const usableW = width - padX * 2;
      const usableH = height - padTop - padBottom;

      const points = recent.map((item, idx) => {
        const x = recent.length === 1
          ? width / 2
          : padX + (idx / (recent.length - 1)) * usableW;
        const ratio = Math.max(0, Math.min(1, (Number(item.total) || 0) / maxScore));
        const y = padTop + (1 - ratio) * usableH;
        return { x, y, total: item.total, label: item.date || `#${idx + 1}` };
      });

      const polylineStr = points.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      const areaStr = recent.length > 1
        ? `${points[0].x.toFixed(1)},${height - padBottom} ${polylineStr} ${points[points.length - 1].x.toFixed(1)},${height - padBottom}`
        : '';

      return `
        <div class="bg-slate-50/80 px-2.5 py-2">
          <div class="flex items-center justify-between text-[11px] text-slate-500 mb-1">
            <span class="font-bold">Grafik Perkembangan Skor (${recent.length} Sesi Terakhir)</span>
            <span>Skala 0 – ${maxScore}</span>
          </div>
          <svg viewBox="0 0 ${width} ${height}" class="w-full h-16 overflow-visible">
            <line x1="${padX}" y1="${padTop}" x2="${width - padX}" y2="${padTop}" stroke="#E2DED2" stroke-dasharray="3 3" stroke-width="1"/>
            <line x1="${padX}" y1="${padTop + usableH / 2}" x2="${width - padX}" y2="${padTop + usableH / 2}" stroke="#E2DED2" stroke-dasharray="3 3" stroke-width="1"/>
            <line x1="${padX}" y1="${height - padBottom}" x2="${width - padX}" y2="${height - padBottom}" stroke="#CDC8B9" stroke-width="1"/>
            ${areaStr ? `<polygon points="${areaStr}" fill="${fillColor}" />` : ''}
            ${recent.length > 1 ? `<polyline fill="none" stroke="${strokeColor}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${polylineStr}" />` : ''}
            ${points.map(p => `
              <g>
                <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.5" fill="#FCFBF8" stroke="${strokeColor}" stroke-width="2.2" />
                <text x="${p.x.toFixed(1)}" y="${Math.max(10, p.y - 6).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="800" fill="#2E2D25">${p.total}</text>
              </g>
            `).join('')}
          </svg>
        </div>
      `;
    }

    function renderPausedExamBanner() {
      const paused = AppState.pausedExam;
      if (!paused) return '';

      const answeredCount = Object.keys(paused.answers || {}).length;
      const totalQ = (paused.questions || []).length;
      const isSkb = (paused.examType || 'SKD') === 'SKB';

      return `
        <section class="bg-amber-50/95 px-3.5 py-3 sm:px-4 sm:py-3.5 shadow-xs space-y-2.5">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div class="min-w-0 space-y-0.5">
<h3 class="font-bold text-sm sm:text-base text-slate-900 truncate">${escapeHtml(paused.packageTitle)}</h3>
<p class="text-xs text-slate-700">Sesi ${escapeHtml(paused.examType || 'SKD')} terjeda, disimpan ${escapeHtml(paused.savedAt || '-')}. Terjawab <strong>${answeredCount}/${totalQ}</strong>, sisa waktu <strong>${formatSecondsClock(paused.secondsRemaining)}</strong>.</p>
</div>

            <div class="flex flex-wrap items-center gap-2 shrink-0">
              <button type="button" onclick="resumePausedExam()" class="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-2xs transition">
                Lanjutkan Progress
              </button>
              <button type="button" onclick="confirmFinishPausedExamFromDashboard()" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-2xs transition">
                Akhiri Sesi &amp; Simpan
              </button>
            </div>
          </div>
        </section>
      `;
    }

    function renderDashboardView() {
      // Hitung statistik SKD
      const skdPackages = AppState.packages.filter(p => getPackageExamType(p) === 'SKD');
      const skdTotalQuestions = skdPackages.reduce((acc, p) => acc + (p.questions ? p.questions.length : 0), 0);
      const skdAttempts = AppState.scoreHistory.filter(a => (a.examType || 'SKD') === 'SKD');
      const skdBestScore = skdAttempts.length ? Math.max(...skdAttempts.map(a => a.total)) : 0;
      const skdLatestScore = skdAttempts.length ? skdAttempts[skdAttempts.length - 1].total : 0;
      const skdAvgScore = skdAttempts.length
        ? (skdAttempts.reduce((sum, a) => sum + (Number(a.total) || 0), 0) / skdAttempts.length).toFixed(1)
        : 0;

      // Hitung statistik SKB
      const skbPackages = AppState.packages.filter(p => getPackageExamType(p) === 'SKB');
      const skbTotalQuestions = skbPackages.reduce((acc, p) => acc + (p.questions ? p.questions.length : 0), 0);
      const skbAttempts = AppState.scoreHistory.filter(a => (a.examType || 'SKD') === 'SKB');
      const skbBestScore = skbAttempts.length ? Math.max(...skbAttempts.map(a => a.total)) : 0;
      const skbLatestScore = skbAttempts.length ? skbAttempts[skbAttempts.length - 1].total : 0;
      const skbAvgScore = skbAttempts.length
        ? (skbAttempts.reduce((sum, a) => sum + (Number(a.total) || 0), 0) / skbAttempts.length).toFixed(1)
        : 0;

      const glassOn = Boolean(AppState.glassBorders);

      return `
        <div class="space-y-3 sm:space-y-4 animate-fade-in">
          <!-- Hero Banner Beranda (Border Putih) -->
          <header class="bg-white/95 text-slate-900 px-4 py-4 sm:px-6 sm:py-5 mb-1 sm:mb-2">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-6">
              <div class="min-w-0">
                <h2 class="text-xl sm:text-2xl font-bold tracking-tight leading-tight text-slate-900">Beranda</h2>
                <p class="text-xs sm:text-sm text-slate-600 leading-snug mt-1">
                  Latihan SKD dan SKB CPNS ala CAT, lengkap dengan catatan skor.
                </p>
              </div>

              <div class="grid grid-cols-2 gap-2 shrink-0 sm:w-auto">
                <button onclick="navigateTo('packages')" class="bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-xs sm:text-sm px-4 py-2.5 shadow-2xs transition flex items-center justify-center gap-1.5">
                  <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                  Mulai Simulasi
                </button>
                <button onclick="navigateTo('upload')" class="bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs sm:text-sm px-4 py-2.5 transition flex items-center justify-center gap-1.5">
                  <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/></svg>
                  Unggah Soal
                </button>
              </div>
            </div>
          </header>

          <!-- Notifikasi & Kontrol Sesi Ujian Terjeda -->
          ${renderPausedExamBanner()}

          <!-- BAGIAN ATAS: TRAY INFORMASI SKD (RATA-RATA & GRAFIK) -->
          <section class="bg-white/95 px-3 py-2.5 sm:px-4 sm:py-3 shadow-2xs space-y-2.5">
            <div class="flex items-center justify-between gap-2 pb-1.5">
              <div class="flex items-center gap-2 min-w-0">
                <h3 class="font-bold text-sm sm:text-base text-slate-900 truncate">Informasi SKD</h3>
                <span class="hidden md:inline text-xs text-slate-400 truncate">Seleksi Kompetensi Dasar (TWK, TIU, TKP)</span>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <button onclick="openScoresWithTab('SKD')" class="py-1 px-2.5 bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white font-bold text-[11px] sm:text-xs transition shadow-sm">
Skor
                </button>
              </div>
            </div>

            <dl class="grid grid-cols-2 sm:grid-cols-5 gap-1.5 sm:gap-2 items-stretch">
              <div class="bg-blue-50/50 px-2.5 py-2 flex flex-col justify-center">
<dt class="text-[11px] sm:text-xs text-slate-500 font-semibold leading-none">Paket Soal</dt>
<dd class="mt-1 flex items-baseline gap-1">
                  <span class="text-sm sm:text-base font-bold text-slate-900 leading-none">${skdPackages.length}</span>
                  <span class="text-[11px] font-bold text-blue-600">Paket (${skdTotalQuestions} soal)</span>
                </dd>
</div>

              <div class="bg-blue-50/50 px-2.5 py-2 flex flex-col justify-center">
<dt class="text-[11px] sm:text-xs text-slate-500 font-semibold leading-none">Tryout Selesai</dt>
<dd class="mt-1 flex items-baseline gap-1">
                  <span class="text-sm sm:text-base font-bold text-slate-900 leading-none">${skdAttempts.length}</span>
                  <span class="text-[11px] font-bold text-blue-600">Sesi</span>
                </dd>
</div>

              <div class="bg-blue-50/50 px-2.5 py-2 flex flex-col justify-center">
<dt class="text-[11px] sm:text-xs text-slate-500 font-semibold leading-none">Rata-rata Nilai</dt>
<dd class="mt-1 flex items-baseline gap-1">
                  <span class="text-sm sm:text-base font-bold text-indigo-600 leading-none">${skdAvgScore}</span>
                  <span class="text-[11px] font-semibold text-slate-400">/ 550</span>
                </dd>
</div>

              <div class="bg-blue-50/50 px-2.5 py-2 flex flex-col justify-center">
<dt class="text-[11px] sm:text-xs text-slate-500 font-semibold leading-none">Nilai Tertinggi</dt>
<dd class="mt-1 flex items-baseline gap-1">
                  <span class="text-sm sm:text-base font-bold text-blue-600 leading-none">${skdBestScore}</span>
                  <span class="text-[11px] font-semibold text-slate-400">/ 550</span>
                </dd>
</div>

              <div class="col-span-2 sm:col-span-1 bg-blue-50/50 px-2.5 py-2 flex flex-col justify-center">
<dt class="text-[11px] sm:text-xs text-slate-500 font-semibold leading-none">Nilai Terakhir</dt>
<dd class="mt-1 flex items-baseline gap-1">
                  <span class="text-sm sm:text-base font-bold text-blue-600 leading-none">${skdLatestScore}</span>
                  <span class="text-[11px] font-semibold text-slate-400">/ 550</span>
                </dd>
</div>
            </dl>

            ${renderMiniScoreChart(skdAttempts, 550, '#41648C', 'rgba(65, 100, 140, 0.12)', 'Grafik SKD muncul setelah satu sesi tryout selesai.')}
          </section>

          <!-- BAGIAN BAWAH: TRAY INFORMASI SKB (RATA-RATA & GRAFIK) -->
          <section class="bg-white/95 px-3 py-2.5 sm:px-4 sm:py-3 shadow-2xs space-y-2.5">
            <div class="flex items-center justify-between gap-2 pb-1.5">
              <div class="flex items-center gap-2 min-w-0">
                <h3 class="font-bold text-sm sm:text-base text-slate-900 truncate">Informasi SKB</h3>
                <span class="hidden md:inline text-xs text-slate-400 truncate">Seleksi Kompetensi Bidang Jabatan</span>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <button onclick="openScoresWithTab('SKB')" class="py-1 px-2.5 bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white font-bold text-[11px] sm:text-xs transition shadow-sm">
Skor
                </button>
              </div>
            </div>

            <dl class="grid grid-cols-2 sm:grid-cols-5 gap-1.5 sm:gap-2 items-stretch">
              <div class="bg-emerald-50/50 px-2.5 py-2 flex flex-col justify-center">
<dt class="text-[11px] sm:text-xs text-slate-500 font-semibold leading-none">Paket Soal</dt>
<dd class="mt-1 flex items-baseline gap-1">
                  <span class="text-sm sm:text-base font-bold text-slate-900 leading-none">${skbPackages.length}</span>
                  <span class="text-[11px] font-bold text-emerald-600">Paket (${skbTotalQuestions} soal)</span>
                </dd>
</div>

              <div class="bg-emerald-50/50 px-2.5 py-2 flex flex-col justify-center">
<dt class="text-[11px] sm:text-xs text-slate-500 font-semibold leading-none">Tryout Selesai</dt>
<dd class="mt-1 flex items-baseline gap-1">
                  <span class="text-sm sm:text-base font-bold text-slate-900 leading-none">${skbAttempts.length}</span>
                  <span class="text-[11px] font-bold text-emerald-600">Sesi</span>
                </dd>
</div>

              <div class="bg-emerald-50/50 px-2.5 py-2 flex flex-col justify-center">
<dt class="text-[11px] sm:text-xs text-slate-500 font-semibold leading-none">Rata-rata Nilai</dt>
<dd class="mt-1 flex items-baseline gap-1">
                  <span class="text-sm sm:text-base font-bold text-teal-600 leading-none">${skbAvgScore}</span>
                  <span class="text-[11px] font-semibold text-slate-400">/ 500</span>
                </dd>
</div>

              <div class="bg-emerald-50/50 px-2.5 py-2 flex flex-col justify-center">
<dt class="text-[11px] sm:text-xs text-slate-500 font-semibold leading-none">Nilai Tertinggi</dt>
<dd class="mt-1 flex items-baseline gap-1">
                  <span class="text-sm sm:text-base font-bold text-emerald-600 leading-none">${skbBestScore}</span>
                  <span class="text-[11px] font-semibold text-slate-400">/ 500</span>
                </dd>
</div>

              <div class="col-span-2 sm:col-span-1 bg-emerald-50/50 px-2.5 py-2 flex flex-col justify-center">
<dt class="text-[11px] sm:text-xs text-slate-500 font-semibold leading-none">Nilai Terakhir</dt>
<dd class="mt-1 flex items-baseline gap-1">
                  <span class="text-sm sm:text-base font-bold text-emerald-600 leading-none">${skbLatestScore}</span>
                  <span class="text-[11px] font-semibold text-slate-400">/ 500</span>
                </dd>
</div>
            </dl>

            ${renderMiniScoreChart(skbAttempts, 500, '#3D6E4E', 'rgba(61, 110, 78, 0.12)', 'Grafik SKB muncul setelah satu sesi tryout selesai.')}
          </section>

          <!-- PALING BAWAH: FITUR GANTI TEMA WALLPAPER & TOMBOL ON/OFF EFEK BORDER BURAM -->
          <section class="bg-white/95 px-3.5 py-3 sm:px-4 sm:py-3.5 shadow-2xs space-y-3">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                <div class="w-10 h-10 bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 overflow-hidden">
                  ${AppState.themeBgImage
                    ? `<img src="${AppState.themeBgImage}" alt="Tema" class="w-full h-full object-cover" />`
                    : `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>`
                  }
                </div>
                <div class="min-w-0">
                  <h3 class="font-bold text-sm sm:text-base text-slate-900">Wallpaper Aplikasi</h3>
                  <p class="text-xs text-slate-500">Pasang foto sebagai latar aplikasi dan layar ujian.</p>
                </div>
              </div>

              <div class="flex items-center gap-2 shrink-0 self-end sm:self-center">
                <input id="theme-bg-input" type="file" accept="image/*" class="hidden" onchange="handleThemeBgChange(event)" />
                <button type="button" onclick="document.getElementById('theme-bg-input').click()" class="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition flex items-center gap-1.5">
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/></svg>
                  Pilih Gambar
                </button>
                ${AppState.themeBgImage ? `
                  <button type="button" onclick="resetThemeBackground()" class="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs transition">
                    Reset Default
                  </button>
                ` : ''}
              </div>
            </div>

            <!-- Kontrol ON/OFF Border Buram Transparan -->
            <div class="pt-2.5 flex items-center justify-between gap-3">
              <div class="min-w-0">
                <h4 class="font-bold text-sm text-slate-900">Border Transparan</h4>
                <p class="text-xs text-slate-500">Kotak dibuat agak transparan supaya wallpaper tetap kelihatan.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked="${glassOn ? 'true' : 'false'}"
                onclick="toggleGlassBorders()"
                class="shrink-0 inline-flex items-center gap-2 px-3 py-1.5 border transition font-bold text-xs ${glassOn ? 'bg-blue-600 border-blue-600 text-white shadow-2xs' : 'bg-slate-200 border-slate-300 text-slate-700'}"
              >
                <span class="w-3.5 h-3.5 transition-transform ${glassOn ? 'bg-white' : 'bg-slate-500'}"></span>
                <span>${glassOn ? 'ON' : 'OFF'}</span>
              </button>
            </div>
          </section>
        </div>
      `;
    }

    function handleThemeBgChange(event) {
      const file = event.target && event.target.files && event.target.files[0];
      if (!file) return;
      if (!file.type || !file.type.startsWith('image/')) {
        showToast('Harap pilih file gambar (JPG, PNG, WEBP).', 'error');
        return;
      }

      const reader = new FileReader();
      reader.onload = async (e) => {
        const dataUrl = e.target && e.target.result;
        if (typeof dataUrl === 'string') {
          AppState.themeBgImage = dataUrl;
          await saveThemeBackgroundToStorage();
          showToast('Wallpaper terpasang.', 'success');
          renderCurrentView();
        }
      };
      reader.onerror = () => {
        showToast('Gagal memuat gambar tema.', 'error');
      };
      reader.readAsDataURL(file);
    }

    async function resetThemeBackground() {
      AppState.themeBgImage = null;
      await saveThemeBackgroundToStorage();
      showToast('Wallpaper dikembalikan ke bawaan.', 'info');
      renderCurrentView();
    }
