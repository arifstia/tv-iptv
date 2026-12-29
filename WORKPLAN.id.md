# WORKPLAN — TV IPTV untuk Samsung Tizen

[English](WORKPLAN.md) · **Bahasa Indonesia**

## Status lingkungan
- Node.js v22 / Python 3 tersedia
- Tizen CLI/Tizen Studio tidak dipakai; WGT dibangun dengan `tools/sign-wgt.py`
- `sdb` native tersedia untuk install/launch ke TV
- Chromium headless + server lokal dipakai untuk uji UI dan screenshot
- TV uji: **Samsung UA50UE100FKXXD**, Tizen 10.0, Chromium 130, 1920×1080
- TV uji: `192.168.1.5:26101` (sdb), app id `TvIptv2026.tvapp`
- Versi aplikasi saat ini: **2.3.2**

## Phase (urutan eksekusi)
- [x] PHASE 1 — RESEARCH: environment, API capability, sample data
- [x] PHASE 2 — PROJECT ARCHITECTURE: folder structure, config.xml, index.html
- [x] PHASE 3 — UI DEVELOPMENT: dark theme, sidebar, layout, components CSS
- [x] PHASE 4 — PLAYLIST ENGINE: M3U parser, multi-playlist manager
- [x] PHASE 5 — EPG ENGINE: XMLTV parser, mapping, timezone Asia/Jakarta
- [x] PHASE 6 — VIDEO PLAYER: AVPlay (Tizen) + HTML5 fallback, fullscreen, controls, error handling
- [x] PHASE 7 — REMOTE CONTROL: key registration, focus management, navigation
- [x] PHASE 8 — ADVANCED FEATURES: favorites, search, parental control, backup/restore, settings
- [x] PHASE 9 — INTEGRASI: router, wiring antar modul
- [x] PHASE 10 — TESTING: TV fisik Samsung UA50UE100FKXXD (Tizen 10 / Chromium 130)
- [x] PHASE 11 — BUILD: paket `dist/TV-IPTV.wgt` ditandatangani author + distributor
- [x] PHASE 12 — DOCUMENTATION: README + screenshot
- [x] PHASE 13 — PRIVASI URL: URL playlist/EPG disembunyikan, error diredaksi, opsi Ganti URL
- [x] PHASE 14 — PERFORMA: cache fokus, navigasi indeks grid, render bertahap, kurangi blur/animasi
- [x] PHASE 15 — PENGINGAT EPG: penanda program, toast 5 menit, dialog Tonton sekarang/Nanti
- [x] PHASE 16 — INFO STREAM + JAM: kartu resolusi/codec/bitrate/buffer/frame drop, jam digital 24 jam
- [x] PHASE 17 — PERSONALISASI: 6 tema warna, 4 ukuran teks, bahasa Indonesia/English, ikon baru
- [x] PHASE 18 — QA & RILIS 2.2.1: uji headless, build, install ke TV, screenshot README
- [x] PHASE 19 — LISENSI: lisensi GPL-3.0 + bagian lisensi di README ID/EN
- [x] PHASE 20 — POLISH 2.2.x: bagian EPG & Data di Pengaturan, perbaikan fokus spasial, UI modern flat, konfirmasi tombol EXIT, parser XMLTV lebih cepat
- [x] PHASE 21 — FITUR 2.3.x: daftar zap terakhir ditonton, preview acara EPG, perbaikan filter kategori/group
- [x] PHASE 22 — PERFORMA 2.3.2: concurrency playlist terbatas, render EPG/channel bertahap, indeks mapping EPG, kompatibilitas WebView lama

## Hasil uji (headless Chromium + data demo)
- Semua view render tanpa error: Home, Live, Movies, Series, Kategori, Favorit, EPG, Cari,
  Playlist, Sumber EPG, Pengaturan, Kelola Channel.
- Fokus remote: LEFT/RIGHT berpindah antar tombol pemutar tanpa ganti channel; CH+/− dan
  daftar channel tetap berfungsi untuk ganti channel.
- EPG: mapping otomatis `tvg-id`, jadwal now/next, tombol sebelumnya/sekarang/berikutnya.
- Pengingat: tombol Ingatkan/Batalkan, penanda blok program, toast 5 menit, dialog mulai.
- Info stream: kartu tampil dan update tiap detik (resolusi, buffer, frame drop, backend).
- Tema: 6 palet diterapkan langsung dan tersimpan setelah reload.
- Ukuran teks: 4 level, tidak membuat layout overflow pada 1920×1080.
- Bahasa: seluruh teks UI utama berubah ID/EN; nama channel, program, dan grup tidak diubah.
- Header halaman tidak lagi sticky sehingga tidak menutupi chip kategori atau baris pengaturan.
- Privasi: tidak ada URL/token yang tampil di daftar playlist, sumber EPG, toast, atau error.

## Hasil uji (TV fisik Samsung UA50UE100FKXXD, Tizen 10.0)
| Fitur | Hasil | Keterangan |
|-------|-------|------------|
| Boot & render semua view | ✅ | Semua view tampil tanpa exception |
| Fokus remote (sidebar ↔ konten) | ✅ | LEFT masuk sidebar, RIGHT kembali, UP/DOWN, ENTER aktivasi |
| Tambah playlist via remote | ✅ | Input teks, panah ke Simpan/Batal, OK menyimpan |
| M3U besar (327+ channel) | ✅ | Unduh + parse cepat, grup dan duplikat terdeteksi |
| XMLTV (12.000+ program) | ✅ | Mapping otomatis, now/next akurat |
| AVPlay HLS | ✅ | Video tampil, PLAYING, waktu berjalan, ganti channel berfungsi |
| Video vs suara | ⚠️ | `<object type="application/avplayer">` wajib ada agar gambar muncul |
| Custom HTTP header (UA/Referer) | ❌ | Batasan AVPlay; stream yang butuh header khusus tidak bisa diputar |
| Jam digital | ✅ | Tampil di kanan atas saat menonton |
| Info stream | ✅ | Tombol Info / tombol BIRU |
| Pengingat EPG | ✅ | Toast 5 menit + dialog mulai (selama aplikasi terbuka) |
| Tema, ukuran teks, bahasa | ✅ | Tersimpan dan dipulihkan setelah aplikasi ditutup |
| Ikon aplikasi | ✅ | Ikon 512×512 dengan tulisan IPTV |
| Install/update WGT | ✅ | `sdb push` ke `/home/owner/share/tmp/sdk_tools/` lalu `vd_appinstall` |

## Catatan teknis
- Fokus: aplikasi berjalan nyata di Tizen TV, bukan prototipe statis.
- Tanpa dependency eksternal (vanilla JS + Tizen Web API).
- Remote: `tizen.tvinputdevice` untuk tombol media, `keydown` untuk navigasi.
- Penyimpanan: localStorage + IndexedDB (`db.js`) dengan fallback localStorage.
- Video plane: `<object type="application/avplayer">` wajib ada agar gambar muncul
  di balik lapisan web.
- `sdb install` hanya untuk `.tpk`; untuk `.wgt` gunakan `vd_appinstall` dari path
  yang sudah di-push ke TV.
- Pengingat acara hanya aktif selama aplikasi terbuka (batasan web app Tizen).
- URL playlist/EPG disimpan di TV, tetapi tidak pernah dirender ke layar.

## Riwayat rilis
- **2.3.2** — optimasi playlist/EPG/render channel, EXIT langsung, AVPlay stop tunggal saat teardown, dan fast-start buffering Live TV. Profiling performa TV fisik masih perlu dilakukan.
- **2.3.1** — perbaikan filter kategori/group (chip group, pencocokan group, channel tersembunyi).
- **2.3.0** — channel terakhir ditonton di daftar zap, preview acara di EPG.
- **2.2.2–2.2.9** — bagian EPG & Data di Pengaturan, perbaikan fokus spasial, preset UI modern flat, konfirmasi tombol EXIT, parser XMLTV lebih cepat.
- **2.2.1** — pengingat EPG, info stream, 6 tema, 4 ukuran teks, ID/EN, ikon IPTV,
  header tidak menutupi konten, screenshot README.
- **2.2.0** — fondasi fitur personalisasi + info stream.
- **2.1.0** — tema Noir Aurora, jadwal di daftar channel, performa lebih ringan.
- **2.0.x** — Xtream, parental control, backup/restore, nama app + credit `by ar_sep`.
