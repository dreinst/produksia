# Catatan kode: skrip uji persediaan

Skrip uji regresi untuk area persediaan. Isinya skenario yang dijaga, angka harapan, dan alasan tiap pemeriksaan.

Berkas yang dibahas:

- `skrip/uji-antrean-gudang.ts`
- `skrip/uji-harga-gudang.ts`
- `skrip/uji-kategori-barang.ts`
- `skrip/uji-kelola-barang.ts`
- `skrip/uji-kerusakan.ts`
- `skrip/uji-konsumsi-sj-lanjut.ts`
- `skrip/uji-konsumsi-sj-tahap2.ts`
- `skrip/uji-konsumsi-sj.ts`
- `skrip/uji-peminjaman-sendiri.ts`
- `skrip/uji-peminjaman.ts`
- `skrip/uji-persediaan.ts`
- `skrip/uji-pindah-barang.ts`
- `skrip/uji-serentak-stok.ts`

## skrip/uji-antrean-gudang.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `GUDANG_PENGGUNA`: Antrean kerja Gudang (src/lib/pesananTerbuka.ts): pesanan yang masih punya BARANG dengan sisa untuk diterima atau dikirim. Yang diperiksa: baris JASA tidak ikut dan tidak menahan pesanan di daftar, pesanan hanya jasa dan pesanan DIBATALKAN tidak muncul, saringan perusahaan, urutan tanggal lama dulu, kunci hasil tanpa harga atau total, nama dan satuan tampil baris penjualan, dan Gudang sungguhan bisa menyelesaikan alurnya sendiri. Data uji ada di perusahaan UJAG (daftar tersaring ke UJAG berisi data skrip ini saja, jadi bisa dibandingkan persis); lingkup gabungan memuat data lain di basis data, jadi hanya diperiksa lewat id pesanan uji. Kode data uji PAG.
- `bersihkanSisa`: Membuang sisa putaran terputus: dokumen turunan lewat aksi (stok dan jurnal dibalik), lalu data induk.
- `bersihkanSisa > abaikan`: revalidatePath melempar galat di luar permintaan HTTP padahal datanya sudah terhapus; hanya galat lain yang dicatat
- `main > semuaPerusahaan`: Gabungan dibuktikan lewat hitungan: totalnya sama dengan jumlah total tiap perusahaan (UJAG menyumbang 1). Daftar gabungan dipotong di batas tampil, jadi keanggotaan lewat nomor hanya diperiksa bila daftarnya tidak terpotong.
- `main`: hanya log buatan skrip ini: pengguna Gudang uji dan pengguna skrip bawaan

## skrip/uji-harga-gudang.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server dan halaman di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `pastikan`: Peran Gudang tidak menerima harga sama sekali (BRIEF tahap 1 butir 1, keputusan Andrew 16 Des 2026):

  1. Aksi server: harga yang dikirim Gudang lewat permintaan buatan ditolak (Barang dan Penyesuaian Stok), mengubah Barang tanpa isian harga tidak mengenolkan harga lama, dan nilai penyesuaian Gudang diisi server dari harga pokok.
  2. Halaman: pohon render halaman Gudang (teks dan SEMUA props, termasuk props komponen klien yang menjadi payload RSC) tidak memuat harga penanda. Admin sebagai pembanding wajib memuatnya, supaya pemeriksaannya terbukti jalan.
  3. Respons mentah HTTP (HTML berikut payload RSC di dalamnya, dan permintaan RSC: 1) sebagai Gudang. Butuh server hidup: ALAMAT=http://localhost:3000 npx tsx skrip/uji-harga-gudang.ts. Tanpa ALAMAT bagian ini dilewati.

  Data uji (barang, gudang, stok, penyesuaian, jurnal) dibuang di akhir, juga saat gagal.
- `BELI`: Harga penanda yang khas, dicari dalam bentuk mentah maupun berformat Indonesia dan Inggris
- `LABEL_TERLARANG`: label kolom atau kartu yang selalu disertai angka rupiah (kalimat penjelas seperti "nilai persediaan tidak berubah" boleh)
- `propsJson`: Serialisasi props apa adanya: Decimal lewat toJSON, fungsi (aksi server) dilewati.
- `urai`: Menguraikan pohon render seperti server: komponen server (fungsi tanpa hook) dipanggil, komponen klien (yang memakai hook dan melempar di luar render) berhenti di props-nya. Semua props dan teks dikumpulkan, jadi yang diperiksa adalah superset payload RSC yang sampai ke peramban.
- `urai`: komponen klien: props sudah dicatat, anak-anaknya tetap diperiksa
- `renderHalaman > galatAsli`: memanggil komponen klien di luar render memicu peringatan hook dari React; peringatan itu memang diharapkan
- `siapkanData > polos`: barang tanpa harga pokok, untuk pesan galat Gudang saat stok bertambah
- `siapkanData > akun`: penyesuaian lama bernilai 1 x SATUAN_PS, supaya kolom Nilai di daftar penyesuaian memuat penanda
- `ujiAksi`: permintaan buatan: harga Barang dalam bentuk apa pun ditolak, termasuk nilai yang sama dengan nilai lama
- `ujiAksi`: Gudang hanya menambah barang (tahap 1 butir 2): mengubah tanpa isian harga pun ditolak, harga lama tetap
- `ujiAksi > isian`: Penyesuaian Stok: harga satuan dari Gudang ditolak, nilai diisi server dari harga pokok
- `ujiHalaman`: daftar 25 barang pertama belum tentu memuat barang uji
- `ujiHttp > res`: Permintaan RSC (navigasi sisi klien) dialihkan Next sekali ke ?_rsc=\<sidik header>, jadi pengalihannya diikuti

## skrip/uji-kategori-barang.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `K`: Kategori Barang & Jasa dalam satu daftar (BRIEF tahap 1 butir 4): tambah dengan status, aturan dua tingkat, nama kembar, aktif dan nonaktif, gabung (barang, jasa, dan subkategori pindah lalu kategori asal hilang), dan Gudang boleh menambah tetapi tidak boleh menggabung. Data uji dibuang di akhir, juga saat gagal.

## skrip/uji-kelola-barang.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `akhiran`: Hak kelola Barang & Jasa (BRIEF tahap 1 butir 2):

  1. Gudang hanya MENAMBAH barang fisik: jenis BARANG dipaksa server, jasa dan akun khusus ditolak apa pun nilainya, barang barunya bertanda harga belum ditetapkan. Mengubah dan menghapus barang ditolak. Kategori Barang tetap boleh.
  2. Tanda harga belum ditetapkan hilang saat Superadmin atau Pemilik mengisi harga, tidak saat kolom lain disimpan.
  3. Admin tetap bisa mengubah barang (alurnya tidak berubah).
  4. Jenis Barang/Jasa tidak bisa diganti bila item punya stok atau dipakai dokumen, untuk semua peran.

  Data uji dibuang di akhir, juga saat gagal.
- `ujiGudang`: Kategori Barang tetap urusan Gudang juga
- `ujiKodeOtomatis`: laci tambah barang tidak punya isian Kode: kode kosong diisi server (BRG-nnn untuk barang, JSA-nnn untuk jasa)

## skrip/uji-kerusakan.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `JPEG_PALSU`: Laporan Kerusakan Barang: pola sama dengan Peminjaman Barang (skrip/uji-peminjaman.ts) TAPI tanpa alur "kembali", begitu disetujui (di skrip uji, alur persetujuan MATI bawaan, jadi langsung DISETUJUI), StokBarang berkurang PERMANEN saat itu juga (lihat src/lib/persetujuan.ts, berkas "kerusakan"). Tidak menjurnal. Alur maker-checker sungguhan (DRAFT -> MENUNGGU -> DISETUJUI/DITOLAK) diuji terpisah di skrip/uji-persetujuan.ts, sama seperti dokumen lain.

## skrip/uji-konsumsi-sj-lanjut.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `K`: Perbaikan tinjauan perbaikan konsumsi SJ (TINJAU-PERBAIKAN P27, commit 9ccab13). Lanjutan uji-konsumsi-sj:

  ```text
   sj.   S1: surat jalan yang menunggu kunci sementara faktur atas baris yang sama selesai lebih dulu menghitung porsi
         "sudah difaktur" dari data sesudah kunci, sehingga HPP unit itu diakui tepat sekali.
  ```

  sj2.  S1: dua surat jalan serentak tidak bisa mengirim melebihi pesanan. s2a.  S2a: hapus faktur lama yang berbarengan dengan faktur baru membaca ulang faktur pesanan sesudah kunci. s2b.  S2b: hapus faktur yang berbarengan dengan surat jalan baru membaca ulang surat jalan pesanan sesudah kunci.

  ```text
   r1.   R1: hapus surat jalan yang berbarengan dengan faktur yang mengonsumsinya ditolak dengan pesan jelas.
   r2.   R2: ubah tampilan pesanan dan faktur atas baris yang sama tidak saling kunci (urutan kunci id).
   s3.   S3: cadangan faktur lama berhenti di nilaiTransit baris faktur bila pesanan punya faktur lain.
   r3.   R3: faktur ber-SJ lewat persetujuan, faktur jalur lama mencatat konsumsi, cadangan berbarisPesananId.
   r4.   R4: invarian periksaKonsumsiSj, CHECK jumlahDifaktur 0..jumlah, dan pembalik catatan bersyarat.
   r5.   R5: tanpa lihatBayar, tombol butir termin tidak membuka status bayar.
  ```

  UJI_KONSUMSI_BAGIAN=\<nama> menjalankan satu bagian saja.
- `bersihkan`: baris faktur dihapus lebih dulu: KonsumsiSuratJalan ikut terhapus (kaskade) sebelum baris SJ yang dirujuknya
- `aksi`: Galat redirect atau revalidatePath di luar HTTP terjadi sesudah transaksi selesai, jadi dianggap sukses.
- `tungguAntre`: Menunggu sampai n sesi terhalang penahan, langsung atau lewat sesi lain yang juga menunggu (pola uji-baris-ganda).
- `denganPenahan`: Penahan memegang kunci lewat `pegang`, lalu `isi` menyusun urutan kerja (menjalankan aksi dan menunggu antrean). Kerja yang dikembalikan `isi` ditunggu sesudah penahan melepas kuncinya.
- `sinkron`: periksaSinkron seimbang, piutang dan barang terkirim sinkron; mengembalikan saldo buku besar barang terkirim.
- `ganjalSj`: Nomor SJ berikutnya dipesan dengan SJ pengganjal tanpa baris (nomor internal dihitung di luar transaksi).
- `fakturLama`: Faktur buatan kode lama (konsumsiSjTercatat = false, tanpa catatan): baris faktur dengan nilaiTransit dan jurnal HPP-nya, jumlahDifaktur baris pesanan (`tagih`) dan baris SJ (`pakai`) dinaikkan langsung seperti yang dulu dilakukan buatFaktur.
- `bagianSj`: ---------- sj: S1, surat jalan menunggu, faktur selesai lebih dulu ----------
- `bagianSj > hasil > faktur`: faktur mengantre lebih dulu di kunci baris pesanan, lalu surat jalan. Surat jalan membaca `jumlahDifaktur` sesudah faktur itu tersimpan
- `bagianSj2`: ---------- sj2: S1, dua surat jalan serentak ----------
- `bagianS2a`: ---------- s2a: hapus faktur lama berbarengan dengan faktur baru ----------
- `bagianS2b`: ---------- s2b: hapus faktur berbarengan dengan surat jalan baru ----------
- `bagianR1`: ---------- r1: hapus SJ berbarengan dengan faktur yang mengonsumsinya ----------
- `bagianR2`: ---------- r2: ubah tampilan pesanan berbarengan dengan faktur ----------
- `bagianS3`: ---------- s3: cadangan faktur lama dibatasi nilaiTransit ----------
- `bagianS3 > psjA`: s3a: F2 lama tanpa konsumsi (transit 0) tidak mengembalikan SJ milik F1 lama
- `bagianS3 > psjB`: s3b: F2 lama 2 unit yang hanya mengonsumsi SJ terbaru (60.000) berhenti di sana, SJ lebih lama milik F1 tetap
- `bagianR3`: ---------- r3: persetujuan, jalur lama, cadangan berbarisPesananId ----------
- `bagianR3`: jalur lama ({ barangId, jumlah, harga }) juga mencatat konsumsi
- `bagianR3 > fLama`: cadangan faktur lama berbarisPesananId (isi ulang migrasi lebur): membalik SJ baris pesanannya
- `temuan`: ---------- r4: invarian, CHECK, pembalik bersyarat ----------
- `harusDitolakDb`: Perintah SQL mentah harus ditolak basis data dengan pesan yang memuat `potongan`.
- `bagianR4`:

  - (1) nilaiTransit baris faktur tercatat berbeda dari jumlah catatannya
- `bagianR4`:

  - (2) catatan melebihi jumlahDifaktur baris SJ
- `bagianR4`: pembalik catatan bersyarat: SJ yang jumlahDifaktur-nya lebih kecil dari catatan tidak diturunkan sampai negatif
- `bagianR4`:

  - (3) CHECK 0 \<= jumlahDifaktur \<= jumlah di baris SJ dan baris pesanan
- `bagianR4`: pesan "melebihi sisa" tetap dari aplikasi (diperiksa sebelum CHECK), termasuk faktur kedua atas baris yang sudah penuh
- `bagianR5`: ---------- r5: tombol termin tanpa lihatBayar ----------
- `bagianR5 > router`: FormulirAksi memakai useRouter, jadi panel dirender di dalam konteks router tiruan

## skrip/uji-konsumsi-sj-tahap2.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `K`: Perbaikan tinjauan perbaikan konsumsi SJ tahap 2 (TINJAU-PERBAIKAN-2 P27, commit 7ac77cb): t1.  Migrasi 20261112100000 membagi ulang data lama B-10 (A = 5, B = 0 menjadi A = 2, B = 3) sebelum CHECK dipasang,

  ```text
        grup yang sudah dalam batas tidak disentuh, data yang tidak bisa dibagi ulang menghentikan migrasi tanpa
        mengubah apa pun, dan faktur lama atas data yang dibagi ulang tetap bisa dihapus (pembalik urut terbalik).
  ```

  t2.  Hapus pesanan yang berbarengan dengan faktur baru mengunci baris pesanan lebih dulu, jadi ditolak "sudah punya

  ```text
        faktur", bukan menghapus pesanan dan meninggalkan faktur tanpa pesanan. Uang muka yang kedahuluan masuk sesudah
        bacaan hapus membuat hapus ditolak dengan pesan jelas (tinjauan P31 R3).
  ```

  t3.  Tanggal faktur diambil sesudah kunci baris pesanan. t4.  Tagihan termin untuk butir yang sudah lunas ditolak. t5.  Batas kuantitas cadangan faktur lama dibulatkan ke bawah, jadi nilai yang dibalik tidak melewati nilaiTransit. t6.  periksaKonsumsiSj membawa contoh nomor dokumen dan hitungan catatan pada faktur yang tidak tercatat. Bagian t1 menjalankan berkas migrasi apa adanya lewat pg (protokol kueri sederhana, satu transaksi implisit) sesudah kedua CHECK dilepas sementara; berkas itu sendiri memasangnya kembali. UJI_TAHAP2_BAGIAN=\<nama> menjalankan satu bagian.
- `aksi`: Galat redirect atau revalidatePath di luar HTTP terjadi sesudah transaksi selesai, jadi dianggap sukses.
- `tungguAntre`: Menunggu sampai n sesi terhalang penahan, langsung atau lewat sesi lain yang juga menunggu (pola uji-baris-ganda).
- `denganPenahan`: Penahan memegang kunci lewat `pegang`; kerja yang dikembalikan `isi` ditunggu sesudah penahan melepas kuncinya.
- `fakturLama`: Faktur buatan kode lama (konsumsiSjTercatat = false, tanpa catatan dan tanpa barisPesananId kecuali disebut): baris faktur dengan nilaiTransit dan jurnal HPP-nya, jumlahDifaktur baris pesanan (`tagih`) dan baris SJ (`pakai`) dinaikkan langsung seperti yang dulu dilakukan buatFaktur.
- `jumlahCheck`: ---------- t1: migrasi membagi ulang data B-10 ----------
- `jalankanMigrasi`: Menjalankan berkas migrasi apa adanya; "ok" atau pesan galat PostgreSQL.
- `pulihkanCheck`: Pengaman bila bagian t1 berhenti di tengah: data uji dirapikan ke dalam batas lalu CHECK dipasang ulang.
- `bagianT1 > p1`: P1: A (X, 2) dan B (X, 3), dikirim 5, difaktur 5 unit X oleh faktur lama yang menumpuk progres di A (A = 5, B = 0)
- `bagianT1 > p2`: P2: C (X, 5) dan D (X, 3) dengan progres menumpuk tetapi masih dalam batas (C = 4, D = 0): tidak boleh disentuh
- `bagianT1`: kode lama: CHECK belum ada, faktur menaikkan baris pesanan pertama dan mengonsumsi SJ per barang
- `bagianT1`: data rusak sungguhan: total difaktur per barang di atas total dipesan (C = 9 dari 8) menghentikan migrasi
- `bagianT1`: baris SJ di luar batas juga menghentikan migrasi
- `bagianT1`: faktur lama atas data yang dibagi ulang tetap bisa dihapus: baris pesanan dikurangi urut terbalik (B lalu A)
- `bagianT1 > fKurang`: pembalik urut terbalik hanya ditolak bila total progres barang itu kurang dari jumlah baris faktur
- `bagianT2`: ---------- t2: hapus pesanan berbarengan dengan faktur ----------
- `bagianT2 > psjUm`: tinjauan P31 R3: buatUangMuka tidak mengunci baris pesanan, jadi uang muka yang selesai sesudah hapus membaca anak pesanan membuat DELETE gagal oleh FK; pesannya jelas dan hapus dibatalkan utuh. Penahan memegang butir termin supaya hapus berhenti tepat sesudah bacaan itu.
- `bagianT3`: ---------- t3: tanggal faktur sesudah kunci ----------
- `bagianT4`: ---------- t4: tagihan termin untuk butir lunas ----------
- `bagianT5`: ---------- t5: batas kuantitas cadangan dibulatkan ke bawah ----------
- `bagianT5 > f2`: F2 lama dulu hanya mengakui HPP 2 (data lama), tetapi SJ-2 tercatat penuh difaktur
- `bagianT5`: 2/3 = 0,666...: dibulatkan ke bawah 0,66 (nilai 1,98 \<= 2), bukan 0,67 (nilai 2,01 > 2)
- `bagianT6`: ---------- t6: contoh nomor dan catatan pada faktur tidak tercatat ----------

## skrip/uji-konsumsi-sj.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `K`: Perbaikan tinjauan P27 (KonsumsiSuratJalan): buatFaktur mencatat baris SJ yang dikonsumsi tiap baris faktur, dan hapus faktur membalik persis catatan itu. t1. Skenario peninjau T1: SJ-B (harga pokok 40.000) lebih dulu dari SJ-A (60.000), faktur lama F0 (tanpa catatan)

  ```text
       menagih A dan mengonsumsi SJ-B, F1 baris B mengonsumsi SJ-A yang yatim. Hapus F1 mengembalikan SJ-A, bukan SJ-B;
       dibuat ulang lalu dihapus lagi; F0 dibalik dengan cara lama.
  ```

  s2. Bug lama S2: faktur kedua yang belum dikirim (tanpa konsumsi) dihapus; SJ milik faktur pertama tetap terkonsumsi. s1. Dua faktur jalur ID serentak (baris B dan C) yang sama-sama kekurangan SJ tidak mengonsumsi SJ yatim yang sama. r2. Faktur serentak yang ternyata menutup pesanan berfee nominal ditolak karena fee prorata berubah. Tiap bagian memeriksa periksaSinkron (seimbang, piutang dan barang terkirim sinkron) dan saldo transit tepat. UJI_KONSUMSI_BAGIAN=t1|s2|s1|r2 menjalankan satu bagian saja. UJI_KONSUMSI_KODE_LAMA=1 melewati asersi tentang tabel dan kolom baru (catatan konsumsi, konsumsiSjTercatat), supaya uji perilaku bisa dijalankan pada aksi sebelum perbaikan dan gagal di asersi perilakunya (bukti di PERBAIKAN-P27.md).
- `pastikanCatatan`: Asersi tentang catatan konsumsi; dilewati saat membuktikan kegagalan perilaku kode lama.
- `bersihkan`: baris faktur dihapus lebih dulu: KonsumsiSuratJalan ikut terhapus (kaskade) sebelum baris SJ yang dirujuknya
- `aksi`: Galat redirect atau revalidatePath di luar HTTP terjadi sesudah transaksi selesai, jadi dianggap sukses.
- `tungguAntre`: Menunggu sampai n sesi terhalang penahan, langsung atau lewat sesi lain yang juga menunggu (pola uji-baris-ganda).
- `duaSerentak`: Dua faktur berantre di belakang penahan lalu dilepas bersamaan. Nomor internal FJ dihitung di luar transaksi, jadi sesudah faktur pertama menunggu, satu nomor sesudahnya dipesan dengan faktur pengganjal supaya faktur kedua mendapat nomor lain (yang diuji di sini konsumsi SJ dan prorata, bukan bentrok nomor internal).
- `fakturId`: F0 (data lama) bernomor UKS-FJ0, jadi faktur terbaru dicari menurut tanggal
- `sinkron`: periksaSinkron seimbang, piutang dan barang terkirim sinkron; mengembalikan saldo buku besar barang terkirim.
- `bagianT1`: ---------- t1 ----------
- `bagianT1 > f0`: F0 meniru faktur kode lama: menagih baris A (jumlahDifaktur A = 1) tetapi mengonsumsi SJ-B (FIFO per barang), tanpa barisPesananId (barang ganda) dan tanpa catatan konsumsi; jurnalnya mengakui HPP 40.000
- `bagianT1`: SJ yang tercatat dikonsumsi faktur tidak bisa dihapus walau tanggalnya (mis. selisih jam) sesudah fakturnya
- `bagianT1 > f1b`: hapus lalu buat ulang: faktur baru mengakui HPP 60.000 lagi (bukan 40.000), lalu dihapus lagi
- `bagianT1`: F0 tanpa catatan dibalik dengan cara kode lama (per barang, SJ terbaru dulu): SJ-A sudah 0, jadi SJ-B yang turun
- `bagianS2`: ---------- s2 ----------
- `bagianS1`: ---------- s1 ----------
- `bagianS1`: data lama: baris A penuh ditagih tanpa mengonsumsi SJ-A, jadi SJ-A yatim
- `bagianR2`: ---------- r2 ----------
- `bagianR2`: faktur serentak dibuat sebagai draf persetujuan (tanpa jurnal), supaya yang diuji hanya prorata fee: tanpa itu kode lama gagal lebih dulu di bentrok nomor jurnal karena kedua faktur berjalan bersamaan

## skrip/uji-peminjaman-sendiri.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `KRU_A`: Kru dan Guest hanya mengurus peminjaman yang dicatatnya sendiri: aksi "Ajukan", "Ubah data", dan "Ajukan kembali" menolak dokumen orang lain dengan pesan yang sama seperti dokumen yang tidak ada, dan saringPeminjamanSendiri memberi where Prisma yang sama untuk kartu "Menunggu persetujuan" dan "Sedang di luar". Pengaju (diajukanOlehId) tidak dihitung sebagai pemilik, supaya menekan "Ajukan" pada draf orang lain tidak memindahkan kepemilikannya. Gudang dan peran lain mengurus semuanya. Pengguna uji dibuat sungguhan (ujipsd-\*) karena yang dibandingkan adalah id pengguna di dokumen. Data uji berkode PSD dan dibersihkan lewat hapusDokumen di akhir (stok ikut dibalik).
- `stok`: Tersedia di gudang: StokBarang dikurangi yang sedang dipinjam (peminjaman tidak mengurangi StokBarang).
- `bersihkanSisa`: Membuang sisa dari putaran yang terputus: dokumen lewat aksi (stok dibalik), lalu data induk dan pengguna.
- `main`: pengajunya Gudang, jadi sesama Gudang tidak boleh menyetujui; Pemilik (pengguna skrip bawaan) yang menyetujui
- `main`: hanya log buatan skrip ini: pengguna uji di atas dan pengguna skrip bawaan

## skrip/uji-peminjaman.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `JPEG_PALSU`: Peminjaman barang (loading out / loading in). Di skrip uji, alur persetujuan MATI (bawaan), jadi setiap "Ajukan pinjam" langsung DISETUJUI dan StokBarang.jumlah langsung berkurang saat itu juga (lihat src/lib/persetujuan.ts, berkas "peminjaman", dan src/lib/aksi/peminjaman.ts). Alur maker-checker sungguhan (DRAFT -> MENUNGGU -> DISETUJUI/DITOLAK, termasuk pengajuan kedua ditolak karena stok sudah direbut yang pertama) diuji terpisah di skrip/uji-persetujuan.ts, sama seperti dokumen lain. Barang kembali tetap dua langkah: Kru "ajukan kembali" (stok belum berubah), Gudang "konfirmasi kembali" (StokBarang ditambah balik saat itu). Buku besar tidak pernah tersentuh (tidak ada jurnal).
- `denganFoto`: FormData isian + lampiran foto; file.type sengaja octet-stream supaya terbukti tipe dibaca dari magic bytes.
- `stokMilik`: Jumlah milik di StokBarang; peminjaman tidak mengubahnya (KEBIJAKAN-AKUNTANSI 8c).
- `stok`: Tersedia di gudang = StokBarang dikurangi yang sedang dipinjam keluar.
- `main`: Regresi harga pokok rata-rata: barang masuk selagi 20 dipinjam harus dirata-rata dengan jumlah milik (30), bukan dengan yang ada di rak (10). Dulu StokBarang dikurangi saat peminjaman, sehingga hasilnya 6.500 dan nilai stok tidak lagi sama dengan saldo Persediaan.
- `main`: Dua panggilan terpisah (bukan digabung dalam satu jalankan()): masing-masing aksi memanggil revalidatePath sendiri di akhir, yang melempar galat "di luar request" di skrip uji (ditoleransi jalankan()), kalau digabung dalam satu lambda, galat dari ajukan akan menghentikan lambda sebelum sempat memanggil konfirmasi.
- `main`: Peminjaman tidak mengurangi StokBarang, jadi 10 yang hilang baru keluar dari stok lewat Penyesuaian Stok yang mengurangi barang itu. Penyesuaian yang tidak mengurangi barang yang hilang tidak boleh ditautkan.
- `main`: dok2 (barang) masih punya baris; harus dihapus/dikosongkan dulu sebelum barang boleh dihapus. Bisa kena constraint StokBarang atau BarisPeminjamanBarang duluan tergantung urutan pemeriksaan Postgres; yang penting dua-duanya masih menahan (barang masih punya stok & riwayat peminjaman saat ini).
- `main > dokKabelDedi`: PS saldo awal menginjeksikan 30 barang + 1 kabel ke stok; supaya penghapusannya nanti bisa membalik dengan bersih (stok cukup untuk dibalik), SEMUA peminjaman yang masih memegang sebagian dari stok itu, termasuk yang "hilang" (dok2, SELISIH) dan kabel Dedi yang tidak pernah dikembalikan, harus dihapus lebih dulu lewat hapusDokumen supaya efeknya ikut dibalik.

## skrip/uji-persediaan.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `main`: rata-rata: (6 × 8.000 + 10 × 9.000) / 16 = 8.625
- `main`: selisih 10 × 1.000 = 10.000 disebar ke 16 unit: 8.625 + 625 = 9.250

## skrip/uji-pindah-barang.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `pastikanSinkron`: Pindah barang antar gudang: stok fisik berpindah, nilai persediaan & buku besar tidak berubah (tanpa jurnal), penolakan (gudang sama, JASA, melebihi stok, baris kosong), penghapusan mengembalikan stok, dan ditolak bila stok di gudang tujuan sudah terpakai.

## skrip/uji-serentak-stok.ts

- `jalur`: Lima campuran kiriman serentak: semua jenis transaksi pada satu barang, penerimaan beda harga disusul hapus, dua barang dengan urutan baris terbalik, stok terakhir yang diperebutkan, dan penyesuaian yang disetujui bersama penerimaan. `UJI_PUTARAN` mengatur jumlah putaran, `UJI_JALUR` memilih jalurnya.
- `BATAS_PEMBULATAN`: Harga pokok disimpan dua desimal, sehingga nilai stok bergeser beberapa rupiah walau dikerjakan satu per satu. Batasnya Rp30 per barang.
