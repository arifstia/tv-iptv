# TV IPTV — rilis 2.3.2

**Versi aplikasi:** 2.3.2  
**Paket:** unsigned WGT  
**Target deklaratif:** Tizen 5.0+

## Perubahan

- Playlist dimuat dengan maksimal dua worker bersamaan.
- EPG dirender bertahap, 24 baris per batch.
- Pencocokan EPG fuzzy memakai indeks trigram.
- Batch awal daftar channel diturunkan menjadi 36 item; daftar favorit memakai batch renderer.
- Tombol EXIT pada remote langsung menutup aplikasi dan menutup sesi player terlebih dahulu.
- Pemanggilan AVPlay stop ganda dihapus saat teardown.
- Live TV memakai fast-start buffer; Movies dan Series tetap mengikuti pilihan buffer pengguna.
- `Object.fromEntries` diganti untuk kompatibilitas WebView lama.

## Batas pengujian

Pemeriksaan source dan integritas arsip dapat dilakukan secara statis. Waktu startup, perpindahan channel, konsumsi RAM, dan stabilitas jangka panjang belum diukur secara komparatif pada seluruh generasi TV. Nilai `required_version=5.0` tidak menjamin kompatibilitas setiap model atau firmware.
