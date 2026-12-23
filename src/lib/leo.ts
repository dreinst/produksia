import { punyaHak, type Hak, type PenggunaSesi } from "@/lib/hakAkses";

export type LangkahLeo = { teks: string; rute: string; penanda?: string };
export type TopikLeo = { id: string; tanya: string; kata: string; jawab: string; hak: Hak | null; langkah: LangkahLeo[] };
const topik = (id: string, tanya: string, kata: string, jawab: string, hak: Hak | null, rute: string): TopikLeo => ({id,tanya,kata,jawab,hak,langkah:[{teks:jawab,rute}]});
/** Ringkasan panduan Produksia bab 4, 7, 12, 15, 16, disesuaikan dengan hak versi tahap 1.
 * Tidak memuat angka, identitas klien, atau data dokumen. Leo hanya memandu, tidak menyimpan transaksi. */
export const TOPIK_LEO: TopikLeo[] = [
  {id:"pinjam",tanya:"Cara meminjam barang",kata:"pinjam peminjaman loading out bawa event",jawab:"Isi pengambil, barang dan foto bukti. Simpan sebagai draf, kemudian ajukan agar diperiksa Gudang.",hak:"peminjaman.buat",langkah:[
    {teks:"Buka formulir Ajukan pinjam. Pilih gudang bila tersedia lebih dari satu.",rute:"/persediaan/peminjaman",penanda:"[data-leo='pinjam']"},
    {teks:"Isi nama pengambil, nomor telepon, proyek dan rencana kembali.",rute:"/persediaan/peminjaman",penanda:"#namaPengambil"},
    {teks:"Pilih barang fisik dan jumlahnya. Jumlah harus tersedia di gudang.",rute:"/persediaan/peminjaman",penanda:"#barang-pinjam-0"},
    {teks:"Unggah foto bukti barang keluar. Periksa isian, simpan draf lalu Ajukan pada daftar. Leo tidak menekan tombol simpan.",rute:"/persediaan/peminjaman",penanda:"[data-leo='foto-pinjam']"},
  ]},
  topik("kembali","Mengembalikan barang","kembali loading in selisih hilang","Buka dokumen peminjaman di daftar. Catat jumlah kembali dan foto bukti, lalu ajukan konfirmasi. Pengembalian boleh bertahap.","peminjaman.lihat","/persediaan/peminjaman"),
  topik("rusak","Melaporkan barang rusak","rusak kerusakan kondisi","Catat barang, jumlah, kondisi dan bukti pada Laporan Kerusakan Barang untuk diperiksa petugas.","kerusakan.lihat","/persediaan/kerusakan"),
  topik("stok","Melihat stok tersedia","stok tersedia gudang lokasi","Kolom Tersedia adalah stok dikurangi barang di lokasi. Barang yang sedang dipinjam belum bisa dipinjamkan lagi.","persediaan.lihat","/persediaan"),
  topik("barang","Menambah barang","barang tambah baru fisik jasa","Buka Barang lalu Tambah barang. Gudang hanya dapat menambah barang fisik tanpa harga. Kode barang diisi otomatis.","stok-induk.lihat","/data-induk/barang"),
  topik("kategori","Mengatur kategori barang","kategori kelompok gabung","Kategori Barang mengelompokkan barang dan jasa dalam satu daftar. Tindakan yang tersedia mengikuti hakmu.","stok-induk.lihat","/data-induk/kelompok-barang"),
  topik("pindah","Memindah barang antar gudang","pindah transfer gudang","Pilih gudang asal dan tujuan berbeda, lalu barang dan jumlah tersedia. Pindah gudang tidak mengubah nilai persediaan.","pindah-barang.lihat","/persediaan/pindah"),
  topik("penyesuaian","Saldo awal dan opname","saldo awal opname penyesuaian","Penyesuaian mencatat jumlah sesudah opname. Perubahan stok dan jurnal mengikuti persetujuan yang berlaku. Minta Admin atau Pemilik bila tidak punya akses.","penyesuaian.lihat","/persediaan/penyesuaian"),
  topik("penawaran","Membuat penawaran","proposal penawaran quotation","Buat penawaran, pilih pelanggan, perusahaan dan event, lalu barang atau jasa. Periksa harga dan ketentuan sebelum simpan.","penawaran.buat","/penjualan/penawaran"),
  topik("pesanan","Penawaran menjadi pesanan","pesanan kontrak order","Buka penawaran yang diterima lalu konversikan ke pesanan. Gunakan proyek yang sama agar laporan event tersambung.","pesanan.lihat","/penjualan/pesanan"),
  topik("dp","Mencatat uang muka","dp uang muka termin","Catat uang muka dari pesanan. DP belum menjadi pendapatan akrual sampai dialokasikan sesuai faktur.","uang-muka.lihat","/penjualan/uang-muka"),
  topik("faktur","Membuat faktur penjualan","invoice faktur tagihan","Buat faktur dari pesanan ketika jasa telah selesai. Periksa event, pajak dan uang muka yang dipakai.","faktur.lihat","/penjualan/faktur"),
  topik("penerimaan","Mencatat pelunasan pelanggan","pelunasan terima bayar penerimaan","Pilih faktur dan catat penerimaan aktual beserta rekening. Pembayaran boleh dicicil; periksa potongan pajak bila ada.","penerimaan.lihat","/penjualan/penerimaan"),
  topik("beli","Mencatat pembelian","vendor beli pembelian pemasok","Alur pembelian: pesanan, penerimaan barang, faktur, pembayaran. Hubungkan event untuk biaya proyek.","pesanan-pembelian.lihat","/pembelian/pesanan"),
  topik("kas","Mencatat kas keluar","kas keluar biaya beban","Pilih rekening, akun beban dan event yang sesuai. Periksa ringkasan sebelum menyimpan atau mengajukan persetujuan.","kas-keluar.lihat","/kas-bank/keluar"),
  topik("prive","Pengambilan uang pemilik","prive pribadi ambil pemilik","Gunakan Prive untuk pengambilan pribadi pemilik agar tidak tercampur dengan beban operasional.","prive.lihat","/kas-bank/prive"),
  topik("laba","Membaca laba rugi","laba rugi kas akrual keuntungan","Pilih periode dan event. Basis kas membaca arus operasi; akrual membaca pendapatan dan beban dari pembukuan.","buku-besar.lihat","/buku-besar/laba-rugi"),
  topik("neraca","Memeriksa neraca","neraca aset kewajiban modal","Pilih tanggal laporan. Total aset harus sama dengan kewajiban ditambah ekuitas. Selisih perlu diperiksa oleh petugas pembukuan.","buku-besar.lihat","/buku-besar/neraca"),
  topik("piutang","Tagihan yang belum lunas","piutang pelanggan jatuh tempo","Laporan Piutang menampilkan sisa faktur yang disetujui setelah uang muka, penerimaan, potongan dan retur.","buku-besar.lihat","/laporan/piutang"),
  topik("hutang","Utang kepada pemasok","hutang utang pemasok vendor","Laporan Hutang menampilkan faktur pembelian tersisa per pemasok dan umur jatuh temponya.","buku-besar.lihat","/laporan/hutang"),
  topik("arus","Membaca arus kas","arus kas bank uang masuk keluar","Laporan Arus Kas memisahkan operasi, investasi dan pendanaan. Kas akhir harus cocok dengan saldo buku besar.","buku-besar.lihat","/buku-besar/arus-kas"),
  topik("lpj","Laporan pertanggungjawaban event","lpj rekonsiliasi event proyek","Pilih event untuk membandingkan rencana, faktur, penerimaan dan biaya. Dokumen tanpa tanda event tidak masuk laporan event itu.","rekonsiliasi.lihat","/rekonsiliasi"),
  topik("setuju","Mengajukan dan menyetujui dokumen","persetujuan draf ajukan ditolak","Periksa draf, lalu ajukan. Pemeriksa harus pengguna lain dengan hak setujui. Dokumen ditolak perlu diperbaiki sesuai catatan.","faktur.lihat","/persetujuan"),
  topik("target","Mengatur target keuntungan","target forecast proyeksi margin","Pilih dasar laba proyek atau laba bersih perusahaan dan periode. Forecast berupa perkiraan dengan keterbatasan data, bukan laba yang sudah dibukukan.","target-keuangan.kelola","/target-forecast"),
  topik("sandi","Mengganti kata sandi","password sandi profil","Ubah kata sandi dari Profil. Jika lupa, minta tautan pemulihan kepada pengelola pengguna.",null,"/profil"),
];
const normal = (s: string) => s.toLocaleLowerCase("id-ID").replace(/[^a-z0-9\s]/g," ").trim();
export function cariTopikLeo(teks: string, pengguna: PenggunaSesi): TopikLeo[] {
  const kata = normal(teks).split(/\s+/).filter(k=>k.length>2 && !["cara","untuk","yang","saya","bisa","bagaimana"].includes(k));
  const boleh = TOPIK_LEO.filter(t=>(!t.hak || punyaHak(pengguna,t.hak)));
  if (!teks.trim()) return boleh.slice(0,6);
  if (!kata.length) return [];
  return boleh.map(t=>({t,skor:kata.reduce((n,k)=>n+(normal(`${t.tanya} ${t.kata}`).includes(k)?1:0),0)})).filter(t=>t.skor>0).sort((a,b)=>b.skor-a.skor).slice(0,4).map(x=>x.t);
}
