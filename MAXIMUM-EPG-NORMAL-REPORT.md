# TV IPTV 2.3.2 — Maximum mode / EPG Normal

## Perubahan yang diterapkan

1. XMLTV refresh menggunakan `XMLTV.parseAsync()` dengan batch 300 programme dan memberi kesempatan event-loop berjalan di antara batch.
2. Cakupan EPG tetap normal: 6 jam ke belakang dan 72 jam ke depan. Batas parser tetap 120.000 programme.
3. Batch default grid channel diturunkan dari 36 menjadi 24 item; daftar kategori yang sebelumnya 60 juga menjadi 24. Batch browse lain yang eksplisit 36 menjadi 24.
4. EPG Guide tetap memuat 24 baris awal dan batas tampil 120 channel.
5. `Mode ringan` (reduce motion) menjadi default pada instalasi baru. Pengaturan yang sudah tersimpan oleh pengguna tetap dipertahankan.
6. Jam sidebar diperbarui tiap 60 detik, bukan 15 detik.
7. Versi manifest tetap `2.3.2`.

## Regression audit

Lulus:

- `node tests/smoke.js` — termasuk pembandingan hasil parser sync dan async pada 650 programme (multi-batch).
- `node tests/ui-queue.js`.
- `find js -name '*.js' -print0 | xargs -0 -n1 node --check`.
- `python3 -m compileall -q tools`.
- XML manifest valid dan versi `2.3.2`.
- WGT ZIP integrity valid.
- WGT hanya berisi runtime assets; tests/tools/docs tidak masuk paket runtime.
- Referensi script dan stylesheet lokal pada `index.html` tersedia di WGT; `$WEBAPIS/` merupakan path API bawaan Tizen.

## Batas verifikasi

Belum diuji pada TV Samsung fisik. Belum ada pengukuran komparatif RAM, FPS, startup, atau latency remote. Grid masih progressive rendering, bukan true virtual scrolling; node lama tetap berada di DOM ketika pengguna terus menggulir. Karena itu hasil ini tidak menjamin bebas bug atau angka peningkatan performa tertentu.
