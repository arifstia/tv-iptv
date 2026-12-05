/**
 * Storage Manager — lokalStorage + tizen.filesystem (opsional)
 * Untuk Tizen TV: localStorage persisten, filesystem API untuk file besar
 */
const Storage = (() => {
  const prefix = 'tviptv_';
  let useFilesystem = false;
  let fs = null;

  async function init() {
    // Coba deteksi tizen.filesystem
    if (typeof tizen !== 'undefined' && tizen.filesystem) {
      try {
        fs = tizen.filesystem;
        // Test akses
        await fs.resolve('documents');
        useFilesystem = true;
        console.log('[Storage] tizen.filesystem tersedia');
      } catch (e) {
        console.warn('[Storage] filesystem tidak akses:', e.message);
      }
    }
  }

  // ---- localStorage wrapper ----
  function _key(k) { return prefix + k; }

  function get(key, def = null) {
    try {
      const v = localStorage.getItem(_key(key));
      return v ? JSON.parse(v) : def;
    } catch (e) {
      console.error('[Storage] get error', key, e);
      return def;
    }
  }

  function set(key, value) {
    try {
      localStorage.setItem(_key(key), JSON.stringify(value));
      return true;
    } catch (e) {
      console.error('[Storage] set error', key, e);
      return false;
    }
  }

  function remove(key) {
    try { localStorage.removeItem(_key(key)); } catch (e) { console.error(e); }
  }

  function clear() {
    Object.keys(localStorage).filter(k => k.startsWith(prefix))
      .forEach(k => localStorage.removeItem(k));
  }

  // ---- Filesystem untuk file besar (playlist/epg cache) ----
  async function writeFile(path, content) {
    if (!useFilesystem || !fs) return false;
    return new Promise((resolve, reject) => {
      fs.resolve('documents', dir => {
        dir.createFile(path, file => {
          file.openStream('w', stream => {
            stream.write(content);
            stream.close();
            resolve(true);
          }, reject);
        }, reject);
      }, reject);
    });
  }

  async function readFile(path) {
    if (!useFilesystem || !fs) return null;
    return new Promise((resolve, reject) => {
      fs.resolve('documents', dir => {
        dir.resolve(path, file => {
          file.openStream('r', stream => {
            let content = '';
            const reader = stream.reader;
            reader.readBlob(b => { content += b; });
            reader.onloadend = () => { stream.close(); resolve(content); };
            reader.onerror = reject;
          }, reject);
        }, () => resolve(null)); // file tidak ada
      }, reject);
    });
  }

  async function deleteFile(path) {
    if (!useFilesystem || !fs) return;
    fs.resolve('documents', dir => dir.deleteFile(path, () => {}, () => {}), () => {});
  }

  // Keys standar
  const KEYS = {
    PLAYLISTS: 'playlists',
    EPG_SOURCES: 'epgSources',
    FAVORITES: 'favorites',
    RECENTLY_WATCHED: 'recentlyWatched',
    SETTINGS: 'settings',
    PARENTAL_PIN: 'parentalPin',
    LAST_CHANNEL: 'lastChannel',
    MAPPINGS: 'channelMappings',
    FAV_GROUPS: 'favGroups',
    HIDDEN_CHANNELS: 'hiddenChannels'
  };

  return {
    init,
    get,
    set,
    remove,
    clear,
    writeFile,
    readFile,
    deleteFile,
    KEYS,
    isFilesystemAvailable: () => useFilesystem
  };
})();
window.Storage = Storage;
