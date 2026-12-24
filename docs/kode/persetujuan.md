# Catatan kode: persetujuan

Persetujuan dokumen, pengajuan perubahan, verifikasi, dan penguncian. Isinya syarat dokumen boleh diubah atau dibukukan.

Berkas yang dibahas:

- `src/app/(aplikasi)/persetujuan/page.tsx`
- `src/komponen/KontrolPersetujuan.tsx`
- `src/komponen/acuan-event/PanelPersetujuan.tsx`
- `src/komponen/acuan-event/RiwayatPersetujuan.tsx`
- `src/komponen/pemasaran/RiwayatPersetujuanKonten.tsx`
- `src/komponen/persetujuan/KartuPengajuanPemilik.tsx`
- `src/komponen/persetujuan/KartuRancanganMenunggu.tsx`
- `src/komponen/persetujuan/PengajuanHargaMinimumMenunggu.tsx`
- `src/komponen/ui/DialogVerifikasi.tsx`
- `src/lib/aksi/persetujuan.ts`
- `src/lib/notifikasiPersetujuan.ts`
- `src/lib/pengajuanPerubahan.ts`
- `src/lib/persetujuan.ts`
- `src/lib/persetujuanAcuan.ts`
- `src/lib/verifikasi.ts`

## src/app/(aplikasi)/persetujuan/page.tsx

- `Baris`: Kotak masuk persetujuan: semua dokumen yang masih DRAFT / MENUNGGU / DITOLAK dari jenis dokumen yang sudah tersambung ke alur maker-checker. Dokumen DISETUJUI tidak muncul di sini; jejaknya ada di daftar modulnya masing-masing dan di Pengaturan › Log Aktivitas.
- `Baris > href`: halaman dokumen bila ada (dokumen mitra proyek, D5 §7.1)
- `hitungMenungguLain`: Jumlah dokumen MENUNGGU milik perusahaan di luar lingkup tunggal yang jenisnya boleh dilihat pengguna (tinjauan P18 R1). Hanya angka, jadi tidak membocorkan isi dokumen; hak lihat tetap per jenis seperti daftar di halaman ini.
- `hitungMenungguLain > terakses`: hanya perusahaan yang boleh diakses pengguna (temuan tinjau T1 no. 1)
- `hitungMenungguLain > mitra`: dokumen mitra proyek (D5 §8 no. 15, P37): hitungan kedua supaya tuple lama tidak berubah
- `HalamanPersetujuan`: Gudang murni input/output stok; kotak masuk Persetujuan di luar fokusnya (permintaan pemilik). Persetujuan Peminjaman Barang & Laporan Kerusakan Barangnya sendiri ada langsung di halaman masing-masing.
- `HalamanPersetujuan`: Lingkup perusahaan (D1 §7.4, §8.4): satu perusahaan = dokumennya saja; gabungan = semua dengan kolom Perusahaan
- `HalamanPersetujuan`: Promise.all kedua untuk dokumen mitra proyek (D5 §8 no. 15), supaya tuple sembilan elemen lama tidak berubah
- `HalamanPersetujuan > daftar > href`: halaman faktur memuat pratinjau PDF dan kontrol setujui/tolak; tautan hanya bagi pemegang hak lihat
- `HalamanPersetujuan > daftar > href`: tinjauan P37 R1: tautan hanya bagi pemegang hak lihat, karena baris juga tampil bagi pemegang setujui saja
- `HalamanPersetujuan`: Pengajuan ke Pemilik tidak mengikuti saklar di atas: selalu menunggu Pemilik (src/lib/pengajuanPerubahan.ts)

## src/komponen/KontrolPersetujuan.tsx

- `Props > kode`: Kode dokumen untuk hak akses, mis. "faktur" → hak "faktur.buat" & "faktur.setujui"
- `Props > catatanPenolakan`: Catatan penolakan terakhir, ditampilkan agar pembuat tahu apa yang harus diperbaiki
- `Props > konfirmasiSetujui`: Teks konfirmasi tombol Setujui; bawaan menyebut jurnal yang langsung dicatat
- `KontrolPersetujuan`: Tombol alur persetujuan satu dokumen: "Ajukan" untuk pembuatnya, "Setujui"/"Tolak" untuk pemeriksa. Tombolnya disembunyikan bila pengguna tidak berhak, TAPI pemeriksaan sungguhannya tetap di aksi server (src/lib/aksi/persetujuan.ts), termasuk aturan pembuat tidak boleh menyetujui dokumennya sendiri.
- `SelPersetujuan`: Lencana status + tombol dalam satu sel tabel.

## src/komponen/acuan-event/PanelPersetujuan.tsx

- `ProyekTujuan`: Status dan tombol persetujuan satu rancangan acuan event. Hak sebenarnya diperiksa di src/lib/aksi/acuanEvent.ts. `terap` hanya dikirim server ke pemegang grade-event.kelola, karena memuat total anggaran proyek dan grade.
- `Persetujuan > diajukan`: "Nama, 23 Des 2026 14.05"; null = belum pernah
- `PanelPersetujuan`: Hanya untuk rancangan berbentuk tabel.

## src/komponen/acuan-event/RiwayatPersetujuan.tsx

- `RiwayatPersetujuan`: Semua potret persetujuan satu rancangan, terbaru dulu. Memuat NET dan margin: hanya untuk grade-event.kelola.

## src/komponen/pemasaran/RiwayatPersetujuanKonten.tsx

- `RiwayatPersetujuanKonten`: Riwayat persetujuan konten (D6 §7.3 no. 5), terbaru dulu: lencana aksi, nama, waktu, dan masukan.

## src/komponen/persetujuan/KartuPengajuanPemilik.tsx

- `HARI_RIWAYAT`: Pengajuan yang sudah diputuskan tetap tampil sekian hari supaya pengaju sempat melihat hasilnya.
- `muatPengajuanPemilik`: Kartu "Pengajuan ke Pemilik" di halaman Persetujuan (src/lib/pengajuanPerubahan.ts): Harga Minimum, tutup/buka tahun buku, serta item baru, harga, nama, satuan, dan status aktif Katalog Biaya dari selain Pemilik. Nilai lama dan nilai yang diajukan tampil berdampingan, ditambah nilai sekarang bila sudah berubah sejak diajukan (persetujuannya akan ditolak sistem). Pemegang perubahan-owner.lihat melihat semua pengajuan perusahaan yang boleh diaksesnya; pengguna lain hanya pengajuannya sendiri. Tombol Setujui dan Tolak memakai kontrol persetujuan yang sama dengan dokumen; haknya perubahan-owner.setujui (hanya Pemilik/Superadmin).
- `muatPengajuanPemilik`: Pengajuan yang tampil di kartu: semua yang menunggu dan yang diputuskan HARI_RIWAYAT hari terakhir.
- `KartuPengajuanPemilik`: urutan: menunggu dulu, lalu yang terbaru
- `KartuPengajuanPemilik > sekarang`: nilai sekarang di sasaran: Harga Minimum barang, harga item katalog, atau harga item baru yang diajukan
- `KartuPengajuanPemilik > teksItem`: nama, satuan, dan status aktif: nilai teks sekarang dibandingkan dengan teksLama

## src/komponen/persetujuan/KartuRancanganMenunggu.tsx

- `KartuRancanganMenunggu`: Rancangan RAB acuan event yang menunggu Pemilik, di halaman Persetujuan. Tampil bagi pemegang acuan-event.kelola di perusahaan yang boleh diaksesnya, tanpa harga. Menyetujui dan mengembalikan dilakukan di halaman rancangannya, karena Pemilik perlu memeriksa butir dan harganya dulu.

## src/komponen/persetujuan/PengajuanHargaMinimumMenunggu.tsx

- `PengajuanHargaMinimumMenunggu`: Penanda pengajuan Harga Minimum yang masih menunggu Pemilik (src/lib/pengajuanPerubahan.ts), di daftar Barang & Jasa dan di formulir ubah satu barang. Selama menunggu, Harga Minimum barang masih nilai lama.

## src/komponen/ui/DialogVerifikasi.tsx

- `DialogVerifikasi`: Dialog verifikasi singkat sebelum simpan: ringkasan isian + peringatan (mis. tanpa event). Escape / klik latar = kembali memeriksa; tombol utama = lanjut simpan.

## src/lib/aksi/persetujuan.ts

- `BATAS_WAKTU_PERSETUJUAN`: Aksi server alur persetujuan, satu berkas untuk semua jenis dokumen (pola yang sama dengan src/lib/aksi/hapusDokumen.ts). Perbedaan tiap jenis dokumen ada di BERKAS di src/lib/persetujuan.ts, jadi logika transisi, pemisahan tugas, dan log aktivitas hanya ditulis sekali. Notifikasi (D7 §3.4.4) dikirim di transaksi yang sama setelah log; galatnya tidak menggagalkan persetujuan. Setiap transisi mengunci baris dokumen (berkas.kunci) sebelum membaca statusnya, jadi transisi serentak atas dokumen yang sama berjalan berurutan dan yang kalah ditolak pastikanTransisi (tidak ada jurnal ganda).
- `BATAS_WAKTU_PERSETUJUAN`: Batas waktu transaksi persetujuan (bawaan Prisma 5 detik); notifikasi menambah beberapa kueri ke posting yang berat.
- `ajukanDokumen`: Mengajukan dokumen draf ke pemeriksa: DRAFT/DITOLAK → MENUNGGU. Belum ada jurnal pada tahap ini.
- `ajukanDokumen > dok`: dokumen perusahaan yang tidak boleh diakses diperlakukan sama dengan dokumen yang tidak ada
- `setujuiDokumen`: Menyetujui dokumen: MENUNGGU → DISETUJUI, dan jurnalnya dicatat SEKARANG, di dalam transaksi yang sama. Dua penjaga sebelum posting: pemisahan tugas (bukan pengaju sendiri) dan tahun buku dokumen masih terbuka.
- `setujuiDokumen > dok`: dokumen perusahaan yang tidak boleh diakses diperlakukan sama dengan dokumen yang tidak ada
- `setujuiDokumen`: Dokumen bertanggal tahun yang sudah ditutup tidak boleh dibukukan; menolaknya tetap boleh (pembersihan)
- `tolakDokumen`: Menolak dokumen dengan alasan: DRAFT/MENUNGGU → DITOLAK. Tidak ada jurnal yang dibuat maupun dibalik.
- `tolakDokumen > dok`: dokumen perusahaan yang tidak boleh diakses diperlakukan sama dengan dokumen yang tidak ada
- `ajukanDokumenFormulir`: ---------- Varian untuk \<FormulirAksi> (mengembalikan pesan galat, bukan throw) ---------- Dipakai lewat .bind(null, jenis, id); argumen (statusSebelumnya, dataFormulir) dari useActionState diabaikan

## src/lib/notifikasiPersetujuan.ts

- `Tx`: Notifikasi alur persetujuan dokumen akuntansi lama (D7 §3.4.4). Dipanggil aksi ajukan, setujui, dan tolak di dalam transaksinya, tepat setelah log persetujuan. Tidak menulis LogAktivitas. Galat di sini tidak boleh menggagalkan persetujuan (DESAIN G14): beritahuPersetujuan memakai SAVEPOINT, jadi kegagalan notifikasi dibatalkan sendiri, dicatat ke log server, dan transaksi dokumen tetap berjalan.
- `MasukanBeritahuPersetujuan > pengajuId`: Pengaju dokumen (dok.diajukanOlehId); penerima hasil setujui dan tolak.
- `MasukanBeritahuPersetujuan > catatan`: Alasan penolakan (aksi TOLAK).
- `PERUSAHAAN_DOKUMEN`: Perusahaan dokumen per jenis persetujuan (kolom D1); dipakai untuk mengganti lingkup saat notifikasi dibuka.
- `HALAMAN_DOKUMEN_MITRA`: Halaman dokumen mitra proyek (D5 §7.1, P37) bergantung pada proyek dokumennya, jadi tautannya dibaca per dokumen. null bila dokumen sudah tidak ada.
- `labelDokumen`: Label dokumen untuk teks notifikasi; Kas Masuk dan Kas Keluar dibedakan menurut kode haknya.
- `tautanDokumenPersetujuan`: Halaman tempat pengaju melihat dokumennya. Kas memakai kode hasil hakSetujui karena jalur[0] selalu Kas Masuk. Dokumen mitra proyek tidak punya halaman daftar sendiri; tautannya per dokumen lewat tautanHasilPersetujuan, jadi di sini null.
- `tautanHasilPersetujuan`: Tautan notifikasi hasil persetujuan: halaman dokumen mitra (butuh proyek dan id), selain itu tautanDokumenPersetujuan.
- `HALAMAN_TINJAU`: Dokumen yang punya halaman detail berisi pratinjau dan kontrol setujui/tolak. Notifikasi "Persetujuan diminta" membuka halaman itu bagi penerima yang memegang hak lihatnya, supaya isi dokumen bisa diperiksa sebelum disetujui; penerima yang hanya memegang hak setujui tetap diarahkan ke antrean /persetujuan.
- `tautanAntrean`: Halaman tempat pemeriksa menyetujui. Gudang dialihkan dari /persetujuan, jadi dokumen persediaannya ke halamannya sendiri.
- `kirim > calon`: Pelaku dibuang lebih dulu, baru aturan tanpa Superadmin, supaya pengajuan tidak pernah tanpa penerima.
- `kirim`: Peminjaman yang diajukan Gudang hanya boleh disetujui Pemilik/Superadmin (BERKAS.peminjaman.pastikanBolehSetujui)
- `amankanNotifikasi`: Menjalankan pengiriman notifikasi di dalam SAVEPOINT supaya kegagalannya tidak membatalkan transaksi pemanggil: perubahan notifikasi dibatalkan, galat dicatat ke log server, dan kembaliannya 0. Dipakai juga oleh rancangan acuan event (src/lib/aksi/acuanEvent.ts), yang transisinya butuh nomor versi sehingga tidak lewat BERKAS.
- `amankanNotifikasi`: Transaksi sudah tertutup (mis. lewat batas waktu): galat notifikasi aslinya yang dilempar, bukan galat ROLLBACK
- `beritahuPersetujuan`: Memberi tahu pemeriksa (ajukan) atau pengaju (setujui, tolak). Selalu dipanggil di dalam transaksi persetujuan. Mengembalikan jumlah notifikasi tersimpan; 0 bila gagal, dan persetujuan dokumen tetap tersimpan.

## src/lib/pengajuanPerubahan.ts

- `Tx`: Pengajuan perubahan ke Pemilik (keputusan pemilik sesudah penyusunan panduan Admin): Harga Minimum barang dan tutup atau buka kembali tahun buku yang dilakukan selain Pemilik/Superadmin tidak langsung berlaku. Perubahannya disimpan sebagai PengajuanPerubahan berstatus MENUNGGU, lalu diterapkan saat Pemilik menyetujuinya lewat alur persetujuan dokumen yang sudah ada (BERKAS.pengajuanPerubahan di src/lib/persetujuan.ts, aksi setujuiDokumen dan tolakDokumen). Berkas ini memuat bagian yang dipakai BERKAS (penerapan, ringkasan, penjaga penyetuju) dan sengaja tidak mengimpor persetujuan.ts. Pembuatan pengajuan ada di src/lib/ajukanPerubahan.ts. Sesudah itu ditambah jenis untuk Katalog Biaya (src/lib/katalogBiaya.ts) dari selain Pemilik/Superadmin: harga item (HARGA_ITEM_BIAYA), verifikasi item baru (ITEM_BIAYA_BARU), serta nama, satuan, dan status aktif item (NAMA_, SATUAN_, AKTIF_ITEM_BIAYA, nilainya di teksLama dan teksBaru).
- `LABEL_PENGAJUAN_PERUBAHAN`: Label dokumen di alur persetujuan, log aktivitas, dan notifikasi.
- `JENIS_PENGAJUAN_ITEM_BIAYA`: Jenis pengajuan yang menyasar item Katalog Biaya.
- `JENIS_PENGAJUAN_TEKS_ITEM`: Jenis pengajuan item yang nilainya teks (teksLama dan teksBaru), bukan uang.
- `wajibPengajuan`: Benar bila perubahan sensitif pengguna ini harus lewat pengajuan. Hanya Pemilik dan Superadmin (tingkat tertinggi, setara di seluruh aplikasi) yang langsung; ditentukan peran, bukan hak, supaya hak yang diberikan lewat Pengaturan › Hak Akses tidak membuka jalan pintas.
- `ringkasanPengajuan`: Ringkasan satu baris untuk log, notifikasi, dan daftar: nilai lama dan baru selalu disebut.
- `ringkasPengajuanPerubahan`: Ringkasan dari basis data (BERKAS.ringkas).
- `pastikanPenyetujuPengajuan`: Penjaga tambahan saat menyetujui (BERKAS.pastikanBolehSetujui): hanya Pemilik/Superadmin, walau hak perubahan-owner.setujui sudah dikunci di HAK_TERTINGGI_SAJA. Tutup dan buka buku menulis jurnal semua perusahaan, jadi penyetujunya juga wajib berakses ke semua perusahaan (sama dengan aksi langsungnya).
- `terapkanPengajuanPerubahan`: Menerapkan pengajuan yang disetujui (BERKAS.posting), di transaksi yang sama dengan perubahan statusnya. Harga Minimum: barang dikunci, lalu nilainya dibandingkan dengan nilai saat diajukan. Bila sudah berubah (diubah Pemilik langsung, atau pengajuan lain disetujui lebih dulu), persetujuan ditolak supaya potret usang tidak menimpa nilai terbaru; Pemilik menolak pengajuan itu dan pengaju mengajukan ulang. Tutup dan buka buku: pemeriksaan yang sama dengan aksi langsung diulang, lalu inti tutupBukuInti dijalankan atas nama penyetuju.
- `terapkanPengajuanPerubahan`: urutan kunci sama dengan ubah barang di data induk dan katalog: kunci katalog dulu, baru baris barang
- `tolakPengajuanPerubahan`: Efek penolakan (BERKAS.setelahTolak): item Katalog Biaya baru yang ditolak ditandai DITOLAK, dan tanda harga 0 item itu ikut ditutup. Jenis lain tanpa efek.

## src/lib/persetujuan.ts

- `Klien`: Alur persetujuan maker-checker (pemisahan tugas / segregation of duties).

  Aturan intinya: dokumen yang baru dibuat TIDAK langsung masuk buku besar. Dokumen lahir sebagai DRAFT, pembuatnya mengajukan (MENUNGGU), lalu ORANG LAIN yang punya hak "\<dokumen>.setujui" menyetujui (DISETUJUI, jurnal dicatat saat itu) atau menolak (DITOLAK, dengan catatan alasan). Yang mengajukan tidak boleh menyetujui dokumennya sendiri; itu pengendalian internalnya, dan diperiksa sungguhan di `pastikanBukanPengaju`.

  DRAFT / MENUNGGU / DITOLAK = belum ada jurnal sama sekali; yang tersimpan baru "niat transaksi". DISETUJUI = jurnalnya ada dan saldo buku besar sudah berubah.

  Modul ini berisi bagian yang dipakai bersama (penjaga transisi, pemeriksaan pengaju, log aktivitas, dan berkas per jenis dokumen berisi cara mencatat jurnalnya). Aksi servernya ada di src/lib/aksi/persetujuan.ts, satu berkas untuk semua jenis dokumen, seperti pola hapusDokumen.ts.
- `DokumenPersetujuan`: Kolom persetujuan minimum yang dibutuhkan semua jenis dokumen.
- `DokumenPersetujuan > tanggal`: Tanggal dokumen: jurnalnya memakai tanggal ini, jadi ini juga yang diuji terhadap tahun buku tertutup.
- `DokumenPersetujuan > dibuatOlehId`: Pembuat draf (temuan tinjau T2 no. 10); undefined/null untuk dokumen lama.
- `DokumenPersetujuan > perusahaanId`: Pemilik dokumen, diperiksa pastikanTerakses sebelum transisi (temuan tinjau T1 no. 1).
- `DataTransisi`: Kolom yang ditulis saat status berpindah; bentuknya sama untuk semua model dokumen.
- `ASAL_SAH`: Status yang sah sebagai asal untuk tiap tujuan transisi.
- `ASAL_SAH > MENUNGGU`: DITOLAK boleh diajukan ulang setelah pembuatnya memperbaiki dokumen
- `ASAL_SAH > DITOLAK`: Menolak dokumen yang masih DRAFT dipakai untuk membatalkan draf lama (mis. sisa tahun yang sudah ditutup)
- `pastikanTransisi`: pengajuan ke Pemilik tidak berjurnal dan tidak bisa dihapus
- `pastikanTransisi`: klik ganda atau dua tab: aksi kedua menemukan status tujuannya sudah tercapai (tinjauan perbaikan P21 butir 5)
- `pastikanBukanPengaju`: Pemisahan tugas: yang mengajukan dokumen tidak boleh menyetujuinya sendiri. Ini pengendalian internal utama alur maker-checker, jadi diperiksa di server, bukan disembunyikan di UI.
- `pastikanBukanPengaju`: pembuat draf juga tidak boleh menyetujui walau yang mengajukan orang lain (temuan tinjau T2 no. 10)
- `idPenggunaTersimpan`: Pengguna semu skrip regresi tidak ada di tabel Pengguna, jadi tidak boleh ditulis sebagai kunci asing.
- `dataDraf`: Dokumen yang dibuat TANPA melewati alur persetujuan (pengaturan `wajibPersetujuan` mati, atau jenis dokumen yang belum disambungkan ke alur ini) langsung berstatus DISETUJUI karena jurnalnya memang langsung dicatat. Pembuatnya sekaligus tercatat sebagai penyetuju supaya jejaknya tidak kosong.
- `dataDraf`: Isian dokumen baru yang masuk alur persetujuan: status DRAFT dan pembuatnya (temuan tinjau T2 no. 10).
- `persetujuanWajib`: Apakah alur persetujuan sedang dinyalakan (Pengaturan › Perusahaan & Pajak). Bawaan: menyala.

  Pintu uji: skrip regresi lama (skrip/uji-\*.ts) memeriksa "buat dokumen → jurnalnya langsung ada", jadi di dalam skrip uji alur persetujuan MATI kecuali skripnya memintanya dengan UJI_PERSETUJUAN=1 (dipakai skrip/uji-persetujuan.ts). Pintu ini hanya terbuka di luar produksi DAN bila UJI_TANPA_SESI=1, sama seperti pintu uji di src/lib/otentikasi.ts.
- `catatLogPersetujuan`: Modul log; null = catatan akuntansi umum (perilaku lama). Dokumen SDM wajib "sdm" supaya nilai gaji tidak terlihat Admin.
- Pada `type Berkas = {`: ---------- Berkas per jenis dokumen ----------
- Pada `type Berkas = {`: Satu berkas = cara sistem menangani persetujuan sebuah jenis dokumen: membaca statusnya, menulis status barunya, dan mencatat jurnalnya saat disetujui. Penutup (closure) dipakai supaya tiap model tetap bertipe ketat di sisi Prisma.
- `Berkas > kode`: Dasar hak akses: `${kode}.setujui`
- `Berkas > kunci`: Mengunci baris dokumen di transaksi transisi dan hapus, SEBELUM statusnya dibaca. Dua transisi serentak atas dokumen yang sama (dua setujui, atau setujui dan tolak), juga setujui dan hapus, jadi berurutan: yang kedua menunggu yang pertama selesai, lalu membaca status terbarunya dan ditolak pastikanTransisi. Tanpa kunci keduanya bisa melihat MENUNGGU dan mencatat dua jurnal (tinjauan P21 butir 1). Buat dengan kunciBaris("\<Tabel>"). Mode "transisi" (ajukan, setujui, tolak, dan jalur yang mengubah baris anak atau stok dokumen) memakai FOR NO KEY UPDATE: saling menunggu dengan sesamanya, tetapi tidak menghalangi sisipan baris anak yang hanya mengambil FOR KEY SHARE lewat kunci asing (tinjauan perbaikan P21 butir 6). Mode "hapus" memakai FOR UPDATE sejak awal, karena DELETE di transaksi yang sama menaikkan kunci ke FOR UPDATE. Bila hapus hanya memegang NO KEY UPDATE, sisipan anak (penerimaan, retur, pembayaran, pelepasan) yang sudah memegang KEY SHARE lalu menunggu memperbarui induknya membentuk siklus dengan DELETE itu (tinjauan perbaikan P22 butir 1). Wajib ada di setiap berkas.
- `Berkas > posting`: Mencatat jurnal (dan efek lain yang memang menunggu persetujuan) saat dokumen disetujui. `penyetuju` = pengguna sesi.
- `Berkas > periksaTahunBuku`: false = setujuiDokumen tidak memeriksa tahun buku tanggal dokumen. Hanya untuk berkas yang tidak mencatat jurnal bertanggal dokumen (pengajuan perubahan: tanggalnya waktu pengajuan, dan membuka tahun yang ditutup justru tujuannya). Bawaan: diperiksa.
- `Berkas > opsiTransaksi`: Opsi transaksi setujui bila posting berat (tutup buku); bawaan batas waktu persetujuan biasa.
- `Berkas > pesanSetujui`: Keterangan log saat disetujui; bawaan "Disetujui, jurnal dicatat".
- `Berkas > ringkas`: Keterangan tambahan untuk log aktivitas.
- `Berkas > modulLog`: Modul log aktivitas (lihat catatLogPersetujuan); tidak diisi = catatan tanpa modul.
- `Berkas > pastikanBolehSetujui`: Penjaga tambahan di luar hak `${kode}.setujui` biasa, dijalankan sebelum posting. Dipakai Peminjaman Barang: kalau pengaju berperan GUDANG, yang boleh menyetujui HANYA Pemilik/Superadmin (Gudang lain tidak boleh, meski secara hak dokumen dia punya "peminjaman.setujui" untuk menyetujui pengajuan Kru/Guest). Lempar Error untuk menolak.
- `Berkas > pastikanBolehAjukan`: Penjaga tambahan di luar hak `${kode}.buat` biasa, dijalankan sebelum dokumen diajukan. Dipakai Peminjaman Barang: Kru dan Guest hanya mengajukan peminjaman yang dicatatnya sendiri. Lempar Error untuk menolak.
- `Berkas > setelahTolak`: Efek tambahan saat dokumen ditolak, di transaksi yang sama dengan perubahan statusnya. Dipakai pengajuan item Katalog Biaya baru: itemnya ditandai DITOLAK supaya tidak menggantung sebagai "menunggu verifikasi".
- `ModeKunci`: Lihat Berkas.kunci.
- `kunciBaris`: Kunci baris dokumen untuk Berkas.kunci. Nama tabel selalu konstanta di BERKAS, bukan isian pengguna.
- `asliDari`: Mata uang & kurs dokumen untuk jejak di baris jurnal (buku besar tetap IDR).
- `faktur > posting > pengaturan`: pajak dari pengaturan perusahaan faktur (utama = baris default, seperti sebelumnya)
- `BERKAS > faktur > posting`: Nomor cetak faktur dialokasikan saat jurnalnya dicatat (D2 §3.7, §8.2), jadi draf yang ditolak atau dihapus tidak membuat lubang. Tanpa format faktur aktif hasilnya null dan faktur tidak disentuh. Nomor manual dipakai. Nomor hanya ditulis bila faktur belum bernomor (sabuk pengaman di samping kunci baris di setujuiDokumen), supaya nomor yang sudah ada tidak pernah tertimpa.
- `faktur > posting > konsumsiTransit`: Konsumsi "Barang Terkirim Belum Ditagih" sudah dihitung & disimpan saat draf dibuat
- `faktur > posting > jurnal`: frekuensi mode event ikut nilai pendapatan (nilaiBaris); baris lama berfrekuensi 1
- `BERKAS > dokumenKas > kode`: Hak diperiksa per jenis (kas-masuk / kas-keluar) di hakSetujui(); nilai ini hanya cadangan
- `dokumenKas > posting > baris`: Kas Keluar berincian proyek (tahap 3): satu baris akun lawan per rincian dengan proyeknya, satu baris kas tanpa proyek supaya tetap cocok dengan satu mutasi bank di rekonsiliasi
- `BERKAS > penyesuaian > posting`: Penyesuaian stok adalah satu-satunya jenis yang MUTASI FISIKNYA juga ditahan sampai disetujui: kalau stok sudah dipindah saat draf, jumlah barang di gudang dan saldo akun Persediaan akan berbeda selama dokumen menunggu. Karena jumlahSebelum adalah potret saat draf dibuat, saat disetujui dicek ulang; kalau stok sudah berubah, dokumen harus ditolak lalu dibuat ulang.
- `BERKAS > penyesuaian > posting`: sama dengan pastikanPerusahaanAktif (tinjauan P15 butir 10A): draf yang dibuat sebelum perusahaannya diarsipkan tidak boleh mengubah stok dan buku perusahaan arsip saat disetujui
- `BERKAS > penyesuaian > posting`: Baris stok dikunci FOR UPDATE lewat kunciStokUrut sebelum dibandingkan, supaya mutasi stok lain (SJ, terima barang, penyesuaian lain) tidak bisa masuk di antara pemeriksaan dan penulisan nilai absolut di bawah (tinjauan perbaikan P21 butir 2). Baris stok yang belum ada untuk barang yang berubah dibuat nol oleh kunciStokUrut pada urutan kunci yang sama dengan semua jalur stok berbaris banyak (tinjauan P22b T2).
- `BERKAS > penyesuaian > posting`: pemeriksaan dan penulisan tetap urut barangId seperti sebelumnya (pesan galat baris pertama yang berubah sama)
- `BERKAS > peminjaman > posting`: Peminjaman tidak mengurangi StokBarang (KEBIJAKAN-AKUNTANSI 8c): barangnya tetap milik perusahaan dan tetap dinilai di akun Persediaan, yang berubah hanya tempatnya. Saat disetujui hanya diperiksa bahwa barang yang tersedia di gudang (stok dikurangi yang sedang dipinjam dokumen lain) cukup. Baris stok dikunci lebih dulu, jadi dua persetujuan untuk barang yang sama berjalan bergiliran dan yang kedua melihat yang pertama. Kalau tidak cukup, seluruh transaksi (termasuk perubahan status) dibatalkan dan dokumen tetap MENUNGGU. Tidak ada jurnal.
- `BERKAS > peminjaman > posting`: sama dengan penyesuaian (tinjauan P17 butir 2): perusahaan arsip tidak boleh mengeluarkan barang
- `BERKAS > peminjaman > pastikanBolehAjukan`: Kru dan Guest hanya mengajukan peminjaman yang dicatatnya sendiri (src/lib/peminjaman.ts). Pesannya sama dengan dokumen yang tidak ada di ajukanDokumen.
- `BERKAS > peminjaman > pastikanBolehSetujui`: Kalau Gudang sendiri yang mengajukan (mau pinjam barang keluar), sesama Gudang tidak boleh menyetujui, harus Pemilik/Superadmin. Kru/Guest tetap bisa disetujui Gudang seperti biasa.
- `BERKAS > kerusakan > posting`: Sama seperti peminjaman: stok baru dikurangi di sini, di dalam transaksi yang sama dengan perubahan status. TIDAK ADA alur "kembali": begitu disetujui, barang dianggap rusak permanen. Kalau stok sudah tidak cukup (mis. sudah dipakai/dipinjamkan duluan), kurangiStok melempar galat dan seluruh transaksi (termasuk perubahan status) dibatalkan. Tidak ada jurnal.
- `BERKAS > aset > posting`: Akun pembayaran kosong = aset sudah tercatat di buku besar, perolehannya tidak dijurnal lagi
- `penggajian > posting > g`: gaji bulanan langsung dibayar dari kas di jurnal ini: rekening yang berubah wajib diverifikasi (T2 no. 4)
- `BERKAS > penggajian > ringkas`: bulan, bukan periode: periode perusahaan selain utama berisi kunci internal YYYY-MM@id (utama identik)
- `BERKAS > talanganMitra`: D5 §4.5: dokumen mitra proyek. Halaman dokumennya dibuat paket Keuangan Proyek; jalur di sini hanya untuk revalidatePath (tautan notifikasi hasil persetujuan tidak memakai jalur[0], lihat notifikasiPersetujuan.ts).
- `BERKAS > setoranPph21`: Setoran PPh 21 per masa (keputusan user sesudah tahap 2 no. 4); hak memakai hak Penggajian
- `BERKAS > alokasiBiaya`: Alokasi Biaya Proyek (tahap 3): hak memakai hak Jurnal Umum
- `BERKAS > pengajuanPerubahan`: Harga Minimum, tutup/buka tahun buku, serta harga dan item baru Katalog Biaya oleh selain Pemilik/Superadmin (src/lib/pengajuanPerubahan.ts). Lahir MENUNGGU dari formulir asalnya (src/lib/ajukanPerubahan.ts); yang ditolak tidak diajukan ulang dari sini.
- `hakAjukan`: Hak "buat" yang dibutuhkan untuk mengajukan dokumen (yang mengajukan = pembuatnya).
- `hakSetujui`: Hak "setujui" yang dibutuhkan untuk menyetujui/menolak dokumen.
- `kodeDokumen`: Kas Masuk dan Kas Keluar berbagi satu model, haknya tetap dipisah per jenis.

## src/lib/persetujuanAcuan.ts

- `hargaResmi`: Harga resmi rancangan acuan event dan potret persetujuannya. Berkas ini untuk server (memakai Prisma.Decimal).

  Harga resmi satuan = NET satuan / (1 - margin), dibulatkan KE ATAS menjadi dua angka penting; totalnya jumlah dari jumlah x harga resmi satuan. Pembulatan ini yang menyamarkan NET dan margin dari Admin, jadi harga sebelum dibulatkan tidak boleh dikirim ke peramban untuk peran tanpa grade-event.kelola.
- `hargaResmi`: Harga resmi satuan. Di bawah Rp100 dibulatkan ke atas ke rupiah bulat.
- `ButirPotret`: Satu butir di potret persetujuan. Memuat NET, jadi hanya hargaTampilPotret yang boleh dikirim ke peran tanpa NET.
- `ButirPotret > asalNet`: Asal NET untuk catatan baris anggaran, misalnya "median dari 4 data".
- `ButirPotret > bagian`: Hanya ada di potret rancangan berbentuk tabel.
- `hitungResmi`: Menghitung butir terpilih saja. Butir tanpa NET dikembalikan di tanpaHarga dan tidak dihitung nol diam-diam.
- `hargaTampil`: Yang boleh dilihat Admin: harga resmi butir terpilih dan totalnya. NET, dasar harga, grade, dan margin tidak ikut.

## src/lib/verifikasi.ts

- `AturanPeringatan`: Aturan verifikasi singkat sebelum formulir dikirim (dialog di \<FormulirAksi verifikasi=...>). Data biasa (bukan fungsi) supaya bisa dikirim dari halaman server ke komponen klien.
- `PERINGATAN_TANPA_EVENT`: Dokumen tanpa tanda event tidak ikut Laba Rugi per event maupun LPJ.
- `PERINGATAN_PENDAPATAN_TANPA_FAKTUR`: Kas masuk langsung ke akun pendapatan: sah, tetapi lewat jalur di luar faktur.
