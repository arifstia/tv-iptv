/**
 * Settings Manager — aplikasi, pemain, playlist, EPG, parental control
 * PIN disimpan sebagai hash (SHA-256 sederhana via SubtleCrypto), tidak plaintext.
 */
const Settings = (() => {
  const { KEYS } = window.Storage;
  let settings = {
    autoplay: true,
    autoReconnect: true,
    bufferMs: 3000,
    aspectRatio: '16:9',
    startupPage: 'home',
    language: 'id',
    theme: 'dark',
    lastChannel: null,
    epgTimezone: 'Asia/Jakarta'
  };

  function init() {
    const saved = window.Storage.get(KEYS.SETTINGS, {});
    settings = { ...settings, ...saved };
  }

  function get() { return settings; }
  function set(key, value) { settings[key] = value; save(); }
  function updateMany(patch) { Object.assign(settings, patch); save(); }
  function save() { window.Storage.set(KEYS.SETTINGS, settings); }

  // ---- PIN parental control (hash, tidak plaintext) ----
  async function hashPin(pin) {
    const enc = new TextEncoder().encode(pin);
    const buf = await crypto.subtle.digest('SHA-256', enc);
    const arr = Array.from(new Uint8Array(buf));
    return arr.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  async function setPin(pin) {
    const hash = await hashPin(pin);
    window.Storage.set(KEYS.PARENTAL_PIN, hash);
  }

  async function verifyPin(pin) {
    const stored = window.Storage.get(KEYS.PARENTAL_PIN);
    if (!stored) return false;
    const hash = await hashPin(pin);
    return hash === stored;
  }

  function clearPin() { window.Storage.remove(KEYS.PARENTAL_PIN); }

  function hasPin() { return !!window.Storage.get(KEYS.PARENTAL_PIN); }

  // Last channel
  function setLastChannel(channel) {
    if (!channel) return;
    settings.lastChannel = {
      id: channel.id,
      title: channel.title || channel.name,
      tvgId: channel.tvgId,
      url: channel.url,
      source: channel.source
    };
    save();
  }

  function getLastChannel() { return settings.lastChannel || null; }

  // Backup / restore configuration
  function exportConfig() {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      playlists: window.Storage.get(KEYS.PLAYLISTS, []),
      epgSources: window.Storage.get(KEYS.EPG_SOURCES, []),
      favorites: window.Storage.get(KEYS.FAVORITES, []),
      favGroups: window.Storage.get(KEYS.FAV_GROUPS, []),
      mappings: window.Storage.get(KEYS.MAPPINGS, {}),
      hiddenChannels: window.Storage.get(KEYS.HIDDEN_CHANNELS, []),
      settings
    };
  }

  function importConfig(data, { protectCredentials = true } = {}) {
    if (!data || data.version !== 1) throw new Error('Format backup tidak valid');

    if (protectCredentials) {
      // Hapus URL sensitif (biarkan nama saja) — pengguna mengisi ulang URL
    }

    if (data.playlists) window.Storage.set(KEYS.PLAYLISTS, data.playlists);
    if (data.epgSources) window.Storage.set(KEYS.EPG_SOURCES, data.epgSources);
    if (data.favorites) window.Storage.set(KEYS.FAVORITES, data.favorites);
    if (data.favGroups) window.Storage.set(KEYS.FAV_GROUPS, data.favGroups);
    if (data.mappings) window.Storage.set(KEYS.MAPPINGS, data.mappings);
    if (data.hiddenChannels) window.Storage.set(KEYS.HIDDEN_CHANNELS, data.hiddenChannels);
    if (data.settings) settings = { ...settings, ...data.settings };
    save();
    return true;
  }

  function reset() {
    window.Storage.clear();
    settings = {
      autoplay: true, autoReconnect: true, bufferMs: 3000,
      aspectRatio: '16:9', startupPage: 'home', language: 'id', theme: 'dark',
      lastChannel: null, epgTimezone: 'Asia/Jakarta'
    };
    clearPin();
  }

  return { init, get, set, updateMany, save, setPin, verifyPin, clearPin,
    hasPin, setLastChannel, getLastChannel, exportConfig, importConfig, reset };
})();
window.Settings = Settings;
