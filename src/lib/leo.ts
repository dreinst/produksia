import { bolehLihatHarga, punyaHak, type Hak, type PenggunaSesi } from "@/lib/hakAkses";
import type { LangkahLeo, TopikLeo } from "@/lib/leoCari";
import type { ArahUang } from "@/lib/leoUang";
import { menuBagian } from "@/lib/menu";

type TopikBerhak = TopikLeo & { hak: Hak[]; kecuali?: Hak; harga?: true };

const topik = (id: string, tanya: string, kata: string, jawab: string, hak: Hak | null, rute: string): TopikBerhak => ({
  id, tanya, kata, jawab, hak: hak ? [hak] : [], langkah: [{ teks: jawab, rute }],
});
const panduan = (id: string, tanya: string, kata: string, jawab: string, hak: Hak[], langkah: LangkahLeo[], kecuali?: Hak): TopikBerhak => ({
  id, tanya, kata, jawab, hak, langkah, kecuali,
});

const PINJAM = "/persediaan/peminjaman", PENAWARAN = "/penjualan/penawaran", PESANAN = "/penjualan/pesanan", UANG_MUKA = "/penjualan/uang-muka";
const FAKTUR = "/penjualan/faktur", PENERIMAAN = "/penjualan/penerimaan", PEMASOK = "/data-induk/pemasok", ACUAN = "/proyek/acuan-event";

const SURAT_JALAN = "/penjualan/pengiriman", PO = "/pembelian/pesanan", TERIMA_BARANG = "/pembelian/penerimaan-barang", FAKTUR_BELI = "/pembelian/faktur", BAYAR_VENDOR = "/pembelian/pembayaran";
const PANEL_CETAK = "main details:has([data-uji='panel-unduh-pdf']) > summary", UNDUH_PDF = "[data-uji='unduh-pdf']";
const TUTUP_KATA = "tutup buku tahun periode tanggal lama kunci terkunci dikunci buka tidak bisa input";
const berharga = (t: TopikBerhak): TopikBerhak => ({ ...t, harga: true });

export const TOPIK_LEO: TopikBerhak[] = [
  panduan("pinjam", "Cara meminjam barang", "pinjam peminjaman loading out bawa event alat keluar acara", "Isi pengambil, barang, dan foto bukti, lalu tekan Catat. Peminjaman tersimpan sebagai draf. Tekan Ajukan supaya diperiksa Gudang.", ["peminjaman.buat"], [
    { teks: "Buka formulir Ajukan pinjam. Pilih gudang bila tersedia lebih dari satu.", rute: PINJAM, penanda: "[data-leo='pinjam']" },
    { teks: "Isi nama pengambil, nomor telepon, proyek, dan rencana kembali.", rute: PINJAM, penanda: "#namaPengambil" },
    { teks: "Pilih barang fisik dan jumlahnya. Jumlah harus tersedia di gudang.", rute: PINJAM, penanda: "#barang-pinjam-0, main select[aria-label='Barang baris 1']" },
    { teks: "Unggah foto barang keluar. Periksa isian, tekan Catat, lalu tekan Ajukan di daftar Menunggu persetujuan.", rute: PINJAM, penanda: "[data-leo='foto-pinjam']" },
  ]),
  panduan("penawaran", "Membuat penawaran", "proposal penawaran quotation buat harga klien tambah kasih surat", "Buat penawaran dari menu Penawaran: pilih perusahaan, pelanggan, dan event, lalu isi barang atau jasanya. Periksa harga dan ketentuan sebelum menyimpan.", ["penawaran.buat"], [
    { teks: "Buka daftar Penawaran, lalu tekan Penawaran Baru.", rute: PENAWARAN, penanda: "main a[href='/penjualan/penawaran/baru']" },
    { teks: "Pilih perusahaan penerbit bila diminta, lalu pilih pelanggan.", rute: `${PENAWARAN}/baru`, penanda: "[data-leo='pilih-perusahaan'], #pelangganId" },
    { teks: "Pilih Proyek / Event supaya biaya dan pendapatannya terbaca per event.", rute: `${PENAWARAN}/baru`, penanda: "[data-leo='pilih-perusahaan'], #proyekId" },
    { teks: "Isi barang atau jasa, jumlah, dan harganya. Pakai mode Event bila dihitung qty kali freq.", rute: `${PENAWARAN}/baru`, penanda: "[data-leo='pilih-perusahaan'], [data-leo='baris-dokumen']" },
    { teks: "Periksa ringkasan nilai, lalu tekan Simpan Penawaran. Baca sekali lagi di kotak pemeriksaan yang muncul, lalu simpan.", rute: `${PENAWARAN}/baru`, penanda: "[data-leo='pilih-perusahaan'], [data-leo='simpan-dokumen']" },
    { teks: "Penawaran yang tersimpan ada di daftar. Tekan nomornya untuk mengunduh PDF atau mengisi status klien.", rute: PENAWARAN, penanda: "main table" },
  ]),
  panduan("pesanan", "Penawaran menjadi pesanan", "jadi pesanan kontrak order deal setuju lanjut tambah", "Buka penawaran yang diterima klien, lalu tekan Konversi ke Pesanan. Barang, harga, dan eventnya ikut terbawa.", ["penawaran.lihat", "pesanan.buat"], [
    { teks: "Tekan nomor penawaran yang sudah diterima klien.", rute: PENAWARAN, penanda: "main table" },
    { teks: "Periksa isinya, lalu tekan Konversi ke Pesanan. Penawaran yang sudah dikonversi tidak menampilkan tombol ini lagi.", rute: PENAWARAN, pola: `${PENAWARAN}/:id`, penanda: "[data-leo='konversi-pesanan']" },
    { teks: "Pesanan baru muncul di daftar Pesanan. Dari sini kamu bisa mencatat uang muka atau membuat faktur.", rute: PESANAN, penanda: "main table" },
  ]),
  panduan("dp", "Mencatat uang muka (DP) dari pelanggan", "dp uang muka termin bayar awal tambah pelanggan pesanan terima transfer panjar", "Catat uang muka dari baris pesanannya di daftar Pesanan. Uang muka belum menjadi pendapatan sampai dipakai di faktur.", ["pesanan.lihat", "uang-muka.buat"], [
    { teks: "Cari pesanannya, lalu tekan Uang Muka di baris itu.", rute: PESANAN, penanda: "main table a[href^='/penjualan/uang-muka/baru']", semua: true },
    { teks: "Pilih rekening yang menerima uangnya. Kalau pesanan punya rencana termin, pilih juga terminnya.", rute: PESANAN, pola: `${UANG_MUKA}/baru`, penanda: "#akunId" },
    { teks: "Isi jumlah yang benar-benar diterima.", rute: PESANAN, pola: `${UANG_MUKA}/baru`, penanda: "#jumlah" },
    { teks: "Periksa sekali lagi, lalu tekan Catat Uang Muka.", rute: PESANAN, pola: `${UANG_MUKA}/baru`, penanda: "[data-leo='simpan-dokumen']" },
    { teks: "Uang muka yang tercatat ada di daftar ini. Nanti dipakai saat membuat faktur.", rute: UANG_MUKA, penanda: "main table" },
  ]),
  panduan("faktur", "Membuat faktur", "invoice faktur tagihan fakturkan tambah pelanggan tagih pelunasan pesanan penjualan", "Faktur dibuat dari pesanan. Periksa pajak dan uang muka yang dipakai, simpan, lalu ajukan supaya disetujui pengguna lain.", ["pesanan.lihat", "faktur.buat"], [
    { teks: "Cari pesanannya, lalu tekan Fakturkan di baris itu.", rute: PESANAN, penanda: "main table a[href^='/penjualan/faktur/baru']", semua: true },
    { teks: "Periksa tanggal, jatuh tempo, dan pelanggannya.", rute: PESANAN, pola: `${FAKTUR}/baru`, penanda: "#jatuhTempo" },
    { teks: "Periksa pajak dan total. Kalau pesanan punya uang muka, isi jumlah yang dipakai di bagian ini.", rute: PESANAN, pola: `${FAKTUR}/baru`, penanda: "[data-leo='ringkasan-faktur']" },
    { teks: "Tekan Terbitkan Faktur & Jurnal di bagian atas formulir.", rute: PESANAN, pola: `${FAKTUR}/baru`, penanda: "[data-leo='simpan-faktur']" },
    { teks: "Faktur baru berstatus Draf. Tekan Ajukan, lalu pengguna lain yang berhak menyetujuinya.", rute: FAKTUR, penanda: "main table [data-leo='ajukan'], main table" },
  ]),
  panduan("penerimaan", "Mencatat pembayaran atau pelunasan pelanggan", "pelunasan terima bayar penerimaan lunas cicil tambah pelanggan bayar transfer uang faktur nyicil angsur pelunasan", "Pelunasan dicatat dari faktur yang sudah disetujui lewat tombol Terima Bayar. Pembayaran boleh dicicil. Isi potongan pajak bila ada.", ["faktur.lihat", "penerimaan.buat"], [
    { teks: "Cari fakturnya, lalu tekan Terima Bayar di baris itu. Tombolnya muncul sesudah faktur disetujui dan selama belum lunas.", rute: FAKTUR, penanda: "main table a[href^='/penjualan/penerimaan/baru']", semua: true },
    { teks: "Pilih rekening yang menerima uangnya.", rute: FAKTUR, pola: `${PENERIMAAN}/baru`, penanda: "#akunId" },
    { teks: "Isi jumlah yang diterima. Boleh kurang dari sisa tagihan kalau dicicil.", rute: FAKTUR, pola: `${PENERIMAAN}/baru`, penanda: "#jumlah" },
    { teks: "Periksa sekali lagi, lalu tekan Catat Penerimaan.", rute: FAKTUR, pola: `${PENERIMAAN}/baru`, penanda: "[data-leo='simpan-dokumen']" },
    { teks: "Penerimaan yang tercatat ada di daftar ini.", rute: PENERIMAAN, penanda: "main table" },
  ]),
  panduan("cari-vendor", "Mencari vendor per barang", "vendor pemasok supplier cari barang siapa sedia sewa led genset tenda sound tenda panggung lighting penyedia punya barang per pemasok", "Buka Barang per Pemasok, lalu ketik nama barangnya, misalnya LED atau genset. Yang tampil adalah pemasok yang pernah menyediakannya menurut RAB acara lama.", ["data-induk.lihat"], [
    { teks: "Ketik nama barang di kotak cari, lalu tekan Enter.", rute: `${PEMASOK}/barang`, penanda: "main input[name='q']" },
    { teks: "Hasilnya berisi barang dan pemasoknya. Daftar ini berasal dari rencana di RAB, jadi tanyakan lagi ketersediaannya ke vendor.", rute: `${PEMASOK}/barang`, penanda: "main table" },
  ]),
  panduan("tambah-vendor", "Menambah vendor", "vendor pemasok supplier tambah baru daftar data", "Buka Pemasok, tekan Tambah Pemasok, lalu isi minimal namanya. Cari dulu supaya vendor yang sama tidak tercatat dua kali.", ["data-induk.lihat", "data-induk.tulis"], [
    { teks: "Cari dulu namanya. Kalau belum ada, tekan Tambah Pemasok.", rute: PEMASOK, penanda: "[data-leo='tambah-pemasok']" },
    { teks: "Isi nama vendor. Hanya kolom ini yang wajib.", rute: PEMASOK, penanda: "#tambah-pemasok-nama" },
    { teks: "Isi bidang usahanya, misalnya LED, lighting. Tambahkan juga nama kontak dan teleponnya.", rute: PEMASOK, penanda: "#tambah-pemasok-bidang" },
    { teks: "Kalau vendor ini punya ejaan lain di RAB, isi di Nama lain lalu tekan Tambahkan.", rute: PEMASOK, penanda: "#tambah-pemasok-alias" },
    { teks: "Tekan Simpan pemasok.", rute: PEMASOK, penanda: "[data-leo='simpan-pemasok']" },
  ]),
  panduan("hapus-vendor", "Menghapus vendor", "vendor pemasok supplier hapus buang", "Buka vendornya di halaman Pemasok, tekan Hapus, lalu baca dulu jumlah barang tercatat yang ikut terhapus. Vendor yang dihapus tidak bisa dikembalikan. Anggaran proyek dan RAB tidak berubah.", ["data-induk.lihat", "pemasok.hapus"], [
    { teks: "Cari vendornya, lalu buka namanya.", rute: PEMASOK, penanda: "main table" },
    { teks: "Tekan Hapus. Jendela pemeriksaan muncul lebih dulu, jadi belum ada yang terhapus sampai kamu menekan Ya, hapus.", rute: PEMASOK, pola: `${PEMASOK}/:id`, penanda: "[data-leo='hapus-pemasok']" },
  ]),
  panduan("ubah-vendor", "Mengubah data vendor", "vendor pemasok supplier ubah ganti edit telepon kontak rekening nomor alamat", "Cari vendornya di halaman Pemasok, tekan Ubah, betulkan isiannya, lalu simpan.", ["data-induk.lihat", "data-induk.tulis"], [
    { teks: "Cari nama vendornya, lalu tekan Ubah di baris itu.", rute: PEMASOK, penanda: "main input[name='q']" },
    { teks: "Betulkan isian yang perlu.", rute: PEMASOK, pola: `${PEMASOK}/:id`, penanda: "#ubah-pemasok-nama" },
    { teks: "Tekan Simpan perubahan.", rute: PEMASOK, pola: `${PEMASOK}/:id`, penanda: "[data-leo='simpan-pemasok']" },
  ]),
  panduan("susun-acuan", "Menyusun Acuan RAB", "acuan rab rancangan anggaran susun event vendor timeline tambah lama contoh budget", "Buat rancangan dari RAB acara lama yang mirip. Barisnya disalin, lalu sesuaikan barang, jumlah, dan vendornya.", ["acuan-event.kelola"], [
    { teks: "Pilih jenis eventnya.", rute: ACUAN, penanda: "#jenis" },
    { teks: "Pilih RAB acara lama yang paling mirip sebagai contoh, atau mulai dari tabel kosong.", rute: ACUAN, penanda: "[data-panel='pilih-contoh'], #jenis" },
    { teks: "Isi nama rancangan, peserta, hari, titik, dan hari H kalau sudah ada.", rute: ACUAN, penanda: "#nama" },
    { teks: "Tekan Buat rancangan.", rute: ACUAN, penanda: "[data-leo='buat-rancangan']" },
    { teks: "Sesuaikan barang, jumlah, dan vendor di tabel. Timeline, ceklis, dan jumlah kru juga ada di halaman ini.", rute: ACUAN, pola: `${ACUAN}/:id`, penanda: "[data-panel='tabel-rab'], [data-panel='kebutuhan']" },
    { teks: "Tekan Simpan rancangan setiap selesai mengubah. Tombolnya aktif kalau ada perubahan.", rute: ACUAN, pola: `${ACUAN}/:id`, penanda: "[data-leo='simpan-rancangan']" },
  ]),
  panduan("ajukan-acuan", "Mengajukan rancangan untuk disetujui Owner", "ajukan rancangan acuan rab owner pemilik setuju persetujuan kirim approval minta", "Buka rancangannya, simpan semua perubahan, lalu tekan Ajukan ke owner. Selama diperiksa isinya terkunci, tetapi pengajuannya bisa kamu tarik kembali.", ["acuan-event.kelola"], [
    { teks: "Buka rancangan yang mau diajukan.", rute: ACUAN, penanda: "[data-leo='rancangan-tersimpan']" },
    { teks: "Tekan Ajukan ke owner di bagian ini. Kalau dikembalikan, catatan dari Owner juga muncul di sini. Betulkan, simpan, lalu ajukan lagi.", rute: ACUAN, pola: `${ACUAN}/:id`, penanda: "[data-panel='persetujuan']" },
  ], "grade-event.kelola"),
  panduan("lihat-acuan", "Yang terlihat sebelum dan sesudah rancangan disetujui", "harga jual acuan rab rancangan terlihat admin disetujui sebelum sesudah harga muncul", "Sebelum Owner menetapkan harga, kamu melihat barang, jumlah, vendor, timeline, dan ceklis. Harga jual yang muncul sebelum disetujui masih sementara, jadi jangan dikirim ke klien. Sesudah disetujui, harga jual dan totalnya terkunci.", ["acuan-event.kelola"], [
    { teks: "Kolom Status menunjukkan rancangan mana yang masih draf, menunggu, dikembalikan, atau disetujui. Buka salah satunya.", rute: ACUAN, penanda: "[data-leo='rancangan-tersimpan']" },
    { teks: "Bagian ini menunjukkan status rancangan. Kalau sudah disetujui, harga jual yang tampil sudah tetap.", rute: ACUAN, pola: `${ACUAN}/:id`, penanda: "[data-panel='persetujuan']" },
  ], "grade-event.kelola"),
  panduan("terapkan-acuan", "Menerapkan rancangan ke anggaran proyek", "terapkan rancangan acuan rab anggaran proyek", "Buka rancangan yang sudah disetujui, pilih proyeknya, lalu tekan Terapkan ke anggaran. Satu rancangan hanya bisa diterapkan sekali.", ["acuan-event.kelola", "anggaran-proyek.buat"], [
    { teks: "Buka rancangan yang statusnya disetujui dan belum diterapkan.", rute: ACUAN, penanda: "[data-leo='rancangan-tersimpan']" },
    { teks: "Pilih proyeknya di bagian ini, lalu tekan Terapkan ke anggaran.", rute: ACUAN, pola: `${ACUAN}/:id`, penanda: "[data-panel='persetujuan']" },
  ]),
  panduan("setujui-acuan", "Menyetujui rancangan Acuan RAB", "setujui rancangan acuan rab grade kembalikan persetujuan harga", "Buka rancangannya, pilih grade, simpan, lalu periksa harganya. Tekan Setujui untuk mengunci harga, atau Kembalikan dengan catatan. Admin tidak melihat NET dan margin.", ["acuan-event.kelola", "grade-event.kelola"], [
    { teks: "Buka rancangan yang menunggu persetujuan.", rute: ACUAN, penanda: "[data-leo='rancangan-tersimpan']" },
    { teks: "Pilih grade, simpan, lalu periksa harganya.", rute: ACUAN, pola: `${ACUAN}/:id`, penanda: "#r-grade" },
    { teks: "Tekan Setujui, atau tulis catatan lalu tekan Kembalikan.", rute: ACUAN, pola: `${ACUAN}/:id`, penanda: "[data-panel='persetujuan']" },
  ]),
  topik("kembali", "Mengembalikan barang", "kembali pengembalian loading in selisih hilang barang pinjam bawa proyek", "Buka bagian Sedang di luar pada halaman Peminjaman Barang. Isi jumlah kembali dan foto bukti, lalu tekan Ajukan kembali supaya dikonfirmasi Gudang. Pengembalian boleh bertahap.", "peminjaman.lihat", PINJAM),
  topik("rusak", "Melaporkan barang rusak", "rusak kerusakan kondisi barang lapor laporan foto", "Isi barang, jumlah, keterangan, dan foto di Laporan Kerusakan Barang, tekan Catat, lalu tekan Ajukan supaya diperiksa Gudang.", "kerusakan.buat", "/persediaan/kerusakan"),
  topik("stok", "Melihat stok barang di gudang", "stok tersedia gudang lokasi barang sisa jumlah ketersediaan", "Kolom Tersedia adalah stok dikurangi barang di lokasi. Barang yang sedang dipinjam belum bisa dipinjamkan lagi.", "persediaan.lihat", "/persediaan"),
  topik("barang", "Menambah atau mengubah barang", "barang tambah baru fisik jasa kode produk harga", "Buka Barang & Jasa lalu tekan Tambah barang. Untuk mengubah, tekan nama barangnya. Gudang hanya dapat menambah barang fisik tanpa harga. Kode barang diisi otomatis.", "stok-induk.tulis", "/data-induk/barang"),
  topik("kategori", "Mengatur kategori barang", "kategori kelompok gabung barang jenis", "Kategori Barang & Jasa mengelompokkan barang dan jasa dalam satu daftar. Tombol yang muncul mengikuti hakmu.", "stok-induk.lihat", "/data-induk/kelompok-barang"),
  topik("pindah", "Memindah barang antar gudang", "pindah transfer gudang barang antar", "Tekan Pindah Barang Baru, pilih gudang asal dan tujuan yang berbeda, lalu barang dan jumlahnya. Pindah gudang tidak mengubah nilai persediaan.", "pindah-barang.buat", "/persediaan/pindah"),
  topik("penyesuaian", "Saldo awal dan opname", "saldo awal opname penyesuaian stok fisik selisih beda hitung tambah", "Penyesuaian Stok mencatat jumlah sesudah opname. Perubahan stok dan jurnalnya berlaku sesudah disetujui.", "penyesuaian.lihat", "/persediaan/penyesuaian"),
  topik("beli", "Membeli barang dari vendor", "beli pembelian vendor pemasok tambah po pesanan barang belanja", "Urutannya pesanan pembelian, penerimaan barang, faktur pembelian, lalu pembayaran. Hubungkan event supaya biayanya masuk ke proyek itu.", "pesanan-pembelian.buat", "/pembelian/pesanan"),
  topik("kas", "Mencatat kas keluar", "kas keluar biaya beban uang tambah bayar listrik bensin operasional kantor petty cash pengeluaran sewa", "Pilih rekening, akun beban, dan event yang sesuai, lalu tekan Catat Kas Keluar. Selama persetujuan menyala, dokumennya berstatus Draf sampai diajukan dan disetujui pengguna lain.", "kas-keluar.buat", "/kas-bank/keluar"),
  topik("prive", "Pengambilan uang pemilik", "prive pribadi ambil pemilik uang owner tambah", "Gunakan Prive untuk pengambilan pribadi pemilik supaya tidak tercampur dengan beban operasional.", "prive.lihat", "/kas-bank/prive"),
  topik("laba", "Membaca laba rugi", "laba rugi kas akrual keuntungan bulan proyek laporan untung", "Pilih periode dan proyek. Basis kas membaca uang yang masuk dan keluar dari operasi. Akrual membaca pendapatan dan beban dari pembukuan.", "buku-besar.lihat", "/buku-besar/laba-rugi"),
  topik("neraca", "Memeriksa neraca", "neraca aset kewajiban modal laporan", "Pilih tanggal laporan. Total aset harus sama dengan kewajiban ditambah ekuitas. Kalau selisih, minta petugas pembukuan memeriksanya.", "buku-besar.lihat", "/buku-besar/neraca"),
  topik("piutang", "Piutang pelanggan yang belum dibayar", "piutang pelanggan jatuh tempo belum lunas faktur laporan", "Laporan Piutang menampilkan sisa faktur yang disetujui sesudah uang muka, penerimaan, potongan, dan retur.", "buku-besar.lihat", "/laporan/piutang"),
  topik("hutang", "Utang kepada pemasok", "hutang utang pemasok vendor belum bayar lunas jatuh tempo laporan", "Laporan Hutang menampilkan faktur pembelian yang belum lunas per pemasok beserta umur jatuh temponya.", "buku-besar.lihat", "/laporan/hutang"),
  topik("arus", "Membaca arus kas", "arus kas bank uang masuk keluar laporan", "Laporan Arus Kas memisahkan operasi, investasi, dan pendanaan. Kas akhirnya harus cocok dengan saldo buku besar.", "buku-besar.lihat", "/buku-besar/arus-kas"),
  topik("lpj", "Laporan pertanggungjawaban event", "lpj rekonsiliasi event proyek acara laporan", "Pilih event untuk membandingkan penawaran, pesanan, faktur, penerimaan, dan biayanya. Dokumen tanpa tanda event tidak masuk laporan event itu.", "rekonsiliasi.lihat", "/rekonsiliasi"),
  topik("setuju", "Mengajukan dan menyetujui dokumen", "persetujuan draf ajukan ditolak setujui dokumen status approval menunggu", "Periksa draf, lalu tekan Ajukan. Yang menyetujui harus pengguna lain yang berhak. Dokumen yang ditolak diperbaiki sesuai catatan, lalu tekan Ajukan Ulang.", "faktur.lihat", "/persetujuan"),
  topik("target", "Mengatur target keuntungan", "target forecast proyeksi margin", "Pilih dasar laba proyek atau laba bersih perusahaan, lalu periodenya. Forecast adalah perkiraan dari data yang sudah dibukukan.", "target-keuangan.kelola", "/target-forecast"),
  berharga(panduan("pdf", "Pratinjau, cetak, dan unduh PDF", "pratinjau cetak unduh pdf tampilan hasil dokumen surat penawaran dikirim pelanggan", "Pratinjau ada di dalam dokumennya. Buka Penawaran, Faktur Penjualan, Uang Muka, atau Penerimaan, lalu tekan nomor dokumennya. Di bagian atas ada Unduh PDF dan Cetak. Pratinjau PDF ada di dalam Cetak.", ["penawaran.lihat"], [
    { teks: "Contohnya dari Penawaran. Tekan nomor dokumen yang mau dilihat.", rute: PENAWARAN, penanda: "main table" },
    { teks: "Tekan Cetak, pilih kop dan ukuran kertas bila tersedia, lalu tekan Pratinjau PDF. Hasilnya terbuka di tab baru.", rute: PENAWARAN, pola: `${PENAWARAN}/:id`, penanda: PANEL_CETAK },
    { teks: "Kalau hanya butuh berkasnya, tekan Unduh PDF.", rute: PENAWARAN, pola: `${PENAWARAN}/:id`, penanda: UNDUH_PDF },
  ])),
  berharga(panduan("pdf-faktur", "Mencetak atau mengunduh faktur", "pratinjau cetak unduh pdf faktur penjualan tagih", "Buka Faktur Penjualan dan tekan nomor fakturnya. Tekan Unduh PDF untuk menyimpannya, atau Cetak lalu Pratinjau PDF untuk melihat hasilnya dulu.", ["faktur.lihat"], [
    { teks: "Tekan nomor faktur yang mau dicetak.", rute: FAKTUR, penanda: "main table" },
    { teks: "Tekan Cetak, periksa pilihannya, lalu tekan Pratinjau PDF. Cetak ke kertas dari tab yang terbuka.", rute: FAKTUR, pola: `${FAKTUR}/:id`, penanda: PANEL_CETAK },
    { teks: "Kalau hanya butuh berkasnya, tekan Unduh PDF.", rute: FAKTUR, pola: `${FAKTUR}/:id`, penanda: UNDUH_PDF },
  ])),
  berharga(panduan("pdf-kwitansi", "Mencetak kwitansi pembayaran", "pratinjau cetak unduh pdf kwitansi kuitansi pelunasan bukti bayar terima dp", "Kwitansi dicetak dari Penerimaan. Kwitansi uang muka dicetak dari Uang Muka. Tekan nomornya, lalu Cetak atau Unduh PDF.", ["penerimaan.lihat"], [
    { teks: "Tekan nomor penerimaannya. Untuk kwitansi uang muka, buka menu Uang Muka.", rute: PENERIMAAN, penanda: "main table" },
    { teks: "Tekan Cetak lalu Pratinjau PDF, atau langsung Unduh PDF.", rute: PENERIMAAN, pola: `${PENERIMAAN}/:id`, penanda: PANEL_CETAK },
  ])),
  berharga(panduan("pdf-kop", "Kop surat, ukuran kertas, dan tanda tangan", "kop surat ukuran kertas a4 a5 tanda tangan ttd stempel cap logo cetak pdf dokumen faktur", "Semuanya dipilih di tombol Cetak pada halaman dokumen. Pilihan kop dan ukuran tampil kalau tersedia lebih dari satu. Tanda tangan bisa dibubuhkan kalau dokumennya sudah tidak draf, kopnya punya gambar tanda tangan, dan peranmu berhak. Isi kopnya diatur Superadmin atau Pemilik.", ["faktur.lihat"], [
    { teks: "Contohnya dari Faktur Penjualan. Tekan nomor dokumennya.", rute: FAKTUR, penanda: "main table" },
    { teks: "Tekan Cetak. Pilih kop dan ukurannya, lalu centang Bubuhkan tanda tangan & stempel. Kalau centangnya terkunci, alasannya tertulis di bawahnya.", rute: FAKTUR, pola: `${FAKTUR}/:id`, penanda: PANEL_CETAK },
  ])),
  panduan("kirim", "Membuat surat jalan", "surat jalan kirim barang sj tambah lokasi proyek dokumen pesanan pelanggan", "Surat jalan dibuat dari pesanan. Tekan Kirim pada pesanan di daftar Menunggu dikirim, lalu isi gudang dan jumlah yang dikirim.", ["pengiriman.buat"], [
    { teks: "Cari pesanannya di Menunggu dikirim, lalu tekan Kirim. Kalau kosong, tidak ada barang yang menunggu dikirim.", rute: "/penjualan/pengiriman", penanda: "main table" },
    { teks: "Periksa isian surat jalannya, lalu simpan.", rute: "/penjualan/pengiriman", pola: "/penjualan/pengiriman/baru" },
  ]),
  panduan("retur-jual", "Mencatat retur penjualan", "retur penjualan pelanggan kembali barang beli faktur tambah", "Retur dibuat dari fakturnya. Buka Faktur Penjualan, lalu tekan Retur di baris faktur itu. Kalau fakturnya sudah dibayar, kelebihan uangnya dikembalikan lewat tombol Kembalikan Uang di halaman Retur Penjualan.", ["faktur.lihat", "retur-penjualan.buat"], [
    { teks: "Cari fakturnya, lalu tekan Retur di baris itu.", rute: FAKTUR, penanda: "main table a[href^='/penjualan/retur/baru']", semua: true },
    { teks: "Isi barang dan jumlah yang dikembalikan, lalu simpan.", rute: FAKTUR, pola: "/penjualan/retur/baru" },
  ]),
  panduan("katalog", "Mengatur katalog harga jual", "katalog harga jual daftar paket pricelist jasa tambah ubah", "Katalog Harga berisi barang, jasa, dan paket yang ditawarkan ke pelanggan. Tekan Tambah item untuk yang baru, atau buka itemnya untuk mengubah.", ["katalog.kelola"], [
    { teks: "Tekan Tambah item, atau cari item yang mau diubah di daftar.", rute: "/penjualan/katalog", penanda: "main a[href='/penjualan/katalog/item/baru']" },
  ]),
  topik("pelanggan", "Menambah pelanggan baru", "pelanggan tambah ubah data alamat telepon npwp kontak daftar", "Buka Pelanggan. Cari dulu namanya. Kalau belum ada, tekan Tambah Pelanggan. Alamat, telepon, dan NPWP diisi di formulir yang sama.", "data-induk.tulis", "/data-induk/pelanggan"),
  panduan("lead", "Mencatat calon pelanggan (lead)", "lead calon pelanggan tambah prospek tanya instagram whatsapp crm", "Buka Lead, lalu tekan Lead baru. Isi nama, kontak, dan sumbernya, misalnya Instagram atau WhatsApp.", ["lead.lihat", "lead.buat"], [
    { teks: "Tekan Lead baru.", rute: "/crm/lead", penanda: "main a[href='/crm/lead/baru']" },
    { teks: "Isi datanya, lalu simpan.", rute: "/crm/lead", pola: "/crm/lead/baru" },
  ]),
  topik("pipeline", "Memindah tahap di pipeline", "pipeline tahap geser pindah prospek lead negosiasi closing crm", "Pipeline menampilkan lead menurut tahapnya. Seret kartunya untuk memindah tahap. Pindah ke Kalah meminta alasan.", "lead.lihat", "/crm/pipeline"),
  topik("tindak-lanjut", "Menjadwalkan tindak lanjut", "tindak lanjut fu pengingat jadwal telepon hubungi lead calon pelanggan tambah crm", "Buka Tindak Lanjut, tekan Pengingat baru, lalu isi judul, jatuh tempo, dan penanggung jawabnya. Daftarnya bisa disaring menurut jatuh tempo.", "lead.lihat", "/crm/tindak-lanjut"),
  topik("dasbor-crm", "Melihat kinerja lead", "dasbor crm kinerja sales sumber lead tren jumlah masuk bulan", "Dasbor CRM menampilkan corong pipeline, kinerja sales, kinerja sumber lead, dan tren 6 bulan.", "lead.lihat", "/crm/dasbor"),
  topik("konten", "Melihat rencana konten", "konten jadwal posting instagram ig tiktok medsos kalender plan", "Buka Konten untuk melihat rencana posting dalam bentuk kalender, kanban, atau daftar. Tombol Konten baru hanya muncul bagi peran yang mengelola konten.", "konten.lihat", "/pemasaran/konten"),
  panduan("desain", "Meminta desain", "desain minta permintaan tambah poster banner gambar", "Buka Desain, lalu tekan Permintaan baru. Isi kebutuhan, proyek, dan tenggatnya.", ["tugas-desain.lihat", "tugas-desain.buat"], [
    { teks: "Tekan Permintaan baru.", rute: "/pemasaran/desain", penanda: "main a[href*='tugas=baru']" },
  ]),
  topik("iklan", "Melihat rencana dan hasil iklan", "iklan meta kampanye facebook biaya hasil", "Perencana Iklan Meta menampilkan kampanye, set iklan, dan hasil yang dicatat manual. Mencatat dan mengubahnya hanya bisa oleh peran yang mengelola iklan.", "kampanye.lihat", "/pemasaran/iklan"),
  panduan("terima-barang", "Menerima barang dari vendor", "terima barang datang dateng sampai pemasok beli po", "Buka Penerimaan Barang, lalu tekan Terima Barang pada pesanan di daftar Menunggu diterima. Isi jumlah yang benar-benar datang.", ["penerimaan-barang.buat"], [
    { teks: "Cari pesanannya di Menunggu diterima, lalu tekan Terima Barang. Kalau kosong, buat dulu pesanan pembeliannya.", rute: "/pembelian/penerimaan-barang", penanda: "main table" },
    { teks: "Isi jumlah yang diterima, lalu simpan.", rute: "/pembelian/penerimaan-barang", pola: "/pembelian/penerimaan-barang/baru" },
  ]),
  panduan("faktur-beli", "Mencatat faktur pembelian dari vendor", "faktur beli pemasok tagih masuk", "Faktur pembelian dibuat dari pesanan pembeliannya lewat tombol Fakturkan.", ["pesanan-pembelian.lihat", "faktur-pembelian.buat"], [
    { teks: "Cari pesanan pembeliannya, lalu tekan Fakturkan di baris itu.", rute: "/pembelian/pesanan", penanda: "main table a[href^='/pembelian/faktur/baru']", semua: true },
    { teks: "Cocokkan nilai dan jatuh temponya dengan faktur dari vendor, lalu simpan.", rute: "/pembelian/pesanan", pola: "/pembelian/faktur/baru" },
  ]),
  panduan("bayar-vendor", "Membayar vendor", "bayar pemasok faktur beli pelunasan lunas transfer tambah pembelian", "Pembayaran dibuat dari faktur pembelian yang sudah disetujui. Tekan Bayar di baris fakturnya.", ["faktur-pembelian.lihat", "pembayaran.buat"], [
    { teks: "Cari faktur vendornya, lalu tekan Bayar di baris itu.", rute: "/pembelian/faktur", penanda: "main table a[href^='/pembelian/pembayaran/baru']", semua: true },
    { teks: "Pilih rekening dan isi jumlahnya, lalu simpan.", rute: "/pembelian/faktur", pola: "/pembelian/pembayaran/baru" },
  ]),
  panduan("dp-vendor", "DP atau termin ke vendor", "dp termin bayar transfer pemasok awal cicil sebagian tambah setor", "Produksia belum punya menu uang muka vendor yang memotong fakturnya nanti. Jangan pakai menu Uang Muka, karena menu itu mencatat uang dari pelanggan. Kalau faktur vendornya sudah dicatat dan disetujui, bayar sebagian lewat tombol Bayar di Faktur Pembelian. Kalau fakturnya belum ada, tanyakan dulu ke Owner sebelum mencatat.", ["faktur-pembelian.lihat", "pembayaran.buat"], [
    { teks: "Cari faktur vendornya. Kalau ada, tekan Bayar di baris itu. Kalau belum ada, berhenti dulu dan tanyakan ke Owner cara mencatat uang mukanya.", rute: "/pembelian/faktur", penanda: "main table a[href^='/pembelian/pembayaran/baru'], main table" },
    { teks: "Pilih rekening, isi jumlah yang benar-benar dibayar, lalu simpan. Jumlahnya boleh kurang dari sisa.", rute: "/pembelian/faktur", pola: "/pembelian/pembayaran/baru", penanda: "#jumlah" },
  ]),
  panduan("refund-dp", "Mengembalikan uang atau DP ke pelanggan", "refund kembali dp uang pelanggan transfer lebih kelebihan bayar", "Kalau uangnya lebih karena retur, buka Retur Penjualan, lalu tekan Kembalikan Uang di baris returnya. Kalau pesanannya batal, DP yang belum dipakai faktur menjadi pendapatan dan tidak dikembalikan: buka pesanannya, lalu tekan Batalkan pesanan. Kalau Owner tetap mau mengembalikan DP itu, Produksia belum punya tombolnya. Jangan dicatat sebagai Uang Muka baru, karena itu menambah uang masuk. Lihat dulu sisa uang mukanya di daftar Uang Muka, lalu tanyakan ke Owner cara mencatat pengembaliannya.", ["uang-muka.lihat"], [
    { teks: "Cari uang muka pelanggannya dan catat nomor serta kolom Sisa. Tanyakan ke Owner sebelum mengubah apa pun.", rute: UANG_MUKA, penanda: "main table" },
  ]),
  panduan("retur-beli", "Mencatat retur pembelian ke vendor", "retur beli pemasok kembali barang faktur pembelian tambah", "Retur pembelian dibuat dari faktur vendornya. Buka Faktur Pembelian, lalu tekan Retur di baris itu. Kalau fakturnya sudah dibayar, uang yang kembali dari vendor dicatat lewat tombol Terima Uang di halaman Retur Pembelian.", ["faktur-pembelian.lihat", "retur-pembelian.buat"], [
    { teks: "Cari faktur vendornya, lalu tekan Retur di baris itu.", rute: "/pembelian/faktur", penanda: "main table a[href^='/pembelian/retur/baru']", semua: true },
    { teks: "Isi barang dan jumlah yang dikembalikan, lalu simpan.", rute: "/pembelian/faktur", pola: "/pembelian/retur/baru" },
  ]),
  topik("gudang", "Menambah gudang", "gudang tambah daftar lokasi ubah", "Buka Gudang, tekan Tambah Gudang, lalu isi kode, nama, dan alamatnya.", "stok-induk.tulis", "/data-induk/gudang"),
  topik("kas-masuk", "Mencatat kas masuk", "kas masuk uang terima bunga bank selain faktur tambah lain", "Pakai Kas Masuk untuk uang yang bukan pembayaran faktur, misalnya bunga bank. Pilih rekening dan akun lawannya, isi jumlah, lalu tekan Catat Kas Masuk. Pembayaran faktur dicatat lewat Terima Bayar di Faktur Penjualan.", "kas-masuk.buat", "/kas-bank/masuk"),
  panduan("jurnal", "Membuat jurnal manual", "jurnal umum manual tambah koreksi ubah salah pembukuan", "Buka Jurnal Umum, lalu tekan Jurnal Baru. Jumlah debit dan kredit harus sama. Pakai untuk koreksi yang tidak punya menu sendiri.", ["jurnal.lihat", "jurnal.buat"], [
    { teks: "Tekan Jurnal Baru.", rute: "/buku-besar/jurnal", penanda: "main a[href='/buku-besar/jurnal/baru']" },
    { teks: "Isi akun, debit, dan kreditnya sampai seimbang, lalu simpan.", rute: "/buku-besar/jurnal", pola: "/buku-besar/jurnal/baru" },
  ]),
  topik("antar-perusahaan", "Mencatat transaksi antar perusahaan", "transaksi antar perusahaan pinjam uang talangan tambah", "Pakai menu ini kalau satu perusahaan membayar atau meminjami perusahaan lain dalam grup. Piutang dan hutangnya tercatat di kedua perusahaan.", "antar-perusahaan.buat", "/buku-besar/antar-perusahaan"),
  topik("alokasi", "Membagi biaya ke beberapa event", "alokasi bagi biaya beban beberapa proyek", "Buka Alokasi Biaya Proyek, pilih akun bebannya, lalu tambahkan proyek dan bagiannya. Tekan Simpan alokasi.", "jurnal.buat", "/buku-besar/alokasi-proyek"),
  topik("mutasi", "Melihat saldo kas, bank, dan mutasi akun", "mutasi bukubesar akun kas bank rekening saldo sekarang transaksi riwayat", "Buku Besar Mutasi menampilkan semua transaksi satu akun berikut saldonya. Pilih akun kas atau bank untuk melihat saldonya sekarang.", "buku-besar.lihat", "/buku-besar/mutasi"),
  panduan("tutup-buku", "Menutup buku", TUTUP_KATA, "Tutup buku dilakukan per tahun, tidak per bulan. Tekan Ajukan tutup tahun. Tahun yang sudah ditutup terkunci dan baru bisa diisi lagi sesudah Pemilik menyetujui pembukaannya.", ["buku-besar.lihat"], [
    { teks: "Periksa status tahunnya. Kalau perlu ditutup, tekan Ajukan tutup tahun.", rute: "/buku-besar/tutup-buku", penanda: "main table" },
  ], "perubahan-owner.setujui"),
  panduan("tutup-buku-langsung", "Menutup buku", TUTUP_KATA, "Tutup buku dilakukan per tahun, tidak per bulan, dan berlaku untuk semua perusahaan. Periksa pratinjaunya, lalu tekan Tutup tahun. Tahun yang sudah ditutup terkunci sampai dibuka kembali di halaman yang sama.", ["buku-besar.lihat", "perubahan-owner.setujui"], [
    { teks: "Periksa status tahunnya. Kalau perlu ditutup, tekan Tutup tahun.", rute: "/buku-besar/tutup-buku", penanda: "main table" },
  ]),
  topik("neraca-saldo", "Memeriksa neraca saldo", "neraca saldo laporan debit kredit seimbang", "Pilih periodenya, lalu tekan Tampilkan. Jumlah debit dan kredit harus sama.", "buku-besar.lihat", "/buku-besar/neraca-saldo"),
  topik("pendapatan", "Ringkasan pendapatan", "pendapatan omzet penjualan bulan laporan per pelanggan layanan", "Ringkasan Pendapatan menampilkan pendapatan per pelanggan dan per jenis layanan. Pilih basis kas atau basis faktur, lalu periodenya.", "buku-besar.lihat", "/laporan/pendapatan"),
  topik("perubahan-modal", "Laporan perubahan modal", "perubahan modal ekuitas laporan", "Pilih periodenya untuk melihat perubahan ekuitas dan mutasi akun modal.", "buku-besar.lihat", "/laporan/perubahan-modal"),
  topik("lap-prive", "Laporan prive", "laporan prive rekap pengambilan per pemilik", "Laporan Prive merangkum pengambilan pribadi per pemilik dalam periode yang dipilih.", "buku-besar.lihat", "/laporan/prive"),
  topik("pajak", "Ringkasan pajak dan SPT", "pajak spt ppn pph final lapor bulan", "Pajak & SPT merangkum omzet, PPN, PPh 23, dan PPh Final per bulan untuk tiap perusahaan. Cara pakainya untuk SPT ada di halaman itu.", "buku-besar.lihat", "/buku-besar/pajak"),
  topik("rekon-bank", "Mencocokkan mutasi bank", "rekonsiliasi bank kas rekening cocok saldo cocokkan mutasi", "Pilih akun kas atau bank dan periodenya, lalu tekan Cocokkan otomatis. Mutasi rekeningnya harus diimpor lebih dulu.", "rekonsiliasi.lihat", "/rekonsiliasi/kas-bank"),
  topik("impor-mutasi", "Mengimpor mutasi rekening", "impor unggah mutasi rekeningkoran bank csv bca mandiri", "Pilih akun banknya, pilih berkas mutasi, lalu tekan Baca berkas. Baris yang sudah pernah diimpor tidak masuk dua kali.", "rekonsiliasi.tulis", "/rekonsiliasi/mutasi"),
  panduan("aset", "Mencatat aset tetap", "aset tetap tambah daftar kantor laptop kendaraan peralatan", "Buka Daftar Aset, lalu tekan Aset Baru. Isi harga perolehan, tanggal, dan umur manfaatnya.", ["aset.lihat", "aset.buat"], [
    { teks: "Tekan Aset Baru.", rute: "/aset-tetap", penanda: "main a[href='/aset-tetap/baru']" },
    { teks: "Isi datanya, lalu simpan.", rute: "/aset-tetap", pola: "/aset-tetap/baru" },
  ]),
  topik("penyusutan", "Menghitung penyusutan aset", "penyusutan aset hitung jalankan bulan", "Pilih bulannya, lalu tekan Jalankan Penyusutan. Periode diproses berurutan mulai bulan perolehan, dan jurnalnya dibuat otomatis.", "penyusutan.buat", "/aset-tetap/penyusutan"),
  topik("proyek", "Menambah atau mengubah proyek dan event", "proyek event tambah ubah tanggal jadwal daftar semua lihat", "Daftar event ada di Proyek & Event. Event baru, tanggal, dan datanya diisi di Data Induk, menu Proyek, lewat tombol Tambah Proyek atau baris proyeknya.", "data-induk.tulis", "/data-induk/proyek"),
  topik("berkas", "Mengunggah dan mencari berkas", "berkas file unggah lampiran folder kontrak foto dokumen faktur simpan cari", "Buka Berkas, lalu tekan Unggah berkas. Berkas milik satu dokumen lebih baik diunggah di bagian Lampiran pada halaman dokumennya.", "berkas.lihat", "/berkas"),
  panduan("ubah-dokumen", "Mengubah penawaran", "ubah penawaran dokumen salah harga jumlah nominal dibuat draf", "Penawaran yang masih Draf bisa diubah lewat tombol Ubah di halaman penawarannya. Sesudah dikonversi ke pesanan, tombol itu tidak ada lagi.", ["penawaran.lihat", "penawaran.ubah"], [
    { teks: "Tekan nomor penawaran yang mau diubah.", rute: PENAWARAN, penanda: "main table" },
    { teks: "Tekan Ubah. Tombolnya hanya ada selama penawaran masih Draf.", rute: PENAWARAN, pola: `${PENAWARAN}/:id`, penanda: "main a[href$='/ubah']" },
  ]),
  panduan("ubah-faktur", "Membetulkan atau menghapus faktur penjualan", "ubah hapus faktur dokumen salah harga jumlah nominal total tanggal pajak jual pelanggan", "Harga di faktur penjualan mengikuti pesanannya, dan pesanan mengikuti penawaran. Jadi kalau harganya salah, faktur dan pesanan dihapus dulu, harga dibetulkan di penawaran, lalu dokumennya dibuat ulang. Kalau yang salah hanya kuantitas, jatuh tempo, atau diskon, cukup hapus fakturnya lalu tekan Fakturkan lagi di pesanannya. Cara ini membalik jurnalnya, dan nomor dokumen yang dihapus bisa terpakai lagi. Kalau faktur sudah dikirim ke klien atau sudah dibayar, tanyakan ke Owner sebelum menghapus apa pun.", ["faktur.lihat", "faktur.hapus", "faktur.buat", "penerimaan.hapus", "pengiriman.hapus", "uang-muka.hapus", "pesanan.hapus", "penawaran.ubah"], [
    { teks: "Kalau faktur itu sudah punya penerimaan, tanyakan ke Owner dulu. Bila disetujui, tekan Hapus di baris penerimaannya. Kalau belum ada penerimaan, lanjut.", rute: PENERIMAAN, penanda: "main table button.tombol-tautan-bahaya", semua: true },
    { teks: "Cari faktur yang salah, lalu tekan Hapus di baris itu. Uang muka yang terpakai kembali ke pesanannya. Kalau ditolak, pesannya menyebut dokumen yang harus dihapus lebih dulu, misalnya retur.", rute: FAKTUR, penanda: "main table button.tombol-tautan-bahaya", semua: true },
    { teks: "Kalau harganya yang salah dan pesanannya punya surat jalan, tekan Hapus di surat jalan itu. Stoknya kembali ke gudang.", rute: SURAT_JALAN, penanda: "main table button.tombol-tautan-bahaya", semua: true },
    { teks: "Kalau pesanannya punya uang muka, catat jumlah, tanggal, dan rekeningnya dulu, lalu tekan Hapus di uang muka itu.", rute: UANG_MUKA, penanda: "main table button.tombol-tautan-bahaya", semua: true },
    { teks: "Tekan Hapus di pesanannya. Penawaran asalnya kembali menjadi Draf. Pesanan yang dibuat tanpa penawaran dibuat ulang lewat Pesanan Baru.", rute: PESANAN, penanda: "main table button.tombol-tautan-bahaya", semua: true },
    { teks: "Tekan nomor penawarannya, tekan Ubah, betulkan harganya, simpan, lalu tekan Konversi ke Pesanan.", rute: PENAWARAN, penanda: "main table" },
    { teks: "Di pesanan yang baru, catat lagi uang muka dan surat jalan yang tadi dihapus, lalu tekan Fakturkan.", rute: PESANAN, penanda: "main table a[href^='/penjualan/faktur/baru'], main table", semua: true },
    { teks: "Periksa total faktur barunya, lalu tekan Ajukan supaya disetujui. Sesudah itu catat lagi penerimaannya bila tadi dihapus.", rute: FAKTUR, penanda: "main table" },
  ]),
  panduan("batal-pesanan", "Membatalkan pesanan (DP hangus)", "batal pesanan event tidak jadi dp uang muka hangus pendapatan pelanggan aktifkan lagi", "Buka pesanannya, lalu tekan Batalkan pesanan. Sisa DP yang belum dipakai faktur menjadi pendapatan dan tidak dikembalikan ke pelanggan. Layarnya menyebut nomor dan jumlah DP itu sebelum kamu setuju. Pesanan yang masih punya faktur, surat jalan, atau tagihan termin yang belum dibayar ditolak, dan pesannya menyebut mana yang harus dibereskan dulu. Kalau keliru, tekan Aktifkan lagi di daftar Pembatalan Pesanan.", ["pesanan.lihat", "pembatalan-pesanan.buat"], [
    { teks: "Tekan nomor pesanan yang batal.", rute: PESANAN, penanda: "main table" },
    { teks: "Periksa isinya, lalu tekan Batalkan pesanan.", rute: PESANAN, pola: `${PESANAN}/:id`, penanda: "[data-leo='batalkan-pesanan']" },
    { teks: "Baca nomor dan jumlah DP yang menjadi pendapatan. Isi tanggal dan alasannya, centang persetujuannya, lalu tekan Batalkan Pesanan.", rute: PESANAN, pola: `${PESANAN}/:id/batal`, penanda: "#alasan" },
    { teks: "Pembatalannya ada di daftar ini. Tekan Aktifkan lagi kalau pesanannya ternyata jadi.", rute: "/penjualan/pembatalan", penanda: "main table" },
  ]),
  panduan("ubah-pesanan", "Membetulkan atau menghapus pesanan penjualan", "ubah hapus pesanan dokumen salah harga jumlah nominal jual pelanggan so", "Pesanan penjualan tidak bisa diubah langsung. Hapus pesanannya, penawaran asalnya kembali menjadi Draf, betulkan di penawaran, lalu konversi lagi. Pesanan yang sudah punya faktur, surat jalan, atau uang muka baru bisa dihapus sesudah semua dokumen itu dihapus, dan jurnalnya ikut dibalik. Kalau fakturnya sudah dikirim ke klien atau sudah ada uang yang masuk, tanyakan ke Owner dulu.", ["pesanan.lihat", "pesanan.hapus", "penawaran.ubah"], [
    { teks: "Cari pesanannya, lalu tekan Hapus di baris itu. Kalau ditolak, pesannya menyebut dokumen yang harus dihapus lebih dulu.", rute: PESANAN, penanda: "main table button.tombol-tautan-bahaya", semua: true },
    { teks: "Tekan nomor penawaran asalnya, tekan Ubah, betulkan isinya, simpan, lalu tekan Konversi ke Pesanan. Pesanan tanpa penawaran dibuat ulang lewat Pesanan Baru.", rute: PENAWARAN, penanda: "main table" },
  ]),
  panduan("ubah-po", "Membetulkan atau menghapus PO pembelian", "ubah hapus po pesanan beli dokumen salah harga jumlah nominal pemasok", "Pesanan pembelian tidak punya tombol Ubah. Hapus PO yang salah, lalu buat PO baru dengan isi yang benar. PO yang sudah punya terima barang atau faktur vendor baru bisa dihapus sesudah keduanya dihapus, dan jurnalnya ikut dibalik. Kalau vendor sudah dibayar, tanyakan ke Owner dulu.", ["pesanan-pembelian.lihat", "pesanan-pembelian.hapus", "pesanan-pembelian.buat"], [
    { teks: "Cari PO yang salah, lalu tekan Hapus di baris itu. Kalau ditolak, pesannya menyebut dokumen yang harus dihapus lebih dulu.", rute: PO, penanda: "main table button.tombol-tautan-bahaya", semua: true },
    { teks: "Buat PO baru: pilih perusahaan, pemasok, dan event, isi barang dengan harga yang benar, lalu tekan Simpan Pesanan.", rute: `${PO}/baru`, penanda: "#pemasokId" },
  ]),
  panduan("ubah-faktur-beli", "Membetulkan atau menghapus faktur pembelian", "ubah hapus faktur beli pemasok dokumen salah harga jumlah nominal total tagih", "Harga di faktur pembelian mengikuti pesanan pembeliannya (PO) dan tidak bisa diketik di formulir faktur. Jadi kalau harganya salah, faktur, terima barang, dan PO dihapus dulu, lalu dibuat ulang dengan harga yang benar. Kalau yang salah hanya kuantitas, cukup hapus fakturnya lalu tekan Fakturkan lagi di PO-nya. Cara ini membalik jurnalnya, dan nomor dokumen yang dihapus bisa terpakai lagi. Kalau vendor sudah dibayar, tanyakan ke Owner sebelum menghapus apa pun.", ["faktur-pembelian.lihat", "faktur-pembelian.hapus", "faktur-pembelian.buat", "pembayaran.hapus", "penerimaan-barang.hapus", "pesanan-pembelian.hapus", "pesanan-pembelian.buat"], [
    { teks: "Kalau faktur itu sudah dibayar, tanyakan ke Owner dulu. Bila disetujui, tekan Hapus di baris pembayarannya. Kalau belum dibayar, lanjut.", rute: BAYAR_VENDOR, penanda: "main table button.tombol-tautan-bahaya", semua: true },
    { teks: "Cari faktur vendor yang salah, lalu tekan Hapus di baris itu.", rute: FAKTUR_BELI, penanda: "main table button.tombol-tautan-bahaya", semua: true },
    { teks: "Kalau harganya yang salah dan barangnya sudah diterima, tekan Hapus di terima barangnya. Ini ditolak bila barangnya sudah keluar lagi dari gudang.", rute: TERIMA_BARANG, penanda: "main table button.tombol-tautan-bahaya", semua: true },
    { teks: "Tekan Hapus di PO-nya.", rute: PO, penanda: "main table button.tombol-tautan-bahaya", semua: true },
    { teks: "Buat PO baru dengan harga yang benar, lalu tekan Simpan Pesanan.", rute: `${PO}/baru`, penanda: "#pemasokId" },
    { teks: "Di PO yang baru, catat lagi terima barangnya, lalu tekan Fakturkan.", rute: PO, penanda: "main table" },
    { teks: "Periksa total faktur barunya, lalu tekan Ajukan supaya disetujui. Sesudah itu catat lagi pembayarannya bila tadi dihapus.", rute: FAKTUR_BELI, penanda: "main table" },
  ]),
  topik("gaji", "Memproses gaji dan honor kru", "gaji kru honor event bayar transfer", "Buka Penggajian. Gaji bulanan dibuat satu dokumen per periode, dan Honor Event satu dokumen per proyek dari rekap absen.", "penggajian.lihat", "/sdm/penggajian"),
  { ...topik("gaji-tertutup", "Gaji dan honor kru", "gaji kru honor event bayar transfer", "Gaji dan honor kru diproses Superadmin atau Pemilik, jadi menunya tidak tampil di peranmu. Sampaikan datanya ke mereka.", null, "/"), kecuali: "penggajian.lihat" },
  panduan("hapus-penawaran", "Menghapus penawaran", "hapus penawaran dokumen salah", "Tekan Hapus di baris penawarannya. Penawaran yang sudah menjadi pesanan tidak bisa dihapus sebelum pesanannya dihapus. Kalau hanya isinya yang salah, penawaran Draf cukup diubah lewat tombol Ubah.", ["penawaran.lihat", "penawaran.hapus"], [{ teks: "Cari penawarannya, lalu tekan Hapus di baris itu.", rute: PENAWARAN, penanda: "main table button.tombol-tautan-bahaya", semua: true }]),
  panduan("hapus-dp", "Menghapus DP pelanggan yang salah catat", "hapus ubah dp pelanggan dokumen salah jumlah nominal", "Uang muka tidak punya tombol Ubah. Hapus catatannya, lalu catat lagi dari pesanannya. Uang muka yang sudah dipakai faktur baru bisa dihapus sesudah fakturnya dihapus. Jurnalnya ikut dibalik, jadi pakai ini hanya untuk salah catat. Kalau pesanannya batal, pakai Batalkan pesanan di halaman pesanannya. Kalau uangnya memang sudah masuk, tanyakan ke Owner dulu.", ["uang-muka.lihat", "uang-muka.hapus"], [{ teks: "Cari uang mukanya, lalu tekan Hapus di baris itu.", rute: UANG_MUKA, penanda: "main table button.tombol-tautan-bahaya", semua: true }]),
  panduan("hapus-penerimaan", "Menghapus pembayaran pelanggan salah catat", "hapus ubah penerimaan bayar lunas pelanggan dokumen salah jumlah nominal kwitansi", "Penerimaan tidak punya tombol Ubah. Hapus catatannya, lalu catat lagi lewat Terima Bayar di fakturnya. Jurnalnya ikut dibalik dan sisa faktur kembali seperti sebelum dibayar, jadi pakai ini hanya untuk salah catat. Kalau kwitansinya sudah dikirim ke klien, tanyakan ke Owner dulu.", ["penerimaan.lihat", "penerimaan.hapus"], [{ teks: "Cari penerimaannya, lalu tekan Hapus di baris itu.", rute: PENERIMAAN, penanda: "main table button.tombol-tautan-bahaya", semua: true }]),
  panduan("hapus-surat-jalan", "Menghapus surat jalan", "hapus ubah suratjalan kirim dokumen salah", "Tekan Hapus di baris surat jalannya. Stok kembali ke gudang dan jurnalnya dibalik. Kalau pesanannya sudah difakturkan sesudah surat jalan itu, fakturnya harus dihapus dulu.", ["pengiriman.lihat", "pengiriman.hapus"], [{ teks: "Cari surat jalannya, lalu tekan Hapus di baris itu.", rute: SURAT_JALAN, penanda: "main table button.tombol-tautan-bahaya", semua: true }]),
  panduan("hapus-bayar-vendor", "Menghapus pembayaran vendor salah catat", "hapus ubah bayar lunas transfer pemasok dokumen salah jumlah nominal", "Pembayaran ke vendor tidak punya tombol Ubah. Hapus catatannya, lalu catat lagi lewat tombol Bayar di faktur pembeliannya. Jurnalnya ikut dibalik dan utangnya kembali seperti sebelum dibayar, jadi pakai ini hanya untuk salah catat. Kalau uangnya sudah terkirim ke rekening yang salah, tanyakan ke Owner.", ["pembayaran.lihat", "pembayaran.hapus"], [{ teks: "Cari pembayarannya, lalu tekan Hapus di baris itu.", rute: BAYAR_VENDOR, penanda: "main table button.tombol-tautan-bahaya", semua: true }]),
  panduan("hapus-terima-barang", "Menghapus terima barang dari vendor", "hapus ubah penerimaan barang pemasok dokumen salah jumlah", "Tekan Hapus di baris terima barangnya. Stoknya keluar lagi dari gudang dan jurnalnya dibalik. Ini ditolak bila barangnya sudah dipakai atau dikirim sehingga stoknya tidak cukup.", ["penerimaan-barang.lihat", "penerimaan-barang.hapus"], [{ teks: "Cari terima barangnya, lalu tekan Hapus di baris itu.", rute: TERIMA_BARANG, penanda: "main table button.tombol-tautan-bahaya", semua: true }]),
  panduan("hapus-kas-keluar", "Menghapus kas keluar yang salah catat", "hapus ubah kas keluar biaya dokumen salah jumlah nominal", "Kas keluar tidak punya tombol Ubah. Hapus catatannya, lalu catat lagi dengan isi yang benar. Kalau sudah disetujui, jurnalnya ikut dibalik.", ["kas-keluar.lihat", "kas-keluar.hapus"], [{ teks: "Cari dokumennya di daftar, lalu tekan Hapus di baris itu.", rute: "/kas-bank/keluar", penanda: "main table button.tombol-tautan-bahaya", semua: true }]),
  panduan("hapus-kas-masuk", "Menghapus kas masuk yang salah catat", "hapus ubah kas masuk dokumen salah jumlah nominal", "Kas masuk tidak punya tombol Ubah. Hapus catatannya, lalu catat lagi dengan isi yang benar. Kalau sudah disetujui, jurnalnya ikut dibalik.", ["kas-masuk.lihat", "kas-masuk.hapus"], [{ teks: "Cari dokumennya di daftar, lalu tekan Hapus di baris itu.", rute: "/kas-bank/masuk", penanda: "main table button.tombol-tautan-bahaya", semua: true }]),
  topik("kru-event", "Memasukkan kru ke event", "kru proyek tambah tugas jadwal", "Produksia belum punya menu untuk memasukkan kru ke event. Data kehadiran kru per event datang dari aplikasi absen, lalu dipakai untuk Honor Event. Tanyakan ke Owner siapa yang mengatur kru di aplikasi absen.", "proyek.lihat", "/proyek"),
  { ...topik("hapus-dokumen", "Menghapus dokumen jenis lain", "hapus dokumen transaksi salah retur", "Buka daftar dokumennya lewat menu, lalu tekan Hapus di baris dokumen itu. Kalau dokumennya punya dokumen lanjutan, pesannya menyebut yang harus dihapus lebih dulu. Stok dan jurnal ikut dibalik, jadi tanyakan ke Owner bila dokumennya sudah dikirim ke luar atau menyangkut uang yang sudah berpindah.", null, "/"), hak: ["penawaran.hapus", "pesanan.hapus", "faktur.hapus"] },
  topik("notifikasi", "Melihat notifikasi", "notifikasi notif lonceng pemberitahuan pesan", "Tekan gambar lonceng di bagian atas untuk notifikasi terbaru, atau buka halaman Notifikasi untuk semuanya.", null, "/notifikasi"),
  topik("log", "Melihat riwayat perubahan", "log aktivitas riwayat perubahan ubah hapus data", "Log Aktivitas mencatat siapa mengubah apa dan kapan. Saring menurut modul, pengguna, atau tanggal.", "log-aktivitas.lihat", "/pengaturan/log-aktivitas"),
  topik("akun", "Melihat bagan akun", "bagan akun daftar kode coa biaya tambah", "Bagan Akun berisi semua akun pembukuan. Cari nama atau kodenya di halaman ini. Menambah akun hanya bisa oleh peran yang mengelola pembukuan.", "data-induk.lihat", "/data-induk/akun"),
  topik("pemetaan", "Mengatur pemetaan akun", "pemetaan akun otomatis jurnal", "Pemetaan Akun menentukan akun yang dipakai jurnal otomatis. Perubahannya memengaruhi jurnal berikutnya, jadi pastikan dulu dengan bagian pembukuan.", "pemetaan.tulis", "/pengaturan/pemetaan-akun"),
  topik("kategori-anggaran", "Mengatur kategori biaya proyek", "kategori anggaran proyek biaya tambah", "Halaman ini mengatur nama kategori biaya proyek dan akun bebannya. Tekan Tambah kategori untuk yang baru.", "kategori-anggaran.ubah", "/pengaturan/kategori-anggaran"),
  topik("dashboard", "Membaca Dashboard", "dashboard beranda halaman depan utama grafik ringkasan hari", "Dashboard menampilkan ringkasan, tugas, dan pintasan sesuai peranmu.", null, "/"),
  topik("ganti-perusahaan", "Mengganti perusahaan yang ditampilkan", "ubah pindah perusahaan lingkup semua gabungan", "Tekan nama perusahaan di bagian atas menu samping, lalu pilih perusahaannya. Pilihan gabungan semua perusahaan tampil kalau peranmu berhak. Di HP, buka menunya lebih dulu.", null, "/"),
  topik("keluar", "Keluar dari aplikasi", "keluar logout aplikasi akun", "Tekan namamu di pojok kanan atas, lalu tekan Keluar.", null, "/profil"),
  topik("cari-dokumen", "Mencari menu atau dokumen", "cari nomor dokumen transaksi lama faktur menu apa data", "Nomor dokumen, pelanggan, atau berkas dicari lewat kotak cari di bagian atas. Untuk mencari menu, tulis namanya di sini, misalnya neraca atau gudang.", null, "/"),
  topik("sandi", "Mengganti kata sandi", "password sandi profil lupa akun ubah", "Ganti kata sandi dari Profil. Kalau lupa, tekan Lupa kata sandi di halaman masuk, lalu minta tautan barunya ke Superadmin atau Pemilik.", null, "/profil"),
];

const DARI_PELANGGAN: ArahUang = { arah: "masuk", pihak: "pelanggan" }, KE_PEMASOK: ArahUang = { arah: "keluar", pihak: "pemasok" };
const ARAH: Record<string, ArahUang> = {
  dp: DARI_PELANGGAN, penerimaan: DARI_PELANGGAN, piutang: DARI_PELANGGAN, faktur: DARI_PELANGGAN, "pdf-kwitansi": DARI_PELANGGAN,
  "menu:/penjualan/uang-muka": DARI_PELANGGAN, "menu:/penjualan/penerimaan": DARI_PELANGGAN,
  "dp-vendor": KE_PEMASOK, "bayar-vendor": KE_PEMASOK, "faktur-beli": KE_PEMASOK, hutang: KE_PEMASOK, beli: KE_PEMASOK, "menu:/pembelian/pembayaran": KE_PEMASOK,
  "refund-dp": { arah: "keluar", pihak: "pelanggan" }, "menu:/penjualan/pengembalian": { arah: "keluar", pihak: "pelanggan" }, "menu:/pembelian/pengembalian": { arah: "masuk", pihak: "pemasok" },
  gaji: { arah: "keluar", pihak: "kru" }, "gaji-tertutup": { arah: "keluar", pihak: "kru" },
  kas: { arah: "keluar" }, prive: { arah: "keluar" }, "kas-masuk": { arah: "masuk" },
};

const JUDUL: Record<string, string> = {
  dp: "Uang masuk dari pelanggan: DP atau termin",
  penerimaan: "Uang masuk dari pelanggan: bayar faktur",
  "bayar-vendor": "Uang keluar ke vendor: bayar faktur pembelian",
  "dp-vendor": "Uang keluar ke vendor: DP atau termin",
  "refund-dp": "Uang keluar ke pelanggan: pengembalian",
  "kas-masuk": "Kas masuk lain, selain pembayaran pelanggan",
  kas: "Kas keluar lain, misalnya biaya operasional",
};

export function topikUntuk(pengguna: PenggunaSesi): TopikLeo[] {
  const milik = TOPIK_LEO
    .filter((t) => t.hak.every((h) => punyaHak(pengguna, h)) && !(t.kecuali && punyaHak(pengguna, t.kecuali)) && (!t.harga || bolehLihatHarga(pengguna)))
    .map(({ id, tanya, kata, jawab, langkah }) => ({ id, tanya: JUDUL[id] ?? tanya, ...(JUDUL[id] ? { cari: tanya } : {}), kata, jawab, langkah, ...(ARAH[id] ? { uang: ARAH[id] } : {}) }));
  const punyaPanduan = new Set(milik.flatMap((t) => t.langkah.flatMap((l) => [l.rute, (l.pola ?? "").replace(/\/(baru|:id)$/, "")])));
  const menu = menuBagian(pengguna).bagian.flatMap((b) => b.grup.flatMap((g) => g.tautan.map((m) => ({ ...m, grup: g.judul }))));
  return [...milik, ...menu.filter((m) => !punyaPanduan.has(m.href)).map((m) => {
    const jawab = `Halaman ${m.label} ada di menu ${m.grup}. Aku belum punya panduan rincinya, tetapi bisa membukakan halamannya.`;
    return { id: `menu:${m.href}`, tanya: `Membuka ${m.label}`, kata: `${m.label} ${m.grup}`, jawab, langkah: [{ teks: jawab, rute: m.href }], ...(ARAH[`menu:${m.href}`] ? { uang: ARAH[`menu:${m.href}`] } : {}) };
  })];
}
