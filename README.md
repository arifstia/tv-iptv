# TV IPTV samsung tizen

by: ar_sep

Aplikasi IPTV untuk Samsung Smart TV (Tizen Web App). Bisa dipasang sebagai paket `.wgt`.

Versi saat ini: **2.1.0**

Repo: https://github.com/arifstia/tv-iptv  
Rilis: https://github.com/arifstia/tv-iptv/releases

## Apa yang baru di 2.1.0

- **Tampilan baru "Noir Aurora"**: latar hitam pekat, aksen gradasi coral–amber, kartu kaca,
  tipografi besar, dan ikon garis SVG (bukan emoji).
- **Baris "Sedang tayang"** di Home: program yang berjalan sekarang beserta progress-nya.
- **Daftar channel di pemutar** sekarang menampilkan jadwal sekarang + berikutnya,
  hint remote (panah pilih, OK ganti, RETURN kembali), dan progress program.
- **Lebih ringan**: blur/mask besar dimatikan, animasi kartu dihapus, EPG dimuat di latar
  belakang, grid channel dirender bertahap, logo channel lazy-load.
- Fokus remote tetap jelas (cincin coral) dan layout aman untuk 1920×1080.

## Fitur

- Putar siaran IPTV (live stream) lewat pemutar video HTML5
- Playlist M3U/M3U8 dari URL (tambah/edit/hapus/aktif-nonaktif/refresh)
- Dukungan Xtream Codes (login API)
- EPG XMLTV (multi-sumber, mapping `tvg-id`, program sekarang/berikutnya)
- Pencarian channel, favorit, riwayat tontonan, last played
- Pengaturan pemutar dan aplikasi (termasuk parental control PIN)
- Backup & restore konfigurasi
- Navigasi remote Samsung (arah, OK, Back/Return, Play/Pause, CH/Vol, Mute)
- Tema gelap, fokus remote jelas, cocok layar Full HD / 4K

## Struktur project

```text
TV-IPTV/
├── config.xml          # Manifest Tizen (wgt)
├── index.html          # Entry point
├── icon.png
├── README.md
├── css/
│   └── app.css
├── js/
│   ├── app.js
│   ├── player.js
│   ├── core/           # store, db, keys, focus, ui, util, hash
│   ├── data/           # m3u, xtream, epg, playlists, library, net, backup, xmltv
│   └── views/          # home, browse, search, epg, settings, manage, dll.
├── tools/              # script signing & bantu
├── dist/               # hasil build .wgt
└── release/            # file .wgt siap pasang
```

## Cara bikin paket (.wgt)

Paket `.wgt` adalah ZIP yang berisi `config.xml` di root.

### Cara cepat (pakai script signing yang ada di repo)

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

> Catatan: signing butuh sertifikat author/distributor yang sesuai dengan TV kamu.

## Pasang ke Samsung Smart TV (Tizen)

1. Nyalakan **Developer Mode** di TV (Samsung Account harus login).  
   Di TV baru: Apps → masuk ke *App Settings* → ketik `12345` (atau alur Developer Mode sesuai model) → nyalakan Developer Mode → isi IP komputer pengembang → restart TV.
2. Pastikan TV dan komputer satu jaringan.
3. Install lewat SDB/Tizen Studio:

```bash
sdb connect <IP_TV>:26101
sdb install dist/TV-IPTV.wgt
```

4. Jalankan aplikasi dari layar utama TV.

## Konfigurasi awal

### Playlist M3U
Buka **Pengaturan > Kelola Playlist > Tambah Playlist**, lalu isi nama dan URL M3U/M3U8 (HTTP/HTTPS).

### Xtream
Masukkan data server/username/password Xtream di menu yang tersedia.

### EPG (XMLTV)
Buka **Pengaturan > Kelola Sumber EPG**, tambah URL XMLTV. Pemetaan `tvg-id` bisa otomatis/manual. Zona waktu default: **Asia/Jakarta**.

## Catatan

- Tidak semua format/codec stream didukung oleh semua model TV Tizen.
- Gunakan sumber IPTV yang sah/berizin.
- PIN parental disimpan sebagai hash (bukan teks asli).
