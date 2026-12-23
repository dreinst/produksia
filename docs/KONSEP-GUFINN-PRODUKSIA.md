# Gufinn dan Produksia: satu sistem, dua kanal

Arahan Andrew, 23 Desember 2026: Gufinn adalah versi WhatsApp dari Produksia web. Keduanya merupakan satu sistem secara konsep. Gufinn juga dapat dipakai untuk keuangan pribadi. Sebagian pengguna akan menghubungkan akun Gufinn dan Produksia.

## Prinsip produk

1. Produksia web dan Gufinn WhatsApp adalah dua cara mengakses fungsi bisnis yang sama: pencatatan, dokumen, persetujuan, laporan, target dan forecast. Gufinn harus dapat berkembang menjadi kanal operasional, bukan hanya penampil ringkasan.
2. Transaksi bisnis mempunyai satu identitas dan satu sumber pembukuan. Entri dari WhatsApp menjadi dokumen yang sama yang terlihat di web; tidak disalin lagi sebagai transaksi baru ketika tampil di kanal lain.
3. Aturan posting, perhitungan nominal, status, pembatalan, persetujuan, target dan forecast bisnis dijalankan oleh layanan inti yang sama. Adapter WhatsApp menerjemahkan percakapan menjadi perintah dan menampilkan hasilnya. Perhitungan laporan bisnis tidak dibuat ulang di bot.
4. Satu sistem secara konsep tidak mengharuskan satu proses aplikasi atau satu database fisik. Pemisahan layanan boleh dipertahankan selama kepemilikan data dan aturan bisnis tetap jelas dan tidak menghasilkan dua pembukuan untuk transaksi yang sama.
5. Gufinn personal dapat dipakai mandiri tanpa akun perusahaan Produksia. Konsep akun, transaksi, kategori, kas, laporan dan proyeksi dibuat konsisten, dengan pengalaman pencatatan yang sesuai kebutuhan pribadi.

## Identitas dan akses

- Pengguna Gufinn dapat belum terhubung, hanya memakai ruang pribadi, atau mempunyai hubungan terverifikasi ke pengguna Produksia yang diizinkan.
- Menghubungkan akun memerlukan verifikasi penguasaan identitas dan otorisasi akun Produksia. Mengirim nama atau nomor telepon saja tidak memberikan akses perusahaan.
- Pengguna terhubung hanya dapat memilih perusahaan, membaca data dan menjalankan tindakan yang diizinkan akun Produksia tersebut. Hak diperiksa kembali di layanan inti pada setiap permintaan.
- Penghubungan akun tidak otomatis menghubungkan semua pengguna Gufinn dengan perusahaan. Akses dapat dicabut tanpa menghapus catatan pribadi pengguna.
- Perubahan peran, penonaktifan akun dan pencabutan akses perusahaan berlaku juga pada kanal WhatsApp. Kredensial layanan bot tidak menggantikan identitas dan hak pengguna peminta.
- Pembuat, pengaju dan penyetuju tetap orang yang sama identitasnya di kedua kanal. Mengganti kanal tidak membolehkan seseorang menyetujui dokumennya sendiri.

## Ruang pribadi dan bisnis

Ruang yang sedang aktif harus jelas dalam percakapan, terutama sebelum menyimpan. Bila tujuan transaksi belum jelas, minta pengguna memilih ruang atau perusahaan terlebih dahulu.

| Kejadian | Perilaku yang diharapkan |
| --- | --- |
| Pengguna personal mencatat belanja makan | Masuk catatan pribadi; tidak masuk laporan perusahaan. |
| Pengguna terhubung mencatat biaya event lewat WhatsApp | Buat draf bisnis pada perusahaan dan proyek yang dipilih, dengan pemeriksaan hak dan persetujuan yang sama seperti web. |
| Dokumen disetujui dari web | Status dokumen yang sama terbaca melalui WhatsApp. |
| Pengguna bertanya laba perusahaan | Gunakan laporan inti dengan perusahaan, periode dan basis yang sama seperti web. |
| Pengguna bertanya target atau forecast bisnis | Gunakan target dan perhitungan bisnis Produksia yang sama, sesuai hak Pemilik/Superadmin. |
| Pesan WhatsApp diterima ulang | Tidak membuat dokumen atau jurnal ganda. |
| Pengguna meminta biaya pribadi diganti perusahaan | Buat pengajuan bisnis yang ditautkan dan diperiksa; catatan pribadi tidak otomatis dianggap beban perusahaan. |

Catatan pribadi tetap milik penggunanya. Menghubungkan akun tidak memberikan perusahaan akses otomatis ke laporan pribadi, dan tidak menggabungkan keduanya dalam satu total laporan.

## Tahapan menuju produk tersebut

1. Hubungkan identitas pengguna yang dipilih, kelola pencabutan akses dan pemilihan ruang/perusahaan.
2. Buka pembacaan saldo, dokumen dan laporan dari layanan inti. Uji kesamaan hasil web dan WhatsApp untuk lingkup yang sama.
3. Tambahkan pencatatan melalui percakapan: draf, ringkasan konfirmasi, pengajuan dan persetujuan sesuai hak. Simpan jejak pengguna, kanal dan ID pesan untuk mencegah duplikasi.
4. Perluas cakupan modul berdasarkan kebutuhan pengguna, termasuk target dan forecast bisnis, dengan aturan inti tetap sama.

Tahap baca saja adalah langkah implementasi awal. Sasaran produknya tetap satu sistem yang dapat dioperasikan melalui web dan WhatsApp.

## Status saat arahan dicatat

Dokumen ini menetapkan arah produk dan arsitektur. Penghubungan akun dan API Gufinn bisnis belum diimplementasikan. Leo dan Target & Forecast sudah diimplementasikan lokal di Produksia; ketika kanal WhatsApp dibangun, fungsi bisnis yang relevan harus menggunakan sumber dan aturan yang sama.
