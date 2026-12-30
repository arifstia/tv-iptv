# TV IPTV 2.3.3

Rilis fokus performa (Lite + Fast-Zapping), UX layar TV, dan penambahan **Login via QR Ponsel** untuk Samsung Smart TV Tizen 5.0–10+.

## Ringkasan Perubahan

- **Performa UI & DOM**: efek CSS berat dimatikan global (`box-shadow`, `filter`, `transition`, animasi *infinite*), *sliding-window* grid maks. **72 kartu DOM**, `MutationObserver` global dilepas, EPG default `24 jam / 40.000 programme`, `focus.js` *fast-path* indeks mulai 8 kartu, dan 32 file JS digabung ke `js/bundle.js`.
- **Fast-Zapping Playback**: buffer Live TV **`2/2 detik`**, default `startQuality: 'lowest'`, `scheduleTrackPrefs` & `App.renderPlayerContext` ditunda `800 ms`, serta `setVolume`/`setMuted` hanya dipanggil sekali per sesi.
- **QR Ponsel**: kirim akun Xtream, URL M3U, EPG XMLTV, dan setelan langsung dari HP lewat menu **Playlist → QR Ponsel**.
- **Panel Pemutar Terpadu & Grup**: `#player-info` + `#player-controls` digabung menjadi 1 kotak ringkas, dilengkapi badge grup (`#pi-group`) dan tombol **`Grup`** (menggantikan `Bisu`) yang mengganti daftar kategori **tanpa auto-play**.
- **Polishing Tampilan**: ikon `TV` bersih tanpa segitiga tumpang tindih, menu **Tema warna** teks saja, teks bawah **Kelola channel** kembali jelas, ikon sidebar diperbesar (`44×44px`), serta jam pojok kanan atas diperkecil & bisa dimatikan di **Pengaturan → Tampilan**.

## Rebuild Bundle

```bash
python3 tools/build-bundle.py
```

## Isi Paket `.wgt`

5 file inti: `config.xml`, `icon.png`, `index.html`, `css/app.css`, `js/bundle.js`.
