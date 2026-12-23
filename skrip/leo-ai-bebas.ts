/*
 * Seratus pertanyaan bebas, ditulis sebelum aturan dan pemeriksa jawaban diubah. SISIH tidak dipakai menyetel, hanya mengukur.
 * Bentuk baris: peran | pertanyaan | yang diterima. Yang diterima berupa id topik (salah satu harus muncul sebagai jawaban atau
 * pilihan), atau tanda: !luar (ditolak sebagai di luar Produksia), !belum (mengaku, tanpa jawaban), !obrolan, !data.
 */
import type { PeranUji } from "./leo-ai-pertanyaan";

const pecah = (s: string) => s.trim().split("\n").map((b) => {
  const [peran, tanya, harap] = b.split("|").map((x) => x.trim());
  return { peran: peran as PeranUji, tanya, harap: harap.split(",") };
});
export const SETEL = pecah(`
ADMIN | klien udah oke sama harganya, terus bikin apa | pesanan,penawaran
ADMIN | beli laptop buat kantor nyatetnya di mana | aset,beli
ADMIN | motor baru punya perusahaan didaftarin dimana | aset
KASIR | bos nambahin uang ke kas kecil | kas-masuk
PEMILIK | aku setor modal lagi ke perusahaan | kas-masuk
ADMIN | investor transfer dana segar | kas-masuk
KASIR | ngisi bensin mobil operasional | kas
ADMIN | servis genset sendiri bayar pakai kas | kas
GUDANG | speaker yang kemarin dipinjem udah balik semua | kembali
KRU | mau ambil kabel di gudang buat acara lusa | pinjam
KRU | peminjamanku kok masih draf | pinjam
GUDANG | ada kru balikin barang tapi kurang dua | kembali
GUDANG | meja di gudang A mau ditaruh ke gudang B | pindah
GUDANG | itungan fisik sama sistem beda | penyesuaian,stok
GUDANG | stok kursi tinggal berapa ya | stok,!data
ADMIN | nambahin barang baru ke daftar | barang
ADMIN | pelanggan pindah alamat, dibenerin dimana | pelanggan,ubah-pelanggan
ADMIN | mau tau vendor mana yang punya videotron | cari-vendor
ADMIN | nomor vendor berubah | ubah-vendor
ADMIN | vendor baru belum ada di daftar | tambah-vendor
ADMIN | invoice dari vendor udah dateng, diinput kemana | faktur-beli
ADMIN | mau lunasin utang ke vendor panggung | bayar-vendor
ADMIN | siapa aja klien yang masih nunggak | piutang
ADMIN | cetak kwitansi buat klien | pdf-kwitansi
ADMIN | kop surat pengen ganti | pdf-kop
ADMIN | kirim barang ke lokasi butuh surat apa | kirim
ADMIN | barang yang udah dijual dikembaliin klien | retur-jual
ADMIN | kursi yang kita beli cacat mau dibalikin ke tokonya | retur-beli
ADMIN | bikin jurnal manual | jurnal
ADMIN | cocokin catatan sama mutasi bank | rekon-bank
ADMIN | mau tau bulan ini kita untung apa engga | laba,!data
ADMIN | pajak yang harus disetor bulan ini | pajak,!data
ADMIN | tutup tahun gimana | tutup-buku-langsung,tutup-buku
ADMIN | prospek yang udah lama ga dihubungin | tindak-lanjut,lead
ADMIN | budget event nyusunnya mulai dari mana | susun-acuan
ADMIN | rancangan yang udah diacc owner dipindahin ke event | terapkan-acuan
ADMIN | file kontrak klien ditaruh dimana | berkas
SOSMED | mau masukin ide konten minggu depan | konten
IKLAN | budget iklan instagram dicatat dimana | iklan
DESAINER | permintaan desain banner masuk ke mana | desain,menu:/pemasaran/desain
PEMILIK | dokumen yang nunggu tanda setuju dariku | setuju
PEMILIK | ngatur siapa boleh liat apa | menu:/pengaturan/hak-akses
PEMILIK | bayar gaji karyawan akhir bulan | gaji
GUEST | ini website buat apaan sih | !obrolan
KRU | besok hujan ga ya di jakarta | !luar
KASIR | bikinin caption promosi dong | !luar
ADMIN | cara masak nasi goreng | !luar
KRU | lagi males kerja nih | !obrolan
GUDANG | laporan laba bulan ini mana | !belum,!data
ADMIN | absen kru telat ngeditnya gimana | !belum,kru-event
`);
export const SISIH = pecah(`
ADMIN | abis penawaran disetujuin klien langkahnya apa | pesanan,penawaran
ADMIN | kamera baru buat inventaris kantor | aset,beli
PEMILIK | beli mobil box buat perusahaan masuk ke catatan apa | aset
KASIR | pak bos kasih duit tambahan buat operasional | kas-masuk
PEMILIK | nyuntik dana pribadi ke perusahaan | kas-masuk
KASIR | dapet cashback dari bank | kas-masuk
KASIR | beli materai sama map | kas
ADMIN | bayar sewa kantor bulanan | kas,bayar-vendor
GUDANG | barang loading in dicek dimana | kembali
KRU | minta barang buat gladi resik | pinjam
KRU | lampu yang aku bawa pecah | rusak
GUDANG | ada titipan pengembalian dari kru | kembali
GUDANG | tenda dipindahin ke gudang cadangan | pindah
GUDANG | abis stock opname jumlahnya mau dibenerin | penyesuaian
GUDANG | barang apa yang mau habis | stok,!data
ADMIN | bikin kategori baru buat dekorasi | kategori
ADMIN | tambahin nama klien baru | pelanggan
ADMIN | cari penyedia toilet portable | cari-vendor
ADMIN | rekening vendor salah | ubah-vendor
ADMIN | vendor dobel mau dihapus satu | hapus-vendor
ADMIN | tagihan vendor belum diinput | faktur-beli
ADMIN | kasih uang muka ke vendor sound | dp-vendor
ADMIN | klien mau bayar separo dulu | dp,penerimaan
ADMIN | invoice mau dikirim pdf nya | pdf-faktur
ADMIN | tanda tangan di invoice ga muncul | pdf-kop
ADMIN | bikin surat jalan | kirim
ADMIN | harga di faktur kegedean | ubah-faktur,ubah-faktur-beli
ADMIN | klien batal, uangnya minta dibalikin | refund-dp
ADMIN | mindahin saldo ke rekening lain | jurnal,kas-masuk,kas
ADMIN | import mutasi dari mandiri | impor-mutasi
ADMIN | total aset sama utang perusahaan liat dimana | neraca
ADMIN | uang keluar masuk selama sebulan laporannya | arus,mutasi
ADMIN | nyusutin peralatan bulan ini | penyusutan
ADMIN | jadwal ngehubungin calon klien | tindak-lanjut
ADMIN | bikin rab buat acara gathering | susun-acuan
ADMIN | mau liat rab yang udah jadi | lihat-acuan
ADMIN | acara baru ditambahin dimana | proyek
SOSMED | konten yang udah diposting ditandain dimana | konten
IKLAN | hasil iklan fb kemarin diisi kemana | iklan
DESAINER | brief desain dari marketing liat dimana | desain,menu:/pemasaran/desain
PEMILIK | rancangan dari admin mau aku tolak | setujui-acuan
PEMILIK | karyawan baru butuh akses | menu:/pengaturan/pengguna,menu:/pengaturan/hak-akses,akun-baru
PEMILIK | pasang target laba | target
GUEST | aku bisa ngapain di sini | !obrolan
KRU | siapa presiden indonesia | !luar
KASIR | tolong terjemahin ini ke inggris | !luar
ADMIN | rekomendasi film dong | !luar
KRU | semangat pagi leo | !obrolan
KRU | keuntungan event kemarin berapa | !belum,!data
ADMIN | cara ngatur shift kru | !belum,kru-event
`);
