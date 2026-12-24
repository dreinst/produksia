# Catatan kode: skrip uji proyek

Skrip uji regresi untuk area proyek. Isinya skenario yang dijaga, angka harapan, dan alasan tiap pemeriksaan.

Berkas yang dibahas:

- `skrip/asap-acuan-event.ts`
- `skrip/asap-tabel-rab.ts`
- `skrip/periksa-contoh-rab.ts`
- `skrip/uji-acuan-event.ts`
- `skrip/uji-anggaran-proyek.ts`
- `skrip/uji-dimensi-proyek-baris.ts`
- `skrip/uji-filter-proyek.ts`
- `skrip/uji-grade-event.ts`
- `skrip/uji-katalog-biaya.ts`
- `skrip/uji-katalog.ts`
- `skrip/uji-proyek.ts`
- `skrip/uji-sinkron.ts`
- `skrip/uji-tabel-rab.ts`

## skrip/asap-acuan-event.ts

- `ALAMAT`: Uji respons mentah per peran untuk acuan event dan barang per pemasok. Butuh server hidup dengan basis data yang sama:

  ```text
    ALAMAT=http://localhost:3000 npx tsx skrip/asap-acuan-event.ts
  ```

  Tiap halaman diambil dua kali: HTML penuh dan muatan RSC (header RSC: 1; Next mengalihkannya ke ?_rsc=... dulu), lalu dicari angka harga karangan. Halaman rancangan, daftar, dan /persetujuan diulang di tiap keadaan: tanpa grade, bergrade, diajukan, disetujui, dan dibuka untuk revisi. Admin hanya boleh menerima harga resmi butir terpilih, tanpa NET, harga persis, dasar harga, kode grade, margin, dan harga versi lama.
- `main > periksaAdmin`: Yang diterima Admin: `ada` harus tampil, `terlarang` tidak boleh ada di HTML maupun RSC.
- `main > periksaAdmin > kataBocor`: kata kunci hanya diperiksa di halaman rancangan; halaman lain memuat menu dan modul yang tidak terkait
- `main > periksaAdmin`: teks jadi hanya ada di HTML; RSC membawa props mentah komponen klien
- `main > persis`: Harga persis sebelum dibulatkan (satuan, jumlah, total) dan total NET.

## skrip/asap-tabel-rab.ts

- `ALAMAT`: Uji respons mentah rancangan berbentuk tabel dan catatan anggaran. Butuh server hidup dengan basis data yang sama:

  ```text
    ALAMAT=http://localhost:3000 npx tsx skrip/asap-tabel-rab.ts
  ```

  Di tiap keadaan (tanpa grade, bergrade, diajukan, dikembalikan, disetujui, diterapkan, dibatalkan, revisi) HTML dan muatan RSC halaman yang bisa dibuka Admin diperiksa: tanpa NET, harga jual lama, harga persis sebelum dibulatkan, catatan pemeriksaan, tanda RAB contoh, kelengkapan NET, grade, dan margin. Pemilik dipakai sebagai pembanding supaya pencarian yang tidak menemukan apa pun terbukti memang bisa menemukan.
- `main > hitung`: Harga resmi yang boleh tampil dan angka turunannya yang tidak boleh.
- `main > baris`: catatan baris anggaran: hak anggaran-proyek.lihat saja tidak cukup untuk membaca harganya

## skrip/periksa-contoh-rab.ts

- `utama`: Mencocokkan RAB contoh yang sudah tersimpan di basis data dengan berkas anggaran sumbernya (di luar repo, harga asli). Hanya membaca. Jumlah dihitung ulang dari barang di basis data, tidak memakai total yang tercatat.

  ```text
    npx tsx skrip/periksa-contoh-rab.ts --data=<folder anggaran-*.json>
  ```

## skrip/uji-acuan-event.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `pastikan`: Acuan RAB event dan barang per pemasok:

  1. Hitungan murni: jumlah dan harga menurut skala, total, kebutuhan tanpa harga, harga resmi, tanggal.
  2. Hak dan menu per peran; butir untuk tim tanpa satu pun angka harga.
  3. Aksi: Admin menyusun tanpa bisa mengubah NET, formulir usang ditolak, skala berubah menghitung ulang jumlah.
  4. Terapkan rancangan yang sudah disetujui (alur persetujuannya di uji-persetujuan-acuan.ts): hanya Superadmin dan Pemilik, isi baris anggaran, klik ganda serentak tidak menggandakan.
  5. Barang per pemasok: gabungan impor dan baris anggaran tanpa ganda, NET per peran, baris bersama tidak dijumlahkan.
- `tanpaHarga`: angka utuh saja: id acak bisa kebetulan memuat potongan yang sama (mis. "...9" + "0007")

## skrip/uji-anggaran-proyek.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `AWALAN`: Uji kategori dan anggaran proyek (P34, D5 §9.1): bagian A fungsi murni (A8 sampai A16; A1 sampai A7 bagi hasil milik P35 bersama src/lib/bagiHasil.ts), bagian B alur basis data untuk kategori bawaan (B0), kategori dan pemetaan (B4), baris anggaran (B5), sinkron dari penawaran dan pesanan (B8, B9), samakan anggaran biaya LPJ (B19), dan konsistensi perusahaan sumber impor. Perbaikan tinjauan P34: sinkron serentak dengan hapus dan ubah dokumen sumber (S1, memakai klien transaksi yang ditahan seperti skrip peninjau), pemetaan bawaan yang dikosongkan tidak dibuat ulang (S2), ganti perusahaan proyek dengan baris anggaran dari dokumen yang pindah proyek (R1), dua sinkron serentak yang menambah baris (R2), samakan tanpa baris anggaran (R3), dan aturan nama pemetaan bawaan (R4). Data uji berawalan KPA (proyek, pelanggan, barang, akun, perusahaan, kategori "KPA ..."). Kategori dan pemetaan yang tidak ada saat uji mulai dihapus lagi, nama kategori yang diganti dipulihkan, dan penyesuaian HakAksesPeran sementara dipulihkan di finally.
- `tungguAntre`: Menunggu sampai n sesi terhalang oleh pid penahan (langsung atau berantai). false bila tidak tercapai.
- `aksi`: Galat revalidatePath atau redirect di luar HTTP terjadi sesudah transaksi selesai, jadi dianggap sukses.
- `tahanDi`: Proksi klien transaksi yang menahan panggilan `barisAnggaranProyek.{metode}` sampai `gerbang` dibuka (pola skrip peninjau P34). Urutan pernyataan kode asli tidak berubah; `sampai` terpenuhi saat panggilan itu dicapai.
- `sinkronDitahan`: Sinkron dokumen sumber di transaksi T1 yang ditahan pada `barisAnggaranProyek.{metode}`, lalu `selagi(pid T1)` dijalankan, lalu tahanan dilepas. Mengembalikan hasil T1 ("ok" + hasil sinkron, atau pesan galat) dan hasil selagi.
- `main`: aksi "Terapkan ke sistem" di Pengaturan, Bagan Akun Standar ikut menerapkan kategori bawaan (D5 §8 no. 23)
- `main`: kode standar dipakai akun dengan jenis, kelompok, atau nama lain: tidak dipetakan (tinjauan P34 R4). Kategori Talent / Artis, Venue, Pemasaran, dan Logistik dihapus lalu dibuat ulang supaya pemetaan bawaannya dicoba lagi (pemetaan bawaan hanya untuk kategori yang baru dibuat, S2). Semua digulung balik.
- `main`: tautan Katalog Biaya menahan hapus kategori (FK Restrict); ikut dilepas di transaksi yang digulung balik ini
- `main`: tinjauan P36 S1: kategori bawaan sudah dibuat lebih dulu (Siapkan kategori bawaan, baris anggaran, atau sinkron pertama), lalu "Terapkan ke sistem" membuat 5-1500 dan 5-1600 yang belum ada. Kedua akun baru itu tetap dipetakan, sedangkan akun lama yang pemetaannya dikosongkan tetap kosong (S2). Akun lama diberi kode lain supaya bagan standar membuat akun baru berkode sama. Semua digulung balik.
- `main > a3100`: pemetaan bawaan yang dikosongkan pengguna tidak dibuat ulang (tinjauan P34 S2)
- `main > venue`: kategori bawaan yang diganti nama tidak dibuat ulang
- `main`: baris dokumen diubah: Sound 5 juta, Lights dihapus, Stage 1,5 juta (id baris Sound berganti, kunci tetap)
- `main`: bagian: kategori dari bagian (yang ada menang, yang baru dibuat); Lights kembali ke dokumen
- `main`: dokumen mendapat satu baris baru lebih dulu, jadi kedua sinkron serentak sama-sama ingin menambah baris (tinjauan P34 R2)
- `main > pnwH`: S1a: sinkron yang menambah satu baris ditahan tepat sebelum sisipan; hapus penawaran berjalan di tengahnya. Tanpa kunci dokumen sumber di depan, hapus (dokumen lalu baris anggaran) dan sinkron (baris anggaran lalu dokumen) saling mengunci dan salah satunya gagal P2034.
- `main > pnwU`: S1b: ubah penawaran saat sinkron sedang berjalan menunggu sinkron selesai (FOR SHARE), jadi sinkron tidak memakai isi yang berubah di tengah jalan. Sesudahnya dokumen basi dan sinkron berikutnya menyamakannya.
- `main`: tinjauan P36 R1: sinkron pertama memegang penawaran (FOR SHARE) lalu meminta Proyek, sementara hapus proyek masuk di antaranya. Hapus mengunci pesanan dan penawaran proyek lebih dulu, jadi menunggu sinkron selesai lalu terhapus (baris anggaran ikut terhapus, penawaran dikosongkan proyeknya). Kode lama mengunci Proyek dulu dan deadlock.
- `main > X`: dokumen berbeda perusahaan dengan proyek ditolak (dipasang sementara lalu dipulihkan)
- `main`: pnw2 diimpor ke proyek dua lalu dipindah ke proyek tiga; baris anggaran proyek dua tetap menunjuk pnw2
- `main`: kategori dan pemetaan yang tidak ada saat mulai dibuang, nama kategori lama dipulihkan

## skrip/uji-dimensi-proyek-baris.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `K`: Uji dimensi proyek per baris jurnal (tahap 3, KEBIJAKAN-AKUNTANSI.md "Dimensi proyek").

  1. Satu Jurnal Umum dibagi ke dua proyek: tiap proyek hanya melihat barisnya di LPJ, laba rugi per proyek, basis kas, keuangan proyek, dan realisasi; jumlah kedua proyek sama dengan total jurnal (tidak ganda).
  2. Kas Keluar berincian: satu baris kas tanpa proyek, baris lawan per proyek, kas LPJ per proyek dari baris lawan.
  3. Proyek milik perusahaan lain ditolak lewat aksi Jurnal Umum, Kas Keluar, catatJurnal, insert mentah (trigger), dan proyek yang sudah dipakai jurnal tidak bisa dipindah perusahaannya.
  4. Alokasi Biaya Proyek: langsung dan lewat persetujuan, batas biaya tanpa proyek, pembatalan dengan pembalik.

  Data uji berawalan DPB dan dibuang di akhir; periksaKonsistensiPerusahaan sama di awal dan akhir.
- `bebanMenurutLaporan`: Beban akun uji per proyek menurut lima pembaca laporan proyek.

## skrip/uji-filter-proyek.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil pustaka dan merender komponen di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `KODE`: Uji komponen UI bersama P15 (D1 §7.1, D4 §7.4, §7.6, D5 §3.1, §3.13, §7.3, D6 §7.10, DESAIN F10, F17, L10):

  - bacaFilterProyek, whereFilterProyek, proyekBawaan, filterProyekSah, opsiFilterProyek untuk nilai kosong, "tanpa", id, dan status proyek; proyekBawaan hanya memilih proyek aktif di lingkup pengguna (KASIR tanpa hak gabungan tidak mendapat proyek perusahaan lain);
  - saldoAntarPerusahaan (sumber CatatanGabungan) nol pada data seed, selisih terbaca bila jurnal hanya satu sisi;
  - render KolomPerusahaan, CatatanGabungan, FilterProyek, LencanaProyek, Kanban, dan Lencana (kunci lama tidak berubah);
  - komponen klien tidak mengimpor basis data atau perusahaan.ts selain import type.

  Data berkode UJIFP (satu perusahaan arsip, satu perusahaan aktif, dan proyeknya) dibuat lewat db dan dihapus di awal dan di akhir.
- `main`: relasi induk opsional: faktur penjualan tanpa pesanan ikut "Tanpa proyek" (tinjauan P15 butir 10B)
- `main > akunBerpemilik`: akun antar perusahaan bermasalah: tanpa kalimat satu sisi dan tanpa amber (tinjauan P15 butir 9) piutang antar perusahaan wajib akun Aset rinci tanpa pemilik; akun pendapatan pasti ditolak
- `main > jumlahAngka`: tinjauan P17 butir 3: angka selisih tidak ditampilkan saat kalimatnya menyatakan belum bisa dihitung
- `main > penerima`: selaluPilih (tinjauan P15 butir 3): pilihan wajib walau lingkup satu perusahaan, bawaan perusahaan lingkup

## skrip/uji-grade-event.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `pastikan`: Pemeriksa lokal melempar galat (bukan process.exit seperti bantuan.ts) supaya blok finally tetap mengembalikan margin grade dan membuang data uji saat gagal.
- `AWALAN`: Grade event (src/lib/gradeEvent.ts, src/lib/aksi/gradeEvent.ts, Pengaturan › Grade Event, panel Harga jual usulan):

  1. Rumus murni: margin dari harga jual, pembulatan rupiah, kasus 0%, 20%, 33,33%, biaya 0, margin tidak sah.
  2. Hak: grade-event.kelola hanya Superadmin dan Pemilik, terkunci di matriks Hak Akses, menu hanya untuk mereka.
  3. Aksi simpan margin: Admin dan Gudang ditolak di server, isian tidak sah ditolak tanpa mengubah data, perubahan tercatat dengan nilai lama dan baru, formulir usang dan simpan serentak tidak saling menimpa.
  4. Penetapan grade proyek: hanya Superadmin dan Pemilik, Proyek.diubahPada tidak bergeser, kosong = hapus grade.
  5. Mengubah margin tidak menyentuh data proyek; panel menghitung ulang saat dibuka.
  6. Panel: kosong bagi Admin, angka cocok dengan hitungan tangan, keterangan bila grade atau anggaran kosong.
  7. Log modul grade-event tidak terlihat bagi Admin; halaman pengaturan mengalihkan Admin ke /tanpa-akses.

  Data uji berawalan UJGE dan dihapus di awal dan akhir; margin grade dikembalikan ke nilai semula.
- `teks`: Semua teks di pohon (tanpa menjalankan komponen anak).
- `angkaPanel`: Teks elemen bertanda data-angka=nama di pohon panel.
- `formMargin`: Formulir margin seperti yang dikirim halaman: margin baru dan nilai lama saat dibuka.
- `main > ditolak`: revalidatePath melempar galat di luar permintaan HTTP sesudah data tersimpan: itu dihitung berhasil (seperti jalankan)
- `main`: kembalikan margin semula (langsung ke basis data, tanpa log) dan buang data uji

## skrip/uji-katalog-biaya.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `K`: Katalog Biaya (src/lib/katalogBiaya.ts) dan pemakaiannya di Baris Anggaran proyek:

  1. Hak: Admin bawaan memegang katalog-biaya.kelola tanpa menyetujui; Kasir tanpa keduanya.
  2. Item banyak kategori: Pemilik menambah item di dua kategori, langsung terverifikasi dan tercatat di riwayat.
  3. Item baru dari Admin menunggu verifikasi, tidak muncul di pilihan, dan tidak bisa dipakai di baris anggaran.
  4. Admin tidak bisa mengubah harga langsung (pengajuan dengan nilai lama dan baru), verifikasi, atau hapus.
  5. Satu pengajuan terbuka per item, berurutan dan serentak.
  6. Admin tidak bisa menyetujui; Pemilik menyetujui dan harga berlaku dengan riwayat berjejak pengajuan.
  7. Persetujuan ditolak bila harga sudah berubah; Tolak wajib alasan.
  8. Item baru disetujui (terverifikasi) dan ditolak (DITOLAK).
  9. Harga paten di baris: rencana = jumlah × harga katalog, isian rencana dari formulir diabaikan, salinan tidak ikut berubah saat harga katalog berubah, CHECK di basis data menolak rencana yang tidak cocok.
  10. Hapus item yang dipakai dan kategori yang dipakai item ditolak; nonaktif menyembunyikan dari pilihan.
  11. Impor idempoten: dijalankan dua kali tidak menggandakan, perluDicek menunggu, kategori baru hanya dengan opsi.
  12. Admin mengajukan nama, satuan, dan status aktif: satu pengajuan per jenis, nilai lama dan baru, formulir usang ditolak, Pemilik menyetujui dan menolak, persetujuan ditolak bila nilai sudah berubah, satuan menunggu harga.
  13. Harga 0: boleh, memicu notifikasi berkunci ke Pemilik/Superadmin (tambah, impor, pengajuan, ubah langsung), judul ikut nama, dan notifikasi hilang saat harga di atas 0, item ditolak, atau item dihapus.
  14. Peta kategori impor: nama usulan dipetakan ke kategori yang ada, yang belum terpetakan dilaporkan dan hanya dibuat dengan buatKategori; peta bawaan hanya menuju kategori bawaan.

  Data uji berawalan UJKB dan dihapus di awal dan akhir.
- `isian`: FormData dengan kategoriId berulang (kotak centang).
- `main`: ditolak CHECK BarisAnggaranProyek_item_check
- `main`: nilai berubah sejak diajukan
- `main`: satuan tidak boleh berganti selama pengajuan harga menunggu, termasuk saat menyetujui
- `main`: menonaktifkan lewat pengajuan yang disetujui
- `main`: ditolak CHECK PengajuanPerubahan_isian_jenis_check

## skrip/uji-katalog.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `K`: Katalog harga (fitur/katalog-harga):

  1. pengisian baris dari katalog (fungsi klien): harga, satuan, durasi, deskripsi; isian ketikan pengguna dipertahankan; tambah satu kategori melewati komponen paket yang paketnya ikut;
  2. hak katalog.kelola: KASIR dan GUDANG ditolak, ADMIN boleh;
  3. kategori dua tingkat dan nama kembar ditolak;
  4. paket: harga = jumlah komponen dan ikut berubah saat harga komponen berubah, dengan riwayat dan log;
  5. harga yang sudah tersimpan di penawaran tidak berubah saat harga katalog diubah;
  6. item dan kategori nonaktif tidak ditawarkan di formulir dokumen;
  7. urutan dari layar basi ditolak;
  8. impor JSON proposal 089: kurasi (nama generik, titipan klien, paket DPRO), total cocok dengan PDF, idempoten, dan peralihan dari impor versi pertama.

  Semua data uji dihapus di akhir.
- `main > buatItem`: revalidatePath melempar di luar permintaan HTTP sesudah transaksi selesai, jadi id dicari dari namanya
- `main`: Bola komponen paket aktif: paketnya dinonaktifkan dulu (tinjauan akhir no. 4)
- `main`: satu aksi per jalankan: revalidatePath di luar permintaan HTTP melempar galat yang ditelan jalankan
- `main > keluaran`: skrip tanpa --terapkan = uji kering: menghitung lewat transaksi yang dibatalkan, tidak menulis (tinjauan akhir no. 9)
- `main > flight`: peralihan dari impor versi pertama: tiru keadaan lama pada beberapa item lalu impor ulang

## skrip/uji-proyek.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `n`: Proyek/event sebagai dimensi: penawaran → pesanan mewarisi proyek, semua jurnal turunan (UM, FJ, TRM, TB, FB, BYR, KK) bertanda proyek, Laba Rugi per event & per bulan konsisten, dan LPJ (ringkasanProyek) menjumlahkan dengan benar.

## skrip/uji-sinkron.ts

- `main`: Memastikan buku besar sinkron dengan dokumen & stok pada keadaan basis data saat ini.

## skrip/uji-tabel-rab.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `main`: Rancangan berbentuk tabel RAB:

  1. Hitungan murni: Management Fee, PPN, huruf bagian, qty x freq, usulan qty.
  2. Membuat dari RAB contoh dan dari tabel kosong, dan yang boleh diterima Admin.
  3. Menyimpan: tambah, gandakan, pindah, hapus; kiriman harga dari Admin diabaikan di tiap status.
  4. Dua pengguna menyimpan atau menyetujui bersamaan.
  5. Potret, penerapan, pembatalan, revisi. Fee dan PPN tidak menjadi baris biaya dan nilai kontrak tidak berubah.
  6. Catatan anggaran tanpa harga untuk peran tanpa grade-event.kelola.
- `main > k1`:

  1. hitungan murni
- `main`:

  2. membuat
- `main > kirim`:

  3. menyimpan
- `main > kembar`:

  4. bersamaan
- `main > potret`:

  5. potret, penerapan, pembatalan, revisi
- `main > mundur`: aplikasi yang dimundurkan ke bentuk lama menyimpan `jumlah` saja; hitungan tetap memakai jumlah itu
- `main > kabar`: id acak (cuid) dan waktu tidak ikut diperiksa: "rp" atau deretan angka bisa muncul di sana secara kebetulan
- `main > penuh`:

  6. catatan anggaran
