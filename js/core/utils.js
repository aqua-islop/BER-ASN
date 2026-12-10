    /**
     * 4. UTILITAS UI, FORMAT WAKTU, SANITASI RICH HTML (GAMBAR & TABEL), MODAL & TOAST
     */
    function escapeHtml(text) {
      if (text === null || text === undefined) return '';
      return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function sanitizeRichHtml(html) {
      if (!html) return '';
      const wrapper = document.createElement('div');
      wrapper.innerHTML = String(html);

      wrapper.querySelectorAll('script, style, iframe, object, embed, link, meta').forEach(el => el.remove());

      wrapper.querySelectorAll('*').forEach(el => {
        [...el.attributes].forEach(attr => {
          const name = attr.name.toLowerCase();
          const val = (attr.value || '').trim().toLowerCase();
          if (name.startsWith('on') || val.startsWith('javascript:')) {
            el.removeAttribute(attr.name);
          }
        });
      });

      return wrapper.innerHTML;
    }

    function renderRichQuestionText(q) {
      if (!q) return '';
      if (q.html) {
        return `<div class="rich-content space-y-1.5 overflow-x-auto">${sanitizeRichHtml(q.html)}</div>`;
      }
      return `<div class="whitespace-pre-line">${escapeHtml(q.text || '')}</div>`;
    }

    function renderRichOptionText(q, key, fallbackText) {
      if (q && q.optionsHtml && q.optionsHtml[key]) {
        return `<span class="rich-content-inline inline-block align-top">${sanitizeRichHtml(q.optionsHtml[key])}</span>`;
      }
      return `<span>${escapeHtml(fallbackText || '')}</span>`;
    }

    function renderRichExplanationText(q) {
      if (!q) return 'Pembahasan belum tersedia.';
      if (q.explanationHtml) {
        return `<div class="rich-content mt-1 overflow-x-auto">${sanitizeRichHtml(q.explanationHtml)}</div>`;
      }
      return `<span>${escapeHtml(q.explanation || 'Pembahasan belum tersedia.')}</span>`;
    }

    function formatDurationHours(totalMinutes) {
      const mins = Math.max(1, parseInt(totalMinutes || 100, 10));
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      if (h > 0 && m > 0) return `${h} jam ${m} menit`;
      if (h > 0) return `${h} jam`;
      return `${m} menit`;
    }

    function formatSecondsClock(totalSecs) {
      const secs = Math.max(0, parseInt(totalSecs || 0, 10));
      const h = Math.floor(secs / 3600);
      const m = Math.floor((secs % 3600) / 60);
      const s = secs % 60;
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    function getPackageExamType(pkg) {
      if (!pkg) return 'SKD';
      if (pkg.examType === 'SKB' || pkg.examType === 'SKD') return pkg.examType;
      const titleUpper = (pkg.title || '').toUpperCase();
      if (titleUpper.includes('SKB')) return 'SKB';
      return 'SKD';
    }

    function renderFiguralSVG(num) {
      return `
        <div class="p-3 bg-slate-50 inline-block">
          <svg width="320" height="84" viewBox="0 0 320 84" class="max-w-full h-auto">
            <!-- Kotak 1: Panah Atas + 1 titik -->
            <rect x="6" y="10" width="64" height="64" rx="10" fill="#FCFBF8" stroke="#A19C8B" stroke-width="1.5"/>
            <line x1="38" y1="54" x2="38" y2="24" stroke="#3A382E" stroke-width="2.5" stroke-linecap="round"/>
            <polygon points="38,18 32,28 44,28" fill="#41648C"/>
            <circle cx="22" cy="58" r="3.5" fill="#2E2D25"/>

            <!-- Kotak 2: Panah Kanan + 2 titik -->
            <rect x="86" y="10" width="64" height="64" rx="10" fill="#FCFBF8" stroke="#A19C8B" stroke-width="1.5"/>
            <line x1="102" y1="42" x2="132" y2="42" stroke="#3A382E" stroke-width="2.5" stroke-linecap="round"/>
            <polygon points="138,42 128,36 128,48" fill="#41648C"/>
            <circle cx="102" cy="24" r="3.5" fill="#2E2D25"/>
            <circle cx="114" cy="24" r="3.5" fill="#2E2D25"/>

            <!-- Kotak 3: Panah Bawah + 3 titik -->
            <rect x="166" y="10" width="64" height="64" rx="10" fill="#FCFBF8" stroke="#A19C8B" stroke-width="1.5"/>
            <line x1="198" y1="24" x2="198" y2="54" stroke="#3A382E" stroke-width="2.5" stroke-linecap="round"/>
            <polygon points="198,60 192,50 204,50" fill="#41648C"/>
            <circle cx="180" cy="24" r="3.5" fill="#2E2D25"/>
            <circle cx="180" cy="36" r="3.5" fill="#2E2D25"/>
            <circle cx="180" cy="48" r="3.5" fill="#2E2D25"/>

            <!-- Kotak 4: Tanda Tanya -->
            <rect x="246" y="10" width="64" height="64" rx="10" fill="#EEF3F8" stroke="#41648C" stroke-width="2" stroke-dasharray="4 3"/>
            <text x="278" y="49" text-anchor="middle" font-size="24" font-weight="800" fill="#41648C">?</text>
          </svg>
          <div class="text-[11px] text-slate-500 mt-1">Ilustrasi Soal Figural No. ${num}</div>
        </div>
      `;
    }

    function showToast(message, type = 'info') {
      const container = document.getElementById('toast-container');
      if (!container) return;

      const colors = {
        success: 'bg-emerald-600 text-white border-emerald-500',
        error: 'bg-rose-600 text-white border-rose-500',
        warning: 'bg-amber-500 text-slate-950 border-amber-400',
        info: 'bg-slate-900 text-white border-slate-700'
      };

      const toast = document.createElement('div');
      toast.className = `pointer-events-auto px-4 py-3 border shadow-lg text-xs sm:text-sm font-semibold flex items-center gap-2 animate-fade-in max-w-xs sm:max-w-sm ${colors[type] || colors.info}`;
      toast.textContent = message;
      container.appendChild(toast);

      setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.25s ease';
        setTimeout(() => toast.remove(), 260);
      }, 3000);
    }

    function closeModal() {
      const modal = document.getElementById('custom-modal');
      if (modal) modal.classList.add('hidden');

      // Bersihkan satu entri pengaman setelah modal dashboard ditutup manual.
      const examOverlay = document.getElementById('exam-overlay');
      const examOpen = !!examOverlay && !examOverlay.classList.contains('hidden');

      if (
        AppState.currentView === 'dashboard' &&
        !examOpen &&
        !isHandlingAppPopState &&
        history.state?.berasnBackGuard === true
      ) {
        history.back();
      }
    }

    function openModal(title, bodyHtml, actions = []) {
      const modal = document.getElementById('custom-modal');
      const titleEl = document.getElementById('modal-title');
      const bodyEl = document.getElementById('modal-body');
      const actionsEl = document.getElementById('modal-actions');
      if (!modal || !titleEl || !bodyEl || !actionsEl) return;

      titleEl.textContent = title;
      bodyEl.innerHTML = bodyHtml;
      actionsEl.innerHTML = '';

      const actionList = actions.length > 0 ? actions : [{ label: 'Tutup' }];
      actionList.forEach(act => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = act.label;
        btn.className = act.className || 'px-4 py-2 text-xs sm:text-sm font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition';
        btn.onclick = () => {
          closeModal();
          if (typeof act.onClick === 'function') {
            act.onClick();
          }
        };
        actionsEl.appendChild(btn);
      });

      modal.classList.remove('hidden');
      armBackNavigationGuard();
    }
