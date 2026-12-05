/**
 * Remote Control — Samsung Tizen TV remote.
 * Navigasi: ArrowUp/Down/Left/Right, Enter, Back, Return via keydown.
 * Media keys (Play, Pause, ChannelUp/down, VolumeUp/down, Mute) perlu
 * tizen.tvinputdevice.registerKey() — hanya tersedia di TV nyata/emulator.
 */
const Remote = (() => {
  const MEDIA_KEYS = [
    'Play', 'Pause', 'PlayPause',
    'ChannelUp', 'ChannelDown',
    'VolumeUp', 'VolumeDown', 'Mute'
  ];
  let listeners = [];
  let mediaKeysRegistered = false;

  function init() {
    // Navigasi umum via keyboard event
    window.addEventListener('keydown', onKeyDown, { capture: true });

    // Daftarkan media keys jika Tizen API tersedia (real TV / emulator)
    registerMediaKeys();

    window.addEventListener('beforeunload', () => {
      if (mediaKeysRegistered && typeof tizen !== 'undefined' && tizen.tvinputdevice) {
        try { tizen.tvinputdevice.unregisterAllKeys(); } catch (e) { /* ignore */ }
      }
    });
  }

  function onKeyDown(e) {
    const key = e.key || e.keyCode;

    // Abaikan jika ada input elemen aktif yang perlu karakter (mis. search input)
    const active = document.activeElement;
    const isInput = active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable);

    // Map key Samsung -> aksi
    let action;
    switch (key) {
      case 'ArrowUp':   action = 'UP'; break;
      case 'ArrowDown': action = 'DOWN'; break;
      case 'ArrowLeft': action = 'LEFT'; break;
      case 'ArrowRight': action = 'RIGHT'; break;
      case 'Enter': action = 'ENTER'; break;
      case 'Back': action = 'BACK'; break;
      case 'Return': action = 'RETURN'; break;
      case 'Play': action = 'PLAY'; break;
      case 'Pause': action = 'PAUSE'; break;
      case 'PlayPause': action = 'PLAY_PAUSE'; break;
      case 'ChannelUp': action = 'CH_UP'; break;
      case 'ChannelDown': action = 'CH_DOWN'; break;
      case 'VolumeUp': action = 'VOL_UP'; break;
      case 'VolumeDown': action = 'VOL_DOWN'; break;
      case 'Mute': action = 'MUTE'; break;
    }

    if (!action) return;

    // Jika input aktif, Enter/Back boleh melewati (untuk search)
    if (isInput && action === 'ENTER') {
      // Izinkan input menangani sendiri, tapi kita tetap notify
    } else if (isInput && (action === 'UP' || action === 'DOWN' || action === 'LEFT' || action === 'RIGHT')) {
      // Izinkan input bawaan untuk teks, jangan tangkap
      return;
    } else if (isInput && action === 'BACK') {
      // Back dari input: blur lalu kembali ke fokus utama
      e.preventDefault();
      e.stopPropagation();
      active.blur();
      notify({ action, key });
      return;
    }

    e.preventDefault();
    e.stopPropagation();
    notify({ action, key });
  }

  function registerMediaKeys() {
    if (typeof tizen === 'undefined' || !tizen.tvinputdevice) {
      console.log('[Remote] tizen.tvinputdevice tidak tersedia (browser desktop)');
      return;
    }
    mediaKeysRegistered = true;
    try {
      const keys = MEDIA_KEYS.filter(k => k === 'Play' || k === 'Pause' || k === 'ChannelUp' || k === 'ChannelDown' || k === 'VolumeUp' || k === 'VolumeDown' || k === 'Mute' || k === 'PlayPause');
      tizen.tvinputdevice.registerKeyBatch(keys);
    } catch (e) {
      // Fallback: daftar satu per satu (beberapa TV tidak mendukung batch)
      MEDIA_KEYS.forEach(k => {
        try { tizen.tvinputdevice.registerKey(k); } catch (err) { /* abaikan key yang tidak didukung */ }
      });
    }
  }

  function on(cb) { listeners.push(cb); return () => { listeners.splice(listeners.indexOf(cb), 1); }; }
  function notify(ev) { listeners.forEach(cb => cb(ev)); }

  return { init, on, notify };
})();
window.Remote = Remote;
