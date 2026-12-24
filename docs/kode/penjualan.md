# Catatan kode: penjualan

## src/komponen/PenyusunFaktur.tsx

### BarisPenyusun > frekuensi

Pada `frekuensi?: number;`

```text
penjualan (D2 §7.4): frekuensi mode event, satuan frekuensi, seksi, dan deskripsi baris pesanan
```

### PenjualanPenyusun

Pada `export type PenjualanPenyusun = {`

```text
Props tambahan cabang penjualan (D2 §7.4). Tanpa prop ini komposer berperilaku lama (pembelian tidak pernah
mengirimnya). Diskon awal = warisan pesanan (jalur c, tidak dikirim); diubah = jenisDiskon + nilaiDiskon (jalur a).
Fee dihitung seperti feeFaktur server dan hanya ditampilkan.
```

### PenjualanPenyusun > subtotalPesanan

Pada `subtotalPesanan: number;`

```text
Σ nilai semua baris pesanan (dasar prorata)
```

### PenjualanPenyusun > ppnAwal

Pada `ppnAwal?: number;`

```text
PPN awal komposer dari pesanan (D2 §3.9); undefined = tarif perusahaan seperti semula
```

### PenjualanPenyusun > ppnPesananNol

Pada `ppnPesananNol?: boolean;`

```text
pesanan tanpa termin ber-PPN 0%: komposer tetap mulai dari tarif perusahaan, tetapi memberi peringatan
```

### PropsPenyusun > dokumenSebelumnya

Pada `dokumenSebelumnya: { nomor: string; tanggal: string }[];`

```text
dokumen tahap sebelumnya: SJ (penjualan) atau TB (pembelian)
```

### PropsPenyusun > pemetaan > akunLawan

Pada `akunLawan: string;`

```text
Piutang (penjualan) / Hutang (pembelian)
```

### PropsPenyusun > pemetaan > pendapatanAtauPersediaan

Pada `pendapatanAtauPersediaan: string;`

```text
Pendapatan (penjualan) / Barang belum ditagih (pembelian)
```

### PropsPenyusun > pemetaan > ppn

Pada `ppn?: string;`

```text
PPN Keluaran (penjualan) / PPN Masukan (pembelian)
```

### PropsPenyusun > pemetaan > barangTerkirim

Pada `barangTerkirim?: string;`

```text
penjualan: lawan HPP untuk barang yang sudah dikirim (SJ)
```

### PropsPenyusun > pemetaan > uangMuka

Pada `uangMuka?: string;`

```text
penjualan: Uang Muka Pelanggan
```

### PropsPenyusun > pemetaan > diskon

Pada `diskon?: string;`

```text
penjualan: Diskon Penjualan (kontra-pendapatan)
```

### PropsPenyusun > pajak

Pada `pajak: { pkp: boolean; tarif: number };`

```text
status PKP perusahaan & tarif bawaan; non-PKP selalu 0%
```

### PropsPenyusun > uangMukaTersedia

Pada `uangMukaTersedia?: number;`

```text
Penjualan: sisa uang muka pesanan yang bisa dipakai mengurangi piutang faktur ini
```

### PropsPenyusun > event

Pada `event?: { kode: string; nama: string; tanggalSelesai: string | null; selesai: boolean } | null;`

```text
Penjualan: event pesanan; pendapatan sebaiknya diakui (difaktur) setelah acara selesai (PSAK 72)
```

### PropsPenyusun > mataUang

Pada `mataUang?: { daftar: { id: string; kode: string; nama: string; kursTerakhir: number | null }[]; bawaanId: stri`

```text
Mata uang transaksi yang bisa dipilih (selain rupiah) beserta kurs terakhir yang tercatat.
Nilai baris faktur tetap diisi dalam RUPIAH; mata uang + kurs dipakai untuk mencatat nilai
tagihan dalam mata uang transaksinya (nilaiAsli) dan untuk penilaian kembali piutang/hutang.
```

### PenyusunFaktur > [diskonIsian, setDiskonIsian]

Pada `const [diskonIsian, setDiskonIsian] = useState<{ jenis: JenisNilaiKlien; nilai: string } | null>(null);`

```text
diskon cabang penjualan baru: null = warisan pesanan (tidak dikirim, server jalur c)
```

### PenyusunFaktur > opsiPpn

Pada `const opsiPpn = [...new Set([0, p.pajak.tarif, ...(pj?.ppnAwal !== undefined ? [pj.ppnAwal] : [])])];`

```text
penjualan: tarif pesanan yang berbeda dari tarif sekarang (mis. 11 lawan 12) ikut ditawarkan; pembelian tetap 0 dan tarif
```

### PenyusunFaktur > hitung > r

Pada `const r = ringkasanFakturKlien({`

```text
angka sama dengan server: sen bulat, diskon dan fee prorata pesanan (hitungDokumenKlien.ts)
```

### PenyusunFaktur > hitung > diskon

Pada `const diskon = adalahPenjualan ? Math.max(0, Math.min(diskonInput, subtotal)) : 0;`

```text
Diskon faktur (penjualan): DPP PPN = subtotal − diskon; pendapatan tetap dijurnal bruto, diskon ke akun kontra
```

### PenyusunFaktur > seimbang

Pada `const seimbang = pj ? Math.round(totalDebit * 100) === Math.round(totalKredit * 100) : totalDebit === totalKre`

```text
penjualan baru: dibandingkan per sen supaya sisa pembulatan float tidak memberi tanda "Tidak seimbang"
```

### PenyusunFaktur

Pada `<input type="hidden" name="baris" value={JSON.stringify(pj ? isian.map((r, i) => ({ barisPesananId: p.daftarBa`

```text
penjualan baru: baris per id baris pesanan (jalur ID); tanpa prop penjualan JSON lama
```

Pada `<div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">`

```text
Kepala halaman
```

Pada `<div className="lg:col-span-8 flex flex-col gap-4">`

```text
Kiri
```

### PenyusunFaktur > judulSeksi

Pada `const judulSeksi = event && b.bagian && b.bagian !== p.daftarBaris[i - 1]?.bagian ? b.bagian : null;`

```text
mode event: judul seksi disisipkan saat seksi berganti (D2 §7.4)
```

### PenyusunFaktur

Pada `<div className="lg:col-span-4 flex flex-col gap-4">`

```text
Kanan
```

## src/komponen/penjualan/EditorBarisBarang.tsx

### Props > bolehNego

Pada `bolehNego?: boolean;`

```text
false = harga terkunci mengikuti harga bawaan (pengguna tanpa hak "harga.nego")
```

### Props > bolehBawahMinimum

Pada `bolehBawahMinimum?: boolean;`

```text
true untuk Pemilik/Superadmin: boleh di bawah harga minimum barang
```

## src/komponen/penjualan/EditorBarisPenjualan.tsx

### OpsiBarangPenjualan

Pada `export type OpsiBarangPenjualan = ItemKatalogBaris & { kode: string; hargaMinimum: number };`

```text
Editor baris penawaran dan pesanan penjualan (D2 §7.4). Dikendalikan PenyusunDokumenPenjualan (baris ikut ringkasan
dan rencana termin). Barang JASA-LAIN tidak ada di daftar (disaring halaman); baris bebas dikirim dengan barangId
kosong dan nama. Mode standar menyembunyikan frekuensi dan seksi (server memaksa frekuensi 1). EditorBarisBarang
lama tetap dipakai pembelian.
```

Pada `export type OpsiBarangPenjualan = ItemKatalogBaris & { kode: string; hargaMinimum: number };`

```text
Barang yang ditawarkan; kolom katalog (kategori, durasi, urutan, paket) opsional untuk barang tambahan halaman ubah.
```

### BarisEditor > barangId

Pada `barangId: string;`

```text
"" = belum dipilih, BEBAS = item bebas tanpa katalog, selain itu id barang
```

### BEBAS

Pada `export const BEBAS = PILIHAN_BEBAS;`

```text
Pilihan "Item bebas". Komponen server memakai PILIHAN_BEBAS dari barangLainLain.ts (nilainya sama).
```

### barisDipakai

Pada `export function barisDipakai(b: BarisEditor): boolean {`

```text
Baris yang dipakai server: punya barang atau nama, dan jumlah > 0 (uraiBarisDokumen membuang sisanya diam-diam).
```

### barisKiriman

Pada `export function barisKiriman(daftar: readonly BarisEditor[], event: boolean) {`

```text
Isian JSON `baris` (bentuk D2 §3.3). Frekuensi dan seksi hanya di mode event.
```

### EditorBarisPenjualan > kelompokkan > indeks

Pada `return k >= 0 ? k : daftarSeksi.length + s.findIndex((b) => b.bagian.trim().toLocaleLowerCase("id-ID") === t.t`

```text
seksi di luar daftar: sesudah seksi daftar, berkelompok menurut kemunculan pertama
```

### EditorBarisPenjualan > kunciSeksi

Pada `const kunciSeksi = (b: BarisEditor) => b.bagian.trim().toLocaleLowerCase("id-ID");`

```text
subtotal per kelompok seksi berdampingan (mode event), ditampilkan di bawah baris terakhir kelompok
```

### EditorBarisPenjualan > [kategoriBaris, setKategoriBaris]

Pada `const [kategoriBaris, setKategoriBaris] = useState<Record<number, string>>({});`

```text
pemilih bertingkat katalog: kategori per baris hanya menyaring pilihan barang (tidak dikirim ke server)
```

### EditorBarisPenjualan > tambahKategori

Pada `...s.filter((b) => barisDipakai(b) || b.barangId !== "" || b.nama.trim() !== "" || b.deskripsi.trim() !== ""),`

```text
baris kosong yang belum diisi apa pun diganti isi kategori
```

### EditorBarisPenjualan

Pada `<p className="petunjuk flex items-center gap-1 md:hidden">`

```text
tabel baris tetap tabel di HP; petunjuk dan bayangan tepi menandakan kolom lain bisa digeser (tinjauan akhir no. 10)
```

### EditorBarisPenjualan > hargaTerkunci

Pada `const hargaTerkunci = !bolehNego;`

```text
tanpa hak nego harga dan nama baca saja, termasuk baris bebas dari nilai awal (halaman ubah): server
selalu menolak baris bebas untuk pengguna tanpa harga.nego (periksaHakBarisBebas)
```

## src/komponen/penjualan/EditorRencanaTermin.tsx

### ButirTerminAwal

Pada `export type ButirTerminAwal = { label: string; mode: "PERSEN" | "NOMINAL"; nilai: string; jatuhTempo: string }`

```text
Editor rencana termin (D2 §3.8, §7.4). Butir terakhir selalu menutup sisa nilai kontrak, jadi jenis dan nilainya
tidak diisi. Angka pratinjau dari pratinjauTerminKlien (meniru selesaikanRencana dan brutoRencana server). Isian
tersembunyi `namaInput` berisi JSON [{ label, mode, nilai, jatuhTempo }] yang dibaca bacaRencanaTermin.
```

### EditorRencanaTermin > basis

Pada `basis: number;`

```text
total dokumen sebelum PPN
```

### EditorRencanaTermin > kiriman

Pada `const kiriman = butir.map((b, i) => (i === butir.length - 1 ? { label: b.label, mode: "PERSEN", nilai: "", jat`

```text
butir terakhir dikirim tanpa nilai dan berjenis persen: server menutup sisanya
```

## src/komponen/penjualan/EditorTeksBaris.tsx

### BarisTeksAwal

Pada `export type BarisTeksAwal = {`

```text
Editor teks baris untuk halaman Ubah tampilan penawaran, pesanan, dan faktur (D2 §7.2). Hanya kolom tampilan yang
diubah: nama tampil, deskripsi, satuan, keterangan, seksi (mode event), dan urutan. Jumlah, harga, dan barang tidak
pernah ikut terkirim. Isian tersembunyi `baris` berisi JSON [{ id, nama, deskripsi, satuan, keterangan, urutan,
bagian? }] untuk semua baris (bacaBarisTampilan); nama yang tidak berubah tidak diperiksa hak nego di server.
```

### BarisTeksAwal > label

Pada `label: string;`

```text
label katalog, mis. "JSA-001 - Sound system"
```

### BarisTeksAwal > namaKatalog

Pada `namaKatalog: string;`

```text
nama dan satuan katalog untuk placeholder (kosong = memakai katalog)
```

### EditorTeksBaris > event

Pada `event: boolean;`

```text
mode event: kolom seksi tampil dan ikut terkirim
```

### EditorTeksBaris > bolehNego

Pada `bolehNego: boolean;`

```text
tanpa hak nego harga, nama tampil baca saja (mengganti nama butuh harga.nego, D2 §7.4)
```

## src/komponen/penjualan/FormulirItemKatalog.tsx

### NilaiItemKatalog

Pada `export type NilaiItemKatalog = {`

```text
Formulir tambah atau ubah item katalog. Bila komponen paket diisi, harga satuan dihitung dari komponen (server
menghitung ulang) dan isian harga dikunci. Pemilik perusahaan hanya dipilih saat item dibuat.
```

### FormulirItemKatalog > daftarPerusahaan

Pada `daftarPerusahaan: { id: string; nama: string }[] | null;`

```text
diisi hanya saat item baru: pilihan pemilik
```

### FormulirItemKatalog > bolehJadiPaket

Pada `bolehJadiPaket: boolean;`

```text
false bila item ini sudah menjadi komponen paket lain
```

### FormulirItemKatalog > pilihanSah

Pada `const pilihanSah = daftarPerusahaan ? pilihanKomponen.filter((p) => p.perusahaanId === null || p.perusahaanId `

```text
saat item baru, komponen harus milik perusahaan yang dipilih atau bersama (server memeriksa ulang)
```

## src/komponen/penjualan/IsianKwitansi.tsx

### IsianKwitansi

Pada `export default function IsianKwitansi({`

```text
Isian kuitansi penerimaan dan uang muka (D2 §7.5): judul, nomor cetak, terima dari, keperluan, kop, dan catatan
(penerimaan). Tanpa hook, boleh menjadi anak FormulirAksi. Nama isian = KOLOM_TEKS_PENERIMAAN atau
KOLOM_TEKS_UANG_MUKA ditambah kopSuratId dan nomorCetak.
```

### IsianKwitansi > namaPelanggan

Pada `namaPelanggan?: string;`

```text
placeholder "Terima dari"
```

### IsianKwitansi > denganCatatan

Pada `denganCatatan?: boolean;`

```text
penerimaan punya kolom catatan; uang muka tidak
```

## src/komponen/penjualan/KelolaKatalog.tsx

### KategoriKelola

Pada `export type KategoriKelola = { id: string; nama: string; indukId: string | null; urutan: number; aktif: boolea`

```text
Halaman kelola katalog harga (klien): cari, tampilkan nonaktif, tambah dan ubah kategori, aktif/nonaktif, dan
urutan kategori serta item lewat seret (layar lebar) atau tombol naik turun (semua layar). Urutan dikirim sebagai
daftar lengkap satu wadah; server menolak daftar dari layar basi.
```

### KelolaKatalog > simpanUrutan

Pada `const simpanUrutan = (jenis: "kategori" | "item", wadah: string | null, ids: string[], id: string, ke: number)`

```text
Pindahkan `id` ke posisi `ke` (indeks di daftar lengkap wadah), lalu simpan urutan lengkap wadah itu.
```

### KelolaKatalog > geser

Pada `const geser = (jenis: "kategori" | "item", wadah: string | null, tampil: string[], id: string, arah: -1 | 1) =`

```text
Geser satu langkah di antara saudara yang tampil (yang tersembunyi tetap di tempatnya relatif).
```

### FormKategori

Pada `function FormKategori({ kategori, akar, adaAnak = false, selesai }: { kategori: KategoriKelola | null; akar: K`

```text
Formulir tambah (kategori null) atau ubah kategori. Induk hanya kategori tingkat atas.
```

## src/komponen/penjualan/LencanaStatusKomersial.tsx

### GAYA_STATUS_KOMERSIAL

Pada `export const GAYA_STATUS_KOMERSIAL: Record<StatusKomersial, { label: string; cls: string }> = {`

```text
Label dan warna status klien penawaran (D2 §7.2).
```

## src/komponen/penjualan/PanelTermin.tsx

### Props > bolehUbah

Pada `bolehUbah: boolean;`

```text
hak pesanan.ubah: terbitkan dan batalkan tagihan
```

### Props > bolehBayar

Pada `bolehBayar: boolean;`

```text
tautan "Catat pembayaran" (uang-muka.buat dan pesanan belum difaktur semua)
```

### Props > lihatBayar

Pada `lihatBayar: boolean;`

```text
uang-muka.lihat dan penerimaan.lihat: angka diterima, dibayar, sisa, progres, dan status bayar per butir.
Tanpa itu panel hanya menampilkan rencana dan status tagih (tinjauan P27 R4).
```

### PanelTermin

Pada `export default function PanelTermin(p: Props) {`

```text
Termin pembayaran (D2 §3.8, §7.3). Penawaran: tabel rencana saja (nilai termasuk PPN dari brutoRencana, butir
terakhir menutup sisa PPN). Pesanan: progres dari hitungProgresTermin beserta tombol per butir (terbitkan dan
batalkan tagihan memakai aksi P25, catat pembayaran ke formulir uang muka). Tombol cetak tagihan dipasang P45.
```

Pada `` <span className={`lencana ${b.ditagihPada ? GAYA_STATUS_BUTIR.Ditagih : GAYA_STATUS_BUTIR["Belum ditagih"]}`}> ``

```text
status bayar (Lunas, Dibayar sebagian, lewat jatuh tempo) bersumber dari uang muka dan penerimaan
```

### AksiButir

Pada `function AksiButir({ pesananId, butir: b, bolehUbah, bolehBayar, lihatBayar }: { pesananId: string; butir: Pro`

```text
Tombol per butir. Tanpa lihatBayar (tinjauan perbaikan P27 R5) tombol hanya mengikuti status tagih, supaya pemegang
pesanan.ubah tanpa hak lihat uang muka dan penerimaan tidak bisa menyimpulkan butir mana yang sudah dibayar dari
tombol yang muncul. Server tetap menolak terbitkan butir yang sudah lunas, batal butir yang sudah dibayar, dan bayar
yang melebihi sisa.
```

### AksiButir > batal

Pada `const batal = bolehUbah && !!b.ditagihPada && (!lihatBayar || b.dibayar.isZero());`

```text
server menolak batal bila butir sudah punya uang muka; dibayar menghitung semua uang muka butir
```

### AksiButir > cetak

Pada `const cetak = !!b.ditagihPada;`

```text
PDF tagihan termin hanya untuk butir yang sudah diterbitkan (halaman pesanan sudah memeriksa pesanan.lihat, hak cetak
tagihan termin); angka bayar di PDF disaring dataCetakUntukPengguna, jadi tidak bergantung lihatBayar
```

## src/komponen/penjualan/PemilihBarisPesanan.tsx

### PemilihBarisPesanan

Pada `<div className="md:hidden space-y-3">`

```text
Mobile (< md): satu kartu per baris
```

Pada `<div className="hidden md:block kartu kartu-tabel"><div className="bungkus-tabel">`

```text
Desktop (md+): tabel biasa
```

## src/komponen/penjualan/PemilihBarisRetur.tsx

### BarisFakturOpsi

Pada `type BarisFakturOpsi = { id?: string; barangId: string; labelBarang: string; jumlah: number; sisa?: number };`

```text
`id` (opsional, retur penjualan): id baris faktur. Bila ada, JSON memakai `barisFakturId` dan `sisa` menjadi batas
isian; tanpa `id` (retur pembelian) perilaku lama per barangId.
```

## src/komponen/penjualan/TagihanTerminTersimpan.tsx

### TagihanTerminTersimpan

Pada `export default async function TagihanTerminTersimpan({ butir, pengguna }: { butir: readonly ButirTagihan[]; pe`

```text
Tagihan termin per butir di halaman detail pesanan: tombol Cetak (panel P31 dengan Simpan PDF ke Lampiran, hanya
untuk butir yang sudah ditagih) dan daftar lampiran butir itu (jenis lampiran `rencana-termin`). Butir yang belum
ditagih hanya tampil bila masih punya berkas yang terlihat bagi pengguna, misalnya sesudah tagihannya dibatalkan.
Hak dan lingkup dibaca ulang di sini: panel cetak butuh pesanan.lihat, daftar lampiran memakai syarat berkas terlihat
(hak lihat jenis, folder terbatas, proyek terbatas), jadi berkas yang tersembunyi tidak ikut menampilkan butirnya.
```

## src/komponen/penjualan/TeksBerbutir.tsx

### Isi

Pada `function Isi({ isi }: { isi: PotonganTeks[] }) {`

```text
Teks berbutir (deskripsi baris, catatan, syarat) sebagai paragraf dan daftar (D2 §6.3, §7.2). Isinya dirender
sebagai teks React biasa, tanpa dangerouslySetInnerHTML, jadi markup di teks pengguna tidak pernah dijalankan.
```

### kelompokkan

Pada `function kelompokkan(baris: BarisTeks[]): Blok[] {`

```text
Butir berurutan menjadi satu daftar; sub-butir menempel ke butir sebelumnya (atau butir kosong bila tidak ada).
```

## src/lib/aksi/penjualan.ts

### NOL

Pada `const NOL = D(0);`

```text
Aksi dokumen penjualan. Perusahaan (D1 §3.3): penawaran dan pesanan adalah dokumen akar (isian perusahaanId, kalau
kosong lingkup), dokumen lain mewarisi induknya, dan jurnal selalu mengikuti dokumennya. Pengaturan pajak dan termin
dibaca dari perusahaan dokumen. Perluasan D2 §6.1: mode event, baris bebas, diskon dan management fee, rencana
termin, teks surat, kop, nomor cetak; faktur dan retur memakai baris per id (jalur lama dipertahankan untuk pemanggil
lama). Penawaran dari lead CRM (D4 §3.8). Pembantu murni ada di dokumenPenjualan.ts, rencanaTermin.ts, nomorCetak.ts,
dan barangLainLain.ts supaya tidak menjadi endpoint publik.
```

### bacaBarisJumlah

Pada `function bacaBarisJumlah<T extends { barangId?: string; jumlah?: string | number }>(`

```text
Baris jumlah saja (pengiriman).
```

### statusFaktur

Pada `function statusFaktur(total: Desimal, dibayar: Desimal, retur: Desimal): "DRAF" | "SEBAGIAN" | "LUNAS" {`

```text
Status faktur dari total, penerimaan, dan retur: LUNAS bila (dibayar + retur) ≥ total.
```

### pastikanFeeTidakNegatif

Pada `function pastikanFeeTidakNegatif(fee: Desimal) {`

```text
Management fee hasil hitung wajib >= 0 di semua dokumen (KONTRAK-TAMBAHAN P23); fee negatif membuat jurnal tidak seimbang.
```

### bacaNomorCetakIsian

Pada `function bacaNomorCetakIsian(dataFormulir: FormData, jenis: JenisNomorCetak, perusahaanId: string) {`

```text
Isian nomor cetak manual (dipangkas, unik per perusahaan di tabel jenisnya); kosong = null, sehingga nomor otomatis
dialokasikan di transaksi dokumen bila format jenis itu aktif.
```

### nomorCetakDokumen

Pada `async function nomorCetakDokumen(tx: KlienTransaksi, manual: string | null, p: { perusahaanId: string; jenis: `

```text
Nomor manual, atau nomor otomatis dari FormatNomor perusahaan dokumen (null bila format belum ada atau nonaktif).
```

### tulisBernomor

Pada `function tulisBernomor<T>(nomorCetak: string | null, kerja: () => Promise<T>): Promise<T> {`

```text
Penulisan dokumen bernomor cetak: P2002 pada unik nomor cetak menjadi "Nomor cetak ... sudah dipakai dokumen lain."
```

### kopIsian

Pada `function kopIsian(dataFormulir: FormData): string | null {`

```text
Kop isian formulir untuk dokumen; null = kop bawaan perusahaan. Kop harus milik perusahaan dokumen dan belum dihapus.
```

### bacaDokumenAkar

Pada `async function bacaDokumenAkar(pengguna: PenggunaSesi, dataFormulir: FormData, dokumen: "penawaran" | "pesanan`

```text
Isian bersama penawaran dan pesanan (D2 §3.1-§3.4, §3.8). Urutan pemeriksaan lama tetap: pelanggan, baris, harga,
proyek; perusahaan (akar) dan kepemilikan barang di antaranya (D1 §8.3). PPN hanya untuk tampilan dan nilai termin.
```

Pada `await periksaHakBarisBebas(db, pengguna, daftarBaris);`

```text
baris bebas, baris JASA-LAIN, dan nama barang katalog yang diganti butuh harga.nego (tinjauan P23 S2)
```

### bacaDokumenAkar > perusahaanId

Pada `const perusahaanId = await perusahaanDokumenBaru(dataFormulir);`

```text
dokumen akar (D1 §3.3): perusahaan dari isian atau lingkup; barang dan proyek harus milik perusahaan itu
```

### dataKepalaAkar

Pada `function dataKepalaAkar(a: Awaited<ReturnType<typeof bacaDokumenAkar>>) {`

```text
Kolom kepala bersama penawaran dan pesanan hasil bacaDokumenAkar.
```

### selesaikanBaris

Pada `async function selesaikanBaris(tx: KlienTransaksi, baris: readonly BarisDokumenPenjualan[]) {`

```text
Baris bebas diselesaikan ke Barang JASA-LAIN di dalam transaksi dokumen (D2 §3.3 langkah 7).
```

### dataBarisPesanan

Pada `function dataBarisPesanan(baris: readonly (BarisDokumenPenjualan & { barangId: string })[]) {`

```text
Baris pesanan (nested create): seperti dataBarisDokumen, tanpa kolom subtotal (BarisPesananPenjualan tidak punya).
```

### buatPenawaran

Pada `export async function buatPenawaran(dataFormulir: FormData) {`

```text
---------- Penawaran Penjualan ----------
```

### buatPenawaran > leadId

Pada `const leadId = rapikanTeks(dataFormulir.get("leadId"));`

```text
penawaran dari lead CRM (D4 §3.8): butuh hak lihat lead; lead dan perusahaannya diperiksa di dalam transaksi
```

### buatPenawaran > penawaran > data

Pada `...dataLangsungDisetujui(pengguna),`

```text
Penawaran belum ikut alur persetujuan (tidak menghasilkan jurnal); lihat DOKUMENTASI-PERSETUJUAN-KURS-BACKUP.md
```

### buatPenawaran > tautanLead

Pada `const tautanLead = leadId ? tautanLeadNotifikasi(leadId) : null;`

```text
detail lead bila halaman CRM sudah ada (P32 mengisi tautanLeadNotifikasi), bila belum daftar penawaran
```

### konversiPenawaranKePesanan > penawaran

Pada `const penawaran = await pastikanTerakses(`

```text
pemeriksaan awal saja; isi yang disalin dibaca ulang di dalam transaksi sesudah klaim (perbaikan P25)
penawaran perusahaan yang tidak boleh diakses diperlakukan sama dengan penawaran yang tidak ada (temuan tinjau T1 no. 1)
```

### konversiPenawaranKePesanan > { count }

Pada `const { count } = await tx.penawaranPenjualan.updateMany({`

```text
klaim penawaran lebih dulu, supaya dua konversi bersamaan tidak sama-sama lolos; status komersial ikut disyaratkan
supaya penawaran yang baru saja ditolak atau kedaluwarsa tidak ikut dikonversi (tinjauan P23 R5)
```

### konversiPenawaranKePesanan > isi

Pada `const isi = await tx.penawaranPenjualan.findUniqueOrThrow({`

```text
klaim sudah memegang kunci baris penawaran, jadi ubahPenawaran yang selesai sebelum klaim sudah terlihat di sini
dan ubahPenawaran sesudahnya ditolak (penawaran tidak lagi DRAF). Kepala, baris, dan rencana termin dibaca di
sini, bukan dari bacaan di luar transaksi (perbaikan P25).
```

### konversiPenawaranKePesanan

Pada `await tx.pesananPenjualan.create({`

```text
pesanan mewarisi perusahaan penawaran (dokumen anak, D1 §3.3), juga bila perusahaannya sudah diarsipkan
```

### buatPesanan

Pada `export async function buatPesanan(dataFormulir: FormData) {`

```text
---------- Pesanan Penjualan ----------
```

Pada `` if (String(dataFormulir.get("lanjut") ?? "") === "faktur") redirect(`/penjualan/faktur/baru?pesananId=${pesana ``

```text
Jalan pintas "Simpan & Buat Faktur": pesanan tetap tercatat (kontrak), langsung ke komposer faktur pesanan ini
```

### buatPengiriman

Pada `export async function buatPengiriman(dataFormulir: FormData) {`

```text
---------- Pengiriman Pesanan ----------
```

Pada `for (const l of daftarBaris) {`

```text
tidak boleh mengirim lebih dari sisa pesanan; barang harus sama dengan baris pesanannya (pola TB, tinjauan P13)
```

### buatPengiriman > perusahaanId

Pada `const perusahaanId = perusahaanDariInduk(pesanan, dataFormulir);`

```text
dokumen anak mewarisi perusahaan pesanan; gudang harus milik perusahaan itu atau bersama
```

### buatPengiriman

Pada `await kunciStokUrut(tx, daftarBaris.filter((l) => daftarJenis.get(l.barangId) === "BARANG").map((l) => ({ bara`

```text
Kunci dulu (stok lalu baris pesanan, urut id), baru baris pesanan dibaca ulang dan surat jalan ditulis (tinjauan
perbaikan P27 S1). Faktur atau surat jalan lain atas baris yang sama yang selesai lebih dulu ikut terhitung: sisa
kirim diperiksa ulang, dan porsi "sudah difaktur" dihitung dari jumlahDifaktur yang segar.
```

### buatPengiriman > [segar, daftarBarang]

Pada `tx.barang.findMany({ where: { id: { in: daftarBaris.map((l) => l.barangId) } }, select: { id: true, hargaBeli:`

```text
harga pokok rata-rata dibaca sesudah kunci stok, jadi sama dengan nilai saat stok dikurangi
```

### buatPengiriman > barisNilai

Pada `const barisNilai = daftarBaris.map((l) => {`

```text
nilai barang keluar = harga pokok rata-rata saat ini; porsi yang sudah difaktur lebih dulu langsung jadi HPP
```

### pengiriman > data > tanggal

Pada `tanggal: new Date(),`

```text
tanggal diambil sesudah kunci, jadi faktur yang selesai lebih dulu selalu bertanggal lebih awal dari surat jalan
ini (pemeriksaan "surat jalan sesudah faktur" di hapus faktur, tinjauan perbaikan P27 S2)
```

### buatPengiriman

Pada `if (daftarJenis.get(baris.barangId) === "BARANG") {`

```text
JASA tidak punya stok: surat jalan hanya mencatat bahwa jasanya sudah diserahkan
```

### bagiUlangJalurLama

Pada `function bagiUlangJalurLama(`

```text
---------- Faktur Penjualan ----------
```

Pada `function bagiUlangJalurLama(`

```text
Jalur lama di dalam transaksi (tinjauan P25 R6 dan T1): pembagian diulang dari baris pesanan dan baris SJ yang dibaca
sesudah semua baris pesanan dikunci (buatFaktur), jadi faktur lain yang selesai lebih dulu ikut terhitung dan kiriman
yang masih muat di baris lain tetap lolos seperti kode lama. Subtotal di luar transaksi sudah dipakai untuk diskon,
fee, dan PPN; bila pembagian baru memberi subtotal lain (pembulatan nilai per potongan), kiriman ditolak supaya angka
faktur tidak bergeser diam-diam.
```

### Konsumsi

Pada `type Konsumsi = { barisPengirimanId: string; jumlah: Desimal; nilaiTransit: Desimal };`

```text
Satu baris SJ yang dikonsumsi satu baris faktur (ditulis ke KonsumsiSuratJalan).
```

### konsumsiSj

Pada `async function konsumsiSj(tx: KlienTransaksi, where: Prisma.BarisPengirimanWhereInput, butuh: Desimal, catatan`

```text
Konsumsi baris SJ urut tanggal SJ lalu id sampai `butuh` habis. Baris SJ sudah dikunci (kunciBarisSuratJalanPesanan),
jadi sisa yang dibaca di sini tidak bisa diambil faktur lain sebelum transaksi ini selesai (tinjauan P27 S1).
Mengembalikan jumlah yang belum terpenuhi.
```

### konsumsiSjYatim

Pada `async function konsumsiSjYatim(`

```text
Baris SJ "yatim": barang terkirim yang belum difaktur, padahal baris pesanannya sudah penuh ditagih. Ini terjadi pada
data dari kode lama, yang menaikkan jumlahDifaktur di baris pesanan pertama tetapi mengonsumsi SJ per barang. Baris
itu tidak akan pernah mengonsumsinya sendiri, jadi potongan faktur berbarang sama yang kekurangan SJ mengambilnya
lintas baris (urut tanggal SJ), supaya HPP per barang sama dengan kode lama dan transit tidak tertahan selamanya
(tinjauan P25 T1). Data yang dibuat kode baru tidak punya SJ yatim, jadi hasilnya sama dengan konsumsi per baris.
Konsumsinya ikut tercatat di KonsumsiSuratJalan, jadi hapus faktur membalik baris SJ yang persis sama (tinjauan P27 T1).
```

### buatFaktur > masukan

Pada `const masukan = bacaBarisFaktur(dataFormulir);`

```text
jalur ID (komposer, baris per barisPesananId) atau jalur lama ({ barangId, jumlah, harga }), D2 §3.5
```

### buatFaktur > indukPerusahaan

Pada `const indukPerusahaan = await db.pesananPenjualan.findUnique({ where: { id: pesananId }, select: { perusahaanI`

```text
catatan A D1 §3.3: pengaturan pajak perusahaan pesanan dibaca di posisi lama supaya urutan pesan galat tetap;
pesanan yang tidak ada memakai utama sementara, lalu findUniqueOrThrow di bawah melempar galat lama
```

### buatFaktur

Pada `if (indukPerusahaan) await pastikanTerakses(indukPerusahaan, PESAN_DATA_TIDAK_ADA, pengguna);`

```text
pesanan perusahaan yang tidak boleh diakses ditolak sama dengan pesanan yang tidak ada (temuan tinjau T1 no. 1)
```

Pada `if (pengirimanId) {`

```text
surat jalan rujukan (opsional) harus milik pesanan ini, jadi otomatis milik perusahaan yang sama (tinjauan P23 R4)
```

### buatFaktur > daftarBaris

Pada `const daftarBaris = siapkanBarisFaktur(pesanan, masukan, masukan.jalur === "LAMA" ? await bacaTerkirimBelumDif`

```text
harga, frekuensi, dan teks baris dari pesanan (jalur ID); jalur lama memeriksa sisa per barang seperti kode lama dan
mendahulukan baris pesanan yang barangnya sudah dikirim (tinjauan P25 T1)
```

### buatFaktur > { jenisDiskon, nilaiDiskon, diskon }

Pada `const { jenisDiskon, nilaiDiskon, diskon } = bacaDiskonFaktur(dataFormulir, subtotal, pesanan, ctx);`

```text
Diskon faktur: kontra-pendapatan; DPP PPN = subtotal − diskon + fee (UU PPN Pasal 1 angka 18), omzet PPh Final tetap bruto
```

### buatFaktur > pelanggan

Pada `const pelanggan = await db.pelanggan.findUniqueOrThrow({ where: { id: pesanan.pelangganId }, select: { mataUan`

```text
Mata uang transaksi: pilihan formulir, kalau kosong mengikuti mata uang bawaan pelanggan.
Kolom uang faktur (total/dpp/ppn/diskon) SELALU rupiah; `nilaiAsli` menyimpan total dalam mata uang dokumen.
```

### buatFaktur > pengaturanDokumen

Pada `const pengaturanDokumen = await db.pengaturanDokumenPenjualan.findUnique({ where: { perusahaanId }, select: { `

```text
teks surat, kop, dan kolom event diwarisi pesanan; kunci teks yang ada di formulir menimpa warisan (D2 §3.5)
```

### buatFaktur

Pada `bacaJatuhTempo(dataFormulir, pengaturan.terminHari, new Date());`

```text
jatuh tempo isian diperiksa di posisi lama (urutan pesan galat tetap); tanggal faktur dan jatuh tempo yang disimpan
dihitung ulang di dalam transaksi sesudah kunci baris pesanan
```

### buatFaktur > perluPersetujuan

Pada `const perluPersetujuan = await persetujuanWajib(db);`

```text
Alur persetujuan: kalau dinyalakan, faktur lahir sebagai DRAFT dan jurnalnya baru dicatat saat disetujui
```

### buatFaktur > kopSuratId

Pada `const kopSuratId = kopDariFormulir`

```text
kop isian harus milik perusahaan dokumen; kop warisan pesanan yang sudah dihapus dilepas saja
```

### buatFaktur

Pada `await kunciBarisPesananPenjualan(tx, pesananId);`

```text
Semua baris pesanan dikunci urut id lalu dibaca ulang (tinjauan P25 R6, P27 R1 dan R2). Faktur
serentak atas pesanan yang sama berjalan bergiliran, jadi pembagian jalur lama dan konteks prorata dihitung dari
keadaan sesudah faktur sebelumnya selesai.
```

### buatFaktur > tanggal

Pada `const tanggal = new Date();`

```text
Tanggal faktur diambil sesudah kunci, seperti surat jalan (tinjauan perbaikan P27 tahap 2 T3): urutan tanggal faktur
dan surat jalan satu pesanan sama dengan urutan commit, jadi pemeriksaan "lebih baru" dan "SJ sesudah faktur" di
hapus tidak bisa saling menahan. Jatuh tempo bawaan dihitung dari tanggal ini.
```

### buatFaktur > difaktur

Pada `const difaktur = new Map(segar.baris.map((b) => [b.id, D(b.jumlahDifaktur)]));`

```text
kedua jalur: faktur lain yang dibuat bersamaan tidak boleh membuat baris pesanan tertagih melebihi jumlahnya
(tinjauan P23 R1); kiriman sah tidak pernah memicunya karena sisa sudah diperiksa sebelum transaksi. Diperiksa
dari baris yang dibaca sesudah kunci SEBELUM ditulis, supaya pesan ini yang muncul, bukan pelanggaran CHECK
jumlahDifaktur <= jumlah (tinjauan perbaikan P27 S2).
```

### buatFaktur > diskonSegar

Pada `const diskonSegar = bacaDiskonFaktur(dataFormulir, subtotal, pesanan, ctxSegar).diskon;`

```text
Diskon dan fee warisan (prorata, faktur penutup mengambil sisa) dihitung ulang dari baris dan faktur yang dibaca
sesudah kunci. Bila berbeda dengan hitungan di luar transaksi (faktur lain selesai lebih dulu, mis. faktur ini
ternyata menutup pesanan), tolak supaya angka faktur tidak bergeser diam-diam (tinjauan P27 R2).
```

### buatFaktur

Pada `await kunciBarisSuratJalanPesanan(tx, pesananId, barisFaktur.filter((l) => daftarJenis.get(l.barangId) === "BA`

```text
HPP diakui untuk barang yang sudah dikirim: konsumsi baris SJ baris pesanan ini (urut tanggal) yang belum difaktur.
Konsumsinya terjadi SEKARANG (saat draf) karena baris surat jalan tidak boleh dipakai dua faktur; nilainya disimpan
per baris faktur supaya jurnal HPP bisa dicatat belakangan saat faktur disetujui, dan setiap baris SJ yang dipakai
dicatat di KonsumsiSuratJalan supaya hapus faktur membaliknya persis (tinjauan P27 T1, S2). Baris SJ barang ini
dikunci dulu, urut id, sesudah kunci baris pesanan (tinjauan P27 S1).
Jalur lama: jumlah per barang sudah dibagi ke baris pesanannya (siapkanBarisJalurLama), jadi selalu per id.
```

### buatFaktur > sisaUangMuka

Pada `let sisaUangMuka = uangMuka;`

```text
Uang muka pesanan dipakai urut tanggal (FIFO); dibaca ulang di dalam transaksi supaya dua faktur bersamaan tidak memakai DP yang sama
```

### buatFaktur

Pada `if (perluPersetujuan) return;`

```text
jurnal dan nomor cetak otomatis dicatat saat faktur disetujui (src/lib/persetujuan.ts)
```

Pada `if (!nomorCetakManual) {`

```text
Nomor cetak faktur dialokasikan saat jurnalnya dicatat (D2 §3.7). Jalur langsung: sekarang, sebelum jurnal; hanya
ditulis bila faktur belum bernomor (nomor manual tidak pernah ditimpa).
```

### buatPenerimaan

Pada `export async function buatPenerimaan(dataFormulir: FormData) {`

```text
---------- Penerimaan Penjualan ----------
```

### buatPenerimaan > indukPerusahaan

Pada `const indukPerusahaan = await db.fakturPenjualan.findUnique({ where: { id: fakturId }, select: { perusahaanId:`

```text
catatan A D1 §3.3: akun PPh 23 dibayar dimuka dari pengaturan perusahaan faktur, di posisi pemeriksaan lama
```

### buatPenerimaan

Pada `if (indukPerusahaan) await pastikanTerakses(indukPerusahaan, PESAN_DATA_TIDAK_ADA, pengguna);`

```text
faktur perusahaan yang tidak boleh diakses ditolak sama dengan faktur yang tidak ada (temuan tinjau T1 no. 1)
```

### buatPenerimaan > perusahaanId

Pada `const perusahaanId = perusahaanDariInduk(faktur, dataFormulir);`

```text
dokumen anak mewarisi perusahaan faktur; akun kas harus milik perusahaan itu atau bersama
```

### buatPenerimaan > teks

Pada `const teks = bacaTeksDokumen(dataFormulir, KOLOM_TEKS_PENERIMAAN);`

```text
kuitansi (D2 §3.1): judul, terima dari, keperluan, catatan, kop, nomor cetak
```

### buatRetur

Pada `export async function buatRetur(dataFormulir: FormData) {`

```text
---------- Retur Penjualan ----------
```

### buatRetur > masukan

Pada `const masukan = bacaBarisRetur(dataFormulir, "Minimal 1 baris barang wajib diretur");`

```text
jalur ID (baris per barisFakturId) atau jalur lama ({ barangId, jumlah }), D2 §3.6
```

### buatRetur > perusahaanId

Pada `const perusahaanId = perusahaanDariInduk(faktur, dataFormulir);`

```text
dokumen anak mewarisi perusahaan faktur; gudang harus milik perusahaan itu atau bersama
```

### buatRetur > returSebelumnya

Pada `const returSebelumnya = faktur.retur.flatMap((r) => r.baris);`

```text
tidak boleh meretur lebih dari jumlah yang pernah difakturkan (dikurangi retur sebelumnya); harga dan frekuensi
dari baris faktur yang dicocokkan
```

### buatRetur > { diskon, fee, dpp, ppn, total }

Pada `const { diskon, fee, dpp, ppn, total } = nilaiRetur(faktur, barisRetur, { sebelumnya: faktur.retur, menutup: r`

```text
diskon dan management fee faktur ikut dibalik prorata nilai baris yang diretur, dibatasi sisa sesudah retur
sebelumnya; retur yang menutup semua baris mengambil sisanya (tinjauan P23 R3)
```

### buatRetur > jurnal

Pada `const jurnal = await catatJurnalReturPenjualan(tx, { nomor: retur.nomor, total, ppn, diskon, fee, perusahaanId`

```text
perusahaan dikirim eksplisit (G5), tidak dibaca ulang dari nomor retur
```

### buatUangMuka

Pada `export async function buatUangMuka(dataFormulir: FormData) {`

```text
---------- Uang Muka Pelanggan (DP pesanan) ----------
```

Pada `export async function buatUangMuka(dataFormulir: FormData) {`

```text
DP diterima di muka atas sebuah pesanan: Dr Kas/Bank / Cr Uang Muka Pelanggan; dipakai mengurangi piutang saat faktur dibuat.
```

### buatUangMuka > perusahaanId

Pada `const perusahaanId = perusahaanDariInduk(pesanan, dataFormulir);`

```text
dokumen anak mewarisi perusahaan pesanan; akun kas harus milik perusahaan itu atau bersama
```

### buatUangMuka > nilaiBruto

Pada `let nilaiBruto: Desimal;`

```text
Batas wajar: seluruh DP ≤ nilai pesanan termasuk PPN. Pesanan bertermin memakai tarif PPN pesanan dan rumus bruto
termin (butir terakhir menutup sisa), supaya termin terakhir bisa dibayar penuh (KONTRAK-TAMBAHAN P23). Pesanan
tanpa termin memakai rumus lama dari pengaturan perusahaan pesanan.
```

### buatUangMuka > teks

Pada `const teks = bacaTeksDokumen(dataFormulir, KOLOM_TEKS_UANG_MUKA);`

```text
kuitansi DP (D2 §3.1): judul, terima dari, keperluan, kop, nomor cetak
```

### buatUangMuka

Pada `if (rencanaTerminId) await pastikanPembayaranTermin(tx, { rencanaTerminId, pesananId, jumlah });`

```text
pembayaran termin: butir milik pesanan ini, dikunci, dan Σ uang muka butir ≤ nilai butir termasuk PPN (D2 §3.8)
```

### buatPenawaranFormulir

Pada `export async function buatPenawaranFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {`

```text
---------- Varian untuk <FormulirAksi> (mengembalikan pesan error, bukan throw) ----------
```

### konversiPenawaranKePesananFormulir

Pada `export async function konversiPenawaranKePesananFormulir(penawaranId: string) {`

```text
Dipakai lewat .bind(null, penawaranId); argumen (prevState, dataFormulir) dari useActionState sengaja diabaikan
```

## src/lib/rencanaTermin.ts

### Klien

Pada `type Klien = PrismaClient | Prisma.TransactionClient;`

```text
Rencana termin penawaran dan pesanan (D2 §3.8): validasi dan hitung butir, nilai termasuk PPN, batas pembayaran per
butir, aturan ubah, dan progres per pesanan. Berkas ini bukan "use server": pembantu untuk aksi (P23, P25) dan
halaman. Tagihan termin bukan faktur dan tidak pernah menyentuh jurnal; pembayarannya berupa uang muka.
```

### ButirTerminMasukan

Pada `export type ButirTerminMasukan = { label?: unknown; mode?: unknown; nilai?: unknown; jatuhTempo?: unknown };`

```text
Satu butir kiriman formulir (isian tersembunyi `rencanaTermin`, JSON larik).
```

### ButirTermin

Pada `export type ButirTermin = { no: number; label: string; mode: JenisNilai; nilai: Desimal; jumlah: Desimal; pers`

```text
Butir hasil hitung, siap disimpan ke RencanaTermin.
```

### bacaRencanaTermin

Pada `export function bacaRencanaTermin(dataFormulir: FormData, kunci = "rencanaTermin"): ButirTerminMasukan[] {`

```text
Membaca isian `rencanaTermin`. Tidak ada, kosong, atau "[]" berarti tanpa termin.
```

### bacaTanggalButir

Pada `function bacaTanggalButir(nilai: unknown, n: number): Date | null {`

```text
Tanggal "YYYY-MM-DD" dibaca jam 12.00 (pola aksi lama, mis. prive); kosong = null, salah = galat.
```

### selesaikanRencana

Pada `export function selesaikanRencana(butir: readonly ButirTerminMasukan[], basisMentah: Desimal | number | string`

```text
Menyelesaikan rencana termin terhadap basis (= total dokumen, DPP kontrak sebelum PPN). Butir terakhir selalu
menutup sisa (basis dikurangi butir sebelumnya), jadi jumlah semua butir tepat sama dengan basis.
```

### selesaikanRencana > persen

Pada `const persen = terakhir ? terbesar(D(100).minus(jumlahkan(hasil.map((h) => h.persen))), D(0)) : uang(jumlah.di`

```text
persen butir terakhir juga menutup sisa, jadi jumlah persen yang tampil dan tercetak selalu 100
```

### brutoButir

Pada `export function brutoButir(jumlah: Desimal | number | string, ppnPersen: Desimal | number | string): Desimal {`

```text
Nilai satu jumlah termasuk PPN dokumen: jumlah + hitungPpn(jumlah, tarif). Dipakai untuk butir selain yang terakhir.
```

### nilaiBrutoKontrak

Pada `export function nilaiBrutoKontrak(total: Desimal | number | string, ppnPersen: Desimal | number | string): Des`

```text
Nilai kontrak termasuk PPN: total + hitungPpn(total, pesanan.ppnPersen), satu kali pembulatan PPN. Untuk pesanan
bertermin, ini juga batas Σ uang muka per pesanan (KONTRAK-TAMBAHAN P23), sehingga termin terakhir bisa dibayar penuh.
```

### brutoRencana

Pada `export function brutoRencana<T extends { no: number; jumlah: Desimal | number | string }>(`

```text
Nilai termasuk PPN setiap butir satu rencana (tampilan, cetak, batas pembayaran, dan progres memakai fungsi ini).
Butir diurutkan menurut nomor. Butir selain yang terakhir = brutoButir(jumlah); butir terakhir = nilaiBrutoKontrak(Σ
jumlah) dikurangi Σ bruto butir sebelumnya, jadi PPN ditutup butir terakhir seperti DPP-nya dan Σ bruto selalu sama
dengan nilai kontrak termasuk PPN. Hasil sejajar dengan butir terurut.
```

### periksaBrutoRencana

Pada `export function periksaBrutoRencana<T extends { no: number; jumlah: Desimal | number | string }>(butir: readon`

```text
Butir yang nilainya termasuk PPN 0 atau kurang ditolak saat rencana disimpan (tinjauan P22 R2): butir terakhir =
kontrak bruto dikurangi bruto butir sebelumnya, yang bisa 0 bila butir sebelumnya dibulatkan ke atas pada nominal sen.
Butir seperti itu akan langsung "Lunas" tanpa dibayar. Pesan sama dengan pratinjauTerminKlien.
```

### dataButirTermin

Pada `export function dataButirTermin(butir: readonly ButirTermin[], perusahaanId: string) {`

```text
Data Prisma butir baru (nested create di penawaran atau pesanan). perusahaanId selalu milik induk (D2 §10.6 no. 7).
```

### salinButirKePesanan

Pada `export function salinButirKePesanan(`

```text
Salinan butir penawaran untuk pesanan hasil konversi (D2 §3.8, §3.9): jumlah dan persen disalin persis karena
basisnya sama; nomor cetak dan tanggal tagih tidak ikut.
```

### pastikanRencanaPesananBolehDiubah

Pada `export function pastikanRencanaPesananBolehDiubah(butir: readonly { label: string; ditagihPada: Date | null; j`

```text
Rencana termin pesanan hanya boleh diganti selama tidak satu butir pun sudah ditagih atau dibayar.
```

### pastikanTagihanBolehDibatalkan

Pada `export function pastikanTagihanBolehDibatalkan(butir: { label: string; jumlahUangMuka: number }) {`

```text
Tagihan termin hanya bisa dibatalkan selama belum ada uang muka untuk butir itu.
```

### periksaBatasTermin

Pada `export function periksaBatasTermin(p: {`

```text
Batas pembayaran satu butir (murni): butir harus milik pesanan uang muka, dan Σ uang muka butir + jumlah baru tidak
boleh melebihi nilai butir termasuk PPN menurut brutoRencana (butir terakhir menutup sisa PPN). `rencana` berisi
semua butir pesanan itu. Batas per pesanan tetap diperiksa aksi uang muka (lihat nilaiBrutoKontrak).
```

### kunciButirTermin

Pada `export async function kunciButirTermin(tx: Klien, rencanaTerminId: string) {`

```text
Mengunci baris butir (FOR UPDATE) di dalam transaksi pemanggil, lalu membaca butir, rencana pesanannya, dan uang muka
butir itu SESUDAH kunci didapat. Semua jalur yang bergantung pada "butir sudah dibayar atau belum" (bayar termin,
batal tagihan) wajib lewat sini supaya tidak berlomba. null bila butir tidak ada.
```

### pastikanPembayaranTermin

Pada `export async function pastikanPembayaranTermin(tx: Klien, p: { rencanaTerminId: string; pesananId: string; jum`

```text
Batas pembayaran butir di dalam transaksi uang muka: lewat kunciButirTermin, jadi dua pembayaran bersamaan untuk butir
yang sama (atau pembayaran dan batal tagihan) tidak sama-sama lolos. PPN memakai tarif pesanan. Mengembalikan butir
untuk keterangan (label).
```

### pastikanBatalTagihanTermin

Pada `export async function pastikanBatalTagihanTermin(tx: Klien, rencanaTerminId: string) {`

```text
Pemeriksaan batalkanTagihanTermin (P25, D2 §6.2) di dalam transaksi batal tagihan: butir dikunci lalu uang mukanya
dihitung ulang, sehingga tagihan tidak bisa dibatalkan bersamaan dengan pembayaran butir yang sama. Butir harus
milik pesanan (bukan penawaran). Mengembalikan butir (nomorCetak lama untuk meta log).
```

### hitungProgresTermin

Pada `export function hitungProgresTermin(`

```text
Progres termin satu pesanan (D2 §3.8, dihitung, tidak disimpan). Semua uang muka pesanan dihitung, termasuk yang
belum disetujui, sama dengan batas pembayaran butir. Penerimaan faktur dihitung jumlah ditambah potongan pajak,
yaitu nilai piutang yang lunas (rumus sisa faktur lama). Lewat jatuh tempo dibandingkan per hari di ZONA_WAKTU.
```

### progresTermin

Pada `export async function progresTermin(klien: Klien, pesananId: string, hariIni: Date = new Date()): Promise<Prog`

```text
Progres termin pesanan dari basis data; null bila pesanan tidak ada.
```
