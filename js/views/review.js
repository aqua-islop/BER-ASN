    /**
     * 10. VIEW 5: HALAMAN PEMBAHASAN & EVALUASI JAWABAN (FULL PAGE)
     */
    function openReviewForRecord(recordId) {
      const rec = AppState.scoreHistory.find(r => r.id === recordId);
      if (!rec || !rec.reviewItems || rec.reviewItems.length === 0) {
        showToast('Detail pembahasan tidak tersedia untuk catatan manual ini.', 'warning');
        return;
      }
      AppState.selectedReviewRecord = rec;
      AppState.reviewFilter = 'ALL';
      AppState.reviewSelectedIndex = 0;
      navigateTo('review');
    }

    function renderReviewView() {
      const rec = AppState.selectedReviewRecord;
      if (!rec || !rec.reviewItems) {
        return `
          <div class="p-5 bg-white/95 text-center space-y-3">
            <p class="text-sm text-slate-600">Tidak ada sesi pembahasan yang dipilih.</p>
            <button onclick="navigateTo('scores')" class="px-4 py-2 bg-blue-600 text-white text-xs font-bold">Kembali ke Riwayat Skor</button>
          </div>
        `;
      }

      const items = rec.reviewItems.filter(item => {
        if (AppState.reviewFilter === 'ALL') return true;
        if (AppState.reviewFilter === 'WRONG') {
          return item.isTkp ? item.earnedPoints < 5 : !item.isCorrect;
        }
        return item.category === AppState.reviewFilter;
      });

      const currentIdx = Math.min(AppState.reviewSelectedIndex, Math.max(0, items.length - 1));
      const activeItem = items[currentIdx];

      return `
        <div class="space-y-4 animate-fade-in">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <button onclick="navigateTo('scores')" class="text-xs font-bold text-blue-600 hover:underline mb-1 inline-block">← Kembali ke Riwayat Skor</button>
              <h2 class="text-lg sm:text-xl font-bold text-slate-900">Pembahasan: ${escapeHtml(rec.packageTitle)}</h2>
              <p class="text-xs text-slate-500">Total Skor: <strong>${rec.total}</strong> / ${escapeHtml(rec.date)}</p>
            </div>

            <div class="flex flex-wrap gap-1.5">
              ${['ALL', 'WRONG', ...(rec.examType === 'SKD' ? ['TWK', 'TIU', 'TKP'] : [])].map(f => {
                const labelMap = { ALL: 'Semua', WRONG: 'Perlu Evaluasi', TWK: 'TWK', TIU: 'TIU', TKP: 'TKP' };
                const active = AppState.reviewFilter === f;
                return `<button onclick="AppState.reviewFilter='${f}'; AppState.reviewSelectedIndex=0; renderCurrentView()" class="px-3 py-1.5 text-xs font-bold transition ${active ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}">${labelMap[f]}</button>`;
              }).join('')}
            </div>
          </div>

          ${items.length === 0 ? `
            <div class="p-5 bg-white/95 text-center text-sm text-slate-500">
              Tidak ada butir soal pada filter kategori ini.
            </div>
          ` : `
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <!-- Nomor Soal -->
              <nav aria-label="Nomor soal" class="bg-white/95 p-4 h-fit">
<h3 class="text-sm font-bold text-slate-700 mb-3">Nomor Soal (${items.length})</h3>
                <div class="grid grid-cols-6 sm:grid-cols-8 lg:grid-cols-5 gap-1.5 max-h-80 overflow-y-auto">
                  ${items.map((item, idx) => {
                    const isSelected = idx === currentIdx;
                    const good = item.isTkp ? item.earnedPoints === 5 : item.isCorrect;
                    let colorCls = good ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : (item.userAnswer ? 'bg-rose-100 text-rose-800 border-rose-300' : 'bg-slate-100 text-slate-600 border-slate-200');
                    if (isSelected) colorCls = 'bg-blue-600 text-white border-blue-600';
                    return `<button onclick="AppState.reviewSelectedIndex=${idx}; renderCurrentView()" class="h-9 text-xs font-bold transition ${colorCls}">${item.num}</button>`;
                  }).join('')}
                </div>
              </div>

              <!-- Detail Soal & Pembahasan -->
              <article class="lg:col-span-2 bg-white/95 p-4 sm:p-5 space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-2 pb-3">
                  <div class="flex items-center gap-2">
                    <span class="px-2.5 py-1 bg-slate-900 text-white text-xs font-bold">Soal No. ${activeItem.num}</span>
                    <span class="px-2.5 py-1 bg-blue-50 text-blue-800 text-xs font-semibold">${escapeHtml(activeItem.category)}${activeItem.subtopic ? ' - ' + escapeHtml(activeItem.subtopic) : ''}</span>
                  </div>
                  <span class="px-2.5 py-1 text-xs font-bold ${activeItem.isTkp ? 'bg-purple-100 text-purple-800' : (activeItem.isCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800')}">
                    ${activeItem.isTkp ? `Skor Diperoleh: ${activeItem.earnedPoints} / 5` : (activeItem.isCorrect ? 'Jawaban Benar (+5)' : 'Jawaban Kurang Tepat (0)')}
                  </span>
                </div>

                <div class="text-sm text-slate-800 leading-relaxed font-medium">${renderRichQuestionText(activeItem)}</div>

                <ul class="space-y-2">
                  ${Object.entries(activeItem.options || {}).map(([key, val]) => {
                    const isUserPick = activeItem.userAnswer === key;
                    const isCorrectPick = activeItem.isTkp ? (activeItem.scores && activeItem.scores[key] === 5) : (activeItem.correctAnswer === key);
                    const pts = activeItem.isTkp && activeItem.scores ? activeItem.scores[key] : null;

                    let cardCls = 'bg-slate-50 border-slate-200 text-slate-700';
                    if (isCorrectPick) cardCls = 'bg-emerald-50 border-emerald-400 text-emerald-950 font-semibold';
                    else if (isUserPick) cardCls = 'bg-rose-50 border-rose-400 text-rose-950 font-semibold';

                    return `
                      <li class="p-3 text-xs sm:text-sm flex items-start justify-between gap-2 ${cardCls}">
                        <span class="flex items-start gap-1.5 min-w-0"><strong>${key}.</strong> ${renderRichOptionText(activeItem, key, val)}</span>
                        <span class="shrink-0 text-xs font-bold">
                          ${pts !== null ? `[${pts} Poin] ` : ''}
                          ${isUserPick ? '(Pilihan Anda) ' : ''}
                          ${isCorrectPick ? '✓ Terbaik' : ''}
                        </span>
                      </li>
                    `;
                  }).join('')}
                </ul>

                <section class="p-4 bg-blue-50/70 text-xs sm:text-sm text-slate-700 leading-relaxed">
<h3 class="font-bold text-blue-900 mb-1">Pembahasan</h3>
<div>${renderRichExplanationText(activeItem)}</div>
</section>

                <div class="flex justify-between pt-2">
                  <button onclick="AppState.reviewSelectedIndex=Math.max(0, ${currentIdx}-1); renderCurrentView()" class="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200">← Sebelumnya</button>
                  <button onclick="AppState.reviewSelectedIndex=Math.min(${items.length}-1, ${currentIdx}+1); renderCurrentView()" class="px-4 py-2 bg-blue-600 text-white text-xs font-bold hover:bg-blue-700">Berikutnya →</button>
                </div>
              </article>
            </div>
          `}
        </div>
      `;
    }
