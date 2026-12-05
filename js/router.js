/**
 * Router — manajemen halaman (view) aplikasi.
 * Semua navigasi menggunakan tombol remote (BACK/RETURN kembali ke halaman sebelumnya).
 */
const AppRouter = (() => {
  const views = [
    'home', 'live-tv', 'movies', 'series', 'epg', 'categories',
    'favorites', 'search', 'settings', 'playlist-mgr'
  ];
  let currentView = null;
  let history = [];
  const viewNodes = {};

  function init() {
    views.forEach(name => {
      viewNodes[name] = document.getElementById(`view-${name}`);
    });
    go('home');
  }

  function go(viewName, params = {}) {
    if (!views.includes(viewName)) {
      console.warn('[Router] view tidak dikenal:', viewName);
      return;
    }
    if (currentView === viewName) return;

    // Sembunyikan semua
    views.forEach(v => {
      const el = viewNodes[v];
      if (el) el.classList.add('hidden');
    });
    // Tampilkan target
    const target = viewNodes[viewName];
    if (target) {
      target.classList.remove('hidden');
      target.scrollTop = 0;
    }
    currentView = viewName;
    history.push(viewName);

    // Panggil handler jika ada (diinisialisasi oleh App)
    if (AppRouter.onViewChange) AppRouter.onViewChange(viewName, params);
  }

  function back() {
    if (history.length > 1) {
      history.pop();
      const prev = history[history.length - 1];
      go(prev);
    } else {
      // Di halaman pertama, tutup aplikasi (Tizen)
      if (typeof tizen !== 'undefined' && tizen.application) {
        try { tizen.application.getCurrentApplication().exit(); } catch (e) {}
      }
    }
  }

  function current() { return currentView; }

  // Tampilkan/lindungi backdrop overlay
  function showOverlay(show) {
    const o = document.getElementById('overlay-backdrop');
    if (o) o.classList.toggle('hidden', !show);
  }

  return { init, go, back, current, showOverlay };
})();
window.AppRouter = AppRouter;
