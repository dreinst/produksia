/*
 * Pertanyaan gaya Admin sehari-hari untuk mengukur pencarian Leo, ditulis sebelum pencariannya diubah.
 * Bentuk: "pertanyaan | topik yang benar" (boleh beberapa, dipisah koma). "-" berarti Leo harus mengaku belum ada panduannya.
 * "?topik" berarti jenis dokumen atau pihaknya tidak disebut, jadi topik itu harus ditawarkan dan tidak boleh dijawab langsung.
 * Tiap baris ketiga adalah uji akhir: tidak dipakai menyetel kata kunci. Jangan menambah kata kunci demi baris itu.
 */
const MENTAH = `
jika aku ingin cek preview di daerah mana? | pdf
cara print invoice gimana | pdf-faktur
donlot pdf penawaran dimana ya | pdf
mau liat tampilan pdf sebelum dikirim ke customer | pdf
gmn cara cetak quotation | pdf
kop surat gantinya di mana | pdf-kop
ukuran kertas bisa a5 ga | pdf-kop
invoice kok ga ada ttd nya | pdf-kop
download faktur | pdf-faktur
stempel sama tanda tangan munculnya darimana | pdf-kop
simpan pdf ke lampiran | pdf,berkas
cetak kwitansi pelunasan | pdf-kwitansi
print surat penawaran | pdf
priview invoice | pdf-faktur
export pdf quotation | pdf
bikin quotation baru | penawaran
cara buat penawaran buat klien | penawaran
mau kasih harga ke customer, mulai dari mana | penawaran
input penawaran di menu apa | penawaran
penwaran baru | penawaran
quotation udah deal, terus ngapain | pesanan
penawaran jadi SO gimana | pesanan
klien udah setuju penawaran lanjut kemana | pesanan
convert quotation ke pesanan | pesanan
konversi pesenan | pesanan
klien transfer dp catat dimana | dp
input uang muka customer | dp
terima dp 50% masuknya kemana | ?dp
downpayment klien | dp
cara bikin invoice | faktur
buat tagihan ke klien | faktur
mau nagih pelunasan bikin apa | ?penerimaan
invoice dari pesanan | faktur
bikin faktr penjualan | faktur
customer udah lunas, input di mana | penerimaan
catat pembayaran dari klien | penerimaan
klien bayar nyicil gimana catetnya | penerimaan
invoice udah dibayar | ?penerimaan
terima transferan pelunasan | ?penerimaan
bikin surat jalan | kirim
kirim barang ke lokasi event pakai dokumen apa | kirim
delivery order dimana | kirim
catat pengiriman | kirim
klien balikin barang yg udah dibeli | retur-jual
retur penjualan gimana | retur-jual
daftar harga jual barang | katalog
pricelist paket | katalog
ubah harga di katalog | katalog
tambah customer baru | pelanggan
edit alamat pelanggan | pelanggan
data klien ada dimana | pelanggan
ganti no hp customer | pelanggan
npwp pelanggan diisi dimana | pelanggan
ada calon klien baru nanya2, catat dimana | lead
input lead | lead
leads dari instagram masukin kemana | lead
geser tahap pipeline | pipeline
liat prospek udah sampai tahap mana | pipeline
follow up klien | tindak-lanjut
jadwal fu hari ini | tindak-lanjut
reminder telepon calon klien | tindak-lanjut
berapa lead yang masuk bulan ini | dasbor-crm,lead
jadwal posting ig | konten
bikin content plan | konten
minta desain ke tim desainer | desain
request design poster | desain
catat biaya iklan meta | iklan
kampanye ads | iklan
po ke vendor | beli
bikin purchase order | beli
beli barang dari supplier mulainya dari mana | beli
barang dari vendor udah dateng | terima-barang
terima barang po | terima-barang
input invoice dari vendor | faktur-beli
faktur pembelian | faktur-beli
tagihan supplier masuk | faktur-beli
bayar vendor dimana | bayar-vendor
pembayaran ke supplier | bayar-vendor
transfer pelunasan vendor | bayar-vendor
balikin barang ke supplier | retur-beli
retur pembelian | retur-beli
stok barang sisa berapa | stok
cek stock gudang | stok
liat ketersediaan barang | stok
stock opname | penyesuaian
stok di sistem beda sama fisik | penyesuaian
input saldo awal stok | penyesuaian
pindahin barang ke gudang lain | pindah
transfer antar gudang | pindah
mau pinjem barang buat event | pinjam
loading out barang | pinjam
peminjaman alat | pinjam
barang udah balik dari event | kembali
balikin barang pinjaman | kembali
loading in | kembali
ada barang rusak lapor kemana | rusak
kabel putus abis event | -
report barang rusak | rusak
tambah barang baru | barang
input item jasa | barang
bikin kode barang | barang
kategori barang di mana | kategori
nambah gudang | gudang
daftar gudang | gudang
catat uang masuk selain dari invoice | ?kas-masuk
kas masuk | kas-masuk
bunga bank masuk catat dimana | kas-masuk
bayar listrik kantor catat dimana | ?kas
uang keluar buat bensin | ?kas
petty cash | kas
kas keluar | kas
owner ambil uang | prive
bikin jurnal manual | jurnal
jurnal umum | jurnal
koreksi jurnal salah | jurnal
pinjam uang antar PT | antar-perusahaan
transaksi antar perusahaan | antar-perusahaan
bagi biaya ke beberapa event | alokasi
alokasi biaya proyek | alokasi
liat mutasi akun kas | mutasi
buku besar per akun | mutasi
tutup buku bulan ini | tutup-buku
periode udah dikunci ga bisa input | tutup-buku
neraca saldo | neraca-saldo
trial balance | neraca-saldo
liat neraca | neraca
untung rugi bulan ini | laba
profit loss per event | laba
omzet bulan ini | pendapatan
ringkasan pendapatan | pendapatan
klien mana yang belum bayar | piutang
invoice jatuh tempo | piutang
piutang customer | piutang
utang kita ke vendor berapa | hutang
hutang yang mau jatuh tempo | hutang
perubahan modal | perubahan-modal
laporan prive | lap-prive
cash flow | arus
arus kas | arus
lapor spt | pajak
ppn bulan ini | pajak
pajak pph | pajak
lpj event | lpj
laporan pertanggungjawaban acara | lpj
cocokin saldo bank | rekon-bank
rekonsiliasi rekening | rekon-bank
import mutasi bca | impor-mutasi
upload rekening koran | impor-mutasi
daftar aset kantor | aset
tambah aset laptop | aset
hitung penyusutan | penyusutan
depresiasi aset | penyusutan
bikin event baru | proyek
nambah proyek | proyek
tanggal event diubah dimana | proyek
liat semua event | proyek
upload file kontrak | berkas
lampiran invoice taruh dimana | berkas
folder berkas | berkas
cari file yang udah diupload | berkas
nambah vendor baru | tambah-vendor
input suplier | tambah-vendor
ganti rekening vendor | ubah-vendor
edit data pemasok | ubah-vendor
vendor yang punya genset siapa aja | cari-vendor
cari supplier tenda | cari-vendor
vendor panggung | cari-vendor
bikin rab event | susun-acuan
susun rancangan anggaran | susun-acuan
contoh rab acara lama | susun-acuan
kirim rab ke owner buat disetujui | ajukan-acuan
minta approval rab | ajukan-acuan
harga di rab kok belum muncul | lihat-acuan
status rancangan disetujui belum | lihat-acuan
approve dokumen dimana | setuju
dokumen ditolak harus gimana | setuju
ajukan persetujuan | setuju
kenapa statusnya masih draf | setuju
edit invoice yang salah | ?ubah-faktur
ubah penawaran yang udah dibuat | ubah-dokumen
revisi quotation | ubah-dokumen
delete invoice | ?ubah-faktur
batalin pesanan | ?ubah-pesanan
hapus penawaran | hapus-penawaran
cari nomor invoice | cari-dokumen
search dokumen | cari-dokumen
nyari transaksi lama | cari-dokumen
menu apa aja yang ada | cari-dokumen
ganti pt di sistem | ganti-perusahaan
pindah perusahaan | ganti-perusahaan
liat data semua perusahaan | ganti-perusahaan
notif nya dimana | notifikasi
lonceng | notifikasi
ganti password | sandi
lupa pasword | sandi
logout | keluar
keluar dari aplikasi | keluar
siapa yang ngubah data ini | log
riwayat perubahan | log
bagan akun | akun
tambah akun biaya | akun
pemetaan akun | pemetaan
kategori anggaran proyek | kategori-anggaran
grafik di halaman depan | dashboard
ringkasan hari ini | dashboard
vendor tidak bisa dihapus | -
gaji karyawan | gaji-tertutup
margin event ini berapa | -
bagi hasil mitra | -
harga net barang | -
cuaca hari ini | -
absen crew | -
tambah user baru | -
tolong bikinin caption | -
resep nasi goreng | -
`;
/**
 * Uji akhir kedua, ditulis sesudah kegagalan uji akhir pertama dibaca dan sebelum perbaikannya, jadi tetap bersih.
 * Tidak dipakai menyetel.
 */
const MENTAH_KEDUA = `
mau ngeprint invoice buat dikasih ke klien | pdf-faktur
liat hasil cetakan penawaran dulu bisa ga | pdf
download kwitansi dp | pdf-kwitansi
ganti kop di pdf | pdf-kop
bikin invoice | faktur
invoice baru buat event kemarin | faktur
quotation buat client baru | penawaran
pesanan dari penawaran gimana caranya | pesanan
dp klien udah masuk | dp
klien udah transfer pelunasan | penerimaan
surat jalan buat barang event | kirim
retur barang dari customer | retur-jual
supplier ngirim invoice, input dmn | faktur-beli
bayar supplier | bayar-vendor
retur ke vendor | retur-beli
cek barang di gudang masih ada berapa | stok
selisih stok fisik | penyesuaian
minjem sound buat acara | pinjam
kembaliin barang event | kembali
lapor barang rusak | rusak
nambah item baru | barang
tambah custmer | pelanggan
suplier baru | tambah-vendor
ubah no rekening supplier | ubah-vendor
siapa vendor lighting | cari-vendor
buat rab | susun-acuan
beli bensin dicatat dimana | kas
uang bunga bank | ?kas-masuk
laporan laba rugi | laba
nerca | neraca
klien yang nunggak | piutang
utang ke supplier | hutang
arus kas bulan ini | arus
tutup buku tahun lalu | tutup-buku
pph final | pajak
cocokkan mutasi bank | rekon-bank
import rekening koran bca | impor-mutasi
beli laptop kantor masuk aset | aset
tambah event | proyek
upload kontrak klien | berkas
hapus invoice salah input | ?ubah-faktur
edit penawaran | ubah-dokumen
siapa yang hapus data | log
lead dari whatsapp | lead
follow up lead besok | tindak-lanjut
minta desain banner | desain
ganti pasword | sandi
gaji kru dibayar dimana | gaji-tertutup
diskon pajak kendaraan | -
hapus vendor | -
lihat margin penawaran | -
pesan tiket pesawat | -
`;
const baca = (mentah: string, akhir: (i: number) => boolean) => mentah.trim().split("\n").map((baris, i) => {
  const [tanya, topik] = baris.split(" | ");
  return { tanya, benar: topik === "-" ? [] : topik.split(","), akhir: akhir(i) };
});
export const PERTANYAAN = baca(MENTAH, (i) => i % 3 === 2);
export const PERTANYAAN_KEDUA = baca(MENTAH_KEDUA, () => true);
