/**
 * EPG Manager — XMLTV sources, mapping (auto + manual), tanggal, progres program
 * Zona waktu default: Asia/Jakarta (+07:00)
 */
const EPG = (() => {
  const { KEYS } = window.Storage;
  const TZ_OFFSET_MS = 7 * 60 * 60 * 1000; // Asia/Jakarta

  let sources = []; // { id, name, url, enabled, lastRefresh, error, parsed }
  let mappings = {}; // tvgId -> epgChannelId
  let listeners = [];
  let programIndex = null; // Map epgChannelId -> programme[]

  function init() {
    sources = window.Storage.get(KEYS.EPG_SOURCES, []);
    mappings = window.Storage.get(KEYS.MAPPINGS, {});
    rebuildIndex();
  }

  function onChange(cb) { listeners.push(cb); return () => { listeners.splice(listeners.indexOf(cb), 1); }; }
  function notify() { listeners.forEach(cb => cb(sources, mappings)); }

  function save() {
    window.Storage.set(KEYS.EPG_SOURCES, sources.map(s => ({
      id: s.id, name: s.name, url: s.url, enabled: s.enabled,
      lastRefresh: s.lastRefresh
    })));
    window.Storage.set(KEYS.MAPPINGS, mappings);
    notify();
  }

  function genId() { return 'epg_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6); }

  function add({ name, url }) {
    const s = { id: genId(), name, url, enabled: true, lastRefresh: null, error: null, parsed: null };
    sources.push(s);
    save();
    return s;
  }

  function update(id, patch) {
    const s = sources.find(x => x.id === id);
    if (!s) return false;
    Object.assign(s, patch);
    save();
    return true;
  }

  function remove(id) {
    const idx = sources.findIndex(x => x.id === id);
    if (idx === -1) return false;
    sources.splice(idx, 1);
    save();
    return true;
  }

  function setEnabled(id, enabled) { return update(id, { enabled }); }

  // Auto mapping: cocokkan tvg-id dari playlist dengan channel id XMLTV
  function autoMap(channelTvgIds) {
    let mapped = 0;
    sources.forEach(s => {
      if (!s.parsed) return;
      s.parsed.channels.forEach(epgCh => {
        if (channelTvgIds.includes(epgCh.id) && !mappings[epgCh.id]) {
          mappings[epgCh.id] = epgCh.id; // tvgId sama dengan epg channel id
          mapped++;
        }
      });
    });
    save();
    rebuildIndex();
    return mapped;
  }

  // Manual mapping: tvgId dari playlist -> epgChannelId
  function setMapping(tvgId, epgChannelId) {
    if (epgChannelId) mappings[tvgId] = epgChannelId;
    else delete mappings[tvgId];
    save();
    rebuildIndex();
  }

  function getMapping(tvgId) { return mappings[tvgId] || null; }

  // ---- Refresh XMLTV ----
  async function refresh(id, { silent = false } = {}) {
    const s = sources.find(x => x.id === id);
    if (!s || !s.enabled) return null;

    if (!window.Network.validatePlaylistUrl(s.url)) {
      s.error = 'URL EPG tidak valid';
      notify();
      return null;
    }

    try {
      const text = await window.Network.fetchText(s.url, { timeout: 60000 });
      if (!window.Network.validateXMLTVContent(text)) throw new Error('Konten bukan XMLTV valid');

      const parsed = window.XMLTVParser.parse(text);
      s.parsed = parsed;
      s.lastRefresh = new Date().toISOString();
      s.error = null;

      // Cache ke filesystem
      await window.Storage.writeFile(`epg_${id}.xmltv`, text);

      rebuildIndex();
      save();
      if (!silent) console.log(`[EPG] ${s.name}: ${parsed.channels.length} channel, ${parsed.programmes.length} program`);
      return parsed;
    } catch (e) {
      s.error = e.message;
      notify();
      if (!silent) console.error(`[EPG] refresh error ${s.name}:`, e.message);
      return null;
    }
  }

  async function refreshAll() {
    await Promise.allSettled(sources.filter(s => s.enabled).map(s => refresh(s.id, { silent: true })));
    save();
  }

  // Ambil semua channel EPG yang tersedia (untuk pemetaan manual)
  function getEpgChannels() {
    const chans = [];
    sources.forEach(s => {
      if (s.parsed) s.parsed.channels.forEach(c => chans.push({ ...c, sourceId: s.id, sourceName: s.name }));
    });
    return chans;
  }

  // ---- Indexisasi cepat ----
  function rebuildIndex() {
    const all = [];
    sources.forEach(s => { if (s.parsed) all.push(...s.parsed.programmes); });
    programIndex = window.XMLTVParser.buildProgramIndex(all);
  }

  // Program saat ini dan berikutnya untuk channel (berdasarkan tvgId playlist)
  function getChannelPrograms(tvgId) {
    const epgId = mappings[tvgId];
    if (!epgId || !programIndex) return { now: null, next: null, all: [] };
    return { now: null, next: null, all: programIndex.get(epgId) || [] };
  }

  function getCurrentAndNext(tvgId, refTime = Date.now()) {
    const epgId = mappings[tvgId];
    const arr = epgId && programIndex ? programIndex.get(epgId) : null;
    if (!arr || arr.length === 0) return { now: null, next: null };

    let now = null, next = null;
    for (let i = 0; i < arr.length; i++) {
      const p = arr[i];
      const startMs = p.start.getTime() + TZ_OFFSET_MS;
      const stopMs = p.stop.getTime() + TZ_OFFSET_MS;
      if (refTime >= startMs && refTime < stopMs) { now = p; next = arr[i + 1] || null; break; }
      if (refTime < startMs) { now = arr[i - 1] || null; next = p; break; }
    }
    // Jika melewati semua program hari ini
    if (!now && !next) {
      now = arr[arr.length - 1] || null;
      next = null;
    }
    return { now, next };
  }

  // Daftar program untuk tanggal tertentu (0 = hari ini, zona Asia/Jakarta)
  function getProgramsByDate(tvgId, dateOffsetDays = 0) {
    const epgId = mappings[tvgId];
    const arr = epgId && programIndex ? programIndex.get(epgId) : [];
    const now = toJakartaParts(Date.now());
    const targetY = now.y, targetM = now.m, targetD = now.dd + dateOffsetDays;

    const result = arr.filter(p => {
      const sp = toJakartaParts(p.start.getTime());
      // Normalisasi tanggal target (hanya bandingkan Y-M-D)
      // targetD bisa melewati bulan; bandingkan dengan konversi sederhana
      const targetMs = Date.UTC(targetY, targetM, targetD);
      const t = new Date(targetMs);
      return sp.y === t.getUTCFullYear() && sp.m === t.getUTCMonth() && sp.dd === t.getUTCDate();
    });
    return result;
  }

  // Hitung progres (0-1) program saat ini
  function progress(tvgId, refTime = Date.now()) {
    const { now } = getCurrentAndNext(tvgId, refTime);
    if (!now) return 0;
    const start = now.start.getTime() + TZ_OFFSET_MS;
    const stop = now.stop.getTime() + TZ_OFFSET_MS;
    const p = (refTime - start) / (stop - start);
    return Math.max(0, Math.min(1, p));
  }

  // Format waktu Asia/Jakarta (pakai UTC getters setelah menambahkan offset,
  // agar tidak bergantung zona waktu browser/server)
  function pad(n) { return String(n).padStart(2, '0'); }

  function toJakartaParts(epochMs) {
    const d = new Date(epochMs + TZ_OFFSET_MS);
    return {
      y: d.getUTCFullYear(), m: d.getUTCMonth(), dd: d.getUTCDate(),
      h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds(),
      wday: d.getUTCDay()
    };
  }

  function formatTime(date) {
    const p = toJakartaParts(date.getTime());
    return `${pad(p.h)}:${pad(p.mi)}`;
  }

  function formatDate(date) {
    const p = toJakartaParts(date.getTime());
    const wdays = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    return `${wdays[p.wday]}, ${pad(p.dd)}/${pad(p.m + 1)}/${p.y}`;
  }

  function jakartaDateParts(epochMs) {
    return toJakartaParts(epochMs);
  }

  return {
    init, add, update, remove, setEnabled,
    autoMap, setMapping, getMapping, getEpgChannels,
    refresh, refreshAll,
    getChannelPrograms, getCurrentAndNext, getProgramsByDate, progress,
    formatTime, formatDate, onChange, isEmpty: () => sources.length === 0
  };
})();
window.EPG = EPG;
