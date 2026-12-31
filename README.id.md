<div align="center">

<img src="icon.png" alt="Ikon TV IPTV" width="120" height="120">

# TV IPTV

**Bawa IPTV kamu sendiri ke layar besar.**
Pemutar IPTV ramah remote untuk Samsung Tizen TV: playlist, EPG, pengingat, tema, dan pemutar yang langsung jalan.

oleh [ar_sep](https://github.com/arifstia) · GPL-3.0 · © 2026

[![Rilis](https://img.shields.io/github/v/release/arifstia/tv-iptv?style=for-the-badge&color=e11d48)](https://github.com/arifstia/tv-iptv/releases/latest)
[![Lisensi: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg?style=for-the-badge)](LICENSE)
[![Tizen tv-samsung](https://img.shields.io/badge/Tizen-tv--samsung-1428a0?style=for-the-badge)](config.xml)

[English](README.md) · **Bahasa Indonesia** · [Changelog](CHANGELOG.md)

![Layar utama TV IPTV](docs/screenshots/home.jpg)

</div>

## ✨ Fitur utama

- 📺 Memutar live stream IPTV lewat **AVPlay** di TV dan HTML5 di browser.
- 📚 **Playlist M3U/M3U8** dari URL: tambah, edit, hapus, aktif/nonaktif, refresh.
- 🔑 Dukungan **Xtream Codes** (login API).
- 🗓️ **EPG via XMLTV**: multi-sumber, mapping `tvg-id`, program sekarang/berikutnya.
- ⏰ **Pengingat acara**: dapat notifikasi sebelum acara mulai, lalu langsung menonton.
- 🎛️ **Info stream real-time**: resolusi, bitrate, buffer, frame drop.
- 🔎 Pencarian channel, favorit, riwayat tontonan, dan last played.
- 🎨 6 tema warna, ukuran teks, dan bahasa Indonesia/English.
- 🔒 Pengaturan pemutar dan aplikasi, termasuk PIN parental control.
- 💾 Backup dan restore konfigurasi.
- 🕹️ Dukungan penuh remote Samsung: arah, OK, Back/Return, Play/Pause, CH/Vol, Mute, dan tombol warna.
- 🌑 Tema gelap dengan fokus jelas, pas untuk layar Full HD dan 4K.

## 📸 Screenshot

| Home | Guide EPG |
| --- | --- |
| ![Home](docs/screenshots/home.jpg) | ![Guide EPG](docs/screenshots/epg.jpg) |

| Pemutar + info stream | Pengingat acara |
| --- | --- |
| ![Info stream](docs/screenshots/player-info.jpg) | ![Pengingat acara](docs/screenshots/reminder.jpg) |

| Pengaturan | Tema warna |
| --- | --- |
| ![Pengaturan](docs/screenshots/settings.jpg) | ![Tema warna](docs/screenshots/themes.jpg) |

## 🆕 Apa yang baru di 2.3.x

- **2.3.5** - konfigurasi pemutar TV (AVPlay) disamakan dengan perilaku v2.2 yang lebih ringan dan stabil untuk nonton Live TV lama (kualitas awal default **Otomatis** tanpa memaksa `STARTBITRATE`, tanpa memaksa timeout buffering, ukuran area video tetap `1920x1080`, urutan setup lebih rapi), serta pembersihan file arsip lama di repo.
- **2.3.4** - Live TV mengikuti pilihan Profil Buffer di Pengaturan (default **Normal** = buffer bawaan TV; profil **Cepat** lebih aman `4/10 dtk`), reconnect otomatis lebih senyap (maks. 5 kali, counter reset setelah 30 dtk stabil), dan kontras tombol fokus diperjelas.
- **2.3.3** - mode ringan (efek CSS berat dimatikan, grid *sliding-window* 72 kartu, EPG 24 jam, single `js/bundle.js`), Login via QR Ponsel, dock pemutar ringkas dengan tombol **Grup** (tanpa *auto-play*), dan toggle jam layar kanan atas.
- **2.3.2** - optimasi playlist, EPG, dan rendering channel; tombol **EXIT** langsung menutup aplikasi; teardown AVPlay tanpa stop ganda; opsi fast-start buffer untuk Live TV sementara Movies dan Series tetap mengikuti pengaturan buffer.
- **2.3.1** - perbaikan filter kategori/group (chip group, pencocokan group, channel tersembunyi).
- **2.3.0** - channel terakhir ditonton di daftar zap dan preview acara di EPG.
- **2.2.9** - perbaikan fokus sidebar/baris, bagian EPG & Data di Pengaturan, preset UI modern flat, scrollbar disembunyikan, konfirmasi tombol EXIT, dan parser XMLTV lebih cepat.
- **Pengingat acara EPG** - tombol *Ingatkan* di detail program, penanda di blok jadwal, toast 5 menit sebelum acara mulai, lalu dialog **Tonton sekarang / Nanti** saat acara mulai. Pengingat aktif selama aplikasi terbuka.
- **Info stream** - tombol **Info** di bar pemutar atau tombol **BIRU** di remote. Menampilkan resolusi, codec, bitrate, FPS, buffer, dan frame drop.
- **6 tema warna** - Aurora, Ocean, Emerald, Violet, Sunset, dan Graphite. Bisa diganti langsung dari Pengaturan.
- **Ukuran teks** - Kecil, Normal, Besar, dan Sangat besar.
- **Bahasa Indonesia / English** - pilih bahasa tampilan di Pengaturan.
- **Ikon baru** - layar TV dengan play button, glow aurora, dan tulisan **IPTV**.
- **Header tidak lagi menutupi konten** - judul halaman dan tombol EPG/pengaturan ikut alur halaman, tidak sticky seperti sebelumnya.
- **Jam digital** di layar tonton (format 24 jam, tanpa detik).
- **URL tetap privat** - URL playlist dan EPG disembunyikan di daftar, pesan error disamarkan, dan opsi **Ganti URL** membuka kolom kosong.
- **Navigasi lebih ringan** - fokus remote memakai cache daftar dan indeks grid, jadi perpindahan channel tetap cepat walau playlist berisi ribuan channel.

## ⚡ Catatan performa

- Refresh playlist memakai maksimal dua download bersamaan agar TV lama tidak dibebani berlebihan.
- Guide EPG dan daftar channel dirender bertahap untuk mengurangi pekerjaan DOM besar dalam satu waktu.
- Pencocokan EPG fuzzy memakai indeks kandidat agar tidak berulang kali memeriksa seluruh daftar.
- WGT menyatakan minimum Tizen 5.0. Ini bukan jaminan kompatibilitas pada semua model atau firmware Tizen 5.x.
- Peningkatan performa masih perlu diukur pada TV lama secara langsung; belum ada klaim angka FPS atau penghematan memori.

## 🚀 Pemasangan

Aktifkan dulu **Developer Mode** di TV (Samsung Account harus login).
Di TV baru: Apps → *App Settings* → ketik `12345` → nyalakan Developer Mode →
isi IP komputer yang akan memasang aplikasi → restart TV. Pastikan TV dan
komputer satu jaringan.

### Opsi A - Apps2Samsung (disarankan, sekali klik)

[Apps2Samsung](https://github.com/Apps2Samsung/Apps2Samsung) adalah sideloader
sekali klik untuk Samsung Tizen TV, proyektor, dan smart monitor. Aplikasi ini
mencari TV, membuat sertifikat signing, menandatangani, lalu memasang `.wgt` -
tanpa perlu Tizen Studio. Tersedia untuk Windows, Linux, macOS, Android,
iPhone, dan CLI.

1. **Pasang Apps2Samsung** di perangkat yang akan melakukan instalasi:
   - **Windows** - `winget install Apps2Samsung.Apps2Samsung`, atau
     `-win-x64.zip` dari [Releases](https://github.com/Apps2Samsung/Apps2Samsung/releases)
   - **Linux** - `.deb`, `.rpm`, AppImage, atau `.tar.gz` dari Releases (x64 / ARM64)
   - **macOS** - `-macos-arm64.dmg` atau `-macos-x64.dmg` dari Releases
   - **Android** - [Obtainium](https://apps.obtainium.imranr.dev/redirect?r=obtainium://add/https://github.com/Apps2Samsung/Apps2Samsung),
     repo F-Droid `https://apps2samsung.com/fdroid/repo`, atau APK dari Releases
   - **iPhone** - lewat [SideStore](https://docs.sidestore.io), source
     `https://apps2samsung.com/sidestore/apps.json`
   - **Terminal** - `apps2samsung-cli` dari Releases
2. **Ambil widget-nya** - `TV-IPTV.wgt` dari
   [rilis terbaru](https://github.com/arifstia/tv-iptv/releases/latest), atau build
   sendiri dengan script signing di bawah.
3. **Buka Apps2Samsung**, pilih TV, pilih **`.wgt` milik sendiri**, lalu tekan
   **Install**. Instalasi pertama akan meminta login Samsung sekali untuk
   membuat sertifikat signing; sertifikat itu dipakai ulang untuk instalasi
   berikutnya.

Lebih suka terminal? CLI-nya melakukan hal yang sama:

```bash
apps2samsung-cli scan
apps2samsung-cli install TV-IPTV.wgt --tv 192.168.1.50
```

### Opsi B - Manual (SDB / Tizen CLI)

```bash
sdb connect <IP_TV>:26101

# WGT harus dikirim ke folder sementara TV dulu
sdb push dist/TV-IPTV.wgt /home/owner/share/tmp/sdk_tools/TV-IPTV.wgt
sdb shell "0 vd_appinstall TvIptv2026.tvapp /home/owner/share/tmp/sdk_tools/TV-IPTV.wgt"

# Jalankan aplikasi
sdb shell "0 was_execute TvIptv2026.tvapp"
```

> `sdb install` hanya untuk paket `.tpk`. Untuk `.wgt`, gunakan `vd_appinstall`
> seperti contoh di atas.

Terakhir, jalankan aplikasi dari layar utama TV.

## 🎬 Konfigurasi awal

### Playlist M3U

Buka **Pengaturan → Kelola Playlist → Tambah Playlist**, lalu isi nama dan URL
M3U/M3U8 (HTTP/HTTPS). Setelah disimpan, URL disembunyikan di daftar demi
keamanan. Gunakan **Ganti URL** kalau perlu memperbarui alamatnya.

### Xtream

Masukkan server, username, dan password Xtream di menu yang tersedia.

### EPG (XMLTV)

Buka **Pengaturan → Kelola Sumber EPG** dan tambah URL XMLTV. Pemetaan `tvg-id`
bisa otomatis atau manual. Zona waktu default: **Asia/Jakarta**.

### Pengingat acara

Buka **EPG**, pilih program yang belum tayang, lalu tekan **Ingatkan**. Toast
muncul 5 menit sebelum acara mulai, dan saat mulai kamu bisa langsung masuk ke
channel-nya. Pengingat hanya berjalan selama aplikasi terbuka.

## 🧑‍💻 Build sendiri

Paket `.wgt` adalah ZIP dengan `config.xml` di root.

Cara cepat, pakai script signing di repo ini:

```bash
mkdir -p /tmp/clean_src
cp config.xml index.html icon.png /tmp/clean_src/
cp -r css js /tmp/clean_src/

python3 tools/sign-wgt.py \
  --src /tmp/clean_src \
  --out dist/TV-IPTV.wgt \
  --author tools/certs/author.p12 \
  --dist tools/certs/distributor.p12 \
  --password-file tools/certs/password.txt \
  --dist-password "$(cat tools/certs/password.txt)"
```

> Signing butuh sertifikat author/distributor yang sesuai dengan TV kamu.

## 🗂️ Struktur project

```text
TV-IPTV/
├── config.xml          # Manifest Tizen (wgt)
├── index.html          # Entry point
├── icon.png
├── LICENSE             # lisensi GPL-3.0
├── README.md           # dokumentasi Inggris
├── README.id.md        # dokumentasi Indonesia
├── CHANGELOG.md        # riwayat rilis
├── assets/             # sumber ikon SVG
├── css/
│   └── app.css
├── docs/
│   └── screenshots/    # screenshot untuk README (en/ untuk UI Inggris)
├── js/
│   ├── app.js
│   ├── player.js
│   ├── reminder.js     # pengingat acara EPG
│   ├── core/           # store, db, keys, focus, ui, util, hash, theme, i18n
│   ├── data/           # m3u, xtream, epg, playlists, library, net, backup, xmltv
│   └── views/          # home, browse, search, epg, settings, manage, dll.
├── tools/              # script signing & bantu
├── dist/               # hasil build .wgt
└── release/            # file .wgt siap pasang
```

## 📝 Baik untuk diketahui

- Tidak semua format/codec stream didukung oleh semua model TV Tizen.
- Gunakan sumber IPTV yang sah/berizin.
- PIN parental disimpan sebagai hash, bukan teks asli.

## 📄 Lisensi

Dirilis dengan [GNU General Public License v3.0](LICENSE) © 2026 ar_sep.

Boleh dipakai, dipelajari, diubah, dan disebarkan — termasuk untuk keperluan
komersial — **tapi versi modifikasi yang dibagikan wajib tetap open source dengan
lisensi yang sama**. Fork tertutup tidak diperbolehkan. Teks hak cipta dan lisensi
wajib tetap disertakan.

Lisensi ini hanya berlaku untuk kode aplikasi. Stream, playlist, logo, dan data
acara IPTV tetap milik penyedianya masing-masing — pakai sumber yang sah/berizin.

## Pembaruan Terbaru (v2.3.5)

- **Live TV Stabil untuk Nonton Lama (v2.3.5):** Konfigurasi AVPlay disamakan dengan perilaku v2.2 yang terbukti mulus — default kualitas awal **Otomatis** tanpa memaksa `STARTBITRATE`, tanpa memaksa timeout buffering, ukuran area video tetap `1920x1080`, dan pengaturan diterapkan rapi sebelum listener dipasang.
- **Buffer & Auto-Reconnect (v2.3.4–v2.3.5):** Live TV mengikuti pilihan **Profil Buffer** di Pengaturan (default **Normal** = buffer bawaan TV; **Cepat** memakai angka aman `4/10 detik`). Reconnect otomatis berjalan senyap (maks. 5 kali) dan counter baru di-reset setelah 30 detik pemutaran stabil.
- **Mode Ringan & Single Bundle (v2.3.3):** Efek CSS berat dimatikan global, grid memakai *sliding-window* maks. **72 kartu DOM**, `MutationObserver` global dilepas, EPG default **24 jam / 40.000 programme**, navigasi `focus.js` memakai *fast-path* indeks, dan semua 32 modul JS digabung ke `js/bundle.js`:
  ```bash
  python3 tools/build-bundle.py
  ```
- **Login via QR Ponsel:** Buka **Playlist → QR Ponsel** (atau **+ Tambah → Login / Kirim via QR Ponsel**) untuk mengirim akun Xtream, URL M3U, EPG XMLTV, dan setelan langsung dari HP.
- **Kontrol Pemutar Ringkas:** Info saluran dan tombol kontrol digabung dalam 1 dock bawah, dilengkapi badge grup, tombol **Grup** (ganti kategori tanpa *auto-play*), pilihan tema berbasis teks bersih, dan toggle **Jam layar (kanan atas)** di Pengaturan.
