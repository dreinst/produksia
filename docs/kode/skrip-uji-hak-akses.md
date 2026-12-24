# Catatan kode: skrip uji hak akses

Skrip uji regresi untuk area hak akses. Isinya skenario yang dijaga, angka harapan, dan alasan tiap pemeriksaan.

Berkas yang dibahas:

- `skrip/uji-hak-akses-baru.ts`
- `skrip/uji-hak-akses.ts`
- `skrip/uji-lupa-kata-sandi-notifikasi.ts`
- `skrip/uji-lupa-kata-sandi.ts`

## skrip/uji-hak-akses-baru.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `pastikan`: Kunci hak sesudah peleburan HKA (desain HAK.md): 179 kunci (171 ditambah katalog.kelola, perubahan-owner.lihat/setujui, katalog-biaya.kelola, grade-event.kelola, acuan-event.kelola, pemasok.hapus, dan target-keuangan.kelola), bawaan eksplisit sepuluh peran, bagian lama ADMIN beku + HAK_ADMIN_BARU, matriks Pengaturan › Hak Akses yang merender dan memproses semua aksi, dan peran tambahan per pengguna. Suite ini berjalan tepat sebelum uji-hak-akses.ts (urut abjad), jadi semua baris HakAksesPeran dihapus di blok finally. Di awal suite tabel itu harus sudah kosong; sisa baris berarti suite sebelumnya bocor dan suite ini gagal. Pemeriksa lokal melempar galat (bukan process.exit) supaya blok finally tetap berjalan saat gagal.
- `KOLOM_TABEL`: Salinan tabel HAK.md §2.1 (kolom: ADMIN KASIR GUDANG KRU GUEST SOSMED IKLAN DESAINER; y = bawaan, - = bukan)
- `TABEL_BAWAAN > "berkas.akses-penuh"`: HAK_TERTINGGI_SAJA
- `TABEL_BAWAAN > "katalog.kelola"`: katalog harga: Admin (Pemilik dan Superadmin selalu penuh)
- `TABEL_BAWAAN > "perubahan-owner.lihat"`: Pengajuan ke Pemilik (Harga Minimum, tutup/buka tahun buku): Admin melihat daftar pengajuan, menyetujui hanya Pemilik
- `TABEL_BAWAAN > "perubahan-owner.setujui"`: HAK_TERTINGGI_SAJA
- `TABEL_BAWAAN > "katalog-biaya.kelola"`: Katalog Biaya: Admin menambah item (menunggu verifikasi) dan mengajukan harga; Pemilik/Superadmin langsung
- `TABEL_BAWAAN > "grade-event.kelola"`: Grade event: margin per grade dan grade proyek hanya untuk Superadmin dan Pemilik
- `TABEL_BAWAAN > "grade-event.kelola"`: HAK_TERTINGGI_SAJA
- `TABEL_BAWAAN > "pemasok.hapus"`: HAK_TERTINGGI_SAJA
- `TABEL_BAWAAN > "target-keuangan.kelola"`: HAK_TERTINGGI_SAJA
- `TABEL_BAWAAN > "acuan-event.kelola"`: Acuan RAB event: Admin menyusun rancangan tanpa NET
- `BAWAAN_PERAN_BARU`: Salinan daftar literal HAK.md §2.4
- `formulirHalaman`: Formulir seperti yang dikirim halaman: penanda untuk `peranBertanda` dan kotak tercentang untuk setiap hak efektif yang punya kotak.
- `jumlahLogHakAkses`: Dihitung sebagai selisih jumlah total, bukan saringan waktu: stempel waktu log bermikrodetik bisa jatuh di milidetik yang sama dengan penanda.
- `main`: harga.nego hanya ADMIN (keputusan user 2 Des 2026): penyesuaian peran lain diabaikan, centangnya tidak disimpan
- `main`: Penyesuaian dari tabel dibaca untuk peran tambahan juga
- `main`: Pengguna sungguhan dengan peran tambahan
- `hapusPenggunaUji`: Sisa pengguna uji ujih-\* beserta sesinya (juga dari putaran yang terputus).
- Pada `await hapusPenggunaUji();`: Di awal hanya sisa pengguna uji yang dihapus. HakAksesPeran sengaja tidak dihapus (HAK.md §6.2 no. 1): baris yang sudah ada berarti suite yang berjalan lebih dulu meninggalkan penyesuaian, dan itu harus terlihat sebagai kegagalan.
- Pada `await bersihkan(mulaiUji);`: penghapusan penuh hanya di sini

## skrip/uji-hak-akses.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `sesi`: Aksi server diakhiri revalidatePath() yang melempar di luar Next, tetapi efek DB-nya sudah tersimpan.
- `sesi`: Hak akses per dokumen: bawaan tiap peran masuk akal, penyesuaian dari Pengaturan › Hak Akses menambah/mengurangi hak (kecuali Superadmin/Pemilik dan hak-akses.kelola), tersimpan sebagai selisih terhadap bawaan, dan bisa dipulihkan.
- `main > isianCobaSdm`: Simulasikan formulir sungguhan: semua kotak bawaan tetap tercentang, PLUS mencoba menyalakan sdm.tulis/penggajian.lihat untuk Gudang (harus diabaikan, bukan cuma "tidak disentuh").
- `main > isian`: formulir: semua kotak bawaan tercentang, kecuali KASIR|faktur.buat dimatikan dan GUDANG|faktur.lihat + GUDANG|kas-masuk.buat dinyalakan
- `main`: harus diabaikan
- `main`: simpan ulang tanpa perubahan → tidak ada baris baru
- `main`: kembalikan satu hak ke bawaan lewat formulir → barisnya hilang

## skrip/uji-lupa-kata-sandi-notifikasi.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `AWALAN`: Notifikasi lonceng untuk permintaan lupa kata sandi: permintaan baru memberi tahu semua pengguna aktif pemegang pengguna.kelola. Nama pengguna tidak dikenal, akun nonaktif, dan permintaan yang tidak digandakan tidak memicu notifikasi, respons ke peminta selalu sama, dan galat notifikasi tidak menggagalkan permintaan.
- `main > adminBerhak`: ADMIN tidak memegang pengguna.kelola secara bawaan; di basis data yang memberinya lewat Hak Akses, ADMIN ikut menerima

## skrip/uji-lupa-kata-sandi.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `main`: Lupa kata sandi tanpa email: permintaan dari halaman masuk → Superadmin/Pemilik/Admin membuat tautan sekali pakai (24 jam) → pengguna membuat kata sandi baru → sesi lama dicabut. Nama pengguna yang tidak ada tidak menghasilkan galat (tidak membocorkan keberadaan akun) dan permintaan terbuka tidak digandakan.
