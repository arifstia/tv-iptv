# Audit TV IPTV 2.3.2

## Perbaikan yang masuk ke build audit

- Live TV yang menerima `onstreamcompleted` tetap di channel yang sama dan masuk ke mekanisme reconnect; tidak menjalankan auto-zap.
- Pengaturan retry `0 kali` benar-benar menonaktifkan retry otomatis.
- M3U dengan percent-encoding header yang rusak tidak lagi membuat parser melempar `URIError`.
- XMLTV dengan numeric entity di luar rentang Unicode tidak lagi membuat parser melempar `RangeError`; entity rusak dipertahankan sebagai teks.
- Semua jalur penutupan modal meneruskan antrean. Callback ganda dari modal lama diabaikan.
- XHR download progress tidak lagi bergantung pada keberadaan `xhr.upload`.

## Regression test

Memerlukan Node.js 18 atau lebih baru; tidak memerlukan npm dependency. Jalankan dari root source:

```bash
node tests/smoke.js
node tests/ui-queue.js
find js -name '*.js' -print0 | xargs -0 -n1 node --check
python3 -m compileall -q tools
```

## Batas audit

Audit ini mencakup static review, validasi sintaks JavaScript, parsing XML manifest, pemeriksaan referensi asset lokal, pemeriksaan ZIP, serta regression test untuk jalur parser dan antrean dialog. Belum dilakukan pengujian pada TV Samsung fisik, seluruh versi firmware/WebView, seluruh format stream/provider, koneksi yang berubah-ubah, atau endurance test berjam-jam. Karena itu tidak ada klaim bahwa aplikasi bebas dari semua bug.

WGT dibuat unsigned dan tetap memakai versi `2.3.2`. Instalasi pada TV tetap membutuhkan signing certificate yang sesuai.
