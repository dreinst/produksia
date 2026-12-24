# Catatan kode: pembelian

## src/komponen/data-induk/FormulirPemasok.tsx

### FormulirPemasok

Pada `export default function FormulirPemasok({ aksi, nilai, opsiMataUang }: { aksi: Aksi; nilai?: NilaiPemasok; ops`

```text
Formulir tambah dan ubah pemasok. Dikirim lewat onSubmit (bukan prop `action`) karena React mengosongkan isian sesudah
`action` selesai, termasuk saat galat. Pasang ulang dengan `key={nilai.tanda}` supaya isian mengikuti data tersimpan.
```

Pada `return <Isian key={versi} aksi={aksi} nilai={nilai} opsiMataUang={opsiMataUang} selesai={() => setVersi((v) =>`

```text
isian yang berhasil ditambahkan dikosongkan dengan memasang ulang formulirnya
```

### Isian > [status, kirim, sedangProses]

Pada `window.scrollTo({ top: 0 });`

```text
pesannya di atas halaman, tombol simpannya di bawah
```

### Isian

Pada `<input`

```text
bernama sama dengan yang di atas, jadi yang sudah diketik tetapi belum ditekan Tambahkan ikut tersimpan
```

## src/komponen/data-induk/HalamanPemasok.tsx

### HalamanPemasok

Pada `export default async function HalamanPemasok({ pengguna, searchParams }: { pengguna: PenggunaSesi; searchParam`

```text
Daftar pemasok: usaha asal, nama kontak, bidang usaha, nama lain, jumlah acara menurut RAB, dan contoh barangnya. Tanpa NET untuk semua peran.
```

### HalamanPemasok > tahun

Pada `const tahun = [...new Set(semua.flatMap((p) => p.tahunAcara ?? []))], satuTahun = tahun.length === 1;`

```text
tahun cukup ditulis sekali di keterangan selama semua pemasok dihitung dari tahun yang sama
```

### HalamanPemasok

Pada `{bolehTulis && (`

```text
terlipat supaya kotak cari langsung terlihat di HP
```

## src/komponen/data-induk/KartuBarangPemasok.tsx

### KartuBarangPemasok

Pada `export default async function KartuBarangPemasok({ pemasokId, pengguna }: { pemasokId: string; pengguna: Pengg`

```text
Ringkasan barang di halaman ubah pemasok; daftar lengkapnya di /data-induk/pemasok/barang?pemasok=id.
```

## src/komponen/data-induk/TabelBarangPemasok.tsx

### TabelBarangPemasok

Pada `export default function TabelBarangPemasok({ baris, denganNet, denganPemasok, kosong }: { baris: BarisBarang[]`

```text
Tabel barang per pemasok. Kolom NET hanya dirender bila server menyertakan `harga` (Superadmin dan Pemilik).
```

## src/komponen/data-induk/TombolHapusPemasok.tsx

### Props > alihkanKe

Pada `alihkanKe?: string;`

```text
Halaman tujuan sesudah terhapus, untuk tombol di halaman pemasok itu sendiri.
```

### TombolHapusPemasok

Pada `export default function TombolHapusPemasok({ aksi, pemasok, alihkanKe }: Props) {`

```text
Tombol hapus dengan dialog di dalam halaman yang menyebut nama dan jumlah barang yang ikut terhapus.
```

### TombolHapusPemasok > [status, kirim, sedangProses]

Pada `if (!data) return { galat: null };`

```text
dialog dibuka lagi: galat lama dibuang
```

## src/komponen/pembelian/PemilihBarisPenerimaan.tsx

### PemilihBarisPenerimaan

Pada `<div className="md:hidden space-y-3">`

```text
Mobile (< md): satu kartu per baris
```

Pada `<div className="hidden md:block kartu kartu-tabel"><div className="bungkus-tabel">`

```text
Desktop (md+): tabel biasa
```

## src/komponen/persediaan/AntreanPesanan.tsx

### DaftarSisa

Pada `function DaftarSisa({ baris }: { baris: BarisMenunggu[] }) {`

```text
Sisa kuantitas per barang; dipakai kartu HP dan tabel desktop supaya isinya sama.
```

### AntreanPesanan

Pada `export default function AntreanPesanan({`

```text
Kartu antrean kerja gudang di halaman Penerimaan Barang dan Pengiriman: pesanan yang barangnya belum diterima atau
dikirim semua, dengan tombol ke formulirnya. Tanpa harga dan total (lihat src/lib/pesananTerbuka.ts).
```

### AntreanPesanan > hrefFormulir

Pada `hrefFormulir: string;`

```text
Rute formulir; id pesanan ditempel sebagai ?pesananId=
```

### AntreanPesanan > gabungan

Pada `gabungan: boolean;`

```text
Lingkup gabungan menampilkan kolom Perusahaan, sama dengan tabel di bawahnya
```

### AntreanPesanan

Pada `<div className="md:hidden divide-y divide-slate-100">`

```text
HP (< md): kartu per pesanan, karena antrean ini dikerjakan di gudang lewat HP
```

Pada `<div className="hidden md:block bungkus-tabel">`

```text
Desktop (md+): tabel
```

## src/lib/aksi/pembelian.ts

### buatPesananPembelian

Pada `export async function buatPesananPembelian(dataFormulir: FormData) {`

```text
---------- Pesanan Pembelian ----------
```

### buatPesananPembelian > perusahaanId

Pada `const perusahaanId = await perusahaanDokumenBaru(dataFormulir);`

```text
dokumen akar (D1 §3.3): perusahaan dari isian atau lingkup; barang dan proyek harus milik perusahaan itu
```

### buatPesananPembelian > data

Pada `...dataLangsungDisetujui(pengguna),`

```text
Pesanan pembelian belum ikut alur persetujuan (tidak menghasilkan jurnal)
```

### buatPenerimaanBarang

Pada `export async function buatPenerimaanBarang(dataFormulir: FormData) {`

```text
---------- Penerimaan Barang ----------
```

Pada `if (barisPesanan.barangId !== l.barangId) throw new Error("Barang tidak sesuai baris pesanan");`

```text
stok, harga rata-rata, dan jurnal memakai barangId baris formulir, jadi wajib sama dengan baris pesanan (tinjauan P13 butir 2)
```

### buatPenerimaanBarang > perusahaanId

Pada `const perusahaanId = perusahaanDariInduk(pesanan, dataFormulir);`

```text
dokumen anak mewarisi perusahaan pesanan; gudang harus milik perusahaan itu atau bersama
```

### buatPenerimaanBarang > barisNilai

Pada `const barisNilai = daftarBaris.map((l) => ({`

```text
nilai persediaan yang masuk = harga di pesanan pembelian
```

### buatPenerimaanBarang

Pada `for (const baris of urutBarang(barisNilai)) {`

```text
urut barangId seperti kunci stok, supaya kunci Barang (harga rata) juga berurutan (tinjauan P22b T4)
```

### buatFakturPembelian

Pada `export async function buatFakturPembelian(dataFormulir: FormData) {`

```text
---------- Faktur Pembelian ----------
```

### buatFakturPembelian > indukPerusahaan

Pada `const indukPerusahaan = await db.pesananPembelian.findUnique({ where: { id: pesananId }, select: { perusahaanI`

```text
catatan A D1 §3.3: pengaturan pajak perusahaan pesanan dibaca di posisi lama supaya urutan pesan galat tetap;
bila pesanan tidak ada, pengaturan utama dipakai sementara dan findUniqueOrThrow di bawah melempar galat lama
```

### buatFakturPembelian

Pada `if (indukPerusahaan) await pastikanTerakses(indukPerusahaan, PESAN_DATA_TIDAK_ADA, pengguna);`

```text
pesanan perusahaan yang tidak boleh diakses ditolak sama dengan pesanan yang tidak ada (temuan tinjau T1 no. 1)
```

Pada `if (penerimaanId) {`

```text
penerimaan yang ditaut harus milik pesanan ini, sehingga juga milik perusahaan yang sama (tinjauan P13 butir 6)
```

### buatFakturPembelian > pemasok

Pada `const pemasok = await db.pemasok.findUniqueOrThrow({ where: { id: pesanan.pemasokId }, select: { mataUangId: t`

```text
Mata uang transaksi: pilihan formulir, kalau kosong mengikuti mata uang bawaan pemasok
```

### buatFakturPembelian

Pada `for (const l of urutBarang(daftarBaris)) {`

```text
urut barangId supaya kunci Barang (harga rata) berurutan sama di semua jalur (tinjauan P22b T4)
```

Pada `if (daftarJenis.get(l.barangId) === "BARANG") {`

```text
harga faktur beda dari pesanan → selisihnya menyesuaikan harga pokok rata-rata stok
```

Pada `if (perluPersetujuan) return;`

```text
jurnal dicatat saat faktur disetujui (src/lib/persetujuan.ts)
```

### buatPembayaranPembelian

Pada `export async function buatPembayaranPembelian(dataFormulir: FormData) {`

```text
---------- Pembayaran Pembelian ----------
```

### buatPembayaranPembelian > indukPerusahaan

Pada `const indukPerusahaan = await db.fakturPembelian.findUnique({ where: { id: fakturId }, select: { perusahaanId:`

```text
catatan A D1 §3.3: pengaturan perusahaan faktur dibaca di posisi lama
```

### buatPembayaranPembelian

Pada `if (indukPerusahaan) await pastikanTerakses(indukPerusahaan, PESAN_DATA_TIDAK_ADA, pengguna);`

```text
faktur perusahaan yang tidak boleh diakses ditolak sama dengan faktur yang tidak ada (temuan tinjau T1 no. 1)
```

### buatReturPembelian

Pada `export async function buatReturPembelian(dataFormulir: FormData) {`

```text
---------- Retur Pembelian ----------
```

### buatReturPembelian > jurnal

Pada `const jurnal = await catatJurnalReturPembelian(tx, { nomor: retur.nomor, total, ppn, perusahaanId }, barisRetu`

```text
harga pokok rata-rata tidak berubah saat barang keluar, jadi jurnal aman dihitung setelah stok berkurang
```

### buatPesananPembelianFormulir

Pada `export async function buatPesananPembelianFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {`

```text
---------- Varian untuk <FormulirAksi> (mengembalikan pesan error, bukan throw) ----------
```

## src/lib/barangPemasok.ts

### BarisBarang

Pada `export type BarisBarang = {`

```text
Barang per pemasok menurut RAB, dari dua sumber: BarangPemasok (impor RAB lama, nama vendornya sudah dirapikan) dan
BarisAnggaranProyek yang diisi di aplikasi sesudahnya (nama vendor sama dengan nama atau nama lain pemasok). Baris anggaran
yang sudah diwakili BarangPemasok dilewati supaya tidak ganda.
Baris anggaran dari rancangan acuan event (kunciSumber berawalan "acuan:") juga dilewati: isinya perkiraan, belum
pernah dibeli dari vendor itu.
NET 0 berarti belum diisi di RAB, bukan gratis, jadi ditampilkan sebagai belum ada.
NET hanya untuk pemegang grade-event.kelola. Bagi peran lain kolom NET tidak dibaca dari basis data.
```

### BarisBarang > harga

Pada `harga?: { netSatuan: number | null; net: number | null };`

```text
Hanya ada untuk Superadmin dan Pemilik.
```

### muatBarangPemasok

Pada `export async function muatBarangPemasok(klien: PrismaClient, pengguna: PenggunaSesi, saringan: { q?: string; p`

```text
Semua barang yang cocok, urut pemasok lalu barang. Tiap kata di `q` harus ada di nama barang.
```

### muatBarangPemasok > akses

Pada `const akses = await saringAksesPerusahaan(pengguna);`

```text
{} = akses penuh. Prisma membuang { proyek: {} } di dalam OR, jadi saringannya hanya dipasang bila ada isinya
```

### muatBarangPemasok > [impor, anggaran, pemasok] > where

Pada `where: { AND: [...kata.map((k) => ({ deskripsi: k })), { OR: [{ kunciSumber: null }, { NOT: { kunciSumber: { s`

```text
NOT saja membuang baris ber-kunciSumber null, jadi null ditulis tersendiri
```

### totalNetPasti

Pada `export function totalNetPasti(baris: readonly BarisBarang[]): { total: number; dihitung: number; dilewati: num`

```text
Total NET yang aman dijumlahkan: tanpa baris gabungan beberapa vendor dan tanpa baris yang perlu dicek.
```

## src/lib/namaPemasok.ts

### kunciNamaPemasok

Pada `export const kunciNamaPemasok = (nama: string) => rapikanTeks(nama.normalize("NFKC")).toLowerCase();`

```text
Kunci pembanding nama pemasok: huruf kecil, spasi dirapikan. Dipakai AliasPemasok.kunci dan skrip impor.
```

### rapikanTeks

Pada `export function rapikanTeks(teks: string): string {`

```text
Membuang karakter tak terlihat (mis. U+200B dari hasil salin tempel) dan spasi berlebih.
```

### aliasBeda

Pada `export const aliasBeda = (nama: string, alias: readonly { nama: string }[]) => alias.map((a) => a.nama).filter`

```text
Nama lain yang perlu ditampilkan: tanpa yang hanya beda huruf besar kecil atau spasi dari nama pemasoknya.
```

### teksJumlahAcara

Pada `export const teksJumlahAcara = (p: { jumlahAcara: number | null; tahunAcara: number | null }, jumlahBarang: nu`

```text
Jumlah acara menurut RAB, atau null bila belum diketahui: belum pernah dihitung, atau tercatat 0 padahal pemasoknya punya
barang (acaranya dihitung di tahun lain).
```

### gabungBarisKembar

Pada `export function gabungBarisKembar<T extends { pemasokId: string; kunciSumber: string; bersama: boolean }>(bari`

```text
Baris barang impor per pemasok. Satu baris RAB untuk beberapa vendor ditulis sebagai beberapa baris berkunciSumber sama;
sesudah nama kembar disatukan, sebagian jatuh ke pemasok yang sama. Yang kembar dijadikan satu, dan tanda `bersama`
tinggal bila masih ada pemasok lain di baris RAB itu.
```

## src/lib/pemasok.ts

### BarisPemasok

Pada `export type BarisPemasok = {`

```text
Daftar pemasok dengan usaha, bidang, nama lain, jumlah acara, dan barangnya. NET tidak pernah ikut di sini, untuk peran
mana pun; yang butuh NET memakai halaman Barang per Pemasok.
```

### BarisPemasok > jumlahBarang

Pada `jumlahBarang: number;`

```text
Jumlah baris barang, dan yang cocok dengan kata kunci bila ada.
```

### BarisPemasok > barangTercatat

Pada `barangTercatat: number;`

```text
Baris barang yang ikut terhapus bila pemasoknya dihapus (tanpa baris yang dibaca dari anggaran).
```

### PILIH_PEMASOK

Pada `export const PILIH_PEMASOK = {`

```text
Data yang bisa diubah di formulir pemasok, dan yang dibandingkan lewat tandaPemasok.
```

### tandaPemasok

Pada `export const tandaPemasok = (p: DataPemasok) =>`

```text
Sidik isi pemasok saat halaman dibuka, untuk menolak simpanan bila sementara itu sudah diubah orang lain.
```

### muatDaftarPemasok

Pada `export async function muatDaftarPemasok(klien: PrismaClient, pengguna: PenggunaSesi, q: string): Promise<Baris`

```text
Kata kunci dicocokkan ke identitas (nama, kode, nama lain, usaha, nama kontak, bidang) atau ke satu barang; semua katanya harus ada di
tempat yang sama. Urutan hasil pencarian: nama atau bidangnya cocok, lalu yang paling banyak barang cocoknya.
ponytail: disaring di memori (ratusan pemasok, sekitar seribu baris barang); pindahkan ke SQL bila datanya puluhan ribu.
```

### kunciPemasok

Pada `` const kunciPemasok = (tx: Prisma.TransactionClient) => tx.$executeRaw`LOCK TABLE "Pemasok" IN SHARE ROW EXCLUS ``

```text
Tabelnya dikunci sebelum diperiksa, supaya dua simpanan serentak atau skrip penyatuan tidak saling melewati pemeriksaan.
```

### kodeBerikutnya

Pada `async function kodeBerikutnya(tx: Prisma.TransactionClient): Promise<string> {`

```text
Kode sesudah VND- terbesar. Kode pemasok yang dilebur atau dikeluarkan skrip ikut dihitung, supaya --batal tetap bisa.
```

### simpanPemasok

Pada `export async function simpanPemasok(klien: PrismaClient, pengguna: PelakuLog, id: string | null, dataFormulir:`

```text
Menambah (`id` null) atau mengubah pemasok beserta nama lainnya. Nama dan nama lain tidak boleh sama dengan nama utama
maupun nama lain pemasok lain, tanpa membedakan huruf besar kecil dan spasi berlebih. Nama utama yang tidak diganti
selalu lolos, jadi data lama yang terlanjur kembar tetap bisa diubah teleponnya.
Saat nama diganti, nama lama dicatat sebagai nama lain karena RAB lama masih menyebutnya; sesudah itu bisa dilepas.
```

### simpanPemasok > punya

Pada `const punya = (lama?.alias ?? []).filter((a) => a.kunci !== kunciLama);`

```text
nama lain yang hanya beda huruf dari nama utama tidak tampil di formulir, jadi dibiarkan
```

### simpanPemasok > diminta

Pada `const diminta = new Map(isi.alias.map((a) => [kunciNamaPemasok(a), a] as const).reverse());`

```text
dibalik: ejaan pertama yang dipakai
```

### hapusPemasok

Pada `export async function hapusPemasok(klien: PrismaClient, pengguna: PelakuLog, id: string, dataFormulir: FormDat`

```text
Menghapus pemasok beserta nama lain dan barang tercatatnya. Pesanan WhatsApp tetap ada tanpa tautan pemasok, dan
anggaran proyek tidak tersentuh. Ditolak bila dipakai dokumen pembelian, atau bila isi dan jumlah barangnya sudah berbeda
dari yang dilihat pengguna di dialog.
```

## src/lib/pesananTerbuka.ts

### BATAS_PESANAN_MENUNGGU

Pada `export const BATAS_PESANAN_MENUNGGU = 50;`

```text
Antrean kerja gudang: pesanan yang masih punya BARANG (bukan jasa) untuk diterima atau dikirim.

Gudang memegang penerimaan-barang.buat dan pengiriman.buat, tetapi tidak membuka halaman Pesanan Pembelian dan
Pesanan Penjualan (lihat peran GUDANG di src/lib/hakAkses.ts). Daftar ini menjadi jalan masuknya ke formulir
"Terima Barang" dan "Kirim", tampil di halaman Penerimaan Barang dan Pengiriman bagi pemegang hak buat.

Yang dibaca hanya nomor, tanggal, nama mitra, dan sisa kuantitas per barang. Harga dan total pesanan tidak ikut,
sama dengan formulir Terima Barang dan Kirim yang sudah bisa dibuka Gudang. Pesanan yang sisanya tinggal jasa
tidak masuk daftar: jasa tidak menggerakkan stok, dan penyerahannya tetap dicatat dari halaman Pesanan.
```

Pada `export const BATAS_PESANAN_MENUNGGU = 50;`

```text
Batas tampil; pesanan terlama lebih dulu supaya yang paling lama menunggu tidak tertimbun.
```

### pesananMenungguDiterima

Pada `export async function pesananMenungguDiterima(perusahaanId: string | null | undefined): Promise<AntreanPesanan`

```text
Pesanan pembelian yang barangnya belum diterima semua. perusahaanId kosong = gabungan (semua perusahaan).
```

### pesananMenungguDikirim

Pada `export async function pesananMenungguDikirim(perusahaanId: string | null | undefined): Promise<AntreanPesanan>`

```text
Pesanan penjualan yang barangnya belum dikirim semua. perusahaanId kosong = gabungan (semua perusahaan).
```

### [total, daftar] > select > baris

Pada `baris: { where: barisSisa, orderBy: [{ urutan: "asc" }, { id: "asc" }], select: { id: true, jumlah: true, juml`

```text
nama dan satuan tampil baris pesanan (D2 §8.3) didahulukan, sama dengan formulir Kirim
```
