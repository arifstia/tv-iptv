# TV IPTV — Catatan Optimasi (v2.3.5)

Dokumen ini mencatat perubahan performa dan kestabilan pemutaran TV IPTV pada perangkat Samsung Smart TV (Tizen OS) hingga rilis **v2.3.5**.

## v2.3.5 — Stabilitas Live TV Jangka Panjang (menyelaraskan AVPlay dengan v2.2)

1. **Kualitas awal default:** `startQuality` di `js/core/store.js` dikembalikan ke `'average'` (Otomatis). Properti `ADAPTIVE_INFO / STARTBITRATE` **tidak lagi dipaksa** kecuali pengguna memilih opsi selain Otomatis.
2. **Tanpa timeout buffering paksa:** pemanggilan `setTimeoutForBuffering(...)` dan field `timeout` yang tak terpakai di `BUFFER_PROFILES` dihapus agar manajemen timeout ditangani langsung oleh AVPlay TV (sama seperti v2.2).
3. **Ukuran area video tetap:** `setDisplayRect(0, 0, 1920, 1080)` memakai resolusi Full HD standar secara konsisten.
4. **Urutan setup AVPlay:** mengikuti urutan v2.2 (`open` → `setDisplayRect` → `tune` → `setListener` → `prepareAsync`).
5. **Pembersihan repo:** 7 file dokumentasi arsip lama (`AUDIT-2.3.2.md`, `AUDIT-2.3.3.md`, `RELEASE-2.3.2.md`, `RELEASE-2.3.3.md`, `MAXIMUM-EPG-NORMAL-REPORT.md`, `WORKPLAN.md`, `WORKPLAN.id.md`) dihapus.

## v2.3.4 — Buffer & Auto-Reconnect Live TV

1. **Profil buffer dihormati:** Live TV tidak lagi dipaksa memakai profil `fast`; sekarang mengikuti pilihan pengguna di Pengaturan (`normal` = buffer bawaan TV `0/0`).
2. **Profil `fast` lebih aman:** dinaikkan dari `2/2 dtk` (2.3.3) / `3/6 dtk` menjadi `4/10 dtk`.
3. **Reconnect lebih senyap:** jeda retry bertahap `1,5–4 dtk` (maks. 5 kali untuk `stream-ended`), tanpa memunculkan ulang dock kontrol penuh setiap kali reconnect.
4. **Reset counter retry:** `retryCount` baru di-reset setelah pemutaran berjalan stabil lebih dari `30 detik` (tidak lagi di-reset saat `onbuffering(false)` atau `5 detik`).
5. **Kontras tombol fokus:** kontras teks pada tombol **Try again** dan tombol dock pemutar yang sedang fokus ditingkatkan.

## v2.3.3 — Mode Ringan, Sliding-Window & Single Bundle

1. **Pengurangan beban GPU CSS:** `box-shadow` aktif 75 → 0, `filter` 8 → 0, `transition` 24 → 0, `backdrop-filter` 0, dan `animation` 15 → 2 (hanya `spin`). Fokus memakai `outline: 3px solid #facc15`.
2. **Sliding-Window DOM:** `V.grid()` di `js/views/common.js` membatasi maks. **72 kartu DOM** (`MAX_DOM_CARDS = 72`, batch 24).
3. **Tanpa Global MutationObserver:** `js/core/lazy.js` diganti menjadi pemanggilan eksplisit `LazyLogos.scan(host)`.
4. **EPG lebih ringkas:** `futureHours` 72 → 24 jam, `maxPrograms` 120.000 → 40.000, dan batas `desc` 600 → 240 karakter.
5. **Focus fast-path:** cek `offsetParent` sebelum `getComputedStyle`, dan `moveByGrid()` aktif pada `[data-grid-host]` mulai 8 kartu.
6. **Single JS bundle:** 32 modul JS digabung menjadi `js/bundle.js` via `tools/build-bundle.py`.
7. **QR Ponsel & grup pemutar:** modul `js/data/qr.js` (polling hanya saat modal terbuka), dock info+kontrol terpadu, badge `#pi-group`, dan tombol **Grup** tanpa *auto-play*.
8. **Tugas pasca-putar ditunda:** `scheduleTrackPrefs()` dan `App.renderPlayerContext()` ditunda `800 ms`; `setVolume()` / `setMuted()` diterapkan sekali per sesi.

*(Catatan: pengaturan Live TV fast-zapping `2/2 detik` dan default `startQuality: 'lowest'` dari 2.3.3 sudah diganti di 2.3.4–2.3.5 demi kestabilan nonton lama.)*

## v2.3.2 — Fondasi Optimasi

1. Refresh playlist dibatasi maksimal 2 worker bersamaan.
2. EPG Guide dirender bertahap 24 baris awal dengan batas tampil 120 channel.
3. Pemetaan EPG memakai indeks trigram untuk mempersempit kandidat fallback fuzzy.
4. `Object.fromEntries` diganti `reduce` untuk kompatibilitas WebView lama.
5. Minimum `required_version` Tizen diturunkan dari 5.5 ke 5.0.
6. Tombol `EXIT` langsung menutup aplikasi dengan teardown AVPlay tanpa stop ganda.
7. Parsing XMLTV bertahap (`XMLTV.parseAsync()`, batch 300 programme) dan pembaruan jam sidebar setiap 60 detik.

## Verifikasi

- Seluruh file JavaScript lolos `node --check`.
- Smoke test `node tests/smoke.js` dan `node tests/ui-queue.js` tersedia tanpa dependensi eksternal.
- Arsip `.wgt` dan source `.zip` lolos pemeriksaan integritas ZIP.
- Pemutaran Live TV jangka panjang di TV Samsung telah dikonfirmasi lancar pada build **v2.3.5**.
