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
- [x] PHASE 6 — VIDEO PLAYER: HTML5 video, fullscreen, controls, error handling
- [x] PHASE 7 — REMOTE CONTROL: key registration, focus management, navigation
- [x] PHASE 8 — ADVANCED FEATURES: favorites, search, parental control, backup/restore, settings
- [x] PHASE 9 — INTEGRASI: router, wiring antar modul
- [x] PHASE 10 — TESTING: 48/48 tes logika inti lolos (Node + shim DOM); emulator/TV fisik belum tersedia
- [x] PHASE 11 — BUILD: paket TV-IPTV.wgt (config.xml di root)
- [x] PHASE 12 — DOCUMENTATION: README lengkap

## Hasil uji (browser desktop + shim Tizen)
- Parsing M3U: 327 channel, 13 grup, ~20 ms
- Parsing XMLTV: 171 channel, 11.615 program, ~330 ms (4,9 MB)
- Tes logika: 48 PASS / 0 FAIL
- Emulator Tizen & TV fisik: BELUM DAPAT DILAKUKAN (tidak ada Tizen CLI/emulator/TV di lingkungan ini)

## Catatan teknis
- Fokus: aplikasi berjalan nyata di Tizen TV, bukan prototipe statis
- Tanpa dependency eksternal (vanilla JS + Tizen Web API)
- Remote control: tizen.tvinputdevice untuk tombol media, keydown untuk navigasi
- Penyimpanan: localStorage + tizen.filesystem (jika tersedia)
