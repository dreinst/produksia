# Catatan kode: basis data

## prisma/reset.ts

### ID_PERUSAHAAN_STANDAR

Pada `const ID_PERUSAHAAN_STANDAR = ["utama", "tapussa", "smara", "bonanova", "sahara", "nawasena"];`

```text
Enam perusahaan standar dibuat migrasi 20261109160000_lebur_hka dan menjadi nilai bawaan FK, jadi tidak dihapus.
Sengaja salinan lokal, bukan impor ID_PERUSAHAAN_STANDAR dari src/lib/perusahaan.ts: berkas itu memuat otentikasi.ts
beserta next/headers dan next/navigation, sedangkan skrip ini dijalankan lewat tsx tanpa Next. skrip/uji-lingkup-perusahaan.ts
memeriksa isi keduanya tetap sama.
```

### main

Pada `await db.notifikasi.deleteMany();`

```text
---- tabel peleburan HKA (urutan aman FK, diperiksa terhadap basis data) ----
```

Pada `await db.gradeProyek.deleteMany();`

```text
Grade event: grade proyek dihapus, margin per grade kembali ke nilai awal migrasi 20261214090000_grade_event
```

Pada `await db.riwayatHargaItemBiaya.deleteMany();`

```text
Katalog Biaya: riwayat harga merujuk pengajuan, hubungan kategori menahan hapus kategori
```

Pada `await db.perusahaan.deleteMany({ where: { id: { notIn: ID_PERUSAHAAN_STANDAR } } });`

```text
TutupBukuPerusahaan ikut terhapus kaskade dari tutupBuku; FolderBerkas sengaja dipertahankan (folder sistem dari migrasi).
```

## prisma/schema.prisma

### client

Pada `generator client {`

```text
Produksia: skema data (seluruh penamaan dalam bahasa Indonesia)
https://pris.ly/d/prisma-schema
```

### StatusDokumen

Pada `enum StatusDokumen {`

```text
---------- Enum ----------
```

### PeranPengguna > KRU

Pada `KRU`

```text
Kru lapangan (internal): hanya bisa ajukan/ajukan-kembali Peminjaman Barang, menunggu persetujuan Gudang
```

### PeranPengguna > GUEST

Pada `GUEST`

```text
Tamu/pihak luar: sama seperti Kru tapi TANPA Laporan Kerusakan Barang, dan tanpa wajib nomor WhatsApp saat didaftarkan
```

### PeranPengguna > SOSMED

Pada `SOSMED`

```text
Pengelola media sosial (HKA social_media_manager): konten, permintaan dan persetujuan tugas desain
```

### PeranPengguna > IKLAN

Pada `IKLAN`

```text
Pengelola iklan (HKA ads_manager): kampanye iklan Meta, permintaan tugas desain
```

### PeranPengguna > DESAINER

Pada `DESAINER`

```text
Desainer (HKA designer): mengerjakan tugas desain, tanpa membuat atau menyetujui tugas
```

### SumberJurnal > SELISIH_KURS

Pada `SELISIH_KURS`

```text
Penilaian kembali piutang/hutang mata uang asing ke kurs akhir periode (src/lib/selisihKurs.ts)
```

### SumberJurnal > ANTAR_PERUSAHAAN

Pada `ANTAR_PERUSAHAAN`

```text
Jurnal berpasangan transaksi antar perusahaan (model TransaksiAntarPerusahaan); dihapus lewat dokumennya
```

### SumberJurnal > MITRA_PROYEK

Pada `MITRA_PROYEK`

```text
Jurnal dokumen mitra proyek: Talangan Mitra (JU-TLM) dan Pembayaran ke Mitra (JU-BYM), lihat src/lib/keuanganProyek.ts
```

### SumberJurnal > ALOKASI_PROYEK

Pada `ALOKASI_PROYEK`

```text
Jurnal dokumen Alokasi Biaya Proyek (JU-ALB, tahap 3); dihapus atau dibatalkan lewat dokumennya
```

### JenisPenggajian

Pada `enum JenisPenggajian {`

```text
Jenis dokumen Penggajian. GAJI_BULANAN = satu per perusahaan per bulan (kunci unik parsial perusahaanId, bulan,
batalKe). HONOR_EVENT = honor crew satu proyek dari rekap absen (kunci unik parsial proyekId, honorKe, batalKe).
Kedua kunci parsial dibuat lewat SQL migrasi 20261126090000_payroll_gabungan karena Prisma tidak mengenal indeks
unik bersyarat.
```

### StatusPersetujuan

Pada `enum StatusPersetujuan {`

```text
Alur persetujuan dokumen (maker-checker / pemisahan tugas):
DRAFT = baru dibuat, belum masuk buku besar · MENUNGGU = sudah diajukan, menunggu pemeriksa ·
DISETUJUI = jurnalnya sudah dicatat · DITOLAK = dikembalikan ke pembuat dengan catatan.
```

### TahapFoto

Pada `enum TahapFoto {`

```text
Tahap foto bukti pada Peminjaman Barang: saat barang keluar (loading out) atau kembali (loading in)
```

### JenisPerusahaan

Pada `enum JenisPerusahaan {`

```text
Jenis entitas (paritas HKA companies.type: agency | brand | client). Hanya informasi tampilan.
```

### JenisAntarPerusahaan

Pada `enum JenisAntarPerusahaan {`

```text
Arah transaksi antar perusahaan (lihat model TransaksiAntarPerusahaan).
TAGIH = pemberi menanggung/membayarkan sesuatu untuk penerima, timbul piutang (pemberi) dan hutang (penerima) antar perusahaan.
LUNAS = penerima melunasi hutang antar perusahaannya ke pemberi.
```

### TagBerkas

Pada `enum TagBerkas {`

```text
Penanda lampiran (HKA tag reference/output/document). null dibaca REFERENSI.
DOKUMEN = PDF buatan sistem yang disimpan dari halaman cetak (D3).
```

### JenisNotifikasi

Pada `enum JenisNotifikasi {`

```text
Jenis notifikasi dalam aplikasi. Padanan HKA: assignment, status, approval, approval_result,
revision, follow_up, invoice_due. Nilai INFO HKA tidak dipakai pemanggil mana pun, jadi tidak dibawa.
```

### Pengguna

Pada `model Pengguna {`

```text
---------- Pengguna ----------
```

### Pengguna > namaPengguna

Pada `namaPengguna                 String                   @unique`

```text
Identitas masuk (huruf kecil, unik); email hanya kontak opsional
```

### Pengguna > nomorTelepon

Pada `nomorTelepon                 String?`

```text
Wajib untuk semua peran KECUALI GUEST (lihat pastikanNomorTelepon di src/lib/aksi/pengguna.ts).
Format 62... tanpa plus, dipakai untuk kirim template WhatsApp saat peminjaman/kerusakan menunggu konfirmasi.
```

### Pengguna > peranTambahan

Pada `peranTambahan                PeranPengguna[]          @default([])`

```text
Peran tambahan (HKA: banyak peran per pengguna). Hanya SOSMED, IKLAN, DESAINER (dijaga src/lib/aksi/pengguna.ts).
Hak efektif = gabungan peran utama dan tambahan. Logika lama yang membaca `peran` tetap memakai peran utama.
```

### Pengguna > fotoProfil

Pada `fotoProfil                   Foto?`

```text
Foto profil (opsional); satu-satunya bidang profil yang boleh diubah sendiri oleh peran non-Superadmin/Pemilik
```

### Pengguna > ajukanPenawaranPenjualan

Pada `ajukanPenawaranPenjualan     PenawaranPenjualan[]     @relation("AjukanPenawaranPenjualan")`

```text
Relasi balik alur persetujuan: siapa mengajukan / menyetujui / menolak tiap jenis dokumen
```

### Pengguna > catatAntarPerusahaan

Pada `catatAntarPerusahaan TransaksiAntarPerusahaan[] @relation("CatatAntarPerusahaan")`

```text
---- multi perusahaan (D1) ----
```

### Pengguna > unggahBerkas

Pada `unggahBerkas          Berkas[]                    @relation("UnggahBerkas")`

```text
---- platform (D7): berkas, tautan bagi, akses proyek, notifikasi ----
```

### Pengguna > picLead

Pada `picLead                Lead[]          @relation("PicLead")`

```text
---- modul CRM (D4) ----
```

### Pengguna > catatTalanganMitra

Pada `catatTalanganMitra     TalanganMitra[]      @relation("CatatTalanganMitra")`

```text
---- keuangan proyek (D5) ----
```

### Pengguna > kontenSmm

Pada `kontenSmm       Konten[]      @relation("SmmKonten")`

```text
---- modul Pemasaran (D6) ----
```

### Sesi

Pada `model Sesi {`

```text
Sesi login berbasis basis data: cookie hanya menyimpan token acak, yang disimpan di sini dalam bentuk hash.
```

### Sesi > perusahaanAktifId

Pada `perusahaanAktifId String?`

```text
Lingkup perusahaan pilihan pengguna di sesi ini; null = belum memilih (gabungan bila berhak, selain itu utama)
```

### PercobaanMasuk

Pada `model PercobaanMasuk {`

```text
Catatan percobaan masuk yang GAGAL, untuk membatasi laju (anti brute-force/credential-stuffing).
Dikunci per akun DAN per IP; baris lama dibersihkan otomatis saat percobaan baru dicatat.
```

### Perusahaan

Pada `model Perusahaan {`

```text
---------- Perusahaan (multi entitas) ----------
```

Pada `model Perusahaan {`

```text
Satu entitas/badan usaha dengan pembukuan sendiri. id "utama" = D'Production (DPRO): pemilik semua data
sebelum multi perusahaan dan nilai bawaan setiap kolom perusahaanId. Perusahaan utama tidak boleh dinonaktifkan.
id perusahaan standar D'Pro berupa slug tetap (utama, tapussa, smara, bonanova, sahara, nawasena); perusahaan
yang dibuat lewat UI memakai cuid. Tidak ada hapus fisik: arsip = aktif false (relasi Restrict menolak hapus).
```

### Perusahaan > kode

Pada `kode                 String            @unique`

```text
Kode tampilan (lencana, kolom laporan, pemilih): ^[A-Z0-9]{2,12}$, unik. BUKAN bagian nomor cetak.
```

### Perusahaan > nama

Pada `nama                 String`

```text
Nama tampilan, 1-120 karakter
```

### Perusahaan > namaLegal

Pada `namaLegal            String?`

```text
Nama badan hukum (mis. "CV Tapussa Bhallika"); kosong = sama dengan nama
```

### Perusahaan > npwp

Pada `npwp                 String?`

```text
NPWP 15 atau 16 digit (tanda baca boleh); dipakai cetak & SPT
```

### Perusahaan > infoPajak

Pada `infoPajak            String?`

```text
Keterangan pajak bebas (paritas HKA tax_info)
```

### Perusahaan > namaBank

Pada `namaBank             String?`

```text
Rekening bawaan untuk teks cetak (paritas HKA bank_name/bank_account/bank_holder). Bukan akun buku besar.
```

### Perusahaan > penandaTangan

Pada `penandaTangan        String?`

```text
Penanda tangan bawaan dokumen cetak
```

### Perusahaan > warna

Pada `warna                String?`

```text
Warna merek #RRGGBB untuk lencana perusahaan di UI
```

### Perusahaan > aktif

Pada `aktif                Boolean           @default(true)`

```text
false = diarsipkan: tidak bisa dipakai dokumen baru, pembukuannya tetap tampil di laporan
```

### Perusahaan > urutan

Pada `urutan               Int               @default(0)`

```text
Urutan tampil di pemilih dan tabel
```

### Perusahaan > pengaturan

Pada `pengaturan             PengaturanPerusahaan?`

```text
---- multi perusahaan (D1) ----
```

### Perusahaan > berkas

Pada `berkas     Berkas[]`

```text
---- platform (D7) ----
```

### Perusahaan > rencanaTermin

Pada `rencanaTermin              RencanaTermin[]`

```text
---- dokumen penjualan (D2) ----
```

### Perusahaan > kopSurat

Pada `kopSurat KopSurat[]`

```text
---- cetak & kop surat (D3) ----
```

### Perusahaan > lead

Pada `lead         Lead[]`

```text
---- modul CRM (D4) ----
```

### Perusahaan > setoranPph21

Pada `setoranPph21    SetoranPph21[]`

```text
---- keuangan proyek (D5) ----
```

### Perusahaan > konten

Pada `konten              Konten[]`

```text
---- modul Pemasaran (D6) ----
```

### TutupBukuPerusahaan

Pada `model TutupBukuPerusahaan {`

```text
Rincian tutup buku serentak (K4): satu baris per perusahaan yang punya saldo pendapatan/beban di tahun itu,
dengan JU-TUTUP milik perusahaan itu. TutupBuku.tahun tetap unik global (satu kunci tahun untuk semua perusahaan).
```

### TransaksiAntarPerusahaan

Pada `model TransaksiAntarPerusahaan {`

```text
Transaksi antar perusahaan grup (K5): DUA jurnal dalam satu transaksi basis data, satu di buku tiap perusahaan,
masing-masing seimbang. Pengecualian kontrak "satu perusahaanId per dokumen": dokumen ini milik dua perusahaan.
TAGIH: pemberi  Dr Piutang Antar Perusahaan / Cr akunPemberi;  penerima Dr akunPenerima / Cr Hutang Antar Perusahaan.
LUNAS: penerima Dr Hutang Antar Perusahaan / Cr akunPenerima;  pemberi  Dr akunPemberi / Cr Piutang Antar Perusahaan.
```

### TransaksiAntarPerusahaan > nomor

Pada `nomor            String               @unique`

```text
"AP-YYYY-NNNN" (nomorDokumenBerikutnya)
```

### TransaksiAntarPerusahaan > pemberiId

Pada `pemberiId        String`

```text
Perusahaan yang memegang piutang antar perusahaan
```

### TransaksiAntarPerusahaan > penerimaId

Pada `penerimaId       String`

```text
Perusahaan yang memegang hutang antar perusahaan
```

### TransaksiAntarPerusahaan > akunPemberiId

Pada `akunPemberiId    String`

```text
Akun lawan di buku pemberi (TAGIH: dikredit, mis. Kas pemberi; LUNAS: didebit, mis. Kas pemberi)
```

### TransaksiAntarPerusahaan > akunPenerimaId

Pada `akunPenerimaId   String`

```text
Akun lawan di buku penerima (TAGIH: didebit, mis. Beban/Aset/Hutang Usaha; LUNAS: dikredit, mis. Kas penerima)
```

### MataUang

Pada `model MataUang {`

```text
---------- Mata uang & kurs ----------
```

Pada `model MataUang {`

```text
Mata uang transaksi. IDR adalah mata uang fungsional (mata uang pelaporan): seluruh buku besar
tetap dicatat dalam IDR, mata uang asing hanya melekat pada dokumen dan saldo piutang/hutangnya.
```

### MataUang > kode

Pada `kode       String   @unique`

```text
Kode ISO 4217, mis. IDR, USD, EUR, SGD
```

### MataUang > desimal

Pada `desimal    Int      @default(2)`

```text
Jumlah angka desimal yang lazim (IDR 0, USD 2, JPY 0)
```

### MataUang > fungsional

Pada `fungsional Boolean  @default(false)`

```text
Mata uang fungsional/pelaporan (IDR); tepat satu baris bernilai true dan kursnya selalu 1
```

### KursMataUang

Pada `model KursMataUang {`

```text
Riwayat kurs terhadap IDR: 1 unit mata uang = `kurs` rupiah pada `tanggal`.
Dokumen menyimpan kurs yang dipakai (snapshot), jadi jurnal lama tidak berubah saat kurs baru dimasukkan.
```

### Departemen

Pada `model Departemen {`

```text
---------- Data induk ----------
```

### Karyawan > penggunaId

Pada `penggunaId       String?`

```text
Akun login karyawan ini. Satu pengguna boleh menjadi karyawan di beberapa perusahaan, paling banyak satu
baris per perusahaan (@@unique penggunaId + perusahaanId).
```

### Karyawan > jabatan

Pada `jabatan          String?`

```text
Siklus SDM: data kepegawaian dan komponen gaji bulanan bawaan (bisa disesuaikan per baris saat Proses Gaji)
```

### Karyawan > status

Pada `status           String            @default("AKTIF")`

```text
AKTIF | NONAKTIF
```

### Karyawan > akunBebanId

Pada `akunBebanId      String?`

```text
Akun beban khusus karyawan ini (mis. Upah Harian/Honor Volunteer alih-alih Gaji Pokok); kosong = pemetaan tambahan "bebanGaji"
```

### Karyawan > jenis

Pada `jenis                    JenisKaryawan         @default(INHOUSE)`

```text
Jenis hubungan kerja: INHOUSE (staf, gaji bulanan) atau FREELANCE (crew lepas, honor per event)
```

### Karyawan > statusPtkp

Pada `statusPtkp               String?`

```text
Status PTKP untuk PPh 21 (TK/0 sampai TK/3, K/0 sampai K/3, K/I/0 sampai K/I/3); daftar di src/lib/karyawan.ts
```

### Karyawan > nik

Pada `nik                      String?`

```text
NIK KTP 16 digit
```

### Karyawan > npwp

Pada `npwp                     String?`

```text
NPWP 15 atau 16 digit (tanpa tanda baca)
```

### Karyawan > telepon

Pada `telepon                  String?`

```text
Nomor HP format 62xxxxxxxxxx
```

### Karyawan > bankNama

Pada `bankNama                 String?`

```text
Rekening pembayaran gaji atau honor. Hanya tampil bagi pemegang hak SDM (sdm.lihat).
```

### Karyawan > rekeningPerluVerifikasi

Pada `rekeningPerluVerifikasi  Boolean               @default(false)`

```text
true sesudah rekening (nomor, bank, atau atas nama) berubah dari sumber mana pun; pelunasan honor dan gaji
ditolak sampai SDM lain memverifikasi (temuan tinjau T2 no. 4). Riwayat di LogRekeningKaryawan.
```

### Karyawan > rekeningDiubahOlehId

Pada `rekeningDiubahOlehId     String?`

```text
Pengguna yang terakhir mengubah rekening (kosong bila dari dproabsent); pemverifikasi tidak boleh orang ini
```

### Karyawan > absenUserId

Pada `absenUserId              Int?                  @unique`

```text
Id User di dproabsent (absen.dpro.events); kunci sinkron crew. Diisi impor atau integrasi, bukan formulir.
```

### Karyawan > perusahaanId

Pada `perusahaanId    String           @default("utama")`

```text
Pemilik data (lihat model Perusahaan); dipilih wajib di formulir data induk
```

### Karyawan > komponenGaji

Pada `komponenGaji    KomponenGaji[]`

```text
Riwayat komponen gaji berversi (lihat KomponenGaji)
```

### Karyawan > kasbon

Pada `kasbon          DokumenKas[]`

```text
Kas keluar/masuk kasbon (DokumenKas dengan akun lawan 1-1700 Piutang Lain-lain)
```

### PenugasanProyek

Pada `model PenugasanProyek {`

```text
Penugasan karyawan (crew atau staf) ke proyek: M:N Karyawan dan Proyek. Karyawan perusahaan utama boleh ditugaskan
ke proyek perusahaan lain; biayanya ditagih antar perusahaan. Honor di sini rencana, bukan jurnal.
```

### PenugasanProyek > peran

Pada `peran      String`

```text
Peran di proyek ini, mis. Crew, Kapten, Operator Sound (1-60 karakter)
```

### PenugasanProyek > honor

Pada `honor      Decimal?  @db.Decimal(18, 2)`

```text
Honor yang disepakati untuk penugasan ini (rupiah); kosong = mengikuti tarif
```

### TautanAcaraAbsen

Pada `model TautanAcaraAbsen {`

```text
Tautan acara di dproabsent ke Proyek. Satu Proyek boleh punya beberapa acara absen (loading, hari H). nama, mulai,
selesai salinan dari absen saat ditautkan (penulisnya integrasi absen). caraCocok mencatat asal tautan:
KUAT (cocok otomatis), DIPERIKSA (diputuskan manual), BARU (Proyek dibuat dari absen), INTEGRASI (dikirim absen).
```

### TautanAcaraAbsen > proyekId

Pada `proyekId     String?`

```text
Kosong = tautan dilepas dari absen (PUT acara-absen dengan proyekId null); baris tetap disimpan sebagai jejak.
```

### ArsipHonorLama

Pada `model ArsipHonorLama {`

```text
Arsip honor crew lama dari aplikasi dproduction (tabel Assignment), hanya catatan baca. Status selalu NONAKTIF dan
tanpa jurnal karena sudah lewat pembukuan. Tidak ada aksi aplikasi yang menulis tabel ini; isinya dari skrip impor.
```

### ArsipHonorLama > sumberEventId

Pada `sumberEventId Int`

```text
Id WorkspaceEvent dan Crew di dproduction
```

### ArsipHonorLama > caraTaut

Pada `caraTaut      String?`

```text
Cara karyawan dan proyek ditautkan saat impor (mis. "karyawan:legacyId proyek:tanggal+nama")
```

### Mitra

Pada `model Mitra {`

```text
Data induk mitra bagi hasil. MitraProyek menaut ke sini supaya satu mitra di banyak proyek tetap satu identitas.
namaKunci = nama huruf kecil dengan spasi dirapikan, dipakai mencegah dobel ("PT ABC" dan "pt  abc" satu mitra).
```

### AksesPerusahaan

Pada `model AksesPerusahaan {`

```text
Akses pengguna ke perusahaan (M:N). Pengguna tanpa baris sama sekali dianggap boleh semua perusahaan (perilaku
sebelum tabel ini ada). Lingkup "Semua perusahaan" hanya bagi yang punya akses ke semua perusahaan.
```

### Pelanggan > namaKontak

Pada `namaKontak String?`

```text
Nama orang yang dihubungi (konversi lead, cetak dokumen). Kolom bersama CRM (D4) dan dokumen penjualan (D2).
```

### Pelanggan > email

Pada `email      String?`

```text
Email kontak pelanggan. Kolom bersama CRM (D4) dan dokumen penjualan (D2).
```

### Pelanggan > mataUangId

Pada `mataUangId String?`

```text
Mata uang transaksi bawaan pelanggan (kosong = IDR / mata uang fungsional)
```

### Pelanggan > lead

Pada `lead Lead[]`

```text
---- modul CRM (D4) ----
```

### Pemasok > mataUangId

Pada `mataUangId String?`

```text
Mata uang transaksi bawaan pemasok (kosong = IDR / mata uang fungsional)
```

### Pemasok > usaha

Pada `usaha       String?`

```text
Nama usaha atau vendor asal orang yang dihubungi; ikut dicari di halaman Pemasok
```

### Pemasok > kontak

Pada `kontak      String?`

```text
Orang yang dihubungi di pemasok ini; ikut dicari di halaman Pemasok
```

### Pemasok > bidang

Pada `bidang      String?`

```text
Bidang usaha, dipisah koma (mis. "LED, lighting"); ikut dicari di halaman Pemasok
```

### Pemasok > jumlahAcara

Pada `jumlahAcara Int?`

```text
Jumlah acara di tahunAcara menurut RAB. RAB adalah rencana, jadi belum tentu semuanya dipakai. null = belum dihitung
```

### AliasPemasok

Pada `model AliasPemasok {`

```text
Nama lain pemasok: ejaan asli di RAB dan nama kembar yang sudah disatukan (skrip/satukan-pemasok.ts). `kunci` = nama
huruf kecil dengan spasi dirapikan (kunciNamaPemasok), unik supaya satu nama hanya merujuk satu pemasok.
```

### PenyatuanPemasok

Pada `model PenyatuanPemasok {`

```text
Keadaan sebelum tiap penyatuan pemasok, dipakai skrip/satukan-pemasok.ts --batal. `isi` bisa memuat NET, jadi tidak
boleh dibaca halaman mana pun.
```

### PesananWaPemasok

Pada `model PesananWaPemasok {`

```text
Pesanan ke vendor dari WhatsApp (skrip/impor-pesanan-wa.ts). Berasal dari chat pribadi, jadi hanya untuk Superadmin dan
Pemilik (hak grade-event.kelola). Semua baris satu `chat` dalam satu `periode` diganti sekaligus tiap impor.
```

### PesananWaPemasok > chat

Pada `chat          String`

```text
Hash chat dari bot, bukan nomor telepon
```

### PesananWaPemasok > vendor

Pada `vendor        String`

```text
Nama resmi vendor, atau nama kontak bila diSheet = false
```

### Proyek

Pada `model Proyek {`

```text
Proyek = event/pekerjaan: dimensi transaksi untuk Laba Rugi per event dan Rekonsiliasi Event (LPJ)
```

### Proyek > nilaiKontrak

Pada `nilaiKontrak   Decimal?   @db.Decimal(18, 2)`

```text
Nilai proposal/kontrak yang disetujui klien dan anggaran biaya, pembanding realisasi di LPJ
```

### Proyek > warna

Pada `warna          String?`

```text
Warna lencana proyek, format #rrggbb huruf kecil (HKA color). Kosong = abu-abu bawaan (#71717a)
```

### Proyek > namaKlien

Pada `namaKlien      String?`

```text
Nama klien teks bebas (HKA client_name, ≤160). Dipakai bila pelangganId kosong
```

### Proyek > diubahPada

Pada `diubahPada     DateTime   @default(now()) @updatedAt`

```text
Waktu perubahan terakhir, untuk GET /api/integrasi/v1/proyek?diubahSejak=
```

### Proyek > perusahaanId

Pada `perusahaanId String     @default("utama")`

```text
Pemilik data (lihat model Perusahaan); dipilih wajib di formulir data induk
```

### Proyek > antarSebagaiProyekPemberi

Pada `antarSebagaiProyekPemberi  TransaksiAntarPerusahaan[] @relation("ProyekPemberiAntarPerusahaan")`

```text
---- multi perusahaan (D1) ----
```

### Proyek > berkas

Pada `berkas      Berkas[]`

```text
---- platform (D7) ----
```

### Proyek > barisAnggaran

Pada `barisAnggaran   BarisAnggaranProyek[]`

```text
---- keuangan proyek (D5) ----
```

### Proyek > grade

Pada `grade           GradeProyek?`

```text
Grade event (A sampai D) proyek ini, di tabel terpisah supaya tidak ikut terbaca kueri Proyek tanpa select
```

### Proyek > konten

Pada `konten      Konten[]`

```text
---- modul Pemasaran (D6) ----
```

### Gudang > perusahaanId

Pada `perusahaanId String?`

```text
Pemilik gudang (opsional). null = gudang fisik bersama, boleh menyimpan barang milik beberapa perusahaan.
Terisi = hanya dokumen perusahaan itu. Kepemilikan stok ditentukan Barang.perusahaanId, bukan gudang.
```

### KelompokBarang > urutan

Pada `urutan  Int              @default(0)`

```text
Katalog harga: urutan tampil di antara saudara dan status aktif (nonaktif = tidak ditawarkan di pemilih dokumen)
```

### Barang > hargaMinimum

Pada `hargaMinimum Decimal         @default(0) @db.Decimal(18, 2)`

```text
Batas bawah harga saat nego dengan klien (0 = tanpa batas)
```

### Barang > deskripsi

Pada `deskripsi    String?`

```text
deskripsi katalog; hanya isian awal deskripsi baris dokumen penjualan (≤ 3000)
```

### Barang > perusahaanId

Pada `perusahaanId String?     @default("utama")`

```text
Pemilik barang. BARANG (stok) WAJIB terisi (CHECK DB Barang_barang_wajib_milik_perusahaan) sehingga harga pokok
rata-rata satu barang hanya memuat stok satu perusahaan dan src/lib/stok.ts tidak berubah (K3).
JASA boleh null = jasa bersama. Bawaan "utama" supaya create lama tanpa isian tetap sah.
```

### Barang > akunPendapatanId

Pada `akunPendapatanId String?`

```text
Akun khusus per barang (opsional; kosong = pakai PemetaanAkun)
```

### Barang > akunBebanId

Pada `akunBebanId      String?`

```text
Untuk JASA yang dibeli: beban yang didebit saat Faktur Pembelian
```

### Barang > satuanDurasi

Pada `satuanDurasi         String?`

```text
---- katalog harga (model tambahan di blok "Katalog harga" akhir berkas) ----
satuan durasi tampil di proposal (mis. "Event", "Day"); isian awal satuan frekuensi baris dokumen mode event
```

### Barang > aktif

Pada `aktif                Boolean               @default(true)`

```text
nonaktif = tidak ditawarkan lagi di pemilih dokumen penjualan; dokumen lama tetap utuh
```

### Barang > urutan

Pada `urutan               Int                   @default(0)`

```text
urutan di dalam kategori katalog
```

### Barang > sumber

Pada `sumber               String?`

```text
asal data, mis. nomor proposal sumber impor
```

### Barang > hargaBelumDitetapkan

Pada `hargaBelumDitetapkan Boolean               @default(false)`

```text
harga katalog belum ditetapkan (harga jual 0 bukan harga sungguhan)
```

### Barang > titipanKlien

Pada `titipanKlien         Boolean               @default(false)`

```text
titipan atau milik klien (hadiah uang, voucher, honor juri), bukan produk DPRO: selalu nonaktif di katalog
```

### Barang > keteranganSumber

Pada `keteranganSumber     String?`

```text
keterangan asal data, mis. nama baris di proposal sumber dan catatan selisihnya
```

### PenawaranPenjualan

Pada `model PenawaranPenjualan {`

```text
---------- Siklus Penjualan ----------
```

### PenawaranPenjualan > perusahaanId

Pada `perusahaanId String     @default("utama")`

```text
Pemilik pembukuan (lihat model Perusahaan). Dokumen anak mewarisi induknya; jurnal mewarisi dokumennya.
```

### PenawaranPenjualan > statusPersetujuan

Pada `statusPersetujuan StatusPersetujuan         @default(DRAFT)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts
```

### PenawaranPenjualan > mode

Pada `mode                ModeDokumen     @default(STANDAR)`

```text
--- D2: mode event, diskon, fee, PPN tampilan ---
```

### PenawaranPenjualan > tanggalEvent

Pada `tanggalEvent        String?`

```text
teks tampilan bebas, mis. "27-30 Agustus 2026"; kosong = rentang tanggal proyek saat dicetak
```

### PenawaranPenjualan > nilaiDiskon

Pada `nilaiDiskon         Decimal         @default(0) @db.Decimal(18, 2)`

```text
isian pengguna: rupiah (NOMINAL) atau persen (PERSEN)
```

### PenawaranPenjualan > diskon

Pada `diskon              Decimal         @default(0) @db.Decimal(18, 2)`

```text
hasil hitung (rupiah)
```

### PenawaranPenjualan > fee

Pada `fee                 Decimal         @default(0) @db.Decimal(18, 2)`

```text
management fee hasil hitung (rupiah); total = Σ nilai baris − diskon + fee (tanpa PPN, sama seperti sebelumnya)
```

### PenawaranPenjualan > ppnPersen

Pada `ppnPersen           Decimal         @default(0) @db.Decimal(5, 2)`

```text
tarif PPN untuk tampilan dan nilai termin termasuk PPN (0 bila non-PKP); tidak masuk total
```

### PenawaranPenjualan > nilaiAddOn

Pada `nilaiAddOn          Decimal?        @db.Decimal(18, 2)`

```text
ADD ON proposal D'Pro: informatif, TIDAK masuk total, termin, DP, maupun jurnal
```

### PenawaranPenjualan > judulCetak

Pada `judulCetak          String?`

```text
--- D2: teks surat & cetak (tidak pernah dibaca jurnal) ---
```

### PenawaranPenjualan > kepada

Pada `kepada              String?`

```text
nama/kontak/alamat tujuan di cetakan; kosong = data induk pelanggan saat dicetak
```

### PenawaranPenjualan > leadId

Pada `leadId              String?`

```text
Lead CRM asal penawaran (opsional). Lead hanya diarsipkan, jadi SetNull hanya terjadi saat reset/uji.
```

### PenawaranPenjualan > barisAnggaranProyek

Pada `barisAnggaranProyek BarisAnggaranProyek[] @relation("SumberPenawaranAnggaran")`

```text
---- keuangan proyek (D5) ----
```

### BarisPenawaranPenjualan > frekuensi

Pada `frekuensi       Decimal @default(1) @db.Decimal(18, 2)`

```text
frekuensi mode event (malam/hari/kali). Hanya mengalikan nilai uang; TIDAK PERNAH kuantitas stok, SJ, atau HPP
```

### BarisPenawaranPenjualan > bagian

Pada `bagian          String?`

```text
seksi baris (mode event); baris berurutan dengan seksi sama dicetak di bawah satu judul
```

### BarisPenawaranPenjualan > nama

Pada `nama            String?`

```text
nama tampil; kosong = Barang.nama. Baris bebas memakai Barang sistem JASA-LAIN dengan nama di sini
```

### BarisPenawaranPenjualan > deskripsi

Pada `deskripsi       String?`

```text
satu poin per baris: "- " butir, "-- " sub-butir, **tebal** (src/lib/teksBerbutir.ts)
```

### BarisPenawaranPenjualan > satuan

Pada `satuan          String?`

```text
satuan tampil; kosong = Barang.satuan
```

### BarisPenawaranPenjualan > keterangan

Pada `keterangan      String?`

```text
kolom "Keterangan" proposal D'Pro
```

### PesananPenjualan > perusahaanId

Pada `perusahaanId String     @default("utama")`

```text
Pemilik pembukuan (lihat model Perusahaan). Dokumen anak mewarisi induknya; jurnal mewarisi dokumennya.
```

### PesananPenjualan > statusPersetujuan

Pada `statusPersetujuan StatusPersetujuan       @default(DRAFT)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts
```

### PesananPenjualan > mode

Pada `mode             ModeDokumen     @default(STANDAR)`

```text
--- D2: mode event, diskon, fee, teks surat ---
```

### PesananPenjualan > kepada

Pada `kepada           String?`

```text
nama/kontak/alamat tujuan di cetakan; kosong = data induk pelanggan saat dicetak
```

### PesananPenjualan > leadId

Pada `leadId           String?`

```text
Lead CRM asal (disalin dari penawaran saat konversi)
```

### PesananPenjualan > barisAnggaranProyek

Pada `barisAnggaranProyek BarisAnggaranProyek[] @relation("SumberPesananAnggaran")`

```text
---- keuangan proyek (D5) ----
```

### BarisPesananPenjualan > frekuensi

Pada `frekuensi       Decimal @default(1) @db.Decimal(18, 2)`

```text
frekuensi mode event (malam/hari/kali). Hanya mengalikan nilai uang; TIDAK PERNAH kuantitas stok, SJ, atau HPP
```

### BarisPesananPenjualan > bagian

Pada `bagian          String?`

```text
seksi baris (mode event); baris berurutan dengan seksi sama dicetak di bawah satu judul
```

### BarisPesananPenjualan > nama

Pada `nama            String?`

```text
nama tampil; kosong = Barang.nama. Baris bebas memakai Barang sistem JASA-LAIN dengan nama di sini
```

### BarisPesananPenjualan > deskripsi

Pada `deskripsi       String?`

```text
satu poin per baris: "- " butir, "-- " sub-butir, **tebal** (src/lib/teksBerbutir.ts)
```

### BarisPesananPenjualan > satuan

Pada `satuan          String?`

```text
satuan tampil; kosong = Barang.satuan
```

### BarisPesananPenjualan > keterangan

Pada `keterangan      String?`

```text
kolom "Keterangan" proposal D'Pro
```

### PengirimanPesanan > perusahaanId

Pada `perusahaanId String     @default("utama")`

```text
Pemilik pembukuan (lihat model Perusahaan). Dokumen anak mewarisi induknya; jurnal mewarisi dokumennya.
```

### PengirimanPesanan > statusPersetujuan

Pada `statusPersetujuan StatusPersetujuan @default(DRAFT)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts
```

### BarisPengiriman > hargaPokok

Pada `hargaPokok     Decimal               @default(0) @db.Decimal(18, 2)`

```text
harga pokok rata-rata saat barang keluar (menilai akun Barang Terkirim Belum Ditagih)
```

### BarisPengiriman > jumlahDifaktur

Pada `jumlahDifaktur Decimal               @default(0) @db.Decimal(18, 2)`

```text
bagian dari baris ini yang sudah dikonsumsi Faktur Penjualan (HPP sudah diakui)
```

### KonsumsiSuratJalan

Pada `model KonsumsiSuratJalan {`

```text
Catatan baris SJ yang dikonsumsi satu baris faktur penjualan (jumlah dan nilai transitnya), ditulis buatFaktur.
Hapus faktur membalik persis catatan ini, termasuk konsumsi lintas baris pesanan (SJ yatim). Faktur yang dibuat
sebelum tabel ini ada (`FakturPenjualan.konsumsiSjTercatat` = false) dibalik dengan cara lama per barang.
```

### KonsumsiSuratJalan > nilaiTransit

Pada `nilaiTransit      Decimal              @db.Decimal(18, 2)`

```text
jumlah x harga pokok baris SJ; jumlah per baris faktur = BarisFakturPenjualan.nilaiTransit
```

### FakturPenjualan > diskon

Pada `diskon            Decimal             @default(0) @db.Decimal(18, 2)`

```text
Diskon faktur dalam rupiah (kontra-pendapatan, akun Diskon Penjualan); dpp = Σ baris − diskon + fee
```

### FakturPenjualan > dpp

Pada `dpp               Decimal             @default(0) @db.Decimal(18, 2)`

```text
Dasar pengenaan pajak (Σ baris − diskon + fee) dan PPN; total = dpp + ppn
```

### FakturPenjualan > uangMuka

Pada `uangMuka          Decimal             @default(0) @db.Decimal(18, 2)`

```text
Uang muka pelanggan (DP pesanan) yang dipakai mengurangi piutang faktur ini
```

### FakturPenjualan > mataUangId

Pada `mataUangId        String?             @map("mataUangId")`

```text
Mata uang transaksi (kosong = IDR). `kurs` = kurs ke IDR yang dipakai saat dokumen dibuat (snapshot),
`nilaiAsli` = nilai total dalam mata uang transaksi. Kolom uang lain (total/dpp/ppn/diskon) selalu IDR.
```

### FakturPenjualan > kursRevaluasi

Pada `kursRevaluasi     Decimal?            @db.Decimal(18, 6)`

```text
Kurs yang saldo terbukanya saat ini dibawa di buku besar. Kosong = masih kurs dokumen (`kurs`).
Diisi penilaian kembali (src/lib/selisihKurs.ts) supaya penilaian berikutnya hanya mencatat
selisih sejak penilaian terakhir, bukan menghitung ulang dari kurs asli (idempoten).
```

### FakturPenjualan > konsumsiSjTercatat

Pada `konsumsiSjTercatat Boolean @default(false)`

```text
true = konsumsi SJ faktur ini tercatat lengkap di KonsumsiSuratJalan (buatFaktur sejak tabel itu ada), termasuk
faktur yang tidak mengonsumsi SJ sama sekali. false = faktur lama; hapus faktur memakai pembalikan kode lama.
```

### FakturPenjualan > perusahaanId

Pada `perusahaanId String     @default("utama")`

```text
Pemilik pembukuan (lihat model Perusahaan). Dokumen anak mewarisi induknya; jurnal mewarisi dokumennya.
```

### FakturPenjualan > statusPersetujuan

Pada `statusPersetujuan StatusPersetujuan      @default(DRAFT)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts
```

### FakturPenjualan > dibuatOlehId

Pada `dibuatOlehId      String?`

```text
Pengguna pembuat draf (temuan tinjau T2 no. 10): tidak boleh menyetujui dokumen ini. Null untuk dokumen lama dan skrip.
```

### FakturPenjualan > mode

Pada `mode             ModeDokumen   @default(STANDAR)`

```text
--- D2: mode event, diskon, fee, teks surat & cetak ---
```

### FakturPenjualan > jenisDiskon

Pada `jenisDiskon      JenisNilai    @default(NOMINAL)`

```text
informasi cetak cara hitung diskon; nilai rupiahnya tetap di kolom `diskon` lama
```

### FakturPenjualan > jenisFee

Pada `jenisFee         JenisNilai    @default(PERSEN)`

```text
diwarisi dari pesanan (server), tidak dari formulir
```

### FakturPenjualan > fee

Pada `fee              Decimal       @default(0) @db.Decimal(18, 2)`

```text
management fee faktur ini (rupiah); masuk dpp; dijurnal Cr akun fee
```

### FakturPenjualan > kepada

Pada `kepada           String?`

```text
nama/kontak/alamat tujuan di cetakan; kosong = data induk pelanggan saat dicetak
```

### BarisFakturPenjualan > nilaiTransit

Pada `nilaiTransit Decimal         @default(0) @db.Decimal(18, 2)`

```text
Nilai "Barang Terkirim Belum Ditagih" yang dikonsumsi baris ini saat faktur dibuat (surat jalan
mendahului faktur). Disimpan karena jurnal HPP baru dicatat saat faktur DISETUJUI, sedangkan
konsumsi baris surat jalannya sudah terjadi saat draf dibuat.
```

### BarisFakturPenjualan > frekuensi

Pada `frekuensi       Decimal                @default(1) @db.Decimal(18, 2)`

```text
frekuensi mode event (malam/hari/kali). Hanya mengalikan nilai uang; TIDAK PERNAH kuantitas stok, SJ, atau HPP
```

### BarisFakturPenjualan > bagian

Pada `bagian          String?`

```text
seksi baris (mode event); baris berurutan dengan seksi sama dicetak di bawah satu judul
```

### BarisFakturPenjualan > nama

Pada `nama            String?`

```text
nama tampil; kosong = Barang.nama. Baris bebas memakai Barang sistem JASA-LAIN dengan nama di sini
```

### BarisFakturPenjualan > deskripsi

Pada `deskripsi       String?`

```text
satu poin per baris: "- " butir, "-- " sub-butir, **tebal** (src/lib/teksBerbutir.ts)
```

### BarisFakturPenjualan > satuan

Pada `satuan          String?`

```text
satuan tampil; kosong = Barang.satuan
```

### BarisFakturPenjualan > keterangan

Pada `keterangan      String?`

```text
kolom "Keterangan" proposal D'Pro
```

### BarisFakturPenjualan > barisPesananId

Pada `barisPesananId  String?`

```text
baris pesanan yang ditagih baris ini. Null untuk baris lama yang barangnya ganda di pesanan (cadangan per barangId)
```

### UangMukaPelanggan > jumlah

Pada `jumlah        Decimal          @db.Decimal(18, 2)`

```text
DP yang diterima; jumlahDipakai = bagian yang sudah mengurangi faktur
```

### UangMukaPelanggan > perusahaanId

Pada `perusahaanId String     @default("utama")`

```text
Pemilik pembukuan (lihat model Perusahaan). Dokumen anak mewarisi induknya; jurnal mewarisi dokumennya.
```

### UangMukaPelanggan > statusPersetujuan

Pada `statusPersetujuan StatusPersetujuan   @default(DRAFT)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts
```

### UangMukaPelanggan > rencanaTerminId

Pada `rencanaTerminId String?`

```text
--- D2: termin dan kuitansi DP ---
butir rencana termin yang dibayar (opsional); hanya tautan, jurnal UM tidak berubah
```

### PemakaianUangMuka

Pada `model PemakaianUangMuka {`

```text
Jejak DP mana yang dipakai faktur mana (dibalik saat faktur dihapus)
```

### PenerimaanPenjualan > potonganPajak

Pada `potonganPajak     Decimal           @default(0) @db.Decimal(18, 2)`

```text
PPh 23 yang dipotong pelanggan (mengurangi piutang, dicatat sebagai pajak dibayar dimuka)
```

### PenerimaanPenjualan > mataUangId

Pada `mataUangId        String?`

```text
Mata uang & kurs saat uang diterima (informasional; `jumlah` tetap IDR)
```

### PenerimaanPenjualan > statusPersetujuan

Pada `statusPersetujuan StatusPersetujuan @default(DRAFT)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts
```

### PenerimaanPenjualan > perusahaanId

Pada `perusahaanId String     @default("utama")`

```text
Pemilik pembukuan (lihat model Perusahaan). Dokumen anak mewarisi induknya; jurnal mewarisi dokumennya.
```

### PenerimaanPenjualan > nomorCetak

Pada `nomorCetak String?`

```text
--- D2: kuitansi ---
```

### PenerimaanPenjualan > terimaDari

Pada `terimaDari String?`

```text
"Telah terima dari"; kosong = nama pelanggan
```

### PenerimaanPenjualan > keperluan

Pada `keperluan  String?`

```text
"Digunakan untuk" (≤ 300, maks 2 baris cetak); kosong = teks otomatis
```

### ReturPenjualan > diskon

Pada `diskon   Decimal         @default(0) @db.Decimal(18, 2)`

```text
Bagian diskon faktur yang ikut dibalik (prorata nilai baris yang diretur); dpp = Σ baris − diskon + fee
```

### ReturPenjualan > fee

Pada `fee      Decimal         @default(0) @db.Decimal(18, 2)`

```text
bagian management fee faktur yang ikut dibalik (prorata nilai baris yang diretur); dpp = Σ baris − diskon + fee
```

### ReturPenjualan > perusahaanId

Pada `perusahaanId String     @default("utama")`

```text
Pemilik pembukuan (lihat model Perusahaan). Dokumen anak mewarisi induknya; jurnal mewarisi dokumennya.
```

### ReturPenjualan > statusPersetujuan

Pada `statusPersetujuan StatusPersetujuan     @default(DRAFT)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts
```

### BarisReturPenjualan > barisFakturId

Pada `barisFakturId String?`

```text
baris faktur yang diretur. Null untuk retur lama yang barangnya ganda di faktur (cadangan per barangId)
```

### PesananPembelian

Pada `model PesananPembelian {`

```text
---------- Siklus Pembelian ----------
```

### PesananPembelian > perusahaanId

Pada `perusahaanId String     @default("utama")`

```text
Pemilik pembukuan (lihat model Perusahaan). Dokumen anak mewarisi induknya; jurnal mewarisi dokumennya.
```

### PesananPembelian > statusPersetujuan

Pada `statusPersetujuan StatusPersetujuan       @default(DRAFT)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts
```

### PenerimaanBarang > perusahaanId

Pada `perusahaanId String     @default("utama")`

```text
Pemilik pembukuan (lihat model Perusahaan). Dokumen anak mewarisi induknya; jurnal mewarisi dokumennya.
```

### PenerimaanBarang > statusPersetujuan

Pada `statusPersetujuan StatusPersetujuan       @default(DRAFT)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts
```

### BarisPenerimaanBarang > hargaSatuan

Pada `hargaSatuan    Decimal               @default(0) @db.Decimal(18, 2)`

```text
harga satuan (dari pesanan) yang dipakai menilai persediaan masuk
```

### FakturPembelian > mataUangId

Pada `mataUangId    String?`

```text
Mata uang transaksi (kosong = IDR), kurs snapshot ke IDR, dan nilai total dalam mata uang itu
```

### FakturPembelian > kursRevaluasi

Pada `kursRevaluasi Decimal?          @db.Decimal(18, 6)`

```text
Kurs yang saldo terbukanya saat ini dibawa di buku besar. Kosong = masih kurs dokumen (`kurs`).
Diisi penilaian kembali (src/lib/selisihKurs.ts) supaya penilaian berikutnya hanya mencatat
selisih sejak penilaian terakhir, bukan menghitung ulang dari kurs asli (idempoten).
```

### FakturPembelian > perusahaanId

Pada `perusahaanId String     @default("utama")`

```text
Pemilik pembukuan (lihat model Perusahaan). Dokumen anak mewarisi induknya; jurnal mewarisi dokumennya.
```

### FakturPembelian > statusPersetujuan

Pada `statusPersetujuan StatusPersetujuan      @default(DRAFT)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts
```

### FakturPembelian > dibuatOlehId

Pada `dibuatOlehId      String?`

```text
Pengguna pembuat draf (temuan tinjau T2 no. 10): tidak boleh menyetujui dokumen ini. Null untuk dokumen lama dan skrip.
```

### PembayaranPembelian > potonganPajak

Pada `potonganPajak     Decimal           @default(0) @db.Decimal(18, 2)`

```text
PPh 23 yang kita potong dari vendor (mengurangi hutang, dicatat sebagai hutang PPh 23)
```

### PembayaranPembelian > mataUangId

Pada `mataUangId        String?`

```text
Mata uang & kurs saat uang dibayarkan (informasional; `jumlah` tetap IDR)
```

### PembayaranPembelian > statusPersetujuan

Pada `statusPersetujuan StatusPersetujuan @default(DRAFT)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts
```

### PembayaranPembelian > perusahaanId

Pada `perusahaanId String     @default("utama")`

```text
Pemilik pembukuan (lihat model Perusahaan). Dokumen anak mewarisi induknya; jurnal mewarisi dokumennya.
```

### ReturPembelian > perusahaanId

Pada `perusahaanId String     @default("utama")`

```text
Pemilik pembukuan (lihat model Perusahaan). Dokumen anak mewarisi induknya; jurnal mewarisi dokumennya.
```

### ReturPembelian > statusPersetujuan

Pada `statusPersetujuan StatusPersetujuan     @default(DRAFT)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts
```

### Akun

Pada `model Akun {`

```text
---------- Buku Besar & Kas/Bank ----------
```

### Akun > kelompok

Pada `kelompok   Boolean   @default(false)`

```text
Akun kelompok/induk: hanya wadah untuk anak-anaknya, tidak boleh menerima jurnal
```

### Akun > kasBank

Pada `kasBank    Boolean   @default(false)`

```text
Tampil sebagai pilihan akun Kas/Bank (penerimaan, pembayaran, kas masuk/keluar)
```

### Akun > perusahaanId

Pada `perusahaanId String?`

```text
Pemilik akun (opsional). null = akun bagan bersama, boleh dijurnal semua perusahaan. Terisi = hanya jurnal
perusahaan itu (dijaga pastikanAkunMilik). Dipakai terutama untuk akun kas/bank per entitas (K2).
```

### Akun > antarSebagaiAkunPemberi

Pada `antarSebagaiAkunPemberi  TransaksiAntarPerusahaan[] @relation("AkunPemberiAntarPerusahaan")`

```text
---- multi perusahaan (D1) ----
```

### Akun > talanganMitraBeban

Pada `talanganMitraBeban TalanganMitra[]       @relation("AkunBebanTalanganMitra")`

```text
---- keuangan proyek (D5) ----
```

### PemetaanAkun > bebanJasaId

Pada `bebanJasaId          String? @unique`

```text
Beban untuk pembelian JASA (kosong = HPP)
```

### PemetaanAkun > barangBelumDitagihId

Pada `barangBelumDitagihId String? @unique`

```text
Kewajiban sementara: barang sudah diterima (TB) tapi belum ditagih (FB)
```

### PemetaanAkun > selisihPersediaanId

Pada `selisihPersediaanId  String? @unique`

```text
Selisih nilai persediaan (retur pembelian beda harga, penyesuaian stok)
```

### PemetaanAkun > barangTerkirimId

Pada `barangTerkirimId     String? @unique`

```text
Aset sementara: barang sudah dikirim (SJ) tapi belum difaktur (FJ)
```

### PemetaanAkun > uangMukaPelangganId

Pada `uangMukaPelangganId  String? @unique`

```text
Kewajiban: uang muka/DP pelanggan yang belum dipakai faktur
```

### PemetaanAkun > labaDitahanId

Pada `labaDitahanId        String? @unique`

```text
Ekuitas: tujuan jurnal penutup tahun (laba/rugi bersih dipindahkan ke sini)
```

### PemetaanAkun > diskonPenjualanId

Pada `diskonPenjualanId    String? @unique`

```text
Kontra-pendapatan: diskon faktur penjualan (saldo normal debit); kelompoknya tidak dihitung sebagai omzet
```

### PemetaanAkun > pendapatanLainId

Pada `pendapatanLainId     String? @unique`

```text
Kelompok pendapatan non-usaha (bunga bank, laba pelepasan aset, dst.): bukan omzet PPh Final
```

### PemetaanAkun > selisihKursId

Pada `selisihKursId        String? @unique`

```text
Selisih Kurs (laba/rugi kurs): tujuan jurnal penilaian kembali piutang/hutang mata uang asing.
Ditempatkan di PemetaanAkun (bukan PengaturanPerusahaan) karena ini pemetaan akuntansi umum,
sejenis Selisih Persediaan, bukan akun pajak.
```

### Jurnal > proyekId

Pada `proyekId   String?`

```text
Proyek kepala jurnal, dipertahankan selama transisi ke dimensi per baris (BarisJurnal.proyekId). Terisi hanya bila
SEMUA baris memakai proyek yang sama; jurnal yang barisnya campur atau tanpa proyek berkepala null. Laporan proyek
tidak membaca kolom ini lagi.
```

### Jurnal > perusahaanId

Pada `perusahaanId String     @default("utama")`

```text
Pemilik pembukuan (lihat model Perusahaan). Dokumen anak mewarisi induknya; jurnal mewarisi dokumennya.
```

### Jurnal > statusPersetujuan

Pada `statusPersetujuan     StatusPersetujuan      @default(DISETUJUI)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts.
Untuk Jurnal bawaannya DISETUJUI karena berlaku aturan tetap: ADANYA satu baris Jurnal berarti
transaksinya SUDAH masuk buku besar (semua laporan membaca Jurnal tanpa menyaring status).
Draf yang belum dibukukan disimpan di dokumen sumbernya (mis. DokumenKas), bukan sebagai Jurnal.
```

### Jurnal > tutupBukuPerusahaan

Pada `tutupBukuPerusahaan  TutupBukuPerusahaan?      @relation("JurnalTutupBukuPerusahaan")`

```text
---- multi perusahaan (D1) ----
```

### Jurnal > talanganMitra

Pada `talanganMitra        TalanganMitra?      @relation("JurnalTalanganMitra")`

```text
---- keuangan proyek (D5) ----
```

### BarisJurnal > rekonsiliasiPada

Pada `rekonsiliasiPada DateTime?`

```text
Rekonsiliasi kas/bank: kapan baris ini dicocokkan dengan mutasi rekening
```

### BarisJurnal > mataUangAsliId

Pada `mataUangAsliId   String?`

```text
Jejak mata uang asal (informasional). Buku besar SELALU dalam IDR (mata uang fungsional);
tiga kolom ini hanya menyimpan nilai dokumen dalam mata uang transaksinya agar bisa ditelusuri.
```

### BarisJurnal > proyekId

Pada `proyekId         String?`

```text
Dimensi proyek per baris (tahap 3, KEBIJAKAN-AKUNTANSI.md "Dimensi proyek"). Bawaannya proyek kepala jurnal;
baris boleh menimpanya. Semua laporan proyek membaca kolom ini. Proyek wajib milik perusahaan jurnal, dijaga di
kode (pastikanProyekMilik) dan di DB (trigger migrasi 20261203090000_baris_jurnal_proyek).
```

### DokumenKas

Pada `model DokumenKas {`

```text
Dokumen Kas Masuk / Kas Keluar yang melewati persetujuan.

Kenapa model sendiri: di Produksia keberadaan satu baris `Jurnal` BERARTI sudah masuk buku besar
(semua laporan membaca Jurnal tanpa filter). Draf kas karena itu tidak boleh berupa Jurnal, jadi
niat transaksinya disimpan di sini dulu; jurnal KM/KK baru dibuat saat dokumen DISETUJUI dan
ditautkan lewat `jurnalId`. Kas masuk/keluar yang dicatat tanpa alur persetujuan (pengaturan
`wajibPersetujuan` mati) tetap langsung menjadi Jurnal seperti sebelumnya.
```

### DokumenKas > karyawanId

Pada `karyawanId    String?`

```text
Kasbon: karyawan pemilik piutang bila akun lawan 1-1700 Piutang Lain-lain (wajib untuk akun itu). Kas keluar
menambah kasbon, kas masuk mengurangi (pengembalian tunai). Subledger kasbon = dokumen ini dikurangi potongan
kasbon di Penggajian yang disetujui.
```

### DokumenKas > jurnalId

Pada `jurnalId      String?                   @unique`

```text
Terisi setelah disetujui: jurnal KM/KK yang dihasilkan
```

### DokumenKas > rincianProyek

Pada `rincianProyek RincianProyekDokumenKas[]`

```text
Kas Keluar yang dibagi ke beberapa proyek (tahap 3). Kosong = tidak dibagi, proyekId berlaku untuk seluruh jumlah.
```

### DokumenKas > perusahaanId

Pada `perusahaanId String     @default("utama")`

```text
Pemilik pembukuan (lihat model Perusahaan). Dokumen anak mewarisi induknya; jurnal mewarisi dokumennya.
```

### DokumenKas > statusPersetujuan

Pada `statusPersetujuan StatusPersetujuan @default(DRAFT)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts
```

### DokumenKas > dibuatOlehId

Pada `dibuatOlehId      String?`

```text
Pengguna pembuat draf (temuan tinjau T2 no. 10): tidak boleh menyetujui dokumen ini. Null untuk dokumen lama dan skrip.
```

### AsetTetap

Pada `model AsetTetap {`

```text
---------- Aset Tetap ----------
```

### AsetTetap > perusahaanId

Pada `perusahaanId String     @default("utama")`

```text
Pemilik pembukuan (lihat model Perusahaan). Dokumen anak mewarisi induknya; jurnal mewarisi dokumennya.
```

### AsetTetap > akunPembayaranId

Pada `akunPembayaranId  String?`

```text
Kas/Bank atau Hutang yang dikredit saat perolehan (kosong = tidak dijurnal, aset sudah tercatat)
```

### AsetTetap > statusPersetujuan

Pada `statusPersetujuan StatusPersetujuan @default(DRAFT)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts
```

### AsetTetap > dibuatOlehId

Pada `dibuatOlehId      String?`

```text
Pengguna pembuat draf (temuan tinjau T2 no. 10): tidak boleh menyetujui dokumen ini. Null untuk dokumen lama dan skrip.
```

### PelepasanAset

Pada `model PelepasanAset {`

```text
Pelepasan aset (dijual / dihapusbukukan): akumulasi penyusutan & aset dikeluarkan, selisih harga jual vs nilai buku = laba/rugi
```

### PelepasanAset > akunPenerimaanId

Pada `akunPenerimaanId  String?`

```text
Kas/Bank atau Piutang yang menerima hasil penjualan (kosong bila dihapusbukukan tanpa hasil)
```

### PelepasanAset > akunLabaRugiId

Pada `akunLabaRugiId    String`

```text
Akun laba/rugi pelepasan (dikredit bila laba, didebit bila rugi)
```

### PelepasanAset > statusPersetujuan

Pada `statusPersetujuan StatusPersetujuan @default(DRAFT)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts
```

### PindahBarang

Pada `model PindahBarang {`

```text
---------- Persediaan: penyesuaian stok (saldo awal, opname, koreksi) ----------
```

Pada `model PindahBarang {`

```text
Pindah barang antar gudang: stok fisik berpindah, nilai persediaan tetap (tanpa jurnal)
```

### PindahBarang > perusahaanId

Pada `perusahaanId String     @default("utama")`

```text
Pemilik pembukuan (lihat model Perusahaan). Dokumen anak mewarisi induknya; jurnal mewarisi dokumennya.
```

### PindahBarang > statusPersetujuan

Pada `statusPersetujuan StatusPersetujuan   @default(DRAFT)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts
```

### PenyesuaianPersediaan > akunLawanId

Pada `akunLawanId String`

```text
Akun lawan: Modal (saldo awal) atau Selisih Persediaan (opname/koreksi)
```

### PenyesuaianPersediaan > perusahaanId

Pada `perusahaanId String     @default("utama")`

```text
Pemilik pembukuan (lihat model Perusahaan). Dokumen anak mewarisi induknya; jurnal mewarisi dokumennya.
```

### PenyesuaianPersediaan > statusPersetujuan

Pada `statusPersetujuan StatusPersetujuan            @default(DRAFT)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts
```

### PenyesuaianPersediaan > dibuatOlehId

Pada `dibuatOlehId      String?`

```text
Pengguna pembuat draf (temuan tinjau T2 no. 10): tidak boleh menyetujui dokumen ini. Null untuk dokumen lama dan skrip.
```

### PenyesuaianPersediaan > peminjaman

Pada `peminjaman        PeminjamanBarang[]`

```text
Peminjaman Barang berselisih (hilang/rusak) yang diselesaikan lewat penyesuaian ini
```

### PenyesuaianPersediaan > kerusakan

Pada `kerusakan         LaporanKerusakanBarang[]`

```text
Laporan Kerusakan Barang yang ditautkan sebagai jejak akuntansi tambahan
```

### BarisPenyesuaianPersediaan > hargaSatuan

Pada `hargaSatuan   Decimal               @db.Decimal(18, 2)`

```text
Harga pokok satuan yang dipakai menilai selisih
```

### Foto

Pada `model Foto {`

```text
---------- Peminjaman Barang (loading out / loading in) ----------
```

Pada `model Foto {`

```text
Foto disimpan di basis data (Bytes) karena Vercel & Docker VPS tidak punya disk tetap.
barangId = foto barang (galeri di data induk); peminjamanId + tahap = foto bukti keluar/kembali.
```

### Foto > kerusakanId

Pada `kerusakanId  String?`

```text
Foto bukti kondisi rusak (lihat LaporanKerusakanBarang); tahap tidak dipakai untuk foto ini (selalu null)
```

### Foto > penggunaId

Pada `penggunaId   String?                 @unique`

```text
Foto profil pengguna (satu per pengguna); tahap tidak dipakai untuk foto ini (selalu null)
```

### PeminjamanBarang

Pada `model PeminjamanBarang {`

```text
Barang keluar gudang untuk event lalu kembali. Mengurangi StokBarang saat disetujui (lihat
src/lib/persetujuan.ts, berkas "peminjaman") dan menambah kembali StokBarang saat Gudang
mengonfirmasi barang kembali, lewat kurangiStok/tambahStok (src/lib/stok.ts), mutasi relatif
yang diserialisasi Postgres per baris + CHECK DB (jumlah >= 0) sebagai penjamin tidak minus saat
dua persetujuan bentrok pada barang yang sama. TIDAK menjurnal (bukan transaksi keuangan).
Status turunan: TERBUKA (ditutupPada null), SELESAI, SELISIH (sisa > 0), DISESUAIKAN (penyesuaianId terisi).
```

### PeminjamanBarang > namaPengambil

Pada `namaPengambil       String`

```text
Teks bebas: kru lapangan yang mengambil barang belum tentu punya akun
```

### PeminjamanBarang > nomorTelepon

Pada `nomorTelepon        String?`

```text
Nomor WhatsApp pengambil (format 62... tanpa plus), diisi saat ajukan pinjam; dipakai tombol konfirmasi WhatsApp ke Gudang
```

### PeminjamanBarang > nomorTeleponKembali

Pada `nomorTeleponKembali String?`

```text
Nomor WhatsApp yang mengembalikan (boleh beda orang dari yang meminjam), diisi saat ajukan kembali
```

### PeminjamanBarang > penyesuaianId

Pada `penyesuaianId       String?`

```text
Opsional: dipakai bila kehilangan/kerusakan barang pinjaman perlu jejak akuntansi (jurnal beban)
tambahan di luar pengurangan stok yang sudah terjadi otomatis saat peminjaman disetujui.
```

### PeminjamanBarang > perusahaanId

Pada `perusahaanId String     @default("utama")`

```text
Pemilik pembukuan (lihat model Perusahaan). Dokumen anak mewarisi induknya; jurnal mewarisi dokumennya.
```

### PeminjamanBarang > statusPersetujuan

Pada `statusPersetujuan StatusPersetujuan @default(DRAFT)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts. Kru mengajukan (MENUNGGU), Gudang
menyetujui (stok dikurangi saat itu) atau menolak.
```

### PeminjamanBarang > dibuatOlehId

Pada `dibuatOlehId      String?`

```text
Pengguna pembuat draf (temuan tinjau T2 no. 10): tidak boleh menyetujui dokumen ini. Null untuk dokumen lama dan skrip.
```

### BarisPeminjamanBarang > jumlahKembali

Pada `jumlahKembali         Decimal          @default(0) @db.Decimal(18, 2)`

```text
Akumulasi yang sudah kembali dan stoknya sudah ditambah balik (boleh bertahap);
CHECK DB: jumlahKembali <= jumlah
```

### BarisPeminjamanBarang > jumlahDiajukanKembali

Pada `jumlahDiajukanKembali Decimal          @default(0) @db.Decimal(18, 2)`

```text
Diisi Kru lewat "ajukan kembali" (belum menyentuh stok); Gudang mengonfirmasi lalu jumlahKembali
disamakan ke nilai ini dan StokBarang ditambah selisihnya. CHECK DB: jumlahDiajukanKembali <= jumlah
```

### LaporanKerusakanBarang

Pada `model LaporanKerusakanBarang {`

```text
---------- Laporan Kerusakan Barang ----------
```

Pada `model LaporanKerusakanBarang {`

```text
Barang rusak (tidak bisa dipakai/dijual lagi) dilaporkan Kru/Gudang, disetujui Gudang. Berbeda dari
Peminjaman Barang: TIDAK ADA alur "kembali". Begitu disetujui, StokBarang berkurang PERMANEN saat
itu juga (lihat src/lib/persetujuan.ts, berkas "kerusakan"), sama pola row-mutation/CHECK DB dengan
peminjaman (src/lib/stok.ts). Sama seperti peminjaman, TIDAK menjurnal; bila kerugian perlu diakui
di laporan keuangan, tautkan manual ke Penyesuaian Stok yang sudah disetujui (opsional).
```

### LaporanKerusakanBarang > namaPelapor

Pada `namaPelapor     String`

```text
Teks bebas: kru lapangan yang melapor belum tentu punya akun
```

### LaporanKerusakanBarang > keterangan

Pada `keterangan      String?`

```text
Jenis/penyebab kerusakan (mis. "Basah kehujanan", "Jatuh saat loading")
```

### LaporanKerusakanBarang > penyesuaianId

Pada `penyesuaianId   String?`

```text
Opsional: dipakai bila kerugian ini perlu jejak akuntansi (jurnal beban) lewat Penyesuaian Stok
```

### LaporanKerusakanBarang > perusahaanId

Pada `perusahaanId String     @default("utama")`

```text
Pemilik pembukuan (lihat model Perusahaan). Dokumen anak mewarisi induknya; jurnal mewarisi dokumennya.
```

### LaporanKerusakanBarang > statusPersetujuan

Pada `statusPersetujuan StatusPersetujuan @default(DRAFT)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts. Kru/Gudang melapor (MENUNGGU), Gudang
menyetujui (stok dikurangi permanen saat itu) atau menolak.
```

### LaporanKerusakanBarang > dibuatOlehId

Pada `dibuatOlehId      String?`

```text
Pengguna pembuat draf (temuan tinjau T2 no. 10): tidak boleh menyetujui dokumen ini. Null untuk dokumen lama dan skrip.
```

### PengaturanPerusahaan

Pada `model PengaturanPerusahaan {`

```text
---------- Pengaturan per perusahaan & pajak ----------
```

Pada `model PengaturanPerusahaan {`

```text
Satu baris per perusahaan. Baris perusahaan utama SELALU ber-id "default" (kompatibel dengan kode & uji lama
yang memakai where: { id: "default" }); baris perusahaan lain ber-id sama dengan perusahaanId (idPengaturan()).
tahunBuku dan wajibPersetujuan bersifat GLOBAL: hanya nilai di baris "default" yang dibaca dan ditulis.
```

### PengaturanPerusahaan > nama

Pada `nama             String  @default("Produksia")`

```text
Salinan Perusahaan.nama (ditulis bersamaan); dipertahankan untuk PengaturanPajak.nama lama
```

### PengaturanPerusahaan > pkp

Pada `pkp              Boolean @default(false)`

```text
Pengusaha Kena Pajak: faktur memungut PPN
```

### PengaturanPerusahaan > terminHari

Pada `terminHari       Int     @default(14)`

```text
Jatuh tempo bawaan faktur (hari)
```

### PengaturanPerusahaan > tahunBuku

Pada `tahunBuku        Int?`

```text
GLOBAL (hanya baris "default"): tahun buku yang sedang dibuka (kosong = mengikuti tahun kalender); bawaan periode laporan
```

### PengaturanPerusahaan > wajibPersetujuan

Pada `wajibPersetujuan Boolean @default(true)`

```text
GLOBAL (hanya baris "default"): alur persetujuan maker-checker aktif. Menyala (bawaan): dokumen dibuat sebagai DRAFT, harus
diajukan lalu disetujui orang lain sebelum jurnalnya masuk buku besar. Dimatikan hanya untuk
usaha yang stafnya terlalu sedikit untuk memisahkan tugas; pengendaliannya hilang.
```

### PengaturanPerusahaan > akunPpnKeluaranId

Pada `akunPpnKeluaranId    String?`

```text
@unique akun pajak dibuang (D1 §2.4.5): beberapa perusahaan boleh menunjuk akun pajak bersama yang sama
```

### PengaturanPerusahaan > akunPph23DimukaId

Pada `akunPph23DimukaId    String?`

```text
PPh 23 yang dipotong pelanggan dari pembayaran kita (aset: pajak dibayar dimuka)
```

### PengaturanPerusahaan > akunPph23DipotongId

Pada `akunPph23DipotongId  String?`

```text
PPh 23 yang kita potong dari vendor (kewajiban: hutang PPh 23)
```

### PengaturanPerusahaan > pphFinalPersen

Pada `pphFinalPersen       Decimal @default(0.5) @db.Decimal(5, 2)`

```text
PPh Final UMKM (PP 55/2022): tarif % dari omzet bulanan; beban & hutangnya dijurnal dari Ringkasan Pajak
```

### PengaturanPerusahaan > perusahaanId

Pada `perusahaanId String     @unique @default("utama")`

```text
Pemilik baris pengaturan ini (satu baris per perusahaan)
```

### TutupBuku

Pada `model TutupBuku {`

```text
---------- Jejak audit ----------
```

Pada `model TutupBuku {`

```text
Penutupan tahun buku: pendapatan & beban tahun itu dipindahkan ke Laba Ditahan lewat jurnal JU-TUTUP
```

### TutupBuku > statusPersetujuan

Pada `statusPersetujuan StatusPersetujuan @default(DRAFT)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts
```

### TutupBuku > rincianPerusahaan

Pada `rincianPerusahaan TutupBukuPerusahaan[]`

```text
Rincian per perusahaan; jurnalId di atas tetap menunjuk JU-TUTUP perusahaan utama (kompatibel dengan data lama)
```

### PphFinalBulanan

Pada `model PphFinalBulanan {`

```text
PPh Final UMKM per bulan: omzet (DPP faktur − retur) × tarif, dijurnal Dr Beban PPh Final / Cr Hutang PPh Final
```

### PphFinalBulanan > periode

Pada `periode           String`

```text
"YYYY-MM"; unik per perusahaan (PPh Final dihitung per wajib pajak), lihat @@unique di bawah
```

### PphFinalBulanan > statusPersetujuan

Pada `statusPersetujuan StatusPersetujuan @default(DRAFT)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts
```

### PphFinalBulanan > perusahaanId

Pada `perusahaanId String     @default("utama")`

```text
Pemilik pembukuan (lihat model Perusahaan). Dokumen anak mewarisi induknya; jurnal mewarisi dokumennya.
```

### HakAksesPeran

Pada `model HakAksesPeran {`

```text
Penyesuaian hak akses per peran (Pengaturan › Hak Akses); bawaan ada di src/lib/hakAkses.ts
```

### PermintaanAturUlang

Pada `model PermintaanAturUlang {`

```text
Permintaan "lupa kata sandi" dari halaman masuk; ditangani Superadmin/Pemilik/Admin dengan tautan sekali pakai
```

### PermintaanAturUlang > status

Pada `status        String    @default("MENUNGGU")`

```text
MENUNGGU → TAUTAN (tautan dibuat) → SELESAI (kata sandi diganti) | DITOLAK
```

### PermintaanAturUlang > token

Pada `token         String?   @unique`

```text
Token tautan sekali pakai (/atur-ulang/<token>), berlaku sampai `kedaluwarsa`
```

### MutasiBank

Pada `model MutasiBank {`

```text
Mutasi rekening koran hasil impor (CSV/HTML) per akun kas/bank; dicocokkan ke baris jurnal saat rekonsiliasi
```

### MutasiBank > sidik

Pada `sidik            String       @unique`

```text
Sidik jari (akun + tanggal + masuk + keluar + keterangan) untuk menolak baris yang diimpor dua kali
```

### MutasiBank > perluPerhatian

Pada `perluPerhatian   Boolean      @default(false)`

```text
Cocok otomatis tapi tanggal buku ≠ tanggal rekening: perlu dicek orang; dikonfirmasiPada diisi setelah dicek
```

### Prive

Pada `model Prive {`

```text
Prive: pengambilan uang pribadi pemilik dari kas/bank (Dr Prive 3-4000 / Cr Kas)
```

### Prive > statusPersetujuan

Pada `statusPersetujuan StatusPersetujuan @default(DRAFT)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts
```

### Prive > perusahaanId

Pada `perusahaanId String     @default("utama")`

```text
Pemilik pembukuan (lihat model Perusahaan). Dokumen anak mewarisi induknya; jurnal mewarisi dokumennya.
```

### Penggajian

Pada `model Penggajian {`

```text
Siklus SDM: satu proses gaji per periode (bulan), mencakup semua karyawan yang diikutkan.
Jurnal: Dr Beban Gaji Pokok (per akun) + Dr Beban Tunjangan (per akun) / Cr Hutang Potongan Gaji (bila ada potongan) / Cr Kas-Bank (gaji bersih).
```

### Penggajian > periode

Pada `periode        String   @unique`

```text
KUNCI unik periode (dipertahankan @unique demi kueri lama findUnique({ where: { periode } })):
perusahaan utama = "YYYY-MM" (sama persis dengan `bulan`, perilaku lama); perusahaan lain = "YYYY-MM@<perusahaanId>".
Dibentuk HANYA oleh kunciPeriodeGaji() di src/lib/sdm.ts. Kode baru membaca `bulan`, bukan kolom ini.
```

### Penggajian > bulan

Pada `bulan          String`

```text
Bulan gaji "YYYY-MM" untuk semua perusahaan: tampilan, pencarian, keterangan jurnal.
Satu proses berlaku per bulan per perusahaan; koreksi = batalkan (jurnal pembalik) lalu buat ulang
```

### Penggajian > perusahaanId

Pada `perusahaanId String     @default("utama")`

```text
Pemilik pembukuan (lihat model Perusahaan). Dokumen anak mewarisi induknya; jurnal mewarisi dokumennya.
```

### Penggajian > statusPersetujuan

Pada `statusPersetujuan StatusPersetujuan @default(DRAFT)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts
```

### Penggajian > dibuatOlehId

Pada `dibuatOlehId      String?`

```text
Pengguna pembuat draf (temuan tinjau T2 no. 10): tidak boleh menyetujui dokumen ini. Null untuk dokumen lama dan skrip.
```

### Penggajian > dibatalkanPada

Pada `dibatalkanPada     DateTime?`

```text
Pembatalan dokumen yang sudah DISETUJUI: jurnal asal tidak dihapus, tetapi dibalik oleh jurnal pembalik
bertanggal hari pembatalan. Dokumen tetap tersimpan sebagai jejak audit (lihat hapusDokumen "penggajian").
```

### Penggajian > batalKe

Pada `batalKe            Int       @default(0)`

```text
0 = dokumen berlaku. 1, 2, dan seterusnya = urutan pembatalan untuk bulan yang sama, supaya bulan itu bisa
diproses ulang tanpa melanggar kunci unik (perusahaan, bulan).
```

### Penggajian > jenis

Pada `jenis               JenisPenggajian       @default(GAJI_BULANAN)`

```text
GAJI_BULANAN atau HONOR_EVENT (lihat enum JenisPenggajian)
```

### Penggajian > honorKe

Pada `honorKe             Int?`

```text
Honor Event: urutan dokumen honor proyek ini (1, 2, ...). Kosong untuk gaji bulanan.
```

### Penggajian > jurnalPelunasanId

Pada `jurnalPelunasanId   String?               @unique`

```text
Honor Event: pelunasan hutang upah crew lepas lewat kas (Dr Hutang Gaji dan Upah / Cr Kas). Honor karyawan
INHOUSE tidak dilunasi di sini, tetapi lewat gaji bulanan (BarisPenggajian.lunasLewatGajiId).
```

### Penggajian > rekapKehadiran

Pada `rekapKehadiran      RekapKehadiranMasuk[]`

```text
Rekap absen yang dipakai dokumen Honor Event ini
```

### Penggajian > honorDilunasi

Pada `honorDilunasi       BarisPenggajian[]     @relation("HonorLunasLewatGaji")`

```text
Baris honor karyawan INHOUSE yang dilunasi oleh gaji bulanan ini
```

### BarisPenggajian

Pada `model BarisPenggajian {`

```text
Rincian gaji per karyawan dalam satu proses Penggajian. Baris lama (tanpa rincian): diterima = gajiPokok +
tunjangan - potongan, potongan dikredit ke Hutang Potongan Gaji. Baris berincian (src/lib/penggajianHitung.ts):
diterima = gajiPokok - potonganAbsen + tunjangan + upahEvent + bonus - pph21 - BPJS karyawan - kasbon - potonganLain.
potongan = pph21 + BPJS karyawan + kasbon + potonganLain. Iuran BPJS perusahaan tidak dibayar tunai ke karyawan.
```

### BarisPenggajian > tunjJabatan

Pada `tunjJabatan       Decimal        @default(0) @db.Decimal(18, 2)`

```text
---- rincian payroll gabungan (semua bawaan 0, baris lama tetap sah) ----
```

### BarisPenggajian > hariKerja

Pada `hariKerja         Int?`

```text
Hari kerja sebulan (gaji bulanan) atau hari kerja di event (honor); dasar potongan absen dan TER harian
```

### BarisPenggajian > alpa

Pada `alpa              Int            @default(0)`

```text
Gaji bulanan: HARI kerja kantor tidak hadir tanpa keterangan, diisi SDM per bulan (bukan dari rekap event absen,
temuan tinjau T2 no. 1). Honor Event: jumlah sesi alpa dari rekap absen, hanya catatan (tidak memotong apa pun).
```

### BarisPenggajian > catatanAlpa

Pada `catatanAlpa       String?`

```text
Alasan alpa gaji bulanan, wajib bila alpa > 0; ikut tercatat di log aktivitas
```

### BarisPenggajian > potonganAbsen

Pada `potonganAbsen     Decimal        @default(0) @db.Decimal(18, 2)`

```text
gajiPokok / hariKerja x alpa, dibulatkan ke rupiah
```

### BarisPenggajian > brutoPajak

Pada `brutoPajak        Decimal        @default(0) @db.Decimal(18, 2)`

```text
Penghasilan bruto untuk PPh 21 (termasuk iuran JKK, JKM, dan BPJS Kesehatan yang dibayar perusahaan)
```

### BarisPenggajian > pph21

Pada `pph21             Decimal        @default(0) @db.Decimal(18, 2)`

```text
Boleh negatif hanya di bulan terakhir (lebih potong Januari sampai November dikembalikan)
```

### BarisPenggajian > metodePph

Pada `metodePph         String?`

```text
TER_A, TER_B, TER_C, PASAL17_TAHUNAN, TER_HARIAN, PASAL17_50, atau LEWAT_GAJI (honor inhouse)
```

### BarisPenggajian > kasbon

Pada `kasbon            Decimal        @default(0) @db.Decimal(18, 2)`

```text
Potongan kasbon, mengurangi 1-1700 Piutang Lain-lain
```

### BarisPenggajian > potonganLain

Pada `potonganLain      Decimal        @default(0) @db.Decimal(18, 2)`

```text
Potongan lain (mis. denda), dikredit ke Pendapatan Lain-lain; keterangannya di keteranganPotongan
```

### BarisPenggajian > jenisKaryawan

Pada `jenisKaryawan     JenisKaryawan?`

```text
Snapshot jenis karyawan saat dihitung
```

### BarisPenggajian > peran

Pada `peran             String?`

```text
---- honor event ----
```

### BarisPenggajian > lunasLewatGajiId

Pada `lunasLewatGajiId  String?`

```text
Honor karyawan INHOUSE: id gaji bulanan yang melunasi hutang upahnya (kosong = belum)
```

### KomponenGaji

Pada `model KomponenGaji {`

```text
Satu versi komponen gaji karyawan INHOUSE (riwayat, tidak pernah ditimpa). Diajukan pemegang hak SDM, berlaku
setelah disetujui Owner (peran PEMILIK atau SUPERADMIN, bukan pengaju). Versi berlaku di bulan P = versi DISETUJUI
dengan berlakuMulai <= P yang paling akhir. Karyawan.gajiPokok dan tunjangan menjadi salinan versi berlaku.
```

### KomponenGaji > berlakuMulai

Pada `berlakuMulai       String`

```text
Bulan mulai berlaku "YYYY-MM"
```

### KomponenGaji > status

Pada `status             StatusPersetujuan @default(MENUNGGU)`

```text
MENUNGGU, DISETUJUI, atau DITOLAK (DRAFT tidak dipakai)
```

### TarifBpjs

Pada `model TarifBpjs {`

```text
Tarif iuran BPJS sebagai data berlaku-mulai (bukan konstanta). program: KESEHATAN, JHT, JP, JKK, JKM. Tarif di
tanggal T = baris program itu dengan berlakuMulai <= T yang paling akhir. batasUpah kosong = tanpa batas.
```

### LapisanTarifPph

Pada `model LapisanTarifPph {`

```text
Lapisan tarif PPh 21 sebagai data. tabel: TER_A, TER_B, TER_C (bulanan PP 58/2023), TER_HARIAN, PASAL17 (UU HPP).
batasAtas inklusif ("sampai dengan"); kosong = lapisan terakhir. Untuk PASAL17 batasAtas kumulatif atas PKP.
```

### ParameterPph21

Pada `model ParameterPph21 {`

```text
Parameter PPh 21 sebagai data berlaku-mulai: PTKP_DIRI, PTKP_KAWIN, PTKP_TANGGUNGAN, PTKP_ISTRI_DIGABUNG,
BIAYA_JABATAN_PERSEN, BIAYA_JABATAN_MAKS_BULAN, AMBANG_HARIAN_LEPAS, DPP_LEPAS_PERSEN, PENGALI_TANPA_NPWP_PERSEN.
```

### RekapKehadiranMasuk

Pada `model RekapKehadiranMasuk {`

```text
Penampung rekap kehadiran dari dproabsent (POST /api/integrasi/v1/rekap-kehadiran), satu baris per (acara, versi).
Petugas SDM membuat Penggajian Honor Event dari sini. Versi baru menggantikan versi lama (diganti = true) selama
rekap lama belum dipakai dokumen yang MENUNGGU atau DISETUJUI (selain itu 409).
```

### RekapKehadiranMasuk > hashIsi

Pada `hashIsi      String`

```text
sha256 isi baris (JSON berurut), untuk mengenali kiriman ulang versi yang sama
```

### BarisRekapKehadiran > peran

Pada `peran        String`

```text
CREW atau KAPTEN (teks dari absen)
```

### KunciIdempotensi

Pada `model KunciIdempotensi {`

```text
Jawaban API integrasi yang disimpan per Idempotency-Key selama 7 hari. status 0 = sedang diproses.
```

### KunciIdempotensi > hashPermintaan

Pada `hashPermintaan String`

```text
sha256 dari metode, jalur, dan badan; kunci yang sama untuk permintaan lain ditolak 422
```

### StatusIntegrasi

Pada `model StatusIntegrasi {`

```text
Catatan kecil status integrasi, mis. klaim rekonsiliasi malam per tanggal (kunci "rekon_absen_terakhir").
```

### PemetaanAkunTambahan

Pada `model PemetaanAkunTambahan {`

```text
Pemetaan akun tambahan buatan pengguna (mis. "prive" → 3-4000) untuk peran yang belum ada di PemetaanAkun
```

### LogAktivitas > aksi

Pada `aksi         String`

```text
HAPUS, TUTUP_BUKU, dll.
```

### LogAktivitas > jenis

Pada `jenis        String`

```text
jenis dokumen (FakturPenjualan, PenerimaanBarang, ...)
```

### LogAktivitas > modul

Pada `modul        String?`

```text
Modul asal (null = catatan lama/akuntansi umum). Nilai dan hak lihatnya: MODUL_LOG di src/lib/log.ts
```

### LogAktivitas > entitasId

Pada `entitasId    String?`

```text
id entitas yang disentuh (tanpa FK supaya log tidak pernah tersangkut penghapusan)
```

### LogAktivitas > meta

Pada `meta         Json?`

```text
Rincian terstruktur. Untuk modul "berkas" kunci folder dan proyekId SELALU ditulis (boleh null)
```

### LogAktivitas > perusahaanId

Pada `perusahaanId String?`

```text
Perusahaan tempat kejadian (null = tingkat sistem). Tanpa FK, sama alasannya dengan penggunaId
```

### FolderBerkas

Pada `model FolderBerkas {`

```text
---------- Berkas (D7) ----------
```

Pada `model FolderBerkas {`

```text
Folder logis berkas (pengganti subfolder Drive HKA). Global untuk semua perusahaan.
Folder sistem dibuat migrasi dan tidak bisa dihapus/diganti kode; folder buatan boleh ditambah Superadmin/Pemilik.
terbatas = file_restrictions HKA: hanya peran di peranBoleh + pemegang berkas.akses-penuh yang bisa melihat isinya.
```

### Berkas

Pada `model Berkas {`

```text
Metadata berkas yang disimpan di server. Isi biner di IsiBerkas (tabel terpisah supaya daftar, cek hak,
dan jawaban 304 tidak pernah membaca biner). Lampiran polimorfik lewat jenisEntitas + entitasId
(daftar jenis dan haknya di JENIS_LAMPIRAN, src/lib/berkas.ts). null = unggahan umum dari halaman Berkas.
```

### Berkas > namaBerkas

Pada `namaBerkas       String`

```text
Nama tampil yang sudah dibersihkan (1-200 karakter, ekstensi dipertahankan). Tidak pernah dipakai sebagai path.
```

### Berkas > tipeMime

Pada `tipeMime         String`

```text
Hasil deteksi magic bytes di server (src/lib/tipeBerkas.ts), bukan dari klien
```

### Berkas > ukuran

Pada `ukuran           Int`

```text
Byte, 1 sampai 26.214.400 (25 MB)
```

### Berkas > sha256

Pada `sha256           String`

```text
SHA-256 heksadesimal: ETag, verifikasi, deteksi ganda (tidak unik)
```

### Berkas > slotKop

Pada `slotKop          JenisAsetKop?`

```text
Slot gambar kop saat berkas diunggah lewat rute aset kop (D3). Tetap terisi sesudah berkas dilepas dari slotnya dan
dibuang ke Sampah, supaya hak lihat gambar tanda tangan dan stempel tetap bisa dinilai. null = slot tidak diketahui,
jadi berkas kop itu hanya terlihat bagi pemegang tanda-tangan-cetak.buat.
```

### Berkas > proyekId

Pada `proyekId         String?`

```text
Diwarisi dari entitas bila lampiran; dipilih bebas untuk unggahan umum (harus satu perusahaan).
Restrict: proyek yang masih punya berkas (termasuk di sampah) tidak bisa dihapus, supaya pembatasan
berkas proyek tidak terbuka diam-diam.
```

### Berkas > dihapusPada

Pada `dihapusPada      DateTime?`

```text
Buang (hapus lunak): tampil di Sampah, bisa dipulihkan
```

### Berkas > isiDihapusPada

Pada `isiDihapusPada   DateTime?`

```text
Hapus permanen: isi dibuang, metadata tetap untuk riwayat (mis. riwayat revisi desain D6)
```

### Berkas > asetKopSurat

Pada `asetKopSurat AsetKopSurat?`

```text
---- relasi balik domain lain ----
Aset gambar kop surat yang memakai berkas ini (D3)
```

### Berkas > iklanKreatif

Pada `iklanKreatif Iklan[]       @relation("KreatifIklan")`

```text
Iklan yang memakai berkas ini sebagai kreatif (D6)
```

### IsiBerkas

Pada `model IsiBerkas {`

```text
Isi biner berkas. Kolom isi memakai STORAGE EXTERNAL (SQL manual di migrasi): media sudah terkompresi,
jadi kompresi pglz hanya membuang CPU, dan substring bytea tetap murah bila kelak dukungan Range ditambah.
```

### TautanBagiBerkas

Pada `model TautanBagiBerkas {`

```text
Tautan bagi publik bertoken (pengganti tautan publik Drive). Token asli hanya ditampilkan sekali;
yang disimpan SHA-256-nya (pola Sesi.tokenHash). Satu berkas boleh punya beberapa tautan.
```

### AksesBerkasProyek

Pada `model AksesBerkasProyek {`

```text
Pembatasan berkas per proyek (file_access HKA). Baris ada = terbatas. Berkas proyek ini hanya terlihat oleh
peran di peranBoleh, pengguna di daftar pengguna, dan pemegang berkas.akses-penuh. Hapus baris = buka pembatasan.
```

### Notifikasi

Pada `model Notifikasi {`

```text
---------- Notifikasi (D7) ----------
```

Pada `model Notifikasi {`

```text
Notifikasi dalam aplikasi milik satu pengguna (lintas perusahaan, seperti HKA). Teks disimpan jadi (bahasa Indonesia).
perusahaanId = perusahaan data yang dirujuk; dipakai untuk mengganti lingkup aktif saat diklik (null = tidak perlu).
kunci = pencegah ganda untuk pengingat otomatis (mis. "jatuh-tempo:faktur:<id>"); null untuk notifikasi biasa.
```

### Notifikasi > tautan

Pada `tautan       String?`

```text
Path internal Produksia (diawali "/", bukan "//"); dijaga CHECK di migrasi
```

### ModeDokumen

Pada `enum ModeDokumen {`

```text
---------- Dokumen penjualan gaya HKA / D'Pro (D2) ----------
```

Pada `enum ModeDokumen {`

```text
Mode dokumen penjualan. EVENT membuka frekuensi dan seksi per baris (kolom Qty × Freq).
```

### TampilanEvent

Pada `enum TampilanEvent {`

```text
Tampilan cetak dokumen mode event: RINCI = satu halaman rinci; RINGKAS = ringkasan + lampiran RAB (penawaran: RAB saja)
```

### JenisNilai

Pada `enum JenisNilai {`

```text
Cara hitung diskon dokumen, management fee, dan butir rencana termin
```

### StatusKomersial

Pada `enum StatusKomersial {`

```text
Status komersial penawaran, diisi tangan, tidak menyentuh jurnal. Terpisah dari StatusDokumen yang diturunkan dari progres.
```

### ResetNomor

Pada `enum ResetNomor {`

```text
Kapan penghitung nomor cetak kembali ke 1
```

### RencanaTermin

Pada `model RencanaTermin {`

```text
Jadwal termin pembayaran penawaran/pesanan. TIDAK berjurnal: tagihan termin hanya cetakan;
uang yang masuk dicatat sebagai UangMukaPelanggan dengan rencanaTerminId; pendapatan tetap diakui di faktur (K9, PSAK 72).
Tepat satu dari penawaranId / pesananId terisi (CHECK di migration.sql). Disalin dari penawaran ke pesanan saat konversi.
```

### RencanaTermin > perusahaanId

Pada `perusahaanId String              @default("utama")`

```text
selalu sama dengan perusahaan dokumen induknya; disimpan supaya nomorCetak unik per perusahaan
```

### RencanaTermin > no

Pada `no           Int`

```text
1..4, urut tampil; butir terakhir selalu "sisa"
```

### RencanaTermin > label

Pada `label        String`

```text
≤ 40 karakter; kosong saat simpan = "Termin {no}"
```

### RencanaTermin > nilai

Pada `nilai        Decimal             @default(0) @db.Decimal(18, 2)`

```text
isian pengguna (persen atau rupiah sebelum PPN); diabaikan untuk butir terakhir
```

### RencanaTermin > jumlah

Pada `jumlah       Decimal             @db.Decimal(18, 2)`

```text
hasil penyelesaian: rupiah DPP termin (sebelum PPN), > 0
```

### RencanaTermin > persen

Pada `persen       Decimal             @db.Decimal(7, 2)`

```text
jumlah / basis × 100, dua desimal
```

### RencanaTermin > nomorCetak

Pada `nomorCetak   String?`

```text
nomor tagihan termin (diisi saat diterbitkan, bila format nomor "tagihan-termin" aktif atau diisi manual)
```

### RencanaTermin > ditagihPada

Pada `ditagihPada  DateTime?`

```text
kapan tagihan termin diterbitkan; null = belum ditagih
```

### FormatNomor

Pada `model FormatNomor {`

```text
Format nomor cetak per perusahaan per jenis dokumen, mis. "{SEQ3}/{KODE}-INV2/{ROMAN}/{YYYY}".
Tidak ada baris (atau aktif = false) = nomor cetak mati untuk jenis itu; cetakan memakai nomor internal.
```

### FormatNomor > jenis

Pada `jenis        String`

```text
"penawaran" | "faktur" | "kwitansi" | "kwitansi-dp" | "tagihan-termin" (daftar JENIS_NOMOR_CETAK di src/lib/nomorCetak.ts)
```

### FormatNomor > pola

Pada `pola         String`

```text
3-60 karakter, wajib memuat {SEQ}, {SEQ2}, atau {SEQ3}
```

### FormatNomor > prefiks

Pada `prefiks      String     @default("")`

```text
nilai {PREFIX}: ^[A-Z0-9]{0,8}$
```

### FormatNomor > kode

Pada `kode         String     @default("")`

```text
nilai {KODE}: ^[A-Z0-9-]{0,12}$; kosong = Perusahaan.kode
```

### FormatNomor > digit

Pada `digit        Int        @default(4)`

```text
lebar {SEQ}: 3-8
```

### FormatNomor > kunciDeret

Pada `kunciDeret   String`

```text
deret penghitung: jenis yang memakai kunci sama berbagi urutan (buku agenda surat). Bawaan = jenis
```

### PenghitungNomor

Pada `model PenghitungNomor {`

```text
Penghitung atomik nomor cetak. Kunci gabungan (bukan cuid) karena dinaikkan lewat
INSERT ... ON CONFLICT DO UPDATE ... RETURNING di dalam transaksi dokumen (src/lib/nomorCetak.ts).
```

### PenghitungNomor > periode

Pada `periode      String`

```text
"2026" (TAHUNAN), "2026-09" (BULANAN), "-" (TIDAK_PERNAH), dihitung dari tanggal dokumen di ZONA_WAKTU
```

### PenghitungNomor > nilai

Pada `nilai        Int        @default(0)`

```text
nomor terakhir yang sudah dibagikan
```

### PengaturanDokumenPenjualan

Pada `model PengaturanDokumenPenjualan {`

```text
Bawaan dokumen penjualan per perusahaan (isian awal formulir). Tidak ada baris = konstanta bawaan di src/lib/dokumenPenjualan.ts
(daftar seksi HKA dan teks pembuka/penutup proposal D'Pro).
```

### PengaturanDokumenPenjualan > syaratPembayaran

Pada `syaratPembayaran     String?`

```text
isian awal syarat pembayaran (≤ 3000)
```

### PengaturanDokumenPenjualan > daftarSeksi

Pada `daftarSeksi          String[]      @default([])`

```text
pilihan seksi baris (≤ 60 butir, tiap ≤ 60 karakter, unik tanpa beda huruf besar)
```

### PengaturanDokumenPenjualan > teksPembukaPenawaran

Pada `teksPembukaPenawaran String?`

```text
isian awal paragraf pembuka/penutup penawaran (≤ 3000)
```

### JenisDokumenCetak

Pada `enum JenisDokumenCetak {`

```text
---------- Cetak & kop surat (D3) ----------
```

Pada `enum JenisDokumenCetak {`

```text
Jenis dokumen yang punya template cetak per kop. Laporan proyek tidak memakai template.
```

### TataLetakCetak

Pada `enum TataLetakCetak {`

```text
Tata letak PDF. HKA_* = tata letak generik HKA (dokumen mode event otomatis memakai tampilan event HKA
bertema kop ini). DPRO_* = desain Figma D'Pro. KWITANSI_ENTITAS = kwitansi/invoice tulisan per gaya entitas
(butuh KopSurat.gayaEntitas). KWITANSI_POLOS = kwitansi teks tanpa gambar (pola SMARA).
```

### GayaAngka

Pada `enum GayaAngka {`

```text
TITIK = "Rp 1.234.567" (gaya Indonesia, bawaan semua tata letak). KOMA = "1,234,567" (gaya Figma D'Pro, hanya bila dipilih di template).
```

### GayaEntitas

Pada `enum GayaEntitas {`

```text
Gaya entitas D'Pro: folder aset bawaan src/aset-cetak/<gaya huruf kecil> dan parameter kwitansi per entitas.
```

### JenisAsetKop

Pada `enum JenisAsetKop {`

```text
Slot gambar kop. TANDA_TANGAN dan STEMPEL tidak pernah punya aset bawaan (hanya unggahan privat).
```

### KopSurat

Pada `model KopSurat {`

```text
Kop surat milik satu perusahaan: gaya, warna, tata letak, aset gambar, dan penimpa identitas cetak.
Kolom identitas kosong = kolom bernama sama di Perusahaan (D1). Hapus lunak: dokumen lama boleh tetap
menunjuknya, tetapi saat dicetak kop terhapus diganti kop bawaan perusahaan (src/lib/cetak/kop.ts).
```

### KopSurat > nama

Pada `nama          String`

```text
1-80 karakter; unik tanpa beda huruf besar di antara kop belum terhapus milik perusahaan yang sama (dicek aplikasi)
```

### KopSurat > bawaan

Pada `bawaan        Boolean        @default(false)`

```text
Satu kop bawaan per perusahaan, dijaga aksi kop dalam satu transaksi (bukan indeks parsial, lihat D3 §2.4)
```

### KopSurat > gayaEntitas

Pada `gayaEntitas   GayaEntitas?`

```text
null = kop generik HKA (tanpa aset bawaan repo); selain itu folder aset bawaan + parameter kwitansi entitas
```

### KopSurat > tataLetakUmum

Pada `tataLetakUmum TataLetakCetak @default(HKA_STANDAR)`

```text
Tata letak untuk jenis dokumen yang tidak punya baris TemplateCetak; hanya nilai HKA_*
```

### KopSurat > judulMerek

Pada `judulMerek    String?`

```text
Khusus kop (tidak ada di Perusahaan)
≤60, judul merek di kepala tengah/minimal (HKA brand_title); kosong = nama perusahaan
```

### KopSurat > teksKepala

Pada `teksKepala    String?`

```text
≤120, tagline kepala (HKA header_text)
```

### KopSurat > facebook

Pada `facebook      String?`

```text
≤60
```

### KopSurat > alamatKaki

Pada `alamatKaki    String?`

```text
≤200, teks putih di pita gelombang bermerek/surat (maks 3 baris × 45 karakter tercetak)
```

### KopSurat > teksKaki

Pada `teksKaki      String?`

```text
≤150, kaki tengah tata letak standar/minimal
```

### KopSurat > singkatanBank

Pada `singkatanBank String?`

```text
≤20, nama bank singkat untuk kwitansi dan Nb. proposal, mis. "BCA"; kosong = namaBank
```

### KopSurat > catatanBank

Pada `catatanBank   String?`

```text
≤120, baris di atas tabel rekening bermerek (HKA bank_note)
```

### KopSurat > teksSalam

Pada `teksSalam     String  @default("Hormat kami,")`

```text
≤120; kosong saat simpan dikembalikan ke "Hormat kami,"
```

### KopSurat > namaKontak

Pada `namaKontak    String?`

```text
≤80, kontak "Nb." proposal D'Pro; kosong = penandaTangan
```

### KopSurat > teleponKontak

Pada `teleponKontak String?`

```text
≤40; kosong = telepon
```

### KopSurat > namaLegal

Pada `namaLegal            String?`

```text
Penimpa identitas Perusahaan (D1); kosong = nilai Perusahaan. Dipakai untuk varian kop (mis. rekening atau penanda tangan lain)
```

### KopSurat > warnaAksen

Pada `warnaAksen      String  @default("#111111")`

```text
Tampilan (semua warna ^#[0-9A-F]{6}$, disimpan huruf besar)
HKA: kepala tabel, garis, gelombang. D'Pro: merah kepala tabel
```

### KopSurat > warnaUtama

Pada `warnaUtama      String  @default("#1F3550")`

```text
HKA: judul bermerek. D'Pro: navy label, garis tabel, Grand Total
```

### KopSurat > warnaSekunder

Pada `warnaSekunder   String  @default("#003E9F")`

```text
D'Pro: biru baris Total / TOTAL BIAYA LANGSUNG
```

### KopSurat > warnaLembut

Pada `warnaLembut     String  @default("#DBE4F0")`

```text
D'Pro: latar Management Fee / DISCOUNT / ADD ON
```

### KopSurat > warnaTinta

Pada `warnaTinta      String  @default("#111111")`

```text
Teks isi
```

### KopSurat > tampilLogo

Pada `tampilLogo      Boolean @default(true)`

```text
Hanya tata letak HKA_STANDAR (sama seperti HKA show_logo)
```

### KopSurat > tampilWatermark

Pada `tampilWatermark Boolean @default(false)`

```text
Logo pudar 22% di tengah halaman (tata letak HKA_*)
```

### KopSurat > penawaran

Pada `penawaran  PenawaranPenjualan[]`

```text
relasi balik kolom kopSuratId milik D2
```

### TemplateCetak

Pada `model TemplateCetak {`

```text
Pilihan tata letak per kop per jenis dokumen. Tidak ada baris = KopSurat.tataLetakUmum, A4, gaya angka bawaan.
```

### TemplateCetak > gayaAngka

Pada `gayaAngka         GayaAngka?`

```text
null = bawaan tata letak (TITIK untuk semua tata letak)
```

### TemplateCetak > judul

Pada `judul             String?`

```text
≤60; null = judul bawaan jenis. Kalah oleh judulCetak dokumen (D2)
```

### TemplateCetak > tandaTanganBawaan

Pada `tandaTanganBawaan Boolean           @default(true)`

```text
Nilai awal kotak "Bubuhkan tanda tangan & stempel" di panel cetak
```

### AsetKopSurat

Pada `model AsetKopSurat {`

```text
Gambar unggahan untuk satu slot kop. Isi biner ada di Berkas/IsiBerkas (D7, jenisEntitas "kop-surat",
folder KOP, hak lihat = pengaturan.tulis). Slot tanpa baris ini memakai aset bawaan repo menurut
KopSurat.gayaEntitas (kecuali TANDA_TANGAN dan STEMPEL).
```

### AsetKopSurat > lebarPx

Pada `lebarPx    Int`

```text
Dimensi asli (dibaca periksaGambar saat unggah), untuk menjaga rasio dan validasi
```

### JenisTahapLead

Pada `enum JenisTahapLead {`

```text
---------- CRM (hasil peleburan HKA Console, D4) ----------
```

Pada `enum JenisTahapLead {`

```text
Jenis tahap pipeline. Status lead = jenis tahapnya (tidak disimpan terpisah).
```

### StatusTindakLanjut

Pada `enum StatusTindakLanjut {`

```text
Status pengingat tindak lanjut. "Terlambat" tidak disimpan: dihitung saat tampil (MENUNGGU dan jatuh tempo sudah lewat).
```

### JenisAktivitasLead

Pada `enum JenisAktivitasLead {`

```text
Jenis entri linimasa lead. Teks tampilan dirangkai saat tampil dari jenis + meta (src/lib/crm.ts, teksAktivitas).
```

### TahapLead

Pada `model TahapLead {`

```text
Tahap pipeline per perusahaan. Urutan = urutan kolom kanban dan corong; tahap urutan terkecil = tahap awal lead baru (wajib BERJALAN).
```

### TahapLead > urutan

Pada `urutan       Int`

```text
1, 2, 3, ... rapat tanpa celah (dirapikan ulang setiap tambah/hapus/geser)
```

### SumberLead

Pada `model SumberLead {`

```text
Daftar pilihan sumber lead per perusahaan. Lead menyimpan NAMA sumber (teks), jadi menghapus sumber tidak mengubah lead lama.
```

### Lead

Pada `model Lead {`

```text
Calon klien (lead) CRM. Milik satu perusahaan; perusahaan tidak bisa diganti setelah dibuat (tahap per perusahaan berbeda).
```

### Lead > nama

Pada `nama              String`

```text
Nama orang yang dihubungi
```

### Lead > namaUsaha

Pada `namaUsaha         String`

```text
Nama perusahaan/usaha calon klien; disalin ke Pelanggan.nama saat konversi
```

### Lead > sumber

Pada `sumber            String`

```text
Nama sumber lead saat dicatat (teks dari daftar SumberLead perusahaan lead)
```

### Lead > catatan

Pada `catatan           String?`

```text
Catatan tetap pada lead (berbeda dari catatan linimasa di AktivitasLead)
```

### Lead > tag

Pada `tag               String[]   @default([])`

```text
Tag huruf kecil, tanpa duplikat, maksimal 20
```

### Lead > fieldTambahan

Pada `fieldTambahan     Json       @default("{}")`

```text
Pasangan nama → nilai teks bebas (custom_fields HKA), maksimal 30 pasangan
```

### Lead > alasanMenangKalah

Pada `alasanMenangKalah String?`

```text
Alasan menang/kalah; wajib saat masuk tahap KALAH, dikosongkan saat kembali ke BERJALAN
```

### Lead > ditutupPada

Pada `ditutupPada       DateTime?`

```text
Diisi saat masuk tahap MENANG/KALAH, dikosongkan saat kembali ke BERJALAN
```

### Lead > dihapusPada

Pada `dihapusPada       DateTime?`

```text
Arsip (hapus lunak). Lead terarsip disembunyikan dari daftar, kanban, statistik, pencarian, dan pengingat.
```

### Lead > pesanan

Pada `pesanan      PesananPenjualan[]`

```text
Pesanan yang leadId-nya disalin dari penawaran saat konversi (kolom milik D2)
```

### AktivitasLead

Pada `model AktivitasLead {`

```text
Entri linimasa lead. Tidak bisa diubah atau dihapus dari aplikasi.
```

### AktivitasLead > isi

Pada `isi          String?`

```text
Isi catatan (jenis CATATAN), 1-5000 karakter
```

### AktivitasLead > meta

Pada `meta         Json               @default("{}")`

```text
Rincian per jenis (tabel D4 §3.6), dipakai merangkai teks saat tampil
```

### TindakLanjut

Pada `model TindakLanjut {`

```text
Pengingat tindak lanjut; boleh tanpa lead (pengingat umum). Bila ada lead, perusahaanId = perusahaan lead.
```

### TindakLanjut > diingatkanPada

Pada `diingatkanPada DateTime?`

```text
Waktu notifikasi jatuh tempo dikirim; null = belum. Dikosongkan lagi bila jatuh tempo diubah.
```

### ModeBagiHasil

Pada `enum ModeBagiHasil {`

```text
---------- Keuangan proyek (peleburan HKA, D5) ----------
```

Pada `enum ModeBagiHasil {`

```text
Mode bagian mitra (HKA partner.mode): PERSEN dari sisa setelah nominal tetap, atau NOMINAL rupiah tetap
```

### JenisPembayaranMitra

Pada `enum JenisPembayaranMitra {`

```text
Jenis Pembayaran ke Mitra (HKA payout.kind): MODAL = pengembalian talangan, LABA = bagi laba
```

### KategoriAnggaran

Pada `model KategoriAnggaran {`

```text
Kategori anggaran proyek (HKA CATEGORIES + kategori buatan pengguna/impor). Global untuk semua
perusahaan karena bagan akun dan pemetaannya bersama (K2). Realisasi per kategori dibaca dari jurnal
bertanda proyek lewat AkunKategoriAnggaran.
```

### KategoriAnggaran > nama

Pada `nama       String`

```text
Nama tampil, spasi dirapikan, 1-60 karakter
```

### KategoriAnggaran > namaKunci

Pada `namaKunci  String   @unique`

```text
nama huruf kecil dengan spasi tunggal: kunci unik tanpa beda huruf besar (pengganti _canon HKA)
```

### KategoriAnggaran > urutan

Pada `urutan     Int      @default(1000)`

```text
Urutan tampil; kategori bawaan 10, 20, ... 90, buatan pengguna/impor 1000
```

### KategoriAnggaran > bawaan

Pada `bawaan     Boolean  @default(false)`

```text
true untuk 9 kategori bawaan HKA (boleh diganti nama, tidak boleh dihapus selama dipakai)
```

### StatusItemBiaya

Pada `enum StatusItemBiaya {`

```text
Status item Katalog Biaya. Item baru dari selain Pemilik/Superadmin (dan item impor yang perlu dicek) MENUNGGU dan
belum muncul di pilihan baris anggaran sampai diverifikasi; DITOLAK = pengajuan item barunya ditolak Pemilik.
```

### ItemBiaya

Pada `model ItemBiaya {`

```text
Katalog Biaya: item biaya baku beserta satuan dan harga paten (src/lib/katalogBiaya.ts). Global untuk semua
perusahaan seperti KategoriAnggaran, dan berdiri sendiri: dipakai Baris Anggaran proyek sekarang, nanti Kas Keluar
atau kasbon. Pemakai menyimpan salinan nama, satuan, dan harga saat item dipilih, jadi perubahan harga di sini tidak
mengubah baris lama. Harga diubah langsung oleh Pemilik/Superadmin, peran lain lewat PengajuanPerubahan
HARGA_ITEM_BIAYA. Kategori lewat tabel hubung KategoriItemBiaya (satu item boleh di beberapa kategori).
```

### ItemBiaya > nama

Pada `nama         String`

```text
Nama tampil, spasi dirapikan, 1-150 karakter
```

### ItemBiaya > namaKunci

Pada `namaKunci    String          @unique`

```text
nama huruf kecil dengan spasi tunggal: kunci unik tanpa beda huruf besar (sama dengan KategoriAnggaran)
```

### ItemBiaya > satuan

Pada `satuan       String`

```text
Satuan baku (pcs, unit, paket, hari, orang, ...), 1-20 karakter
```

### ItemBiaya > harga

Pada `harga        Decimal         @db.Decimal(18, 2)`

```text
Harga satuan baku tanpa PPN, rupiah, tidak negatif
```

### ItemBiaya > aktif

Pada `aktif        Boolean         @default(true)`

```text
false = tidak muncul di pilihan baru (baris lama yang memakainya tetap)
```

### ItemBiaya > catatan

Pada `catatan      String?`

```text
Catatan asal harga (mis. hasil impor kwitansi), ≤500
```

### ItemBiaya > dibuatOlehId

Pada `dibuatOlehId String?`

```text
Pembuat, tanpa FK seperti RiwayatHargaBarang
```

### KategoriItemBiaya

Pada `model KategoriItemBiaya {`

```text
Hubungan banyak ke banyak Katalog Biaya dan KategoriAnggaran. Kategori yang masih dipakai item tidak bisa dihapus.
```

### RiwayatHargaItemBiaya

Pada `model RiwayatHargaItemBiaya {`

```text
Riwayat harga item Katalog Biaya: tiap perubahan harga (langsung oleh Pemilik, lewat pengajuan yang disetujui, atau
impor) beserta pelaku dan pengajuannya. Pengguna disimpan tanpa FK seperti LogAktivitas.
```

### RiwayatHargaItemBiaya > hargaLama

Pada `hargaLama    Decimal?            @db.Decimal(18, 2)`

```text
null = harga pertama (item baru atau impor)
```

### RiwayatHargaItemBiaya > pengajuanId

Pada `pengajuanId  String?`

```text
Pengajuan yang menghasilkan perubahan ini (null = langsung atau impor)
```

### AkunKategoriAnggaran

Pada `model AkunKategoriAnggaran {`

```text
Pemetaan akun beban → kategori anggaran. Satu akun paling banyak satu kategori (akunId sebagai PK).
Akun kelompok boleh dipetakan: berlaku untuk seluruh keturunannya kecuali keturunan yang dipetakan
sendiri (pemetaan terdekat menang, lihat kategoriUntukAkun di src/lib/kategoriAnggaran.ts).
```

### BarisAnggaranProyek

Pada `model BarisAnggaranProyek {`

```text
Baris anggaran (rencana biaya) proyek per kategori (HKA project_budget_lines). Tanpa jurnal.
Perusahaan dibaca dari proyek (anak proyek, tanpa kolom perusahaanId sendiri).
```

### BarisAnggaranProyek > deskripsi

Pada `deskripsi         String`

```text
Uraian item (HKA description), 1-200 karakter
```

### BarisAnggaranProyek > vendor

Pada `vendor            String?`

```text
Vendor/mitra rencana, teks bebas ≤120
```

### BarisAnggaranProyek > rencana

Pada `rencana           Decimal             @default(0) @db.Decimal(18, 2)`

```text
Rencana biaya tanpa PPN (HKA planned), 0 s.d. 10 triliun
```

### BarisAnggaranProyek > catatan

Pada `catatan           String?`

```text
Catatan ≤1000
```

### BarisAnggaranProyek > nilaiAcuan

Pada `nilaiAcuan        Decimal?            @db.Decimal(18, 2)`

```text
Nilai baris di dokumen sumber saat terakhir disinkron (HKA ref_amount); acuan, tidak masuk hitungan
```

### BarisAnggaranProyek > sumberPenawaranId

Pada `sumberPenawaranId String?`

```text
Dokumen sumber impor (paling banyak satu terisi, CHECK di migrasi). SetNull supaya hapus penawaran/pesanan lama tidak terhalang
```

### BarisAnggaranProyek > kunciSumber

Pada `kunciSumber       String?`

```text
Kunci baris sumber "{nama}|{bagian}|{n}" huruf kecil (HKA source_key)
```

### BarisAnggaranProyek > tandaSumber

Pada `tandaSumber       String?`

```text
16 karakter awal SHA-1 isi dokumen sumber saat terakhir disinkron (HKA source_sig)
```

### BarisAnggaranProyek > dihapusDariSumber

Pada `dihapusDariSumber Boolean             @default(false)`

```text
true bila baris ini tidak ada lagi di dokumen sumber (HKA removed_from_quotation); tetap dihitung di anggaran
```

### BarisAnggaranProyek > itemBiayaId

Pada `itemBiayaId       String?`

```text
Item Katalog Biaya yang dipilih (null = uraian bebas). Saat dipilih, deskripsi, satuan, dan hargaSatuan disalin
dari item dan rencana = jumlah × hargaSatuan (CHECK di migrasi 20261210120100_katalog_biaya_aturan). Perubahan
harga katalog sesudahnya tidak mengubah salinan ini.
```

### GradeEvent

Pada `model GradeEvent {`

```text
Grade event A sampai D beserta margin yang dicari, dihitung dari harga jual (src/lib/gradeEvent.ts). Satu baris per
grade, diisi migrasi 20261214090000_grade_event (20/15/10/5) dan hanya diubah Superadmin/Pemilik (hak
grade-event.kelola). CHECK di migrasi: kode A sampai D, margin 0 sampai kurang dari 100.
```

### GradeEvent > diubahOlehId

Pada `diubahOlehId   String?`

```text
Pengubah terakhir (tanpa FK, seperti log aktivitas); null = nilai awal dari migrasi
```

### GradeProyek

Pada `model GradeProyek {`

```text
Grade yang ditetapkan ke satu proyek (event). Tanpa baris = belum digrade. Dipisah dari Proyek supaya grade tidak ikut
terbaca kueri Proyek tanpa select (mis. formulir data induk yang mengirim seluruh baris ke peramban) dan tidak
menggeser Proyek.diubahPada yang dipakai sinkron dproabsent. Usulan harga jual dihitung saat dilihat, tidak disimpan.
```

### AcuanEvent

Pada `model AcuanEvent {`

```text
Acuan kebutuhan per jenis event (src/lib/acuanEvent.ts), satu baris per jenis. `isi` memuat NET dan harga jual, jadi
tidak boleh dikirim utuh ke peramban. Dimuat dari berkas di luar repo lewat skrip/impor-acuan-event.ts.
```

### AcuanEvent > sidik

Pada `sidik           String`

```text
SHA-256 isi berkas sumber, supaya impor ulang tidak menulis tanpa perubahan
```

### ContohRab

Pada `model ContohRab {`

```text
RAB acara lama baris per baris (src/lib/tabelRab.ts), titik awal rancangan berbentuk tabel. `isi` memuat NET dan harga
jual lama, dan `tanda` serta `barangBerNet` memuat keterangan harga, jadi ketiganya hanya untuk pemegang
grade-event.kelola. Dimuat dari berkas di luar repo lewat skrip/impor-contoh-rab.ts.
```

### ContohRab > tanggal

Pada `tanggal      String?`

```text
Teks YYYY-MM atau YYYY-MM-DD, karena tidak semua RAB lama mencatat harinya
```

### ContohRab > ditahan

Pada `ditahan      Boolean    @default(false)`

```text
Sumbernya belum pasti: tetap bisa dipilih, tetapi tidak pernah menjadi pilihan awal
```

### RancanganEvent

Pada `model RancanganEvent {`

```text
Rancangan RAB yang disusun dari acuan sebelum menjadi anggaran proyek. `butir` memuat NET, jadi hanya dikirim ke
peramban lewat penyaring di src/lib/acuanEvent.ts. `versi` naik tiap simpan untuk menolak formulir usang.
```

### RancanganEvent > dasarHarga

Pada `dasarHarga         String                 @default("median")`

```text
terendah, median, atau tertinggi
```

### RancanganEvent > penerapan

Pada `penerapan          Json?`

```text
Yang ditulis saat diterapkan (baris anggaran dan grade proyek), pembanding saat penerapan dibatalkan. Null = belum
diterapkan, atau diterapkan sebelum alur persetujuan ada (tidak bisa dibatalkan sekaligus)
```

### RancanganEvent > statusPersetujuan

Pada `statusPersetujuan  StatusPersetujuan      @default(DRAFT)`

```text
Persetujuan Pemilik (src/lib/aksi/acuanEvent.ts). DITOLAK = dikembalikan dengan catatan, boleh diubah lagi.
DISETUJUI selalu punya baris PersetujuanRancangan; yang berlaku adalah versi terbesar.
```

### RancanganEvent > tabel

Pada `tabel              Json?`

```text
Bagian berhuruf dan contoh asal rancangan berbentuk tabel (TabelRancangan di src/lib/tabelRab.ts). Null = rancangan
bentuk lama yang diringkas per kebutuhan
```

### PersetujuanRancangan

Pada `model PersetujuanRancangan {`

```text
Potret rancangan saat disetujui, satu baris per persetujuan. Tidak pernah diubah atau dihapus: dijaga trigger
persetujuan_rancangan_tetap di migrasi 20261223090000. Tanpa FK ke Pengguna, Proyek, atau GradeEvent supaya data
lain tidak bisa mengubahnya. `butir`, gradeKode, marginPersen, dan totalNet hanya untuk Superadmin dan Pemilik.
```

### PersetujuanRancangan > versi

Pada `versi             Int`

```text
RancanganEvent.versi yang disetujui
```

### PersetujuanRancangan > butir

Pada `butir             Json`

```text
Butir terpilih: jumlah, vendor, NET satuan, harga resmi satuan, jumlah harga (ButirPotret)
```

### PersetujuanRancangan > tabel

Pada `tabel             Json?`

```text
Lima kolom berikut hanya terisi untuk rancangan berbentuk tabel
```

### BarangPemasok

Pada `model BarangPemasok {`

```text
Barang atau jasa yang pernah diambil dari satu pemasok menurut RAB (src/lib/barangPemasok.ts). NET hanya untuk
Superadmin dan Pemilik. Satu baris RAB dengan beberapa vendor menjadi beberapa baris bertanda `bersama`.
```

### BarangPemasok > tertulisDiRab

Pada `tertulisDiRab   String?`

```text
Nama vendor persis seperti di RAB
```

### BarangPemasok > bersama

Pada `bersama         Boolean              @default(false)`

```text
NET satu baris RAB untuk beberapa vendor sekaligus: jangan dijumlahkan per vendor
```

### BarangPemasok > perluDicek

Pada `perluDicek      Boolean              @default(false)`

```text
Sumbernya belum dipastikan, jadi harganya bukan acuan
```

### MitraProyek

Pada `model MitraProyek {`

```text
Mitra bagi hasil proyek (HKA project_partners). Urutan (naik) menentukan siapa yang dibayar dulu di
antara mitra NOMINAL. Anak proyek: perusahaan dibaca dari proyek.
```

### MitraProyek > mitraIndukId

Pada `mitraIndukId String`

```text
Data induk mitra. `nama` di bawah salinan nama mitra saat ditautkan (dibaca laporan lama).
```

### MitraProyek > nama

Pada `nama         String`

```text
1-120 karakter, tidak harus unik (HKA)
```

### MitraProyek > nilai

Pada `nilai        Decimal       @db.Decimal(18, 2)`

```text
PERSEN: 0 < nilai ≤ 100 (persen dari sisa setelah nominal tetap). NOMINAL: 0 < nilai ≤ 10 triliun rupiah
```

### MitraProyek > catatan

Pada `catatan      String?`

```text
Catatan ≤1000
```

### MitraProyek > urutan

Pada `urutan       Int           @default(0)`

```text
Bawaan = urutan terbesar di proyek + 1 saat dibuat (setara urutan created_at HKA)
```

### TalanganMitra

Pada `model TalanganMitra {`

```text
Talangan Mitra (TLM): biaya proyek yang dibayar mitra dengan uangnya sendiri (HKA cost funded_by = mitra).
Jurnal JU-TLM saat disetujui: Dr akun beban pilihan / Cr Hutang Mitra Proyek, bertanda proyek.
Ikut alur persetujuan (BERKAS "talanganMitra" di src/lib/persetujuan.ts).
```

### TalanganMitra > tanggal

Pada `tanggal           DateTime`

```text
Tanggal biaya (dipilih pengguna, tidak boleh di masa depan); jurnal memakai tanggal ini
```

### TalanganMitra > perusahaanId

Pada `perusahaanId      String            @default("utama")`

```text
Diwarisi dari proyek (bukan dari formulir)
```

### TalanganMitra > akunBebanId

Pada `akunBebanId       String`

```text
Akun beban rinci yang didebit; kategorinya mengikuti pemetaan akun (tidak disimpan di sini)
```

### TalanganMitra > deskripsi

Pada `deskripsi         String`

```text
Uraian (HKA description) 1-200; vendor ≤120; catatan ≤1000
```

### TalanganMitra > jurnalId

Pada `jurnalId          String?           @unique`

```text
Terisi setelah dijurnal (langsung bila persetujuan mati, atau saat disetujui)
```

### TalanganMitra > statusPersetujuan

Pada `statusPersetujuan StatusPersetujuan @default(DRAFT)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts
```

### TalanganMitra > dibuatOlehId

Pada `dibuatOlehId      String?`

```text
Pengguna pembuat draf (temuan tinjau T2 no. 10): tidak boleh menyetujui dokumen ini. Null untuk dokumen lama dan skrip.
```

### PembayaranMitra

Pada `model PembayaranMitra {`

```text
Pembayaran ke Mitra (BYM): MODAL = pengembalian talangan (Dr Hutang Mitra Proyek / Cr Kas),
LABA = bagi laba (Dr Bagi Hasil Mitra Proyek / Cr Kas). Jurnal JU-BYM bertanda proyek.
Ikut alur persetujuan (BERKAS "pembayaranMitra").
```

### PembayaranMitra > jenis

Pada `jenis             JenisPembayaranMitra @default(LABA)`

```text
Bawaan LABA mengikuti HKA (kind = profit); formulir memilih MODAL bila masih ada modal terutang
```

### PembayaranMitra > akunKasId

Pada `akunKasId         String`

```text
Akun kas/bank sumber pembayaran (kasBank, rinci, milik perusahaan dokumen atau bersama)
```

### PembayaranMitra > catatan

Pada `catatan           String?`

```text
Catatan/referensi transfer ≤1000
```

### PembayaranMitra > statusPersetujuan

Pada `statusPersetujuan StatusPersetujuan    @default(DRAFT)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts
```

### PembayaranMitra > dibuatOlehId

Pada `dibuatOlehId      String?`

```text
Pengguna pembuat draf (temuan tinjau T2 no. 10): tidak boleh menyetujui dokumen ini. Null untuk dokumen lama dan skrip.
```

### PlatformKonten

Pada `enum PlatformKonten {`

```text
============================================================================
Modul Pemasaran (D6): perencana konten, tugas desain, perencana iklan Meta.
Tidak ada yang menjurnal. Kepala data punya perusahaanId; anak membaca dari induk.
============================================================================
```

### StatusKonten

Pada `enum StatusKonten {`

```text
Status kerja konten, urutan = kolom kanban. DITINJAU hanya dicapai lewat ajukanKonten.
```

### StatusPersetujuanKonten

Pada `enum StatusPersetujuanKonten {`

```text
Persetujuan konten oleh pemegang konten.setujui. Terpisah dari StatusPersetujuan (maker-checker dokumen berjurnal).
```

### StatusTugasDesain

Pada `enum StatusTugasDesain {`

```text
Status tugas desain, urutan = kolom kanban. DISETUJUI dan SELESAI hanya oleh pemegang tugas-desain.setujui.
```

### TujuanKampanye

Pada `enum TujuanKampanye {`

```text
Tujuan kampanye mengikuti istilah Meta Ads Manager berbahasa Indonesia.
```

### Konten

Pada `model Konten {`

```text
Konten media sosial (HKA social_posts). Milik satu perusahaan; hapus = arsip lunak.
```

### Konten > jenisKonten

Pada `jenisKonten        String?`

```text
Teks bebas; pilihan formulir dari PengaturanPemasaran.jenisKonten
```

### Konten > pilar

Pada `pilar              String?`

```text
Teks bebas; pilihan formulir dari PengaturanPemasaran.pilarKonten
```

### Konten > tagar

Pada `tagar              String?`

```text
Satu string, mis. "#dpro #event" (seperti HKA)
```

### Konten > tanggalTerbit

Pada `tanggalTerbit      DateTime?`

```text
Tanggal terbit, disimpan pukul 12.00 waktu server seperti tanggal dokumen lain; null = belum dijadwalkan
```

### Konten > jamTerbit

Pada `jamTerbit          String?`

```text
"HH:MM" dibaca dalam ZONA_WAKTU; hanya boleh diisi bila tanggalTerbit diisi
```

### Konten > briefDesain

Pada `briefDesain        String?`

```text
Satu-satunya sumber brief untuk desainer; tugas desain membacanya langsung (tidak disalin)
```

### RiwayatPersetujuanKonten

Pada `model RiwayatPersetujuanKonten {`

```text
Riwayat persetujuan konten (HKA social_approvals), hanya ditambah.
```

### RiwayatPersetujuanKonten > masukan

Pada `masukan      String?`

```text
Catatan pengaju (DIAJUKAN) atau masukan penyetuju (DISETUJUI/DITOLAK)
```

### RiwayatPersetujuanKonten > penggunaId

Pada `penggunaId   String?`

```text
Tanpa relasi Prisma (pola LogAktivitas): riwayat tetap utuh bila pengguna dihapus
```

### TugasDesain

Pada `model TugasDesain {`

```text
Tugas desain (HKA design_tasks). Milik satu perusahaan; hapus = arsip lunak.
```

### TugasDesain > deskripsi

Pada `deskripsi          String?`

```text
Bila tertaut konten: instruksi tambahan (brief tetap di konten). Bila tidak: brief tugas ini.
```

### TugasDesain > konten

Pada `konten             Konten?           @relation(fields: [kontenId], references: [id], onDelete: Restrict)`

```text
Restrict: konten hanya diarsipkan, tidak pernah dihapus fisik oleh aplikasi; hapus fisik (reset, uji)
harus menghapus tugasnya dulu. SetNull akan bentrok dengan CHECK TugasDesain_kunci_konten_cocok.
```

### TugasDesain > kunciKontenAktif

Pada `kunciKontenAktif   String?           @unique`

```text
Salinan kontenId selama tugas belum diarsipkan (null bila tanpa konten atau sudah diarsipkan).
Unik: satu tugas desain aktif per konten di semua jalur.
```

### TugasDesain > catatanRevisi

Pada `catatanRevisi      String?`

```text
Catatan tinjauan terakhir (null bila disetujui tanpa catatan)
```

### RevisiDesain

Pada `model RevisiDesain {`

```text
Satu baris per keputusan tinjauan desain (HKA design_revisions).
```

### RevisiDesain > berkasSebelumnya

Pada `berkasSebelumnya Json`

```text
[{ "id": string, "nama": string }] = berkasBaru baris RevisiDesain sebelumnya (atau [])
```

### RevisiDesain > berkasBaru

Pada `berkasBaru       Json`

```text
[{ "id": string, "nama": string }] berkas hasil aktif saat tinjauan; nama disalin supaya tetap terbaca walau berkas dihapus
```

### Kampanye

Pada `model Kampanye {`

```text
Kampanye iklan Meta (HKA campaigns). Perencanaan saja, tidak menjurnal.
```

### Kampanye > anggaran

Pada `anggaran           Decimal        @default(0) @db.Decimal(18, 2)`

```text
Anggaran rencana, satu angka seperti HKA (tanpa pembeda harian/lifetime)
```

### SetIklan

Pada `model SetIklan {`

```text
Set iklan (Meta: ad set). Proyek dan perusahaan mengikuti kampanye.
```

### SetIklan > usia

Pada `usia       String?`

```text
Teks bebas, mis. "22-40"
```

### Iklan

Pada `model Iklan {`

```text
Iklan di dalam set iklan. Kampanye dibaca lewat setIklan.
```

### Iklan > setIklan

Pada `setIklan        SetIklan @relation(fields: [setIklanId], references: [id], onDelete: Restrict)`

```text
Restrict: set iklan yang masih punya iklan tidak bisa dihapus
```

### Iklan > urlTujuan

Pada `urlTujuan       String?`

```text
Wajib diawali http:// atau https:// bila diisi
```

### MetrikIklan

Pada `model MetrikIklan {`

```text
Laporan hasil harian per kampanye, diketik manual. Satu baris per kampanye per tanggal.
```

### MetrikIklan > hasil

Pada `hasil           Int?`

```text
"Hasil" seperti kolom Results di Ads Manager; null = otomatis dari tujuan kampanye (src/lib/iklan.ts)
```

### MetrikIklan > ctrManual

Pada `ctrManual       Decimal? @db.Decimal(18, 2)`

```text
Nilai ketikan manual menimpa hitungan; null = dihitung dari angka dasar
```

### PengaturanPemasaran

Pada `model PengaturanPemasaran {`

```text
Daftar pilihan jenis & pilar konten per perusahaan (HKA content_types, content_pillars). Tanpa baris = bawaan di src/lib/pemasaran.ts.
perusahaanId sebagai kunci utama tanpa bawaan "utama" (D6 menyimpang dari kontrak): penyimpanan yang lupa
mengirim perusahaan harus gagal, bukan diam-diam menimpa pengaturan DPRO.
```

### LogRekeningKaryawan

Pada `model LogRekeningKaryawan {`

```text
Riwayat perubahan dan verifikasi rekening karyawan (temuan tinjau T2 no. 4). Hanya 4 digit akhir yang disimpan.
```

### LogRekeningKaryawan > sumber

Pada `sumber       String`

```text
ABSEN, FORMULIR, IMPOR, atau VERIFIKASI
```

### LogRekeningKaryawan > rincian

Pada `rincian      String?`

```text
Bagian yang berubah, mis. "nomor rekening, atas nama"
```

### RekapKehadiranDitolak

Pada `model RekapKehadiranDitolak {`

```text
Rekap kehadiran dari dproabsent yang ditolak 409 (versi lama, isi berbeda, atau rekap lama sudah dipakai Honor Event
yang menunggu atau disetujui). Ditampilkan di halaman Penggajian supaya SDM tahu ada koreksi absen yang tertahan.
```

### SetoranPph21

Pada `model SetoranPph21 {`

```text
Setoran PPh 21 per masa pajak (keputusan user sesudah tahap 2 no. 4), maker-checker: jurnal Dr Hutang PPh 21 (2-1310)
/ Cr Kas-Bank dicatat saat disetujui. Penggajian yang masa pajaknya sudah disetor tidak bisa dibatalkan; acuannya
dokumen ini, bukan tebakan dari debit 2-1310. Pembatalan setoran yang sudah disetujui membalik jurnalnya.
```

### SetoranPph21 > masaPajak

Pada `masaPajak          String`

```text
Masa pajak "YYYY-MM"
```

### SetoranPph21 > ntpn

Pada `ntpn               String?`

```text
Nomor Transaksi Penerimaan Negara (16 karakter) atau rujukan bukti lain; salah satu wajib
```

### KomponenPaketBarang

Pada `model KomponenPaketBarang {`

```text
---------- Katalog harga (fitur/katalog-harga) ----------
```

Pada `model KomponenPaketBarang {`

```text
Komponen paket katalog: Barang paket berisi beberapa Barang lain. Harga jual paket = jumlah (harga komponen ×
jumlah), dihitung ulang setiap harga komponen berubah (src/lib/katalog.ts). Satu tingkat: komponen bukan paket.
```

### RiwayatHargaBarang

Pada `model RiwayatHargaBarang {`

```text
Riwayat harga jual Barang (katalog dan data induk). Pengguna disimpan tanpa FK seperti LogAktivitas.
```

### RiwayatHargaBarang > hargaLama

Pada `hargaLama    Decimal? @db.Decimal(18, 2)`

```text
null = harga pertama (barang baru atau impor)
```

### RincianProyekDokumenKas

Pada `model RincianProyekDokumenKas {`

```text
Rincian Kas Keluar per proyek (tahap 3, dimensi proyek per baris jurnal). Saat disetujui tiap rincian menjadi satu
baris jurnal akun lawan dengan proyeknya; baris kas tetap satu (tanpa proyek bila rinciannya campur) supaya tetap
cocok dengan satu mutasi bank di rekonsiliasi. Total rincian = DokumenKas.jumlah, dijaga di src/lib/aksi/jurnal.ts.
```

### RincianProyekDokumenKas > proyekId

Pada `proyekId     String?`

```text
null = bagian tanpa proyek
```

### AlokasiBiayaProyek

Pada `model AlokasiBiayaProyek {`

```text
Alokasi Biaya Proyek (tahap 3, maker-checker): satu jurnal memindahkan biaya yang tercatat tanpa proyek ke beberapa
proyek dengan nominal per proyek. Jurnal saat disetujui (JU-ALB): Dr akun beban dengan proyek tiap baris, Cr akun
beban yang sama tanpa proyek. Laba rugi perusahaan tidak berubah, hanya dimensi proyeknya. Jumlah dibatasi saldo
akun itu yang belum berproyek di tahun yang sama (src/lib/alokasiBiaya.ts). Hak memakai hak Jurnal Umum.
```

### AlokasiBiayaProyek > jumlah

Pada `jumlah             Decimal                   @db.Decimal(18, 2)`

```text
Total semua baris
```

### AlokasiBiayaProyek > dibatalkanPada

Pada `dibatalkanPada     DateTime?`

```text
Pembatalan dokumen yang sudah disetujui: jurnal pembalik bertanggal sama, dokumen tetap sebagai jejak
```

### BarisAlokasiBiayaProyek

Pada `model BarisAlokasiBiayaProyek {`

```text
Satu proyek tujuan di Alokasi Biaya Proyek. Proyek wajib milik perusahaan dokumen dan tidak berulang.
```

### JenisPengajuanPerubahan

Pada `enum JenisPengajuanPerubahan {`

```text
Perubahan yang wajib disetujui Pemilik atau Superadmin bila dilakukan peran lain (PengajuanPerubahan).
```

### JenisPengajuanPerubahan > HARGA_ITEM_BIAYA

Pada `HARGA_ITEM_BIAYA`

```text
Harga item Katalog Biaya (nilaiLama = harga saat diajukan, nilaiBaru = harga diminta)
```

### JenisPengajuanPerubahan > ITEM_BIAYA_BARU

Pada `ITEM_BIAYA_BARU`

```text
Verifikasi item Katalog Biaya baru (nilaiBaru = harganya); disetujui = item TERVERIFIKASI, ditolak = DITOLAK
```

### JenisPengajuanPerubahan > NAMA_ITEM_BIAYA

Pada `NAMA_ITEM_BIAYA`

```text
Nama item Katalog Biaya (teksLama = nama saat diajukan, teksBaru = nama diminta)
```

### JenisPengajuanPerubahan > SATUAN_ITEM_BIAYA

Pada `SATUAN_ITEM_BIAYA`

```text
Satuan item Katalog Biaya (teksLama dan teksBaru seperti nama)
```

### JenisPengajuanPerubahan > AKTIF_ITEM_BIAYA

Pada `AKTIF_ITEM_BIAYA`

```text
Status aktif item Katalog Biaya (teksLama dan teksBaru "aktif" atau "nonaktif")
```

### PengajuanPerubahan

Pada `model PengajuanPerubahan {`

```text
Pengajuan perubahan sensitif ke Pemilik (keputusan pemilik sesudah penyusunan panduan Admin): Harga Minimum barang
dan tutup atau buka kembali tahun buku yang dilakukan selain Pemilik/Superadmin baru berlaku setelah disetujui.
Memakai alur persetujuan dokumen (BERKAS.pengajuanPerubahan di src/lib/persetujuan.ts): lahir MENUNGGU, lalu
DISETUJUI (perubahan diterapkan di transaksi persetujuan) atau DITOLAK. Pengajuan yang ditolak selesai; perubahan
berikutnya diajukan lagi dari formulir asalnya. Satu MENUNGGU per barang (HARGA_MINIMUM) dan satu MENUNGGU per tahun
(TUTUP_BUKU, BUKA_BUKU) dijaga indeks unik parsial di SQL migrasi 20261208100000_pengajuan_perubahan; satu MENUNGGU
per item Katalog Biaya (HARGA_ITEM_BIAYA dan ITEM_BIAYA_BARU) di 20261210120100_katalog_biaya_aturan.
```

### PengajuanPerubahan > nomor

Pada `nomor             String                  @unique`

```text
AJU-YYYY-NNNN
```

### PengajuanPerubahan > tanggal

Pada `tanggal           DateTime                @default(now())`

```text
Waktu pengajuan
```

### PengajuanPerubahan > barangId

Pada `barangId          String?`

```text
HARGA_MINIMUM: barang sasaran. SetNull supaya pengajuan tetap tercatat bila barangnya dihapus
```

### PengajuanPerubahan > itemBiayaId

Pada `itemBiayaId       String?`

```text
HARGA_ITEM_BIAYA dan ITEM_BIAYA_BARU: item Katalog Biaya sasaran. SetNull seperti barangId
```

### PengajuanPerubahan > sasaran

Pada `sasaran           String`

```text
Potret sasaran saat diajukan ("kode nama" barang, atau "Tahun buku 2025") untuk tampilan dan log
```

### PengajuanPerubahan > tahun

Pada `tahun             Int?`

```text
TUTUP_BUKU dan BUKA_BUKU: tahun buku sasaran
```

### PengajuanPerubahan > nilaiLama

Pada `nilaiLama         Decimal?                @db.Decimal(18, 2)`

```text
HARGA_MINIMUM: nilai saat diajukan dan nilai yang diminta. Saat disetujui, nilai lama dibandingkan dengan nilai
barang sekarang; bila sudah berubah, persetujuan ditolak supaya potret usang tidak diterapkan.
```

### PengajuanPerubahan > teksLama

Pada `teksLama          String?`

```text
NAMA_, SATUAN_, dan AKTIF_ITEM_BIAYA: nilai teks saat diajukan dan yang diminta, dibandingkan saat disetujui
seperti nilaiLama
```

### PengajuanPerubahan > perusahaanId

Pada `perusahaanId      String                  @default("utama")`

```text
Pemilik sasaran (barang bersama dan tahun buku = utama); dipakai pastikanTerakses dan notifikasi
```

### PengajuanPerubahan > statusPersetujuan

Pada `statusPersetujuan StatusPersetujuan       @default(MENUNGGU)`

```text
Persetujuan (maker-checker); lihat src/lib/persetujuan.ts
```

### TargetKeuangan

Pada `model TargetKeuangan {`

```text
Target manajemen; lingkup "semua" terpisah dari target masing-masing perusahaan.
```

## prisma/seed.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Seed memanggil aksi server yang sama dengan UI (di luar siklus HTTP), supaya dokumen, stok,
harga pokok rata-rata, dan jurnal dijamin sinkron, bukan menulis tabel satu per satu.
```

### jalankan

Pada `async function jalankan(label: string, fn: () => Promise<void>) {`

```text
Aksi server diakhiri redirect()/revalidatePath() yang melempar di luar Next, tetapi efek DB-nya sudah tersimpan.
```

### main

Pada `await terapkanDataFlagship(db);`

```text
jasa tiket/sponsor/booth + Pelanggan Umum
```

### main > [ppnKeluaran, ppnMasukan, pph23Dimuka, pph23Hutang, bebanPph

Pada `const [ppnKeluaran, ppnMasukan, pph23Dimuka, pph23Hutang, bebanPphFinal] = await Promise.all(["2-1330", "1-180`

```text
Identitas & pajak: usaha kecil non-PKP (faktur tanpa PPN), akun PPh 23 disiapkan agar potongan pajak klien/vendor bisa dicatat
```

### main

Pada `console.log("=== Mata uang & kurs (IDR fungsional, USD & SGD aktif) ===");`

```text
Mata uang: IDR sebagai mata uang fungsional (buku besar selalu rupiah) + mata uang asing yang lazim
dipakai EO (sponsor/artis luar negeri). Kursnya contoh, diperbarui di Pengaturan › Mata Uang & Kurs.
```

### main > awalBulan

Pada `const awalBulan = new Date(Date.UTC(new Date().getFullYear(), new Date().getMonth(), 1));`

```text
Tanggal kurs disimpan tengah malam UTC, sama seperti aksi catatKurs, supaya kunci uniknya konsisten
```

### main > akunSelisihKurs

Pada `const akunSelisihKurs = await akun("5-8530");`

```text
Selisih Kurs: penampung laba/rugi kurs saat piutang/hutang mata uang asing dinilai kembali
```

### main > buatBarang

Pada `const buatBarang = (data: Parameters<typeof db.barang.create>[0]["data"]) => db.barang.create({ data });`

```text
Barang produksi/merchandise (persediaan) + jasa (tanpa stok, akun pendapatan/beban sendiri)
```
