# Catatan kode: persediaan

Stok, gudang, peminjaman, kerusakan, dan pindah barang. Isinya kapan stok berubah dan apa yang menahan perubahannya.

Berkas yang dibahas:

- `src/komponen/acuan-event/BarisBarang.tsx`
- `src/komponen/data-induk/barang/DaftarBarang.tsx`
- `src/komponen/data-induk/barang/FormulirTambahBarang.tsx`
- `src/komponen/data-induk/barang/HalamanBarang.tsx`
- `src/komponen/persediaan/EditorBarisPeminjaman.tsx`
- `src/komponen/persediaan/EditorBarisPenyesuaian.tsx`
- `src/komponen/persediaan/EditorBarisPindah.tsx`
- `src/komponen/persediaan/FormLaporKerusakanInline.tsx`
- `src/lib/aksi/kategoriBarang.ts`
- `src/lib/aksi/kerusakan.ts`
- `src/lib/aksi/peminjaman.ts`
- `src/lib/aksi/persediaan.ts`
- `src/lib/barangLainLain.ts`
- `src/lib/peminjaman.ts`
- `src/lib/stok.ts`

## src/komponen/acuan-event/BarisBarang.tsx

- `BarisUi`: Satu barang di tabel RAB. Di layar lebar sel berjajar seperti spreadsheet, di HP baris ini menjadi kartu ringkas yang dibuka lewat tombol pertama (kelas tabel-rab di globals.css); isiannya sama, jadi tidak ada dua sumber isian. Komponen memo: mengetik di satu baris tidak merender ulang ratusan baris lain, jadi semua props harus stabil.
- `BarisUi`: Angka disimpan sebagai teks isian supaya "1," yang belum selesai diketik tidak hilang.
- `HargaBaris`: null = belum ada NET, undefined = baru ditambahkan dan dihitung server sesudah disimpan.
- `Props > net`: null bagi peran tanpa NET: kolom NET tidak dirender.
- `BarisBarang`: Baris yang ditambahkan kosong; jenis isian namanya tidak boleh berganti selagi diketik.
- `BarisBarang > panjang`: Teks panjang membungkus ke bawah seperti di Excel. Nama di baris yang baru ditambahkan tetap input satu baris karena butuh daftar saran.

## src/komponen/data-induk/barang/DaftarBarang.tsx

- `DaftarBarang`: Bilah cari dan saringan halaman Barang & Jasa, sekaligus pembungkus tabelnya. Perubahan saringan dan ketikan (jeda 300 ms) mengganti query string lewat router.replace di dalam transisi: server merender ulang tabel untuk URL baru tanpa memuat ulang halaman, isian cari tetap fokus, dan tabel lama diredupkan selama menunggu. Tanpa JavaScript, formulirnya tetap terkirim sebagai GET biasa.
- `DaftarBarang > opsiJenis`: Kosong = saringan Jenis tidak tampil (Gudang hanya melihat barang fisik).
- `DaftarBarang > aksi`: Tombol aksi di ujung kanan bilah (layar lebar).
- `DaftarBarang > placeholder`: Dipakai juga halaman Kategori (opsiJenis dan opsiKelompok kosong).
- `DaftarBarang`: saringan disimpan lokal supaya dua perubahan beruntun tidak saling menimpa sebelum server menjawab
- `DaftarBarang > arahkan`: saringan baru selalu mulai dari halaman 1 (hal tidak ikut)
- `DaftarBarang > pilihan`: Pil saringan: teks yang terlihat ditulis sendiri supaya di HP cukup "Jenis" (Figma 17:3742) dan di layar lebar "Jenis: Semua" (Figma 17:2415). Select aslinya tetap menutupi pil sehingga papan ketik dan pembaca layar normal.

## src/komponen/data-induk/barang/FormulirTambahBarang.tsx

- `FormulirTambahBarang`: Isi laci "Tambah barang" di halaman Barang & Jasa. Mode "lengkap" (Superadmin, Pemilik, Admin) sesuai Figma 10:544; mode "gudang" sesuai 10:630: jenis terkunci Barang, tanpa harga dan tanpa akun (server juga menolaknya). Kode diberikan server (BRG-001, JSA-001). Formulir dikirim lewat onSubmit, bukan prop action, karena React mereset formulir aksi setiap selesai, juga saat gagal; dengan cara ini isian tetap ada di samping pesan galatnya. Sesudah tersimpan laci ditutup, toast "Barang tersimpan" tampil, dan tabel di belakangnya sudah diperbarui revalidasi.
- `FormulirTambahBarang > opsiPerusahaan`: Pilihan pemilik, sudah termasuk pilihan "Bersama (khusus Jasa)".
- `FormulirTambahBarang > hargaJualTerkunci`: Harga jual dan harga minimum butuh hak katalog.kelola.
- `FormulirTambahBarang > minimumDiajukan`: Harga minimum dari selain Pemilik menjadi pengajuan.
- `FormulirTambahBarang`: fieldset sebagai display:contents supaya kaki laci (mt-auto) benar-benar turun ke dasar; disabled tetap berlaku

## src/komponen/data-induk/barang/HalamanBarang.tsx

- `UKURAN`: Halaman Barang & Jasa (Figma 17:2415 Superadmin dan Pemilik, 17:3192 Gudang, 17:3742 HP). Khusus slug "barang"; slug data induk lain tetap memakai tabel generik di [entitas]/page.tsx. Pencarian dan saringan dibaca dari query string (q, jenis, kelompok, status, hal) dan diubah DaftarBarang tanpa memuat ulang halaman. Laci tambah dibuka lewat ?tambah=1 (pola Laci). Peran tanpa harga (Gudang) hanya melihat barang fisik dan tidak menerima kolom harga sama sekali: kolomnya tidak dipilih dari basis data, jadi tidak mungkin ikut ke HTML maupun payload RSC.
- `susunKelompok`: Kategori berurut pohon (induk lalu anaknya, menjorok) dan himpunan id keturunan tiap kategori untuk saringan.
- `susunKelompok`: induk yang tidak ada (data rusak) tetap tampil di akhir
- `HalamanBarang`: Gudang murni urusan fisik: jasa tidak tampil
- `HalamanBarang > select`: kolom harga hanya dipilih untuk peran yang boleh melihatnya
- `HalamanBarang > dasar`: query string sekarang tanpa laci dan halaman, untuk tautan halaman, tutup laci, dan tombol tambah
- `HalamanBarang > isiLaci`: isi laci: Gudang hanya kategori; peran lain juga pemilik dan akun khusus
- `HalamanBarang`: layar lebar: tabel dengan kepala lengket di dalam kotak gulir
- `HalamanBarang`: HP: kartu, 30 data per halaman

## src/komponen/persediaan/EditorBarisPeminjaman.tsx

- `EditorBarisPeminjaman`: Baris barang yang dikurangi dari stok gudang terpilih; hidden "baris" = JSON [{ barangId, jumlah }]. Tersedia = StokBarang.jumlah gudang terpilih. `labelJumlah` disesuaikan pemanggil (peminjaman: "Jumlah keluar", kerusakan: "Jumlah rusak"), keduanya sama-sama mengurangi StokBarang.
- `EditorBarisPeminjaman`: Mobile (\< md): satu kartu per baris
- `EditorBarisPeminjaman`: Desktop (md+): tabel
- `PemilihGudang`: Pilihan gudang: berganti gudang memuat ulang halaman (lewat query string `?gudang=`, atau `paramKey` lain kalau satu halaman butuh lebih dari satu pemilih gudang) supaya angka yang bergantung gudang (tersedia, stok saat ini, dst.) ikut halaman yang baru dimuat. `name`/`id` disesuaikan pemanggil kalau formulirnya lebih dari satu bidang gudang (mis. form Ubah Barang: gudangStokId).
- `PemilihGudang`: State lokal supaya pilihan tidak membalik ke nilai lama selama halaman dimuat ulang.
- `EditorKembali`: Isian jumlah per baris (bawaan = batas atas `sisa`); hidden "baris" = JSON [{ barangId, jumlahKembali }]. Dipakai untuk dua form berbeda: Kru "ajukan kembali" (sisa = belum diklaim) dan Gudang "konfirmasi kembali" (sisa = menunggu konfirmasi), makna `sisa` disesuaikan pemanggil.

## src/komponen/persediaan/EditorBarisPenyesuaian.tsx

- `OpsiBarang`: hargaBeli tidak dikirim untuk peran tanpa harga (Gudang); kolom harga dan nilai lalu disembunyikan.
- `PetaStok`: stok[gudangId][barangId] = jumlah saat ini
- `EditorBarisPenyesuaian`: Mobile (\< md): satu kartu per baris, tersusun ke bawah, tanpa perlu geser ke samping
- `EditorBarisPenyesuaian`: Desktop (md+): tabel biasa, lebih ringkas untuk layar lebar

## src/komponen/persediaan/EditorBarisPindah.tsx

- `PetaStok`: stok[gudangId][barangId] = jumlah saat ini
- `EditorBarisPindah`: Pemilih gudang asal/tujuan + baris barang untuk Pindah Barang; stok kedua gudang tampil langsung.
- `EditorBarisPindah`: Mobile (\< md): satu kartu per baris, tersusun ke bawah
- `EditorBarisPindah`: Desktop (md+): tabel biasa

## src/komponen/persediaan/FormLaporKerusakanInline.tsx

- `FormLaporKerusakanInline`: Kartu di dalam kartu Foto Barang (halaman Ubah Barang): Gudang lapor rusak langsung saat lagi mengecek stok, tanpa pindah ke halaman Laporan Kerusakan Barang. barangId sudah tetap (dari halaman ini), jadi cuma perlu gudang, jumlah, keterangan, dan foto. Hidden "baris" dibangun di sini supaya bentuknya sama persis dengan yang dibaca buatLaporanKerusakan (src/lib/aksi/kerusakan.ts).

## src/lib/aksi/kategoriBarang.ts

- `HAK`: Kategori Barang & Jasa (halaman /data-induk/kelompok-barang, Figma 18:3). Barang dan jasa sudah memakai satu model KelompokBarang, jadi daftar gabungan tidak butuh migrasi. Aturan tingkatnya sama dengan katalog harga: induk harus kategori tingkat atas.
- `tambahKategoriBarang`: Tambah kategori: nama wajib, induk opsional (tingkat atas saja), status Aktif atau Nonaktif.
- `aturAktifKategoriBarang`: Aktifkan atau nonaktifkan kategori. Barang di dalamnya tidak diubah.
- `gabungKategoriBarang`: Gabung kategori `id` ke kategori tujuan: semua barang, jasa, dan subkategorinya pindah ke tujuan, lalu kategori asal dihapus. Karena barang ikut diubah, peran yang hanya menambah barang (Gudang) ditolak.

## src/lib/aksi/kerusakan.ts

- `KlienDb`: Laporan Kerusakan Barang: pola sama dengan Peminjaman Barang (src/lib/aksi/peminjaman.ts) TAPI tanpa alur "kembali", begitu disetujui Gudang, StokBarang berkurang PERMANEN saat itu juga (lihat src/lib/persetujuan.ts, berkas "kerusakan"). Tidak menjurnal; kerugian yang perlu jejak akuntansi ditautkan manual ke Penyesuaian Stok yang sudah disetujui (opsional, pola sama seperti peminjaman).
- `pastikanKerusakanTerakses`: Laporan ada dan perusahaannya boleh diakses pengguna (temuan tinjau T1 no. 1); selain itu galat "tidak ditemukan".
- `pastikanPenyesuaianTerakses`: Penyesuaian rujukan ada dan perusahaannya boleh diakses pengguna; selain itu galat "tidak ditemukan".
- `buatLaporanKerusakan`: ---------- Lapor barang rusak ----------
- `buatLaporanKerusakan > perluPersetujuan`: Sama seperti Peminjaman Barang/Penyesuaian Stok: mutasi stoknya ditahan sampai disetujui. Bila alur persetujuan dimatikan, langsung DISETUJUI dan stok dikurangi di sini juga.
- `buatLaporanKerusakan > perusahaanId`: perusahaan dokumen = pemilik tunggal barang (D1 §3.3 catatan C); proyek boleh milik perusahaan lain (catatan B)
- `ubahLaporanKerusakan`: ---------- Ubah data (bukan jumlah barang, tidak menyentuh stok) ----------
- `ubahLaporanKerusakan`: Sama seperti Peminjaman Barang: boleh diubah kapan saja KECUALI sedang MENUNGGU persetujuan.
- `tautkanPenyesuaianKerusakan`: ---------- Tautkan Penyesuaian Stok (jejak akuntansi tambahan opsional) ----------
- `tautkanPenyesuaianKerusakan`: D1 §3.3: penyesuaian yang ditautkan harus satu perusahaan dengan dokumen ini (diperiksa sesudah aturan lama)
- `unggahFotoKerusakan`: ---------- Foto bukti tambahan (hak kerusakan.hapus) ----------

## src/lib/aksi/peminjaman.ts

- `KlienDb`: Peminjaman Barang (loading out / loading in) untuk kru event. Alur maker-checker (lihat src/lib/persetujuan.ts, berkas "peminjaman"): Kru/Gudang mengajukan (DRAFT -> MENUNGGU), Gudang menyetujui (ketersediaan diperiksa saat itu) atau menolak. Barang kembali juga dua langkah: Kru "ajukan kembali" (jumlahDiajukanKembali), lalu Gudang "konfirmasi kembali" (jumlahKembali). StokBarang tidak pernah berubah oleh peminjaman (KEBIJAKAN-AKUNTANSI 8c): barang di luar dihitung dari dokumen (petaDiLuar di src/lib/stok.ts) dan mengurangi angka tersedia. Tidak ada jurnal; ini bukan transaksi keuangan.
- `pastikanPeminjamanTerakses`: Peminjaman ada dan perusahaannya boleh diakses pengguna (temuan tinjau T1 no. 1); selain itu galat "tidak ditemukan".
- `simpanFotoBukti`: Menyimpan foto bukti; urutan melanjutkan foto tahap yang sama yang sudah ada.
- `buatPeminjamanBarang`: ---------- Ajukan pinjam (loading out) ----------
- `buatPeminjamanBarang > perluPersetujuan`: Sama seperti Penyesuaian Stok: mutasi stoknya sendiri ditahan sampai disetujui (lihat src/lib/persetujuan.ts). Bila alur persetujuan dimatikan, langsung DISETUJUI dan stok dikurangi di sini juga, supaya pembuatnya tidak perlu langkah "Ajukan" terpisah yang tidak berguna.
- `buatPeminjamanBarang > perusahaanId`: perusahaan dokumen = pemilik tunggal barang (D1 §3.3 catatan C); proyek boleh milik perusahaan lain (catatan B)
- `ajukanKembaliPeminjamanBarang`: ---------- Ajukan kembali (Kru mengklaim sudah loading in), boleh sebagian dan bertahap ----------
- `ajukanKembaliPeminjamanBarang`: Dokumen dikunci lebih dulu, sebelum baris anaknya, sama urutannya dengan setujui dan hapus (tinjauan perbaikan P22 butir 2). Pembacaan sesudah kunci mendapat data terbaru.
- `ajukanKembaliPeminjamanBarang`: Kru dan Guest hanya mengajukan kembali peminjaman yang dicatatnya sendiri, sama dengan kartu yang tampil bagi mereka
- `konfirmasiKembaliPeminjamanBarang`: ---------- Konfirmasi kembali (Gudang verifikasi fisik), stok ditambah balik saat itu ----------
- `konfirmasiKembaliPeminjamanBarang`: Dokumen dikunci lebih dulu, lalu stok, lalu baris anak: urutan yang sama dengan setujui dan hapus (tinjauan perbaikan P22 butir 2). Tanpa itu, hapus yang memegang dokumen dan konfirmasi yang memegang baris saling menunggu.
- `konfirmasiKembaliPeminjamanBarang`: barang kembali ke rak: jumlahKembali naik, StokBarang tidak berubah (peminjaman tidak pernah menguranginya)
- `ubahPeminjamanBarang`: ---------- Ubah data (bukan jumlah barang, tidak menyentuh stok) ----------
- `ubahPeminjamanBarang > dokumen`: dicatatOlehId tidak pernah berubah sesudah dokumen dibuat, jadi penjaga kepemilikan aman dibaca di luar transaksi
- `ubahPeminjamanBarang > hanyaSendiri`: Boleh diubah kapan saja selama belum ditutup, KECUALI sedang MENUNGGU: mengubahnya diam-diam di bawah pemeriksa sama berbahayanya dengan dokumen lain yang lewat alur persetujuan. Yang diubah di sini cuma metadata (pengambil/event/rencana kembali/keterangan), bukan jumlah barang, jadi aman diubah walau statusnya sudah DISETUJUI (stok tidak tersentuh oleh aksi ini). Kru dan Guest hanya mengubah pinjamannya selama belum disetujui (DRAFT atau DITOLAK), sama dengan formulir "Ubah data" yang tampil bagi mereka. Sesudah disetujui, datanya (termasuk rencana kembali) diubah lewat Gudang.
- `tautkanPenyesuaianPeminjaman`: ---------- Tautkan Penyesuaian Stok untuk dokumen SELISIH (jejak akuntansi tambahan opsional) ----------
- `tautkanPenyesuaianPeminjaman > penyesuaian`: penyesuaian perusahaan yang tidak boleh diakses = tidak ditemukan (temuan tinjau T1 no. 1), di posisi pesan lama
- `tautkanPenyesuaianPeminjaman`: D1 §3.3: penyesuaian yang ditautkan harus satu perusahaan dengan dokumen ini (diperiksa sesudah aturan lama)
- `tautkanPenyesuaianPeminjaman > kurang`: Peminjaman tidak mengurangi StokBarang, jadi sesudah ditautkan barang yang hilang berhenti dihitung di luar dan hanya Penyesuaian Stok itu yang mengeluarkannya dari stok. Karena itu penyesuaiannya wajib mengurangi setiap barang yang hilang paling sedikit sebanyak sisanya (KEBIJAKAN-AKUNTANSI 8c).
- `unggahFotoPeminjaman`: ---------- Foto bukti tambahan (hak peminjaman.hapus) ----------
- `hapusFotoPeminjaman`: Foto barang (peminjamanId null) dihapus lewat aksi data induk dengan hak stok-induk.tulis
- `hapusFotoPeminjamanFormulir`: Dipakai lewat .bind(null, fotoId); argumen useActionState diabaikan seperti hapusFotoBarangFormulir

## src/lib/aksi/persediaan.ts

- `buatPenyesuaianPersediaan`: Penyesuaian persediaan (saldo awal, hasil opname, koreksi): stok fisik di gudang diset ke jumlah baru, selisihnya dinilai dengan harga pokok dan dijurnal ke akun lawan (Modal untuk saldo awal, Selisih Persediaan untuk opname). Dengan ini nilai stok dan saldo akun Persediaan tetap sama.
- `buatPenyesuaianPersediaan > lihatHarga`: Gudang tidak mengisi harga (bolehLihatHarga): harga satuan yang terkirim ditolak, nilainya selalu harga pokok dari server
- `buatPenyesuaianPersediaan > perluPersetujuan`: Alur persetujuan: penyesuaian stok adalah satu-satunya dokumen yang MUTASI FISIKNYA juga ditahan sampai disetujui, supaya jumlah barang di gudang tidak pernah berbeda dari saldo akun Persediaan selama dokumen menunggu. Stok & jurnalnya dikerjakan di src/lib/persetujuan.ts saat disetujui.
- `buatPenyesuaianPersediaan > sah`: Mode langsung menulis nilai absolut sesudah membaca stok, jadi baris stok dikunci lebih dulu (kontrak perbaikan tinjauan P21 butir 2, pola posting penyesuaian). Baris yang belum ada dibuat nol supaya ikut terkunci; bila transaksi gagal, baris nol ikut dibatalkan. Barang yang tidak ada atau JASA tetap ditolak di bawah.
- `buatPenyesuaianPersediaan > hargaSatuan`: barang bertambah: boleh memberi harga pokok sendiri (saldo awal); berkurang: selalu harga pokok saat ini
- `buatPenyesuaianPersediaan > perusahaanId`: catatan C D1 §3.3: perusahaan dokumen = pemilik tunggal barang, diperiksa SESUDAH pemeriksaan baris lama (stok yang sudah diubah di atas ikut dibatalkan bila galat, karena satu transaksi)
- `buatPenyesuaianPersediaan`: stok & jurnal dikerjakan saat dokumen disetujui
- `BarisPindah`: ---------- Pindah Barang antar gudang ----------
- `buatPindahBarang`: Pindah barang antar gudang: stok fisik berkurang di gudang asal dan bertambah di gudang tujuan. Nilai persediaan tidak berubah (harga pokok rata-rata per barang berlaku di semua gudang), jadi tanpa jurnal.
- `buatPindahBarang > sahStok`: baris stok tujuan hanya disisipkan untuk barang yang ada dan berjenis BARANG, supaya barang yang tidak ada atau JASA tetap ditolak dengan pesan lama di loop, bukan galat FK (tinjauan P25 R1)
- `buatPindahBarang > perusahaanId`: pindah barang tidak memindah kepemilikan (D1 §4.10): kedua gudang wajib bersama atau milik pemilik barang

## src/lib/barangLainLain.ts

- `Klien`: Barang sistem untuk baris bebas dokumen penjualan (D2 §3.3 langkah 7). Baris tanpa barang katalog tetap butuh barangId (kolom wajib), jadi semuanya menunjuk satu Barang JASA bersama berkode JASA-LAIN. Pendapatannya jatuh ke pemetaan Pendapatan Penjualan, kecuali pemilik mengisi akun pendapatan di Barang itu.
- `PILIHAN_BEBAS`: Nilai pilihan "Item bebas" di editor baris penjualan (EditorBarisPenjualan.BEBAS). Ditaruh di sini (hanya impor tipe) supaya halaman server, mis. halaman ubah penawaran, bisa memakainya: ekspor berkas "use client" menjadi referensi klien bila diimpor komponen server, bukan string.
- `pastikanBarangLainLain`: id Barang JASA-LAIN, dibuat bila belum ada (perusahaan null = bersama, K3). Panggil di dalam transaksi dokumen. Upsert pada kode unik aman bila dua transaksi membuatnya bersamaan. Kode yang sudah dipakai barang jenis BARANG ditolak, karena baris bebas tidak boleh memotong stok. Barang JASA-LAIN yang punya perusahaan juga ditolak.
- `pastikanBarangLainLain`: baris bebas semua perusahaan menunjuk barang ini, jadi barang ini wajib bersama (K3)
- `isiBarangLainLain`: Mengisi barangId baris bebas (null) dengan id Barang JASA-LAIN; baris berbarang tidak berubah.

## src/lib/peminjaman.ts

- `StatusPeminjaman`: Peminjaman Barang (loading out / loading in) untuk kru event. Sejak disetujui Gudang, StokBarang sungguhan dikurangi (lihat src/lib/persetujuan.ts, berkas "peminjaman") lewat kurangiStok/tambahStok (src/lib/stok.ts) di dalam transaksi, jadi StokBarang.jumlah SUDAH mencerminkan barang yang masih di luar - tidak ada lagi perhitungan "tersedia = stok - sedang di luar" yang terpisah. Dokumen yang masih DRAFT/MENUNGGU belum menyentuh stok sama sekali (lihat src/lib/hakAkses.ts).
- `statusPeminjaman`: Status turunan, bukan kolom: TERBUKA, SELESAI (semua kembali), SELISIH (ditutup dengan sisa), DISESUAIKAN (sudah ditautkan ke PS).
- `terlambat`: Terlambat bila tanggal rencana (di zona tampilan) sudah lewat; pada hari rencana itu sendiri belum terlambat.
- `menungguKonfirmasiBaris`: Bagian yang sudah diajukan kembali oleh Kru tapi belum dikonfirmasi (stok belum ditambah balik) oleh Gudang.
- `hanyaPeminjamanSendiri`: Kru dan Guest hanya mengurus peminjaman yang dicatatnya sendiri: daftar di halaman Peminjaman Barang tersaring, dan aksi ajukan, ubah data, serta ajukan kembali menolak dokumen orang lain. Peran lain (Gudang, Admin, Pemilik, Superadmin) mengurus semuanya.
- `peminjamanMilik`: Milik sendiri = dicatat oleh pengguna itu. Pencatat tidak pernah berubah sesudah dokumen dibuat, sedangkan pengaju (diajukanOlehId) berganti tiap kali tombol Ajukan ditekan, jadi pengaju tidak dipakai sebagai tanda pemilik. Peminjaman yang dicatatkan Gudang atas nama kru tetap diurus Gudang.
- `saringPeminjamanSendiri`: Penyaring Prisma pasangan peminjamanMilik: {} bagi peran yang mengurus semua peminjaman.
- `pastikanPeminjamanSendiri`: Penjaga aksi server: Kru dan Guest ditolak untuk peminjaman orang lain. Pesan bawaannya sama dengan dokumen yang tidak ada, supaya nomor dokumen orang lain tidak terbaca dari pesan galat.

## src/lib/stok.ts

- `kurangiStok`: Kurangi stok dengan pengecekan ketersediaan. Dipanggil di dalam transaksi. Pengaman terakhir untuk kondisi balapan ada di DB: CHECK ("jumlah" >= 0) pada StokBarang - kalau dua transaksi bersamaan sama-sama lolos cek ini, yang kedua ditolak DB dan seluruh transaksinya dibatalkan (bukan stok jadi minus).
- `pastikanStokTersedia`: Menolak bila stok tersedia di gudang kurang dari `jumlah`. Tersedia = StokBarang dikurangi barang yang sedang dipinjam keluar dari gudang itu (KEBIJAKAN-AKUNTANSI 8c): peminjaman tidak mengurangi StokBarang, karena barangnya tetap milik perusahaan dan tetap dinilai di akun Persediaan, tetapi barang itu tidak ada di rak. `kecualiPeminjamanId` dipakai saat menyetujui atau mencatat peminjaman itu sendiri supaya barisnya tidak terhitung dua kali. Pemanggil yang memutasi stok mengunci baris StokBarang lebih dulu (kunciStokUrut), sehingga pemeriksaan ini dan peminjaman lain pada barang dan gudang yang sama berjalan bergiliran.
- `petaDiLuar`: Peta "barangId|gudangId" -> jumlah yang sedang di luar lewat Peminjaman Barang: dokumen DISETUJUI, baris jumlah - jumlahKembali, belum diselesaikan lewat Penyesuaian Stok yang ditautkan. Dokumen yang ditutup dengan selisih tetap dihitung di luar sampai Penyesuaian Stoknya ditautkan.
- `bandingId`: Pembanding id untuk urutan kunci stok: urutan unit kode JavaScript, sama di semua jalur (bukan collation basis data).
- `kunciBarangUrut`: Mengunci baris Barang urut id (FOR NO KEY UPDATE) dan mengembalikan jenisnya. Harga pokok rata-rata ada di baris Barang dan dihitung dari stok semua gudang, jadi mengunci StokBarang satu gudang tidak cukup. Harga pokok dan stok hanya boleh dibaca sesudah kunci ini. Faktur pembelian memanggilnya langsung karena mengubah harga pokok tanpa mengubah stok. NO KEY UPDATE dipakai supaya baris dokumen lain yang merujuk barang itu tetap bisa disimpan.
- `kunciStokUrut`: Mengunci baris Barang (`kunciBarangUrut`), lalu baris StokBarang (FOR UPDATE) untuk semua pasangan barang dan gudang yang akan dimutasi sebuah dokumen, urut barangId lalu gudangId, sebelum mutasi pertama (tinjauan perbaikan P22 butir 3). Dua dokumen berbaris banyak yang menyentuh barang yang sama dengan urutan baris berbeda lalu saling menunggu di baris stok yang sama, bukan saling mengunci (40P01). Semua jalur stok berbaris banyak (SJ, terima barang, pindah barang, penyesuaian, peminjaman, kerusakan, retur, hapus) memanggilnya.

  Pasangan bertanda `buatKosong` (jalur yang MENAMBAH stok atau menulis stok absolut) dibuat dulu sebagai baris nol bila belum ada, pada urutan yang sama, lalu dikunci. Tanpa itu baris baru dibuat tambahStok (upsert) atau createMany menurut urutan baris dokumen, dan dua dokumen yang sama-sama membuat baris stok baru dengan urutan terbalik saling menunggu sisipan yang belum di-commit (tinjauan P22b T2, T3). Baris nol ikut dibatalkan bila transaksi gagal. Batas: kunci lain yang diambil sesudahnya (harga rata di Barang, baris pesanan) mengikuti urutan mutasi pemanggil.
- `urutBarang`: Urutan mutasi yang sama dengan urutan kunci stok (barangId), untuk loop yang juga mengunci Barang (harga rata).
- `labelBarang`: Peta barangId -> "KODE - Nama" untuk pesan error yang manusiawi.
- `perbaruiHargaRata`: Harga pokok rata-rata bergerak (moving average). Dipanggil saat BARANG masuk dengan harga tertentu (Terima Barang, penyesuaian). `stokSudahTermasuk` = true bila stok fisik sudah ditambah sebelum pemanggilan. Dengan ini nilai stok (Σ jumlah × hargaBeli) selalu sama dengan saldo akun Persediaan di buku besar.
- `sesuaikanHargaRata`: Menyebar selisih nilai (mis. beda harga faktur vs pesanan) ke harga pokok rata-rata seluruh stok barang.
- `jenisBarang`: Peta barangId -> jenis, untuk melewati baris JASA pada mutasi stok.
- `ubahNilaiStok`: Mengubah jumlah & nilai stok sekaligus (dipakai saat MEMBALIK dokumen): harga pokok rata-rata baru = (nilai lama + selisihNilai) / (jumlah lama + selisihJumlah). Stok fisik per gudang diubah oleh pemanggil.
- `ubahNilaiStok > stokTotal`: sudah termasuk selisihJumlah bila pemanggil mengubah stok lebih dulu
