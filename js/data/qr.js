/**
 * qr.js — Login & kirim playlist/EPG/Xtream via QR Ponsel (Cloudflare Worker).
 * Berjalan ringan: polling hanya aktif saat modal QR sedang terbuka.
 */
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
window.QrLogin = QrLogin;
