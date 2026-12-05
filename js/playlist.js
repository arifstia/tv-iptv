/**
 * Playlist Manager — multi M3U/M3U8, remote URL, localStorage persistence
 * Fitur: add, edit, delete, rename, enable/disable, refresh, auto-update, switching
 */
const PlaylistManager = (() => {
  const { KEYS } = window.Storage;

  // Model playlist: { id, name, url, enabled, autoUpdate, lastRefresh, channels, error }
  let playlists = [];
  let refreshTimers = {};
  const listeners = [];

  function init() {
    playlists = window.Storage.get(KEYS.PLAYLISTS, []);
    // Muat cache channel dari filesystem jika ada
    return loadCachedChannels();
  }

  async function loadCachedChannels() {
    for (const p of playlists) {
      if (!p.channels || p.channels.length === 0) {
        try {
          const cached = await window.Storage.readFile(`playlist_${p.id}.m3u`);
          if (cached) {
            const parsed = M3UParser.parse(cached);
            p.channels = parsed.channels;
          }
        } catch (e) { /* cache tidak ada, abaikan */ }
      }
    }
  }

  function save() {
    window.Storage.set(KEYS.PLAYLISTS, playlists.map(p => ({
      id: p.id,
      name: p.name,
      url: p.url,
      enabled: p.enabled,
      autoUpdate: p.autoUpdate,
      lastRefresh: p.lastRefresh
    })));
    notify();
  }

  function notify() {
    listeners.forEach(cb => cb(playlists));
  }

  function onChange(cb) { listeners.push(cb); return () => { listeners.splice(listeners.indexOf(cb), 1); }; }

  function genId() { return 'pl_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6); }

  function add({ name, url, autoUpdate = false }) {
    const pl = {
      id: genId(),
      name,
      url,
      enabled: true,
      autoUpdate,
      lastRefresh: null,
      channels: [],
      error: null
    };
    playlists.push(pl);
    save();
    return pl;
  }

  function update(id, patch) {
    const pl = playlists.find(p => p.id === id);
    if (!pl) return false;
    Object.assign(pl, patch);
    save();
    return true;
  }

  function remove(id) {
    const idx = playlists.findIndex(p => p.id === id);
    if (idx === -1) return false;
    playlists.splice(idx, 1);
    clearRefreshTimer(id);
    save();
    return true;
  }

  function rename(id, name) { return update(id, { name }); }
  function setEnabled(id, enabled) { return update(id, { enabled }); }
  function setAutoUpdate(id, autoUpdate) {
    update(id, { autoUpdate });
    if (autoUpdate) scheduleRefresh(id);
    else clearRefreshTimer(id);
  }

  async function refresh(id, { silent = false } = {}) {
    const pl = playlists.find(p => p.id === id);
    if (!pl || !pl.enabled) return null;

    if (!window.Network.validatePlaylistUrl(pl.url)) {
      pl.error = 'URL playlist tidak valid';
      notify();
      return null;
    }

    try {
      const text = await window.Network.fetchText(pl.url, { timeout: 30000 });
      if (!window.Network.validateM3UContent(text)) throw new Error('Konten bukan M3U valid');

      const parsed = M3UParser.parse(text);
      // Set identitas sumber
      parsed.channels.forEach(ch => { ch.source = pl.id; });

      pl.channels = parsed.channels;
      pl.lastRefresh = new Date().toISOString();
      pl.error = null;

      // Cache ke filesystem
      await window.Storage.writeFile(`playlist_${id}.m3u`, text);

      save();
      if (!silent) console.log(`[Playlist] ${pl.name}: ${parsed.channels.length} channel, ${parsed.stats.duplicates} duplikat`);
      return parsed;
    } catch (e) {
      pl.error = e.message;
      notify();
      if (!silent) console.error(`[Playlist] refresh error ${pl.name}:`, e.message);
      return null;
    }
  }

  async function refreshAll() {
    const promises = playlists.filter(p => p.enabled).map(p => refresh(p.id, { silent: true }));
    await Promise.allSettled(promises);
    save();
  }

  function scheduleRefresh(id) {
    clearRefreshTimer(id);
    const pl = playlists.find(p => p.id === id);
    if (!pl || !pl.autoUpdate) return;

    // Interval default 24 jam
    const intervalMs = 24 * 60 * 60 * 1000;
    refreshTimers[id] = setInterval(() => refresh(id, { silent: true }), intervalMs);
  }

  function clearRefreshTimer(id) {
    if (refreshTimers[id]) { clearInterval(refreshTimers[id]); delete refreshTimers[id]; }
  }

  function startAutoUpdates() {
    playlists.forEach(p => { if (p.autoUpdate && p.enabled) scheduleRefresh(p.id); });
  }

  function stopAutoUpdates() {
    Object.keys(refreshTimers).forEach(id => clearRefreshTimer(id));
  }

  // ---- Gabungan channel dari semua playlist aktif ----
  function getMergedChannels() {
    const enabled = playlists.filter(p => p.enabled && p.channels.length > 0);
    const results = enabled.map(p => ({ channels: p.channels }));
    return M3UParser.merge(results);
  }

  function getPlaylistById(id) { return playlists.find(p => p.id === id); }
  function getAll() { return playlists; }
  function getEnabled() { return playlists.filter(p => p.enabled); }

  return {
    init, add, update, remove, rename, setEnabled, setAutoUpdate,
    refresh, refreshAll, scheduleRefresh, clearRefreshTimer,
    startAutoUpdates, stopAutoUpdates,
    getMergedChannels, getPlaylistById, getAll, getEnabled, onChange
  };
})();
window.PlaylistManager = PlaylistManager;
