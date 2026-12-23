import { punyaHak, type Hak, type PenggunaSesi } from "@/lib/hakAkses";
import type { LangkahLeo, TopikLeo } from "@/lib/leoCari";

/** `hak`: semuanya wajib dimiliki. `kecuali`: pemegang hak itu tidak ditawari topiknya karena tombolnya berbeda. */
type TopikBerhak = TopikLeo & { hak: Hak[]; kecuali?: Hak };

const topik = (id: string, tanya: string, kata: string, jawab: string, hak: Hak | null, rute: string): TopikBerhak => ({
  id, tanya, kata, jawab, hak: hak ? [hak] : [], langkah: [{ teks: jawab, rute }],
});
const panduan = (id: string, tanya: string, kata: string, jawab: string, hak: Hak[], langkah: LangkahLeo[], kecuali?: Hak): TopikBerhak => ({
  id, tanya, kata, jawab, hak, langkah, kecuali,
});

const PINJAM = "/persediaan/peminjaman", PENAWARAN = "/penjualan/penawaran", PESANAN = "/penjualan/pesanan", UANG_MUKA = "/penjualan/uang-muka";
const FAKTUR = "/penjualan/faktur", PENERIMAAN = "/penjualan/penerimaan", PEMASOK = "/data-induk/pemasok", ACUAN = "/proyek/acuan-event";

/**
 * Panduan Produksia (bab 4, 7, 12, 15, 16, vendor, dan Acuan RAB). Tidak memuat angka, identitas klien, atau isi
 * dokumen. Leo hanya mengarahkan dan tidak menyimpan apa pun. Topik yang menyentuh margin atau NET wajib menuntut hak
 * yang hanya dimiliki Superadmin dan Pemilik. skrip/uji-leo-target.ts memeriksa alamat, penanda, dan aturan itu.
 */
export const TOPIK_LEO: TopikBerhak[] = [
  panduan("pinjam", "Cara meminjam barang", "pinjam peminjaman loading out bawa event", "Isi pengambil, barang, dan foto bukti, lalu tekan Catat. Peminjaman tersimpan sebagai draf. Tekan Ajukan supaya diperiksa Gudang.", ["peminjaman.buat"], [
    { teks: "Buka formulir Ajukan pinjam. Pilih gudang bila tersedia lebih dari satu.", rute: PINJAM, penanda: "[data-leo='pinjam']" },
    { teks: "Isi nama pengambil, nomor telepon, proyek, dan rencana kembali.", rute: PINJAM, penanda: "#namaPengambil" },
    { teks: "Pilih barang fisik dan jumlahnya. Jumlah harus tersedia di gudang.", rute: PINJAM, penanda: "#barang-pinjam-0, main select[aria-label='Barang baris 1']" },
    { teks: "Unggah foto barang keluar. Periksa isian, tekan Catat, lalu tekan Ajukan di daftar Menunggu persetujuan.", rute: PINJAM, penanda: "[data-leo='foto-pinjam']" },
  ]),
  panduan("penawaran", "Membuat penawaran", "proposal penawaran quotation buat harga klien", "Buat penawaran dari menu Penawaran: pilih perusahaan, pelanggan, dan event, lalu isi barang atau jasanya. Periksa harga dan ketentuan sebelum menyimpan.", ["penawaran.buat"], [
    { teks: "Buka daftar Penawaran, lalu tekan Penawaran Baru.", rute: PENAWARAN, penanda: "main a[href='/penjualan/penawaran/baru']" },
    { teks: "Pilih perusahaan penerbit bila diminta, lalu pilih pelanggan.", rute: `${PENAWARAN}/baru`, penanda: "[data-leo='pilih-perusahaan'], #pelangganId" },
    { teks: "Pilih Proyek / Event supaya biaya dan pendapatannya terbaca per event.", rute: `${PENAWARAN}/baru`, penanda: "[data-leo='pilih-perusahaan'], #proyekId" },
    { teks: "Isi barang atau jasa, jumlah, dan harganya. Pakai mode Event bila dihitung qty kali freq.", rute: `${PENAWARAN}/baru`, penanda: "[data-leo='pilih-perusahaan'], [data-leo='baris-dokumen']" },
    { teks: "Periksa ringkasan nilai, lalu tekan Simpan Penawaran. Baca sekali lagi di kotak pemeriksaan yang muncul, lalu simpan.", rute: `${PENAWARAN}/baru`, penanda: "[data-leo='pilih-perusahaan'], [data-leo='simpan-dokumen']" },
    { teks: "Penawaran yang tersimpan ada di daftar. Tekan nomornya untuk mengunduh PDF atau mengisi status klien.", rute: PENAWARAN, penanda: "main table" },
  ]),
  panduan("pesanan", "Penawaran menjadi pesanan", "ubah jadi pesanan kontrak order konversi deal", "Buka penawaran yang diterima klien, lalu tekan Konversi ke Pesanan. Barang, harga, dan eventnya ikut terbawa.", ["penawaran.lihat", "pesanan.buat"], [
    { teks: "Tekan nomor penawaran yang sudah diterima klien.", rute: PENAWARAN, penanda: "main table" },
    { teks: "Periksa isinya, lalu tekan Konversi ke Pesanan. Penawaran yang sudah dikonversi tidak menampilkan tombol ini lagi.", rute: PENAWARAN, pola: `${PENAWARAN}/:id`, penanda: "[data-leo='konversi-pesanan']" },
    { teks: "Pesanan baru muncul di daftar Pesanan. Dari sini kamu bisa mencatat uang muka atau membuat faktur.", rute: PESANAN, penanda: "main table" },
  ]),
  panduan("dp", "Mencatat uang muka", "dp uang muka termin bayar awal", "Catat uang muka dari baris pesanannya di daftar Pesanan. Uang muka belum menjadi pendapatan sampai dipakai di faktur.", ["pesanan.lihat", "uang-muka.buat"], [
    { teks: "Cari pesanannya, lalu tekan Uang Muka di baris itu.", rute: PESANAN, penanda: "main table a[href^='/penjualan/uang-muka/baru']", semua: true },
    { teks: "Pilih rekening yang menerima uangnya. Kalau pesanan punya rencana termin, pilih juga terminnya.", rute: PESANAN, pola: `${UANG_MUKA}/baru`, penanda: "#akunId" },
    { teks: "Isi jumlah yang benar-benar diterima.", rute: PESANAN, pola: `${UANG_MUKA}/baru`, penanda: "#jumlah" },
    { teks: "Periksa sekali lagi, lalu tekan Catat Uang Muka.", rute: PESANAN, pola: `${UANG_MUKA}/baru`, penanda: "[data-leo='simpan-dokumen']" },
    { teks: "Uang muka yang tercatat ada di daftar ini. Nanti dipakai saat membuat faktur.", rute: UANG_MUKA, penanda: "main table" },
  ]),
  panduan("faktur", "Membuat faktur penjualan", "invoice faktur tagihan fakturkan", "Faktur dibuat dari pesanan. Periksa pajak dan uang muka yang dipakai, simpan, lalu ajukan supaya disetujui pengguna lain.", ["pesanan.lihat", "faktur.buat"], [
    { teks: "Cari pesanannya, lalu tekan Fakturkan di baris itu.", rute: PESANAN, penanda: "main table a[href^='/penjualan/faktur/baru']", semua: true },
    { teks: "Periksa tanggal, jatuh tempo, dan pelanggannya.", rute: PESANAN, pola: `${FAKTUR}/baru`, penanda: "#jatuhTempo" },
    { teks: "Periksa pajak dan total. Kalau pesanan punya uang muka, isi jumlah yang dipakai di bagian ini.", rute: PESANAN, pola: `${FAKTUR}/baru`, penanda: "[data-leo='ringkasan-faktur']" },
    { teks: "Tekan Terbitkan Faktur & Jurnal di bagian atas formulir.", rute: PESANAN, pola: `${FAKTUR}/baru`, penanda: "[data-leo='simpan-faktur']" },
    { teks: "Faktur baru berstatus Draf. Tekan Ajukan, lalu pengguna lain yang berhak menyetujuinya.", rute: FAKTUR, penanda: "main table [data-leo='ajukan'], main table" },
  ]),
  panduan("penerimaan", "Mencatat pelunasan pelanggan", "pelunasan terima bayar penerimaan lunas cicil", "Pelunasan dicatat dari faktur yang sudah disetujui lewat tombol Terima Bayar. Pembayaran boleh dicicil. Isi potongan pajak bila ada.", ["faktur.lihat", "penerimaan.buat"], [
    { teks: "Cari fakturnya, lalu tekan Terima Bayar di baris itu. Tombolnya muncul sesudah faktur disetujui dan selama belum lunas.", rute: FAKTUR, penanda: "main table a[href^='/penjualan/penerimaan/baru']", semua: true },
    { teks: "Pilih rekening yang menerima uangnya.", rute: FAKTUR, pola: `${PENERIMAAN}/baru`, penanda: "#akunId" },
    { teks: "Isi jumlah yang diterima. Boleh kurang dari sisa tagihan kalau dicicil.", rute: FAKTUR, pola: `${PENERIMAAN}/baru`, penanda: "#jumlah" },
    { teks: "Periksa sekali lagi, lalu tekan Catat Penerimaan.", rute: FAKTUR, pola: `${PENERIMAAN}/baru`, penanda: "[data-leo='simpan-dokumen']" },
    { teks: "Penerimaan yang tercatat ada di daftar ini.", rute: PENERIMAAN, penanda: "main table" },
  ]),
  panduan("cari-vendor", "Mencari vendor per barang", "vendor pemasok supplier cari barang siapa sedia sewa led genset tenda sound", "Buka Barang per Pemasok, lalu ketik nama barangnya, misalnya LED atau genset. Yang tampil adalah pemasok yang pernah menyediakannya menurut RAB acara lama.", ["data-induk.lihat"], [
    { teks: "Ketik nama barang di kotak cari, lalu tekan Enter.", rute: `${PEMASOK}/barang`, penanda: "main input[name='q']" },
    { teks: "Hasilnya berisi barang dan pemasoknya. Daftar ini berasal dari rencana di RAB, jadi tanyakan lagi ketersediaannya ke vendor.", rute: `${PEMASOK}/barang`, penanda: "main table" },
  ]),
  panduan("tambah-vendor", "Menambah vendor", "vendor pemasok supplier tambah baru daftar", "Buka Pemasok, tekan Tambah Pemasok, lalu isi minimal namanya. Cari dulu supaya vendor yang sama tidak tercatat dua kali.", ["data-induk.lihat", "data-induk.tulis"], [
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
  panduan("ubah-vendor", "Mengubah data vendor", "vendor pemasok supplier ubah ganti edit telepon kontak", "Cari vendornya di halaman Pemasok, tekan Ubah, betulkan isiannya, lalu simpan.", ["data-induk.lihat", "data-induk.tulis"], [
    { teks: "Cari nama vendornya, lalu tekan Ubah di baris itu.", rute: PEMASOK, penanda: "main input[name='q']" },
    { teks: "Betulkan isian yang perlu.", rute: PEMASOK, pola: `${PEMASOK}/:id`, penanda: "#ubah-pemasok-nama" },
    { teks: "Tekan Simpan perubahan.", rute: PEMASOK, pola: `${PEMASOK}/:id`, penanda: "[data-leo='simpan-pemasok']" },
  ]),
  panduan("susun-acuan", "Menyusun Acuan RAB", "acuan rab rancangan anggaran susun event vendor timeline", "Buat rancangan dari RAB acara lama yang mirip. Barisnya disalin, lalu sesuaikan barang, jumlah, dan vendornya.", ["acuan-event.kelola"], [
    { teks: "Pilih jenis eventnya.", rute: ACUAN, penanda: "#jenis" },
    { teks: "Pilih RAB acara lama yang paling mirip sebagai contoh, atau mulai dari tabel kosong.", rute: ACUAN, penanda: "[data-panel='pilih-contoh'], #jenis" },
    { teks: "Isi nama rancangan, peserta, hari, titik, dan hari H kalau sudah ada.", rute: ACUAN, penanda: "#nama" },
    { teks: "Tekan Buat rancangan.", rute: ACUAN, penanda: "[data-leo='buat-rancangan']" },
    { teks: "Sesuaikan barang, jumlah, dan vendor di tabel. Timeline, ceklis, dan jumlah kru juga ada di halaman ini.", rute: ACUAN, pola: `${ACUAN}/:id`, penanda: "[data-panel='tabel-rab'], [data-panel='kebutuhan']" },
    { teks: "Tekan Simpan rancangan setiap selesai mengubah. Tombolnya aktif kalau ada perubahan.", rute: ACUAN, pola: `${ACUAN}/:id`, penanda: "[data-leo='simpan-rancangan']" },
  ]),
  panduan("ajukan-acuan", "Mengajukan rancangan ke Owner", "ajukan rancangan acuan rab owner pemilik setuju persetujuan", "Buka rancangannya, simpan semua perubahan, lalu tekan Ajukan ke owner. Selama diperiksa isinya terkunci, tetapi pengajuannya bisa kamu tarik kembali.", ["acuan-event.kelola"], [
    { teks: "Buka rancangan yang mau diajukan.", rute: ACUAN, penanda: "[data-leo='rancangan-tersimpan']" },
    { teks: "Tekan Ajukan ke owner di bagian ini. Kalau dikembalikan, catatan dari Owner juga muncul di sini. Betulkan, simpan, lalu ajukan lagi.", rute: ACUAN, pola: `${ACUAN}/:id`, penanda: "[data-panel='persetujuan']" },
  ], "grade-event.kelola"),
  panduan("lihat-acuan", "Yang terlihat sebelum dan sesudah rancangan disetujui", "harga jual acuan rab rancangan terlihat admin disetujui sebelum sesudah", "Sebelum Owner menetapkan harga, kamu melihat barang, jumlah, vendor, timeline, dan ceklis. Harga jual yang muncul sebelum disetujui masih sementara, jadi jangan dikirim ke klien. Sesudah disetujui, harga jual dan totalnya terkunci.", ["acuan-event.kelola"], [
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
  topik("kembali", "Mengembalikan barang", "kembali pengembalian loading in selisih hilang", "Buka bagian Sedang di luar pada halaman Peminjaman Barang. Isi jumlah kembali dan foto bukti, lalu tekan Ajukan kembali supaya dikonfirmasi Gudang. Pengembalian boleh bertahap.", "peminjaman.lihat", PINJAM),
  topik("rusak", "Melaporkan barang rusak", "rusak kerusakan kondisi", "Isi barang, jumlah, keterangan, dan foto di Laporan Kerusakan Barang, tekan Catat, lalu tekan Ajukan supaya diperiksa Gudang.", "kerusakan.buat", "/persediaan/kerusakan"),
  topik("stok", "Melihat stok tersedia", "stok tersedia gudang lokasi", "Kolom Tersedia adalah stok dikurangi barang di lokasi. Barang yang sedang dipinjam belum bisa dipinjamkan lagi.", "persediaan.lihat", "/persediaan"),
  topik("barang", "Menambah barang", "barang tambah baru fisik jasa", "Buka Barang & Jasa lalu tekan Tambah barang. Gudang hanya dapat menambah barang fisik tanpa harga. Kode barang diisi otomatis.", "stok-induk.tulis", "/data-induk/barang"),
  topik("kategori", "Mengatur kategori barang", "kategori kelompok gabung", "Kategori Barang & Jasa mengelompokkan barang dan jasa dalam satu daftar. Tombol yang muncul mengikuti hakmu.", "stok-induk.lihat", "/data-induk/kelompok-barang"),
  topik("pindah", "Memindah barang antar gudang", "pindah transfer gudang", "Tekan Pindah Barang Baru, pilih gudang asal dan tujuan yang berbeda, lalu barang dan jumlahnya. Pindah gudang tidak mengubah nilai persediaan.", "pindah-barang.buat", "/persediaan/pindah"),
  topik("penyesuaian", "Saldo awal dan opname", "saldo awal opname penyesuaian", "Penyesuaian Stok mencatat jumlah sesudah opname. Perubahan stok dan jurnalnya berlaku sesudah disetujui.", "penyesuaian.lihat", "/persediaan/penyesuaian"),
  topik("beli", "Mencatat pembelian", "beli pembelian vendor pemasok", "Urutannya pesanan pembelian, penerimaan barang, faktur pembelian, lalu pembayaran. Hubungkan event supaya biayanya masuk ke proyek itu.", "pesanan-pembelian.buat", "/pembelian/pesanan"),
  topik("kas", "Mencatat kas keluar", "kas keluar biaya beban", "Pilih rekening, akun beban, dan event yang sesuai, lalu tekan Catat Kas Keluar. Selama persetujuan menyala, dokumennya berstatus Draf sampai diajukan dan disetujui pengguna lain.", "kas-keluar.buat", "/kas-bank/keluar"),
  topik("prive", "Pengambilan uang pemilik", "prive pribadi ambil pemilik", "Gunakan Prive untuk pengambilan pribadi pemilik supaya tidak tercampur dengan beban operasional.", "prive.lihat", "/kas-bank/prive"),
  topik("laba", "Membaca laba rugi", "laba rugi kas akrual keuntungan", "Pilih periode dan proyek. Basis kas membaca uang yang masuk dan keluar dari operasi. Akrual membaca pendapatan dan beban dari pembukuan.", "buku-besar.lihat", "/buku-besar/laba-rugi"),
  topik("neraca", "Memeriksa neraca", "neraca aset kewajiban modal", "Pilih tanggal laporan. Total aset harus sama dengan kewajiban ditambah ekuitas. Kalau selisih, minta petugas pembukuan memeriksanya.", "buku-besar.lihat", "/buku-besar/neraca"),
  topik("piutang", "Tagihan yang belum lunas", "piutang pelanggan jatuh tempo", "Laporan Piutang menampilkan sisa faktur yang disetujui sesudah uang muka, penerimaan, potongan, dan retur.", "buku-besar.lihat", "/laporan/piutang"),
  topik("hutang", "Utang kepada pemasok", "hutang utang pemasok vendor", "Laporan Hutang menampilkan faktur pembelian yang belum lunas per pemasok beserta umur jatuh temponya.", "buku-besar.lihat", "/laporan/hutang"),
  topik("arus", "Membaca arus kas", "arus kas bank uang masuk keluar", "Laporan Arus Kas memisahkan operasi, investasi, dan pendanaan. Kas akhirnya harus cocok dengan saldo buku besar.", "buku-besar.lihat", "/buku-besar/arus-kas"),
  topik("lpj", "Laporan pertanggungjawaban event", "lpj rekonsiliasi event proyek", "Pilih event untuk membandingkan penawaran, pesanan, faktur, penerimaan, dan biayanya. Dokumen tanpa tanda event tidak masuk laporan event itu.", "rekonsiliasi.lihat", "/rekonsiliasi"),
  topik("setuju", "Mengajukan dan menyetujui dokumen", "persetujuan draf ajukan ditolak setujui", "Periksa draf, lalu tekan Ajukan. Yang menyetujui harus pengguna lain yang berhak. Dokumen yang ditolak diperbaiki sesuai catatan, lalu tekan Ajukan Ulang.", "faktur.lihat", "/persetujuan"),
  topik("target", "Mengatur target keuntungan", "target forecast proyeksi margin", "Pilih dasar laba proyek atau laba bersih perusahaan, lalu periodenya. Forecast adalah perkiraan dari data yang sudah dibukukan.", "target-keuangan.kelola", "/target-forecast"),
  topik("sandi", "Mengganti kata sandi", "password sandi profil lupa", "Ganti kata sandi dari Profil. Kalau lupa, tekan Lupa kata sandi di halaman masuk, lalu minta tautan barunya ke Superadmin, Pemilik, atau Admin.", null, "/profil"),
];

/** Topik yang boleh diterima pengguna ini, tanpa keterangan haknya. Dipanggil di server (layout aplikasi). */
export function topikUntuk(pengguna: PenggunaSesi): TopikLeo[] {
  return TOPIK_LEO
    .filter((t) => t.hak.every((h) => punyaHak(pengguna, h)) && !(t.kecuali && punyaHak(pengguna, t.kecuali)))
    .map(({ id, tanya, kata, jawab, langkah }) => ({ id, tanya, kata, jawab, langkah }));
}
