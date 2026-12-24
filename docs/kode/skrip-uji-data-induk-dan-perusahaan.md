# Catatan kode: skrip uji data induk dan perusahaan

Skrip uji regresi untuk area data induk dan perusahaan. Isinya skenario yang dijaga, angka harapan, dan alasan tiap pemeriksaan.

Berkas yang dibahas:

- `skrip/uji-akses-perusahaan.ts`
- `skrip/uji-beranda-lingkup.ts`
- `skrip/uji-lingkup-halaman.ts`
- `skrip/uji-lingkup-perusahaan.ts`
- `skrip/uji-multi-perusahaan.ts`
- `skrip/uji-perusahaan-aksi.ts`
- `skrip/uji-perusahaan.ts`
- `skrip/uji-pewarisan-perusahaan.ts`
- `skrip/uji-relasi-integrasi.ts`

## skrip/uji-akses-perusahaan.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi, halaman, dan rute di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `AWALAN`: Uji regresi pembatasan akses perusahaan (temuan tinjau T1 no. 1). Pengguna sungguhan "ujiap-bonanova" hanya punya AksesPerusahaan bonanova. Ia tidak boleh membaca dokumen DPRO (perusahaan utama) lewat halaman detail, rute cetak, atau pencarian, dan tidak boleh mengubahnya lewat aksi (setujui, tolak, hapus, konversi, ubah status, dokumen turunan, ubah data induk). Penolakan harus tampil sama dengan data yang tidak ada: notFound di halaman, 404 di rute, dan pesan "tidak ditemukan" di aksi. Untuk dokumen Bonanova semuanya tetap bisa. Sebagai kontrol, pengguna skrip (akses semua) tetap bisa membuka dokumen DPRO yang sama, jadi penolakan di atas memang karena akses, bukan karena data rusak. Data uji berawalan UJIAP dibuat langsung di basis data, lalu dihapus di awal dan akhir.
- `harus404`: Halaman harus memanggil notFound() (digest NEXT_HTTP_ERROR_FALLBACK;404).
- `harusTampil`: Halaman harus tampil tanpa notFound, redirect, atau galat lain.
- `cari`: Teks dan tautan halaman /cari: komponen server dijalankan rekursif; Link dan FormulirAksi (klien) hanya dibaca anaknya.
- `teksPohon`: Semua teks di pohon elemen hasil halaman, termasuk props komponen klien, tanpa menjalankan komponen anak.
- `main`: dokumen DPRO dari seed (semua data seed milik utama)
- `main > barisKasDpro`: jurnal DPRO di akun kas/bank bersama (dari seed), untuk uji penyamaran rekonsiliasi
- `main`: ---------- helper pusat ----------
- `main`: ---------- membaca lewat URL ----------
- `main`: ---------- kebocoran tahap 2 (keputusan user no. 5, temuan tinjau T2 no. 2, 7, 11) ----------
- `main`: notifikasi disaring per akses penerima
- `main`: ---------- pencarian ----------
- `main`: ---------- menulis lewat aksi ----------
- `main`: tidak ada yang berubah di data DPRO
- `main`: dokumen Bonanova tetap bisa diubah pengguna yang sama

## skrip/uji-beranda-lingkup.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil halaman, aksi, dan pustaka di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `PREFIKS`: Uji perbaikan pratinjau beranda (paket DF5):

  - labaRugiKasBulanan, labaRugiKas, saldoAkunPeriode, hitungLabaRugiBulanan, dan periksaSinkron per perusahaan: panggilan lama tanpa parameter baru = gabungan dengan hasil identik, satu perusahaan hanya datanya sendiri, gabungan = jumlah per perusahaan, dan ketidakcocokan per perusahaan terlihat walau gabungan tetap cocok;
  - halaman beranda lingkup satu perusahaan menampilkan tren kas dan Integritas perusahaan itu (juga bagi KASIR walau perusahaan lain punya data) dan rincian Kas & Bank mendahulukan rekening perusahaan itu;
  - tab Tugas Saya per hak (kartu tugas desain, Konten saya, menunggu persetujuan) dan lencana perusahaan pada tindak lanjut CRM di lingkup gabungan;
  - warna lencana log, KartuKpi rata atas, persen margin satu desimal;
  - (P01) kalimat Integritas lama di gabungan dan di instalasi satu perusahaan aktif, lencana Menunggu persetujuan di Konten saya, dan konten yang hanya menunggu penyetuju diurutkan sesudah ide/draf.

  Data uji memakai perusahaan UJL1/UJL2, pengguna ujilingkup-\*, dan kode UJL-\*; semuanya dibersihkan di akhir.
- `render`: Menjalankan komponen server (termasuk async) secara rekursif; mengumpulkan teks, href, dan props GrafikTren.
- `PENANDA_AKHIR_INTEGRITAS`: Penanda akhir panel "Integritas & Sinkronisasi": butir terakhirnya (DB constraint CHECK) selalu tampil dan tidak bergantung pada keadaan buku besar. Dulu penandanya "PostgreSQL 18" di kaki panel, yang sudah dihapus dari beranda.
- `potong`: Bagian teks antara dua penanda (penanda awal termasuk).
- `jumlahTren`: Jumlah per bulan dua hasil tren kas (Decimal).
- `BUTIR`: Butir sinkron dalam bentuk teks untuk dibandingkan dan dijumlahkan.
- `hapusSisa`: Hapus dokumen lewat aksi; kegagalan dicatat lalu dilewati supaya sisa data lain tetap dibersihkan.
- `hapusSisa`: jalankan mengabaikan galat revalidatePath di luar permintaan HTTP (datanya sudah terhapus saat itu)
- `bersihkanDataUji`: Membersihkan sisa data uji dari percobaan yang terputus (pastikan memanggil process.exit, jadi pembersihan akhir bisa terlewat). Dokumen keuangan dikembalikan ke utama lalu dihapus lewat aksi supaya stok dan jurnal ikut dibalik, baru data induk berkode UJL-\* dan perusahaan uji dihapus. Aman dijalankan berulang di basis data yang sama.
- `main`: Bila putaran sebelumnya terhenti di tengah bagian 6, perusahaan standar bisa tertinggal nonaktif; aktifkan lagi lewat SQL (diubahPada tidak tersentuh). Keenamnya aktif sejak migrasi.
- `main`: kalimat Integritas: lama di gabungan dan bila lingkup satu-satunya perusahaan aktif, selain itu menyebut nama perusahaan
- `main > dokKas`: tanpa alur persetujuan (bawaan skrip uji) kas masuk/keluar langsung menjadi jurnal; dokumen kas hanya ada bila alurnya menyala
- `main > pindah`: pindahkan seluruh data uji ke perusahaan satu (aksi lama belum mengisi perusahaan, sama seperti isi-demo)
- `main`: ketidakcocokan per perusahaan: faktur pindah ke utama tetapi jurnalnya tetap di perusahaan satu
- `main`: Tahap 1 butir 6: kartu Integritas & Sinkronisasi tidak lagi di Dashboard; pemeriksaannya di /pengaturan/perusahaan/integritas
- `main > aktifLain`: KASIR di instalasi satu perusahaan: perusahaan aktif lain dinonaktifkan sementara lewat SQL (diubahPada tidak tersentuh), lalu dipulihkan di finally sebelum pemeriksaan (pastikan menghentikan proses bila gagal)
- `main`: Prisma.join menolak daftar kosong; tanpa perusahaan aktif lain, instalasi sudah satu perusahaan sehingga UPDATE dilewati
- `main > kasirBukuBesar`: Tren kas sejak sebelum multi perusahaan dijaga buku-besar.lihat; KASIR bawaan tidak memegangnya, jadi tetap tanpa tren
- `main`: Sejak P13 pesanan pembelian adalah dokumen akar berperusahaan dan barangnya harus milik perusahaan itu, jadi PSB dibuat langsung untuk perusahaan satu (pemilik barang); TB dan FB mewarisinya.
- `main > jurnalUm`: Sejak P23 pesanan dibuat untuk perusahaan satu, SJ dan UM mewarisinya, dan UM memakai kas1 milik perusahaan satu langsung; dokumen dan jurnalnya sudah milik perusahaan satu sebelum pindahLain (yang di sini tidak mengubah apa pun).
- `main`: pesanan pembelian di perusahaan lain dengan penerimaan tetap di perusahaan satu: barang belum ditagih tiap perusahaan tidak cocok
- `main`: Sejak P46 halaman Pemasaran sudah ada dan kartu Tugas Saya menaut ke sana; asersi semula (tanpa tautan sama sekali) diganti pemeriksaan bahwa setiap tautan menuju halaman Pemasaran yang memang ada.
- `main > uS2`: SMM dengan 10 konten menunggu penyetuju bertanggal dekat dan satu ide tanpa tanggal: idenya tetap di 10 baris pertama

## skrip/uji-lingkup-halaman.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil halaman dan pustaka di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `AWALAN`: Uji lingkup perusahaan di halaman P18 dan perbaikan P16 (tinjauan P18 S2, ditambah S1, R1, R2, R3):

  - fungsi murni perusahaanFormulir dan lingkupArsip, juga lewat lingkupPerusahaan untuk perusahaan arsip;
  - Persetujuan per lingkup (utama, perusahaan lain, gabungan): dokumen perusahaan lain tidak tampil di lingkup tunggal, kolom Perusahaan hanya di gabungan, jumlah dokumen menunggu di perusahaan lain mengikuti hak lihat per jenis, dan GUDANG dialihkan;
  - DaftarDokumenKasDraf dengan perusahaanId string, null, dan tidak diisi;
  - Proses Gaji: ?perusahaan= sah, palsu, dan perusahaan arsip di gabungan, diabaikan di lingkup tunggal, lingkup arsip, lingkup utama, karyawan dan akun kas milik satu perusahaan, dan KASIR dialihkan;
  - Aset Tetap Baru di gabungan tidak menawarkan akun milik perusahaan arsip;
  - Rekonsiliasi Kas/Bank di utama: catatan akun bersama hanya bila ada jurnal perusahaan lain, dan nomor jurnal di luar lingkup diberi akhiran kode perusahaan;
  - Mata Uang di utama: petunjuk lingkup hanya bila ada faktur mata uang asing perusahaan lain;
  - periksaKonsistensiTersimpan dengan waktu tiruan: hasil sukses disimpan 60 detik, hasil gagal 20 detik, dan permintaan bersamaan berbagi satu kueri.

  Data uji berawalan UJILH dibuat langsung di basis data, lalu dihapus di awal dan akhir. Faktur seed yang dipinjam untuk kasus Mata Uang dikembalikan di finally.
- `dengan`: Menjalankan fn dengan UJI_PERUSAHAAN dan UJI_PERAN sementara.
- `render`: Menjalankan komponen server secara rekursif dan mengumpulkan teks, judul kolom (th), isian, nilai opsi, dan daftar karyawan yang dikirim ke EditorBarisPenggajian. Komponen klien ber-hook (FormulirAksi, EditorBarisPenggajian) tidak dipanggil: FormulirAksi hanya dirender anaknya, EditorBarisPenggajian dicatat props-nya.
- `digestHalaman`: Halaman harus dialihkan (wajibHak, redirect); mengembalikan digest galat Next.
- `menungguLain`: Angka "Ada {n} dokumen menunggu di perusahaan lain" (0 bila tidak tampil).
- `main > ringkas`: ---------- 1. perusahaanFormulir dan lingkupArsip (murni) ----------
- `main`: lingkup tanpa data perusahaan (id tidak dikenal) tidak dianggap aktif
- `main`: data bersama: perusahaan arsip, akun, karyawan, dokumen
- `main > awal`: ---------- 2. Persetujuan per lingkup ----------
- `main > pKasir`: KASIR tidak punya aset.lihat: aset TAPUSSA tidak ikut dihitung, kas masuk TAPUSSA ikut
- `main > pengguna`: ---------- 3. DaftarDokumenKasDraf ----------
- `main > karyawanT`: ---------- 4. Proses Gaji ----------
- `main`: Proses Gaji berincian hanya memuat karyawan dengan komponen gaji yang disetujui Owner
- `main > aGabungan`: ---------- 5. Aset Tetap Baru: akun perusahaan arsip tidak ditawarkan ----------
- `main > hari`: ---------- 6. Rekonsiliasi Kas/Bank ----------
- `main > PETUNJUK`: ---------- 7. Mata Uang ----------
- `main > klien`: ---------- 8. periksaKonsistensiTersimpan dengan waktu tiruan ----------
- `main > jumlahKueri`: dibaca lewat fungsi supaya TypeScript tidak mempersempit nilainya sesudah pastikan

## skrip/uji-lingkup-perusahaan.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `dengan`: Menjalankan fn dengan UJI_PERUSAHAAN (dan opsional UJI_PERAN) sementara; "semua" = gabungan.
- `kueriBerandaLama`: Salinan PERSIS kueri beranda sebelum multi perusahaan (src/app/(aplikasi)/page.tsx versi dasar, baris 58-77). Menjadi pembanding: lingkup gabungan dan lingkup utama harus menghasilkan data yang sama dengan ini.
- `kanonik`: Bentuk kanonik untuk dibandingkan: larik tanpa urutan diurutkan, kolom tambahan `perusahaan` (lencana) dibuang.
- `angkaKpi`: Angka KPI beranda dari data mentah, rumus sama dengan halaman.
- `main > salinanReset`: prisma/reset.ts memakai salinan lokal (impor perusahaan.ts akan memuat modul Next); isinya harus tetap sama
- `main > lArsip`: D1 §3.2 butir 6: perusahaan arsip yang tersimpan di sesi tetap menjadi lingkup (melihat pembukuan arsip)
- `main`: perusahaan pilihan dihapus → FK SetNull → kembali ke aturan bawaan
- `main > consoleErrorAsli`: jalankanFormulir mencatat galat asli lewat console.error; di bagian ini catatan itu memang diharapkan, jadi diredam
- `main > BATAL`: dalam transaksi yang selalu dibatalkan: penghapusan utama pasti ditolak FK RESTRICT, tapi tetap aman bila tidak

## skrip/uji-multi-perusahaan.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `KODE`: Uji multi perusahaan (P24, D1 §9.1): kasus yang butuh aksi penjualan dan transaksi antar perusahaan.

  - Kasus 5: siklus jual di perusahaan uji UJIMP (PNW, konversi, UM, SJ, FJ, TRM, RJ): dokumen dan jurnal milik perusahaan uji, jatuh tempo dari termin perusahaan uji (30 hari), jurnal FJ bertanda proyek perusahaan uji.
  - Kasus 18 bagian penjualan: rujukan milik perusahaan lain ditolak (gudang SJ, kas TRM, barang dan proyek PSJ).
  - Kasus 14 sampai 17: transaksi antar perusahaan TAGIH dan LUNAS (dua jurnal seimbang, masing-masing di bukunya), penolakan, hapus membalik kedua jurnal; hak KASIR (kasus 32).
  - Kontrak P24 (tinjauan P11 butir 6): cabang akunAntarPerusahaan tanpa pemetaan dan tanpa akun standar (null, saldo nol) di transaksi yang dibatalkan, dan pesan aksi yang menunjuk "Terapkan ke sistem".
  - CatatanGabungan memuat saldo sesudah transaksi uji dan kembali ke awal sesudah dibersihkan.
  - Kasus 24 sampai 28 dengan data lengkap: neraca dan arus kas per perusahaan, gabungan = penjumlahan per akun, periksaSinkron perusahaan uji, utama tidak terpengaruh, periksaKonsistensiPerusahaan nol.
  - Kasus 34: semua dokumen dihapus lewat hapusDokumen, master dan perusahaan uji dihapus; jumlah jurnal, periksaSinkron, dan HakAksesPeran sama dengan awal.

  Data uji berkode UJIMP/UJIUT dan dihapus di awal dan di akhir.
- `GANTI_KODE`: Kode sementara akun standar antar perusahaan saat menguji cabang "akun belum ada" (dipulihkan di finally dan bersihkan).
- `dengan`: Menjalankan fn dengan UJI_PERUSAHAAN (dan opsional UJI_PERAN) sementara; "semua" = gabungan.
- `dalamTxBatal`: Menjalankan fn di dalam transaksi lalu membatalkannya; mengembalikan hasil fn.
- `bersihkan`: Membersihkan sisa data uji (juga sisa putaran yang terhenti), selalu lewat hapusDokumen untuk dokumen berjurnal.
- `bersihkan`: log sisa putaran yang terhenti: CATAT lewat entitasId, HAPUS dari pembersihan ini lewat nomor
- `enamPerbandingan`: Enam perbandingan periksaSinkron (nilai buku besar dan dokumen).
- `main > akhirHari`: jurnal antar perusahaan bertanggal pukul 12.00 waktu lokal (pola prive), jadi saldo dihitung sampai akhir hari ini
- `main`: kasus 18 (bagian penjualan): selagi pesanan masih punya sisa kirim
- `main`: aksi memakai db, jadi kode diganti sementara di luar transaksi lalu dipulihkan di finally (dan di bersihkan)

## skrip/uji-perusahaan-aksi.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server dan halaman di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `KODE`: Uji aksi dan halaman Pengaturan Perusahaan (P19, D1 §3.6, §3.7, §6.1, §6.2, §7.2, §9.1 kasus 20, 21, 33):

  - buatPerusahaan: validasi identitas (kode, nama, email, NPWP, warna, jenis, urutan), kode ganda, baris PengaturanPerusahaan ber-id perusahaan, akun pajak kosong disalin dari baris "default" hanya bila bersama, log;
  - ubahPerusahaan: arsip dan aktifkan (dokumen baru perusahaan arsip ditolak), utama tidak bisa diarsipkan, utama menulis baris "default" (nama ikut, tanpa baris kedua), validasi pajak lama, upsert berkunci idPengaturan untuk perusahaan tanpa baris, kode unik, akun pajak milik perusahaan lain ditolak, akun milik utama di baris default ditolak selama ada perusahaan tanpa pengaturan sendiri, ringkasan log;
  - simpanPengaturanUmum hanya mengubah tahun buku dan wajib persetujuan;
  - pemetaan akun standar dan tambahan menolak akun berpemilik;
  - hak: KASIR ditolak di semua aksi tulis dan halaman; gantiPerusahaanAktif di luar HTTP (kasus 33);
  - hapus perusahaan yang masih dirujuk ditolak 23001 dengan pesan "masih dipakai" (tidak ada aksi hapus fisik);
  - render halaman daftar, ubah (utama dan lain), baru, dan integritas.

  Data uji berkode UJIPA dan UJIPB dihapus di awal dan akhir; baris utama dan "default" dikembalikan.
- `dengan`: Menjalankan fn dengan UJI_PERUSAHAAN dan UJI_PERAN sementara.
- `render`: Menjalankan komponen server secara rekursif dan mengumpulkan teks, tautan, dan isian. FormulirAksi (klien, ber-hook) hanya dirender anaknya.
- `digestHalaman`: Halaman harus dialihkan (wajibHak) atau notFound; mengembalikan digest galat Next.
- `isiPerusahaan`: Isian formulir perusahaan lengkap (semua bidang yang dikirim FormPerusahaan).
- `main > dGudang`: integritas memakai buku-besar.lihat; peran tanpa hak itu dialihkan
- `main > akunUtama`: akun milik utama di baris default tidak disalin ke perusahaan baru (D1 §3.4); diuji dengan menunjuk sementara
- `main > isiUtama`: baris default dipakai perusahaan tanpa pengaturan (U2), jadi akun milik utama ditolak
- `main > halU`: pilihan akun pajak perusahaan U: akun miliknya dan bersama, tanpa akun U2
- `main`: Perbaikan tinjauan P19 (ditambahkan sesudah P19, suite milik P19): temuan 1, 3, 4, 5, dan Pemetaan Akun
- `main`: temuan 5: tautan ke Perusahaan & Pajak hanya untuk pemegang pengaturan.tulis
- `main > queryRawAsli`: temuan 1: galat satu pemeriksaan hanya menandai barisnya
- `main > akunMilikUtama`: temuan 3: selama ada perusahaan tanpa pengaturan, pilihan akun pajak utama hanya akun bersama dan yang tersimpan
- `main > halPemetaan`: Pemetaan Akun: pilihan hanya akun bersama
- `main > namaU`: temuan 4: pesan akun pajak dan PKP menyebut perusahaan dokumen
- `main`: kembalikan baris utama dan default seperti semula

## skrip/uji-perusahaan.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil pustaka dan aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `KODE`: Uji pustaka perusahaan lanjutan (P10): D1 §9.1 kasus 1, 2, 3, 10, 11, kepemilikan akun (pastikanAkunMilik), pengaturan pajak per perusahaan, pilihan kas/karyawan/proyek per perusahaan, status proyek D5 §3.1, PPh Final dan penggajian per perusahaan, faktor DPP keuangan proyek, dan saldo antar perusahaan. Data uji berkode UJIPR dibuat lewat db dan dihapus di awal dan di akhir; periksaSinkron(db) seimbang sebelum dan sesudah.
- `PERIODE_GAJI`: bulan lampau yang tidak dipakai suite lain
- `dengan`: Menjalankan fn dengan UJI_PERUSAHAAN (dan opsional UJI_PERAN) sementara; "semua" = gabungan.
- `hapusJurnalLangsung`: Hapus jurnal langsung beserta barisnya (hanya jurnal buatan uji ini).
- `bersihkanData > gaji`: dokumen lewat hapusDokumen supaya jurnalnya ikut dibalik
- `nomorLog`: Nomor dokumen yang dibuat uji ini; log BUAT/CATAT/HAPUS-nya dihapus di akhir (log lain tidak disentuh).
- `main > data > tahunBuku`: kolom global: harus diabaikan untuk perusahaan selain utama
- `main`: perbaikan tinjauan P10 butir 9: gabungan dengan karyawan yang tidak ada memberi pesan yang sama dengan lingkup lain
- `main > karyawanUBebanUt`: butir 2 dan 10: saat persetujuan menyala, akun beban karyawan milik perusahaan lain ditolak sebelum draf dibuat, dan draf yang lolos berjurnal di perusahaan penggajian saat disetujui lewat setujuiDokumen
- `main > gab1`: perbaikan tinjauan P10 butir 1, 3, dan 4: ringkasan gabungan per perusahaan (halaman Pajak di lingkup gabungan)
- `main`: akun PPh Final milik perusahaan lain ditolak sebelum jurnal dibuat
- `main > akunPendapatan`: butir 4: omzet negatif (retur) perusahaan uji tidak mengurangi PPh Final perusahaan lain
- `main > tahunR1`: tinjauan P12 R1: omzet +1.000.000 di Januari dan -1.000.000 di Februari membuat total setahun nol, tetapi PPh Final Januari tetap 5.000, jadi perusahaan itu harus tampil di Pajak gabungan (kartu gabungan ikut menjumlahnya)
- `samaRingkasan`: Ringkasan pajak sama per bulan: omzet, omzet faktur, PPN, PPh 23, dan catatan PPh Final.

## skrip/uji-pewarisan-perusahaan.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `KODE`: Uji pewarisan perusahaan di aksi lama non-penjualan dan data induk (P13, D1 §3.3-§3.5, §9.1 kasus 4, 6, 7, 8, 9, 18, 19, 23; D5 §3.1, §4.7, §9.1 B2): dokumen akar memakai perusahaan isian atau lingkup, dokumen anak mewarisi induknya, dokumen persediaan memakai pemilik tunggal barang, jurnalnya ikut dokumen, rujukan gudang, akun, barang, dan proyek milik perusahaan lain ditolak, pemilik data induk hanya bisa diganti bila aman, dan validasi isian perusahaan (keputusan orkestrator). Data berkode UJIPW dibuat lewat db atau aksi dan dihapus di awal dan di akhir.
- `PERIODE_GAJI`: bulan lampau yang tidak dipakai suite lain
- `nomorLog`: Nomor dokumen yang dihapus selama uji; log HAPUS-nya dibersihkan di akhir.
- `dengan`: Menjalankan fn dengan UJI_PERUSAHAAN (dan opsional UJI_PERAN) sementara; "semua" = gabungan.
- `dalamTxBatal`: Menjalankan fn di dalam transaksi lalu membatalkannya; mengembalikan hasil fn (data uji tidak tersimpan).
- `hapusSemua`: Hapus dokumen uji lewat hapusDokumen (jalur hapus lama, jurnal dibalik dan stok dipulihkan).
- `bersihkanData`: penggajian yang disetujui dibatalkan lewat jurnal pembalik oleh aplikasi; data uji dibuang fisik
- `bersihkanData`: jurnal manual dan kas langsung yang memakai akun uji
- `main`: termin 30 hari supaya faktur pembelian terbukti memakai pengaturan perusahaan pesanannya
- `main`: draf yang dibuat sebelum perusahaannya diarsipkan tidak bisa disetujui (tinjauan P15 butir 10A)
- `main`: tinjauan P25 R1: barang yang tidak ada atau JASA ditolak dengan pesan lama, bukan galat FK; baris stok tujuan tidak disisipkan
- `main`: tinjauan P13 butir 8: isian perusahaan yang berbeda dari pemilik barang ditolak, bukan diabaikan
- `main`: tinjauan P13 butir 4: barang milik perusahaan arsip tidak bisa dibukukan atau dipindah sampai perusahaannya diaktifkan
- `main > stokPjBr`: tinjauan P17 butir 2: persetujuan PJ dan BR milik perusahaan arsip ditolak, sama seperti PS (posting dijalankan di transaksi yang dibatalkan, jadi stok dokumen yang sudah tercatat tidak berubah)
- `main`: BR dan PJ dihapus lagi sebelum siklus beli: harga rata-rata pembelian berikutnya tidak menimbang barang yang sedang rusak atau dipinjam (perilaku lama stok.ts), jadi sinkron persediaan di bagian 9 hanya bermakna tanpa keduanya
- `main`: tinjauan P13 butir 2: barang baris formulir wajib sama dengan barang baris pesanan
- `main`: dokumen anak tidak membaca lingkup: dibuat di lingkup utama tetap mewarisi pesanan
- `main`: tinjauan P13 butir 6: penerimaan yang ditaut faktur harus milik pesanan faktur itu
- `main > peta`: pemetaan akun global: kolom opsional dipinjam sebentar lalu dipulihkan
- `main`: pengaturan pajak: milik perusahaan uji boleh, milik perusahaan lain ditolak
- `main > pajakDefault`: baris "default" juga berlaku bagi perusahaan tanpa baris pengaturan sendiri
- `main`: akun khusus barang dan karyawan perusahaan lain, serta dokumen kas draf perusahaan lain
- `main > psRuj`: draf penyesuaian stok, draf penggajian, dan aset tetap aktif perusahaan lain (tinjauan P15 butir 1)
- `main > asetRuj`: aset yang sudah disetujui tetapi belum disusutkan: akun bebannya belum ada di jurnal mana pun
- `main`: akun khusus data induk harus milik pemiliknya atau bersama

## skrip/uji-relasi-integrasi.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `AW`: Relasi baru brief integrasi absen: data induk Mitra (7.2), PenugasanProyek (7.1), AksesPerusahaan (7.3), dan Karyawan per perusahaan (7.4). Data uji berawalan UJIREL dan dibersihkan di akhir.
