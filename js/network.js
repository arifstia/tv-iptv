/**
 * Network Manager — HTTP/HTTPS dengan timeout, retry, validasi
 * Tizen TV: fetch API + AbortController
 */
const Network = (() => {
  const DEFAULT_TIMEOUT = 15000;
  const MAX_RETRIES = 3;
  const RETRY_DELAY = 1500;

  function isOnline() {
    return navigator.onLine;
  }

  function setOnlineListener(cb) {
    window.addEventListener('online', cb);
    window.addEventListener('offline', cb);
    return () => {
      window.removeEventListener('online', cb);
      window.removeEventListener('offline', cb);
    };
  }

  async function fetchWithTimeout(url, options = {}) {
    const { timeout = DEFAULT_TIMEOUT, signal, ...fetchOpts } = options;
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);

    // Gabungkan signal eksternal
    if (signal) {
      signal.addEventListener('abort', () => controller.abort());
    }

    try {
      const res = await fetch(url, { ...fetchOpts, signal: controller.signal });
      return res;
    } catch (e) {
      if (e.name === 'AbortError') throw new Error('timeout');
      throw e;
    } finally {
      clearTimeout(id);
    }
  }

  async function fetchWithRetry(url, options = {}) {
    const { retries = MAX_RETRIES, ...fetchOpts } = options;
    let lastErr;

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const res = await fetchWithTimeout(url, fetchOpts);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res;
      } catch (e) {
        lastErr = e;
        if (attempt < retries) {
          await new Promise(r => setTimeout(r, RETRY_DELAY * (attempt + 1)));
        }
      }
    }
    throw lastErr;
  }

  async function fetchText(url, opts = {}) {
    const res = await fetchWithRetry(url, opts);
    return res.text();
  }

  async function fetchJson(url, opts = {}) {
    const res = await fetchWithRetry(url, opts);
    return res.json();
  }

  async function fetchBlob(url, opts = {}) {
    const res = await fetchWithRetry(url, opts);
    return res.blob();
  }

  // Validasi URL playlist (bukan script, bukan file lokal)
  function validatePlaylistUrl(url) {
    try {
      const u = new URL(url);
      if (!['http:', 'https:'].includes(u.protocol)) return false;
      if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') return false;
      return true;
    } catch { return false; }
  }

  // Validasi konten M3U (mengandung #EXTM3U)
  function validateM3UContent(text) {
    return text.trim().startsWith('#EXTM3U');
  }

  // Validasi XMLTV (mengandung <tv>)
  function validateXMLTVContent(text) {
    const t = text.trim().toLowerCase();
    return t.startsWith('<?xml') && t.includes('<tv') || t.startsWith('<tv');
  }

  return {
    isOnline,
    setOnlineListener,
    fetchWithTimeout,
    fetchWithRetry,
    fetchText,
    fetchJson,
    fetchBlob,
    validatePlaylistUrl,
    validateM3UContent,
    validateXMLTVContent
  };
})();
window.Network = Network;
