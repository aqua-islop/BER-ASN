    /**
     * 12. ENGINE SIMULASI UJIAN CAT LAYAR PENUH (TERMASUK FITUR JEDA & LANJUTKAN PROGRESS)
     */
    function startExamSession(pkgId, mode = 'FULL') {
      const pkg = AppState.packages.find(p => p.id === pkgId);
      if (!pkg) return;

      const examType = getPackageExamType(pkg);
      let filteredQuestions = [...(pkg.questions || [])];
      let durationSecs = (pkg.durationMinutes || (examType === 'SKB' ? 90 : 100)) * 60;

      if (examType === 'SKD' && ['TWK', 'TIU', 'TKP'].includes(mode)) {
        filteredQuestions = filteredQuestions.filter(q => (q.category || '').toUpperCase() === mode);
        durationSecs = mode === 'TWK' ? 30 * 60 : 35 * 60;
      }

      if (filteredQuestions.length === 0) {
        showToast(`Tidak ada soal ${mode} pada paket ini.`, 'warning');
        return;
      }

      const numberedQuestions = filteredQuestions.map((q, idx) => ({
        ...q,
        examNum: idx + 1
      }));

      clearInterval(AppState.exam.timerInterval);
      AppState.exam = {
        active: true,
        packageId: pkg.id,
        packageTitle: pkg.title,
        examType,
        mode,
        questions: numberedQuestions,
        currentIndex: 0,
        answers: {},
        flags: {},
        secondsRemaining: durationSecs,
        startTime: Date.now(),
        timerInterval: null
      };

      openExamOverlayUI();
    }

    function openExamOverlayUI() {
      closeQuestionDrawer();
      const overlay = document.getElementById('exam-overlay');
      const titleEl = document.getElementById('exam-title');
      const subEl = document.getElementById('exam-subtitle');
      const shortcutsEl = document.getElementById('exam-category-shortcuts');

      const examType = AppState.exam.examType;
      const mode = AppState.exam.mode;
      const numberedQuestions = AppState.exam.questions;

      if (titleEl) titleEl.textContent = AppState.exam.packageTitle;
      if (subEl) subEl.textContent = `${numberedQuestions.length} soal, ${examType}${mode !== 'FULL' ? ' (' + mode + ')' : ''}`;
      if (shortcutsEl) {
        shortcutsEl.classList.toggle('hidden', examType !== 'SKD' || mode !== 'FULL');
      }

      if (overlay) overlay.classList.remove('hidden');
      armBackNavigationGuard();
      renderExamQuestion();
      renderExamNumberGrid();
      startExamTimer();
    }

    function startExamTimer() {
      const timerEl = document.getElementById('exam-timer');
      if (timerEl) timerEl.textContent = formatSecondsClock(AppState.exam.secondsRemaining);

      clearInterval(AppState.exam.timerInterval);
      AppState.exam.timerInterval = setInterval(() => {
        if (!AppState.exam.active) {
          clearInterval(AppState.exam.timerInterval);
          return;
        }
        AppState.exam.secondsRemaining -= 1;
        if (timerEl) timerEl.textContent = formatSecondsClock(AppState.exam.secondsRemaining);

        if (AppState.exam.secondsRemaining <= 0) {
          clearInterval(AppState.exam.timerInterval);
          showToast('Waktu ujian telah habis! Menyimpan hasil ujian...', 'warning');
          finishExamSession();
        }
      }, 1000);
    }

    function renderExamQuestion() {
      const q = AppState.exam.questions[AppState.exam.currentIndex];
      if (!q) return;

      const numBadge = document.getElementById('q-number-badge');
      const catBadge = document.getElementById('q-category-badge');
      const qTextEl = document.getElementById('q-text');
      const figContainer = document.getElementById('q-figural-container');
      const optsEl = document.getElementById('q-options');
      const flagTextEl = document.getElementById('btn-flag-text');
      const prevBtn = document.getElementById('btn-prev-q');

      if (numBadge) numBadge.textContent = `Soal No. ${q.examNum} / ${AppState.exam.questions.length}`;
      if (catBadge) catBadge.textContent = `${q.category}${q.subtopic ? ' - ' + q.subtopic : ''}`;
      if (qTextEl) qTextEl.innerHTML = renderRichQuestionText(q);

      if (figContainer) {
        if (q.figural && AppState.exam.packageId === DEFAULT_PACKAGE.id) {
          figContainer.innerHTML = renderFiguralSVG(q.num);
          figContainer.classList.remove('hidden');
        } else {
          figContainer.innerHTML = '';
          figContainer.classList.add('hidden');
        }
      }

      const selectedOpt = AppState.exam.answers[q.examNum] || '';
      const isFlagged = Boolean(AppState.exam.flags[q.examNum]);
      if (flagTextEl) flagTextEl.textContent = isFlagged ? 'Hapus Ragu-ragu' : 'Ragu-ragu';
      if (prevBtn) prevBtn.disabled = AppState.exam.currentIndex === 0;

      if (optsEl) {
        optsEl.innerHTML = Object.entries(q.options || {}).map(([key, val]) => {
          const isSelected = selectedOpt === key;
          return `
            <button type="button" onclick="selectExamAnswer('${key}')" class="w-full text-left p-4 border-2 transition flex items-start gap-3 ${isSelected ? 'border-blue-600 bg-blue-50/95 shadow-xs' : 'border-slate-200 bg-white/95 hover:border-blue-300'}">
              <span class="w-8 h-8 font-bold text-xs flex items-center justify-center shrink-0 ${isSelected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}">${key}</span>
              <div class="text-xs sm:text-sm text-slate-800 leading-relaxed pt-1 min-w-0 flex-1">${renderRichOptionText(q, key, val)}</div>
            </button>
          `;
        }).join('');
      }
    }

    function selectExamAnswer(optionKey) {
      const q = AppState.exam.questions[AppState.exam.currentIndex];
      if (!q) return;
      AppState.exam.answers[q.examNum] = optionKey;
      renderExamQuestion();
      renderExamNumberGrid();
    }

    function toggleFlagQuestion() {
      const q = AppState.exam.questions[AppState.exam.currentIndex];
      if (!q) return;
      AppState.exam.flags[q.examNum] = !AppState.exam.flags[q.examNum];
      renderExamQuestion();
      renderExamNumberGrid();
    }

    function prevQuestion() {
      if (AppState.exam.currentIndex > 0) {
        AppState.exam.currentIndex -= 1;
        renderExamQuestion();
        renderExamNumberGrid();
      }
    }

    function nextQuestion() {
      if (AppState.exam.currentIndex < AppState.exam.questions.length - 1) {
        AppState.exam.currentIndex += 1;
        renderExamQuestion();
        renderExamNumberGrid();
      } else {
        confirmFinishExam();
      }
    }

    function jumpToQuestion(idx) {
      if (idx >= 0 && idx < AppState.exam.questions.length) {
        AppState.exam.currentIndex = idx;
        renderExamQuestion();
        renderExamNumberGrid();
        closeQuestionDrawer();
      }
    }

    function jumpToCategory(cat) {
      const idx = AppState.exam.questions.findIndex(q => (q.category || '').toUpperCase() === cat);
      if (idx !== -1) {
        jumpToQuestion(idx);
      }
    }

    function openQuestionDrawer() {
      const panel = document.getElementById('question-grid-panel');
      if (!panel || window.innerWidth >= 1024) return;
      panel.classList.remove('hidden');
      panel.classList.add('flex');
    }

    function closeQuestionDrawer() {
      const panel = document.getElementById('question-grid-panel');
      if (!panel || window.innerWidth >= 1024) return;
      panel.classList.add('hidden');
      panel.classList.remove('flex');
    }

    function toggleQuestionDrawer() {
      const panel = document.getElementById('question-grid-panel');
      if (!panel) return;
      if (panel.classList.contains('hidden')) openQuestionDrawer();
      else closeQuestionDrawer();
    }

    function renderExamNumberGrid() {
      const gridEl = document.getElementById('exam-number-grid');
      const answeredCount = Object.keys(AppState.exam.answers).length;
      const total = AppState.exam.questions.length;

      const gridAnsEl = document.getElementById('grid-answered');
      const gridUnansEl = document.getElementById('grid-unanswered');
      const mobAnsEl = document.getElementById('mobile-answered-count');
      const mobTotEl = document.getElementById('mobile-total-count');

      if (gridAnsEl) gridAnsEl.textContent = answeredCount;
      if (gridUnansEl) gridUnansEl.textContent = total - answeredCount;
      if (mobAnsEl) mobAnsEl.textContent = answeredCount;
      if (mobTotEl) mobTotEl.textContent = total;

      if (!gridEl) return;
      gridEl.innerHTML = AppState.exam.questions.map((q, idx) => {
        const isCurrent = idx === AppState.exam.currentIndex;
        const isAnswered = Boolean(AppState.exam.answers[q.examNum]);
        const isFlagged = Boolean(AppState.exam.flags[q.examNum]);

        let cls = 'bg-slate-200 text-slate-700';
        if (isAnswered) cls = 'bg-emerald-500 text-white';
        if (isFlagged) cls = 'bg-amber-400 text-slate-950';
        if (isCurrent) cls += ' ring-2 ring-blue-600 ring-offset-1';

        return `<button type="button" onclick="jumpToQuestion(${idx})" class="h-10 font-bold text-xs transition ${cls}">${q.examNum}</button>`;
      }).join('');
    }

    function confirmExitExam() {
      const answeredCount = Object.keys(AppState.exam.answers).length;
      const total = AppState.exam.questions.length;

      openModal(
        'Keluar atau Jeda Sesi Ujian?',
        `
          <div class="space-y-2.5">
            <p class="text-sm text-slate-700">Anda telah menjawab <strong>${answeredCount} dari ${total} soal</strong> (Sisa waktu: <strong>${formatSecondsClock(AppState.exam.secondsRemaining)}</strong>).</p>
            <p class="text-xs text-slate-500">Pilih <strong>Simpan Progress &amp; Jeda</strong> untuk melanjutkan pengerjaan nanti dari Beranda Dashboard.</p>
          </div>
        `,
        [
          { label: 'Lanjut Mengerjakan' },
          {
            label: 'Simpan Progress & Jeda',
            className: 'px-4 py-2 text-xs sm:text-sm font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 transition',
            onClick: () => pauseCurrentExamSession()
          },
          {
            label: 'Keluar Tanpa Simpan',
            className: 'px-4 py-2 text-xs sm:text-sm font-bold bg-rose-600 text-white hover:bg-rose-700 transition',
            onClick: () => closeExamOverlay()
          }
        ]
      );
    }

    async function pauseCurrentExamSession() {
      if (!AppState.exam.active) return;

      clearInterval(AppState.exam.timerInterval);
      const nowStr = new Date().toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      AppState.pausedExam = {
        packageId: AppState.exam.packageId,
        packageTitle: AppState.exam.packageTitle,
        examType: AppState.exam.examType,
        mode: AppState.exam.mode,
        questions: AppState.exam.questions,
        currentIndex: AppState.exam.currentIndex,
        answers: { ...AppState.exam.answers },
        flags: { ...AppState.exam.flags },
        secondsRemaining: AppState.exam.secondsRemaining,
        savedAt: nowStr
      };

      await savePausedExamToStorage();
      closeExamOverlay();
      showToast('Progress ujian disimpan! Lanjutkan kapan saja melalui Beranda.', 'success');
      navigateTo('dashboard');
    }

    function resumePausedExam() {
      const paused = AppState.pausedExam;
      if (!paused) return;

      clearInterval(AppState.exam.timerInterval);
      AppState.exam = {
        active: true,
        packageId: paused.packageId,
        packageTitle: paused.packageTitle,
        examType: paused.examType || 'SKD',
        mode: paused.mode || 'FULL',
        questions: paused.questions || [],
        currentIndex: paused.currentIndex || 0,
        answers: { ...(paused.answers || {}) },
        flags: { ...(paused.flags || {}) },
        secondsRemaining: paused.secondsRemaining || 3600,
        startTime: Date.now(),
        timerInterval: null
      };

      openExamOverlayUI();
      showToast('Melanjutkan sesi ujian yang terjeda.', 'info');
    }

    function confirmFinishPausedExamFromDashboard() {
      const paused = AppState.pausedExam;
      if (!paused) return;
      const answeredCount = Object.keys(paused.answers || {}).length;
      const total = (paused.questions || []).length;

      openModal(
        'Akhiri Sesi Terjeda & Simpan Skor?',
        `<p>Anda telah menjawab <strong>${answeredCount} dari ${total} soal</strong> pada paket <strong>${escapeHtml(paused.packageTitle)}</strong>. Akhiri sesi sekarang dan simpan hasilnya ke Riwayat Skor?</p>`,
        [
          { label: 'Batal' },
          {
            label: 'Ya, Akhiri & Simpan Skor',
            className: 'px-4 py-2 text-xs sm:text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition',
            onClick: () => finishPausedExamDirectly()
          }
        ]
      );
    }

    async function finishPausedExamDirectly() {
      const paused = AppState.pausedExam;
      if (!paused) return;

      AppState.exam = {
        active: false,
        packageId: paused.packageId,
        packageTitle: paused.packageTitle,
        examType: paused.examType || 'SKD',
        mode: paused.mode || 'FULL',
        questions: paused.questions || [],
        currentIndex: paused.currentIndex || 0,
        answers: { ...(paused.answers || {}) },
        flags: { ...(paused.flags || {}) },
        secondsRemaining: paused.secondsRemaining || 0,
        startTime: Date.now(),
        timerInterval: null
      };

      await finishExamSession();
    }

    function confirmFinishExam() {
      const answeredCount = Object.keys(AppState.exam.answers).length;
      const total = AppState.exam.questions.length;

      openModal(
        'Selesaikan Ujian Sekarang?',
        `<p>Terjawab <strong>${answeredCount} dari ${total} soal</strong>. Skor dan pembahasan langsung muncul setelah ujian diakhiri.</p>`,
        [
          { label: 'Periksa Lagi' },
          {
            label: 'Ya, Selesai & Lihat Skor',
            className: 'px-4 py-2 text-xs sm:text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition',
            onClick: () => finishExamSession()
          }
        ]
      );
    }

    function closeExamOverlay() {
      clearInterval(AppState.exam.timerInterval);
      AppState.exam.active = false;
      const overlay = document.getElementById('exam-overlay');
      if (overlay) overlay.classList.add('hidden');
    }

    async function finishExamSession() {
      clearInterval(AppState.exam.timerInterval);

      let twk = 0;
      let tiu = 0;
      let tkp = 0;
      let skb = 0;
      const reviewItems = [];

      AppState.exam.questions.forEach(q => {
        const userAns = AppState.exam.answers[q.examNum] || '';
        const cat = (q.category || 'TWK').toUpperCase();
        const isTkp = cat === 'TKP' || Boolean(q.scores);
        let earnedPoints = 0;
        let isCorrect = false;

        if (isTkp) {
          if (userAns && q.scores && q.scores[userAns]) {
            earnedPoints = Number(q.scores[userAns]) || 0;
          }
          tkp += earnedPoints;
          isCorrect = earnedPoints === 5;
        } else {
          if (userAns && userAns === q.answer) {
            earnedPoints = 5;
            isCorrect = true;
          }
          if (cat === 'TWK') twk += earnedPoints;
          else if (cat === 'TIU') tiu += earnedPoints;
          else if (cat === 'SKB') skb += earnedPoints;
        }

        reviewItems.push({
          num: q.examNum,
          category: cat,
          subtopic: q.subtopic || '',
          text: q.text,
          html: q.html || null,
          options: q.options,
          optionsHtml: q.optionsHtml || null,
          userAnswer: userAns,
          correctAnswer: q.answer || '',
          scores: q.scores || null,
          isTkp,
          earnedPoints,
          isCorrect,
          explanation: q.explanation,
          explanationHtml: q.explanationHtml || null
        });
      });

      const examType = AppState.exam.examType;
      const total = examType === 'SKB' ? skb : (twk + tiu + tkp);
      const now = new Date();
      const dateStr = now.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      const record = {
        id: `score-${Date.now()}`,
        timestamp: now.getTime(),
        examType,
        packageId: AppState.exam.packageId,
        packageTitle: AppState.exam.packageTitle,
        modeLabel: AppState.exam.mode === 'FULL' ? 'Simulasi Penuh' : `Fokus ${AppState.exam.mode}`,
        date: dateStr,
        twk,
        tiu,
        tkp,
        skb,
        total,
        reviewItems
      };

      // Hapus progres ujian terjeda jika sesi yang sama telah diselesaikan
      if (AppState.pausedExam && AppState.pausedExam.packageId === AppState.exam.packageId) {
        AppState.pausedExam = null;
        await savePausedExamToStorage();
      }

      AppState.scoreHistory.push(record);
      AppState.scoresTab = examType === 'SKB' ? 'SKB' : 'SKD';
      await saveScoresToStorage();
      closeExamOverlay();

      openModal(
        'Hasil Ujian',
        examType === 'SKB'
          ? `
            <div class="text-center space-y-3 py-2">
              <div class="text-xs text-slate-500">Total Skor SKB Anda</div>
              <div class="text-4xl font-bold text-teal-600">${total}</div>
              <p class="text-xs text-slate-600">Hasil telah disimpan ke Riwayat Skor SKB.</p>
            </div>
          `
          : `
            <div class="space-y-3 py-1">
              <div class="text-center">
                <div class="text-xs text-slate-500">Total Skor SKD</div>
                <div class="text-3xl font-bold text-blue-600">${total}</div>
              </div>
              <div class="grid grid-cols-3 gap-2 text-center text-xs">
                <div class="p-2.5 bg-slate-50">
                  <div class="text-slate-500">TWK (PG 65)</div>
                  <div class="font-bold text-base text-slate-900">${fmtCatScore(record, 'TWK', twk)}</div>
                </div>
                <div class="p-2.5 bg-slate-50">
                  <div class="text-slate-500">TIU (PG 80)</div>
                  <div class="font-bold text-base text-slate-900">${fmtCatScore(record, 'TIU', tiu)}</div>
                </div>
                <div class="p-2.5 bg-slate-50">
                  <div class="text-slate-500">TKP (PG 166)</div>
                  <div class="font-bold text-base text-slate-900">${fmtCatScore(record, 'TKP', tkp)}</div>
                </div>
              </div>
              ${getSkdPassingStatus(record) ? `
                <div class="text-center p-3 ${getSkdPassingStatus(record) === 'Memenuhi Passing Grade' ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}">
                  <div class="text-sm font-extrabold">${getSkdPassingStatus(record)}</div>
                  <p class="text-[11px] mt-1">Ambang batas: TWK 65, TIU 80, dan TKP 166. Ketiganya harus terpenuhi.</p>
                </div>
              ` : ''}
            </div>
          `,
        [
          {
            label: 'Ke Riwayat Skor',
            onClick: () => navigateTo('scores')
          },
          {
            label: 'Lihat Detail & Pembahasan',
            className: 'px-4 py-2 text-xs sm:text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 transition',
            onClick: () => openScoreDetailModal(record.id)
          },
          {
            label: 'Keluar',
            className: 'px-4 py-2 text-xs sm:text-sm font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition'
          }
        ]
      );
    }
