(() => {
  const APP_VERSION = document.querySelector('meta[name="app-version"]')?.content || '1';
  const banner = document.getElementById('berasn-update-banner');
  const updateNow = document.getElementById('berasn-update-now');
  const updateLater = document.getElementById('berasn-update-later');
  let latestVersion = null;
  let registration = null;
  let updateDismissed = false;

  function examIsRunning() {
    const overlay = document.getElementById('exam-overlay');
    return !!overlay && !overlay.classList.contains('hidden');
  }
  function showUpdate() {
    if (!updateDismissed && banner && latestVersion && latestVersion !== APP_VERSION) banner.classList.remove('hidden');
  }
  function hideUpdate() { banner?.classList.add('hidden'); }

  async function checkVersion() {
    if (!navigator.onLine) return;
    try {
      const response = await fetch('./version.json?check=' + Date.now(), { cache: 'no-store' });
      if (!response.ok) return;
      const info = await response.json();
      latestVersion = String(info.version || '');
      if (latestVersion && latestVersion !== APP_VERSION) showUpdate();
    } catch (_) { /* Offline: gunakan versi cache yang sudah terpasang. */ }
  }

  updateLater?.addEventListener('click', () => { updateDismissed = true; hideUpdate(); });
  updateNow?.addEventListener('click', async () => {
    if (examIsRunning()) {
      alert('Selesaikan ujian terlebih dahulu. Pembaruan tidak akan mengganggu sesi ujian.');
      return;
    }
    const activeWorker = registration?.active || navigator.serviceWorker?.controller;
    if (!activeWorker) {
      alert('Koneksi aplikasi belum siap untuk pembaruan. Tutup lalu buka kembali aplikasi saat online.');
      return;
    }
    updateNow.disabled = true;
    updateNow.textContent = 'Mengunduh...';
    const channel = new MessageChannel();
    channel.port1.onmessage = (event) => {
      if (event.data?.ok) {
        updateNow.textContent = 'Memuat ulang...';
        window.location.reload();
      } else {
        updateNow.disabled = false;
        updateNow.textContent = 'Coba Lagi';
        alert('Pembaruan belum berhasil diunduh. Periksa koneksi internet lalu coba lagi.');
      }
    };
    activeWorker.postMessage({ type: 'BERASN_APPLY_UPDATE', version: latestVersion }, [channel.port2]);
  });

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', async () => {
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
