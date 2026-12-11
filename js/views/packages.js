    /**
     * 7. VIEW 2: KOLEKSI PAKET SOAL (BANK SOAL RINGKAS + SEARCH + URUTKAN NAMA & WAKTU UNGGAH + TAB GESER SKD & SKB)
     */
    function getPackageTimestamp(pkg, originalIdx) {
      if (pkg && typeof pkg.uploadedTimestamp === 'number') return pkg.uploadedTimestamp;
      if (pkg && pkg.isDefault) return 0;
      if (pkg && typeof pkg.id === 'string') {
        const m = pkg.id.match(/(\d{10,13})/);
        if (m) return parseInt(m[1], 10);
      }
      return originalIdx + 1;
    }

    function renderCompactPackageTray(pkg) {
      const examType = getPackageExamType(pkg);
      const isHtml = Boolean(pkg.rawHtml);
      const qCount = pkg.questions ? pkg.questions.length : 0;
      const mediaCount = (pkg.questions || []).filter(q => q.hasMedia).length;

      return `
        <div class="bg-white/95 p-3.5 sm:px-4 sm:py-3 shadow-2xs transition flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="min-w-0 flex items-start sm:items-center gap-3">
            <span class="px-2.5 py-1 text-xs font-bold shrink-0 ${examType === 'SKB' ? 'bg-teal-100 text-teal-800' : 'bg-blue-100 text-blue-800'}">
              ${examType}
            </span>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-1.5">
                <h4 class="font-bold text-xs sm:text-sm text-slate-900 truncate">${escapeHtml(pkg.title)}</h4>
                ${pkg.isDefault ? '<span class="px-2 py-0.5 bg-slate-100 text-slate-600 text-[11px] font-semibold">Bawaan</span>' : ''}
                ${isHtml ? '<span class="px-2 py-0.5 bg-amber-100 text-amber-800 text-[11px] font-semibold">HTML</span>' : ''}
                ${mediaCount > 0 ? `<span class="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-[11px] font-semibold">${mediaCount} Gambar/Tabel</span>` : ''}
              </div>
              <div class="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-2">
                <span>${isHtml ? 'File HTML Interaktif' : `${qCount} Soal`}</span>
                <span>/</span>
                <span>${formatDurationHours(pkg.durationMinutes || 100)}</span>
                <span>/</span>
                <span>${escapeHtml(pkg.uploadedAt || 'Tersimpan')}</span>
              </div>
            </div>
          </div>

          <div class="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
            ${isHtml ? `
              <button onclick="openHtmlExamViewer('${pkg.id}')" class="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs transition">
                Buka Ujian
              </button>
            ` : `
              <button onclick="openStartExamModal('${pkg.id}')" class="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition">
                Kerjakan
              </button>
            `}
            ${true ? `
              <button onclick="confirmDeletePackage('${pkg.id}')" class="p-1.5 bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white transition shadow-sm" title="Hapus Paket">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
              </button>
            ` : ''}
          </div>
        </div>
      `;
    }

    // pencarian paket
    const SEARCH_NUM_WORDS = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh'];
    const SEARCH_ROMANS = ['', 'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'];

    function normalizeSearchText(s) {
      return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/([a-z])(\d)/g, '$1 $2').replace(/(\d)([a-z])/g, '$1 $2')
        .replace(/[^a-z0-9]+/g, ' ').trim();
    }

    function expandSearchToken(tok) {
      const out = new Set([tok]);
      let n = /^\d+$/.test(tok) ? parseInt(tok, 10) : -1;
      if (n < 0) {
        const w = SEARCH_NUM_WORDS.indexOf(tok);
        const r = SEARCH_ROMANS.indexOf(tok);
        n = w >= 0 ? w : (r > 0 ? r : -1);
      }
      if (n >= 0 && n <= 10) {
        out.add(String(n));
        out.add(SEARCH_NUM_WORDS[n]);
        if (SEARCH_ROMANS[n]) out.add(SEARCH_ROMANS[n]);
      }
      return [...out];
    }

    function withinOneEdit(a, b) {
      if (Math.abs(a.length - b.length) > 1) return false;
      let i = 0, j = 0, edits = 0;
      while (i < a.length && j < b.length) {
        if (a[i] === b[j]) { i++; j++; continue; }
        if (++edits > 1) return false;
        if (a.length > b.length) i++;
        else if (a.length < b.length) j++;
        else { i++; j++; }
      }
      return edits + (a.length - i) + (b.length - j) <= 1;
    }

    const packageSearchCache = new Map();
    function getPackageSearchIndex(pkg) {
      const qs = pkg.questions || [];
      const key = `${pkg.title}|${pkg.fileName}|${pkg.regulation}|${qs.length}`;
      const cached = packageSearchCache.get(pkg.id);
      if (cached && cached.key === key) return cached;
      const main = normalizeSearchText(`${pkg.title || ''} ${pkg.fileName || ''} ${pkg.regulation || ''} ${getPackageExamType(pkg)}`).split(' ').filter(Boolean);
      const subs = new Set();
      qs.forEach(q => { if (q.category) subs.add(q.category); if (q.subtopic) subs.add(q.subtopic); });
      const side = normalizeSearchText([...subs].join(' ')).split(' ').filter(Boolean);
      const idx = { key, main, side, title: normalizeSearchText(pkg.title) };
      packageSearchCache.set(pkg.id, idx);
      return idx;
    }

    function scoreSearchToken(tok, docTokens) {
      let best = 0;
      for (const a of expandSearchToken(tok)) {
        const isNum = /^\d+$/.test(a);
        for (const d of docTokens) {
          let s = 0;
          if (d === a) s = 100;
          else if (d.startsWith(a)) s = isNum ? 40 : 60;
          else if (a.length >= 2 && d.includes(a)) s = 30;
          else if (a.length >= 4 && d.length >= 4 && withinOneEdit(a, d)) s = 20;
          if (s && a !== tok) s -= 5;
          if (s > best) best = s;
        }
      }
      return best;
    }

    function scorePackageForQuery(pkg, qTokens) {
      const idx = getPackageSearchIndex(pkg);
      let total = 0;
      for (const tok of qTokens) {
        const s = Math.max(scoreSearchToken(tok, idx.main), scoreSearchToken(tok, idx.side) * 0.5);
        if (!s) return 0;
        total += s;
      }
      if (idx.title.includes(qTokens.join(' '))) total += 30;
      return total;
    }

    const SKD_MAX = { TWK: 150, TIU: 175, TKP: 225 };
    function getCategoryMax(rec, cat) {
      const items = Array.isArray(rec.reviewItems) ? rec.reviewItems : [];
      if (!items.length) return SKD_MAX[cat];
      return items.filter(i => (i.category || '').toUpperCase() === cat).length * 5;
    }
    function fmtCatScore(rec, cat, val) {
      const max = getCategoryMax(rec, cat);
      return max ? `${val}/${max}` : '-';
    }

    function getSkdPassingStatus(rec) {
      if (!rec || rec.examType !== 'SKD' || rec.modeLabel !== 'Simulasi Penuh') return null;
      const passed = Number(rec.twk) >= 65 && Number(rec.tiu) >= 80 && Number(rec.tkp) >= 166;
      return passed ? 'Memenuhi Passing Grade' : 'Tidak Lolos';
    }

    function renderPackagesListContent() {
      const activeTab = AppState.packagesTab === 'SKB' ? 'SKB' : 'SKD';
      const query = (AppState.packageSearchQuery || '').trim().toLowerCase();

      const qTokens = normalizeSearchText(AppState.packageSearchQuery).split(' ').filter(Boolean);
      const otherTab = activeTab === 'SKD' ? 'SKB' : 'SKD';
      let indexedPackages = AppState.packages
        .map((pkg, originalIdx) => ({ pkg, originalIdx, score: 0 }))
        .filter(({ pkg }) => !isBuiltinPackageId(pkg.id) && getPackageExamType(pkg) === activeTab);
      let otherTabHits = 0;
      if (qTokens.length) {
        const scored = indexedPackages
          .map(it => ({ ...it, score: scorePackageForQuery(it.pkg, qTokens) }))
          .filter(it => it.score > 0);
        const top = Math.max(0, ...scored.map(it => it.score));
        indexedPackages = scored.filter(it => it.score >= top * 0.7);
        otherTabHits = AppState.packages.filter(p => !isBuiltinPackageId(p.id) && getPackageExamType(p) === otherTab && scorePackageForQuery(p, qTokens) > 0).length;
      }
      const otherTabHint = otherTabHits
        ? `<p class="text-xs text-slate-500 mb-2">${otherTabHits} paket cocok di tab ${otherTab}. <button type="button" onclick="setPackagesTab('${otherTab}')" class="font-semibold underline">Buka</button></p>`
        : '';

      const dir = AppState.packagesSortOrder === 'asc' ? 1 : -1;
      const sortedPackages = indexedPackages
        .slice()
        .sort((a, b) => {
          if (qTokens.length && a.score !== b.score) return b.score - a.score;
          if (AppState.packagesSortBy === 'name') {
            return (a.pkg.title || '').localeCompare(b.pkg.title || '', 'id', { sensitivity: 'base' }) * dir;
          }
          // Default & 'time': urut berdasarkan waktu/tanggal diunggah
          return (getPackageTimestamp(a.pkg, a.originalIdx) - getPackageTimestamp(b.pkg, b.originalIdx)) * dir;
        })
        .map(item => item.pkg);

      if (sortedPackages.length === 0) {
        return `
          <div class="bg-white/95 border border-dashed border-slate-300 p-5 text-center space-y-2">
            <p class="text-xs sm:text-sm font-semibold text-slate-600">
              ${query ? `Tidak ada paket unggahan ${activeTab} yang cocok dengan "${escapeHtml(AppState.packageSearchQuery)}".` : `Belum ada paket unggahan ${activeTab}.`}
            </p>
            ${otherTabHint}
            <button onclick="AppState.uploadExamType='${activeTab}'; navigateTo('upload')" class="inline-flex items-center gap-1.5 px-4 py-2 ${activeTab === 'SKB' ? 'bg-teal-600 hover:bg-teal-700' : 'bg-blue-600 hover:bg-blue-700'} text-white font-bold text-xs transition">
              + Unggah Paket Soal ${activeTab}
            </button>
          </div>
        `;
      }

      return `${otherTabHint}<div class="space-y-2.5">${sortedPackages.map(renderCompactPackageTray).join('')}</div>`;
    }

    function setPackagesSort(field) {
      if (AppState.packagesSortBy === field) {
        AppState.packagesSortOrder = AppState.packagesSortOrder === 'asc' ? 'desc' : 'asc';
      } else {
        AppState.packagesSortBy = field;
        AppState.packagesSortOrder = field === 'name' ? 'asc' : 'desc';
      }
      renderCurrentView();
    }

    function renderBuiltinCatalog() {
      const entries = getBuiltinPackageCatalog().filter(item => item.examType === AppState.packagesTab);
      if (!entries.length) return '';
      let html = '<section class="space-y-2"><h3 class="text-sm font-bold text-slate-900">Katalog Paket Bawaan</h3><p class="text-[11px] text-slate-500">Unduh untuk digunakan, termasuk saat offline.</p><div class="space-y-2">';
      entries.forEach(item => {
        const downloaded = AppState.packages.some(pkg => pkg.id === item.id);
        const action = downloaded ? "confirmDeletePackage('" + item.id + "')" : "downloadBuiltinPackage('" + item.id + "')";
        if (downloaded) {
          html += '<article class="border border-slate-200 bg-white/95 p-3 flex items-start justify-between gap-3"><div class="min-w-0"><div class="flex items-center gap-2 flex-wrap"><h4 class="text-xs sm:text-sm font-bold text-slate-900">' + escapeHtml(item.title) + '</h4><span class="text-[10px] font-bold text-emerald-700">Tersimpan</span></div><p class="mt-1 text-[11px] text-slate-500">' + (Number(item.questionCount) || 0) + ' soal · ' + formatDurationHours(item.durationMinutes || 100) + '</p><p class="mt-1 text-[11px] text-slate-600">' + escapeHtml(item.description || '') + '</p></div><div class="flex flex-col gap-1"><button type="button" onclick="openStartExamModal(\'' + item.id + '\')" class="shrink-0 px-3 py-2 text-[11px] font-bold bg-blue-600 text-white">Kerjakan</button><button type="button" onclick="' + action + '" class="shrink-0 px-3 py-2 text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">Hapus</button></div></article>';
        } else {
          html += '<article class="border border-slate-200 bg-white/95 p-3 flex items-start justify-between gap-3"><div class="min-w-0"><div class="flex items-center gap-2 flex-wrap"><h4 class="text-xs sm:text-sm font-bold text-slate-900">' + escapeHtml(item.title) + '</h4><span class="text-[10px] font-bold text-slate-600">Belum diunduh</span></div><p class="mt-1 text-[11px] text-slate-500">' + (Number(item.questionCount) || 0) + ' soal · ' + formatDurationHours(item.durationMinutes || 100) + '</p><p class="mt-1 text-[11px] text-slate-600">' + escapeHtml(item.description || '') + '</p></div><button type="button" onclick="' + action + '" class="shrink-0 px-3 py-2 text-[11px] font-bold bg-blue-600 text-white">Unduh</button></article>';
        }
      });
      return html + '</div></section>';
    }

    async function downloadBuiltinPackage(id) {
      try {
        if (!navigator.onLine && !AppState.packages.some(pkg => pkg.id === id)) throw new Error('Paket belum tersimpan. Sambungkan internet untuk mengunduhnya.');
        await loadBuiltinPackageById(id);
        showToast('Paket berhasil diunduh dan siap digunakan offline.', 'success');
      } catch (error) { showToast(error.message || 'Paket gagal diunduh.', 'error'); }
      finally { renderCurrentView(); }
    }

    function renderPackagesView() {
      const activeTab = AppState.packagesTab === 'SKB' ? 'SKB' : 'SKD';
      const isSkb = activeTab === 'SKB';
      const skdCount = getBuiltinPackageCatalog().filter(p => p.examType === 'SKD').length + AppState.packages.filter(p => !isBuiltinPackageId(p.id) && getPackageExamType(p) === 'SKD').length;
      const skbCount = getBuiltinPackageCatalog().filter(p => p.examType === 'SKB').length + AppState.packages.filter(p => !isBuiltinPackageId(p.id) && getPackageExamType(p) === 'SKB').length;

      const sortArrow = (field) => {
        if (AppState.packagesSortBy !== field) return '';
        return AppState.packagesSortOrder === 'asc' ? ' ↑' : ' ↓';
      };

      const sortBtnClass = (field) => {
        const active = AppState.packagesSortBy === field;
        if (!active) return 'bg-slate-100 text-slate-700 hover:bg-slate-200';
        return isSkb ? 'bg-teal-600 text-white' : 'bg-blue-600 text-white';
      };

      return `
        <div class="space-y-4 animate-fade-in">
          <!-- Header Bank Soal dengan Border Putih -->
          <div class="bg-white/95 p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Bank Soal</h2>
              <p class="text-xs sm:text-sm text-slate-600 mt-0.5">Pilih paket soal untuk memulai simulasi CAT atau pelajari detail dan pembahasan soal</p>
            </div>
            <button onclick="AppState.uploadExamType='${activeTab}'; navigateTo('upload')" class="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition self-start sm:self-auto shrink-0">
              + Unggah Soal Baru
            </button>
          </div>

          ${renderBuiltinCatalog()}

          <!-- Kolom Pencarian Paket Soal -->
          <div class="relative">
            <svg class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 103.5 10.5a7.5 7.5 0 0013.15 6.15z"/>
            </svg>
            <input
              id="package-search-input"
              type="text"
              value="${escapeHtml(AppState.packageSearchQuery || '')}"
              oninput="handlePackageSearch(this.value)"
              placeholder="Cari nama atau nomor paket ${activeTab}"
              class="w-full pl-10 pr-10 py-2.5 bg-white/95 border border-slate-200 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 shadow-2xs"
            />
            ${AppState.packageSearchQuery ? `
              <button type="button" onclick="AppState.packageSearchQuery=''; renderCurrentView()" class="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-slate-700 px-1.5">
                ✕
              </button>
            ` : ''}
          </div>

          <!-- Tab Geser SKD & SKB -->
          <div class="grid grid-cols-2 gap-2 p-1.5 bg-slate-200/70">
            <button type="button" onclick="setPackagesTab('SKD')" class="py-2.5 px-3 text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 ${activeTab === 'SKD' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'}">
              <span>Paket SKD</span>
              <span class="px-2 py-0.5 text-xs ${activeTab === 'SKD' ? 'bg-blue-100 text-blue-800' : 'bg-slate-300/70 text-slate-700'}">${skdCount}</span>
            </button>
            <button type="button" onclick="setPackagesTab('SKB')" class="py-2.5 px-3 text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 ${activeTab === 'SKB' ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'}">
              <span>Paket SKB</span>
              <span class="px-2 py-0.5 text-xs ${activeTab === 'SKB' ? 'bg-teal-100 text-teal-800' : 'bg-slate-300/70 text-slate-700'}">${skbCount}</span>
            </button>
          </div>

          <!-- Kontrol Urutkan Rapih (Nama & Waktu Unggah Asc/Desc) -->
          <div class="flex flex-wrap items-center justify-between gap-2 bg-white/95 px-3.5 py-2.5 shadow-2xs">
            <span class="text-xs font-bold text-slate-600">Urutkan berdasarkan (klik ulang untuk Asc/Desc):</span>
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" onclick="setPackagesSort('name')" class="px-3 py-1.5 text-xs font-bold transition ${sortBtnClass('name')}">
                Nama${sortArrow('name')}
              </button>
              <button type="button" onclick="setPackagesSort('time')" class="px-3 py-1.5 text-xs font-bold transition ${sortBtnClass('time')}">
                Waktu Unggah${sortArrow('time')}
              </button>
            </div>
          </div>

          <!-- Area Daftar Paket (Mendukung Swipe Kiri/Kanan) -->
          <div id="packages-swipe-area" class="touch-pan-y min-h-[200px]">
            <div id="packages-list-container">
              ${renderPackagesListContent()}
            </div>
          </div>
        </div>
      `;
    }

    function setupPackagesSwipe() {
      const area = document.getElementById('packages-swipe-area');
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
          if (dx < 0 && AppState.packagesTab === 'SKD') {
            setPackagesTab('SKB');
          } else if (dx > 0 && AppState.packagesTab === 'SKB') {
            setPackagesTab('SKD');
          }
        }
      }, { passive: true });
    }

    function setPackagesTab(tab) {
      AppState.packagesTab = tab === 'SKB' ? 'SKB' : 'SKD';
      renderCurrentView();
    }

    function handlePackageSearch(val) {
      AppState.packageSearchQuery = val;
      const listContainer = document.getElementById('packages-list-container');
      if (listContainer) {
        listContainer.innerHTML = renderPackagesListContent();
      } else {
        renderCurrentView();
      }
    }

    const DetailModalState = {
      pkgId: null,
      category: 'ALL',
      selectedIndex: 0
    };

    function getFilteredDetailQuestions(pkg, category) {
      const qs = (pkg && pkg.questions) ? pkg.questions : [];
      if (getPackageExamType(pkg) !== 'SKD' || category === 'ALL') return qs;
      return qs.filter(q => (q.category || '').toUpperCase() === category);
    }

    function renderPackageDetailDynamic() {
      const pkg = AppState.packages.find(p => p.id === DetailModalState.pkgId);
      if (!pkg) return '';

      const examType = getPackageExamType(pkg);
      const isSkd = examType === 'SKD';
      const allQs = pkg.questions || [];
      const filteredQs = getFilteredDetailQuestions(pkg, DetailModalState.category);

      if (DetailModalState.selectedIndex >= filteredQs.length) {
        DetailModalState.selectedIndex = 0;
      }

      const activeQ = filteredQs[DetailModalState.selectedIndex] || null;
      const twkCount = allQs.filter(q => (q.category || '').toUpperCase() === 'TWK').length;
      const tiuCount = allQs.filter(q => (q.category || '').toUpperCase() === 'TIU').length;
      const tkpCount = allQs.filter(q => (q.category || '').toUpperCase() === 'TKP').length;

      return `
        <div class="space-y-3">
          <div class="flex flex-wrap gap-1.5 text-xs">
            <span class="px-2.5 py-1 bg-blue-50 text-blue-800 font-bold">${examType}</span>
            <span class="px-2.5 py-1 bg-slate-100 text-slate-700 font-semibold">${allQs.length} Soal</span>
            <span class="px-2.5 py-1 bg-slate-100 text-slate-700 font-semibold">${formatDurationHours(pkg.durationMinutes || 100)}</span>
          </div>

          ${isSkd ? `
            <div class="flex flex-wrap gap-1.5 pt-1">
              <button type="button" onclick="selectDetailCategory('ALL')" class="px-2.5 py-1.5 text-xs font-bold transition ${DetailModalState.category === 'ALL' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">
                Semua (${allQs.length})
              </button>
              <button type="button" onclick="selectDetailCategory('TWK')" class="px-2.5 py-1.5 text-xs font-bold transition ${DetailModalState.category === 'TWK' ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-800 hover:bg-blue-100'}">
                TWK (${twkCount})
              </button>
              <button type="button" onclick="selectDetailCategory('TIU')" class="px-2.5 py-1.5 text-xs font-bold transition ${DetailModalState.category === 'TIU' ? 'bg-indigo-600 text-white' : 'bg-indigo-50 text-indigo-800 hover:bg-indigo-100'}">
                TIU (${tiuCount})
              </button>
              <button type="button" onclick="selectDetailCategory('TKP')" class="px-2.5 py-1.5 text-xs font-bold transition ${DetailModalState.category === 'TKP' ? 'bg-purple-600 text-white' : 'bg-purple-50 text-purple-800 hover:bg-purple-100'}">
                TKP (${tkpCount})
              </button>
            </div>
          ` : ''}

          <!-- Pilihan Nomor Soal -->
          <div class="space-y-1.5">
            <div class="text-xs font-bold text-slate-500">Pilih Nomor Soal untuk Pembahasan:</div>
            <div class="max-h-28 overflow-y-auto p-2 bg-slate-50 grid grid-cols-6 sm:grid-cols-9 gap-1.5">
              ${filteredQs.map((q, idx) => {
                const isSelected = idx === DetailModalState.selectedIndex;
                return `
                  <button type="button" onclick="selectDetailQuestionIndex(${idx})" class="h-7 text-xs font-bold transition ${isSelected ? 'bg-blue-600 text-white shadow-2xs' : 'bg-white border border-slate-200 text-slate-700 hover:border-blue-400'}">
                    ${q.num}
                  </button>
                `;
              }).join('')}
            </div></nav>

          <!-- Detail Soal & Pembahasan Nomor Terpilih -->
          ${activeQ ? `
            <div class="max-h-72 overflow-y-auto p-3.5 bg-white space-y-2.5 text-xs">
              <div class="flex flex-wrap items-center justify-between gap-2 pb-2">
                <div class="flex items-center gap-1.5">
                  <span class="px-2 py-0.5 bg-slate-900 text-white font-bold">No. ${activeQ.num}</span>
                  <span class="px-2 py-0.5 bg-blue-50 text-blue-800 font-semibold">${escapeHtml(activeQ.category || examType)}${activeQ.subtopic ? ' - ' + escapeHtml(activeQ.subtopic) : ''}</span>
                </div>
                <span class="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold">
                  ${activeQ.scores ? 'Skor TKP (1–5)' : `Kunci: ${escapeHtml(activeQ.answer || '-')}`}
                </span>
              </div>

              <div class="text-slate-800 font-medium leading-relaxed">${renderRichQuestionText(activeQ)}</div>

              ${(activeQ.figural && pkg.id === 'pkg-skd-default-2026') ? `
                <div class="pt-1 overflow-x-auto">${renderFiguralSVG(activeQ.num)}</div>
              ` : ''}

              <div class="space-y-1.5">
                ${Object.entries(activeQ.options || {}).map(([key, val]) => {
                  const isTkp = Boolean(activeQ.scores);
                  const pts = isTkp ? (activeQ.scores[key] || 0) : 0;
                  const isBest = isTkp ? pts === 5 : ((activeQ.answer || '').toUpperCase() === key);
                  return `
                    <div class="p-2 border ${isBest ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-semibold' : 'bg-slate-50 border-slate-200 text-slate-700'} flex items-start justify-between gap-2">
                      <span class="flex items-start gap-1.5 min-w-0"><strong>${key}.</strong> ${renderRichOptionText(activeQ, key, val)}</span>
                      <span class="shrink-0 text-[11px] font-bold">
                        ${isTkp ? `[${pts} Poin]` : ''}
                        ${isBest ? ' ✓' : ''}
                      </span>
                    </div>
                  `;
                }).join('')}
              </div>

              <div class="p-3 bg-blue-50/80 text-slate-700 leading-relaxed">
                <strong class="text-blue-900">Pembahasan:</strong> ${renderRichExplanationText(activeQ)}
              </div>

              <div class="flex items-center justify-between pt-1">
                <button type="button" onclick="selectDetailQuestionIndex(${DetailModalState.selectedIndex - 1})" ${DetailModalState.selectedIndex <= 0 ? 'disabled' : ''} class="px-2.5 py-1 bg-slate-100 text-slate-700 font-semibold disabled:opacity-40 hover:bg-slate-200">
                  ← Sebelumnya
                </button>
                <span class="text-xs text-slate-400">${DetailModalState.selectedIndex + 1} / ${filteredQs.length}</span>
                <button type="button" onclick="selectDetailQuestionIndex(${DetailModalState.selectedIndex + 1})" ${DetailModalState.selectedIndex >= filteredQs.length - 1 ? 'disabled' : ''} class="px-2.5 py-1 bg-slate-100 text-slate-700 font-semibold disabled:opacity-40 hover:bg-slate-200">
                  Berikutnya →
                </button>
              </div>
            </div>
          ` : `
            <p class="text-xs text-slate-500 text-center py-4">Tidak ada butir soal pada kategori ini.</p>
          `}
        </div>
      `;
    }

    function refreshPackageDetailModal() {
      const container = document.getElementById('pkg-detail-dynamic-container');
      if (container) {
        container.innerHTML = renderPackageDetailDynamic();
      }
    }

    function selectDetailCategory(cat) {
      DetailModalState.category = cat;
      DetailModalState.selectedIndex = 0;
      refreshPackageDetailModal();
    }

    function selectDetailQuestionIndex(idx) {
      const pkg = AppState.packages.find(p => p.id === DetailModalState.pkgId);
      if (!pkg) return;
      const filteredQs = getFilteredDetailQuestions(pkg, DetailModalState.category);
      if (idx >= 0 && idx < filteredQs.length) {
        DetailModalState.selectedIndex = idx;
        refreshPackageDetailModal();
      }
    }

    function openPackageDetailModal(pkgId) {
      const pkg = AppState.packages.find(p => p.id === pkgId);
      if (!pkg) return;

      DetailModalState.pkgId = pkgId;
      DetailModalState.category = 'ALL';
      DetailModalState.selectedIndex = 0;

      openModal(
        `Detail & Pembahasan: ${pkg.title}`,
        `<div id="pkg-detail-dynamic-container">${renderPackageDetailDynamic()}</div>`,
        [
          { label: 'Tutup' },
          {
            label: 'Mulai Kerjakan',
            className: 'px-4 py-2 text-xs sm:text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 transition',
            onClick: () => openStartExamModal(pkg.id)
          }
        ]
      );
    }

    function confirmDeletePackage(pkgId) {
      const pkg = AppState.packages.find(p => p.id === pkgId);
      if (!pkg) return;

      openModal(
        'Hapus Paket Soal?',
        `<p>Apakah Anda yakin ingin menghapus paket soal <strong>${escapeHtml(pkg.title)}</strong> dari perangkat?</p>`,
        [
          { label: 'Batal' },
          {
            label: 'Ya, Hapus',
            className: 'px-4 py-2 text-xs sm:text-sm font-bold bg-rose-600 text-white hover:bg-rose-700 transition',
            onClick: async () => {
              if ((AppState.exam.active && AppState.exam.packageId === pkgId) || (AppState.pausedExam && AppState.pausedExam.packageId === pkgId)) { showToast('Paket masih digunakan oleh sesi ujian aktif atau tertunda. Lanjutkan atau hapus sesi tersebut terlebih dahulu.', 'warning'); return; }
              AppState.packages = AppState.packages.filter(p => p.id !== pkgId);
              await savePackagesToStorage();
              await removeBuiltinPackagePayload(pkgId);
              showToast('Paket soal dihapus dari perangkat. Riwayat skor tetap aman.', 'success');
              renderCurrentView();
            }
          }
        ]
      );
    }
