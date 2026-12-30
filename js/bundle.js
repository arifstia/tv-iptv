
/* js/core/lazy.js */
window.LazyLogos = (() => {
  const io = (typeof IntersectionObserver !== 'undefined')
    ? new IntersectionObserver(entries => {
        for (let i = 0; i < entries.length; i++) {
          const e = entries[i];
          if (e.intersectionRatio <= 0 && !e.isIntersecting) continue;
          io.unobserve(e.target);
          const img = e.target.tagName === 'IMG' ? e.target : e.target.querySelector('img[data-src]');
          if (img) load(img);
        }
      }, { rootMargin: '250px' })
    : null;
  function load(img) {
    const src = img.getAttribute('data-src');
    if (!src) return;
    img.src = src;
    img.removeAttribute('data-src');
  }
  function scan(root) {
    const target = root || document;
    if (!target || !target.querySelectorAll) return;
    const imgs = target.querySelectorAll('img[data-src]');
    for (let i = 0; i < imgs.length; i++) {
      const img = imgs[i];
      if (io) io.observe(img.parentNode || img);
      else load(img);
    }
  }
  return { scan, load };
})();;


/* js/core/util.js */
const U = (() => {
  const HTML_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  function decodeEntities(value) {
    if (!value) return '';
    return String(value)
      .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, body) => {
        if (body[0] === '#') {
          const hex = body[1] === 'x' || body[1] === 'X';
          const code = parseInt(body.slice(hex ? 2 : 1), hex ? 16 : 10);
          const validCodePoint = Number.isInteger(code) && code >= 0 && code <= 0x10FFFF &&
            !(code >= 0xD800 && code <= 0xDFFF);
          return validCodePoint ? String.fromCodePoint(code) : m;
        }
        const key = body.toLowerCase();
        return HTML_ENTITIES[key] != null ? HTML_ENTITIES[key] : m;
      })
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  }
  function stripTags(value) {
    return decodeEntities(String(value || '').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
  }
  /** Nama untuk pencocokan: huruf kecil, hanya alfanumerik. */
  function normalizeName(value) {
    return String(value || '')
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/&/g, 'and')
      .replace(/[^a-z0-9]+/g, '')
      .trim();
  }
  /** Buang akhiran kualitas umum: "RCTI HD" -> "rcti". */
  function baseName(value) {
    return normalizeName(
      String(value || '')
        .replace(/\((?:hd|fhd|uhd|sd|sports?|news?|backup|alt)\)/gi, '')
        .replace(/\b(fhd|uhd|4k|8k|hd|sd|hevc|h\.?264|h\.?265)\b/gi, '')
    );
  }
  const TZ = 'Asia/Jakarta';
  const timeFmt = new Intl.DateTimeFormat('id-ID', {
    timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false,
  });
  const timeFmtEn = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  const dateFmt = new Intl.DateTimeFormat('id-ID', {
    timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long',
  });
  const dateFmtEn = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long',
  });
  const dayKeyFmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
  });
  function fmtTime(date) {
    if (!date) return '';
    const en = window.I18n && I18n.current() === 'en';
    return (en ? timeFmtEn : timeFmt).format(date);
  }
  function fmtDate(date) {
    if (!date) return '';
    const en = window.I18n && I18n.current() === 'en';
    return (en ? dateFmtEn : dateFmt).format(date);
  }
  const hhmmFmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  function fmtHourMinute(date = new Date()) { return hhmmFmt.format(date); }
  function dayStart(date = new Date()) {
    const parts = dayKeyFmt.formatToParts(date);
    const y = +parts.find(p => p.type === 'year').value;
    const m = +parts.find(p => p.type === 'month').value;
    const d = +parts.find(p => p.type === 'day').value;
    return new Date(Date.UTC(y, m - 1, d) - 7 * 3600 * 1000);
  }
  function addDays(date, n) { return new Date(date.getTime() + n * 86400000); }
  function fmtDuration(seconds) {
    const s = Math.max(0, Math.round(seconds || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    if (h > 0) return `${h}j ${String(m).padStart(2, '0')}m`;
    return `${m}m`;
  }
  function fmtClock(seconds) {
    const s = Math.max(0, Math.floor(seconds || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return (h > 0 ? `${h}:${String(m).padStart(2, '0')}` : String(m)) + `:${String(sec).padStart(2, '0')}`;
  }
  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function debounce(fn, wait = 200) {
    let t = null;
    return function debounced(...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), wait);
    };
  }
  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  }
  function deepClone(value) {
    try { return structuredClone(value); } catch (e) { return JSON.parse(JSON.stringify(value)); }
  }
  function bytesLabel(n) {
    if (n < 1024) return `${n} B`;
    if (n < 1048576) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / 1048576).toFixed(1)} MB`;
  }
  function initials(name) {
    const words = String(name || '?').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return '?';
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  /** Warna stabil dari nama, untuk placeholder logo. */
  function colorFor(name) {
    let h = 0;
    const s = String(name || '');
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
    return `hsl(${h} 55% 38%)`;
  }
  function isHttp(url) { return /^https?:\/\//i.test(String(url || '')); }
  /**
   * Buang alamat lengkap dari teks bebas (pesan error, toast, log tampilan).
   * Token langganan di query string tidak boleh muncul di layar TV.
   */
  function redact(value) {
    return String(value == null ? '' : value).replace(/https?:\/\/[^\s'"<>]+/gi, match => {
      try {
        const u = new URL(match.replace(/[.,;)]+$/, ''));
        return `${u.protocol}//${u.hostname}${u.port ? ':' + u.port : ''}/…`;
      } catch (e) {
        return 'URL disembunyikan';
      }
    });
  }
  /** Label aman untuk URL tersimpan: tidak pernah menampilkan path/token. */
  function hiddenUrl(url) {
    return isHttp(url) ? 'URL disembunyikan' : '—';
  }
  /** Hash pendek & stabil untuk kunci channel yang tahan refresh playlist. */
  function hash(value) {
    let h = 5381;
    const s = String(value || '');
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }
  return {
    escapeHtml, decodeEntities, stripTags, normalizeName, baseName,
    fmtTime, fmtDate, fmtHourMinute, dayStart, addDays, dayKey: d => dayKeyFmt.format(d),
    fmtDuration, fmtClock, clamp, pad2, debounce, uid, deepClone, bytesLabel,
    initials, colorFor, isHttp, hash, redact, hiddenUrl, TZ,
  };
})();
window.U = U;;


/* js/core/hash.js */
const Hash = (() => {
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  function utf8(text) {
    const out = [];
    for (let i = 0; i < text.length; i++) {
      let c = text.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) { out.push(0xc0 | (c >> 6), 0x80 | (c & 63)); }
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < text.length) {
        const c2 = text.charCodeAt(++i);
        c = 0x10000 + ((c & 0x3ff) << 10) + (c2 & 0x3ff);
        out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      } else { out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
    }
    return out;
  }
  function sha256(text) {
    const bytes = utf8(String(text));
    const bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    for (let i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (bitLen >>> (i * 8)) & 0xff);
    const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const w = new Array(64);
    for (let off = 0; off < bytes.length; off += 64) {
      for (let i = 0; i < 16; i++) {
        w[i] = ((bytes[off + i * 4] << 24) | (bytes[off + i * 4 + 1] << 16) |
          (bytes[off + i * 4 + 2] << 8) | bytes[off + i * 4 + 3]) >>> 0;
      }
      for (let i = 16; i < 64; i++) {
        const s0 = (rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)) >>> 0;
        const s1 = (rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)) >>> 0;
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
        const ch = ((e & f) ^ (~e & g)) >>> 0;
        const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
        const S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
        const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    return H.map(x => x.toString(16).padStart(8, '0')).join('');
  }
  function rotr(x, n) { return ((x >>> n) | (x << (32 - n))) >>> 0; }
  /** Iterasi hash supaya PIN tidak bisa ditebak hanya dari satu SHA-256. */
  function pin(pin, salt, iterations = 6000) {
    let out = `${salt}:${pin}`;
    for (let i = 0; i < iterations; i++) out = sha256(out + ':' + salt);
    return out;
  }
  function randomSalt() {
    const bytes = new Uint8Array(16);
    try {
      crypto.getRandomValues(bytes);
    } catch (e) {
      for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  }
  return { sha256, pin, randomSalt };
})();
window.Hash = Hash;;


/* js/core/db.js */
const DB = (() => {
  const NAME = 'tviptv';
  const VERSION = 1;
  let dbPromise = null;
  let failed = false;
  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      let req;
      try {
        req = indexedDB.open(NAME, VERSION);
      } catch (e) {
        reject(e);
        return;
      }
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error('IndexedDB blocked'));
    }).catch(err => {
      failed = true;
      console.warn('[DB] IndexedDB tidak tersedia, pakai localStorage:', err && err.message);
      return null;
    });
    return dbPromise;
  }
  const LS_PREFIX = 'tviptv.cache.';
  async function get(key) {
    const db = await open();
    if (!db) {
      try {
        const raw = localStorage.getItem(LS_PREFIX + key);
        return raw ? JSON.parse(raw) : null;
      } catch (e) { return null; }
    }
    return new Promise(resolve => {
      try {
        const tx = db.transaction('kv', 'readonly');
        const req = tx.objectStore('kv').get(key);
        req.onsuccess = () => resolve(req.result === undefined ? null : req.result);
        req.onerror = () => resolve(null);
      } catch (e) { resolve(null); }
    });
  }
  async function set(key, value) {
    const db = await open();
    if (!db) {
      try {
        localStorage.setItem(LS_PREFIX + key, JSON.stringify(value));
        return true;
      } catch (e) {
        console.warn('[DB] cache localStorage penuh:', e && e.name);
        return false;
      }
    }
    return new Promise(resolve => {
      try {
        const tx = db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(value, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
        tx.onabort = () => resolve(false);
      } catch (e) { resolve(false); }
    });
  }
  async function del(key) {
    const db = await open();
    if (!db) {
      try { localStorage.removeItem(LS_PREFIX + key); } catch (e) { /* ignore */ }
      return;
    }
    try {
      const tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').delete(key);
    } catch (e) { /* ignore */ }
  }
  async function keys() {
    const db = await open();
    if (!db) {
      const out = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(LS_PREFIX)) out.push(k.slice(LS_PREFIX.length));
      }
      return out;
    }
    return new Promise(resolve => {
      try {
        const tx = db.transaction('kv', 'readonly');
        const req = tx.objectStore('kv').getAllKeys();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      } catch (e) { resolve([]); }
    });
  }
  async function clearPrefix(prefix) {
    const all = await keys();
    await Promise.all(all.filter(k => k.startsWith(prefix)).map(k => del(k)));
  }
  async function estimate() {
    try {
      if (navigator.storage && navigator.storage.estimate) return await navigator.storage.estimate();
    } catch (e) { /* ignore */ }
    return { usage: 0, quota: 0 };
  }
  return { get, set, del, keys, clearPrefix, estimate, isPersistent: () => !failed };
})();
window.DB = DB;;


/* js/core/store.js */
const Store = (() => {
  const NS = 'tviptv.';
  const SCHEMA = 2;
  const DEFAULT_SETTINGS = {
    autoplay: true,
    autoReconnect: true,
    retryCount: 2,
    bufferMs: 4000,
    bufferProfile: 'normal',    // fast | normal | stable
    startQuality: 'lowest',    // lowest | average | highest (stream adaptif)
    audioLang: '',              // '' = otomatis
    subLang: 'off',             // off | kode bahasa
    subSize: 'md',              // sm | md | lg
    aspect: 'fit',              // fit | fill | 16:9 | 4:3
    showChannelNumbers: true,
    showClock: true,
    startup: 'home',            // home | last | live
    epgGridHours: 3,
    autoUpdatePlaylists: true,
    playlistRefreshHours: 24,
    epgRefreshHours: 12,
    theme: 'aurora',          // aurora | ocean | emerald | violet | sunset | graphite
    lang: 'id',              // id | en
    textSize: 'md',          // sm | md | lg | xl
    reduceMotion: true,
    exitConfirm: true,
    lastChannel: null,
    volume: 30,
    muted: false,
  };
  const DEFAULT_PARENTAL = {
    enabled: false,
    salt: null,
    hash: null,
    lockedGroups: [],
    pinSetAt: null,
  };
  const state = {
    settings: { ...DEFAULT_SETTINGS },
    playlists: [],
    epgSources: [],
    favorites: [],
    hidden: [],
    recent: [],
    progress: {},
    epgMap: {},
    parental: { ...DEFAULT_PARENTAL },
    searchHistory: [],
    reminders: [],
    schema: SCHEMA,
  };
  function rawGet(key) {
    try {
      const raw = localStorage.getItem(NS + key);
      return raw == null ? null : JSON.parse(raw);
    } catch (e) {
      console.warn('[Store] gagal baca', key, e && e.message);
      return null;
    }
  }
  function rawSet(key, value) {
    try {
      localStorage.setItem(NS + key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error('[Store] gagal simpan', key, e && e.name);
      return false;
    }
  }
  function load() {
    const savedSchema = rawGet('schema');
    state.schema = savedSchema || SCHEMA;
    const settings = rawGet('settings');
    if (settings && typeof settings === 'object') {
      state.settings = { ...DEFAULT_SETTINGS, ...settings };
    }
    for (const key of ['playlists', 'epgSources', 'favorites', 'hidden', 'recent', 'searchHistory', 'reminders']) {
      const value = rawGet(key);
      if (Array.isArray(value)) state[key] = value;
    }
    const progress = rawGet('progress');
    if (progress && typeof progress === 'object') state.progress = progress;
    const epgMap = rawGet('epgMap');
    if (epgMap && typeof epgMap === 'object') state.epgMap = epgMap;
    const parental = rawGet('parental');
    if (parental && typeof parental === 'object') state.parental = { ...DEFAULT_PARENTAL, ...parental };
    if (state.schema < SCHEMA) {
      state.schema = SCHEMA;
      rawSet('schema', SCHEMA);
    }
    state.favorites = state.favorites.filter(v => typeof v === 'string');
    state.hidden = state.hidden.filter(v => typeof v === 'string');
    state.reminders = state.reminders.filter(r => r && r.channelKey && Number(r.start));
    return state;
  }
  function save(key) {
    if (!(key in state)) return false;
    return rawSet(key, state[key]);
  }
  const get = (key, fallback) => (key in state ? state[key] : fallback);
  const set = (key, value) => { state[key] = value; return save(key); };
  function patchSettings(patch) {
    state.settings = { ...state.settings, ...patch };
    save('settings');
    return state.settings;
  }
  /** Favorit / tersembunyi / recent memakai channel key "playlistId:channelId". */
  function toggleList(listName, key, max = 0) {
    const list = state[listName] || (state[listName] = []);
    const i = list.indexOf(key);
    if (i >= 0) list.splice(i, 1);
    else {
      list.unshift(key);
      if (max && list.length > max) list.length = max;
    }
    save(listName);
    return i < 0;
  }
  const isFavorite = key => state.favorites.includes(key);
  const isHidden = key => state.hidden.includes(key);
  const isLockedGroup = name => state.parental.lockedGroups.includes(name);
  function touchRecent(key) {
    const list = state.recent.filter(k => k !== key);
    list.unshift(key);
    state.recent = list.slice(0, 40);
    save('recent');
  }
  function setProgress(key, pos, duration) {
    if (!key) return;
    state.progress[key] = { pos: Math.max(0, Math.floor(pos || 0)), dur: Math.floor(duration || 0), at: Date.now() };
    const keys = Object.keys(state.progress);
    if (keys.length > 120) {
      keys.sort((a, b) => (state.progress[a].at || 0) - (state.progress[b].at || 0))
        .slice(0, keys.length - 120)
        .forEach(k => { delete state.progress[k]; });
    }
    save('progress');
  }
  const getProgress = key => state.progress[key] || null;
  function clearProgress(key) { delete state.progress[key]; save('progress'); }
  function pushSearch(term) {
    const t = String(term || '').trim();
    if (!t) return;
    state.searchHistory = [t, ...state.searchHistory.filter(x => x.toLowerCase() !== t.toLowerCase())].slice(0, 10);
    save('searchHistory');
  }
  /** Ekspor konfigurasi; kredensial playlist hanya jika diminta. */
  function exportData({ includeCredentials = false } = {}) {
    const playlists = state.playlists.map(p => {
      if (includeCredentials) return { ...p };
      const safe = { ...p, url: p.url ? maskUrl(p.url) : '' };
      if (p.xtream) safe.xtream = { ...p.xtream, username: '***', password: '***' };
      return safe;
    });
    const epgSources = state.epgSources.map(s => {
      if (includeCredentials) return { ...s };
      return { ...s, url: s.url ? maskUrl(s.url) : '' };
    });
    return {
      app: 'TV IPTV',
      version: 1,
      exportedAt: new Date().toISOString(),
      credentialsIncluded: includeCredentials,
      settings: state.settings,
      playlists,
      epgSources,
      favorites: state.favorites,
      hidden: state.hidden,
      recent: state.recent,
      progress: state.progress,
      epgMap: state.epgMap,
      parental: state.parental,
      searchHistory: state.searchHistory,
      reminders: state.reminders,
    };
  }
  function maskUrl(url) {
    try {
      const u = new URL(url);
      if (u.username || u.password) {
        u.username = u.username ? '***' : '';
        u.password = u.password ? '***' : '';
      }
      return `${u.protocol}//${u.host}/***`;
    } catch (e) {
      return '***';
    }
  }
  function importData(payload) {
    if (!payload || typeof payload !== 'object' || payload.app !== 'TV IPTV') {
      throw new Error('File bukan backup TV IPTV');
    }
    const apply = (key, value) => {
      if (value === undefined) return;
      state[key] = value;
      save(key);
    };
    if (payload.settings) {
      state.settings = { ...DEFAULT_SETTINGS, ...payload.settings };
      save('settings');
    }
    for (const key of ['playlists', 'epgSources', 'favorites', 'hidden', 'recent', 'searchHistory', 'reminders']) {
      if (Array.isArray(payload[key])) apply(key, payload[key]);
    }
    if (payload.progress && typeof payload.progress === 'object') apply('progress', payload.progress);
    if (payload.epgMap && typeof payload.epgMap === 'object') apply('epgMap', payload.epgMap);
    if (payload.parental && typeof payload.parental === 'object') {
      apply('parental', { ...DEFAULT_PARENTAL, ...payload.parental });
    }
    return true;
  }
  function wipe() {
    Object.keys(localStorage)
      .filter(k => k.startsWith(NS))
      .forEach(k => localStorage.removeItem(k));
  }
  load();
  return {
    state, get, set, save, patchSettings,
    toggleList, isFavorite, isHidden, isLockedGroup,
    touchRecent, setProgress, getProgress, clearProgress, pushSearch,
    exportData, importData, wipe,
    DEFAULT_SETTINGS, DEFAULT_PARENTAL,
  };
})();
window.Store = Store;;


/* js/core/theme.js */
const Theme = (() => {
  const LIST = [
    { id: 'aurora',   name: 'Aurora',   note: 'Coral hangat',    c1: '#ff4d6d', c2: '#ff9f45' },
    { id: 'ocean',    name: 'Ocean',    note: 'Biru tenang',     c1: '#35a7ff', c2: '#2fe0c8' },
    { id: 'emerald',  name: 'Emerald',  note: 'Hijau segar',     c1: '#2fd98b', c2: '#a3e635' },
    { id: 'violet',   name: 'Violet',   note: 'Ungu malam',      c1: '#9b6bff', c2: '#ef6bd8' },
    { id: 'sunset',   name: 'Sunset',   note: 'Oranye senja',    c1: '#ff8a3d', c2: '#ffd166' },
    { id: 'graphite', name: 'Graphite', note: 'Netral & kalem',  c1: '#b8c1d6', c2: '#7d879c' },
  ];
  const IDS = new Set(LIST.map(t => t.id));
  const TEXT_SIZES = [
    { id: 'sm', scale: 0.93, label: 'Kecil',        note: 'Lebih banyak konten di layar' },
    { id: 'md', scale: 1.00, label: 'Normal',       note: 'Ukuran bawaan' },
    { id: 'lg', scale: 1.10, label: 'Besar',        note: 'Lebih mudah dibaca dari jauh' },
    { id: 'xl', scale: 1.20, label: 'Sangat besar', note: 'Untuk mata yang butuh teks besar' },
  ];
  const SIZE_IDS = new Set(TEXT_SIZES.map(s => s.id));
  const SIZE_SCALE = TEXT_SIZES.reduce((out, item) => { out[item.id] = item.scale; return out; }, {});
  const settings = () => (window.Store ? Store.state.settings : {});
  const isTheme = id => IDS.has(id);
  const isSize = id => SIZE_IDS.has(id);
  function currentTheme() {
    const value = settings().theme;
    return isTheme(value) ? value : 'aurora';
  }
  function currentSize() {
    const value = settings().textSize;
    return isSize(value) ? value : 'md';
  }
  function applyTheme(id, { persist = false } = {}) {
    const theme = isTheme(id) ? id : 'aurora';
    document.documentElement.dataset.theme = theme;
    if (persist && window.Store) Store.patchSettings({ theme });
    return theme;
  }
  /** Ukuran teks memakai root font-size; semua ukuran rem ikut menyesuaikan. */
  function applyTextSize(id, { persist = false } = {}) {
    const size = isSize(id) ? id : 'md';
    const px = Math.round(16 * SIZE_SCALE[size]);
    document.documentElement.style.fontSize = `${px}px`;
    if (persist && window.Store) Store.patchSettings({ textSize: size });
    return size;
  }
  function label(id) {
    const item = LIST.find(t => t.id === id);
    return item ? item.name : 'Aurora';
  }
  function sizeLabel(id) {
    const item = TEXT_SIZES.find(s => s.id === id);
    return item ? item.label : 'Normal';
  }
  function init() {
    applyTheme(currentTheme());
    applyTextSize(currentSize());
  }
  try { init(); } catch (e) { /* Store belum siap */ }
  return {
    LIST, TEXT_SIZES, init,
    currentTheme, currentSize, applyTheme, applyTextSize,
    label, sizeLabel, isTheme, isSize,
  };
})();
window.Theme = Theme;;


/* js/core/i18n.js */
const I18n = (() => {
  const EN = {
    'Menyiapkan aplikasi…': 'Starting app…',
    'Menu utama': 'Main menu',
    'Home': 'Home',
    'Live TV': 'Live TV',
    'Movies': 'Movies',
    'Series': 'Series',
    'Kategori': 'Categories',
    'Favorit': 'Favorites',
    'Cari': 'Search',
    'Pengaturan': 'Settings',
    'Playlist': 'Playlists',
    'Sumber EPG': 'EPG sources',
    'Kelola Channel': 'Manage channels',
    'Kelola channel': 'Manage channels',
    'Bahasa': 'Language',
    'Tampilan': 'Display',
    'Berlaku untuk seluruh tampilan aplikasi': 'Applies to the whole app',
    'Sangat besar': 'Extra large',
    'Bahasa tampilan aplikasi': 'App display language',
    'Bahasa Indonesia': 'Indonesian',
    'Tampilan bahasa Indonesia': 'Indonesian interface',
    'English interface': 'English interface',
    'Kembali': 'Back',
    'Tutup': 'Close',
    'Simpan': 'Save',
    'Batal': 'Cancel',
    'Hapus': 'Delete',
    'Ubah': 'Change',
    'Ganti': 'Change',
    'Ya': 'Yes',
    'Tidak': 'No',
    'Semua': 'All',
    'Pilih': 'Select',
    'Mati': 'Off',
    'Aktif': 'On',
    'Nonaktif': 'Off',
    'Normal': 'Normal',
    'Kecil': 'Small',
    'Besar': 'Large',
    'Sedang': 'Medium',
    'Otomatis': 'Automatic',
    'Trek pertama': 'First track',
    'Audio dan subtitle': 'Audio and subtitles',
    'Audio dan teks': 'Audio & text',
    'Audio/Teks': 'Audio/Text',
    'Subtitle dimatikan': 'Subtitles turned off',
    'Belum ada channel': 'No channels yet',
    'Coba lagi': 'Try again',
    'Daftar channel': 'Channel list',
    'Jadwal': 'Schedule',
    'Jadwal siaran': 'Program schedule',
    'Panah untuk memilih · OK untuk ganti · RETURN untuk kembali': 'Arrows to select · OK to switch · RETURN to go back',
    'Putar atau jeda': 'Play or pause',
    'Siaran tidak bisa diputar': 'This channel cannot be played',
    'Sebelumnya': 'Previous',
    'Berikutnya': 'Next',
    'Putar / Jeda': 'Play / Pause',
    'Bisu': 'Mute',
    'Daftar': 'List',
    'Rasio': 'Aspect',
    'Tonton sekarang': 'Watch now',
    'Tonton channel': 'Watch channel',
    'Tonton channel ini': 'Watch this channel',
    'Info': 'Info',
    'Info stream': 'Stream info',
    'Resolusi': 'Resolution',
    'Bitrate': 'Bitrate',
    'Buffer': 'Buffer',
    'Frame drop': 'Dropped',
    'Codec': 'Codec',
    'Kembali ke daftar': 'Back to list',
    'Belum dimuat': 'Not loaded',
    'Belum ada': 'None yet',
    'Belum ada playlist': 'No playlists yet',
    'Belum ada kategori': 'No categories yet',
    'Belum ada sumber EPG': 'No EPG sources yet',
    'Belum ada sumber EPG aktif': 'No active EPG source',
    'Belum ada sumber EPG. Tambahkan di Pengaturan › Sumber EPG.': 'No EPG source yet. Add one in Settings › EPG sources.',
    'Memuat siaran…': 'Loading stream…',
    'Memproses…': 'Working…',
    'Menyimpan…': 'Saving…',
    'Mengunduh dan memproses playlist…': 'Downloading and parsing playlist…',
    'Memperbarui playlist…': 'Refreshing playlist…',
    'Memperbarui semua playlist…': 'Refreshing all playlists…',
    'Memperbarui EPG…': 'Refreshing EPG…',
    'Memperbarui semua sumber EPG…': 'Refreshing all EPG sources…',
    'Menghubungi server Xtream dan memuat daftar…': 'Contacting the Xtream server and loading the list…',
    'Terhubung': 'Connected',
    'Tidak ada internet': 'No internet',
    'Tidak diketahui': 'Unknown',
    'Versi': 'Version',
    'kesalahan tidak diketahui': 'unknown error',
    'Kesalahan tidak diketahui': 'Unknown error',
    'Kesalahan stream': 'Stream error',
    'Gagal mengganti audio': 'Failed to change audio',
    'Gagal mengganti subtitle': 'Failed to change subtitles',
    'Tidak bisa memutar': 'Cannot play',
    'Channel tidak ditemukan': 'Channel not found',
    'PLAYLIST': 'PLAYLIST',
    'EPG': 'EPG',
    'LIVE': 'LIVE',
    'VOD': 'VOD',
    'Selamat datang': 'Welcome',
    'Tambahkan playlist M3U/M3U8 milikmu untuk mulai menonton. Aplikasi ini tidak membawa channel bawaan — semua isi berasal dari playlist dan EPG yang kamu masukkan.': 'Add your own M3U/M3U8 playlist to start watching. This app ships with no channels — everything comes from the playlist and EPG you provide.',
    'Tambah Playlist': 'Add playlist',
    'Tambah playlist': 'Add playlist',
    '1. Tambah playlist': '1. Add playlist',
    '2. Tambah EPG (opsional)': '2. Add EPG (optional)',
    '3. Tonton': '3. Watch',
    'Panduan singkat': 'Quick guide',
    'Playlist — tempel URL M3U dari providermu.': 'Playlist — paste the M3U URL from your provider.',
    'EPG — tempel URL XMLTV agar jadwal program muncul.': 'EPG — paste an XMLTV URL to show program schedules.',
    'Remote — panah untuk navigasi, OK untuk pilih, RETURN untuk kembali.': 'Remote — arrows to navigate, OK to select, RETURN to go back.',
    'Remote': 'Remote',
    'Status': 'Status',
    'Channel': 'Channels',
    'Film & Series': 'Movies & Series',
    'Playlist aktif': 'Active playlists',
    'Program live yang berjalan sekarang': 'Live programs on now',
    'Kategori': 'Categories',
    'Siaran': 'Live',
    'Belum ada informasi program': 'No program info yet',
    'Belum ada info program': 'No program info yet',
    'Lanjutkan menonton': 'Continue watching',
    'Channel yang terakhir kamu buka': 'Channels you opened recently',
    'Lihat semua': 'See all',
    'Semua channel': 'All channels',
    'Kelola': 'Manage',
    'siap': 'ready',
    'gagal': 'failed',
    'belum dimuat': 'not loaded',
    'Diperbarui': 'Updated',
    'Belum pernah diperbarui': 'Never updated',
    'Siaran langsung dari semua playlist aktif': 'Live channels from all active playlists',
    'Channel pilihanmu': 'Your hand-picked channels',
    'Semua grup channel dari playlist': 'Every channel group from your playlists',
    'Film/VOD dari playlist (berdasarkan metadata M3U)': 'Movies/VOD from your playlist (based on M3U metadata)',
    'Serial dan drama dari playlist': 'Series and drama from your playlists',
    'Belum ada channel live.': 'No live channels yet.',
    'Belum ada channel film/VOD di playlist. Klasifikasi memakai group-title dan durasi dari M3U.': 'No movie/VOD channels in the playlist. Classification uses group-title and duration from the M3U.',
    'Belum ada channel series di playlist. Klasifikasi memakai group-title dari M3U.': 'No series in the playlist. Classification uses group-title from the M3U.',
    'Daftar favorit akan dikosongkan.': 'Your favorites list will be cleared.',
    'Hapus semua favorit?': 'Remove all favorites?',
    'Hapus semua': 'Remove all',
    'Dihapus dari favorit': 'Removed from favorites',
    'Ditambahkan ke favorit': 'Added to favorites',
    'Tambah ke favorit': 'Add to favorites',
    'Hapus dari favorit': 'Remove from favorites',
    'Filter playlist': 'Filter playlist',
    'Semua playlist': 'All playlists',
    'Kelola playlist': 'Manage playlists',
    '‹ Kembali': '‹ Back',
    'Kembali ke atas': 'Back to top',
    'EPG Guide': 'EPG Guide',
    'Jadwal program dari sumber XMLTV': 'Program schedules from XMLTV sources',
    'Program': 'Program',
    'Tidak ada info program': 'No program info',
    'Tidak ada deskripsi program.': 'No program description.',
    'Akan datang': 'Upcoming',
    'Sudah lewat': 'Finished',
    'Sedang tayang': 'On now',
    'Pengaturan → EPG': 'Settings → EPG',
    'Belum ada channel yang terpetakan ke EPG. Buka Pengaturan → EPG → Pemetaan untuk mencocokkan manual.': 'No channels mapped to EPG yet. Open Settings → EPG → Mapping to match them manually.',
    'Hapus semua': 'Remove all',
    'Hari ini': 'Today',
    '‹ Sebelumnya': '‹ Previous',
    'Sekarang': 'Now',
    'Berikutnya ›': 'Next ›',
    'Kategori ini belum punya channel dengan EPG.': 'This category has no channels with EPG.',
    'Ingatkan': 'Remind me',
    'Batalkan pengingat': 'Cancel reminder',
    'Pengingat diset': 'Reminder set',
    'Pengingat acara': 'Program reminder',
    'Pengingat dibatalkan': 'Reminder cancelled',
    'Pengingat diset': 'Reminder set',
    'Pengingat dibatalkan': 'Reminder cancelled',
    '5 menit lagi': 'In 5 minutes',
    'Mulai sekarang': 'Starting now',
    'Nanti': 'Later',
    'Tonton sekarang': 'Watch now',
    'Ingatkan saya': 'Remind me',
    'Pengingat hanya aktif selama aplikasi terbuka.': 'Reminders only work while the app is open.',
    'Semua opsi di sini aktif dipakai aplikasi': 'Every option here is used by the app',
    'Pemutaran': 'Playback',
    'Sambung ulang otomatis': 'Auto reconnect',
    'Coba lagi saat stream terputus': 'Retry when the stream drops',
    'Jumlah percobaan ulang': 'Retry attempts',
    'Sebelum menampilkan error': 'Before showing an error',
    'Profil buffering': 'Buffering profile',
    'Cepat mulai atau stabil di koneksi lemah': 'Start fast or stay stable on weak connections',
    'Kualitas awal': 'Start quality',
    'Untuk stream adaptif (HLS)': 'For adaptive streams (HLS)',
    'Untuk stream adaptif (HLS/DASH)': 'For adaptive streams (HLS/DASH)',
    'Bahasa audio utama': 'Preferred audio language',
    'Dipilih otomatis bila tersedia': 'Selected automatically when available',
    'Subtitle otomatis': 'Automatic subtitles',
    'Dipakai bila stream punya subtitle': 'Used when the stream has subtitles',
    'Ukuran subtitle': 'Subtitle size',
    'Teks subtitle di layar': 'Subtitle text on screen',
    'Rasio layar': 'Aspect ratio',
    'Cara video mengisi layar': 'How the video fills the screen',
    'Fit (letterbox)': 'Fit (letterbox)',
    'Penuh (crop)': 'Fill (crop)',
    'Seluruh gambar terlihat': 'The whole picture is visible',
    'Memenuhi layar, tepi terpotong': 'Fills the screen, edges cropped',
    'Paksa rasio TV': 'Force the TV ratio',
    'Halaman awal': 'Start page',
    'Saat aplikasi dibuka': 'When the app opens',
    'Channel terakhir': 'Last channel',
    'Langsung putar channel terakhir': 'Play the last channel right away',
    'Ukuran teks': 'Text size',
    'Besar kecilnya tulisan di seluruh aplikasi': 'Text size across the whole app',
    'Lebih banyak konten di layar': 'Fit more content on screen',
    'Ukuran bawaan': 'Default size',
    'Lebih mudah dibaca dari jauh': 'Easier to read from a distance',
    'Untuk mata yang butuh teks besar': 'For when you need bigger text',
    'Tampilkan nomor channel': 'Show channel numbers',
    'Nomor dari tvg-chno bila ada': 'Use tvg-chno when available',
    'Kurangi animasi': 'Reduce motion',
    'Untuk TV yang terasa lambat': 'For TVs that feel slow',
    'Tema warna': 'Color theme',
    'Pilih palet aksen. Berlaku langsung di seluruh aplikasi.': 'Pick an accent palette. It applies instantly across the app.',
    'Perbarui semua playlist': 'Refresh all playlists',
    'Unduh ulang sekarang': 'Download again now',
    'Perbarui otomatis': 'Auto refresh',
    'Interval pembaruan': 'Refresh interval',
    'Seberapa sering playlist diambil ulang': 'How often playlists are fetched again',
    'Perbarui EPG': 'Refresh EPG',
    'Unduh ulang XMLTV': 'Download XMLTV again',
    'Tambahkan sumber dulu': 'Add a source first',
    'Jendela timeline': 'Timeline window',
    'Lebar waktu di EPG Guide': 'Time span in the EPG guide',
    'Pemetaan channel': 'Channel mapping',
    'Status channel: EPG tersedia, tanpa info program, atau belum terpetakan.': 'Channel status: EPG available, no program info, or not mapped.',
    'Keamanan (Parental Control)': 'Security (Parental control)',
    'Kunci konten': 'Content lock',
    'PIN diperlukan untuk channel terkunci': 'PIN required for locked channels',
    'Ubah PIN': 'Change PIN',
    'Buat PIN': 'Create PIN',
    'PIN disimpan sebagai hash, bukan teks': 'The PIN is stored as a hash, not plain text',
    'Kategori terkunci': 'Locked categories',
    'Channel yang grupnya dikunci akan meminta PIN saat dibuka.': 'Channels in a locked group will ask for the PIN when opened.',
    'Data': 'Data',
    'Ekspor backup': 'Export backup',
    'Simpan pengaturan & daftar channel': 'Save settings & channel lists',
    'Impor backup': 'Import backup',
    'Dari penyimpanan TV atau backup internal': 'From TV storage or an internal backup',
    'Penyimpanan': 'Storage',
    'Cache channel & EPG': 'Channel & EPG cache',
    'Bersihkan cache': 'Clear cache',
    'Channel & EPG akan diunduh ulang': 'Channels & EPG will be downloaded again',
    'Reset aplikasi': 'Reset app',
    'Hapus semua pengaturan & playlist': 'Delete all settings & playlists',
    'Tentang': 'About',
    'Pemutar': 'Player',
    'Tuning aktif': 'Active tuning',
    'Bersihkan cache?': 'Clear cache?',
    'Channel dan EPG akan diunduh ulang saat dibutuhkan. Playlist dan pengaturan tetap aman.': 'Channels and EPG will be downloaded again when needed. Playlists and settings stay safe.',
    'Cache dibersihkan': 'Cache cleared',
    'Playlist diperbarui': 'Playlist refreshed',
    'EPG diperbarui': 'EPG refreshed',
    'Belum ada playlist': 'No playlists yet',
    'Tambahkan sumber EPG dulu': 'Add an EPG source first',
    'Kunci konten dimatikan': 'Content lock turned off',
    'Kunci konten diaktifkan': 'Content lock turned on',
    'terkunci': 'locked',
    'Pilih untuk menambah/menghapus': 'Select to add/remove',
    'Pulihkan backup?': 'Restore backup?',
    'Pengaturan saat ini akan diganti. Aplikasi akan memuat ulang.': 'Current settings will be replaced. The app will reload.',
    'Pulihkan': 'Restore',
    'Backup dipulihkan': 'Backup restored',
    'Tempel JSON backup': 'Paste backup JSON',
    'Salin isi file backup ke kolom ini': 'Paste the backup file contents here',
    'Backup internal terakhir': 'Latest internal backup',
    'Disimpan aplikasi': 'Saved by the app',
    'Tempel JSON backup…': 'Paste backup JSON…',
    'Dari clipboard/teks': 'From clipboard/text',
    'Pilih sumber': 'Choose a source',
    'Tanpa kredensial': 'Without credentials',
    'Dengan kredensial': 'With credentials',
    'Aman dibagikan': 'Safe to share',
    'Termasuk URL playlist & EPG': 'Includes playlist & EPG URLs',
    'URL playlist berisi kredensial langganan': 'Playlist URLs contain subscription credentials',
    'Backup dibuat': 'Backup created',
    'Impor backup': 'Import backup',
    'Gagal memulihkan': 'Restore failed',
    'JSON tidak valid': 'Invalid JSON',
    'File backup kosong atau tidak bisa dibaca': 'Backup file is empty or unreadable',
    'Filesystem Tizen tidak tersedia': 'Tizen filesystem is unavailable',
    'Masukkan PIN untuk mematikan kunci': 'Enter the PIN to turn off the lock',
    'PIN saat ini': 'Current PIN',
    'PIN baru': 'New PIN',
    'PIN harus 4–8 angka': 'PIN must be 4–8 digits',
    'PIN tidak sama, coba lagi': 'PINs do not match, try again',
    'Pilih jenis sumber': 'Choose source type',
    'Tempel alamat playlist': 'Paste playlist address',
    'Nama playlist': 'Playlist name',
    'Nama sumber': 'Source name',
    'Link program guide (EPG)': 'Program guide link (EPG)',
    'Langkah 1 dari 3': 'Step 1 of 3',
    'Langkah 2 dari 3': 'Step 2 of 3',
    'Langkah 3 dari 3 · opsional': 'Step 3 of 3 · optional',
    'Langkah 1 dari 2': 'Step 1 of 2',
    'Langkah 2 dari 2': 'Step 2 of 2',
    'Tempel URL lengkap · BAWAH masuk ke kolom · OK di Simpan': 'Paste the full URL · DOWN to focus the field · OK to save',
    'Tekan BAWAH untuk masuk ke kolom · Simpan untuk konfirmasi': 'Press DOWN to focus the field · Save to confirm',
    'Tempel URL file XMLTV. Tekan OK untuk membuka keyboard TV.': 'Paste the XMLTV file URL. Press OK to open the TV keyboard.',
    'URL M3U / M3U8 baru': 'New M3U / M3U8 URL',
    'URL XMLTV baru': 'New XMLTV URL',
    'Ganti URL playlist': 'Change playlist URL',
    'Ganti URL sumber EPG': 'Change EPG source URL',
    'Daftar channel akan dimuat ulang setelah diganti': 'The channel list will reload after the change',
    'URL lama disembunyikan demi keamanan · kosongkan untuk batal': 'The old URL is hidden for security · leave empty to cancel',
    'Alamat dasar saja (host dan port), tanpa /get.php': 'Base address only (host and port), without /get.php',
    'Server + username + password — Live, Film, dan Series': 'Server + username + password — Live, Movies, and Series',
    'Sesuai akun dari provider': 'As provided by your provider',
    'Link EPG ditambahkan, mengunduh di latar belakang…': 'EPG link added, downloading in the background…',
    'URL playlist disembunyikan': 'Playlist URL hidden',
    'URL sumber disembunyikan': 'Source URL hidden',
    'URL disembunyikan': 'URL hidden',
    'URL disamarkan setelah playlist ditambahkan supaya token langganan tidak terlihat. Data disimpan hanya di TV ini.': 'URLs are hidden after a playlist is added so subscription tokens stay private. Data is stored only on this TV.',
    'Hapus playlist?': 'Delete playlist?',
    'Hapus sumber EPG?': 'Delete EPG source?',
    'Playlist dihapus': 'Playlist deleted',
    'Playlist diaktifkan': 'Playlist enabled',
    'Playlist dinonaktifkan': 'Playlist disabled',
    'Sumber EPG dihapus': 'EPG source deleted',
    'Sumber EPG diaktifkan': 'EPG source enabled',
    'Sumber EPG dinonaktifkan': 'EPG source disabled',
    'Ubah nama sumber': 'Rename source',
    'Ubah nama': 'Rename',
    'Ganti URL': 'Change URL',
    'Refresh semua': 'Refresh all',
    'Semua playlist diperbarui': 'All playlists refreshed',
    'Semua sumber EPG diperbarui': 'All EPG sources refreshed',
    'Playlist': 'Playlist',
    'Xtream Codes': 'Xtream Codes',
    'M3U / M3U8': 'M3U / M3U8',
    'Kosongkan lalu pilih Simpan kalau tidak ada · bisa ditambah kapan saja': 'Leave it empty and save if you do not have one · you can add it later',
    'Aktif': 'On',
    'Nonaktif': 'Off',
    'Hubungkan channel dengan jadwal XMLTV': 'Link channels to XMLTV schedules',
    'Cari channel': 'Search channels',
    'Nama atau kategori': 'Name or category',
    'Channel baru akan dipetakan otomatis saat EPG dimuat.': 'New channels are mapped automatically when EPG loads.',
    'Daftar channel XMLTV masih kosong — refresh EPG dulu': 'The XMLTV channel list is empty — refresh EPG first',
    'Hanya belum': 'Only unmapped',
    'Kosongkan untuk semua channel.': 'Leave empty for all channels.',
    'Pilih channel XMLTV': 'Choose XMLTV channel',
    'Pilih channel XMLTV…': 'Choose XMLTV channel…',
    'Semua channel sudah terpetakan': 'All channels are mapped',
    'Tambah sumber EPG': 'Add EPG source',
    'belum terpetakan': 'not mapped',
    'terpetakan': 'mapped',
    'Untuk': 'For',
    'URL sumber disembunyikan': 'Source URL hidden',
    'Channel, kategori, dan program EPG': 'Channels, categories, and EPG programs',
    'Ketik nama channel atau program…': 'Type a channel or program name…',
    'Nama channel atau program': 'Channel or program name',
    'Coba kata yang lebih pendek, atau pastikan playlist dan EPG sudah dimuat.': 'Try a shorter word, or make sure playlists and EPG are loaded.',
    'Gunakan tombol OK untuk membuka keyboard TV.': 'Press OK to open the TV keyboard.',
    'Tidak ada program yang cocok.': 'No matching programs.',
    'Pilih channel untuk menonton, menjadikan favorit, menyembunyikan, atau mengatur pemetaan EPG.': 'Pick a channel to watch, favorite, hide, or map to EPG.',
    'Nama, kategori, atau nomor': 'Name, category, or number',
    'Tambahkan playlist dulu untuk mengelola channel.': 'Add a playlist first to manage channels.',
    'Channel disembunyikan': 'Channels hidden',
    'Tampilkan channel': 'Show channel',
    'Sembunyikan channel': 'Hide channel',
    'Channel ditampilkan kembali': 'Channel shown again',
    'Belum ada channel yang disembunyikan.': 'No hidden channels yet.',
    'Tanpa EPG': 'No EPG',
    'Tidak ada channel': 'No channels',
    'Kosongkan untuk menampilkan semua channel.': 'Leave empty to show all channels.',
    'Tidak ada hasil untuk': 'No results for',
    'Tidak ada hasil': 'No results',
    'Stream ini hanya punya satu jalur audio.': 'This stream only has one audio track.',
    'Tidak ada subtitle di stream ini.': 'This stream has no subtitles.',
    'Pilihan audio/subtitle hanya tersedia di TV (AVPlay)': 'Audio/subtitle options are only available on TV (AVPlay)',
    'Stream ini tidak punya jalur audio/subtitle tambahan': 'This stream has no extra audio/subtitle tracks',
    'Mode browser: dukungan stream terbatas (HLS/TS biasanya gagal). Di TV memakai AVPlay.': 'Browser mode: limited stream support (HLS/TS usually fails). The TV uses AVPlay.',
    'Di browser, HLS/TS umumnya tidak didukung. Uji di TV.': 'HLS/TS is generally not supported in the browser. Test on the TV.',
    'Server menolak, stream mati, atau format tidak didukung.': 'The server refused, the stream is down, or the format is unsupported.',
    'Server tidak merespons (prepare timeout)': 'The server did not respond (prepare timeout)',
    'Stream tidak bisa disiapkan': 'The stream could not be prepared',
    'Video tidak bisa diputar': 'Video cannot be played',
    'Tidak ada jadwal ke depan untuk channel ini.': 'No upcoming schedule for this channel.',
    'Channel ini belum terpetakan ke data EPG.': 'This channel is not mapped to EPG data.',
    'EPG belum diatur': 'EPG not set up',
    'EPG tidak tersedia': 'EPG unavailable',
    'Tanpa info program': 'No program info',
    'Tidak ada info program': 'No program info',
    'Melanjutkan dari': 'Resuming from',
    'Tonton channel ini': 'Watch this channel',
    'ganti channel': 'change channel',
    'gulir': 'scroll',
    'perluas deskripsi': 'expand description',
    'tutup': 'close',
    'Cepat': 'Fast',
    'Mulai lebih cepat; rawan tersendat di koneksi lemah': 'Starts faster; may stutter on weak connections',
    'Bawaan TV, seimbang': 'TV default, balanced',
    'Stabil': 'Stable',
    'Buffer besar; lebih lama mulai tapi minim tersendat': 'Large buffer; slower start but fewer stalls',
    'Terendah': 'Lowest',
    'Mulai cepat lalu naik sendiri; hemat kuota': 'Starts fast then adapts; saves data',
    'Rata-rata': 'Average',
    'Tertinggi': 'Highest',
    'Kualitas terbaik; butuh koneksi kuat': 'Best quality; needs a strong connection',
    'Langsung kualitas terbaik; butuh koneksi kuat': 'Best quality right away; needs a strong connection',
    'Mundur 10 detik': 'Back 10 seconds',
    'Maju 10 detik': 'Forward 10 seconds',
    'Rasio:': 'Aspect:',
    'Kualitas': 'Quality',
    'Volume': 'Volume',
    'Coral hangat': 'Warm coral',
    'Biru tenang': 'Calm blue',
    'Hijau segar': 'Fresh green',
    'Ungu malam': 'Night violet',
    'Oranye senja': 'Sunset orange',
    'Netral & kalem': 'Neutral & calm',
    'Jam 12/24': '12/24-hour clock',
    'Tampilkan jam': 'Show clock',
    'Tema': 'Theme',
    'Keluar dari TV IPTV?': 'Exit TV IPTV?',
    'Pemutaran akan berhenti dan aplikasi ditutup.': 'Playback will stop and the app will close.',
    'Tetap di sini': 'Stay here',
    'Konten ini dikunci': 'This content is locked',
    'PIN diperlukan': 'PIN required',
    'PIN parental': 'Parental PIN',
    'Buka': 'Unlock',
    'Masukkan PIN 4–8 angka.': 'Enter a 4–8 digit PIN.',
    'Kunci konten': 'Content lock',
  };
  const RULES = [
    [/^Menampilkan (\d+) dari (\d+) channel untuk menjaga performa\.$/, 'Showing $1 of $2 channels to keep things fast.'],
    [/^Menampilkan (\d+) dari (\d+) channel\.$/, 'Showing $1 of $2 channels.'],
    [/^(\d+) dari (\d+) terpetakan$/, '$1 of $2 mapped'],
    [/^(\d+) dari (\d+) channel$/, '$1 of $2 channels'],
    [/^(\d+) aktif · (\d+) channel$/, '$1 active · $2 channels'],
    [/^(\d+) playlist · (\d+) channel$/, '$1 playlists · $2 channels'],
    [/^(\d+) channel · (\d+) VOD$/, '$1 channels · $2 VOD'],
    [/^Semua channel \((\d+)\)$/, 'All channels ($1)'],
    [/^Berikutnya: (.+) · (.+)$/, 'Next: $1 · $2'],
    [/^(\d+) aktif$/, '$1 active'],
    [/^(\d+) channel$/, '$1 channels'],
    [/^(\d+) grup · (\d+) channel$/, '$1 groups · $2 channels'],
    [/^(\d+) kategori$/, '$1 categories'],
    [/^(\d+) sumber$/, '$1 sources'],
    [/^(\d+) jam$/, '$1 hours'],
    [/^(\d+) hari lagi$/, '$1 days left'],
    [/^(\d+) kali$/, '$1 times'],
    [/^(\d+)×$/, '$1×'],
    [/^Langkah (\d+) dari (\d+)$/, 'Step $1 of $2'],
    [/^Langkah (\d+) dari (\d+) · opsional$/, 'Step $1 of $2 · optional'],
    [/^Tidak ada hasil untuk “(.+)”$/, 'No results for “$1”'],
    [/^Tidak ada hasil untuk (.+)$/, 'No results for $1'],
    [/^(.+) gagal diperbarui$/, '$1 failed to refresh'],
    [/^(.+) playlist gagal diperbarui$/, '$1 playlists failed to refresh'],
    [/^(.+) sumber gagal diperbarui$/, '$1 sources failed to refresh'],
    [/^(.+): (\d+) channel, (\d+) program$/, '$1: $2 channels, $3 programs'],
    [/^EPG diperbarui: (\d+) program$/, 'EPG refreshed: $1 programs'],
    [/^(.+): (\d+) channel dimuat$/, '$1: $2 channels loaded'],
    [/^Channel (.+) tidak ada$/, 'Channel $1 does not exist'],
    [/^Channel “(.+)” terkunci$/, 'Channel “$1” is locked'],
    [/^Melanjutkan dari (.+)$/, 'Resuming from $1'],
    [/^Tidak bisa memutar "(.+)"\.$/, 'Cannot play "$1".'],
    [/^Mencoba ulang \((\d+)\/(\d+)\)…$/, 'Retrying ($1/$2)…'],
    [/^Selanjutnya: (.+) \((.+)\)$/, 'Next: $1 ($2)'],
    [/^Langsung: (.+)$/, 'Live: $1'],
    [/^Diperbarui (.+)$/, 'Updated $1'],
    [/^Versi ([\d.]+) · by ar_sep$/, 'Version $1 · by ar_sep'],
    [/^(\d+) channel · siap$/, '$1 channels · ready'],
    [/^(\d+) channel · gagal$/, '$1 channels · failed'],
    [/^Gagal memuat playlist: (.+)$/, 'Failed to load playlist: $1'],
    [/^Gagal memulihkan: (.+)$/, 'Restore failed: $1'],
    [/^JSON tidak valid: (.+)$/, 'Invalid JSON: $1'],
    [/^(.+) — tempel URL M3U dari providermu\.$/, '$1 — paste the M3U URL from your provider.'],
    [/^(.+) — tempel URL XMLTV agar jadwal program muncul\.$/, '$1 — paste an XMLTV URL to show program schedules.'],
    [/^(.+) — panah untuk navigasi, OK untuk pilih, RETURN untuk kembali\.$/, '$1 — arrows to navigate, OK to select, RETURN to go back.'],
    [/^di “(.+)”$/, 'in “$1”'],
    [/^Sudah ditonton (\d+)%$/, 'Watched $1%'],
    [/^(\d+) menit lagi$/, '$1 minutes left'],
    [/^(\d+) menit$/, '$1 minutes'],
    [/^berlaku s\/d (.+) \((\d+) hari lagi\)$/, 'valid until $1 ($2 days left)'],
    [/^Pengingat diset untuk (.+)$/, 'Reminder set for $1'],
    [/^5 menit lagi: (.+)$/, 'In 5 minutes: $1'],
    [/^(.+) · nonaktif$/, '$1 · off'],
    [/^(.+) · aktif$/, '$1 · on'],
  ];
  const SKIP = [
    '[data-no-i18n]', 'script', 'style', 'input', 'textarea', 'select',
    '.ch-name', '.ch-sub', '.group-name', '.logo', '.hero h1', '.hero-chno',
    '.p-title', '.zap-name', '.epg-ch-name', '.pl-title', '.mini-title',
    '.side-title h2', '.pi-text h1', '.prog-desc', '.prog-title',
    '.theme-name', '.brand-name', '.splash-box h1',
  ].join(',');
  const ATTRS = ['aria-label', 'title', 'placeholder'];
  let lang = 'id';
  let observer = null;
  let queued = false;
  const textState = new WeakMap();  // text node -> { src, out }
  const attrState = new WeakMap();  // element -> { attr: { src, out } }
  const norm = text => String(text || '').replace(/\s+/g, ' ').trim();
  function translate(text) {
    const source = String(text || '');
    const key = norm(source);
    if (!key) return source;
    let out = EN[key];
    if (!out) {
      for (const [re, rep] of RULES) {
        if (re.test(key)) { out = key.replace(re, rep); break; }
      }
    }
    if (!out || out === key) return source;
    return out;
  }
  function handleText(node) {
    const cur = node.nodeValue;
    if (!cur || !cur.trim()) return;
    let st = textState.get(node);
    if (!st) {
      st = { src: cur, out: null };
      textState.set(node, st);
    } else if (cur !== st.src && cur !== st.out) {
      st.src = cur;
      st.out = null;
    }
    const next = translate(st.src);
    st.out = next;
    if (node.nodeValue !== next) node.nodeValue = next;
  }
  function restoreText(node) {
    const st = textState.get(node);
    if (!st) return;
    if (node.nodeValue !== st.src) node.nodeValue = st.src;
    st.out = st.src;
  }
  function handleAttrs(el) {
    let map = attrState.get(el);
    for (const attr of ATTRS) {
      const cur = el.getAttribute(attr);
      if (!cur) continue;
      if (!map) { map = {}; attrState.set(el, map); }
      let st = map[attr];
      if (!st) { st = { src: cur, out: null }; map[attr] = st; }
      else if (cur !== st.src && cur !== st.out) { st.src = cur; st.out = null; }
      const next = translate(st.src);
      st.out = next;
      if (next !== cur) el.setAttribute(attr, next);
    }
  }
  function restoreAttrs(el) {
    const map = attrState.get(el);
    if (!map) return;
    for (const attr of Object.keys(map)) {
      const st = map[attr];
      if (el.getAttribute(attr) !== st.src) el.setAttribute(attr, st.src);
      st.out = st.src;
    }
  }
  function walk(root, fnText, fnEl) {
    if (!root || !root.nodeType) return;
    if (root.nodeType === 3) {
      const parent = root.parentElement;
      if (parent && !parent.closest(SKIP)) fnText(root);
      return;
    }
    if (root.nodeType !== 1 && root.nodeType !== 9) return;
    if (root.nodeType === 1) {
      if (root.closest(SKIP)) return;
      fnEl(root);
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode(node) {
        if (node.nodeType === 1) return node.closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    let node = walker.nextNode();
    while (node) {
      if (node.nodeType === 1) fnEl(node);
      else fnText(node);
      node = walker.nextNode();
    }
  }
  function applyAll() {
    if (document.body) walk(document.body, handleText, handleAttrs);
  }
  function restoreAll() {
    if (document.body) walk(document.body, restoreText, restoreAttrs);
  }
  function startObserver() {
    if (observer || typeof MutationObserver === 'undefined' || !document.body) return;
    observer = new MutationObserver(records => {
      if (lang !== 'en') return;
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        for (const rec of records) {
          if (rec.type === 'childList') {
            rec.addedNodes.forEach(node => {
              if (node.nodeType === 1) walk(node, handleText, handleAttrs);
              else if (node.nodeType === 3) handleText(node);
            });
          } else if (rec.type === 'characterData') {
            handleText(rec.target);
          } else if (rec.type === 'attributes') {
            handleAttrs(rec.target);
          }
        }
      });
    });
    observer.observe(document.body, {
      childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ATTRS,
    });
  }
  function setLang(value, { persist = false } = {}) {
    lang = value === 'en' ? 'en' : 'id';
    document.documentElement.lang = lang;
    if (persist && window.Store) Store.patchSettings({ lang });
    if (lang === 'en') { startObserver(); applyAll(); }
    else restoreAll();
    document.dispatchEvent(new CustomEvent('i18n:changed', { detail: { lang } }));
    return lang;
  }
  const current = () => lang;
  const t = (id, fallback) => (lang === 'en' ? (EN[id] || fallback || id) : (fallback || id));
  return { setLang, current, t, applyAll, EN, RULES };
})();
window.I18n = I18n;;


/* js/core/keys.js */
const Keys = (() => {
  const CODES = {
    37: 'LEFT', 38: 'UP', 39: 'RIGHT', 40: 'DOWN',
    13: 'ENTER', 10009: 'BACK', 461: 'BACK', 8: 'BACK', 27: 'BACK',
    415: 'PLAY', 19: 'PAUSE', 179: 'PLAY_PAUSE', 10252: 'PLAY_PAUSE', 413: 'STOP',
    417: 'FF', 412: 'REW',
    427: 'CH_UP', 428: 'CH_DOWN',
    447: 'VOL_UP', 448: 'VOL_DOWN', 449: 'MUTE',
    33: 'PG_UP', 34: 'PG_DOWN',
    36: 'HOME', 35: 'END',
    403: 'RED', 404: 'GREEN', 405: 'YELLOW', 406: 'BLUE',
    457: 'INFO', 458: 'GUIDE', 10221: 'CAPTION', 10182: 'EXIT',
  };
  const KEY_NAMES = {
    ColorF0Red: 'RED', ColorF1Green: 'GREEN', ColorF2Yellow: 'YELLOW', ColorF3Blue: 'BLUE',
    Info: 'INFO', Guide: 'GUIDE', Caption: 'CAPTION', Exit: 'EXIT',
  };
  for (let d = 0; d <= 9; d++) CODES[48 + d] = `DIGIT_${d}`;
  const TIZEN_KEYS = [
    'MediaPlay', 'MediaPause', 'MediaPlayPause', 'MediaStop',
    'MediaFastForward', 'MediaRewind', 'MediaTrackPrevious', 'MediaTrackNext',
    'ChannelUp', 'ChannelDown', 'VolumeUp', 'VolumeDown', 'VolumeMute',
    'Info', 'Guide', 'ColorF0Red', 'ColorF1Green', 'ColorF2Yellow', 'ColorF3Blue',
    'Search', 'Tools', 'Menu', 'Exit', 'Caption', 'PictureSize',
    '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
  ];
  const handlers = [];
  let registered = false;
  let suspended = 0;
  let lastActionAt = 0;
  function registerMediaKeys() {
    if (registered) return;
    if (typeof tizen === 'undefined' || !tizen.tvinputdevice) return;
    let ok = 0;
    for (const name of TIZEN_KEYS) {
      try { tizen.tvinputdevice.registerKey(name); ok++; } catch (e) { /* tombol tidak didukung */ }
    }
    registered = ok > 0;
    if (registered) console.log(`[Keys] ${ok} tombol media terdaftar`);
  }
  function toAction(ev) {
    if (ev.key === 'Enter') return 'ENTER';
    if (ev.key === 'Escape') return 'BACK';
    if (ev.key === 'ArrowLeft') return 'LEFT';
    if (ev.key === 'ArrowRight') return 'RIGHT';
    if (ev.key === 'ArrowUp') return 'UP';
    if (ev.key === 'ArrowDown') return 'DOWN';
    if (/^[0-9]$/.test(ev.key || '')) return `DIGIT_${ev.key}`;
    if (KEY_NAMES[ev.key]) return KEY_NAMES[ev.key];
    if (ev.keyCode === 10009) return 'BACK';
    if (ev.keyCode === 10182) return 'EXIT';
    return CODES[ev.keyCode] || null;
  }
  function onKeyDown(ev) {
    if (suspended > 0) return;
    const action = toAction(ev);
    if (!action) return;
    const tag = (ev.target && ev.target.tagName) || '';
    const editing = tag === 'INPUT' || tag === 'TEXTAREA' || (ev.target && ev.target.isContentEditable);
    const softInput = ev.target && ev.target.getAttribute && ev.target.getAttribute('data-tv-input') === 'true';
    const arrow = action === 'UP' || action === 'DOWN' || action === 'LEFT' || action === 'RIGHT';
    if (editing && action !== 'BACK' && action !== 'EXIT' && !(softInput && arrow)) return;
    const payload = {
      action,
      key: ev.key,
      keyCode: ev.keyCode,
      repeat: !!ev.repeat,
      target: ev.target,
      original: ev,
    };
    let handled = false;
    for (const fn of handlers) {
      try {
        if (fn(payload) === true) { handled = true; break; }
      } catch (err) {
        console.error('[Keys] handler error:', err);
      }
    }
    if (handled) {
      ev.preventDefault();
      ev.stopPropagation();
      lastActionAt = Date.now();
    }
  }
  function init() {
    registerMediaKeys();
    window.addEventListener('keydown', onKeyDown, { capture: true });
    window.addEventListener('beforeunload', () => {
      if (registered && typeof tizen !== 'undefined' && tizen.tvinputdevice) {
        try { tizen.tvinputdevice.unregisterKey('MediaPlayPause'); } catch (e) { /* ignore */ }
      }
    });
  }
  function on(fn) { handlers.push(fn); return () => { const i = handlers.indexOf(fn); if (i >= 0) handlers.splice(i, 1); }; }
  function suspend() { suspended++; }
  function resume() { suspended = Math.max(0, suspended - 1); }
  function isRegistered() { return registered; }
  return { init, on, suspend, resume, isRegistered, LAST: () => lastActionAt };
})();
window.Keys = Keys;;


/* js/core/focus.js */
const Focus = (() => {
  let scope = null;
  let current = null;
  let stack = [];
  const memory = new WeakMap();   // scope element -> last focused element
  let onChange = null;
  function visible(el) {
    if (!el || el.disabled) return false;
    if (el.getAttribute('aria-hidden') === 'true') return false;
    if (el.closest('[data-focus-skip="true"]')) return false;
    if (el.offsetParent === null && getComputedStyle(el).position !== 'fixed') return false;
    return true;
  }
  /*
   * Daftar fokus di-cache. Tanpa cache, setiap tekan panah menghitung ulang
   * getComputedStyle + rect untuk SEMUA kartu (ribuan di playlist besar),
   * dan itulah yang membuat navigasi terasa berat di TV.
   * Cache dibuang saat DOM berubah lewat MutationObserver; perubahan class
   * milik Focus sendiri dibuang dengan takeRecords supaya tidak memicu
   * perhitungan ulang tiap kali fokus berpindah.
   */
  let cache = { root: null, list: null };
  let observer = null;
  function watchDom() {
    if (observer || typeof MutationObserver === 'undefined' || !document.body) return;
    observer = new MutationObserver(records => {
      let drop = false;
      for (const r of records) {
        if (r.type !== 'childList' || r.removedNodes.length) { drop = true; break; }
        if (cache.list) {
          r.addedNodes.forEach(node => {
            if (!node || node.nodeType !== 1) return;
            const list = node.matches && node.matches('[data-focusable="true"]')
              ? [node]
              : Array.from(node.querySelectorAll ? node.querySelectorAll('[data-focusable="true"]') : []);
            for (const el of list) {
              if (!cache.list.includes(el) && visible(el)) cache.list.push(el);
            }
          });
        }
        navMap.clear();
      }
      if (drop) { cache.list = null; navMap.clear(); }
    });
    observer.observe(document.body, {
      childList: true, subtree: true,
      attributes: true, attributeFilter: ['class', 'hidden', 'style', 'aria-hidden'],
    });
  }
  function dropSelfMutations() { if (observer) observer.takeRecords(); }
  function items(root = scope) {
    if (!root) return [];
    if (cache.list && cache.root === root) return cache.list;
    const list = Array.from(root.querySelectorAll('[data-focusable="true"]')).filter(visible);
    cache = { root, list };
    return list;
  }
  function setScope(root, { autoFocus = true, prefer = null } = {}) {
    if (!root) return false;
    watchDom();
    if (scope && current && scope.contains(current)) memory.set(scope, current);
    scope = root;
    const keep = prefer || memory.get(root);
    const list = items(root);
    if (!list.length) { current = null; return false; }
    document.querySelectorAll('.is-focused').forEach(el => el.classList.remove('is-focused'));
    current = null;
    return focus(keep && list.includes(keep) ? keep : list[0], { scroll: autoFocus });
  }
  function push(root, opts = {}) {
    stack.push({ scope, current });
    return setScope(root, opts);
  }
  function pop() {
    const saved = stack.pop();
    if (!saved) return false;
    if (scope && current) memory.set(scope, current);
    scope = saved.scope;
    if (saved.current && visible(saved.current)) {
      if (current) current.classList.remove('is-focused');
      current = saved.current;
      current.classList.add('is-focused');
      dropSelfMutations();
      ensureVisible(current);
      return true;
    }
    return setScope(scope);
  }
  function focus(el, { force = false, scroll = true } = {}) {
    if (!el) return false;
    watchDom();
    if (!visible(el)) return false;
    if (current === el && !force) {
      if (scroll) ensureVisible(el);
      return true;
    }
    if (current) current.classList.remove('is-focused');
    current = el;
    el.classList.add('is-focused');
    dropSelfMutations();
    if (scroll) ensureVisible(el);
    if (scope && scope.contains(el)) memory.set(scope, el);
    if (onChange) onChange(el);
    document.dispatchEvent(new CustomEvent('focus:change', { detail: { el } }));
    return true;
  }
  function centerOf(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, r };
  }
  /* ---------------------------------------------------------------- peta grid
   * Untuk daftar besar (ratusan/ribuan channel), navigasi spasial dengan
   * getBoundingClientRect untuk semua kartu terlalu mahal di TV. Peta baris
   * dihitung sekali per render, lalu panah cukup lompat per indeks.
   * Posisi baris tidak berubah saat di-scroll, jadi peta tetap valid.
   */
  let navMap = new Map();   // host element -> { cols, index:Map, rowStart:[] }
  function buildNav(host, list) {
    const nodes = list.filter(el => host.contains(el));
    if (nodes.length < 8) return null;
    const rects = nodes.map(el => el.getBoundingClientRect());
    let tol = 0;
    for (const r of rects) { if (r.height) { tol = Math.max(10, r.height * 0.45); break; } }
    if (!tol) tol = 12;
    const rowStart = [];
    let lastTop = null;
    rects.forEach((r, i) => {
      const top = Math.round(r.top);
      if (lastTop === null || Math.abs(top - lastTop) > tol) { rowStart.push(i); lastTop = top; }
    });
    const cols = rowStart.length > 1 ? rowStart[1] : nodes.length;
    const index = new Map();
    nodes.forEach((el, i) => index.set(el, i));
    return { cols, index, rowStart, nodes };
  }
  function navFor(host, list) {
    const cached = navMap.get(host);
    if (cached && cached.size === list.length) return cached.nav;
    const nav = buildNav(host, list);
    navMap.set(host, { size: list.length, nav });
    return nav;
  }
  function moveByGrid(direction, host, list) {
    const nav = navFor(host, list);
    if (!nav) return null;
    const i = nav.index.get(current);
    if (i == null) return null;
    const { cols, rowStart } = nav;
    const rowOf = idx => {
      let lo = 0, hi = rowStart.length - 1, found = 0;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (rowStart[mid] <= idx) { found = mid; lo = mid + 1; } else hi = mid - 1;
      }
      return found;
    };
    const total = nav.nodes.length;
    const row = rowOf(i);
    const col = i - rowStart[row];
    const rowSize = k => (k + 1 < rowStart.length ? rowStart[k + 1] : total) - rowStart[k];
    let target = -1;
    if (direction === 'LEFT') {
      if (col > 0) target = i - 1;
      else return null;                        // tepi kiri: pakai jalur geometri
    } else if (direction === 'RIGHT') {
      if (col < rowSize(row) - 1) target = i + 1;
      else return null;
    } else if (direction === 'UP') {
      if (row > 0) {
        const up = row - 1;
        target = rowStart[up] + Math.min(col, rowSize(up) - 1);
      } else {
        return null;                           // baris pertama: pakai jalur geometri
      }
    } else if (direction === 'DOWN') {
      if (row + 1 < rowStart.length) {
        const down = row + 1;
        target = rowStart[down] + Math.min(col, rowSize(down) - 1);
      } else {
        return null;
      }
    }
    if (target < 0 || target >= nav.nodes.length) return null;
    const el = nav.nodes[target];
    if (!el) return null;
    return focus(el) ? true : null;
  }
  function move(direction) {
    const list = items();
    if (!list.length) return false;
    if (!current || !visible(current) || !list.includes(current)) {
      return focus(list[0]);
    }
    const host = current.closest('[data-grid-host]');
    if (host) {
      const res = moveByGrid(direction, host, list);
      if (res !== null) return res;
    }
    const cr = current.getBoundingClientRect();
    const c = { x: cr.left + cr.width / 2, y: cr.top + cr.height / 2 };
    let best = null;
    let bestScore = Infinity;
    for (const el of list) {
      if (el === current) continue;
      const er = el.getBoundingClientRect();
      const n = { x: er.left + er.width / 2, y: er.top + er.height / 2 };
      const dx = n.x - c.x;
      const dy = n.y - c.y;
      const primary = direction === 'LEFT' ? -dx
        : direction === 'RIGHT' ? dx
        : direction === 'UP' ? -dy
        : dy;
      if (primary < 2) continue;
      if (direction === 'LEFT' || direction === 'RIGHT') {
        const overlapY = Math.min(cr.bottom, er.bottom) - Math.max(cr.top, er.top);
        const minRowTol = Math.min(cr.height, er.height) * 0.45;
        if (overlapY <= 0 && Math.abs(dy) > Math.max(cr.height, er.height) * 0.55) continue;
        if (overlapY < minRowTol && Math.abs(dy) > cr.height * 0.75) continue;
        if (direction === 'LEFT' && er.right > cr.left + 20) continue;
        if (direction === 'RIGHT' && er.left < cr.right - 20) continue;
      }
      const cross = (direction === 'LEFT' || direction === 'RIGHT') ? Math.abs(dy) : Math.abs(dx);
      const skew = cross / (primary + 1);
      let score = primary + cross * 2.4;
      if (skew > 1.6) score += 900;
      if (skew > 4) score += 5000;
      if (score < bestScore) { bestScore = score; best = el; }
    }
    if (!best) return false;
    return focus(best);
  }
  function ensureVisible(el) {
    let p = el.parentElement;
    while (p && p !== document.body) {
      const st = getComputedStyle(p);
      const canY = /(auto|scroll)/.test(st.overflowY) && p.scrollHeight > p.clientHeight + 2;
      const canX = /(auto|scroll)/.test(st.overflowX) && p.scrollWidth > p.clientWidth + 2;
      if (canY || canX) {
        const er = el.getBoundingClientRect();
        const pr = p.getBoundingClientRect();
        const padY = Math.max(parseFloat(st.scrollPaddingTop) || 0, 56);
        if (canY) {
          const absTop = (er.top - pr.top) + p.scrollTop;
          const absBot = (er.bottom - pr.top) + p.scrollTop;
          if ((el.closest && el.closest('.hero')) || absTop < 260) {
            p.scrollTop = 0;
          } else if (p.scrollHeight - absBot < 220) {
            p.scrollTop = p.scrollHeight;
          } else if (er.top < pr.top + padY) {
            p.scrollTop -= (pr.top + padY - er.top);
          } else if (er.bottom > pr.bottom - padY) {
            p.scrollTop += (er.bottom - pr.bottom + padY);
          }
        }
        if (canX) {
          if (er.left < pr.left + 12) p.scrollLeft -= (pr.left + 12 - er.left);
          else if (er.right > pr.right - 12) p.scrollLeft += (er.right - pr.right + 12);
        }
      }
      p = p.parentElement;
    }
  }
  function activate() {
    if (!current) return false;
    const el = current;
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
    return true;
  }
  function focusFirst(root) {
    const list = items(root);
    return list.length ? focus(list[0]) : false;
  }
  function invalidate() { cache.list = null; navMap.clear(); }
  function getCurrent() { return current; }
  function getScope() { return scope; }
  function clear() {
    if (current) current.classList.remove('is-focused');
    current = null;
    scope = null;
    stack = [];
  }
  function detach() {
    if (current) current.classList.remove('is-focused');
    current = null;
  }
  function setOnChange(fn) { onChange = fn; }
  function refresh() {
    invalidate();
    const list = items();
    if (!list.length) { detach(); return; }
    if (!current || !list.includes(current)) focus(list[0]);
  }
  return {
    setScope, push, pop, focus, move, activate, refresh, clear, detach,
    focusFirst, getCurrent, getScope, ensureVisible, setOnChange, invalidate,
  };
})();
window.Focus = Focus;;


/* js/core/ui.js */
const UI = (() => {
  let layer = null;
  let active = null;       // { resolve, root, onClose, prevSuspended }
  const queue = [];
  function init() {
    layer = document.createElement('div');
    layer.className = 'modal-layer hidden';
    layer.id = 'modal-layer';
    layer.innerHTML = '<div class="modal-backdrop"></div><div class="modal-host" id="modal-host"></div>';
    document.body.appendChild(layer);
    const toastHost = document.createElement('div');
    toastHost.className = 'toast-host';
    toastHost.id = 'toast-host';
    document.body.appendChild(toastHost);
    Keys.on(payload => {
      if (!active) return false;
      const action = payload.action;
      if (action === 'BACK') { close(null); return true; }
      const modal = active.root;
      const focused = Focus.getCurrent();
      const field = modal.querySelector('input, textarea, select');
      const buttons = Array.from(modal.querySelectorAll('[data-action-index], [data-choice]'));
      if (field && action === 'DOWN' && focused === field) {
        const target = buttons.find(b => b.classList.contains('btn-primary')) || buttons[0];
        if (target) { Focus.focus(target, { scroll: false }); return true; }
      }
      if (field && action === 'UP' && focused !== field && buttons.includes(focused)) {
        Focus.focus(field, { scroll: false });
        setTimeout(() => { try { field.focus(); } catch (e) { /* ignore */ } }, 60);
        return true;
      }
      if (field && action === 'DOWN' && buttons.includes(focused)) {
        Focus.focus(field, { scroll: false });
        setTimeout(() => { try { field.focus(); } catch (e) { /* ignore */ } }, 60);
        return true;
      }
      if (field && action === 'UP' && focused === field) {
        const target = buttons.find(b => b.classList.contains('btn-primary')) || buttons[0];
        if (target) { Focus.focus(target, { scroll: false }); return true; }
      }
      return false;
    });
  }
  function toast(message, { type = 'info', ms = 2600 } = {}) {
    const host = document.getElementById('toast-host');
    if (!host) return;
    const node = document.createElement('div');
    node.className = `toast toast-${type}`;
    node.innerHTML = `<span class="toast-dot"></span><span>${U.escapeHtml(message)}</span>`;
    host.appendChild(node);
    requestAnimationFrame(() => node.classList.add('show'));
    setTimeout(() => {
      node.classList.remove('show');
      setTimeout(() => node.remove(), 260);
    }, ms);
  }
  function open({ title = '', subtitle = '', html = '', actions = [], width = '560px', onMount = null, input = null, dismissible = true }) {
    return new Promise(resolve => {
      const run = () => {
        layer.classList.remove('hidden');
        const host = document.getElementById('modal-host');
        const actionHtml = actions.map((a, i) => `
          <button class="btn ${a.primary ? 'btn-primary' : ''} ${a.danger ? 'btn-danger' : ''}"
            data-focusable="true" data-action-index="${i}">${U.escapeHtml(a.label)}</button>`).join('');
        host.innerHTML = `
          <div class="modal" role="dialog" aria-modal="true" style="width:min(${width},92vw)">
            ${title ? `<div class="modal-head"><h2>${U.escapeHtml(title)}</h2>${subtitle ? `<p>${U.escapeHtml(subtitle)}</p>` : ''}</div>` : ''}
            <div class="modal-body">${html}</div>
            ${actions.length ? `<div class="modal-actions">${actionHtml}</div>` : ''}
          </div>`;
        const modal = host.firstElementChild;
        const prevScope = Focus.getScope();
        Focus.push(modal, { autoFocus: false });
        const buttons = Array.from(modal.querySelectorAll('[data-action-index]'));
        let finished = false;
        const finish = value => {
          if (finished || !active || active.root !== modal) return;
          finished = true;
          active = null;
          layer.classList.add('hidden');
          host.innerHTML = '';
          Focus.pop();
          if (prevScope && document.contains(prevScope)) Focus.setScope(prevScope, { autoFocus: false });
          resolve(value);
          document.dispatchEvent(new CustomEvent('ui:closed'));
          const next = queue.shift();
          if (next) setTimeout(() => {
            if (active) queue.unshift(next);
            else next();
          }, 40);
        };
        const field = modal.querySelector('input, textarea, select');
        if (field) {
          field.setAttribute('data-focusable', 'true');
          field.setAttribute('data-tv-input', 'true');
          const primaryBtn = buttons.find(b => b.classList.contains('btn-primary')) || buttons[0];
          if (primaryBtn) Focus.focus(primaryBtn, { scroll: false });
          const doFinish = () => {
            try { field.blur(); } catch (e) { /* ignore */ }
            const primary = actions.findIndex(a => a.primary);
            const value = readValue(modal, input);
            finish({ action: primary >= 0 ? actions[primary].value : (actions[0] && actions[0].value), value });
          };
          field.addEventListener('keydown', ev => {
            if (ev.key === 'Enter' || ev.keyCode === 13) {
              ev.preventDefault();
              ev.stopPropagation();
              doFinish();
            }
          });
          field.addEventListener('keypress', ev => {
            if (ev.key === 'Enter' || ev.keyCode === 13) {
              ev.preventDefault();
              ev.stopPropagation();
              doFinish();
            }
          });
          field.addEventListener('keyup', ev => {
            if (ev.key === 'Enter' || ev.keyCode === 13) {
              ev.preventDefault();
              ev.stopPropagation();
              doFinish();
            }
          });
        } else {
          const first = buttons.find(b => b.classList.contains('btn-primary')) || buttons[0];
          if (first) Focus.focus(first, { scroll: false });
        }
        buttons.forEach((btn, i) => {
          const runAction = () => {
            const action = actions[i];
            const value = readValue(modal, input);
            finish({ action: action.value, value });
          };
          btn.addEventListener('click', () => {
            try { field.blur(); } catch (e) { /* ignore */ }
            runAction();
          });
          btn.addEventListener('keydown', ev => {
            if (ev.key === 'Enter' || ev.keyCode === 13) {
              ev.preventDefault();
              ev.stopPropagation();
              try { field.blur(); } catch (e) { /* ignore */ }
              runAction();
            }
          });
        });
        modal.addEventListener('keydown', ev => {
          if ((ev.key === 'Enter' || ev.keyCode === 13) && active) {
            const primary = actions.findIndex(a => a.primary);
            const action = primary >= 0 ? actions[primary] : actions[0];
            if (action) {
              ev.preventDefault();
              ev.stopPropagation();
              const value = readValue(modal, input);
              finish({ action: action.value, value });
            }
          }
        });
        modal.addEventListener('keyup', ev => {
          if ((ev.key === 'Enter' || ev.keyCode === 13) && active) {
            const primary = actions.findIndex(a => a.primary);
            const action = primary >= 0 ? actions[primary] : actions[0];
            if (action) {
              const value = readValue(modal, input);
              finish({ action: action.value, value });
            }
          }
        });
        modal.querySelectorAll('[data-choice]').forEach(btn => {
          btn.addEventListener('click', () => finish({ action: 'choice', value: +btn.dataset.choice }));
        });
        const backdrop = layer.querySelector('.modal-backdrop');
        if (backdrop) backdrop.onclick = () => { if (dismissible) close(null); };
        active = { resolve: finish, root: modal, input };
        if (onMount) onMount(modal);
      };
      if (active) queue.push(run);
      else run();
    });
  }
  function readValue(modal, input) {
    if (!modal) return null;
    const field = modal.querySelector('input, textarea, select');
    if (!field) return null;
    if (input && input.transform) return input.transform(field.value);
    return field.value;
  }
  function close(value) {
    if (!active) return;
    active.resolve(value);
  }
  function confirm({ title = 'Konfirmasi', message = '', okText = 'Ya', cancelText = 'Batal', danger = false, extra = null }) {
    return open({
      title,
      html: `<p class="modal-text">${U.escapeHtml(message)}</p>${extra ? `<div class="modal-extra">${extra}</div>` : ''}`,
      actions: [
        { label: cancelText, value: false },
        { label: okText, value: true, primary: !danger, danger },
      ],
      width: '520px',
    }).then(res => !!(res && res.action));
  }
  function prompt({ title = 'Input', subtitle = '', label = '', value = '', placeholder = '', type = 'text', okText = 'Simpan', password = false, hint = '' }) {
    return open({
      title,
      subtitle,
      html: `
        ${label ? `<label class="field-label">${U.escapeHtml(label)}</label>` : ''}
        <input class="field-input" type="${password ? 'password' : type}" value="${U.escapeHtml(value)}"
          placeholder="${U.escapeHtml(placeholder)}" ${type === 'number' || password ? 'inputmode="numeric"' : ''} />
        ${hint ? `<p class="field-hint">${U.escapeHtml(hint)}</p>` : ''}`,
      actions: [
        { label: 'Batal', value: null },
        { label: okText, value: 'ok', primary: true },
      ],
      width: '560px',
    }).then(res => (res && res.action === 'ok' ? String(res.value == null ? '' : res.value) : null));
  }
  function choice({ title = 'Pilih', subtitle = '', items = [], width = '520px' }) {
    const html = `<div class="choice-list">${items.map((it, i) => `
      <button class="choice-item" data-focusable="true" data-choice="${i}">
        <span class="choice-label">${U.escapeHtml(it.label)}</span>
        ${it.note ? `<span class="choice-note">${U.escapeHtml(it.note)}</span>` : ''}
      </button>`).join('')}</div>`;
    return open({ title, subtitle, html, width, actions: [{ label: 'Tutup', value: null }] })
      .then(res => (res && res.action === 'choice' && items[res.value] ? items[res.value].value : null));
  }
  function busy(text = 'Memproses…') {
    const node = document.createElement('div');
    node.className = 'busy-layer';
    node.innerHTML = `<div class="busy-box"><div class="spinner"></div><div>${U.escapeHtml(text)}</div></div>`;
    document.body.appendChild(node);
    return () => node.remove();
  }
  function isOpen() { return !!active; }
  return { init, toast, open, confirm, prompt, close, choice, busy, isOpen };
})();
window.UI = UI;;


/* js/data/net.js */
const Net = (() => {
  let active = new Set();
  function request(url, { timeout = 45000, responseType = 'text', onProgress = null, headers = null } = {}) {
    return new Promise((resolve, reject) => {
      if (!U.isHttp(url)) { reject(new Error('URL tidak valid (harus http/https)')); return; }
      const xhr = new XMLHttpRequest();
      xhr.open('GET', url, true);
      xhr.timeout = timeout;
      xhr.responseType = responseType;
      if (headers) {
        Object.keys(headers).forEach(k => {
          try { xhr.setRequestHeader(k, headers[k]); } catch (e) { /* header ditolak */ }
        });
      }
      active.add(xhr);
      if (typeof onProgress === 'function') {
        xhr.onprogress = ev => {
          onProgress({ loaded: ev.loaded, total: ev.lengthComputable ? ev.total : 0 });
        };
      }
      xhr.onload = () => {
        active.delete(xhr);
        if (xhr.status >= 200 && xhr.status < 300 || (xhr.status === 0 && xhr.response)) {
          resolve({ data: xhr.response, status: xhr.status, url: xhr.responseURL || url });
        } else {
          reject(new Error(httpMessage(xhr.status)));
        }
      };
      xhr.onerror = () => { active.delete(xhr); reject(new Error('Gagal terhubung ke server')); };
      xhr.ontimeout = () => { active.delete(xhr); reject(new Error('Waktu habis — server tidak merespons')); };
      xhr.onabort = () => { active.delete(xhr); reject(new Error('Dibatalkan')); };
      try { xhr.send(); } catch (e) {
        active.delete(xhr);
        reject(new Error('Permintaan gagal dikirim'));
      }
    });
  }
  function httpMessage(status) {
    if (status === 401) return 'HTTP 401 — butuh login/kredensial';
    if (status === 403) return 'HTTP 403 — akses ditolak server';
    if (status === 404) return 'HTTP 404 — alamat tidak ditemukan';
    if (status === 429) return 'HTTP 429 — terlalu banyak permintaan';
    if (status >= 500) return `HTTP ${status} — server bermasalah`;
    return `HTTP ${status}`;
  }
  const text = (url, opts) => request(url, { ...opts, responseType: 'text' })
    .then(r => ({ ...r, text: typeof r.data === 'string' ? r.data : '' }));
  /** GET lalu parse JSON; pesan error jelas bila server membalas HTML/teks. */
  const json = (url, opts) => request(url, { ...opts, responseType: 'text' }).then(r => {
    const raw = typeof r.data === 'string' ? r.data.replace(/^\uFEFF/, '').trim() : '';
    if (!raw) return null;
    try { return JSON.parse(raw); }
    catch (e) { throw new Error('Respons server bukan JSON — periksa alamat server dan port'); }
  });
  async function probe(url, timeout = 15000) {
    const started = Date.now();
    const res = await text(url, { timeout });
    return { ok: true, ms: Date.now() - started, bytes: res.text.length, status: res.status };
  }
  function abortAll() {
    active.forEach(xhr => { try { xhr.abort(); } catch (e) { /* ignore */ } });
    active.clear();
  }
  return { request, text, json, probe, abortAll };
})();
window.Net = Net;;


/* js/data/m3u.js */
const M3U = (() => {
  const ATTR_RE = /([A-Za-z][\w-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  function parseAttrs(text) {
    const attrs = {};
    ATTR_RE.lastIndex = 0;
    let m;
    while ((m = ATTR_RE.exec(text)) !== null) {
      attrs[m[1].toLowerCase()] = (m[2] != null ? m[2] : m[3]) || '';
    }
    return attrs;
  }
  function titleAfterComma(line) {
    let quote = null;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (quote) { if (ch === quote) quote = null; }
      else if (ch === '"' || ch === "'") quote = ch;
      else if (ch === ',') return line.slice(i + 1).trim();
    }
    return '';
  }
  function decodeHeaderPart(value) {
    const normalized = String(value || '').replace(/\+/g, ' ');
    try { return decodeURIComponent(normalized); }
    catch (e) { return normalized; } // Percent-encoding rusak tidak boleh menggagalkan seluruh playlist.
  }
  function splitPipeHeaders(url) {
    const idx = url.indexOf('|');
    if (idx < 0) return { url, headers: null };
    const base = url.slice(0, idx);
    const tail = url.slice(idx + 1);
    const headers = {};
    tail.split('&').forEach(pair => {
      if (!pair) return;
      const eq = pair.indexOf('=');
      if (eq < 0) return;
      const key = decodeHeaderPart(pair.slice(0, eq)).trim();
      const value = decodeHeaderPart(pair.slice(eq + 1)).trim();
      if (/user-agent/i.test(key)) headers['User-Agent'] = value;
      else if (/referer|referrer/i.test(key)) headers.Referer = value;
      else headers[key] = value;
    });
    return { url: base, headers };
  }
  function isPlaylist(text) {
    return /^#EXTM3U/m.test(text.slice(0, 2048)) || /^#EXTINF/m.test(text.slice(0, 4096));
  }
  function parse(text, { playlistId = 'pl' } = {}) {
    const channels = [];
    const groups = new Set();
    const seenUrls = new Map();
    const seenNames = new Map();
    let pending = null;       // extinf
    let pendingGroup = null;   // EXTGRP
    let headers = null;        // EXTVLCOPT/EXTHTTP menempel ke channel berikutnya
    let index = 0;
    let epgUrls = [];
    const lines = String(text).replace(/^\uFEFF/, '').split(/\r\n|\r|\n/);
    for (let li = 0; li < lines.length; li++) {
      const raw = lines[li];
      const line = raw.trim();
      if (!line) continue;
      if (/^#EXTM3U\b/i.test(line) && !epgUrls.length) {
        const attrs = parseAttrs(line);
        const value = attrs['x-tvg-url'] || attrs['url-tvg'] || attrs['tvg-url'] || '';
        epgUrls = String(value).split(',').map(s => s.trim()).filter(s => U.isHttp(s));
        continue;
      }
      if (line.startsWith('#EXTINF:')) {
        const attrs = parseAttrs(line);
        pending = {
          title: titleAfterComma(line) || attrs['tvg-name'] || '',
          tvgId: attrs['tvg-id'] || '',
          tvgName: attrs['tvg-name'] || '',
          logo: attrs['tvg-logo'] || '',
          group: attrs['group-title'] || '',
          chno: attrs['tvg-chno'] || attrs['channel-number'] || '',
          duration: parseFloat((line.match(/^#EXTINF:\s*(-?[\d.]+)/) || [])[1] || '-1') || -1,
          attrs,
        };
        continue;
      }
      if (/^#EXTGRP:/i.test(line)) {
        pendingGroup = line.slice(line.indexOf(':') + 1).trim();
        continue;
      }
      if (/^#EXTVLCOPT:/i.test(line)) {
        const opt = line.slice(line.indexOf(':') + 1);
        const eq = opt.indexOf('=');
        if (eq > 0) {
          const key = opt.slice(0, eq).trim().toLowerCase();
          const value = opt.slice(eq + 1).trim();
          if (/user-agent/.test(key)) { headers = headers || {}; headers['User-Agent'] = value; }
          else if (/referrer|referer/.test(key)) { headers = headers || {}; headers.Referer = value; }
        }
        continue;
      }
      if (/^#EXTHTTP:/i.test(line)) {
        try {
          const json = JSON.parse(line.slice(line.indexOf(':') + 1));
          headers = headers || {};
          Object.keys(json).forEach(k => {
            if (/user-agent/i.test(k)) headers['User-Agent'] = json[k];
            else if (/referer/i.test(k)) headers.Referer = json[k];
          });
        } catch (e) { /* JSON rusak, abaikan */ }
        continue;
      }
      if (line[0] === '#') continue;   // direktif lain
      if (!/^(https?|rtmp|rtsp|mms|udp):\/\//i.test(line) && !/^\//.test(line)) continue;
      if (!pending) continue;   // URL tanpa EXTINF bukan channel
      const piped = splitPipeHeaders(line);
      const mergedHeaders = Object.assign({}, headers, piped.headers || {});
      const group = pending.group || pendingGroup || 'Lainnya';
      const title = (pending.title || pending.tvgName || 'Tanpa Nama').replace(/\s+/g, ' ').trim();
      const dupOf = seenUrls.get(piped.url);
      const nameKey = `${U.normalizeName(title)}|${U.normalizeName(group)}`;
      const nameDup = seenNames.get(nameKey);
      const channel = {
        idx: index++,
        id: `${playlistId}:${index}`,
        title,
        name: title,
        tvgId: pending.tvgId,
        tvgName: pending.tvgName,
        logo: pending.logo,
        group,
        chno: pending.chno ? parseInt(pending.chno, 10) || 0 : 0,
        url: piped.url,
        duration: pending.duration,
        headers: Object.keys(mergedHeaders).length ? mergedHeaders : null,
        isVod: pending.duration > 0,
        dup: dupOf != null,
        dupName: nameDup != null && dupOf == null,
      };
      if (dupOf == null) seenUrls.set(piped.url, channel.id);
      if (nameDup == null) seenNames.set(nameKey, channel.id);
      channels.push(channel);
      groups.add(group);
      pending = null;
      pendingGroup = null;
      headers = null;
    }
    const groupList = [...groups].sort((a, b) => a.localeCompare(b, 'id'));
    const counts = {};
    channels.forEach(c => { counts[c.group] = (counts[c.group] || 0) + 1; });
    return {
      channels,
      groups: groupList,
      counts,
      epgUrl: epgUrls[0] || '',
      epgUrls,
      stats: {
        total: channels.length,
        groups: groupList.length,
        duplicates: channels.filter(c => c.dup).length,
        nameDuplicates: channels.filter(c => c.dupName).length,
        vod: channels.filter(c => c.isVod).length,
      },
    };
  }
  return { parse, isPlaylist, parseAttrs };
})();
window.M3U = M3U;;


/* js/data/xmltv.js */
const XMLTV = (() => {
  const DEFAULT_OFFSET_MIN = 7 * 60;
  const HOUR_MS = 3600000;
  const RE_TIME = /^(\d{4})(\d{2})(\d{2})(\d{2})?(\d{2})?(\d{2})?\s*(?:([+-])(\d{2}):?(\d{2}))?/;
  const RE_ID = /\bid\s*=\s*(?:"([^"]*)"|'([^']*)')/i;
  const RE_START = /\bstart\s*=\s*(?:"([^"]*)"|'([^']*)')/i;
  const RE_STOP = /\bstop\s*=\s*(?:"([^"]*)"|'([^']*)')/i;
  const RE_CHANNEL = /\bchannel\s*=\s*(?:"([^"]*)"|'([^']*)')/i;
  const RE_DISPLAY_NAME = /<display-name(?:\s[^>]*)?>([\s\S]*?)<\/display-name>/gi;
  const RE_ICON = /<icon[^>]*\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i;
  const RE_TITLE = /<title(?:\s[^>]*)?>([\s\S]*?)<\/title>/i;
  const RE_DESC = /<desc(?:\s[^>]*)?>([\s\S]*?)<\/desc>/i;
  const RE_CATEGORY = /<category(?:\s[^>]*)?>([\s\S]*?)<\/category>/gi;
  const RE_EPISODE = /<episode-num[^>]*system\s*=\s*(?:"(?:xmltv_ns|onscreen)"|'(?:xmltv_ns|onscreen)')[^>]*>([\s\S]*?)<\/episode-num>/i;
  function parseTimeMs(value) {
    if (!value) return NaN;
    const m = RE_TIME.exec(String(value).trim());
    if (!m) return NaN;
    const y = +m[1], mo = +m[2] - 1, d = +m[3];
    const h = +(m[4] || 0), mi = +(m[5] || 0), s = +(m[6] || 0);
    let offset = DEFAULT_OFFSET_MIN;
    if (m[7]) {
      offset = (+m[8] * 60 + +m[9]) * (m[7] === '-' ? -1 : 1);
    }
    return Date.UTC(y, mo, d, h, mi, s) - offset * 60000;
  }
  function parseTime(value) {
    const ms = parseTimeMs(value);
    if (Number.isNaN(ms)) return null;
    const date = new Date(ms);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  function pickAttr(tag, re) {
    const m = re.exec(tag);
    if (!m) return '';
    return U.decodeEntities(m[1] != null ? m[1] : m[2] || '');
  }
  function parse(text, opts = {}) {
    const maxPrograms = opts.maxPrograms > 0 ? opts.maxPrograms : 40000;
    const keepAll = opts.keepAll === true;
    const pastHours = opts.pastHours != null ? opts.pastHours : 6;
    const futureHours = opts.futureHours != null ? opts.futureHours : 24;
    const nowMs = opts.nowMs != null ? opts.nowMs : Date.now();
    const minEndMs = nowMs - pastHours * HOUR_MS;
    const maxStartMs = nowMs + futureHours * HOUR_MS;
    const source = String(text || '');
    const channels = [];
    const programmes = [];
    const seenChannel = new Set();
    let droppedExpired = 0;
    let pos = 0;
    while (channels.length < 50000) {
      const start = source.indexOf('<channel', pos);
      if (start < 0) break;
      const tagEnd = source.indexOf('>', start);
      const close = source.indexOf('</channel>', tagEnd);
      if (tagEnd < 0 || close < 0) break;
      const openTag = source.slice(start, tagEnd + 1);
      const inner = source.slice(tagEnd + 1, close);
      const id = pickAttr(openTag, RE_ID);
      if (id && !seenChannel.has(id)) {
        seenChannel.add(id);
        const names = [];
        RE_DISPLAY_NAME.lastIndex = 0;
        let m;
        while ((m = RE_DISPLAY_NAME.exec(inner)) !== null) {
          const name = U.stripTags(m[1]);
          if (name) names.push(name);
        }
        channels.push({ id, names, icon: pickAttr(inner, RE_ICON) });
      }
      pos = close + 10;
    }
    pos = 0;
    while (programmes.length < maxPrograms) {
      const start = source.indexOf('<programme', pos);
      if (start < 0) break;
      const tagEnd = source.indexOf('>', start);
      const close = source.indexOf('</programme>', tagEnd);
      if (tagEnd < 0 || close < 0) break;
      const openTag = source.slice(start, tagEnd + 1);
      const startMs = parseTimeMs(pickAttr(openTag, RE_START));
      if (!Number.isNaN(startMs)) {
        const stopMsRaw = parseTimeMs(pickAttr(openTag, RE_STOP));
        const stopMs = Number.isNaN(stopMsRaw) ? startMs + HOUR_MS : stopMsRaw;
        if (!keepAll && (stopMs < minEndMs || startMs > maxStartMs)) {
          droppedExpired++;
          pos = close + 12;
          continue;
        }
        const channelId = pickAttr(openTag, RE_CHANNEL);
        if (channelId) {
          const inner = source.slice(tagEnd + 1, close);
          const titleMatch = RE_TITLE.exec(inner);
          const title = titleMatch ? U.stripTags(titleMatch[1]) : '';
          if (title) {
            const descMatch = RE_DESC.exec(inner);
            const desc = descMatch ? U.stripTags(descMatch[1]).slice(0, 240) : '';
            const categories = [];
            RE_CATEGORY.lastIndex = 0;
            let cm;
            while ((cm = RE_CATEGORY.exec(inner)) !== null) {
              const cat = U.stripTags(cm[1]);
              if (cat && categories.length < 3) categories.push(cat);
            }
            const epMatch = RE_EPISODE.exec(inner);
            programmes.push({
              c: channelId,
              s: startMs,
              e: stopMs,
              t: title,
              d: desc,
              g: categories,
              ep: epMatch ? U.stripTags(epMatch[1]) : '',
              i: pickAttr(inner, RE_ICON),
            });
          }
        }
      }
      pos = close + 12;
    }
    programmes.sort((a, b) => a.s - b.s);
    return {
      channels,
      programmes,
      stats: {
        channels: channels.length,
        programmes: programmes.length,
        droppedExpired,
        truncated: programmes.length >= maxPrograms,
      },
    };
  }
  async function parseAsync(text, opts = {}) {
    const source = String(text || '');
    const batchSize = Math.max(50, Math.min(500, Number(opts.batchSize) || 300));
    const maxPrograms = opts.maxPrograms > 0 ? opts.maxPrograms : 40000;
    const firstProgramme = source.indexOf('<programme');
    const channelPart = firstProgramme < 0 ? source : source.slice(0, firstProgramme);
    const channelResult = parse(channelPart, Object.assign({}, opts, { maxPrograms: 1 }));
    const programmes = [];
    let droppedExpired = 0;
    let cursor = firstProgramme < 0 ? source.length : firstProgramme;
    let truncated = false;
    while (cursor < source.length && programmes.length < maxPrograms) {
      const chunkStart = source.indexOf('<programme', cursor);
      if (chunkStart < 0) break;
      let chunkEnd = chunkStart;
      let count = 0;
      while (count < batchSize) {
        const start = source.indexOf('<programme', chunkEnd);
        if (start < 0) { chunkEnd = source.length; break; }
        const close = source.indexOf('</programme>', start);
        if (close < 0) { chunkEnd = source.length; break; }
        chunkEnd = close + 12;
        count++;
      }
      if (chunkEnd <= chunkStart) break;
      const part = parse(source.slice(chunkStart, chunkEnd), Object.assign({}, opts, {
        maxPrograms: maxPrograms - programmes.length,
      }));
      for (let i = 0; i < part.programmes.length; i++) programmes.push(part.programmes[i]);
      droppedExpired += part.stats.droppedExpired;
      cursor = chunkEnd;
      if (programmes.length >= maxPrograms) truncated = true;
      if (cursor < source.length) await new Promise(resolve => setTimeout(resolve, 0));
      if (count === 0) break;
    }
    programmes.sort((a, b) => a.s - b.s);
    return {
      channels: channelResult.channels,
      programmes,
      stats: { channels: channelResult.channels.length, programmes: programmes.length, droppedExpired,
        truncated: truncated || programmes.length >= maxPrograms },
    };
  }
  function buildIndex(programmes) {
    const index = new Map();
    for (let i = 0; i < programmes.length; i++) {
      const p = programmes[i];
      let arr = index.get(p.c);
      if (!arr) { arr = []; index.set(p.c, arr); }
      arr.push(p);
    }
    return index;
  }
  /** Program yang sedang tayang pada waktu tertentu (binary search). */
  function programAt(sorted, time) {
    if (!sorted || !sorted.length) return null;
    let lo = 0, hi = sorted.length - 1, found = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (sorted[mid].s <= time) { found = mid; lo = mid + 1; }
      else hi = mid - 1;
    }
    if (found < 0) return null;
    for (let i = found; i >= Math.max(0, found - 2); i--) {
      if (sorted[i].s <= time && time < sorted[i].e) return sorted[i];
    }
    return null;
  }
  function nextAfter(sorted, time) {
    if (!sorted || !sorted.length) return null;
    let lo = 0, hi = sorted.length - 1, found = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (sorted[mid].s > time) { found = mid; hi = mid - 1; }
      else lo = mid + 1;
    }
    return found >= 0 ? sorted[found] : null;
  }
  return { parse, parseAsync, parseTime, buildIndex, programAt, nextAfter };
})();
window.XMLTV = XMLTV;;


/* js/data/xtream.js */
const Xtream = (() => {
  const seriesCache = new Map();    // "<playlistId>:<seriesId>" -> seasons[]
  const enc = encodeURIComponent;
  function parseQuery(query) {
    const out = {};
    String(query || '').split('&').forEach(pair => {
      if (!pair) return;
      const eq = pair.indexOf('=');
      const k = eq < 0 ? pair : pair.slice(0, eq);
      let v = eq < 0 ? '' : pair.slice(eq + 1);
      try { v = decodeURIComponent(v.replace(/\+/g, ' ')); } catch (e) { /* biarkan apa adanya */ }
      out[k.toLowerCase()] = v;
    });
    return out;
  }
  /** "host:port", "http://host/get.php?..." → "http://host:port" (tanpa slash akhir). */
  function normalizeServer(input) {
    let raw = String(input || '').trim();
    if (!raw) throw new Error('Alamat server wajib diisi');
    if (!/^https?:\/\//i.test(raw)) raw = `http://${raw}`;
    raw = raw.replace(/[?#].*$/, '')
      .replace(/\/(player_api|get|xmltv|panel_api|portal)\.php$/i, '')
      .replace(/\/+$/, '');
    if (!/^https?:\/\/[^\/\s]+/i.test(raw)) throw new Error('Alamat server tidak valid');
    return raw;
  }
  /**
   * Mengenali URL M3U gaya Xtream (get.php?username=…&password=…) supaya bisa
   * ditawarkan pindah ke API. Mengembalikan null bila bukan Xtream.
   */
  function parseUrl(text) {
    const m = /^(https?:\/\/[^?#]+?)\/(?:get|player_api|xmltv|panel_api)\.php\?(.+)$/i.exec(String(text || '').trim());
    if (!m) return null;
    const q = parseQuery(m[2]);
    if (!q.username || !q.password) return null;
    try { return { server: normalizeServer(m[1]), username: q.username, password: q.password }; }
    catch (e) { return null; }
  }
  function apiUrl(item, action, extra) {
    const x = item.xtream;
    let url = `${item.url}/player_api.php?username=${enc(x.username)}&password=${enc(x.password)}`;
    if (action) url += `&action=${action}`;
    if (extra) Object.keys(extra).forEach(k => { url += `&${k}=${enc(extra[k])}`; });
    return url;
  }
  const cred = item => `${enc(item.xtream.username)}/${enc(item.xtream.password)}`;
  const liveUrl = (item, id, fmt) => `${item.url}/live/${cred(item)}/${id}.${fmt || item.xtream.format || 'm3u8'}`;
  const movieUrl = (item, id, ext) => `${item.url}/movie/${cred(item)}/${id}.${ext || 'mp4'}`;
  const episodeUrl = (item, id, ext) => `${item.url}/series/${cred(item)}/${id}.${ext || 'mp4'}`;
  const epgUrl = item => `${item.url}/xmltv.php?username=${enc(item.xtream.username)}&password=${enc(item.xtream.password)}`;
  const toArray = data => {
    if (Array.isArray(data)) return data;
    if (data && typeof data === 'object') return Object.keys(data).map(k => data[k]).filter(v => v && typeof v === 'object');
    return [];
  };
  const clean = value => String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  const httpOnly = url => (U.isHttp(url) ? String(url).trim() : '');
  function categoryMap(list) {
    const map = new Map();
    toArray(list).forEach(c => { if (c && c.category_id != null) map.set(String(c.category_id), clean(c.category_name)); });
    return map;
  }
  /**
   * Hasil bentuknya sama dengan M3U.parse(): { channels, groups, counts, stats, epgUrl }
   * ditambah { account, warnings }.
   */
  async function load(item) {
    if (!item || !item.xtream || !item.xtream.username || !item.xtream.password) {
      throw new Error('Username dan password Xtream belum diisi');
    }
    const info = await Net.json(apiUrl(item), { timeout: 30000 });
    const ui = info && info.user_info;
    if (!ui) throw new Error('Server tidak membalas data akun Xtream — periksa alamat server dan port');
    if (String(ui.auth) === '0') throw new Error('Login ditolak — periksa username dan password');
    const status = clean(ui.status) || 'Active';
    const expSec = Number(ui.exp_date) || 0;
    if (/expired|banned|disabled/i.test(status)) {
      throw new Error(`Akun ${status.toLowerCase()}${expSec ? ` (berakhir ${U.fmtDate(new Date(expSec * 1000))})` : ''}`);
    }
    const account = {
      status,
      exp: expSec ? expSec * 1000 : 0,
      maxCons: Number(ui.max_connections) || 0,
      activeCons: Number(ui.active_cons) || 0,
    };
    const warnings = [];
    const fetchList = async (label, action, extra) => {
      try { return toArray(await Net.json(apiUrl(item, action, extra), { timeout: 120000 })); }
      catch (e) { warnings.push(`${label}: ${e.message}`); return []; }
    };
    const liveCats = categoryMap(await fetchList('Kategori live', 'get_live_categories'));
    const live = await fetchList('Live', 'get_live_streams');
    const vodCats = categoryMap(await fetchList('Kategori film', 'get_vod_categories'));
    const vod = await fetchList('Film', 'get_vod_streams');
    const serCats = categoryMap(await fetchList('Kategori series', 'get_series_categories'));
    const series = await fetchList('Series', 'get_series');
    if (!live.length && !vod.length && !series.length) {
      throw new Error(warnings.length ? warnings[0] : 'Akun ini tidak berisi channel, film, maupun series');
    }
    const fmt = item.xtream.format || 'm3u8';
    const channels = [];
    const base = (extra) => Object.assign({
      idx: channels.length, id: `${item.id}:${channels.length + 1}`,
      tvgId: '', tvgName: '', logo: '', chno: 0, url: '', duration: -1,
      headers: null, isVod: false, dup: false, dupName: false,
    }, extra);
    live.forEach(s => {
      if (!s || s.stream_id == null) return;
      const title = clean(s.name) || 'Tanpa Nama';
      channels.push(base({
        title, name: title,
        tvgId: clean(s.epg_channel_id),
        logo: httpOnly(s.stream_icon),
        group: liveCats.get(String(s.category_id)) || 'Lainnya',
        chno: Number(s.num) || 0,
        url: liveUrl(item, s.stream_id, fmt),
        kindHint: 'live',
        keyHint: `l${s.stream_id}`,
        x: { t: 'live', id: s.stream_id },
      }));
    });
    vod.forEach(s => {
      if (!s || s.stream_id == null) return;
      const title = clean(s.name) || 'Tanpa Nama';
      channels.push(base({
        title, name: title,
        logo: httpOnly(s.stream_icon),
        group: `VOD · ${vodCats.get(String(s.category_id)) || 'Lainnya'}`,
        url: movieUrl(item, s.stream_id, clean(s.container_extension)),
        isVod: true, kindHint: 'movie',
        keyHint: `m${s.stream_id}`,
        x: { t: 'movie', id: s.stream_id },
      }));
    });
    series.forEach(s => {
      if (!s || s.series_id == null) return;
      const title = clean(s.name) || 'Tanpa Nama';
      channels.push(base({
        title, name: title,
        logo: httpOnly(s.cover),
        group: `Series · ${serCats.get(String(s.category_id)) || 'Lainnya'}`,
        url: '',                     // diisi per episode saat dipilih
        isVod: true, kindHint: 'series',
        keyHint: `s${s.series_id}`,
        x: { t: 'series', id: s.series_id },
      }));
    });
    const counts = {};
    channels.forEach(c => { counts[c.group] = (counts[c.group] || 0) + 1; });
    const groups = Object.keys(counts).sort((a, b) => a.localeCompare(b, 'id'));
    return {
      channels, groups, counts, account, warnings,
      epgUrl: live.length ? epgUrl(item) : '',
      stats: {
        total: channels.length,
        groups: groups.length,
        duplicates: 0,
        nameDuplicates: 0,
        vod: vod.length + series.length,
      },
    };
  }
  function readInfo(ep) {
    return ep && ep.info && typeof ep.info === 'object' && !Array.isArray(ep.info) ? ep.info : {};
  }
  /** episodes bisa berupa objek {"1":[…]} atau array; samakan jadi [{number, episodes[]}]. */
  function normalizeSeasons(data) {
    const eps = data && data.episodes;
    const bySeason = new Map();
    const add = (ep, hint) => {
      if (!ep || ep.id == null) return;
      const number = Number(ep.season) || Number(hint) || 1;
      if (!bySeason.has(number)) bySeason.set(number, []);
      const info = readInfo(ep);
      bySeason.get(number).push({
        id: ep.id,
        num: Number(ep.episode_num) || 0,
        title: clean(ep.title),
        ext: clean(ep.container_extension),
        duration: Number(info.duration_secs) || 0,
        image: httpOnly(info.movie_image),
      });
    };
    if (Array.isArray(eps)) {
      eps.forEach((v, i) => (Array.isArray(v) ? v.forEach(ep => add(ep, i + 1)) : add(v, 0)));
    } else if (eps && typeof eps === 'object') {
      Object.keys(eps).forEach(k => {
        const v = eps[k];
        (Array.isArray(v) ? v : [v]).forEach(ep => add(ep, k));
      });
    }
    return [...bySeason.keys()].sort((a, b) => a - b).map(number => {
      const episodes = bySeason.get(number).sort((a, b) => a.num - b.num);
      episodes.forEach((e, i) => { if (!e.num) e.num = i + 1; });
      return { number, episodes };
    });
  }
  async function seriesSeasons(item, seriesId) {
    const key = `${item.id}:${seriesId}`;
    if (seriesCache.has(key)) return seriesCache.get(key);
    const data = await Net.json(apiUrl(item, 'get_series_info', { series_id: seriesId }), { timeout: 45000 });
    const seasons = normalizeSeasons(data);
    if (seasons.length) seriesCache.set(key, seasons);
    return seasons;
  }
  function episodeChannel(item, series, seasonNo, ep) {
    const tag = `S${U.pad2(seasonNo)}E${U.pad2(ep.num)}`;
    const short = ep.title.replace(/^.*?\bS\d{1,2}\s*E\d{1,3}\b\s*[-–:.]*\s*/i, '').trim();
    return {
      key: `${series.key}:s${seasonNo}e${ep.num}`,
      id: `${series.key}:s${seasonNo}e${ep.num}`,
      title: `${series.title} ${tag}`,
      name: `${series.title} ${tag}`,
      epLabel: `E${U.pad2(ep.num)} · ${short || `Episode ${ep.num}`}`,
      logo: ep.image || series.logo || '',
      group: series.group,
      chno: 0, tvgId: '', tvgName: '',
      url: episodeUrl(item, ep.id, ep.ext),
      kind: 'series', isVod: true,
      duration: ep.duration || -1,
      headers: null,
      playlistId: series.playlistId,
      playlistName: series.playlistName,
      x: { t: 'ep', id: ep.id, series: series.key },
    };
  }
  /** Pilih season → episode, lalu putar. Dipanggil App.play() untuk item series. */
  async function playSeries(channel) {
    const item = Playlists.get(channel.playlistId);
    if (!item || !item.xtream) { UI.toast('Playlist Xtream untuk series ini tidak ditemukan', { type: 'error' }); return; }
    if (Library.isLocked(channel)) {
      const ok = await App.requirePin(`Series "${channel.title}" terkunci`);
      if (!ok) return;
    }
    const close = UI.busy('Memuat daftar episode…');
    let seasons;
    try { seasons = await seriesSeasons(item, channel.x.id); }
    catch (e) { close(); UI.toast(`Gagal memuat episode: ${e.message}`, { type: 'error', ms: 5000 }); return; }
    close();
    if (!seasons.length) { UI.toast('Belum ada episode untuk series ini'); return; }
    let season = seasons[0];
    if (seasons.length > 1) {
      const pick = await UI.choice({
        title: channel.title,
        subtitle: 'Pilih season',
        items: seasons.map(s => ({ label: `Season ${s.number}`, note: `${s.episodes.length} episode`, value: s.number })),
      });
      if (pick == null) return;
      season = seasons.find(s => s.number === pick) || seasons[0];
    }
    const episodes = season.episodes.map(ep => episodeChannel(item, channel, season.number, ep));
    const picked = await UI.choice({
      title: `${channel.title} · Season ${season.number}`,
      subtitle: 'Pilih episode',
      items: episodes.map(ep => {
        const prog = Store.getProgress(ep.key);
        const note = prog && prog.pos > 20 ? `Lanjut ${U.fmtClock(prog.pos)}` : (ep.duration > 0 ? U.fmtDuration(ep.duration) : '');
        return { label: ep.epLabel, note, value: ep.key };
      }),
    });
    if (picked == null) return;
    const target = episodes.find(e => e.key === picked);
    if (target) Player.open(target, { contextList: episodes });
  }
  return {
    parseUrl, normalizeServer, load, playSeries,
    liveUrl, movieUrl, episodeUrl, epgUrl, normalizeSeasons,
  };
})();
window.Xtream = Xtream;;


/* js/data/playlists.js */
const Playlists = (() => {
  const listeners = [];
  let busy = false;
  const list = () => Store.state.playlists;
  const get = id => Store.state.playlists.find(p => p.id === id) || null;
  const enabled = () => Store.state.playlists.filter(p => p.enabled);
  function emit(event, payload) {
    listeners.forEach(fn => { try { fn(event, payload); } catch (e) { console.error(e); } });
  }
  const on = fn => { listeners.push(fn); return () => { const i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); }; };
  function normalizeUrl(url) {
    const value = String(url || '').trim();
    if (!U.isHttp(value)) throw new Error('Alamat playlist harus http:// atau https://');
    return value;
  }
  function saveList() { Store.save('playlists'); emit('change'); }
  function add({ name, url, type = 'm3u', xtream = null }) {
    const clean = normalizeUrl(url);
    const item = {
      id: U.uid('pl'),
      type: type === 'xtream' ? 'xtream' : 'm3u',
      ...(type === 'xtream' && xtream ? { xtream } : {}),
      name: (name || '').trim() || hostName(clean) || 'Playlist',
      url: clean,
      enabled: true,
      status: 'idle',
      error: '',
      channelCount: 0,
      groupCount: 0,
      vodCount: 0,
      lastRefresh: 0,
      createdAt: Date.now(),
    };
    Store.state.playlists.push(item);
    saveList();
    return item;
  }
  function hostName(url) {
    try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return ''; }
  }
  function update(id, patch) {
    const item = get(id);
    if (!item) return null;
    Object.assign(item, patch);
    if (patch.url) item.url = normalizeUrl(patch.url);
    saveList();
    return item;
  }
  async function remove(id) {
    Store.state.playlists = Store.state.playlists.filter(p => p.id !== id);
    saveList();
    await DB.del(`playlist:${id}`);
    Store.state.favorites = Store.state.favorites.filter(k => !k.startsWith(`${id}:`));
    Store.state.hidden = Store.state.hidden.filter(k => !k.startsWith(`${id}:`));
    Store.save('favorites');
    Store.save('hidden');
    emit('change');
  }
  function setEnabled(id, value) {
    const item = get(id);
    if (!item) return;
    item.enabled = !!value;
    saveList();
  }
  async function fetchChannels(item, { timeout = 60000 } = {}) {
    item.status = 'loading';
    item.error = '';
    saveList();
    emit('progress', { id: item.id, status: 'loading' });
    try {
      let parsed;
      if (item.type === 'xtream') {
        parsed = await Xtream.load(item);
        item.account = parsed.account;
        item.warning = parsed.warnings && parsed.warnings.length ? parsed.warnings.join(' · ') : '';
      } else {
        const res = await Net.text(item.url, { timeout });
        const text = res.text || '';
        if (!M3U.isPlaylist(text)) {
          throw new Error('Isi bukan playlist M3U yang valid');
        }
        parsed = M3U.parse(text, { playlistId: item.id });
        item.warning = '';
      }
      if (!parsed.channels.length) throw new Error('Playlist tidak berisi channel');
      const channels = parsed.channels.map(ch => ({
        ...ch,
        key: ch.keyHint ? `${item.id}:${ch.keyHint}` : `${item.id}:${U.hash(ch.url + '|' + ch.title)}`,
        playlistId: item.id,
        playlistName: item.name,
      }));
      const used = new Set();
      channels.forEach((ch, i) => {
        let key = ch.key;
        while (used.has(key)) key = `${ch.key}_${i}`;
        used.add(key);
        ch.key = key;
      });
      await DB.set(`playlist:${item.id}`, {
        channels,
        groups: parsed.groups,
        counts: parsed.counts,
        stats: parsed.stats,
        fetchedAt: Date.now(),
        url: item.url,
      });
      item.status = 'ok';
      item.error = '';
      item.channelCount = channels.length;
      item.groupCount = parsed.groups.length;
      item.vodCount = parsed.stats.vod;
      item.lastRefresh = Date.now();
      item.stats = parsed.stats;
      item.epgUrl = parsed.epgUrl || '';
      saveList();
      if (parsed.epgUrl) autoAttachEpg(item, parsed.epgUrl);
      emit('progress', { id: item.id, status: 'ok', channelCount: channels.length });
      return channels;
    } catch (err) {
      item.status = 'error';
      item.error = err && err.message ? err.message : 'Gagal memuat playlist';
      saveList();
      emit('progress', { id: item.id, status: 'error', error: item.error });
      throw err;
    }
  }
  async function refresh(id) {
    const item = get(id);
    if (!item) throw new Error('Playlist tidak ditemukan');
    return fetchChannels(item);
  }
  /**
   * Banyak playlist menyertakan x-tvg-url di header. Kalau ada, siapkan
   * sumber EPG sekali saja lalu unduh diam-diam di latar belakang.
   */
  async function autoAttachEpg(item, url) {
    if (typeof EPG === 'undefined') return;
    try {
      let src = EPG.sources().find(s => s.url === url);
      if (!src) {
        src = EPG.addSource({ name: `${item.name} EPG`, url });
      }
      if (src.status === 'loading' || src.status === 'ok') return;
      await EPG.refreshSource(src.id, { timeout: 120000 });
      console.log('[Playlist] EPG otomatis siap:', src.channelCount, 'channel /', src.programCount, 'program');
    } catch (e) {
      console.warn('[Playlist] EPG otomatis gagal:', e && e.message);
    }
  }
  async function runBounded(items, limit, worker) {
    const results = new Array(items.length);
    let cursor = 0;
    async function run() {
      while (true) {
        const index = cursor++;
        if (index >= items.length) return;
        try { results[index] = await worker(items[index], index); }
        catch (error) { results[index] = { error }; }
      }
    }
    const count = Math.min(Math.max(1, limit | 0), items.length);
    await Promise.all(Array.from({ length: count }, run));
    return results;
  }
  async function refreshAll({ onlyStale = false, hours = 24 } = {}) {
    if (busy) return { skipped: true };
    busy = true;
    const targets = Store.state.playlists.filter(item =>
      !(onlyStale && item.lastRefresh && Date.now() - item.lastRefresh < hours * 3600000));
    try {
      const results = await runBounded(targets, 2, async item => {
        try {
          await fetchChannels(item, { timeout: 45000 });
          return { id: item.id, ok: true };
        } catch (e) {
          return { id: item.id, ok: false, error: e.message };
        }
      });
      emit('change');
      return { results };
    } finally {
      busy = false;
    }
  }
  /** Tambah akun Xtream Codes (server + username + password) lalu muat isinya. */
  async function addXtream({ name, server, username, password }) {
    const user = String(username || '').trim();
    const pass = String(password || '').trim();
    if (!user || !pass) throw new Error('Username dan password wajib diisi');
    const url = Xtream.normalizeServer(server);
    const item = add({ name, url, type: 'xtream', xtream: { username: user, password: pass, format: 'm3u8' } });
    try {
      await fetchChannels(item);
      return { item, ok: true };
    } catch (e) {
      return { item, ok: false, error: e.message };
    }
  }
  async function addAndFetch({ name, url }) {
    const item = add({ name, url });
    try {
      await fetchChannels(item);
      return { item, ok: true };
    } catch (e) {
      return { item, ok: false, error: e.message };
    }
  }
  async function cached(id) {
    return DB.get(`playlist:${id}`);
  }
  async function loadEnabledChannels() {
    const items = enabled();
    const problems = [];
    const results = await runBounded(items, 2, async item => {
      let cache = null;
      try { cache = await cached(item.id); } catch (e) { cache = null; }
      if (!cache || !Array.isArray(cache.channels) || !cache.channels.length || (cache.url && cache.url !== item.url)) {
        try {
          const channels = await fetchChannels(item);
          return { channels };
        } catch (e) {
          if (cache && Array.isArray(cache.channels) && cache.channels.length) {
            return { channels: cache.channels, problem: { id: item.id, name: item.name, error: e.message } };
          }
          return { channels: [], problem: { id: item.id, name: item.name, error: e.message } };
        }
      }
      return { channels: cache.channels.map(ch => ({
        ...ch,
        key: ch.key || `${item.id}:${U.hash(ch.url + '|' + ch.title)}`,
        playlistId: item.id,
        playlistName: item.name,
      })) };
    });
    const out = [];
    results.forEach(result => {
      if (!result) return;
      if (result.problem) problems.push(result.problem);
      out.push(...result.channels);
    });
    return { channels: out, problems };
  }
  function autoRefreshIfNeeded() {
    if (!Store.state.settings.autoUpdatePlaylists) return;
    const hours = Store.state.settings.playlistRefreshHours || 24;
    const stale = Store.state.playlists.filter(p => !p.lastRefresh || Date.now() - p.lastRefresh > hours * 3600000);
    if (stale.length) refreshAll({ onlyStale: true, hours }).catch(() => {});
  }
  return {
    list, get, enabled, add, addAndFetch, addXtream, update, remove, setEnabled,
    refresh, refreshAll, cached, loadEnabledChannels, autoRefreshIfNeeded, on,
    isBusy: () => busy,
  };
})();
window.Playlists = Playlists;;


/* js/data/epg.js */
const EPG = (() => {
  const loaded = new Map();     // sourceId -> { channels, programmes, index, fetchedAt, byId, byName, byBase }
  const mapping = new Map();    // channelKey -> { sourceId, id, how }
  const listeners = [];
  let loadingCount = 0;
  const sources = () => Store.state.epgSources;
  const enabledSources = () => Store.state.epgSources.filter(s => s.enabled);
  const isUpdating = () => loadingCount > 0;
  function emit(event, payload) {
    listeners.forEach(fn => { try { fn(event, payload); } catch (e) { console.error(e); } });
  }
  const on = fn => { listeners.push(fn); return () => { const i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); }; };
  function saveSources() { Store.save('epgSources'); emit('sources'); }
  function buildSourceIndex(data) {
    const byId = new Map();
    const byName = new Map();
    const byBase = new Map();
    const baseOrder = new Map();
    const byGram = new Map();
    for (const ch of data.channels) {
      byId.set(U.normalizeName(ch.id), ch);
      for (const name of ch.names) {
        const n = U.normalizeName(name);
        if (n && !byName.has(n)) byName.set(n, ch);
        const b = U.baseName(name);
        if (b && b.length > 2) {
          if (!byBase.has(b)) { byBase.set(b, ch); baseOrder.set(b, baseOrder.size); }
          for (let i = 0; i <= b.length - 3; i++) {
            const gram = b.slice(i, i + 3);
            let bucket = byGram.get(gram);
            if (!bucket) { bucket = new Set(); byGram.set(gram, bucket); }
            bucket.add(b);
          }
        }
      }
      const bId = U.baseName(ch.id);
      if (bId && bId.length > 2 && !byBase.has(bId)) {
        byBase.set(bId, ch);
        baseOrder.set(bId, baseOrder.size);
        for (let i = 0; i <= bId.length - 3; i++) {
          const gram = bId.slice(i, i + 3);
          let bucket = byGram.get(gram);
          if (!bucket) { bucket = new Set(); byGram.set(gram, bucket); }
          bucket.add(bId);
        }
      }
    }
    return { ...data, index: XMLTV.buildIndex(data.programmes), byId, byName, byBase, byGram, baseOrder };
  }
  async function loadAll({ force = false } = {}) {
    for (const src of sources()) {
      if (!src.enabled) continue;
      if (loaded.has(src.id) && !force) continue;
      try {
        const cache = await DB.get(`epg:${src.id}`);
        if (cache && Array.isArray(cache.channels)) {
          loaded.set(src.id, buildSourceIndex(cache));
          src.channelCount = cache.channels.length;
          src.programCount = (cache.programmes || []).length;
          if (src.status !== 'error') src.status = 'ok';
        }
      } catch (e) {
        console.warn('[EPG] cache gagal dimuat', src.id, e && e.message);
      }
    }
    saveSources();
    if (typeof Library !== 'undefined' && Library.all) {
      try { remap(Library.all()); } catch (e) { console.warn('[EPG] remap:', e && e.message); }
    }
    return loaded;
  }
  function addSource({ name, url }) {
    const clean = String(url || '').trim();
    if (!U.isHttp(clean)) throw new Error('Alamat EPG harus http:// atau https://');
    const item = {
      id: U.uid('epg'),
      name: (name || '').trim() || hostOf(clean) || 'EPG',
      url: clean,
      enabled: true,
      status: 'idle',
      error: '',
      channelCount: 0,
      programCount: 0,
      lastRefresh: 0,
      createdAt: Date.now(),
    };
    Store.state.epgSources.push(item);
    saveSources();
    return item;
  }
  function hostOf(url) {
    try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return ''; }
  }
  function updateSource(id, patch) {
    const item = Store.state.epgSources.find(s => s.id === id);
    if (!item) return null;
    Object.assign(item, patch);
    if (patch.url && !U.isHttp(item.url)) throw new Error('URL EPG tidak valid');
    saveSources();
    return item;
  }
  async function removeSource(id) {
    Store.state.epgSources = Store.state.epgSources.filter(s => s.id !== id);
    loaded.delete(id);
    Object.keys(Store.state.epgMap).forEach(key => {
      if (String(Store.state.epgMap[key]).startsWith(`${id}|`)) delete Store.state.epgMap[key];
    });
    Store.save('epgMap');
    mapping.clear();
    saveSources();
    await DB.del(`epg:${id}`);
    emit('change');
  }
  async function refreshSource(id, { timeout = 90000 } = {}) {
    const src = Store.state.epgSources.find(s => s.id === id);
    if (!src) throw new Error('Sumber EPG tidak ditemukan');
    src.status = 'loading';
    src.error = '';
    loadingCount++;
    saveSources();
    emit('progress', { id, status: 'loading' });
    try {
      const res = await Net.text(src.url, { timeout });
      const text = res.text || '';
      if (!/<(tv|channel|programme)[\s>]/i.test(text)) throw new Error('Isi bukan XMLTV yang valid');
      const parsed = await XMLTV.parseAsync(text, { batchSize: 300 });
      if (!parsed.channels.length && !parsed.programmes.length) throw new Error('XMLTV kosong');
      const data = {
        channels: parsed.channels,
        programmes: parsed.programmes,
        fetchedAt: Date.now(),
        url: src.url,
      };
      await DB.set(`epg:${src.id}`, data);
      loaded.set(src.id, buildSourceIndex(data));
      src.status = 'ok';
      src.error = parsed.stats.truncated ? 'Sebagian program dipotong karena file sangat besar' : '';
      src.channelCount = parsed.stats.channels;
      src.programCount = parsed.stats.programmes;
      src.lastRefresh = Date.now();
      saveSources();
      mapping.clear();
      if (typeof Library !== 'undefined' && Library.all) {
        try { remap(Library.all()); } catch (e) { console.warn('[EPG] remap:', e && e.message); }
      }
      emit('progress', { id, status: 'ok' });
      emit('change');
      return parsed.stats;
    } catch (err) {
      src.status = 'error';
      src.error = err && err.message ? err.message : 'Gagal memuat EPG';
      saveSources();
      emit('progress', { id, status: 'error', error: src.error });
      emit('change');
      throw err;
    } finally {
      loadingCount = Math.max(0, loadingCount - 1);
    }
  }
  async function refreshAll({ onlyStale = false, hours = 12 } = {}) {
    for (const src of sources()) {
      if (!src.enabled) continue;
      if (onlyStale && src.lastRefresh && Date.now() - src.lastRefresh < hours * 3600000) continue;
      try { await refreshSource(src.id); } catch (e) { /* dicatat di status */ }
    }
  }
  function autoMatch(channel) {
    let best = null;
    for (const src of enabledSources()) {
      const data = loaded.get(src.id);
      if (!data) continue;
      const ids = [channel.tvgId, channel.tvgName, channel.title].filter(Boolean);
      let score = 0;
      let hit = null;
      if (channel.tvgId) {
        hit = data.byId.get(U.normalizeName(channel.tvgId));
        if (hit) score = 100;
      }
      if (!hit && channel.tvgName) {
        hit = data.byName.get(U.normalizeName(channel.tvgName));
        if (hit) score = 90;
      }
      if (!hit && channel.title) {
        hit = data.byName.get(U.normalizeName(channel.title));
        if (hit) score = 80;
      }
      if (!hit) {
        for (const candidate of [channel.tvgId, channel.tvgName, channel.title]) {
          const b = U.baseName(candidate);
          if (!b || b.length < 3) continue;
          hit = data.byBase.get(b);
          if (hit) { score = 65; break; }
        }
      }
      if (!hit) {
        const wanted = U.baseName(channel.tvgName || channel.title);
        if (wanted && wanted.length >= 4) {
          const candidates = new Set();
          for (let i = 0; i <= wanted.length - 3; i++) {
            const bucket = data.byGram && data.byGram.get(wanted.slice(i, i + 3));
            if (bucket) bucket.forEach(base => candidates.add(base));
          }
          const orderedCandidates = Array.from(candidates).sort((a, b) =>
            (data.baseOrder.get(a) || 0) - (data.baseOrder.get(b) || 0));
          for (const base of orderedCandidates) {
            if (base.includes(wanted) || wanted.includes(base)) {
              hit = data.byBase.get(base);
              score = 40;
              break;
            }
          }
        }
      }
      if (hit && score > (best ? best.score : 0)) {
        best = { sourceId: src.id, id: hit.id, score, how: score >= 80 ? 'id/nama' : 'nama mirip' };
      }
    }
    return best;
  }
  function manualRef(channelKey) {
    const ref = Store.state.epgMap[channelKey];
    if (!ref) return null;
    const [sourceId, id] = String(ref).split('|');
    if (!sourceId || !id) return null;
    return { sourceId, id, how: 'manual' };
  }
  function mapChannel(channel) {
    const manual = manualRef(channel.key);
    if (manual) return manual;
    return autoMatch(channel);
  }
  function remap(channels) {
    mapping.clear();
    for (const ch of channels) {
      if (ch.kind && ch.kind !== 'live') continue;
      const match = mapChannel(ch);
      if (match) mapping.set(ch.key, match);
    }
    emit('change');
    return mapping;
  }
  const getMapping = channelKey => mapping.get(channelKey) || null;
  function setManual(channelKey, sourceId, xmltvId) {
    if (!channelKey) return;
    if (sourceId && xmltvId) Store.state.epgMap[channelKey] = `${sourceId}|${xmltvId}`;
    else delete Store.state.epgMap[channelKey];
    Store.save('epgMap');
    mapping.delete(channelKey);
    emit('change');
  }
  function programsFor(channelKey) {
    const match = mapping.get(channelKey);
    if (!match) return null;
    const data = loaded.get(match.sourceId);
    if (!data) return null;
    return data.index.get(match.id) || [];
  }
  function nowNext(channelKey, now = Date.now()) {
    const list = programsFor(channelKey);
    if (!list || !list.length) return { now: null, next: null, status: list ? 'empty' : 'none' };
    const current = XMLTV.programAt(list, now);
    const next = XMLTV.nextAfter(list, now);
    return { now: current, next, status: current || next ? 'ok' : 'empty' };
  }
  function statusFor(channelKey) {
    if (!enabledSources().length) return 'none';
    if (isUpdating()) return 'updating';
    const match = mapping.get(channelKey);
    if (!match) return 'unmapped';
    const list = programsFor(channelKey);
    if (!list || !list.length) return 'empty';
    return 'ok';
  }
  function dayPrograms(channelKey, dayStartMs, hours = 24) {
    const list = programsFor(channelKey);
    if (!list) return [];
    const end = dayStartMs + hours * 3600000;
    const start = dayStartMs;
    let lo = 0, hi = list.length - 1, first = list.length;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (list[mid].e > start) { first = mid; hi = mid - 1; } else lo = mid + 1;
    }
    const out = [];
    for (let i = first; i < list.length && list[i].s < end; i++) out.push(list[i]);
    return out;
  }
  /** Semua program yang cocok untuk pencarian judul. */
  function searchPrograms(term, limit = 40) {
    const q = U.normalizeName(term);
    if (q.length < 2) return [];
    const out = [];
    const seen = new Set();
    for (const src of enabledSources()) {
      const data = loaded.get(src.id);
      if (!data) continue;
      for (const p of data.programmes) {
        if (out.length >= limit) return out;
        if (p.e < Date.now()) continue;
        if (!U.normalizeName(p.t).includes(q)) continue;
        const key = `${p.c}|${p.t}|${p.s}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ ...p, sourceId: src.id });
      }
    }
    return out;
  }
  function channelChoices() {
    const out = [];
    for (const src of enabledSources()) {
      const data = loaded.get(src.id);
      if (!data) continue;
      for (const ch of data.channels) {
        out.push({ sourceId: src.id, sourceName: src.name, id: ch.id, names: ch.names });
      }
    }
    return out;
  }
  function clearAll() {
    loaded.clear();
    mapping.clear();
  }
  function autoRefreshIfNeeded() {
    const hours = Store.state.settings.epgRefreshHours || 12;
    const stale = sources().filter(s => s.enabled && (!s.lastRefresh || Date.now() - s.lastRefresh > hours * 3600000));
    if (stale.length) refreshAll({ onlyStale: true, hours }).catch(() => {});
  }
  return {
    on, sources, enabledSources, loadAll, addSource, updateSource, removeSource,
    refreshSource, refreshAll, remap, getMapping, setManual, mapChannel,
    programsFor, nowNext, statusFor, dayPrograms, searchPrograms, channelChoices,
    clearAll, autoRefreshIfNeeded, isUpdating,
  };
})();
window.EPG = EPG;;


/* js/data/library.js */
const Library = (() => {
  let channels = [];
  let byKey = new Map();
  let problems = [];
  let loadedAt = 0;
  let loadingPromise = null;
  const LISTENERS = [];
  const on = fn => { LISTENERS.push(fn); return () => { const i = LISTENERS.indexOf(fn); if (i >= 0) LISTENERS.splice(i, 1); }; };
  function emit() { LISTENERS.forEach(fn => { try { fn(); } catch (e) { console.error(e); } }); }
  const SERIES_RE = /series|serial|tv\s?show|drama|sinetron|anime|cartoon|kartun|novel|episode/i;
  const MOVIE_RE = /movie|film|vod|cinema|bioskop|layar\s?lebar/i;
  const ADULT_RE = /adult|xxx|18\+|porno|erotic|dewas/i;
  const VOD_EXT_RE = /\.(mp4|mkv|avi|mov|m4v|webm|flv)(\?|#|$)/i;
  function classify(channel) {
    if (channel.kindHint) return channel.kindHint;   // Xtream sudah tahu jenisnya
    const vod = channel.isVod || VOD_EXT_RE.test(channel.url || '');
    if (!vod) return 'live';
    if (SERIES_RE.test(channel.group)) return 'series';
    return 'movie';
  }
  async function load({ force = false } = {}) {
    if (loadingPromise && !force) return loadingPromise;
    loadingPromise = (async () => {
      const res = await Playlists.loadEnabledChannels();
      const provided = res.channels.map(ch => Number(ch.chno) || 0);
      let nextNo = 1;
      for (let i = 0; i < provided.length; i++) if (provided[i] >= nextNo) nextNo = provided[i] + 1;
      channels = res.channels.map((ch, i) => {
        const kind = classify(ch);
        const chno = provided[i] > 0 ? provided[i] : (kind === 'live' ? nextNo++ : 0);
        return { ...ch, chno, kind, locked: isLocked(ch) };
      });
      const seenUrl = new Map();
      const seenName = new Map();
      for (const ch of channels) {
        const urlKey = String(ch.url || '').trim();
        if (urlKey) {
          if (seenUrl.has(urlKey)) ch.dup = true;
          else seenUrl.set(urlKey, ch.key);
        }
        const nameKey = `${U.normalizeName(ch.title)}|${U.normalizeName(ch.group)}`;
        if (seenName.has(nameKey)) ch.dupName = true;
        else seenName.set(nameKey, ch.key);
      }
      byKey = new Map(channels.map(ch => [ch.key, ch]));
      problems = res.problems;
      loadedAt = Date.now();
      EPG.remap(channels);
      emit();
      return channels;
    })();
    try { return await loadingPromise; }
    finally { loadingPromise = null; }
  }
  function isLocked(channel) {
    if (!Store.state.parental.enabled) return false;
    if (Store.isLockedGroup(channel.group)) return true;
    return (Store.state.parental.lockedGroups || []).some(g => ADULT_RE.test(g) && ADULT_RE.test(channel.group));
  }
  const all = () => channels;
  const get = key => byKey.get(key) || null;
  const count = () => channels.length;
  const lastLoadedAt = () => loadedAt;
  const loadProblems = () => problems;
  function groups() {
    const map = new Map();
    for (const ch of channels) {
      if (Store.isHidden(ch.key)) continue;
      const g = map.get(ch.group) || { name: ch.group, count: 0, live: 0, vod: 0, logo: '' };
      g.count++;
      if (ch.isVod) g.vod++; else g.live++;
      if (!g.logo && ch.logo) g.logo = ch.logo;
      map.set(ch.group, g);
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'id'));
  }
  function sortChannels(list, mode = 'number') {
    const arr = [...list];
    if (mode === 'name') arr.sort((a, b) => a.title.localeCompare(b.title, 'id'));
    else if (mode === 'group') arr.sort((a, b) => a.group.localeCompare(b.group, 'id') || a.title.localeCompare(b.title, 'id'));
    else if (mode === 'recent') return arr;
    else arr.sort((a, b) => (a.chno || 99999) - (b.chno || 99999) || a.title.localeCompare(b.title, 'id'));
    return arr;
  }
  function filter({
    kind = null, group = null, playlistId = null, term = '',
    includeHidden = false, onlyFavorites = false, sort = 'number',
  } = {}) {
    const q = U.normalizeName(term);
    let list = channels.filter(ch => {
      if (!includeHidden && Store.isHidden(ch.key)) return false;
      if (kind && ch.kind !== kind) return false;
      if (group && String(ch.group || '').trim() !== String(group).trim()) return false;
      if (playlistId && ch.playlistId !== playlistId) return false;
      if (onlyFavorites && !Store.isFavorite(ch.key)) return false;
      if (q) {
        const hay = `${ch.title} ${ch.tvgName} ${ch.group} ${ch.chno || ''}`;
        if (!U.normalizeName(hay).includes(q)) return false;
      }
      return true;
    });
    if (sort === 'recent') {
      const order = new Map(Store.state.recent.map((k, i) => [k, i]));
      list = list.filter(ch => order.has(ch.key)).sort((a, b) => order.get(a.key) - order.get(b.key));
    } else {
      list = sortChannels(list, sort);
    }
    return list;
  }
  function favorites() {
    return Store.state.favorites.map(k => byKey.get(k)).filter(Boolean);
  }
  function recent() {
    return Store.state.recent.map(k => byKey.get(k)).filter(Boolean).slice(0, 20);
  }
  function groupChannels(groupName) {
    const target = String(groupName || '').trim();
    if (!target) return [];
    return sortChannels(channels.filter(ch => String(ch.group || '').trim() === target && !Store.isHidden(ch.key)));
  }
  function counts() {
    let live = 0, movie = 0, series = 0, hidden = 0, dup = 0;
    for (const ch of channels) {
      if (Store.isHidden(ch.key)) hidden++;
      if (ch.dup) dup++;
      if (ch.kind === 'movie') movie++;
      else if (ch.kind === 'series') series++;
      else live++;
    }
    return { total: channels.length, live, movie, series, hidden, dup, groups: groups().length };
  }
  /** Cari channel + program EPG sekaligus. */
  function search(term, limit = 60) {
    const q = U.normalizeName(term);
    if (q.length < 2) return { channels: [], programs: [] };
    const matched = channels.filter(ch => {
      if (Store.isHidden(ch.key)) return false;
      return U.normalizeName(`${ch.title} ${ch.tvgName} ${ch.group}`).includes(q);
    }).slice(0, limit);
    const programs = EPG.searchPrograms(term, limit);
    return { channels: sortChannels(matched, 'name'), programs };
  }
  /** Channel yang punya program tertentu (untuk aksi "tonton" dari EPG). */
  function channelForXmltv(xmltvId, sourceId) {
    let found = null;
    for (const ch of channels) {
      const m = EPG.getMapping(ch.key);
      if (m && m.id === xmltvId && (!sourceId || m.sourceId === sourceId)) { found = ch; break; }
    }
    return found;
  }
  return {
    on, load, all, get, count, groups, filter, favorites, recent, groupChannels,
    counts, search, channelForXmltv, classify, isLocked, lastLoadedAt, loadProblems,
    SERIES_RE, MOVIE_RE, ADULT_RE,
  };
})();
window.Library = Library;;


/* js/data/backup.js */
const Backup = (() => {
  const PREFIX = 'TV-IPTV-backup-';
  function fsAvailable() {
    return typeof tizen !== 'undefined' && tizen.filesystem;
  }
  function resolveDownloads(mode = 'rw') {
    return new Promise((resolve, reject) => {
      if (!fsAvailable()) { reject(new Error('Filesystem Tizen tidak tersedia')); return; }
      try {
        tizen.filesystem.resolve('downloads', dir => resolve(dir), err => reject(err), mode);
      } catch (e) { reject(e); }
    });
  }
  function stamp() {
    const d = new Date();
    return `${d.getFullYear()}${U.pad2(d.getMonth() + 1)}${U.pad2(d.getDate())}-${U.pad2(d.getHours())}${U.pad2(d.getMinutes())}${U.pad2(d.getSeconds())}`;
  }
  async function write(text) {
    if (!fsAvailable()) return null;
    try {
      const dir = await resolveDownloads('rw');
      const name = `${PREFIX}${stamp()}.json`;
      const file = dir.createFile(name);
      const stream = file.openStream('w');
      stream.write(text);
      stream.close();
      return file.fullPath || name;
    } catch (e) {
      console.warn('[Backup] gagal menulis file:', e && e.message);
      return null;
    }
  }
  async function list() {
    if (!fsAvailable()) return [];
    try {
      const dir = await resolveDownloads('r');
      const files = await new Promise((resolve, reject) => {
        dir.listFiles(resolve, reject);
      });
      return files
        .filter(f => f && f.name && f.name.startsWith(PREFIX) && /\.json$/i.test(f.name))
        .map(f => ({ name: f.name, path: f.fullPath || f.name, size: f.fileSize || 0, modified: f.modified || null }))
        .sort((a, b) => String(b.name).localeCompare(String(a.name)));
    } catch (e) {
      console.warn('[Backup] gagal membaca folder:', e && e.message);
      return [];
    }
  }
  async function read(pathOrName) {
    if (!fsAvailable()) throw new Error('Filesystem Tizen tidak tersedia');
    const dir = await resolveDownloads('r');
    const file = await new Promise((resolve, reject) => {
      try { dir.resolve(pathOrName, resolve, reject); } catch (e) { reject(e); }
    });
    const stream = file.openStream('r');
    let text = '';
    try {
      text = stream.read(file.fileSize || 0);
    } finally {
      try { stream.close(); } catch (e) { /* ignore */ }
    }
    if (!text) throw new Error('File backup kosong atau tidak bisa dibaca');
    return text;
  }
  return { write, list, read, PREFIX };
})();
window.Backup = Backup;;


/* js/data/qr.js */
const QrLogin = (() => {
  const DEFAULT_WORKER = 'https://tv-iptv-sync.arifstia90.workers.dev';
  let pollTimer = null;
  let pairCode = '';
  function cleanUrl(u) { return String(u || '').trim().replace(/\/+$/, ''); }
  function workerUrl() {
    const saved = Store && Store.state && Store.state.settings && Store.state.settings.qrWorkerUrl;
    return cleanUrl(saved || DEFAULT_WORKER);
  }
  function genCode() {
    let c = '';
    for (let i = 0; i < 6; i++) c += String(Math.floor(Math.random() * 10));
    pairCode = c;
    return c;
  }
  function stop() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  }
  async function applyPayload(data) {
    if (!data || typeof data !== 'object') return false;
    let applied = false;
    if (data.bufferSec && Store.setSetting) {
      const sec = Number(data.bufferSec);
      if (sec > 0) Store.setSetting('bufferMs', sec * 1000);
      applied = true;
    }
    if (data.aspectMode && Store.setSetting) {
      const m = String(data.aspectMode).toUpperCase();
      if (m === 'FULL') Store.setSetting('aspect', 'fill');
      else if (m === 'LETTER_BOX') Store.setSetting('aspect', 'fit');
      applied = true;
    }
    if (data.xtream && data.xtream.server && data.xtream.username && data.xtream.password) {
      UI.toast('Menerima akun Xtream dari HP…');
      await Playlists.addXtream({
        name: data.xtream.name || 'Xtream QR',
        server: data.xtream.server,
        username: data.xtream.username,
        password: data.xtream.password,
      });
      applied = true;
    } else if (data.m3uUrl && U.isHttp(data.m3uUrl)) {
      UI.toast('Menerima playlist M3U dari HP…');
      await Playlists.addAndFetch({ name: data.name || 'Playlist QR', url: data.m3uUrl });
      applied = true;
    }
    if (data.epgUrl && U.isHttp(data.epgUrl) && typeof EPG !== 'undefined' && EPG.addSource) {
      try { EPG.addSource({ name: 'EPG QR', url: data.epgUrl }); } catch (e) {}
      applied = true;
    }
    if (applied && typeof App !== 'undefined' && App.refreshLibrary) {
      try { await App.refreshLibrary(); } catch (e) {}
    }
    return applied;
  }
  function open(rootAfter) {
    stop();
    if (!pairCode) genCode();
    const html = `
      <div class="qr-layout">
        <div class="qr-box">
          <img id="qr-login-img" class="qr-img" alt="QR Pairing" style="display:none;" />
          <div id="qr-login-ph" class="qr-placeholder">Membuat kode QR…</div>
        </div>
        <div class="qr-info">
          <p style="font-size:16px; margin-bottom:6px;">Scan QR ini dari kamera HP untuk mengirim akun <b>Xtream</b>, <b>URL M3U</b>, atau <b>EPG XMLTV</b> tanpa mengetik di remote TV.</p>
          <div class="qr-code-box">
            <span style="font-size:16px; color:var(--muted,#9eb0c7);">Kode Pairing:</span>
            <span id="qr-login-code" class="qr-code-val">${pairCode}</span>
          </div>
          <div id="qr-login-status" class="qr-status">Menunggu kiriman dari HP…</div>
        </div>
      </div>`;
    let closed = false;
    function startPoll(el) {
      stop();
      const base = workerUrl();
      const img = el.querySelector('#qr-login-img');
      const ph = el.querySelector('#qr-login-ph');
      const codeEl = el.querySelector('#qr-login-code');
      const statusEl = el.querySelector('#qr-login-status');
      if (codeEl) codeEl.textContent = pairCode;
      if (!base || !/^https?:\/\//i.test(base)) {
        if (img) img.style.display = 'none';
        if (ph) { ph.style.display = 'block'; ph.textContent = 'Atur URL Worker QR terlebih dulu'; }
        if (statusEl) statusEl.textContent = 'URL Worker belum diatur.';
        return;
      }
      const targetUrl = `${base}/?code=${encodeURIComponent(pairCode)}`;
      if (img && ph) {
        img.onload = () => { ph.style.display = 'none'; img.style.display = 'block'; };
        img.onerror = () => {
          img.style.display = 'none';
          ph.style.display = 'block';
          ph.textContent = 'Buka di HP: ' + targetUrl;
        };
        img.src = 'https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=4&data=' + encodeURIComponent(targetUrl);
      }
      if (statusEl) statusEl.textContent = 'Menunggu kiriman dari HP… (' + targetUrl + ')';
      pollTimer = setInterval(async () => {
        if (closed) { stop(); return; }
        try {
          const resp = await fetch(`${base}/api/pull?code=${encodeURIComponent(pairCode)}`);
          if (!resp.ok) return;
          const json = await resp.json();
          if (json && json.ok && json.ready && json.data) {
            stop();
            UI.close('done');
            const ok = await applyPayload(json.data);
            UI.toast(ok ? 'Data dari QR Ponsel berhasil diterapkan!' : 'Data QR kosong/tidak dikenali');
            if (rootAfter && typeof PlaylistsView !== 'undefined' && PlaylistsView.render) PlaylistsView.render(rootAfter);
          }
        } catch (e) {}
      }, 3000);
    }
    return UI.open({
      title: 'Login via QR Ponsel',
      subtitle: 'Kirim Xtream, M3U, atau EPG langsung dari HP',
      width: '740px',
      html,
      actions: [
        { label: 'Kode Baru', value: 'new' },
        { label: 'Ubah Server QR', value: 'server' },
        { label: 'Tutup', value: null },
      ],
      onMount: el => startPoll(el),
    }).then(async val => {
      closed = true;
      stop();
      if (val === 'new') { genCode(); return open(rootAfter); }
      if (val === 'server') {
        const nextUrl = await UI.prompt({
          title: 'Server Cloudflare Worker QR',
          label: 'URL Worker',
          value: workerUrl(),
          placeholder: DEFAULT_WORKER,
        });
        if (nextUrl && /^https?:\/\//i.test(nextUrl.trim())) {
          Store.setSetting('qrWorkerUrl', cleanUrl(nextUrl));
          UI.toast('URL Worker QR disimpan');
        }
        return open(rootAfter);
      }
      return val;
    });
  }
  return { open, stop, workerUrl, DEFAULT_WORKER };
})();
window.QrLogin = QrLogin;;


/* js/player.js */
const Player = (() => {
  const root = () => document.getElementById('player');
  const $ = sel => root().querySelector(sel);
  let backend = null;
  let current = null;
  let list = [];            // konteks daftar untuk zapping
  let listIndex = -1;
  let active = false;
  let overlayTimer = null;
  let hideTimer = null;
  let retryCount = 0;
  let starting = false;
  let lastTick = 0;
  let progressMark = 0;
  let playGen = 0;          // penanda sesi putar; callback sesi lama diabaikan
  let volume = Store.state.settings.volume;
  let muted = !!Store.state.settings.muted;
  const REFS = {};
  let epgOpen = false;
  let epgBrowse = null;     // channel yang jadwalnya sedang dilihat
  let trkOpen = false;
  let numBuf = '';
  let numTimer = null;
  let subsOn = false;
  let textSel = -1;
  let audioSel = -1;
  let userPicked = false;
  let subTimer = null;
  let lastTuning = [];
  let clockTimer = null;
  let infoTimer = null;
  let audioInitDone = false;
  const BUFFER_PROFILES = {
    fast:   { label: 'Cepat',  note: 'Mulai cepat (4 dtk), buffer lanjut aman (10 dtk)', play: 4,  resume: 10, timeout: 25, prepareMs: 20000 },
    normal: { label: 'Normal', note: 'Bawaan TV, paling stabil untuk nonton lama',       play: 0,  resume: 0,  timeout: 30, prepareMs: 25000 },
    stable: { label: 'Stabil', note: 'Buffer besar; lebih lama mulai tapi minim tersendat', play: 12, resume: 18, timeout: 40, prepareMs: 40000 },
  };
  const QUALITIES = {
    lowest:  { label: 'Terendah',  value: 'LOWEST',  note: 'Mulai cepat lalu naik sendiri; hemat kuota' },
    average: { label: 'Otomatis',  value: 'AVERAGE', note: 'Bawaan TV' },
    highest: { label: 'Tertinggi', value: 'HIGHEST', note: 'Langsung kualitas terbaik; butuh koneksi kuat' },
  };
  const LANGS = [
    ['id', 'Indonesia', ['id', 'ind', 'in']], ['en', 'English', ['en', 'eng']],
    ['ja', 'Jepang', ['ja', 'jpn']], ['ko', 'Korea', ['ko', 'kor']],
    ['zh', 'Mandarin', ['zh', 'zho', 'chi', 'cmn']], ['ar', 'Arab', ['ar', 'ara']],
    ['hi', 'Hindi', ['hi', 'hin']], ['ms', 'Melayu', ['ms', 'msa', 'may']],
    ['th', 'Thai', ['th', 'tha']], ['es', 'Spanyol', ['es', 'spa']],
    ['fr', 'Prancis', ['fr', 'fra', 'fre']], ['de', 'Jerman', ['de', 'deu', 'ger']],
    ['pt', 'Portugis', ['pt', 'por']], ['ru', 'Rusia', ['ru', 'rus']],
    ['tr', 'Turki', ['tr', 'tur']], ['it', 'Italia', ['it', 'ita']],
    ['nl', 'Belanda', ['nl', 'nld', 'dut']], ['vi', 'Vietnam', ['vi', 'vie']],
    ['tl', 'Filipino', ['tl', 'fil', 'tgl']],
  ];
  function langKey(code) {
    const c = String(code || '').toLowerCase().trim().split(/[-_]/)[0];
    if (!c || c === 'und' || c === 'unk' || c === 'mis' || c === 'zxx') return '';
    const hit = LANGS.find(l => l[2].includes(c));
    return hit ? hit[0] : c;
  }
  function langName(code) {
    const key = langKey(code);
    if (!key) return '';
    const hit = LANGS.find(l => l[0] === key);
    return hit ? hit[1] : key.toUpperCase();
  }
  /** Baca satu field dari extra_info AVPlay (string JSON, kadang JSON longgar). */
  function kv(extra, key) {
    if (extra == null) return '';
    if (typeof extra === 'object') return extra[key] != null ? String(extra[key]) : '';
    const text = String(extra);
    try {
      const obj = JSON.parse(text);
      if (obj && obj[key] != null) return String(obj[key]);
    } catch (e) { /* lanjut ke regex */ }
    const m = new RegExp(`"?${key}"?\\s*[:=]\\s*"?([^",}]*)`, 'i').exec(text);
    return m ? m[1].trim() : '';
  }
  function AvBackend() {
    const av = webapis.avplay;
    let listener = {};
    /** Setiap pengaturan dicoba sendiri-sendiri: model TV lama boleh menolak sebagian. */
    function tune({ userAgent, profile, quality }) {
      const applied = [];
      const attempt = (label, fn) => {
        try { fn(); applied.push(label); }
        catch (e) { console.warn('[Player] pengaturan ditolak TV:', label, e && e.message); }
      };
      if (userAgent) attempt('USER_AGENT', () => av.setStreamingProperty('USER_AGENT', userAgent));
      attempt(`STARTBITRATE=${quality}`, () => av.setStreamingProperty('ADAPTIVE_INFO', `STARTBITRATE=${quality}`));
      if (profile.play) {
        attempt(`buffer ${profile.play}/${profile.resume}s`, () => {
          av.setBufferingParam('PLAYER_BUFFER_FOR_PLAY', 'PLAYER_BUFFER_SIZE_IN_SECOND', profile.play);
          av.setBufferingParam('PLAYER_BUFFER_FOR_RESUME', 'PLAYER_BUFFER_SIZE_IN_SECOND', profile.resume);
        });
      }
      attempt(`timeout ${profile.timeout}s`, () => av.setTimeoutForBuffering(profile.timeout));
      return applied;
    }
    return {
      name: 'AVPlay',
      open(url, opts = {}) {
        av.open(url);
        av.setDisplayRect(0, 0, window.innerWidth, window.innerHeight);
        av.setListener({
          onbufferingstart: () => listener.onbuffering && listener.onbuffering(true),
          onbufferingprogress: pct => listener.onprogress && listener.onprogress(pct),
          onbufferingcomplete: () => listener.onbuffering && listener.onbuffering(false),
          oncurrentplaytime: ms => listener.ontime && listener.ontime(ms / 1000),
          onstreamcompleted: () => listener.onended && listener.onended(),
          onerror: (code, msg) => listener.onerror && listener.onerror(code, msg),
          onevent: (type, data) => listener.onevent && listener.onevent(type, data),
          onsubtitlechange: (duration, text) => listener.onsubtitle && listener.onsubtitle(duration, text),
        });
        lastTuning = tune({
          userAgent: opts.userAgent || '',
          profile: opts.profile || BUFFER_PROFILES.normal,
          quality: opts.quality || 'AVERAGE',
        });
      },
      prepare: (timeoutMs = 22000) => new Promise((resolve, reject) => {
        let settled = false;
        const done = fn => value => { if (settled) return; settled = true; clearTimeout(timer); fn(value); };
        const timer = setTimeout(() => done(reject)(new Error('Server tidak merespons (prepare timeout)')), timeoutMs);
        try {
          av.prepareAsync(done(resolve), err => done(reject)(
            new Error(`Prepare gagal (${err && err.code ? err.code : '?'})`)
          ));
        } catch (e) { done(reject)(e); }
      }),
      play: () => av.play(),
      pause: () => av.pause(),
      stop: () => { try { av.stop(); } catch (e) { /* ignore */ } },
      close: () => {
        try { av.close(); } catch (e) { /* ignore */ }
      },
      seek: sec => { try { av.seekTo(Math.max(0, Math.round(sec * 1000))); } catch (e) { /* ignore */ } },
      time: () => { try { return av.getCurrentTime() / 1000; } catch (e) { return 0; } },
      duration: () => { try { return av.getDuration() / 1000; } catch (e) { return 0; } },
      state: () => { try { return av.getState(); } catch (e) { return 'IDLE'; } },
      aspect(mode) {
        try {
          const map = {
            fit: 'PLAYER_DISPLAY_MODE_LETTER_BOX',
            fill: 'PLAYER_DISPLAY_MODE_CROPPED_FULL',
            '16:9': 'PLAYER_DISPLAY_MODE_LETTER_BOX',
            '4:3': 'PLAYER_DISPLAY_MODE_LETTER_BOX',
          };
          av.setDisplayMethod(map[mode] || 'PLAYER_DISPLAY_MODE_LETTER_BOX');
        } catch (e) { /* ignore */ }
      },
      /** Daftar trek audio & teks. Hanya valid saat state READY/PLAYING/PAUSED. */
      tracks() {
        const out = { supported: true, audio: [], text: [], currentAudio: -1 };
        try {
          const all = av.getTotalTrackInfo() || [];
          all.forEach(t => {
            if (!t) return;
            const lang = kv(t.extra_info, 'track_lang') || kv(t.extra_info, 'language');
            const entry = { index: Number(t.index), lang: langKey(lang), name: langName(lang) };
            if (t.type === 'AUDIO') {
              entry.codec = kv(t.extra_info, 'fourCC');
              entry.channels = kv(t.extra_info, 'channels');
              out.audio.push(entry);
            } else if (t.type === 'TEXT') {
              out.text.push(entry);
            }
          });
          const cur = (av.getCurrentStreamInfo() || []).find(c => c && c.type === 'AUDIO');
          if (cur) out.currentAudio = Number(cur.index);
        } catch (e) { console.warn('[Player] gagal membaca trek:', e && e.message); }
        return out;
      },
      selectTrack(type, index) {
        try { av.setSelectTrack(type, index); return true; }
        catch (e) { console.warn('[Player] gagal pilih trek:', type, index, e && e.message); return false; }
      },
      setSubtitles(on) { try { av.setSilentSubtitle(!on); } catch (e) { /* ignore */ } },
      streamInfo() {
        const out = { backend: 'AVPlay', width: '', height: '', fps: '', bitrate: '', buffer: '', dropped: '', codec: '' };
        try {
          const all = av.getCurrentStreamInfo() || [];
          const video = all.find(t => t && t.type === 'VIDEO');
          if (video) {
            const extra = video.extra_info;
            out.width = kv(extra, 'width');
            out.height = kv(extra, 'height');
            out.fps = kv(extra, 'framerate') || kv(extra, 'frame_rate') || kv(extra, 'fps');
            out.bitrate = kv(extra, 'bitrate');
            out.codec = kv(extra, 'fourCC') || kv(extra, 'codec');
          }
          if (typeof av.getBufferedTimeRange === 'function') {
            const range = av.getBufferedTimeRange();
            if (range) {
              const end = Number(range.end != null ? range.end : range.endTime);
              const cur = Number(av.getCurrentTime ? av.getCurrentTime() : 0) / 1000;
              if (isFinite(end)) out.buffer = Math.max(0, end - cur).toFixed(1);
            }
          }
        } catch (e) { /* info hanya pelengkap */ }
        return out;
      },
      on(fn, cb) { listener['on' + fn] = cb; },
    };
  }
  function Html5Backend() {
    let video = null;
    let listener = {};
    let lastQuality = null;
    let lastQualityAt = 0;
    return {
      name: 'HTML5',
      open(url) {
        video = document.createElement('video');
        video.className = 'player-video-el';
        video.playsInline = true;
        video.preload = 'auto';
        video.src = url;
        document.getElementById('player-stage').appendChild(video);
        video.addEventListener('waiting', () => listener.onbuffering && listener.onbuffering(true));
        video.addEventListener('playing', () => listener.onbuffering && listener.onbuffering(false));
        video.addEventListener('timeupdate', () => listener.ontime && listener.ontime(video.currentTime));
        video.addEventListener('ended', () => listener.onended && listener.onended());
        video.addEventListener('error', () => {
          const code = video.error ? video.error.code : 0;
          const text = video.error && video.error.message ? video.error.message : 'Video tidak bisa diputar';
          listener.onerror && listener.onerror(code, text);
        });
      },
      prepare: () => Promise.resolve(),
      play: () => video.play(),
      pause: () => video.pause(),
      stop: () => { try { video.pause(); } catch (e) { /* ignore */ } },
      close: () => { try { video.removeAttribute('src'); video.load(); video.remove(); } catch (e) { /* ignore */ } },
      seek: sec => { try { video.currentTime = Math.max(0, sec); } catch (e) { /* ignore */ } },
      time: () => (video ? video.currentTime : 0),
      duration: () => (video && isFinite(video.duration) ? video.duration : 0),
      state: () => (video ? (video.paused ? 'PAUSED' : 'PLAYING') : 'IDLE'),
      aspect(mode) {
        if (!video) return;
        video.style.objectFit = mode === 'fill' ? 'cover' : 'contain';
      },
      tracks: () => ({ supported: false, audio: [], text: [], currentAudio: -1 }),
      selectTrack: () => false,
      setSubtitles() { /* tidak ada trek teks di mode browser */ },
      streamInfo() {
        const out = { backend: 'HTML5', width: '', height: '', fps: '', bitrate: '', buffer: '', dropped: '', codec: '' };
        if (!video) return out;
        out.width = video.videoWidth || '';
        out.height = video.videoHeight || '';
        try {
          if (typeof video.getVideoPlaybackQuality === 'function') {
            const q = video.getVideoPlaybackQuality();
            out.dropped = q.droppedVideoFrames;
            const now = performance.now();
            if (lastQuality && now - lastQualityAt > 500) {
              const frames = q.totalVideoFrames - lastQuality.totalVideoFrames;
              const seconds = (now - lastQualityAt) / 1000;
              if (frames >= 0 && seconds > 0) out.fps = Math.round(frames / seconds);
            }
            lastQuality = q;
            lastQualityAt = now;
          }
          const b = video.buffered;
          const t = video.currentTime;
          let ahead = 0;
          for (let i = 0; i < b.length; i++) {
            if (b.start(i) <= t + 0.3 && b.end(i) >= t) ahead = Math.max(ahead, b.end(i) - t);
          }
          if (ahead > 0) out.buffer = ahead.toFixed(1);
        } catch (e) { /* ignore */ }
        return out;
      },
      on(fn, cb) { listener['on' + fn] = cb; },
    };
  }
  function createBackend() {
    if (typeof webapis !== 'undefined' && webapis.avplay) return AvBackend();
    return Html5Backend();
  }
  function init() {
    REFS.stage = $('#player-stage');
    REFS.loading = $('#player-loading');
    REFS.err = $('#player-error');
    REFS.errMsg = $('#player-error-message');
    REFS.info = $('#player-info');
    REFS.controls = $('#player-controls');
    REFS.title = $('#pi-title');
    REFS.chno = $('#pi-number');
    REFS.group = $('#pi-group');
    REFS.logo = $('#pi-logo');
    REFS.now = $('#pi-now');
    REFS.next = $('#pi-next');
    REFS.bar = $('#pi-progress-bar');
    REFS.clock = $('#pi-clock');
    REFS.topClock = $('#player-clock');
    REFS.streamInfo = $('#stream-info');
    REFS.quality = $('#pi-quality');
    REFS.zap = $('#zap-overlay');
    REFS.zapList = $('#zap-list');
    REFS.vol = $('#volume-indicator');
    REFS.epg = $('#epg-panel');
    REFS.trk = $('#track-panel');
    REFS.sub = $('#subtitle-layer');
    REFS.num = document.getElementById('chno-entry');
    root().addEventListener('click', onClick);
    applyAspect(Store.state.settings.aspect);
    applySubtitleStyle();
    volume = U.clamp(Store.state.settings.volume, 0, 100);
    muted = !!Store.state.settings.muted;
  }
  function markWatched(ch) {
    if (!ch) return;
    const isEpisode = ch.x && ch.x.t === 'ep';
    Store.touchRecent(isEpisode ? ch.x.series : ch.key);
    if (!isEpisode) Store.patchSettings({ lastChannel: ch.key });
  }
  /** Posisi lanjut untuk film/series; channel live selalu mulai dari awal. */
  function resumePosition(ch) {
    if (!ch || (ch.kind !== 'movie' && ch.kind !== 'series')) return 0;
    const prog = Store.getProgress(ch.key);
    if (!prog || prog.pos <= 20) return 0;
    if (prog.dur && prog.pos >= prog.dur - 30) return 0;
    return prog.pos;
  }
  async function open(channel, { contextList = null, startAt = null, silent = false } = {}) {
    if (!channel || !channel.url) return;
    if (Library.isLocked(channel)) {
      const ok = await App.requirePin(`Channel "${channel.title}" terkunci`);
      if (!ok) return;
    }
    current = channel;
    updateClock();
    list = Array.isArray(contextList) && contextList.length ? contextList : [channel];
    listIndex = list.findIndex(c => c.key === channel.key);
    retryCount = 0;
    markWatched(channel);
    App.enterPlayer();
    await startPlayback(startAt, silent);
  }
  /** Pindah ke channel lain dengan tetap menghormati kunci parental. */
  async function switchTo(target, pool = null) {
    if (!target || !target.url) return;
    if (Library.isLocked(target)) {
      const ok = await App.requirePin(`Channel "${target.title}" terkunci`);
      if (!ok) return;
    }
    if (Array.isArray(pool) && pool.length) list = pool;
    closePanels();
    current = target;
    retryCount = 0;
    markWatched(target);
    startPlayback();
  }
  async function startPlayback(startAt = null, silent = false) {
    const gen = ++playGen;
    stopPlayback({ keepOverlay: true });
    closePanels();
    active = true;
    starting = true;
    showLoading(true);
    hideError();
    hideSubtitle();
    subsOn = false; textSel = -1; audioSel = -1; userPicked = false;
    if (!silent) setOverlay(true, { autoHide: false });
    renderInfo();
    updateFavoriteBtn();
    const mine = createBackend();
    backend = mine;
    const own = fn => (...args) => { if (backend === mine && gen === playGen) fn(...args); };
    root().classList.toggle('html5-mode', mine.name === 'HTML5');
    if (mine.name === 'HTML5') {
      showNotice('Mode browser: dukungan stream terbatas (HLS/TS biasanya gagal). Di TV memakai AVPlay.');
    }
    mine.on('buffering', own(b => {
      showLoading(b && !isPlayingReady());
    }));
    mine.on('progress', () => { /* persen buffer tidak ditampilkan */ });
    mine.on('time', own(onTime));
    mine.on('ended', own(onEnded));
    mine.on('error', own((code, msg) => { if (!starting) onError(code, msg); }));
    mine.on('subtitle', own(showSubtitle));
    const settings = Store.state.settings;
    const profile = BUFFER_PROFILES[settings.bufferProfile] || BUFFER_PROFILES.normal;
    const quality = (QUALITIES[settings.startQuality] || QUALITIES.average).value;
    const ua = current.headers && (current.headers['User-Agent'] || current.headers['user-agent']);
    try {
      mine.open(current.url, { userAgent: ua || '', profile, quality });
      await mine.prepare(profile.prepareMs);
      if (gen !== playGen) return;
      await mine.play();
      if (gen !== playGen) return;
      starting = false;
      showLoading(false);
      applyAspect(settings.aspect);
      if (!audioInitDone) {
        audioInitDone = true;
        setVolume(volume, { persist: false });
        setMuted(muted, { persist: false });
      }
      const seekTo = startAt != null ? startAt : resumePosition(current);
      if (seekTo > 0) {
        setTimeout(() => { if (gen === playGen) { try { mine.seek(seekTo); } catch (e) { /* ignore */ } } }, 600);
        toast(`Melanjutkan dari ${U.fmtClock(seekTo)}`);
      }
      scheduleOverlayHide();
      setTimeout(() => {
        if (gen !== playGen || !active) return;
        scheduleTrackPrefs(gen);
        App.renderPlayerContext(current);
      }, 800);
    } catch (err) {
      if (gen !== playGen) return;
      starting = false;
      onError('prepare', err && err.message ? err.message : 'Stream tidak bisa disiapkan');
    }
  }
  function isPlayingReady() {
    try { return backend && backend.state() === 'PLAYING'; } catch (e) { return false; }
  }
  function stopPlayback({ keepOverlay = false } = {}) {
    clearTimeout(overlayTimer);
    clearTimeout(hideTimer);
    if (backend) {
      try { backend.stop(); } catch (e) { /* ignore */ }
      try { backend.close(); } catch (e) { /* ignore */ }
      backend = null;
    }
    if (!keepOverlay) {
      active = false;
      playGen++;
      showLoading(false);
    }
  }
  function close() {
    saveProgress(true);
    cancelNumber();
    stopPlayback();
    closePanels();
    closeZap();
    hideSubtitle();
    hideError(true);
    toggleStreamInfo(false);
    setOverlay(false);
    App.exitPlayer();
    current = null;
    active = false;
    root().classList.remove('html5-mode');
  }
  function onEnded() {
    saveProgress(true);
    if (current && current.kind === 'live') {
      const gen = playGen;
      const settings = Store.state.settings;
      const configured = Number(settings.retryCount);
      const liveMax = Math.max(Number.isFinite(configured) ? Math.floor(configured) : 2, 5);
      if (settings.autoReconnect && retryCount < liveMax) {
        retryCount++;
        showLoading(true, `Menyambung ulang (${retryCount}/${liveMax})…`);
        const waitMs = Math.min(1500 + (retryCount - 1) * 500, 4000);
        setTimeout(() => { if (active && gen === playGen) startPlayback(null, true); }, waitMs);
        return;
      }
      onError('stream-ended', 'Stream Live TV berakhir atau terputus');
      return;
    }
    if (current) {
      const idx = list.findIndex(c => c.key === current.key);
      if (current.x && current.x.t === 'ep' && idx >= 0 && idx < list.length - 1) {
        toast('Episode berikutnya…');
        switchTo(list[idx + 1]);
        return;
      }
      toast('Selesai diputar');
      close();
    }
  }
  function onError(code, message) {
    starting = false;
    showLoading(false);
    const gen = playGen;
    const settings = Store.state.settings;
    const configuredRetries = Number(settings.retryCount);
    const maxRetries = Number.isFinite(configuredRetries)
      ? Math.max(0, Math.floor(configuredRetries))
      : 2;
    if (settings.autoReconnect && retryCount < maxRetries) {
      retryCount++;
      showLoading(true, `Mencoba ulang (${retryCount}/${maxRetries})…`);
      setTimeout(() => { if (active && gen === playGen) startPlayback(); }, 1800 * retryCount);
      return;
    }
    const hint = backend && backend.name === 'AVPlay'
      ? 'Server menolak, stream mati, atau format tidak didukung.'
      : 'Di browser, HLS/TS umumnya tidak didukung. Uji di TV.';
    showError(`Tidak bisa memutar "${current ? current.title : 'stream'}".`, `${message || 'Kesalahan stream'} — ${hint} (kode ${code || '?'})`);
  }
  function setOverlay(show, { autoHide = true } = {}) {
    const el = root();
    if (!el) return;
    el.classList.toggle('overlay-on', show);
    if (show) {
      renderInfo();
      if (Focus.getScope() !== REFS.controls) Focus.push(REFS.controls);
      if (autoHide) scheduleOverlayHide();
    } else {
      if (Focus.getScope() === REFS.controls) Focus.pop();
      clearTimeout(overlayTimer);
    }
    el.classList.toggle('sub-raised', show);
  }
  function scheduleOverlayHide() {
    clearTimeout(overlayTimer);
    overlayTimer = setTimeout(() => {
      if (starting || UI.isOpen() || !active || epgOpen || trkOpen) return;
      if (Focus.getScope() === REFS.controls) setOverlay(false);
    }, 6000);
  }
  function toggleOverlay() {
    const on = root().classList.contains('overlay-on');
    setOverlay(!on);
    if (!on) scheduleOverlayHide();
  }
  function showLoading(show, text = 'Memuat siaran…') {
    if (!REFS.loading) return;
    REFS.loading.classList.toggle('hidden', !show);
    const label = REFS.loading.querySelector('.loading-text');
    if (label) label.textContent = text;
  }
  function showError(title, message) {
    setOverlay(false);
    REFS.err.classList.remove('hidden');
    REFS.err.querySelector('h3').textContent = title;
    REFS.errMsg.textContent = message;
    Focus.push(REFS.err);
    const retry = REFS.err.querySelector('[data-player-action="retry"]');
    if (retry) Focus.focus(retry, { scroll: false });
  }
  function hideError(force = false) {
    if (Focus.getScope() === REFS.err) Focus.pop();
    REFS.err.classList.add('hidden');
  }
  function showNotice(message) {
    const node = document.createElement('div');
    node.className = 'player-notice';
    node.textContent = message;
    root().appendChild(node);
    setTimeout(() => node.classList.add('out'), 5000);
    setTimeout(() => node.remove(), 5600);
  }
  function renderInfo() {
    if (!current) return;
    REFS.title.textContent = current.title;
    REFS.chno.textContent = current.chno ? String(current.chno) : '';
    REFS.chno.classList.toggle('hidden', !current.chno);
    if (REFS.group) {
      REFS.group.textContent = current.group ? String(current.group) : '';
      REFS.group.classList.toggle('hidden', !current.group);
    }
    if (current.logo) {
      REFS.logo.innerHTML = `<img src="${U.escapeHtml(current.logo)}" alt="" onerror="this.parentNode.classList.add('no-logo');this.remove()">`;
      REFS.logo.classList.remove('no-logo');
    } else {
      REFS.logo.innerHTML = `<span class="ph" style="background:${U.colorFor(current.title)}">${U.escapeHtml(U.initials(current.title))}</span>`;
    }
    const { now, next } = EPG.nowNext(current.key);
    if (now) {
      REFS.now.innerHTML = `<span class="pi-now-title">${U.escapeHtml(now.t)}</span>
        <span class="pi-now-time">${U.fmtTime(new Date(now.s))}–${U.fmtTime(new Date(now.e))}</span>`;
      const pct = U.clamp(((Date.now() - now.s) / Math.max(1, now.e - now.s)) * 100, 0, 100);
      REFS.bar.style.width = `${pct}%`;
      REFS.next.textContent = next ? `Selanjutnya: ${next.t} (${U.fmtTime(new Date(next.s))})` : '';
    } else {
      REFS.now.innerHTML = `<span class="pi-now-title">${EPG.statusFor(current.key) === 'none' ? 'EPG belum diatur' : 'Tidak ada info program'}</span>`;
      REFS.bar.style.width = '0%';
      REFS.next.textContent = '';
    }
    updateClock();
    REFS.quality.textContent = backend ? backend.name : '';
  }
  function onTime(sec) {
    const now = Date.now();
    if (now - lastTick < 500) return;
    lastTick = now;
    if (current) {
      const { now: prog } = EPG.nowNext(current.key);
      if (prog) {
        const pct = U.clamp(((now - prog.s) / Math.max(1, prog.e - prog.s)) * 100, 0, 100);
        if (REFS.bar) REFS.bar.style.width = `${pct}%`;
      }
    }
    if (retryCount > 0 && sec > 30) retryCount = 0;
    if (current && current.kind !== 'live' && now - progressMark > 10000) {
      progressMark = now;
      saveProgress();
    }
  }
  function saveProgress(force = false) {
    if (!current || current.kind === 'live' || !backend) return;
    try {
      const pos = backend.time();
      const dur = backend.duration();
      if (pos > 5 && (!dur || pos < dur - 15)) Store.setProgress(current.key, pos, dur);
      else if (force) Store.clearProgress(current.key);
    } catch (e) { /* ignore */ }
  }
  function togglePlay() {
    if (!backend) return;
    try {
      if (backend.state() === 'PLAYING') { backend.pause(); toast('Jeda'); }
      else { backend.play(); toast('Lanjut'); }
    } catch (e) { /* ignore */ }
    scheduleOverlayHide();
  }
  function zap(direction) {
    if (list.length < 2) return;
    let idx = list.findIndex(c => current && c.key === current.key);
    if (idx < 0) idx = 0;
    for (let i = 0; i < list.length; i++) {
      idx = (idx + direction + list.length) % list.length;
      if (list[idx].url) break;
    }
    switchTo(list[idx]);
  }
  function changeVolume(delta) {
    setVolume(U.clamp(volume + delta, 0, 100));
    showVolume();
    scheduleOverlayHide();
  }
  function setVolume(value, { persist = true } = {}) {
    volume = U.clamp(Math.round(value), 0, 100);
    try {
      if (typeof tizen !== 'undefined' && tizen.tvaudiocontrol) tizen.tvaudiocontrol.setVolume(volume);
    } catch (e) { /* ignore */ }
    if (backend && backend.name === 'HTML5') {
      const v = document.querySelector('.player-video-el');
      if (v) v.volume = volume / 100;
    }
    if (persist) Store.patchSettings({ volume });
  }
  function setMuted(value, { persist = true } = {}) {
    muted = !!value;
    try {
      if (typeof tizen !== 'undefined' && tizen.tvaudiocontrol) tizen.tvaudiocontrol.setMute(muted);
    } catch (e) { /* ignore */ }
    if (backend && backend.name === 'HTML5') {
      const v = document.querySelector('.player-video-el');
      if (v) v.muted = muted;
    }
    if (persist) Store.patchSettings({ muted });
    const btn = $('#btn-mute');
    if (btn) btn.classList.toggle('is-on', muted);
  }
  function showVolume() {
    const el = REFS.vol;
    if (!el) return;
    el.classList.add('show');
    el.innerHTML = `${V.icon(muted ? 'mute' : 'volume')} <span>${muted ? 'Bisu' : volume}</span>`;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => el.classList.remove('show'), 1600);
  }
  function applyAspect(mode) {
    if (backend) backend.aspect(mode);
    root() && root().setAttribute('data-aspect', mode || 'fit');
  }
  /** Jadwal sekarang + berikutnya untuk satu baris daftar channel. */
  function zapSchedule(ch) {
    const info = EPG.nowNext(ch.key);
    if (!info.now) {
      const st = EPG.statusFor(ch.key);
      const text = st === 'none' ? 'EPG belum diatur'
        : st === 'unmapped' ? 'EPG tidak tersedia'
        : st === 'updating' ? 'EPG memperbarui…'
        : 'Tanpa info program';
      return `<span class="zap-now is-empty">${U.escapeHtml(text)}</span>`;
    }
    const pct = U.clamp(((Date.now() - info.now.s) / Math.max(1, info.now.e - info.now.s)) * 100, 0, 100);
    const nextLine = info.next
      ? `<span class="zap-next">Berikutnya ${U.fmtTime(new Date(info.next.s))} · ${U.escapeHtml(info.next.t)}</span>`
      : '';
    return `
      <span class="zap-now">
        <i class="zap-dot"></i>
        <span class="zap-now-time">${U.fmtTime(new Date(info.now.s))}–${U.fmtTime(new Date(info.now.e))}</span>
        <span class="zap-now-title">${U.escapeHtml(info.now.t)}</span>
        <span class="zap-bar"><i style="width:${pct}%"></i></span>
      </span>${nextLine}`;
  }
  function openGroups() {
    if (typeof Library === 'undefined') return;
    closeZap(); closeEpg(); closeTracks();
    const allLive = (Library.filter ? Library.filter({ kind: 'live' }) : Library.all()) || [];
    const favs = (Library.favorites ? Library.favorites() : []) || [];
    const rawGroups = (Library.groups ? Library.groups({ kind: 'live' }) : []) || [];
    const items = [
      { label: 'Semua channel', value: '__ALL__', note: allLive.length + ' channel' },
    ];
    if (favs.length) {
      items.push({ label: '★ Favorit', value: '__FAV__', note: favs.length + ' channel' });
    }
    rawGroups.forEach(g => {
      const name = typeof g === 'string' ? g : g.name;
      const cnt = typeof g === 'object' && g.count != null ? g.count : '';
      if (name) items.push({ label: name, value: name, note: cnt !== '' ? (cnt + ' channel') : '' });
    });
    UI.choice({
      title: 'Grup Channel',
      subtitle: 'Ganti kategori tanpa keluar ke menu utama',
      width: '540px',
      items,
    }).then(choice => {
      if (!choice) return;
      let nextList = [];
      let label = choice;
      if (choice === '__ALL__') {
        nextList = allLive.slice();
        label = 'Semua channel';
      } else if (choice === '__FAV__') {
        nextList = favs.slice();
        label = 'Favorit';
      } else {
        nextList = (Library.groupChannels ? Library.groupChannels(choice) : allLive.filter(c => c.group === choice)) || [];
      }
      if (!nextList.length) {
        toast('Grup "' + label + '" kosong');
        return;
      }
      list = nextList;
      const curIdx = current ? list.findIndex(c => c.key === current.key) : -1;
      index = curIdx >= 0 ? curIdx : 0;
      toast('Grup: ' + label + ' (' + list.length + ' channel)');
      openZap();
    });
  }
  function openZap() {
    if (!list.length) return;
    closeEpg(); closeTracks();
    const recents = (window.Library && Library.recent ? Library.recent() : [])
      .filter(ch => ch && (!current || ch.key !== current.key) && list.some(x => x.key === ch.key))
      .slice(0, 5);
    const recentHtml = recents.length
      ? `<div class="zap-sec-label">Terakhir ditonton</div>` + recents.map((ch, idx) => `
      <button class="zap-item zap-recent"
        data-focusable="true" data-zap-key="${U.escapeHtml(ch.key)}" data-focus-id="zap-rec-${idx}">
        <span class="zap-no">${ch.chno || ''}</span>
        <span class="zap-logo">${ch.logo ? `<img src="${U.escapeHtml(ch.logo)}" alt="">` : U.escapeHtml(U.initials(ch.title))}</span>
        <span class="zap-body">
          <span class="zap-name">${U.escapeHtml(ch.title)}</span>
          ${zapSchedule(ch)}
        </span>
      </button>`).join('') + `<div class="zap-sec-label">Semua channel</div>`
      : '';
    REFS.zapList.innerHTML = recentHtml + list.map((ch, i) => `
      <button class="zap-item ${current && ch.key === current.key ? 'is-current' : ''}"
        data-focusable="true" data-zap-key="${U.escapeHtml(ch.key)}" data-focus-id="zap-${i}">
        <span class="zap-no">${ch.chno || ''}</span>
        <span class="zap-logo">${ch.logo ? `<img src="${U.escapeHtml(ch.logo)}" alt="">` : U.escapeHtml(U.initials(ch.title))}</span>
        <span class="zap-body">
          <span class="zap-name">${U.escapeHtml(ch.title)}</span>
          ${zapSchedule(ch)}
        </span>
      </button>`).join('');
    REFS.zap.classList.remove('hidden');
    Focus.push(REFS.zapList);
    const cur = REFS.zapList.querySelector('.is-current');
    if (cur) Focus.focus(cur);
    clearTimeout(overlayTimer);
  }
  function closeZap() {
    if (!REFS.zap || REFS.zap.classList.contains('hidden')) return;
    REFS.zap.classList.add('hidden');
    if (Focus.getScope() === REFS.zapList) Focus.pop();
    if (active) scheduleOverlayHide();
  }
  function pickZap(key) {
    const target = list.find(c => c.key === key);
    if (!target) return;
    closeZap();
    if (current && target.key === current.key) return;
    switchTo(target);
  }
  const livePool = () => Library.filter({ kind: 'live', sort: 'number' });
  function resolveNumber(n) {
    const inContext = active ? list.find(c => c.kind === 'live' && c.url && c.chno === n) : null;
    return inContext || livePool().find(c => c.chno === n) || null;
  }
  function renderNumber() {
    if (!REFS.num) return;
    const n = parseInt(numBuf, 10);
    const ch = numBuf ? resolveNumber(n) : null;
    REFS.num.querySelector('.chno-num').textContent = numBuf;
    REFS.num.querySelector('.chno-name').textContent = ch ? ch.title : 'Tidak ada channel';
    REFS.num.classList.toggle('is-miss', !ch);
    REFS.num.classList.remove('hidden');
  }
  function numberKey(digit) {
    if (UI.isOpen() || !/^\d$/.test(String(digit))) return;
    clearTimeout(numTimer);
    if (numBuf.length >= 4) numBuf = '';
    numBuf += String(digit);
    renderNumber();
    if (numBuf.length >= 4) { commitNumber(); return; }
    numTimer = setTimeout(commitNumber, 1800);
  }
  function commitNumber() {
    clearTimeout(numTimer);
    const buf = numBuf;
    cancelNumber();
    if (!buf) return;
    const n = parseInt(buf, 10);
    const ch = resolveNumber(n);
    if (!ch) { toast(`Channel ${n} tidak ada`); return; }
    if (active) {
      if (current && ch.key === current.key) return;
      switchTo(ch, list.some(c => c.key === ch.key) ? null : livePool());
    } else {
      open(ch, { contextList: livePool() });
    }
  }
  function cancelNumber() {
    clearTimeout(numTimer);
    numBuf = '';
    if (REFS.num) REFS.num.classList.add('hidden');
  }
  const hasNumberEntry = () => numBuf.length > 0;
  function closePanels() {
    closeEpg();
    closeTracks();
  }
  function focusAfterRender(panel, preferred) {
    const el = (preferred && panel.querySelector(preferred)) || panel.querySelector('[data-focusable="true"]');
    if (el) Focus.focus(el, { force: true });
  }
  const epgPool = () => {
    const live = list.filter(c => c.kind === 'live' && c.url);
    return live.length ? live : (current ? [current] : []);
  };
  function dayLabel(ms) {
    const key = U.dayKey(new Date(ms));
    if (key === U.dayKey(new Date())) return 'Hari ini';
    if (key === U.dayKey(new Date(Date.now() + 86400000))) return 'Besok';
    return U.fmtDate(new Date(ms));
  }
  function renderEpg() {
    const ch = epgBrowse;
    if (!ch) return;
    const pool = epgPool();
    const pos = pool.findIndex(c => c.key === ch.key);
    const isOther = !current || ch.key !== current.key;
    const now = Date.now();
    const status = EPG.statusFor(ch.key);
    const all = EPG.programsFor(ch.key) || [];
    const programs = all.filter(p => p.e > now && p.s < now + 30 * 3600000).slice(0, 40);
    let body = '';
    if (!programs.length) {
      const msg = status === 'none' ? 'Belum ada sumber EPG. Tambahkan di Pengaturan › Sumber EPG.'
        : status === 'unmapped' ? 'Channel ini belum terpetakan ke data EPG.'
          : status === 'updating' ? 'EPG sedang diperbarui…'
            : 'Tidak ada jadwal ke depan untuk channel ini.';
      body = `<div class="side-empty">${U.escapeHtml(msg)}</div>`;
    } else {
      let lastDay = '';
      body = programs.map(p => {
        const label = dayLabel(p.s < now ? now : p.s);
        const head = label !== lastDay ? `<div class="side-day">${U.escapeHtml(label)}</div>` : '';
        lastDay = label;
        const live = p.s <= now && now < p.e;
        const pct = live ? U.clamp(((now - p.s) / Math.max(1, p.e - p.s)) * 100, 0, 100) : 0;
        return `${head}
          <button class="side-item epg-item ${live ? 'is-now' : ''}" data-focusable="true" data-epg-item="1">
            <span class="epg-time">${U.fmtTime(new Date(p.s))}<small>${U.fmtTime(new Date(p.e))}</small></span>
            <span class="epg-main">
              <span class="epg-title">${U.escapeHtml(p.t)}${live ? ' <span class="badge badge-info">Sekarang</span>' : ''}</span>
              ${live ? `<span class="epg-bar"><i style="width:${pct}%"></i></span>` : ''}
              ${p.d ? `<span class="epg-desc">${U.escapeHtml(p.d)}</span>` : ''}
            </span>
          </button>`;
      }).join('');
    }
    REFS.epg.innerHTML = `
      <div class="side-head">
        <div class="side-nav">
          <button class="side-arrow" data-focusable="true" data-epg-nav="-1" aria-label="Channel sebelumnya">‹</button>
          <div class="side-title">
            <h2>${ch.chno ? `<span class="side-no">${ch.chno}</span>` : ''}${U.escapeHtml(ch.title)}</h2>
            <p>Jadwal siaran${pool.length > 1 && pos >= 0 ? ` · ${pos + 1} dari ${pool.length}` : ''}</p>
          </div>
          <button class="side-arrow" data-focusable="true" data-epg-nav="1" aria-label="Channel berikutnya">›</button>
          <button class="side-close" data-focusable="true" data-epg-close="1" aria-label="Tutup">✕</button>
        </div>
        ${isOther
          ? '<button class="btn btn-primary btn-sm side-watch" data-focusable="true" data-epg-watch="1">▶ Tonton channel ini</button>'
          : '<div class="side-playing">● Sedang ditonton</div>'}
        <p class="side-hint">◀ ▶ ganti channel · ▲ ▼ gulir · OK perluas deskripsi · RETURN tutup</p>
      </div>
      <div class="side-body">${body}</div>`;
  }
  function openEpg() {
    if (!current || epgOpen) return;
    closeZap(); closeTracks();
    setOverlay(false);
    epgBrowse = current;
    renderEpg();
    REFS.epg.classList.remove('hidden');
    epgOpen = true;
    Focus.push(REFS.epg, { autoFocus: false });
    focusAfterRender(REFS.epg, '.epg-item.is-now, .epg-item');
    clearTimeout(overlayTimer);
  }
  function closeEpg() {
    if (!epgOpen) return;
    epgOpen = false;
    epgBrowse = null;
    REFS.epg.classList.add('hidden');
    if (Focus.getScope() === REFS.epg) Focus.pop();
    if (active) scheduleOverlayHide();
  }
  function epgStep(dir) {
    const pool = epgPool();
    if (pool.length < 2 || !epgBrowse) return;
    let idx = pool.findIndex(c => c.key === epgBrowse.key);
    if (idx < 0) idx = 0;
    epgBrowse = pool[(idx + dir + pool.length) % pool.length];
    renderEpg();
    focusAfterRender(REFS.epg, '[data-epg-watch], .epg-item.is-now, .epg-item');
  }
  function trackLabel(kind, t, n) {
    const base = t.name || (kind === 'AUDIO' ? `Audio ${n + 1}` : `Teks ${n + 1}`);
    if (kind !== 'AUDIO') return { label: base, note: '' };
    const ch = { 1: 'Mono', 2: 'Stereo', 6: '5.1', 8: '7.1' }[Number(t.channels)] || '';
    const codec = t.codec && t.codec.length <= 6 ? t.codec.toUpperCase() : '';
    return { label: base, note: [codec, ch].filter(Boolean).join(' · ') };
  }
  function trackItem(type, index, label, note, selected) {
    return `<button class="side-item ${selected ? 'is-current' : ''}" data-focusable="true"
      data-track-type="${type}" data-track-index="${index}">
      <span class="side-check">${selected ? '✓' : ''}</span>
      <span class="side-label">${U.escapeHtml(label)}</span>
      <span class="side-note">${U.escapeHtml(note)}</span>
    </button>`;
  }
  function renderTracks() {
    if (!backend) return;
    const info = backend.tracks();
    const curAudio = audioSel >= 0 ? audioSel : info.currentAudio;
    const audioHtml = info.audio.length
      ? info.audio.map((t, i) => {
        const { label, note } = trackLabel('AUDIO', t, i);
        return trackItem('AUDIO', t.index, label, note, t.index === curAudio);
      }).join('')
      : '<div class="side-empty">Stream ini hanya punya satu jalur audio.</div>';
    const textHtml = trackItem('TEXT', -1, 'Mati', '', !subsOn)
      + (info.text.length
        ? info.text.map((t, i) => {
          const { label } = trackLabel('TEXT', t, i);
          return trackItem('TEXT', t.index, label, '', subsOn && t.index === textSel);
        }).join('')
        : '<div class="side-empty">Tidak ada subtitle di stream ini.</div>');
    REFS.trk.innerHTML = `
      <div class="side-head">
        <div class="side-nav">
          <div class="side-title"><h2>Audio &amp; Teks</h2><p>Pilihan disimpan sebagai bahasa utama</p></div>
          <button class="side-close" data-focusable="true" data-track-close="1" aria-label="Tutup">✕</button>
        </div>
      </div>
      <div class="side-body">
        <div class="side-day">Audio</div>${audioHtml}
        <div class="side-day">Subtitle</div>${textHtml}
      </div>`;
  }
  function openTracks() {
    if (!active || !backend || trkOpen) return;
    const info = backend.tracks();
    if (!info.supported) { toast('Pilihan audio/subtitle hanya tersedia di TV (AVPlay)'); return; }
    if (starting) { toast('Tunggu sampai siaran mulai'); return; }
    if (!info.audio.length && !info.text.length) { toast('Stream ini tidak punya jalur audio/subtitle tambahan'); return; }
    closeZap(); closeEpg();
    setOverlay(false);
    renderTracks();
    REFS.trk.classList.remove('hidden');
    trkOpen = true;
    Focus.push(REFS.trk, { autoFocus: false });
    focusAfterRender(REFS.trk, '.side-item.is-current, .side-item');
    clearTimeout(overlayTimer);
  }
  function closeTracks() {
    if (!trkOpen) return;
    trkOpen = false;
    REFS.trk.classList.add('hidden');
    if (Focus.getScope() === REFS.trk) Focus.pop();
    if (active) scheduleOverlayHide();
  }
  function chooseTrack(type, index) {
    if (!backend) return;
    userPicked = true;
    const info = backend.tracks();
    if (type === 'AUDIO') {
      if (!backend.selectTrack('AUDIO', index)) { toast('Gagal mengganti audio'); return; }
      audioSel = index;
      const t = info.audio.find(a => a.index === index);
      if (t && t.lang) Store.patchSettings({ audioLang: t.lang });
      toast(`Audio: ${t && t.name ? t.name : `Jalur ${index + 1}`}`);
    } else if (index < 0) {
      subsOn = false; textSel = -1;
      backend.setSubtitles(false);
      hideSubtitle();
      Store.patchSettings({ subLang: 'off' });
      toast('Subtitle dimatikan');
    } else {
      if (!backend.selectTrack('TEXT', index)) { toast('Gagal mengganti subtitle'); return; }
      subsOn = true; textSel = index;
      backend.setSubtitles(true);
      const t = info.text.find(x => x.index === index);
      Store.patchSettings({ subLang: t && t.lang ? t.lang : 'on' });
      toast(`Subtitle: ${t && t.name ? t.name : `Teks ${index + 1}`}`);
    }
    renderTracks();
    focusAfterRender(REFS.trk, `[data-track-type="${type}"][data-track-index="${index}"]`);
  }
  /**
   * Terapkan bahasa audio/subtitle pilihan pengguna. Trek HLS kadang baru muncul
   * beberapa detik setelah mulai, jadi dicoba dua kali.
   */
  function scheduleTrackPrefs(gen) {
    const run = final => {
      if (gen !== playGen || !backend || userPicked) return true;
      const info = backend.tracks();
      if (!info.supported) return true;
      const s = Store.state.settings;
      if (!info.audio.length && !info.text.length) return final;   // belum muncul
      if (s.audioLang && info.audio.length > 1) {
        const want = info.audio.find(a => a.lang === langKey(s.audioLang));
        if (want && want.index !== info.currentAudio && backend.selectTrack('AUDIO', want.index)) audioSel = want.index;
      }
      if (s.subLang && s.subLang !== 'off' && info.text.length) {
        const want = s.subLang === 'on' ? info.text[0] : info.text.find(t => t.lang === langKey(s.subLang));
        if (want && backend.selectTrack('TEXT', want.index)) {
          subsOn = true; textSel = want.index;
          backend.setSubtitles(true);
          return true;
        }
      }
      subsOn = false;
      backend.setSubtitles(false);
      return true;
    };
    setTimeout(() => { if (!run(false)) setTimeout(() => run(true), 3000); }, 1200);
  }
  function showSubtitle(duration, text) {
    if (!subsOn || !REFS.sub) return;
    const clean = String(text || '').replace(/<[^>]*>/g, '').replace(/\\N/gi, '\n').trim();
    clearTimeout(subTimer);
    if (!clean) { hideSubtitle(); return; }
    REFS.sub.textContent = clean;
    REFS.sub.classList.add('has-text');
    const ms = Number(duration);
    subTimer = setTimeout(hideSubtitle, ms > 0 ? Math.min(ms, 15000) : 4000);
  }
  function hideSubtitle() {
    clearTimeout(subTimer);
    if (!REFS.sub) return;
    REFS.sub.textContent = '';
    REFS.sub.classList.remove('has-text');
  }
  function applySubtitleStyle() {
    if (!REFS.sub) return;
    const size = Store.state.settings.subSize || 'md';
    REFS.sub.classList.remove('sub-sm', 'sub-md', 'sub-lg');
    REFS.sub.classList.add(`sub-${['sm', 'md', 'lg'].includes(size) ? size : 'md'}`);
  }
  function handleKey({ action }) {
    if (!active) return false;
    if (UI.isOpen()) return false;
    const overlayOn = root().classList.contains('overlay-on');
    const zapOpen = !REFS.zap.classList.contains('hidden');
    const errOpen = !REFS.err.classList.contains('hidden');
    if (/^DIGIT_\d$/.test(action)) { numberKey(action.slice(6)); return true; }
    if (numBuf) {
      if (action === 'ENTER') { commitNumber(); return true; }
      if (action === 'BACK') { cancelNumber(); return true; }
    }
    if (action === 'BACK') {
      if (trkOpen) { closeTracks(); return true; }
      if (epgOpen) { closeEpg(); return true; }
      if (zapOpen) { closeZap(); return true; }
      if (errOpen) { close(); return true; }
      if (overlayOn) { setOverlay(false); return true; }
      close();
      return true;
    }
    if (errOpen) {
      if (action === 'ENTER') { Focus.activate(); return true; }
      return false;
    }
    if (action === 'PLAY_PAUSE' || action === 'PLAY' || action === 'PAUSE') { togglePlay(); return true; }
    if (action === 'CH_UP') { zap(1); return true; }
    if (action === 'CH_DOWN') { zap(-1); return true; }
    if (action === 'VOL_UP') { changeVolume(2); return true; }
    if (action === 'VOL_DOWN') { changeVolume(-2); return true; }
    if (action === 'MUTE') { setMuted(!muted); showVolume(); return true; }
    if (action === 'FF') { if (backend) backend.seek(backend.time() + 30); scheduleOverlayHide(); return true; }
    if (action === 'REW') { if (backend) backend.seek(backend.time() - 30); scheduleOverlayHide(); return true; }
    if (action === 'BLUE') { toggleStreamInfo(); return true; }
    if (action === 'INFO') { if (!zapOpen && !epgOpen && !trkOpen) toggleOverlay(); return true; }
    if (action === 'GUIDE' || action === 'GREEN') { if (epgOpen) closeEpg(); else openEpg(); return true; }
    if (action === 'CAPTION' || action === 'YELLOW') { if (trkOpen) closeTracks(); else openTracks(); return true; }
    if (trkOpen) {
      if (action === 'ENTER') { Focus.activate(); return true; }
      return false;
    }
    if (epgOpen) {
      if (action === 'LEFT') { epgStep(-1); return true; }
      if (action === 'RIGHT') { epgStep(1); return true; }
      if (action === 'ENTER') { Focus.activate(); return true; }
      return false;
    }
    if (zapOpen) {
      if (action === 'ENTER') { Focus.activate(); return true; }
      return false;
    }
    if (overlayOn) {
      if (action === 'LEFT' || action === 'RIGHT' || action === 'UP' || action === 'DOWN') {
        scheduleOverlayHide();          // jangan sembunyi saat sedang dipakai
      }
      if (action === 'ENTER') { Focus.activate(); return true; }
      if (action === 'LEFT' || action === 'RIGHT') { Focus.move(action); return true; }
      if (action === 'UP') { openZap(); return true; }
      if (action === 'DOWN') { setOverlay(false); return true; }
      return false;
    }
    if (action === 'ENTER') { setOverlay(true); return true; }
    if (action === 'UP' || action === 'DOWN') { openZap(); return true; }
    if (action === 'LEFT' || action === 'RIGHT') {
      if (current && current.kind !== 'live' && backend && backend.duration() > 0) {
        const dir = action === 'LEFT' ? -1 : 1;
        backend.seek(U.clamp(backend.time() + dir * 10, 0, backend.duration() - 2));
        toast(dir > 0 ? 'Maju 10 detik' : 'Mundur 10 detik');
        scheduleOverlayHide();
      }
      return true;
    }
    return false;
  }
  function onClick(ev) {
    const target = ev.target.closest('[data-zap-key]');
    if (target) { pickZap(target.dataset.zapKey); return; }
    const nav = ev.target.closest('[data-epg-nav]');
    if (nav) { epgStep(Number(nav.dataset.epgNav)); return; }
    if (ev.target.closest('[data-epg-close]')) { closeEpg(); return; }
    if (ev.target.closest('[data-epg-watch]')) {
      const dest = epgBrowse;
      closeEpg();
      if (dest) switchTo(dest);
      return;
    }
    const prog = ev.target.closest('[data-epg-item]');
    if (prog) { prog.classList.toggle('is-open'); return; }
    if (ev.target.closest('[data-track-close]')) { closeTracks(); return; }
    const track = ev.target.closest('[data-track-type]');
    if (track) { chooseTrack(track.dataset.trackType, Number(track.dataset.trackIndex)); return; }
    const action = ev.target.closest('[data-player-action]');
    if (!action) return;
    const name = action.dataset.playerAction;
    if (name === 'toggle') togglePlay();
    else if (name === 'prev') zap(-1);
    else if (name === 'next') zap(1);
    else if (name === 'mute') { setMuted(!muted); showVolume(); }
    else if (name === 'groups') openGroups();
    else if (name === 'favorite') toggleFavorite();
    else if (name === 'list') openZap();
    else if (name === 'epg') openEpg();
    else if (name === 'tracks') openTracks();
    else if (name === 'retry') { hideError(); retryCount = 0; startPlayback(); }
    else if (name === 'close') close();
    else if (name === 'info') toggleStreamInfo();
    else if (name === 'aspect') {
      const order = ['fit', 'fill', '16:9'];
      const next = order[(order.indexOf(Store.state.settings.aspect) + 1) % order.length];
      Store.patchSettings({ aspect: next });
      applyAspect(next);
      toast(`Rasio: ${next}`);
    }
    scheduleOverlayHide();
  }
  /** Kartu info stream: independen dari overlay, update tiap detik. */
  function toggleStreamInfo(force) {
    if (!REFS.streamInfo) return;
    const show = force == null ? REFS.streamInfo.classList.contains('hidden') : !!force;
    REFS.streamInfo.classList.toggle('hidden', !show);
    REFS.streamInfo.setAttribute('aria-hidden', show ? 'false' : 'true');
    clearInterval(infoTimer);
    infoTimer = null;
    if (show) {
      renderStreamInfo();
      infoTimer = setInterval(renderStreamInfo, 1000);
    }
  }
  function fmtBitrate(value) {
    const n = Number(value);
    if (!isFinite(n) || n <= 0) return value && !/^\d+$/.test(String(value)) ? String(value) : '';
    if (n >= 1000000) return `${(n / 1000000).toFixed(1)} Mbps`;
    if (n >= 1000) return `${Math.round(n / 1000)} kbps`;
    return `${Math.round(n)} bps`;
  }
  function fmtCodec(value) {
    const key = String(value || '').toLowerCase();
    const map = {
      avc1: 'H.264', avc3: 'H.264', h264: 'H.264',
      hvc1: 'H.265', hev1: 'H.265', h265: 'H.265',
      vp09: 'VP9', vp9: 'VP9', av01: 'AV1', av1: 'AV1', mpeg2: 'MPEG-2',
    };
    return map[key] || String(value || '');
  }
  function renderStreamInfo() {
    if (!REFS.streamInfo || REFS.streamInfo.classList.contains('hidden')) return;
    const info = backend && typeof backend.streamInfo === 'function'
      ? backend.streamInfo()
      : { backend: backend ? backend.name : '—' };
    const put = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value || '—';
    };
    put('si-backend', info.backend || (backend ? backend.name : ''));
    put('si-res', info.width && info.height ? `${info.width}×${info.height}` : '');
    put('si-codec', fmtCodec(info.codec));
    put('si-bitrate', fmtBitrate(info.bitrate));
    put('si-fps', info.fps ? `${Math.round(Number(info.fps))} fps` : '');
    put('si-buffer', info.buffer ? `${info.buffer} s` : '');
    put('si-drop', info.dropped !== '' && info.dropped != null ? String(info.dropped) : '');
  }
  function toggleFavorite() {
    if (!current) return;
    const added = Store.toggleList('favorites', current.key);
    toggleFavoriteBtn(added);
    Pinned.refresh();
    toast(added ? 'Ditambahkan ke favorit' : 'Dihapus dari favorit');
  }
  function updateFavoriteBtn() {
    if (!current) return;
    toggleFavoriteBtn(Store.isFavorite(current.key));
  }
  function toggleFavoriteBtn(on) {
    const btn = $('#btn-fav');
    if (!btn) return;
    btn.classList.toggle('is-on', on);
  }
  function toast(msg) { UI.toast(msg); }
  const isActive = () => active;
  const getCurrent = () => current;
  const setList = next => { list = Array.isArray(next) ? next : list; };
  function updateClock() {
    const text = U.fmtHourMinute();
    const show = Store && Store.state && Store.state.settings ? Store.state.settings.showClock !== false : true;
    if (REFS.clock) REFS.clock.textContent = text;
    if (REFS.topClock) {
      REFS.topClock.textContent = text;
      REFS.topClock.style.display = show ? '' : 'none';
    }
  }
  /**
   * Selaraskan pergantian menit: timer hanya bangun sekali per menit,
   * bukan tiap detik. Hemat CPU TV dan jam tidak pernah telat.
   */
  function startClock() {
    updateClock();
    const tick = () => {
      updateClock();
      clockTimer = setTimeout(tick, 60000 - (Date.now() % 60000) + 60);
    };
    clearTimeout(clockTimer);
    clockTimer = setTimeout(tick, 60000 - (Date.now() % 60000) + 60);
  }
  return {
    init, startClock, open, close, handleKey, isActive, getCurrent, setList,
    zap, togglePlay, setVolume, setMuted, applyAspect, getVolume: () => volume,
    isMuted: () => muted, backendName: () => (backend ? backend.name : '-'),
    numberKey, commitNumber, cancelNumber, hasNumberEntry,
    applySubtitleStyle, lastTuning: () => lastTuning.slice(),
    BUFFER_PROFILES, QUALITIES, LANGS, langName,
  };
})();
window.Player = Player;
/* Pinned: channel terakhir agar Home bisa menampilkan "Lanjutkan". */
const Pinned = {
  channel(ch) {
    try { Store.patchSettings({ lastChannel: ch.key }); } catch (e) { /* ignore */ }
  },
  refresh() { document.dispatchEvent(new CustomEvent('library:changed')); },
};;


/* js/reminder.js */
const Reminder = (() => {
  const NS = 'reminders';
  const WARN_AHEAD = 5 * 60000;
  const KEEP_AFTER = 60 * 60000;
  let timer = null;
  let prompting = false;
  const list = () => (Store.state.reminders || (Store.state.reminders = []));
  const same = (r, key, start) => r.channelKey === key && Number(r.start) === Number(start);
  function save() { Store.save(NS); }
  function has(channelKey, start) {
    return list().some(r => same(r, channelKey, start));
  }
  function add({ channelKey, channel, title, start, stop }) {
    if (!channelKey || !start) return false;
    const rows = list().filter(r => !same(r, channelKey, start));
    rows.push({
      channelKey,
      channel: channel || '',
      title: title || '',
      start: Number(start),
      stop: Number(stop) || 0,
      warned: false,
      at: Date.now(),
    });
    rows.sort((a, b) => a.start - b.start);
    Store.state.reminders = rows.slice(0, 40);
    save();
    return true;
  }
  function remove(channelKey, start) {
    const before = list().length;
    Store.state.reminders = list().filter(r => !same(r, channelKey, start));
    save();
    return Store.state.reminders.length !== before;
  }
  function toggle(info) {
    if (has(info.channelKey, info.start)) {
      remove(info.channelKey, info.start);
      return false;
    }
    add(info);
    return true;
  }
  function earliestDue(now) {
    return list()
      .filter(r => now >= r.start && now <= r.start + 3 * 60000)
      .sort((a, b) => a.start - b.start)[0] || null;
  }
  function showPrompt(item) {
    const ch = Library.get(item.channelKey);
    if (!ch) { remove(item.channelKey, item.start); return; }
    prompting = true;
    UI.open({
      title: 'Pengingat acara',
      subtitle: `${ch.title} · ${U.fmtTime(new Date(item.start))}`,
      html: `<p class="modal-text"><b>${U.escapeHtml(item.title || 'Program')}</b> ${U.escapeHtml(I18n.current() === 'en' ? 'is starting now.' : 'mulai sekarang.')}</p>`,
      actions: [
        { label: 'Nanti', value: null },
        { label: 'Tonton sekarang', value: 'watch', primary: true },
      ],
      width: '560px',
    }).then(res => {
      prompting = false;
      remove(item.channelKey, item.start);
      if (res && res.action === 'watch') App.playKey(item.channelKey);
    }).catch(() => { prompting = false; remove(item.channelKey, item.start); });
  }
  function check() {
    if (!window.Library || !window.UI || !window.App) return;
    const now = Date.now();
    list().forEach(r => {
      if (!r.warned && now >= r.start - WARN_AHEAD && now < r.start) {
        r.warned = true;
        save();
        UI.toast(`5 menit lagi: ${r.title || 'Program'}`, { ms: 7000 });
      }
    });
    if (!UI.isOpen() && !prompting) {
      const due = earliestDue(now);
      if (due) showPrompt(due);
    }
    const ready = !!(App.isLibraryReady && App.isLibraryReady());
    const kept = list().filter(r => {
      if (r.start < now - KEEP_AFTER) return false;
      if (ready && !Library.get(r.channelKey)) return false;
      return true;
    });
    if (kept.length !== list().length) {
      Store.state.reminders = kept;
      save();
    }
  }
  function start() {
    if (timer) return;
    check();
    timer = setInterval(check, 20000);
  }
  function stop() {
    clearInterval(timer);
    timer = null;
  }
  return { start, stop, check, add, remove, toggle, has, list };
})();
window.Reminder = Reminder;;


/* js/views/common.js */
const V = (() => {
  const grids = new WeakMap();
  function esc(value) { return U.escapeHtml(value); }
  function view(name) { return document.getElementById(`view-${name}`); }
  function mount(root, html) {
    root.innerHTML = html;
    root.scrollTop = 0;
    if (window.LazyLogos) window.LazyLogos.scan(root);
    return root;
  }
  const ICONS = {
    home: '<path d="M3.5 10.4 12 3.6l8.5 6.8V20a1.2 1.2 0 0 1-1.2 1.2h-4.6v-6.4H9.3v6.4H4.7A1.2 1.2 0 0 1 3.5 20z"/>',
    live: '<rect x="2.6" y="5.2" width="18.8" height="13.2" rx="2.6"/><path d="m10.2 9.4 4.8 2.6-4.8 2.6z" fill="currentColor" stroke="none"/><path d="M8.4 21.3h7.2"/>',
    movie: '<rect x="3" y="4.2" width="18" height="15.6" rx="2.6"/><path d="M7.4 4.2v15.6M16.6 4.2v15.6M3 9.4h4.4M3 14.6h4.4M16.6 9.4H21M16.6 14.6H21"/>',
    series: '<path d="m12 3.4 8.6 4.6-8.6 4.6-8.6-4.6z"/><path d="m3.4 12.2 8.6 4.6 8.6-4.6"/><path d="m3.4 16.4 8.6 4.6 8.6-4.6"/>',
    grid: '<rect x="3" y="3" width="7.6" height="7.6" rx="2"/><rect x="13.4" y="3" width="7.6" height="7.6" rx="2"/><rect x="3" y="13.4" width="7.6" height="7.6" rx="2"/><rect x="13.4" y="13.4" width="7.6" height="7.6" rx="2"/>',
    star: '<path d="m12 3.6 2.62 5.31 5.86.85-4.24 4.13 1 5.84L12 16.98l-5.24 2.75 1-5.84L3.52 9.76l5.86-.85z"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2.6"/><path d="M8 3.2v3.6M16 3.2v3.6M3 10h18"/><path d="M7.6 14.2h2M11 14.2h2M14.4 14.2h2M7.6 17.4h2M11 17.4h2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20.2 20.2-3.9-3.9"/>',
    sliders: '<path d="M4 7h9M18.5 7H20M4 17h1.5M11 17h9"/><circle cx="15.6" cy="7" r="2.4"/><circle cx="8.2" cy="17" r="2.4"/>',
    list: '<path d="M8.5 6h12M8.5 12h12M8.5 18h12"/><circle cx="4" cy="6" r="1.3" fill="currentColor" stroke="none"/><circle cx="4" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="4" cy="18" r="1.3" fill="currentColor" stroke="none"/>',
    playlist: '<rect x="3" y="4" width="18" height="16" rx="2.6"/><path d="M8 9h8M8 13h8M8 17h5"/>',
    link: '<path d="M10.2 13.4a4.6 4.6 0 0 0 6.6 0l2-2a4.7 4.7 0 0 0-6.6-6.6l-1 1"/><path d="M13.8 10.6a4.6 4.6 0 0 0-6.6 0l-2 2a4.7 4.7 0 0 0 6.6 6.6l1-1"/>',
    tv: '<rect x="2.6" y="6.4" width="18.8" height="12.4" rx="2.4"/><path d="m9 3 3 3.4L15 3"/>',
    play: '<path d="M8.2 5.6v12.8L19 12z" fill="currentColor" stroke="none"/>',
    prev: '<path d="M18.4 5.4v13.2L8.6 12z" fill="currentColor" stroke="none"/><rect x="5" y="5.4" width="2.2" height="13.2" rx="1.1" fill="currentColor" stroke="none"/>',
    next: '<path d="M5.6 5.4v13.2L15.4 12z" fill="currentColor" stroke="none"/><rect x="16.8" y="5.4" width="2.2" height="13.2" rx="1.1" fill="currentColor" stroke="none"/>',
    volume: '<path d="M4 9.4h3.4L12 5.2v13.6L7.4 14.6H4z"/><path d="M15.4 9.2a4 4 0 0 1 0 5.6"/><path d="M18 6.6a7.4 7.4 0 0 1 0 10.8"/>',
    mute: '<path d="M4 9.4h3.4L12 5.2v13.6L7.4 14.6H4z"/><path d="m16 9.4 4.4 4.4M20.4 9.4 16 13.8"/>',
    headphones: '<path d="M4 14.4v-2.2a8 8 0 0 1 16 0v2.2"/><rect x="2.4" y="13.4" width="4.6" height="7.2" rx="2.1"/><rect x="17" y="13.4" width="4.6" height="7.2" rx="2.1"/>',
    expand: '<path d="M4 9.2V4h5.2M20 9.2V4h-5.2M4 14.8V20h5.2M20 14.8V20h-5.2"/>',
    close: '<path d="m6.2 6.2 11.6 11.6M17.8 6.2 6.2 17.8"/>',
    warning: '<path d="M12 4.2 2.9 20h18.2z"/><path d="M12 9.6v4.8M12 17.4v.2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="m4.8 12.6 4.6 4.6 9.8-10.4"/>',
    refresh: '<path d="M20 11.5a8 8 0 1 0-2.4 6.3"/><path d="M20 4.6v6.4h-6.4"/>',
    arrow: '<path d="m9 5.4 6.6 6.6L9 18.6"/>',
    sort: '<path d="M7 4.5v15M7 19.5 3.8 16.3M7 19.5l3.2-3.2M17 19.5v-15M17 4.5l-3.2 3.2M17 4.5l3.2 3.2"/>',
    clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.4V12l3.2 2"/>',
    film: '<rect x="3" y="4.2" width="18" height="15.6" rx="2.6"/><path d="M7.4 4.2v15.6M16.6 4.2v15.6M3 9.4h4.4M3 14.6h4.4M16.6 9.4H21M16.6 14.6H21"/>',
    trophy: '<path d="M8 4.2h8v4.6a4 4 0 0 1-8 0z"/><path d="M8 5.6H5.2v1.8a3.4 3.4 0 0 0 3.4 3.4M16 5.6h2.8v1.8a3.4 3.4 0 0 1-3.4 3.4"/><path d="M12 12.8v4M8.6 20h6.8M9.6 16.8h4.8"/>',
    kid: '<circle cx="12" cy="8" r="4"/><path d="M5 20.4a7 7 0 0 1 14 0"/><path d="M10.2 7.4v.2M13.8 7.4v.2"/>',
    news: '<rect x="3" y="5" width="18" height="14" rx="2.4"/><path d="M7 9h6M7 12.6h6M7 16.2h4"/><rect x="15" y="9" width="3" height="3.4" rx=".8"/>',
    music: '<circle cx="7" cy="17" r="2.8"/><circle cx="18" cy="15" r="2.8"/><path d="M9.8 17V7.2l11.2-2.4V15"/>',
    globe: '<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c2.4 2.3 3.6 5.2 3.6 8.6S14.4 18.3 12 20.6c-2.4-2.3-3.6-5.2-3.6-8.6S9.6 5.7 12 3.4z"/>',
    lock: '<rect x="4.4" y="10.4" width="15.2" height="10.4" rx="2.6"/><path d="M8.2 10.4V7.6a3.8 3.8 0 0 1 7.6 0v2.8"/>',
  };
  const GROUP_ICONS = [
    [/(anak|kid|cartoon|kartun|family|keluarga)/i, 'kid'],
    [/(olahraga|sport|bola|football|basket|motogp|f1)/i, 'trophy'],
    [/(film|movie|cinema|bioskop|layar)/i, 'film'],
    [/(seri|series|drama|sinetron)/i, 'series'],
    [/(berita|news|info|politik)/i, 'news'],
    [/(musik|music|song|lagu|radio)/i, 'music'],
    [/(agama|religi|islam|kristen|hindu|buddha|tvri)/i, 'star'],
  ];
  function groupIcon(name) {
    const text = String(name || '');
    for (const [re, key] of GROUP_ICONS) if (re.test(text)) return key;
    return 'grid';
  }
  const EMPTY_ICONS = {
    '📺': 'tv', '🗓': 'calendar', '📋': 'list', '🔗': 'link', '⌕': 'search',
    '★': 'star', '🎬': 'movie', '🗂': 'grid', '📡': 'live',
  };
  /** Ikon garis 24×24. `name` bisa nama ikon atau emoji lama (dipetakan). */
  function icon(name, cls = '') {
    const key = EMPTY_ICONS[name] || name;
    const inner = ICONS[key] || ICONS.tv;
    return `<svg class="ico-svg ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  }
  function initials(name) {
    return `<span class="logo-fallback" style="background:${U.colorFor(name)}">${esc(U.initials(name))}</span>`;
  }
  function logo(item, { round = false, small = false } = {}) {
    const name = item.title || item.name || '';
    const url = item.logo || item.tvgLogo || '';
    const cls = `logo ${round ? 'round' : ''} ${small ? 'small' : ''}`;
    if (!url) return `<span class="${cls}">${initials(name)}</span>`;
    return `<span class="${cls}"><img src="${esc(url)}" alt="" loading="lazy" decoding="async"
      fetchpriority="low" data-fallback-name="${esc(name)}" onerror="this.remove()"><span class="logo-fallback hide">${esc(U.initials(name))}</span></span>`;
  }
  function epgTag(status) {
    const map = {
      ok: ['', ''],
      none: ['badge-dim', 'EPG belum diatur'],
      unmapped: ['badge-warn', 'EPG tidak tersedia'],
      empty: ['badge-dim', 'Tanpa info program'],
      updating: ['badge-info', 'Memperbarui EPG'],
    };
    const item = map[status] || map.empty;
    return item[1] ? `<span class="badge ${item[0]}">${esc(item[1])}</span>` : '';
  }
  function nowLine(ch) {
    const { now, next } = EPG.nowNext(ch.key);
    if (now) {
      const pct = U.clamp(((Date.now() - now.s) / Math.max(1, now.e - now.s)) * 100, 0, 100);
      return `<span class="ch-now"><span class="now-dot"></span>${esc(now.t)}
        <span class="now-bar"><i style="width:${pct}%"></i></span></span>`;
    }
    const status = EPG.statusFor(ch.key);
    if (status === 'none') return '';   // belum ada EPG: jangan ulangi teks di semua kartu
    if (status === 'updating') return '<span class="ch-now dim">EPG memperbarui…</span>';
    return `<span class="ch-now dim">${next ? 'Berikutnya: ' + esc(next.t) : 'Tanpa info program'}</span>`;
  }
  function resumeBar(ch) {
    const p = Store.getProgress(ch.key);
    if (!p || !p.dur || p.dur < 90 || p.pos < 15) return '';
    const pct = U.clamp((p.pos / p.dur) * 100, 0, 100);
    if (pct >= 96) return '';
    return `<span class="resume-bar" title="Sudah ditonton ${Math.round(pct)}%"><i style="width:${pct}%"></i></span>`;
  }
  function cardCh(ch, { list = false, poster = false, showGroup = false } = {}) {
    const fav = Store.isFavorite(ch.key);
    const locked = Library.isLocked(ch);
    return `
      <button class="ch-card ${list ? 'is-list' : ''} ${poster ? 'is-poster' : ''}"
        data-focusable="true" data-ch-key="${esc(ch.key)}" data-focus-id="ch-${esc(ch.key)}">
        <span class="ch-logo">${logo(ch)}${poster ? '<span class="poster-shine"></span>' : ''}</span>
        <span class="ch-body">
          <span class="ch-top">
            ${ch.chno ? `<span class="ch-no">${ch.chno}</span>` : ''}
            <span class="ch-name">${esc(ch.title)}</span>
            ${locked ? `<span class="ch-lock">${icon('lock')}</span>` : ''}
            ${fav ? `<span class="ch-fav">${icon('star')}</span>` : ''}
          </span>
          <span class="ch-sub">${esc(ch.group)}${ch.dup ? ' · <span class="dup">duplikat</span>' : ''}</span>
          <span class="ch-epg">${poster ? '' : nowLine(ch)}</span>
          ${resumeBar(ch)}
        </span>
        <span class="ch-play">${icon('play')}</span>
      </button>`;
  }
  /** Kartu "sedang tayang": channel + program yang berjalan sekarang. */
  function liveCard(ch, prog) {
    const pct = U.clamp(((Date.now() - prog.s) / Math.max(1, prog.e - prog.s)) * 100, 0, 100);
    return `
      <button class="live-card" data-focusable="true" data-ch-key="${esc(ch.key)}" data-focus-id="live-${esc(ch.key)}">
        <span class="live-card-top">
          <span class="live-pill"><i></i>LIVE</span>
          <span class="live-ch">${esc(ch.title)}</span>
          ${ch.chno ? `<span class="live-no">${esc(String(ch.chno))}</span>` : ''}
        </span>
        <span class="live-prog">${esc(prog.t)}</span>
        <span class="live-meta">
          <span>${U.fmtTime(new Date(prog.s))} – ${U.fmtTime(new Date(prog.e))}</span>
          <span class="live-bar"><i style="width:${pct}%"></i></span>
        </span>
        <span class="live-logo">${logo(ch)}</span>
      </button>`;
  }
  function cardGroup(group) {
    return `
      <button class="group-card" data-focusable="true" data-group="${esc(group.name)}" data-focus-id="grp-${esc(group.name)}">
        <span class="group-logo" style="--tile:${U.colorFor(group.name)}">${icon(groupIcon(group.name))}</span>
        <span class="group-body">
          <span class="group-name">${esc(group.name)}</span>
          <span class="group-meta">${group.count} channel${group.vod ? ` · ${group.vod} VOD` : ''}</span>
        </span>
        <span class="group-arrow">›</span>
      </button>`;
  }
  function empty({ icon: ico = 'tv', title, text = '', action = null, actionLabel = '' }) {
    return `<div class="empty">
      <div class="empty-ico">${icon(ico)}</div>
      <h3>${esc(title)}</h3>
      ${text ? `<p>${esc(text)}</p>` : ''}
      ${action ? `<button class="btn btn-primary" data-focusable="true" data-act="${esc(action)}">${esc(actionLabel)}</button>` : ''}
    </div>`;
  }
  function chip(label, { active = false, act = '', value = '', icon = '' } = {}) {
    return `<button class="chip ${active ? 'is-active' : ''}" data-focusable="true"
      ${act ? `data-act="${esc(act)}"` : ''} data-value="${esc(value)}">${icon ? `<span>${icon}</span>` : ''}${esc(label)}</button>`;
  }
  function sectionHead(title, sub = '', action = '') {
    return `<div class="section-head">
      <div><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div>
      ${action}
    </div>`;
  }
  function row(title, body, { sub = '', action = '' } = {}) {
    return `<section class="row-block">
      ${sectionHead(title, sub, action)}
      <div class="row-scroll">${body}</div>
    </section>`;
  }
  const MAX_DOM_CARDS = 72;
  function grid(host, items, renderFn, { batch = 24 } = {}) {
    const state = { items, renderFn, start: 0, end: 0, batch };
    grids.set(host, state);
    host.setAttribute('data-grid-host', '1');
    host.innerHTML = '';
    appendBatch(host);
    return state;
  }
  function appendBatch(host) {
    const st = grids.get(host);
    if (!st || st.end >= st.items.length) return;
    const nextEnd = Math.min(st.items.length, st.end + st.batch);
    const frag = document.createElement('div');
    frag.innerHTML = st.items.slice(st.end, nextEnd).map(st.renderFn).join('');
    while (frag.firstChild) host.appendChild(frag.firstChild);
    st.end = nextEnd;
    let over = (st.end - st.start) - MAX_DOM_CARDS;
    if (over > 0) {
      const drop = Math.min(over, st.batch);
      for (let i = 0; i < drop; i++) {
        if (host.firstElementChild) host.removeChild(host.firstElementChild);
      }
      st.start += drop;
    }
    if (window.LazyLogos) window.LazyLogos.scan(host);
  }
  function prependBatch(host) {
    const st = grids.get(host);
    if (!st || st.start <= 0) return;
    const nextStart = Math.max(0, st.start - st.batch);
    const frag = document.createElement('div');
    frag.innerHTML = st.items.slice(nextStart, st.start).map(st.renderFn).join('');
    const first = host.firstChild;
    while (frag.firstChild) host.insertBefore(frag.firstChild, first);
    const addedCount = st.start - nextStart;
    st.start = nextStart;
    let over = (st.end - st.start) - MAX_DOM_CARDS;
    if (over > 0) {
      const drop = Math.min(over, addedCount);
      for (let i = 0; i < drop; i++) {
        if (host.lastElementChild) host.removeChild(host.lastElementChild);
      }
      st.end -= drop;
    }
    if (window.LazyLogos) window.LazyLogos.scan(host);
  }
  document.addEventListener('focus:change', ev => {
    const host = ev.detail && ev.detail.el && ev.detail.el.closest('[data-grid-host]');
    if (!host) return;
    const st = grids.get(host);
    if (!st) return;
    const focusables = host.querySelectorAll('[data-focusable="true"]');
    const idx = Array.prototype.indexOf.call(focusables, ev.detail.el);
    if (st.end < st.items.length && idx >= focusables.length - 12) appendBatch(host);
    else if (st.start > 0 && idx <= 6) prependBatch(host);
  });
  document.addEventListener('error', ev => {
    const img = ev.target;
    if (!img || img.tagName !== 'IMG') return;
    const wrap = img.closest('.logo');
    if (wrap) {
      wrap.classList.add('no-img');
      const fb = wrap.querySelector('.logo-fallback');
      if (fb) fb.classList.remove('hide');
      try { img.remove(); } catch (e) { /* ignore */ }
    }
  }, true);
  function stickyHeader(html) { return `<div class="view-head">${html}</div>`; }
  function stat(label, value, note = '') {
    return `<div class="stat"><span class="stat-value">${esc(value)}</span><span class="stat-label">${esc(label)}</span>${note ? `<span class="stat-note">${esc(note)}</span>` : ''}</div>`;
  }
  return {
    esc, view, mount, logo, initials, epgTag, nowLine, cardCh, cardGroup, liveCard,
    empty, chip, sectionHead, row, grid, stickyHeader, stat, icon,
  };
})();
window.V = V;;


/* js/views/home.js */
const HomeView = (() => {
  function render(root) {
    const counts = Library.counts();
    const playlists = Playlists.list();
    const recent = Library.recent().slice(0, 10);
    const favs = Library.favorites().slice(0, 12);
    const groups = Library.groups().slice(0, 14);
    const lastKey = Store.state.settings.lastChannel;
    const last = (lastKey && Library.get(lastKey)) || recent[0] || favs[0] || Library.all()[0] || null;
    if (!playlists.length) {
      V.mount(root, `
        <div class="hero hero-onboard">
          <div class="hero-glow"></div>
          <div class="hero-body">
            <span class="hero-badge">Selamat datang</span>
            <h1>TV IPTV samsung tizen</h1>
            <p class="dim">by ar_sep</p>
            <p>Tambahkan playlist M3U/M3U8 milikmu untuk mulai menonton. Aplikasi ini tidak
               membawa channel bawaan — semua isi berasal dari playlist dan EPG yang kamu masukkan.</p>
            <div class="hero-actions">
              <button class="btn btn-primary" data-focusable="true" data-act="open-playlists">Tambah Playlist</button>
              <button class="btn" data-focusable="true" data-act="open-settings">Pengaturan</button>
            </div>
            <div class="hero-steps">
              <span>1. Tambah playlist</span><span>2. Tambah EPG (opsional)</span><span>3. Tonton</span>
            </div>
          </div>
        </div>
        <div class="home-grid">
          <section class="panel">
            <h3>Panduan singkat</h3>
            <ul class="guide">
              <li><b>Playlist</b> — tempel URL M3U dari providermu.</li>
              <li><b>EPG</b> — tempel URL XMLTV agar jadwal program muncul.</li>
              <li><b>Remote</b> — panah untuk navigasi, OK untuk pilih, RETURN untuk kembali.</li>
            </ul>
          </section>
          <section class="panel">
            <h3>Status</h3>
            <div class="stats">
              ${V.stat('Playlist', String(playlists.length))}
              ${V.stat('Channel', String(counts.total))}
              ${V.stat('EPG', EPG.enabledSources().length ? `${EPG.enabledSources().length} sumber` : 'belum ada')}
            </div>
          </section>
        </div>`);
      bind(root);
      return;
    }
    const heroNow = last ? EPG.nowNext(last.key).now : null;
    const heroNext = last ? EPG.nowNext(last.key).next : null;
    const stats = [
      V.stat('Channel', String(counts.live)),
      (counts.movie + counts.series) > 0 ? V.stat('Film & Series', String(counts.movie + counts.series)) : '',
      V.stat('Kategori', String(counts.groups)),
      V.stat('Playlist aktif', String(playlists.filter(p => p.enabled).length)),
    ].join('');
    const html = `
      ${last ? `
      <section class="hero" data-hero-key="${V.esc(last.key)}">
        <div class="hero-bg" style="background-image:linear-gradient(90deg,rgba(6,10,20,.96) 0%,rgba(6,10,20,.74) 46%,rgba(6,10,20,.35) 100%)"></div>
        <div class="hero-glow"></div>
        ${last.logo
          ? `<div class="hero-art"><img src="${V.esc(last.logo)}" alt=""></div>`
          : last.chno ? `<div class="hero-chno" aria-hidden="true">${V.esc(String(last.chno))}</div>` : ''}
        <div class="hero-body">
          <div class="hero-badge">${last.chno ? `CH ${last.chno}` : 'Siaran'} · ${V.esc(last.group)}</div>
          <h1>${V.esc(last.title)}</h1>
          ${heroNow ? `<p class="hero-now"><span class="live-dot"></span>${V.esc(heroNow.t)} <span class="dim">${U.fmtTime(new Date(heroNow.s))}–${U.fmtTime(new Date(heroNow.e))}</span></p>`
            : '<p class="hero-now dim">Belum ada informasi program</p>'}
          ${heroNext ? `<p class="hero-next">Berikutnya: ${V.esc(heroNext.t)} · ${U.fmtTime(new Date(heroNext.s))}</p>` : ''}
          <div class="hero-actions">
            <button class="btn btn-primary btn-play" data-focusable="true" data-ch-key="${V.esc(last.key)}">
              ${V.icon('play', 'btn-ico')} Tonton sekarang
            </button>
            <button class="btn" data-focusable="true" data-view="live">Semua channel</button>
          </div>
          <div class="hero-stats">${stats}</div>
        </div>
      </section>` : ''}
      ${liveRail()}
      ${recent.length ? V.row('Lanjutkan menonton', recent.map(ch => V.cardCh(ch, { list: true, showGroup: true })).join(''),
        { sub: 'Channel yang terakhir kamu buka' }) : ''}
      ${favs.length ? V.row('Favorit', favs.map(ch => V.cardCh(ch)).join(''),
        { action: `<button class="link-btn" data-focusable="true" data-view="favorites">Lihat semua</button>` }) : ''}
      ${groups.length ? V.row('Kategori', groups.map(g => V.cardGroup(g)).join(''),
        { action: `<button class="link-btn" data-focusable="true" data-view="categories">Lihat semua</button>` }) : ''}
      <section class="row-block">
        ${V.sectionHead('Playlist', `${playlists.filter(p => p.enabled).length} aktif · ${counts.total} channel`,
          `<button class="link-btn" data-focusable="true" data-act="open-playlists">Kelola</button>`)}
        <div class="mini-grid">
          ${playlists.map(p => `
            <button class="mini-card" data-focusable="true" data-act="open-playlists">
              <span class="mini-title">${V.esc(p.name)}</span>
              <span class="mini-meta">${p.channelCount || 0} channel · ${p.status === 'error' ? '<b class="bad">gagal</b>' : p.status === 'ok' ? 'siap' : 'belum dimuat'}</span>
              <span class="mini-sub">${p.lastRefresh ? 'Diperbarui ' + U.fmtDate(new Date(p.lastRefresh)) : 'Belum pernah diperbarui'}</span>
            </button>`).join('')}
        </div>
      </section>`;
    V.mount(root, html);
    bind(root);
  }
  /** Deretan program yang sedang tayang sekarang (butuh EPG). */
  function liveRail() {
    if (!EPG.enabledSources().length) return '';
    const now = Date.now();
    const cards = [];
    let scanned = 0;
    for (const ch of Library.filter({ kind: 'live', sort: 'number' })) {
      if (++scanned > 320 || cards.length >= 12) break;   // batasi kerja saat EPG jarang
      const info = EPG.nowNext(ch.key, now);
      if (!info.now) continue;
      cards.push(V.liveCard(ch, info.now));
    }
    if (!cards.length) return '';
    return V.row('Sedang tayang', cards.join(''), { sub: 'Program live yang berjalan sekarang' });
  }
  function bind(root) {
    root.onclick = ev => {
      const grp = ev.target.closest('[data-group]');
      if (grp) { App.go('group', { group: grp.dataset.group }); return; }
      const view = ev.target.closest('[data-view]');
      if (view) { App.go(view.dataset.view); return; }
      const act = ev.target.closest('[data-act]');
      if (act) {
        const name = act.dataset.act;
        if (name === 'open-playlists') App.go('playlists');
        else if (name === 'open-settings') App.go('settings');
        return;
      }
      const ch = ev.target.closest('[data-ch-key]');
      if (ch) {
        const key = ch.dataset.chKey;
        const item = Library.get(key);
        if (item) {
          const list = Library.filter({ kind: item.kind || 'live', sort: 'number' });
          App.playKey(key, list.length ? list : [item]);
        }
      }
    };
  }
  return { render };
})();
window.HomeView = HomeView;;


/* js/views/browse.js */
const Browse = (() => {
  const state = {
    live: { group: null, playlistId: null, sort: 'number', mode: 'grid' },
    movie: { group: null, sort: 'name' },
    series: { group: null, sort: 'name' },
  };
  function playlistChoices() {
    return [
      { label: 'Semua playlist', value: '', note: `${Library.count()} channel` },
      ...Playlists.list().map(p => ({ label: p.name, value: p.id, note: `${p.channelCount || 0} channel` })),
    ];
  }
  function toolbar(kind, st, groups, counts) {
    const sortLabel = st.sort === 'name' ? 'A–Z' : st.sort === 'group' ? 'Kategori' : 'Nomor';
    const chips = [
      V.chip('Semua', { active: !st.group, act: 'set-group', value: '' }),
      ...groups.slice(0, 18).map(g => V.chip(g, { active: st.group === g, act: 'set-group', value: g })),
    ].join('');
    return `
      <div class="toolbar">
        <div class="chips" data-chips>${chips}</div>
        <div class="tool-btns">
          <button class="tool-btn" data-focusable="true" data-act="sort">${V.icon('sort')}${sortLabel}</button>
          ${kind === 'live' ? `<button class="tool-btn" data-focusable="true" data-act="mode">${V.icon(st.mode === 'grid' ? 'grid' : 'list')}${st.mode === 'grid' ? 'Grid' : 'Daftar'}</button>` : ''}
          <button class="tool-btn" data-focusable="true" data-act="playlist">${V.icon('playlist')}${st.playlistId ? V.esc((Playlists.get(st.playlistId) || {}).name || 'Playlist') : 'Playlist'}</button>
        </div>
      </div>
      <div class="list-meta">${counts} channel${st.group ? ` di “${V.esc(st.group)}”` : ''}</div>`;
  }
  function baseView(root, kind, { title, sub }) {
    const st = state[kind] || (state[kind] = { group: null, sort: 'name' });
    const all = Library.filter({ kind, includeHidden: false });
    const groupNames = [...new Set(all.map(c => c.group))].sort((a, b) => a.localeCompare(b, 'id'));
    let list = Library.filter({ kind, group: st.group, playlistId: st.playlistId || null, sort: st.sort });
    if (!all.length) {
      const hint = kind === 'movie'
        ? 'Tidak ada channel film/VOD di playlist. Klasifikasi memakai group-title dan durasi dari M3U.'
        : kind === 'series'
          ? 'Tidak ada channel series di playlist. Klasifikasi memakai group-title dari M3U.'
          : 'Belum ada channel live.';
      V.mount(root, `${V.stickyHeader(`
        <div><h1>${V.esc(title)}</h1><p>${V.esc(sub)}</p></div>`)}
        ${V.empty({
          icon: kind === 'movie' ? '🎬' : kind === 'series' ? '📺' : '📡',
          title: `Belum ada ${title.toLowerCase()}`,
          text: hint,
          action: Playlists.list().length ? (kind === 'live' ? 'playlists' : 'open-live') : 'open-playlists',
          actionLabel: Playlists.list().length ? (kind === 'live' ? 'Kelola playlist' : 'Buka Live TV') : 'Tambah playlist',
        })}`);
      bind(root, kind);
      return;
    }
    const html = `
      ${V.stickyHeader(`
        <div><h1>${V.esc(title)}</h1><p>${V.esc(sub)}</p></div>
        <div class="head-actions">
          <button class="tool-btn" data-focusable="true" data-act="search"><span class="ico">⌕</span>Cari</button>
        </div>`)}
      ${toolbar(kind, st, groupNames, list.length)}
      <div class="grid ${st.mode === 'list' ? 'is-list' : ''} ${kind !== 'live' ? 'is-poster' : ''}" id="browse-grid"></div>`;
    V.mount(root, html);
    const host = root.querySelector('#browse-grid');
    V.grid(host, list, ch => V.cardCh(ch, { list: st.mode === 'list' || kind !== 'live', poster: kind !== 'live' }));
    bind(root, kind, list);
  }
  function renderLive(root) { baseView(root, 'live', { title: 'Live TV', sub: 'Siaran langsung dari semua playlist aktif' }); }
  function renderMovies(root) { baseView(root, 'movie', { title: 'Movies', sub: 'Film/VOD dari playlist (berdasarkan metadata M3U)' }); }
  function renderSeries(root) { baseView(root, 'series', { title: 'Series', sub: 'Serial dan drama dari playlist' }); }
  function bind(root, kind, list) {
    root.onclick = ev => {
      const chipEl = ev.target.closest('[data-act="set-group"]');
      if (chipEl) {
        const val = String(chipEl.dataset.value || '').trim();
        state[kind].group = val || null;
        renderByKind(root, kind);
        focusChip(root, chipEl.dataset.value || '');
        return;
      }
      const act = ev.target.closest('[data-act]');
      if (act) {
        const name = act.dataset.act;
        if (name === 'sort') {
          const st = state[kind];
          st.sort = st.sort === 'number' ? 'name' : st.sort === 'name' ? 'group' : 'number';
          renderByKind(root, kind);
          focusAct(root, 'sort');
          return;
        }
        if (name === 'mode') {
          const st = state[kind];
          st.mode = st.mode === 'grid' ? 'list' : 'grid';
          renderByKind(root, kind);
          focusAct(root, 'mode');
          return;
        }
        if (name === 'playlist') {
          UI.choice({ title: 'Filter playlist', items: playlistChoices() }).then(value => {
            if (value === null) return;
            state[kind].playlistId = value || null;
            renderByKind(root, kind);
            focusAct(root, 'playlist');
          });
          return;
        }
        if (name === 'search') { App.go('search'); return; }
        if (name === 'open-live') { App.go('live'); return; }
        if (name === 'playlists') { App.go('playlists'); return; }
        if (name === 'open-playlists') { App.go('playlists'); return; }
      }
      const ch = ev.target.closest('[data-ch-key]');
      if (ch) {
        const chList = state[kind] && kind === 'live'
          ? Library.filter({ kind: 'live', group: state[kind].group, playlistId: state[kind].playlistId || null, sort: state[kind].sort })
          : (list || Library.all());
        App.playKey(ch.dataset.chKey, chList);
      }
    };
  }
  function renderByKind(root, kind) {
    if (kind === 'live') renderLive(root);
    else if (kind === 'movie') renderMovies(root);
    else renderSeries(root);
  }
  function focusChip(root, value) {
    const el = root.querySelector(`[data-act="set-group"][data-value="${cssEscape(value)}"]`);
    if (el) Focus.focus(el);
  }
  function focusAct(root, act) {
    const el = root.querySelector(`[data-act="${act}"]`);
    if (el) Focus.focus(el);
  }
  function cssEscape(value) {
    return String(value).replace(/["\\]/g, '\\$&');
  }
  function renderCategories(root) {
    const groups = Library.groups();
    if (!groups.length) {
      V.mount(root, `${V.stickyHeader('<div><h1>Kategori</h1><p>Semua grup channel dari playlist</p></div>')}
        ${V.empty({ icon: '🗂', title: 'Belum ada kategori', text: 'Tambahkan playlist untuk melihat kategori channel.', action: 'open-playlists', actionLabel: 'Tambah playlist' })}`);
      bindCategories(root);
      return;
    }
    V.mount(root, `
      ${V.stickyHeader(`<div><h1>Kategori</h1><p>${groups.length} grup · ${Library.count()} channel</p></div>`)}
      <div class="grid group-grid" id="group-grid"></div>`);
    V.grid(root.querySelector('#group-grid'), groups, g => V.cardGroup(g), { batch: 24 });
    bindCategories(root);
  }
  function bindCategories(root) {
    root.onclick = ev => {
      const group = ev.target.closest('[data-group]');
      if (group) { App.go('group', { group: String(group.dataset.group || '').trim() }); return; }
      if (ev.target.closest('[data-act="open-playlists"]')) App.go('playlists');
    };
  }
  function renderGroup(root, { group }) {
    const list = Library.groupChannels(group);
    if (!list.length) {
      V.mount(root, `${V.stickyHeader(`<div><h1>${V.esc(group)}</h1><p>Kategori kosong</p></div>`)}
        ${V.empty({ icon: '🗂', title: 'Tidak ada channel', text: 'Semua channel di kategori ini mungkin disembunyikan.' })}`);
      return;
    }
    V.mount(root, `
      ${V.stickyHeader(`
        <div><h1>${V.esc(group)}</h1><p>${list.length} channel</p></div>
        <div class="head-actions"><button class="tool-btn" data-focusable="true" data-act="back">‹ Kembali</button></div>`)}
      <div class="grid" id="group-channels"></div>`);
    V.grid(root.querySelector('#group-channels'), list, ch => V.cardCh(ch));
    root.onclick = ev => {
      if (ev.target.closest('[data-act="back"]')) { App.back(); return; }
      const ch = ev.target.closest('[data-ch-key]');
      if (ch) App.playKey(ch.dataset.chKey, list);
    };
  }
  function renderFavorites(root) {
    const list = Library.favorites();
    if (!list.length) {
      V.mount(root, `${V.stickyHeader('<div><h1>Favorit</h1><p>Channel pilihanmu</p></div>')}
        ${V.empty({ icon: '★', title: 'Belum ada favorit', text: 'Saat menonton, tekan tombol ★ di panel player untuk menyimpan channel ke favorit.', action: 'open-live', actionLabel: 'Buka Live TV' })}`);
      bindFavorites(root, []);
      return;
    }
    V.mount(root, `
      ${V.stickyHeader(`<div><h1>Favorit</h1><p>${list.length} channel</p></div>
        <div class="head-actions"><button class="tool-btn" data-focusable="true" data-act="clear-fav">Hapus semua</button></div>`)}
      <div class="grid" id="fav-grid"></div>`);
    const host = root.querySelector('#fav-grid');
    V.grid(host, list, ch => `
      <div class="ch-wrap">
        ${V.cardCh(ch, { list: true })}
        <button class="ch-remove" data-focusable="true" data-remove-key="${V.esc(ch.key)}" aria-label="Hapus favorit">✕</button>
      </div>`, { batch: 24 });
    bindFavorites(root, list);
  }
  function bindFavorites(root, list) {
    root.onclick = ev => {
      if (ev.target.closest('[data-act="open-live"]')) { App.go('live'); return; }
      if (ev.target.closest('[data-act="clear-fav"]')) {
        UI.confirm({ title: 'Hapus semua favorit?', message: 'Daftar favorit akan dikosongkan.', okText: 'Hapus', danger: true })
          .then(ok => {
            if (!ok) return;
            Store.state.favorites = [];
            Store.save('favorites');
            renderFavorites(root);
            Focus.focusFirst(root);
            UI.toast('Favorit dikosongkan');
          });
        return;
      }
      const rm = ev.target.closest('[data-remove-key]');
      if (rm) {
        const key = rm.dataset.removeKey;
        Store.toggleList('favorites', key);
        UI.toast('Dihapus dari favorit');
        renderFavorites(root);
        Focus.focusFirst(root);
        return;
      }
      const ch = ev.target.closest('[data-ch-key]');
      if (ch) App.playKey(ch.dataset.chKey, list);
    };
  }
  return { renderLive, renderMovies, renderSeries, renderCategories, renderGroup, renderFavorites, state };
})();
window.Browse = Browse;;


/* js/views/epg.js */
const EpgView = (() => {
  const state = { anchor: null, group: null, showAll: false };
  function withEpgChannels() {
    return Library.all().filter(ch => !Store.isHidden(ch.key) && EPG.getMapping(ch.key));
  }
  function visibleChannels() {
    let list = state.showAll ? Library.filter({ sort: 'number' }) : withEpgChannels();
    if (state.group) list = list.filter(ch => ch.group === state.group);
    return list.sort((a, b) => (a.chno || 99999) - (b.chno || 99999) || a.title.localeCompare(b.title, 'id'));
  }
  function windowStart() {
    const hours = Store.state.settings.epgGridHours || 3;
    if (state.anchor != null) return state.anchor;
    const now = Date.now();
    const step = 30 * 60000;
    const start = Math.floor((now - 30 * 60000) / step) * step;
    return start;
  }
  function groupNames() {
    const names = new Set(Library.all().map(ch => ch.group));
    return [...names].sort((a, b) => a.localeCompare(b, 'id'));
  }
  function ruler(startMs, hours) {
    const ticks = [];
    const total = hours * 60;
    for (let m = 0; m <= total; m += 15) {
      const d = new Date(startMs + m * 60000);
      const major = m % 60 === 0;
      ticks.push(`<span class="tick ${major ? 'major' : ''}" style="left:${(m / total) * 100}%">${major ? U.fmtTime(d) : ''}</span>`);
    }
    return `<div class="epg-ruler"><span class="ruler-label">Program</span>${ticks.join('')}</div>`;
  }
  function render(root) {
    const sources = EPG.enabledSources();
    if (!sources.length) {
      V.mount(root, `
        ${V.stickyHeader('<div><h1>EPG Guide</h1><p>Jadwal program dari sumber XMLTV</p></div>')}
        ${V.empty({
          icon: '🗓',
          title: 'EPG belum diatur',
          text: 'Tambahkan sumber XMLTV di Pengaturan → EPG. Tanpa EPG, daftar channel tetap bisa ditonton, hanya jadwal program yang tidak muncul.',
          action: 'open-epg-settings',
          actionLabel: 'Atur EPG',
        })}`);
      root.onclick = ev => { if (ev.target.closest('[data-act="open-epg-settings"]')) App.go('settings'); };
      return;
    }
    const hours = Store.state.settings.epgGridHours || 3;
    const start = windowStart();
    const end = start + hours * 3600000;
    const list = visibleChannels();
    const total = Library.count();
    const groups = groupNames();
    const nowPct = ((Date.now() - start) / (end - start)) * 100;
    const renderRow = ch => {
      const progs = EPG.dayPrograms(ch.key, start, hours);
      const blocks = progs.map(p => {
        const s = Math.max(p.s, start);
        const e = Math.min(p.e, end);
        const left = ((s - start) / (end - start)) * 100;
        const width = Math.max(((e - s) / (end - start)) * 100, 0.6);
        const live = p.s <= Date.now() && Date.now() < p.e;
        const reminded = p.s > Date.now() && window.Reminder && Reminder.has(ch.key, p.s);
        const timeStr = `${U.fmtTime(new Date(p.s))}–${U.fmtTime(new Date(p.e))}`;
        return `<button class="epg-prog ${live ? 'is-live' : ''} ${reminded ? 'has-reminder' : ''}" data-focusable="true"
          data-prog="${V.esc(ch.key)}|${p.s}" style="left:${left}%;width:${width}%"
          data-epg-ch="${V.esc(ch.title)}" data-epg-title="${V.esc(p.t)}" data-epg-time="${V.esc(timeStr)}" data-epg-desc="${V.esc((p.d || '').slice(0, 220))}"
          data-focus-id="prog-${V.esc(ch.key)}-${p.s}">
          <span class="p-title">${V.esc(p.t)}</span>
          <span class="p-time">${U.fmtTime(new Date(p.s))}</span>
        </button>`;
      }).join('');
      return `<div class="epg-row">
        <button class="epg-ch" data-focusable="true" data-ch-key="${V.esc(ch.key)}" data-focus-id="epgch-${V.esc(ch.key)}">
          <span class="epg-ch-logo">${V.logo(ch, { small: true })}</span>
          <span class="epg-ch-text"><span class="epg-ch-name">${V.esc(ch.title)}</span>
            <span class="epg-ch-no">${ch.chno ? 'CH ' + ch.chno : V.esc(ch.group)}</span></span>
        </button>
        <div class="epg-track">${blocks || '<span class="epg-noprog">Tidak ada info program</span>'}</div>
      </div>`;
    };
    const displayList = list.slice(0, 120);
    const chips = [
      V.chip('Semua', { active: !state.group, act: 'epg-group', value: '' }),
      ...groups.slice(0, 14).map(g => V.chip(g, { active: state.group === g, act: 'epg-group', value: g })),
    ].join('');
    V.mount(root, `
      ${V.stickyHeader(`
        <div><h1>EPG Guide</h1><p>${U.fmtDate(new Date(start))} · ${U.fmtTime(new Date(start))}–${U.fmtTime(new Date(end))}</p></div>
        <div class="head-actions">
          <button class="tool-btn" data-focusable="true" data-act="epg-prev">‹ Sebelumnya</button>
          <button class="tool-btn" data-focusable="true" data-act="epg-now">Sekarang</button>
          <button class="tool-btn" data-focusable="true" data-act="epg-next">Berikutnya ›</button>
          <button class="tool-btn" data-focusable="true" data-act="epg-refresh"><span class="ico">⟳</span>EPG</button>
        </div>`)}
      <div class="chips epg-chips">
        ${chips}
        <button class="chip ${state.showAll ? 'is-active' : ''}" data-focusable="true" data-act="epg-all">Semua channel (${total})</button>
      </div>
      ${list.length ? `
      <div class="epg-preview" id="epg-preview"><span class="epg-prev-meta">Arahkan fokus ke acara untuk melihat detail</span></div>
      <div class="epg-table" style="--hours:${hours}">
        ${ruler(start, hours)}
        <div class="epg-body" id="epg-body"></div>
      </div>
      ${list.length > 120 ? `<p class="hint">Menampilkan 120 dari ${list.length} channel untuk menjaga performa.</p>` : ''}
      ${!withEpgChannels().length ? `<p class="hint">Belum ada channel yang terpetakan ke EPG. Buka Pengaturan → EPG → Pemetaan untuk mencocokkan manual.</p>` : ''}
      ` : V.empty({ icon: '🗓', title: 'Tidak ada channel', text: 'Kategori ini belum punya channel dengan EPG.' })}`);
    const epgBody = root.querySelector('#epg-body');
    if (epgBody && displayList.length) V.grid(epgBody, displayList, renderRow, { batch: 24 });
    if (epgBody && nowPct >= 0 && nowPct <= 100) {
      const nowLine = document.createElement('span');
      nowLine.className = 'epg-now';
      nowLine.style.left = `calc(200px + (100% - 200px) * ${nowPct / 100})`;
      epgBody.appendChild(nowLine);
    }
    root.onclick = onClick;
    root.onfocusin = ev => {
      const btn = ev.target && ev.target.closest && ev.target.closest('.epg-prog');
      const box = document.getElementById('epg-preview');
      if (!btn || !box) return;
      const t = btn.getAttribute('data-epg-title') || '';
      const chName = btn.getAttribute('data-epg-ch') || '';
      const tm = btn.getAttribute('data-epg-time') || '';
      const desc = btn.getAttribute('data-epg-desc') || '';
      box.innerHTML = `<div class="epg-prev-top"><strong>${V.esc(t)}</strong><span class="epg-prev-meta">${V.esc(chName)} · ${V.esc(tm)}</span></div>${desc ? `<p class="epg-prev-desc">${V.esc(desc)}</p>` : ''}`;
    };
    if (list.length) {
      const current = root.querySelector('.epg-prog.is-live');
      if (current) Focus.focus(current, { scroll: false });
    }
  }
  function onClick(ev) {
    const act = ev.target.closest('[data-act]');
    if (act) {
      const name = act.dataset.act;
      if (name === 'epg-prev' || name === 'epg-next') {
        const hours = Store.state.settings.epgGridHours || 3;
        state.anchor = windowStart() + (name === 'epg-next' ? 1 : -1) * hours * 3600000;
        render(ev.currentTarget || document.getElementById('view-epg'));
        Focus.focus(document.querySelector('[data-act="epg-next"]'));
        return;
      }
      if (name === 'epg-now') {
        state.anchor = null;
        render(document.getElementById('view-epg'));
        Focus.focus(document.querySelector('[data-act="epg-now"]'));
        return;
      }
      if (name === 'epg-group') {
        state.group = act.dataset.value || null;
        render(document.getElementById('view-epg'));
        const chip = document.querySelector(`[data-act="epg-group"][data-value="${CSS.escape(act.dataset.value || '')}"]`);
        if (chip) Focus.focus(chip);
        return;
      }
      if (name === 'epg-all') {
        state.showAll = !state.showAll;
        render(document.getElementById('view-epg'));
        Focus.focus(document.querySelector('[data-act="epg-all"]'));
        return;
      }
      if (name === 'epg-refresh') {
        const close = UI.busy('Memperbarui EPG…');
        EPG.refreshAll().then(() => {
          close();
          Library.load().then(() => { render(document.getElementById('view-epg')); UI.toast('EPG diperbarui'); });
        }).catch(err => { close(); UI.toast(err.message, { type: 'error' }); });
        return;
      }
    }
    const ch = ev.target.closest('[data-ch-key]');
    if (ch) {
      const list = visibleChannels();
      App.playKey(ch.dataset.chKey, list);
      return;
    }
    const prog = ev.target.closest('[data-prog]');
    if (prog) {
      const [key, start] = prog.dataset.prog.split('|');
      showProgram(key, +start);
    }
  }
  function showProgram(channelKey, startMs) {
    const ch = Library.get(channelKey);
    if (!ch) return;
    const programs = EPG.programsFor(channelKey) || [];
    const p = programs.find(x => x.s === startMs);
    if (!p) return;
    const status = p.e < Date.now() ? 'Sudah lewat' : p.s > Date.now() ? 'Akan datang' : 'Sedang tayang';
    const upcoming = p.s > Date.now();
    const hasReminder = upcoming && Reminder.has(channelKey, p.s);
    UI.open({
      title: p.t,
      subtitle: `${ch.title} · ${U.fmtDate(new Date(p.s))}`,
      html: `
        <div class="prog-detail">
          <div class="prog-meta"><span class="badge">${U.fmtTime(new Date(p.s))}–${U.fmtTime(new Date(p.e))}</span>
            <span class="badge badge-info">${status}</span>
            ${p.g && p.g.length ? `<span class="badge">${V.esc(p.g.join(', '))}</span>` : ''}
            ${p.ep ? `<span class="badge">Ep. ${V.esc(p.ep)}</span>` : ''}</div>
          <p class="prog-desc">${V.esc(p.d || 'Tidak ada deskripsi program.')}</p>
        </div>`,
      actions: [
        { label: 'Tutup', value: null },
        ...(upcoming ? [{ label: hasReminder ? 'Batalkan pengingat' : 'Ingatkan', value: 'remind' }] : []),
        { label: 'Tonton channel', value: 'watch', primary: true },
      ],
      width: '640px',
    }).then(res => {
      if (!res) return;
      if (res.action === 'watch') { App.playKey(channelKey, visibleChannels()); return; }
      if (res.action !== 'remind') return;
      const added = Reminder.toggle({
        channelKey,
        channel: ch.title,
        title: p.t,
        start: p.s,
        stop: p.e,
      });
      markReminder(channelKey, p.s, added);
      if (added) UI.toast(`Pengingat diset untuk ${U.fmtTime(new Date(p.s))}`, { ms: 4000 });
      else UI.toast('Pengingat dibatalkan');
    });
  }
  /** Tandai blok program tanpa render ulang seluruh grid. */
  function markReminder(channelKey, startMs, on) {
    document.querySelectorAll('#view-epg [data-prog]').forEach(el => {
      const [key, start] = String(el.dataset.prog || '').split('|');
      if (key === channelKey && Number(start) === Number(startMs)) {
        el.classList.toggle('has-reminder', !!on);
      }
    });
  }
  return { render };
})();
window.EpgView = EpgView;;


/* js/views/manage.js */
const ManageView = (() => {
  const state = { term: '', onlyHidden: false };
  function render(root) {
    const counts = Library.counts();
    let list = Library.filter({
      term: state.term, includeHidden: true, sort: 'number',
    });
    if (state.onlyHidden) list = list.filter(ch => Store.isHidden(ch.key));
    V.mount(root, `
      ${V.stickyHeader(`
        <div><h1>Kelola Channel</h1><p>${counts.total} channel · ${counts.hidden} disembunyikan</p></div>
        <div class="head-actions">
          <button class="tool-btn" data-focusable="true" data-act="m-search"><span class="ico">⌕</span>${state.term ? V.esc(state.term) : 'Cari'}</button>
          <button class="tool-btn ${state.onlyHidden ? 'tool-primary' : ''}" data-focusable="true" data-act="m-hidden">Tersembunyi (${counts.hidden})</button>
        </div>`)}
      ${list.length ? `<div class="manage-list" id="manage-list"></div>`
        : V.empty({
            icon: '🗂',
            title: state.term ? `Tidak ada hasil untuk “${state.term}”` : 'Tidak ada channel',
            text: state.onlyHidden ? 'Belum ada channel yang disembunyikan.' : 'Tambahkan playlist dulu untuk mengelola channel.',
            action: 'm-reset', actionLabel: 'Reset filter',
          })}
      <p class="hint">Pilih channel untuk menonton, menjadikan favorit, menyembunyikan, atau mengatur pemetaan EPG.</p>`);
    if (list.length) {
      const host = root.querySelector('#manage-list');
      host.innerHTML = list.map(ch => {
        const hidden = Store.isHidden(ch.key);
        const fav = Store.isFavorite(ch.key);
        const mapped = EPG.getMapping(ch.key);
        return `<button class="manage-row ${hidden ? 'is-hidden' : ''}" data-focusable="true" data-ch-key="${V.esc(ch.key)}">
          <span class="m-logo">${V.logo(ch, { small: true })}</span>
          <span class="m-main">
            <span class="m-title">${ch.chno ? `<span class="ch-no">${ch.chno}</span>` : ''}${V.esc(ch.title)}</span>
            <span class="m-sub">${V.esc(ch.group)} · ${V.esc(ch.playlistName || '')}</span>
          </span>
          <span class="m-badges">
            ${fav ? '<span class="badge badge-info">★ Favorit</span>' : ''}
            ${hidden ? '<span class="badge badge-warn">Disembunyikan</span>' : ''}
            ${ch.dup ? '<span class="badge badge-dim">Duplikat</span>' : ''}
            ${mapped ? '<span class="badge">EPG</span>' : '<span class="badge badge-dim">Tanpa EPG</span>'}
          </span>
        </button>`;
      }).join('');
    }
    root.onclick = onClick;
  }
  function onClick(ev) {
    const root = document.getElementById('view-manage');
    if (ev.target.closest('[data-act="m-search"]')) { searchFlow(root); return; }
    if (ev.target.closest('[data-act="m-hidden"]')) {
      state.onlyHidden = !state.onlyHidden;
      render(root);
      Focus.focus(root.querySelector('[data-act="m-hidden"]'));
      return;
    }
    if (ev.target.closest('[data-act="m-reset"]')) {
      state.term = '';
      state.onlyHidden = false;
      render(root);
      Focus.focusFirst(root);
      return;
    }
    const row = ev.target.closest('[data-ch-key]');
    if (row) openOptions(root, row.dataset.chKey);
  }
  function searchFlow(root) {
    UI.prompt({
      title: 'Cari channel',
      label: 'Nama, kategori, atau nomor',
      value: state.term,
      okText: 'Cari',
      hint: 'Kosongkan untuk menampilkan semua channel.',
    }).then(value => {
      if (value == null) return;
      state.term = String(value).trim();
      render(root);
      Focus.focus(root.querySelector('[data-act="m-search"]'));
    });
  }
  function openOptions(root, key) {
    const ch = Library.get(key);
    if (!ch) return;
    const hidden = Store.isHidden(key);
    const fav = Store.isFavorite(key);
    const mapped = EPG.getMapping(key);
    UI.choice({
      title: ch.title,
      subtitle: `${ch.group} · ${ch.playlistName || 'playlist'}`,
      items: [
        { label: 'Tonton sekarang', value: 'watch', note: '' },
        { label: fav ? 'Hapus dari favorit' : 'Tambah ke favorit', value: 'fav', note: fav ? '★' : '☆' },
        { label: hidden ? 'Tampilkan channel' : 'Sembunyikan channel', value: 'hide', note: hidden ? 'sedang disembunyikan' : '' },
        { label: 'Atur pemetaan EPG', value: 'epg', note: mapped ? `EPG: ${mapped.id}` : 'belum terpetakan' },
      ],
    }).then(value => {
      if (!value) return;
      if (value === 'watch') {
        App.playKey(key, Library.filter({ includeHidden: true, sort: 'number' }));
        return;
      }
      if (value === 'fav') {
        const added = Store.toggleList('favorites', key);
        UI.toast(added ? 'Ditambahkan ke favorit' : 'Dihapus dari favorit');
        render(root);
        Focus.focus(root.querySelector(`[data-ch-key="${cssEscape(key)}"]`));
        return;
      }
      if (value === 'hide') {
        const added = Store.toggleList('hidden', key);
        UI.toast(added ? 'Channel disembunyikan' : 'Channel ditampilkan kembali');
        render(root);
        const target = root.querySelector(`[data-ch-key="${cssEscape(key)}"]`);
        if (target) Focus.focus(target); else Focus.focusFirst(root);
        return;
      }
      if (value === 'epg') {
        App.go('epg-map', { focusKey: key });
      }
    });
  }
  function cssEscape(value) {
    return String(value).replace(/["\\]/g, '\\$&');
  }
  return { render };
})();
window.ManageView = ManageView;;


/* js/views/search.js */
const SearchView = (() => {
  const state = { term: '', channels: [], programs: [] };
  function render(root) {
    state.channels = [];
    state.programs = [];
    V.mount(root, `
      ${V.stickyHeader(`<div><h1>Cari</h1><p>Channel, kategori, dan program EPG</p></div>`)}
      <button class="search-box" data-focusable="true" data-act="search-open">
        <span class="ico">⌕</span>
        <span class="search-text">${state.term ? V.esc(state.term) : 'Ketik nama channel atau program…'}</span>
        <span class="search-key">OK</span>
      </button>
      ${Store.state.searchHistory.length ? `
        <div class="chips search-recent">
          ${Store.state.searchHistory.map(t => `<button class="chip" data-focusable="true" data-term="${V.esc(t)}">${V.esc(t)}</button>`).join('')}
        </div>` : ''}
      <div id="search-results"></div>`);
    root.onclick = onClick;
    if (state.term) runSearch(root, state.term);
  }
  function onClick(ev) {
    const root = document.getElementById('view-search');
    if (ev.target.closest('[data-act="search-open"]')) { openSearch(root); return; }
    const termEl = ev.target.closest('[data-term]');
    if (termEl) { state.term = termEl.dataset.term; runSearch(root, state.term); return; }
    const ch = ev.target.closest('[data-ch-key]');
    if (ch) { App.playKey(ch.dataset.chKey, state.channels); return; }
    const prog = ev.target.closest('[data-prog]');
    if (prog) {
      const [key] = prog.dataset.prog.split('|');
      const chItem = Library.get(key);
      if (chItem) App.playKey(key, state.channels.length ? state.channels : [chItem]);
    }
  }
  function openSearch(root) {
    UI.prompt({
      title: 'Cari',
      label: 'Nama channel atau program',
      value: state.term,
      placeholder: 'contoh: bola, berita, RCTI',
      okText: 'Cari',
      hint: 'Gunakan tombol OK untuk membuka keyboard TV.',
    }).then(value => {
      if (value == null) return;
      const term = String(value).trim();
      if (!term) return;
      state.term = term;
      Store.pushSearch(term);
      render(root);
      runSearch(root, term);
      const first = document.querySelector('#search-results [data-focusable="true"]');
      if (first) Focus.focus(first);
      else Focus.focusFirst(root);
    });
  }
  function runSearch(root, term) {
    const { channels, programs } = Library.search(term, 40);
    state.channels = channels;
    const channelByKey = new Map(Library.all().map(c => [c.key, c]));
    const progRows = programs.slice(0, 30).map(p => {
      const owner = Library.channelForXmltv(p.c, p.sourceId);
      return `<button class="prog-row" data-focusable="true" data-prog="${V.esc(owner ? owner.key : '')}|${p.s}">
        <span class="prog-time">${U.fmtTime(new Date(p.s))}</span>
        <span class="prog-main"><span class="prog-title">${V.esc(p.t)}</span>
          <span class="prog-sub">${owner ? V.esc(owner.title) : V.esc(p.c)}</span></span>
        <span class="prog-day">${U.fmtDate(new Date(p.s))}</span>
      </button>`;
    }).join('');
    const result = root.querySelector('#search-results');
    if (!result) return;
    if (!channels.length && !programs.length) {
      result.innerHTML = V.empty({
        icon: '⌕', title: `Tidak ada hasil untuk “${term}”`,
        text: 'Coba kata yang lebih pendek, atau pastikan playlist dan EPG sudah dimuat.',
      });
      return;
    }
    result.innerHTML = `
      ${channels.length ? `
        <section class="row-block"><div class="section-head"><div><h2>Channel</h2><p>${channels.length} hasil</p></div></div>
        <div class="grid" id="search-grid"></div></section>` : ''}
      ${programs.length ? `
        <section class="row-block"><div class="section-head"><div><h2>Program</h2><p>${programs.length} hasil</p></div></div>
        <div class="prog-list">${progRows || '<p class="hint">Tidak ada program yang cocok.</p>'}</div></section>` : ''}`;
    if (channels.length) {
      V.grid(result.querySelector('#search-grid'), channels, ch => V.cardCh(ch, { showGroup: true }));
    }
  }
  return { render };
})();
window.SearchView = SearchView;;


/* js/views/playlists.js */
const PlaylistsView = (() => {
  /** URL tidak pernah ditampilkan utuh: token langganan jangan sampai terlihat. */
  function hiddenUrlLine(p) {
    const label = p.type === 'xtream' ? 'Alamat server disembunyikan' : 'URL playlist disembunyikan';
    const extra = [p.type === 'xtream' ? 'Xtream' : 'M3U', p.enabled ? '' : 'nonaktif'].filter(Boolean).join(' · ');
    return `<div class="pl-url pl-url-hidden">${V.icon('lock')}<span>${label}</span><em>${extra}</em></div>`;
  }
  function accountLine(acc) {
    if (!acc) return '';
    const parts = [acc.status || 'Active'];
    if (acc.exp) {
      const days = Math.ceil((acc.exp - Date.now()) / 86400000);
      parts.push(days > 0 ? `berlaku s/d ${U.fmtDate(new Date(acc.exp))} (${days} hari lagi)` : 'sudah berakhir');
    } else {
      parts.push('tanpa batas waktu');
    }
    if (acc.maxCons) parts.push(`koneksi ${acc.activeCons || 0}/${acc.maxCons}`);
    return parts.join(' · ');
  }
  function render(root) {
    const list = Playlists.list();
    const enabled = list.filter(p => p.enabled).length;
    V.mount(root, `
      ${V.stickyHeader(`
        <div><h1>Playlist</h1><p>${list.length} playlist · ${enabled} aktif</p></div>
        <div class="head-actions">
          <button class="tool-btn tool-primary" data-focusable="true" data-act="pl-add">+ Tambah</button>
          <button class="tool-btn" data-focusable="true" data-act="pl-qr">QR Ponsel</button>
          <button class="tool-btn" data-focusable="true" data-act="pl-refresh-all"><span class="ico">⟳</span>Refresh semua</button>
        </div>`)}
      ${!list.length ? V.empty({
        icon: '📋',
        title: 'Belum ada playlist',
        text: 'Tempel URL M3U/M3U8 atau masuk dengan akun Xtream Codes dari providermu. Aplikasi ini tidak menyertakan channel bawaan.',
        action: 'pl-add', actionLabel: 'Tambah playlist',
      }) : `
      <div class="pl-list">
        ${list.map(p => `
          <div class="pl-card ${p.enabled ? '' : 'is-off'}">
            <div class="pl-head">
              <span class="pl-dot ${p.status === 'ok' ? 'ok' : p.status === 'error' ? 'err' : 'idle'}"></span>
              <div class="pl-title-wrap">
                <div class="pl-title">${V.esc(p.name)}</div>
                ${hiddenUrlLine(p)}
              </div>
              <span class="pl-status">${statusLabel(p)}</span>
            </div>
            <div class="pl-stats">
              <span><b>${p.channelCount || 0}</b> channel</span>
              <span><b>${p.groupCount || 0}</b> kategori</span>
              <span><b>${p.vodCount || 0}</b> VOD</span>
              ${p.epgUrl ? '<span class="badge badge-info">EPG otomatis</span>' : ''}
              <span class="dim">${p.lastRefresh ? 'Diperbarui ' + U.fmtDate(new Date(p.lastRefresh)) : 'Belum dimuat'}</span>
            </div>
            ${p.type === 'xtream' && p.account ? `<div class="pl-account ${p.account.exp && p.account.exp - Date.now() < 7 * 86400000 ? 'is-warn' : ''}">${V.esc(accountLine(p.account))}</div>` : ''}
            ${p.warning ? `<div class="pl-warning">${V.esc(U.redact(p.warning))}</div>` : ''}
            ${p.error ? `<div class="pl-error">${V.esc(U.redact(p.error))}</div>` : ''}
            <div class="pl-actions">
              <button class="btn btn-sm" data-focusable="true" data-act="pl-toggle" data-id="${V.esc(p.id)}">${p.enabled ? 'Nonaktifkan' : 'Aktifkan'}</button>
              <button class="btn btn-sm" data-focusable="true" data-act="pl-refresh" data-id="${V.esc(p.id)}">Refresh</button>
              ${p.type === 'xtream' ? `<button class="btn btn-sm" data-focusable="true" data-act="pl-format" data-id="${V.esc(p.id)}">Live: ${V.esc((p.xtream && p.xtream.format) || 'm3u8')}</button>` : ''}
              <button class="btn btn-sm" data-focusable="true" data-act="pl-rename" data-id="${V.esc(p.id)}">Ubah nama</button>
              ${p.type !== 'xtream' ? `<button class="btn btn-sm" data-focusable="true" data-act="pl-url" data-id="${V.esc(p.id)}">Ganti URL</button>` : ''}
              <button class="btn btn-sm btn-danger" data-focusable="true" data-act="pl-delete" data-id="${V.esc(p.id)}">Hapus</button>
            </div>
          </div>`).join('')}
      </div>
      <p class="hint">URL disamarkan setelah playlist ditambahkan supaya token langganan tidak terlihat. Data disimpan hanya di TV ini.</p>`}
    `);
    root.onclick = onClick;
  }
  function statusLabel(p) {
    if (p.status === 'loading') return '<span class="badge badge-info">Memuat…</span>';
    if (p.status === 'error') return '<span class="badge badge-danger">Gagal</span>';
    if (p.status === 'ok') return '<span class="badge">Siap</span>';
    return '<span class="badge badge-dim">Belum dimuat</span>';
  }
  function onClick(ev) {
    const root = document.getElementById('view-playlists');
    const act = ev.target.closest('[data-act]');
    if (!act) return;
    const id = act.dataset.id;
    const name = act.dataset.act;
    if (name === 'pl-add') { addFlow(root); return; }
    if (name === 'pl-qr') { if (window.QrLogin) window.QrLogin.open(root); return; }
    if (name === 'pl-refresh-all') { refreshAll(root); return; }
    if (!id) return;
    if (name === 'pl-toggle') {
      const item = Playlists.get(id);
      Playlists.setEnabled(id, !item.enabled);
      render(root);
      App.refreshLibrary().then(() => UI.toast(item.enabled ? 'Playlist diaktifkan' : 'Playlist dinonaktifkan'));
      Focus.focusFirst(root);
      return;
    }
    if (name === 'pl-refresh') { refresh(root, id); return; }
    if (name === 'pl-format') {
      const item = Playlists.get(id);
      if (!item || !item.xtream) return;
      UI.choice({
        title: 'Format stream Live',
        subtitle: 'Daftar channel akan dimuat ulang setelah diganti',
        items: [
          { label: 'm3u8 (HLS)', value: 'm3u8', note: 'Paling kompatibel; mendukung kualitas adaptif' },
          { label: 'ts (MPEG-TS)', value: 'ts', note: 'Langsung dari server; cocok bila m3u8 sering gagal' },
        ],
      }).then(value => {
        if (value == null || value === item.xtream.format) return;
        Playlists.update(id, { xtream: { ...item.xtream, format: value } });
        refresh(root, id);
      });
      return;
    }
    if (name === 'pl-url') {
      UI.prompt({
        title: 'Ganti URL playlist',
        label: 'URL M3U / M3U8 baru',
        placeholder: 'http://server:8080/get.php?username=…&type=m3u',
        hint: 'URL lama disembunyikan demi keamanan · kosongkan untuk batal',
      }).then(value => {
        if (value == null || !value.trim()) return;
        if (!U.isHttp(value.trim())) { UI.toast('URL harus diawali http:// atau https://', { type: 'error' }); return; }
        Playlists.update(id, { url: value.trim() });
        refresh(root, id);
      });
      return;
    }
    if (name === 'pl-rename') {
      const item = Playlists.get(id);
      UI.prompt({ title: 'Ubah nama', label: 'Nama playlist', value: item.name }).then(value => {
        if (value == null || !value.trim()) return;
        Playlists.update(id, { name: value.trim() });
        render(root);
        Focus.focusFirst(root);
      });
      return;
    }
    if (name === 'pl-delete') {
      const item = Playlists.get(id);
      UI.confirm({
        title: 'Hapus playlist?',
        message: `"${item.name}" beserta cache channel-nya akan dihapus. Favorit dari playlist ini juga ikut dibersihkan.`,
        okText: 'Hapus', danger: true,
      }).then(ok => {
        if (!ok) return;
        Playlists.remove(id).then(() => {
          App.refreshLibrary();
          render(root);
          Focus.focusFirst(root);
          UI.toast('Playlist dihapus');
        });
      });
    }
  }
  async function addFlow(root) {
    const type = await UI.choice({
      title: 'Tambah playlist',
      subtitle: 'Pilih jenis sumber',
      items: [
        { label: 'URL M3U / M3U8', value: 'm3u', note: 'Tempel alamat playlist' },
        { label: 'Xtream Codes API', value: 'xtream', note: 'Server + username + password — Live, Film, dan Series' },
        { label: 'Login / Kirim via QR Ponsel', value: 'qr', note: 'Scan QR dari kamera HP tanpa mengetik di remote TV' },
      ],
    });
    if (type == null) return;
    if (type === 'qr') { if (window.QrLogin) await window.QrLogin.open(root); }
    else if (type === 'xtream') await xtreamFlow(root);
    else await m3uFlow(root);
  }
  async function m3uFlow(root) {
    const name = await UI.prompt({
      title: 'Tambah playlist',
      subtitle: 'Langkah 1 dari 3',
      label: 'Nama playlist',
      placeholder: 'contoh: Provider Utama',
      hint: 'Tekan BAWAH untuk masuk ke kolom · Simpan untuk konfirmasi',
    });
    if (name == null) return;
    const url = await UI.prompt({
      title: 'Tambah playlist',
      subtitle: 'Langkah 2 dari 3',
      label: 'URL M3U / M3U8',
      placeholder: 'http://server:8080/get.php?username=…&type=m3u',
      hint: 'Tempel URL lengkap · BAWAH masuk ke kolom · OK di Simpan',
    });
    if (url == null || !url.trim()) return;
    const detected = Xtream.parseUrl(url);
    if (detected) {
      const useXtream = await UI.confirm({
        title: 'Akun Xtream terdeteksi',
        message: 'URL ini berasal dari server Xtream Codes. Pakai Xtream API supaya Live, Film, dan Series tampil lengkap dengan kategori dari server?',
        okText: 'Pakai Xtream',
        cancelText: 'Tetap M3U',
      });
      if (useXtream) { await finishXtream(root, name, detected); return; }
    }
    const epgInput = await UI.prompt({
      title: 'Link program guide (EPG)',
      subtitle: 'Langkah 3 dari 3 · opsional',
      label: 'URL XMLTV',
      placeholder: 'http://server/epg.xml — boleh dikosongkan',
      hint: 'Kosongkan lalu pilih Simpan kalau tidak ada · bisa ditambah kapan saja',
    });
    const epgUrl = epgInput && epgInput.trim() && U.isHttp(epgInput.trim()) ? epgInput.trim() : '';
    const close = UI.busy('Mengunduh dan memproses playlist…');
    try {
      const res = await Playlists.addAndFetch({ name: name || 'Playlist', url: url.trim() });
      close();
      render(root);
      Focus.focusFirst(root);
      if (res.ok) {
        UI.toast(`${res.item.name}: ${res.item.channelCount} channel dimuat`);
        App.refreshLibrary();
        if (epgUrl) attachEpg(res.item.name, epgUrl);
      } else {
        UI.toast(`Gagal: ${U.redact(res.error)}`, { type: 'error', ms: 5000 });
      }
    } catch (e) {
      close();
      render(root);
      UI.toast(`Gagal: ${U.redact(e.message)}`, { type: 'error', ms: 5000 });
    }
  }
  /** Tambahkan sumber EPG sekali saja, lalu unduh di latar belakang. */
  function attachEpg(name, url) {
    try {
      if (EPG.sources().some(s => s.url === url)) return;
      const src = EPG.addSource({ name: `${name} · EPG`, url });
      if (!src) return;
      UI.toast('Link EPG ditambahkan, mengunduh di latar belakang…');
      EPG.refreshSource(src.id).catch(e => {
        console.warn('[EPG] gagal unduh:', e && e.message);
      });
    } catch (e) {
      UI.toast('EPG: ' + U.redact(e.message), { type: 'error' });
    }
  }
  async function xtreamFlow(root) {
    const ask = (step, label, placeholder, hint) => UI.prompt({
      title: 'Tambah akun Xtream',
      subtitle: `Langkah ${step} dari 4`,
      label, placeholder, hint,
    });
    const name = await ask(1, 'Nama playlist', 'contoh: Provider Utama', 'Tekan BAWAH untuk masuk ke kolom · Simpan untuk konfirmasi');
    if (name == null) return;
    const server = await ask(2, 'Alamat server', 'http://server.com:8080', 'Alamat dasar saja (host dan port), tanpa /get.php');
    if (server == null || !server.trim()) return;
    const username = await ask(3, 'Username', '', 'Sesuai akun dari provider');
    if (username == null || !username.trim()) return;
    const password = await ask(4, 'Password', '', 'Terlihat saat diketik agar mudah diperiksa');
    if (password == null || !password.trim()) return;
    await finishXtream(root, name, { server, username, password });
  }
  async function finishXtream(root, name, { server, username, password }) {
    const close = UI.busy('Menghubungi server Xtream dan memuat daftar…');
    try {
      const res = await Playlists.addXtream({ name: name || 'Xtream', server, username, password });
      close();
      render(root);
      Focus.focusFirst(root);
      if (res.ok) {
        UI.toast(`${res.item.name}: ${res.item.channelCount} item dimuat`);
        App.refreshLibrary();
      } else {
        UI.toast(`Gagal: ${U.redact(res.error)}`, { type: 'error', ms: 6000 });
      }
    } catch (e) {
      close();
      render(root);
      UI.toast(`Gagal: ${U.redact(e.message)}`, { type: 'error', ms: 6000 });
    }
  }
  async function refresh(root, id) {
    const close = UI.busy('Memperbarui playlist…');
    try {
      await Playlists.refresh(id);
      close();
      render(root);
      Focus.focusFirst(root);
      UI.toast('Playlist diperbarui');
      App.refreshLibrary();
    } catch (e) {
      close();
      render(root);
      UI.toast(`Gagal: ${U.redact(e.message)}`, { type: 'error', ms: 5000 });
    }
  }
  async function refreshAll(root) {
    const close = UI.busy('Memperbarui semua playlist…');
    try {
      const res = await Playlists.refreshAll();
      close();
      render(root);
      Focus.focusFirst(root);
      const failed = (res.results || []).filter(r => !r.ok).length;
      UI.toast(failed ? `${failed} playlist gagal diperbarui` : 'Semua playlist diperbarui');
      App.refreshLibrary();
    } catch (e) {
      close();
      UI.toast(e.message, { type: 'error' });
    }
  }
  return { render };
})();
window.PlaylistsView = PlaylistsView;;


/* js/views/epg-sources.js */
const EpgSourcesView = (() => {
  /** URL XMLTV juga bisa memuat token: jangan pernah tampilkan utuh. */
  function hiddenLine(src) {
    return `<div class="pl-url pl-url-hidden">${V.icon('lock')}<span>URL sumber disembunyikan</span><em>${src.enabled ? 'XMLTV' : 'XMLTV · nonaktif'}</em></div>`;
  }
  function statusBadge(src) {
    if (src.status === 'loading') return '<span class="badge badge-info">Memuat…</span>';
    if (src.status === 'error') return '<span class="badge badge-danger">Gagal</span>';
    if (src.status === 'ok') return '<span class="badge">Siap</span>';
    return '<span class="badge badge-dim">Belum dimuat</span>';
  }
  function render(root) {
    const sources = EPG.sources();
    const active = sources.filter(s => s.enabled).length;
    const mapped = Library.all().filter(ch => EPG.getMapping(ch.key)).length;
    V.mount(root, `
      ${V.stickyHeader(`
        <div><h1>Sumber EPG</h1><p>${sources.length} sumber · ${active} aktif · ${mapped} channel terpetakan</p></div>
        <div class="head-actions">
          <button class="tool-btn tool-primary" data-focusable="true" data-act="es-add">+ Tambah</button>
          <button class="tool-btn" data-focusable="true" data-act="es-refresh-all"><span class="ico">⟳</span>Refresh semua</button>
          <button class="tool-btn" data-focusable="true" data-act="es-map">Pemetaan (${mapped})</button>
        </div>`)}
      ${!sources.length ? V.empty({
        icon: '🗓',
        title: 'Belum ada sumber EPG',
        text: 'Tambahkan URL XMLTV (misalnya dari provider IPTV atau penyedia EPG). Tanpa EPG, channel tetap bisa ditonton.',
        action: 'es-add', actionLabel: 'Tambah sumber EPG',
      }) : `
      <div class="pl-list">
        ${sources.map(src => `
          <div class="pl-card ${src.enabled ? '' : 'is-off'}">
            <div class="pl-head">
              <span class="pl-dot ${src.status === 'ok' ? 'ok' : src.status === 'error' ? 'err' : 'idle'}"></span>
              <div class="pl-title-wrap">
                <div class="pl-title">${V.esc(src.name)}</div>
                ${hiddenLine(src)}
              </div>
              <span class="pl-status">${statusBadge(src)}</span>
            </div>
            <div class="pl-stats">
              <span><b>${src.channelCount || 0}</b> channel XMLTV</span>
              <span><b>${src.programCount || 0}</b> program</span>
              <span class="dim">${src.lastRefresh ? 'Diperbarui ' + U.fmtDate(new Date(src.lastRefresh)) : 'Belum dimuat'}</span>
            </div>
            ${src.error ? `<div class="pl-error">${V.esc(U.redact(src.error))}</div>` : ''}
            <div class="pl-actions">
              <button class="btn btn-sm" data-focusable="true" data-act="es-toggle" data-id="${V.esc(src.id)}">${src.enabled ? 'Nonaktifkan' : 'Aktifkan'}</button>
              <button class="btn btn-sm" data-focusable="true" data-act="es-refresh" data-id="${V.esc(src.id)}">Refresh</button>
              <button class="btn btn-sm" data-focusable="true" data-act="es-rename" data-id="${V.esc(src.id)}">Ubah nama</button>
              <button class="btn btn-sm" data-focusable="true" data-act="es-url" data-id="${V.esc(src.id)}">Ganti URL</button>
              <button class="btn btn-sm btn-danger" data-focusable="true" data-act="es-delete" data-id="${V.esc(src.id)}">Hapus</button>
            </div>
          </div>`).join('')}
      </div>
      <p class="hint">File XMLTV besar (5–50 MB) diunduh sekali lalu disimpan di cache TV. Refresh manual atau otomatis tiap ${Store.state.settings.epgRefreshHours} jam.</p>`}
    `);
    root.onclick = onClick;
  }
  function onClick(ev) {
    const root = document.getElementById('view-epg-sources');
    const act = ev.target.closest('[data-act]');
    if (!act) return;
    const name = act.dataset.act;
    const id = act.dataset.id;
    if (name === 'es-add') { addFlow(root); return; }
    if (name === 'es-refresh-all') { refreshAll(root); return; }
    if (name === 'es-map') { App.go('epg-map'); return; }
    if (!id) return;
    if (name === 'es-toggle') {
      const src = EPG.sources().find(s => s.id === id);
      if (!src) return;
      EPG.updateSource(id, { enabled: !src.enabled });
      render(root);
      Focus.focusFirst(root);
      UI.toast(src.enabled ? 'Sumber EPG dinonaktifkan' : 'Sumber EPG diaktifkan');
      return;
    }
    if (name === 'es-refresh') { refreshOne(root, id); return; }
    if (name === 'es-rename') {
      const src = EPG.sources().find(s => s.id === id);
      UI.prompt({ title: 'Ubah nama sumber', label: 'Nama', value: src ? src.name : '' }).then(value => {
        if (value == null || !value.trim()) return;
        EPG.updateSource(id, { name: value.trim() });
        render(root);
        Focus.focusFirst(root);
      });
      return;
    }
    if (name === 'es-url') {
      UI.prompt({
        title: 'Ganti URL sumber EPG',
        label: 'URL XMLTV baru',
        placeholder: 'http://server/epg.xml.gz',
        hint: 'URL lama disembunyikan demi keamanan · kosongkan untuk batal',
      }).then(value => {
        if (value == null || !value.trim()) return;
        if (!U.isHttp(value.trim())) { UI.toast('URL harus diawali http:// atau https://', { type: 'error' }); return; }
        try { EPG.updateSource(id, { url: value.trim() }); }
        catch (e) { UI.toast(U.redact(e.message), { type: 'error' }); return; }
        refreshOne(root, id);
      });
      return;
    }
    if (name === 'es-delete') {
      const src = EPG.sources().find(s => s.id === id);
      UI.confirm({
        title: 'Hapus sumber EPG?',
        message: `"${src ? src.name : ''}" dan cache programnya akan dihapus. Pemetaan manual ke sumber ini ikut dibersihkan.`,
        okText: 'Hapus', danger: true,
      }).then(ok => {
        if (!ok) return;
        EPG.removeSource(id).then(() => {
          render(root);
          Focus.focusFirst(root);
          UI.toast('Sumber EPG dihapus');
          App.refreshLibrary();
        });
      });
    }
  }
  function addFlow(root) {
    UI.prompt({
      title: 'Tambah sumber EPG',
      subtitle: 'Langkah 1 dari 2',
      label: 'Nama sumber',
      placeholder: 'contoh: EPG Provider',
    }).then(name => {
      if (name == null) return;
      UI.prompt({
        title: 'Tambah sumber EPG',
        subtitle: 'Langkah 2 dari 2',
        label: 'URL XMLTV',
        placeholder: 'http://server/epg.xml.gz',
        hint: 'Tempel URL file XMLTV. Tekan OK untuk membuka keyboard TV.',
      }).then(async url => {
        if (url == null || !url.trim()) return;
        let src;
        try {
          src = EPG.addSource({ name: name || 'EPG', url: url.trim() });
        } catch (e) {
          UI.toast(U.redact(e.message), { type: 'error' });
          return;
        }
        const close = UI.busy('Mengunduh XMLTV…');
        try {
          const stats = await EPG.refreshSource(src.id);
          close();
          libraryRemap();
          render(root);
          Focus.focusFirst(root);
          UI.toast(`${src.name}: ${stats.channels} channel, ${stats.programmes} program`);
        } catch (e) {
          close();
          render(root);
          Focus.focusFirst(root);
          UI.toast(`Gagal: ${e.message}`, { type: 'error', ms: 5000 });
        }
      });
    });
  }
  async function refreshOne(root, id) {
    const close = UI.busy('Memperbarui EPG…');
    try {
      const stats = await EPG.refreshSource(id);
      close();
      libraryRemap();
      render(root);
      Focus.focusFirst(root);
      UI.toast(`EPG diperbarui: ${stats.programmes} program`);
    } catch (e) {
      close();
      render(root);
      UI.toast(`Gagal: ${e.message}`, { type: 'error', ms: 5000 });
    }
  }
  async function refreshAll(root) {
    const close = UI.busy('Memperbarui semua sumber EPG…');
    try {
      await EPG.refreshAll();
      close();
      libraryRemap();
      render(root);
      Focus.focusFirst(root);
      const errors = EPG.sources().filter(s => s.status === 'error').length;
      UI.toast(errors ? `${errors} sumber gagal diperbarui` : 'Semua sumber EPG diperbarui');
    } catch (e) {
      close();
      UI.toast(U.redact(e.message), { type: 'error' });
    }
  }
  function libraryRemap() {
    try { EPG.remap(Library.all()); } catch (e) { console.warn(e); }
    document.dispatchEvent(new CustomEvent('library:changed'));
  }
  return { render };
})();
window.EpgSourcesView = EpgSourcesView;;


/* js/views/epg-map.js */
const EpgMapView = (() => {
  const state = { term: '', showAll: true };
  function sourceName(id) {
    const src = EPG.sources().find(s => s.id === id);
    return src ? src.name : 'EPG';
  }
  function render(root, params = {}) {
    const sources = EPG.enabledSources();
    if (!sources.length) {
      V.mount(root, `
        ${V.stickyHeader('<div><h1>Pemetaan EPG</h1><p>Hubungkan channel dengan jadwal XMLTV</p></div>')}
        ${V.empty({
          icon: '🔗',
          title: 'Belum ada sumber EPG aktif',
          text: 'Tambahkan sumber XMLTV dulu. Setelah itu channel bisa dipetakan otomatis berdasarkan tvg-id/nama, atau manual.',
          action: 'em-add', actionLabel: 'Tambah sumber EPG',
        })}`);
      root.onclick = ev => {
        if (ev.target.closest('[data-act="em-add"]')) App.go('epg-sources');
      };
      return;
    }
    let list = Library.filter({ term: state.term, includeHidden: true, sort: 'number' });
    const mapped = list.filter(ch => EPG.getMapping(ch.key));
    const manual = mapped.filter(ch => {
      const m = EPG.getMapping(ch.key);
      return m && m.how === 'manual';
    });
    const unmapped = list.filter(ch => !EPG.getMapping(ch.key));
    if (!state.showAll) list = unmapped;
    const shown = list.slice(0, 250);
    V.mount(root, `
      ${V.stickyHeader(`
        <div><h1>Pemetaan EPG</h1><p>${mapped.length} terpetakan · ${manual.length} manual · ${unmapped.length} belum</p></div>
        <div class="head-actions">
          <button class="tool-btn" data-focusable="true" data-act="em-search"><span class="ico">⌕</span>${state.term ? V.esc(state.term) : 'Cari channel'}</button>
          <button class="tool-btn" data-focusable="true" data-act="em-auto">Petakan otomatis</button>
          <button class="tool-btn ${state.showAll ? '' : 'tool-primary'}" data-focusable="true" data-act="em-filter">${state.showAll ? 'Semua channel' : 'Hanya belum'}</button>
        </div>`)}
      ${shown.length ? `<div class="map-list">${shown.map(ch => {
        const m = EPG.getMapping(ch.key);
        return `<button class="map-row" data-focusable="true" data-ch-key="${V.esc(ch.key)}">
          <span class="m-logo">${V.logo(ch, { small: true })}</span>
          <span class="m-main">
            <span class="m-title">${ch.chno ? `<span class="ch-no">${ch.chno}</span>` : ''}${V.esc(ch.title)}</span>
            <span class="m-sub">${V.esc(ch.group)}${ch.tvgId ? ` · tvg-id: ${V.esc(ch.tvgId)}` : ''}</span>
          </span>
          <span class="map-status">
            ${m ? `<span class="badge ${m.how === 'manual' ? 'badge-info' : ''}">${V.esc(m.how)}</span>
              <span class="map-detail">${V.esc(sourceName(m.sourceId))} · ${V.esc(m.id)}</span>`
              : '<span class="badge badge-warn">belum terpetakan</span>'}
          </span>
        </button>`;
      }).join('')}</div>` : V.empty({
        icon: '🔗',
        title: state.term ? `Tidak ada hasil untuk “${state.term}”` : 'Semua channel sudah terpetakan',
        text: state.term ? 'Coba kata lain.' : 'Channel baru akan dipetakan otomatis saat EPG dimuat.',
      })}
      <p class="hint">Pemetaan manual menang atas otomatis. Pilih channel untuk mencari pasangannya di daftar XMLTV.
      ${list.length > shown.length ? ` Menampilkan ${shown.length} dari ${list.length} channel.` : ''}</p>`);
    root.onclick = onClick;
    if (params.focusKey) {
      const row = root.querySelector(`[data-ch-key="${cssEscape(params.focusKey)}"]`);
      if (row) Focus.focus(row);
    }
  }
  function onClick(ev) {
    const root = document.getElementById('view-epg-map');
    const act = ev.target.closest('[data-act]');
    if (act) {
      const name = act.dataset.act;
      if (name === 'em-search') { searchFlow(root); return; }
      if (name === 'em-filter') {
        state.showAll = !state.showAll;
        render(root);
        Focus.focus(root.querySelector('[data-act="em-filter"]'));
        return;
      }
      if (name === 'em-auto') {
        EPG.remap(Library.all());
        render(root);
        Focus.focus(root.querySelector('[data-act="em-auto"]'));
        UI.toast('Pemetaan otomatis dihitung ulang');
        return;
      }
    }
    const row = ev.target.closest('[data-ch-key]');
    if (row) openMapping(root, row.dataset.chKey);
  }
  function searchFlow(root) {
    UI.prompt({
      title: 'Cari channel',
      label: 'Nama atau kategori',
      value: state.term,
      okText: 'Cari',
      hint: 'Kosongkan untuk semua channel.',
    }).then(value => {
      if (value == null) return;
      state.term = String(value).trim();
      render(root);
      Focus.focus(root.querySelector('[data-act="em-search"]'));
    });
  }
  function openMapping(root, key) {
    const ch = Library.get(key);
    if (!ch) return;
    const m = EPG.getMapping(key);
    const actions = [
      { label: 'Pilih channel XMLTV…', value: 'pick' },
    ];
    if (m) actions.push({ label: 'Lepas pemetaan', value: 'clear' });
    actions.push({ label: 'Tonton channel', value: 'watch' });
    UI.choice({
      title: ch.title,
      subtitle: `${ch.group}${m ? ` · sekarang: ${sourceName(m.sourceId)} / ${m.id}` : ' · belum terpetakan'}`,
      items: actions,
    }).then(value => {
      if (!value) return;
      if (value === 'clear') {
        EPG.setManual(key, null, null);
        render(root, { focusKey: key });
        UI.toast('Pemetaan dilepas');
        return;
      }
      if (value === 'watch') {
        App.playKey(key, Library.filter({ includeHidden: true, sort: 'number' }));
        return;
      }
      pickXmltv(root, ch, key);
    });
  }
  function pickXmltv(root, ch, key) {
    const choices = EPG.channelChoices();
    if (!choices.length) {
      UI.toast('Daftar channel XMLTV masih kosong — refresh EPG dulu', { type: 'error' });
      return;
    }
    const wanted = U.baseName(ch.tvgName || ch.title);
    const sorted = [...choices].sort((a, b) => {
      const sa = U.baseName((a.names && a.names[0]) || a.id) === wanted ? 0 : 1;
      const sb = U.baseName((b.names && b.names[0]) || b.id) === wanted ? 0 : 1;
      return sa - sb || String((a.names && a.names[0]) || a.id).localeCompare(String((b.names && b.names[0]) || b.id), 'id');
    });
    const items = sorted.slice(0, 400).map(item => ({
      label: `${(item.names && item.names[0]) || item.id}`,
      value: `${item.sourceId}|${item.id}`,
      note: `${item.sourceName} · ${item.id}`,
    }));
    UI.choice({
      title: 'Pilih channel XMLTV',
      subtitle: `Untuk “${ch.title}”`,
      items,
      width: '720px',
    }).then(value => {
      if (!value) return;
      const [sourceId, id] = value.split('|');
      EPG.setManual(key, sourceId, id);
      render(root, { focusKey: key });
      UI.toast('Pemetaan disimpan');
    });
  }
  function cssEscape(value) {
    return String(value).replace(/["\\]/g, '\\$&');
  }
  return { render };
})();
window.EpgMapView = EpgMapView;;


/* js/views/settings.js */
const SettingsView = (() => {
  const S = () => Store.state.settings;
  function row(act, title, sub, value = '', extra = '') {
    return `<button class="set-row" data-focusable="true" data-act="${act}">
      <span class="set-label"><span class="set-title">${V.esc(title)}</span>${sub ? `<span class="set-sub">${V.esc(sub)}</span>` : ''}</span>
      <span class="set-value">${value}${extra}</span>
      <span class="set-arrow">›</span>
    </button>`;
  }
  function section(title, rows, note = '') {
    return `<section class="set-section"><h3>${V.esc(title)}</h3>${note ? `<p class="set-note">${V.esc(note)}</p>` : ''}<div class="set-rows">${rows.join('')}</div></section>`;
  }
  const onOff = value => `<span class="pill ${value ? 'pill-on' : ''}">${value ? 'Aktif' : 'Nonaktif'}</span>`;
  function render(root) {
    const s = S();
    const pl = Playlists.list();
    const epgSrc = EPG.enabledSources();
    const counts = Library.counts();
    const parental = Store.state.parental;
    const mapped = Library.all().filter(ch => EPG.getMapping(ch.key)).length;
    V.mount(root, `
      ${V.stickyHeader(`<div><h1>Pengaturan</h1><p>Semua opsi di sini aktif dipakai aplikasi</p></div>`)}
      <div class="settings-grid">
        <div class="set-col">
          ${section('Pemutaran', [
          row('toggle-reconnect', 'Sambung ulang otomatis', 'Coba lagi saat stream terputus', onOff(s.autoReconnect)),
          row('retry-count', 'Jumlah percobaan ulang', 'Sebelum menampilkan error', `${s.retryCount}×`),
          row('buffer-profile', 'Profil buffering', 'Cepat mulai atau stabil di koneksi lemah', V.esc(profileLabel(s.bufferProfile))),
          row('start-quality', 'Kualitas awal', 'Untuk stream adaptif (HLS)', V.esc(qualityLabel(s.startQuality))),
          row('audio-lang', 'Bahasa audio utama', 'Dipilih otomatis bila tersedia', V.esc(s.audioLang ? Player.langName(s.audioLang) : 'Otomatis')),
          row('sub-lang', 'Subtitle otomatis', 'Dipakai bila stream punya subtitle', V.esc(subLabel(s.subLang))),
          row('sub-size', 'Ukuran subtitle', 'Teks subtitle di layar', V.esc({ sm: 'Kecil', md: 'Sedang', lg: 'Besar' }[s.subSize] || 'Sedang')),
          row('aspect', 'Rasio layar', 'Cara video mengisi layar', V.esc(s.aspect === 'fit' ? 'Fit (letterbox)' : s.aspect === 'fill' ? 'Penuh (crop)' : s.aspect)),
        ])}
          ${section('EPG', [
          row('epg-sources', 'Sumber EPG', epgSrc.length ? `${epgSrc.length} aktif` : 'Belum ada', ''),
          row('epg-refresh', 'Perbarui EPG', epgSrc.length ? 'Unduh ulang XMLTV' : 'Tambahkan sumber dulu', ''),
          row('epg-hours', 'Jendela timeline', 'Lebar waktu di EPG Guide', `${s.epgGridHours} jam`),
          row('epg-map', 'Pemetaan channel', `${mapped} dari ${counts.total} terpetakan`, ''),
        ], 'Status channel: EPG tersedia, tanpa info program, atau belum terpetakan.')}
          ${section('Data', [
          row('backup', 'Ekspor backup', 'Simpan pengaturan & daftar channel', ''),
          row('restore', 'Impor backup', 'Dari penyimpanan TV atau backup internal', ''),
          row('storage', 'Penyimpanan', 'Cache channel & EPG', V.esc(root.__storageLabel || '—')),
          row('clear-cache', 'Bersihkan cache', 'Channel & EPG akan diunduh ulang', ''),
          row('reset', 'Reset aplikasi', 'Hapus semua pengaturan & playlist', '', ''),
        ])}
        </div>
        <div class="set-col">
          ${section('Tampilan', [
          row('language', 'Bahasa', 'Bahasa tampilan aplikasi', s.lang === 'en' ? 'English' : 'Bahasa Indonesia'),
          row('startup', 'Halaman awal', 'Saat aplikasi dibuka', V.esc(startupLabel(s.startup))),
          row('text-size', 'Ukuran teks', 'Besar kecilnya tulisan di seluruh aplikasi', V.esc(Theme.sizeLabel(s.textSize))),
          row('toggle-numbers', 'Tampilkan nomor channel', 'Nomor dari tvg-chno bila ada', onOff(s.showChannelNumbers)),
          row('toggle-clock', 'Jam layar (kanan atas)', 'Tampilkan jam saat menonton siaran', onOff(s.showClock !== false)),
          row('toggle-motion', 'Mode ringan', 'Matikan animasi & efek berat untuk TV lambat', onOff(s.reduceMotion)),
        ])}
          <section class="set-section">
          <h3>Tema warna</h3>
          <p class="set-note">Pilih palet aksen. Berlaku langsung di seluruh aplikasi.</p>
          <div class="theme-picker">
            ${Theme.LIST.map(t => `
              <button class="theme-swatch ${Theme.currentTheme() === t.id ? 'is-active' : ''}"
                data-focusable="true" data-act="theme" data-value="${t.id}">
                <span><span class="theme-name">${V.esc(t.name)}</span>
                <span class="theme-note">${V.esc(t.note)}</span></span>
              </button>`).join('')}
          </div>
        </section>
          ${section('Playlist', [
          row('open-playlists', 'Kelola playlist', `${pl.length} playlist · ${counts.total} channel`, ''),
          row('refresh-playlists', 'Perbarui semua playlist', pl.length ? 'Unduh ulang sekarang' : 'Belum ada playlist', ''),
          row('toggle-autopl', 'Perbarui otomatis', 'Saat aplikasi dibuka', onOff(s.autoUpdatePlaylists)),
          row('refresh-hours', 'Interval pembaruan', 'Seberapa sering playlist diambil ulang', `${s.playlistRefreshHours} jam`),
        ])}
          ${section('Keamanan (Parental Control)', [
          row('parental-toggle', 'Kunci konten', 'PIN diperlukan untuk channel terkunci', onOff(parental.enabled)),
          row('parental-pin', parental.hash ? 'Ubah PIN' : 'Buat PIN', 'PIN disimpan sebagai hash, bukan teks', ''),
          row('parental-groups', 'Kategori terkunci', `${(parental.lockedGroups || []).length} kategori`, ''),
        ], 'Channel yang grupnya dikunci akan meminta PIN saat dibuka.')}
          ${section('Tentang', [
          row('about', 'TV IPTV samsung tizen', 'Versi 2.3.2 · by ar_sep', ''),
        ], `Pemutar: ${Player.backendName()} · ${screen.width}×${screen.height}${Player.lastTuning().length ? ' · Tuning aktif: ' + Player.lastTuning().join(', ') : ''}`)}
        </div>
      </div>`);
    root.onclick = onClick;
    updateStorageLabel(root);
  }
  function updateStorageLabel(root) {
    if (typeof DB.estimate !== 'function') return;
    DB.estimate().then(est => {
      const el = root.querySelector('[data-act="storage"] .set-value');
      if (el) el.textContent = est.quota ? `${U.bytesLabel(est.usage || 0)} / ${U.bytesLabel(est.quota)}` : '—';
    }).catch(() => {});
  }
  const profileLabel = key => (Player.BUFFER_PROFILES[key] || Player.BUFFER_PROFILES.normal).label;
  const qualityLabel = key => (Player.QUALITIES[key] || Player.QUALITIES.average).label;
  function subLabel(value) {
    if (!value || value === 'off') return 'Mati';
    if (value === 'on') return 'Trek pertama';
    return Player.langName(value) || value;
  }
  const langItems = (extra = []) => [...extra, ...Player.LANGS.map(l => ({ label: l[1], value: l[0] }))];
  function startupLabel(value) {
    return value === 'last' ? 'Channel terakhir' : value === 'live' ? 'Live TV' : 'Home';
  }
  function onClick(ev) {
    const rowEl = ev.target.closest('[data-act]');
    if (!rowEl) return;
    const act = rowEl.dataset.act;
    const root = document.getElementById('view-settings');
    const s = S();
    const rerender = (focusAct) => {
      render(root);
      if (focusAct) {
        const el = root.querySelector(`[data-act="${focusAct}"]`);
        if (el) Focus.focus(el);
      }
    };
    switch (act) {
      case 'toggle-reconnect':
        Store.patchSettings({ autoReconnect: !s.autoReconnect });
        rerender(act);
        break;
      case 'retry-count':
        UI.choice({
          title: 'Jumlah percobaan ulang',
          items: [0, 1, 2, 3, 5].map(n => ({ label: `${n} kali`, value: n, note: n === 0 ? 'Langsung tampilkan error' : '' })),
        }).then(v => { if (v != null) { Store.patchSettings({ retryCount: v }); rerender(act); } });
        break;
      case 'buffer-profile':
        UI.choice({
          title: 'Profil buffering',
          subtitle: 'Berlaku untuk channel yang dibuka berikutnya',
          items: Object.keys(Player.BUFFER_PROFILES).map(k => ({
            label: Player.BUFFER_PROFILES[k].label, value: k, note: Player.BUFFER_PROFILES[k].note,
          })),
        }).then(v => { if (v != null) { Store.patchSettings({ bufferProfile: v }); rerender(act); } });
        break;
      case 'start-quality':
        UI.choice({
          title: 'Kualitas awal',
          subtitle: 'Hanya berpengaruh pada stream adaptif (HLS/DASH)',
          items: Object.keys(Player.QUALITIES).map(k => ({
            label: Player.QUALITIES[k].label, value: k, note: Player.QUALITIES[k].note,
          })),
        }).then(v => { if (v != null) { Store.patchSettings({ startQuality: v }); rerender(act); } });
        break;
      case 'audio-lang':
        UI.choice({
          title: 'Bahasa audio utama',
          items: langItems([{ label: 'Otomatis', value: '', note: 'Ikuti pilihan bawaan stream' }]),
        }).then(v => { if (v != null) { Store.patchSettings({ audioLang: v }); rerender(act); } });
        break;
      case 'sub-lang':
        UI.choice({
          title: 'Subtitle otomatis',
          items: langItems([
            { label: 'Mati', value: 'off' },
            { label: 'Trek pertama', value: 'on', note: 'Subtitle pertama yang ada di stream' },
          ]),
        }).then(v => { if (v != null) { Store.patchSettings({ subLang: v }); rerender(act); } });
        break;
      case 'sub-size':
        UI.choice({
          title: 'Ukuran subtitle',
          items: [{ label: 'Kecil', value: 'sm' }, { label: 'Sedang', value: 'md' }, { label: 'Besar', value: 'lg' }],
        }).then(v => {
          if (v == null) return;
          Store.patchSettings({ subSize: v });
          Player.applySubtitleStyle();
          rerender(act);
        });
        break;
      case 'aspect':
        UI.choice({
          title: 'Rasio layar',
          items: [
            { label: 'Fit (letterbox)', value: 'fit', note: 'Seluruh gambar terlihat' },
            { label: 'Penuh (crop)', value: 'fill', note: 'Memenuhi layar, tepi terpotong' },
            { label: '16:9', value: '16:9', note: 'Paksa rasio TV' },
          ],
        }).then(v => {
          if (v == null) return;
          Store.patchSettings({ aspect: v });
          Player.applyAspect(v);
          rerender(act);
        });
        break;
      case 'startup':
        UI.choice({
          title: 'Halaman awal',
          items: [
            { label: 'Home', value: 'home' },
            { label: 'Live TV', value: 'live' },
            { label: 'Channel terakhir', value: 'last', note: 'Langsung putar channel terakhir' },
          ],
        }).then(v => { if (v != null) { Store.patchSettings({ startup: v }); rerender(act); } });
        break;
      case 'language':
        UI.choice({
          title: 'Bahasa',
          items: [
            { label: 'Bahasa Indonesia', value: 'id', note: 'Tampilan bahasa Indonesia' },
            { label: 'English', value: 'en', note: 'English interface' },
          ],
        }).then(v => {
          if (v == null) return;
          Store.patchSettings({ lang: v });
          I18n.setLang(v);
          rerender('language');
        });
        break;
      case 'theme': {
        const value = rowEl.dataset.value;
        Theme.applyTheme(value, { persist: true });
        root.querySelectorAll('[data-act="theme"]').forEach(el => {
          el.classList.toggle('is-active', el.dataset.value === value);
        });
        Focus.focus(rowEl, { force: true, scroll: false });
        break;
      }
      case 'text-size':
        UI.choice({
          title: 'Ukuran teks',
          subtitle: 'Berlaku untuk seluruh tampilan aplikasi',
          items: Theme.TEXT_SIZES.map(t => ({ label: t.label, value: t.id, note: t.note })),
        }).then(v => {
          if (v == null) return;
          Theme.applyTextSize(v, { persist: true });
          rerender('text-size');
        });
        break;
      case 'toggle-numbers':
        Store.patchSettings({ showChannelNumbers: !s.showChannelNumbers });
        rerender(act);
        break;
      case 'toggle-clock':
        Store.patchSettings({ showClock: s.showClock === false });
        {
          const clk = document.getElementById('player-clock');
          if (clk) clk.style.display = Store.state.settings.showClock !== false ? '' : 'none';
        }
        rerender(act);
        break;
      case 'toggle-motion':
        Store.patchSettings({ reduceMotion: !s.reduceMotion });
        App.applyMotion();
        rerender(act);
        break;
      case 'open-playlists':
        App.go('playlists');
        break;
      case 'refresh-playlists':
        if (!Playlists.list().length) { UI.toast('Belum ada playlist'); return; }
        PlaylistsViewRefresh(root);
        break;
      case 'toggle-autopl':
        Store.patchSettings({ autoUpdatePlaylists: !s.autoUpdatePlaylists });
        rerender(act);
        break;
      case 'refresh-hours':
        UI.choice({
          title: 'Interval pembaruan playlist',
          items: [6, 12, 24, 48, 168].map(h => ({ label: h >= 168 ? '1 minggu' : `${h} jam`, value: h })),
        }).then(v => { if (v != null) { Store.patchSettings({ playlistRefreshHours: v }); rerender(act); } });
        break;
      case 'epg-sources':
        App.go('epg-sources');
        break;
      case 'epg-refresh':
        if (!EPG.enabledSources().length) { UI.toast('Tambahkan sumber EPG dulu'); return; }
        refreshEpg(root);
        break;
      case 'epg-hours':
        UI.choice({
          title: 'Jendela timeline EPG',
          items: [2, 3, 4, 6].map(h => ({ label: `${h} jam`, value: h })),
        }).then(v => { if (v != null) { Store.patchSettings({ epgGridHours: v }); rerender(act); } });
        break;
      case 'epg-map':
        App.go('epg-map');
        break;
      case 'parental-toggle':
        toggleParental(root);
        break;
      case 'parental-pin':
        App.changePin().then(() => rerender(act));
        break;
      case 'parental-groups':
        editLockedGroups(root);
        break;
      case 'backup':
        exportBackup();
        break;
      case 'restore':
        importBackup(root);
        break;
      case 'clear-cache':
        UI.confirm({ title: 'Bersihkan cache?', message: 'Channel dan EPG akan diunduh ulang saat dibutuhkan. Playlist dan pengaturan tetap aman.' })
          .then(async ok => {
            if (!ok) return;
            for (const p of Playlists.list()) await DB.del(`playlist:${p.id}`);
            for (const e of EPG.sources()) await DB.del(`epg:${e.id}`);
            UI.toast('Cache dibersihkan');
            rerender('clear-cache');
          });
        break;
      case 'reset':
        App.resetApp();
        break;
      case 'about':
        showAbout();
        break;
      default:
        break;
    }
  }
  async function PlaylistsViewRefresh(root) {
    const close = UI.busy('Memperbarui playlist…');
    try {
      await Playlists.refreshAll();
      await App.refreshLibrary();
      close();
      UI.toast('Playlist diperbarui');
      render(root);
    } catch (e) {
      close();
      UI.toast(e.message, { type: 'error' });
    }
  }
  async function refreshEpg(root) {
    const close = UI.busy('Memperbarui EPG…');
    try {
      await EPG.refreshAll();
      await App.refreshLibrary();
      close();
      UI.toast('EPG diperbarui');
      render(root);
    } catch (e) {
      close();
      UI.toast(e.message, { type: 'error' });
    }
  }
  async function toggleParental(root) {
    if (Store.state.parental.enabled) {
      const ok = await App.requirePin('Masukkan PIN untuk mematikan kunci');
      if (!ok) return;
      Store.state.parental.enabled = false;
      Store.save('parental');
      UI.toast('Kunci konten dimatikan');
      render(root);
      Focus.focus(root.querySelector('[data-act="parental-toggle"]'));
      return;
    }
    if (!Store.state.parental.hash) {
      const created = await App.changePin({ force: true });
      if (!created) return;
    }
    Store.state.parental.enabled = true;
    Store.save('parental');
    UI.toast('Kunci konten diaktifkan');
    await App.refreshLibrary();
    render(root);
    Focus.focus(root.querySelector('[data-act="parental-toggle"]'));
  }
  async function editLockedGroups(root) {
    const groups = Library.groups().map(g => g.name);
    if (!groups.length) { UI.toast('Belum ada kategori'); return; }
    const current = Store.state.parental.lockedGroups || [];
    const items = groups.map(g => ({
      label: `${current.includes(g) ? '✓ ' : ''}${g}`,
      value: g,
      note: current.includes(g) ? 'terkunci' : '',
    }));
    const picked = await UI.choice({ title: 'Kategori terkunci', subtitle: 'Pilih untuk menambah/menghapus', items });
    if (picked == null) return;
    const list = new Set(current);
    if (list.has(picked)) list.delete(picked); else list.add(picked);
    Store.state.parental.lockedGroups = [...list];
    Store.save('parental');
    await App.refreshLibrary();
    render(root);
    Focus.focus(root.querySelector('[data-act="parental-groups"]'));
  }
  function exportBackup() {
    UI.choice({
      title: 'Ekspor backup',
      subtitle: 'URL playlist berisi kredensial langganan',
      items: [
        { label: 'Tanpa kredensial', value: false, note: 'Aman dibagikan' },
        { label: 'Dengan kredensial', value: true, note: 'Termasuk URL playlist & EPG' },
      ],
    }).then(async include => {
      if (include === null) return;
      const payload = Store.exportData({ includeCredentials: include });
      const text = JSON.stringify(payload, null, 2);
      try { localStorage.setItem('tviptv.backup.last', text); } catch (e) { /* ignore */ }
      const saved = include ? null : await Backup.write(text);
      UI.open({
        title: 'Backup dibuat',
        html: `<p class="modal-text">${saved
          ? `File aman (tanpa kredensial) tersimpan di:<br><b>${V.esc(saved)}</b>`
          : 'Backup disimpan di penyimpanan internal aplikasi. Gunakan “Impor backup” untuk memulihkan.'}</p>
          <p class="modal-text dim">Ukuran: ${U.bytesLabel(text.length)} · ${include
            ? 'termasuk kredensial — hanya di penyimpanan internal, tidak ditulis ke file'
            : 'tanpa kredensial — boleh dibagikan'}</p>`,
        actions: [{ label: 'Tutup', value: null, primary: true }],
      });
    });
  }
  async function importBackup(root) {
    const found = await Backup.list();
    const items = [];
    if (localStorage.getItem('tviptv.backup.last')) {
      items.push({ label: 'Backup internal terakhir', value: 'internal', note: 'Disimpan aplikasi' });
    }
    found.forEach(item => items.push({ label: item.name, value: item.path, note: U.bytesLabel(item.size) }));
    items.push({ label: 'Tempel JSON backup…', value: 'paste', note: 'Dari clipboard/teks' });
    const picked = await UI.choice({ title: 'Impor backup', subtitle: 'Pilih sumber', items });
    if (!picked) return;
    if (picked === 'paste') { pasteBackup(root); return; }
    const ok = await UI.confirm({ title: 'Pulihkan backup?', message: 'Pengaturan saat ini akan diganti. Aplikasi akan memuat ulang.', okText: 'Pulihkan' });
    if (!ok) return;
    try {
      const text = picked === 'internal' ? localStorage.getItem('tviptv.backup.last') : await Backup.read(picked);
      Store.importData(JSON.parse(text));
      Theme.init();
      I18n.setLang(Store.state.settings.lang);
      await App.refreshLibrary(true);
      UI.toast('Backup dipulihkan');
      App.go('home');
    } catch (e) {
      UI.toast(`Gagal memulihkan: ${e.message}`, { type: 'error', ms: 5000 });
    }
  }
  function pasteBackup(root) {
    UI.open({
      title: 'Tempel JSON backup',
      subtitle: 'Salin isi file backup ke kolom ini',
      html: '<textarea class="field-input" rows="9" placeholder="{ &quot;app&quot;: &quot;TV IPTV&quot;, … }"></textarea>',
      actions: [
        { label: 'Batal', value: null },
        { label: 'Pulihkan', value: 'ok', primary: true },
      ],
      width: '720px',
    }).then(res => {
      if (!res || res.action !== 'ok' || !res.value) return;
      try {
        Store.importData(JSON.parse(res.value));
        Theme.init();
        I18n.setLang(Store.state.settings.lang);
        App.refreshLibrary(true).then(() => {
          UI.toast('Backup dipulihkan');
          App.go('home');
        });
      } catch (e) {
        UI.toast(`JSON tidak valid: ${e.message}`, { type: 'error', ms: 5000 });
      }
    });
  }
  function showAbout() {
    let model = 'Tidak diketahui';
    try { if (typeof webapis !== 'undefined' && webapis.productinfo) model = webapis.productinfo.getModel(); } catch (e) { /* ignore */ }
    const counts = Library.counts();
    UI.open({
      title: 'TV IPTV samsung tizen',
      subtitle: 'Versi 2.3.2 · by ar_sep',
      html: `<div class="about-grid">
        <div><span>Model TV</span><b>${V.esc(model)}</b></div>
        <div><span>Resolusi</span><b>${screen.width}×${screen.height}</b></div>
        <div><span>Pemutar</span><b>${V.esc(Player.backendName())}</b></div>
        <div><span>Channel</span><b>${counts.total}</b></div>
        <div><span>Playlist</span><b>${Playlists.list().length}</b></div>
        <div><span>EPG</span><b>${EPG.enabledSources().length} sumber</b></div>
      </div>
      <p class="modal-text dim">Aplikasi ini memakai AVPlay untuk decoding hardware di TV Samsung.
      Codec/format yang tidak didukung TV tidak bisa diputar — tidak ada emulasi.</p>`,
      actions: [{ label: 'Tutup', value: null, primary: true }],
      width: '620px',
    });
  }
  return { render };
})();
window.SettingsView = SettingsView;;


/* js/app.js */
const App = (() => {
  const $ = id => document.getElementById(id);
  const NAV = [
    { id: 'home', label: 'Home', icon: 'home' },
    { id: 'live', label: 'Live TV', icon: 'live', live: true },
    { id: 'movies', label: 'Movies', icon: 'movie' },
    { id: 'series', label: 'Series', icon: 'series' },
    { id: 'categories', label: 'Kategori', icon: 'grid' },
    { id: 'favorites', label: 'Favorit', icon: 'star' },
    { id: 'epg', label: 'EPG', icon: 'calendar' },
    { id: 'search', label: 'Cari', icon: 'search' },
    { id: 'settings', label: 'Pengaturan', icon: 'sliders' },
  ];
  const VIEWS = {
    home: { el: 'view-home', title: 'Home', render: root => HomeView.render(root), data: true },
    live: { el: 'view-live', title: 'Live TV', render: root => Browse.renderLive(root), data: true, focus: '.grid [data-ch-key]' },
    movies: { el: 'view-movies', title: 'Movies', render: root => Browse.renderMovies(root), data: true, focus: '.grid [data-ch-key]' },
    series: { el: 'view-series', title: 'Series', render: root => Browse.renderSeries(root), data: true, focus: '.grid [data-ch-key]' },
    categories: { el: 'view-categories', title: 'Kategori', render: root => Browse.renderCategories(root), data: true, focus: '.group-grid [data-group]' },
    group: { el: 'view-group', title: 'Kategori', render: (root, params) => Browse.renderGroup(root, params), data: true, focus: '.grid [data-ch-key]' },
    favorites: { el: 'view-favorites', title: 'Favorit', render: root => Browse.renderFavorites(root), data: true, focus: '.grid [data-ch-key]' },
    epg: { el: 'view-epg', title: 'EPG', render: root => EpgView.render(root), data: true, focus: '.epg-ch' },
    search: { el: 'view-search', title: 'Cari', render: root => SearchView.render(root), data: true },
    settings: { el: 'view-settings', title: 'Pengaturan', render: root => SettingsView.render(root), data: false },
    playlists: { el: 'view-playlists', title: 'Playlist', render: root => PlaylistsView.render(root), data: false },
    'epg-sources': { el: 'view-epg-sources', title: 'Sumber EPG', render: root => EpgSourcesView.render(root), data: false },
    'epg-map': { el: 'view-epg-map', title: 'Pemetaan EPG', render: (root, p) => EpgMapView.render(root, p), data: false },
    manage: { el: 'view-manage', title: 'Kelola Channel', render: root => ManageView.render(root), data: true, focus: '[data-ch-key]' },
  };
  const els = {};
  let current = null;
  let currentParams = {};
  let history = [];
  let libraryReady = false;
  let refreshTimer = null;
  let clockTimer = null;
  let exiting = false;
  function init() {
    els.app = $('app');
    els.sidebar = $('sidebar');
    els.menu = $('sidebar-menu');
    els.main = $('main');
    els.views = $('views');
    els.player = $('player');
    els.splash = $('splash');
    document.body.classList.toggle('reduce-motion', !!Store.state.settings.reduceMotion);
    Theme.init();
    I18n.setLang(Store.state.settings.lang);
    buildViews();
    buildSidebar();
    updateClock();
    clockTimer = setInterval(updateClock, 60000);
    Keys.init();
    UI.init();
    Player.init();
    Player.startClock();
    bindKeys();
    bindGlobal();
    updateConnection();
    go('home', {}, { push: false });
    bootData();
  }
  function buildViews() {
    Object.keys(VIEWS).forEach(name => {
      const def = VIEWS[name];
      if (document.getElementById(def.el)) return;
      const sec = document.createElement('section');
      sec.id = def.el;
      sec.className = 'view hidden';
      sec.setAttribute('aria-hidden', 'true');
      els.views.appendChild(sec);
    });
  }
  function buildSidebar() {
    els.menu.innerHTML = NAV.map(item => `
      <li>
        <button class="nav-item ${item.live ? 'has-live' : ''}" data-focusable="true" data-nav="${item.id}" data-focus-id="nav-${item.id}">
          <span class="nav-ico" aria-hidden="true">${V.icon(item.icon)}</span>
          <span class="nav-label">${item.label}</span>
          ${item.live ? '<span class="nav-live"><i></i>LIVE</span>' : '<span class="nav-dot"></span>'}
        </button>
      </li>`).join('');
    els.menu.addEventListener('click', ev => {
      const btn = ev.target.closest('[data-nav]');
      if (btn) go(btn.dataset.nav, {}, { push: false });
    });
    $('nav-playlists').addEventListener('click', () => go('playlists'));
    $('nav-manage').addEventListener('click', () => go('manage'));
  }
  function bootData() {
    EPG.loadAll().catch(e => console.warn('[App] EPG cache:', e && e.message));
    setTimeout(() => {
      Library.load()
        .then(() => {
          libraryReady = true;
          updateSidebarCounts();
          renderSidebarActive();
          scheduleRefresh();
          Reminder.start();
          const startup = Store.state.settings.startup;
          if (startup === 'live') go('live', {}, { push: false });
          if (startup === 'last') playLastChannel();
          laterTask(() => Playlists.autoRefreshIfNeeded(), 12000);
          laterTask(() => {
            if (typeof EPG.autoRefreshIfNeeded === 'function') EPG.autoRefreshIfNeeded();
          }, 20000);
        })
        .catch(err => {
          console.error('[App] gagal memuat channel:', err);
          UI.toast('Gagal memuat playlist: ' + U.redact(err && err.message ? err.message : 'kesalahan tidak diketahui'),
            { type: 'error', ms: 5000 });
          hideSplash();
        });
    }, 30);
    setTimeout(hideSplash, 700);
  }
  /** Kerja latar (refresh playlist/EPG) setelah layar pertama tenang. */
  function laterTask(fn, delay = 8000) {
    const run = () => { try { fn(); } catch (e) { console.warn('[App] tugas latar:', e && e.message); } };
    setTimeout(() => {
      if (typeof requestIdleCallback === 'function') requestIdleCallback(run, { timeout: 4000 });
      else run();
    }, delay);
  }
  function hideSplash() {
    if (!els.splash) return;
    els.splash.classList.add('is-done');
    setTimeout(() => { try { els.splash.remove(); } catch (e) { /* ignore */ } }, 420);
  }
  function bindGlobal() {
    Library.on(() => { libraryReady = true; updateSidebarCounts(); scheduleRefresh(); });
    EPG.on(event => {
      if (event === 'change' || event === 'sources' || event === 'update') scheduleRefresh();
    });
    window.addEventListener('online', updateConnection);
    window.addEventListener('offline', updateConnection);
    document.addEventListener('library:changed', () => scheduleRefresh());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && Player.isActive()) {
        try { Player.togglePlay(); } catch (e) { /* ignore */ }
      }
    });
  }
  function scheduleRefresh() {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => {
      updateSidebarCounts();
      if (Player.isActive()) return;
      if (current && VIEWS[current] && VIEWS[current].data) renderCurrent({ keepFocus: true });
    }, 220);
  }
  function go(name, params = {}, opts = {}) {
    if (!VIEWS[name]) name = 'home';
    if (opts.push !== false && current && current !== name) {
      history.push({ name: current, params: currentParams });
      if (history.length > 24) history.shift();
    }
    if (opts.push !== false && current === name && JSON.stringify(params) !== JSON.stringify(currentParams)) {
      history.push({ name: current, params: currentParams });
    }
    current = name;
    currentParams = params || {};
    Object.keys(VIEWS).forEach(key => {
      const sec = document.getElementById(VIEWS[key].el);
      if (!sec) return;
      const on = key === name;
      sec.classList.toggle('hidden', !on);
      sec.setAttribute('aria-hidden', on ? 'false' : 'true');
    });
    renderSidebarActive();
    const root = document.getElementById(VIEWS[name].el);
    renderInto(root, currentParams);
    Focus.setScope(root, { autoFocus: false });
    focusView(root);
  }
  function renderInto(root, params) {
    try {
      VIEWS[current].render(root, params);
      root.scrollTop = 0;
    } catch (err) {
      console.error('[App] render gagal:', current, err);
      root.innerHTML = `<div class="empty"><div class="empty-ico">⚠</div>
        <h3>Tampilan gagal dimuat</h3><p>${U.escapeHtml(err && err.message ? err.message : 'Kesalahan tidak diketahui')}</p></div>`;
    }
  }
  function renderCurrent({ keepFocus = false } = {}) {
    const def = VIEWS[current];
    if (!def) return;
    const root = document.getElementById(def.el);
    if (!root) return;
    const focused = Focus.getCurrent();
    const keepKey = keepFocus && focused && focused.dataset ? focused.dataset.chKey : null;
    const keepAct = keepFocus && focused && focused.dataset ? focused.dataset.act : null;
    renderInto(root, currentParams);
    if (keepKey) {
      const el = root.querySelector(`[data-ch-key="${cssAttr(keepKey)}"]`);
      if (el) { Focus.focus(el, { scroll: false }); return; }
    }
    if (keepAct) {
      const el = root.querySelector(`[data-act="${cssAttr(keepAct)}"]`);
      if (el) { Focus.focus(el, { scroll: false }); return; }
    }
    Focus.focusFirst(root);
  }
  function focusView(root) {
    const def = VIEWS[current];
    const preferred = def && def.focus ? root.querySelector(def.focus) : null;
    if (preferred) { Focus.focus(preferred, { scroll: false }); return; }
    const first = root.querySelector('[data-focusable="true"]');
    if (first) Focus.focus(first, { scroll: false });
    else {
      const active = els.menu.querySelector('.nav-item.is-active');
      if (active) Focus.focus(active, { scroll: false });
    }
  }
  function back() {
    if (!history.length) {
      if (current !== 'home') { go('home', {}, { push: false }); return true; }
      confirmExit();
      return true;
    }
    const prev = history.pop();
    go(prev.name, prev.params, { push: false });
    return true;
  }
  function renderSidebarActive() {
    els.menu.querySelectorAll('[data-nav]').forEach(btn => {
      const on = btn.dataset.nav === current ||
        (current === 'group' && btn.dataset.nav === 'categories') ||
        (current === 'playlists' && false);
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-current', on ? 'page' : 'false');
    });
    const extra = els.sidebar.querySelectorAll('[data-extra-nav]');
    extra.forEach(btn => btn.classList.toggle('is-active', btn.dataset.extraNav === current));
    const pl = $('nav-playlists');
    if (pl) pl.classList.toggle('is-active', current === 'playlists');
    const mg = $('nav-manage');
    if (mg) mg.classList.toggle('is-active', current === 'manage' ||
      current === 'epg-sources' || current === 'epg-map');
  }
  function updateSidebarCounts() {
    const counts = Library.counts();
    const navCount = $('nav-count');
    if (navCount) navCount.textContent = counts.total ? `${counts.total} channel` : 'Belum ada channel';
    const plCount = $('nav-playlists-count');
    if (plCount) plCount.textContent = String(Playlists.list().length);
  }
  function updateClock() {
    const el = $('sidebar-clock');
    if (el) el.textContent = U.fmtTime(new Date());
    const day = $('sidebar-day');
    if (day) day.textContent = U.fmtDate(new Date());
  }
  function updateConnection() {
    const online = navigator.onLine !== false;
    const box = $('conn-status');
    if (!box) return;
    box.classList.toggle('is-offline', !online);
    const label = box.querySelector('.conn-label');
    if (label) label.textContent = online ? 'Terhubung' : 'Tidak ada internet';
  }
  function bindKeys() {
    Keys.on(payload => {
      const { action } = payload;
      if (action === 'EXIT') {
        if (UI.isOpen()) UI.close();
        quit();
        return true;
      }
      if (Player.isActive()) {
        if (Player.handleKey(payload)) return true;
        return navigate(action);
      }
      if (UI.isOpen()) return navigate(action);
      if (/^DIGIT_\d$/.test(action) && libraryReady) { Player.numberKey(action.slice(6)); return true; }
      if (Player.hasNumberEntry()) {
        if (action === 'ENTER') { Player.commitNumber(); return true; }
        if (action === 'BACK') { Player.cancelNumber(); return true; }
      }
      if (action === 'BACK') return back();
      if (action === 'HOME') { go('home', {}, { push: false }); return true; }
      if (action === 'GUIDE') { go('epg', {}, { push: false }); return true; }
      if (action === 'MENU') { go('settings', {}, { push: false }); return true; }
      if (action === 'CH_UP') { quickChannel(1); return true; }
      if (action === 'CH_DOWN') { quickChannel(-1); return true; }
      if (action === 'SEARCH_KEY') { go('search', {}, { push: false }); return true; }
      return navigate(action);
    });
  }
  function navigate(action) {
    const inSidebar = Focus.getScope() === els.sidebar;
    if (inSidebar) {
      if (action === 'RIGHT') { focusContent(); return true; }
      if (action === 'LEFT') return true;
      if (action === 'ENTER') { Focus.activate(); return true; }
      if (action === 'UP' || action === 'DOWN') { Focus.move(action); return true; }
      return false;
    }
    if (action === 'LEFT') {
      if (Focus.move('LEFT')) return true;
      if (!UI.isOpen() && !Player.isActive()) focusSidebar();
      return true;
    }
    switch (action) {
      case 'UP': Focus.move('UP'); return true;
      case 'DOWN': Focus.move('DOWN'); return true;
      case 'RIGHT': Focus.move('RIGHT'); return true;
      case 'ENTER': Focus.activate(); return true;
      case 'PG_UP': scrollPage(-1); return true;
      case 'PG_DOWN': scrollPage(1); return true;
      default: return false;
    }
  }
  function focusSidebar() {
    Focus.setScope(els.sidebar, { autoFocus: false });
    const active = els.menu.querySelector('.nav-item.is-active');
    const target = active || els.menu.querySelector('[data-nav]');
    if (target) Focus.focus(target, { scroll: false });
  }
  function focusContent() {
    const root = document.getElementById(VIEWS[current] && VIEWS[current].el);
    if (!root) return false;
    Focus.setScope(root, { autoFocus: false });
    if (!Focus.getCurrent()) Focus.focusFirst(root);
    else Focus.focus(Focus.getCurrent(), { scroll: false, force: true });
    return true;
  }
  function scrollPage(dir) {
    const main = els.main;
    if (main) main.scrollTop += dir * (main.clientHeight * 0.85);
    else {
      const root = document.getElementById(VIEWS[current] && VIEWS[current].el);
      if (root) root.scrollTop += dir * window.innerHeight * 0.8;
    }
  }
  function quickChannel(dir) {
    const list = Library.filter({ kind: 'live', sort: 'number' });
    if (!list.length) {
      UI.toast('Belum ada channel live');
      return;
    }
    const lastKey = Store.state.settings.lastChannel;
    let idx = list.findIndex(c => c.key === lastKey);
    if (idx < 0) idx = dir > 0 ? -1 : 0;
    const target = list[(idx + dir + list.length) % list.length];
    play(target, list);
  }
  function playLastChannel() {
    const key = Store.state.settings.lastChannel;
    const ch = Library.get(key) || Library.recent()[0] || Library.all()[0];
    if (!ch) return;
    play(ch, Library.filter({ kind: 'live', sort: 'number' }));
  }
  function playKey(key, list) {
    const ch = Library.get(key);
    if (!ch) { UI.toast('Channel tidak ditemukan', { type: 'error' }); return; }
    play(ch, list);
  }
  function play(ch, list) {
    if (ch && ch.x && ch.x.t === 'series' && !ch.url) { Xtream.playSeries(ch); return; }
    Player.open(ch, { contextList: Array.isArray(list) && list.length ? list : null });
  }
  function enterPlayer() {
    document.documentElement.classList.add('player-active');
    document.body.classList.add('player-active');
    els.app.classList.add('hidden');
    els.player.classList.remove('hidden');
    els.player.setAttribute('aria-hidden', 'false');
    window.scrollTo(0, 0);
  }
  function exitPlayer() {
    document.documentElement.classList.remove('player-active');
    document.body.classList.remove('player-active');
    els.app.classList.remove('hidden');
    els.player.classList.add('hidden');
    els.player.setAttribute('aria-hidden', 'true');
    document.title = 'TV IPTV — Samsung Tizen';
    Focus.clear();
    setTimeout(() => {
      const root = document.getElementById(VIEWS[current] && VIEWS[current].el);
      if (!root) return;
      Focus.setScope(root, { autoFocus: false });
      const last = Store.state.settings.lastChannel;
      const el = last && root.querySelector(`[data-ch-key="${cssAttr(last)}"]`);
      if (el) Focus.focus(el, { scroll: false });
      else Focus.focusFirst(root);
    }, 80);
  }
  function renderPlayerContext(ch) {
    if (ch) document.title = `${ch.title} — TV IPTV`;
  }
  function requirePin(reason) {
    if (!Store.state.parental.enabled || !Store.state.parental.hash) return Promise.resolve(true);
    return UI.prompt({
      title: 'PIN diperlukan',
      subtitle: reason || 'Konten ini dikunci',
      label: 'PIN parental',
      password: true,
      okText: 'Buka',
      hint: 'Masukkan PIN 4–8 angka.',
    }).then(value => {
      if (value == null) return false;
      if (verifyPin(value)) return true;
      UI.toast('PIN salah', { type: 'error' });
      return false;
    });
  }
  function verifyPin(pin) {
    const p = Store.state.parental;
    if (!p.hash || !p.salt) return false;
    try { return Hash.pin(String(pin), p.salt, p.iterations || 6000) === p.hash; }
    catch (e) { return false; }
  }
  async function changePin({ force = false } = {}) {
    const p = Store.state.parental;
    if (!force && p.hash) {
      const old = await UI.prompt({
        title: 'PIN saat ini',
        label: 'Masukkan PIN lama',
        password: true,
        okText: 'Lanjut',
      });
      if (old == null) return false;
      if (!verifyPin(old)) { UI.toast('PIN lama salah', { type: 'error' }); return false; }
    }
    const pin1 = await UI.prompt({
      title: p.hash ? 'PIN baru' : 'Buat PIN',
      label: 'PIN 4–8 angka',
      password: true,
      okText: 'Lanjut',
      hint: 'PIN disimpan sebagai hash, bukan teks biasa.',
    });
    if (pin1 == null) return false;
    if (!/^\d{4,8}$/.test(pin1)) {
      UI.toast('PIN harus 4–8 angka', { type: 'error' });
      return changePin({ force: true });
    }
    const pin2 = await UI.prompt({
      title: 'Ulangi PIN',
      label: 'Ketik ulang PIN',
      password: true,
      okText: 'Simpan',
    });
    if (pin2 == null) return false;
    if (pin1 !== pin2) {
      UI.toast('PIN tidak sama, coba lagi', { type: 'error' });
      return changePin({ force: true });
    }
    const salt = Hash.randomSalt();
    Store.state.parental = {
      ...p,
      salt,
      hash: Hash.pin(pin1, salt, 6000),
      iterations: 6000,
      pinSetAt: Date.now(),
    };
    Store.save('parental');
    UI.toast('PIN tersimpan');
    return true;
  }
  async function refreshLibrary(force = false) {
    try {
      await Library.load({ force });
      libraryReady = true;
      updateSidebarCounts();
      renderCurrent({ keepFocus: true });
    } catch (e) {
      UI.toast('Gagal memuat ulang: ' + e.message, { type: 'error' });
    }
  }
  function resetApp() {
    UI.confirm({
      title: 'Reset aplikasi?',
      message: 'Semua playlist, sumber EPG, favorit, riwayat, dan pengaturan di TV ini akan dihapus. Tindakan ini tidak bisa dibatalkan.',
      okText: 'Hapus semua', danger: true,
    }).then(async ok => {
      if (!ok) return;
      const close = UI.busy('Membersihkan data…');
      try {
        Store.wipe();
        await DB.clearPrefix('');
        try { localStorage.removeItem('tviptv.backup.last'); } catch (e) { /* ignore */ }
        close();
        location.reload();
      } catch (e) {
        close();
        UI.toast('Gagal reset: ' + e.message, { type: 'error' });
      }
    });
  }
  function applyMotion() {
    document.body.classList.toggle('reduce-motion', !!Store.state.settings.reduceMotion);
  }
  function confirmExit() {
    if (!Store.state.settings.exitConfirm) { quit(); return; }
    UI.confirm({
      title: 'Keluar dari TV IPTV?',
      message: 'Pemutaran akan berhenti dan aplikasi ditutup.',
      okText: 'Keluar',
      cancelText: 'Tetap di sini',
    }).then(ok => { if (ok) quit(); });
  }
  function quit() {
    if (exiting) return;
    exiting = true;
    try { Player.close(); } catch (e) { /* ignore */ }
    try {
      if (typeof tizen !== 'undefined' && tizen.application) {
        tizen.application.getCurrentApplication().exit();
        return;
      }
    } catch (e) { /* lanjut fallback */ }
    try { window.close(); } catch (e) { /* ignore */ }
    exiting = false;
  }
  function cssAttr(value) {
    return String(value == null ? '' : value).replace(/["\\]/g, '\\$&');
  }
  return {
    init, go, back, playKey, play, requirePin, changePin, refreshLibrary,
    resetApp, applyMotion, enterPlayer, exitPlayer, renderPlayerContext,
    currentView: () => current,
    isLibraryReady: () => libraryReady,
  };
})();
window.App = App;
window.addEventListener('load', () => {
  try { App.init(); }
  catch (err) {
    console.error('[App] init gagal:', err);
    const splash = document.getElementById('splash');
    if (splash) {
      splash.innerHTML = `<div class="splash-box"><div class="splash-logo">TV</div>
        <h1>Aplikasi gagal dimulai</h1><p>${String(err && err.message ? err.message : err)}</p></div>`;
    }
  }
});;
