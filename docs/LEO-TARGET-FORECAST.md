# Leo dan Target & Forecast

Implementasi lokal tanggal 23 Desember 2026, cabang `fitur/leo-target-forecast`, berdasarkan persetujuan Andrew atas rancangan Figma Leo dan Target & Forecast. Belum di-push atau dirilis.

## Perilaku

- Leo berada pada kerangka aplikasi, menyediakan 25 topik FAQ dari panduan Produksia. Pencarian dan tujuan mengikuti hak pengguna. Tidak memakai model AI, membaca transaksi, atau menjalankan penyimpanan dokumen.
- Panduan peminjaman memiliki empat langkah: formulir, identitas pengambil, barang dan jumlah, serta foto dan pengajuan. Sorotan berpindah, panel bisa diciutkan, dan riwayat dipertahankan pada navigasi dan muat ulang. Tab pada sesi masuk sama berbagi keadaan melalui BroadcastChannel. sessionStorage menjadi penyimpanan per tab; tanpa BroadcastChannel, riwayat tetap tersedia dalam tab itu. Keluar menghapus riwayat dan memberi tahu tab lain.
- Target & Forecast mempunyai menu sendiri di bagian Keuangan. Hak `target-keuangan.kelola` hanya untuk Pemilik dan Superadmin, termasuk penolakan bila peran lain diberi penyesuaian hak tersebut.
- Target disimpan per lingkup perusahaan atau gabungan, dasar laba proyek/laba bersih, tahun, jenis periode dan nomor periode. Nilai target gabungan tidak otomatis menjumlahkan target perusahaan. Revisi mencegah penimpaan formulir lama dan perubahan dicatat ke log.
- Realisasi laba bersih memakai fungsi laporan yang sudah ada. Realisasi laba proyek menjumlahkan pendapatan dikurangi semua beban bertanda proyek, memakai tanggal jurnal dan zona waktu Jakarta, tanpa jurnal penutup. Tidak menghitung kontrak dan penerimaan sebagai pendapatan tambahan.
- Halaman menyediakan tren dengan grafik dan tabel, rincian laba bersih per perusahaan, forecast enam bulan beserta rentang dan metode, potensi pipeline terpisah, ringkasan margin per grade, proyek di bawah target, proyeksi kas delapan minggu dan simulasi kenaikan biaya/pembatalan pendapatan.
- Pengingat di lonceng mengikuti mekanisme pemeriksaan malas saat notifikasi dimuat. Satu ringkasan per target per penerima per hari, melalui kunci unik database. Tidak ada pengiriman pesan keluar.

## Batas perhitungan

- Forecast historis memakai maksimal tiga bulan selesai terakhir. Bulan nol tetap dihitung. Faktor musiman hanya dipakai bila terdapat transaksi pada tahun lalu dan dibatasi 0,5 sampai 1,5. Rentang memakai dua kali simpangan absolut rata-rata; ini bukan interval keyakinan statistik.
- Biaya yang belum dibukukan dapat membuat estimasi laba terlalu tinggi. Keterangan ini tetap muncul ketika forecast ditampilkan.
- Pipeline proyek dihitung terpisah dari forecast historis untuk menghindari penghitungan ganda. Bobot penawaran 30% dan kontrak/pesanan 100% adalah asumsi yang ditampilkan, bukan peluang hasil pemodelan. Margin pipeline belum dikurangi beban operasional perusahaan.
- Ringkasan grade dan pipeline memakai posisi kumulatif saat ini, berbeda dari realisasi jurnal periode terpilih. Maksimal 500 proyek dimuat, maksimal 30 proyek berjalan ditampilkan; batas dinyatakan di halaman.
- Forecast kas memakai saldo kas aktual dan sisa faktur yang disetujui menurut jatuh tempo. Piutang lewat tempo tidak diasumsikan pasti dibayar. Gaji mendatang, pajak, rencana belanja dan tagihan tanpa jatuh tempo belum dimasukkan; keterangan ini muncul di UI. Tidak ada tanggal gaji asumsi yang dibuat diam-diam.
- Peringatan realisasi memakai target yang diprorata menurut hari berjalan setelah pertengahan periode, dengan ambang 80%. Tren memakai tiga bulan selesai terakhir untuk mendeteksi dua kali penurunan. Batas aman kas bawaan Rp150 juta, dapat diubah per target.

## Verifikasi

Database pengujian terpisah: container `produksia-leo-target-uji`, port loopback 55473, database `produksia_uji`, hanya data seed.

- Semua 64 migrasi diterapkan dari database kosong, termasuk migrasi baru `20261223010000_target_keuangan`.
- Build produksi dan pemeriksaan TypeScript lulus.
- Lint seluruh repo: nol galat, satu peringatan lama `_abaikan` di `skrip/uji-lingkup-perusahaan.ts:80`. Lint berkas baru/berubah lulus.
- `skrip/uji-leo-target.ts`: validasi periode dan desimal, forecast nol/rugi, batas peringatan, hak sepuluh peran, menu dan tujuan internal.
- `skrip/uji-target-integrasi.ts`: peralihan bulan Jakarta pada tanggal UTC, ketepatan desimal, kecocokan laporan laba rugi, penjumlahan perusahaan ke gabungan, isolasi perusahaan, penolakan aksi server empat peran, pemeriksaan lingkup database, dan notifikasi tanpa ganda.
- Regresi lama `skrip/uji-menu.ts` dan `skrip/uji-hak-akses.ts` lulus. Harapan menu ditambah untuk fitur baru, menu peran lama tetap diperiksa.
- Browser pada build produksi lokal: Superadmin berhasil menyimpan target proyek dan laba bersih; formulir revisi lama ditolak. Laci dan halaman diuji pada 390 piksel tanpa pelebaran halaman. Rincian perusahaan dan dua grafik tampil.
- Leo: riwayat dan langkah bertahan saat navigasi, muat ulang dan membuka tab kedua. Sorotan langkah 2, 3 dan 4 berpindah ke identitas, barang dan foto. Panel mini aktif saat mengarahkan di HP. Keluar menghapus riwayat pada tab asal dan mengosongkan obrolan tab lain.
- Gudang yang membuka URL Target & Forecast langsung dialihkan ke halaman tanpa akses.
- Pada pemeriksaan HP terakhir, bagian foto bersorot berakhir pada y=444, sementara panel mini mulai pada y=553; isian tidak tertutup. Navigasi langkah pada rute yang sama mempertahankan gulir.

Suite penuh seluruh modul belum dijalankan untuk perubahan ini. Tidak ada uji transaksi atau perubahan pada produksi.

## Status Gufinn

Belum ada sambungan laporan keuangan Gufinn. `PETA_INTEGRASI_GUFINN_PRODUKSIA.md` pada proyek riset finance tracker masih menyebut endpoint keuangan sebagai usulan. Produksia saat ini mempunyai endpoint integrasi dproabsent, belum endpoint ringkasan/tagihan Gufinn. Implementasi ini tidak menggabungkan catatan pribadi Gufinn ke pembukuan perusahaan.

## Rilis

Ada satu migrasi tambahan untuk tabel target. Migrasi tidak mengubah jurnal, saldo atau tabel dokumen lama. Sebelum rilis: cadangkan database, jalankan migrasi, lalu rilis kode di jendela perawatan sesuai prosedur proyek. Persetujuan implementasi fitur dicatat; tidak ada push, perubahan VPS, atau antrean deploy baru dari pekerjaan ini.

Server uji dan dua tab browser pengujian sudah ditutup. Container PostgreSQL uji dihentikan setelah build akhir; data seed tetap tersedia bila diperlukan untuk pemeriksaan ulang.
