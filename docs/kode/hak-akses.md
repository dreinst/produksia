# Catatan kode: hak akses

Masuk, sesi, peran, hak per dokumen, dan pemulihan kata sandi. Isinya siapa boleh melihat atau mengubah apa dan pemeriksaan di server yang menjaganya.

Berkas yang dibahas:

- `src/app/(aplikasi)/kas-bank/masuk/page.tsx`
- `src/app/(aplikasi)/pengaturan/hak-akses/page.tsx`
- `src/app/(aplikasi)/pengaturan/pengguna/[id]/page.tsx`
- `src/app/(aplikasi)/pengaturan/pengguna/page.tsx`
- `src/app/(aplikasi)/profil/page.tsx`
- `src/lib/aksi/hakAkses.ts`
- `src/lib/aksi/otentikasi.ts`
- `src/lib/aksi/pengguna.ts`
- `src/lib/hakAkses.ts`
- `src/lib/identitasPengguna.ts`
- `src/lib/integrasi/masuk.ts`
- `src/lib/kataSandi.ts`
- `src/lib/matriksHakAkses.ts`
- `src/lib/otentikasi.ts`
- `src/proxy.ts`

## src/app/(aplikasi)/kas-bank/masuk/page.tsx

- `HalamanKasMasuk > lingkup`: Lingkup perusahaan (D1 §7.4, §8.4): satu perusahaan = jurnal miliknya, akun milik perusahaan itu atau bersama, dan proyeknya; gabungan = kueri lama ditambah kolom Perusahaan, pilihan berpemilik diberi akhiran kode perusahaan.
- `HalamanKasMasuk > pf`: pilihan formulir: lingkup perusahaan arsip diperlakukan seperti gabungan (tinjauan P17 butir 4); daftar tetap memakai p
- `HalamanKasMasuk`: utama: hanya isian tersembunyi supaya formulir peran lama tetap sama (penyimpangan P17); lingkup lain dan gabungan: KolomPerusahaan (pilihan wajib di gabungan, supaya Pemilik bisa mencatat lagi)

## src/app/(aplikasi)/pengaturan/hak-akses/page.tsx

- `HalamanHakAkses`: Penanda: peran ini dirender lengkap, jadi kotak yang tidak dicentang berarti dicabut.

## src/app/(aplikasi)/pengaturan/pengguna/[id]/page.tsx

- `HalamanUbahPengguna`: pengguna yang aksesnya lebih luas dari pengelola ini diperlakukan seperti tidak ada (temuan tinjau T1 no. 1)
- `HalamanUbahPengguna > semuaPerusahaan`: pengelola hanya bisa memberi perusahaan yang ia akses sendiri
- `HalamanUbahPengguna > peranTersedia`: peran usang (Kasir) hanya tampil untuk pengguna yang memang masih berperan itu

## src/app/(aplikasi)/pengaturan/pengguna/page.tsx

- `HalamanPengguna > peranBolehDibuat`: peran usang (Kasir) tidak ditawarkan; dokumen penjualan dan nego harga cukup Admin
- `HalamanPengguna > tercakup`: pengguna yang aksesnya lebih luas dari pengelola ini (dan permintaan atur ulangnya) tidak ditampilkan (temuan tinjau T1 no. 1)

## src/app/(aplikasi)/profil/page.tsx

- `HalamanProfil`: eslint-disable-next-line @next/next/no-img-element -- foto privat dari API berhak akses, bukan aset statis

## src/lib/aksi/hakAkses.ts

- `simpanHakAkses`: Menyimpan matriks hak dari formulir: setiap kotak bernama `<PERAN>|<hak>` yang tercentang = boleh. Hanya selisih terhadap bawaan yang disimpan sebagai penyesuaian; yang sama dengan bawaan dihapus. Yang diproses hanya peran yang dirender di formulir (penanda `peranDirender` atau minimal satu kotak tercentang) dan hanya kotak yang memang dirender halaman (kotakMatriks), jadi kotak yang tidak tampil tidak pernah dianggap dicabut. Superadmin/Pemilik tidak bisa diubah; hak di HAK_TERTINGGI_SAJA (hak-akses.kelola, SDM, berkas.akses-penuh) tidak bisa diberikan ke peran lain, walau kotaknya tercentang.
- `simpanHakAkses > ada`: satu kueri di awal, pengganti findUnique per pasangan (delapan peran × 163 kotak)
- `simpanHakAkses > boleh`: harga.nego hanya untuk ADMIN: centang di peran lain diabaikan dan penyesuaian lamanya dihapus
- `simpanHakAkses`: satu tulis per kotak yang berubah (paling banyak delapan peran × semua kotak); batas bawaan Prisma 5 detik bisa terlewati lewat koneksi lambat, dan seluruh simpanan batal
- `pulihkanHakBawaan`: Menghapus semua penyesuaian: setiap peran kembali ke bawaan.

## src/lib/aksi/otentikasi.ts

- `tujuanAman`: Hanya izinkan tujuan di dalam situs ini (cegah open redirect).
- `masuk > ip`: Batasi laju: tolak lebih awal bila akun/IP terkunci karena terlalu banyak percobaan gagal (anti brute-force).
- `masuk > cocok`: Tetap hitung hash walau akun tidak ada, supaya lama respons tidak membocorkan keberadaan akun
- `masuk`: Catatan masuk modul auth (D7 §3.7.3); galatnya ditangkap catatMasuk sehingga tidak menggagalkan masuk
- `samaAman`: Dipakai sekali saat basis data belum punya pengguna sama sekali (pemasangan awal).
- `samaAman`: Bandingkan dua string dengan waktu tetap (cegah timing attack pada kunci pemasangan).
- `buatPemilikPertama`: Cegah perebutan akun: di produksi, membuat Pemilik pertama wajib memakai KUNCI_PEMASANGAN dari server. Basis data kosong yang terekspos internet tidak bisa direbut anonim. Setel env di server, buat akun, lalu hapus env-nya.
- `buatPemilikPertama > kunciServer`: trim kedua sisi: spasi/baris-baru tak sengaja (di env server maupun tempelan pengguna) tidak boleh menggagalkan kunci
- `gantiKataSandi`: Keluarkan semua perangkat lain, lalu buat sesi baru untuk perangkat ini
- `ubahFotoProfil`: Foto profil: satu-satunya bidang profil yang boleh diubah SENDIRI oleh peran apa pun (termasuk Kru/Guest). Nama, email, nomor WhatsApp, dan peran cuma bisa diubah Superadmin/Pemilik lewat Pengaturan › Pengguna (src/lib/aksi/pengguna.ts) - lihat batasan di src/app/(aplikasi)/profil/page.tsx.
- `mintaAturUlang`: ---------- Lupa kata sandi (tanpa email: ditangani Superadmin/Pemilik/Admin lewat tautan sekali pakai) ----------
- `mintaAturUlang`: Pengguna yang lupa kata sandi mengirim permintaan dari halaman masuk. Pesan yang tampil selalu sama (tidak membocorkan apakah nama pengguna ada). Permintaan yang masih terbuka tidak digandakan. Permintaan baru memberi tahu pemegang pengguna.kelola lewat lonceng (lihat beritahuPermintaanAturUlang).
- `beritahuPermintaanAturUlang`: Notifikasi lonceng untuk semua pengguna aktif pemegang pengguna.kelola (selain peminta). Dijalankan sesudah permintaan tersimpan dan di luar transaksinya: bila gagal, permintaan tetap ada dan galatnya hanya dicatat di log server, sehingga respons ke peminta tidak berubah.
- `periksaTautanAturUlang`: Membaca tautan: sah bila status TAUTAN dan belum kedaluwarsa.
- `pakaiTautanAturUlang`: Pengguna memakai tautan: kata sandi baru disimpan, semua sesi lama dicabut, langsung masuk.
- `pakaiTautanAturUlang`: sesi dari tautan atur ulang juga masuk sungguhan, jadi ikut dicatat sebagai MASUK modul auth

## src/lib/aksi/pengguna.ts

- `bacaPeran`: `peranLama` = peran pengguna yang diubah; peran usang (Kasir) hanya boleh dipertahankan, tidak diberikan baru.
- `bacaPeranTambahan`: Peran tambahan dari formulir. undefined berarti formulir tidak mengirim isian peran tambahan (penanda peranTambahanDikirim=1 tidak ada), jadi kolomnya tidak diubah. Nilai yang sama dengan peran utama dan duplikat dibuang; hasilnya diurutkan supaya perbandingan perubahan stabil.
- `ambilSasaran`: Aturan siapa boleh menyentuh akun siapa: akun Superadmin/Pemilik hanya oleh Superadmin/Pemilik.
- `buatPengguna > nomorTelepon`: Wajib untuk semua peran KECUALI Guest (tamu/pihak luar, tidak selalu punya WhatsApp terdaftar).
- `buatPengguna > aksesPelaku`: Pengguna baru tanpa baris akses = semua perusahaan; pelaku berakses terbatas hanya boleh membuat pengguna dengan akses seluas aksesnya sendiri (temuan tinjau T1 no. 1)
- `ubahPengguna`: paksa masuk ulang dengan hak baru
- `aturUlangKataSandi`: permintaan "lupa kata sandi" yang masih terbuka otomatis selesai
- `hapusPengguna`: sesi ikut terhapus (onDelete: Cascade)
- `buatPenggunaFormulir`: ---------- Varian untuk \<FormulirAksi> ----------
- `hapusPenggunaFormulir`: Dipakai lewat .bind(null, id); argumen (prevState, dataFormulir) dari useActionState sengaja diabaikan
- `UMUR_TAUTAN_MS`: ---------- Permintaan atur ulang kata sandi (lupa kata sandi) ----------
- `buatTautanAturUlang`: Membuat tautan sekali pakai (berlaku 24 jam) untuk diberikan langsung ke pengguna (WhatsApp/telepon/lisan).
- `tolakPermintaanAturUlang`: Menolak/menutup permintaan tanpa mengubah kata sandi.
- `aturAksesPerusahaan`: Akses perusahaan pengguna (AksesPerusahaan, brief integrasi 7.3). Minimal satu perusahaan; pengguna yang dicentang semua perusahaan boleh memakai lingkup "Semua perusahaan" (bila perannya juga punya hak itu). Akses akun sendiri tidak bisa diubah, sama dengan peran, supaya admin tidak mengunci dirinya sendiri.
- `aturAksesPerusahaan > aksesPelaku`: Pelaku hanya boleh memberi akses ke perusahaan yang ia akses sendiri (temuan tinjau T1 no. 1); sasaran yang aksesnya lebih luas dari pelaku sudah ditolak ambilSasaran

## src/lib/hakAkses.ts

- `NAMA_COOKIE_SESI`: Hak akses per dokumen & per peran, file ini aman diimpor dari komponen klien (tidak menyentuh basis data). Setiap jenis dokumen punya hak `lihat` / `buat` / `ubah` / `setujui` / `hapus` (tidak semua dokumen punya kelimanya); hak lain (data induk, laporan, pengaturan) per modul. `setujui` adalah hak pemeriksa pada alur maker-checker: yang membuat dokumen tidak pernah boleh menyetujuinya sendiri (dijaga di src/lib/persetujuan.ts), jadi Kasir & Gudang bawaannya hanya punya `buat`, sedangkan Admin/Pemilik/Superadmin punya `setujui`. Bawaan per peran ada di HAK_BAWAAN dan ditulis eksplisit: kunci baru hanya dimiliki peran yang mencantumkannya (untuk Admin lewat HAK_ADMIN_BARU). Superadmin/Pemilik selalu penuh, peran lain bisa diubah di Pengaturan › Hak Akses (tabel HakAksesPeran), hasil akhirnya dihitung `hitungHak` saat sesi dibaca. Pemeriksaan sesungguhnya dilakukan di server: `wajibHak` (halaman) dan `wajibHakAksi` (aksi server).
- `NAMA_COOKIE_SESI`: Nama cookie sesi, didefinisikan di sini agar proxy.ts bisa memakainya tanpa menyeret modul basis data.
- `JALUR_PUBLIK`: Jalur yang terbuka tanpa cookie sesi (dipakai proxy.ts). "/b" = tautan bagi berkas publik; pencocokan hanya jalur itu sendiri atau berawalan "/b/", jadi /buku-besar dan /berkas tetap tertutup. "/api/integrasi/v1" = API internal dproabsent; rutenya memeriksa sendiri tanda tangan HMAC dan menolak permintaan lewat Traefik (src/lib/integrasi/masuk.ts).
- `DOKUMEN_HAK`: ---- sesudah peleburan HKA (urutan tetap, lihat desain HAK.md §1.2) ----
- `DOKUMEN_HAK`: Perubahan sensitif yang wajib disetujui Pemilik bila dilakukan peran lain (src/lib/pengajuanPerubahan.ts). setujui hanya untuk Superadmin/Pemilik (HAK_TERTINGGI_SAJA); lihat = melihat daftar pengajuan di halaman Persetujuan.
- `HAK_LAIN`: Data induk Karyawan & Departemen (termasuk gaji pokok/tunjangan), terpisah dari data-induk, bukan untuk Kasir/Gudang
- `HAK_LAIN`: Data induk Barang & Jasa, Kategori Barang, Gudang (lokasi), dipisah dari data-induk komersial supaya Gudang bisa kelola ini tanpa Pelanggan/Pemasok/Proyek/Bagan Akun
- `HAK_LAIN`: Stok per gudang
- `HAK_LAIN`: Buku besar mutasi, neraca saldo, laba rugi, neraca, arus kas, pajak, status tutup buku
- `HAK_LAIN`: Mengubah bagan akun
- `HAK_LAIN`: Perusahaan & pajak, pemetaan akun, bagan akun standar
- `HAK_LAIN`: Rekonsiliasi event (LPJ) & kas/bank
- `HAK_LAIN`: Impor mutasi rekening & pencocokan
- `HAK_LAIN`: Mengubah harga jual di penawaran/pesanan (nego dengan klien)
- `HAK_LAIN`: Pemetaan akun (standar & tambahan)
- `HAK_LAIN`: hanya Superadmin/Pemilik
- `HAK_LAIN`: ---- sesudah peleburan HKA (urutan tetap, lihat desain HAK.md §1.4) ----
- `HAK_LAIN`: Pilihan "Semua perusahaan" di pemilih lingkup: daftar dan laporan gabungan (D1)
- `HAK_LAIN`: Membubuhkan gambar tanda tangan & stempel di PDF dokumen yang bukan draf (D3)
- `HAK_LAIN`: Tahap pipeline & sumber lead per perusahaan (D4)
- `HAK_LAIN`: Daftar proyek & hitungan pekerjaan per modul, tanpa angka keuangan (D5)
- `HAK_LAIN`: Kategori anggaran proyek & pemetaan akun beban (D5)
- `HAK_LAIN`: Tautan bagi publik bertoken (D7)
- `HAK_LAIN`: Semua folder & proyek terbatas, atur pembatasan, hapus permanen; HAK_TERTINGGI_SAJA (D7)
- `HAK_LAIN`: Tab Keuangan di beranda (D7)
- `HAK_LAIN`: Katalog harga untuk proposal: kategori, item, paket, dan harga (fitur katalog harga)
- `HAK_LAIN`: Katalog Biaya (item biaya baku untuk anggaran proyek dan kas keluar): tambah item dan ajukan harga ke Pemilik. Pemilik/Superadmin mengubah langsung karena perannya, bukan karena hak ini (src/lib/katalogBiaya.ts).
- `HAK_LAIN`: Grade event: margin per grade A sampai D, grade proyek, dan panel harga jual usulan (src/lib/gradeEvent.ts). HAK_TERTINGGI_SAJA: peran lain tidak melihat grade maupun persentasenya.
- `HAK_LAIN`: Acuan RAB per jenis event: menyusun rancangan (kebutuhan, jumlah, vendor, timeline, harga jual). NET, grade, dan margin di halaman yang sama tetap menuntut grade-event.kelola (src/lib/acuanEvent.ts).
- `HAK_LAIN`: Hapus pemasok beserta barang tercatatnya; HAK_TERTINGGI_SAJA. Tambah dan ubah tetap memakai data-induk.tulis.
- `hakDataInduk`: Satu sumber kebenaran untuk hak lihat/ubah tiap slug entitas di /data-induk/[entitas]: Bagan Akun ikut buku besar, Karyawan/Departemen ikut SDM (data gaji), Barang/Kelompok Barang/Gudang ikut stok induk (supaya Gudang bisa kelola tanpa data induk komersial), entitas lain (Pelanggan, Pemasok, Proyek) pakai data induk komersial biasa.
- `HAK_TERTINGGI_SAJA`: Hak yang cuma boleh dipegang Superadmin/Pemilik: tidak masuk bawaan Admin, dan TIDAK BISA diberikan ke Admin/Kasir/Gudang lewat Pengaturan › Hak Akses sekalipun dicentang (lihat simpanHakAkses di src/lib/aksi/hakAkses.ts dan kotak yang dinonaktifkan di halamannya). SDM (Karyawan, Departemen, Penggajian) memuat data gaji, sengaja dikunci seketat hak-akses.kelola.
- `HAK_TERTINGGI_SAJA`: Harga Minimum dan tutup/buka tahun buku oleh peran lain hanya berlaku sesudah disetujui Pemilik (keputusan pemilik)
- `HAK_TERTINGGI_SAJA`: Margin yang dicari per grade event hanya untuk Superadmin dan Pemilik (permintaan Andrew 14 Des 2026)
- `HAK_TERTINGGI_SAJA`: Menghapus pemasok hanya untuk Superadmin dan Pemilik (permintaan Andrew 23 Des 2026)
- `EMPAT_AKSI`: Potret kunci sebelum peleburan HKA (salinan persis DOKUMEN_HAK dan HAK_LAIN lama). Dibekukan: jangan diubah. Hanya dipakai untuk menurunkan bagian lama bawaan ADMIN, supaya kunci yang lahir sesudahnya (termasuk aksi baru pada dokumen lama, mis. penawaran.ubah) masuk ADMIN hanya bila dicantumkan di HAK_ADMIN_BARU.
- `kunciSebelumPeleburan`: Benar bila kunci sudah ada sebelum peleburan HKA (117 kunci).
- `PENGECUALIAN_ADMIN_LAMA`: Daftar hitam ADMIN lama ditambah seluruh HAK_TERTINGGI_SAJA, supaya ADMIN tidak pernah memegang kunci tertinggi.
- `HAK_ADMIN_BARU`: Kunci sesudah peleburan yang masuk bawaan ADMIN. Kunci baru yang tidak dicantumkan di sini tidak dimiliki ADMIN.
- `HAK_ADMIN_BARU`: D1 multi perusahaan
- `HAK_ADMIN_BARU`: D2 dokumen penjualan
- `HAK_ADMIN_BARU`: D3 cetak
- `HAK_ADMIN_BARU`: D4 CRM (tanpa pengaturan-crm.ubah)
- `HAK_ADMIN_BARU`: D5 keuangan proyek (tanpa ketentuan mitra, tanpa setujui/hapus pembayaran mitra)
- `HAK_ADMIN_BARU`: D6 pemasaran
- `HAK_ADMIN_BARU`: D7 platform (tanpa berkas.hapus dan berkas.akses-penuh)
- `HAK_ADMIN_BARU`: katalog harga (penyusun proposal cukup memilih item, tanpa hak ini)
- `HAK_ADMIN_BARU`: melihat pengajuan Harga Minimum dan tutup/buka tahun buku yang menunggu Pemilik (tanpa menyetujui)
- `HAK_ADMIN_BARU`: Katalog Biaya: item baru menunggu verifikasi, harga lewat pengajuan ke Pemilik
- `HAK_ADMIN_BARU`: rancangan RAB dari acuan event, tanpa NET dan margin
- `HAK_BAWAAN`: Bawaan hak per peran. Superadmin (admin IT) & Pemilik selalu penuh dan tidak bisa dikurangi. Admin = pengelola dokumen & laporan; batasnya diatur Pemilik di Pengaturan › Hak Akses, tanpa pengaturan perusahaan, pengguna, hak akses, dan SDM (lihat HAK_TERTINGGI_SAJA). Kasir/Gudang hanya dokumen operasionalnya, tanpa laporan keuangan.
- `HAK_BAWAAN > ADMIN`: Bagian lama = rumus daftar hitam lama atas kunci sebelum peleburan (107 kunci, tidak berubah); kunci sesudahnya hanya yang dicantumkan di HAK_ADMIN_BARU.
- `HAK_BAWAAN > KASIR`: harga.nego dicabut (keputusan user 2 Des 2026: nego harga cukup Admin) ---- sesudah peleburan HKA (HAK.md §2.1) ----
- `HAK_BAWAAN > GUDANG`: Gudang murni input/output stok: cuma 4 dokumen yang benar-benar menggerakkan stok fisik, lihat maupun buat. TIDAK melihat dokumen penjualan/pembelian lain (Faktur, Penawaran, Pesanan, Retur, Pembayaran, dst.) sama sekali, walau itu di modul yang sama.
- `HAK_BAWAAN > GUDANG`: Peminjaman barang: Gudang yang menyetujui pengajuan Kru (stok baru dikurangi/ditambah balik saat itu) dan mengonfirmasi barang kembali, jadi juga punya "setujui" di sini.
- `HAK_BAWAAN > GUDANG`: Laporan Kerusakan Barang: pola sama seperti peminjaman (Kru/Gudang lapor, Gudang menyetujui).
- `HAK_BAWAAN > GUDANG`: Data induk yang boleh Gudang kelola sendiri (Barang & Jasa, Kategori Barang, Gudang/lokasi), TERPISAH dari data induk komersial (Pelanggan, Pemasok, Bagan Akun, Proyek) yang tetap urusan Admin. Lihat & ubah, bukan cuma lihat, karena Gudang perlu menambah barang baru sendiri.
- `HAK_BAWAAN > GUDANG`: Stok per Gudang
- `HAK_BAWAAN > GUDANG`: ---- sesudah peleburan HKA ----
- `HAK_BAWAAN > GUDANG`: gudang fisik dipakai bersama beberapa perusahaan (D1)
- `HAK_BAWAAN > KRU`: Kru lapangan: SATU-SATUNYA hak yang dimiliki adalah Peminjaman Barang (ajukan pinjam & ajukan kembali), tanpa "setujui" (pemisahan tugas: yang ajukan bukan yang setujui) dan tanpa "hapus". Laporan Kerusakan Barang BUKAN hak Kru - itu murni pemeriksaan fisik Gudang sendiri saat cek stok (lihat src/app/(aplikasi)/data-induk/[entitas]/[id]/page.tsx). Tanpa persediaan.lihat/stok-induk.lihat pun, jadi modul lain otomatis tidak tampil di menu (lihat modulTerlihat) - ini yang membuat Kru cuma bisa mengakses halaman Peminjaman Barang.
- `HAK_BAWAAN > GUEST`: Tamu/pihak luar: persis sama seperti Kru. Dipisah jadi peran sendiri (bukan disamakan dengan Kru) supaya kewajiban nomor WhatsApp saat pendaftaran bisa beda (Guest dikecualikan, lihat src/lib/aksi/pengguna.ts) dan supaya kedua populasi ini bisa dibedakan di daftar pengguna & log.
- `HAK_BAWAAN > SOSMED`: Peran pemasaran (sesudah peleburan HKA). Tidak memegang satu pun kunci lama: tanpa dokumen keuangan, laporan, data induk, dan pengaturan. Daftar literal, tidak diturunkan dari rumus.
- `PERAN_USANG`: Peran lama yang tidak ditawarkan lagi saat membuat atau mengubah pengguna (keputusan user 2 Des 2026: "untuk itu cukup admin saja"). Enum, hak bawaan, dan pengguna lama berperan ini tetap ada; pengguna itu boleh tetap berperan sama, tetapi pengguna lain tidak bisa diberi peran ini.
- `HAK_ADMIN_SAJA`: Hak yang hanya boleh dipegang ADMIN (Superadmin dan Pemilik selalu penuh); penyesuaian untuk peran lain diabaikan. Begitu juga HAK_TERTINGGI_SAJA: baris izin di HakAksesPeran untuk hak itu tidak berlaku bagi peran mana pun.
- `PERAN_TERTINGGI`: Tingkat tertinggi: Superadmin dan Pemilik setara, hanya mereka yang boleh menyentuh akun setingkat ini & hak akses.
- `PERAN_DAPAT_DIATUR`: Peran yang hak aksesnya bisa diubah dari Pengaturan › Hak Akses.
- `hitungHak`: Hak efektif sebuah peran = bawaan ± penyesuaian dari Pengaturan › Hak Akses (tingkat tertinggi selalu penuh).
- `PERAN_TAMBAHAN_BOLEH`: Peran yang boleh menjadi peran tambahan seorang pengguna (gabungan hak, lihat hitungHakPengguna).
- `peranTambahanSah`: Peran tambahan yang sah: hanya PERAN_TAMBAHAN_BOLEH, tanpa duplikat, tanpa peran utama.
- `HAK_PERAN_UTAMA_SAJA`: Hak yang hanya boleh berasal dari peran utama, supaya peran tambahan tidak mengubah lingkup perusahaan peran lama.
- `hitungHakPengguna`: Hak efektif pengguna = gabungan hak peran utama dan tiap peran tambahan yang sah, masing-masing dengan penyesuaian perannya sendiri. Tanpa peran tambahan hasilnya persis hitungHak(peran, penyesuaian peran itu). Kunci di HAK_PERAN_UTAMA_SAJA tidak diambil dari peran tambahan: KASIR + SOSMED tetap berlingkup satu perusahaan seperti KASIR (HAK.md §5, perubahan setelah DF1).
- `hitungHakPengguna`: hak dokumen uang yang ditolak bagi peran tanpa harga tidak ikut hak efektif, jadi menu dan tombolnya ikut hilang
- `PenggunaSesi`: Data pengguna yang aman dibawa ke komponen klien (tanpa hash kata sandi), termasuk hak efektifnya.
- `PenggunaSesi > peranTambahan`: Peran tambahan (hanya SOSMED, IKLAN, DESAINER). Opsional supaya literal PenggunaSesi lama tetap sah.
- `PERAN_TANPA_HARGA`: Peran yang sama sekali tidak menerima harga: harga beli, harga jual, harga minimum, harga pokok, margin, dan nilai rupiah persediaan (keputusan Andrew 16 Des 2026: Gudang murni urusan fisik). Ditentukan peran utama, jadi tidak bisa dibuka lewat Pengaturan › Hak Akses. Kru dan Guest ikut karena juga peran lapangan. Penyaringannya di server: halaman tidak mengirim angkanya ke peramban (HTML maupun payload RSC) dan aksi server menolak harga yang dikirim peran ini.
- `pesanHargaPokokBelumAda`: Stok bertambah dinilai dengan harga pokok; bagi peran tanpa harga pesannya tidak menyuruh mengisi harga.
- `DOKUMEN_UANG`: Peran tanpa harga yang memegang stok-induk.tulis (Gudang) hanya MENAMBAH barang fisik: jenis BARANG dipaksa server, tanpa harga dan tanpa akun khusus, dan barangnya ditandai "harga belum ditetapkan" supaya mudah ditemukan Pemilik. Mengubah, menonaktifkan, dan menghapus Barang & Jasa tidak boleh. Kategori Barang dan Gudang (lokasi) tidak terkena aturan ini, dan koreksi stok lewat Penyesuaian Stok tetap jalan.
- `DOKUMEN_UANG`: Dokumen jual dan beli yang isinya angka uang (tahap 1 butir 7). Peran tanpa harga (Gudang dan sejenisnya) yang diberi hak lihat lewat HakAksesPeran hanya melihat sisi fisiknya: angka uang tidak dikirim ke peramban dan aksi yang mengisi atau mengubah angka uang ditolak server. Surat Jalan dan Terima Barang tidak termasuk karena memang pekerjaan Gudang dan tidak memuat harga.
- `DOKUMEN_UANG_MURNI`: Dokumen yang isinya hanya uang, tanpa sisi fisik: tertutup seluruhnya bagi peran tanpa harga.
- `hakUangDitolak`: Hak dokumen uang yang ditolak bagi peran tanpa harga walau diberikan lewat HakAksesPeran: buat, ubah, setujui, dan hapus (semuanya mengubah angka uang atau jurnalnya). Hak lihat tetap boleh, kecuali dokumen uang murni.
- `peranEfektif`: Peran utama diikuti peran tambahan yang sah.
- `labelPeranPengguna`: Label gabungan peran, mis. "Admin + Desainer".
- `punyaHak`: Memeriksa hak: dari sesi (hak efektif) atau dari nama peran (bawaan saja).
- `modulTerlihat`: Modul tampil di menu bila ada satu pun dokumen/laporan di dalamnya yang boleh dilihat.

## src/lib/identitasPengguna.ts

- `POLA_NAMA_PENGGUNA`: Aturan nama pengguna (identitas masuk) dan email kontak, dipakai aksi otentikasi & kelola pengguna.
- `POLA_NOMOR_TELEPON`: Nomor WhatsApp format Indonesia yang disimpan langsung berawalan 62 tanpa plus, mis. 6281234567890. Wajib untuk semua peran KECUALI GUEST.
- `bacaNomorTelepon`: Menormalkan masukan (+62..., 62..., atau 08...) ke bentuk simpan 62...; spasi, tanda hubung, dan kurung dibuang.

## src/lib/integrasi/masuk.ts

- `KLIEN_ABSEN`: Pembungkus rute masuk /api/integrasi/v1/\* (dipanggil dproabsent lewat jaringan Docker `coolify`). Urutan:

  1. tolak yang lewat Traefik (403): header x-real-ip atau x-forwarded-server;
  2. periksa tanda tangan HMAC dan selisih waktu (401), kunci dan rahasia dari env INTEGRASI_ABSEN_KUNCI dan INTEGRASI_ABSEN_RAHASIA (rahasia hanya di env; basis data hanya menyimpan hash badan permintaan);
  3. PUT dan POST wajib Idempotency-Key. Jawaban disimpan 7 hari di KunciIdempotensi; kunci yang sama untuk permintaan yang sama dijawab ulang (header Idempotent-Replayed), untuk permintaan lain ditolak 422, dan yang masih diproses ditolak 409. Kunci yang macet "sedang diproses" (proses mati di tengah jalan) lebih dari 5 menit dianggap kedaluwarsa dan diklaim ulang (temuan tinjau T2 no. 8);
  4. badan lebih dari 1 MB ditolak 413 sebelum dibaca seluruhnya;
  5. setiap jawaban, termasuk galat, ditandatangani (X-Waktu, X-Tanda; lihat tanda.ts) supaya dproabsent bisa memastikan jawaban dari Produksia dan untuk permintaan itu.

  Rute ada di JALUR_PUBLIK (src/lib/hakAkses.ts) supaya tidak dialihkan ke /masuk; pemeriksaan sesi diganti tanda tangan.
- `MACET_MS`: Klaim Idempotency-Key berstatus 0 lebih lama dari ini dianggap macet (proses mati sebelum menyimpan jawaban).
- `BATAS_BADAN`: Batas badan permintaan; rekap terbesar (sekitar 200 crew) jauh di bawah ini.
- `json`: Jawaban JSON; bila rahasia ada, ditandatangani terhadap X-Tanda permintaan.
- `bacaBadanTerbatas`: Baca badan dengan batas ukuran: null bila melewati batas (Content-Length atau isi sebenarnya).
- `ruteIntegrasi`: kunci kedaluwarsa, dan klaim "sedang diproses" yang macet lebih dari MACET_MS, dilepas dulu
- `ruteIntegrasi`: galat server tidak disimpan, supaya kiriman ulang dengan kunci yang sama dicoba lagi
- `ruteIntegrasi`: bersih-bersih kunci kedaluwarsa sesekali (indeks dibuatPada)

## src/lib/kataSandi.ts

- `scrypt`: Hash kata sandi memakai scrypt bawaan Node (tanpa pustaka luar), garam acak 16 byte per pengguna. Dipisah dari otentikasi.ts supaya bisa dipakai skrip seed tanpa menyeret modul Next.js.

## src/lib/matriksHakAkses.ts

- `LABEL_MODUL`: Matriks Pengaturan › Hak Akses, tanpa basis data (dipakai halaman, aksi simpan, dan uji). Aturan pokok: kotak yang dirender untuk sebuah peran sama dengan kotak yang diproses saat simpan (kotakMatriks), dan peran yang tidak dirender di formulir tidak disentuh (bacaMatriksFormulir).
- `barisMatriks`: Baris dokumen dikelompokkan per modul (urutan kemunculan modul di DOKUMEN_HAK); sel hanya untuk aksi yang dimiliki dokumen, urut AKSI_MATRIKS.
- `barisHakLain`: HAK_LAIN tanpa hak-akses.kelola, dengan penanda terkunci untuk HAK_TERTINGGI_SAJA.
- `kotakMatriks`: Semua kotak yang dirender untuk setiap peran = semua sel di atas yang tidak terkunci.
- `bacaMatriksFormulir`: Kotak tercentang (kunci "PERAN|hak" bernilai "on") dan peran yang boleh diproses: anggota PERAN_DAPAT_DIATUR yang dikirim sebagai isian tersembunyi `peranDirender`, atau punya minimal satu kotak tercentang. Kunci berawalan peran di luar PERAN_DAPAT_DIATUR (mis. PEMILIK|...) diabaikan.

## src/lib/otentikasi.ts

- `UMUR_SESI_MS`: Sesi login berbasis basis data:

  - cookie hanya berisi token acak 256-bit; tabel Sesi menyimpan SHA-256-nya (kalau isi basis data bocor, token di dalamnya tidak bisa dipakai untuk masuk)
  - tidak ada kunci rahasia yang perlu diatur di .env
  - mencabut sesi = menghapus barisnya (keluar dari semua perangkat, nonaktifkan akun, ganti kata sandi)
- `UMUR_SESI_MS`: 30 hari
- `buatSesi`: sesi kedaluwarsa dibersihkan saat ada yang masuk, supaya tabel Sesi tidak tumbuh tanpa batas
- `hapusSemuaSesiPengguna`: Mengeluarkan pengguna dari semua perangkat (dipakai saat kata sandi diganti / akun dinonaktifkan).
- `bacaTokenCookie`: cookies() hanya tersedia di dalam siklus permintaan HTTP
- `sesiSaatIni`: Baris sesi permintaan ini (id + lingkup perusahaan). null di luar permintaan HTTP, tanpa cookie, atau sesi kedaluwarsa.
- `diLuarPermintaan`: true bila dipanggil di luar siklus permintaan HTTP (skrip uji, seed, skrip produksi).
- `penggunaSaatIni`: Pengguna yang sedang masuk, atau null. Di-cache per render (React cache) supaya layout, halaman, dan komponen yang sama-sama memanggilnya cukup satu kueri.
- `penggunaSaatIni`: Skrip regresi (skrip/uji-\*.ts) memanggil aksi server langsung tanpa HTTP. Pintu ini hanya terbuka di luar produksi DAN bila skrip menyetel UJI_TANPA_SESI=1.
- `penggunaSaatIni > namaPengguna`: UJI_PENGGUNA=\<namaPengguna> memakai pengguna SUNGGUHAN dari basis data. Dibutuhkan alur persetujuan: pemisahan tugas membandingkan id pengguna, jadi uji butuh dua identitas nyata (pengaju & pemeriksa) yang id-nya bisa disimpan sebagai kunci asing di dokumen.
- `penggunaSaatIni > peran`: UJI_PERAN=KASIR dsb. meniru peran lain (hak bawaan ± penyesuaian di tabel HakAksesPeran). UJI_PERAN_TAMBAHAN=SOSMED,DESAINER menambah peran tambahan (kosong = perilaku lama).
- `penggunaSaatIni > penyesuaian`: hak efektif = bawaan peran ± penyesuaian di Pengaturan › Hak Akses (dibaca tiap permintaan, jadi perubahan langsung berlaku), digabung dengan hak peran tambahan (masing-masing dengan penyesuaiannya sendiri)
- `wajibMasuk`: Untuk halaman: belum masuk → dialihkan ke /masuk.
- `wajibHak`: Untuk halaman: belum masuk → /masuk; masuk tapi tidak berhak → /tanpa-akses.
- `wajibHak`: buat atau ubah dokumen uang tertutup bagi peran tanpa harga walau haknya diberikan (tahap 1 butir 7)
- `wajibHakAksi`: Untuk aksi server: melempar galat yang ditampilkan di formulir (bukan redirect, agar isian tidak hilang).
- `wajibHakAksi`: hak efektif peran tanpa harga sudah tanpa buat/ubah/setujui/hapus dokumen uang (hitungHakPengguna); ini lapis kedua
- `wajibMasukAksi`: Untuk aksi server yang memeriksa haknya sendiri setelah membaca data (mis. hapus jurnal menurut sumbernya).
- `pastikanHak`: Melempar galat bila pengguna (sudah masuk) tidak punya hak, dipakai setelah wajibMasukAksi.

## src/proxy.ts

- `proxy`: Pemeriksaan optimistis di tepi: permintaan tanpa cookie sesi langsung dialihkan ke /masuk (termasuk prefetch), tanpa menyentuh basis data. Pemeriksaan sesungguhnya, apakah token masih berlaku dan peran berhak, tetap dilakukan di layout, halaman, dan aksi server (lihat src/lib/otentikasi.ts). Daftar jalur tanpa sesi ada di JALUR_PUBLIK (src/lib/hakAkses.ts).
- `config`: /api/berkas (unggah dan unduh) dan /api/cetak (unggah gambar kop) sengaja tidak melewati proxy: Next menyangga seluruh badan POST yang melewati proxy (sampai 10 MB) sebelum rute berjalan, termasuk dari pengirim tanpa sesi. Rutenya memeriksa sesi (401 JSON yang sama), asal, hak, dan ukuran sendiri. Batas badan di reverse proxy tetap dianjurkan (lihat catatan deploy).
