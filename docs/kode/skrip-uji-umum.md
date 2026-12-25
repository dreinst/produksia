# Catatan kode: skrip uji umum

Skrip uji regresi untuk area pembantu umum. Isinya skenario yang dijaga, angka harapan, dan alasan tiap pemeriksaan.

Berkas yang dibahas:

- `skrip/asap-halaman.ts`
- `skrip/beban.ts`
- `skrip/data-uji-acuan.ts`
- `skrip/tebak-balik-acuan.ts`
- `skrip/uji-baris-ganda.ts`
- `skrip/uji-batas-masuk.ts`
- `skrip/uji-css-kaca.ts`
- `skrip/uji-hapus.ts`
- `skrip/uji-log.ts`
- `skrip/uji-pengaman.ts`
- `skrip/uji-pengaturan-global.ts`
- `skrip/uji-peran-tambahan.ts`
- `skrip/uji-pustaka-bersama.ts`
- `skrip/uji-serentak-nomor.ts`
- `skrip/uji-tinjau-akhir.ts`
- `skrip/uji-ukuran-segmen.ts`

## skrip/asap-halaman.ts

- `ALAMAT`: Uji asap halaman: membuat sesi login langsung di basis data, lalu mengambil tiap halaman lewat HTTP dan memastikan balasannya 200 serta memuat penanda yang diharapkan. Gunanya menangkap galat runtime (kueri Prisma salah, komponen melempar) yang tidak terlihat dari `next build` maupun skrip regresi.

  Cara pakai (butuh server hidup, mis. `npm run start` di terminal lain):

  ```text
    ALAMAT=http://localhost:3000 npx tsx skrip/asap-halaman.ts
  ```

## skrip/beban.ts

- `base`: Uji beban sederhana untuk build produksi (jalankan `npm run build && npx next start -p 3100` dulu): membuat satu sesi Pemilik langsung di tabel Sesi, lalu menembak N permintaan serentak ke halaman-halaman berat dan mencetak p50/p95/maks serta jumlah yang sukses. Sesi uji dihapus di akhir.

  ```text
    BEBAN_URL=http://localhost:3100 BEBAN_SERENTAK=30 npx tsx skrip/beban.ts
  ```
- `main > pengguna`: pakai akun "owner" (seed) bila ada; kalau basis data kosong (produksi baru), buat pengguna uji sementara
- `main > ukur > hasil`: sukses = 200 DAN benar-benar halaman aplikasi (ada navigasi utama), bukan pengalihan ke /masuk
- `main`: pemanasan

## skrip/data-uji-acuan.ts

- `AWALAN`: Data buatan untuk uji acuan event (uji-acuan-event.ts, uji-persetujuan-acuan.ts, dan asap-acuan-event.ts). Semua angka karangan dan sengaja ganjil supaya mudah dicari di respons mentah. Awalan UJAE; dibersihkan di awal dan akhir.
- `tanpaId`: Teks harga yang tidak boleh muncul di respons peran tanpa NET (angka mentah dan yang sudah diformat).
- `tanpaId`: Id cuid bisa memuat deretan angka yang kebetulan sama dengan harga uji, jadi dibuang sebelum harga dicari di respons.
- `KUNCI_CONTOH`: RAB contoh karangan: empat barang, satu tanpa NET, satu ber-NET 0 yang sudah menjadi null, dan satu yang perlu dicek.
- `bersihkanAcuanUji`: potret persetujuan sengaja tidak bisa dihapus (trigger); hanya pembersih data uji ini yang mematikannya sebentar
- `isiAcuanUji > impor`: satu baris anggaran hasil impor (tertaut ke BarangPemasok) dan satu yang diisi tim di aplikasi

## skrip/tebak-balik-acuan.ts

- `folder`: Uji tebak balik: seberapa sering Admin bisa menebak margin dari harga resmi yang ia terima. Bukan uji lolos atau gagal, hasilnya angka untuk dibaca manusia, jadi namanya tidak berawalan uji-. Berkas acuan (harga asli) ada di luar repo:

  ```text
    npx tsx skrip/tebak-balik-acuan.ts --acuan=<folder> [--rab=<folder RAB contoh>]
  ```

  Dengan --rab yang diuji adalah rancangan berbentuk tabel: tiap RAB contoh ber-NET menjadi satu bahan, semua barangnya disimpan apa adanya. Serangan 4 tidak berlaku untuk barang contoh karena skala dan qty tidak mengubah harga satuannya.

  Penyerang hanya menerima keluaran hargaTampil, dengan semua kebutuhan dicentang (Admin memang bisa melakukannya).

  1. Kelipatan Rp500: margin yang membuat paling banyak harga kembali menjadi kelipatan Rp500 (audit S4).
  2. Tahu pembulatan: tiap harga berarti NET ada di satu interval. Versi hitung = interval yang memuat NET bulat terbanyak; versi peluang = kemungkinan terbesar menurut kebiasaan harga bulat.
  3. Ganti grade: harga bulat sebelum dan sesudah grade diganti, dicari pasangan margin yang cocok dengan semua butir.
  4. Pancing skala: peserta dan titik diubah berulang untuk mencari titik loncat pembulatan, yang memberi harga persis per satuan bagi butir yang mengikuti skala. Admin memang boleh mengubah skala selama rancangan masih draf.
- `TABEL`: Bentuk tabel: harga satuan per barang, sudah tanpa barang yang belum ber-NET.
- `GRID`: Semua margin yang mungkin menurut penyerang tanpa daftar grade: 0,01 sampai 59,99.
- `sebelum`: Batas bawah interval harga persis: harga bulat sebelumnya.
- `hitungBulat`: Jumlah interval yang memuat NET satu atau dua angka penting berakhiran 0 atau 5 di posisi kedua.
- `pas > f`: NET yang sama harus ada di kedua interval; toleransi Rp1 untuk pembulatan ke rupiah sebelum dua angka penting
- Pada `tebak += 1 / cocok.length;`: peluang benar bila menebak acak di antara pasangan yang masih cocok
- `pancing4`:

  4. pancing skala: tiap butir yang mengikuti peserta atau titik memberi harga persis per satuan lewat titik loncatnya
- `lo`: cari skala terbesar yang harganya masih di bawah harga di skala terbesar
- `skor`: tahuSkala: Admin juga tahu peserta dan titik acara contoh, jadi biaya paket aslinya ikut dicoba

## skrip/uji-baris-ganda.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `K`: P23: barang yang sama di beberapa baris dokumen penjualan (D2 §9.2 uji-baris-ganda, perbaikan pencocokan per id):

  1. pesanan EVENT dengan barang sama di dua seksi dan dua baris bebas; 2. SJ per baris; 3. faktur jalur ID hanya

  menyentuh baris pesanan dan baris SJ-nya; 4. kiriman rakitan ditolak; 5. faktur kedua menutup semua baris; 6. retur jalur ID memakai harga baris faktur itu; jalur lama faktur dan retur pada pesanan STANDAR berbarang ganda membagi jumlah ke baris berbarang sama (tinjauan P23 S1); 7. hapus faktur jalur ID hanya membalik barisnya; 8. jalur lama pada pesanan bergaya lama tetap lolos dan hapusnya sama dengan cabang lama; 8b. tinjauan P23 R1-R5 (sisa kumulatif, faktur serentak, prorata retur, surat jalan rujukan, klaim konversi); 8c. perbaikan P25: konversi membaca baris penawaran di dalam transaksi sesudah klaim, jadi ubahPenawaran yang selesai tepat sebelumnya ikut tersalin; 8d. perbaikan tinjauan P25: jalur lama barang ganda mendahulukan baris yang sudah dikirim sehingga HPP diakui dan transit habis (T1), SJ yatim dari data lama dikonsumsi lintas baris dan dibalik saat faktur dihapus, serta faktur jalur lama dibagi ulang di dalam transaksi (R6); 9. bersih-bersih dan sinkron.
- `selagiTerkunci`: Penahan memegang kunci di transaksi sendiri sampai `selagi` selesai (pola uji-kunci-persetujuan).
- `tungguAntre`: Menunggu sampai n sesi terhalang penahan, langsung atau lewat sesi lain yang juga menunggu.
- `aksi`: Galat redirect atau revalidatePath di luar HTTP terjadi sesudah transaksi selesai, jadi dianggap sukses.
- `berantre`: Kerja dijalankan berurutan masuk antrean di belakang penahan, lalu penahan dilepas. Hasil "ok" atau pesan galat.
- `uji`: pesanan bergaya lama (STANDAR, barang tunggal) untuk bagian 4 dan 8
- `uji > difakturSemua`: ekspresi daftar pesanan (src/app/(aplikasi)/penjualan/pesanan/page.tsx): difaktur semua
- `uji`: pesanan STANDAR berbarang ganda lewat komposer lama (tinjauan P23 S1): jalur lama membagi jumlah per barang ke baris berbarang sama urut urutan lalu id; sisa diperiksa per barang dan kumulatif
- `uji`: pesanan berbarang ganda lain: satu baris kiriman 2 unit dibagi ke dua baris pesanan
- `uji`: retur jalur lama atas faktur berbarang ganda: dijumlahkan per barang lalu dibagi ke baris faktur urut urutan
- `uji > putaran`: baris faktur lama (sebelum migrasi) tidak punya barisPesananId: hapus memakai kode lama per barangId
- `bagianTinjauan`: Bagian 8b: tinjauan P23 R1 (faktur serentak jalur lama), R3 (prorata fee dan diskon retur), R5 (klaim konversi).
- `bagianTinjauan`: R1: dua faktur jalur lama serentak atas sisa yang sama; yang kedua ditolak di dalam transaksi
- `bagianTinjauan`: R3: faktur tiga baris @ 100 dengan fee dan diskon nominal 5; tiga retur satu baris tidak melebihi 5
- `bagianTinjauan`: R5: penawaran ditolak tepat saat konversi menunggu kunci baris penawaran
- `bagianTinjauan`: 8c (perbaikan P25): ubahPenawaran dan konversi menunggu kunci baris penawaran yang sama. Konversi membaca penawaran sebelum ubah selesai, tetapi pesanan harus memuat isi sesudah ubah karena baris dibaca ulang sesudah klaim.
- `bagianTinjauan`: urutan sebaliknya: konversi menang, ubah yang menunggu ditolak, pesanan memuat baris asli
- `bagianTransit`: Bagian 8d: perbaikan tinjauan P25 T1 (HPP jalur lama barang ganda, SJ yatim) dan R6 (bagi ulang di transaksi).
- `bagianTransit > modal`: tiga unit tambahan untuk tiga surat jalan bagian ini, dengan harga pokok yang sama (50.000)
- `bagianTransit > psjT`: T1: SJ hanya untuk baris B. Faktur jalur lama 1 unit wajib jatuh ke B dan mengonsumsi SJ B (kode lama: per barang)
- `bagianTransit > psjO`: SJ yatim: data lama menumpuk jumlahDifaktur di baris A tanpa mengonsumsi SJ A (kode lama mengonsumsi per barang)
- `bagianTransit > psjR`: R6: faktur lain selesai selagi faktur jalur lama menunggu; pembagian diulang dari baris yang dibaca di transaksi

## skrip/uji-batas-masuk.ts

- `main`: Pembatas laju masuk (anti brute-force): setelah 5 kegagalan per akun, percobaan berikutnya ditolak (backoff); reset saat berhasil memulihkan akun; kunci IP terpisah dari kunci akun.
- `main > IP2`: kunci IP terpisah: banyak kegagalan lintas akun dari satu IP tetap mengunci IP itu

## skrip/uji-css-kaca.ts

- `css`: Laci menu di HP tampak tembus pandang di Chrome karena build produksi menyisakan hanya -webkit-backdrop-filter pada .kaca: lightningcss membuang backdrop-filter tanpa awalan bila -webkit-backdrop-filter ditulis sesudahnya, dan Chrome tidak menjalankan versi berawalan. Skrip ini memotong tiap blok aturan di globals.css yang memakai backdrop-filter, menjalankannya lewat lightningcss (minify, target bawaan Next) seperti build, lalu memastikan versi tanpa awalan tetap ada. Tanpa target pun hasilnya harus berisi versi tanpa awalan.
- `blok`: Blok aturan sederhana (selector { ... }) yang isinya menyebut backdrop-filter.
- `pola`: kontrol negatif: pola penyebab bug (versi berawalan sesudah versi tanpa awalan) memang terbuang, jadi uji ini bisa gagal

## skrip/uji-hapus.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `main > ptAset`: Penyusutan wajib berurutan per aset dan tidak melewati periode berjalan: aset uji ditaruh di perusahaan sendiri supaya aset seed perusahaan utama tidak menahan urutan, dan periodenya bulan berjalan.

## skrip/uji-log.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil halaman dan pustaka di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `AWALAN`: Uji log aktivitas diperluas (P04, D7 §3.7): catatAktivitas (potong nomor dan keterangan, pengguna semu tanpa penggunaId), catatMasuk (satu baris auth, galat tidak dilempar), syaratLogTerlihat per hak modul dan ruang berkas (cabang modul null wajib), warna lencana, saringan halaman, dan halaman Log Aktivitas per peran dan lingkup. Semua baris uji bernomor berawalan UJLOG- atau ujilog-, dihapus di awal dan di akhir.
- `cariDangkal`: Cari elemen bertipe tertentu di pohon tanpa menjalankan komponen anak.
- `teksDangkal`: Semua teks di pohon (tanpa menjalankan komponen anak).
- `bukaHalaman`: Render halaman Log Aktivitas sebagai peran dan lingkup tertentu; kembalikan total KontrolDaftar dan pohonnya.
- `main > barisHalaman`: baris lama (modul null) dirender sama: lencana rose, tanpa lencana modul, tanpa rincian meta
- `main`: opsi Aksi (groupBy) tidak memuat aksi dari modul yang tidak boleh dilihat

## skrip/uji-pengaman.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)

## skrip/uji-pengaturan-global.ts

- `AWALAN`: Uji regresi pengaturan global dan tarif PPh 21 (keputusan user sesudah tahap 2 no. 3 dan 5). Pengaturan yang berlaku untuk semua perusahaan (tahun buku, alur persetujuan, pemetaan akun, bagan akun, mata uang, hak akses, tarif PPh 21) ditolak bagi pengguna yang aksesnya dibatasi ke sebagian perusahaan, walaupun perannya Owner. Tarif PPh 21 berversi: versi baru dibaca untuk tanggal sesudah berlaku mulai, versi lama untuk sebelumnya, dan versi yang berlaku mundur sebelum dokumen gaji yang sudah disetujui ditolak. Data uji berawalan UJIPG.
- `main > pengaturanAwal`: ---------- pengaturan global ditolak bagi akses terbatas ----------
- `main`: ---------- tarif PPh 21 berversi ----------
- `main > kas`: versi mundur sebelum dokumen gaji yang sudah disetujui ditolak

## skrip/uji-peran-tambahan.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `pastikan`: Peran tambahan per pengguna lewat aksi Pengaturan › Pengguna (D7 §3.1.2, §6.6): nilai yang boleh, nilai yang sama dengan peran utama dibuang, penanda peranTambahanDikirim, pencabutan sesi, aturan akun sendiri, aturan akun Superadmin/Pemilik, hak efektif gabungan, dan hak lingkup gabungan yang hanya datang dari peran utama. Semua pengguna uji berawalan "ujipt-". Pemeriksa lokal melempar galat (bukan process.exit) supaya blok finally selalu menghapus pengguna uji dan baris HakAksesPeran buatan suite ini.
- `formulirPengguna`: FormData formulir pengguna; peranTambahan bisa berulang (kotak centang), penanda hanya bila diminta.
- `bersihkan`: sesi ikut terhapus (Cascade)
- `main`: Di awal hanya sisa pengguna uji yang dibuang; baris HakAksesPeran yang tersisa berarti suite lain bocor.
- `main > pemilikId`: Pemilik uji nyata untuk aturan akun sendiri dan sasaran aturan Superadmin/Pemilik.
- `main`: peran Kasir tidak bisa diberikan lagi (keputusan user 2 Des 2026); pengguna KASIR lama ditiru lewat basis data
- `main`: Sesi Pemilik uji menjadi pembanding: perubahan tambahan pengguna lain tidak boleh ikut mencabutnya.
- `main`: ADMIN yang dibuka hak pengguna.kelola tetap tidak boleh menyentuh akun Pemilik.

## skrip/uji-pustaka-bersama.ts

- `main > alokasiDenganDbBiasa`: @ts-expect-error alokasiNomorCetak hanya menerima klien transaksi, bukan db biasa
- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil pustaka di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `KODE_PT`: Uji pustaka hitung bersama (P08): nilaiBaris/bobotBaris/subtotalBaris (D2 §3.2, §9.2 kasus 1, 2) dengan angka contoh D'Pro dan HKA, nomor cetak (D2 §3.7, §9.2 kasus 9, 10, ditambah alokasi di basis data: bersamaan, reset, deret bersama, lompat bentrok, nomor manual, format nonaktif), format dan terbilang cetak (D3 §3.4), serta keamanan impor berkas yang dipakai komponen klien. Data basis data memakai perusahaan uji berkode UJPB1 yang dihapus beserta FormatNomor, PenghitungNomor, penawaran, dan pelanggannya di awal dan di akhir.
- `acakBerbenih`: Pembangkit acak berbenih (mulberry32) supaya 1.000 pasangan uji sama di setiap putaran.
- `main > jumlah`: 0,01 sampai 10.000
- `main > harga`: 0 sampai 100.000.000
- `main > invoiceDpro`: Invoice D'Pro 071/DPRO-INV2/IX/2026 (spec/10 §4.3): lima baris berjumlah 1, fee nominal 7.316.660
- `main > proposalDpro`: Proposal D'Pro 064/DPRO/P1/VIII/2026 (spec/10 §4.3): 12 baris persis, baris 3 frekuensi 5
- `main > nawasena`: HKA "Nawasena" (spec/02 §4): subtotal 65.500.000, fee 10%, PPN 11% dari DPP. Rincian baris uji HKA tidak ada di arsip, jadi empat baris event di bawah ini rekaan yang berjumlah 65.500.000.
- `main > malamTahunBaru`: 23.30 WIB 31 Des
- `main > pagiTahunBaru`: 00.30 WIB 1 Jan
- `main`: deret bersama: penawaran dengan kunci deret yang sama melanjutkan urutan faktur
- `main`: reset tahunan
- `main`: reset bulanan
- `main`: tidak pernah reset
- `main > sebelumSerentak`: bersamaan: lima transaksi serentak mendapat nomor berbeda
- `main`: alokasi di transaksi yang batal tidak memakan nomor
- `main > kunciSurat`: perbaikan tinjauan P08 butir 1: 20 nomor manual berurutan di atas penghitung dilompati sekaligus, penghitung ikut naik
- `main`: blok kedua lompatan: 600 nomor terpakai di atas penghitung (lebih dari satu blok 500)
- `main > nilaiMaks`: tidak ada nomor bebas dalam batas (di sini batas nilai kolom penghitung): galat menyebut nomor bentrok, penghitung tetap
- `main`: perbaikan tinjauan P10 butir 8: penghitung tepat di batas kolom int memberi pesan, bukan galat Postgres mentah, dan setelNomorTerakhir menolak nilai di atas NOMOR_TERAKHIR_MAKS
- `main > alokasiDenganDbBiasa`: perbaikan tinjauan P08 butir 9: TypeScript menolak db biasa (tsc di CI gagal bila baris berikut tidak lagi galat)
- `main`: perbaikan tinjauan P08 butir 7: karakter format dan kendali C1 ditolak, nomor dinormalkan NFC
- `main`: perbaikan tinjauan P08 butir 14: masukan tidak sah memakai pesan yang sama dengan D(); tanda diperiksa setelah pembulatan
- `main > berkasKlien`: perbaikan tinjauan P08 butir 12: impor dibaca dari isi berkas utuh (termasuk impor bertingkat baris), lalu impor nilai ke @/lib/\* ditelusuri rekursif supaya impor tidak langsung juga diperiksa
- `main > polaTerlarang`: perbaikan tinjauan P10 butir 5: modul bawaan Node lain, impor relatif (dinormalkan ke alias @/), import() dinamis, dan require() ikut diperiksa
- `main > keBerkas`: coba calon berikutnya
- `main`: impor tipe dihapus saat kompilasi

## skrip/uji-serentak-nomor.ts

- `jalur`: Delapan kiriman bersamaan per jenis nomor, lewat aksi aslinya. Penggajian dan setoran PPh 21 hanya diuji di tingkat kunci nomor karena aksinya memang membatasi satu gaji per bulan dan setoran sebesar yang terutang.
- `tanpaKunci`: Memastikan tidak ada berkas di src yang kembali memakai `nomorDokumenBerikutnya` untuk menyimpan dokumen.

## skrip/uji-tinjau-akhir.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `K`: Uji regresi temuan tinjauan akhir (TEMUAN-TINJAU-AKHIR.md, HEAD 0eb4aff). Tiap bagian memakai skenario gagal yang ditemukan peninjau dan memastikan skenario itu kini ditolak.

  1. Alokasi bertanggal mundur tidak boleh memakai biaya yang sudah dialokasikan dokumen bertanggal lebih akhir.
  2. Jurnal biaya asal yang sudah dialokasikan tidak bisa dihapus (jurnal umum, dokumen kas); kartu Integritas menangkap beban tanpa proyek yang negatif.
  3. Barang titipan klien atau nonaktif ditolak server di baris BARU penawaran dan pesanan (permintaan langsung); baris lama di penawaran yang diubah tetap boleh.
  4. Paket aktif tidak boleh memuat komponen titipan atau nonaktif, dari dua arah: mengisi komponen paket aktif, dan menandai titipan atau menonaktifkan item yang jadi komponen paket aktif; mengaktifkan paket berkomponen kotor.
  5. Harga jual dan harga minimum Barang lewat data induk wajib `katalog.kelola`; Gudang tetap bisa mengubah kolom lain.
  6. Jurnal berproyek X yang ditandai proyek Y tidak mengosongkan baris X (tandaiProyek dan trigger jurnal_proyek_ke_baris).

  Data uji berawalan TTA dan dibuang di awal dan akhir.
- `bersihkan > aju`: pengajuan Harga Minimum dari Admin (src/lib/pengajuanPerubahan.ts) beserta log dan notifikasinya
- `main > hariIni`: jurnal umum dan kas keluar selalu bertanggal hari ini, jadi alokasinya juga hari ini
- `main`: dokumen kas hanya ada saat alur persetujuan hidup (mode langsung hanya membuat jurnal KK)
- `main`: tiru data lama yang rusak: kredit beban tanpa proyek langsung lewat catatJurnal (bukan jalur aksi)
- `main > isiBarang`: isian formulir ubah lengkap (bidang kosong = dihapus), harga hanya ikut bila disebut
- `main > isiBarangGudang`: Gudang tidak menerima harga sama sekali (tahap 1 butir 1): formulirnya tanpa isian harga, dan harga apa pun yang terkirim ditolak, termasuk nilai yang sama dengan nilai lama (kalau diterima, Gudang bisa menebak harga lewat galat)
- `main`: Gudang hanya menambah barang (tahap 1 butir 2): mengubah tanpa isian harga pun ditolak
- `main > ajuGdg`: Harga Minimum dari selain Pemilik menjadi pengajuan (keputusan pemilik sesudah panduan Admin); harga jual langsung
- `main`: tiru data lama: kepala A padahal satu baris kosong

## skrip/uji-ukuran-segmen.ts

- `latin1`: Uji ukuran huruf per segmen di KanvasCetak dan sel tabel (sisa P30). Tanpa basis data.

  1. Positif: segmen berukuran lebih kecil diukur dan digambar dengan ukurannya sendiri (lebar lebih sempit, operator Tf di PDF), sejajar pada garis dasar yang sama, tinggi baris tetap dari ukuran dasar, dan tercatat di perekam.
  2. Tidak berubah: teks tanpa ukuran segmen, atau berukuran sama dengan ukuran dasar, menghasilkan PDF, perekam, dan ukuran yang sama persis dengan sebelumnya (tanpa kunci `potongan` di perekam).
  3. Sel tabel: segmen kecil di sel Segmen[] dan sel berbutir, kata yang dipotong per huruf, ukuran tidak sah jatuh ke ukuran dasar, baris tabel tidak lebih tinggi karena segmen kecil.
- `isiAliran`: Isi aliran halaman PDF (yang bisa di-inflate), tanpa tanggal pembuatan.
- `isiAliran`: gambar atau aliran tanpa kompresi
- `operasiTeks`: Pasangan (ukuran Tf, y garis dasar dari Tm) per potongan teks (operator TJ) di aliran konten, berurutan; potongan beruntun berukuran sama digabung.
- `main > wNama`: "Nama " dengan spasi: ukur membuang spasi penutup baris, jadi hitung dari "Nama d" dikurangi "d"
