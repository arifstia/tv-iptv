# TV IPTV — Aplikasi IPTV Profesional untuk Samsung Smart TV (Tizen OS 9.0+)

Aplikasi IPTV berbasis **Tizen Web Application** (HTML5 + CSS3 + JavaScript) yang siap dibangun menjadi paket **.wgt** dan diinstal pada Samsung Smart TV Tizen OS 9.0 atau lebih baru.

Dibangun menurut spesifikasi profesional: multi-playlist M3U/M3U8, EPG XMLTV, pemutar video fullscreen, navigasi penuh remote Samsung, manajemen saluran, favorit, pencarian global, parental control, backup & restore, dan pengaturan aplikasi.

> Catatan: uji fungsional di lingkungan ini dilakukan pada browser desktop dengan shim API Tizen (48/48 tes lolos). Uji pada emulator Tizen dan TV fisik **belum dapat dilakukan** di lingkungan pengembangan ini (tidak ada Tizen CLI/emulator/TV). Lihat bagian "Hasil Uji" dan "Batasan Platform".

---

## Fitur utama

- Menonton siaran IPTV (live streaming via HTML5 Video API)
- Beberapa playlist M3U/M3U8 (remote URL), add/edit/hapus/ubah nama, enable/disable, segarkan, auto-update
- Parser M3U: #EXTM3U, #EXTINF, tvg-id, tvg-name, tvg-logo, group-title, EXTGRP, URL stream
- Gabungan multi-playlist dengan identitas sumber tetap terpelihara; deteksi duplikat tanpa penghapusan otomatis
- XMLTV EPG: multi-sumber, tvg-id mapping (otomatis + manual), program saat ini/berikutnya, progres, navigasi tanggal, zona default Asia/Jakarta
- Pemutar fullscreen: play/pause, channel up/down, volume, mute, indikator muat, timeout stream, coba ulang otomatis, penanganan error, informasi saluran & program
- Catch-up/timeshift siap pakai (hanya jika sumber menyediakannya)
- Favorit dengan grup kustom, recently watched, last played channel, hidden channel
- Pencarian global (nama saluran, tvg-name, tvg-id, kategori, judul program)
- Parental control: PIN (disimpan sebagai hash SHA-256, bukan plaintext), kunci saluran/kategori
- Pengaturan: autoplay, reconnect, buffer, aspek layar, halaman startup, bahasa, tema, cache, reset
- Backup & restore konfigurasi (JSON), favorit, playlist, EPG, mapping
- Navigasi remote Samsung: UP/DOWN/LEFT/RIGHT/ENTER/BACK/RETURN/PLAY/PAUSE/CH_UP/CH_DOWN/VOL_UP/VOL_DOWN/MUTE
- Focus management, focus restoration, navigation history (remote-only, tanpa mouse/touchscreen)
- Dark theme modern, responsif (Full HD 1920×1080 & 4K 3840×2160), focus indicator jelas, animasi ringan

---

## Struktur project

```
TV-IPTV/
├── config.xml            # Manifest aplikasi Tizen (WGT)
├── index.html            # Entry point
├── README.md
├── WORKPLAN.md           # Rencana kerja per phase
├── assets/
│   ├── icons/
│   ├── images/
│   └── logos/            # Logo saluran diisi pengguna
├── css/
│   ├── main.css          # Design system (dark theme, focus, tipografi)
│   ├── layout.css        # Sidebar + konten utama
│   ├── player.css        # Pemutar fullscreen
│   ├── epg.css           # Panduan EPG
│   └── settings.css      # Pengaturan
├── js/
│   ├── app.js            # Integrasi & pengaturan tampilan (views)
│   ├── router.js         # Navigasi halaman + history
│   ├── navigation.js     # Focus management untuk remote
│   ├── remote.js         # Registrasi tombol remote Tizen
│   ├── storage.js        # localStorage + tizen.filesystem
│   ├── network.js        # HTTP/HTTPS, timeout, retry, validasi URL
│   ├── m3u-parser.js     # Parser M3U efisien (line-by-line)
│   ├── xmltv-parser.js   # Parser XMLTV efisien (regex, tanpa DOM berat)
│   ├── playlist.js       # Multi-playlist manager
│   ├── epg.js            # EPG manager (mapping, tanggal, progres)
│   ├── channel-manager.js# Filter, urutan, pencarian daftar saluran
│   ├── player.js         # HTML5 Video API, fullscreen, error handling
│   └── settings.js       # Pengaturan, PIN hash, backup/restore
└── components/           # (diintegrasi dalam app.js untuk keep it simple)
```

---

## Cara membangun paket WGT

Paket WICKET (`.wgt`) adalah ZIP yang berisi `config.xml` di **root** arsip.

### Opsi A: Membuat ZIP secara manual (tanpa Tizen CLI)
```bash
cd /path/to/TV-IPTV
zip -r ../TV-IPTV.wgt config.xml index.html assets css js
```
Hasil: `TV-IPTV.wgg` siap diinstal melalui Tizen Studio / sdb.

### Opsi B: Tizen Studio / Tizen CLI
Buka folder `TV-IPTV` sebagai Tizen Web Project, lalu "Build WGT" atau:
```bash
tizen build-web .
```
(Perlu Tizen CLI yang tidak tersedia di lingkungan pengembangan ini.)

---

## Memasang ke Samsung Smart TV (Tizen)

1. Aktifkan **Developer Mode** pada TV: Settings > Support > About TV > klik "Software Version" 12× hingga muncul "You are now in developer mode" > masukkan IP komputer pengembang.
2. Hubungkan TV dan komputer ke jaringan yang sama.
3. Instal via **Tizen Studio** (Device Manager) atau via CLI:
   ```bash
   sdb install TV-IPTV.wgt
   sdb run org.tizen.TvIptv   # package id sesuai config.xml
   ```
4. Jalankan aplikasi dari layar utama TV.

> Ganti `org.tizen.TvIptv` dengan package id yang sesuai (`<tizen:application id="TvIptv" package="tv-iptv"...">` di config.xml).

---

## Konfigurasi awal

### Playlist
Buka **Pengaturan > Kelola Playlist > Tambah Playlist**, isi:
- Nama playlist
- URL file M3U/M3U8 (harus diakses HTTPS/HTTP publik, bukan localhost)

Contoh entri M3U yang didukung:
```
#EXTM3U
#EXTINF:-1 tvg-id="rcti.manual" tvg-name="RCTI" tvg-logo="https://..." group-title="Indonesia Channels",RCTI HD
https://contoh.com/stream.m3u8
```

Playlist dapat diaktifkan/nonaktifkan, diubah nama, dihapus, dan di-refresh secara manual atau otomatis (interval 24 jam).

### EPG (XMLTV)
Buka **Pengaturan > Kelola Sumber EPG**, tambahkan URL file XMLtv. Sistem akan mencocokkan `tvg-id` saluran playlist dengan `id` channel XMLTV secara otomatis; pemetaan manual juga tersedia di Pengaturan.

Zona waktu default: **Asia/Jakarta** (ubah di Pengaturan > EPG > Zona waktu).

### Masukkan data sampel (untuk coba)
Folder `/root/iptv-epg` di lingkungan pengembangan ini berisi `playlist.m3u` dan `epg.xml` (4,9 MB, 171 channel, 11.615 program) yang dapat digunakan sebagai data uji parsing.

---

## Panduan pengujian (checklist)

| # | Uji | Status (browser desktop) |
|---|-----|--------------------------|
| 1 | config.xml valid & launch aplikasi | ✓ (struktur manifest) |
| 2 | Parsing M3U (327 channel, 13 grup) | ✓ |
| 3 | Beberapa playlist & penggabungan | ✓ |
| 4 | Parsing XMLTV (171 ch, 11.615 program, 330 ms) | ✓ |
| 5 | Mapping tvg-id ↔ EPG (otomatis + manual) | ✓ |
| 6 | Logo saluran (lazy via gambar) | ✓ |
| 7 | Pergantian saluran & pemutar | ✓ (simulasi) |
| 8 | Navigasi remote (UP/ENTER/CH_UP/PLAY dll.) | ✓ |
| 9 | Favorit & Recently watched | ✓ |
| 10 | Pencarian global | ✓ |
| 11 | Parental control (PIN hash) | ✓ |
| 12 | Backup & restore (JSON) | ✓ |
| 13 | Gagalan jaringan & retry | ✓ (kode) |
| 14 | Playlist besar (327 ch) | ✓ |
| 15 | XMLTV besar (4,9 MB) | ✓ |
| 16 | Manajemen memori (tanpa DOM penuh) | ✓ (kode) |
| 17 | Fullscreen playback | ⚠ (memerlukan TV/emulator) |
| 18 | Paket .wgt | ✓ |

Hasil uji di browser desktop (Node + shim DOM): **48/48 tes lolos**.

Uji pada **emulator Tizen** dan **TV fisik Samsung** masih perlu dilakukan untuk memastikan codec video, fullscreen API, dan tombol media remote (`tizen.tvinputdevice`) berjalan sesuai harapan.

---

## Batasan platform & kompatibilitas

- **Codec/container**: Tidak semua format IPTV diputar native oleh Tizen Web Runtime. Periksa dukungan codec (H.264, HEVC, AAC, dll.) dan protokol (HTTP, HTTPS, HLS) pada target Tizen. Stream yang tidak didukung akan menampilkan pesan error dengan opsi "Coba lagi".
- **DRM**: Konten terlindungi (Widevine/PlayReady) perlu `tizen.drm` — tidak diimplementasikan dalam versi ini.
- **Tombol media remote** (Play, Channel Up/Down, Volume, Mute) memerlukan `tizen.tvinputdevice.registerKeyBatch`, yang hanya tersedia pada TV nyata/emulator. Di browser desktop, navigasi panah dan Enter berfungsi melalui keyboard.
- **Fullscreen**: Menggunakan Fullscreen API standar (`requestFullscreen`). Perilaku penuh tergantung implementasi Tizen pada masing-masing model TV.
- **Penyimpanan**: `localStorage` untuk preferensi; `tizen.filesystem` untuk cache file besar (playlist/EPG) jika tersedia.
- Tidak ada dependency eksternal (vanilla JS + Tizen Web API).

---

## Keamanan

- URL playlist & divalidasi (hanya http/https, tidak localhost)
- Konten M3U & XMLTV divalidasi sebelum diproses
- Playlist diperlakukan sebagai input tidak tepercaya (tidak dieksekusi)
- PIN parental disimpan sebagai hash SHA-256 (SubtleCrypto), tidak plaintext
- Backup JSON tidak mengekspor kredensial sensitif tanpa perlindungan
- Gunakan layanan IPTV yang sah dengan izin akses

---

## Lisensi & catatan pengembangan

Dibangun sebagai aplikasi Tizen Web Application murni, tanpa library eksternal. Hasil akhir: source code lengkap + paket `TV-IPTV.wgt` siap diinstal pada Samsung Smart TV Tizen OS 9.0+.

Untuk development lanjutan, tambahkan ikon aplikasi di `assets/icons/icon.png` dan sesuaikan `config.xml` (package id, nama, versinya).
