# Catatan kode: data induk dan perusahaan

Data induk, lingkup banyak perusahaan, rekanan, dan sambungan dengan sistem luar. Isinya siapa memiliki data apa dan bagaimana pilihan disaring menurut perusahaan.

Berkas yang dibahas:

- `src/app/api/integrasi/v1/rekap-kehadiran/route.ts`
- `src/komponen/FormPerusahaan.tsx`
- `src/komponen/KolomPerusahaan.tsx`
- `src/komponen/PemilihLingkup.tsx`
- `src/komponen/PesanLingkupArsip.tsx`
- `src/komponen/data-induk/FormulirDataInduk.tsx`
- `src/komponen/data-induk/kategori/FormulirLaci.tsx`
- `src/komponen/data-induk/kategori/HalamanKategori.tsx`
- `src/komponen/ui/LencanaPerusahaan.tsx`
- `src/lib/aksi/antarPerusahaan.ts`
- `src/lib/aksi/barang.ts`
- `src/lib/aksi/dataInduk.ts`
- `src/lib/aksi/perusahaan.ts`
- `src/lib/dataInduk.ts`
- `src/lib/integrasi/klien.ts`
- `src/lib/integrasi/layanan.ts`
- `src/lib/integrasi/tanda.ts`
- `src/lib/konfigurasiDataInduk.ts`
- `src/lib/pemilikDataInduk.ts`
- `src/lib/pengaturanPerusahaan.ts`
- `src/lib/perusahaan.ts`

## src/app/api/integrasi/v1/rekap-kehadiran/route.ts

- Berkas: POST /api/integrasi/v1/rekap-kehadiran: rekap upah yang disahkan di dproabsent masuk penampung RekapKehadiranMasuk.

## src/komponen/FormPerusahaan.tsx

- `OpsiAkunPajak`: Formulir identitas, kontak, rekening cetak, penanda tangan, dan pajak satu perusahaan (D1 §7.1). Komponen server tanpa hook: dipakai halaman Perusahaan Baru (buatPerusahaanFormulir) dan halaman ubah (ubahPerusahaanFormulir.bind). Isian pajak dan enam pilihan akun pajak dipindah dari halaman Perusahaan & Pajak lama dengan teks yang sama.
- `nilaiAkunPajak`: Nilai awal enam pilihan akun pajak: akun tersimpan, kalau kosong akun bagan standar yang ada di pilihan (sama dengan halaman Perusahaan & Pajak lama).
- `FormPerusahaan > utama`: perusahaan utama: kotak aktif tidak bisa dimatikan
- `FormPerusahaan > lencanaPajak`: penanda "Tersimpan"/"Masih bawaan" untuk pengaturan pajak
- `FormPerusahaan`: kotak yang dinonaktifkan tidak ikut terkirim, jadi utama mengirim isian tersembunyi

## src/komponen/KolomPerusahaan.tsx

- `KolomPerusahaan`: Isian perusahaan di formulir dokumen akar (D1 §7.1). Tanpa hook, jadi boleh menjadi anak FormulirAksi.

  - Lingkup satu perusahaan aktif: isian tersembunyi `perusahaanId` dan tampilan baca saja nama perusahaannya.
  - Lingkup gabungan: pilihan wajib berisi perusahaan aktif.
  - Lingkup perusahaan yang sudah diarsipkan: pilihan wajib seperti gabungan, karena dokumen baru tidak bisa dibuat untuk perusahaan arsip dan perusahaan lain tidak boleh terpilih diam-diam.
  - `selaluPilih`: selalu berupa pilihan wajib, dengan perusahaan lingkup (bila aktif) sebagai bawaan. Dipakai bila satu formulir memuat dua perusahaan, mis. penerima transaksi antar perusahaan (tinjauan P15 butir 3), supaya pengguna di lingkup satu perusahaan tetap bisa memilih perusahaan lain.

  Server tetap memvalidasi isiannya (perusahaanDokumenBaru).
- `KolomPerusahaan > daftar`: perusahaan aktif (daftarPerusahaan())

## src/komponen/PemilihLingkup.tsx

- `PemilihLingkup`: Pemilih lingkup pembukuan di kartu perusahaan bilah samping (D1 §7.1). Satu formulir, satu tombol submit per pilihan (name="perusahaanId"). "Semua perusahaan" hanya untuk pemegang perusahaan-gabungan.lihat; perusahaan arsip tidak bisa dipilih, tapi tetap tampil bila sedang menjadi lingkup aktif.

## src/komponen/PesanLingkupArsip.tsx

- `PesanLingkupArsip`: Pengganti formulir dokumen persediaan baru bila lingkup menunjuk perusahaan arsip (tinjauan P16 S1).

## src/komponen/data-induk/FormulirDataInduk.tsx

- `FormulirDataInduk`: Formulir tambah/ubah data induk yang dibangun dari konfigurasi entitas. `nilai` = record yang sedang diubah (kosongkan untuk tambah baru). `kecualiId` = id yang disembunyikan dari pilihan induk (mencegah induk = diri sendiri). `perusahaanBawaan` = lingkup perusahaan aktif, isian awal bidang `bawaanLingkup` saat menambah data (D1 §3.5).
- `FormulirDataInduk > bidangTerkunci`: Bidang ber-hakUbah yang tidak boleh diisi pengguna ini: tampil tanpa bisa diubah dan tidak ikut terkirim.
- `FormulirDataInduk > bacaAwal`: pemilik kosong pada bidang yang punya opsi "Bersama" berarti data bersama

## src/komponen/data-induk/kategori/FormulirLaci.tsx

- `FormulirLaci`: Formulir di dalam laci (Tambah kategori, Gabung kategori). Dikirim lewat onSubmit, bukan prop action, supaya isian tidak direset React saat server menolak. Berhasil: toast, lalu laci ditutup lewat tutupHref.
- `FormulirLaci`: fieldset sebagai display:contents supaya kaki laci (mt-auto) benar-benar turun ke dasar; disabled tetap berlaku

## src/komponen/data-induk/kategori/HalamanKategori.tsx

- `UKURAN`: Kategori Barang & Jasa dalam satu daftar (Figma 18:3, laci 18:589, toast 18:631). Barang dan jasa sudah memakai satu model KelompokBarang, jadi tidak ada migrasi. Jumlah di kategori induk sudah termasuk semua anaknya. Peran yang hanya menambah barang (Gudang) melihat jumlah barang saja dan tidak bisa menggabung kategori.
- `HalamanKategori > anak`: susun pohon: induk lalu anaknya; jumlah induk = miliknya sendiri + semua keturunan
- `HalamanKategori > tersaring`: saat mencari, baris tampil rata dengan jalur lengkap supaya induknya tetap terbaca
- `HalamanKategori`: HP: kartu, 30 data per halaman

## src/komponen/ui/LencanaPerusahaan.tsx

- `LencanaPerusahaan`: Lencana kode perusahaan dengan titik warna merek. Tanpa hook, jadi bisa dipakai di komponen server maupun klien (kolom "Perusahaan" daftar gabungan, pemilih lingkup, laporan).

## src/lib/aksi/antarPerusahaan.ts

- `PESAN_AKUN_BELUM_ADA`: Transaksi antar perusahaan grup (D1 §3.8, §4.5, §6.1). Satu dokumen, dua jurnal JU-AP dalam satu transaksi basis data: satu di buku pemberi (Piutang Antar Perusahaan), satu di buku penerima (Hutang Antar Perusahaan). Masing-masing seimbang dan milik satu perusahaan, jadi neraca tiap perusahaan tetap seimbang; di gabungan keduanya tampil tanpa eliminasi. Tanpa maker-checker (keputusan D1, HAK.md §9.2 no. 5): jurnal langsung dicatat dan haknya dibatasi antar-perusahaan.buat. Ubah = hapus lalu buat ulang; hapus lewat hapusDokumen("antarPerusahaan") membalik keduanya.
- `bacaPerusahaan`: dua jurnal ditulis, satu per pihak, jadi pengguna harus boleh mengakses kedua perusahaan (temuan tinjau T1 no. 1)
- `bacaProyekPihak`: Proyek opsional milik perusahaan pihaknya (pemeriksaan sama dengan bacaProyekId).
- `buatTransaksiAntarPerusahaan`: tanggal seperti 2026-02-31 digulirkan Date ke 3 Maret, jadi tahun, bulan, dan hari dibandingkan ulang (tinjauan P24 T6)
- `buatTransaksiAntarPerusahaan`: syarat sistem: kedua akun antar perusahaan ada (melempar galat bila akunnya ada tetapi tidak sah)
- `buatTransaksiAntarPerusahaan > barisPemberi`: TAGIH: pemberi Dr Piutang AP / Cr akun pemberi; penerima Dr akun penerima / Cr Hutang AP. LUNAS: kebalikannya.
- `buatTransaksiAntarPerusahaan`: milik dua perusahaan, jadi tanpa perusahaanId (catatan tingkat sistem terlihat di kedua lingkup); keduanya di meta

## src/lib/aksi/barang.ts

- `revalidasiFotoBarang`: ---------- Foto barang (galeri di halaman ubah Barang & Jasa) ----------
- `ubahStokBarang`: ---------- Stok barang (kartu "Stok Barang" di halaman Ubah Barang & Jasa) ----------
- `ubahStokBarang`: Ubah "Stok saat ini" langsung dari halaman Barang & Jasa: di belakang layar ini membuat satu Penyesuaian Stok berjurnal (jumlahSebelum = stok saat ini di gudang terpilih, jumlahSesudah = nilai yang diisi), pola yang sama dengan Jumlah Awal saat barang baru dibuat (lihat buatBarangDenganJumlahAwal di atas), supaya koreksi stok cepat TANPA memutus jejak audit.
- `ubahStokBarang > perusahaanId`: dokumen koreksi stok milik pemilik barang (D1 §3.3): gudang dan akun lawan harus milik perusahaan itu atau bersama
- `ubahStokBarang > jurnal`: jurnal koreksi stok milik pemilik barang (P11)
- `hapusFotoBarangFormulir`: Dipakai lewat .bind(null, fotoId); argumen useActionState diabaikan seperti hapusDataIndukFormulir
- `hapusFotoBarangFormulir`: Foto bukti peminjaman (barangId null) punya aksi hapus sendiri dengan hak berbeda

## src/lib/aksi/dataInduk.ts

- `BATAS_NILAI`: Batas atas kolom uang/kuantitas Decimal(18,2) di skema (16 digit sebelum koma). Semua bidang "number" data induk adalah harga/kuantitas yang tidak boleh negatif.
- `catatBaganAkun`: Bagan akun menentukan struktur laporan keuangan, jadi perubahannya (termasuk hapus) dicatat ke jejak audit seperti operasi sensitif lain (bandingkan hapusDokumen.ts).
- `bacaData`: Membaca isian formulir sesuai konfigurasi entitas. `untukUbah` = true → isian kosong pada bidang opsional ditulis sebagai null (mengosongkan nilai lama), sedangkan saat membuat data baru bidang kosong dilewati saja (pakai default skema).
- `bacaData`: ditangani terpisah oleh aksi server, bukan kolom Prisma sungguhan
- `bacaData`: D1 §3.5: isian yang tidak terkirim dilewati (pemanggil lama), "Bersama" = null, id diperiksa periksaPemilik bersama nilai lamanya (pemilik arsip yang tidak diganti tetap boleh)
- `bacaData`: Bidang select relasi (mis. akunPendapatanId, kelompokId): filter opsi.where hanya membatasi pilihan di UI. Di server, pastikan id benar-benar ada dan memenuhi opsi.where (jenis/kelompok/model) supaya akun berjenis salah tidak lolos ke penjurnalan.
- `validasiKhusus`: Validasi khusus per entitas yang tidak bisa dinyatakan lewat konfigurasi bidang.
- `pastikanKolomAbsenTetap`: Crew yang tertaut dproabsent (absenUserId): nama, nomor HP, dan rekening milik dproabsent (satu penulis per kolom), jadi tidak boleh diubah dari formulir Produksia. Kolom lain (jenis, jabatan, gaji, PTKP, NIK) tetap boleh.
- `rapikanDataKaryawan`: Isian identitas karyawan dirapikan dan diperiksa (src/lib/karyawan.ts); kolom yang tidak dikirim tidak disentuh.
- `buatBarangDenganJumlahAwal`: Jumlah Awal di formulir Barang (bidang virtual, lihat konfigurasiDataInduk.ts): kalau diisi, barang dibuat SEKALIGUS dengan satu Penyesuaian Stok berjurnal, di transaksi yang sama, jadi barang baru langsung punya stok tanpa membuka formulir Penyesuaian Stok terpisah, TANPA memutus jejak audit (tetap berjurnal, tetap ikut alur persetujuan bila alur itu menyala). Mengembalikan true kalau ditangani di sini (barang sudah dibuat, pemanggil tidak perlu apa-apa lagi).
- `buatBarangDenganJumlahAwal > perusahaanId`: dokumen penyesuaian mewarisi pemilik barang (D1 §3.3); BARANG selalu punya pemilik (periksaPemilik dan CHECK)
- `buatBarangDenganJumlahAwal > penyesuaian > data`: dokumen milik pemilik barang, jadi jurnalnya sama di mode langsung dan saat disetujui (tinjauan P11 butir 1)
- `buatBarangDenganJumlahAwal > jurnal`: jurnal stok awal milik pemilik barang (P11); BARANG selalu punya pemilik (CHECK basis data)
- `KODE_OTOMATIS`: Laci Tambah barang tidak memuat isian Kode (Figma 10:544): isian kode yang kosong diganti penanda ini, lalu kode sungguhan diisi di transaksi pembuatnya, BRG-001 dan seterusnya untuk barang, JSA-001 untuk jasa. Kunci advisory katalog (yang juga memberi kode KTL) mencegah dua pengguna mendapat nomor yang sama.
- `pisahkanHargaMinimum`: Harga Minimum oleh selain Pemilik/Superadmin tidak langsung berlaku (keputusan pemilik sesudah panduan Admin): nilai yang diminta dikeluarkan dari data simpan dan dikembalikan untuk dijadikan pengajuan ke Pemilik (src/lib/ajukanPerubahan.ts). null = tanpa pengajuan: pengguna Pemilik/Superadmin, isian tidak terkirim, atau nilainya sama dengan nilai sekarang. Kolom lain di formulir yang sama tetap tersimpan langsung.
- `jagaBidangBerhak`: Bidang ber-hakUbah (harga jual dan harga minimum Barang wajib `katalog.kelola`, tinjauan akhir no. 5) bagi pengguna tanpa hak itu: isian yang tidak terkirim (formulir menguncinya) dibiarkan bernilai lama atau bawaan, isian yang terkirim harus sama dengan nilai lama (ubah) atau bawaan (buat). Jadi Gudang tetap bisa mengubah kolom lain.
- `jagaHargaPeranTanpaHarga`: Peran tanpa harga (Gudang, lihat bolehLihatHarga): isian harga Barang yang terkirim lewat permintaan buatan ditolak apa pun nilainya. Membandingkan dengan nilai lama seperti jagaBidangBerhak akan membocorkan harga lewat ada atau tidaknya galat. Saat mengubah, bacaData mengisi bidang yang tidak terkirim dengan nilai bawaan, jadi kolom harga dibuang dari data simpan supaya harga lama tetap. Jumlah Awal dinilai dengan Harga Beli, jadi ikut ditolak.
- `jagaTambahBarangTerbatas`: Barang baru dari peran yang hanya menambah barang (Gudang, lihat hanyaTambahBarang): akun khusus yang terkirim ditolak apa pun nilainya (sama seperti harga), jasa ditolak, jenis dipaksa BARANG, dan barangnya ditandai harga belum ditetapkan supaya Pemilik dan Superadmin bisa menemukannya lewat saringan Status.
- `jagaTambahBarangTerbatas`: dipanggil sebelum bacaData (data null) supaya akun khusus ditolak sebelum isiannya divalidasi
- `jagaGantiJenisBarang`: Jenis Barang/Jasa menentukan stok dan jurnal (persediaan dan HPP atau beban jasa), jadi tidak bisa diganti sesudah item punya stok atau dipakai dokumen. Berlaku untuk semua peran.
- `buatDataInduk`: rekening yang diisi saat membuat karyawan juga dicatat dan perlu verifikasi (temuan tinjau T2 no. 4)
- `buatDataInduk > diminta`: barang baru: Harga Minimum dari selain Pemilik disimpan 0 (tanpa batas) dan diajukan ke Pemilik di transaksi yang sama
- `ubahDataInduk`: data milik perusahaan lain diperlakukan seperti data yang tidak ada (temuan tinjau T1 no. 1)
- `ubahDataInduk`: harga diperiksa lebih dulu supaya pesan untuk harga yang terkirim tetap sama (butir 1)
- `ubahDataInduk > dari`: log perubahan status proyek (D5 §3.1) di transaksi yang sama dengan perubahannya
- `ubahDataInduk`: setiap perubahan rekening dicatat dan menandai perlu verifikasi (temuan tinjau T2 no. 4)
- `ubahBarangDenganRiwayatHarga`: Ubah Barang dari data induk dengan jejak harga katalog: perubahan harga jual dicatat di RiwayatHargaBarang dan log, lalu paket katalog yang memakai barang ini dihitung ulang. Harga paket sendiri mengikuti komponennya, jadi isian harga jual yang berbeda untuk paket ditolak. Harga Minimum: Pemilik/Superadmin langsung (dicatat di log), selain itu menjadi pengajuan ke Pemilik di transaksi yang sama (pisahkanHargaMinimum).
- `ubahBarangDenganRiwayatHarga > beliBaru`: Tanda "harga belum ditetapkan" (mis. barang baru dari Gudang) hilang begitu harga beli atau harga jual diisi lebih dari 0 dan berbeda dari sebelumnya. Menyimpan kolom lain dengan harga yang sama tidak menghapus tandanya.
- `ubahBarangDenganRiwayatHarga`: perubahan langsung Pemilik/Superadmin tetap berjejak
- `SQLSTATE_PROYEK_DIPAKAI`: SQLSTATE kebuntuan (40P01), gagal serialisasi (40001), dan kunci tidak tersedia (55P03).
- `galatProyekDipakai`: Galat basis data yang berarti proyek sedang atau masih dipakai transaksi lain (P2034 deadlock/konflik, P2003 FK, dan P2028 batas waktu transaksi interaktif habis karena menunggu kunci jalur lain, tinjauan P37 R3). Galat dari kueri mentah datang sebagai P2010 dengan SQLSTATE di meta adapter pg, jadi SQLSTATE dibaca lewat kodeSqlState (tinjauan P44 S1).
- `BATAS_WAKTU_HAPUS_PROYEK`: Hapus proyek tetap berbatas lima detik, sedangkan transaksi lain 30 detik. Penghapusan yang menunggu dokumen yang sedang disimpan lebih baik ditolak cepat dan diulang pengguna.
- `hapusProyek`: Hapus proyek. Perilaku main dipertahankan: jurnal dan dokumen lama yang menautkan proyek dikosongkan proyeknya oleh basis data (SET NULL), sedangkan mitra, baris anggaran, dan pembatasan berkas ikut terhapus (CASCADE di skema). Penolakan hanya untuk anak yang FK-nya RESTRICT: talangan mitra, pembayaran ke mitra, dan berkas (D7 §3.3.7 no. 5).
  Urutan kunci (catatan orkestrator sesudah P35 dan P36, tinjauan P36 R1): pesanan lalu penawaran penjualan yang menaut proyek dikunci urut id lebih dulu, karena SET NULL akan menulis baris itu. Kuncinya FOR UPDATE, sehingga hapus juga menunggu FOR KEY SHARE yang diambil sisipan anak pesanan (surat jalan, faktur, uang muka, termin) sampai jalur itu selesai. FOR NO KEY UPDATE (tinjauan P37 R3) sempat dipakai, tetapi membentuk kebuntuan dengan buatPengiriman: SJ memegang KEY SHARE pesanan dan Proyek lalu mengubah status pesanan, sementara hapus memegang pesanan dan menunggu Proyek (tinjauan P44 S1). Bila menunggu melewati batas waktu transaksi, P2028 menjadi "Proyek masih dipakai". Sinkron anggaran memegang dokumen sumber (FOR SHARE) sebelum Proyek, jadi hapus harus memakai urutan yang sama: dokumen, lalu Proyek. Pesanan dikunci sebelum penawaran seperti hapus pesanan (kepala pesanan lalu penawaran asal). Sesudah itu baris Proyek FOR UPDATE, lalu anak RESTRICT dihitung di dalam transaksi. Baris mitra lalu dikunci FOR UPDATE SKIP LOCKED. Mitra yang sedang dipegang jalur dokumen mitra (kunci mitra lalu sisipan ber-proyekId) tidak ditunggu, karena menunggunya lewat cascade membentuk siklus kunci (P33 S1). Hapus langsung ditolak "Proyek masih dipakai" dan jalur itu tetap selesai.
- `hapusProyek > anak`: berurutan: transaksi interaktif tidak boleh menjalankan kueri bersamaan
- `hapusDataInduk`: Admin dan Kasir boleh menambah dan mengubah, tidak menghapus
- `hapusDataInduk > jejakAkun`: Ambil identitas akun sebelum dihapus agar jejak audit tetap bermakna
- `buatDataIndukFormulir`: ---------- Varian untuk \<FormulirAksi> (mengembalikan pesan error, bukan throw) ----------
- `hapusDataIndukFormulir`: Dipakai lewat .bind(null, slug, id); argumen (prevState, dataFormulir) dari useActionState sengaja diabaikan

## src/lib/aksi/perusahaan.ts

- `gantiPerusahaanAktif`: Aksi multi perusahaan (D1 §6.1): ganti lingkup, buat perusahaan, dan ubah perusahaan beserta pengaturan pajaknya. Tidak ada hapus fisik: perusahaan diarsipkan lewat ubahPerusahaan (aktif mati). Bila baris Perusahaan yang punya data dihapus langsung, PostgreSQL menolaknya dengan SQLSTATE 23001 dan jalankanFormulir menampilkan pesan "Data ini masih dipakai ..." (statusFormulir.ts). Transaksi antar perusahaan menyusul di paket domainnya.
- `gantiPerusahaanAktif`: Mengganti lingkup perusahaan sesi ini. Isian "perusahaanId" = id perusahaan atau "semua" (gabungan). Ganti lingkup bukan hak tersendiri: setiap pengguna yang masuk boleh, tapi "semua" butuh perusahaan-gabungan.lihat. Tanpa log karena tidak mengubah data.
- `jadikanLingkupAktif`: Tombol "Jadikan lingkup aktif" di hasil pencarian Perusahaan (D7 §3.6, P46): lingkup sesi diganti lewat aturPerusahaanAktif (perusahaan harus ada dan aktif), lalu semua halaman dimuat ulang dengan lingkup baru.
- `JENIS_PERUSAHAAN`: ---------- Buat dan ubah perusahaan (D1 §3.6, §3.7) ----------
- `TEKS_OPSIONAL`: Isian teks opsional dan batas panjangnya (D1 §3.7).
- `bacaIdentitas`: disimpan seperti diketik; yang diperiksa hanya jumlah digitnya
- `bacaPajak`: Isian pajak dengan validasi yang sama dengan simpan pengaturan perusahaan lama (D1 §3.6).
- `pastikanAkunPajakSah`: Akun pajak harus ada, rinci, dan milik perusahaan itu atau bersama (KONTRAK-TAMBAHAN P19, PERBAIKAN-P13). `perusahaanId` null = perusahaan yang baru dibuat, jadi hanya akun bersama yang boleh. Baris "default" (utama) juga dipakai perusahaan lain yang belum punya baris pengaturan sendiri, jadi akun milik utama hanya boleh bila semua perusahaan lain sudah punya pengaturan pajak sendiri (pasangan aturan ganti pemilik akun di dataInduk.ts).
- `terjemahkanKodeGanda`: Dua simpan bersamaan dengan kode yang sama: unik kode menolak dengan P2002, pesannya disamakan dengan pemeriksaan awal.
- `buatPerusahaan`: Membuat perusahaan beserta baris PengaturanPerusahaan ber-id perusahaan (D1 §3.7). Akun pajak yang dikosongkan disalin dari baris "default" bila akun itu bersama (akun milik utama tidak boleh dipakai perusahaan lain). tahunBuku dan wajibPersetujuan tidak disalin karena global.
- `buatPerusahaan > idBaru > penuh`: AksesPerusahaan: pengguna yang sebelumnya boleh semua perusahaan ikut mendapat perusahaan baru, supaya lingkup gabungannya tetap. Pengguna tanpa baris akses sudah boleh semua. Pengguna terbatas tidak ditambah.
- `ubahPerusahaan`: Mengubah identitas, rekening, penanda tangan, status, dan pengaturan pajak satu perusahaan (D1 §6.1). Pengaturan ditulis lewat upsert berkunci idPengaturan, jadi utama selalu baris "default", dan nama ikut disalin ke sana (kartu bilah samping lingkup utama membaca nama dari baris itu). Utama tidak bisa diarsipkan.
- `ubahPerusahaan`: perusahaan di luar AksesPerusahaan pengguna = tidak ditemukan (temuan tinjau T1 no. 1)
- `ubahPerusahaan > pajakLama`: ringkasan perubahan untuk log, dibanding pengaturan efektif sebelum simpan (termasuk bawaan bila belum ada baris)
- `ubahPerusahaan`: teks panjang cukup disebut berubah

## src/lib/dataInduk.ts

- `Rekaman`: Pembacaan data induk generik (dipakai halaman daftar & halaman ubah). Delegasi Prisma dipilih dari nama model di konfigurasi entitas.
- `includeUntukKolom`: Relasi yang perlu di-include agar kolom "relasi.bidang" bisa ditampilkan.
- `ambilDaftarOpsi`: Pilihan untuk setiap bidang select yang merujuk model lain.
- `ambilDaftarOpsi > label`: akun ditampilkan "kode - nama" agar mudah dicari
- `wherePencarian`: Klausa pencarian: cocokkan teks pada semua bidang teks entitas (kode, nama, alamat, …).

## src/lib/integrasi/klien.ts

- `PREFIKS`: Klien API internal dproabsent (v1), dipakai rekonsiliasi malam. Alamat ABSEN_URL_INTERNAL memakai alias jaringan Docker `coolify` (http://dproabsent-app:3000), bukan domain publik. Kunci dan rahasia sama dengan arah masuk (INTEGRASI_ABSEN_KUNCI dan INTEGRASI_ABSEN_RAHASIA = PRODUKSIA_KUNCI dan PRODUKSIA_RAHASIA di dproabsent).
- `GalatAbsen`: Galat jawaban dproabsent, membawa status HTTP (404 = data tidak ada di absen).
- `mintaAbsen`: Jawaban wajib bertanda tangan dproabsent dan terikat ke permintaan ini (temuan tinjau T2 no. 4 dan 12): kontainer lain yang memakai alias dproabsent-app tidak bisa menyuapkan rekening atau tautan proyek palsu.

## src/lib/integrasi/layanan.ts

- `PERUSAHAAN_UTAMA`: Logika rute API internal v1 sisi Produksia. Satu kolom satu penulis: nama, HP, rekening, dan status aktif crew milik dproabsent; proyek, komponen gaji, dan jurnal milik Produksia. Rute di src/app/api/integrasi/v1/.
- `daftarProyek`: ---------- GET /proyek ----------
- `terapkanKaryawanAbsen`: ---------- PUT /karyawan-absen/{absenUserId} ----------
- `terapkanKaryawanAbsen`: Upsert crew dari dproabsent. Kolom milik absen saja yang ditulis: nama, telepon, rekening, atas nama, status. Nama bank hanya ditulis bila absen mengirimnya (absen menyimpan rekening sebagai teks bebas; nama bank sering kosong dan boleh dilengkapi SDM di Produksia). Crew nonaktif tidak dihapus. Crew baru: kode CRW-\<id>, jabatan Crew, FREELANCE, akun beban 5-1200, perusahaan utama, gaji 0 (sama dengan skrip impor tahap 1).

  Rekening (temuan tinjau T2 no. 4): rekening kosong atau tidak terbaca TIDAK menimpa rekening yang ada (atas nama dan bank juga tidak), dan setiap perubahan dicatat di LogRekeningKaryawan serta menandai perlu verifikasi SDM.
- `terapkanKaryawanAbsen`: nomor yang tidak dikenali tidak ditulis, sama dengan impor tahap 1
- `bacaWaktu`: ---------- PUT /acara-absen/{absenEventId} ----------
- `rekapDipakai`: Rekap acara ini yang sedang dipakai dokumen Penggajian yang belum dibatalkan.
- `terapkanAcaraAbsen`: Upsert tautan acara absen ke Proyek. proyekId null = tautan dilepas (baris tetap ada sebagai jejak). Pindah atau lepas proyek ditolak 409 selama rekap acara ini dipakai dokumen Honor Event yang belum dibatalkan.
- `jsonUrut`: ---------- POST /rekap-kehadiran ----------
- `jsonUrut`: JSON dengan kunci berurut (sama dengan jsonUrut di dproabsent), untuk hash isi rekap.
- `terimaRekap`: Terima rekap upah yang disahkan di absen ke tabel penampung RekapKehadiranMasuk. Aturan versi:

  - versi yang sama dengan rekap aktif dan isinya sama: diterima ulang (200); isi berbeda atau versi itu sudah digantikan: 409;
  - versi lebih lama dari yang sudah ada: 409;
  - versi baru: rekap aktif sebelumnya ditandai diganti. Bila rekap itu dipakai Honor Event MENUNGGU atau DISETUJUI: 409. Bila dipakai draf (DRAFT atau DITOLAK): draf itu dihapus (dicatat di log aktivitas) supaya petugas SDM membuat Honor Event baru dari rekap pengganti.

  Rekap boleh tiba sebelum acaranya tertaut proyek; tautan dibaca saat Honor Event dibuat.
- `terimaRekap > hasil`: satu acara diproses satu per satu
- `terimaRekap > alasan`: catat penolakan supaya terlihat di halaman Penggajian; kiriman ulang yang sama hanya menambah hitungan

## src/lib/integrasi/tanda.ts

- `BATAS_SELISIH_DETIK`: Tanda tangan HMAC API internal v1 Produksia dan dproabsent. Sama persis dengan src/lib/integrasi/tanda.js di dproabsent (berkas itu sumber kontraknya). Revisi 2 Des 2026 (temuan tinjau T2 no. 4, 8, dan 12):

  ```text
    X-Kunci = kunci klien · X-Waktu = epoch detik ·
    X-Tanda = hex HMAC-SHA256(rahasia, `${waktu}\n${METODE}\n${path?query}\n${sha256hex(badan)}\n${Idempotency-Key}`)
  ```

  path?query ditulis persis seperti di baris permintaan HTTP (sudah ter-encode, tanpa "?" bila tanpa query). Badan kosong memakai sha256 string kosong; Idempotency-Key kosong untuk GET. Selisih waktu lebih dari 300 detik ditolak. Jawaban: setiap jawaban rute integrasi membawa X-Waktu dan

  ```text
    X-Tanda = hex HMAC-SHA256(rahasia, `${waktu}\nJAWABAN\n${status}\n${X-Tanda permintaan}\n${sha256hex(badan jawaban)}`)
  ```

  supaya klien tahu jawaban itu dari pemilik rahasia dan untuk permintaan itu (bukan kontainer lain yang memakai alias host yang sama, bukan jawaban lama yang diputar ulang). Murni, tanpa env dan basis data.
- `samaAman`: Perbandingan waktu tetap; panjang berbeda langsung gagal.
- `periksaTanda`: null = sah; selain itu { status, galat } dengan pesan umum (tidak menyebut bagian yang salah).
- `BagianJawaban`: ---------- jawaban ----------
- `headerJawaban`: Header tanda tangan satu jawaban keluar.
- `jawabanSah`: true bila jawaban yang diterima klien bertanda tangan sah dan waktunya dalam 300 detik.
- `lewatProxy`: Permintaan lewat Traefik (proxy publik Coolify). Next mengisi sendiri x-forwarded-for dan x-forwarded-host di setiap permintaan, jadi keduanya TIDAK dipakai. Traefik selalu mengirim x-real-ip dan x-forwarded-server, yang tidak ditambahkan Next.

## src/lib/konfigurasiDataInduk.ts

- `KonfigurasiBidang > virtual`: Bukan kolom Prisma sungguhan pada model entitas ini; ditangani terpisah oleh aksi server (mis. jumlah awal stok Barang).
- `KonfigurasiBidang > hanyaTambah`: Hanya tampil saat menambah data baru, disembunyikan saat mengubah data yang sudah ada.
- `KonfigurasiBidang > pilihanBersama`: Label opsi bernilai NILAI_BERSAMA ("Bersama"); aksi server memetakannya ke null (D1 §3.5). Tanpa opsi "-".
- `KonfigurasiBidang > bawaanLingkup`: Saat menambah data baru, isian awalnya lingkup perusahaan aktif (diisi halaman).
- `KonfigurasiBidang > petunjuk`: Teks petunjuk kecil di bawah isian.
- `KonfigurasiBidang > hakUbah`: Hak tambahan untuk mengisi atau mengubah bidang ini (di atas hak tulis entitas). Tanpa hak itu isiannya terkunci di formulir dan aksi server menolak nilai yang berbeda dari nilai lama atau bawaan (tinjauan akhir no. 5).
- `BIDANG_PERUSAHAAN`: Bidang pemilik perusahaan data induk (D1 §3.5). Isian yang tidak terkirim sama sekali dilewati (buat: bawaan basis data, ubah: tidak diubah), supaya pemanggil lama tanpa isian ini tetap berjalan seperti sebelumnya.
- `KonfigurasiEntitas > model`: Prisma client delegasi nama
- `KonfigurasiEntitas > saringLingkup`: Saringan daftar menurut lingkup perusahaan aktif: "perusahaan" = milik perusahaan itu saja (karyawan, proyek), "milikAtauBersama" = milik perusahaan itu atau bersama (akun, gudang, barang). Gabungan tidak disaring.
- `entitasDataInduk > bidang`: gaji pokok dan tunjangan tidak bisa diketik di sini: perubahan gaji wajib lewat Komponen Gaji berversi yang disetujui Owner (keputusan user sesudah tahap 2 no. 2); kolomnya hanya salinan versi berlaku
- `entitasDataInduk > bidang`: nilai sah divalidasi server lewat validasiProyek (D5 §3.1, bug B-22 untuk Proyek.status)
- `entitasDataInduk > bidang`: Bukan kolom Barang sungguhan: ditangani khusus di buatDataInduk() (src/lib/aksi/dataInduk.ts), yang membuat Penyesuaian Stok berjurnal di baliknya, supaya barang baru bisa langsung punya stok tanpa membuka formulir Penyesuaian Stok terpisah, TANPA memutus jejak audit (tetap berjurnal, tetap ikut alur persetujuan bila alur itu menyala).
- `BIDANG_HARGA_BARANG`: Kolom harga di model Barang. Peran tanpa harga (bolehLihatHarga di src/lib/hakAkses.ts) tidak menerima maupun mengirimnya.
- `BIDANG_JUMLAH_AWAL`: Jumlah Awal dinilai dengan Harga Beli, jadi ikut tersembunyi bagi peran tanpa harga.
- `konfigurasiTanpaHarga`: Konfigurasi yang boleh dikirim ke peramban peran tanpa harga: bidang dan kolom harga Barang dibuang. Entitas lain tidak punya harga, jadi dikembalikan apa adanya.
- `rekamanUntukFormulir`: Rekaman untuk props formulir peran tanpa harga: hanya kolom yang ada di konfigurasi (sudah tanpa harga), jadi kolom lain di model Barang tidak ikut terkirim ke peramban.

## src/lib/pemilikDataInduk.ts

- `ENTITAS_BERPEMILIK`: ---------- Pemilik perusahaan data induk (D1 §3.5) ----------
- `pemilikBawaan`: Pemilik bawaan skema bila isian perusahaan tidak terkirim saat membuat data baru: akun dan gudang bersama, lainnya utama.
- `daftarKodePerusahaan`: Kode perusahaan (urut) untuk pesan galat.
- `pastikanAkunTanpaRujukanLain`: Selain jurnal, akun juga dirujuk pengaturan yang berlaku untuk perusahaan lain (tinjauan P13 butir 1). Akun yang dirujuk pemetaan akun atau pemetaan tambahan (global), pengaturan pajak perusahaan lain (perusahaan tanpa baris pengaturan memakai akun baris "default" milik utama), akun khusus barang atau karyawan yang bukan milik `baru` (termasuk jasa bersama), atau dokumen kas perusahaan lain yang belum disetujui tidak bisa diberi pemilik. Tanpa pemeriksaan ini galatnya baru muncul saat perusahaan lain mencatat transaksi. Hal yang sama berlaku untuk draf penyesuaian stok dan penggajian perusahaan lain, serta aset tetap aktif (draf maupun sudah disetujui) perusahaan lain, karena akun penyusutannya baru masuk jurnal saat penyusutan berjalan (tinjauan P15 butir 1).
- `pastikanAkunTanpaRujukanLain`: baris "default" juga dipakai perusahaan lain yang belum punya baris pengaturan sendiri
- `pemakaianBarang`: Tempat sebuah barang sudah dipakai: stok yang tidak nol dan baris dokumen penjualan, pembelian, dan persediaan. Kosong = belum pernah dipakai. Dipakai untuk menolak ganti pemilik dan ganti jenis Barang/Jasa.
- `pastikanGantiPemilikAman`: Ganti pemilik hanya bila aman (D1 §3.5 butir 2, D5 §4.7). `baru` null = dijadikan bersama. Melempar galat yang menyebut perusahaan yang sudah memakai data ini.
- `pastikanGantiPemilikAman`: menjadi akun bersama selalu boleh
- `pastikanGantiPemilikAman`: gudang bersama boleh menyimpan barang dan dokumen perusahaan mana pun
- `pastikanGantiPemilikAman > lain`: dokumen akar berproyek, jurnal, dokumen mitra, dan data pemasaran ikut perusahaan proyek; PJ dan BR boleh lintas perusahaan (D1 §3.3 catatan B) sehingga tidak dihitung
- `pastikanGantiPemilikAman`: kepala jurnal dan dimensi proyek per baris (tahap 3)
- `pastikanGantiPemilikAman > sumberLain`: baris anggaran yang diimpor dari dokumen yang kemudian pindah proyek tetap menunjuk dokumen itu (tinjauan P34 R1)
- `periksaPemilik`: Aturan pemilik perusahaan untuk lima entitas berpemilik (D1 §3.5). `lama` null = data baru. Isian pemilik harus perusahaan yang ada; perusahaan arsip hanya boleh bila pemiliknya tidak diganti. Barang jenis BARANG wajib punya pemilik (diperiksa sebelum CHECK basis data). Ganti pemilik diperiksa pastikanGantiPemilikAman.
- `periksaPemilik > pemilikTujuan`: pemilik akhir harus perusahaan yang boleh diakses pengguna (temuan tinjau T1 no. 1); pemilik lama diperiksa pemanggil
- `periksaAkunKhusus`: Akun khusus barang dan karyawan harus milik pemilik data induknya atau bersama, supaya jurnal otomatis yang memakainya tidak ditolak catatJurnal (tinjauan P13 butir 3). Jasa bersama hanya boleh memakai akun bersama. Nilai akhir = isian formulir bila terkirim, selain itu nilai lama.

## src/lib/pengaturanPerusahaan.ts

- `PengaturanPajak > perusahaanId`: Perusahaan pemilik pengaturan ini (D1 §3.6)
- `PengaturanPajak > tahunBuku`: Tahun buku yang dibuka (sudah diselesaikan: bila tidak diatur = tahun kalender)
- `PengaturanPajak > pphFinalPersen`: PPh Final UMKM: tarif % dari omzet bulanan + akun beban & hutangnya
- `UTAMA`: id perusahaan utama; sama dengan PERUSAHAAN_UTAMA di perusahaan.ts (tidak diimpor supaya berkas ini tidak memuat sesi)
- `idPengaturan`: id baris PengaturanPerusahaan milik perusahaan: utama selalu "default" (kompatibel dengan kode dan uji lama yang memakai where: { id: "default" }), perusahaan lain ber-id sama dengan perusahaanId. Semua tulisan baru memakai upsert({ where: { id: idPengaturan(p) }, create: { id: idPengaturan(p), perusahaanId: p, ... } }).
- `ambilPengaturanPerusahaan`: Pengaturan pajak satu perusahaan (D1 §3.6), bawaan perusahaan utama (baris "default").

  - Utama tanpa baris: PENGATURAN_BAWAAN (perilaku lama).
  - Perusahaan lain tanpa baris: bawaan non-PKP dengan nama perusahaan, dan enam akun pajak milik baris "default".
  - tahunBuku selalu dari baris "default" (global).
- `ambilPengaturanPerusahaan`: React cache(): layout dan halaman yang sama-sama memanggilnya dalam satu permintaan cukup satu kueri
- `ambilPengaturanPerusahaan`: utama dibaca lewat id "default" persis seperti sebelumnya
- `pesanAkunPajakBelumDiatur`: Pesan akun pajak yang belum diatur. Akun pajak diatur per perusahaan di Pengaturan > Perusahaan & Pajak > {nama} (halaman /pengaturan/perusahaan/{id}), jadi pesan menyebut perusahaan dokumennya (tinjauan P19 temuan 4).
- `bacaTarifPpn`: Membaca tarif PPN yang diminta formulir dan memastikannya sah untuk status PKP perusahaan.

## src/lib/perusahaan.ts

- `Klien`: Dimensi perusahaan (D1 §3.1-§3.2). Berkas ini TIDAK "use server": boleh diimpor halaman, aksi, dan pustaka lain, tapi tidak oleh komponen klien karena memakai db. Komponen klien cukup mengimpor tipenya.
- `ID_PERUSAHAAN_STANDAR`: id enam perusahaan standar D'Pro (dibuat migrasi, tidak dihapus prisma/reset.ts)
- `NILAI_BERSAMA`: Nilai opsi "Bersama (semua perusahaan)" di formulir data induk Barang; dipetakan ke null oleh bacaData
- `NILAI_GABUNGAN`: Nilai isian pemilih lingkup untuk "Semua perusahaan (gabungan)"; disimpan sebagai null di Sesi
- `daftarPerusahaan`: Daftar perusahaan urut (urutan, nama). Bawaan hanya yang aktif. React cache per permintaan.
- `daftarPerusahaanTerakses`: daftarPerusahaan yang disaring ke perusahaan yang boleh diakses pengguna sesi. Dipakai halaman "baru" yang menerima ?perusahaan= atau prapengisian lain, supaya id perusahaan lain di URL tidak membuka daftar karyawan, akun, atau lead milik perusahaan itu (temuan tinjau T2 no. 11).
- `aksesPerusahaan`: Perusahaan yang boleh diakses pengguna (AksesPerusahaan, brief integrasi 7.3). null = semua perusahaan: pengguna tanpa baris akses sama sekali (perilaku sebelum tabel ini ada) dan pengguna skrip. React cache per permintaan.
- `aksesSemuaPerusahaan`: Akses mencakup semua perusahaan yang ada (termasuk arsip): syarat lingkup "Semua perusahaan".
- `berAksesPenuh`: true bila pengguna berakses penuh: tanpa baris AksesPerusahaan (semua) atau barisnya mencakup semua perusahaan yang ada, termasuk arsip. Pengaturan global (tahun buku, pemetaan akun, mata uang, hak akses, tarif PPh 21) hanya untuk pengguna ini (keputusan user sesudah tahap 2 no. 5).
- `wajibAksesPenuh`: Aksi server pengaturan global: tolak pengguna yang aksesnya dibatasi ke sebagian perusahaan.
- `pastikanAksesPerusahaan`: Menolak bila pengguna tidak punya akses ke perusahaan itu. Pengguna kosong (skrip, seed) tidak diperiksa.
- `PESAN_DATA_TIDAK_ADA`: Pemeriksa kepemilikan perusahaan terpusat (temuan tinjau T1 no. 1). Setiap jalur yang membuka data milik satu perusahaan lewat id atau kata kunci (halaman detail, aksi server, pencarian, API, rute cetak, ekspor) wajib lewat fungsi di bawah ini. Aturannya satu:

  - data tanpa pemilik (perusahaanId null: akun, gudang, barang bersama, log lama) selalu boleh;
  - pengguna tanpa baris AksesPerusahaan boleh semua perusahaan (perilaku lama), begitu juga pengguna skrip;
  - selain itu perusahaan data harus ada di AksesPerusahaan pengguna.

  Penolakan sengaja tampil sama dengan data yang tidak ada (notFound di halaman, 404 di API, pesan "tidak ditemukan" yang sama di aksi), supaya keberadaan dokumen perusahaan lain tidak bocor.
- `PESAN_DATA_TIDAK_ADA`: Pesan aksi untuk data yang tidak ada; sama dengan terjemahan P2025 (findUniqueOrThrow) di jalankanFormulir.
- `bolehAksesPerusahaan`: true bila pengguna boleh membaca dan mengubah data milik perusahaanId. Pengguna bawaan: pengguna permintaan ini.
- `pastikanTerakses`: Untuk aksi server: mengembalikan baris bila ada dan perusahaannya boleh diakses, selain itu melempar Error(pesan). Pakai pesan yang sama dengan galat "tidak ditemukan" aksi itu. `perusahaanId` wajib ikut di select.
- `wajibTerakses`: Untuk halaman dan komponen server: notFound() bila baris tidak ada atau perusahaannya tidak boleh diakses.
- `saringAksesPerusahaan`: Penyaring Prisma untuk kueri lintas perusahaan (pencarian, ekspor, API): {} bila pengguna boleh semua perusahaan, selain itu { perusahaanId: { in: [...] } }. `bersama` = data tanpa pemilik (perusahaanId null) ikut lolos. Gabungkan dengan AND bila where lain memakai OR.
- `saringAksesAtauBersama`: Seperti saringAksesPerusahaan, untuk data ber-pemilik opsional: milik perusahaan yang boleh diakses ATAU bersama.
- `idPerusahaanTerakses`: Daftar id perusahaan yang boleh diakses, atau null bila semua.
- `penggunaTercakup`: Pengelola pengguna yang aksesnya terbatas hanya boleh melihat dan menyentuh pengguna yang seluruh aksesnya ada di dalam akses pelaku (pengguna tanpa baris akses = semua perusahaan). Tanpa ini admin terbatas bisa mengatur ulang kata sandi pengguna berakses lebih luas lalu memakai akunnya (temuan tinjau T1 no. 1). Pelaku berakses semua selalu boleh.
- `tentukanLingkup`: Fungsi murni penentu lingkup; diuji langsung oleh skrip/uji-lingkup-perusahaan.ts. null = gabungan.
- `perusahaanFormulir`: Perusahaan penyaring pilihan di formulir dokumen baru (tinjauan P16 S1). Lingkup perusahaan arsip diperlakukan seperti gabungan (null), karena KolomPerusahaan di lingkup itu meminta pilihan perusahaan aktif sehingga pilihan milik perusahaan arsip pasti ditolak server.
- `lingkupArsip`: Lingkup menunjuk perusahaan yang sudah diarsipkan (dokumen persediaan baru tidak bisa dibuat untuknya).
- `pilihanDiLuarPermintaan`: Pilihan lingkup di luar permintaan HTTP (skrip uji, seed, skrip produksi). UJI_PERUSAHAAN dibaca saat dipanggil.
- `lingkupPerusahaan`: Lingkup aktif permintaan ini (null = gabungan). Lihat D1 §3.2. React cache per permintaan.
- `lingkupPerusahaan > bolehGabungan`: gabungan butuh hak dan akses ke semua perusahaan (brief integrasi 7.3)
- `lingkupPerusahaan > boleh`: perusahaan nonaktif tetap boleh menjadi lingkup (melihat pembukuan arsip), D1 §3.2 butir 6; hanya yang boleh diakses
- `simpanLingkupSesi`: Menyimpan pilihan lingkup ke baris Sesi. Dipanggil aksi gantiPerusahaanAktif (setelah sesi terbukti ada) dan langsung oleh skrip uji. "semua" butuh hak perusahaan-gabungan.lihat dan disimpan sebagai null; id lain harus perusahaan yang ada dan aktif.
- `aturPerusahaanAktif`: Mengganti lingkup sesi peramban yang sedang masuk tanpa redirect (D7 §3.4.6, dipakai bukaNotifikasi dan pencarian). null = gabungan. Aturannya sama dengan simpanLingkupSesi: gabungan butuh perusahaan-gabungan.lihat, perusahaan harus ada dan aktif. Mengembalikan false tanpa mengubah apa pun bila tidak ada sesi peramban (skrip, seed). `opsi.sesiId` hanya untuk skrip uji yang membuat baris Sesi sendiri.
- `aturPerusahaanAktif`: sesi titipan harus milik pengguna ini, supaya lingkup sesi orang lain tidak bisa diganti
- `perusahaanDokumenBaru`: Perusahaan untuk DOKUMEN AKAR baru: isian formulir "perusahaanId", kalau kosong lingkup aktif, kalau gabungan → galat. Isian tidak dibandingkan dengan lingkup: hak berlaku global dan lingkup hanya pilihan tampilan, jadi pengguna boleh membuat dokumen untuk perusahaan aktif mana pun (keputusan orkestrator, KONTRAK-TAMBAHAN). Syaratnya isian harus perusahaan yang ada dan aktif, dan gabungan (lingkup null) hanya terjadi bagi pemegang perusahaan-gabungan.lihat (lingkupPerusahaan), sehingga pengguna lain tanpa isian selalu mendapat perusahaan lingkupnya.
- `perusahaanDariInduk`: Perusahaan dokumen ANAK = perusahaan induk. Bila formulir mengirim "perusahaanId" berbeda → galat.
- `saringPerusahaan`: Penyaring Prisma: {} untuk gabungan, { perusahaanId } untuk satu perusahaan. Gabungkan dengan AND bila where lain memakai OR.
- `saringMilikAtauBersama`: Penyaring Prisma untuk master ber-pemilik opsional (Akun, Gudang, Barang JASA): milik perusahaan itu ATAU bersama.
- `namaPerusahaan`: Nama perusahaan untuk pesan galat (tanpa melempar bila tidak ada; mengembalikan id).
- `pemilikTunggalBarang`: Pemilik tunggal sekumpulan barang stok (dokumen persediaan); galat bila lebih dari satu pemilik.
- `perusahaanDokumenPersediaan`: Perusahaan dokumen persediaan (PS, PB, PJ, BR) = pemilik tunggal barang. Isian "perusahaanId" formulir yang berbeda dari pemilik barang ditolak, dan pemilik yang sudah diarsipkan ditolak karena arsip berarti buku perusahaan itu tidak menerima dokumen baru (keputusan tinjauan P13 butir 4 dan 8).
- `perusahaanDokumenPersediaan`: barang milik perusahaan yang tidak boleh diakses diperlakukan seperti barang yang tidak ada (temuan tinjau T1 no. 1)
- `pastikanPerusahaanAktif`: Galat bila perusahaan pemilik sudah diarsipkan (dokumen persediaan dan koreksi stok, keputusan tinjauan P13 butir 4).
- Pada `export { pastikanAkunMilik };`: Kontrak D1 §3.1: pastikanAkunMilik tinggal di baganAkun.ts (bebas sesi) dan diekspor ulang dari sini.
- Pada `export { kunciPeriodeGaji } from "@/lib/sdm";`: Kunci unik Penggajian.periode (D1 §2.4.3): didefinisikan di sdm.ts yang bebas sesi, diekspor ulang dari sini.
- `bacaAkunAntarPerusahaan`: Akun dari pemetaan tambahan atau kode standar, lalu diperiksa: jenis benar (ASET untuk piutang, KEWAJIBAN untuk hutang), bukan kelompok, dan tanpa pemilik (akun ini dipakai dua perusahaan sekaligus, jadi akun berpemilik akan ditolak catatJurnal di salah satu sisi). Kode standar 1-1750/2-1550 bisa saja sudah dipakai akun buatan pengguna sebelum bagan standar diterapkan (tinjauan P11 butir 2). Akun yang tidak cocok tidak dikembalikan; alasannya di `masalah`.
- `akunAntarPerusahaan`: Akun Piutang/Hutang Antar Perusahaan: pemetaan tambahan "piutang-antar-perusahaan"/"hutang-antar-perusahaan", kalau kosong akun standar 1-1750/2-1550 (D1 §4.5). null bila akunnya tidak ada. Melempar galat yang menyebut akun dan cara memperbaikinya bila akun yang ditemukan bukan akun ASET/KEWAJIBAN rinci tanpa pemilik.
- `saldoAntarPerusahaan`: Saldo gabungan (semua perusahaan) kedua akun antar perusahaan sampai tanggal itu, untuk catatan laporan gabungan (D1 §4.6). piutang = debit - kredit, hutang = kredit - debit, selisih = piutang - hutang (0 bila semua transaksi antar perusahaan tercatat di kedua sisi). akunPiutang/akunHutang berisi "kode nama", null bila akunnya tidak ada. Tidak melempar galat untuk akun yang tidak cocok (halaman laporan tetap tampil): akun itu dianggap tidak ada dan alasannya dikembalikan di `masalah`.
- `bacaAksesPerusahaan`: Pemeriksaan di dalam transaksi memakai klien transaksi itu (`pastikanTerakses(..., pengguna, tx)`). Bila memakai `db`, tiap transaksi butuh koneksi kedua, dan sepuluh transaksi bersamaan menghabiskan semua koneksi lalu saling menunggu.
