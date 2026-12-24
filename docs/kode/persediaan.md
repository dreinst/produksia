# Catatan kode: persediaan

## src/komponen/acuan-event/BarisBarang.tsx

### BarisUi

Pada `export type BarisUi = Omit<BarangTim, "qty" | "freq" | "jumlah"> & { teksQty: string; teksFreq: string; teksNe`

```text
Satu barang di tabel RAB. Di layar lebar sel berjajar seperti spreadsheet, di HP baris ini menjadi kartu ringkas yang
dibuka lewat tombol pertama (kelas tabel-rab di globals.css); isiannya sama, jadi tidak ada dua sumber isian. Komponen
memo: mengetik di satu baris tidak merender ulang ratusan baris lain, jadi semua props harus stabil.
```

Pada `export type BarisUi = Omit<BarangTim, "qty" | "freq" | "jumlah"> & { teksQty: string; teksFreq: string; teksNe`

```text
Angka disimpan sebagai teks isian supaya "1," yang belum selesai diketik tidak hilang.
```

### HargaBaris

Pada `export type HargaBaris = number | null | undefined;`

```text
null = belum ada NET, undefined = baru ditambahkan dan dihitung server sesudah disimpan.
```

### Props > net

Pada `net: { h: HargaBarang; satuan: number | null } | null;`

```text
null bagi peran tanpa NET: kolom NET tidak dirender.
```

### BarisBarang > [barisKosong]

Pada `const [barisKosong] = useState(!b.asal && !b.nama);`

```text
Baris yang ditambahkan kosong; jenis isian namanya tidak boleh berganti selagi diketik.
```

### BarisBarang > panjang

Pada `const panjang = (kolom: "nama" | "ukuran" | "catatan", label: string, batas: number, className = "") =>`

```text
Teks panjang membungkus ke bawah seperti di Excel. Nama di baris yang baru ditambahkan tetap input satu baris karena butuh daftar saran.
```

## src/komponen/data-induk/barang/DaftarBarang.tsx

### DaftarBarang

Pada `export default function DaftarBarang({`

```text
Bilah cari dan saringan halaman Barang & Jasa, sekaligus pembungkus tabelnya. Perubahan saringan dan ketikan (jeda
300 ms) mengganti query string lewat router.replace di dalam transisi: server merender ulang tabel untuk URL baru
tanpa memuat ulang halaman, isian cari tetap fokus, dan tabel lama diredupkan selama menunggu. Tanpa JavaScript,
formulirnya tetap terkirim sebagai GET biasa.
```

### DaftarBarang > opsiJenis

Pada `opsiJenis: OpsiSaringan[];`

```text
Kosong = saringan Jenis tidak tampil (Gudang hanya melihat barang fisik).
```

### DaftarBarang > aksi

Pada `aksi?: ReactNode;`

```text
Tombol aksi di ujung kanan bilah (layar lebar).
```

### DaftarBarang > placeholder

Pada `placeholder?: string;`

```text
Dipakai juga halaman Kategori (opsiJenis dan opsiKelompok kosong).
```

### DaftarBarang > [saring, setSaring]

Pada `const [saring, setSaring] = useState(nilai);`

```text
saringan disimpan lokal supaya dua perubahan beruntun tidak saling menimpa sebelum server menjawab
```

### DaftarBarang > arahkan

Pada `` mulai(() => router.replace(s ? `${jalur}?${s}` : jalur, { scroll: false })); ``

```text
saringan baru selalu mulai dari halaman 1 (hal tidak ikut)
```

### DaftarBarang > pilihan

Pada `const pilihan = (nama: keyof NilaiSaringan, label: string, opsi: OpsiSaringan[]) => {`

```text
Pil saringan: teks yang terlihat ditulis sendiri supaya di HP cukup "Jenis" (Figma 17:3742) dan di layar lebar
"Jenis: Semua" (Figma 17:2415). Select aslinya tetap menutupi pil sehingga papan ketik dan pembaca layar normal.
```

## src/komponen/data-induk/barang/FormulirTambahBarang.tsx

### FormulirTambahBarang

Pada `export default function FormulirTambahBarang({`

```text
Isi laci "Tambah barang" di halaman Barang & Jasa. Mode "lengkap" (Superadmin, Pemilik, Admin) sesuai Figma 10:544;
mode "gudang" sesuai 10:630: jenis terkunci Barang, tanpa harga dan tanpa akun (server juga menolaknya).
Kode diberikan server (BRG-001, JSA-001). Formulir dikirim lewat onSubmit, bukan prop action, karena React mereset
formulir aksi setiap selesai, juga saat gagal; dengan cara ini isian tetap ada di samping pesan galatnya. Sesudah
tersimpan laci ditutup, toast "Barang tersimpan" tampil, dan tabel di belakangnya sudah diperbarui revalidasi.
```

### FormulirTambahBarang > opsiPerusahaan

Pada `opsiPerusahaan?: Opsi[];`

```text
Pilihan pemilik, sudah termasuk pilihan "Bersama (khusus Jasa)".
```

### FormulirTambahBarang > hargaJualTerkunci

Pada `hargaJualTerkunci?: boolean;`

```text
Harga jual dan harga minimum butuh hak katalog.kelola.
```

### FormulirTambahBarang > minimumDiajukan

Pada `minimumDiajukan?: boolean;`

```text
Harga minimum dari selain Pemilik menjadi pengajuan.
```

### FormulirTambahBarang

Pada `<fieldset disabled={mengirim} className="contents">`

```text
fieldset sebagai display:contents supaya kaki laci (mt-auto) benar-benar turun ke dasar; disabled tetap berlaku
```

## src/komponen/data-induk/barang/HalamanBarang.tsx

### UKURAN

Pada `const UKURAN = 30;`

```text
Halaman Barang & Jasa (Figma 17:2415 Superadmin dan Pemilik, 17:3192 Gudang, 17:3742 HP). Khusus slug "barang";
slug data induk lain tetap memakai tabel generik di [entitas]/page.tsx. Pencarian dan saringan dibaca dari query
string (q, jenis, kelompok, status, hal) dan diubah DaftarBarang tanpa memuat ulang halaman. Laci tambah dibuka lewat
?tambah=1 (pola Laci). Peran tanpa harga (Gudang) hanya melihat barang fisik dan tidak menerima kolom harga sama
sekali: kolomnya tidak dipilih dari basis data, jadi tidak mungkin ikut ke HTML maupun payload RSC.
```

### susunKelompok

Pada `function susunKelompok(semua: Kelompok[]) {`

```text
Kategori berurut pohon (induk lalu anaknya, menjorok) dan himpunan id keturunan tiap kategori untuk saringan.
```

Pada `for (const k of semua) if (!dikunjungi.has(k.id)) urut.push({ id: k.id, nama: k.nama, tingkat: 0 });`

```text
induk yang tidak ada (data rusak) tetap tampil di akhir
```

### HalamanBarang

Pada `if (terbatas) dan.push({ jenis: "BARANG" });`

```text
Gudang murni urusan fisik: jasa tidak tampil
```

### HalamanBarang > [total, daftar] > select

Pada `select: lihatHarga ? { ...pilihDasar, hargaBeli: true, hargaJual: true, hargaBelumDitetapkan: true } : pilihDa`

```text
kolom harga hanya dipilih untuk peran yang boleh melihatnya
```

### HalamanBarang > dasar

Pada `const dasar = new URLSearchParams();`

```text
query string sekarang tanpa laci dan halaman, untuk tautan halaman, tutup laci, dan tombol tambah
```

### HalamanBarang > isiLaci

Pada `let isiLaci: React.ReactNode = null;`

```text
isi laci: Gudang hanya kategori; peran lain juga pemilik dan akun khusus
```

### HalamanBarang

Pada `<div className="hidden max-h-[calc(100dvh-17rem)] min-h-[16rem] overflow-auto md:block">`

```text
layar lebar: tabel dengan kepala lengket di dalam kotak gulir
```

Pada `<ul className="space-y-3 md:hidden">`

```text
HP: kartu, 30 data per halaman
```

## src/komponen/persediaan/EditorBarisPeminjaman.tsx

### EditorBarisPeminjaman

Pada `export default function EditorBarisPeminjaman({ daftarBarang, labelJumlah = "Jumlah keluar" }: { daftarBarang:`

```text
Baris barang yang dikurangi dari stok gudang terpilih; hidden "baris" = JSON [{ barangId, jumlah }].
Tersedia = StokBarang.jumlah gudang terpilih. `labelJumlah` disesuaikan pemanggil (peminjaman:
"Jumlah keluar", kerusakan: "Jumlah rusak"), keduanya sama-sama mengurangi StokBarang.
```

Pada `<div className="md:hidden space-y-3">`

```text
Mobile (< md): satu kartu per baris
```

Pada `<div className="hidden md:block kartu kartu-tabel">`

```text
Desktop (md+): tabel
```

### PemilihGudang

Pada `export function PemilihGudang({`

```text
Pilihan gudang: berganti gudang memuat ulang halaman (lewat query string `?gudang=`, atau `paramKey`
lain kalau satu halaman butuh lebih dari satu pemilih gudang) supaya angka yang bergantung gudang
(tersedia, stok saat ini, dst.) ikut halaman yang baru dimuat. `name`/`id` disesuaikan pemanggil
kalau formulirnya lebih dari satu bidang gudang (mis. form Ubah Barang: gudangStokId).
```

### PemilihGudang > [nilai, setNilai]

Pada `const [nilai, setNilai] = useState(gudangId);`

```text
State lokal supaya pilihan tidak membalik ke nilai lama selama halaman dimuat ulang.
```

### EditorKembali

Pada `export function EditorKembali({ baris }: { baris: BarisKembali[] }) {`

```text
Isian jumlah per baris (bawaan = batas atas `sisa`); hidden "baris" = JSON [{ barangId, jumlahKembali }].
Dipakai untuk dua form berbeda: Kru "ajukan kembali" (sisa = belum diklaim) dan Gudang
"konfirmasi kembali" (sisa = menunggu konfirmasi) — makna `sisa` disesuaikan pemanggil.
```

## src/komponen/persediaan/EditorBarisPenyesuaian.tsx

### OpsiBarang

Pada `type OpsiBarang = { id: string; kode: string; nama: string; satuan: string; hargaBeli?: number };`

```text
hargaBeli tidak dikirim untuk peran tanpa harga (Gudang); kolom harga dan nilai lalu disembunyikan.
```

### PetaStok

Pada `type PetaStok = Record<string, Record<string, number>>;`

```text
stok[gudangId][barangId] = jumlah saat ini
```

### EditorBarisPenyesuaian

Pada `<div className="md:hidden space-y-3">`

```text
Mobile (< md): satu kartu per baris, tersusun ke bawah, tanpa perlu geser ke samping
```

Pada `<div className="hidden md:block kartu kartu-tabel">`

```text
Desktop (md+): tabel biasa, lebih ringkas untuk layar lebar
```

## src/komponen/persediaan/EditorBarisPindah.tsx

### PetaStok

Pada `type PetaStok = Record<string, Record<string, number>>;`

```text
stok[gudangId][barangId] = jumlah saat ini
```

### EditorBarisPindah

Pada `export default function EditorBarisPindah({ daftarGudang, daftarBarang, petaStok }: { daftarGudang: OpsiGudang`

```text
Pemilih gudang asal/tujuan + baris barang untuk Pindah Barang; stok kedua gudang tampil langsung.
```

Pada `<div className="md:hidden space-y-3">`

```text
Mobile (< md): satu kartu per baris, tersusun ke bawah
```

Pada `<div className="hidden md:block kartu kartu-tabel">`

```text
Desktop (md+): tabel biasa
```

## src/komponen/persediaan/FormLaporKerusakanInline.tsx

### FormLaporKerusakanInline

Pada `export default function FormLaporKerusakanInline({ barangId, daftarGudang }: { barangId: string; daftarGudang:`

```text
Kartu di dalam kartu Foto Barang (halaman Ubah Barang): Gudang lapor rusak langsung saat lagi
mengecek stok, tanpa pindah ke halaman Laporan Kerusakan Barang. barangId sudah tetap (dari
halaman ini), jadi cuma perlu gudang, jumlah, keterangan, dan foto. Hidden "baris" dibangun di sini
supaya bentuknya sama persis dengan yang dibaca buatLaporanKerusakan (src/lib/aksi/kerusakan.ts).
```

## src/lib/aksi/kategoriBarang.ts

### HAK

Pada `const HAK = hakDataInduk("kelompok-barang").tulis;`

```text
Kategori Barang & Jasa (halaman /data-induk/kelompok-barang, Figma 18:3). Barang dan jasa sudah memakai satu model
KelompokBarang, jadi daftar gabungan tidak butuh migrasi. Aturan tingkatnya sama dengan katalog harga: induk harus
kategori tingkat atas.
```

### tambahKategoriBarang

Pada `export async function tambahKategoriBarang(dataFormulir: FormData) {`

```text
Tambah kategori: nama wajib, induk opsional (tingkat atas saja), status Aktif atau Nonaktif.
```

### aturAktifKategoriBarang

Pada `export async function aturAktifKategoriBarang(id: string, aktif: boolean) {`

```text
Aktifkan atau nonaktifkan kategori. Barang di dalamnya tidak diubah.
```

### gabungKategoriBarang

Pada `export async function gabungKategoriBarang(id: string, dataFormulir: FormData) {`

```text
Gabung kategori `id` ke kategori tujuan: semua barang, jasa, dan subkategorinya pindah ke tujuan, lalu kategori asal
dihapus. Karena barang ikut diubah, peran yang hanya menambah barang (Gudang) ditolak.
```

## src/lib/aksi/kerusakan.ts

### KlienDb

Pada `type KlienDb = PrismaClient | Prisma.TransactionClient;`

```text
Laporan Kerusakan Barang: pola sama dengan Peminjaman Barang (src/lib/aksi/peminjaman.ts) TAPI tanpa
alur "kembali" -- begitu disetujui Gudang, StokBarang berkurang PERMANEN saat itu juga (lihat
src/lib/persetujuan.ts, berkas "kerusakan"). Tidak menjurnal; kerugian yang perlu jejak akuntansi
ditautkan manual ke Penyesuaian Stok yang sudah disetujui (opsional, pola sama seperti peminjaman).
```

### pastikanKerusakanTerakses

Pada `async function pastikanKerusakanTerakses(kerusakanId: string) {`

```text
Laporan ada dan perusahaannya boleh diakses pengguna (temuan tinjau T1 no. 1); selain itu galat "tidak ditemukan".
```

### pastikanPenyesuaianTerakses

Pada `async function pastikanPenyesuaianTerakses(penyesuaianId: string) {`

```text
Penyesuaian rujukan ada dan perusahaannya boleh diakses pengguna; selain itu galat "tidak ditemukan".
```

### buatLaporanKerusakan

Pada `export async function buatLaporanKerusakan(dataFormulir: FormData) {`

```text
---------- Lapor barang rusak ----------
```

### buatLaporanKerusakan > perluPersetujuan

Pada `const perluPersetujuan = await persetujuanWajib(db);`

```text
Sama seperti Peminjaman Barang/Penyesuaian Stok: mutasi stoknya ditahan sampai disetujui. Bila
alur persetujuan dimatikan, langsung DISETUJUI dan stok dikurangi di sini juga.
```

### buatLaporanKerusakan > perusahaanId

Pada `const perusahaanId = await perusahaanDokumenPersediaan(tx, idBarang, dataFormulir);`

```text
perusahaan dokumen = pemilik tunggal barang (D1 §3.3 catatan C); proyek boleh milik perusahaan lain (catatan B)
```

### ubahLaporanKerusakan

Pada `export async function ubahLaporanKerusakan(kerusakanId: string, dataFormulir: FormData) {`

```text
---------- Ubah data (bukan jumlah barang, tidak menyentuh stok) ----------
```

### ubahLaporanKerusakan > { count }

Pada `const { count } = await tx.laporanKerusakanBarang.updateMany({`

```text
Sama seperti Peminjaman Barang: boleh diubah kapan saja KECUALI sedang MENUNGGU persetujuan.
```

### tautkanPenyesuaianKerusakan

Pada `export async function tautkanPenyesuaianKerusakan(kerusakanId: string, dataFormulir: FormData) {`

```text
---------- Tautkan Penyesuaian Stok (jejak akuntansi tambahan opsional) ----------
```

Pada `` if (penyesuaian.perusahaanId !== dokumen.perusahaanId) throw new Error(`Penyesuaian ${penyesuaian.nomor} milik ``

```text
D1 §3.3: penyesuaian yang ditautkan harus satu perusahaan dengan dokumen ini (diperiksa sesudah aturan lama)
```

### unggahFotoKerusakan

Pada `export async function unggahFotoKerusakan(kerusakanId: string, dataFormulir: FormData) {`

```text
---------- Foto bukti tambahan (hak kerusakan.hapus) ----------
```

## src/lib/aksi/peminjaman.ts

### KlienDb

Pada `type KlienDb = PrismaClient | Prisma.TransactionClient;`

```text
Peminjaman Barang (loading out / loading in) untuk kru event. Alur maker-checker (lihat
src/lib/persetujuan.ts, berkas "peminjaman"): Kru/Gudang mengajukan (DRAFT -> MENUNGGU), Gudang
menyetujui (ketersediaan diperiksa saat itu) atau menolak. Barang kembali juga dua langkah: Kru "ajukan
kembali" (jumlahDiajukanKembali), lalu Gudang "konfirmasi kembali" (jumlahKembali). StokBarang tidak pernah
berubah oleh peminjaman (KEBIJAKAN-AKUNTANSI 8c): barang di luar dihitung dari dokumen (petaDiLuar di
src/lib/stok.ts) dan mengurangi angka tersedia. Tidak ada jurnal; ini bukan transaksi keuangan.
```

### pastikanPeminjamanTerakses

Pada `async function pastikanPeminjamanTerakses(peminjamanId: string) {`

```text
Peminjaman ada dan perusahaannya boleh diakses pengguna (temuan tinjau T1 no. 1); selain itu galat "tidak ditemukan".
```

### simpanFotoBukti

Pada `async function simpanFotoBukti(tx: Prisma.TransactionClient, peminjamanId: string, tahap: TahapFoto, daftarFot`

```text
Menyimpan foto bukti; urutan melanjutkan foto tahap yang sama yang sudah ada.
```

### buatPeminjamanBarang

Pada `export async function buatPeminjamanBarang(dataFormulir: FormData) {`

```text
---------- Ajukan pinjam (loading out) ----------
```

### buatPeminjamanBarang > perluPersetujuan

Pada `const perluPersetujuan = await persetujuanWajib(db);`

```text
Sama seperti Penyesuaian Stok: mutasi stoknya sendiri ditahan sampai disetujui (lihat
src/lib/persetujuan.ts). Bila alur persetujuan dimatikan, langsung DISETUJUI dan stok dikurangi
di sini juga, supaya pembuatnya tidak perlu langkah "Ajukan" terpisah yang tidak berguna.
```

### buatPeminjamanBarang > perusahaanId

Pada `const perusahaanId = await perusahaanDokumenPersediaan(tx, idBarang, dataFormulir);`

```text
perusahaan dokumen = pemilik tunggal barang (D1 §3.3 catatan C); proyek boleh milik perusahaan lain (catatan B)
```

### ajukanKembaliPeminjamanBarang

Pada `export async function ajukanKembaliPeminjamanBarang(peminjamanId: string, dataFormulir: FormData) {`

```text
---------- Ajukan kembali (Kru mengklaim sudah loading in), boleh sebagian dan bertahap ----------
```

Pada `await BERKAS.peminjaman.kunci(tx, peminjamanId);`

```text
Dokumen dikunci lebih dulu, sebelum baris anaknya, sama urutannya dengan setujui dan hapus (tinjauan perbaikan
P22 butir 2). Pembacaan sesudah kunci mendapat data terbaru.
```

Pada `pastikanPeminjamanSendiri(pengguna, dokumen);`

```text
Kru dan Guest hanya mengajukan kembali peminjaman yang dicatatnya sendiri, sama dengan kartu yang tampil bagi mereka
```

### konfirmasiKembaliPeminjamanBarang

Pada `export async function konfirmasiKembaliPeminjamanBarang(peminjamanId: string, dataFormulir: FormData) {`

```text
---------- Konfirmasi kembali (Gudang verifikasi fisik), stok ditambah balik saat itu ----------
```

Pada `await BERKAS.peminjaman.kunci(tx, peminjamanId);`

```text
Dokumen dikunci lebih dulu, lalu stok, lalu baris anak: urutan yang sama dengan setujui dan hapus (tinjauan
perbaikan P22 butir 2). Tanpa itu, hapus yang memegang dokumen dan konfirmasi yang memegang baris saling menunggu.
```

Pada `await tx.barisPeminjamanBarang.update({ where: { id: baris.id }, data: { jumlahKembali: { increment: k.jumlahK`

```text
barang kembali ke rak: jumlahKembali naik, StokBarang tidak berubah (peminjaman tidak pernah menguranginya)
```

### ubahPeminjamanBarang

Pada `export async function ubahPeminjamanBarang(peminjamanId: string, dataFormulir: FormData) {`

```text
---------- Ubah data (bukan jumlah barang, tidak menyentuh stok) ----------
```

### ubahPeminjamanBarang > dokumen

Pada `const dokumen = await pastikanTerakses(await db.peminjamanBarang.findUnique({ where: { id: peminjamanId }, sel`

```text
dicatatOlehId tidak pernah berubah sesudah dokumen dibuat, jadi penjaga kepemilikan aman dibaca di luar transaksi
```

### ubahPeminjamanBarang > hanyaSendiri

Pada `const hanyaSendiri = hanyaPeminjamanSendiri(pengguna);`

```text
Boleh diubah kapan saja selama belum ditutup, KECUALI sedang MENUNGGU: mengubahnya diam-diam
di bawah pemeriksa sama berbahayanya dengan dokumen lain yang lewat alur persetujuan. Yang
diubah di sini cuma metadata (pengambil/event/rencana kembali/keterangan), bukan jumlah barang,
jadi aman diubah walau statusnya sudah DISETUJUI (stok tidak tersentuh oleh aksi ini).
Kru dan Guest hanya mengubah pinjamannya selama belum disetujui (DRAFT atau DITOLAK), sama dengan formulir
"Ubah data" yang tampil bagi mereka. Sesudah disetujui, datanya (termasuk rencana kembali) diubah lewat Gudang.
```

### tautkanPenyesuaianPeminjaman

Pada `export async function tautkanPenyesuaianPeminjaman(peminjamanId: string, dataFormulir: FormData) {`

```text
---------- Tautkan Penyesuaian Stok untuk dokumen SELISIH (jejak akuntansi tambahan opsional) ----------
```

### tautkanPenyesuaianPeminjaman > penyesuaian

Pada `const penyesuaian = await pastikanTerakses(penyesuaianMentah, "Penyesuaian Stok tidak ditemukan", pengguna);`

```text
penyesuaian perusahaan yang tidak boleh diakses = tidak ditemukan (temuan tinjau T1 no. 1), di posisi pesan lama
```

### tautkanPenyesuaianPeminjaman

Pada `` if (penyesuaian.perusahaanId !== dokumen.perusahaanId) throw new Error(`Penyesuaian ${penyesuaian.nomor} milik ``

```text
D1 §3.3: penyesuaian yang ditautkan harus satu perusahaan dengan dokumen ini (diperiksa sesudah aturan lama)
```

### tautkanPenyesuaianPeminjaman > kurang

Pada `const kurang = new Map<string, Desimal>();`

```text
Peminjaman tidak mengurangi StokBarang, jadi sesudah ditautkan barang yang hilang berhenti dihitung di luar dan
hanya Penyesuaian Stok itu yang mengeluarkannya dari stok. Karena itu penyesuaiannya wajib mengurangi setiap
barang yang hilang paling sedikit sebanyak sisanya (KEBIJAKAN-AKUNTANSI 8c).
```

### unggahFotoPeminjaman

Pada `export async function unggahFotoPeminjaman(peminjamanId: string, tahap: TahapFoto, dataFormulir: FormData) {`

```text
---------- Foto bukti tambahan (hak peminjaman.hapus) ----------
```

### hapusFotoPeminjaman

Pada `if (!foto?.peminjamanId || !foto.peminjaman) throw new Error("Foto bukti tidak ditemukan");`

```text
Foto barang (peminjamanId null) dihapus lewat aksi data induk dengan hak stok-induk.tulis
```

### hapusFotoPeminjamanFormulir

Pada `export async function hapusFotoPeminjamanFormulir(fotoId: string) {`

```text
Dipakai lewat .bind(null, fotoId); argumen useActionState diabaikan seperti hapusFotoBarangFormulir
```

## src/lib/aksi/persediaan.ts

### buatPenyesuaianPersediaan

Pada `export async function buatPenyesuaianPersediaan(dataFormulir: FormData) {`

```text
Penyesuaian persediaan (saldo awal, hasil opname, koreksi): stok fisik di gudang diset ke jumlah baru,
selisihnya dinilai dengan harga pokok dan dijurnal ke akun lawan (Modal untuk saldo awal, Selisih
Persediaan untuk opname). Dengan ini nilai stok dan saldo akun Persediaan tetap sama.
```

### buatPenyesuaianPersediaan > lihatHarga

Pada `const lihatHarga = bolehLihatHarga(pengguna);`

```text
Gudang tidak mengisi harga (bolehLihatHarga): harga satuan yang terkirim ditolak, nilainya selalu harga pokok dari server
```

### buatPenyesuaianPersediaan > perluPersetujuan

Pada `const perluPersetujuan = await persetujuanWajib(db);`

```text
Alur persetujuan: penyesuaian stok adalah satu-satunya dokumen yang MUTASI FISIKNYA juga ditahan
sampai disetujui, supaya jumlah barang di gudang tidak pernah berbeda dari saldo akun Persediaan
selama dokumen menunggu. Stok & jurnalnya dikerjakan di src/lib/persetujuan.ts saat disetujui.
```

### buatPenyesuaianPersediaan > sah

Pada `const sah = daftarBaris.filter((b) => petaBarang.get(b.barangId)?.jenis === "BARANG");`

```text
Mode langsung menulis nilai absolut sesudah membaca stok, jadi baris stok dikunci lebih dulu (kontrak perbaikan
tinjauan P21 butir 2, pola posting penyesuaian). Baris yang belum ada dibuat nol supaya ikut terkunci; bila
transaksi gagal, baris nol ikut dibatalkan. Barang yang tidak ada atau JASA tetap ditolak di bawah.
```

### buatPenyesuaianPersediaan > hargaSatuan

Pada `const hargaSatuan = selisih.gt(0) && b.hargaSatuan && b.hargaSatuan.gt(0) ? b.hargaSatuan : D(barang.hargaBeli`

```text
barang bertambah: boleh memberi harga pokok sendiri (saldo awal); berkurang: selalu harga pokok saat ini
```

### buatPenyesuaianPersediaan > perusahaanId

Pada `const perusahaanId = await perusahaanDokumenPersediaan(tx, daftarBaris.map((b) => b.barangId), dataFormulir);`

```text
catatan C D1 §3.3: perusahaan dokumen = pemilik tunggal barang, diperiksa SESUDAH pemeriksaan baris lama
(stok yang sudah diubah di atas ikut dibatalkan bila galat, karena satu transaksi)
```

### buatPenyesuaianPersediaan

Pada `if (perluPersetujuan) return;`

```text
stok & jurnal dikerjakan saat dokumen disetujui
```

### BarisPindah

Pada `type BarisPindah = { barangId: string; jumlah: Desimal };`

```text
---------- Pindah Barang antar gudang ----------
```

### buatPindahBarang

Pada `export async function buatPindahBarang(dataFormulir: FormData) {`

```text
Pindah barang antar gudang: stok fisik berkurang di gudang asal dan bertambah di gudang tujuan.
Nilai persediaan tidak berubah (harga pokok rata-rata per barang berlaku di semua gudang), jadi tanpa jurnal.
```

### buatPindahBarang > sahStok

Pada `const sahStok = (id: string) => petaBarang.get(id)?.jenis === "BARANG";`

```text
baris stok tujuan hanya disisipkan untuk barang yang ada dan berjenis BARANG, supaya barang yang tidak ada atau
JASA tetap ditolak dengan pesan lama di loop, bukan galat FK (tinjauan P25 R1)
```

### buatPindahBarang > perusahaanId

Pada `const perusahaanId = await perusahaanDokumenPersediaan(tx, daftarBaris.map((b) => b.barangId), dataFormulir);`

```text
pindah barang tidak memindah kepemilikan (D1 §4.10): kedua gudang wajib bersama atau milik pemilik barang
```

## src/lib/barangLainLain.ts

### Klien

Pada `type Klien = PrismaClient | Prisma.TransactionClient;`

```text
Barang sistem untuk baris bebas dokumen penjualan (D2 §3.3 langkah 7). Baris tanpa barang katalog tetap butuh
barangId (kolom wajib), jadi semuanya menunjuk satu Barang JASA bersama berkode JASA-LAIN. Pendapatannya jatuh ke
pemetaan Pendapatan Penjualan, kecuali pemilik mengisi akun pendapatan di Barang itu.
```

### PILIHAN_BEBAS

Pada `export const PILIHAN_BEBAS = "__bebas";`

```text
Nilai pilihan "Item bebas" di editor baris penjualan (EditorBarisPenjualan.BEBAS). Ditaruh di sini (hanya impor tipe)
supaya halaman server, mis. halaman ubah penawaran, bisa memakainya: ekspor berkas "use client" menjadi referensi
klien bila diimpor komponen server, bukan string.
```

### pastikanBarangLainLain

Pada `export async function pastikanBarangLainLain(tx: Klien): Promise<string> {`

```text
id Barang JASA-LAIN, dibuat bila belum ada (perusahaan null = bersama, K3). Panggil di dalam transaksi dokumen.
Upsert pada kode unik aman bila dua transaksi membuatnya bersamaan. Kode yang sudah dipakai barang jenis BARANG
ditolak, karena baris bebas tidak boleh memotong stok. Barang JASA-LAIN yang punya perusahaan juga ditolak.
```

Pada `` if (b.perusahaanId !== null) throw new Error(`Barang ${KODE_BARANG_LAIN} harus jasa bersama (tanpa perusahaan) ``

```text
baris bebas semua perusahaan menunjuk barang ini, jadi barang ini wajib bersama (K3)
```

### isiBarangLainLain

Pada `export function isiBarangLainLain<T extends { barangId: string | null }>(baris: readonly T[], idLain: string):`

```text
Mengisi barangId baris bebas (null) dengan id Barang JASA-LAIN; baris berbarang tidak berubah.
```

## src/lib/peminjaman.ts

### StatusPeminjaman

Pada `export type StatusPeminjaman = "TERBUKA" | "SELESAI" | "SELISIH" | "DISESUAIKAN";`

```text
Peminjaman Barang (loading out / loading in) untuk kru event. Sejak disetujui Gudang, StokBarang
sungguhan dikurangi (lihat src/lib/persetujuan.ts, berkas "peminjaman") lewat kurangiStok/tambahStok
(src/lib/stok.ts) di dalam transaksi, jadi StokBarang.jumlah SUDAH mencerminkan barang yang masih
di luar - tidak ada lagi perhitungan "tersedia = stok - sedang di luar" yang terpisah. Dokumen yang
masih DRAFT/MENUNGGU belum menyentuh stok sama sekali (lihat src/lib/hakAkses.ts).
```

### statusPeminjaman

Pada `export function statusPeminjaman(p: { ditutupPada: Date | null; penyesuaianId: string | null; baris: { jumlah:`

```text
Status turunan, bukan kolom: TERBUKA, SELESAI (semua kembali), SELISIH (ditutup dengan sisa), DISESUAIKAN (sudah ditautkan ke PS).
```

### terlambat

Pada `export function terlambat(p: { rencanaKembali: Date | null; ditutupPada: Date | null }, sekarang: Date = new D`

```text
Terlambat bila tanggal rencana (di zona tampilan) sudah lewat; pada hari rencana itu sendiri belum terlambat.
```

### menungguKonfirmasiBaris

Pada `export function menungguKonfirmasiBaris(b: { jumlahDiajukanKembali: unknown; jumlahKembali: unknown }): number`

```text
Bagian yang sudah diajukan kembali oleh Kru tapi belum dikonfirmasi (stok belum ditambah balik) oleh Gudang.
```

### hanyaPeminjamanSendiri

Pada `export function hanyaPeminjamanSendiri(pengguna: { peran: string }): boolean {`

```text
Kru dan Guest hanya mengurus peminjaman yang dicatatnya sendiri: daftar di halaman Peminjaman Barang tersaring, dan
aksi ajukan, ubah data, serta ajukan kembali menolak dokumen orang lain. Peran lain (Gudang, Admin, Pemilik,
Superadmin) mengurus semuanya.
```

### peminjamanMilik

Pada `export function peminjamanMilik(p: { dicatatOlehId: string | null }, penggunaId: string): boolean {`

```text
Milik sendiri = dicatat oleh pengguna itu. Pencatat tidak pernah berubah sesudah dokumen dibuat, sedangkan pengaju
(diajukanOlehId) berganti tiap kali tombol Ajukan ditekan, jadi pengaju tidak dipakai sebagai tanda pemilik.
Peminjaman yang dicatatkan Gudang atas nama kru tetap diurus Gudang.
```

### saringPeminjamanSendiri

Pada `export function saringPeminjamanSendiri(pengguna: { id: string; peran: string }): { dicatatOlehId?: string } {`

```text
Penyaring Prisma pasangan peminjamanMilik: {} bagi peran yang mengurus semua peminjaman.
```

### pastikanPeminjamanSendiri

Pada `export function pastikanPeminjamanSendiri(pengguna: { id: string; peran: string }, dokumen: { dicatatOlehId: s`

```text
Penjaga aksi server: Kru dan Guest ditolak untuk peminjaman orang lain. Pesan bawaannya sama dengan dokumen yang
tidak ada, supaya nomor dokumen orang lain tidak terbaca dari pesan galat.
```

## src/lib/stok.ts

### kurangiStok

Pada `export async function kurangiStok(tx: Tx, barangId: string, gudangId: string, jumlah: Desimal, labelBarang: st`

```text
Kurangi stok dengan pengecekan ketersediaan. Dipanggil di dalam transaksi.
Pengaman terakhir untuk kondisi balapan ada di DB: CHECK ("jumlah" >= 0) pada StokBarang -
kalau dua transaksi bersamaan sama-sama lolos cek ini, yang kedua ditolak DB dan
seluruh transaksinya dibatalkan (bukan stok jadi minus).
```

### pastikanStokTersedia

Pada `export async function pastikanStokTersedia(tx: Tx, barangId: string, gudangId: string, jumlah: Desimal, labelB`

```text
Menolak bila stok tersedia di gudang kurang dari `jumlah`. Tersedia = StokBarang dikurangi barang yang sedang
dipinjam keluar dari gudang itu (KEBIJAKAN-AKUNTANSI 8c): peminjaman tidak mengurangi StokBarang, karena barangnya
tetap milik perusahaan dan tetap dinilai di akun Persediaan, tetapi barang itu tidak ada di rak. `kecualiPeminjamanId`
dipakai saat menyetujui atau mencatat peminjaman itu sendiri supaya barisnya tidak terhitung dua kali.
Pemanggil yang memutasi stok mengunci baris StokBarang lebih dulu (kunciStokUrut), sehingga pemeriksaan ini dan
peminjaman lain pada barang dan gudang yang sama berjalan bergiliran.
```

### petaDiLuar

Pada `export async function petaDiLuar(`

```text
Peta "barangId|gudangId" -> jumlah yang sedang di luar lewat Peminjaman Barang: dokumen DISETUJUI, baris
jumlah - jumlahKembali, belum diselesaikan lewat Penyesuaian Stok yang ditautkan. Dokumen yang ditutup dengan
selisih tetap dihitung di luar sampai Penyesuaian Stoknya ditautkan.
```

### bandingId

Pada `export function bandingId(a: string, b: string): number {`

```text
Pembanding id untuk urutan kunci stok: urutan unit kode JavaScript, sama di semua jalur (bukan collation basis data).
```

### kunciStokUrut

Pada `export async function kunciStokUrut(tx: Tx, pasangan: { barangId: string; gudangId: string; buatKosong?: boole`

```text
Mengunci baris StokBarang (FOR UPDATE) untuk semua pasangan barang dan gudang yang akan dimutasi sebuah dokumen,
urut barangId lalu gudangId, sebelum mutasi pertama (tinjauan perbaikan P22 butir 3). Dua dokumen berbaris banyak
yang menyentuh barang yang sama dengan urutan baris berbeda lalu saling menunggu di baris stok yang sama, bukan
saling mengunci (40P01). Semua jalur stok berbaris banyak (SJ, terima barang, pindah barang, penyesuaian,
peminjaman, kerusakan, retur, hapus) memanggilnya.

Pasangan bertanda `buatKosong` (jalur yang MENAMBAH stok atau menulis stok absolut) dibuat dulu sebagai baris nol
bila belum ada, pada urutan yang sama, lalu dikunci. Tanpa itu baris baru dibuat tambahStok (upsert) atau createMany
menurut urutan baris dokumen, dan dua dokumen yang sama-sama membuat baris stok baru dengan urutan terbalik saling
menunggu sisipan yang belum di-commit (tinjauan P22b T2, T3). Baris nol ikut dibatalkan bila transaksi gagal.
Batas: kunci lain yang diambil sesudahnya (harga rata di Barang, baris pesanan) mengikuti urutan mutasi pemanggil.
```

### urutBarang

Pada `export function urutBarang<T extends { barangId: string }>(baris: readonly T[]): T[] {`

```text
Urutan mutasi yang sama dengan urutan kunci stok (barangId), untuk loop yang juga mengunci Barang (harga rata).
```

### labelBarang

Pada `export async function labelBarang(tx: Tx, itemIds: string[]): Promise<Map<string, string>> {`

```text
Peta barangId -> "KODE - Nama" untuk pesan error yang manusiawi.
```

### perbaruiHargaRata

Pada `export async function perbaruiHargaRata(tx: Tx, barangId: string, jumlahMasuk: Desimal, hargaMasuk: Desimal, s`

```text
Harga pokok rata-rata bergerak (moving average). Dipanggil saat BARANG masuk dengan harga tertentu
(Terima Barang, penyesuaian). `stokSudahTermasuk` = true bila stok fisik sudah ditambah sebelum pemanggilan.
Dengan ini nilai stok (Σ jumlah × hargaBeli) selalu sama dengan saldo akun Persediaan di buku besar.
```

### sesuaikanHargaRata

Pada `export async function sesuaikanHargaRata(tx: Tx, barangId: string, selisihNilai: Desimal) {`

```text
Menyebar selisih nilai (mis. beda harga faktur vs pesanan) ke harga pokok rata-rata seluruh stok barang.
```

### jenisBarang

Pada `export async function jenisBarang(tx: Tx, itemIds: string[]): Promise<Map<string, "BARANG" | "JASA">> {`

```text
Peta barangId -> jenis, untuk melewati baris JASA pada mutasi stok.
```

### ubahNilaiStok

Pada `export async function ubahNilaiStok(tx: Tx, barangId: string, selisihJumlah: Desimal, selisihNilai: Desimal) {`

```text
Mengubah jumlah & nilai stok sekaligus (dipakai saat MEMBALIK dokumen): harga pokok rata-rata baru
= (nilai lama + selisihNilai) / (jumlah lama + selisihJumlah). Stok fisik per gudang diubah oleh pemanggil.
```

### ubahNilaiStok > stokTotal

Pada `const stokTotal = D(agregat._sum.jumlah ?? 0);`

```text
sudah termasuk selisihJumlah bila pemanggil mengubah stok lebih dulu
```
