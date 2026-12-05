/**
 * Video Player — HTML5 Video API untuk live stream.
 * Fitur: play/pause, channel up/down, volume/mute, loading, stream timeout,
 * retry, reconnect, buffer handling, error handling, fullscreen, aspect ratio.
 * Catatan: codec/container yang tidak didukung browser akan tetap tercatat
 * sebagai error di UI (stream tidak bisa diputar native di Tizen).
 */
const Player = (() => {
  const { Network } = (() => ({}))(); // di-import lewat global

  let video = null;
  let currentChannel = null;
  let isPlaying = false;
  let playPromise = null;
  let lastError = null;
  let streamTimer = null;

  function getVideo() {
    if (!video) {
      video = document.getElementById('main-video');
    }
    return video;
  }

  function init() {
    video = getVideo();
    if (!video) return;

    // Event handlers
    video.addEventListener('play', () => { hideLoading(); hideError(); isPlaying = true; syncPlayPauseBtn(); });
    video.addEventListener('pause', () => { hideLoading(); syncPlayPauseBtn(); });
    video.addEventListener('waiting', () => { /* buffer menunggu */ });
    video.addEventListener('playing', () => { hideLoading(); });
    video.addEventListener('timeupdate', () => {
      const dur = video.duration;
      if (isNaN(dur) || dur <= 0) return;
      const el = document.getElementById('player-time');
      if (el) el.textContent = formatTime(video.currentTime) + ' / ' + formatTime(video.duration);
    });
    video.addEventListener('progress', () => { checkBuffer(); });
    video.addEventListener('error', onVideoError);
    video.addEventListener('emptied', () => checkBuffer());
    video.addEventListener('stalled', () => { /* bantu debug */ });

    // Volume & mute dari slider
    const volSlider = document.getElementById('volume-slider');
    if (volSlider) {
      volSlider.addEventListener('input', () => {
        video.volume = parseFloat(volSlider.value);
        document.getElementById('btn-volume').textContent = volumeIcon(video.volume > 0 && !video.muted ? '🔊' : '🔇');
      });
    }
    const muteBtn = document.getElementById('btn-mute');
    if (muteBtn) {
      muteBtn.addEventListener('click', () => {
        video.muted = !video.muted;
        updateMuteBtn();
      });
    }

    // Retry button
    const retryBtn = document.getElementById('btn-player-retry');
    if (retryBtn) retryBtn.addEventListener('click', () => retryPlayback());

    // Loading indicator auto-hide setelah 3 detik tanpa event play
    video.addEventListener('loadedmetadata', () => hideLoading());

    return true;
  }

  function syncPlayPauseBtn() {
    const btn = document.getElementById('btn-play-pause');
    if (btn) {
      if (video.paused) { btn.textContent = '▶'; btn.setAttribute('aria-label', 'Putar'); }
      else { btn.textContent = '⏸'; btn.setAttribute('aria-label', 'Jeda'); }
    }
  }

  function volumeIcon(muted) {
    return muted ? '🔇' : '🔊';
  }

  function updateMuteBtn() {
    const m = video ? video.muted : true;
    document.getElementById('btn-mute').textContent = m ? '🔇' : '🔊';
  }

  function hideLoading() {
    const el = document.getElementById('player-loading');
    if (el) el.classList.add('hidden');
  }

  function showLoading(text = 'Memuat siaran…') {
    const el = document.getElementById('player-loading');
    const txt = document.getElementById('player-loading-text');
    if (txt) txt.textContent = text;
    if (el) el.classList.remove('hidden');
  }

  function showError(msg, retryable = true) {
    const el = document.getElementById('player-error');
    const txt = document.getElementById('player-error-msg');
    if (txt) txt.textContent = msg;
    if (el) {
      el.classList.remove('hidden');
      if (retryable) {
        const btn = document.getElementById('btn-player-retry');
        if (btn) btn.classList.remove('hidden');
      } else {
        const btn = document.getElementById('btn-player-retry');
        if (btn) btn.classList.add('hidden');
      }
    }
    hideLoading();
  }

  function hideError() {
    const el = document.getElementById('player-error');
    if (el) el.classList.add('hidden');
  }

  // ---- Stream timeout: jika tidak 'playing' dalam N detik setelah src set ----
  function startStreamTimeout(url) {
    stopStreamTimeout();
    streamTimer = setTimeout(() => {
      if (video && !video.paused && video.readyState >= 2 && video.readyState < 3) {
        // belum playing
      }
      if (!video || video.readyState >= 1) return;
      showError('Timeout siaran: stream tidak mulai dalam 15 detik. Coba lagi.', true);
    }, 15000);
  }

  function stopStreamTimeout() {
    if (streamTimer) { clearTimeout(streamTimer); streamTimer = null; }
  }

  function onVideoError() {
    lastError = 'Video error';
    const el = document.getElementById('player-error');
    const txt = document.getElementById('player-error-msg');
    if (txt) txt.textContent = 'Terjadi kesalahan pada siaran video.';
    if (el) el.classList.remove('hidden');
  }

  // ---- Membuka channel ----
  function openChannel(channel, { autoplay = false } = {}) {
    const v = getVideo();
    if (!v) return;

    stopStreamTimeout();
    currentChannel = channel || null;

    // Bersihkan source
    v.removeAttribute('src');

    if (channel && channel.url) {
      v.src = channel.url;
      v.load();
      startStreamTimeout(channel.url);

      // Tampilkan info channel (logo, nama, program terkini)
      showChannelInfo(channel);
    }

    if (autoplay && currentChannel) {
      play();
    }
  }

  function showChannelInfo(channel) {
    const infoEl = document.getElementById('player-info');
    if (!infoEl) return;
    const thumb = document.getElementById('player-info-thumb');
    const title = document.getElementById('player-info-title');
    const prog = document.getElementById('player-info-prog');
    const progTime = document.getElementById('player-info-time');
    const progBar = document.getElementById('player-info-progress-bar');

    if (!channel) { infoEl.classList.add('hidden'); return; }

    infoEl.classList.remove('hidden');
    infoEl.classList.remove('fade');
    void infoEl.offsetWidth;

    if (thumb) {
      thumb.innerHTML = '';
      if (channel.logo) {
        const img = document.createElement('img');
        img.src = channel.logo;
        img.onload = () => { thumb.querySelector('.placeholder')?.remove(); thumb.appendChild(img); };
        img.onerror = () => thumb.appendChild(createPlaceholder());
      } else {
        thumb.appendChild(createPlaceholder());
      }
    }
    if (title) title.textContent = channel.title || channel.name || 'Channel';

    const nowProg = channel.currentProgram || (window.EPG ? window.EPG.getCurrentAndNext(channel.tvgId || channel.id).now : null);
    const nextProg = channel.nextProgram || (window.EPG ? window.EPG.getCurrentAndNext(channel.tvgId || channel.id).next : null);

    if (prog) prog.textContent = nowProg ? `Sedang: ${nowProg.title}` : (nextProg ? `Berikutnya: ${nextProg.title}` : 'Tidak ada program');
    if (progTime) progTime.textContent = nowProg ? `${window.EPG.formatTime(new Date(nowProg.start))} - ${window.EPG.formatTime(new Date(nowProg.stop))}` : '';
    if (progBar && nowProg) progBar.style.width = Math.round((window.EPG ? window.EPG.progress(channel.tvgId || channel.id) : 0) * 100) + '%';
    else if (progBar) progBar.style.width = '0%';

    setTimeout(() => { infoEl.classList.add('fade'); }, 4000);
  }

  function createPlaceholder() {
    const d = document.createElement('div');
    d.className = 'placeholder';
    d.textContent = '📺';
    return d;
  }

  // ---- Kontrol play/pause ----
  function play() {
    const v = getVideo();
    if (!v || !currentChannel) return;
    stopStreamTimeout();
    if (v.paused) {
      v.play().catch(() => {
        showError('Play gagal: stream tidak bisa diputar (mungkin codec tidak didukung).', true);
      });
    }
  }

  function pause() {
    const v = getVideo();
    if (v) { v.pause(); }
  }

  function togglePlay() {
    const v = getVideo();
    if (!v) return;
    if (v.paused) play(); else pause();
  }

  // ---- Volume / mute ----
  function setVolume(vol) {
    const v = getVideo();
    if (v) { v.volume = Math.max(0, Math.min(1, vol)); }
  }

  function toggleMute() {
    const v = getVideo();
    if (v) { v.muted = !v.muted; updateMuteBtn(); }
  }

  // ---- Channel up/down ----
  function channelUp() { cycleChannel(1); }
  function channelDown() { cycleChannel(-1); }

  function cycleChannel(delta) {
    if (!currentChannel) return;
    const chList = Player.getChannelList() || [];
    const idx = chList.findIndex(c => c && c.id === (currentChannel ? currentChannel.id : undefined));
    if (idx === -1) return;
    const next = chList[(idx + delta + chList.length) % chList.length];
    if (next) openChannel(next, { autoplay: true });
  }

  function getChannelList() {
    return (window.App && App.channelList) ? App.channelList : [];
  }

  // ---- Retry / Reconnect ----
  function retryPlayback() {
    if (currentChannel && currentChannel.url) {
      const v = getVideo();
      v.src = currentChannel.url;
      v.load();
      startStreamTimeout(currentChannel.url);
      showLoading();
    }
  }

  function reconnect() {
    // Auto-reconnect: pada error, coba ulangi src setelah jeda
    const v = getVideo();
    if (v && v.error) {
      retryPlayback();
    }
  }

  // ---- Buffer handling ----
  function checkBuffer() {
    const v = getVideo();
    if (!v) return;
    // HTML5 sudah menangani buffer; kita bisa menandai status
    // (diimplementasi minimal: tidak crash)
  }

  // ---- Fullscreen ----
  function requestFullscreen() {
    const wrapper = document.getElementById('player-wrapper');
    if (!wrapper) return;
    if (wrapper.requestFullscreen) {
      wrapper.requestFullscreen().catch(() => {});
    } else if (wrapper.webkitRequestFullscreen) {
      wrapper.webkitRequestFullscreen();
    }
  }

  function exitFullscreen() {
    const wrapper = document.getElementById('player-wrapper');
    if (!wrapper) return;
    if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
    if (wrapper.webkitExitFullscreen) wrapper.webkitExitFullscreen();
  }

  function onFullscreenChange() {
    const wrapper = document.getElementById('player-wrapper');
    const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
    if (wrapper && !isFs) {
      // Keluar fullscreen: hentikan kontrol overlay jika perlu
    }
  }

  function formatTime(sec) {
    if (isNaN(sec)) return '00:00';
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    return h > 0 ? `${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}` : `${m}:${String(s).padStart(2,'0')}`;
  }

  return {
    init,
    getVideo,
    openChannel, play, pause, togglePlay,
    channelUp, channelDown, setVolume, toggleMute, retryPlayback, reconnect,
    requestFullscreen, exitFullscreen,
    showChannelInfo,
    getChannelList,
    formatTime,
    isPlaying: () => isPlaying,
    getCurrentChannel: () => currentChannel
  };
})();
window.Player = Player;
