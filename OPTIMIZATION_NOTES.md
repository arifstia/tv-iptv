# TV IPTV 2.3.2 — catatan optimasi

Dokumen ini mencatat perubahan performa pada rilis 2.3.2 dan batas verifikasinya.

## Perubahan source

1. **Playlist:** proses load/refresh memakai maksimal dua worker. Cache valid tetap digunakan dan hasil digabung sesuai urutan playlist.
2. **EPG Guide:** 24 baris awal dirender lebih dulu; batch berikutnya ditambahkan saat fokus mendekati bagian akhir. Batas tampilan 120 channel tidak diubah.
3. **Pemetaan EPG:** indeks trigram mempersempit kandidat fallback fuzzy `contains`; urutan kandidat mengikuti urutan sumber untuk menjaga hasil pilihan tetap konsisten.
4. **Daftar channel:** batch default dikurangi dari 60 menjadi 36 item.
5. **Favorit:** menggunakan batch renderer agar seluruh kartu tidak dibuat sekaligus.
6. **WebView lama:** `Object.fromEntries` diganti dengan `reduce`.
7. **Manifest:** minimum `required_version` diubah dari Tizen 5.5 menjadi 5.0.
8. **EXIT:** tombol EXIT langsung menutup aplikasi; sesi player ditutup lebih dahulu.
9. **AVPlay teardown:** pemanggilan stop ganda dihapus.
10. **Live TV:** memakai fast-start buffer; Movies dan Series tetap memakai profil pilihan pengguna.

## Pemeriksaan yang dilakukan

- Semua file JavaScript diperiksa menggunakan `node --check`.
- Arsip WGT diperiksa menggunakan `unzip -t`.
- Manifest, versi aplikasi, dan isi paket diperiksa secara statis.

## Batas verifikasi

Belum dilakukan profiling performa atau pengujian playback komparatif pada seluruh TV fisik untuk build 2.3.2. Perubahan `required_version` memungkinkan target instalasi Tizen 5.0 secara deklaratif, tetapi tidak membuktikan kompatibilitas semua model dan firmware. Nilai FPS, penggunaan RAM, serta waktu loading belum diukur secara komparatif.

Fitur CSS yang tidak didukung WebView lama dapat diabaikan browser; fitur tersebut bukan prasyarat fungsi inti.

## Rencana uji perangkat

1. Uji instalasi pada satu TV Tizen 5.x dan satu TV Tizen 7–10.
2. Uji playlist besar dengan cache kosong dan cache terisi.
3. Buka EPG dengan XMLTV besar, navigasikan sampai bagian bawah, lalu uji reminder dan playback dari EPG.
4. Pindah menu dan channel berulang kali, lalu biarkan aplikasi berjalan 1–2 jam.
5. Catat waktu startup, waktu load playlist, respons remote, waktu pindah channel, dan gejala freeze.
6. Bandingkan hasil sebelum/sesudah pada model TV dan playlist yang sama.

## Maximum mode — build 2.3.2

Perubahan tambahan pada paket maximum dengan EPG normal:

1. **XMLTV bertahap:** refresh EPG memakai `XMLTV.parseAsync()` dalam batch 300 programme dan memberi kesempatan event-loop berjalan di antara batch. Jendela EPG tetap normal (6 jam ke belakang, 72 jam ke depan) dan batas parser tetap 120.000 programme.
2. **Render daftar lebih kecil:** batch default grid dan daftar kategori diturunkan menjadi 24 item per batch. EPG Guide tetap 24 baris awal dan batas tampil 120 channel.
3. **Efek visual:** instalasi baru mengaktifkan `Mode ringan` secara default; pengguna tetap dapat mengubahnya di Pengaturan.
4. **Jam sidebar:** pembaruan jam diperlambat dari 15 detik menjadi 60 detik; jam tetap diperbarui setiap menit.

Catatan: daftar grid masih memakai progressive rendering, bukan true virtual scrolling. Elemen lama tidak dihapus otomatis, sehingga playlist yang sangat besar masih dapat menambah DOM saat pengguna terus menggulir. Tidak ada klaim pengukuran RAM/FPS karena belum dilakukan profiling pada TV fisik.

## TV IPTV 2.3.3 — Lite, Fast-Zapping & QR Release

1. **CSS GPU Relief:** `box-shadow` aktif 75 → 0, `filter` 8 → 0, `transition` 24 → 0, `backdrop-filter` 0, `animation` 15 → 2 (hanya `spin`). Fokus memakai `outline: 3px solid #facc15`.
2. **Sliding-Window DOM:** `V.grid()` di `js/views/common.js` membatasi maks. **72 kartu DOM** (`MAX_DOM_CARDS = 72`, batch 24).
3. **Zero Global MutationObserver:** `js/core/lazy.js` diganti menjadi pemanggilan eksplisit `LazyLogos.scan(host)`.
4. **EPG Lebih Ringkas:** `futureHours` 72 → 24 jam, `maxPrograms` 120.000 → 40.000, `desc` 600 → 240 karakter.
5. **Focus Fast-Path:** `offsetParent` sebelum `getComputedStyle`, dan `moveByGrid()` aktif pada `[data-grid-host]` mulai 8 kartu.
6. **Single JS Bundle:** 32 file JS digabung menjadi 1 file `js/bundle.js` via `tools/build-bundle.py` (33/33 file JS lulus `node --check`).
7. **Fast-Zapping Playback:** buffer Live TV `2/2 detik`, default `startQuality: 'lowest'`, `scheduleTrackPrefs` & `App.renderPlayerContext` ditunda `800 ms`, dan volume diset sekali per sesi.
8. **QR Ponsel & Grup Pemutar:** modul `js/data/qr.js` (polling hanya saat modal terbuka), panel info+kontrol terpadu, badge `#pi-group`, dan tombol `Grup` tanpa *auto-play*.
