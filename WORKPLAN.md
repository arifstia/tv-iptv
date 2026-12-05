# WORKPLAN — TV IPTV untuk Samsung Tizen OS 9.0+

## Status lingkungan
- Node v22.22.1 / npm tersedia
- Tizen CLI belum tersedia (WGT dibangun sebagai zip manual, dapat dibuka Tizen Studio/CLI)
- Internet tersedia (untuk dokumentasi Samsung)
- Data uji tersedia di /root/iptv-epg (playlist.m3u, epg.xml 4.9MB)

## Phase (urutan eksekusi)
- [x] PHASE 1 — RESEARCH: environment, API capability, sample data
- [x] PHASE 2 — PROJECT ARCHITECTURE: folder structure, config.xml, index.html
- [x] PHASE 3 — UI DEVELOPMENT: dark theme, sidebar, layout, components CSS
- [x] PHASE 4 — PLAYLIST ENGINE: M3U parser, multi-playlist manager
- [x] PHASE 5 — EPG ENGINE: XMLTV parser, mapping, timezone Asia/Jakarta
- [x] PHASE 6 — VIDEO PLAYER: AVPlay (Tizen) + HTML5 fallback, fullscreen, controls, error handling, `<object type="application/avplayer">` diperlukan agar video muncul (tanpa objek ini hanya suara)
- [x] PHASE 7 — REMOTE CONTROL: key registration, focus management, navigation
- [x] PHASE 8 — ADVANCED FEATURES: favorites, search, parental control, backup/restore, settings
- [x] PHASE 9 — INTEGRASI: router, wiring antar modul
- [x] PHASE 10 — TESTING: tes pada TV fisik Samsung UA50UE100FKXXD (Tizen 10.0 / Chromium 130, 1920×1080 dpr 1, developer IP 192.168.1.14)
- [x] PHASE 11 — BUILD: paket TV-IPTV.wgt ditandatangani (author + distributor cert), disimpan ke /storage/emulated/0/WGT/TV-IPTV.wgt
- [x] PHASE 12 — DOCUMENTATION: README lengkap

## Hasil uji (browser desktop + shim Tizen)
- Parsing M3U: 327 channel, 13 grup, ~20 ms
- Parsing XMLTV: 171 channel, 11.615 program, ~330 ms (4,9 MB)
- Tes logika (Node): 48 PASS / 0 FAIL

## Hasil uji (TV fisik Samsung UA50UE100FKXXD, Tizen 10.0)
Instalasi: signed WGT via `sdb push` + `vd_appinstall`, debug port lewat `sdb debug`. Konsol nol exception.

| Fitur | Hasil fisik | Keterangan |
|-------|-------------|------------|
| Boot & render semua view | ✅ | Home, Live, Movies, Series, Kategori, Favorit, EPG, Cari, Playlist, Pengaturan, Kelola Channel, Pemetaan EPG — semua render tanpa exception |
| Fokus remote (sidebar ↔ konten) | ✅ | LEFT dari tepi konten masuk sidebar, RIGHT kembali, UP/DOWN di sidebar, ENTER aktivasi, fokus satu elemen saja |
| Tambah playlist via remote | ✅ | Kolom teks → panah pindah ke Simpan/Batal, OK menyimpan, undo navigasi ke input |
| M3U 327 channel (publik) | ✅ | Unduh + parse 476 ms, 12 grup, deteksi duplikat |
| XMLTV 12.132 program (publik) | ✅ | Unduh + parse 2,6 s, 171 channel, mapping otomatis 100%, now/next akurat |
| Auto EPG dari x-tvg-url header | ✅ | Sumber EPG dibuat otomatis saat playlist dimuat |
| AVPlay pemutaran HLS | ✅ | Video tampil (butuh `<object type="application/avplayer">`), PLAYING, waktu berjalan, zap kanan/kiri berfungsi, Tutup kembali ke home |
| Video vs suara | ⚠️ | Tanpa `<object type="application/avplayer">` + background `transparent` pada `body.player-active`, hanya suara yang terdengar |
| Custom HTTP header (UA/Referer) | ❌ | AVPlay tidak mendukung custom header — batasan platform, tidak bisa diatasi dari aplikasi |
| Daftar duplikat | ✅ | Ditandai "duplikat" pada kartu, tidak dihapus otomatis |
| Reset/hapus semua data | ✅ | Membersihkan IndexedDB + localStorage, siap untuk data asli user |

## Catatan teknis
- Fokus: aplikasi berjalan nyata di Tizen TV, bukan prototipe statis
- Tanpa dependency eksternal (vanilla JS + Tizen Web API)
- Remote control: tizen.tvinputdevice untuk tombol media, keydown untuk navigasi
- Penyimpanan: localStorage + IndexedDB (db.js) dengan localStorage fallback
- Batasan: AVPlay tidak menerima custom HTTP header; stream yang butuh User-Agent/Referer khusus tidak bisa diputar di TV ini
- Video plane: `<object type="application/avplayer">` wajib ada agar gambar muncul di balik lapisan web
