# Leo dan Target & Forecast

Berdasarkan rancangan Figma Leo dan Target & Forecast yang disetujui pada 23 Desember 2026.

## Perilaku

- Leo ada di kerangka aplikasi dan tampil di semua halaman. Isinya panduan tetap di `src/lib/leo.ts`, tanpa model AI. Leo tidak membaca transaksi dan tidak menyimpan dokumen.
- Topik disaring menurut hak di server (`topikUntuk`, dipanggil layout), lalu dikirim sebagai props. `Leo.tsx` hanya memakai `src/lib/leoCari.ts` (tipe, pencarian, pencocokan alamat), jadi isi topik tidak ada di berkas JavaScript. Peran tanpa hak tidak menerima topik yang menyebut margin, NET, atau grade.
- Panduan bertahap: peminjaman, penawaran, pesanan dari penawaran, uang muka, faktur, pelunasan, mencari vendor, menambah vendor, mengubah vendor, menyusun Acuan RAB, menerapkan rancangan ke anggaran (hanya untuk hak `anggaran-proyek.buat`), menghapus vendor (hanya `pemasok.hapus`), mengajukan rancangan, dan yang terlihat sebelum dan sesudah disetujui. Superadmin dan Pemilik mendapat panduan menyetujui rancangan sebagai pengganti dua topik terakhir.
- Langkah di halaman dokumen memakai `pola`, misalnya `/proyek/acuan-event/:id`. "Arahkan saya" mengantar ke daftarnya, dan langkahnya menyusul sendiri begitu dokumennya dibuka atau formulirnya tersimpan. Bila bagian yang dituju tidak tampil, panel memberi tahu.
- Tombol Tanya Leo melayang di pojok kanan bawah dan naik ke atas `.bilah-simpan` selama bilah itu ada di dasar layar; halaman diberi ruang 5rem di bawah supaya isi terakhir bisa digulir keluar. `Leo.tsx` juga mengukur tinggi panel dan `.bilah-simpan`, lalu `globals.css` menaikkan panel dan memberi ruang gulir.
- Pencarian yang lemah (`panduanTepat`: separuh kata tidak dikenal, atau tindakan seperti hapus dan ganti tidak ada di topiknya) dijawab belum ada panduannya dengan topik terdekat.
- Selama mengarahkan, panel diciutkan supaya tidak menutup halaman. Leo menyingkir saat ada dialog, lalu tampil lagi. Riwayat dan langkah bertahan saat pindah halaman dan muat ulang. Tab lain hanya berbagi riwayat percakapan. Riwayat pengguna atau sesi lain di browser yang sama dibuang saat Leo dipasang. Keluar menghapus riwayat di semua tab.
- Pencarian (`leoCari.ts`) menyatukan persamaan kata (invoice, quotation, preview, print, edit, delete, dan sejenisnya), melepas imbuhan, dan memaafkan satu huruf yang salah ketik (dua untuk kata di atas delapan huruf). Kata yang jarang dipakai topik lain lebih menentukan. Leo menjawab langsung bila sekitar 70% bobot katanya cocok dan tidak ada topik lain yang sama kuat, atau bila lebih dari separuh cocok dan topik lain tertinggal jauh. Tindakan seperti hapus, ubah, atau cetak harus disebut topiknya. Selain itu Leo mengaku belum punya panduannya dan menawarkan topik terdekat, atau Mencari menu bila tidak ada yang dekat.
- Arah uang dikenali di `leoUang.ts` dari pihak (pelanggan, pemasok, kru), kata depan (ke, dari), dan kata seperti terima, bayar, atau refund. Topik yang mencatat uang didaftarkan di `ARAH` (`leo.ts`). Topik yang arahnya berlawanan tidak dijawab dan tidak ditawarkan. Pertanyaan yang arahnya tidak jelas, misalnya "catat dp", ditawari topik uang masuk dan uang keluar. Kalimat ujinya di `skrip/leo-arah-uang.ts`; `uji-leo-target.ts` gagal bila ada satu yang salah arah.
- `leoPilihan.ts` menentukan kapan Leo boleh menjawab langsung untuk uang yang berpindah dan dokumen yang mau dibetulkan: jenis dokumennya dan pihaknya (pelanggan atau vendor, penjualan atau pembelian) harus sama-sama disebut. Selain itu, termasuk pihak yang tidak dikenal seperti sponsor atau panitia, Leo menampilkan pilihan. Tebakan arah hanya mengurutkan pilihannya. Judul pilihan yang lengkap ada di `JUDUL` (`leo.ts`), dan panduan pembetulan tiap dokumen didaftarkan di `BETUL` dan `PEMBETULAN`.
- Panduan yang menghapus dokumen wajib dicoba sampai jurnalnya benar sebelum ditulis. Harga di faktur penjualan dan faktur pembelian hanya mengikuti pesanannya, jadi membetulkan harga berarti menghapus sampai pesanannya lalu membuat ulang.
- `skrip/leo-pihak-acak.ts` menyusun lebih dari 4.000 kalimat dengan pihak yang tidak dikenal dan dijalankan oleh `skrip/uji-leo-target.ts`: tidak boleh ada yang dijawab langsung, dan pilihan pertamanya tidak boleh berlawanan arah.
- Produksia belum punya uang muka vendor yang memotong faktur pembelian, dan belum punya pengembalian uang pelanggan. Leo mengatakannya dan menyarankan bertanya ke Owner. Kalau alurnya sudah ditetapkan, ubah topik `dp-vendor` dan `refund-dp`.
- Menu yang belum punya panduan otomatis menjadi topik "Membuka ..." dari `menuBagian(pengguna)`, jadi ikut tersaring menurut hak. Topik cetak dan PDF tertutup bagi peran tanpa harga.
- Mutu pencarian diukur dengan `npx tsx skrip/ukur-leo.ts [setel|akhir|kedua] [rinci]` atas pertanyaan di `skrip/leo-pertanyaan.ts`. Bagian akhir dan kedua tidak dipakai menyetel kata kunci. Kalau ada pertanyaan nyata yang salah jawab, tambahkan ke sana lebih dulu, baru perbaiki.
- Menambah topik: tulis di `TOPIK_LEO`, pakai id atau atribut `data-leo` sebagai penanda, lalu jalankan `skrip/uji-leo-target.ts`. Skrip itu gagal bila alamat atau penandanya tidak ada di kode.
- Untuk chatbot AI nanti: `topikUntuk(pengguna)` bisa menjadi bahan jawabannya karena sudah tersaring menurut hak.
- Target & Forecast mempunyai menu sendiri di bagian Keuangan. Hak `target-keuangan.kelola` hanya untuk Pemilik dan Superadmin, termasuk penolakan bila peran lain diberi penyesuaian hak tersebut.
- Target disimpan per lingkup perusahaan atau gabungan, dasar laba proyek/laba bersih, tahun, jenis periode dan nomor periode. Nilai target gabungan tidak otomatis menjumlahkan target perusahaan. Revisi mencegah penimpaan formulir lama dan perubahan dicatat ke log.
- Realisasi laba bersih memakai fungsi laporan yang sudah ada. Realisasi laba proyek menjumlahkan pendapatan dikurangi semua beban bertanda proyek, memakai tanggal jurnal dan zona waktu Jakarta, tanpa jurnal penutup. Tidak menghitung kontrak dan penerimaan sebagai pendapatan tambahan.
- Halaman menyediakan tren dengan grafik dan tabel, rincian laba bersih per perusahaan, forecast enam bulan beserta rentang dan metode, potensi pipeline terpisah, ringkasan margin per grade, proyek di bawah target, proyeksi kas delapan minggu dan simulasi kenaikan biaya/pembatalan pendapatan.
- Pengingat di lonceng mengikuti mekanisme pemeriksaan malas saat notifikasi dimuat. Satu notifikasi per penerima per hari untuk semua target yang bermasalah, melalui kunci unik `target:<tanggal>`. Tidak ada pengiriman pesan keluar.

## Batas perhitungan

- Forecast historis mulai bulan berjalan, memakai tiga bulan selesai terakhir lintas tahun, dan butuh minimal tiga bulan bertransaksi. Bulan kosong sesudah transaksi pertama tetap nol. Faktor musiman hanya dipakai bila dua belas bulan terakhir lengkap dan dibatasi 0,5 sampai 1,5. Rentang memakai dua kali simpangan absolut rata-rata; ini bukan interval keyakinan statistik.
- Biaya yang belum dibukukan dapat membuat estimasi laba terlalu tinggi. Keterangan ini tetap muncul ketika forecast ditampilkan.
- Pipeline proyek dihitung terpisah dari forecast historis untuk menghindari penghitungan ganda. Bobot penawaran 30% dan kontrak/pesanan 100% adalah asumsi yang ditampilkan, bukan peluang hasil pemodelan. Margin pipeline memakai biaya yang lebih besar antara anggaran dan yang sudah tercatat per kategori, dan mengandalkan anggaran yang sudah diisi. Margin itu belum dikurangi beban operasional perusahaan.
- Ringkasan grade dan pipeline memakai posisi kumulatif saat ini, berbeda dari realisasi jurnal periode terpilih. Maksimal 500 proyek dimuat, maksimal 30 proyek berjalan ditampilkan; batas dinyatakan di halaman.
- Forecast kas memakai saldo kas aktual dan sisa faktur yang disetujui menurut jatuh tempo. Piutang lewat tempo tidak diasumsikan pasti dibayar. Gaji mendatang, pajak, rencana belanja dan tagihan tanpa jatuh tempo belum dimasukkan; keterangan ini muncul di UI. Tidak ada tanggal gaji asumsi yang dibuat diam-diam.
- Peringatan realisasi memakai target yang diprorata menurut hari berjalan setelah pertengahan periode, dengan ambang 80%. Tren memakai tiga bulan selesai terakhir untuk mendeteksi dua kali penurunan. Batas aman kas bawaan Rp150 juta, dapat diubah per target.

## Verifikasi

- `skrip/uji-leo-target.ts`: hitungan target, topik sepuluh peran, alamat, penanda, dan pencarian Leo.
- `skrip/uji-target-integrasi.ts`: zona waktu, desimal, isolasi perusahaan, penolakan aksi server, notifikasi. Jalankan di basis data uji.
- `skrip/periksa-target-laporan.ts`: hanya membaca. Mencocokkan laba bersih, laba proyek, dan kas dengan Laba Rugi akrual, Laba Rugi per proyek, dan Arus Kas.

## Status Gufinn

Belum ada sambungan laporan keuangan Gufinn. `PETA_INTEGRASI_GUFINN_PRODUKSIA.md` pada proyek riset finance tracker masih menyebut endpoint keuangan sebagai usulan. Produksia saat ini mempunyai endpoint integrasi dproabsent, belum endpoint ringkasan/tagihan Gufinn. Implementasi ini tidak menggabungkan catatan pribadi Gufinn ke pembukuan perusahaan.

## Rilis

Ada satu migrasi, `20261223140000_target_keuangan`, yang hanya menambah tabel target. Jurnal, saldo, dan tabel dokumen lama tidak berubah. Cadangkan basis data, jalankan migrasi, lalu rilis kode.
