/**
 * player.js — pemutar video IPTV.
 * TV Samsung: AVPlay (mendukung HLS/TS/RTSP, hardware decoding).
 * Browser: fallback <video> seadanya untuk uji UI.
 *
 * Catatan jujur: AVPlay tidak menerima custom HTTP header. Channel yang
 * mewajibkan User-Agent/Referer khusus tidak bisa diputar di TV ini.
 */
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
  let volume = Store.state.settings.volume;
  let muted = !!Store.state.settings.muted;
  const REFS = {};

  // ---------------------------------------------------------------- backends
  function AvBackend() {
    const av = webapis.avplay;
    let listener = {};
    return {
      name: 'AVPlay',
      open(url) {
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
        });
      },
      prepare: () => new Promise((resolve, reject) => {
        let settled = false;
        const done = fn => value => { if (settled) return; settled = true; clearTimeout(timer); fn(value); };
        // Jangan biarkan prepareAsync menggantung tanpa batas.
        const timer = setTimeout(() => done(reject)(new Error('Server tidak merespons (prepare timeout)')), 22000);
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
        try { av.stop(); } catch (e) { /* ignore */ }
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
      on(fn, cb) { listener[fn] = cb; },
    };
  }

  function Html5Backend() {
    let video = null;
    let listener = {};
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
      close: () => { try { video.pause(); video.removeAttribute('src'); video.load(); video.remove(); } catch (e) { /* ignore */ } },
      seek: sec => { try { video.currentTime = Math.max(0, sec); } catch (e) { /* ignore */ } },
      time: () => (video ? video.currentTime : 0),
      duration: () => (video && isFinite(video.duration) ? video.duration : 0),
      state: () => (video ? (video.paused ? 'PAUSED' : 'PLAYING') : 'IDLE'),
      aspect(mode) {
        if (!video) return;
        video.style.objectFit = mode === 'fill' ? 'cover' : 'contain';
      },
      on(fn, cb) { listener[fn] = cb; },
    };
  }

  function createBackend() {
    if (typeof webapis !== 'undefined' && webapis.avplay) return AvBackend();
    return Html5Backend();
  }

  // ------------------------------------------------------------------- boot
  function init() {
    REFS.stage = $('#player-stage');
    REFS.loading = $('#player-loading');
    REFS.err = $('#player-error');
    REFS.errMsg = $('#player-error-message');
    REFS.info = $('#player-info');
    REFS.controls = $('#player-controls');
    REFS.title = $('#pi-title');
    REFS.chno = $('#pi-number');
    REFS.logo = $('#pi-logo');
    REFS.now = $('#pi-now');
    REFS.next = $('#pi-next');
    REFS.bar = $('#pi-progress-bar');
    REFS.clock = $('#pi-clock');
    REFS.quality = $('#pi-quality');
    REFS.zap = $('#zap-overlay');
    REFS.zapList = $('#zap-list');
    REFS.vol = $('#volume-indicator');

    root().addEventListener('click', onClick);
    applyAspect(Store.state.settings.aspect);
    volume = U.clamp(Store.state.settings.volume, 0, 100);
    muted = !!Store.state.settings.muted;
  }

  // -------------------------------------------------------------- play/stop
  async function open(channel, { contextList = null, startAt = null, silent = false } = {}) {
    if (!channel || !channel.url) return;
    if (Library.isLocked(channel)) {
      const ok = await App.requirePin(`Channel "${channel.title}" terkunci`);
      if (!ok) return;
    }
    current = channel;
    list = Array.isArray(contextList) && contextList.length ? contextList : [channel];
    listIndex = list.findIndex(c => c.key === channel.key);
    retryCount = 0;
    Store.touchRecent(channel.key);
    Store.patchSettings({ lastChannel: channel.key });
    App.enterPlayer();
    await startPlayback(startAt, silent);
  }

  async function startPlayback(startAt = null, silent = false) {
    stopPlayback({ keepOverlay: true });
    active = true;
    starting = true;
    showLoading(true);
    hideError();
    setOverlay(true, { autoHide: false });
    renderInfo();
    updateFavoriteBtn();

    backend = createBackend();
    root().classList.toggle('html5-mode', backend.name === 'HTML5');
    if (backend.name === 'HTML5') {
      showNotice('Mode browser: dukungan stream terbatas (HLS/TS biasanya gagal). Di TV memakai AVPlay.');
    }
    backend.on('buffering', b => showLoading(b && !isPlayingReady()));
    backend.on('progress', () => { /* persen buffer tidak ditampilkan */ });
    backend.on('time', onTime);
    backend.on('ended', onEnded);
    backend.on('error', onError);

    try {
      backend.open(current.url);
      await backend.prepare();
      await backend.play();
      starting = false;
      showLoading(false);
      applyAspect(Store.state.settings.aspect);
      setVolume(volume, { persist: false });
      setMuted(muted, { persist: false });
      if (startAt && startAt > 0) {
        setTimeout(() => { try { backend.seek(startAt); } catch (e) { /* ignore */ } }, 600);
      }
      scheduleOverlayHide();
      App.renderPlayerContext(current);
    } catch (err) {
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
      showLoading(false);
    }
  }

  function close() {
    saveProgress(true);
    stopPlayback();
    closeZap();
    hideError(true);
    setOverlay(false);
    App.exitPlayer();
    current = null;
    active = false;
    root().classList.remove('html5-mode');
  }

  function onEnded() {
    saveProgress(true);
    if (current && current.kind !== 'live') {
      toast('Selesai diputar');
      close();
    } else {
      zap(1);
    }
  }

  function onError(code, message) {
    starting = false;
    showLoading(false);
    const settings = Store.state.settings;
    if (settings.autoReconnect && retryCount < (settings.retryCount || 2)) {
      retryCount++;
      showLoading(true, `Mencoba ulang (${retryCount}/${settings.retryCount})…`);
      setTimeout(() => { if (active) startPlayback(); }, 1800 * retryCount);
      return;
    }
    const hint = backend && backend.name === 'AVPlay'
      ? 'Server menolak, stream mati, atau format tidak didukung.'
      : 'Di browser, HLS/TS umumnya tidak didukung. Uji di TV.';
    showError(`Tidak bisa memutar "${current ? current.title : 'stream'}".`, `${message || 'Kesalahan stream'} — ${hint} (kode ${code || '?'})`);
  }

  // --------------------------------------------------------------- overlay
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
  }

  function scheduleOverlayHide() {
    clearTimeout(overlayTimer);
    overlayTimer = setTimeout(() => {
      if (starting || UI.isOpen() || !active) return;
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
    REFS.clock.textContent = U.fmtTime(new Date());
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

  // -------------------------------------------------------------- controls
  function togglePlay() {
    if (!backend) return;
    try {
      if (backend.state() === 'PLAYING') { backend.pause(); toast('Jeda'); }
      else { backend.play(); toast('Lanjut'); }
    } catch (e) { /* ignore */ }
    scheduleOverlayHide();
  }

  function zap(direction) {
    if (!list.length) return;
    let idx = list.findIndex(c => current && c.key === current.key);
    if (idx < 0) idx = 0;
    idx = (idx + direction + list.length) % list.length;
    const target = list[idx];
    retryCount = 0;
    current = target;
    Store.touchRecent(target.key);
    Store.patchSettings({ lastChannel: target.key });
    Pinned.channel(target);
    startPlayback();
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
    el.innerHTML = `${muted ? '🔇' : '🔊'} <span>${muted ? 'Bisu' : volume}</span>`;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => el.classList.remove('show'), 1600);
  }

  function applyAspect(mode) {
    if (backend) backend.aspect(mode);
    root() && root().setAttribute('data-aspect', mode || 'fit');
  }

  // ------------------------------------------------------------------- zap
  function openZap() {
    if (!list.length) return;
    REFS.zapList.innerHTML = list.map((ch, i) => `
      <button class="zap-item ${current && ch.key === current.key ? 'is-current' : ''}"
        data-focusable="true" data-zap-key="${U.escapeHtml(ch.key)}" data-focus-id="zap-${i}">
        <span class="zap-no">${ch.chno || ''}</span>
        <span class="zap-logo">${ch.logo ? `<img src="${U.escapeHtml(ch.logo)}" alt="">` : U.escapeHtml(U.initials(ch.title))}</span>
        <span class="zap-name">${U.escapeHtml(ch.title)}</span>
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
    current = target;
    retryCount = 0;
    Store.touchRecent(target.key);
    Pinned.channel(target);
    startPlayback();
  }

  // ------------------------------------------------------------------ keys
  function handleKey({ action }) {
    if (!active) return false;

    const overlayOn = root().classList.contains('overlay-on');
    const zapOpen = !REFS.zap.classList.contains('hidden');
    const errOpen = !REFS.err.classList.contains('hidden');

    if (action === 'BACK') {
      if (zapOpen) { closeZap(); return true; }
      if (errOpen) { close(); return true; }
      if (UI.isOpen()) return false;
      if (overlayOn) { setOverlay(false); return true; }
      close();
      return true;
    }

    // Error: tombol di kartu error memakai navigasi fokus biasa.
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

    // Daftar channel: panah dikelola fokus, OK mengaktifkan item.
    if (zapOpen) {
      if (action === 'ENTER') { Focus.activate(); return true; }
      return false;
    }

    // Tombol overlay: kiri/kanan pindah tombol, OK menekan, atas buka daftar.
    if (overlayOn && Focus.getScope() === REFS.controls) {
      if (action === 'ENTER') { Focus.activate(); return true; }
      if (action === 'UP') { openZap(); return true; }
      if (action === 'DOWN') { setOverlay(false); return true; }
      return false;
    }

    if (action === 'ENTER') { setOverlay(true); return true; }
    if (action === 'UP' || action === 'DOWN') { openZap(); return true; }
    if (action === 'LEFT' || action === 'RIGHT') {
      const dir = action === 'LEFT' ? -1 : 1;
      if (current && current.kind !== 'live' && backend && backend.duration() > 0) {
        backend.seek(U.clamp(backend.time() + dir * 10, 0, backend.duration() - 2));
        toast(dir > 0 ? 'Maju 10 detik' : 'Mundur 10 detik');
        scheduleOverlayHide();
      } else {
        zap(dir);
      }
      return true;
    }

    return false;
  }

  // ------------------------------------------------------------------ click
  function onClick(ev) {
    const target = ev.target.closest('[data-zap-key]');
    if (target) { pickZap(target.dataset.zapKey); return; }
    const action = ev.target.closest('[data-player-action]');
    if (!action) return;
    const name = action.dataset.playerAction;
    if (name === 'toggle') togglePlay();
    else if (name === 'prev') zap(-1);
    else if (name === 'next') zap(1);
    else if (name === 'mute') { setMuted(!muted); showVolume(); }
    else if (name === 'favorite') toggleFavorite();
    else if (name === 'list') openZap();
    else if (name === 'retry') { hideError(); retryCount = 0; startPlayback(); }
    else if (name === 'close') close();
    else if (name === 'aspect') {
      const order = ['fit', 'fill', '16:9'];
      const next = order[(order.indexOf(Store.state.settings.aspect) + 1) % order.length];
      Store.patchSettings({ aspect: next });
      applyAspect(next);
      toast(`Rasio: ${next}`);
    }
    scheduleOverlayHide();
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
    const ico = btn.querySelector('.pc-ico, .ico');
    if (ico) ico.textContent = on ? '★' : '☆';
  }

  function toast(msg) { UI.toast(msg); }

  // ------------------------------------------------------------------- misc
  const isActive = () => active;
  const getCurrent = () => current;
  const setList = next => { list = Array.isArray(next) ? next : list; };

  function startClock() {
    setInterval(() => {
      if (active && REFS.clock) REFS.clock.textContent = U.fmtTime(new Date());
    }, 30000);
  }

  return {
    init, startClock, open, close, handleKey, isActive, getCurrent, setList,
    zap, togglePlay, setVolume, setMuted, applyAspect, getVolume: () => volume,
    isMuted: () => muted, backendName: () => (backend ? backend.name : '-'),
  };
})();
window.Player = Player;

/* Pinned: channel terakhir agar Home bisa menampilkan "Lanjutkan". */
const Pinned = {
  channel(ch) {
    try { Store.patchSettings({ lastChannel: ch.key }); } catch (e) { /* ignore */ }
  },
  refresh() { document.dispatchEvent(new CustomEvent('library:changed')); },
};
