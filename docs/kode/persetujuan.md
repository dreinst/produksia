# Catatan kode: persetujuan

## src/app/(aplikasi)/persetujuan/page.tsx

### Baris

Pada `type Baris = {`

```text
Kotak masuk persetujuan: semua dokumen yang masih DRAFT / MENUNGGU / DITOLAK dari jenis dokumen
yang sudah tersambung ke alur maker-checker. Dokumen DISETUJUI tidak muncul di sini; jejaknya
ada di daftar modulnya masing-masing dan di Pengaturan › Log Aktivitas.
```

### Baris > href

Pada `href?: string;`

```text
halaman dokumen bila ada (dokumen mitra proyek, D5 §7.1)
```

### hitungMenungguLain

Pada `async function hitungMenungguLain(lp: string, bolehLihat: (kode: string) => boolean): Promise<number> {`

```text
Jumlah dokumen MENUNGGU milik perusahaan di luar lingkup tunggal yang jenisnya boleh dilihat pengguna (tinjauan P18
R1). Hanya angka, jadi tidak membocorkan isi dokumen; hak lihat tetap per jenis seperti daftar di halaman ini.
```

### hitungMenungguLain > terakses

Pada `const terakses = await idPerusahaanTerakses();`

```text
hanya perusahaan yang boleh diakses pengguna (temuan tinjau T1 no. 1)
```

### hitungMenungguLain > mitra

Pada `const mitra = await Promise.all([`

```text
dokumen mitra proyek (D5 §8 no. 15, P37): hitungan kedua supaya tuple lama tidak berubah
```

### HalamanPersetujuan

Pada `if (pengguna.peran === "GUDANG" || pengguna.peran === "KRU" || pengguna.peran === "GUEST") {`

```text
Gudang murni input/output stok; kotak masuk Persetujuan di luar fokusnya (permintaan pemilik).
Persetujuan Peminjaman Barang & Laporan Kerusakan Barangnya sendiri ada langsung di halaman masing-masing.
```

### HalamanPersetujuan > { perusahaanId: lp }

Pada `const { perusahaanId: lp } = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4, §8.4): satu perusahaan = dokumennya saja; gabungan = semua dengan kolom Perusahaan
```

### HalamanPersetujuan > [talangan, bayarMitra, setoran, alokasi]

Pada `const [talangan, bayarMitra, setoran, alokasi] = await Promise.all([`

```text
Promise.all kedua untuk dokumen mitra proyek (D5 §8 no. 15), supaya tuple sembilan elemen lama tidak berubah
```

### HalamanPersetujuan > daftar > href

Pada `` href: punyaHak(pengguna, "faktur.lihat") ? `/penjualan/faktur/${f.id}` : undefined, ``

```text
halaman faktur memuat pratinjau PDF dan kontrol setujui/tolak; tautan hanya bagi pemegang hak lihat
```

Pada `` href: punyaHak(pengguna, "talangan-mitra.lihat") ? `/proyek/${t.proyekId}/keuangan/talangan/${t.id}` : undefin ``

```text
tinjauan P37 R1: tautan hanya bagi pemegang hak lihat, karena baris juga tampil bagi pemegang setujui saja
```

### HalamanPersetujuan

Pada `<KartuPengajuanPemilik pengguna={pengguna} />`

```text
Pengajuan ke Pemilik tidak mengikuti saklar di atas: selalu menunggu Pemilik (src/lib/pengajuanPerubahan.ts)
```

## src/komponen/KontrolPersetujuan.tsx

### Props > kode

Pada `kode: string;`

```text
Kode dokumen untuk hak akses, mis. "faktur" → hak "faktur.buat" & "faktur.setujui"
```

### Props > catatanPenolakan

Pada `catatanPenolakan?: string | null;`

```text
Catatan penolakan terakhir, ditampilkan agar pembuat tahu apa yang harus diperbaiki
```

### Props > konfirmasiSetujui

Pada `konfirmasiSetujui?: string;`

```text
Teks konfirmasi tombol Setujui; bawaan menyebut jurnal yang langsung dicatat
```

### KontrolPersetujuan

Pada `export default function KontrolPersetujuan({ jenis, kode, id, nomor, status, diajukanOlehId, pengguna, catatan`

```text
Tombol alur persetujuan satu dokumen: "Ajukan" untuk pembuatnya, "Setujui"/"Tolak" untuk pemeriksa.
Tombolnya disembunyikan bila pengguna tidak berhak, TAPI pemeriksaan sungguhannya tetap di aksi
server (src/lib/aksi/persetujuan.ts) — termasuk aturan pembuat tidak boleh menyetujui dokumennya sendiri.
```

### SelPersetujuan

Pada `export function SelPersetujuan(props: Props) {`

```text
Lencana status + tombol dalam satu sel tabel.
```

## src/komponen/acuan-event/PanelPersetujuan.tsx

### ProyekTujuan

Pada `export type ProyekTujuan = { id: string; kode: string; nama: string; baris: number; total: number; nilaiKontra`

```text
Status dan tombol persetujuan satu rancangan acuan event. Hak sebenarnya diperiksa di src/lib/aksi/acuanEvent.ts.
`terap` hanya dikirim server ke pemegang grade-event.kelola, karena memuat total anggaran proyek dan grade.
```

### Persetujuan > diajukan

Pada `diajukan: string | null;`

```text
"Nama, 23 Des 2026 14.05"; null = belum pernah
```

### PanelPersetujuan

Pada `export default function PanelPersetujuan({ id, versi, data, berubah, terpilih, pemeriksa, total, grandTotal, s`

```text
Hanya untuk rancangan berbentuk tabel.
```

## src/komponen/acuan-event/RiwayatPersetujuan.tsx

### RiwayatPersetujuan

Pada `export default function RiwayatPersetujuan({ riwayat, berlakuId }: { riwayat: PersetujuanRancangan[]; berlakuI`

```text
Semua potret persetujuan satu rancangan, terbaru dulu. Memuat NET dan margin: hanya untuk grade-event.kelola.
```

## src/komponen/pemasaran/RiwayatPersetujuanKonten.tsx

### RiwayatPersetujuanKonten

Pada `export default function RiwayatPersetujuanKonten({`

```text
Riwayat persetujuan konten (D6 §7.3 no. 5), terbaru dulu: lencana aksi, nama, waktu, dan masukan.
```

## src/komponen/persetujuan/KartuPengajuanPemilik.tsx

### HARI_RIWAYAT

Pada `const HARI_RIWAYAT = 30;`

```text
Pengajuan yang sudah diputuskan tetap tampil sekian hari supaya pengaju sempat melihat hasilnya.
```

### muatPengajuanPemilik

Pada `export async function muatPengajuanPemilik(pengguna: PenggunaSesi, sekarang: Date = new Date()) {`

```text
Kartu "Pengajuan ke Pemilik" di halaman Persetujuan (src/lib/pengajuanPerubahan.ts): Harga Minimum, tutup/buka
tahun buku, serta item baru, harga, nama, satuan, dan status aktif Katalog Biaya dari selain Pemilik. Nilai lama dan nilai yang diajukan tampil berdampingan, ditambah nilai sekarang bila
sudah berubah sejak diajukan (persetujuannya akan ditolak sistem). Pemegang perubahan-owner.lihat melihat semua
pengajuan perusahaan yang boleh diaksesnya; pengguna lain hanya pengajuannya sendiri. Tombol Setujui dan Tolak
memakai kontrol persetujuan yang sama dengan dokumen; haknya perubahan-owner.setujui (hanya Pemilik/Superadmin).
```

Pada `export async function muatPengajuanPemilik(pengguna: PenggunaSesi, sekarang: Date = new Date()) {`

```text
Pengajuan yang tampil di kartu: semua yang menunggu dan yang diputuskan HARI_RIWAYAT hari terakhir.
```

### KartuPengajuanPemilik

Pada `daftar.sort((a, b) => (a.statusPersetujuan === b.statusPersetujuan ? 0 : a.statusPersetujuan === "MENUNGGU" ? `

```text
urutan: menunggu dulu, lalu yang terbaru
```

### KartuPengajuanPemilik > sekarang

Pada `const sekarang = p.jenis === "HARGA_MINIMUM" ? (p.barang ? D(p.barang.hargaMinimum) : null) : katalog || itemB`

```text
nilai sekarang di sasaran: Harga Minimum barang, harga item katalog, atau harga item baru yang diajukan
```

### KartuPengajuanPemilik > teksItem

Pada `const teksItem = jenisTeksItem(p.jenis);`

```text
nama, satuan, dan status aktif: nilai teks sekarang dibandingkan dengan teksLama
```

## src/komponen/persetujuan/KartuRancanganMenunggu.tsx

### KartuRancanganMenunggu

Pada `export default async function KartuRancanganMenunggu({ pengguna }: { pengguna: PenggunaSesi }) {`

```text
Rancangan RAB acuan event yang menunggu Pemilik, di halaman Persetujuan. Tampil bagi pemegang acuan-event.kelola di
perusahaan yang boleh diaksesnya, tanpa harga. Menyetujui dan mengembalikan dilakukan di halaman rancangannya, karena
Pemilik perlu memeriksa butir dan harganya dulu.
```

## src/komponen/persetujuan/PengajuanHargaMinimumMenunggu.tsx

### PengajuanHargaMinimumMenunggu

Pada `export default async function PengajuanHargaMinimumMenunggu({ barangId }: { barangId?: string }) {`

```text
Penanda pengajuan Harga Minimum yang masih menunggu Pemilik (src/lib/pengajuanPerubahan.ts), di daftar Barang & Jasa
dan di formulir ubah satu barang. Selama menunggu, Harga Minimum barang masih nilai lama.
```

## src/komponen/ui/DialogVerifikasi.tsx

### DialogVerifikasi

Pada `export default function DialogVerifikasi({ ringkasan, onBatal, onLanjut }: { ringkasan: RingkasanVerifikasi; o`

```text
Dialog verifikasi singkat sebelum simpan: ringkasan isian + peringatan (mis. tanpa event).
Escape / klik latar = kembali memeriksa; tombol utama = lanjut simpan.
```

## src/lib/aksi/persetujuan.ts

### BATAS_WAKTU_PERSETUJUAN

Pada `const BATAS_WAKTU_PERSETUJUAN = 15_000;`

```text
Aksi server alur persetujuan, satu berkas untuk semua jenis dokumen (pola yang sama dengan
src/lib/aksi/hapusDokumen.ts). Perbedaan tiap jenis dokumen ada di BERKAS di src/lib/persetujuan.ts,
jadi logika transisi, pemisahan tugas, dan log aktivitas hanya ditulis sekali.
Notifikasi (D7 §3.4.4) dikirim di transaksi yang sama setelah log; galatnya tidak menggagalkan persetujuan.
Setiap transisi mengunci baris dokumen (berkas.kunci) sebelum membaca statusnya, jadi transisi serentak atas dokumen
yang sama berjalan berurutan dan yang kalah ditolak pastikanTransisi (tidak ada jurnal ganda).
```

Pada `const BATAS_WAKTU_PERSETUJUAN = 15_000;`

```text
Batas waktu transaksi persetujuan (bawaan Prisma 5 detik); notifikasi menambah beberapa kueri ke posting yang berat.
```

### ajukanDokumen

Pada `export async function ajukanDokumen(jenis: JenisPersetujuan, id: string) {`

```text
Mengajukan dokumen draf ke pemeriksa: DRAFT/DITOLAK → MENUNGGU. Belum ada jurnal pada tahap ini.
```

### ajukanDokumen > dok

Pada `` const dok = await pastikanTerakses(await berkas.baca(tx, id), `${berkas.label} tidak ditemukan (mungkin sudah  ``

```text
dokumen perusahaan yang tidak boleh diakses diperlakukan sama dengan dokumen yang tidak ada
```

### setujuiDokumen

Pada `export async function setujuiDokumen(jenis: JenisPersetujuan, id: string) {`

```text
Menyetujui dokumen: MENUNGGU → DISETUJUI, dan jurnalnya dicatat SEKARANG, di dalam transaksi yang sama.
Dua penjaga sebelum posting: pemisahan tugas (bukan pengaju sendiri) dan tahun buku dokumen masih terbuka.
```

### setujuiDokumen > dok

Pada `` const dok = await pastikanTerakses(await berkas.baca(tx, id), `${berkas.label} tidak ditemukan (mungkin sudah  ``

```text
dokumen perusahaan yang tidak boleh diakses diperlakukan sama dengan dokumen yang tidak ada
```

### setujuiDokumen

Pada `if (berkas.periksaTahunBuku !== false) await pastikanTahunTerbuka(tx, dok.tanggal);`

```text
Dokumen bertanggal tahun yang sudah ditutup tidak boleh dibukukan; menolaknya tetap boleh (pembersihan)
```

### tolakDokumen

Pada `export async function tolakDokumen(jenis: JenisPersetujuan, id: string, catatan: string) {`

```text
Menolak dokumen dengan alasan: DRAFT/MENUNGGU → DITOLAK. Tidak ada jurnal yang dibuat maupun dibalik.
```

### tolakDokumen > dok

Pada `` const dok = await pastikanTerakses(await berkas.baca(tx, id), `${berkas.label} tidak ditemukan (mungkin sudah  ``

```text
dokumen perusahaan yang tidak boleh diakses diperlakukan sama dengan dokumen yang tidak ada
```

### ajukanDokumenFormulir

Pada `export async function ajukanDokumenFormulir(jenis: JenisPersetujuan, id: string): Promise<StatusFormulir> {`

```text
---------- Varian untuk <FormulirAksi> (mengembalikan pesan galat, bukan throw) ----------
Dipakai lewat .bind(null, jenis, id); argumen (statusSebelumnya, dataFormulir) dari useActionState diabaikan
```

## src/lib/notifikasiPersetujuan.ts

### Tx

Pada `type Tx = Prisma.TransactionClient;`

```text
Notifikasi alur persetujuan dokumen akuntansi lama (D7 §3.4.4). Dipanggil aksi ajukan, setujui, dan tolak
di dalam transaksinya, tepat setelah log persetujuan. Tidak menulis LogAktivitas. Galat di sini tidak boleh
menggagalkan persetujuan (DESAIN G14): beritahuPersetujuan memakai SAVEPOINT, jadi kegagalan notifikasi
dibatalkan sendiri, dicatat ke log server, dan transaksi dokumen tetap berjalan.
```

### MasukanBeritahuPersetujuan > pengajuId

Pada `pengajuId: string | null;`

```text
Pengaju dokumen (dok.diajukanOlehId); penerima hasil setujui dan tolak.
```

### MasukanBeritahuPersetujuan > catatan

Pada `catatan?: string | null;`

```text
Alasan penolakan (aksi TOLAK).
```

### PERUSAHAAN_DOKUMEN

Pada `const PERUSAHAAN_DOKUMEN: Record<JenisPersetujuan, (tx: Tx, id: string) => Promise<{ perusahaanId: string } | `

```text
Perusahaan dokumen per jenis persetujuan (kolom D1); dipakai untuk mengganti lingkup saat notifikasi dibuka.
```

### HALAMAN_DOKUMEN_MITRA

Pada `const HALAMAN_DOKUMEN_MITRA: Partial<Record<JenisPersetujuan, (tx: Tx, id: string) => Promise<string | null>>>`

```text
Halaman dokumen mitra proyek (D5 §7.1, P37) bergantung pada proyek dokumennya, jadi tautannya dibaca per dokumen.
null bila dokumen sudah tidak ada.
```

### labelDokumen

Pada `function labelDokumen(jenis: JenisPersetujuan, kode: string): string {`

```text
Label dokumen untuk teks notifikasi; Kas Masuk dan Kas Keluar dibedakan menurut kode haknya.
```

### tautanDokumenPersetujuan

Pada `export function tautanDokumenPersetujuan(jenis: JenisPersetujuan, kode: string): string | null {`

```text
Halaman tempat pengaju melihat dokumennya. Kas memakai kode hasil hakSetujui karena jalur[0] selalu Kas Masuk.
Dokumen mitra proyek tidak punya halaman daftar sendiri; tautannya per dokumen lewat tautanHasilPersetujuan, jadi di
sini null.
```

### tautanHasilPersetujuan

Pada `export async function tautanHasilPersetujuan(tx: Tx, jenis: JenisPersetujuan, kode: string, id: string): Promi`

```text
Tautan notifikasi hasil persetujuan: halaman dokumen mitra (butuh proyek dan id), selain itu tautanDokumenPersetujuan.
```

### HALAMAN_TINJAU

Pada `const HALAMAN_TINJAU: Partial<Record<JenisPersetujuan, { hakLihat: Hak; tautan: (id: string) => string }>> = {`

```text
Dokumen yang punya halaman detail berisi pratinjau dan kontrol setujui/tolak. Notifikasi "Persetujuan diminta"
membuka halaman itu bagi penerima yang memegang hak lihatnya, supaya isi dokumen bisa diperiksa sebelum disetujui;
penerima yang hanya memegang hak setujui tetap diarahkan ke antrean /persetujuan.
```

### tautanAntrean

Pada `function tautanAntrean(jenis: JenisPersetujuan): string {`

```text
Halaman tempat pemeriksa menyetujui. Gudang dialihkan dari /persetujuan, jadi dokumen persediaannya ke halamannya sendiri.
```

### kirim > calon

Pada `let calon = (await penggunaDenganHak(tx, kodeHak)).filter((p) => p.id !== m.pelaku.id);`

```text
Pelaku dibuang lebih dulu, baru aturan tanpa Superadmin, supaya pengajuan tidak pernah tanpa penerima.
```

### kirim

Pada `if (m.jenis === "peminjaman" && m.pelaku.peran === "GUDANG") calon = calon.filter((p) => peranTertinggi(p.pera`

```text
Peminjaman yang diajukan Gudang hanya boleh disetujui Pemilik/Superadmin (BERKAS.peminjaman.pastikanBolehSetujui)
```

### amankanNotifikasi

Pada `export async function amankanNotifikasi(tx: Tx, kirimkan: () => Promise<number>): Promise<number> {`

```text
Menjalankan pengiriman notifikasi di dalam SAVEPOINT supaya kegagalannya tidak membatalkan transaksi pemanggil:
perubahan notifikasi dibatalkan, galat dicatat ke log server, dan kembaliannya 0. Dipakai juga oleh rancangan acuan
event (src/lib/aksi/acuanEvent.ts), yang transisinya butuh nomor versi sehingga tidak lewat BERKAS.
```

Pada `throw galat;`

```text
Transaksi sudah tertutup (mis. lewat batas waktu): galat notifikasi aslinya yang dilempar, bukan galat ROLLBACK
```

### beritahuPersetujuan

Pada `export async function beritahuPersetujuan(tx: Tx, m: MasukanBeritahuPersetujuan): Promise<number> {`

```text
Memberi tahu pemeriksa (ajukan) atau pengaju (setujui, tolak). Selalu dipanggil di dalam transaksi persetujuan.
Mengembalikan jumlah notifikasi tersimpan; 0 bila gagal, dan persetujuan dokumen tetap tersimpan.
```

## src/lib/pengajuanPerubahan.ts

### Tx

Pada `type Tx = Prisma.TransactionClient;`

```text
Pengajuan perubahan ke Pemilik (keputusan pemilik sesudah penyusunan panduan Admin): Harga Minimum barang dan
tutup atau buka kembali tahun buku yang dilakukan selain Pemilik/Superadmin tidak langsung berlaku. Perubahannya
disimpan sebagai PengajuanPerubahan berstatus MENUNGGU, lalu diterapkan saat Pemilik menyetujuinya lewat alur
persetujuan dokumen yang sudah ada (BERKAS.pengajuanPerubahan di src/lib/persetujuan.ts, aksi setujuiDokumen dan
tolakDokumen). Berkas ini memuat bagian yang dipakai BERKAS (penerapan, ringkasan, penjaga penyetuju) dan sengaja
tidak mengimpor persetujuan.ts. Pembuatan pengajuan ada di src/lib/ajukanPerubahan.ts.
Sesudah itu ditambah jenis untuk Katalog Biaya (src/lib/katalogBiaya.ts) dari selain Pemilik/Superadmin: harga item
(HARGA_ITEM_BIAYA), verifikasi item baru (ITEM_BIAYA_BARU), serta nama, satuan, dan status aktif item
(NAMA_, SATUAN_, AKTIF_ITEM_BIAYA, nilainya di teksLama dan teksBaru).
```

### LABEL_PENGAJUAN_PERUBAHAN

Pada `export const LABEL_PENGAJUAN_PERUBAHAN = "Pengajuan ke Pemilik";`

```text
Label dokumen di alur persetujuan, log aktivitas, dan notifikasi.
```

### JENIS_PENGAJUAN_ITEM_BIAYA

Pada `export const JENIS_PENGAJUAN_ITEM_BIAYA = ["HARGA_ITEM_BIAYA", "ITEM_BIAYA_BARU", "NAMA_ITEM_BIAYA", "SATUAN_I`

```text
Jenis pengajuan yang menyasar item Katalog Biaya.
```

### JENIS_PENGAJUAN_TEKS_ITEM

Pada `export const JENIS_PENGAJUAN_TEKS_ITEM = ["NAMA_ITEM_BIAYA", "SATUAN_ITEM_BIAYA", "AKTIF_ITEM_BIAYA"] as const`

```text
Jenis pengajuan item yang nilainya teks (teksLama dan teksBaru), bukan uang.
```

### wajibPengajuan

Pada `export function wajibPengajuan(pengguna: Pick<PenggunaSesi, "peran">): boolean {`

```text
Benar bila perubahan sensitif pengguna ini harus lewat pengajuan. Hanya Pemilik dan Superadmin (tingkat tertinggi,
setara di seluruh aplikasi) yang langsung; ditentukan peran, bukan hak, supaya hak yang diberikan lewat
Pengaturan › Hak Akses tidak membuka jalan pintas.
```

### ringkasanPengajuan

Pada `export function ringkasanPengajuan(p: IsiRingkasan): string {`

```text
Ringkasan satu baris untuk log, notifikasi, dan daftar: nilai lama dan baru selalu disebut.
```

### ringkasPengajuanPerubahan

Pada `export async function ringkasPengajuanPerubahan(tx: Tx, id: string): Promise<string> {`

```text
Ringkasan dari basis data (BERKAS.ringkas).
```

### pastikanPenyetujuPengajuan

Pada `export async function pastikanPenyetujuPengajuan(tx: Tx, id: string, pengguna: PenggunaSesi): Promise<void> {`

```text
Penjaga tambahan saat menyetujui (BERKAS.pastikanBolehSetujui): hanya Pemilik/Superadmin, walau hak
perubahan-owner.setujui sudah dikunci di HAK_TERTINGGI_SAJA. Tutup dan buka buku menulis jurnal semua perusahaan,
jadi penyetujunya juga wajib berakses ke semua perusahaan (sama dengan aksi langsungnya).
```

### terapkanPengajuanPerubahan

Pada `export async function terapkanPengajuanPerubahan(tx: Tx, id: string, penyetuju: PenggunaSesi): Promise<void> {`

```text
Menerapkan pengajuan yang disetujui (BERKAS.posting), di transaksi yang sama dengan perubahan statusnya.
Harga Minimum: barang dikunci, lalu nilainya dibandingkan dengan nilai saat diajukan. Bila sudah berubah (diubah
Pemilik langsung, atau pengajuan lain disetujui lebih dulu), persetujuan ditolak supaya potret usang tidak menimpa
nilai terbaru; Pemilik menolak pengajuan itu dan pengaju mengajukan ulang. Tutup dan buka buku: pemeriksaan yang sama
dengan aksi langsung diulang, lalu inti tutupBukuInti dijalankan atas nama penyetuju.
```

Pada `await kunciKatalog(tx);`

```text
urutan kunci sama dengan ubah barang di data induk dan katalog: kunci katalog dulu, baru baris barang
```

### tolakPengajuanPerubahan

Pada `export async function tolakPengajuanPerubahan(tx: Tx, id: string): Promise<void> {`

```text
Efek penolakan (BERKAS.setelahTolak): item Katalog Biaya baru yang ditolak ditandai DITOLAK, dan tanda harga 0 item
itu ikut ditutup. Jenis lain tanpa efek.
```

## src/lib/persetujuan.ts

### Klien

Pada `type Klien = PrismaClient | Prisma.TransactionClient;`

```text
Alur persetujuan maker-checker (pemisahan tugas / segregation of duties).

Aturan intinya: dokumen yang baru dibuat TIDAK langsung masuk buku besar. Dokumen lahir sebagai
DRAFT, pembuatnya mengajukan (MENUNGGU), lalu ORANG LAIN yang punya hak "<dokumen>.setujui"
menyetujui (DISETUJUI, jurnal dicatat saat itu) atau menolak (DITOLAK, dengan catatan alasan).
Yang mengajukan tidak boleh menyetujui dokumennya sendiri; itu pengendalian internalnya, dan
diperiksa sungguhan di `pastikanBukanPengaju`.

DRAFT / MENUNGGU / DITOLAK = belum ada jurnal sama sekali; yang tersimpan baru "niat transaksi".
DISETUJUI = jurnalnya ada dan saldo buku besar sudah berubah.

Modul ini berisi bagian yang dipakai bersama (penjaga transisi, pemeriksaan pengaju, log aktivitas,
dan berkas per jenis dokumen berisi cara mencatat jurnalnya). Aksi servernya ada di
src/lib/aksi/persetujuan.ts, satu berkas untuk semua jenis dokumen, seperti pola hapusDokumen.ts.
```

### DokumenPersetujuan

Pada `export type DokumenPersetujuan = {`

```text
Kolom persetujuan minimum yang dibutuhkan semua jenis dokumen.
```

### DokumenPersetujuan > tanggal

Pada `tanggal: Date;`

```text
Tanggal dokumen: jurnalnya memakai tanggal ini, jadi ini juga yang diuji terhadap tahun buku tertutup.
```

### DokumenPersetujuan > dibuatOlehId

Pada `dibuatOlehId?: string | null;`

```text
Pembuat draf (temuan tinjau T2 no. 10); undefined/null untuk dokumen lama.
```

### DokumenPersetujuan > perusahaanId

Pada `perusahaanId: string;`

```text
Pemilik dokumen, diperiksa pastikanTerakses sebelum transisi (temuan tinjau T1 no. 1).
```

### DataTransisi

Pada `export type DataTransisi = {`

```text
Kolom yang ditulis saat status berpindah; bentuknya sama untuk semua model dokumen.
```

### ASAL_SAH

Pada `const ASAL_SAH: Record<Exclude<StatusPersetujuan, "DRAFT">, readonly StatusPersetujuan[]> = {`

```text
Status yang sah sebagai asal untuk tiap tujuan transisi.
```

### ASAL_SAH > MENUNGGU

Pada `MENUNGGU: ["DRAFT", "DITOLAK"],`

```text
DITOLAK boleh diajukan ulang setelah pembuatnya memperbaiki dokumen
```

### ASAL_SAH > DITOLAK

Pada `DITOLAK: ["DRAFT", "MENUNGGU"],`

```text
Menolak dokumen yang masih DRAFT dipakai untuk membatalkan draf lama (mis. sisa tahun yang sudah ditutup)
```

### pastikanTransisi

Pada `` if (label === LABEL_PENGAJUAN_PERUBAHAN) throw new Error(`${label} ${dok.nomor} sudah disetujui dan perubahann ``

```text
pengajuan ke Pemilik tidak berjurnal dan tidak bisa dihapus
```

Pada `` if (dok.statusPersetujuan === ke) throw new Error(`${label} ${dok.nomor} sudah berstatus "${sekarang}". Muat u ``

```text
klik ganda atau dua tab: aksi kedua menemukan status tujuannya sudah tercapai (tinjauan perbaikan P21 butir 5)
```

### pastikanBukanPengaju

Pada `export function pastikanBukanPengaju(dok: DokumenPersetujuan, pengguna: PenggunaSesi, label: string) {`

```text
Pemisahan tugas: yang mengajukan dokumen tidak boleh menyetujuinya sendiri.
Ini pengendalian internal utama alur maker-checker, jadi diperiksa di server, bukan disembunyikan di UI.
```

Pada `if (dok.dibuatOlehId && dok.dibuatOlehId === pengguna.id && dok.diajukanOlehId !== pengguna.id) {`

```text
pembuat draf juga tidak boleh menyetujui walau yang mengajukan orang lain (temuan tinjau T2 no. 10)
```

### idPenggunaTersimpan

Pada `export function idPenggunaTersimpan(pengguna: PenggunaSesi): string | null {`

```text
Pengguna semu skrip regresi tidak ada di tabel Pengguna, jadi tidak boleh ditulis sebagai kunci asing.
```

### dataDraf

Pada `export function dataDraf(pengguna: PenggunaSesi): { statusPersetujuan: "DRAFT"; dibuatOlehId: string | null } `

```text
Dokumen yang dibuat TANPA melewati alur persetujuan (pengaturan `wajibPersetujuan` mati, atau jenis
dokumen yang belum disambungkan ke alur ini) langsung berstatus DISETUJUI karena jurnalnya memang
langsung dicatat. Pembuatnya sekaligus tercatat sebagai penyetuju supaya jejaknya tidak kosong.
```

Pada `export function dataDraf(pengguna: PenggunaSesi): { statusPersetujuan: "DRAFT"; dibuatOlehId: string | null } `

```text
Isian dokumen baru yang masuk alur persetujuan: status DRAFT dan pembuatnya (temuan tinjau T2 no. 10).
```

### persetujuanWajib

Pada `export async function persetujuanWajib(klien: Klien): Promise<boolean> {`

```text
Apakah alur persetujuan sedang dinyalakan (Pengaturan › Perusahaan & Pajak). Bawaan: menyala.

Pintu uji: skrip regresi lama (skrip/uji-*.ts) memeriksa "buat dokumen → jurnalnya langsung ada",
jadi di dalam skrip uji alur persetujuan MATI kecuali skripnya memintanya dengan UJI_PERSETUJUAN=1
(dipakai skrip/uji-persetujuan.ts). Pintu ini hanya terbuka di luar produksi DAN bila
UJI_TANPA_SESI=1, sama seperti pintu uji di src/lib/otentikasi.ts.
```

### catatLogPersetujuan

Pada `modul: ModulLog | null = null,`

```text
Modul log; null = catatan akuntansi umum (perilaku lama). Dokumen SDM wajib "sdm" supaya nilai gaji tidak terlihat Admin.
```

### Berkas

Pada `type Berkas = {`

```text
---------- Berkas per jenis dokumen ----------
```

Pada `type Berkas = {`

```text
Satu berkas = cara sistem menangani persetujuan sebuah jenis dokumen:
membaca statusnya, menulis status barunya, dan mencatat jurnalnya saat disetujui.
Penutup (closure) dipakai supaya tiap model tetap bertipe ketat di sisi Prisma.
```

### Berkas > kode

Pada `kode: KodeDokumen;`

```text
Dasar hak akses: `${kode}.setujui`
```

### Berkas > kunci

Pada `kunci: (tx: Tx, id: string, mode?: ModeKunci) => Promise<void>;`

```text
Mengunci baris dokumen di transaksi transisi dan hapus, SEBELUM statusnya dibaca. Dua transisi serentak atas
dokumen yang sama (dua setujui, atau setujui dan tolak), juga setujui dan hapus, jadi berurutan: yang kedua
menunggu yang pertama selesai, lalu membaca status terbarunya dan ditolak pastikanTransisi. Tanpa kunci keduanya
bisa melihat MENUNGGU dan mencatat dua jurnal (tinjauan P21 butir 1). Buat dengan kunciBaris("<Tabel>").
Mode "transisi" (ajukan, setujui, tolak, dan jalur yang mengubah baris anak atau stok dokumen) memakai
FOR NO KEY UPDATE: saling menunggu dengan sesamanya, tetapi tidak menghalangi sisipan baris anak yang hanya
mengambil FOR KEY SHARE lewat kunci asing (tinjauan perbaikan P21 butir 6). Mode "hapus" memakai FOR UPDATE sejak
awal, karena DELETE di transaksi yang sama menaikkan kunci ke FOR UPDATE. Bila hapus hanya memegang NO KEY UPDATE,
sisipan anak (penerimaan, retur, pembayaran, pelepasan) yang sudah memegang KEY SHARE lalu menunggu memperbarui
induknya membentuk siklus dengan DELETE itu (tinjauan perbaikan P22 butir 1). Wajib ada di setiap berkas.
```

### Berkas > posting

Pada `posting: (tx: Tx, id: string, penyetuju?: PenggunaSesi) => Promise<void>;`

```text
Mencatat jurnal (dan efek lain yang memang menunggu persetujuan) saat dokumen disetujui. `penyetuju` = pengguna sesi.
```

### Berkas > periksaTahunBuku

Pada `periksaTahunBuku?: false;`

```text
false = setujuiDokumen tidak memeriksa tahun buku tanggal dokumen. Hanya untuk berkas yang tidak mencatat jurnal
bertanggal dokumen (pengajuan perubahan: tanggalnya waktu pengajuan, dan membuka tahun yang ditutup justru
tujuannya). Bawaan: diperiksa.
```

### Berkas > opsiTransaksi

Pada `opsiTransaksi?: { timeout?: number; isolationLevel?: Prisma.TransactionIsolationLevel };`

```text
Opsi transaksi setujui bila posting berat (tutup buku); bawaan batas waktu persetujuan biasa.
```

### Berkas > pesanSetujui

Pada `pesanSetujui?: string;`

```text
Keterangan log saat disetujui; bawaan "Disetujui, jurnal dicatat".
```

### Berkas > ringkas

Pada `ringkas?: (tx: Tx, id: string) => Promise<string>;`

```text
Keterangan tambahan untuk log aktivitas.
```

### Berkas > modulLog

Pada `modulLog?: ModulLog;`

```text
Modul log aktivitas (lihat catatLogPersetujuan); tidak diisi = catatan tanpa modul.
```

### Berkas > pastikanBolehSetujui

Pada `pastikanBolehSetujui?: (tx: Tx, id: string, pengguna: PenggunaSesi) => Promise<void>;`

```text
Penjaga tambahan di luar hak `${kode}.setujui` biasa, dijalankan sebelum posting. Dipakai
Peminjaman Barang: kalau pengaju berperan GUDANG, yang boleh menyetujui HANYA Pemilik/Superadmin
(Gudang lain tidak boleh, meski secara hak dokumen dia punya "peminjaman.setujui" untuk
menyetujui pengajuan Kru/Guest). Lempar Error untuk menolak.
```

### Berkas > pastikanBolehAjukan

Pada `pastikanBolehAjukan?: (tx: Tx, id: string, pengguna: PenggunaSesi) => Promise<void>;`

```text
Penjaga tambahan di luar hak `${kode}.buat` biasa, dijalankan sebelum dokumen diajukan. Dipakai Peminjaman
Barang: Kru dan Guest hanya mengajukan peminjaman yang dicatatnya sendiri. Lempar Error untuk menolak.
```

### Berkas > setelahTolak

Pada `setelahTolak?: (tx: Tx, id: string) => Promise<void>;`

```text
Efek tambahan saat dokumen ditolak, di transaksi yang sama dengan perubahan statusnya. Dipakai pengajuan item
Katalog Biaya baru: itemnya ditandai DITOLAK supaya tidak menggantung sebagai "menunggu verifikasi".
```

### ModeKunci

Pada `export type ModeKunci = "transisi" | "hapus";`

```text
Lihat Berkas.kunci.
```

### kunciBaris

Pada `function kunciBaris(tabel: string): Berkas["kunci"] {`

```text
Kunci baris dokumen untuk Berkas.kunci. Nama tabel selalu konstanta di BERKAS, bukan isian pengguna.
```

### asliDari

Pada `function asliDari(dok: { mataUangId: string | null; kurs: Desimal | number | string }): AsliMataUang | null {`

```text
Mata uang & kurs dokumen untuk jejak di baris jurnal (buku besar tetap IDR).
```

### faktur > posting > pengaturan

Pada `const pengaturan = await ambilPengaturanPerusahaan(tx, f.perusahaanId);`

```text
pajak dari pengaturan perusahaan faktur (utama = baris default, seperti sebelumnya)
```

### BERKAS > faktur > posting

Pada `if (!f.nomorCetak) {`

```text
Nomor cetak faktur dialokasikan saat jurnalnya dicatat (D2 §3.7, §8.2), jadi draf yang ditolak atau dihapus
tidak membuat lubang. Tanpa format faktur aktif hasilnya null dan faktur tidak disentuh. Nomor manual dipakai.
Nomor hanya ditulis bila faktur belum bernomor (sabuk pengaman di samping kunci baris di setujuiDokumen), supaya
nomor yang sudah ada tidak pernah tertimpa.
```

### faktur > posting > konsumsiTransit

Pada `const konsumsiTransit: KonsumsiTransit[] = f.baris`

```text
Konsumsi "Barang Terkirim Belum Ditagih" sudah dihitung & disimpan saat draf dibuat
```

### faktur > posting > jurnal

Pada `f.baris.map((b) => ({ barangId: b.barangId, jumlah: D(b.jumlah), harga: D(b.harga), frekuensi: D(b.frekuensi) `

```text
frekuensi mode event ikut nilai pendapatan (nilaiBaris); baris lama berfrekuensi 1
```

### BERKAS > dokumenKas > kode

Pada `kode: "kas-keluar",`

```text
Hak diperiksa per jenis (kas-masuk / kas-keluar) di hakSetujui(); nilai ini hanya cadangan
```

### dokumenKas > posting > baris

Pada `const baris =`

```text
Kas Keluar berincian proyek (tahap 3): satu baris akun lawan per rincian dengan proyeknya, satu baris kas tanpa
proyek supaya tetap cocok dengan satu mutasi bank di rekonsiliasi
```

### BERKAS > penyesuaian > posting

Pada `posting: async (tx, id) => {`

```text
Penyesuaian stok adalah satu-satunya jenis yang MUTASI FISIKNYA juga ditahan sampai disetujui:
kalau stok sudah dipindah saat draf, jumlah barang di gudang dan saldo akun Persediaan akan
berbeda selama dokumen menunggu. Karena jumlahSebelum adalah potret saat draf dibuat, saat
disetujui dicek ulang; kalau stok sudah berubah, dokumen harus ditolak lalu dibuat ulang.
```

Pada `` if (!p.perusahaan.aktif) throw new Error(`Perusahaan ${p.perusahaan.nama} sudah diarsipkan; aktifkan dulu`); ``

```text
sama dengan pastikanPerusahaanAktif (tinjauan P15 butir 10A): draf yang dibuat sebelum perusahaannya
diarsipkan tidak boleh mengubah stok dan buku perusahaan arsip saat disetujui
```

Pada `await kunciStokUrut(tx, p.baris.map((b) => ({ barangId: b.barangId, gudangId: p.gudangId, buatKosong: !D(b.jum`

```text
Baris stok dikunci FOR UPDATE lewat kunciStokUrut sebelum dibandingkan, supaya mutasi stok lain (SJ, terima
barang, penyesuaian lain) tidak bisa masuk di antara pemeriksaan dan penulisan nilai absolut di bawah (tinjauan
perbaikan P21 butir 2). Baris stok yang belum ada untuk barang yang berubah dibuat nol oleh kunciStokUrut pada
urutan kunci yang sama dengan semua jalur stok berbaris banyak (tinjauan P22b T2).
```

Pada `for (const b of [...p.baris].sort((x, y) => bandingId(x.barangId, y.barangId))) {`

```text
pemeriksaan dan penulisan tetap urut barangId seperti sebelumnya (pesan galat baris pertama yang berubah sama)
```

### BERKAS > peminjaman > posting

Pada `posting: async (tx, id) => {`

```text
Peminjaman tidak mengurangi StokBarang (KEBIJAKAN-AKUNTANSI 8c): barangnya tetap milik perusahaan dan tetap
dinilai di akun Persediaan, yang berubah hanya tempatnya. Saat disetujui hanya diperiksa bahwa barang yang
tersedia di gudang (stok dikurangi yang sedang dipinjam dokumen lain) cukup. Baris stok dikunci lebih dulu,
jadi dua persetujuan untuk barang yang sama berjalan bergiliran dan yang kedua melihat yang pertama. Kalau tidak
cukup, seluruh transaksi (termasuk perubahan status) dibatalkan dan dokumen tetap MENUNGGU. Tidak ada jurnal.
```

Pada `` if (!p.perusahaan.aktif) throw new Error(`Perusahaan ${p.perusahaan.nama} sudah diarsipkan; aktifkan dulu`); ``

```text
sama dengan penyesuaian (tinjauan P17 butir 2): perusahaan arsip tidak boleh mengeluarkan barang
```

### BERKAS > peminjaman > pastikanBolehAjukan

Pada `pastikanBolehAjukan: async (tx, id, pengguna) => {`

```text
Kru dan Guest hanya mengajukan peminjaman yang dicatatnya sendiri (src/lib/peminjaman.ts). Pesannya sama dengan
dokumen yang tidak ada di ajukanDokumen.
```

### BERKAS > peminjaman > pastikanBolehSetujui

Pada `pastikanBolehSetujui: async (tx, id, pengguna) => {`

```text
Kalau Gudang sendiri yang mengajukan (mau pinjam barang keluar), sesama Gudang tidak boleh
menyetujui -- harus Pemilik/Superadmin. Kru/Guest tetap bisa disetujui Gudang seperti biasa.
```

### BERKAS > kerusakan > posting

Pada `posting: async (tx, id) => {`

```text
Sama seperti peminjaman: stok baru dikurangi di sini, di dalam transaksi yang sama dengan
perubahan status. TIDAK ADA alur "kembali": begitu disetujui, barang dianggap rusak permanen.
Kalau stok sudah tidak cukup (mis. sudah dipakai/dipinjamkan duluan), kurangiStok melempar galat
dan seluruh transaksi (termasuk perubahan status) dibatalkan. Tidak ada jurnal.
```

### BERKAS > aset > posting

Pada `if (!a.akunPembayaranId) return;`

```text
Akun pembayaran kosong = aset sudah tercatat di buku besar, perolehannya tidak dijurnal lagi
```

### penggajian > posting > g

Pada `const g = await tx.penggajian.findUniqueOrThrow({ where: { id }, select: { jenis: true, bulan: true, baris: { `

```text
gaji bulanan langsung dibayar dari kas di jurnal ini: rekening yang berubah wajib diverifikasi (T2 no. 4)
```

### BERKAS > penggajian > ringkas

Pada `return ringkasanPenggajian({ ...g, periode: g.bulan, totalGajiPokok: D(g.totalGajiPokok), totalTunjangan: D(g.`

```text
bulan, bukan periode: periode perusahaan selain utama berisi kunci internal YYYY-MM@id (utama identik)
```

### BERKAS > talanganMitra

Pada `talanganMitra: {`

```text
D5 §4.5: dokumen mitra proyek. Halaman dokumennya dibuat paket Keuangan Proyek; jalur di sini hanya untuk
revalidatePath (tautan notifikasi hasil persetujuan tidak memakai jalur[0], lihat notifikasiPersetujuan.ts).
```

### BERKAS > setoranPph21

Pada `setoranPph21: {`

```text
Setoran PPh 21 per masa (keputusan user sesudah tahap 2 no. 4); hak memakai hak Penggajian
```

### BERKAS > alokasiBiaya

Pada `alokasiBiaya: {`

```text
Alokasi Biaya Proyek (tahap 3): hak memakai hak Jurnal Umum
```

### BERKAS > pengajuanPerubahan

Pada `pengajuanPerubahan: {`

```text
Harga Minimum, tutup/buka tahun buku, serta harga dan item baru Katalog Biaya oleh selain Pemilik/Superadmin
(src/lib/pengajuanPerubahan.ts). Lahir MENUNGGU dari formulir asalnya (src/lib/ajukanPerubahan.ts); yang ditolak
tidak diajukan ulang dari sini.
```

### hakAjukan

Pada `export async function hakAjukan(jenis: JenisPersetujuan, klien: Klien, id: string): Promise<Hak> {`

```text
Hak "buat" yang dibutuhkan untuk mengajukan dokumen (yang mengajukan = pembuatnya).
```

### hakSetujui

Pada `export async function hakSetujui(jenis: JenisPersetujuan, klien: Klien, id: string): Promise<Hak> {`

```text
Hak "setujui" yang dibutuhkan untuk menyetujui/menolak dokumen.
```

### kodeDokumen

Pada `async function kodeDokumen(jenis: JenisPersetujuan, klien: Klien, id: string): Promise<KodeDokumen> {`

```text
Kas Masuk dan Kas Keluar berbagi satu model, haknya tetap dipisah per jenis.
```

## src/lib/persetujuanAcuan.ts

### hargaResmi

Pada `export function hargaResmi(net: Desimal | string | number, marginPersen: Desimal | string | number): Desimal {`

```text
Harga resmi rancangan acuan event dan potret persetujuannya. Berkas ini untuk server (memakai Prisma.Decimal).

Harga resmi satuan = NET satuan / (1 - margin), dibulatkan KE ATAS menjadi dua angka penting; totalnya jumlah dari
jumlah x harga resmi satuan. Pembulatan ini yang menyamarkan NET dan margin dari Admin, jadi harga sebelum
dibulatkan tidak boleh dikirim ke peramban untuk peran tanpa grade-event.kelola.
```

Pada `export function hargaResmi(net: Desimal | string | number, marginPersen: Desimal | string | number): Desimal {`

```text
Harga resmi satuan. Di bawah Rp100 dibulatkan ke atas ke rupiah bulat.
```

### ButirPotret

Pada `export type ButirPotret = {`

```text
Satu butir di potret persetujuan. Memuat NET, jadi hanya hargaTampilPotret yang boleh dikirim ke peran tanpa NET.
```

### ButirPotret > asalNet

Pada `asalNet: string;`

```text
Asal NET untuk catatan baris anggaran, misalnya "median dari 4 data".
```

### ButirPotret > bagian

Pada `bagian?: string; ukuran?: string; qty?: number; freq?: number; satuanFreq?: string;`

```text
Hanya ada di potret rancangan berbentuk tabel.
```

### hitungResmi

Pada `export function hitungResmi(butir: readonly Butir[], dasar: DasarHarga, marginPersen: Desimal | string | numbe`

```text
Menghitung butir terpilih saja. Butir tanpa NET dikembalikan di tanpaHarga dan tidak dihitung nol diam-diam.
```

### hargaTampil

Pada `export function hargaTampil(h: Pick<HitunganResmi, "butir" | "tanpaHarga" | "totalHarga">): HargaResmiTampil {`

```text
Yang boleh dilihat Admin: harga resmi butir terpilih dan totalnya. NET, dasar harga, grade, dan margin tidak ikut.
```

## src/lib/verifikasi.ts

### AturanPeringatan

Pada `export type AturanPeringatan =`

```text
Aturan verifikasi singkat sebelum formulir dikirim (dialog di <FormulirAksi verifikasi=...>).
Data biasa (bukan fungsi) supaya bisa dikirim dari halaman server ke komponen klien.
```

### PERINGATAN_TANPA_EVENT

Pada `export const PERINGATAN_TANPA_EVENT: AturanPeringatan = {`

```text
Dokumen tanpa tanda event tidak ikut Laba Rugi per event maupun LPJ.
```

### PERINGATAN_PENDAPATAN_TANPA_FAKTUR

Pada `export const PERINGATAN_PENDAPATAN_TANPA_FAKTUR: AturanPeringatan = {`

```text
Kas masuk langsung ke akun pendapatan: sah, tetapi lewat jalur di luar faktur.
```
