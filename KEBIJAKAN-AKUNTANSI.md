# Kebijakan Akuntansi Produksia

Berlaku sejak 14 September 2026 untuk D'Production Event Organizer. Dokumen ini menetapkan cara sistem mencatat dan melaporkan, hasil riset praktik terbaik (peraturan pajak Indonesia, PSAK 72, beberapa software akuntansi komersial, Jurnal.id, Xero, QuickBooks, praktik EO/WO) yang sudah dibakukan ke dalam aplikasi. Kalau ada penyesuaian, ubah di sini dulu, lalu di kode, lalu catat di bagian Riwayat.

## 1. Dua sudut pandang: buku akrual, laporan kas

Buku besar tetap dicatat secara akrual. Alasannya: Pasal 28 ayat (5) UU KUP membolehkan stelsel kas, tetapi Penjelasannya (dan PMK 54/PMK.03/2021) mewajibkan penjualan tetap mencakup penjualan kredit, HPP memperhitungkan persediaan, dan aset dibebankan lewat penyusutan. Artinya stelsel kas untuk pajak pada dasarnya tetap akrual ("stelsel campuran"). Wajib pajak badan (PT/CV) wajib pembukuan; orang pribadi yang memakai PPh Final 0,5% cukup pencatatan omzet.

Laporan manajemen memakai sudut pandang kas, karena itu yang dipakai pemilik sehari-hari:

| Halaman | Bawaan | Pilihan lain |
|---|---|---|
| Laporan → Laba Rugi | Basis kas: uang masuk dari pelanggan, penerimaan lain, uang keluar operasi, surplus kas operasi | Akrual (fiskal) |
| Laporan → Ringkasan Pendapatan | Basis kas: uang diterima per pelanggan (DP, pelunasan) dan per jenis layanan | Basis faktur (akrual) |
| Beranda → tren 12 bulan | Kas masuk dan kas keluar | |
| Buku Besar → Arus Kas | Metode langsung (selalu kas) | |
| Neraca, Neraca Saldo, Pajak & SPT, Tutup Buku | Akrual (tidak ada pilihan) | |

Definisi basis kas di sistem: hanya jurnal yang menyentuh akun kas/bank yang dibaca. Kas dari pelanggan (Piutang Usaha, Uang Muka Pelanggan, akun pendapatan, PPh 23 dibayar dimuka) dialokasikan ke akun pendapatan menurut baris faktur (Penerimaan) atau baris pesanan (Uang Muka); bagian PPN dipisah sebagai titipan. Kas operasi lainnya dikelompokkan per akun lawan. Pembelian aset tetap, prive, setoran modal, dan pinjaman tidak ikut (sama seperti Laba Rugi). Surplus kas operasi selalu sama dengan arus kas operasi di Laporan Arus Kas.

## 2. Alur penjualan standar (order-to-cash) untuk EO

Semua software akuntansi yang diteliti (beberapa software akuntansi komersial, Jurnal.id, Xero, QuickBooks) membolehkan faktur langsung; penawaran, pesanan, dan pengiriman opsional. Praktik EO/WO Indonesia: DP 20 sampai 50 persen saat kontrak, termin, pelunasan H-7/H-14 atau setelah acara; DP dicatat sebagai kewajiban dan pendapatan diakui setelah acara terlaksana (PSAK 72).

Alur yang dibakukan di Produksia:

| Tahap | Dokumen | Jurnal | Kapan |
|---|---|---|---|
| Proposal | Penawaran (PNW) | tidak ada | saat proposal dikirim |
| Kontrak | Pesanan Penjualan (PSJ), wajib pilih event | tidak ada | saat klien setuju |
| DP / termin | Uang Muka (UM) | Dr Kas / Cr Uang Muka Pelanggan | tiap kali uang klien masuk sebelum faktur |
| Barang fisik keluar | Surat Jalan (SJ), hanya bila ada barang | Dr Barang Terkirim / Cr Persediaan | saat barang dikirim |
| Acara selesai | Faktur Penjualan (FJ) | Dr Piutang, Dr Uang Muka, Dr Diskon / Cr Pendapatan, Cr PPN | setelah acara (pengakuan pendapatan) |
| Pelunasan | Penerimaan (TRM) | Dr Kas / Cr Piutang | saat uang masuk |
| Koreksi | Retur (RJ) | kebalikan faktur, diskon dibalik prorata | bila ada |

Jalan pintas untuk jasa yang sudah selesai: di formulir Pesanan tekan "Simpan & Buat Faktur" (pesanan tetap tercatat sebagai kontrak, langsung ke komposer faktur). Komposer faktur menampilkan peringatan bila tanggal selesai event masih di depan: uang klien sebaiknya dicatat sebagai Uang Muka dulu.

Beberapa termin sebelum acara = beberapa dokumen Uang Muka pada pesanan yang sama; faktur akhir otomatis memakai semua DP (FIFO). Faktur lebih dari satu per pesanan boleh (per barang/jasa yang belum ditagih).

## 3. Pendapatan flagship: tiket, sponsor, tenant

Praktik terbaik (IFRS 15/PSAK 72, panduan akuntansi event): tiket yang dijual sebelum acara dan sponsorship adalah pendapatan ditangguhkan (kewajiban) sampai acara berlangsung; penjualan tiket ritel yang banyak direkap per hari/per kanal menjadi satu dokumen atas nama pelanggan umum (cara QuickBooks "daily sales").

Yang dibakukan:

- Akun: 4-1300 Pendapatan Tiket (Flagship), 4-1400 Pendapatan Sponsor (Flagship), 4-1500 Pendapatan Tenant & Booth (Flagship); 4-1200 untuk pendapatan flagship lainnya.
- Data induk standar (diterapkan bersama bagan akun): jasa Tiket Presale/Reguler/VIP, Paket Sponsor Platinum/Gold/Silver, Sewa Booth / Tenant (harga diisi pemilik), pelanggan "Pelanggan Umum (tiket & ritel)".
- Setiap program flagship = satu Proyek/Event di data induk, supaya Laba Rugi per event dan LPJ-nya lengkap.
- Tiket: satu Pesanan per program atas Pelanggan Umum (baris tiket per jenis); uang tiket yang masuk sebelum acara dicatat sebagai Uang Muka pada pesanan itu (rekap harian per kanal: loket, online); pada tanggal acara buat Faktur dari pesanan tersebut, DP otomatis dipotong, pendapatan tiket diakui.
- Sponsor: pelanggan = sponsor; Penawaran → Pesanan (paket sponsor) → DP/termin sebagai Uang Muka → Faktur saat acara → Penerimaan sisa.
- Tenant/booth: sama seperti sponsor dengan jasa Sewa Booth / Tenant.

## 4. Diskon penjualan

- Diskon faktur dicatat ke akun kontra 4-8100 Diskon Penjualan (Dr Diskon / Cr Piutang), sehingga pendapatan bruto tetap terlihat.
- DPP PPN = subtotal dikurangi diskon yang tercantum di faktur (UU PPN Pasal 1 angka 18).
- Omzet PPh Final tetap bruto sebelum diskon (PP 55/2022 Pasal 60 ayat (1), PMK 164/2023 Pasal 6 ayat (2)).
- Retur atas faktur berdiskon membalik diskon secara prorata nilai baris yang diretur (cara alokasi diskon yang umum dipakai software akuntansi komersial).
- Nego harga per baris tetap ada untuk harga khusus per barang/jasa; diskon faktur untuk potongan atas keseluruhan tagihan.

## 5. Pajak

- Omzet bruto usaha (dasar PPh Final 0,5%) dibaca dari buku besar: semua akun pendapatan usaha, tidak termasuk kelompok Diskon Penjualan (4-8xxx) dan kelompok Pendapatan Lain-lain (4-9xxx: bunga bank sudah kena pajak final sendiri, laba pelepasan aset bukan penghasilan usaha). Kedua kelompok diatur di Pengaturan → Pemetaan Akun.
- Pendapatan yang dicatat lewat Kas Masuk atau jurnal umum (tanpa faktur) tetap ikut omzet; halaman Pajak & SPT menampilkannya di kolom "Di luar faktur" agar diperiksa. Bila perusahaan PKP, setiap penyerahan wajib faktur pajak, jadi kolom ini seharusnya nol.
- PPN keluaran/masukan dan PPh 23 tetap dari dokumen.
- Setiap perusahaan dalam grup diperlakukan sebagai wajib pajak sendiri. Status PKP, tarif PPN, tarif PPh Final, dan akun pajak dibaca dari pengaturan perusahaan masing-masing. PPh Final bulanan dicatat sekali per perusahaan per periode dari omzet buku besar perusahaan itu saja, dan halaman Pajak & SPT di lingkup satu perusahaan hanya membaca dokumen dan jurnal perusahaan tersebut. Di lingkup gabungan PPh Final tidak bisa dicatat; pilih perusahaannya dulu.
- Batas omzet UMKM Rp 4,8 miliar per tahun belum dihitung otomatis.

## 6. Kas masuk langsung ke akun pendapatan

Boleh dipakai untuk pemasukan yang memang tanpa pelanggan dan tanpa tagihan (bunga bank, pemasukan kecil non-klien). Untuk penjualan ke pelanggan pakai Pesanan → Faktur → Penerimaan (atau Uang Muka untuk DP) supaya ada piutang, nama pelanggan, dan faktur. Formulir Kas Masuk menampilkan peringatan di dialog verifikasi bila akun lawan berjenis pendapatan.

## 7. Tanda event pada dokumen

Penawaran, Pesanan Penjualan, Pesanan Pembelian, Kas Masuk/Keluar, dan Jurnal Umum wajib diberi tanda event bila memang milik sebuah event; dokumen turunannya mewarisi tanda itu. Dokumen tanpa event tidak muncul di Laba Rugi per event maupun LPJ. Dialog verifikasi sebelum simpan menampilkan peringatan bila event kosong. Jurnal Umum dan Kas Keluar juga bisa membagi satu transaksi ke beberapa event (bagian 8l).

## 8. Verifikasi singkat sebelum simpan

Formulir Penawaran, Pesanan Penjualan, Pesanan Pembelian, Kas Masuk, Kas Keluar, dan Jurnal Umum menampilkan dialog ringkasan isian (pelanggan, event, baris dan total, keterangan) dengan peringatan, lalu tombol "Ya, simpan" atau "Tetap simpan". Komposer Faktur sudah punya pratinjau jurnal dan daftar pengaman sendiri.

## 8b. Persetujuan dokumen, mata uang, dan cadangan

Tiga hal berikut diatur di dokumen terpisah, [DOKUMENTASI-PERSETUJUAN-KURS-BACKUP.md](DOKUMENTASI-PERSETUJUAN-KURS-BACKUP.md):

- Alur persetujuan dokumen (maker-checker). Faktur Penjualan, Faktur Pembelian, Kas Masuk/Keluar, Penyesuaian Stok, Aset Tetap, Penggajian, Talangan Mitra, dan Pembayaran ke Mitra dibuat sebagai draf lebih dulu; jurnalnya baru masuk buku besar setelah disetujui pengguna lain, dan pembuat dokumen tidak boleh menyetujui dokumennya sendiri. Saklarnya di Pengaturan → Perusahaan & Pajak, bawaannya menyala.
- Mata uang. Semua transaksi memakai rupiah dengan kurs 1. Dokumen, pembayaran, pelanggan, dan pemasok bermata uang lain ditolak di server, dan penilaian kembali kurs sudah tidak ada. Jurnal lama yang menyimpan nilai asli tetap terbaca.
- Cadangan basis data lokal beserta uji pulihnya (`skrip/cadangkan-basis-data.sh`, `skrip/pulihkan-basis-data.sh`, `skrip/verifikasi-cadangan.sh`).

## 8c. Peminjaman barang (loading out / loading in)

Barang inventaris yang dibawa kru ke lokasi event dicatat sebagai dokumen Peminjaman Barang (PJ) di Persediaan. Ini pencatatan custody (siapa membawa apa, ke event mana, kapan harus kembali), bukan transaksi akuntansi:

- Tidak ada jurnal dan stok di gudang tidak berkurang. Barang di lapangan tetap milik perusahaan dan tetap dinilai di akun Persediaan; yang berubah hanya tempatnya. Stok per Gudang menampilkan kolom "Di lokasi" dan angka tersedia (stok dikurangi yang sedang di luar) supaya pengambilan berikutnya tidak melebihi barang yang benar-benar ada di gudang.
- Pengembalian boleh bertahap. Dokumen ditutup otomatis saat semua barang kembali, atau ditutup manual dengan selisih (wajib catatan) bila ada yang hilang atau rusak total.
- Barang hilang atau rusak total diselesaikan lewat Penyesuaian Stok seperti opname biasa: dokumen PS berjurnal (Cr Persediaan / Dr Selisih Persediaan) dan melewati persetujuan maker-checker. Setelah PS disetujui, Admin menautkannya ke dokumen peminjaman yang berselisih (hak penyesuaian.setujui); status peminjaman menjadi Disesuaikan dan barangnya berhenti dihitung "di luar".
- Selama selisih belum ditautkan, nilai persediaan di buku sengaja belum turun dan barang itu tetap dihitung di luar. Dokumen peminjaman bukan bukti kerugian; Penyesuaian Stok yang disetujui yang menjadi buktinya. Daftar Riwayat menandai dokumen berstatus Selisih agar tidak terlupa.
- Peminjaman tidak lewat persetujuan: dokumen langsung sah begitu dicatat, dengan foto bukti saat keluar dan saat kembali. Peran Gudang bisa mencatat dan mengembalikan; menghapus dokumen hanya Admin ke atas, dan dokumen yang sudah ditautkan ke PS tidak bisa dihapus.
- Penyelarasan 25 Nov 2026. Sampai versi ini kode mengurangi StokBarang saat peminjaman disetujui lalu menambahkannya balik di pemeriksaan sinkron. Itu bertentangan dengan kebijakan di atas dan salah secara akuntansi: harga pokok rata-rata bergerak dihitung dari jumlah di StokBarang, jadi pembelian selagi barang dipinjam memakai jumlah milik yang terlalu kecil dan harga pokok bergeser, sesudah itu nilai stok tidak lagi sama dengan saldo Persediaan. Yang dipakai sekarang adalah kebijakan ini: StokBarang tetap jumlah milik perusahaan per gudang, barang di luar dihitung dari dokumen peminjaman (disetujui, belum kembali, belum ditautkan ke Penyesuaian Stok) dan hanya mengurangi angka tersedia. Semua pengeluaran stok (surat jalan, pindah barang, laporan kerusakan, peminjaman berikutnya) memeriksa angka tersedia itu. Migrasi `20261125100000_peminjaman_tidak_mengurangi_stok` mengembalikan jumlah yang dulu dikurangkan, sama persis dengan yang dulu ditambahkan balik sinkron, jadi nilai stok terhadap buku besar tidak berubah.
- Opname dengan Penyesuaian Stok menghitung jumlah milik: fisik di gudang ditambah yang masih tercatat di luar. Laporan Kerusakan Barang masih memakai cara lama (mengurangi StokBarang dan ditambahkan balik di sinkron) dan belum diselaraskan di versi ini.

## 8d. Perusahaan sebagai dimensi pembukuan

Produksia mencatat enam perusahaan grup D'Pro dalam satu basis data: DPRO (perusahaan utama, pemilik semua data lama), Tapussa, SMARA, Bonanova, Sahara, dan Nawasena. Perusahaan adalah dimensi pembukuan, sama seperti proyek. Satu jurnal selalu milik tepat satu perusahaan.

Jurnal otomatis memakai perusahaan dokumen asalnya: surat jalan, faktur, penerimaan, uang muka, dan retur mengikuti pesanan atau fakturnya; terima barang, faktur pembelian, pembayaran, dan retur pembelian mengikuti pesanan pembeliannya; penyesuaian stok mengikuti dokumen penyesuaian (koreksi stok dari halaman Barang mengikuti pemilik barang); kas masuk dan kas keluar mengikuti dokumen kasnya; penggajian mengikuti perusahaan penggajian; aset, jurnal perolehannya, dan jurnal pelepasannya mengikuti perusahaan aset. Bentuk debit dan kredit setiap jurnal sama dengan sebelum ada multi perusahaan; yang berubah hanya pemiliknya. Karena setiap jurnal seimbang dan milik satu perusahaan, Neraca Saldo, Neraca, dan Arus Kas tiap perusahaan seimbang dengan sendirinya, dan laporan gabungan adalah penjumlahan semua perusahaan.

Dokumen yang memulai rangkaian (penawaran, pesanan penjualan, pesanan pembelian, jurnal umum, kas masuk, kas keluar, dan prive) milik perusahaan yang dipilih di formulir. Bila tidak dipilih, dokumen itu milik perusahaan lingkup aktif; di lingkup gabungan perusahaan wajib dipilih. Dokumen lanjutan selalu mewarisi perusahaan induknya, dan pajak serta termin dokumen lanjutan dibaca dari pengaturan perusahaan induk. Dokumen persediaan (penyesuaian stok, pindah barang, peminjaman, dan laporan kerusakan) milik perusahaan pemilik barangnya, jadi satu dokumen hanya boleh berisi barang milik satu perusahaan.

Akun, gudang, dan jasa boleh dipakai bersama (tanpa pemilik) atau dimiliki satu perusahaan. Barang stok selalu milik satu perusahaan; karyawan dan proyek selalu punya perusahaan. Dokumen dan jurnal ditolak bila memakai akun kas, akun lawan, akun pajak, akun beban gaji, akun laba rugi pelepasan aset, gudang, barang stok, atau proyek milik perusahaan lain. Pajak saat dokumen disetujui (PPN keluaran dan masukan) dibaca dari pengaturan perusahaan dokumen itu. Peminjaman dan laporan kerusakan boleh mencatat proyek perusahaan lain karena keduanya tidak dibukukan; kerugian barang yang dipinjam perusahaan lain diselesaikan dengan penyesuaian di buku pemilik barang lalu transaksi antar perusahaan. Pindah barang tidak memindah kepemilikan, jadi gudang asal dan tujuan wajib bersama atau milik pemilik barang. Barang milik perusahaan yang sudah diarsipkan tidak bisa disesuaikan, dipindah, dipinjamkan, dilaporkan rusak, atau dikoreksi stoknya; aktifkan dulu perusahaannya bila stok itu perlu dicatat.

Pemilik data induk hanya bisa diganti bila tidak mengubah pembukuan yang sudah ada. Akun yang sudah dipakai jurnal perusahaan lain, dipakai pemetaan akun yang berlaku untuk semua perusahaan, dipakai pengaturan pajak perusahaan lain, menjadi akun khusus barang atau karyawan perusahaan lain, atau dipakai dokumen kas perusahaan lain yang belum disetujui tidak bisa diberi pemilik (menjadikannya akun bersama selalu boleh). Barang yang sudah punya stok atau transaksi tidak bisa ganti pemilik, gudang yang masih menyimpan stok atau dipakai dokumen perusahaan lain tidak bisa diberi pemilik, proyek yang sudah punya jurnal atau dokumen perusahaan lain tidak bisa pindah perusahaan, dan karyawan yang sudah masuk penggajian perusahaan lain tidak bisa dipindah. Untuk perusahaan lain, daftarkan data baru.

Penyusutan bulanan dijalankan per lingkup: lingkup satu perusahaan hanya memproses aset perusahaan itu, lingkup gabungan memproses semua perusahaan. Hasilnya satu jurnal JU-PNY per perusahaan yang punya nilai, sehingga beban penyusutan tercatat di perusahaan pemilik asetnya.

## 8e. Tutup buku tahunan untuk banyak perusahaan

Tutup buku berlaku serentak untuk semua perusahaan. Satu tahun ditutup atau dibuka untuk seluruh grup sekaligus, karena tahun buku dan kuncinya bersifat global. Saat tahun ditutup, setiap perusahaan yang punya saldo pendapatan atau beban di tahun itu mendapat jurnal penutup sendiri (JU-TUTUP) bertanggal 31 Desember. Jurnal itu menolkan akun pendapatan dan beban perusahaan tersebut dan memindahkan laba atau ruginya ke Laba Ditahan. Perusahaan tanpa pendapatan dan beban di tahun itu tidak mendapat jurnal penutup. Perusahaan yang pendapatannya sama persis dengan bebannya tetap mendapat jurnal penutup, tetapi tanpa baris Laba Ditahan. Neraca tiap perusahaan sesudah tutup buku tetap seimbang dan laba berjalannya nol.

Akun Laba Ditahan diambil dari Pemetaan Akun yang sama untuk semua perusahaan, jadi akun itu sebaiknya akun bersama. Bila akun Laba Ditahan, atau akun pendapatan atau beban yang bersaldo, dimiliki perusahaan lain, tutup buku ditolak seluruhnya dengan pesan yang menyebut perusahaannya; tidak ada tahun yang ditutup sebagian. Catatan tutup buku menyimpan laba bersih gabungan dan rincian laba serta jurnal penutup per perusahaan. Membuka kembali tahun menghapus semua jurnal penutup tahun itu sekaligus, termasuk jurnal penutup tunggal dari sebelum ada multi perusahaan.

## 8f. Transaksi antar perusahaan dan laporan gabungan

Transaksi antar perusahaan dalam grup dicatat lewat satu dokumen Transaksi Antar Perusahaan (nomor AP) di Buku Besar. Dokumen ini langsung membuat dua jurnal JU-AP bersumber `ANTAR_PERUSAHAAN`, satu di buku pemberi dan satu di buku penerima, keduanya bertanggal pukul 12.00 hari transaksi.

- Jenis Tagih: pemberi membayarkan atau menanggung biaya untuk penerima. Pemberi mendebit Piutang Antar Perusahaan (1-1750) dan mengkredit akun lawannya, misalnya kas pemberi. Penerima mendebit akun lawannya (beban, aset, atau hutang usaha) dan mengkredit Hutang Antar Perusahaan (2-1550).
- Jenis Lunas: penerima melunasi hutangnya. Pemberi mendebit kasnya dan mengkredit Piutang Antar Perusahaan; penerima mendebit Hutang Antar Perusahaan dan mengkredit kasnya.

Kedua jurnal bernilai sama dan masing-masing seimbang, jadi neraca setiap perusahaan tetap seimbang. Akun 1-1750 dan 2-1550 adalah akun bersama yang ditambahkan Bagan Akun Standar; selama keduanya belum ada (atau pemetaan tambahannya belum diatur), transaksi ditolak sampai bagan standar diterapkan. Pengguna hanya memilih akun lawan, yang harus akun rinci milik perusahaan pihaknya atau akun bersama, dan bukan akun antar perusahaan itu sendiri.

Dokumen ini tidak melewati maker-checker; pembatasnya hak Transaksi Antar Perusahaan (bawaan Pemilik, Superadmin, dan Admin). Koreksi dilakukan dengan menghapus dokumen, yang membuang kedua jurnal sekaligus dan tercatat di log, lalu mencatat ulang. Jurnal salah satu sisi tidak bisa dihapus lewat menu jurnal, dan tahun buku yang sudah ditutup tidak bisa menerima atau kehilangan jurnal AP. Jual beli barang stok antar perusahaan tidak memakai dokumen ini; pakai faktur penjualan di perusahaan penjual dan faktur pembelian di perusahaan pembeli. Event yang melibatkan dua perusahaan dicatat sebagai dua proyek terpisah ditambah transaksi antar perusahaan.

Laporan gabungan menjumlahkan semua perusahaan tanpa eliminasi. Piutang dan hutang antar perusahaan tampil sebagai aset dan kewajiban, dan catatan di bawah laporan gabungan menunjukkan selisih keduanya, yang bernilai nol bila semua transaksi antar perusahaan dicatat lewat dokumen ini. Laporan gabungan dipakai untuk melihat grup secara utuh, bukan sebagai laporan konsolidasi resmi.

## 8g. Management fee, frekuensi, dan nomor cetak faktur

Management fee di faktur penjualan adalah bagian dari harga jual jasa. Fee masuk dasar pengenaan pajak (DPP) faktur, sehingga total faktur = jumlah nilai baris dikurangi diskon ditambah fee ditambah PPN. Saat jurnal faktur dicatat (langsung atau saat disetujui), fee dikredit ke akun pendapatan fee: akun dari pemetaan tambahan "Pendapatan Fee Manajemen" (kunci `pendapatan-fee-manajemen`), atau akun Pendapatan Penjualan bila pemetaan itu belum diatur. Akun fee wajib akun rinci berjenis Pendapatan dan tidak boleh berada di kelompok Diskon Penjualan atau Pendapatan Lain-lain, sehingga fee selalu ikut omzet bruto PPh Final. Pada faktur parsial, fee nominal dibagi prorata dan faktur terakhir menutup sisanya. Retur atas faktur ber-fee membalik bagian fee secara prorata nilai baris yang diretur. Faktur tanpa fee dijurnal persis seperti sebelumnya.

Frekuensi (hari, malam, kali) pada baris penjualan mode event hanya mengalikan nilai uang: nilai baris = jumlah × frekuensi × harga, dibulatkan sekali ke dua desimal. Frekuensi tidak pernah mengalikan kuantitas stok, surat jalan, harga pokok, atau HPP: sewa satu unit sound selama tiga hari tetap mengeluarkan satu unit dari gudang.

Di laporan basis kas, kas dari pelanggan dialokasikan ke akun pendapatan menurut bobot dokumennya. Bila dokumen punya fee, bobot baris dikurangi diskon secara prorata dan fee menjadi bobot tersendiri di akun fee. Bila pemetaan fee menunjuk akun yang bukan akun rinci Pendapatan, bagian fee masuk akun Pendapatan Penjualan supaya kas uang muka tidak hilang dari laporan.

Nomor cetak faktur (nomor tampil per perusahaan, diatur di Pengaturan, Dokumen & nomor cetak) diberikan saat jurnal faktur dicatat, yaitu saat disetujui bila alur persetujuan menyala. Draf yang ditolak atau dihapus tidak memakan nomor, dan nomor manual yang sudah diisi tidak ditimpa. Perusahaan tanpa format nomor faktur aktif tidak memberi nomor cetak. Faktur yang sudah disetujui lalu dihapus meninggalkan nomornya tidak terpakai, jadi deret bisa berlubang, dan urutan nomor dalam satu periode reset mengikuti urutan persetujuan, bukan urutan tanggal faktur. Dua persetujuan serentak atas faktur yang sama hanya menghasilkan satu jurnal dan satu nomor. Nomor internal (FJ, PSJ, dan seterusnya) tetap dipakai sebagai kunci dan tidak berubah.

## 8h. Konsumsi surat jalan oleh faktur

Surat jalan memindahkan nilai barang dari Persediaan ke Barang Terkirim Belum Ditagih (1-1650) sebesar harga pokok rata-rata saat barang keluar. Saat faktur penjualan dibuat, setiap baris faktur barang mengambil baris surat jalan yang belum difaktur, lebih dulu milik baris pesanannya sendiri urut tanggal surat jalan, lalu (hanya untuk data lama) surat jalan berbarang sama dari baris pesanan yang sudah penuh ditagih. Nilai yang diambil diakui sebagai HPP faktur dan dicatat per baris surat jalan di catatan konsumsi. Bila faktur dihapus, yang dikembalikan tepat baris surat jalan dan jumlah di catatan itu, sehingga HPP yang dibalik selalu sama dengan HPP yang dulu diakui dan saldo Barang Terkirim tetap sama dengan nilai surat jalan yang belum difaktur.

Faktur yang dibuat sebelum catatan konsumsi ada dibalik dengan aturan lama (surat jalan terbaru dulu per barang), dibatasi nilai transit baris fakturnya. Untuk faktur seperti itu, koreksi lewat retur lebih aman daripada hapus bila pesanannya punya faktur lain. Surat jalan yang sudah dikonsumsi faktur tidak bisa dihapus sebelum fakturnya dihapus. Faktur atas satu pesanan diproses bergiliran, dan faktur yang diskon atau management fee prorata-nya berubah karena faktur lain selesai lebih dulu ditolak untuk disimpan ulang. Progres faktur baris pesanan dan baris surat jalan dijaga basis data agar selalu di antara nol dan jumlah barisnya. Halaman Integritas menampilkan kartu "Catatan konsumsi surat jalan" yang harus nol semua.

## 8i. Keuangan proyek: anggaran, talangan mitra, dan bagi hasil

Anggaran proyek adalah rencana biaya per kategori dan tidak menjurnal. Realisasinya dibaca dari jurnal bertanda proyek, sama dengan LPJ, lalu dikelompokkan lewat pemetaan akun beban ke kategori (Pengaturan, Kategori Anggaran Proyek). Pendapatan di halaman keuangan proyek selalu tanpa PPN dan hanya dari faktur yang sudah disetujui.

- Biaya proyek yang dibayar mitra dengan uangnya sendiri dicatat sebagai Talangan Mitra (TLM): Dr akun beban / Cr 2-1700 Hutang Mitra Proyek, pada tanggal biaya itu (jurnal JU-TLM).
- Pengembalian modal ke mitra dicatat sebagai Pembayaran ke Mitra jenis Modal (BYM): Dr 2-1700 Hutang Mitra Proyek / Cr Kas/Bank, tanpa menyentuh laba rugi (jurnal JU-BYM).
- Bagi laba ke mitra dicatat sebagai Pembayaran ke Mitra jenis Laba: Dr 5-1700 Bagi Hasil Mitra Proyek / Cr Kas/Bank, dan diakui sebagai beban saat dibayar. Hak yang belum dibayar pada akhir periode tidak dicatat sebagai kewajiban.
- Kedua jurnal bersumber `MITRA_PROYEK`, selalu milik perusahaan proyeknya, dan akun kas atau beban yang dipakai harus milik perusahaan itu atau akun bersama. Dokumen yang perusahaannya berbeda dari proyeknya ditolak saat dijurnal, dan proyek milik perusahaan yang diarsipkan tidak menerima dokumen mitra baru.
- Talangan Mitra dan Pembayaran ke Mitra ikut alur persetujuan seperti Kas Keluar. Bila alur persetujuan dimatikan, keduanya langsung disetujui dan dijurnal saat dibuat, dengan pembuat tercatat sebagai penyetuju.
- Pengambilan uang oleh pemilik perusahaan tetap dicatat lewat Prive.

Perhitungan bagi hasil memakai angka proyek tanpa PPN. Uang diterima adalah bagian DPP dari faktur yang sudah disetujui dan dibayar, ditambah uang muka yang belum dipakai faktur disetujui. Biaya aktual adalah beban pada jurnal bertanda proyek, di luar jurnal penutup dan di luar akun 5-1700, supaya pembayaran bagi hasil tidak mengubah haknya sendiri. Margin kas = uang diterima dikurangi biaya aktual.

1. Modal kembali lebih dulu. Modal mitra adalah talangannya yang sudah disetujui; modal perusahaan adalah biaya aktual dikurangi seluruh talangan mitra. Bila uang diterima belum menutup biaya aktual, setiap pemodal mendapat modalnya kembali dengan rasio yang sama (uang diterima dibagi biaya aktual) dan belum ada laba yang dibagi.
2. Laba dibagi dari margin kas yang positif. Bagian nominal tetap dibayar lebih dulu sesuai urutan mitra dan dibatasi sisa margin, jadi mitra di urutan bawah bisa menerima kurang. Mitra persen mendapat persennya dari sisa sesudah semua nominal tetap. Sisanya bagian perusahaan. Rugi tidak dibagi.
3. Hak mitra = modal kembali + bagian laba. Terutang = hak dikurangi pengembalian modal dan bagi laba yang sudah disetujui. Status pembayaran memakai toleransi Rp 0,50: Lebih bayar, Lunas, Sebagian dibayar, Perlu dibayar, atau Belum ada hak.

Pengembalian modal tidak boleh melebihi sisa modal mitra (talangan disetujui dikurangi pengembalian modal). Saat dibuat, pengembalian yang masih draf atau menunggu ikut dihitung; saat disetujui, diperiksa ulang terhadap dokumen yang sudah disetujui. Kelebihan bayar ke mitra dicatat sebagai bagi laba. Talangan yang sudah dikembalikan sebagai modal hanya bisa dihapus sesudah pengembalian modalnya dihapus. Bagi hasil dibayar penuh tanpa potongan PPh.

Halaman Integritas memeriksa saldo akun Hutang Mitra Proyek terhadap talangan disetujui dikurangi pengembalian modal disetujui. Akun 2-1700 sebaiknya khusus untuk modul ini, karena jurnal umum atau kas langsung ke akun itu akan tampil sebagai selisih.

## 8j. Penyusutan aset tetap

Penyusutan bulanan memakai garis lurus: (harga perolehan dikurangi nilai sisa) dibagi umur ekonomis dalam bulan, dan bulan terakhir mengambil sisanya supaya totalnya pas. Aturan prosesnya:

- Jurnal JU-PNY bertanggal hari terakhir periode yang diproses, bukan tanggal tombol ditekan. Karena itu kunci tahun buku diperiksa memakai tanggal periode: penyusutan Desember tahun yang sudah ditutup ditolak walaupun diproses di Januari.
- Periode pertama sebuah aset adalah bulan perolehannya. Periode sebelum bulan perolehan tidak menyusutkan aset itu.
- Periode harus berurutan per aset. Bila satu aset belum disusutkan untuk bulan sebelumnya, proses ditolak dengan nama aset dan bulan yang tertinggal. Aset yang sudah mencapai nilai sisa tidak menahan urutan.
- Periode sesudah bulan berjalan ditolak, karena bebannya belum terjadi.
- Pembatalan penyusutan tetap dari periode terbaru ke belakang.

## 8k. Pembatalan penggajian

Penggajian yang sudah disetujui sudah masuk buku besar, jadi tidak dihapus. Tombol Batalkan membuat jurnal pembalik GJB bertanggal sama dengan jurnal asal: setiap baris jurnal asal dicatat ulang dengan debit dan kredit ditukar, di perusahaan dan proyek yang sama. Jurnal asal tetap ada, dokumen tetap tersimpan bertanda dibatalkan, dan bulan itu boleh diproses ulang. Pembalik bertanggal sama dengan jurnal asal supaya beban bulan gaji tidak tercatat dobel saat bulan itu diproses ulang. Karena itu pembatalan ditolak bila tahun buku jurnal asal sudah ditutup, atau bila PPh 21 masa pajak itu sudah disetor lewat dokumen Setoran PPh 21. Penggajian yang masih draf, menunggu, atau ditolak belum berjurnal, jadi tetap dihapus seperti biasa.

## 8l. Dimensi proyek per baris jurnal

Proyek (event) adalah dimensi baris jurnal, bukan hanya kepala jurnal. Aturannya:

- Setiap baris jurnal boleh punya proyek sendiri. Bila pembuat jurnal tidak menyebut proyek baris, baris memakai proyek kepala. Penulis jurnal lama (dokumen penjualan, pembelian, kas, penggajian, mitra) tetap mengisi proyek kepala dan barisnya ikut otomatis, di kode (`catatJurnal`) maupun di basis data (trigger saat insert).
- Selama transisi, `Jurnal.proyekId` tetap diisi bila semua baris berproyek sama, dan kosong bila barisnya berbeda proyek atau sebagian tanpa proyek. Semua laporan proyek membaca proyek dari baris: LPJ, Laba Rugi per proyek (akrual dan basis kas, tahunan dan bulanan), keuangan proyek dan realisasi anggaran, bagi hasil, PDF laporan keuangan proyek, dan beranda.
- Proyek baris wajib milik perusahaan jurnalnya. Ini dijaga di kode dan di basis data; proyek yang sudah dipakai jurnal suatu perusahaan tidak bisa dipindah ke perusahaan lain.
- Jurnal Umum manual punya kolom proyek per baris ("Ikut kepala", "Tanpa proyek", atau proyek tertentu).
- Kas Keluar bisa dibagi ke beberapa proyek dengan nominal per proyek. Jurnalnya satu baris kas tanpa proyek (supaya satu mutasi bank tetap satu baris di rekonsiliasi) dan satu baris lawan per proyek. Kas keluar per proyek di LPJ dihitung dari baris lawan proyek itu. Kasbon tidak bisa dibagi.
- Jurnal pembalik (pembatalan Setoran PPh 21, penggajian, Alokasi Biaya Proyek) menyalin proyek setiap baris asal.
- Lampiran berkas jurnal tetap mengikuti proyek kepala.
- Menandai jurnal dengan proyek dokumen (`tandaiProyek`) hanya mengisi baris yang belum berproyek; baris yang sudah berproyek tetap. Kepala dihitung ulang dari semua baris. Proyek kepala yang diganti ke proyek lain ikut ke baris yang masih memakai proyek kepala lama, tetapi kepala yang dikosongkan tidak mengosongkan baris (trigger `jurnal_proyek_ke_baris`, migrasi 20261203100000).
- Alokasi Biaya Proyek (ALB) memindahkan biaya yang sudah tercatat tanpa proyek ke beberapa proyek lewat satu dokumen yang melalui persetujuan. Jurnal JU-ALB mendebit akun beban per proyek dan mengkredit akun yang sama tanpa proyek, jadi laba rugi perusahaan tidak berubah. Totalnya tidak boleh melebihi biaya akun itu yang belum berproyek dari awal tahun sampai tanggal dokumen; batas ini diperiksa lagi saat disetujui. Alokasi yang disetujui dibatalkan lewat jurnal pembalik bertanggal sama, jurnalnya tidak bisa dihapus dari Jurnal Umum. Kalau jurnal biaya asal dihapus sesudah dialokasikan, biaya tanpa proyek akun itu bisa menjadi negatif; batalkan alokasinya dulu.
- Jurnal Umum manual tetap boleh langsung memakai proyek per baris. Alokasi dipakai untuk memindah biaya yang sudah dibukukan, karena hasilnya mengubah laporan dan bagi hasil proyek sehingga perlu disetujui pengguna lain.

## 8m. Pembayaran, retur, dan uang muka

- Pembayaran dan retur hanya dicatat atas faktur yang sudah disetujui dan tidak dibatalkan. Faktur berstatus DRAFT, MENUNGGU, atau DITOLAK belum masuk piutang atau utang, jadi pembayarannya ditolak di server dengan menyebut nomor fakturnya. Aturannya sama dengan yang dipakai laporan piutang, laporan utang, dan `periksaSinkron`.
- Uang muka dan faktur tidak bisa dibuat atas pesanan yang dibatalkan. Pesanan penjualan tidak melewati persetujuan, jadi hanya status batalnya yang diperiksa.
- Pesanan yang tidak jadi dibatalkan lewat dokumen Pembatalan Pesanan (BTL). Sisa uang muka yang belum dipakai faktur menjadi pendapatan dan tidak dikembalikan ke pelanggan (keputusan pemilik, 25 Des 2026). Jurnalnya Dr 2-1200 Uang Muka Pelanggan, Cr 4-9200 Pendapatan Lainnya, dengan perusahaan dan proyek pesanannya. Kas tidak bergerak. Akun pendapatannya bisa diganti lewat pemetaan tambahan "Pendapatan DP Hangus".
- Pembatalan ditolak selama pesanan masih punya faktur, surat jalan, tagihan termin yang belum dibayar, atau uang muka yang belum disetujui. Akibatnya pesanan yang sudah difaktur sebagian tidak bisa dibatalkan sisanya. Tanggalnya tidak boleh sebelum tanggal pesanan dan uang mukanya, di masa depan, atau di tahun yang sudah ditutup.
- Pesanan batal tidak dihitung di total pesanan proyek. Di laporan keuangan proyek, yang dihitung hanya uang mukanya, sebagai nilai yang sudah ditagih dan dibayar lunas. Laba rugi basis kas tidak berubah karena uang muka sudah menjadi pendapatan basis kas saat diterima.
- Menghapus dokumen BTL ("Aktifkan lagi") menghapus jurnalnya dan mengembalikan status pesanan serta uang mukanya. Pesanan dan uang muka yang terkait tidak bisa dihapus sebelum itu.
- Uang muka di Produksia dijurnal tanpa PPN dan tanpa PPh, jadi pembatalan juga tidak menyentuh akun pajak. Pendapatan DP hangus masuk Pendapatan Lain-lain, di luar omzet bruto yang dipakai menghitung PPh Final (bagian 5). Perlakuan pajaknya belum dikonsultasikan ke konsultan pajak.
- Honor event yang dibatalkan atau belum disetujui tidak bisa dilunasi, termasuk bila pembatalannya terjadi saat pelunasan sedang dikirim.
- Sisa faktur, sisa retur, batas uang muka, sisa terima barang, dan sisa faktur pembelian dihitung di dalam transaksi sesudah barisnya dikunci. Dua kiriman bersamaan mengantre, dan yang kedua melihat hasil yang pertama.
- Urutan kuncinya tetap supaya dua transaksi tidak saling menunggu: uang muka per pesanan, faktur, baris pesanan, rencana termin, baris surat jalan, barang, stok menurut barang lalu gudang, penghitung nomor cetak, nomor dokumen, tahun buku, nomor jurnal. Penghapusan pembayaran, retur, uang muka, dan terima barang memakai urutan yang sama.
- Semua nomor dokumen, nomor jurnal, dan kode pelanggan otomatis diambil di dalam transaksi sesudah mengunci awalannya, jadi kiriman sah yang bersamaan tidak gagal karena bentrok nomor. Nomor sesudah 9999 berlanjut ke 10000.
- Setiap transaksi yang mengubah stok atau harga pokok mengunci baris barangnya dulu, baru membaca stok dan harga pokok. Hasil transaksi bersamaan sama dengan hasil satu per satu. Selisih yang tersisa hanya pembulatan harga pokok ke dua desimal.
- Penyesuaian yang mengurangi stok dan baru disetujui kemudian memakai harga pokok saat disetujui. Harga di baris dokumennya ikut diperbarui, sehingga jurnalnya mengeluarkan nilai yang sama dengan nilai stoknya.
- Formulir barang yang dibuka sebelum harga pokok berubah tidak mengembalikan harga pokok lama. Harga Beli hanya disimpan bila angkanya diubah di formulir.
- Barang atau baris pesanan yang ditulis dua kali dalam satu kiriman terima barang, faktur pembelian, atau retur pembelian dijumlahkan dulu sebelum dibandingkan dengan sisanya.
- Kas Masuk, Kas Keluar, penerimaan, uang muka, dan pembayaran pembelian memeriksa di server bahwa akunnya ada di daftar akun kas/bank perusahaan itu (`daftarAkunKasBank`, sumber yang sama dengan pilihan di formulir): bertanda kas/bank, bukan akun kelompok, dan milik perusahaan itu atau akun bersama. Bagan akun tidak punya status nonaktif, jadi akun yang tidak boleh dipakai lagi harus dilepas tanda kas/banknya.
- `periksaSinkron` menandai piutang atau utang tidak sinkron bila ada faktur yang dibayar atau diretur melebihi totalnya, atau faktur belum sah yang punya pembayaran atau retur, walaupun jumlah keseluruhannya cocok dengan buku besar. Nomor fakturnya tampil di halaman Integritas.
- Retur atas faktur yang sudah lunas tetap boleh. Kelebihannya (uang muka terpakai, pembayaran, potongan PPh 23, dan retur, dikurangi total faktur) dikembalikan lewat dokumen Pengembalian Uang Retur: KRJ untuk uang keluar ke pelanggan, KRB untuk uang masuk dari pemasok. Jurnalnya menutup saldo yang dibuat jurnal retur, tanpa akun baru: KRJ Dr Piutang Usaha, Cr Kas/Bank; KRB Dr Kas/Bank, Cr Utang Usaha.
- Pengembalian boleh dicicil dan tidak pernah melebihi sisa. Sisa dihitung sesudah baris fakturnya dikunci. Bila satu faktur punya beberapa retur, kelebihannya dibagi mulai dari retur terbaru, paling banyak sebesar nilai retur masing-masing. Tanggalnya tidak boleh sebelum tanggal retur atau sesudah hari ini.
- Retur yang punya pengembalian tidak bisa dihapus sebelum pengembaliannya dihapus. Pembayaran yang membuat pengembalian melebihi kelebihan juga ditolak saat dihapus.
- Kelebihan yang belum dikembalikan tidak masuk umur piutang atau utang. Laporan menampilkannya di bagian tersendiri, dan total sisa dikurangi kelebihan sama dengan saldo buku besar.
- Hari ini, tahun di nomor dokumen, isian tanggal awal di formulir, dan larangan tanggal di masa depan dihitung menurut WIB (`hariIniWib` di `src/lib/waktu.ts`), apa pun zona waktu servernya. Tanggal besok ditolak sejak pukul 00.00 WIB hari ini, termasuk untuk setoran PPh 21 dan alokasi biaya yang dulu longgar satu hari.
- "Belum ditagih" di halaman keuangan proyek = nilai kontrak dikurangi yang sudah ditagih, paling kecil nol. Nilai kontraknya dari pesanan dan penawaran yang diterima, atau dari isian manual proyek bila belum ada keduanya. Penawaran yang belum disepakati tidak dihitung.

## 9. Yang sengaja belum dibuat

- Diskon di Penawaran/Pesanan (baru di Faktur).
- PPN atas uang muka untuk PKP (perusahaan saat ini non-PKP).
- Omzet PPh Final basis kas (pilihan untuk WP orang pribadi yang memakai pencatatan); sekarang omzet mengikuti buku besar (akrual).
- Faktur tanpa pesanan sama sekali; jalan pintas "Simpan & Buat Faktur" menutupi kebutuhan itu.
- Tiket per transaksi/per pembeli; dipakai rekap harian.

## 10. Sumber

- UU KUP Pasal 28 dan Penjelasannya; PMK 54/PMK.03/2021 (stelsel kas); pajak.go.id tentang pencatatan WP OP UMKM.
- PP 55/2022 Pasal 60 ayat (1) dan PMK 164/2023 Pasal 6 ayat (2) (peredaran bruto sebelum potongan penjualan).
- UU PPN Pasal 1 angka 18 (harga jual tidak termasuk potongan harga yang dicantumkan dalam faktur pajak).
- PSAK 72 / IFRS 15 (kewajiban kontrak, pengakuan pendapatan saat kewajiban pelaksanaan terpenuhi); panduan akuntansi special events (tiket dan sponsorship ditangguhkan sampai acara).
- Dokumentasi software akuntansi komersial (faktur langsung, uang muka, alokasi diskon), Mekari Jurnal (penagihan langsung, uang muka), QuickBooks Online (retainer/deposit, progress invoicing, daily sales), Xero (deposit/prepayment).
- Praktik pembayaran EO/WO Indonesia (DP 20 sampai 50 persen, termin, pelunasan H-7/H-14).

## Riwayat

- 25 Des 2026: uang muka dari pesanan yang batal menjadi pendapatan, dokumen BTL (bagian 8m).
- 25 Des 2026: pengembalian uang retur untuk faktur yang sudah lunas, dokumen KRJ dan KRB (bagian 8m).
- 25 Des 2026: stok, harga pokok, dan nomor dokumen dijaga saat menyimpan bersamaan (bagian 8m).
- 25 Des 2026: semua transaksi memakai rupiah, multi mata uang dilepas (bagian 8b).
- 25 Des 2026: penjagaan pembayaran, retur, dan uang muka (bagian 8m).
- 2 Des 2026: proyek menjadi dimensi baris jurnal, Kas Keluar bisa dibagi ke beberapa proyek, dan dokumen Alokasi Biaya Proyek (bagian 8l).
- 25 Nov 2026: peminjaman barang tidak lagi mengurangi StokBarang di kode, sesuai kebijakan 8c; tersedia = stok dikurangi yang di luar.
- 25 Nov 2026: pembatalan penggajian yang disetujui memakai jurnal pembalik, bukan hapus fisik (bagian 8k).
- 25 Nov 2026: penyusutan bertanggal akhir periode, berurutan per aset, tidak sebelum perolehan, dan memeriksa tahun buku dari tanggal periode (bagian 8j).
- 12 Nov 2026: peleburan HKA Console ke Produksia (berlaku saat cabang `fitur/lebur-hka` dirilis). Perusahaan sebagai dimensi pembukuan: jurnal wajib punya perusahaan dan memakai perusahaan dokumen, rujukan milik perusahaan lain ditolak, pajak dan PPh Final per perusahaan, penyusutan dan penilaian kurs satu jurnal per perusahaan, pemilik data induk hanya bisa diganti bila aman (bagian 5 dan 8d). Tutup buku serentak dengan jurnal penutup per perusahaan (8e). Transaksi antar perusahaan dengan dua jurnal JU-AP dan laporan gabungan tanpa eliminasi (8f). Management fee masuk DPP dan dikredit ke akun fee, frekuensi hanya mengalikan nilai uang, bobot basis kas memuat fee, nomor cetak faktur saat posting (8g). Catatan konsumsi surat jalan dan batas progres faktur (8h). Keuangan proyek: anggaran per kategori, Talangan Mitra, Pembayaran ke Mitra, dan perhitungan bagi hasil (8i). Enam akun standar baru: 1-1750, 2-1550, 2-1700, 5-1500, 5-1600, 5-1700.

- 18 Sep 2026: peminjaman barang (loading out / loading in) sebagai custody tanpa jurnal; kehilangan diselesaikan lewat Penyesuaian Stok yang ditautkan (bagian 8c).
- 14 Sep 2026: persetujuan dokumen (maker-checker), multi mata uang, dan cadangan basis data terverifikasi; rinciannya di DOKUMENTASI-PERSETUJUAN-KURS-BACKUP.md.
- 14 Sep 2026: kebijakan pertama, bersama fitur Laba Rugi basis kas, Ringkasan Pendapatan basis kas, diskon faktur, omzet bruto dari buku besar, akun dan data induk flagship, dialog verifikasi, tanda event.
