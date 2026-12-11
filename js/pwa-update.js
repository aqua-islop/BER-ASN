(() => {
  const APP_VERSION = document.querySelector('meta[name="app-version"]')?.content || '1';
  const UPDATE_INFO_KEY = 'beras_update_info';
  const PENDING_UPDATE_KEY = 'beras_update_pending_version';
  const APPLIED_UPDATE_KEY = 'beras_update_applied_version';
  let latestInfo = (() => {
    try { return JSON.parse(localStorage.getItem(UPDATE_INFO_KEY) || 'null'); }
    catch (_) { return null; }
  })();
  let registration = null;
  let applying = false;
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function examIsRunning() {
    const overlay = document.getElementById('exam-overlay');
    return !!overlay && !overlay.classList.contains('hidden');
  }
  function updateAvailable() {
    if (!latestInfo?.version) return false;
    try {
      return String(latestInfo.version) !== APP_VERSION ||
        localStorage.getItem(PENDING_UPDATE_KEY) === String(latestInfo.version);
    } catch (_) {
      return String(latestInfo.version) !== APP_VERSION;
    }
  }
  function updateCard() {
    const root = document.getElementById('app-content');
    if (!root) return;
    if (!updateAvailable() || typeof AppState === 'undefined' || AppState.currentView !== 'dashboard') { document.getElementById('berasn-update-card')?.remove(); return; }
    let card = document.getElementById('berasn-update-card');
    if (!card) {
      card = document.createElement('section');
      card.id = 'berasn-update-card';
      card.className = 'mt-3 border border-blue-200 bg-white/95 p-4 shadow-sm';
      root.appendChild(card);
    }
    const changes = Array.isArray(latestInfo.changes) ? latestInfo.changes : [];
    card.innerHTML = `
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="text-xs font-bold uppercase tracking-wide text-blue-700">Pembaruan tersedia</div>
          <h3 class="mt-1 text-sm font-bold text-slate-900">BER-ASN versi ${esc(latestInfo.version)}</h3>
          <p class="mt-1 text-xs text-slate-600">${esc(changes[0] || 'Penyempurnaan aplikasi dan perbaikan.')}</p>
        </div>
        <span class="shrink-0 rounded bg-blue-50 px-2 py-1 text-[11px] font-bold text-blue-700">Update</span>
      </div>
      <div class="mt-3 flex flex-wrap justify-end gap-2">
        <button id="berasn-card-detail" class="border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700">Detail</button>
        <button id="berasn-card-update" class="bg-blue-600 px-3 py-2 text-xs font-bold text-white">Perbarui</button>
      </div>`;
    card.querySelector('#berasn-card-detail').addEventListener('click', showDetails);
    card.querySelector('#berasn-card-update').addEventListener('click', applyUpdate);
  }
  function showDetails() {
    if (!updateAvailable()) return;
    const changes = Array.isArray(latestInfo.changes) ? latestInfo.changes : [];
    const modal = document.createElement('div');
    modal.id = 'berasn-update-detail-modal';
    modal.className = 'fixed inset-0 z-[10000] flex items-center justify-center bg-slate-950/60 p-4';
    modal.innerHTML = `
      <section role="dialog" aria-modal="true" aria-labelledby="berasn-update-detail-title" class="max-h-[80vh] w-full max-w-lg overflow-y-auto bg-white p-4 shadow-2xl">
        <div class="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
          <div><div class="text-[11px] font-bold uppercase tracking-wide text-blue-700">Catatan versi</div>
          <h2 id="berasn-update-detail-title" class="mt-1 text-lg font-bold text-slate-900">BER-ASN ${esc(latestInfo.version)}</h2></div>
          <button type="button" id="berasn-detail-close" aria-label="Tutup detail" class="h-8 w-8 shrink-0 border border-slate-300 text-lg font-bold text-slate-600">×</button>
        </div>
        <ul class="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700">${changes.length ? changes.map(item => `<li>${esc(item)}</li>`).join('') : '<li>Penyempurnaan aplikasi dan perbaikan.</li>'}</ul>
        <div class="mt-5 flex justify-end"><button type="button" id="berasn-detail-done" class="bg-slate-800 px-4 py-2 text-xs font-bold text-white">Keluar</button></div>
      </section>`;
    document.body.appendChild(modal);
    const close = () => modal.remove();
    modal.querySelector('#berasn-detail-close').addEventListener('click', close);
    modal.querySelector('#berasn-detail-done').addEventListener('click', close);
  }
  async function readWorkerVersion(worker) {
    if (!worker) return null;
    return new Promise(resolve => {
      const channel = new MessageChannel();
      const timeout = setTimeout(() => resolve(null), 1500);
      channel.port1.onmessage = event => {
        clearTimeout(timeout);
        resolve(event.data?.version ? String(event.data.version) : null);
      };
      try { worker.postMessage({ type: 'BERASN_GET_VERSION' }, [channel.port2]); }
      catch (_) { clearTimeout(timeout); resolve(null); }
    });
  }

  async function waitForUpdatedWorker() {
    if (!registration) throw new Error('Registrasi service worker belum tersedia.');
    await registration.update();
    const deadline = Date.now() + 30000;
    while (Date.now() < deadline) {
      const installing = registration.installing;
      if (installing) {
        await new Promise(resolve => {
          if (installing.state === 'activated' || installing.state === 'redundant') return resolve();
          const check = () => {
            if (installing.state === 'activated' || installing.state === 'redundant') {
              installing.removeEventListener('statechange', check);
              resolve();
            }
          };
          installing.addEventListener('statechange', check);
        });
      }
      const active = registration.active;
      if (active && active.state === 'activated') {
        const version = await readWorkerVersion(active);
        if (version === String(latestInfo.version)) return active;
      }
      await new Promise(resolve => setTimeout(resolve, 250));
    }
    throw new Error('Service worker versi ' + latestInfo.version + ' belum aktif. Periksa koneksi lalu coba lagi.');
  }

  async function applyUpdate() {
    if (applying || !updateAvailable()) return;
    if (examIsRunning()) { alert('Selesaikan atau jeda ujian terlebih dahulu sebelum memperbarui aplikasi.'); return; }
    applying = true;
    const buttons = ['berasn-card-update', 'berasn-popup-update'];
    buttons.forEach(id => { const el = document.getElementById(id); if (el) { el.disabled = true; el.textContent = 'Menyiapkan...'; } });
    try {
      // Jika shell aplikasi sudah memuat versi baru lebih dahulu, tetap tampilkan
      // pemberitahuan sampai pengguna menekan Perbarui.
      if (String(latestInfo.version) === APP_VERSION) {
        try {
          localStorage.setItem(APPLIED_UPDATE_KEY, String(latestInfo.version));
          localStorage.removeItem(PENDING_UPDATE_KEY);
          localStorage.removeItem(UPDATE_INFO_KEY);
        } catch (_) {}
        document.getElementById('berasn-update-card')?.remove();
        window.location.reload();
        return;
      }
      const worker = await waitForUpdatedWorker();
      await new Promise((resolve, reject) => {
        const channel = new MessageChannel();
        const timeout = setTimeout(() => reject(new Error('Waktu unduhan habis.')), 45000);
        channel.port1.onmessage = event => {
          clearTimeout(timeout);
          if (event.data?.ok) resolve();
          else reject(new Error(event.data?.message || 'Pembaruan gagal disiapkan.'));
        };
        worker.postMessage({ type: 'BERASN_APPLY_UPDATE', version: String(latestInfo.version) }, [channel.port2]);
      });
      const card = document.getElementById('berasn-update-card');
      if (card) card.innerHTML = '<p class="text-sm font-semibold text-slate-700">Pembaruan berhasil disiapkan. Memuat ulang aplikasi…</p>';
      try {
        localStorage.setItem(APPLIED_UPDATE_KEY, String(latestInfo.version));
        localStorage.removeItem(PENDING_UPDATE_KEY);
        localStorage.removeItem(UPDATE_INFO_KEY);
      } catch (_) {}
      window.location.reload();
    } catch (error) {
      applying = false;
      alert(error.message || 'Pembaruan belum berhasil. Periksa koneksi internet lalu coba lagi.');
      updateCard();
    }
  }
  function maybeShowFirstPopup() {
    // Jangan menutupi layar ujian; cek ulang pada pemeriksaan versi berikutnya.
    if (examIsRunning()) return;
    const key = 'beras_update_popup_' + String(latestInfo.version);
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, '1');
    } catch (_) {}
    const changes = Array.isArray(latestInfo.changes) ? latestInfo.changes : [];
    const popup = document.createElement('div');
    popup.id = 'berasn-update-popup';
    popup.className = 'fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/60 p-4';
    popup.innerHTML = `
      <section role="dialog" aria-modal="true" class="w-full max-w-md bg-white p-4 shadow-2xl">
        <div class="flex items-start justify-between gap-3">
          <div><div class="text-[11px] font-bold uppercase tracking-wide text-blue-700">Pembaruan tersedia</div>
          <h2 class="mt-1 text-lg font-bold text-slate-900">BER-ASN ${esc(latestInfo.version)}</h2></div>
          <button type="button" id="berasn-popup-close" aria-label="Tutup" class="h-8 w-8 border border-slate-300 text-lg font-bold text-slate-600">×</button>
        </div>
        <ul class="mt-3 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-slate-700">${changes.slice(0,3).map(item => `<li>${esc(item)}</li>`).join('') || '<li>Penyempurnaan aplikasi dan perbaikan.</li>'}</ul>
        <div class="mt-4 flex flex-wrap justify-end gap-2">
          <button type="button" id="berasn-popup-detail" class="border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700">Detail</button>
          <button type="button" id="berasn-popup-update" class="bg-blue-600 px-3 py-2 text-xs font-bold text-white">Perbarui</button>
        </div>
      </section>`;
    document.body.appendChild(popup);
    popup.querySelector('#berasn-popup-close').addEventListener('click', () => popup.remove());
    popup.querySelector('#berasn-popup-detail').addEventListener('click', () => { popup.remove(); showDetails(); });
    popup.querySelector('#berasn-popup-update').addEventListener('click', () => { popup.remove(); applyUpdate(); });
  }
  async function checkVersion() {
    if (!navigator.onLine) return;
    try {
      const response = await fetch('./version.json?check=' + Date.now(), { cache: 'no-store' });
      if (!response.ok) return;
      const info = await response.json();
      if (!info?.version) return;
      latestInfo = info;
      try {
        localStorage.setItem(UPDATE_INFO_KEY, JSON.stringify(info));
        const version = String(info.version);
        const appliedVersion = localStorage.getItem(APPLIED_UPDATE_KEY);
        const pendingVersion = localStorage.getItem(PENDING_UPDATE_KEY);
        // Versi lama pernah menampilkan pop-up tetapi belum memiliki penanda
        // "sudah diterapkan". Gunakan jejak pop-up lama untuk memulihkan notice
        // jika service worker telanjur memuat shell versi terbaru.
        const popupSeenForVersion = localStorage.getItem('beras_update_popup_' + version) === '1';
        const previousUpdateEvidence = Boolean(pendingVersion || appliedVersion || Object.keys(localStorage).some(key =>
          key.startsWith('beras_update_popup_')
        ));
        if (appliedVersion === version) {
          localStorage.removeItem(PENDING_UPDATE_KEY);
        } else if (version !== APP_VERSION || pendingVersion === version || popupSeenForVersion || previousUpdateEvidence) {
          // Service worker bisa mengaktifkan shell baru otomatis sebelum pengguna
          // menekan Perbarui. Jejak versi sebelumnya memulihkan kartu dashboard.
          localStorage.setItem(PENDING_UPDATE_KEY, version);
        }
      } catch (_) {}
      if (updateAvailable()) {
        updateCard();
        maybeShowFirstPopup();
      } else {
        document.getElementById('berasn-update-card')?.remove();
        try {
          localStorage.removeItem(UPDATE_INFO_KEY);
          localStorage.removeItem(PENDING_UPDATE_KEY);
        } catch (_) {}
      }
    } catch (_) { /* Tetap gunakan versi yang sudah tersimpan saat offline. */ }
  }
  const observeDashboard = () => {
    const root = document.getElementById('app-content');
    if (!root || !window.MutationObserver) return;
    new MutationObserver(() => updateCard()).observe(root, { childList: true, subtree: false });
  };
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', async () => {
      observeDashboard();
      updateCard();
      try {
        registration = await navigator.serviceWorker.register('./service-worker.js', { scope: './' });
        await checkVersion();
        window.addEventListener('online', checkVersion);
        window.addEventListener('focus', checkVersion);
        setInterval(checkVersion, 180000);
      } catch (error) { console.warn('BER-ASN offline setup:', error); }
    });
  }
})();