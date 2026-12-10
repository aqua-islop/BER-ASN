    /**
     * 8. VIEW 3: UNGGAH SOAL BARU (.DOCX / .HTML / .TXT) UNTUK SKD & SKB
     *    MENDUKUNG DETEKSI TABEL, GAMBAR, SUBTES (TWK - Nasionalisme / SKB - ...), DAN NILAI 1-5 SECARA ACAK DI TKP
     */
    function setUploadExamType(type) {
      AppState.uploadExamType = type === 'SKB' ? 'SKB' : 'SKD';
      if (AppState.pendingUpload) {
        AppState.pendingUpload.examType = AppState.uploadExamType;
        AppState.pendingUpload.durationMinutes = AppState.uploadExamType === 'SKB' ? 90 : 100;
      }
      renderCurrentView();
    }

    function setupUploadSwipe() {
      const area = document.getElementById('upload-swipe-area');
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
          if (dx < 0 && AppState.uploadExamType === 'SKD') {
            setUploadExamType('SKB');
          } else if (dx > 0 && AppState.uploadExamType === 'SKB') {
            setUploadExamType('SKD');
          }
        }
      }, { passive: true });
    }

    function renderUploadView() {
      const uploadType = AppState.uploadExamType === 'SKB' ? 'SKB' : 'SKD';
      const isSkb = uploadType === 'SKB';
      const pending = AppState.pendingUpload;
      const pendingQuestions = (pending && pending.questions) ? pending.questions : [];
      const pendingMediaCount = pendingQuestions.filter(q => q.hasMedia).length;
      const pendingTwkCount = pendingQuestions.filter(q => (q.category || '').toUpperCase() === 'TWK').length;
      const pendingTiuCount = pendingQuestions.filter(q => (q.category || '').toUpperCase() === 'TIU').length;
      const pendingTkpCount = pendingQuestions.filter(q => (q.category || '').toUpperCase() === 'TKP').length;
      const pendingTkpWeightedCount = pendingQuestions.filter(q => q.scores && Object.keys(q.scores).length >= 2).length;
      const detectedSubtopics = [...new Set(
        pendingQuestions
          .map(q => (q.subtopic || '').trim())
          .filter(s => s && !/^Subtes\s+(TWK|TIU|TKP)$/i.test(s) && s !== 'Kompetensi Bidang')
      )];
      const sampleMediaQuestion = pendingQuestions.find(q => q.hasMedia) || null;
      const sampleTkpQuestion = pendingQuestions.find(q => q.scores && Object.keys(q.scores).length >= 2) || null;

      return `
        <div class="space-y-4 animate-fade-in">
          <!-- Header Unggah Paket Soal dengan Border Putih -->
          <div class="bg-white/95 p-4 sm:p-5 shadow-2xs">
            <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Unggah Paket Soal Baru</h2>
            <p class="text-xs sm:text-sm text-slate-600 mt-0.5">Pilih kategori ujian SKD atau SKB, lalu unggah file dokumen (.DOCX, .HTML, atau .TXT)</p>
          </div>

          <!-- Pilihan Unggah SKD vs SKB -->
          <div class="grid grid-cols-2 gap-3">
            <button type="button" onclick="setUploadExamType('SKD')" class="p-4 border-2 text-left transition flex items-center gap-3 ${!isSkb ? 'border-blue-600 bg-blue-50/80' : 'border-slate-200 bg-white/95 hover:border-blue-300'}">
              <div class="w-10 h-10 font-bold text-xs flex items-center justify-center shrink-0 ${!isSkb ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}">SKD</div>
              <div class="min-w-0">
                <div class="font-bold text-xs sm:text-sm text-slate-900">Unggah Soal SKD</div>
                <div class="text-xs text-slate-500 truncate">TWK, TIU, TKP (1 jam 40 menit)</div>
              </div>
            </button>

            <button type="button" onclick="setUploadExamType('SKB')" class="p-4 border-2 text-left transition flex items-center gap-3 ${isSkb ? 'border-teal-600 bg-teal-50/80' : 'border-slate-200 bg-white/95 hover:border-teal-300'}">
              <div class="w-10 h-10 font-bold text-xs flex items-center justify-center shrink-0 ${isSkb ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-700'}">SKB</div>
              <div class="min-w-0">
                <div class="font-bold text-xs sm:text-sm text-slate-900">Unggah Soal SKB</div>
                <div class="text-xs text-slate-500 truncate">Kompetensi Bidang (1 jam 30 menit)</div>
              </div>
            </button>
          </div>

          <div id="upload-swipe-area" class="touch-pan-y">
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <!-- Area Dropzone Upload -->
              <div class="bg-white/95 p-4 shadow-xs space-y-4">
                <div class="flex items-center justify-between">
                  <span class="px-2.5 py-1 text-xs font-bold ${isSkb ? 'bg-teal-100 text-teal-800' : 'bg-blue-100 text-blue-800'}">
                    Mode Unggah: Paket ${uploadType}
                  </span>
                </div>

                <div id="upload-dropzone" onclick="document.getElementById('docx-file-input').click()" class="border-2 border-dashed ${isSkb ? 'border-teal-300 bg-teal-50/30 hover:bg-teal-50' : 'border-blue-300 bg-blue-50/30 hover:bg-blue-50'} p-5 text-center cursor-pointer transition">
                  <div class="w-14 h-14 mx-auto ${isSkb ? 'bg-teal-100 text-teal-600' : 'bg-blue-100 text-blue-600'} flex items-center justify-center mb-3">
                    <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"/></svg>
                  </div>
                  <h3 class="font-bold text-slate-900 text-base">Pilih atau Tarik File Soal ${uploadType} ke Sini</h3>
                  <p class="text-xs text-slate-500 mt-1">Mendukung dokumen <strong>.docx</strong> (Word beserta tabel &amp; gambar), <strong>.html</strong>, atau <strong>.txt</strong></p>
                  <input id="docx-file-input" type="file" accept=".docx,.html,.htm,.txt" class="hidden" onchange="handleFileInputChange(event)" />
                </div>

                ${pending ? `
                  <div class="p-4 bg-emerald-50 space-y-3 animate-fade-in">
                    <div class="flex items-start justify-between gap-2">
                      <div>
                        <span class="text-xs font-bold text-emerald-700">File Siap Disimpan (${pending.examType || uploadType})</span>
                        <h4 class="font-bold text-slate-900 text-sm">${escapeHtml(pending.fileName)}</h4>
                        <p class="text-xs text-slate-600 mt-0.5">${pending.rawHtml ? 'Mode Tampilan HTML Interaktif Penuh' : `${pendingQuestions.length} butir soal berhasil diproses (termasuk gambar/tabel jika ada)`}</p>
                      </div>
                      <button onclick="AppState.pendingUpload=null; renderCurrentView()" class="text-xs text-slate-500 hover:text-rose-600 font-semibold">Batal</button>
                    </div>

                    ${!pending.rawHtml ? `
                      <div class="flex flex-wrap gap-1.5 text-xs">
                        ${(pending.examType || uploadType) === 'SKD' ? `
                          <span class="px-2 py-0.5 bg-blue-100 text-blue-800 font-bold">TWK: ${pendingTwkCount}</span>
                          <span class="px-2 py-0.5 bg-indigo-100 text-indigo-800 font-bold">TIU: ${pendingTiuCount}</span>
                          <span class="px-2 py-0.5 bg-purple-100 text-purple-800 font-bold">TKP: ${pendingTkpCount} (${pendingTkpWeightedCount} soal bobot 1–5)</span>
                        ` : `
                          <span class="px-2 py-0.5 bg-teal-100 text-teal-800 font-bold">SKB: ${pendingQuestions.length} Soal</span>
                        `}
                        ${pendingMediaCount > 0 ? `<span class="px-2 py-0.5 bg-amber-100 text-amber-800 font-bold">${pendingMediaCount} Soal dengan Gambar/Tabel</span>` : ''}
                      </div>

                      ${detectedSubtopics.length > 0 ? `
                        <div class="p-2.5 bg-white text-xs text-slate-700">
                          <strong class="text-emerald-800">Subtes Terdeteksi (${detectedSubtopics.length}):</strong>
                          <span class="text-slate-600">${escapeHtml(detectedSubtopics.join(', '))}</span>
                        </div>
                      ` : ''}

                      ${sampleTkpQuestion ? `
                        <div class="p-2.5 bg-purple-50/70 text-xs text-purple-900">
                          <strong>Contoh Deteksi Bobot TKP (No. ${sampleTkpQuestion.num}):</strong>
                          ${Object.entries(sampleTkpQuestion.scores).map(([k, v]) => `${k}=${v}`).join(', ')}
                        </div>
                      ` : ''}

                      ${sampleMediaQuestion ? `
                        <div class="p-2.5 bg-white text-xs">
                          <div class="text-xs font-bold text-slate-500 mb-1">Pratinjau Gambar/Tabel Terdeteksi (Soal No. ${sampleMediaQuestion.num}):</div>
                          <div class="max-h-36 overflow-y-auto">${renderRichQuestionText(sampleMediaQuestion)}</div>
                        </div>
                      ` : ''}
                    ` : ''}

                    <div>
                      <label class="block text-xs font-semibold text-slate-700 mb-1">Nama Paket Soal</label>
                      <input id="pending-pkg-title" type="text" value="${escapeHtml(pending.title)}" class="w-full px-3.5 py-2 border border-slate-300 text-sm font-medium focus:outline-none focus:border-blue-500" />
                    </div>

                    <button onclick="confirmSaveUploadedPackage()" class="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm transition shadow">
                      Simpan ke Bank Soal ${pending.examType || uploadType}
                    </button>
                  </div>
                ` : ''}
              </div>

              <!-- Panduan & Template Word (Tombol Download di Bawah Tulisan agar Rapih) -->
              <div class="bg-white/95 p-4 shadow-xs space-y-3.5">
                <div class="space-y-1.5">
                  <h3 class="font-bold text-base text-slate-900 leading-snug">Template Format Dokumen Word (${uploadType})</h3>
                  <p class="text-xs text-slate-600 leading-relaxed">
                    ${isSkb
                      ? 'Sistem membaca soal SKB beserta <strong>nama subtes</strong> (misalnya <code class="bg-slate-100 px-1.5 py-0.5 font-semibold">(SKB - Kompetensi Teknis)</code>), <strong>gambar</strong>, serta <strong>tabel</strong> di dalam dokumen Word (.docx).'
                      : 'Sistem membaca soal SKD beserta <strong>jenis subtes</strong> (misalnya <code class="bg-slate-100 px-1.5 py-0.5 font-semibold">(TWK - Nasionalisme)</code>, <code class="bg-slate-100 px-1.5 py-0.5 font-semibold">(TIU - Kemampuan Numerik)</code>, <code class="bg-slate-100 px-1.5 py-0.5 font-semibold">(TKP - Pelayanan Publik)</code>), <strong>gambar</strong>, <strong>tabel</strong>, dan <strong>bobot TKP 1–5</strong>.'}
                  </p>
                </div>

                <div>
                  <button onclick="downloadWordTemplate('${uploadType}')" class="w-full sm:w-auto px-4 py-2.5 ${isSkb ? 'bg-teal-600 hover:bg-teal-700' : 'bg-blue-600 hover:bg-blue-700'} text-white text-xs font-bold transition inline-flex items-center justify-center gap-2 shadow-2xs">
                    <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                    Unduh Template ${uploadType} (.doc)
                  </button>
                </div>

                <pre class="p-3.5 bg-slate-900 text-slate-100 text-xs leading-relaxed overflow-x-auto font-mono">${isSkb ? `1. (SKB - Kompetensi Teknis) Teks pertanyaan kompetensi bidang...
A. Pilihan jawaban A
B. Pilihan jawaban B
C. Pilihan jawaban C
D. Pilihan jawaban D
E. Pilihan jawaban E
Kunci: B
Pembahasan: Penjelasan jawaban yang benar.

2. (SKB - Manajemen & Kebijakan Publik) Teks pertanyaan...
A. Pilihan A
B. Pilihan B
C. Pilihan C
D. Pilihan D
E. Pilihan E
Kunci: A
Pembahasan: Penjelasan sesuai regulasi jabatan.` : `1. (TWK - Nasionalisme) Teks pertanyaan wawasan kebangsaan...
A. Pilihan jawaban A
B. Pilihan jawaban B
C. Pilihan jawaban C
D. Pilihan jawaban D
E. Pilihan jawaban E
Kunci: B
Pembahasan: Penjelasan jawaban yang benar.

2. (TIU - Kemampuan Numerik) Teks pertanyaan TIU...
A. Pilihan A
B. Pilihan B
C. Pilihan C
D. Pilihan D
E. Pilihan E
Kunci: C
Pembahasan: Penjelasan langkah penyelesaian.

3. (TKP - Pelayanan Publik) Teks studi kasus pelayanan publik...
A. Pilihan A (Skor: 3)
B. Pilihan B (Skor: 5)
C. Pilihan C (Skor: 1)
D. Pilihan D (Skor: 4)
E. Pilihan E (Skor: 2)
Pembahasan: Penjelasan prioritas nilai tertinggi.`}</pre>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    function setupDropzone() {
      const dz = document.getElementById('upload-dropzone');
      if (!dz) return;

      dz.addEventListener('dragover', (e) => {
        e.preventDefault();
        dz.classList.add('border-blue-600', 'bg-blue-50');
      });

      dz.addEventListener('dragleave', () => {
        dz.classList.remove('border-blue-600', 'bg-blue-50');
      });

      dz.addEventListener('drop', (e) => {
        e.preventDefault();
        dz.classList.remove('border-blue-600', 'bg-blue-50');
        const files = e.dataTransfer && e.dataTransfer.files;
        if (files && files.length > 0) {
          processUploadedFile(files[0]);
        }
      });
    }

    function handleFileInputChange(event) {
      const file = event.target && event.target.files && event.target.files[0];
      if (file) {
        processUploadedFile(file);
      }
    }

    async function processUploadedFile(file) {
      const fileName = file.name || 'Dokumen_Soal';
      const lower = fileName.toLowerCase();
      const baseTitle = fileName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
      let detectedType = lower.includes('skb') ? 'SKB' : AppState.uploadExamType;
      const defaultDuration = detectedType === 'SKB' ? 90 : 100;

      try {
        if (lower.endsWith('.html') || lower.endsWith('.htm')) {
          const htmlText = await file.text();
          AppState.pendingUpload = {
            examType: detectedType,
            fileName,
            title: baseTitle,
            durationMinutes: defaultDuration,
            rawHtml: htmlText,
            questions: []
          };
          showToast('File HTML berhasil dimuat.', 'success');
          renderCurrentView();
          return;
        }

        let parsedQuestions = [];
        if (lower.endsWith('.docx')) {
          if (typeof mammoth === 'undefined') {
            showToast('Pustaka pembaca .docx sedang dimuat, coba sesaat lagi.', 'warning');
            return;
          }
          const arrayBuffer = await file.arrayBuffer();
          // Gunakan convertToHtml agar gambar (base64 data URI) dan tabel dari Word tetap utuh
          const htmlResult = await mammoth.convertToHtml({ arrayBuffer });
          parsedQuestions = parseStructuredHtmlQuestions(htmlResult.value || '', detectedType);

          if (parsedQuestions.length === 0) {
            const textResult = await mammoth.extractRawText({ arrayBuffer });
            parsedQuestions = parseStructuredQuestions(textResult.value || '', detectedType);
          }
        } else {
          const rawText = await file.text();
          parsedQuestions = parseStructuredQuestions(rawText, detectedType);
        }

        if (parsedQuestions.length === 0) {
          showToast('Format soal tidak terdeteksi. Pastikan mengikuti format nomor soal (1., 2., dst).', 'error');
          return;
        }

        // Jika seluruh soal di dalam file bertanda SKB, otomatis set jenis ujian ke SKB
        const skbTaggedCount = parsedQuestions.filter(q => (q.category || '').toUpperCase() === 'SKB').length;
        if (skbTaggedCount > 0 && skbTaggedCount === parsedQuestions.length) {
          detectedType = 'SKB';
        }

        AppState.pendingUpload = {
          examType: detectedType,
          fileName,
          title: baseTitle,
          durationMinutes: detectedType === 'SKB' ? 90 : 100,
          rawHtml: null,
          questions: parsedQuestions
        };
        showToast(`Berhasil membaca ${parsedQuestions.length} butir soal ${detectedType}.`, 'success');
        renderCurrentView();
      } catch (err) {
        console.error('Upload parse error:', err);
        showToast('Gagal memproses file dokumen. Pastikan file tidak rusak.', 'error');
      }
    }

    function parseCategoryAndSubtopicTag(rawTag) {
      if (!rawTag) return { category: '', subtopic: '' };
      const cleaned = rawTag.replace(/\u00A0/g, ' ').trim();
      const m = cleaned.match(/^(TWK|TIU|TKP|SKB)(?:\s*[\-–—:\/]\s*(.+))?$/i);
      if (!m) return { category: '', subtopic: '' };
      return {
        category: m[1].toUpperCase(),
        subtopic: (m[2] || '').trim()
      };
    }

    function detectSectionInfoFromHeading(line) {
      if (!line) return { category: '', subtopic: '' };
      const trimmed = line.replace(/\u00A0/g, ' ').trim();
      // Abaikan jika baris merupakan nomor soal atau pilihan ganda
      if (/^(?:\d+|[A-E])[\.\)]\s*/i.test(trimmed)) return { category: '', subtopic: '' };
      if (trimmed.length > 160) return { category: '', subtopic: '' };

      // Contoh: "BAGIAN I: TWK - Nasionalisme", "SUBTES: SKB - Kompetensi Teknis", "TES WAWASAN KEBANGSAAN (TWK) - INTEGRITAS"
      const codeSubMatch = trimmed.match(/\b(TWK|TIU|TKP|SKB)\b(?:\s*[\)\]\}]?\s*[\-–—:\/]\s*(.+))?$/i);
      if (codeSubMatch) {
        const cat = codeSubMatch[1].toUpperCase();
        const sub = (codeSubMatch[2] || '').replace(/^[\)\]\}\-–—:\s]+/, '').trim();
        return { category: cat, subtopic: sub };
      }

      if (/\bTES\s+WAWASAN\s+KEBANGSAAN\b/i.test(trimmed)) {
        const subM = trimmed.match(/\bTES\s+WAWASAN\s+KEBANGSAAN\b(?:\s*\(?TWK\)?)?\s*[\-–—:\/]\s*(.+)$/i);
        return { category: 'TWK', subtopic: subM ? subM[1].trim() : '' };
      }
      if (/\bTES\s+INTELEGENSIA\s+UMUM\b|\bTES\s+INTELIGENSIA\s+UMUM\b/i.test(trimmed)) {
        const subM = trimmed.match(/\bTES\s+INTELEG?ENSIA\s+UMUM\b(?:\s*\(?TIU\)?)?\s*[\-–—:\/]\s*(.+)$/i);
        return { category: 'TIU', subtopic: subM ? subM[1].trim() : '' };
      }
      if (/\bTES\s+KARAKTERISTIK\s+PRIBADI\b/i.test(trimmed)) {
        const subM = trimmed.match(/\bTES\s+KARAKTERISTIK\s+PRIBADI\b(?:\s*\(?TKP\)?)?\s*[\-–—:\/]\s*(.+)$/i);
        return { category: 'TKP', subtopic: subM ? subM[1].trim() : '' };
      }
      if (/\bSELEKSI\s+KOMPETENSI\s+BIDANG\b/i.test(trimmed)) {
        const subM = trimmed.match(/\bSELEKSI\s+KOMPETENSI\s+BIDANG\b(?:\s*\(?SKB\)?)?\s*[\-–—:\/]\s*(.+)$/i);
        return { category: 'SKB', subtopic: subM ? subM[1].trim() : '' };
      }

      return { category: '', subtopic: '' };
    }

    function detectInlineQuestionMeta(text) {
      if (!text) return { category: '', subtopic: '' };
      const trimmed = text.replace(/\u00A0/g, ' ').trim();

      // Cocokkan [TWK - Nasionalisme], (TWK - Nasionalisme), {SKB - Teknis}, [TIU], (TKP)
      const bracketMatch = trimmed.match(/[\[\(\{]\s*((?:TWK|TIU|TKP|SKB)(?:\s*[\-–—:\/]\s*[^\]\)\}]+)?)\s*[\]\)\}]/i);
      if (bracketMatch) {
        return parseCategoryAndSubtopicTag(bracketMatch[1]);
      }

      // Cocokkan baris label: "Kategori: TWK - Nasionalisme" atau "Subtes: SKB - Teknis"
      const labelMatch = trimmed.match(/^(?:Kategori|Subtes|Sub\s*[\-–—]?\s*bagian|Jenis|Bagian|Kelompok)\s*[:\-]\s*((?:TWK|TIU|TKP|SKB)(?:\s*[\-–—:\/]\s*.+)?)$/i);
      if (labelMatch) {
        return parseCategoryAndSubtopicTag(labelMatch[1]);
      }

      if (/^Tes\s+Wawasan\s+Kebangsaan\b/i.test(trimmed)) return { category: 'TWK', subtopic: '' };
      if (/^Tes\s+Intelegensia\s+Umum\b|^Tes\s+Inteligensia\s+Umum\b/i.test(trimmed)) return { category: 'TIU', subtopic: '' };
      if (/^Tes\s+Karakteristik\s+Pribadi\b/i.test(trimmed)) return { category: 'TKP', subtopic: '' };
      return { category: '', subtopic: '' };
    }

    function extractOptionScore(rawText) {
      if (!rawText) return { cleanText: '', score: null };
      let cleanText = rawText.replace(/\u00A0/g, ' ').trim();
      let score = null;

      // Pola 1: (Skor: 5) / [Skor 4] / (Nilai: 3) / [Poin: 2] / (Bobot 1)
      const explicitMatch = cleanText.match(/(?:[\[\(\{]\s*(?:Skor|Nilai|Poin|Bobot)\s*[:=\-]?\s*([1-5])\s*[\]\)\}]|(?:Skor|Nilai|Poin|Bobot)\s*[:=\-]\s*([1-5]))\s*$/i);
      if (explicitMatch) {
        score = parseInt(explicitMatch[1] || explicitMatch[2], 10);
        cleanText = cleanText.replace(explicitMatch[0], '').trim();
        return { cleanText, score };
      }

      // Pola 2: Angka skor di akhir pilihan di dalam kurung/kurung siku, misal: "Teks pilihan jawaban (4)" atau "[5]"
      const shortBracketMatch = cleanText.match(/[\[\(\{]\s*([1-5])\s*[\]\)\}]\s*$/);
      if (shortBracketMatch) {
        score = parseInt(shortBracketMatch[1], 10);
        cleanText = cleanText.replace(shortBracketMatch[0], '').trim();
        return { cleanText, score };
      }

      // Pola 3: Akhiran "| 5" atau "= 4"
      const pipeMatch = cleanText.match(/(?:\||=)\s*([1-5])\s*$/);
      if (pipeMatch) {
        score = parseInt(pipeMatch[1], 10);
        cleanText = cleanText.replace(pipeMatch[0], '').trim();
        return { cleanText, score };
      }

      return { cleanText, score: null };
    }

    function stripTrailingScoreFromHtml(html) {
      if (!html) return '';
      const div = document.createElement('div');
      div.innerHTML = html;
      const walker = document.createTreeWalker(div, NodeFilter.SHOW_TEXT, null);
      let lastNonEmpty = null;
      let node;
      while ((node = walker.nextNode())) {
        if ((node.nodeValue || '').trim().length > 0) {
          lastNonEmpty = node;
        }
      }
      if (lastNonEmpty) {
        lastNonEmpty.nodeValue = lastNonEmpty.nodeValue
          .replace(/(?:[\[\(\{]\s*(?:Skor|Nilai|Poin|Bobot)?\s*[:=\-]?\s*[1-5]\s*[\]\)\}]|(?:Skor|Nilai|Poin|Bobot)\s*[:=\-]\s*[1-5]|(?:\||=)\s*[1-5])\s*$/i, '')
          .trimEnd();
      }
      return div.innerHTML;
    }

    function stripLeadingMarkerFromHtml(html, markerRegex, stripSubtestTag = false) {
      const div = document.createElement('div');
      div.innerHTML = html || '';
      const walker = document.createTreeWalker(div, NodeFilter.SHOW_TEXT, null);
      let node;
      while ((node = walker.nextNode())) {
        if ((node.nodeValue || '').trim().length > 0) {
          node.nodeValue = node.nodeValue.replace(markerRegex, '');
          break;
        }
      }

      if (stripSubtestTag) {
        const walker2 = document.createTreeWalker(div, NodeFilter.SHOW_TEXT, null);
        let node2;
        while ((node2 = walker2.nextNode())) {
          if ((node2.nodeValue || '').trim().length > 0) {
            node2.nodeValue = node2.nodeValue.replace(
              /^\s*(?:[\[\(\{]\s*(?:TWK|TIU|TKP|SKB)(?:\s*[\-–—:\/]\s*[^\]\)\}]+)?\s*[\]\)\}]\s*[:\-]?\s*|(?:TWK|TIU|TKP|SKB)\s*[:\-]\s*)/i,
              ''
            );
            break;
          }
        }
      }

      return div.innerHTML;
    }

    function extractBlocksFromDocxHtml(rawHtml) {
      const container = document.createElement('div');
      container.innerHTML = rawHtml || '';
      const blocks = [];

      function walk(parent) {
        Array.from(parent.childNodes).forEach(node => {
          if (node.nodeType !== Node.ELEMENT_NODE) return;
          const tag = node.tagName.toUpperCase();

          if (tag === 'TABLE') {
            blocks.push({
              type: 'table',
              text: (node.textContent || '').replace(/\s+/g, ' ').trim(),
              html: node.outerHTML,
              hasMedia: true
            });
          } else if (tag === 'OL') {
            const startAttr = parseInt(node.getAttribute('start') || '1', 10) || 1;
            Array.from(node.children).forEach((li, idx) => {
              if (li.tagName.toUpperCase() === 'LI') {
                const rawLiText = (li.textContent || '').replace(/\u00A0/g, ' ').trim();
                const hasExistingNum = /^\d+[\.\)]\s*/.test(rawLiText);
                const prefix = hasExistingNum ? '' : `${startAttr + idx}. `;
                blocks.push({
                  type: 'paragraph',
                  text: prefix + rawLiText,
                  html: `<p>${prefix}${li.innerHTML}</p>`,
                  hasMedia: Boolean(li.querySelector('img, table'))
                });
              }
            });
          } else if (tag === 'UL') {
            Array.from(node.children).forEach(li => {
              if (li.tagName.toUpperCase() === 'LI') {
                blocks.push({
                  type: 'paragraph',
                  text: (li.textContent || '').replace(/\u00A0/g, ' ').trim(),
                  html: `<p>${li.innerHTML}</p>`,
                  hasMedia: Boolean(li.querySelector('img, table'))
                });
              }
            });
          } else if (['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE'].includes(tag)) {
            const hasNestedBlock = Array.from(node.children).some(ch =>
              ['P', 'DIV', 'TABLE', 'OL', 'UL', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6'].includes(ch.tagName.toUpperCase())
            );
            if (hasNestedBlock) {
              walk(node);
            } else {
              const hasMedia = Boolean(node.querySelector('img, table'));
              const text = (node.textContent || '').replace(/\u00A0/g, ' ').trim();
              if (text || hasMedia) {
                blocks.push({
                  type: 'paragraph',
                  text,
                  html: node.outerHTML,
                  hasMedia
                });
              }
            }
          } else if (tag === 'IMG') {
            blocks.push({
              type: 'image',
              text: '[Gambar]',
              html: node.outerHTML,
              hasMedia: true
            });
          } else {
            walk(node);
          }
        });
      }

      walk(container);
      return blocks;
    }

    const QUESTION_START_REGEX = /^(\d+)[\.\)]\s*(?:[\[\(\{]\s*((?:TWK|TIU|TKP|SKB)(?:\s*[\-–—:\/]\s*[^\]\)\}]+)?)\s*[\]\)\}]\s*[:\-]?\s*|(TWK|TIU|TKP|SKB)\s*[:\-]\s*)?(.*)$/i;

    function parseStructuredHtmlQuestions(rawHtml, defaultExamType = 'SKD') {
      const blocks = extractBlocksFromDocxHtml(rawHtml);
      const questions = [];
      let current = null;
      let currentField = null;
      let activeOptionKey = null;
      let activeSectionCategory = '';
      let activeSectionSubtopic = '';

      for (const block of blocks) {
        const line = (block.text || '').trim();

        // Deteksi judul bagian seperti "BAGIAN I: TWK - Nasionalisme" atau "SUBTES: SKB - Teknis"
        if (block.type === 'paragraph' && !block.hasMedia) {
          const secInfo = detectSectionInfoFromHeading(line);
          if (secInfo.category) {
            activeSectionCategory = secInfo.category;
            activeSectionSubtopic = secInfo.subtopic || '';
            if (!current || Object.keys(current.options).length > 0) {
              continue;
            }
          }
        }

        // Deteksi awal nomor soal: "1. (TWK - Nasionalisme) Teks..." atau "1. [SKB - Teknis] Teks..."
        const qMatch = block.type === 'paragraph'
          ? line.match(QUESTION_START_REGEX)
          : null;

        if (qMatch) {
          if (current && (current.text || current.hasMedia)) {
            questions.push(finalizeParsedQuestion(current, defaultExamType, activeSectionCategory, activeSectionSubtopic));
          }

          const rawTag = qMatch[2] || qMatch[3] || '';
          const parsedTag = parseCategoryAndSubtopicTag(rawTag);
          const cleanText = (qMatch[4] || '').trim();
          const inlineMeta = detectInlineQuestionMeta(cleanText);
          const detectedCat = parsedTag.category || inlineMeta.category || activeSectionCategory || '';
          const detectedSub = parsedTag.subtopic || inlineMeta.subtopic || (detectedCat === activeSectionCategory ? activeSectionSubtopic : '') || '';
          const cleanHtml = stripLeadingMarkerFromHtml(
            block.html,
            /^\s*\d+[\.\)]\s*/i,
            true
          );

          current = {
            num: parseInt(qMatch[1], 10) || (questions.length + 1),
            category: detectedCat,
            subtopic: detectedSub,
            text: cleanText,
            html: (cleanText || block.hasMedia) ? cleanHtml : '',
            hasMedia: Boolean(block.hasMedia),
            options: {},
            optionsHtml: {},
            scores: {},
            answer: '',
            explanation: '',
            explanationHtml: ''
          };
          currentField = 'text';
          activeOptionKey = null;
          continue;
        }

        if (!current) continue;

        // Baris kategori eksplisit di dalam soal, misalnya "Kategori: TWK - Nasionalisme" atau "Subtes: SKB - Teknis"
        const metaLine = block.type === 'paragraph' ? line.match(/^(?:Kategori|Subtes|Sub\s*[\-–—]?\s*bagian|Bagian)\s*[:\-]\s*(.+)$/i) : null;
        if (metaLine && Object.keys(current.options).length === 0) {
          const parsedMeta = parseCategoryAndSubtopicTag(metaLine[1]);
          if (parsedMeta.category) {
            current.category = parsedMeta.category;
            if (parsedMeta.subtopic) {
              current.subtopic = parsedMeta.subtopic;
            }
          } else {
            const subOnly = metaLine[1].trim();
            if (subOnly) current.subtopic = subOnly;
          }
          continue;
        }

        // Pilihan jawaban A - E
        const optMatch = block.type === 'paragraph' ? line.match(/^([A-E])[\.\)]\s*(.*)$/i) : null;
        if (optMatch) {
          const key = optMatch[1].toUpperCase();
          const extracted = extractOptionScore(optMatch[2]);
          let optHtml = stripLeadingMarkerFromHtml(block.html, /^\s*[A-E][\.\)]\s*/i, false);
          if (extracted.score !== null) {
            current.scores[key] = extracted.score;
            optHtml = stripTrailingScoreFromHtml(optHtml);
          }
          current.options[key] = extracted.cleanText;
          current.optionsHtml[key] = optHtml;
          if (block.hasMedia) current.hasMedia = true;
          currentField = 'option';
          activeOptionKey = key;
          continue;
        }

        // Kunci jawaban
        const keyMatch = block.type === 'paragraph' ? line.match(/^(?:Kunci(?:\s*Jawaban)?|Jawaban(?:\s*Benar)?)\s*[:\-]\s*([A-E])/i) : null;
        if (keyMatch) {
          current.answer = keyMatch[1].toUpperCase();
          currentField = 'key';
          activeOptionKey = null;
          continue;
        }

        // Pembahasan
        const expMatch = block.type === 'paragraph' ? line.match(/^(?:Pembahasan|Penjelasan|Rasional)\s*[:\-]\s*(.*)$/i) : null;
        if (expMatch) {
          current.explanation = expMatch[1].trim();
          const cleanExpHtml = stripLeadingMarkerFromHtml(block.html, /^\s*(?:Pembahasan|Penjelasan|Rasional)\s*[:\-]\s*/i, false);
          current.explanationHtml = cleanExpHtml;
          if (block.hasMedia) current.hasMedia = true;
          currentField = 'explanation';
          activeOptionKey = null;
          continue;
        }

        // Lanjutan blok (paragraf lanjutan, gambar, atau tabel)
        if (block.hasMedia) current.hasMedia = true;
        if (currentField === 'text') {
          if (line) {
            current.text += (current.text ? '\n' : '') + line;
            if (!current.category) {
              const inlineMeta = detectInlineQuestionMeta(line);
              if (inlineMeta.category) {
                current.category = inlineMeta.category;
                if (inlineMeta.subtopic && !current.subtopic) current.subtopic = inlineMeta.subtopic;
              }
            }
          }
          current.html += block.html;
        } else if (currentField === 'option' && activeOptionKey) {
          if (line) {
            const appendedText = (current.options[activeOptionKey] ? ' ' : '') + line;
            const extracted = extractOptionScore(current.options[activeOptionKey] + appendedText);
            current.options[activeOptionKey] = extracted.cleanText;
            if (extracted.score !== null) {
              current.scores[activeOptionKey] = extracted.score;
            }
          }
          let appendedHtml = block.html;
          if (current.scores[activeOptionKey] !== undefined) {
            appendedHtml = stripTrailingScoreFromHtml(appendedHtml);
          }
          current.optionsHtml[activeOptionKey] += appendedHtml;
        } else if (currentField === 'explanation') {
          if (line) {
            current.explanation += (current.explanation ? '\n' : '') + line;
          }
          current.explanationHtml += block.html;
        }
      }

      if (current && (current.text || current.hasMedia)) {
        questions.push(finalizeParsedQuestion(current, defaultExamType, activeSectionCategory, activeSectionSubtopic));
      }

      return questions;
    }

    function parseStructuredQuestions(rawText, defaultExamType = 'SKD') {
      const lines = rawText.replace(/\r\n/g, '\n').split('\n');
      const questions = [];
      let current = null;
      let currentField = null;
      let activeOptionKey = null;
      let activeSectionCategory = '';
      let activeSectionSubtopic = '';

      for (let rawLine of lines) {
        const line = rawLine.trim();
        if (!line) continue;

        const secInfo = detectSectionInfoFromHeading(line);
        if (secInfo.category) {
          activeSectionCategory = secInfo.category;
          activeSectionSubtopic = secInfo.subtopic || '';
          if (!current || Object.keys(current.options).length > 0) {
            continue;
          }
        }

        const qMatch = line.match(QUESTION_START_REGEX);
        if (qMatch) {
          if (current && current.text) {
            questions.push(finalizeParsedQuestion(current, defaultExamType, activeSectionCategory, activeSectionSubtopic));
          }
          const rawTag = qMatch[2] || qMatch[3] || '';
          const parsedTag = parseCategoryAndSubtopicTag(rawTag);
          const cleanText = (qMatch[4] || '').trim();
          const inlineMeta = detectInlineQuestionMeta(cleanText);
          const detectedCat = parsedTag.category || inlineMeta.category || activeSectionCategory || '';
          const detectedSub = parsedTag.subtopic || inlineMeta.subtopic || (detectedCat === activeSectionCategory ? activeSectionSubtopic : '') || '';

          current = {
            num: parseInt(qMatch[1], 10) || (questions.length + 1),
            category: detectedCat,
            subtopic: detectedSub,
            text: cleanText,
            html: '',
            hasMedia: false,
            options: {},
            optionsHtml: {},
            scores: {},
            answer: '',
            explanation: '',
            explanationHtml: ''
          };
          currentField = 'text';
          activeOptionKey = null;
          continue;
        }

        if (!current) continue;

        const metaLine = line.match(/^(?:Kategori|Subtes|Sub\s*[\-–—]?\s*bagian|Bagian)\s*[:\-]\s*(.+)$/i);
        if (metaLine && Object.keys(current.options).length === 0) {
          const parsedMeta = parseCategoryAndSubtopicTag(metaLine[1]);
          if (parsedMeta.category) {
            current.category = parsedMeta.category;
            if (parsedMeta.subtopic) {
              current.subtopic = parsedMeta.subtopic;
            }
          } else {
            const subOnly = metaLine[1].trim();
            if (subOnly) current.subtopic = subOnly;
          }
          continue;
        }

        const optMatch = line.match(/^([A-E])[\.\)]\s*(.+)$/i);
        if (optMatch) {
          const key = optMatch[1].toUpperCase();
          const extracted = extractOptionScore(optMatch[2]);
          current.options[key] = extracted.cleanText;
          if (extracted.score !== null) {
            current.scores[key] = extracted.score;
          }
          currentField = 'option';
          activeOptionKey = key;
          continue;
        }

        const keyMatch = line.match(/^(?:Kunci(?:\s*Jawaban)?|Jawaban(?:\s*Benar)?)\s*[:\-]\s*([A-E])/i);
        if (keyMatch) {
          current.answer = keyMatch[1].toUpperCase();
          currentField = 'key';
          activeOptionKey = null;
          continue;
        }

        const expMatch = line.match(/^(?:Pembahasan|Penjelasan|Rasional)\s*[:\-]\s*(.+)$/i);
        if (expMatch) {
          current.explanation = expMatch[1].trim();
          currentField = 'explanation';
          activeOptionKey = null;
          continue;
        }

        if (currentField === 'text') {
          current.text += (current.text ? '\n' : '') + line;
          if (!current.category) {
            const inlineMeta = detectInlineQuestionMeta(line);
            if (inlineMeta.category) {
              current.category = inlineMeta.category;
              if (inlineMeta.subtopic && !current.subtopic) current.subtopic = inlineMeta.subtopic;
            }
          }
        } else if (currentField === 'option' && activeOptionKey) {
          const extracted = extractOptionScore(current.options[activeOptionKey] + ' ' + line);
          current.options[activeOptionKey] = extracted.cleanText;
          if (extracted.score !== null) {
            current.scores[activeOptionKey] = extracted.score;
          }
        } else if (currentField === 'explanation') {
          current.explanation += (current.explanation ? '\n' : '') + line;
        }
      }

      if (current && current.text) {
        questions.push(finalizeParsedQuestion(current, defaultExamType, activeSectionCategory, activeSectionSubtopic));
      }

      return questions;
    }

    function finalizeParsedQuestion(q, defaultExamType = 'SKD', sectionCategory = '', sectionSubtopic = '') {
      const hasExplicitScores = q.scores && Object.keys(q.scores).length >= 2;

      if (!q.category) {
        if (defaultExamType === 'SKB') {
          q.category = 'SKB';
        } else if (hasExplicitScores) {
          q.category = 'TKP';
        } else if (sectionCategory) {
          q.category = sectionCategory;
        } else if (q.num <= 30) {
          q.category = 'TWK';
        } else if (q.num <= 65) {
          q.category = 'TIU';
        } else {
          q.category = 'TKP';
        }
      }

      if (!q.subtopic) {
        if (sectionSubtopic && (!sectionCategory || sectionCategory === q.category)) {
          q.subtopic = sectionSubtopic;
        } else {
          q.subtopic = q.category === 'SKB' ? 'Kompetensi Bidang' : `Subtes ${q.category}`;
        }
      }

      ['A', 'B', 'C', 'D', 'E'].forEach(k => {
        if (q.options[k] === undefined) {
          q.options[k] = `Pilihan ${k}`;
        }
      });

      if (q.category === 'TKP') {
        const finalScores = {};
        const usedScores = new Set();

        ['A', 'B', 'C', 'D', 'E'].forEach(k => {
          const sc = Number(q.scores && q.scores[k]);
          if (sc >= 1 && sc <= 5) {
            finalScores[k] = sc;
            usedScores.add(sc);
          }
        });

        // Jika sebagian opsi belum memiliki skor eksplisit, lengkapi sisa bobot 1-5 (menghormati Kunci: X sebagai nilai 5)
        if (usedScores.size < 5) {
          const bestKey = ['A', 'B', 'C', 'D', 'E'].includes(q.answer) ? q.answer : null;
          if (bestKey && !finalScores[bestKey] && !usedScores.has(5)) {
            finalScores[bestKey] = 5;
            usedScores.add(5);
          }
          const remainingScores = [5, 4, 3, 2, 1].filter(s => !usedScores.has(s));
          let idx = 0;
          ['A', 'B', 'C', 'D', 'E'].forEach(k => {
            if (!finalScores[k]) {
              finalScores[k] = remainingScores[idx++] || 3;
            }
          });
        }

        q.scores = finalScores;
        delete q.answer;
      } else {
        delete q.scores;
        if (!['A', 'B', 'C', 'D', 'E'].includes(q.answer)) {
          q.answer = 'A';
        }
      }

      if (!q.explanation) {
        q.explanation = 'Pembahasan mengikuti kunci jawaban pada dokumen paket soal yang diunggah.';
      }

      if (!q.html && !q.hasMedia) {
        delete q.html;
      }
      if (!q.optionsHtml || Object.keys(q.optionsHtml).length === 0) {
        delete q.optionsHtml;
      }
      if (!q.explanationHtml) {
        delete q.explanationHtml;
      }

      return q;
    }

    async function confirmSaveUploadedPackage() {
      const pending = AppState.pendingUpload;
      if (!pending) return;

      const titleInput = document.getElementById('pending-pkg-title');
      const customTitle = (titleInput && titleInput.value.trim()) || pending.title;
      const finalExamType = pending.examType === 'SKB' ? 'SKB' : 'SKD';
      const now = new Date();
      const nowStr = now.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      const newPkg = {
        id: `pkg-custom-${Date.now()}`,
        examType: finalExamType,
        title: customTitle,
        fileName: pending.fileName,
        regulation: finalExamType === 'SKB' ? 'Paket SKB Jabatan' : 'Sesuai KepmenPANRB No. 674',
        uploadedAt: nowStr,
        uploadedTimestamp: now.getTime(),
        durationMinutes: pending.durationMinutes || (finalExamType === 'SKB' ? 90 : 100),
        isDefault: false,
        rawHtml: pending.rawHtml || null,
        questions: pending.questions || []
      };

      AppState.packages.unshift(newPkg);
      AppState.pendingUpload = null;
      AppState.packagesTab = finalExamType;
      await savePackagesToStorage();
      showToast(`Paket soal ${finalExamType} berhasil disimpan ke Bank Soal!`, 'success');
      navigateTo('packages');
    }

    function downloadWordTemplate(type = 'SKD') {
      const isSkb = type === 'SKB';
      const docContent = isSkb
        ? `
          <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
          <head><meta charset="utf-8"><title>Template Soal SKB CPNS</title></head>
          <body style="font-family: Calibri, Arial, sans-serif; line-height: 1.5;">
            <h2>TEMPLATE SOAL SKB CPNS (DENGAN SUBTES, GAMBAR &amp; TABEL)</h2>
            <p><strong>Panduan Format:</strong> Tulis nomor soal diikuti nama subtes dalam tanda kurung seperti <strong>(SKB - Perencanaan &amp; Anggaran)</strong> atau <strong>(SKB - Manajemen Pelayanan Publik)</strong> agar jenis subtes tampil saat ujian berlangsung. Anda dapat menyisipkan gambar atau tabel langsung di dalam pertanyaan maupun pilihan jawaban.</p>
            <hr/>
            <p><strong>1. (SKB - Perencanaan &amp; Anggaran)</strong> Apa prinsip utama dalam penyusunan rencana strategis instansi pemerintah berbasis kinerja?</p>
            <p>A. Penyerapan anggaran maksimal tanpa indikator keluaran</p>
            <p>B. Keterkaitan langsung antara alokasi anggaran dengan sasaran program dan manfaat bagi masyarakat</p>
            <p>C. Penyusunan kegiatan rutin mengikuti tahun sebelumnya</p>
            <p>D. Pengurangan koordinasi antarunit kerja pelaksana</p>
            <p>E. Penundaan evaluasi hingga akhir periode lima tahunan</p>
            <p>Kunci: B</p>
            <p>Pembahasan: Anggaran berbasis kinerja mengutamakan efektivitas keluaran (output) dan hasil (outcome) yang terukur bagi publik.</p>
            <br/>
            <p><strong>2. (SKB - Manajemen Pelayanan Publik)</strong> Perhatikan tabel target indikator pelayanan berikut ini. Tindakan perbaikan yang paling tepat berdasarkan data tersebut adalah...</p>
            <table border="1" cellpadding="6" cellspacing="0" style="border-collapse: collapse; width: 100%;">
              <tr><th>Indikator</th><th>Target</th><th>Realisasi</th></tr>
              <tr><td>Waktu Penyelesaian Layanan</td><td>30 Menit</td><td>45 Menit</td></tr>
              <tr><td>Indeks Kepuasan Masyarakat</td><td>88,00</td><td>82,50</td></tr>
            </table>
            <p>A. Menyederhanakan alur verifikasi dokumen dan mengintegrasikan loket digital</p>
            <p>B. Menambah tahapan tanda tangan manual di setiap meja</p>
            <p>C. Mengurangi jam operasional pelayanan tatap muka</p>
            <p>D. Menghapus survei kepuasan masyarakat</p>
            <p>E. Membatasi jumlah pemohon per hari secara sepihak</p>
            <p>Kunci: A</p>
            <p>Pembahasan: Realisasi waktu layanan lebih lambat dari target sehingga diperlukan penyederhanaan alur kerja dan digitalisasi.</p>
          
  </body>
          </html>
        `
        : `
          <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
          <head><meta charset="utf-8"><title>Template Soal SKD CPNS</title></head>
          <body style="font-family: Calibri, Arial, sans-serif; line-height: 1.5;">
            <h2>TEMPLATE SOAL SKD CPNS (DENGAN SUBTES, GAMBAR, TABEL &amp; SKOR TKP 1-5)</h2>
            <p><strong>Panduan Format:</strong></p>
            <ul>
              <li>Tulis kategori dan nama subtes di awal soal menggunakan tanda kurung <strong>(TWK - Nasionalisme)</strong>, <strong>(TIU - Kemampuan Numerik)</strong>, atau <strong>(TKP - Pelayanan Publik)</strong> (format tanda kurung siku <strong>[...]</strong> juga didukung).</li>
              <li>Anda dapat menempelkan <strong>gambar</strong> atau <strong>tabel</strong> langsung di dalam soal maupun pilihan jawaban.</li>
              <li>Untuk soal <strong>TKP</strong>, tuliskan skor masing-masing pilihan 1 sampai 5 di akhir opsi dengan format <strong>(Skor: 5)</strong>, <strong>(Skor: 4)</strong>, dst. secara acak sesuai kunci penilaian.</li>
            </ul>
            <hr/>
            <p><strong>1. (TWK - Nasionalisme)</strong> Pancasila sebagai sumber dari segala sumber hukum negara mengandung konsekuensi bahwa...</p>
            <p>A. Seluruh peraturan perundang-undangan tidak boleh bertentangan dengan nilai-nilai Pancasila</p>
            <p>B. Peraturan daerah dapat mengesampingkan undang-undang nasional</p>
            <p>C. Pancasila hanya berlaku sebagai pedoman moral tanpa kekuatan hukum</p>
            <p>D. Perubahan UUD 1945 dapat dilakukan tanpa memperhatikan Pembukaan UUD 1945</p>
            <p>E. Kebijakan publik cukup berpedoman pada kebiasaan setempat</p>
            <p>Kunci: A</p>
            <p>Pembahasan: Sesuai UU No. 12 Tahun 2011, Pancasila merupakan sumber dari segala sumber hukum negara sehingga seluruh regulasi wajib selaras dengan Pancasila.</p>
            <br/>
            <p><strong>2. (TIU - Kemampuan Numerik)</strong> Perhatikan tabel capaian kinerja unit kerja berikut ini! Selisih persentase capaian tertinggi dan terendah adalah...</p>
            <table border="1" cellpadding="6" cellspacing="0" style="border-collapse: collapse; width: 100%;">
              <tr><th>Unit Kerja</th><th>Target</th><th>Realisasi</th></tr>
              <tr><td>Unit A</td><td>100</td><td>92</td></tr>
              <tr><td>Unit B</td><td>80</td><td>60</td></tr>
            </table>
            <p>A. 12%</p>
            <p>B. 15%</p>
            <p>C. 17%</p>
            <p>D. 20%</p>
            <p>E. 25%</p>
            <p>Kunci: C</p>
            <p>Pembahasan: Capaian Unit A = 92/100 = 92%. Capaian Unit B = 60/80 = 75%. Selisih = 92% - 75% = 17%.</p>
            <br/>
            <p><strong>3. (TKP - Pelayanan Publik)</strong> Ketika antrean loket pelayanan sangat padat dan sistem mengalami perlambatan, sikap Anda adalah...</p>
            <p>A. Menutup loket sementara tanpa pemberitahuan (Skor: 1)</p>
            <p>B. Tetap bekerja seperti biasa tanpa menyapa pemohon (Skor: 3)</p>
            <p>C. Menginformasikan kondisi secara ramah kepada pemohon dan berkoordinasi mempercepat penanganan (Skor: 5)</p>
            <p>D. Meminta pemohon pulang dan kembali minggu depan (Skor: 2)</p>
            <p>E. Melayani pemohon dengan cepat sambil menjelaskan estimasi waktu tunggu (Skor: 4)</p>
            <p>Pembahasan: Pelayanan publik membutuhkan komunikasi empatik, transparansi informasi, dan koordinasi cepat saat terjadi kendala teknis.</p>
          
  </body>
          </html>
        `;

      const blob = new Blob(['\ufeff', docContent], { type: 'application/msword' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = isSkb ? 'Template_Soal_SKB_CPNS.doc' : 'Template_Soal_SKD_CPNS.doc';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(`Template Word ${type} berhasil diunduh.`, 'success');
    }
