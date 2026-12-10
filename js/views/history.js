    /**
     * 9. VIEW 4: RIWAYAT SKOR & DETAIL PEMBAHASAN (PEMISAHAN TRAY SKD & SKB + URUTKAN + SWIPE)
     */
    const ScoreDetailModalState = {
      recordId: null,
      category: 'ALL',
      filterStatus: 'ALL',
      selectedIndex: 0
    };

    function getFilteredScoreReviewItems(record, category, filterStatus) {
      const items = (record && record.reviewItems) ? record.reviewItems : [];
      return items.filter(item => {
        const catMatch = (record.examType !== 'SKD' || category === 'ALL')
          ? true
          : ((item.category || '').toUpperCase() === category);
        if (!catMatch) return false;

        if (filterStatus === 'WRONG') {
          return item.isTkp ? item.earnedPoints < 5 : !item.isCorrect;
        }
        return true;
      });
    }

    function renderScoreDetailDynamic() {
      const record = AppState.scoreHistory.find(r => r.id === ScoreDetailModalState.recordId);
      if (!record) return '';

      const isSkb = record.examType === 'SKB';
      const allItems = record.reviewItems || [];
      const filteredItems = getFilteredScoreReviewItems(record, ScoreDetailModalState.category, ScoreDetailModalState.filterStatus);

      if (ScoreDetailModalState.selectedIndex >= filteredItems.length) {
        ScoreDetailModalState.selectedIndex = 0;
      }

      const activeItem = filteredItems[ScoreDetailModalState.selectedIndex] || null;
      const twkCount = allItems.filter(i => (i.category || '').toUpperCase() === 'TWK').length;
      const tiuCount = allItems.filter(i => (i.category || '').toUpperCase() === 'TIU').length;
      const tkpCount = allItems.filter(i => (i.category || '').toUpperCase() === 'TKP').length;

      return `
        <div class="space-y-3">
          <!-- Ringkasan Skor -->
          <div class="p-3 ${isSkb ? 'bg-teal-50/80' : 'bg-blue-50/80'} flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <div class="text-xs text-slate-500">${escapeHtml(record.date)} / ${escapeHtml(record.modeLabel || 'Simulasi CAT')}</div>
              <div class="font-bold text-sm text-slate-900 mt-0.5">Total Skor: <span class="${isSkb ? 'text-teal-700' : 'text-blue-700'}">${record.total}</span></div>
            </div>
            ${!isSkb ? `
              <div class="flex flex-wrap gap-1.5 text-xs">
                <span class="px-2 py-1 bg-white font-bold text-blue-900">TWK: ${fmtCatScore(record, 'TWK', record.twk)}</span>
                <span class="px-2 py-1 bg-white font-bold text-indigo-900">TIU: ${fmtCatScore(record, 'TIU', record.tiu)}</span>
                <span class="px-2 py-1 bg-white font-bold text-purple-900">TKP: ${fmtCatScore(record, 'TKP', record.tkp)}</span>
              </div>
            ` : `
              <span class="px-2.5 py-1 bg-white font-bold text-teal-800 text-xs">Skor SKB: ${record.skb ?? record.total}</span>
            `}
          </div>

          ${allItems.length === 0 ? `
            <div class="p-4 bg-amber-50 text-xs text-amber-800">
              Sesi ini dicatat manual, tanpa rincian soal.
            </div>
          ` : `
            <!-- Filter Subtes & Status -->
            <div class="flex flex-wrap items-center justify-between gap-1.5">
              ${!isSkb ? `
                <div class="flex flex-wrap gap-1">
                  <button type="button" onclick="selectScoreDetailCategory('ALL')" class="px-2 py-1 text-xs font-bold transition ${ScoreDetailModalState.category === 'ALL' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">
                    Semua (${allItems.length})
                  </button>
                  <button type="button" onclick="selectScoreDetailCategory('TWK')" class="px-2 py-1 text-xs font-bold transition ${ScoreDetailModalState.category === 'TWK' ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-800 hover:bg-blue-100'}">
                    TWK (${twkCount})
                  </button>
                  <button type="button" onclick="selectScoreDetailCategory('TIU')" class="px-2 py-1 text-xs font-bold transition ${ScoreDetailModalState.category === 'TIU' ? 'bg-indigo-600 text-white' : 'bg-indigo-50 text-indigo-800 hover:bg-indigo-100'}">
                    TIU (${tiuCount})
                  </button>
                  <button type="button" onclick="selectScoreDetailCategory('TKP')" class="px-2 py-1 text-xs font-bold transition ${ScoreDetailModalState.category === 'TKP' ? 'bg-purple-600 text-white' : 'bg-purple-50 text-purple-800 hover:bg-purple-100'}">
                    TKP (${tkpCount})
                  </button>
                </div>
              ` : '<div></div>'}

              <div class="flex gap-1">
                <button type="button" onclick="selectScoreDetailStatus('ALL')" class="px-2 py-1 text-xs font-bold transition ${ScoreDetailModalState.filterStatus === 'ALL' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-700'}">
                  Semua
                </button>
                <button type="button" onclick="selectScoreDetailStatus('WRONG')" class="px-2 py-1 text-xs font-bold transition ${ScoreDetailModalState.filterStatus === 'WRONG' ? 'bg-rose-600 text-white' : 'bg-rose-50 text-rose-700'}">
                  Perlu Evaluasi
                </button>
              </div>
            </div>

            <!-- Grid Nomor Soal -->
            <div class="space-y-1">
              <div class="text-xs font-bold text-slate-500">Pilih Nomor Soal (${filteredItems.length} soal):</div>
              <div class="max-h-24 overflow-y-auto p-2 bg-slate-50 grid grid-cols-6 sm:grid-cols-9 gap-1.5">
                ${filteredItems.map((item, idx) => {
                  const isSelected = idx === ScoreDetailModalState.selectedIndex;
                  const good = item.isTkp ? item.earnedPoints === 5 : item.isCorrect;
                  let btnColor = good
                    ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                    : (item.userAnswer ? 'bg-rose-100 text-rose-900 border border-rose-300' : 'bg-white text-slate-600 border border-slate-200');
                  if (isSelected) btnColor = 'bg-blue-600 text-white shadow-2xs';
                  return `
                    <button type="button" onclick="selectScoreDetailIndex(${idx})" class="h-7 text-xs font-bold transition ${btnColor}">
                      ${item.num}
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            <!-- Detail Jawaban & Pembahasan Nomor Terpilih -->
            ${activeItem ? `
              <div class="max-h-64 overflow-y-auto p-3.5 bg-white space-y-2.5 text-xs">
                <div class="flex flex-wrap items-center justify-between gap-2 pb-2">
                  <div class="flex items-center gap-1.5">
                    <span class="px-2 py-0.5 bg-slate-900 text-white font-bold">No. ${activeItem.num}</span>
                    <span class="px-2 py-0.5 bg-blue-50 text-blue-800 font-semibold">${escapeHtml(activeItem.category)}${activeItem.subtopic ? ' - ' + escapeHtml(activeItem.subtopic) : ''}</span>
                  </div>
                  <span class="px-2 py-0.5 font-bold ${activeItem.isTkp ? 'bg-purple-100 text-purple-800' : (activeItem.isCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800')}">
                    ${activeItem.isTkp ? `Poin Anda: ${activeItem.earnedPoints}/5` : (activeItem.isCorrect ? 'Benar (+5)' : 'Salah (0)')}
                  </span>
                </div>

                <div class="text-slate-800 font-medium leading-relaxed">${renderRichQuestionText(activeItem)}</div>

                <div class="space-y-1.5">
                  ${Object.entries(activeItem.options || {}).map(([key, val]) => {
                    const isUserPick = activeItem.userAnswer === key;
                    const isCorrectPick = activeItem.isTkp
                      ? (activeItem.scores && activeItem.scores[key] === 5)
                      : (activeItem.correctAnswer === key);
                    const pts = activeItem.isTkp && activeItem.scores ? activeItem.scores[key] : null;

                    let cardCls = 'bg-slate-50 border-slate-200 text-slate-700';
                    if (isCorrectPick) cardCls = 'bg-emerald-50 border-emerald-400 text-emerald-950 font-semibold';
                    else if (isUserPick) cardCls = 'bg-rose-50 border-rose-400 text-rose-950 font-semibold';

                    return `
                      <div class="p-2 ${cardCls} flex items-start justify-between gap-2">
                        <span class="flex items-start gap-1.5 min-w-0"><strong>${key}.</strong> ${renderRichOptionText(activeItem, key, val)}</span>
                        <span class="shrink-0 text-[11px] font-bold">
                          ${pts !== null ? `[${pts} Poin] ` : ''}
                          ${isUserPick ? '(Jawaban Anda) ' : ''}
                          ${isCorrectPick ? '✓' : ''}
                        </span>
                      </div>
                    `;
                  }).join('')}
                </div>

                <div class="p-3 bg-blue-50/80 text-slate-700 leading-relaxed">
                  <strong class="text-blue-900">Pembahasan:</strong> ${renderRichExplanationText(activeItem)}
                </div>

                <div class="flex items-center justify-between pt-1">
                  <button type="button" onclick="selectScoreDetailIndex(${ScoreDetailModalState.selectedIndex - 1})" ${ScoreDetailModalState.selectedIndex <= 0 ? 'disabled' : ''} class="px-2.5 py-1 bg-slate-100 text-slate-700 font-semibold disabled:opacity-40 hover:bg-slate-200">
                    ← Sebelumnya
                  </button>
                  <span class="text-xs text-slate-400">${ScoreDetailModalState.selectedIndex + 1} / ${filteredItems.length}</span>
                  <button type="button" onclick="selectScoreDetailIndex(${ScoreDetailModalState.selectedIndex + 1})" ${ScoreDetailModalState.selectedIndex >= filteredItems.length - 1 ? 'disabled' : ''} class="px-2.5 py-1 bg-slate-100 text-slate-700 font-semibold disabled:opacity-40 hover:bg-slate-200">
                    Berikutnya →
                  </button>
                </div>
              </div>
            ` : `
              <p class="text-xs text-slate-500 text-center py-4">Tidak ada soal pada filter ini.</p>
            `}
          `}
        </div>
      `;
    }

    function refreshScoreDetailModal() {
      const container = document.getElementById('score-detail-dynamic-container');
      if (container) {
        container.innerHTML = renderScoreDetailDynamic();
      }
    }

    function selectScoreDetailCategory(cat) {
      ScoreDetailModalState.category = cat;
      ScoreDetailModalState.selectedIndex = 0;
      refreshScoreDetailModal();
    }

    function selectScoreDetailStatus(status) {
      ScoreDetailModalState.filterStatus = status;
      ScoreDetailModalState.selectedIndex = 0;
      refreshScoreDetailModal();
    }

    function selectScoreDetailIndex(idx) {
      const record = AppState.scoreHistory.find(r => r.id === ScoreDetailModalState.recordId);
      if (!record) return;
      const filtered = getFilteredScoreReviewItems(record, ScoreDetailModalState.category, ScoreDetailModalState.filterStatus);
      if (idx >= 0 && idx < filtered.length) {
        ScoreDetailModalState.selectedIndex = idx;
        refreshScoreDetailModal();
      }
    }

    function openScoreDetailModal(recordId) {
      const record = AppState.scoreHistory.find(r => r.id === recordId);
      if (!record) return;

      ScoreDetailModalState.recordId = recordId;
      ScoreDetailModalState.category = 'ALL';
      ScoreDetailModalState.filterStatus = 'ALL';
      ScoreDetailModalState.selectedIndex = 0;

      const actions = [{ label: 'Tutup' }];
      if (record.reviewItems && record.reviewItems.length > 0) {
        actions.push({
          label: 'Buka Halaman Penuh',
          className: 'px-4 py-2 text-xs sm:text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 transition',
          onClick: () => openReviewForRecord(record.id)
        });
      }

      openModal(
        `Detail Skor & Pembahasan: ${record.packageTitle}`,
        `<div id="score-detail-dynamic-container">${renderScoreDetailDynamic()}</div>`,
        actions
      );
    }

    function setScoresTab(tab) {
      AppState.scoresTab = tab === 'SKB' ? 'SKB' : 'SKD';
      renderCurrentView();
    }

    function setScoresSort(field) {
      if (AppState.scoresSortBy === field) {
        AppState.scoresSortOrder = AppState.scoresSortOrder === 'asc' ? 'desc' : 'asc';
      } else {
        AppState.scoresSortBy = field;
        AppState.scoresSortOrder = field === 'name' ? 'asc' : 'desc';
      }
      renderCurrentView();
    }

    function setupScoresSwipe() {
      const area = document.getElementById('scores-swipe-area');
      if (!area) return;

      let startX = 0;
      let startY = 0;

      area.addEventListener('touchstart', (e) => {
        if (!e.touches || e.touches.length !== 1) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
      }, { passive: true });

      area.addEventListener('touchend', (e) => {
        if (!e.changedTouches || e.changedTouches.length !== 1) return;
        const dx = e.changedTouches[0].clientX - startX;
        const dy = e.changedTouches[0].clientY - startY;

        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          if (dx < 0 && AppState.scoresTab === 'SKD') {
            setScoresTab('SKB');
          } else if (dx > 0 && AppState.scoresTab === 'SKB') {
            setScoresTab('SKD');
          }
        }
      }, { passive: true });
    }

    function getRecordTimestamp(record, originalIdx) {
      if (record && typeof record.timestamp === 'number') return record.timestamp;
      if (record && typeof record.id === 'string') {
        const m = record.id.match(/(\d{10,13})/);
        if (m) return parseInt(m[1], 10);
      }
      return originalIdx + 1;
    }

    function renderScoresView() {
      const activeTab = AppState.scoresTab === 'SKB' ? 'SKB' : 'SKD';
      const isSkb = activeTab === 'SKB';

      const skdRecords = AppState.scoreHistory.filter(r => (r.examType || 'SKD') === 'SKD');
      const skbRecords = AppState.scoreHistory.filter(r => (r.examType || 'SKD') === 'SKB');

      const tabRecordsWithIdx = AppState.scoreHistory
        .map((rec, originalIdx) => ({ rec, originalIdx }))
        .filter(({ rec }) => (rec.examType || 'SKD') === activeTab);

      const dir = AppState.scoresSortOrder === 'asc' ? 1 : -1;
      const sortedRecords = tabRecordsWithIdx
        .slice()
        .sort((a, b) => {
          if (AppState.scoresSortBy === 'name') {
            return (a.rec.packageTitle || '').localeCompare(b.rec.packageTitle || '', 'id', { sensitivity: 'base' }) * dir;
          }
          if (AppState.scoresSortBy === 'score') {
            return ((Number(a.rec.total) || 0) - (Number(b.rec.total) || 0)) * dir;
          }
          return (getRecordTimestamp(a.rec, a.originalIdx) - getRecordTimestamp(b.rec, b.originalIdx)) * dir;
        })
        .map(item => item.rec);

      const sortArrow = (field) => {
        if (AppState.scoresSortBy !== field) return '';
        return AppState.scoresSortOrder === 'asc' ? ' ↑' : ' ↓';
      };

      const sortBtnClass = (field) => {
        const active = AppState.scoresSortBy === field;
        if (!active) return 'bg-slate-100 text-slate-700 hover:bg-slate-200';
        return isSkb ? 'bg-teal-600 text-white' : 'bg-blue-600 text-white';
      };

      return `
        <div class="space-y-4 animate-fade-in">
          <!-- Header Pencatatan & Riwayat Skor dengan Border Putih -->
          <div class="bg-white/95 p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Pencatatan &amp; Riwayat Skor</h2>
              <p class="text-xs sm:text-sm text-slate-600 mt-0.5">Rekam hasil tryout dan pelajari kembali kunci jawaban serta pembahasan setiap sesi</p>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <button onclick="openManualScoreModal('${activeTab}')" class="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition">
                + Catat Skor Manual
              </button>
              ${AppState.scoreHistory.length > 0 ? `
                <button onclick="confirmClearAllScores()" class="px-3.5 py-2.5 bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white font-semibold text-xs transition shadow-sm">
                  Hapus Semua
                </button>
              ` : ''}
            </div>
          </div>

          <!-- Tab Geser Riwayat Skor SKD & SKB -->
          <div class="grid grid-cols-2 gap-2 p-1.5 bg-slate-200/70">
            <button type="button" onclick="setScoresTab('SKD')" class="py-2.5 px-3 text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 ${activeTab === 'SKD' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'}">
              <span>Riwayat Skor SKD</span>
              <span class="px-2 py-0.5 text-xs ${activeTab === 'SKD' ? 'bg-blue-100 text-blue-800' : 'bg-slate-300/70 text-slate-700'}">${skdRecords.length}</span>
            </button>
            <button type="button" onclick="setScoresTab('SKB')" class="py-2.5 px-3 text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 ${activeTab === 'SKB' ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'}">
              <span>Riwayat Skor SKB</span>
              <span class="px-2 py-0.5 text-xs ${activeTab === 'SKB' ? 'bg-teal-100 text-teal-800' : 'bg-slate-300/70 text-slate-700'}">${skbRecords.length}</span>
            </button>
          </div>

          <!-- Kontrol Urutkan Rapih (Waktu Selesai, Nama, Nilai Asc/Desc) -->
          <div class="flex flex-wrap items-center justify-between gap-2 bg-white/95 px-3.5 py-2.5 shadow-2xs">
            <span class="text-xs font-bold text-slate-600">Urutkan riwayat ${activeTab} (klik ulang untuk Asc/Desc):</span>
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" onclick="setScoresSort('time')" class="px-3 py-1.5 text-xs font-bold transition ${sortBtnClass('time')}">
                Waktu Selesai${sortArrow('time')}
              </button>
              <button type="button" onclick="setScoresSort('name')" class="px-3 py-1.5 text-xs font-bold transition ${sortBtnClass('name')}">
                Nama Paket${sortArrow('name')}
              </button>
              <button type="button" onclick="setScoresSort('score')" class="px-3 py-1.5 text-xs font-bold transition ${sortBtnClass('score')}">
                Nilai${sortArrow('score')}
              </button>
            </div>
          </div>

          <!-- Area Daftar Riwayat Skor (Mendukung Swipe Kiri/Kanan) -->
          <div id="scores-swipe-area" class="touch-pan-y min-h-[200px]">
            ${sortedRecords.length === 0 ? `
              <div class="bg-white/95 border border-dashed border-slate-300 p-6 text-center space-y-3">
                <p class="text-sm font-semibold text-slate-600">Belum ada riwayat skor ${activeTab} yang tercatat.</p>
                <button onclick="openPackagesWithTab('${activeTab}')" class="px-4 py-2.5 ${isSkb ? 'bg-teal-600 hover:bg-teal-700' : 'bg-blue-600 hover:bg-blue-700'} text-white font-bold text-xs transition">
                  Mulai Simulasi ${activeTab} Sekarang
                </button>
              </div>
            ` : `
              <div class="space-y-2.5">
                ${sortedRecords.map(rec => {
                  const recIsSkb = rec.examType === 'SKB';
                  const hasReview = rec.reviewItems && rec.reviewItems.length > 0;
                  return `
                    <div class="bg-white/95 p-3.5 sm:px-4 sm:py-3 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div class="min-w-0 space-y-1">
                        <div class="flex flex-wrap items-center gap-1.5">
                          <span class="px-2 py-0.5 text-[11px] font-bold ${recIsSkb ? 'bg-teal-100 text-teal-800' : 'bg-blue-100 text-blue-800'}">${escapeHtml(rec.examType || 'SKD')}</span>
                          <span class="text-xs text-slate-400">${escapeHtml(rec.date)}</span>
                          ${rec.modeLabel ? `<span class="px-2 py-0.5 bg-slate-100 text-slate-600 text-[11px] font-semibold">${escapeHtml(rec.modeLabel)}</span>` : ''}
                        </div>
                        <h4 class="font-bold text-xs sm:text-sm text-slate-900 truncate">${escapeHtml(rec.packageTitle)}</h4>
                        <div class="flex flex-wrap items-center gap-2 text-xs">
                          <span class="font-bold ${recIsSkb ? 'text-teal-700' : 'text-blue-700'}">Total: ${rec.total}</span>
                          ${!recIsSkb ? `
                            <span class="text-slate-500">TWK: <strong>${fmtCatScore(rec, 'TWK', rec.twk)}</strong></span>
                            <span class="text-slate-500">TIU: <strong>${fmtCatScore(rec, 'TIU', rec.tiu)}</strong></span>
                            <span class="text-slate-500">TKP: <strong>${fmtCatScore(rec, 'TKP', rec.tkp)}</strong></span>
                          ` : `
                            <span class="text-slate-500">Skor SKB: <strong>${rec.skb ?? rec.total}</strong></span>
                          `}
                        </div>
                        ${getSkdPassingStatus(rec) ? `
                          <div class="mt-1">
                            <span class="inline-flex px-2 py-1 text-[11px] font-bold ${getSkdPassingStatus(rec) === 'Memenuhi Passing Grade' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}">${getSkdPassingStatus(rec)}</span>
                          </div>
                        ` : ''}
                      </div>

                      <div class="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                        <button onclick="openScoreDetailModal('${rec.id}')" class="px-3 py-1.5 ${recIsSkb ? 'bg-teal-600 hover:bg-teal-700' : 'bg-blue-600 hover:bg-blue-700'} text-white font-bold text-xs transition">
                          Detail &amp; Pembahasan
                        </button>
                        <button onclick="deleteScoreRecord('${rec.id}')" class="p-1.5 bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white transition shadow-sm" title="Hapus Catatan">
                          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                        </button>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          </div>
        </div>
      `;
    }

    function openManualScoreModal(defaultType = 'SKD') {
      const initType = defaultType === 'SKB' ? 'SKB' : 'SKD';
      openModal(
        'Catat Skor Simulasi Manual',
        `
          <div class="space-y-3 text-left">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Jenis Ujian</label>
              <select id="manual-exam-type" onchange="toggleManualScoreFields()" class="w-full px-3 py-2 border border-slate-300 text-xs font-semibold">
                <option value="SKD" ${initType === 'SKD' ? 'selected' : ''}>SKD (TWK, TIU, TKP)</option>
                <option value="SKB" ${initType === 'SKB' ? 'selected' : ''}>SKB (Seleksi Kompetensi Bidang)</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Nama Paket / Sumber Tryout</label>
              <input id="manual-pkg-title" type="text" placeholder="Contoh: Tryout SKD Mandiri #1" class="w-full px-3 py-2 border border-slate-300 text-xs" />
            </div>
            <div id="manual-skd-fields" class="${initType === 'SKB' ? 'hidden' : 'grid grid-cols-3 gap-2'}">
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Skor TWK</label>
                <input id="manual-twk" type="number" min="0" max="150" value="100" class="w-full px-3 py-2 border border-slate-300 text-xs font-bold" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Skor TIU</label>
                <input id="manual-tiu" type="number" min="0" max="175" value="120" class="w-full px-3 py-2 border border-slate-300 text-xs font-bold" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Skor TKP</label>
                <input id="manual-tkp" type="number" min="0" max="225" value="185" class="w-full px-3 py-2 border border-slate-300 text-xs font-bold" />
              </div>
            </div>
            <div id="manual-skb-fields" class="${initType === 'SKB' ? '' : 'hidden'}">
              <label class="block text-xs font-semibold text-slate-700 mb-1">Total Skor SKB</label>
              <input id="manual-skb" type="number" min="0" max="500" value="380" class="w-full px-3 py-2 border border-slate-300 text-xs font-bold" />
            </div>
          </div>
        `,
        [
          { label: 'Batal' },
          {
            label: 'Simpan Skor',
            className: 'px-4 py-2 text-xs sm:text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 transition',
            onClick: async () => {
              const examType = (document.getElementById('manual-exam-type') || {}).value || 'SKD';
              const title = ((document.getElementById('manual-pkg-title') || {}).value || '').trim() || `Latihan ${examType} Manual`;
              const now = new Date();
              const dateStr = now.toLocaleDateString('id-ID', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              });

              let record;
              if (examType === 'SKB') {
                const skb = parseInt((document.getElementById('manual-skb') || {}).value || '0', 10) || 0;
                record = {
                  id: `score-${Date.now()}`,
                  timestamp: now.getTime(),
                  examType: 'SKB',
                  packageId: 'manual',
                  packageTitle: title,
                  modeLabel: 'Catatan Manual',
                  date: dateStr,
                  skb,
                  total: skb,
                  reviewItems: []
                };
              } else {
                const twk = parseInt((document.getElementById('manual-twk') || {}).value || '0', 10) || 0;
                const tiu = parseInt((document.getElementById('manual-tiu') || {}).value || '0', 10) || 0;
                const tkp = parseInt((document.getElementById('manual-tkp') || {}).value || '0', 10) || 0;
                record = {
                  id: `score-${Date.now()}`,
                  timestamp: now.getTime(),
                  examType: 'SKD',
                  packageId: 'manual',
                  packageTitle: title,
                  modeLabel: 'Catatan Manual',
                  date: dateStr,
                  twk,
                  tiu,
                  tkp,
                  total: twk + tiu + tkp,
                  reviewItems: []
                };
              }

              AppState.scoreHistory.push(record);
              AppState.scoresTab = examType === 'SKB' ? 'SKB' : 'SKD';
              await saveScoresToStorage();
              showToast('Catatan skor berhasil ditambahkan.', 'success');
              renderCurrentView();
            }
          }
        ]
      );
    }

    function toggleManualScoreFields() {
      const sel = document.getElementById('manual-exam-type');
      const skdFields = document.getElementById('manual-skd-fields');
      const skbFields = document.getElementById('manual-skb-fields');
      if (!sel || !skdFields || !skbFields) return;
      const isSkb = sel.value === 'SKB';
      skdFields.classList.toggle('hidden', isSkb);
      skbFields.classList.toggle('hidden', !isSkb);
    }

    async function deleteScoreRecord(id) {
      AppState.scoreHistory = AppState.scoreHistory.filter(r => r.id !== id);
      await saveScoresToStorage();
      showToast('Catatan skor dihapus.', 'info');
      renderCurrentView();
    }

    function confirmClearAllScores() {
      openModal(
        'Hapus Semua Riwayat Skor?',
        '<p>Seluruh catatan riwayat skor yang tersimpan di perangkat ini akan dihapus permanen.</p>',
        [
          { label: 'Batal' },
          {
            label: 'Hapus Semua',
            className: 'px-4 py-2 text-xs sm:text-sm font-bold bg-rose-600 text-white hover:bg-rose-700 transition',
            onClick: async () => {
              AppState.scoreHistory = [];
              await saveScoresToStorage();
              showToast('Seluruh riwayat skor telah dibersihkan.', 'info');
              renderCurrentView();
            }
          }
        ]
      );
    }
