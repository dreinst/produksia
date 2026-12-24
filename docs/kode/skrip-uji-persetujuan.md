# Catatan kode: skrip uji persetujuan

Skrip uji regresi untuk area persetujuan. Isinya skenario yang dijaga, angka harapan, dan alasan tiap pemeriksaan.

Berkas yang dibahas:

- `skrip/uji-kunci-persetujuan.ts`
- `skrip/uji-pengajuan-perubahan.ts`
- `skrip/uji-persetujuan-acuan.ts`
- `skrip/uji-persetujuan.ts`

## skrip/uji-kunci-persetujuan.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `AWALAN`: Kunci persetujuan dan stok (tinjauan perbaikan P21, dikerjakan di perbaikan P22).

  1. Butir 4 dan 6: untuk setiap jenis di BERKAS, transaksi A memegang BERKAS[jenis].kunci atas baris tabel yang ditulis di sini secara terpisah dari kode (salah salin nama tabel di kode tertangkap). Koneksi lain yang meminta FOR NO KEY UPDATE NOWAIT pada baris itu gagal 55P03, sedangkan FOR KEY SHARE NOWAIT (yang diambil sisipan baris anak lewat kunci asing) tetap berhasil. Sesudah A selesai, NOWAIT berhasil.
  2. Butir 2: posting Penyesuaian Stok mengunci baris StokBarang sebelum membandingkan jumlahSebelum. Mutasi stok lain yang belum commit membuat setujui menunggu lalu menolak dengan pesan "sudah berubah", bukan menimpa stok. Dua penyesuaian serentak atas barang yang sama: tepat satu disetujui.
  3. Butir 5: ajukan atau tolak ganda mendapat pesan "sudah berstatus ..."; setujui ganda tetap memakai pesan lama.

  Tinjauan perbaikan P22:

  - Butir 1 dan 4: kunci transisi tepat FOR NO KEY UPDATE (FOR SHARE NOWAIT juga gagal, jadi kunci FOR SHARE yang salah salin tertangkap), dan kunci mode hapus tepat FOR UPDATE (FOR KEY SHARE NOWAIT gagal).
  - Catatan: jurnal KM hasil persetujuan tidak boleh dihapus lewat menu jurnal.
  4. Butir 3 dan 5: dua penyesuaian dua baris dengan urutan barang terbalik tidak deadlock; baris stok yang belum ada dibuat nol lalu menunggu sisipan lain.
  5. Butir 2 dan 5: hapus peminjaman melawan setujui dan melawan konfirmasi kembali, kedua urutan, tanpa deadlock dan stok kembali tepat.

  Antrean kunci diukur hanya untuk sesi yang terhalang (langsung atau berantai) oleh transaksi penahan, jadi kunci proses lain di basis data yang sama tidak ikut terhitung. Data uji berawalan UJIKP dan dihapus di akhir; periksaSinkron, jumlah jurnal, dan HakAksesPeran sama dengan awal.
- `TABEL`: Nama tabel per jenis, ditulis ulang di sini (bukan dibaca dari kode) supaya kunci yang salah tabel tertangkap.
- `TABEL > talanganMitra`: P33 (KONTRAK-TAMBAHAN: jenis persetujuan baru wajib masuk peta ini)
- `sqlstate`: Kode SQLSTATE dari galat Prisma (kueri mentah melaporkannya di pesan).
- `cobaKunci`: Menjalankan kueri kunci dari koneksi pool di luar transaksi penahan: "ok" atau SQLSTATE galatnya.
- `selagiTerkunci`: Menjalankan pegang(tx) di transaksi yang ditahan terbuka, lalu `selagi(pid penahan)` dari koneksi lain, lalu melepas tahanan (transaksi penahan di-commit). Mengembalikan hasil `selagi`.
- `tungguAntre`: Menunggu sampai n sesi terhalang oleh penahan, langsung atau lewat sesi lain yang juga sedang menunggu.
- `berantre`: Penahan memegang kunci, lalu setiap kerja dijalankan berurutan dan ditunggu sampai masuk antrean di belakang penahan, lalu penahan dilepas. Urutan masuk antrean jadi pasti. Hasil: "ok" atau pesan galat per kerja.
- `berantre`: dibungkus objek supaya selagiTerkunci tidak menunggu janji sebelum tahanan dilepas
- `aksi`: Galat revalidatePath di luar HTTP terjadi sesudah transaksi selesai, jadi dianggap sukses.
- `main > proyek`: dokumen mitra (P33) butuh proyek dan mitra; keduanya dibuang bersihkan lewat kode proyek (mitra ikut kaskade)
- `main`: FOR SHARE bentrok dengan NO KEY UPDATE tetapi tidak dengan sesama FOR SHARE: kunci FOR SHARE yang salah salin gagal di sini
- `main`: mode hapus: FOR UPDATE sejak awal, jadi sisipan baris anak (KEY SHARE) menunggu tanpa memegang apa pun
- `main > p1`: mutasi stok lain (seperti SJ yang mengurangi 3) belum commit saat penyesuaian disetujui
- `main > hasilP1 > janji`: janji dibungkus objek supaya selagiTerkunci tidak menunggunya sebelum tahanan dilepas
- `main > p2`: kontrol: tanpa mutasi lain, setujui berhasil; hapus membalik stok dan jurnal
- `main`: dua penyesuaian serentak atas barang yang sama dari potret stok yang sama: tepat satu disetujui
- `main`: tombol hapus di halaman Kas dan Jurnal mengirim jenis "jurnal": dokumen kas yang disetujui ikut dihapus bersama jurnalnya (tinjauan P22b T1), dengan hak kas-masuk.hapus
- `main > km3`: kontrol: dokumen kas kedua dihapus lewat jenis dokumenKas (jalur lama)
- `main`: A \< B menurut urutan id. Penahan memegang baris stok B. X (baris B lalu A) mengunci A lalu menunggu B; Y (baris A lalu B) menunggu A milik X. Dengan kunci menurut urutan baris dokumen, X menunggu B tanpa memegang A, Y memegang A lalu menunggu B, dan sesudah penahan lepas keduanya saling mengunci (40P01).
- `main > tersediaDari`: peminjaman tidak mengurangi StokBarang; yang berkurang angka tersedia (stok dikurangi yang di luar)
- `main > bC`: Barang C belum punya baris stok. Penahan menyisipkan baris C (3) tanpa commit; setujui penyesuaian C 0 ke 5 membuat baris nol lebih dulu, jadi menunggu sisipan itu, lalu melihat 3 dan menolak. Stok C tetap 3.
- `main`: Dua penyesuaian dengan dua barang yang belum punya baris stok, urutan baris terbalik (tinjauan P22b T2). Penahan menyisipkan baris D tanpa commit lalu dibatalkan, sehingga keduanya berebut menyisipkan D. Dengan sisipan baris nol menurut urutan dokumen, yang mendapat D lebih dulu bisa memegang E dan menunggu D, lawan yang memegang D dan menunggu E (40P01). kunciStokUrut menyisipkan dan mengunci urut barangId, jadi tepat satu disetujui.
- `main > janjiV`: V (D lalu E) masuk antrean lebih dulu tanpa memegang apa pun, lalu U (E lalu D) yang dengan sisipan menurut urutan dokumen sudah memegang E. Sesudah penahan batal, V yang lebih dulu menunggu mendapat D lalu menunggu E.
- `main > konfirmasi`: catatan membuat konfirmasi menulis baris dokumen sesudah baris anak dan stok (skenario tinjauan butir 2)

## skrip/uji-pengajuan-perubahan.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `K`: Pengajuan ke Pemilik (keputusan pemilik sesudah panduan Admin): Harga Minimum barang dan tutup/buka kembali tahun buku oleh selain Pemilik/Superadmin menjadi pengajuan yang baru berlaku setelah Pemilik menyetujui.

  1. Admin mengubah Harga Minimum: kolom lain tersimpan, Harga Minimum tetap, pengajuan MENUNGGU + log + notifikasi.
  2. Pengajuan ganda ditolak (berurutan dan serentak); simpan ulang tanpa mengubah Harga Minimum tetap boleh.
  3. Admin dan Kasir tidak bisa menyetujui; Pemilik menyetujui dan nilainya berlaku.
  4. Pemilik mengubah langsung (berjejak di log); pengajuan yang nilai lamanya sudah berubah ditolak saat disetujui.
  5. Barang baru dari Admin dengan Harga Minimum: tersimpan 0, Harga Minimum diajukan.
  6. Tutup dan buka kembali tahun buku dari Admin lewat pengajuan; ditolak tetap, disetujui berlaku.

  Data uji berawalan UJAJU dan dihapus di awal dan akhir.
- `main > ditutup`: tahun uji: tahun lampau yang belum ditutup dan tanpa pengajuan menunggu
- `main > gagal`: revalidatePath di luar permintaan HTTP melempar galat sesudah transaksi selesai; itu dihitung berhasil (lihat jalankan)

## skrip/uji-persetujuan-acuan.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `main`: Alur persetujuan rancangan acuan event:

  1. Ajukan, tarik, kembalikan: hak, kunci isi, catatan wajib, notifikasi dan log tanpa harga.
  2. Setujui: syarat grade dan harga, lima klik serentak, margin yang berganti di tengah jalan, potret permanen.
  3. Terapkan dari potret ke perusahaan yang sama, lalu batalkan sekaligus beserta grade proyeknya.
  4. Revisi: persetujuan gugur, potret lama tetap, persetujuan kedua memakai margin baru.
- `hitungHarga`: Hitungan pembanding dengan bilangan bulat, tidak memakai hargaResmi yang sedang diuji.

## skrip/uji-persetujuan.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `PENGAJU`: Uji alur persetujuan maker-checker untuk 6 jenis dokumen yang sudah tersambung: Faktur Penjualan, Faktur Pembelian, Kas Keluar, Penyesuaian Stok, Aset Tetap, Penggajian.

  Yang diperiksa untuk setiap jenis:

  1. dibuat  → DRAFT dan TIDAK ada jurnal (buku besar belum tersentuh)
  2. diajukan → MENUNGGU, masih tanpa jurnal
  3. pengaju menyetujui sendiri → DITOLAK sistem (pemisahan tugas)
  4. pemeriksa menyetujui → DISETUJUI, jurnalnya muncul dan seimbang

  Plus: penolakan dengan alasan, pengajuan ulang setelah ditolak, dan peran tanpa hak "setujui".
- `PENGAJU_SDM`: SDM (Karyawan, Departemen, Penggajian) sekarang dikunci hanya Superadmin/Pemilik (Admin pun tidak punya lagi), jadi Penggajian butuh pengaju berperan SUPERADMIN, beda dari PENGAJU (berperan ADMIN).
- `denganFoto`: FormData isian + lampiran foto (dipakai Laporan Kerusakan Barang, satu-satunya dokumen di sini yang wajib foto).
- `bersihkanSisaUji`: Membuang sisa data uji dari jalannya skrip ini sebelumnya (mis. karena gagal di tengah), supaya skrip selalu bisa dijalankan ulang tanpa bentrok kode unik.
- `main`: Dua akun Gudang: menguji Gudang TIDAK boleh menyetujui peminjaman yang diajukan sesama Gudang (pastikanBolehSetujui di src/lib/persetujuan.ts) - beda dari pemisahan tugas biasa (beda ORANG saja).
- `main > sinkronDraf`: Laporan yang membaca tabel dokumen (bukan Jurnal) harus MENGECUALIKAN faktur yang belum disetujui, kalau tidak piutang dokumen akan berbeda dari saldo buku besar selama dokumen menunggu.
- `main`: ---------------------------------------------------------------- Faktur Pembelian + penolakan
- `main`: T2 no. 10: pembuat draf tidak boleh menyetujui walau yang mengajukan pengguna lain
- `main`: ---------------------------------------------------------------- Peminjaman Barang: Gudang tidak boleh menyetujui sesama Gudang
- `main > bulanUji`: Bulan berikutnya, bukan bulan berjalan: seed.ts juga memproses gaji "bulan berjalan" (periode saat ini), jadi memakai periode yang sama di sini akan selalu bentrok ("Penggajian periode ... sudah diproses") setiap kali uji dijalankan setelah seed.
- `main`: ---------------------------------------------------------------- Semua jurnal uji seimbang
