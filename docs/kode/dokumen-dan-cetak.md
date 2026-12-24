# Catatan kode: dokumen dan cetak

## src/app/(aplikasi)/berkas/page.tsx

### tautanBerkas

Pada `function tautanBerkas(isian: Record<string, string | undefined>): string {`

```text
Query string /berkas dari pasangan yang terisi.
```

### RUTE_DETAIL_LAMPIRAN

Pada `const RUTE_DETAIL_LAMPIRAN: readonly RegExp[] = [/^\/pemasaran\/iklan\/[^/]+$/, /^\/proyek\/[^/]+$/, /^\/proye`

```text
Halaman detail tujuan "Menempel di" yang tidak ada di menu: detail kampanye (kampanye.lihat), detail proyek
(proyek.lihat), keuangan proyek (anggaran-proyek.lihat), dan dokumen mitra (talangan-mitra.lihat,
pembayaran-mitra.lihat). Hak halaman itu sama dengan hakLihat jenis lampirannya, jadi pembaca berkas boleh membukanya.
```

### HalamanBerkas

Pada `export default async function HalamanBerkas({ searchParams }: { searchParams: Promise<ParamMentah> }) {`

```text
Halaman Berkas (D7 §7.2): folder terlihat, unggah umum, daftar berkas dengan aksi per baris, dan Sampah.
```

### HalamanBerkas > { total, baris }

Pada `sorot`

```text
sorot di Sampah hanya mencari berkas yang memang dibuang, supaya baris aktif tidak tampil di tabel Sampah
```

### HalamanBerkas > hrefMenu

Pada `const hrefMenu = new Set(semuaHrefMenu());`

```text
"Menempel di": label entitas bertaut, atau "(sudah dihapus)" untuk lampiran yatim (D7 §3.3.15).
Tabel Sampah tidak punya kolom ini, jadi entitasnya tidak dibaca.
```

### HalamanBerkas > entitas > jalur

Pada `const jalur = href?.split("?")[0] ?? "";`

```text
tautan hanya dirender bila rutenya ada: alamat menu (G19) atau halaman detail yang haknya sama dengan hakLihat
jenis lampirannya (RUTE_DETAIL_LAMPIRAN, P46)
```

### AksiBaris

Pada `function AksiBaris({`

```text
Tombol per baris; tiap tombol hanya tampil bila bolehAksesBerkas untuk aksinya (D7 §7.2 no. 3).
```

### AksiBaris > pilihanFolder

Pada `const pilihanFolder = folder.some((f) => f.kode === b.folderKode) ? folder : [{ kode: b.folderKode, nama: b.fo`

```text
pilihan folder dan proyek selalu memuat nilai sekarang, walau proyeknya sudah batal
```

### AksiBaris

Pada `tautanAktif.length > 0 && <TautanAktifSaja tautanAktif={tautanAktif} className="w-full text-right" lebar="w-80`

```text
pemegang hak hapus tanpa hak bagikan tetap boleh melihat dan mencabut tautan aktif
```

## src/app/(aplikasi)/pengaturan/berkas/page.tsx

### HalamanAksesBerkas

Pada `export default async function HalamanAksesBerkas({ searchParams }: { searchParams: Promise<ParamMentah> }) {`

```text
Akses Berkas (D7 §7.6): pembatasan folder per peran, folder buatan, pembatasan berkas per proyek, dan penyimpanan.
```

### HalamanAksesBerkas > saringProyek

Pada `const saringProyek = await saringAksesPerusahaan();`

```text
proyek perusahaan yang tidak boleh diakses tidak ditawarkan dan ?proyek= miliknya diabaikan (temuan tinjau T1 no. 1)
```

### HalamanAksesBerkas > [penyimpanan, folder, hitunganFolder, semuaProyek, terbatas]

Pada `db.berkas.groupBy({ by: ["folderKode"], where: { isiDihapusPada: null }, _count: { _all: true } }),`

```text
berkas yang sudah dihapus permanen tidak dihitung: tidak tampil di mana pun dan tidak menahan folder
```

## src/app/(aplikasi)/pengaturan/perusahaan/dokumen/page.tsx

### CONTOH_POLA

Pada `const CONTOH_POLA: Partial<Record<JenisNomorCetak, string>> = {`

```text
Pengaturan dokumen penjualan dan format nomor cetak per perusahaan (D2 §7.7). ?perusahaan= memilih perusahaan;
kosong = perusahaan lingkup aktif, gabungan = utama. Diakses dari kartu "Dokumen cetak" di halaman perusahaan, tanpa
menu sendiri. Server memvalidasi semua isian (simpanPengaturanDokumenPenjualan, simpanFormatNomor).
```

### HalamanPengaturanDokumen > terakses

Pada `const terakses = await idPerusahaanTerakses();`

```text
hanya perusahaan yang boleh diakses pengguna; id lain diperlakukan sama dengan id tak dikenal (temuan tinjau T1 no. 1)
```

### HalamanPengaturanDokumen

Pada `<input type="hidden" name="aktif" value="0" />`

```text
isian tersembunyi lebih dulu: kotak tidak dicentang mengirim aktif=0 (bacaCentang membaca nilai terakhir)
```

## src/app/(aplikasi)/pengaturan/perusahaan/kop/[id]/page.tsx

### HalamanUbahKopSurat

Pada `` <img src={src} alt={`Pratinjau ${s.label}`} className="h-10 w-auto max-w-[12rem] object-contain" loading="lazy ``

```text
eslint-disable-next-line @next/next/no-img-element -- gambar kop privat dari rute berhak akses, bukan aset statis
```

### LABEL_GAYA

Pada `const LABEL_GAYA: Record<GayaEntitas, string> = { DPRO: "D'Pro", TAPUSSA: "Tapussa", BONANOVA: "Bonanova", SAH`

```text
Ubah satu kop surat (D3 §7.2): gaya, kepala dan kaki, kontak, penimpa identitas, warna; gambar kop per slot (unggah
lewat POST /api/cetak/kop/[kopId]/aset); template per jenis dokumen dengan tautan pratinjau contoh; hapus kop. Hak
pengaturan.tulis untuk halaman dan semua aksinya.
```

### HalamanUbahKopSurat > bolehTtd

Pada `const bolehTtd = punyaHak(pengguna, "tanda-tangan-cetak.buat");`

```text
gambar tanda tangan dan stempel juga butuh hak tanda tangan cetak (tinjauan P31 R4)
```

## src/app/(aplikasi)/pengaturan/perusahaan/kop/page.tsx

### LABEL_GAYA

Pada `const LABEL_GAYA: Record<GayaEntitas, string> = { DPRO: "D'Pro", TAPUSSA: "Tapussa", BONANOVA: "Bonanova", SAH`

```text
Daftar kop surat satu perusahaan (D3 §7.2). ?perusahaan= memilih perusahaan; kosong = lingkup aktif, gabungan =
utama. Tanpa menu sendiri: dibuka dari kartu "Dokumen cetak" di halaman perusahaan. Semua aksi lewat
src/lib/aksi/kopSurat.ts (pengaturan.tulis).
```

### HalamanKopSurat > terakses

Pada `const terakses = await idPerusahaanTerakses();`

```text
hanya perusahaan yang boleh diakses pengguna; id lain diperlakukan sama dengan id tak dikenal (temuan tinjau T1 no. 1)
```

## src/app/api/berkas/[id]/route.ts

### GET

Pada `export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {`

```text
Pratinjau (gambar dan PDF inline) dan unduh (?unduh=1, selalu attachment) satu berkas (D7 §3.3.10). Wajib masuk;
berkas yang tidak boleh dilihat dijawab 404 supaya keberadaannya tidak bocor.
```

## src/app/api/berkas/route.ts

### galat

Pada `const galat = (status: number, pesan: string) => Response.json({ ok: false, galat: pesan }, { status });`

```text
Unggah satu berkas (D7 §3.3.9). Lewat route handler, bukan aksi server, karena badan sampai 25 MB sedangkan aksi
dibatasi 3 MB. Route handler tidak ikut pemeriksaan Origin bawaan aksi server, jadi asal permintaan diperiksa di sini.
Jalur /api/berkas dikeluarkan dari matcher src/proxy.ts supaya badan tidak disangga proxy sebelum rute berjalan:
sesi, asal, hak, dan Content-Length diperiksa lebih dulu, lalu badan dibaca dengan aliran yang dipotong di batas.
```

### asalSah

Pada `function asalSah(request: Request): string {`

```text
Asal halaman yang sah: proto dan host dari kepala proxy (bila ada), selain itu host permintaan.
```

## src/app/api/cetak/kop/[kopId]/aset/route.ts

### runtime

Pada `export const runtime = "nodejs";`

```text
Unggah satu gambar kop (D3 §6.3 butir 4). Lewat route handler, bukan aksi server (K7), dengan pemeriksaan sesi, asal
permintaan (aturan POST /api/berkas, D7 §3.3.9), hak pengaturan.tulis, dan Content-Length sebelum badan dibaca.
Gambar diperiksa periksaAsetKop (2 MB, PNG/JPEG, dimensi dari kepala berkas, lalu periksaGambar sinkron) sebelum
disimpan, jadi gambar rusak ditolak tanpa mematikan proses. Berkas disimpan privat sebagai lampiran kop-surat milik
perusahaan kop; gambar lama slot itu dibuang ke Sampah di transaksi yang sama dengan baris AsetKopSurat baru.
```

### BATAS_PERMINTAAN

Pada `const BATAS_PERMINTAAN = 3 * 1024 * 1024;`

```text
Batas badan permintaan: gambar 2 MB ditambah kepala multipart.
```

### asalSah

Pada `function asalSah(request: Request): string {`

```text
Asal halaman yang sah: proto dan host dari kepala proxy (bila ada), selain itu host permintaan (sama dengan /api/berkas).
```

### POST

Pada `if (slotTandaTangan(jenis) && !punyaHak(pengguna, "tanda-tangan-cetak.buat")) return galat(403, "Anda tidak pu`

```text
slot tanda tangan dan stempel juga butuh hak tanda tangan cetak (tinjauan P31 R4)
```

Pada `if (!kop || kop.dihapusPada || !(await bolehAksesPerusahaan(kop.perusahaanId, pengguna))) return galat(404, "K`

```text
kop perusahaan yang tidak boleh diakses dijawab sama dengan kop yang tidak ada (temuan tinjau T1 no. 1)
```

### POST > berkas

Pada `` const berkas = new File([Buffer.from(isi)], gambar.name || `${jenis.toLowerCase()}.${info.tipe === "image/png" ``

```text
berkas dibuat dari salinan isi yang sudah diperiksa, jadi yang tersimpan persis yang lolos pemeriksaan
```

### POST

Pada `await tx.berkas.update({ where: { id: berkasId }, data: { slotKop: jenis } });`

```text
slot dicatat di berkasnya supaya tetap diketahui sesudah gambar dilepas ke Sampah (hak lihat tanda tangan dan stempel)
```

Pada `await buangSatuBerkas(db, berkasId, pengguna, { keterangan: "Unggah gambar kop dibatalkan" }).catch((x) => con`

```text
kompensasi: berkas baru dibuang supaya tidak ada lampiran kop yatim
```

## src/app/api/foto/[id]/route.ts

### GET

Pada `export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {`

```text
Isi foto barang / foto bukti peminjaman. Wajib masuk; hak mengikuti pemilik foto.
```

### GET > pemilik

Pada `const pemilik = foto?.barang?.perusahaanId ?? foto?.peminjaman?.perusahaanId ?? foto?.kerusakan?.perusahaanId `

```text
foto milik barang, peminjaman, atau laporan kerusakan perusahaan yang tidak boleh diakses dijawab sama dengan foto yang
tidak ada (temuan tinjau T1 no. 1); foto profil dan barang bersama tidak berpemilik
```

### GET

Pada `if (!foto.penggunaId) {`

```text
Foto profil: siapa pun yang sudah masuk boleh melihat (dipakai avatar di daftar pengguna), tidak sensitif.
```

### GET > etag

Pada `` const etag = `"${foto.id}"`; ``

```text
Isi foto tidak pernah berubah (hapus = id hilang), jadi aman di-cache lama di peramban; private agar CDN tidak ikut menyimpan.
```

## src/app/cetak/[jenis]/[id]/route.ts

### runtime

Pada `export const runtime = "nodejs";`

```text
PDF satu dokumen penjualan (D3 §6.3 butir 1). Di luar /api supaya pengguna tanpa cookie dialihkan proxy ke
/masuk?kembali=/cetak/... lalu kembali ke PDF sesudah masuk. Pratinjau dibuka di tab baru atau disematkan kartu
"Pratinjau dokumen" di halaman detail (iframe asal yang sama). Untuk itu next.config.ts melonggarkan header HANYA rute
ini menjadi X-Frame-Options SAMEORIGIN dan frame-ancestors 'self' (alasan keamanan ada di sana); halaman lain tetap
DENY dan 'none'. Log CETAK modul dokumen hanya untuk unduhan dan cetakan bertanda tangan; kartu pratinjau mengirim
ttd=0 sehingga tidak tercatat.
```

### GET

Pada `if (!bolehLihatHarga(pengguna)) return teks(403, "Cetakan dokumen ini memuat harga dan hanya untuk peran yang `

```text
semua jenis cetak di sini dokumen uang; peran tanpa harga tidak menerima PDF-nya (tahap 1 butir 7)
```

Pada `if (!mentah || !(await bolehAksesPerusahaan(mentah.perusahaanId, pengguna))) return teks(404, "Dokumen tidak d`

```text
dokumen perusahaan yang tidak boleh diakses dijawab sama dengan dokumen yang tidak ada (temuan tinjau T1 no. 1)
```

## src/app/cetak/aset-bawaan/[gaya]/[slot]/route.ts

### runtime

Pada `export const runtime = "nodejs";`

```text
Pratinjau gambar bawaan repo per gaya entitas dan slot (D3 §6.3 butir 3) untuk halaman Kop & Template. Hak
pengaturan.tulis. Gaya dan slot dicocokkan dengan daftar putih; tidak ada path dari pengguna yang sampai ke sistem
berkas. Tanda tangan dan stempel tidak pernah punya gambar bawaan (404).
```

## src/app/cetak/contoh/[kopId]/route.ts

### runtime

Pada `export const runtime = "nodejs";`

```text
Pratinjau template satu kop dengan data contoh (D3 §6.3 butir 2), dibuka dari halaman Kop & Template. Hak
pengaturan.tulis. Data contoh D'Pro dan HKA (src/lib/cetak/contoh.ts) diberi perusahaan dan kop milik kop ini, lalu
dirender penyaji yang sama dengan dokumen nyata, berstempel CONTOH. Identitas yang tercetak berasal dari kop dan
perusahaannya. Tanda tangan hanya bila kop punya gambarnya dan pengguna memegang tanda-tangan-cetak.buat. Tanpa log.
```

### namaContoh

Pada `function namaContoh(jenis: JenisDokumenCetak, tataLetak: TataLetakCetak, gaya: string | null, tampilan: Tampil`

```text
Data contoh yang paling cocok untuk jenis dan tata letak terpilih.
```

### GET

Pada `if (!kop || kop.dihapusPada || !(await bolehAksesPerusahaan(kop.perusahaanId, pengguna))) return teks(404, "Ko`

```text
kop perusahaan yang tidak boleh diakses dijawab sama dengan kop yang tidak ada (temuan tinjau T1 no. 1)
```

## src/app/cetak/proyek/[id]/keuangan/route.ts

### runtime

Pada `export const runtime = "nodejs";`

```text
PDF laporan keuangan satu proyek (D5 §6.4). Di luar /api, jadi pengguna tanpa cookie dialihkan proxy ke
/masuk?kembali=... Pratinjau dibuka di tab baru (inline) tanpa log; ?unduh=1 menjadi attachment dan dicatat CETAK
modul anggaran-proyek. Header keamanan global tidak dilonggarkan. Bagian bagi hasil hanya untuk bagi-hasil.lihat
(diatur dataLaporanKeuanganProyek).
```

### GET > milik

Pada `const milik = await db.proyek.findUnique({ where: { id }, select: { perusahaanId: true } });`

```text
proyek perusahaan yang tidak boleh diakses dijawab sama dengan proyek yang tidak ada (temuan tinjau T1 no. 1)
```

## src/komponen/TombolHapusDokumen.tsx

### TombolHapusDokumen

Pada `export default function TombolHapusDokumen({`

```text
Tombol "Hapus" untuk dokumen transaksi: membalik stok, jurnal, dan status dokumen induk dalam satu transaksi.
`kembaliKeDaftar` (halaman detail dokumen penjualan) mengalihkan ke daftar jenisnya sesudah berhasil.
```

### TombolHapusDokumen > label

Pada `label?: string;`

```text
Teks tombol; "Batalkan" untuk dokumen yang dibalik dengan jurnal pembalik, bukan dihapus.
```

## src/komponen/beranda/PanelPenjualanDokumen.tsx

### muatPenjualanDokumen

Pada `export async function muatPenjualanDokumen(pengguna: PenggunaSesi, perusahaanId: string | null): Promise<DataP`

```text
Data panel dokumen penjualan (D7 §3.5): penawaran per status (penawaran.lihat), faktur belum lunas dan pendapatan
lunas tahun buku berjalan (faktur.lihat). Bagian tanpa hak bernilai null dan kuerinya tidak dijalankan.
Faktur belum lunas memakai definisi beranda keuangan: DISETUJUI, status bukan LUNAS, sisa = total - uang muka
- penerimaan (termasuk potongan pajak) - retur.
```

### muatPenjualanDokumen > urut

Pada `const urut = [...baris].sort((a, b) => {`

```text
jatuh tempo terdekat dulu; tanpa jatuh tempo paling akhir
```

### LABEL_STATUS_DOKUMEN

Pada `const LABEL_STATUS_DOKUMEN: Record<string, string> = { DRAF: "Draf", DIPROSES: "Diproses", SEBAGIAN: "Sebagian`

```text
Label status penawaran (sama dengan LencanaStatus).
```

## src/komponen/berkas/DialogPratinjauGambar.tsx

### DialogPratinjauGambar

Pada `` <img src={`/api/berkas/${id}`} alt={nama} className="max-w-full h-auto object-contain" /> ``

```text
eslint-disable-next-line @next/next/no-img-element -- berkas privat lewat route handler, bukan aset statis
```

Pada `export default function DialogPratinjauGambar({`

```text
Tombol pratinjau dan dialog gambar (D7 §7.3), pola DialogVerifikasi: latar gelap, kotak role="dialog", tutup
lewat Escape, klik latar, atau tombol Tutup. Gambar dimuat dari /api/berkas/{id} (hak dinilai di route handler).
Nama berkas dirender di <bdi> supaya karakter arah teks di nama tidak membalik teks di sekitarnya.
Lapisan dialog dipasang ke document.body lewat portal. Bila dirender di tempat, sel lekat tabel (td-lekat, sticky
z-10) mengurungnya di konteks tumpukan sel itu, sehingga tombol baris lain dan bilah atas tampil di atas dialog.
```

### DialogPratinjauGambar > tanpaIkon

Pada `tanpaIkon?: boolean;`

```text
true: tombol hanya berisi label (mis. nama berkas sebagai pemicu)
```

## src/komponen/berkas/FormulirTautanBagi.tsx

### FormulirTautanBagi

Pada `export default function FormulirTautanBagi({ berkasId, tautanAktif }: { berkasId: string; tautanAktif: TautanA`

```text
Membuat tautan bagi publik (D7 §3.3.13, §7.2 no. 3). Token hanya ditampilkan sekali dari hasil aksi, jadi formulir
memakai useActionState sendiri (bukan FormulirAksi) supaya tautannya bisa dibaca dan disalin.
```

### DaftarTautanAktif

Pada `export function DaftarTautanAktif({ tautanAktif }: { tautanAktif: TautanAktifBerkas[] }) {`

```text
Daftar tautan aktif beserta tombol Cabut. Dipakai di dalam FormulirTautanBagi, dan sendirian untuk pemegang hak hapus
berkas yang tidak punya hak bagikan (D7 §3.3.13 no. 3: mereka boleh mencabut, tetapi tidak membuat tautan).
```

## src/komponen/berkas/IkonBerkas.tsx

### IKON_KELUARGA

Pada `const IKON_KELUARGA: { keluarga: KeluargaBerkas; ikon: string }[] = [`

```text
Ikon jenis berkas (D7 §7.3). Ditulis sebagai `ikon: "x"` supaya tertangkap skrip subset font. Tanpa hook dan tanpa
akses basis data, jadi bisa dirender di komponen server maupun klien.
```

### ukuranBerkas

Pada `export function ukuranBerkas(byte: number): string {`

```text
Ukuran tampil: "x,x MB" mulai 1.000.000 byte, selain itu KB dibulatkan (paling kecil 1 KB).
```

## src/komponen/berkas/LampiranBerkas.tsx

### MAKS_LAMPIRAN

Pada `const MAKS_LAMPIRAN = 100;`

```text
Lampiran satu entitas (D7 §7.3). Komponen server; dipasang domain pemilik halaman detail (D2/D3 dokumen, D5 biaya
proyek, D6 laci konten, tugas, dan kampanye). Pembantu di bawah juga dipakai halaman /berkas.
```

### petaTautanAktif

Pada `export async function petaTautanAktif(pengguna: PenggunaSesi, berkas: readonly Pick<MetaBerkas, "id" | "jenisE`

```text
Tautan bagi aktif per berkas beserta boleh-tidaknya pengguna mencabut (pembuat, hak hapus berkas, atau akses penuh).
Dimuat untuk berkas yang boleh dibagikan ATAU dihapus pengguna, karena pemegang hak hapus boleh mencabut tautan.
```

### NamaBerkas

Pada `export function NamaBerkas({ b }: { b: Pick<MetaBerkas, "id" | "namaBerkas" | "tipeMime"> }) {`

```text
Nama berkas sebagai pemicu: gambar membuka pratinjau, PDF membuka tab baru, jenis lain teks biasa. Nama selalu di
<bdi> supaya karakter arah teks di nama tidak memengaruhi teks di sekitarnya. Penyamaran ekstensi di dalam nama
itu sendiri (mis. U+202E) dicegah bersihkanNamaBerkas saat nama disimpan, bukan oleh <bdi>.
```

### TautanAktifSaja

Pada `export function TautanAktifSaja({ tautanAktif, className = "", lebar = "w-72 sm:w-80" }: { tautanAktif: Tautan`

```text
Tautan aktif untuk pemegang hak hapus tanpa hak bagikan: hanya daftar dan tombol Cabut, tanpa formulir pembuatan.
```

### LampiranBerkas > bolehUnggah

Pada `bolehUnggah?: boolean;`

```text
penyaring tambahan dari domain (mis. dokumen yang sudah final)
```

### LampiranBerkas

Pada `return (`

```text
saluran pesan sukses per kartu: halaman atau laci yang memasang beberapa kartu tidak menampilkan pesan Buang dan
Cabut berlipat (perbaikan tinjauan P43 R3)
```

## src/komponen/berkas/PemilihBerkas.tsx

### BATAS_UKURAN

Pada `const BATAS_UKURAN = 26_214_400;`

```text
Sama dengan BATAS_UKURAN_BERKAS di src/lib/berkas.ts (25 MB); server tetap memeriksa ulang.
```

### kirim

Pada `function kirim(fd: FormData, kemajuan: (persen: number) => void): Promise<{ ok: boolean; galat?: string }> {`

```text
Kirim satu berkas ke POST /api/berkas lewat XMLHttpRequest supaya kemajuan unggah bisa ditampilkan.
```

### PemilihBerkas

Pada `export default function PemilihBerkas({`

```text
Pemilih dan pengunggah berkas (D7 §7.3): berkas dipilih banyak sekaligus (paling banyak 20), yang melebihi 25 MB
ditandai dan tidak diunggah, lalu dikirim satu per satu. Galat tiap berkas berasal dari jawaban JSON server.
```

## src/komponen/berkas/TombolSalin.tsx

### TombolSalin

Pada `export default function TombolSalin({ teks, className = "tombol tombol-garis tombol-kecil" }: { teks: string; `

```text
Menyalin teks ke papan klip; label berubah "Tersalin" selama 2 detik (D7 §7.3).
```

## src/komponen/cetak/FormulirCetak.tsx

### UkuranOpsi

Pada `export type UkuranOpsi = "A4" | "A5" | "A5L";`

```text
Ukuran kertas yang dikirim ke rute cetak (bacaOpsiCetak).
```

### OpsiKopCetak

Pada `export type OpsiKopCetak = {`

```text
Pilihan cetak satu kop, dihitung PanelCetak di server (D3 §3.1): ukuran sah, nilai awal, dan alasan tanpa tanda tangan.
```

### OpsiKopCetak > id

Pada `id: string | null;`

```text
null = kop polos (perusahaan belum punya kop)
```

### OpsiKopCetak > alasanTanpaTtd

Pada `alasanTanpaTtd: string | null;`

```text
null = tanda tangan bisa dibubuhkan
```

### OpsiKopCetak > tampilanEvent

Pada `tampilanEvent: boolean;`

```text
tampilan event bisa dipilih (dokumen mode event bertata letak HKA)
```

### FormulirCetak

Pada `export default function FormulirCetak({`

```text
Formulir cetak klien (D3 §7.1). Pratinjau lewat formulir GET ke /cetak/{jenis}/{id} di tab baru (lolos CSP
form-action 'self' tanpa window.open); Unduh PDF berupa tautan download ke alamat yang sama dengan ?unduh=1. Bila `aksiSimpan` diisi (P45), tombol "Simpan PDF ke Lampiran" mengirim
pilihan yang sama ke aksi server, kecuali tanda tangan: PDF lampiran selalu disimpan tanpa tanda tangan dan stempel
(perbaikan tinjauan P45 T1), karena lampiran terbuka bagi semua pemegang hak lihat dokumen. Server tetap menentukan
ulang tanda tangan unduhan menurut hak dan status dokumen.
```

### FormulirCetak > kueri

Pada `const kueri = new URLSearchParams({ ...(pilihan.id ? { kop: pilihan.id } : {}), ukuran, ttd: ttd ? "1" : "0", `

```text
nilai sama dengan yang dikirim formulir pratinjau (kop hanya bila kop sungguhan dipilih)
```

### FormulirCetak

Pada `<a href={alamatUnduh} download className="tombol tombol-garis" data-uji="panel-unduh-pdf">`

```text
Unduh lewat tautan download, bukan submit ke tab baru: unduhan terjadi di tab ini tanpa membuka lalu
menutup tab kosong, jadi tidak bergantung pada aturan popup dan unduhan otomatis tiap peramban.
```

## src/komponen/cetak/PanelCetak.tsx

### PanelCetak

Pada `export default async function PanelCetak({`

```text
Panel cetak satu dokumen penjualan (D3 §7.1), dipasang tombol cetak di halaman detail (P45). Memuat kop perusahaan
dokumen, lalu untuk tiap kop menghitung template efektif (pilihKopDanTemplate, aturan yang sama dengan penyaji):
ukuran sah, ukuran dan tanda tangan awal, dan apakah tampilan event bisa dipilih. Alasan tanpa tanda tangan: dokumen
draf, peran tanpa tanda-tangan-cetak.buat, atau kop tanpa gambar tanda tangan. Pemasang wajib memeriksa
HAK_CETAK_PENJUALAN[jenis] lebih dulu.
```

## src/komponen/cetak/PilihKopSurat.tsx

### PilihKopSurat

Pada `export default async function PilihKopSurat({ perusahaanId, nilai, name = "kopSuratId", id = "kopSuratId" }: {`

```text
Pilihan kop surat untuk formulir dokumen penjualan (D3 §7.1): "Bawaan perusahaan" (nilai kosong) ditambah kop yang
belum dihapus milik perusahaan dokumen. Server tetap memeriksa isian lewat pastikanKopSuratDokumen (D2).
```

## src/komponen/cetak/PratinjauPdf.tsx

### bisaSemat

Pada `const bisaSemat = () => window.matchMedia(KUERI_LEBAR).matches && navigator.pdfViewerEnabled !== false;`

```text
Layar lg ke atas dan peramban bisa menampilkan PDF di dalam halaman (navigator.pdfViewerEnabled).
```

### PratinjauPdf

Pada `export default function PratinjauPdf({ src, judul }: { src: string; judul: string }) {`

```text
Pratinjau PDF dokumen di dalam halaman. Mulai lg, bila peramban punya penampil PDF, PDF disematkan di iframe yang
baru dimuat saat mendekati layar (loading="lazy"). Di layar kecil, peramban tanpa penampil PDF, dan saat render
server, yang tampil tombol "Buka pratinjau" ke tab baru, jadi PDF tidak dibuat untuk iframe yang tidak terlihat.
`src` sudah memuat ttd=0 (pratinjau tidak dicatat sebagai cetak) dan penanda versi dari server.
```

## src/komponen/cetak/TautanCetak.tsx

### TautanCetak

Pada `export default function TautanCetak({ jenis, id, label, className = "tombol-tautan" }: { jenis: JenisCetakPenj`

```text
Tautan cepat ke PDF satu dokumen penjualan (D3 §7.1), dibuka di tab baru. Sengaja <a>, bukan <Link>: tujuannya rute
PDF, bukan halaman aplikasi. Pemasang (panel termin, tombol cetak P45) memeriksa hak lihat dokumennya sendiri.
```

## src/komponen/cetak/UnggahAsetKop.tsx

### BATAS_UKURAN

Pada `const BATAS_UKURAN = 2 * 1024 * 1024;`

```text
Sama dengan BATAS_UKURAN_ASET_KOP (src/lib/cetak/kop.ts); server memeriksa ulang ukuran, format, dan dimensi.
```

### UnggahAsetKop

Pada `export default function UnggahAsetKop({ kopId, jenis, label }: { kopId: string; jenis: string; label: string }`

```text
Unggah satu gambar kop (D3 §7.1): pilih PNG atau JPEG, periksa ukuran di peramban, kirim ke
POST /api/cetak/kop/{kopId}/aset, lalu muat ulang data halaman. Galat dari jawaban JSON server ditampilkan apa adanya.
```

## src/komponen/dokumen/DokumenFisik.tsx

### JenisFisik

Pada `type JenisFisik = "penawaran" | "pesanan" | "faktur" | "penerimaan" | "uang-muka";`

```text
Sisi fisik dokumen penjualan untuk peran tanpa harga (Gudang dan sejenisnya) yang diberi hak lihat dokumen lewat
HakAksesPeran (tahap 1 butir 7). Kueri di sini hanya memilih kolom non uang, jadi harga, diskon, pajak, subtotal,
total, dan nilai uang lain tidak pernah sampai ke HTML maupun payload RSC.
```

## src/komponen/kas-bank/DaftarDokumenKasDraf.tsx

### DaftarDokumenKasDraf

Pada `export default async function DaftarDokumenKasDraf({`

```text
Kas Masuk / Kas Keluar yang belum masuk buku besar (draf, menunggu, atau ditolak).
Dokumen yang sudah disetujui tidak tampil di sini: begitu disetujui, jurnal KM/KK-nya dibuat
dan barisnya muncul di tabel jurnal halaman yang sama.
`perusahaanId` = lingkup halaman (KONTRAK-TAMBAHAN P18): string = hanya draf perusahaan itu, null = gabungan dengan
kolom Perusahaan, tidak diisi = semua draf tanpa kolom (perilaku lama).
```

## src/komponen/pengaturan/EditorSeksiDokumen.tsx

### BawaanDokumen

Pada `export type BawaanDokumen = {`

```text
Editor seksi baris dokumen penjualan satu perusahaan di halaman Daftar Pilihan (P44 e.12). Memakai aksi dan hak
halaman Dokumen & Nomor Cetak yang sudah ada (simpanPengaturanDokumenPenjualan, wajib pengaturan.tulis). Aksi itu
menyimpan semua bawaan dokumen sekaligus, jadi isian lainnya (syarat pembayaran, tampilan event, paragraf pembuka
dan penutup) dikirim ulang apa adanya lewat isian tersembunyi supaya tidak terhapus. Halaman pemasang memegang
wajibHak("pengaturan.tulis") dan pilihan perusahaan aktif.
```

## src/komponen/penjualan/FormulirDokumenPenjualan.tsx

### OpsiDokumenPenjualan

Pada `export type OpsiDokumenPenjualan = Awaited<ReturnType<typeof muatOpsiDokumenPenjualan>>;`

```text
Formulir penawaran dan pesanan penjualan (D2 §7.2) untuk satu perusahaan penerbit. Pilihan barang, proyek, kop,
seksi, pajak, dan bawaan teks dimuat untuk perusahaan itu (muatOpsiDokumenPenjualan); server tetap memvalidasi.
Isian perusahaan mengikuti pola formulir akar halaman lama (KONTRAK-TAMBAHAN): lingkup utama hanya isian
tersembunyi, lingkup perusahaan lain bidang baca saja, gabungan bidang baca saja dengan tautan ganti perusahaan.
```

### muatOpsiDokumenPenjualan

Pada `export async function muatOpsiDokumenPenjualan(perusahaanId: string, jenis: "penawaran" | "pesanan") {`

```text
Pilihan formulir untuk perusahaan dokumen. Barang JASA-LAIN tidak ditawarkan (baris bebas memakai barangId kosong).
```

### muatOpsiDokumenPenjualan > [daftarPelanggan, barang, semuaKategori, daftarProyek, kop, 

Pada `db.barang.findMany({`

```text
katalog: item nonaktif dan item di kategori nonaktif tidak ditawarkan (halaman ubah menambahkan barang baris lama)
```

### kategoriTawaran

Pada `function kategoriTawaran(semua: KategoriDatar[], barang: readonly { kelompokId?: string | null }[]): KategoriB`

```text
Kategori katalog untuk pemilih bertingkat: aktif dan induknya aktif, dan berisi item yang ditawarkan (langsung atau
lewat subkategori). Urutan induk sebelum anak dengan label "Induk › Anak".
```

### BidangPerusahaan

Pada `function BidangPerusahaan({ perusahaan, tampil }: { perusahaan: RingkasPerusahaan; tampil: TampilPerusahaan })`

```text
Bidang perusahaan dokumen: tersembunyi (lingkup utama), atau baca saja dengan petunjuk atau tautan ganti.
```

### TampilPerusahaan

Pada `export type TampilPerusahaan = "tersembunyi" | "bacaSaja" | "tetap" | { gantiHref: string | null };`

```text
"tetap" = halaman ubah: baca saja, perusahaan dokumen yang sudah tersimpan tidak bisa diganti.
```

### FormulirDokumenPenjualan > lead

Pada `lead?: { id: string; nama: string; namaUsaha: string | null; pelangganId: string; href?: string | null } | nul`

```text
prapengisian dari lead CRM (D4 §8 no. 16). `href` diisi halaman hanya bila pengguna berhak melihat lead dan lead itu
ada di lingkupnya; tanpa itu nama lead tampil sebagai teks biasa.
```

### FormulirDokumenPenjualan > tombolLain

Pada `tombolLain?: ReactNode;`

```text
tombol tambahan sesudah tombol simpan (mis. "Simpan & Buat Faktur")
```

### FormulirDokumenPenjualan > pesanSukses

Pada `pesanSukses?: string;`

```text
pesan sukses dan tujuan sesudah berhasil untuk aksi yang tidak mengalihkan sendiri (halaman ubah)
```

### FormulirDokumenPenjualan > petunjukNomor

Pada `petunjukNomor?: string;`

```text
petunjuk isian nomor cetak khusus (halaman ubah: isian kosong tidak mengubah nomor)
```

### FormulirDokumenPenjualan

Pada `<input id="berlakuSampai" name="berlakuSampai" type="date" min={nilaiAwal.berlakuSampai ? undefined : tanggalI`

```text
min hanya untuk formulir tanpa nilai awal: tanggal tersimpan yang sudah lewat tetap boleh disimpan ulang (ubahPenawaran)
```

### PilihPerusahaanPenerbit

Pada `export function PilihPerusahaanPenerbit({ daftar, href }: { daftar: RingkasPerusahaan[]; href: (id: string) =>`

```text
Kartu pilih perusahaan penerbit untuk lingkup gabungan (D2 §7.1).
```

## src/komponen/penjualan/IsianTeksDokumen.tsx

### KopPilihan

Pada `export type KopPilihan = { id: string; nama: string; bawaan: boolean };`

```text
Isian teks surat dokumen penjualan (D2 §7.2): judul dan nomor cetak, alamat dan kontak tujuan surat, paragraf,
catatan, syarat pembayaran, dan kop. Tanpa hook dan tanpa impor server, jadi boleh dipakai komponen server maupun
klien (PenyusunFaktur). Nama isian sama dengan kolom yang dibaca server (KOLOM_TEKS_* di dokumenPenjualan.ts); batas
panjang di sini hanya bantuan, server tetap memeriksa.
```

### TUJUAN

Pada `const TUJUAN: Bidang[] = [`

```text
Kepada, U.p., dan info rekening tidak lagi diisi manual (src/lib/tujuanDokumen.ts): Kepada = nama event atau
pelanggan, U.p. = kontak pelanggan, rekening = rekening perusahaan penerbit. Kolom lamanya tidak dikirim formulir,
jadi nilai lama di basis data tidak tertimpa dan tidak dipakai lagi.
```

### Isian

Pada `<input id={id} name={b.nama} type="text" inputMode={b.jenis === "email" ? "email" : undefined} maxLength={b.ba`

```text
email memakai type="text" + inputMode: validasi email peramban lebih ketat dari POLA_EMAIL server, dan isian di
dalam <details> tertutup yang ditolak peramban memblokir kirim tanpa pesan. Server tetap memvalidasi.
```

### PilihKopSurat

Pada `export function PilihKopSurat({ daftarKop, nilai, id = "kopSuratId" }: { daftarKop: readonly KopPilihan[]; nil`

```text
Pilihan kop surat milik perusahaan dokumen. Tidak dirender bila perusahaan belum punya kop (kunci tidak dikirim).
```

### IsianTeksDokumen > nilai

Pada `nilai?: NilaiTeksDokumen;`

```text
nilai awal per nama isian (teks surat, kopSuratId, nomorCetak, judulCetak)
```

### IsianTeksDokumen > tampilkanJudulNomor

Pada `tampilkanJudulNomor?: boolean;`

```text
judul cetak dan nomor cetak (penawaran dan faktur; pesanan tidak punya)
```

### IsianTeksDokumen > nomorOtomatis

Pada `nomorOtomatis?: boolean;`

```text
format nomor cetak aktif untuk jenis ini: nomor kosong diisi otomatis
```

### IsianTeksDokumen > petunjukNomor

Pada `petunjukNomor?: string;`

```text
petunjuk isian nomor cetak yang menimpa petunjuk bawaan (mis. halaman ubah: kosong berarti tidak berubah)
```

### IsianTeksDokumen > awalan

Pada `awalan?: string;`

```text
awalan id isian, supaya dua isian di satu halaman tidak bentrok
```

## src/komponen/penjualan/KartuPratinjauDokumen.tsx

### versiPratinjau

Pada `function versiPratinjau() {`

```text
Penanda versi pratinjau: berubah tiap render server, jadi iframe dimuat ulang sesudah aksi di halaman yang sama.
```

### alamatPratinjau

Pada `export function alamatPratinjau(jenis: JenisCetakPenjualan, id: string, versi = versiPratinjau()) {`

```text
Alamat PDF pratinjau: tanpa tanda tangan (ttd=0) supaya tidak tercatat sebagai cetak; unduhan tetap ?unduh=1.
```

### KartuPratinjauDokumen

Pada `export default function KartuPratinjauDokumen({`

```text
Kartu "Pratinjau dokumen" di halaman detail dokumen penjualan: PDF yang sama dengan hasil cetak (kop dan template
bawaan dokumen), supaya Pemilik dan Superadmin bisa memeriksa isi sebelum menyetujui dan Admin melihat hasil
suntingannya. Tidak tampil tanpa hak lihat jenis cetak. `pilihan` dipakai pesanan untuk memilih butir termin.
Pratinjau tidak bertanda tangan; tanda tangan dan stempel hanya ada di unduhan.
```

## src/komponen/penjualan/NomorDokumenCetak.tsx

### NomorDokumenCetak

Pada `export default function NomorDokumenCetak({ nomor, nomorCetak }: { nomor: string; nomorCetak?: string | null }`

```text
Nomor internal dokumen (lencana + mono) dengan nomor cetak di bawahnya bila ada (D2 §7.2).
```

## src/komponen/penjualan/PenyusunDokumenPenjualan.tsx

### NilaiAwalPenyusun

Pada `export type NilaiAwalPenyusun = {`

```text
Penyusun isi penawaran dan pesanan penjualan (D2 §7.2, §7.4): mode, isian event, baris, diskon, management fee, PPN,
add on (penawaran), dan rencana termin. Angka pratinjau dari hitungDokumenKlien.ts (sen bulat, rumus sama dengan
server). Nama isian = yang dibaca buatPenawaran, buatPesanan, dan ubahPenawaran.
```

### PenyusunDokumenPenjualan > daftarKategori

Pada `daftarKategori?: KategoriBaris[];`

```text
kategori katalog aktif, induk sebelum anak (pemilih bertingkat di editor baris)
```

### PenyusunDokumenPenjualan > pajak

Pada `pajak: { pkp: boolean; tarif: number };`

```text
status PKP dan tarif perusahaan dokumen; non-PKP selalu 0%
```

### PenyusunDokumenPenjualan > [ppnPersen, setPpnPersen]

Pada `const [ppnPersen, setPpnPersen] = useState(pajak.pkp ? (nilaiAwal.ppnPersen ?? pajak.tarif) : 0);`

```text
non-PKP selalu 0% (server memakai 0 karena isian tidak dirender); tarif tersimpan yang berbeda dari tarif sekarang
ditambahkan sebagai opsi supaya nilai terpilih sama dengan yang terkirim dan dipratinjau
```

### PenyusunDokumenPenjualan

Pada `{!event && (`

```text
Isian event selalu dirender (disembunyikan di mode Standar) supaya semua kunci selalu terkirim (kontrak P25) dan
ketikan tidak hilang saat mode ditukar. Mode Standar mengirim nama event, venue, dan tanggal kosong (isian aslinya
dinonaktifkan sehingga tidak ikut terkirim), jadi nilai event tersimpan dikosongkan. Tampilan cetak event tetap
terkirim apa adanya (lewat isian tersembunyi) karena hanya dipakai saat mode Event.
```

Pada `<div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">`

```text
di layar sempit isian turun ke baris sendiri supaya tidak melewati kartu (tinjauan akhir no. 10)
```

## src/komponen/penjualan/RingkasanNilaiDokumen.tsx

### Props > uangMuka

Pada `uangMuka: { label: string; jumlah: Angka; href?: string }[];`

```text
pemakaian uang muka per kuitansi DP, urut tanggal; href hanya untuk halaman yang ada
```

### RingkasanNilaiDokumen

Pada `export default function RingkasanNilaiDokumen(p: Props) {`

```text
Ringkasan nilai dokumen (D2 §7.2). Penawaran dan pesanan: total tersimpan TANPA PPN (subtotal - diskon + fee), PPN
hanya tampilan dari total itu, lalu add on di luar total. Faktur: DPP, PPN, dan total tersimpan, lalu uang muka
dipakai, terbayar (termasuk potongan PPh 23), retur, dan sisa dengan rumus sisa faktur lama.
```

### RingkasanNilaiDokumen > tanpaRincian

Pada `const tanpaRincian = D(f.uangMuka).minus(jumlahkan(p.uangMuka.map((u) => u.jumlah)));`

```text
faktur lama tanpa baris pemakaian tetap menampilkan kolom uangMuka
```

## src/komponen/penjualan/TabelBarisDokumen.tsx

### BarisTampil

Pada `export type BarisTampil = {`

```text
Baris dokumen siap tampil: nama dan satuan sudah memakai nilai tampil atau katalog.
```

### barisTampil

Pada `export function barisTampil(b: {`

```text
Baris Prisma penawaran, pesanan, atau faktur (dengan barang) menjadi BarisTampil. Tanpa `this`, aman untuk .map.
```

### barisTampil > subtotal

Pada `subtotal?: Angka;`

```text
subtotal tersimpan (penawaran, faktur); pesanan tidak punya kolom ini, jadi dihitung nilaiBaris
```

### kelompokkan

Pada `function kelompokkan(baris: readonly BarisTampil[]): Kelompok[] {`

```text
Baris berurutan dengan seksi sama dikelompokkan (urutan dokumen dipertahankan, D2 §3.6).
```

### TabelBarisDokumen

Pada `export default function TabelBarisDokumen({ baris, mode, kosong = "Tidak ada baris." }: { baris: readonly Bari`

```text
Rincian baris dokumen penjualan (D2 §7.2, §7.3): nama dengan deskripsi berbutir, qty dan satuan, frekuensi di mode
event, harga, jumlah, dan keterangan (kolom hanya tampil bila ada isinya). Di mode event judul seksi disisipkan
saat seksi berganti, dan tiap seksi bernama ditutup subtotalnya.
```

## src/komponen/penjualan/TombolCetakDokumen.tsx

### TombolCetakDokumen

Pada `export default async function TombolCetakDokumen({ jenis, id, pengguna, label = "Cetak" }: { jenis: JenisCetak`

```text
Tombol "Unduh PDF" dan "Cetak" di kepala halaman detail dokumen penjualan (D2 §7.2, DESAIN G10). Unduh PDF adalah
tautan biasa (<a download>) ke rute cetak dengan ?unduh=1 dan opsi bawaan dokumen (termasuk tanda tangan bawaan
template bila peran berhak), jadi unduhan tidak membuka tab kosong. Cetak membuka panel cetak P31 (kop, ukuran, tanda tangan, tampilan event) dengan Pratinjau
PDF di tab baru, Unduh PDF sesuai pilihan, dan Simpan PDF ke Lampiran. Tidak tampil tanpa hak lihat jenis cetak;
Simpan hanya bila pengguna boleh mengunggah lampiran dokumen itu. Nilai panel dibaca infoPanelCetak (kueri ringan,
tinjauan P45 R3), bukan data cetak lengkap.
```

Pada `<div className="z-30 mt-2 rounded-lg border border-slate-200 bg-white p-3 shadow-lg lg:absolute lg:right-0 lg:`

```text
Di bawah lg tombol ini berada di sisi kiri kepala halaman, jadi panel yang menempel ke tepi kanan tombol
terpotong di kiri layar. Di sana panel mengalir biasa di bawah tombol dan baris tombol terbuka selebar
baris (open:max-lg:w-full). Position fixed tidak dipakai karena pembungkus halaman memegang animasi
transform sehingga menjadi acuan fixed. Mulai lg panel tetap melayang di bawah tombol, rata kanan.
```

## src/komponen/proyek/PerusahaanDokumenMitra.tsx

### PerusahaanProyek

Pada `type PerusahaanProyek = { kode: string; nama: string; warna: string | null };`

```text
Bagian perusahaan di formulir Talangan Mitra dan Pembayaran ke Mitra (tinjauan P37 S2). Dokumen mitra selalu dibukukan
ke perusahaan proyek, bukan lingkup aktif, jadi formulir menyebut perusahaannya bila lingkup aktif berbeda. Perusahaan
yang diarsipkan menggantikan formulir dengan pesan, karena server menolak dokumen baru untuknya.
```

## src/komponen/ui/PemilihFoto.tsx

### Props > label

Pada `label?: string;`

```text
Teks tombol.
```

### kompres

Pada `async function kompres(berkas: File): Promise<File> {`

```text
Kompresi di klien supaya foto HP (3-8 MB) muat di batas 1 MB server. Gagal dekode: kirim berkas asli.
```

### PemilihFoto

Pada `export default function PemilihFoto({ name, maksimal = 1, wajib, label = "Ambil foto" }: Props) {`

```text
Input foto kamera untuk formulir aksi server: tombol besar, pratinjau, dan kompresi sebelum kirim.
```

Pada `useEffect(() => {`

```text
React me-reset formulir tiap aksi server selesai (juga saat gagal) dan itu mengosongkan input file,
padahal pratinjau masih tampil. Berkas ditulis ulang setelah reset bawaan berjalan (microtask) supaya
validasi required tetap lolos saat kirim ulang. Bila aksi sukses, FormulirAksi memasang ulang isian
sehingga komponen ini mulai kosong lagi.
```

### PemilihFoto > saatPilih > semua

Pada `const semua = [...daftar, ...baru.map((b) => ({ berkas: b, url: URL.createObjectURL(b) }))];`

```text
Pilihan terbaru menang: maksimal 1 berarti ganti, lebih dari 1 berarti ditambah lalu dipotong dari depan.
```

### PemilihFoto

Pada `onInvalid={(e) => {`

```text
Input tersembunyi: gelembung validasi bawaan tidak terlihat, jadi pesan ditampilkan sendiri di bawah tombol.
```

## src/lib/aksi/berkas.ts

### teks

Pada `const teks = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();`

```text
Aksi berkas (D7 §6.3). Unggah tidak lewat aksi server (badan sampai 25 MB, aksi dibatasi 3 MB), tetapi lewat
POST /api/berkas. Pernyataan pertama tiap aksi: wajibMasukAksi (hak dinilai per berkas sesudahnya) atau
wajibHakAksi("berkas.akses-penuh").
```

### berkasUntukAksi

Pada `async function berkasUntukAksi(pengguna: PenggunaSesi, id: string, aksi: "ubah" | "hapus" | "bagikan", pesanTa`

```text
Berkas aktif yang terlihat dan boleh dikenai aksi; selain itu galat dengan pesan yang tidak membocorkan keberadaan.
```

### ubahBerkas

Pada `export async function ubahBerkas(id: string, dataFormulir: FormData) {`

```text
---------- Ganti nama dan pindah (D7 §3.3.11) ----------
```

### ubahBerkas > namaTampil

Pada `const namaTampil = (ekstensi ? b.namaBerkas.slice(0, -(ekstensi.length + 1)) : b.namaBerkas).trim();`

```text
Isian nama di panel Ubah berisi nama tanpa ekstensi. Bila tidak diubah, nama lama dipertahankan apa adanya, karena
membangun ulang nama bisa mengubahnya diam-diam (ekstensi ganda "a.pdf.pdf" atau ekstensi berhuruf besar "FOTO.JPG").
```

### buangBerkas

Pada `export async function buangBerkas(id: string) {`

```text
---------- Buang, pulihkan, hapus permanen (D7 §3.3.12) ----------
```

### pulihkanBerkas > r

Pada `const r = await tx.berkas.updateMany({ where: { id: b.id, dihapusPada: { not: null }, isiDihapusPada: null }, `

```text
tautan yang sudah dicabut saat dibuang tidak dihidupkan lagi
```

### hapusPermanenBerkas

Pada `if (!b || b.isiDihapusPada || !(await bolehAksesPerusahaan(b.perusahaanId, pengguna))) throw new Error(PESAN_B`

```text
berkas perusahaan yang tidak boleh diakses pengguna tampil sama dengan yang tidak ada (temuan tinjau T1 no. 1)
```

### asalSitus

Pada `async function asalSitus(): Promise<string> {`

```text
---------- Tautan bagi publik (D7 §3.3.13) ----------
```

Pada `async function asalSitus(): Promise<string> {`

```text
Asal situs untuk tautan lengkap; kosong di luar permintaan HTTP (skrip uji).
```

### simpanAksesFolder

Pada `export async function simpanAksesFolder(dataFormulir: FormData) {`

```text
---------- Akses folder per peran (D7 §3.3.6) ----------
```

### pastikanNamaFolderUnik

Pada `async function pastikanNamaFolderUnik(nama: string, kecuali?: string) {`

```text
---------- Folder buatan (D7 §3.3.17) ----------
```

### hapusFolderBerkas > aktif

Pada `const aktif = await tx.berkas.count({ where: { folderKode: kode, dihapusPada: null, isiDihapusPada: null } });`

```text
Berkas yang sudah dihapus permanen tidak bisa dipindah lagi, jadi tidak menahan folder: metadatanya dipindah ke
LAINNYA. Berkas aktif dan berkas di Sampah tetap menahan folder. Unggahan serentak ke folder ini ditahan FK.
```

### simpanAksesBerkasProyek

Pada `export async function simpanAksesBerkasProyek(proyekId: string, dataFormulir: FormData) {`

```text
---------- Akses berkas per proyek (D7 §3.3.7) ----------
```

### ubahBerkasFormulir

Pada `export async function ubahBerkasFormulir(id: string, _sebelumnya: StatusFormulir, dataFormulir: FormData) {`

```text
---------- Versi formulir (useActionState) ----------
```

## src/lib/aksi/dokumenPenjualan.ts

### LABEL_STATUS_KOMERSIAL

Pada `const LABEL_STATUS_KOMERSIAL: Record<StatusKomersial, string> = {`

```text
Aksi dokumen penjualan sesudah simpan (D2 §6.2, P25): ubah penawaran draf, status komersial, tampilan cetak semua
dokumen, rencana termin, tagihan termin, pengaturan dokumen, dan format nomor cetak. Pembantu murni ada di
dokumenPenjualan.ts, rencanaTermin.ts, dan nomorCetak.ts. Tidak ada aksi di sini yang membuat atau mengubah jurnal.
Log memakai catatLogPenjualan (modul "penjualan"). Simpan PDF (simpanPdfDokumen) milik P31/P45.
```

### HAK_UBAH

Pada `const HAK_UBAH: Record<JenisDokumenPenjualan, Hak> = {`

```text
Hak ubah per jenis dokumen (D2 §3.12). Jenis yang tidak dikenal ditolak sebelum hak diperiksa.
```

### JENIS_NOMOR

Pada `const JENIS_NOMOR: Partial<Record<JenisDokumenPenjualan, JenisNomorCetak>> = {`

```text
Jenis nomor cetak untuk kolom nomorCetak dokumen (pesanan tidak punya nomor cetak).
```

### wajibHakJenisAksi

Pada `async function wajibHakJenisAksi(hak: (jenis: string) => Hak, jenis: string): Promise<PenggunaSesi> {`

```text
Sesi diperiksa lebih dulu, baru jenis dan hak (tinjauan P25 R3), supaya pemanggil tanpa sesi selalu mendapat
penolakan sesi, bukan pesan validasi jenis.
```

### ubahPenawaran

Pada `export async function ubahPenawaran(id: string, dataFormulir: FormData) {`

```text
---------- Ubah penawaran draf ----------
```

Pada `export async function ubahPenawaran(id: string, dataFormulir: FormData) {`

```text
Mengubah penawaran yang belum dikonversi (D2 §3.11): semua isian buatPenawaran dengan aturan yang sama. Perusahaan
tidak bisa diganti. Kunci teks yang tidak ada di formulir memakai nilai tersimpan; nomor cetak hanya berubah bila
diisi nomor manual baru; baris dan rencana termin diganti seluruhnya dan rencana diselesaikan ulang terhadap total
baru (KONTRAK-TAMBAHAN P23/P25).
```

### ubahPenawaran > perusahaan

Pada `const perusahaan = await db.perusahaan.findUnique({ where: { id: perusahaanId }, select: { nama: true, aktif: `

```text
perusahaan arsip ditolak seperti perusahaanDokumenBaru di buat (tinjauan P25 R5)
```

### ubahPenawaran > pelangganId

Pada `const pelangganId = rapikanTeks(dataFormulir.get("pelangganId")) ?? "";`

```text
urutan pemeriksaan sama dengan buatPenawaran: pelanggan, baris, hak nego, barang, proyek
```

### ubahPenawaran > barangLama

Pada `const barangLama = await db.barisPenawaranPenjualan.findMany({ where: { penawaranId: id }, select: { barangId:`

```text
baris lama boleh tetap memakai barang yang kini nonaktif atau titipan; barang baru tidak (tinjauan akhir no. 3)
```

### ubahPenawaran > berlakuSampai

Pada `let berlakuSampai = lama.berlakuSampai;`

```text
berlaku sampai yang tidak diubah boleh sudah lewat; tanggal baru tidak boleh sebelum hari ini (aturan buat)
```

### ubahPenawaran > leadId

Pada `const leadId = dataFormulir.has("leadId") ? rapikanTeks(dataFormulir.get("leadId")) : lama.leadId;`

```text
lead: kunci leadId yang ada di formulir mengganti tautan (kosong = lepas); lead baru diperiksa seperti saat buat
```

### ubahPenawaran > isianNomor

Pada `const isianNomor = rapikanTeks(dataFormulir.get("nomorCetak"));`

```text
nomor cetak: otomatis tetap; nomor manual baru boleh mengganti (unik per perusahaan, kecuali dokumen ini)
```

### ubahPenawaran > { count }

Pada `const { count } = await (nomorBaru ? simpanNomorCetak(nomorBaru, () => tulis()) : tulis());`

```text
bersyarat status DRAF: konversi yang berjalan bersamaan menang atau kalah utuh (klaimnya juga bersyarat)
```

### ubahStatusPenawaran

Pada `export async function ubahStatusPenawaran(id: string, dataFormulir: FormData) {`

```text
---------- Status komersial penawaran ----------
```

Pada `export async function ubahStatusPenawaran(id: string, dataFormulir: FormData) {`

```text
Status komersial penawaran (D2 §3.10). Penawaran yang sudah dikonversi terkunci di Diterima.
```

Pada `` await tx.$queryRaw`SELECT 1 FROM "PenawaranPenjualan" WHERE "id" = ${id} FOR UPDATE`; ``

```text
kunci baris penawaran supaya bergiliran dengan konversi dan ubah status lain
```

### Tx

Pada `type Tx = Parameters<Parameters<typeof db.$transaction>[0]>[0];`

```text
---------- Ubah tampilan ----------
```

### ubahTampilanDokumen

Pada `export async function ubahTampilanDokumen(jenis: JenisDokumenPenjualan, id: string, dataFormulir: FormData) {`

```text
Mengubah kolom tampilan dokumen (daftar putih KOLOM_TAMPILAN, D2 §3.11) dan teks baris. Kunci di luar daftar putih
diabaikan, jadi nilai uang tidak pernah tertulis. Nomor cetak manual unik per perusahaan; nomor cetak faktur yang
sudah disetujui hanya untuk pemegang faktur.setujui. Faktur dikunci seperti persetujuan supaya tidak berlomba
dengan posting nomor cetak.
```

### ubahTampilanDokumen > awal

Pada `` const awal = await pastikanTerakses(await bacaDokumenTampilan(db, jenis, id), `${LABEL_DOKUMEN_PENJUALAN[jenis ``

```text
dokumen perusahaan yang tidak boleh diakses pengguna tampil sama dengan yang tidak ada (temuan tinjau T1 no. 1)
```

### ubahTampilanDokumen

Pada `if (jenis === "pesanan" && barisIsian.length) await kunciBarisPesananPenjualan(tx, id, barisIsian.map((b) => b`

```text
baris pesanan dikunci urut id sebelum kepala dan barisnya ditulis, urutan yang sama dengan faktur dan surat jalan,
jadi urutan isian formulir (atau `urutan` yang ditukar) tidak bisa membuat deadlock (tinjauan perbaikan P27 R2)
```

Pada `if (jenis === "faktur" && data.jatuhTempo instanceof Date && "tanggal" in lama && lama.tanggal instanceof Date`

```text
aturan jatuh tempo sama dengan buat faktur (tinjauan P25 R4)
```

Pada `await periksaHakBarisBebas(tx, pengguna, barisNamaDiganti(barisIsian, milik));`

```text
mengganti nama baris memakai aturan nego yang sama dengan buat (tinjauan P25 S1): nama barang katalog yang
diganti dan baris bebas (JASA-LAIN) butuh harga.nego; nama yang tidak berubah tidak diperiksa
```

### ubahRencanaTermin

Pada `export async function ubahRencanaTermin(jenis: "penawaran" | "pesanan", id: string, dataFormulir: FormData) {`

```text
---------- Rencana termin ----------
```

Pada `export async function ubahRencanaTermin(jenis: "penawaran" | "pesanan", id: string, dataFormulir: FormData) {`

```text
Mengganti seluruh rencana termin (D2 §3.8): penawaran selama DRAF; pesanan selama tidak satu butir pun ditagih atau
dibayar. Basis = total dokumen. Butir pesanan dikunci FOR UPDATE lebih dulu, jadi pembayaran atau penerbitan tagihan
yang berjalan bersamaan menunggu lalu melihat rencana baru.
```

### terbitkanTagihanTermin

Pada `export async function terbitkanTagihanTermin(rencanaTerminId: string, dataFormulir: FormData) {`

```text
---------- Tagihan termin ----------
```

Pada `export async function terbitkanTagihanTermin(rencanaTerminId: string, dataFormulir: FormData) {`

```text
Menerbitkan tagihan termin satu butir pesanan (D2 §6.2): ditagihPada diisi bila kosong, nomor cetak diisi bila kosong
(manual atau otomatis "tagihan-termin", ditulis bersyarat nomorCetak null), jatuh tempo diperbarui bila diisi.
Terbit ulang tanpa perubahan tidak mengubah apa pun. Tidak ada jurnal.
```

Pada `if (!b.ditagihPada && b.pesanan) {`

```text
Butir yang sudah lunas (dibayar sebelum ditagih) tidak diberi tagihan bernomor cetak (tinjauan perbaikan P27 tahap
2 T4). Tombol terbit tanpa hak lihat bayar tetap tampil, jadi penolakan ini yang menjaga; pesannya sama untuk semua.
```

### batalkanTagihanTermin

Pada `export async function batalkanTagihanTermin(rencanaTerminId: string) {`

```text
Membatalkan tagihan termin (D2 §6.2): ditagihPada dan nomorCetak dikosongkan (lubang nomor diterima). Ditolak bila
butir sudah dibayar. Pemeriksaan dan penulisan di satu transaksi lewat pastikanBatalTagihanTermin (kunci butir).
```

### bacaPerusahaanIsian

Pada `async function bacaPerusahaanIsian(dataFormulir: FormData) {`

```text
---------- Pengaturan dokumen dan format nomor ----------
```

Pada `if (!p || !(await bolehAksesPerusahaan(p.id))) throw new Error("Perusahaan tidak ditemukan");`

```text
perusahaan yang tidak boleh diakses pengguna diperlakukan sama dengan yang tidak ada (temuan tinjau T1 no. 1)
```

### simpanPengaturanDokumenPenjualan

Pada `export async function simpanPengaturanDokumenPenjualan(dataFormulir: FormData) {`

```text
Pengaturan dokumen penjualan per perusahaan (D2 §6.2): syarat pembayaran, tampilan event, seksi, teks penawaran.
```

Pada `segarkan("/pengaturan", "/pengaturan/daftar-pilihan");`

```text
Daftar Pilihan menanam editor seksi baris, jadi ikut disegarkan
```

### bacaCentang

Pada `function bacaCentang(dataFormulir: FormData, kunci: string, bawaan: boolean): boolean {`

```text
Isian boolean formulir: nilai terakhir (kotak centang sesudah isian tersembunyi); tidak ada = bawaan.
```

### simpanFormatNomor

Pada `export async function simpanFormatNomor(dataFormulir: FormData) {`

```text
Format nomor cetak per perusahaan dan jenis (D2 §3.7). Jenis berkunci deret sama wajib memakai reset yang sama
(KONTRAK-TAMBAHAN P28). nomorTerakhir menyetel penghitung periode berjalan, tidak boleh mundur.
```

### simpanFormatNomor > f > reset

Pada `reset: dataFormulir.get("resetNomor") ?? dataFormulir.get("reset"),`

```text
"resetNomor" dipakai halaman pengaturan: isian bernama "reset" menimpa method form.reset() di peramban, sehingga
reset formulir React sesudah aksi gagal. Kunci lama "reset" tetap diterima.
```

### simpanFormatNomor

Pada `` await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('format-nomor'), hashtext(${p.id + "/" + f.kunciDer ``

```text
kunci penasihat per (perusahaan, kunci deret) supaya dua simpan format serentak berkunci deret sama tidak lolos
pemeriksaan reset deret bersama. Bukan FOR UPDATE pada Perusahaan, karena itu menahan setiap sisipan dokumen
perusahaan (FOR KEY SHARE) dan bisa deadlock dengan alokasi nomor cetak (tinjauan P25 R2).
```

### hapusFormatNomor

Pada `export async function hapusFormatNomor(id: string) {`

```text
Menghapus format nomor; penghitung dibiarkan supaya nomor tidak terulang bila format dipasang lagi.
```

### ubahPenawaranFormulir

Pada `export async function ubahPenawaranFormulir(id: string, _sebelumnya: StatusFormulir, dataFormulir: FormData) {`

```text
---------- Varian untuk <FormulirAksi> ----------
```

### batalkanTagihanTerminFormulir

Pada `export async function batalkanTagihanTerminFormulir(rencanaTerminId: string) {`

```text
Dipakai lewat .bind(null, id); argumen (prevState, dataFormulir) dari useActionState sengaja diabaikan
```

## src/lib/aksi/hapusDokumen.ts

### Tx

Pada `type Tx = Prisma.TransactionClient;`

```text
Menghapus dokumen transaksi = MEMBALIK seluruh efeknya dalam satu transaksi: stok fisik & harga pokok,
jurnal (dihapus), progres pesanan (terkirim/difaktur/diterima), dan status dokumen induk.
Dokumen yang sudah punya turunan (faktur yang sudah diterima bayarannya, pesanan yang sudah dikirim, …)
ditolak dengan pesan yang menyebut apa yang harus dihapus lebih dulu. Setiap penghapusan dicatat di LogAktivitas.
"Ubah" dokumen = hapus lalu buat ulang, supaya jejak stok/jurnal selalu konsisten.
```

### hapusJurnal > periksa

Pada `const periksa = jurnal ? await jagaTanpaProyek(tx, jurnal.perusahaanId, jurnal.tanggal, jurnal.baris, "hapus")`

```text
satu titik untuk semua jalur hapus (jurnal manual, dokumen kas, pembatalan dokumen lain): biaya yang sudah
dialokasikan ke proyek tidak boleh hilang dari sisi tanpa proyek (tinjauan akhir no. 2)
```

### JENIS_LOG_SDM_HAPUS

Pada `const JENIS_LOG_SDM_HAPUS: ReadonlySet<JenisDokumen> = new Set(["penggajian", "setoranPph21"]);`

```text
Dokumen SDM yang log hapusnya memuat nilai gaji; ditulis bermodul "sdm" supaya hanya terlihat pemegang sdm.lihat.
```

### HAK_HAPUS

Pada `const HAK_HAPUS: Record<Exclude<JenisDokumen, "jurnal" | "dokumenKas">, Hak> = {`

```text
Hak yang dibutuhkan untuk menghapus tiap jenis dokumen (jurnal diperiksa menurut sumbernya).
```

### HAPUS_BERPERSETUJUAN

Pada `const HAPUS_BERPERSETUJUAN: Record<Exclude<JenisPersetujuan, "pengajuanPerubahan">, JenisDokumen> = {`

```text
Jenis hapus untuk setiap jenis dokumen persetujuan (BERKAS). Record lengkap, jadi jenis persetujuan baru gagal tsc
sampai dipetakan di sini. Pengajuan ke Pemilik tidak bisa dihapus (jejak audit), jadi dikecualikan.
```

### BATAS_WAKTU_HAPUS

Pada `const BATAS_WAKTU_HAPUS = 15_000;`

```text
Batas waktu transaksi hapus, sama dengan persetujuan: hapus dokumen berpersetujuan bisa menunggu setujui yang sedang
berjalan (faktur berbaris banyak) di dalam transaksinya (tinjauan perbaikan P22, catatan batas waktu).
```

### kunciStokBaris

Pada `const kunciStokBaris = (tx: Tx, baris: { barangId: string }[], gudangId: string, buatKosong = false) => kunciS`

```text
Kunci stok untuk baris dokumen yang mutasinya akan dibalik (satu gudang).
```

### pemilikDokumen

Pada `async function pemilikDokumen(jenis: JenisDokumen, id: string): Promise<string[] | null> {`

```text
Perusahaan pemilik dokumen yang akan dihapus (temuan tinjau T1 no. 1). Transaksi antar perusahaan milik dua perusahaan,
jadi menghapusnya butuh akses ke keduanya. null = dokumen tidak ada.
```

### hapusDokumen > pengguna

Pada `const pengguna = jenis === "jurnal" || jenis === "dokumenKas" ? await wajibMasukAksi() : await wajibHakAksi(HA`

```text
Jurnal & dokumen kas haknya ditentukan setelah datanya dibaca (menurut sumber jurnal / jenis kas)
```

### hapusDokumen > pemilik

Pada `const pemilik = await pemilikDokumen(jenis, id);`

```text
dokumen perusahaan yang tidak boleh diakses ditolak dengan pesan yang sama dengan dokumen yang tidak ada
```

### hapusDokumen > jenisPersetujuan

Pada `const jenisPersetujuan = PERSETUJUAN_DARI_HAPUS.get(jenis);`

```text
Dokumen berpersetujuan dikunci lebih dulu, sebelum statusnya dibaca (perbaikan tinjauan P21). Hapus yang berjalan
bersamaan dengan persetujuan menunggu persetujuan selesai, lalu membaca status dan jurnalId terbaru, sehingga
jurnalnya ikut dihapus. Bila hapus lebih dulu, persetujuan mendapat "tidak ditemukan". Mode "hapus" (FOR UPDATE)
dipakai karena DELETE di bawah butuh kunci itu; sisipan baris anak ber-FK menunggu sejak awal tanpa memegang
apa pun, jadi tidak ada siklus dengan penerimaan, retur, pembayaran, atau pelepasan (tinjauan perbaikan P22).
```

### hapusDokumen

Pada `await tx.rencanaTermin.deleteMany({ where: { penawaranId: id } });`

```text
rencana termin ikut terhapus (kaskade juga ada, ditulis eksplisit seperti baris; D2 §4.6). Lampiran berkas
tidak dibuang (DESAIN G11)
```

Pada `await kunciBarisPesananPenjualan(tx, id);`

```text
Baris pesanan dikunci urut id lebih dulu, sama dengan faktur, surat jalan, dan hapus keduanya (tinjauan perbaikan
P27 tahap 2 T2). Surat jalan dan faktur dibaca sesudah kunci, jadi faktur yang selesai selagi hapus ini menunggu
ikut menahan hapus, bukan tertinggal tanpa pesanan (FK faktur ON DELETE SET NULL). buatUangMuka TIDAK mengunci
baris pesanan, jadi uang muka yang selesai sesudah bacaan di bawah tidak tertahan kunci ini; ia membuat DELETE
gagal oleh FK Restrict (P2003) dan seluruh hapus dibatalkan, yang diterjemahkan menjadi pesan di bawah
(tinjauan P31 R3, urutan kunci sengaja tidak diubah).
```

Pada `try {`

```text
penjaga uang muka di atas menjamin tidak ada UM yang menaut butir termin (FK Restrict); G11: lampiran tetap
```

Pada `await kunciBarisPesananPenjualan(tx, d.pesananId, d.baris.map((b) => b.barisPesananId));`

```text
baris pesanan dikunci sesudah stok, urut id seperti buatPengiriman dan faktur (tinjauan P27 R1). Faktur pesanan
dibaca ulang sesudah kunci: faktur yang selesai selagi hapus ini menunggu ikut diperiksa, jadi pesannya jelas,
bukan galat FK mentah dari KonsumsiSuratJalan (tinjauan perbaikan P27 R1).
```

### hapusDokumen > pemakai

Pada `const pemakai = await tx.fakturPenjualan.findMany({ where: { baris: { some: { konsumsiSj: { some: { barisPengi`

```text
pengaman FK Restrict KonsumsiSuratJalan: baris SJ yang masih tercatat dikonsumsi faktur tidak boleh hilang
```

### hapusDokumen

Pada `for (const b of urutBarang(d.baris)) {`

```text
urut barangId supaya kunci Barang (harga rata) berurutan sama dengan kunci stok (tinjauan P22b T4)
```

Pada `if (d.pesananId) await kunciBarisPesananPenjualan(tx, d.pesananId);`

```text
Kunci baris pesanan (urut id) lalu baris SJ (urut id), urutan yang sama dengan buatFaktur (tinjauan P27 R1, S1).
Faktur dan surat jalan pesanan dibaca SESUDAH kunci (tinjauan perbaikan P27 S2): buatFaktur, buatPengiriman, dan
hapus surat jalan memegang kunci baris pesanan sampai commit, jadi faktur atau surat jalan yang selesai selagi
hapus ini menunggu ikut diperiksa.
```

### hapusDokumen > sjDikonsumsi

Pada `const sjDikonsumsi = new Set(catatan.map((c) => c.barisPengiriman.pengirimanId));`

```text
SJ yang barisnya dikonsumsi faktur ini (tercatat) bukan SJ "sesudah" faktur ini walau tanggalnya lebih baru
(faktur menunggu kunci selagi SJ itu selesai); tanpa pengecualian ini faktur dan SJ saling menahan hapus
```

### hapusDokumen > pesanTidakCocok

Pada `` const pesanTidakCocok = `Progres faktur baris pesanan lebih kecil dari jumlah ${d.nomor}; data pesanan tidak c ``

```text
Baris faktur jalur id (barisPesananId terisi) membalik tepat baris pesanannya, sehingga barang yang muncul di
beberapa baris pesanan tidak menumpuk di baris pertama (D2 §4.6, bug B-10 / §10.5 no. 6). Pembalik bersyarat:
progres faktur baris pesanan tidak pernah turun di bawah nol (CHECK jumlahDifaktur 0..jumlah).
```

### hapusDokumen > kandidat

Pada `const kandidat = await tx.barisPesananPenjualan.findMany({`

```text
Tanpa barisPesananId (faktur lama atas barang ganda): kurangi baris pesanan berbarang sama urut terbalik
(urutan lalu id turun), masing-masing sampai jumlahDifaktur-nya, hingga jumlah baris faktur habis (tinjauan
perbaikan P27 tahap 2 T1). Migrasi 20261112100000 membagi ulang data lama B-10 urut naik, jadi faktur lama
tetap bisa dihapus apa pun baris yang dulu menampung progresnya. Ditolak hanya bila totalnya kurang.
```

### hapusDokumen

Pada `await kunciBarisSuratJalan(tx, catatan.map((c) => c.barisPengirimanId));`

```text
Konsumsi SJ dibalik persis menurut catatan KonsumsiSuratJalan (tinjauan P27 T1, S2): hanya baris SJ yang
benar-benar dipakai faktur ini, sebanyak yang dipakainya, termasuk SJ yatim baris pesanan lain. Catatannya
ikut terhapus (kaskade) bersama baris faktur. Pembaliknya bersyarat (tinjauan perbaikan P27 S2): baris SJ yang
jumlahDifaktur-nya lebih kecil dari catatan berarti data rusak, jadi hapus ditolak, tidak diturunkan sampai negatif.
```

Pada `await kunciBarisSuratJalanPesanan(tx, d.pesananId);`

```text
Faktur lama tanpa catatan konsumsi: perilaku kode lama 46729a2, kembalikan konsumsi transit ke baris SJ
terbaru lebih dulu (kebalikan urutan konsumsi), dibatasi jumlah baris faktur. Baris dengan barisPesananId
(hasil isi ulang migrasi lebur, barangnya tunggal di pesanan) memakai baris SJ baris pesanan itu, yang sama
dengan per barang. Dua batas tambahan (tinjauan perbaikan P27 S2 dan S3):
- per baris SJ hanya porsi yang tidak tercatat milik faktur lain (jumlahDifaktur dikurangi catatan konsumsi);
- bila pesanan masih punya faktur lain, pembalikan berhenti begitu nilainya mencapai nilaiTransit baris faktur
  (nilai yang dulu benar-benar dikonsumsinya), jadi baris bertransit 0 tidak mengembalikan SJ milik faktur lain.
  Tanpa faktur lain, semua konsumsi SJ pesanan milik faktur ini, jadi aturan lama berlaku utuh.
Batas yang tersisa: SJ berharga pokok 0 tidak terlihat oleh batas nilai (dampak nilainya juga 0). Pada data lama
B-10 atau ber-SJ yatim, baris SJ terbaru bisa milik faktur lain dengan harga pokok berbeda, sehingga pecahan
unit dibalik di baris SJ yang bukan miliknya; nilai transitnya tetap dalam batas (tinjauan perbaikan P27 tahap 2 T5).
```

Pada `if (adaFakturLain && hargaPokok.gt(0)) bisa = terkecil(bisa, batasNilai.minus(nilai).div(hargaPokok).toDecimal`

```text
dibulatkan ke bawah supaya nilai yang dibalik tidak melewati nilaiTransit (tinjauan perbaikan P27 tahap 2 T5)
```

### hapusDokumen > pemakaian

Pada `const pemakaian = await tx.pemakaianUangMuka.findMany({ where: { fakturId: id } });`

```text
kembalikan uang muka yang dipakai faktur ini ke DP asalnya
```

### hapusDokumen > d

Pada `const d = await tx.transaksiAntarPerusahaan.findUniqueOrThrow({ where: { id } });`

```text
D1 §4.5: kedua jurnal (pemberi dan penerima) dibalik bersama dokumennya
```

### hapusDokumen

Pada `await catatAktivitas(tx, pengguna, {`

```text
modul sama dengan log CATAT supaya visibilitas dan saringan modulnya konsisten (tinjauan P24 T5)
```

### hapusDokumen > d

Pada `const d = await tx.talanganMitra.findUniqueOrThrow({ where: { id }, include: { mitra: { select: { nama: true }`

```text
D5 §4.6: baris dokumen sudah dikunci mode hapus di atas; talangan yang sudah dikembalikan sebagai modal ditolak
```

Pada `const d = await tx.setoranPph21.findUniqueOrThrow({ where: { id }, include: { jurnal: { include: { baris: true`

```text
Draf, menunggu, atau ditolak: dihapus. Disetujui: dokumen tetap sebagai jejak, jurnalnya dibalik bertanggal sama
(keputusan user sesudah tahap 2 no. 4), supaya masa itu kembali tercatat belum disetor.
```

### hapusDokumen > pembalik

Pada `` d.jurnal.baris.map((b) => ({ akunId: b.akunId, debit: D(b.kredit), kredit: D(b.debit), keterangan: `Pembalik:  ``

```text
pembalik menyalin proyek setiap baris (dimensi proyek per baris, tahap 3)
```

### hapusDokumen > d

Pada `const d = await tx.alokasiBiayaProyek.findUniqueOrThrow({ where: { id }, include: { jurnal: { include: { baris`

```text
draf dihapus fisik; yang sudah disetujui dibatalkan lewat jurnal pembalik bertanggal sama (proyek per baris
ikut disalin), dokumen tetap ada sebagai jejak
```

### hapusDokumen

Pada `if (d.sumber !== "MANUAL") {`

```text
Jurnal KM/KK hasil persetujuan milik DokumenKas yang disetujui. Tombol hapus di halaman Kas dan Jurnal mengirim
jenis "jurnal", jadi dokumen kasnya ikut dihapus bersama jurnalnya (tinjauan P22b T1), tidak hanya jurnalnya
(dokumen Disetujui tanpa jurnal). Jurnal KM/KK mode langsung tidak punya dokumen kas.
```

Pada `if (d.statusPersetujuan !== "DISETUJUI") {`

```text
Penyesuaian yang belum disetujui belum memindahkan stok maupun membuat jurnal: tidak ada yang perlu dibalik
```

Pada `await kunciStokUrut(tx, d.baris.filter((b) => !D(b.jumlahSesudah).equals(D(b.jumlahSebelum))).map((b) => ({ ba`

```text
baris yang stoknya ditambah kembali (penyesuaian turun) dibuat nol bila belum ada (tinjauan P22b T3)
```

Pada `` await kurangiStok(tx, b.barangId, d.gudangTujuanId, D(b.jumlah), `${label.get(b.barangId) ?? b.barangId} (guda ``

```text
stok harus masih ada di gudang tujuan; bila sudah terpakai, kurangiStok menolak dengan pesan jelas
```

### hapusDokumen > d

Pada `const d = await tx.peminjamanBarang.findUniqueOrThrow({ where: { id }, include: { baris: { include: { barang: `

```text
Tidak menjurnal dan tidak menyentuh StokBarang (KEBIJAKAN-AKUNTANSI 8c): menghapus dokumen membuat barang
yang masih tercatat di luar kembali dihitung tersedia di gudang.
```

Pada `const d = await tx.laporanKerusakanBarang.findUniqueOrThrow({ where: { id }, include: { baris: { include: { ba`

```text
Tidak menjurnal, tapi SUDAH menyentuh stok sejak disetujui (lihat src/lib/persetujuan.ts,
berkas "kerusakan"): tidak ada alur "kembali", jadi seluruh jumlah tiap baris dikembalikan.
```

### hapusDokumen > dipakai

Pada `const dipakai = await tx.barisPenggajian.findFirst({ where: { penggajianId: id, lunasLewatGaji: { dibatalkanPa`

```text
honor karyawan inhouse yang sudah masuk gaji bulanan harus dilepas dulu lewat pembatalan gaji itu
```

### hapusDokumen

Pada `` if (d.jurnalPelunasanId) throw new Error(`${d.nomor} sudah dilunasi lewat ${d.jurnalPelunasan?.nomor ?? "jurna ``

```text
temuan tinjau T2 no. 3: uang honor sudah keluar ke crew. Membalik pelunasan akan menghidupkan lagi hutang dan
kas yang sebenarnya sudah terpakai, jadi pembatalan ditolak; koreksi lewat dokumen kas tersendiri.
```

### hapusDokumen > sekarang

Pada `const sekarang = new Date();`

```text
Gaji yang sudah masuk buku besar tidak dihapus fisik: jurnal asal tetap, lalu dibalik oleh jurnal GJB
bertanggal SAMA dengan jurnal asal (debit dan kredit ditukar), supaya beban bulan asal tidak dobel saat
bulan itu diproses ulang. catatJurnal menolak bila tahun asal sudah ditutup. Dokumen tetap ada sebagai
jejak, bertanda dibatalkan, dan kuncinya dilepas supaya bulan (atau rekap absen proyek) bisa diproses ulang.
```

### hapusDokumen

Pada `if (D(d.totalPph21).gt(0)) {`

```text
keputusan user sesudah tahap 2 no. 4: acuannya dokumen Setoran PPh 21 masa itu, bukan tebakan debit 2-1310
```

### hapusDokumen > balik

Pada `const balik = async (j: NonNullable<typeof d.jurnal>, judul: string) => {`

```text
pembalik gaji menurunkan beban tanpa proyek seperti hapus jurnal; dijaga sama (tinjauan akhir no. 2)
```

### hapusDokumen > balik > hasil

Pada `` j.baris.map((b) => ({ akunId: b.akunId, debit: D(b.kredit), kredit: D(b.debit), keterangan: `Pembalik: ${b.ket ``

```text
pembalik menyalin proyek setiap baris (dimensi proyek per baris, tahap 3)
```

### hapusDokumen

Pada `await tx.barisPenggajian.updateMany({ where: { lunasLewatGajiId: id }, data: { lunasLewatGajiId: null } });`

```text
lepas honor inhouse yang dilunasi gaji ini dan rekap absen yang dipakai honor ini
```

Pada `await tx.barisPenggajian.deleteMany({ where: { penggajianId: id } });`

```text
draf atau ditolak: baris honor inhouse dan rekap absen terlepas lewat onDelete SetNull
```

Pada `` await catatLog(tx, pengguna, jenis, d.nomor, `${label} dibatalkan (${d.totalDibayar} dibayar); beban dan kas d ``

```text
bulan, bukan periode: periode perusahaan selain utama berisi kunci internal YYYY-MM@id (utama identik)
```

### hapusDokumen > jurnal

Pada `const jurnal = await tx.jurnal.findUniqueOrThrow({ where: { id }, include: { penyusutanAset: { include: { aset`

```text
id = jurnalId satu periode penyusutan (bisa memuat beberapa aset)
```

### hapusDokumenFormulir

Pada `export async function hapusDokumenFormulir(jenis: JenisDokumen, id: string): Promise<StatusFormulir> {`

```text
Dipakai lewat .bind(null, jenis, id); argumen (prevState, dataFormulir) dari useActionState sengaja diabaikan
```

### DAFTAR_SESUDAH_HAPUS

Pada `const DAFTAR_SESUDAH_HAPUS: Partial<Record<JenisDokumen, string>> = {`

```text
Daftar tujuan sesudah hapus dari halaman detail; tetap di kode supaya tujuan pengalihan tidak bisa diatur klien.
```

### hapusDokumenLaluKembaliFormulir

Pada `export async function hapusDokumenLaluKembaliFormulir(jenis: JenisDokumen, id: string): Promise<StatusFormulir`

```text
Tombol Hapus di halaman detail: sama dengan hapusDokumenFormulir, lalu mengalihkan ke daftar jenisnya bila berhasil,
karena halaman detail dokumen yang sudah terhapus menjadi 404. Galat tetap dikembalikan ke formulir.
```

## src/lib/aksi/kopSurat.ts

### Tx

Pada `type Tx = Prisma.TransactionClient;`

```text
Aksi kop surat dan template cetak (D3 §6.1). Semua aksi memegang pengaturan.tulis. Isian dibaca dan divalidasi di luar
transaksi, lalu satu transaksi untuk perubahan dan log (modul pengaturan, jenis "Kop Surat" atau "Template Cetak").
Baris Perusahaan pemilik kop dikunci FOR NO KEY UPDATE di awal transaksi, jadi buat, jadikan bawaan, dan hapus kop di
satu perusahaan berjalan bergiliran: nama unik dan satu kop bawaan per perusahaan tetap terjaga, dan sisipan dokumen
yang merujuk perusahaan itu (KEY SHARE) tidak tertahan. Unggah gambar kop lewat POST /api/cetak/kop/[kopId]/aset.
```

### KOLOM_TEKS

Pada `const KOLOM_TEKS = {`

```text
Kolom teks kop (D3 §3.5): batas khusus kop dari catatan skema di docs/kode/basis-data.md, penimpa identitas dari batas Perusahaan (D1 §3.7).
```

### KOLOM_TANPA_NILAI_LOG

Pada `const KOLOM_TANPA_NILAI_LOG = new Set(["namaBank", "cabangBank", "nomorRekening", "atasNamaRekening", "npwp"])`

```text
Kolom rekening yang nilainya tidak ditulis ke log (hanya nama kolomnya).
```

### kunciPerusahaanKop

Pada `async function kunciPerusahaanKop(tx: Tx, perusahaanId: string) {`

```text
Kunci baris Perusahaan pemilik kop (FOR NO KEY UPDATE) supaya aksi kop satu perusahaan berjalan bergiliran.
```

### pastikanNamaUnik

Pada `async function pastikanNamaUnik(tx: Tx, perusahaanId: string, nama: string, kecualiId: string | null) {`

```text
Nama kop unik tanpa beda huruf besar di antara kop belum terhapus perusahaan itu (dibaca sesudah kunci).
```

### kopAktif

Pada `async function kopAktif(tx: Tx, id: string) {`

```text
Kop aktif (belum dihapus) sesudah perusahaannya dikunci; argumen hasil .bind diperiksa ulang di sini.
```

### kopAktif > awal

Pada `const awal = await pastikanTerakses(await tx.kopSurat.findUnique({ where: { id }, select: { perusahaanId: true`

```text
kop perusahaan yang tidak boleh diakses pengguna tampil sama dengan yang tidak ada (temuan tinjau T1 no. 1)
```

### buatKopSurat

Pada `export async function buatKopSurat(dataFormulir: FormData) {`

```text
---------- Buat kop ----------
```

### ubahKopSurat

Pada `export async function ubahKopSurat(id: string, dataFormulir: FormData) {`

```text
---------- Ubah kop ----------
```

Pada `export async function ubahKopSurat(id: string, dataFormulir: FormData) {`

```text
Ubah kop (D3 §6.1): daftar putih kolom gaya, kepala dan kaki, kontak, penimpa identitas, warna, dan tampilan.
perusahaanId tidak bisa diubah. Kolom teks yang tidak dikirim tetap; yang dikirim kosong menjadi null (teksSalam
kembali ke "Hormat kami,"). Kotak tampilLogo dan tampilWatermark dibaca bila formulir mengirim penanda kotakTampil.
```

### jadikanKopBawaan

Pada `export async function jadikanKopBawaan(id: string) {`

```text
---------- Kop bawaan dan hapus ----------
```

### jadikanKopBawaanFormulir

Pada `export async function jadikanKopBawaanFormulir(id: string) {`

```text
Dipakai lewat .bind(null, id); argumen (prevState, dataFormulir) dari useActionState sengaja diabaikan
```

### hapusKopSurat

Pada `export async function hapusKopSurat(id: string) {`

```text
Hapus lunak (D3 §3.5): dihapusPada diisi dan bawaan dilepas. Bila kop bawaan yang dihapus dan perusahaan masih punya
kop lain, kop dengan diubahPada terbaru dijadikan bawaan di transaksi yang sama. Gambar dan berkasnya dibiarkan.
Dokumen yang merujuk kop ini dicetak dengan kop bawaan perusahaan (pilihKop melewati kop terhapus).
```

### hapusKopSuratFormulir

Pada `export async function hapusKopSuratFormulir(id: string) {`

```text
Dipakai lewat .bind(null, id); argumen (prevState, dataFormulir) dari useActionState sengaja diabaikan
```

### IsianTemplateBaris

Pada `type IsianTemplateBaris = { tataLetak: TataLetakCetak; ukuran: UkuranKertas; gayaAngka: GayaAngka | null; judu`

```text
---------- Template per jenis dokumen ----------
```

### terakhir

Pada `function terakhir(fd: FormData, k: string): string {`

```text
Nilai terakhir sebuah kunci (pola isian tersembunyi "0" lalu kotak centang "1").
```

### simpanTemplateCetak

Pada `export async function simpanTemplateCetak(kopId: string, dataFormulir: FormData) {`

```text
Simpan template per jenis dokumen (D3 §6.1): `tataLetak_J` kosong menghapus baris (ikut tata letak umum), selain itu
baris di-upsert. Semua baris divalidasi dulu (galatTemplate, judul paling panjang 60), baru ditulis dalam satu
transaksi. Jenis yang kuncinya tidak dikirim tidak disentuh.
```

### hapusAsetKop

Pada `export async function hapusAsetKop(kopId: string, jenis: string) {`

```text
---------- Hapus gambar kop ----------
```

Pada `export async function hapusAsetKop(kopId: string, jenis: string) {`

```text
Hapus gambar satu slot: baris AsetKopSurat dihapus dan berkasnya dibuang ke Sampah (buangSatuBerkas D7). Slot
tanda tangan dan stempel juga butuh tanda-tangan-cetak.buat (tinjauan P31 R4). Baris kop dikunci FOR NO KEY UPDATE
sebelum aset dibaca, sama dengan rute unggah, lalu aset dihapus bersyarat id yang dibaca (tinjauan P31 R5), jadi
hapus yang berpapasan dengan unggah slot yang sama mendapat pesan jelas, bukan galat P2025.
```

### hapusAsetKopFormulir

Pada `export async function hapusAsetKopFormulir(kopId: string, jenis: string) {`

```text
Dipakai lewat .bind(null, kopId, jenis); argumen (prevState, dataFormulir) dari useActionState sengaja diabaikan
```

## src/lib/aksi/pdfPenjualan.ts

### HALAMAN

Pada `const HALAMAN: Record<JenisCetakPenjualan, string> = {`

```text
Aksi "Simpan PDF ke Lampiran" dokumen penjualan (D2 §6.2, DESAIN F4). Isian formulir sama dengan rute cetak GET:
`kop`, `ukuran`, `ttd`, `tampilan`. Tanpa redirect: FormulirCetak menampilkan pesanSukses dan LampiranBerkas di
halaman detail memuat PDF baru sesudah revalidasi.
```

### simpanPdfDokumen

Pada `await pastikanTerakses(await infoPanelCetak(jenis, String(id ?? "")), "Dokumen tidak ditemukan", pengguna);`

```text
dokumen perusahaan yang tidak boleh diakses pengguna tampil sama dengan yang tidak ada (temuan tinjau T1 no. 1)
```

## src/lib/berkas.ts

### Tingkat berkas

Pada `export { bersihkanNamaBerkas, deteksiTipe, kepalaDisposisi, ekstensiNama, keluargaDariMime, disajikanInline, t`

```text
Pustaka berkas (D7 §3.3, §6.1). Isi berkas disimpan di PostgreSQL (IsiBerkas), metadatanya di Berkas.
Bukan "use server": dipakai route handler, aksi server, halaman, domain lain, dan skrip uji. Semua fungsi
menerima klien (db atau tx) dari pemanggil; tidak ada yang mengimpor db langsung.
```

### BATAS_UKURAN_BERKAS

Pada `export const BATAS_UKURAN_BERKAS = 26_214_400;`

```text
---------- Konstanta (D7 §3.3.1) ----------
```

Pada `export const BATAS_UKURAN_BERKAS = 26_214_400;`

```text
25 MB, sama dengan batas unggah HKA.
```

### BATAS_PERMINTAAN_UNGGAH

Pada `export const BATAS_PERMINTAAN_UNGGAH = 27_262_976;`

```text
Batas badan permintaan unggah: berkas + 1 MiB kepala multipart.
```

### idTersimpan

Pada `const idTersimpan = (pengguna: { id: string }) => (pengguna.id === "skrip-uji" ? null : pengguna.id);`

```text
Pengguna semu skrip uji tidak ada di tabel Pengguna, jadi tidak boleh ditulis sebagai kunci asing.
```

### dalamTransaksi

Pada `async function dalamTransaksi<T>(klien: KlienDb, fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T>`

```text
Jalankan fn dalam transaksi bila klien masih db; bila klien sudah tx, langsung di tx itu.
```

Pada `if ("$transaction" in klien) return klien.$transaction((tx) => fn(tx), { timeout: 60_000 });`

```text
unggahan 25 MB bisa lebih lama dari batas bawaan transaksi interaktif (5 detik)
```

### InfoEntitas

Pada `export type InfoEntitas = { perusahaanId: string; proyekId: string | null; label: string };`

```text
---------- Registri jenis lampiran (D7 §3.3.4, DESAIN §3.3) ----------
```

### JenisLampiran > hakLihat

Pada `hakLihat: Hak;`

```text
syarat mutlak melihat berkas jenis ini
```

### JenisLampiran > hakUnggah

Pada `hakUnggah: readonly Hak[];`

```text
salah satu cukup, untuk unggah tanpa berkas.buat
```

### JenisLampiran > hakUbah

Pada `hakUbah: readonly Hak[];`

```text
ganti nama/pindah folder tanpa berkas.ubah
```

### JenisLampiran > hakHapus

Pada `hakHapus: readonly Hak[];`

```text
buang/pulihkan tanpa berkas.hapus
```

### JenisLampiran > folderKunci

Pada `folderKunci?: string;`

```text
berkas tetap tersembunyi bila folder ini tersembunyi, walau dipindah ke folder lain
```

### JenisLampiran > baca

Pada `baca: (klien: KlienDb, id: string) => Promise<InfoEntitas | null>;`

```text
pembaca entitas; null bila tidak ada, terarsip, atau terhapus
```

### JenisLampiran > tautan

Pada `tautan: (id: string, info?: InfoEntitas | null) => string;`

```text
halaman entitas; info dipakai jenis yang tautannya butuh proyek
```

### jurnal > baca > d

Pada `const d = await klien.jurnal.findUnique({ where: { id }, select: { perusahaanId: true, proyekId: true, nomor: `

```text
proyek lampiran = proyek kepala jurnal (tahap 3: terisi hanya bila semua baris berproyek sama); jurnal yang
dibagi ke beberapa proyek tidak membatasi lampirannya ke satu proyek
```

### JENIS_LAMPIRAN > proyek > label

Pada `label: "Proyek/Event",`

```text
HAK.md §7 no. 13: lihat lewat proyek.lihat (peran pemasaran ikut), ubah tetap data-induk.tulis
```

### JENIS_LAMPIRAN > proyek > tautan

Pada `` tautan: (id) => `/proyek/${id}`, ``

```text
halaman detail proyek memakai hak yang sama dengan hakLihat jenis ini (P46)
```

### JENIS_LAMPIRAN > "rencana-termin" > label

Pada `label: "Tagihan Termin",`

```text
PDF tagihan termin (D2); pesanan.ubah ikut karena tagihan termin diterbitkan lewat hak itu
```

### JENIS_LAMPIRAN > "laporan-keuangan-proyek" > label

Pada `label: "Laporan Keuangan Proyek",`

```text
terpisah dari jenis proyek supaya PDF berisi margin dan bagi hasil tidak terbuka bagi pemegang proyek.lihat saja (D5 §5.3)
```

### jenisLampiran

Pada `export function jenisLampiran(nilai: string | null | undefined): JenisLampiran | undefined {`

```text
Entri registri untuk jenis tersimpan; undefined untuk null atau jenis tak dikenal.
```

### JENIS_CETAK_KE_LAMPIRAN

Pada `export const JENIS_CETAK_KE_LAMPIRAN = {`

```text
Pemetaan jenis cetak penjualan ke jenis lampiran (DESAIN §3.3).
```

### AksiBerkas

Pada `export type AksiBerkas = "lihat" | "unduh" | "unggah" | "ubah" | "hapus" | "bagikan";`

```text
---------- Hak per berkas (D7 §3.3.5) ----------
```

### bolehAksesBerkas

Pada `export function bolehAksesBerkas(pengguna: PenggunaSesi, berkas: { jenisEntitas: string | null }, aksi: AksiBe`

```text
Hak aksi atas berkas menurut jenis lampirannya. Pembatasan folder/proyek dinilai terpisah (berkasTersembunyi).
```

Pada `if (berkas.jenisEntitas && !j) return punyaHak(pengguna, "berkas.akses-penuh");`

```text
jenis tak dikenal
```

Pada `if (j && !punyaHak(pengguna, j.hakLihat)) return false;`

```text
1. modul tidak boleh dilihat
```

Pada `if (punyaHak(pengguna, HAK_BERKAS[aksi])) return true;`

```text
2. hak berkas umum
```

Pada `if (aksi === "bagikan" || !j) return false;`

```text
3. bagikan selalu butuh berkas.bagikan
```

Pada `if (aksi === "lihat" || aksi === "unduh") return true;`

```text
4. lewat hak lihat modul
```

### jenisLampiranTanpaHakLihat

Pada `export function jenisLampiranTanpaHakLihat(pengguna: PenggunaSesi): JenisEntitas[] {`

```text
---------- Ruang tersembunyi dan syarat kueri (D7 §3.3.8) ----------
```

Pada `export function jenisLampiranTanpaHakLihat(pengguna: PenggunaSesi): JenisEntitas[] {`

```text
Jenis lampiran yang hak lihatnya tidak dimiliki pengguna: berkasnya dan catatan log-nya tersembunyi.
```

### ruangTersembunyi

Pada `export async function ruangTersembunyi(klien: KlienDb, pengguna: PenggunaSesi): Promise<RuangTersembunyi> {`

```text
Folder terbatas dan proyek terbatas yang tidak boleh dibuka pengguna, ditambah perusahaan yang boleh diakses
(AksesPerusahaan, temuan tinjau T1 no. 1). null = akses penuh: berkas.akses-penuh DAN boleh semua perusahaan.
```

### SLOT_KOP_TANDA_TANGAN

Pada `export const SLOT_KOP_TANDA_TANGAN = ["TANDA_TANGAN", "STEMPEL"] as const;`

```text
Slot kop bernilai hukum (D3): gambarnya butuh pengaturan.tulis DAN tanda-tangan-cetak.buat (tinjauan P31 R4).
```

### syaratBerkasTerlihat

Pada `export function syaratBerkasTerlihat(pengguna: PenggunaSesi, ruang: RuangTersembunyi, opsi: { sampah?: boolean`

```text
Syarat Prisma berkas terlihat (daftar, pencarian, lampiran, hitungan). Cabang null ditulis eksplisit karena di SQL
NOT IN bernilai NULL untuk kolom NULL, sehingga berkas umum dan berkas tanpa proyek ikut hilang tanpa cabang itu.
Berkas kop surat mengikuti ambilBerkasTerlihat: tanpa tanda-tangan-cetak.buat hanya gambar yang terpasang di slot
selain tanda tangan dan stempel yang terlihat (tinjauan P33 R4).
```

### syaratBerkasTerlihat > AND

Pada `...(ruang.perusahaan ? [{ perusahaanId: { in: ruang.perusahaan } }] : []),`

```text
berkas perusahaan yang tidak boleh diakses pengguna tidak pernah terlihat (temuan tinjau T1 no. 1)
```

### syaratBerkasTerlihat > AND > OR

Pada `{ slotKop: { notIn: [...SLOT_KOP_TANDA_TANGAN] } },`

```text
sudah dilepas ke Sampah: slot yang tercatat di berkas; null (tidak diketahui) tetap tertutup karena NOT IN null
```

### PILIH_META

Pada `const PILIH_META = {`

```text
---------- Metadata ----------
```

### MetaBerkas

Pada `export type MetaBerkas = Prisma.BerkasGetPayload<{ select: typeof PILIH_META }>;`

```text
Metadata berkas tanpa isi biner.
```

### ambilBerkasTerlihat

Pada `export async function ambilBerkasTerlihat(klien: KlienDb, pengguna: PenggunaSesi, id: string, opsi: { sampah?:`

```text
Metadata berkas yang boleh dilihat pengguna, atau null bila tidak ada, sudah dibuang (kecuali opsi.sampah), isinya
sudah dihapus permanen, tersembunyi oleh ruang, atau tidak lolos hak lihat. Tidak pernah membaca isi.
```

Pada `if (b.jenisEntitas === "kop-surat" && !punyaHak(pengguna, "tanda-tangan-cetak.buat")) {`

```text
Gambar kop tanpa tanda-tangan-cetak.buat: hanya yang berslot selain tanda tangan dan stempel. Slot dibaca dari
pemasangan saat ini, lalu dari slotKop di berkasnya (berkas yang sudah dilepas ke Sampah). Slot yang tidak
diketahui (berkas kop yang bukan dari rute aset kop, atau log lama tidak memulihkannya) tetap tertutup.
```

### catatLogBerkas

Pada `export async function catatLogBerkas(`

```text
---------- Log berkas (D7 §3.3.16) ----------
```

Pada `export async function catatLogBerkas(`

```text
Catatan log modul berkas. meta selalu memuat folder, folderKunci, jenisEntitas, dan proyekId (null ditulis sebagai
JSON null, bukan dihilangkan) karena syaratLogTerlihat membandingkan keempat path itu.
```

### metaRuangLog

Pada `export function metaRuangLog(folder: string | null, jenisEntitas: string | null, proyekId: string | null): { f`

```text
Empat kunci meta yang disaring syaratLogTerlihat. Dipakai juga pencatat log berkas di luar catatLogBerkas.
```

### HasilBerkas

Pada `export type HasilBerkas<T> = { ok: true; nilai: T } | { ok: false; status: 400 | 401 | 403 | 404 | 411 | 413 |`

```text
---------- Unggah (D7 §3.3.9) ----------
```

### MasukanBerkas > perusahaanId

Pada `perusahaanId?: string | null;`

```text
perusahaan unggahan umum; kosong = isian perusahaanId di dataFormulir, lalu lingkup aktif
```

### bolehUnggahSesuatu

Pada `export function bolehUnggahSesuatu(pengguna: PenggunaSesi): boolean {`

```text
Benar bila pengguna boleh mengunggah ke setidaknya satu tujuan (berkas umum atau salah satu jenis lampiran).
Dipakai POST /api/berkas untuk menolak 403 sebelum badan permintaan dibaca.
```

### bacaFormulirTerbatas

Pada `export async function bacaFormulirTerbatas(request: Request, batas: number): Promise<FormData | 400 | 413> {`

```text
Membaca badan multipart paling banyak `batas` byte. Pengurai formulir berhenti begitu jumlah byte melewati batas,
jadi formulir dari badan yang lebih besar dari batas tidak pernah dirakit. 413 bila melewati batas, 400 bila
formulirnya tidak valid. Cabang "melewati batas" hanya lapis kedua: rute sudah memeriksa Content-Length dan parser
HTTP Node berhenti di Content-Length. Aliran sumber sengaja tidak dibatalkan (cancel): di route handler cancel
menghancurkan IncomingMessage beserta soketnya, sehingga jawaban 413 bisa tidak sampai ke klien.
```

### bacaFormulirTerbatas > terbatas

Pada `const terbatas = new ReadableStream<Uint8Array>({`

```text
aliran tarik: potongan berikutnya baru dibaca saat pengurai formulir memintanya, jadi tidak ada yang disangga di depan
```

### MB

Pada `const MB = (byte: number) => (Math.ceil((byte / 1024 / 1024) * 10) / 10).toLocaleString("id-ID", { maximumFrac`

```text
dibulatkan ke atas supaya berkas yang sedikit di atas batas tidak tertulis "25 MB"
```

### simpanBerkas

Pada `export async function simpanBerkas(klien: KlienDb, pengguna: PenggunaSesi, masukan: MasukanBerkas): Promise<Ha`

```text
Menyimpan satu berkas (metadata, isi, dan log UNGGAH dalam satu transaksi). Galat validasi dikembalikan sebagai
{ ok: false, status, galat }, tidak dilempar; galat tak terduga dilempar.
```

### simpanBerkas > berkas

Pada `const berkas = masukan.berkas;`

```text
1. berkas sungguhan (peramban mengirim File kosong tanpa nama bila tidak ada yang dipilih)
```

### simpanBerkas

Pada `` if (berkas.size <= 0) return gagal(400, `Berkas ${berkas.name} kosong`); ``

```text
2. ukuran dari kepala File
```

### simpanBerkas > jenisMasukan

Pada `const jenisMasukan = teks(masukan.jenisEntitas);`

```text
3. tujuan lampiran
```

### simpanBerkas

Pada `if (!info || !(await bolehAksesPerusahaan(info.perusahaanId, pengguna))) return gagal(404, "Data tujuan lampir`

```text
entitas perusahaan yang tidak boleh diakses pengguna dijawab sama dengan yang tidak ada (temuan tinjau T1 no. 1)
```

### simpanBerkas > perusahaanId

Pada `let perusahaanId: string;`

```text
4. perusahaan dan proyek: lampiran mewarisi entitas, unggahan umum memilih sendiri
```

### simpanBerkas

Pada `if (galat instanceof Error && Object.getPrototypeOf(galat) === Error.prototype) return gagal(400, galat.messag`

```text
hanya galat validasi (Error biasa dari perusahaanDokumenBaru) yang diteruskan ke klien; galat Prisma, koneksi,
dan galat tak terduga lain dilempar supaya dijawab 500 tanpa rincian
```

### simpanBerkas > folderKode

Pada `const folderKode = teks(masukan.folderKode) || j?.folderBawaan || FOLDER_BAWAAN;`

```text
5. folder
```

### simpanBerkas > tagMasukan

Pada `const tagMasukan = teks(masukan.tag);`

```text
6. tag
```

### simpanBerkas > jenisEntitas

Pada `const jenisEntitas = j ? jenisMasukan : null;`

```text
7, 8. hak dan pembatasan
```

### simpanBerkas > isi

Pada `const isi = new Uint8Array(await berkas.arrayBuffer());`

```text
9, 10, 11. isi, tipe dari magic bytes, nama, sidik
```

### simpanBerkas > nilai

Pada `const nilai = await dalamTransaksi(klien, async (tx) => {`

```text
12. satu transaksi: metadata, isi, log
```

### HasilKirim

Pada `export type HasilKirim = { status: 200 | 304 | 401 | 404; kepala: Record<string, string>; isi?: Uint8Array<Arr`

```text
---------- Pratinjau, unduh, dan tautan publik (D7 §3.3.10, §3.3.13) ----------
```

### bacaUntukDikirim

Pada `export async function bacaUntukDikirim(klien: KlienDb, pengguna: PenggunaSesi | null, id: string, opsi: { undu`

```text
Isi berkas untuk GET /api/berkas/[id]. Tidak berhak dijawab 404 (bukan 403) supaya keberadaan berkas tidak bocor.
Pratinjau: If-None-Match yang cocok dijawab 304 tanpa membaca isi (private, no-cache + ETag). Unduhan (?unduh=1)
tidak pernah 304 dan tidak boleh disimpan cache peramban (private, no-store), jadi setiap unduhan dicatat UNDUH.
```

### hashTokenBagi

Pada `export function hashTokenBagi(token: string): string {`

```text
SHA-256 heksadesimal token tautan bagi (yang tersimpan hanya hash-nya).
```

### tautanPublikBerlaku

Pada `async function tautanPublikBerlaku(klien: KlienDb, token: string, sekarang: Date) {`

```text
Baris tautan yang masih berlaku (belum dicabut, belum kedaluwarsa, berkasnya aktif dan isinya ada), atau null.
```

### bacaTautanPublik

Pada `export async function bacaTautanPublik(klien: KlienDb, token: string): Promise<HasilTautanPublik> {`

```text
Isi berkas untuk GET /b/[token] (tanpa sesi). Pembatasan folder/proyek tidak dinilai: tautan adalah izin eksplisit.
Selalu attachment. Tidak menulis LogAktivitas; penghitung unduhan ada di baris tautan.
```

### periksaTautanPublik

Pada `export async function periksaTautanPublik(klien: KlienDb, token: string): Promise<HasilTautanPublik> {`

```text
Jawaban HEAD /b/[token]: status dan kepala yang sama dengan GET, tanpa membaca isi dan tanpa menaikkan penghitung
unduhan (pengambil pratinjau tautan seperti WhatsApp sering mengirim HEAD lebih dulu).
```

### buatTautanBagiBerkas

Pada `export async function buatTautanBagiBerkas(klien: KlienDb, pengguna: PenggunaSesi, berkasId: string, masaBerla`

```text
Membuat tautan bagi publik (D7 §3.3.13): berkas aktif terlihat, aksi bagikan boleh, masa berlaku 1/7/30 hari
(kosong = 7), tautan aktif kurang dari 10. Yang disimpan hanya hash token; token asli dikembalikan sekali dan
tidak pernah masuk log.
```

### buatTautanBagiBerkas > tautanId > terkunci

Pada `` const terkunci = await tx.$queryRaw<{ id: string }[]>`SELECT "id" FROM "Berkas" WHERE "id" = ${b.id} AND "diha ``

```text
baris berkas dikunci supaya permintaan serentak dihitung bergantian dan batas 10 tautan aktif tidak terlewati
syarat dihapusPada/isiDihapusPada diulang di bawah kunci: berkas yang dibuang sesudah pemeriksaan awal tidak
boleh mendapat tautan baru, karena tautan itu akan hidup lagi saat berkas dipulihkan
```

### SaringBerkas

Pada `export type SaringBerkas = {`

```text
---------- Daftar, folder, pencarian (D7 §3.3.14, §3.6, §6.1) ----------
```

### SaringBerkas > proyekId

Pada `proyekId?: string | null;`

```text
id proyek, atau null untuk berkas tanpa proyek; undefined = semua
```

### SaringBerkas > tag

Pada `tag?: TagBerkas | null;`

```text
REFERENSI ikut memuat tag null (dibaca REFERENSI)
```

### SaringBerkas > perusahaanId

Pada `perusahaanId?: string | null;`

```text
lingkup satu perusahaan; null/undefined = gabungan
```

### SaringBerkas > id

Pada `id?: string | null;`

```text
satu berkas saja (?sorot=)
```

### daftarBerkasTerlihat

Pada `export async function daftarBerkasTerlihat(`

```text
Daftar berkas yang terlihat beserta totalnya.
```

### daftarFolderTerlihat

Pada `export async function daftarFolderTerlihat(klien: KlienDb, pengguna: PenggunaSesi, opsi: { perusahaanId?: stri`

```text
Folder yang terlihat beserta jumlah berkas aktif terlihat di dalamnya. Folder tersembunyi tidak didaftar.
```

### cariBerkas

Pada `export async function cariBerkas(klien: KlienDb, pengguna: PenggunaSesi, q: string, perusahaanId?: string | nu`

```text
Pencarian nama berkas untuk /cari (paling banyak 10), memakai syarat terlihat yang sama dengan daftar.
```

### ringkasPenyimpanan

Pada `export async function ringkasPenyimpanan(klien: KlienDb): Promise<{ jumlah: number; totalByte: number }> {`

```text
Penyimpanan terpakai: berkas yang isinya belum dihapus permanen (termasuk Sampah).
```

### bacaIsiBerkas

Pada `export async function bacaIsiBerkas(klien: KlienDb, berkasId: string): Promise<Uint8Array<ArrayBuffer> | null>`

```text
---------- Pembantu untuk domain (D7 §3.3.14, DESAIN §3.1) ----------
```

Pada `export async function bacaIsiBerkas(klien: KlienDb, berkasId: string): Promise<Uint8Array<ArrayBuffer> | null>`

```text
Isi biner tanpa cek hak, hanya untuk penyaji cetak (gambar kop privat). null bila isi sudah dihapus permanen.
```

### daftarBerkasAktifEntitas

Pada `export async function daftarBerkasAktifEntitas(klien: KlienDb, jenisEntitas: JenisEntitas, entitasId: string, `

```text
Berkas aktif satu entitas tanpa melihat hak pembaca (mis. syarat "minimal satu berkas HASIL" D6).
```

### buangSatuBerkas

Pada `export async function buangSatuBerkas(tx: KlienDb, berkasId: string, pengguna: PenggunaSesi, opsi: { keteranga`

```text
Buang satu berkas aktif ke Sampah di transaksi pemanggil, cabut semua tautan aktifnya, dan catat BUANG.
Tanpa cek hak (pemanggil yang memeriksa). false bila berkas tidak ada atau sudah tidak aktif.
```

### buangLampiranEntitas

Pada `export async function buangLampiranEntitas(tx: KlienDb, jenisEntitas: JenisEntitas, entitasId: string, penggun`

```text
Buang semua lampiran aktif satu entitas (opsional satu tag) dan cabut tautannya. Satu log BUANG bila ada yang
dibuang. Dipakai domain baru saat entitasnya dihapus fisik; tidak dipakai untuk dokumen akuntansi lama.
```

Pada `await catatAktivitas(tx, pengguna, {`

```text
folder log = folder kunci jenis (atau bawaannya), supaya catatan lampiran folder terbatas ikut tersembunyi
```

### sinkronProyekLampiran

Pada `export async function sinkronProyekLampiran(tx: KlienDb, jenisEntitas: JenisEntitas, entitasId: string, proyek`

```text
Proyek lampiran mengikuti entitasnya (aktif dan Sampah). Dipanggil domain saat proyek entitas berubah.
```

### rapikanPeranBoleh

Pada `export function rapikanPeranBoleh(nilai: readonly unknown[]): PeranPengguna[] {`

```text
---------- Pembantu aksi pengaturan berkas (dipakai src/lib/aksi/berkas.ts) ----------
```

Pada `export function rapikanPeranBoleh(nilai: readonly unknown[]): PeranPengguna[] {`

```text
Peran boleh dari isian: SUPERADMIN/PEMILIK dibuang, selain PERAN_DAPAT_DIATUR ditolak, hasil unik dan terurut.
```

### kodeFolderDariNama

Pada `export function kodeFolderDariNama(nama: string): string {`

```text
Kode folder buatan dari nama (D7 §3.3.17): huruf besar, selain A-Z0-9 jadi _, _ beruntun dirapikan, _ di tepi
dibuang, maksimal 30, diawali huruf (selain itu diawali F_). Kode yang terlalu pendek untuk batasan basis data
(minimal 2 karakter) juga diawali F_.
```

### kodeFolderUnik

Pada `export function kodeFolderUnik(dasar: string, terpakai: ReadonlySet<string>): string {`

```text
Kode bebas bentrok: akhiran _2, _3, dst., tetap paling panjang 30.
```

### bacaNamaFolder

Pada `export function bacaNamaFolder(nilai: unknown): string {`

```text
Nama folder dari isian: dipangkas, 1-40 karakter.
```

## src/lib/cetak/aset.ts

### Font

Pada `export type Font = "R" | "B" | "I" | "BI";`

```text
Aset cetak bawaan repo (D3 §1.5) dan validasi gambar sinkron (D3 §6.4). Hanya untuk server: membaca berkas dan
memuat pdfkit. Folder src/aset-cetak ikut .next/standalone lewat outputFileTracingIncludes di next.config.ts;
server standalone menjalankan process.chdir ke foldernya, jadi process.cwd() menunjuk ke tempat yang benar di
next dev, next start standalone, dan skrip uji.
```

Pada `export type Font = "R" | "B" | "I" | "BI";`

```text
Varian Carlito: Regular, Bold, Italic, BoldItalic.
```

### jalurFont

Pada `export function jalurFont(font: Font = "R"): string {`

```text
Jalur absolut berkas font Carlito.
```

### SLOT_TANPA_BAWAAN

Pada `const SLOT_TANPA_BAWAAN: ReadonlySet<JenisAsetKop> = new Set<JenisAsetKop>([JenisAsetKop.TANDA_TANGAN, JenisAs`

```text
Slot yang tidak pernah punya aset bawaan: hanya dari unggahan privat (D3 §1.5, DESAIN.md G9).
```

### namaBerkasSlot

Pada `` export const namaBerkasSlot = (slot: JenisAsetKop) => `${slot.toLowerCase().replace(/_/g, "-")}.png`; ``

```text
Nama berkas slot: KOP = kop.png, JUDUL_INVOICE = judul-invoice.png.
```

### folderGaya

Pada `export const folderGaya = (gaya: GayaEntitas) => gaya.toLowerCase();`

```text
Folder gaya: DPRO = dpro.
```

### asetBawaan

Pada `export function asetBawaan(gaya: GayaEntitas, slot: JenisAsetKop): Uint8Array | null {`

```text
Gambar bawaan repo untuk gaya entitas dan slot, atau null bila tidak ada (mis. Bonanova tanpa kop, atau slot
tanda tangan dan stempel). Gaya dan slot dicocokkan dengan enum, jadi masukan dari URL tidak bisa keluar folder.
Hasil disimpan di memori: objek yang sama dipakai ulang, sehingga kanvas menanam gambarnya sekali per PDF.
```

### PESAN_GAMBAR_TIDAK_SAH

Pada `export const PESAN_GAMBAR_TIDAK_SAH = "Gambar tidak bisa dipakai di PDF, simpan ulang sebagai PNG atau JPEG st`

```text
---------- Validasi gambar sinkron (D3 §6.4) ----------
```

### PESAN_GAMBAR_FORMAT

Pada `export const PESAN_GAMBAR_FORMAT = "Gambar tidak bisa dipakai di PDF. Simpan ulang gambar sebagai PNG 8 bit at`

```text
PNG dengan kedalaman selain 8 bit, tRNS pada PNG abu-abu atau RGB, dan JPEG selain SOF0/SOF1/SOF2. Semuanya
struktural sah, tetapi png-js/pdfkit merendernya salah tanpa galat (masker alfa rusak, piksel nol, warna kunci
salah) atau pembaca PDF tidak mendukung DCTDecode-nya.
```

### PESAN_GAMBAR_TERLALU_BESAR

Pada `export const PESAN_GAMBAR_TERLALU_BESAR = "Resolusi gambar terlalu besar untuk PDF. Perkecil gambar (misalnya `

```text
Resolusi melewati batas memori (lebar × tinggi atau data piksel mentah), walau ukuran berkasnya kecil.
```

### PIKSEL_GAMBAR_MAKS

Pada `export const PIKSEL_GAMBAR_MAKS = 25_000_000;`

```text
Batas lebar × tinggi PNG (penyimpangan D3 §6.4): kop D'Pro 2480 × 415 masih jauh di bawahnya.
```

### DATA_MENTAH_GAMBAR_MAKS

Pada `export const DATA_MENTAH_GAMBAR_MAKS = 64 * 1024 * 1024;`

```text
Batas data piksel mentah PNG sesudah inflate, diperiksa SEBELUM inflate (penyimpangan D3 §6.4).
```

### GambarTidakSah

Pada `class GambarTidakSah extends Error {`

```text
Galat validasi; `pesan` berisi teks untuk pengguna bila berbeda dari PESAN_GAMBAR_TIDAK_SAH.
```

### crc32

Pada `function crc32(data: Uint8Array, awal: number, akhir: number): number {`

```text
CRC-32 PNG (polinom 0xEDB88320). Ditulis sendiri supaya tidak bergantung pada zlib.crc32 (Node 22.2+).
```

### ADAM7

Pada `const ADAM7 = [`

```text
Adam7: [xMulai, yMulai, xLangkah, yLangkah]
```

### periksaPng

Pada `function periksaPng(d: Uint8Array): { lebar: number; tinggi: number } {`

```text
Memeriksa PNG tanpa melempar dari callback asinkron: tanda tangan, rantai chunk dan CRC, IHDR, PLTE untuk palet,
inflate IDAT sinkron, panjang data per baris (termasuk Adam7), dan byte filter 0-4 di awal setiap baris. png-js
mendekode piksel di callback zlib dan melempar di sana, sehingga galat yang lolos pemeriksaan ini mematikan proses.
```

Pada `` if (kedalaman !== 8) throw new GambarTidakSah(`kedalaman ${kedalaman} bit`, PESAN_GAMBAR_FORMAT); ``

```text
png-js menghitung bait per piksel sebagai pecahan untuk kedalaman < 8 bit (palet ber-tRNS dan interlace rusak),
membuang bait rendah 16 bit, dan membaca tRNS abu-abu/RGB dengan salah. Hanya 8 bit dan tRNS palet yang aman.
```

### periksaJpeg

Pada `function periksaJpeg(d: Uint8Array): { lebar: number; tinggi: number } {`

```text
JPEG: FF D8 di awal, segmen sampai SOF (C0-CF kecuali C4, C8, CC) untuk lebar dan tinggi, dan FF D9 ada. Hanya
SOF0, SOF1, dan SOF2 yang diterima: lossless (SOF3) dan aritmetika (SOF9 ke atas) tidak didukung kebanyakan pembaca PDF.
```

### dokumenUji

Pada `let dokumenUji: (PDFKit.PDFDocument & { openImage(src: Buffer): unknown }) | null = null;`

```text
Dokumen uji untuk openImage, dibuat sekali: konstruktor mengurai Carlito (±600 KB) lewat fontkit.
```

### sudahDiperiksa

Pada `const sudahDiperiksa = new WeakMap<Uint8Array, InfoGambar>();`

```text
Hasil validasi per objek. Aset bawaan (asetBawaan) adalah objek yang sama di setiap PDF, jadi tidak diperiksa ulang
di setiap cetakan. Pemanggil tidak boleh mengubah isi Uint8Array sesudah diperiksa.
```

### periksaGambar

Pada `export function periksaGambar(isi: Uint8Array): InfoGambar {`

```text
Validasi gambar yang akan digambar pdfkit, seluruhnya sinkron sehingga semua galat bisa ditangkap (D3 §6.4).
JANGAN memvalidasi dengan menggambar di PDF uji: PNG rusak melempar dari callback zlib png-js dan mematikan proses.
Galat apa pun menjadi Error dengan PESAN_GAMBAR_TIDAK_SAH, PESAN_GAMBAR_FORMAT, atau PESAN_GAMBAR_TERLALU_BESAR
(ketiganya aman ditampilkan); alasan teknisnya ada di `cause`.
```

Pada `dokumenUji ??= new PDFDocument({ autoFirstPage: false, font: jalurFont("R") }) as PDFKit.PDFDocument & { openI`

```text
pemeriksaan akhir: pdfkit mengenali formatnya (sinkron; GIF, WebP, SVG ditolak di sini)
```

## src/lib/cetak/contoh.ts

### Uang

Pada `type Uang = number | string;`

```text
Data contoh cetak (D3 §1.6): angka uji generator D'Pro (spec/10 §4.3, contoh/*.json milik pengguna) dan angka HKA
(spec/02 §4). Dipakai pratinjau template dan uji tata letak. Bentuknya data D2 (uang string toFixed(2)) supaya
melewati dariDataPenjualan yang sama dengan dokumen nyata. Murni data, tanpa basis data dan tanpa berkas.

Data rekaan ditandai di docs/kode/dokumen-dan-cetak.md (bagian src/lib/cetak/contoh.ts): kwitansi dan invoice tulisan Nawasena, kwitansi SMARA, rincian baris HKA
"Nawasena" dan "Evoked" (arsip HKA hanya memuat subtotalnya), serta rincian baris invoice tulisan DPRO 8.261.539.
```

### tgl

Pada `` const tgl = (iso: string) => new Date(`${iso}T05:00:00Z`); ``

```text
Siang WIB supaya tanggal kalender sama di zona mana pun.
```

### ringkasan

Pada `function ringkasan(r: IsianRingkasan): DokumenCetakPenjualan["ringkasan"] {`

```text
dpp = subtotal - diskon + fee, total = dpp + ppn, sisa = total - terbayar - retur (rumus D2).
```

### INVOICE_DPRO

Pada `const INVOICE_DPRO = dokumen({`

```text
---------- D'Pro (spec/10 §4.3) ----------
```

Pada `const INVOICE_DPRO = dokumen({`

```text
contoh/invoice.json: total 73.166.600, management fee 10% 7.316.660, grand total 80.483.260.
```

### PROPOSAL_DPRO

Pada `const PROPOSAL_DPRO = dokumen({`

```text
contoh/proposal.json: 12 baris, total biaya langsung 159.515.000, diskon 890.000, grand total 158.625.000, add on 3.625.000.
```

### PROPOSAL_DPRO > baris

Pada `{ nama: "Konsumsi tambahan (makan siang & malam di luar hotel)", jumlah: 53, satuan: "orang", frekuensi: 5, sa`

```text
data asli: keterangan menulis 6 kali makan, freq 5 (jangan diperbaiki, spec/10 §4.3)
```

### INVOICE_TULISAN_DPRO

Pada `const INVOICE_TULISAN_DPRO = dokumen({`

```text
Invoice tulisan DPRO (contoh Azalia): 8.261.539. Rincian satu baris rekaan; angka dan pelanggan dari spec/10 §4.3.
```

### KWITANSI_DPRO

Pada `const KWITANSI_DPRO = dokumen({`

```text
contoh/kw-dpro.json
```

### KWITANSI_TAPUSSA

Pada `const KWITANSI_TAPUSSA = dokumen({`

```text
contoh/kw-tapussa.json
```

### KWITANSI_BONANOVA

Pada `const KWITANSI_BONANOVA = dokumen({`

```text
contoh/kw-bonanova.json: digunakan_untuk_2 menjadi baris baru di keperluan.
```

### KWITANSI_SAHARA

Pada `const KWITANSI_SAHARA = dokumen({`

```text
contoh/kw-sahara.json: dua item lampiran, total 531.000.
```

### KWITANSI_NAWASENA

Pada `const KWITANSI_NAWASENA = dokumen({`

```text
Rekaan: kuitansi Nawasena (arsip hanya memuat contoh buatan admin dengan salah ketik nominal).
```

### INVOICE_TULISAN_NAWASENA

Pada `const INVOICE_TULISAN_NAWASENA = dokumen({`

```text
Rekaan: invoice tulisan Nawasena.
```

### KWITANSI_SMARA

Pada `const KWITANSI_SMARA = dokumen({`

```text
Rekaan: kwitansi SMARA (template Kwitansi SMARA.docx tanpa contoh isi) dengan lampiran dua item.
```

### HKA_STANDAR

Pada `const HKA_STANDAR = dokumen({`

```text
---------- HKA (spec/02 §4) ----------
```

Pada `const HKA_STANDAR = dokumen({`

```text
Standar: qty 2 x 1.000.000 dengan diskon baris 10% (Produksia: harga 900.000), diskon dokumen 5%, PPN 11%.
```

### HKA_NAWASENA

Pada `const HKA_NAWASENA = dokumen({`

```text
Event "Nawasena", rinci: subtotal 65.500.000 (empat baris rekaan, sama dengan uji pustaka bersama), fee 10%, PPN 11%.
```

### HKA_EVOKED

Pada `const HKA_EVOKED = dokumen({`

```text
Event "Evoked", ringkas: subtotal 18.135.000 (enam baris rekaan), fee 10%, PPN 0, terbayar 13.300.000, sisa 6.648.500.
```

### DATA_CONTOH

Pada `export const DATA_CONTOH = {`

```text
Data D2 contoh (uang string), urut menurut kegunaan.
```

### dokumenContoh

Pada `export function dokumenContoh(nama: NamaContoh): DokumenCetak {`

```text
Dokumen contoh dalam model cetak netral (salinan baru tiap panggilan).
```

### KWITANSI_CONTOH

Pada `export const KWITANSI_CONTOH: Record<GayaEntitas | "SMARA", NamaContoh> = {`

```text
Kwitansi contoh per gaya entitas (dan SMARA untuk kwitansi polos).
```

### EntitasContoh

Pada `type EntitasContoh = GayaEntitas | "SMARA" | "POLOS";`

```text
---------- Identitas dan warna per entitas (spec/10 §1.1, §1.2, §6.2; preset kop D3 §3.1) ----------
```

### IDENTITAS_CONTOH > DPRO

Pada `DPRO: identitas({`

```text
namaBank "BANK CENTRAL ASIA" = penimpa kop preset DPRO (invoice mencetak nama bank panjang)
```

### WARNA_CONTOH

Pada `export const WARNA_CONTOH: Record<EntitasContoh, WarnaTema> = {`

```text
Warna preset kop (D3 §3.1 PRESET_KOP); yang tidak disebut preset memakai bawaan skema KopSurat.
```

## src/lib/cetak/dariDataPenjualan.ts

### D

Pada `function D(nilai: string): Desimal {`

```text
Pemetaan data cetak penjualan D2 (uang berupa string toFixed(2)) ke model cetak netral D3 §3.2 (uang berupa
Desimal). Satu-satu, tanpa hitung ulang: pembulatan tetap milik server. Hanya `import type` dari kontrak D2
(DESAIN.md L6), dan Decimal diambil dari klien Prisma versi peramban, jadi berkas ini tidak pernah memuat basis
data. Tata letak hanya menerima hasil fungsi ini.
```

### dariDataPenjualan > skemaTermin

Pada `skemaTermin: data.termin.map((t) => ({ no: t.no, label: t.label, persen: D(t.persen), jumlahBruto: D(t.jumlahB`

```text
jumlahBruto = termasuk PPN (D3 §3.2)
```

### dariDataPenjualan > lampiranItem

Pada `lampiranItem: data.jenis === "kwitansi" || data.jenis === "kwitansi-dp" ? baris.map((b) => ({ ...b })) : [],`

```text
rincian kwitansi gaya Sahara dan kwitansi polos: baris faktur atau pesanan terkait (D3 §3.2)
```

## src/lib/cetak/format.ts

### Tingkat berkas

Pada `export { kepalaDisposisi } from "@/lib/tipeBerkas";`

```text
Format angka, tanggal, nama berkas, dan teks untuk cetak (D3 §3.4). Fungsi murni tanpa basis data; Decimal dari
klien Prisma versi peramban (kelasnya sama dengan Prisma.Decimal server), jadi aman untuk komponen klien.
```

Pada `export { kepalaDisposisi } from "@/lib/tipeBerkas";`

```text
Kepala Content-Disposition (D7 §3.3.10). Satu fungsi bersama dengan rute berkas (DESAIN F6), letaknya di tipeBerkas.ts.
```

### desimalDokumen

Pada `export function desimalDokumen(nilai: readonly NilaiAngka[]): 0 | 2 {`

```text
2 bila ada satu nilai uang di dokumen yang punya sen bukan nol, selain itu 0. Satu dokumen memakai satu jumlah desimal.
```

### formatAngka

Pada `export function formatAngka(d: NilaiAngka, gaya: GayaAngka, jumlahDesimal: 0 | 2 = 0): string {`

```text
Angka dengan pemisah ribuan manual (tidak bergantung ICU): TITIK = 1.234,50; KOMA = 1,234.50. Dibulatkan half-up ke
`jumlahDesimal` (nilai uang sudah 2 desimal). Negatif diawali "-".
```

Pada `` return negatif && /[1-9]/.test(hasil) ? `-${hasil}` : hasil; ``

```text
-0 (mis. -0,004 dibulatkan) ditulis tanpa tanda
```

### formatRupiah

Pada `export function formatRupiah(d: NilaiAngka, gaya: GayaAngka, jumlahDesimal: 0 | 2 = 0, opsi: { awalan?: string`

```text
Rupiah: awalan + formatAngka + akhiran; negatif "-Rp 90.000". Bonanova: { akhiran: ",-" } menjadi "Rp 500.000,-".
```

### formatJumlah

Pada `export function formatJumlah(d: NilaiAngka, gaya: GayaAngka = "TITIK"): string {`

```text
Kuantitas seperti %g: nol di belakang desimal dibuang, tanpa pemisah ribuan ("6", "1,5" TITIK, "1.5" KOMA).
```

### BULAN

Pada `export const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", `

```text
---------- Tanggal (zona ZONA_WAKTU lewat tanggalIso, nama bulan sendiri) ----------
```

### formatTanggalPanjang

Pada `export function formatTanggalPanjang(d: Date): string {`

```text
"21 September 2026"
```

### formatTanggalPendek

Pada `export function formatTanggalPendek(d: Date): string {`

```text
"21/09/2026"
```

### bulanRomawi

Pada `export function bulanRomawi(d: Date): string {`

```text
Bulan romawi I-XII di zona tampilan.
```

### rentangTanggalTeks

Pada `export function rentangTanggalTeks(a: Date, b: Date): string {`

```text
Rentang tanggal untuk teks event: sama hari "21 September 2026"; sama bulan "27-30 Agustus 2026"; beda bulan
"30 Agustus - 2 September 2026"; beda tahun "30 Desember 2026 - 2 Januari 2027". Urutan masukan dirapikan.
```

### PANJANG_NAMA_BERKAS_CETAK

Pada `export const PANJANG_NAMA_BERKAS_CETAK = 120;`

```text
---------- Nama berkas dan teks ----------
```

### namaBerkasAman

Pada `export function namaBerkasAman(judulBerkas: string, nomorTampil: string, draf: boolean): string {`

```text
Nama berkas PDF: "{judulBerkas} {nomor}" dengan \ / : * ? " < > | diganti "-", karakter kendali dan format Unicode
(pengatur arah teks, lebar nol) dibuang, spasi dirapikan, paling panjang 120 karakter, akhiran " (DRAF)" bila draf,
lalu ".pdf". Dipakai rute cetak dan aksi simpan PDF supaya nama unduhan dan nama lampiran sama.
```

### bersihkanTeks

Pada `export function bersihkanTeks(s: string | null | undefined, adaGlyph?: (kodeTitik: number) => boolean): string`

```text
Teks siap gambar: NFC, \r\n dan \r jadi \n, \t jadi spasi, karakter kendali lain dibuang (kecuali \n). Bila
`adaGlyph` diberikan (mesin cetak memeriksa cmap Carlito), karakter tanpa glyph diganti "?". Tanpa pemeriksa,
karakter lain dibiarkan.
```

## src/lib/cetak/index.ts

### Tingkat berkas

Pada `export { GalatCetak } from "@/lib/cetak/kop";`

```text
Penyaji cetak dokumen penjualan (D3 §6.2): satu-satunya pintu dari data D2 ke PDF. Dipakai rute GET /cetak/[jenis]/[id]
dan pratinjau contoh (P31), serta aksi simpan PDF D2 (P45). Tidak memeriksa hak lihat dokumen: pemanggil wajib
memeriksa HAK_CETAK_PENJUALAN lebih dulu. Hak tanda-tangan-cetak.buat diperiksa di sini (D3 §3.3). Juga mengekspor
mesin dan format untuk laporan keuangan proyek (D5).
```

### terakhir

Pada `function terakhir(sumber: URLSearchParams | FormData, kunci: string): string | null {`

```text
Nilai terakhir sebuah kunci (pola isian tersembunyi "0" lalu kotak centang "1").
```

### bacaOpsiCetak

Pada `export function bacaOpsiCetak(sumber: URLSearchParams | FormData): OpsiCetak {`

```text
Baca opsi cetak dari query rute GET atau FormData aksi simpan PDF (D3 §6.2): `kop` (id kop), `ukuran` (A4, A5, A5L;
kosong = template), `ttd` (nilai terakhir: 1/on/true atau 0/false), `tampilan` (rinci/ringkas). Nilai yang tidak
dikenal menjadi GalatCetak 400.
```

### nilaiUang

Pada `function nilaiUang(d: DokumenCetak): NilaiAngka[] {`

```text
Semua nilai uang dokumen, untuk jumlah desimal cetak (desimalDokumen, D3 §3.4).
```

### renderPdfDokumenPenjualan

Pada `export async function renderPdfDokumenPenjualan(`

```text
Pilih kop dan template, siapkan identitas, tema, dan aset, lalu render PDF (D3 §3.1, §3.3). Tanda tangan dan
stempel hanya diminta bila `ttd` (atau template.tandaTanganBawaan saat ttd kosong) DAN pengguna memegang
tanda-tangan-cetak.buat; tata letak sendiri menolak draf dan kop tanpa gambarnya. `HasilPdf.tandaTangan` = gambar
tanda tangan atau stempel benar-benar tergambar. Galat: GalatCetak (kop atau perusahaan tidak cocok) dan
GalatIsiTerlaluTinggi (isi tidak muat); keduanya aman ditampilkan.
```

Pada `if (!dok.surat.infoBank?.trim() && !identitas.nomorRekening?.trim()) dok.surat.infoBank = PERINGATAN_REKENING_`

```text
Rekening ikut perusahaan penerbit (dan penimpa kopnya). Bila nomornya belum diisi, slot rekening yang biasa dipakai
penimpa infoBank menampilkan peringatan supaya dokumen tidak terkirim tanpa rekening; rekening tidak pernah dikarang.
```

## src/lib/cetak/kop.ts

### KlienDb

Pada `type KlienDb = PrismaClient | Prisma.TransactionClient;`

```text
Kop surat dan template cetak (D3 §3.1, §3.5): pemilihan kop, template, tata letak, ukuran, gaya angka, judul, dan
tampilan event; identitas cetak (kop menimpa Perusahaan); pemuatan aset gambar (unggahan privat Berkas dulu, lalu
aset bawaan repo); preset kop D'Pro; dan batas unggahan aset kop. Hanya untuk server (membaca basis data dan
berkas). Tata letak tidak pernah memanggil berkas ini; penyaji (src/lib/cetak/index.ts) yang menyiapkan masukannya.
```

### JENIS_DOKUMEN_CETAK

Pada `export const JENIS_DOKUMEN_CETAK: Record<JenisCetak, JenisDokumenCetak> = {`

```text
---------- Tabel aturan (D3 §3.1) ----------
```

Pada `export const JENIS_DOKUMEN_CETAK: Record<JenisCetak, JenisDokumenCetak> = {`

```text
Jenis data D2 ke enum template.
```

### UKURAN_SAH

Pada `export const UKURAN_SAH: Record<TataLetakCetak, readonly UkuranKertas[]> = {`

```text
Ukuran sah per tata letak; elemen pertama = bawaan.
```

### GAYA_ANGKA_BAWAAN

Pada `export const GAYA_ANGKA_BAWAAN: Record<TataLetakCetak, GayaAngka> = {`

```text
Semua tata letak memakai titik ("Rp 80.483.260") sesuai keputusan P-29; koma tetap bisa dipilih per template.
```

### judulBerkasCetak

Pada `export function judulBerkasCetak(jenis: JenisDokumenCetak, tataLetak: TataLetakCetak): string {`

```text
Judul berkas unduhan per jenis (D3 §3.1 tabel judul).
```

### tataLetakHka

Pada `export const tataLetakHka = (t: TataLetakCetak) => (HKA as readonly string[]).includes(t);`

```text
Tata letak HKA (dokumen mode event bertata letak ini memakai tampilan event bertema kop).
```

### galatTemplate

Pada `export function galatTemplate(jenis: JenisDokumenCetak, tataLetak: TataLetakCetak, ukuran: UkuranKertas, gayaE`

```text
Pesan galat untuk satu baris template (D3 §3.5), atau null bila sah. Dipakai aksi simpan template (P31) dan
pengaman pemilihan template.
```

### IsianTemplate

Pada `type IsianTemplate = { tataLetak: TataLetakCetak; ukuran: UkuranKertas; judul?: string; tandaTanganBawaan?: bo`

```text
---------- Preset kop (D3 §3.1) ----------
```

### KW

Pada `const KW = (tataLetak: TataLetakCetak, ukuran: UkuranKertas): IsianTemplate => ({ tataLetak, ukuran, tandaTang`

```text
Kwitansi: tanda tangan hanya bila dicentang (perilaku bot, spec/10 §9.1 no. 11).
```

### PRESET_KOP

Pada `export const PRESET_KOP: Record<"DPRO" | "TAPUSSA" | "BONANOVA" | "SAHARA" | "SMARA" | "NAWASENA" | "GENERIK",`

```text
Preset kop per entitas D'Pro. Identitas, rekening, dan penanda tangan TIDAK disalin (sudah di Perusahaan, D1 §2.5);
preset hanya mengisi gaya, warna, kolom khusus kop, dan template. DPRO mengisi penimpa namaBank supaya invoice
mencetak nama bank panjang seperti Figma tanpa mengubah data perusahaan.
```

### PRESET_PERUSAHAAN

Pada `export const PRESET_PERUSAHAAN: Record<string, keyof typeof PRESET_KOP> = { utama: "DPRO", tapussa: "TAPUSSA",`

```text
Usulan preset untuk perusahaan standar D1 (formulir buat kop).
```

### KopCetak

Pada `export type KopCetak = Omit<KopSurat, "id" | "dibuatPada" | "diubahPada" | "dihapusPada"> & { id: string | nul`

```text
---------- Kop terpilih ----------
```

Pada `export type KopCetak = Omit<KopSurat, "id" | "dibuatPada" | "diubahPada" | "dihapusPada"> & { id: string | nul`

```text
Kop untuk dicetak: baris KopSurat, atau kop polos virtual (id null) bila perusahaan belum punya kop.
```

### kopPolos

Pada `export function kopPolos(perusahaanId: string): KopCetak {`

```text
Kop polos virtual (D3 §3.1 langkah 1.5): identitas Perusahaan saja, warna bawaan skema, tata letak standar.
```

### GalatCetak

Pada `export class GalatCetak extends Error {`

```text
Galat cetak yang aman ditampilkan, dengan status HTTP untuk rute cetak (D3 §6.2). Diekspor ulang src/lib/cetak.
```

### pilihKop

Pada `export async function pilihKop(klien: KlienDb, perusahaanId: string, kopDokumen: string | null, kopId: string `

```text
Kop untuk satu dokumen (D3 §3.1 langkah 1): `kopId` pilihan (wajib milik perusahaan dokumen dan belum dihapus,
selain itu GalatCetak 400), kop dokumen (dilewati diam-diam bila dihapus atau beda perusahaan), kop bawaan
perusahaan (diubahPada terbaru bila lebih dari satu), kop pertama urut nama, lalu kop polos virtual.
```

### PilihanCetak > template

Pada `template: TemplateEfektif;`

```text
baris TemplateCetak, atau bawaan kop (tata letak umum, A4) bila tidak ada
```

### PilihanCetak > tampilanEvent

Pada `tampilanEvent: TampilanEventCetak | null;`

```text
tampilan event HKA (penawaran dan faktur mode event bertata letak HKA_*); null = tata letak biasa
```

### pilihKopDanTemplate

Pada `export async function pilihKopDanTemplate(`

```text
Pilih kop, template, tata letak, ukuran, tampilan event, gaya angka, dan judul (D3 §3.1 langkah 1, 3-8). Template
yang tidak sah lagi (tata letak tidak cocok jenis, atau kwitansi entitas tanpa gaya entitas) jatuh ke tata letak
umum kop dengan peringatan di perekam, bukan galat.
```

### KOLOM_PENIMPA

Pada `const KOLOM_PENIMPA = [`

```text
---------- Identitas dan tema ----------
```

### identitasCetak

Pada `export function identitasCetak(kop: KopCetak, perusahaan: PerusahaanCetak): IdentitasCetak {`

```text
Identitas cetak (D3 §3.1 langkah 2): setiap kolom penimpa kop, bila kosong kolom Perusahaan bernama sama. nama =
Perusahaan.nama; namaLegal dan judulMerek kosong = nama. singkatanBank, namaKontak, teleponKontak dibiarkan null
bila kosong (tata letak memakai namaBank, penandaTangan, telepon sebagai cadangan).
```

### temaKop

Pada `export function temaKop(kop: KopCetak): Pick<TemaCetak, "warnaAksen" | "warnaUtama" | "warnaSekunder" | "warna`

```text
Warna dan tampilan tema dari kop (tanpa gaya angka, desimal, dan aset yang diisi penyaji).
```

### SLOT_TATA_LETAK

Pada `export const SLOT_TATA_LETAK: Record<TataLetakCetak, readonly JenisAsetKop[]> = {`

```text
---------- Aset gambar ----------
```

Pada `export const SLOT_TATA_LETAK: Record<TataLetakCetak, readonly JenisAsetKop[]> = {`

```text
Slot gambar dekorasi yang dipakai tiap tata letak (tanda tangan dan stempel ditambah penyaji bila boleh).
```

### SLOT_PRIVAT

Pada `const SLOT_PRIVAT: readonly JenisAsetKop[] = ["TANDA_TANGAN", "STEMPEL"];`

```text
Slot tanpa aset bawaan repo: hanya unggahan privat (tidak pernah disalin dari generator D'Pro).
```

### muatAsetKop

Pada `export async function muatAsetKop(klien: KlienDb, kop: KopCetak, slot: readonly JenisAsetKop[], perekam?: Pere`

```text
Aset gambar kop untuk slot yang diminta (D3 §3.1 langkah 10): AsetKopSurat yang berkasnya aktif, isinya masih ada,
dan terlampir ke kop ini lebih dulu; bila tidak ada atau gagal pemeriksaan, aset bawaan repo menurut gaya entitas
(kecuali TANDA_TANGAN dan STEMPEL). Aset unggahan yang gagal diperiksa dilewati dengan peringatan di perekam,
jadi gambar rusak tidak pernah sampai ke pdfkit.
```

### BATAS_UKURAN_ASET_KOP

Pada `export const BATAS_UKURAN_ASET_KOP = 2 * 1024 * 1024;`

```text
Batas ukuran berkas aset kop (D3 §3.5).
```

### SISI_ASET_KOP_MAKS

Pada `export const SISI_ASET_KOP_MAKS = 6000;`

```text
Batas sisi aset kop dari kepala berkas, diperiksa SEBELUM periksaGambar mengurai seluruh piksel (kontrak P30).
```

### sisiDariKepala

Pada `function sisiDariKepala(d: Uint8Array): { lebar: number; tinggi: number } | null {`

```text
Lebar dan tinggi dari kepala PNG (IHDR) atau JPEG (SOF) tanpa mengurai piksel; null bila tidak terbaca.
```

### periksaAsetKop

Pada `export function periksaAsetKop(isiGambar: Uint8Array): InfoGambar {`

```text
Pemeriksaan aset kop sebelum disimpan atau dipakai: ada isinya, paling besar 2 MB, PNG atau JPEG dari tanda
tangannya, sisi 16 sampai 6000 piksel menurut kepala berkas, lalu periksaGambar. Semua galat berupa Error yang
pesannya aman ditampilkan (pesan periksaGambar diteruskan apa adanya, kontrak P09).
```

### LABEL_SLOT_ASET

Pada `export const LABEL_SLOT_ASET: Record<JenisAsetKop, string> = {`

```text
Label slot gambar kop (halaman Kop & Template dan log).
```

## src/lib/cetak/mesin/kanvas.ts

### Tingkat berkas

Pada `export type { Font };`

```text
KanvasCetak (D3 §3.10): pembungkus pdfkit untuk tata letak setia. Semua koordinat dalam pt dari tepi kiri atas
kertas. pdfkit tidak pernah dibiarkan menambah halaman atau membungkus teks sendiri: kanvas memecah baris dengan
pengukur pdfkit (widthOfString), menggambar per potongan dengan lineBreak: false, dan memutuskan pindah halaman
lewat pastikanRuang. Gambar hanya yang lolos periksaGambar (sekali per objek), atau berkas di src/aset-cetak.
```

### Segmen

Pada `export type Segmen = { teks: string; tebal?: boolean; miring?: boolean; ukuran?: number };`

```text
Segmen teks. `ukuran` (pt) opsional: tanpa ukuran, segmen memakai OpsiTeks.ukuran. Tinggi baris tetap dari
OpsiTeks.ukuran, jadi ukuran segmen dimaksudkan lebih kecil atau sama (mis. deskripsi di bawah nama); segmen yang
lebih besar bisa menyentuh baris di atasnya. Baris dengan ukuran campuran diluruskan pada garis dasar yang sama.
```

### BarisTeksCetak

Pada `export type BarisTeksCetak = { jenis: "paragraf" | "butir" | "subbutir"; isi: { teks: string; tebal: boolean; `

```text
Bentuk BarisTeks D2 (src/lib/teksBerbutir.ts, P20); ditulis struktural supaya mesin tidak bergantung pada D2.
```

### OpsiTeks > y

Pada `y?: number;`

```text
Tanpa y: digambar di kursor dan kursor turun setinggi teks. Dengan y: kursor tidak berubah.
```

### OpsiTeks > tinggiBaris

Pada `tinggiBaris?: number | { pasti: number };`

```text
Angka = kelipatan spasi tunggal (1,3 = spasi 1,3 Word); { pasti } = tinggi baris dalam pt. Bawaan 1.
```

### OpsiTeks > jarakHuruf

Pada `jarakHuruf?: number;`

```text
Jarak antarhuruf dalam pt.
```

### OpsiTeks > rentang

Pada `rentang?: { dari: number; sampai: number };`

```text
Hanya baris hasil pemecahan dengan indeks dari <= i < sampai yang digambar; baris `dari` diletakkan di y (atau di
kursor). Dipakai gambarTabel untuk memecah baris tabel yang lebih tinggi dari satu halaman. Diabaikan oleh ukur.
```

### GalatIsiTerlaluTinggi

Pada `export class GalatIsiTerlaluTinggi extends Error {`

```text
Isi yang tetap tidak muat walau sudah di halaman kosong (mis. satu baris teks atau gambar yang lebih tinggi dari
area halaman). Pesannya aman ditampilkan ke pengguna; pemanggil (rute cetak, aksi simpan PDF) menangkapnya.
```

### Perekam > teks

Pada `teks: { halaman: number; teks: string; x: number; y: number; lebar: number; tinggi: number; ukuran: number; po`

```text
`potongan` hanya terisi pada baris yang memuat segmen berukuran lain dari `ukuran` (fitur ukuran per segmen).
```

### SKALA_KERTAS

Pada `export const SKALA_KERTAS: Record<UkuranKertas, number> = { A4: 1, A5: 1748 / 2480, A5_LANDSCAPE: 1 };`

```text
Skala desain D'Pro: 1 untuk A4 dan A5 landscape, 1748/2480 untuk A5 potret (D3 §3.6).
```

### GayaGaris

Pada `export type GayaGaris = { warna: string; tebal: number; gaya?: "penuh" | "putus" | "titik"; pola?: [number, nu`

```text
Garis. `pola` = [panjang garis, jarak] dalam pt, mengalahkan pola bawaan `gaya` yang sebanding tebal (dipakai bila
desain menetapkan pola tetap, mis. titik 0,5/1,5 pt dan putus 3/1,5 pt di kwitansi D3 §3.7).
```

### Potongan

Pada `type Potongan = { teks: string; font: Font; ukuran: number };`

```text
Potongan teks satu font dan satu ukuran di dalam satu baris.
```

### KanvasCetak > simpananLebar

Pada `private readonly simpananLebar = new Map<string, number>();`

```text
simpanan lebarTeks, kunci `${font}|${ukuran}|${jarakHuruf}|${teks}`
```

### KanvasCetak > skala

Pada `skala = 1;`

```text
Skala bawaan untuk px() dan ukuranHuruf() bila argumen s tidak diberikan (tata letak A5 potret: 1748/2480).
```

### KanvasCetak

Pada `this.doc._fontFamilies[f] = this.doc._font;`

```text
pdfkit tidak menyimpan font di kunci nama terdaftar bila font bernama sama sudah ada (Regular dari opsi
`font`), sehingga setiap font("R") membuka dan mengurai TTF lagi. Simpan sendiri supaya font() memakai cache.
```

### KanvasCetak > mm

Pada `mm(v: number): number {`

```text
---------- Satuan ----------
```

### KanvasCetak > px

Pada `px(v: number, s: number = this.skala): number {`

```text
Piksel frame desain (lebar 2480 = 210 mm) ke pt: mm = px × 210 / 2480 × s.
```

### KanvasCetak > ukuranHuruf

Pada `ukuranHuruf(px: number, s: number = this.skala): number {`

```text
Ukuran huruf dari piksel frame: round(px × 0,24003 × s × 2) / 2.
```

### KanvasCetak

Pada `get halamanKe(): number {`

```text
---------- Halaman dan kursor ----------
```

### KanvasCetak > halamanBaru

Pada `halamanBaru(kertas: Kertas, lapisan: Lapisan = {}): void {`

```text
Halaman baru dengan lapisan belakang (digambar sekarang) dan depan (digambar saat selesai, per halaman).
```

### KanvasCetak > aturArea

Pada `aturArea(area: { atas: number; bawah: number; kiri: number; kanan: number }): void {`

```text
Area isi dalam pt dari tepi kertas; berlaku untuk halaman ini dan halaman lanjutan. Kursor ke atas area.
```

### KanvasCetak > sisa

Pada `sisa(): number {`

```text
Tinggi tersisa di area isi halaman ini.
```

### KanvasCetak > pastikanRuang

Pada `pastikanRuang(tinggi: number, opsi: { ketat?: boolean } = {}): boolean {`

```text
Pindah ke halaman lanjutan (kertas dan lapisan sama) bila sisa() < tinggi. Mengembalikan true bila halaman
ditambah. Halaman yang masih kosong tidak ditambah lagi walau isinya lebih tinggi dari satu halaman: tanpa
`ketat` hanya peringatan dicatat, dengan `ketat` dilempar GalatIsiTerlaluTinggi supaya isi tidak terpotong diam-diam.
```

### KanvasCetak > halamanKosong

Pada `halamanKosong(): boolean {`

```text
Kursor masih di atas area isi (belum ada isi yang mengalir di halaman ini).
```

### KanvasCetak

Pada `get tinggiArea(): number {`

```text
Tinggi area isi satu halaman penuh.
```

### KanvasCetak > lanjutHalaman

Pada `lanjutHalaman(): void {`

```text
Pindah ke halaman lanjutan dengan kertas dan lapisan halaman ini.
```

### KanvasCetak > adaGlyph

Pada `private adaGlyph(font: Font): (c: number) => boolean {`

```text
---------- Teks ----------
```

Pada `private adaGlyph(font: Font): (c: number) => boolean {`

```text
Pemeriksa glyph per font dengan simpanan per titik kode (pencarian cmap fontkit mahal bila diulang per huruf).
```

### KanvasCetak > lebarTeks

Pada `private lebarTeks(teks: string, font: Font, ukuran: number, jarakHuruf: number): number {`

```text
Lebar teks per (font, ukuran, jarak huruf, teks). Pemecah baris mengukur kata yang sama berulang kali (catatan
orkestrator sesudah perbaikan P30), jadi lebar potongan sampai 64 karakter disimpan per kanvas. Lebar hanya
bergantung pada keempat kunci itu; penggambar selalu memanggil aturFont sendiri sebelum doc.text.
```

### KanvasCetak > potongSegmen

Pada `private potongSegmen(isi: string | Segmen[], opsi: OpsiTeks): Potongan[] {`

```text
Teks atau segmen dibersihkan (bersihkanTeks dengan glyph Carlito font masing-masing) dan dipecah per font.
```

### KanvasCetak > potongSegmen > ukuran

Pada `const ukuran = typeof s.ukuran === "number" && Number.isFinite(s.ukuran) && s.ukuran > 0 ? s.ukuran : opsi.uku`

```text
ukuran segmen yang bukan angka positif diabaikan (jatuh ke ukuran dasar), supaya pdfkit tidak menerima NaN
```

### KanvasCetak > susunBaris

Pada `private susunBaris(isi: string | Segmen[], opsi: OpsiTeks): BarisJadi[] {`

```text
Pemecah baris: paragraf per "\n", kata dipisah spasi, kata yang lebih lebar dari baris dipotong per huruf.
```

### KanvasCetak > susunBaris > paragraf

Pada `const paragraf: Token[][] = [[]];`

```text
paragraf berisi deret token (kata atau spasi), dengan kata yang boleh melintasi beberapa segmen
```

### KanvasCetak > susunBaris > pertama

Pada `let pertama = true;`

```text
indenPertama berlaku untuk baris pertama setiap paragraf, seperti inden baris pertama Word
```

### KanvasCetak > susunBaris > [muat, sisa]

Pada `const [muat, sisa] = this.potongKata(t, batas(), opsi);`

```text
satu kata lebih lebar dari baris: potong per huruf
```

### KanvasCetak > susunBaris

Pada `if (baris.length || !token.some((t) => !t.spasi)) tutupBaris(true);`

```text
paragraf kosong atau hanya spasi tetap satu baris kosong (jarak antarparagraf dari Word atau textarea)
```

Pada `if (hasil.length === 1 && hasil[0].token.length === 0 && paragraf.length === 1) return [];`

```text
teks kosong sama sekali: nol baris
```

### KanvasCetak > ukur

Pada `ukur(isi: string | Segmen[], opsi: OpsiTeks): { lebar: number; tinggi: number; jumlahBaris: number } {`

```text
Ukuran teks bila digambar dengan opsi ini (tanpa menggambar).
```

### KanvasCetak > teks

Pada `teks(isi: string | Segmen[], opsi: OpsiTeks): number {`

```text
Menggambar teks dan mengembalikan tingginya. Tidak pernah memicu halaman baru.
```

### KanvasCetak > gambarBaris > geser

Pada `const geser = p.ukuran === opsi.ukuran ? 0 : this.ascender.get(p.font)! * (opsi.ukuran - p.ukuran);`

```text
segmen berukuran lain diluruskan pada garis dasar potongan berukuran dasar; ukuran dasar tidak bergeser
```

### KanvasCetak > gabungUkuran

Pada `private gabungUkuran(daftar: { teks: string; ukuran: number }[]): { teks: string; ukuran: number }[] {`

```text
Potongan berurutan berukuran sama digabung (untuk perekam).
```

### KanvasCetak > butir

Pada `private butir(b: BarisTeksCetak): { inden: number; penanda: string | null } {`

```text
Teks berbutir D2: butir inden 3 mm dengan "•", sub-butir inden 8 mm dengan "▪" (Carlito tidak punya "■").
```

### KanvasCetak > teksBerbutir

Pada `teksBerbutir(daftar: BarisTeksCetak[], opsi: OpsiTeks): number {`

```text
Menggambar teks berbutir, mengembalikan tinggi. Tanpa y: dimulai di kursor dan kursor turun.
```

### KanvasCetak > teksBerbutir > ke

Pada `let ke = 0;`

```text
indeks baris dihitung lintas butir; penanda hanya digambar bersama baris pertama butirnya
```

### KanvasCetak > teksMuat

Pada `teksMuat(isi: string, kotak: { x: number; y: number; w: number; h: number }, opsi: OpsiTeks & { ukuranMin: num`

```text
Teks yang harus muat di kotak: ukuran diturunkan 0,5 pt sampai paling banyak `baris` baris dan setinggi kotak,
tidak di bawah ukuranMin. Bila tetap tidak muat, baris berlebih dibuang dan diakhiri "…" (peringatan dicatat).
Isi diletakkan di tengah kotak secara vertikal.
```

### KanvasCetak > gayaDash

Pada `private gayaDash(g: GayaGaris): void {`

```text
---------- Garis, kotak, gambar ----------
```

### KanvasCetak > lingkaran

Pada `lingkaran(cx: number, cy: number, r: number, gaya: { isi: string }): void {`

```text
Lingkaran berisi warna (ikon sosial tata letak HKA).
```

### KanvasCetak > bentuk

Pada `bentuk(langkah: ({ ke: [number, number] } | { garis: [number, number] } | { kurva: [number, number, number, nu`

```text
Bidang tertutup berisi warna dari deret langkah: `ke` memulai, `garis` menarik garis lurus, `kurva` menarik kurva
Bezier kubik [kontrol1 x, y, kontrol2 x, y, ujung x, y]. Dipakai gelombang kaki tata letak HKA.
```

### KanvasCetak > gambar

Pada `gambar(`

```text
Gambar PNG/JPEG. Uint8Array harus lolos periksaGambar (diperiksa sekali per objek di sini juga); string harus
jalur di dalam src/aset-cetak. Objek yang sama ditanam sekali per PDF walau digambar di banyak halaman.
Ukuran: w saja atau h saja menjaga rasio; w dan h meregang; muat [w, h] memasukkan gambar ke kotak dengan rasio
tetap, diratakan `rata` (bawaan tengah) secara mendatar dan di tengah secara tegak.
```

### KanvasCetak > bukaGambar

Pada `private bukaGambar(data: Uint8Array): GambarTerbuka {`

```text
Gambar terbuka (periksaGambar sekali per objek), dipakai ulang di setiap halaman.
```

### KanvasCetak > ukuranGambar

Pada `ukuranGambar(isi: Uint8Array | string): { lebar: number; tinggi: number } {`

```text
Lebar dan tinggi piksel gambar seperti yang akan digambar `gambar` (sisi ditukar bila orientasi EXIF JPEG lebih
dari 4), tanpa menggambar. Dipakai tata letak untuk menyisakan ruang yang sama persis dengan gambarnya.
```

### KanvasCetak > stempelStatus

Pada `stempelStatus(teks: string): void {`

```text
Teks diagonal (mis. DRAF) di tengah setiap halaman sebagai lapisan paling depan (D3 §3.3).
```

### KanvasCetak > gambarStempel

Pada `this.doc.rotate(-35, { origin: [cx, cy] });`

```text
sudut negatif di sistem koordinat pdfkit (y ke bawah) = naik dari kiri bawah ke kanan atas
```

### KanvasCetak > selesai

Pada `async selesai(): Promise<Uint8Array> {`

```text
Menggambar lapisan depan dan stempel setiap halaman, menutup dokumen, dan mengembalikan isi PDF.
```

## src/lib/cetak/mesin/tabel.ts

### SelTabel

Pada `export type SelTabel = {`

```text
Tabel di atas KanvasCetak (D3 §3.10): sel gabung (span), latar, garis per sel, perataan mendatar dan tegak,
sel uang "Rp" kiri dan angka kanan (pola tab_cell generator D'Pro), zebra, baris total, dan kepala yang diulang di
setiap halaman. Baris tidak pernah terpotong: bila tidak muat di sisa halaman, seluruh baris pindah ke halaman
berikutnya. Jalan terakhir (tinjauan P09 temuan 3): baris yang lebih tinggi dari satu halaman penuh dipecah per baris
teks di setiap sel, dan sel yang isinya sudah habis kosong di lanjutannya. Bila satu baris teks pun tidak muat di
halaman kosong, GalatIsiTerlaluTinggi dilempar. Satuan pt. Kursor kanvas berada di bawah tabel setelah selesai.
```

### SelTabel > span

Pada `span?: number;`

```text
Jumlah kolom yang digabung, bawaan 1.
```

### SelTabel > garis

Pada `garis?: { warna: string; tebal: number } | null;`

```text
undefined = garisBawaan tabel; null = tanpa garis.
```

### SelTabel > pad

Pada `pad?: [number, number, number, number];`

```text
[atas, kanan, bawah, kiri] dalam pt, bawaan [2, 3, 2, 3].
```

### SelTabel > rpKiri

Pada `rpKiri?: boolean;`

```text
"Rp" rata kiri dan isi (angka) rata kanan di sel yang sama.
```

### SelTabel > tinggiBaris

Pada `tinggiBaris?: OpsiTeks["tinggiBaris"];`

```text
Tinggi baris teks, diteruskan ke OpsiTeks.
```

### DefTabel > kolom

Pada `kolom: number[];`

```text
Lebar tiap kolom dalam pt.
```

### DefTabel > ulangKepala

Pada `ulangKepala?: boolean;`

```text
Ulang kepala di halaman lanjutan, bawaan true.
```

### DefTabel > zebra

Pada `zebra?: string;`

```text
Latar baris data ganjil (kedua, keempat, ...) yang selnya tidak berlatar.
```

### DefTabel > barisTotal

Pada `barisTotal?: { latar: string; garisAtas: number };`

```text
Baris terakhir dianggap baris total: latar untuk sel tanpa latar dan garis atas setebal garisAtas selebar tabel.
```

### gambarBaris

Pada `function gambarBaris(k: KanvasCetak, def: DefTabel, b: BarisTerukur, gaya: GayaBaris, potongan?: { tinggi: num`

```text
Menggambar baris di kursor. Tanpa `potongan`: seluruh baris setinggi b.tinggi. Dengan `potongan`: sepotong baris
yang dipecah, setinggi `tinggi`, dan sel ke-i hanya menggambar baris teks rentang[i] dengan perataan atas.
```

### tinggiBarisSel

Pada `const tinggiBarisSel = (s: SelTerukur) => (s.jumlahBaris > 0 ? s.tinggiIsi / s.jumlahBaris : 0);`

```text
Tinggi satu baris teks sel (semua baris teks satu sel setinggi sama).
```

### gambarBarisTerpecah

Pada `function gambarBarisTerpecah(k: KanvasCetak, def: DefTabel, b: BarisTerukur, gaya: GayaBaris, kepala: BarisTer`

```text
Baris yang lebih tinggi dari satu halaman penuh: digambar sepotong demi sepotong mulai di kursor. Tiap potongan
memuat sebanyak mungkin baris teks utuh per sel di sisa halaman (pad atas dan bawah sel diulang), lalu pindah
halaman dan mengulang kepala. Potongan terakhir setinggi sisa isi terpanjang.
```

### gambarBarisTerpecah > baruPindah

Pada `let baruPindah = false;`

```text
true sesudah pindah halaman (dan kepala diulang). Bila tetap tidak ada kemajuan, pindah lagi tidak akan membantu:
kepala ditambah satu baris teks lebih tinggi dari area halaman (tinjauan P11 butir 3).
```

### gambarBarisTerpecah > gayaPotongan

Pada `const gayaPotongan = pertama ? gaya : { zebra: gaya.zebra, total: gaya.total && { latar: gaya.total.latar, gar`

```text
garis atas baris total hanya di potongan pertama; latarnya tetap di lanjutan
```

### gambarTabel

Pada `export function gambarTabel(k: KanvasCetak, def: DefTabel): void {`

```text
Menggambar tabel mulai di kursor kanvas, pindah halaman bila perlu, lalu kursor diletakkan di bawah tabel.
```

### gambarTabel > ruangPenuh

Pada `const ruangPenuh = k.tinggiArea - (kepala && ulang ? kepala.tinggi : 0);`

```text
baris yang tidak muat di halaman penuh (sesudah kepala yang diulang) dipecah; tinggi awalnya = satu baris teks
```

### gambarTabel

Pada `k.pastikanRuang((kepala?.tinggi ?? 0) + (baris[0] ? tinggiAwal(baris[0]) : 0));`

```text
kepala tidak boleh sendirian di dasar halaman: kepala dan baris pertama dipindah bersama
```

## src/lib/cetak/tataLetak/blok.ts

### MasukanTataLetak

Pada `export type MasukanTataLetak = {`

```text
Blok bersama tata letak cetak (D3 §3.10) di atas KanvasCetak: masukan tata letak, dekorasi gambar per slot, aliran
teks yang pindah halaman per baris, teks berbutir, format uang per tema, baris tagihan termin, dan pemecah baris
untuk isian kwitansi. Tata letak tidak pernah membaca basis data: semua masukan datang lewat MasukanTataLetak.
```

Pada `export type MasukanTataLetak = {`

```text
Satu permintaan render untuk fungsi tata letak (dispatcher renderDokumen milik P30 menyusunnya).
```

### MasukanTataLetak > judul

Pada `judul: string;`

```text
judul hasil D3 §3.1 langkah 8: dok.judul ?? template.judul ?? judul bawaan jenis
```

### MasukanTataLetak > tandaTangan

Pada `tandaTangan: boolean;`

```text
Tanda tangan diminta dan pengguna berhak (D3 §3.3 butir a dan c). Draf dan aset TANDA_TANGAN kosong diperiksa
tata letak sendiri (tandaTanganDipakai), jadi gambar tidak pernah dibubuhkan di draf.
```

### MasukanTataLetak > stempel

Pada `stempel?: string | null;`

```text
Teks stempel diagonal untuk dokumen bukan draf (mis. "CONTOH" di pratinjau template); kosong = tanpa stempel.
Dokumen draf selalu berstempel "DRAF" dan nilai ini diabaikan (stempel draf tidak bisa dimatikan).
```

### tandaTanganDipakai

Pada `export function tandaTanganDipakai(m: MasukanTataLetak): Uint8Array | null {`

```text
Gambar tanda tangan yang benar-benar dibubuhkan: diminta, bukan draf, dan kop punya asetnya.
```

### buatKanvas

Pada `export function buatKanvas(m: MasukanTataLetak, judulBerkas: string): KanvasCetak {`

```text
Kanvas baru dengan metadata, skala desain kertas, dan stempel draf.
```

### petaAsetBawaan

Pada `export function petaAsetBawaan(gaya: GayaEntitas | null): TemaCetak["aset"] {`

```text
Peta aset bawaan repo untuk satu gaya entitas (tanpa TANDA_TANGAN dan STEMPEL, yang hanya dari unggahan).
```

### gambarSlot

Pada `export function gambarSlot(k: KanvasCetak, m: MasukanTataLetak, slot: JenisAsetKop, kotak: Parameters<KanvasCe`

```text
Menggambar aset slot bila ada; mengembalikan ukuran tergambar atau null.
```

### tinggiGambarSlot

Pada `export function tinggiGambarSlot(k: KanvasCetak, m: MasukanTataLetak, slot: JenisAsetKop, w: number): number |`

```text
Tinggi gambar slot bila digambar selebar w (rasio asli, orientasi EXIF sama dengan `gambar`), tanpa menggambar.
null bila slot tanpa gambar; pemanggil memilih gambar atau teks dengan syarat yang sama (hasil !== null).
```

### angka

Pada `export const angka = (m: MasukanTataLetak, d: Desimal) => formatAngka(d, m.tema.gayaAngka, m.tema.desimal);`

```text
---------- Angka dan teks ----------
```

### persen

Pada `export const persen = (m: MasukanTataLetak, d: Desimal) => formatJumlah(d, m.tema.gayaAngka);`

```text
Persen tanpa nol di belakang: 11.00 jadi "11", 2.5 jadi "2,5" (TITIK).
```

### hurufJudul

Pada `export const hurufJudul = (s: string) => s.toLocaleLowerCase("id-ID").replace(/(^|\s)(\S)/g, (_, spasi: string`

```text
Huruf besar di awal tiap kata ("TAGIHAN TERMIN" jadi "Tagihan Termin").
```

### judulSama

Pada `export const judulSama = (judul: string, ...bawaan: string[]) => bawaan.some((b) => judul.trim().toLocaleUpper`

```text
Judul sama dengan judul bawaan gambar (tanpa beda huruf besar), D3 §3.1 "Judul gambar".
```

### satuBaris

Pada `export const satuBaris = (s: string | null | undefined) => (s ?? "").replace(/\s*\n\s*/g, " ").trim();`

```text
Kolom satu baris di cetak (nama pelanggan, event, tanggal event): baris baru dan spasi di sekitarnya dirapikan
menjadi satu spasi, supaya data dari luar formulir tidak mendorong blok atas melewati tabel dan kaki.
```

### kotaTanggal

Pada `` export const kotaTanggal = (m: MasukanTataLetak, d: Date) => (m.identitas.kota ? `${m.identitas.kota}, ${forma ``

```text
"{kota}, {tanggal panjang}", tanpa kota bila kosong.
```

### isiTokenRekening

Pada `export function isiTokenRekening(teks: string, i: IdentitasCetak): string {`

```text
Token rekening identitas; token kosong dibuang beserta spasi gandanya (D3 §3.7 blok bawah).
```

### berbutir

Pada `export const berbutir = (teks: string | null | undefined): BarisTeksCetak[] => uraiTeksBerbutir(teks);`

```text
Teks berbutir D2 dalam bentuk mesin.
```

### isiUraian

Pada `export function isiUraian(b: BarisCetak): string | BarisTeksCetak[] {`

```text
Isi sel uraian: nama, lalu deskripsi berbutir di bawahnya bila ada.
```

### barisDicetak

Pada `export function barisDicetak(m: MasukanTataLetak): BarisCetak[] {`

```text
Baris yang dicetak. Tagihan termin tanpa baris dari D2: satu baris dibangun dari konteksTermin (D3 §3.2), dengan
deskripsi butir posisi termin di kontrak.
```

### barisDicetak > deskripsi

Pada `` ...(kt.dibayarSebelumnya ? [`- Sudah dibayar (termin sebelumnya): ${rp(kt.dibayarSebelumnya)}`] : []), ``

```text
null: pengguna tanpa hak lihat uang muka dan penerimaan (dataCetakUntukPengguna)
```

### syaratDicetak

Pada `export function syaratDicetak(m: MasukanTataLetak): string | null {`

```text
Syarat pembayaran untuk cetak: penawaran bertermin mendapat "Skema pembayaran:" dan satu butir per termin
(D3 §3.2), tanpa mengubah data dokumen.
```

### teksUangMukaDipotong

Pada `export function teksUangMukaDipotong(m: MasukanTataLetak): string | null {`

```text
Daftar uang muka yang dipotong faktur (D3 §3.2).
```

### jarak

Pada `export function jarak(k: KanvasCetak, tinggi: number): void {`

```text
---------- Aliran teks ----------
```

Pada `export function jarak(k: KanvasCetak, tinggi: number): void {`

```text
Turunkan kursor sejauh `tinggi` pt (jarak antarblok); tidak memicu halaman baru.
```

### ruangUtuh

Pada `export function ruangUtuh(k: KanvasCetak, tinggi: number): void {`

```text
Blok yang tidak boleh terpotong (blok tanda tangan, kotak Nb): pindah halaman bila tidak muat di sisa halaman. Bila
tetap tidak muat di halaman kosong, GalatIsiTerlaluTinggi dilempar supaya isi tidak menimpa kaki diam-diam.
```

### alirTeks

Pada `export function alirTeks(k: KanvasCetak, isi: string | Segmen[], opsi: Omit<OpsiTeks, "y" | "rentang">): void `

```text
Teks mengalir di kursor dan pindah halaman per baris bila tidak muat. Satu baris yang lebih tinggi dari area
halaman kosong melempar GalatIsiTerlaluTinggi.
```

### alirBerbutir

Pada `export function alirBerbutir(k: KanvasCetak, daftar: BarisTeksCetak[], opsi: Omit<OpsiTeks, "y" | "rentang">):`

```text
Teks berbutir mengalir: tiap butir dijaga utuh bila muat, butir yang lebih tinggi dari sisa dipecah per baris.
```

### prefiksTerpanjang

Pada `function prefiksTerpanjang(huruf: string[], muat: (s: string) => boolean, minimal = 0): number {`

```text
Prefiks terpanjang (dalam titik kode) yang lolos `muat`; paling sedikit `minimal` titik kode. Pencarian biner.
```

### pecahBaris

Pada `export function pecahBaris(k: KanvasCetak, teks: string, opsi: OpsiPecah, batas = Infinity): string[] {`

```text
Pecah teks menjadi baris selebar `lebar` dengan pengukur kanvas (kata utuh; kata yang lebih lebar dari baris
dipotong per huruf dengan pencarian biner). "\n" memaksa baris baru. Dipakai isian kwitansi yang barisnya punya
posisi tetap. `batas` menghentikan pemecahan begitu baris melebihi jumlah itu (hasil berisi batas + 1 baris), jadi
teks sangat panjang tidak diukur seluruhnya. Satu huruf yang lebih lebar dari kolom tetap dijadikan satu baris
(selalu maju), dengan peringatan.
```

### pecahBaris > muat

Pada `const muat = (s: string) => k.ukur(s, { x: 0, ...opsi, lebar: 1e6 }).lebar <= opsi.lebar + 0.01;`

```text
diukur sebagai satu baris (lebar tak terbatas), lalu dibandingkan dengan lebar kolom
```

### pecahBaris

Pada `for (const paragraf of teks.replace(/\s+$/, "").split("\n")) {`

```text
paragraf kosong di ujung teks tidak menambah baris, jadi dibuang sebelum dipecah
```

### pecahBaris > huruf

Pada `let huruf = Array.from(kataIni);`

```text
kata yang lebih lebar dari satu baris dipotong per huruf (titik kode, jadi pasangan surrogate tidak terbelah)
```

### pecahBaris

Pada `if (!penuh()) while (hasil.length > 1 && hasil[hasil.length - 1] === "") hasil.pop();`

```text
Baris kosong di ujung hanya dibuang bila pemecahan selesai. Bila berhenti karena batas, sisa teks sesudah baris
kosong itu belum masuk hasil, jadi panjang hasil harus tetap melebihi batas supaya pemanggil memotong dengan "…".
```

### isiSlotBaris

Pada `export function isiSlotBaris(k: KanvasCetak, teks: string, slot: number | ((ukuran: number) => number), opsi: `

```text
Isi teks ke sejumlah slot baris berposisi tetap: ukuran turun 0,5 pt sampai `ukuranMin`; bila tetap lebih banyak
dari slot, baris terakhir dipotong dengan "…" dan peringatan "teks terpotong" dicatat (D3 §3.7). `slot` boleh
fungsi ukuran huruf (jumlah baris yang muat di tinggi tertentu). Pemotongan mulai dari baris slot terakhir (yang
sudah muat) ditambah baris sesudahnya, jadi kerjanya tidak bergantung pada panjang teks.
```

### teksKotak

Pada `export function teksKotak(k: KanvasCetak, teks: string, kotak: { x: number; y: number; w: number; h: number },`

```text
Satu baris teks di tengah kotak secara tegak: ukuran turun sampai `ukuranMin`, lalu dipotong per huruf dengan "…"
dan peringatan "teks terpotong" (nomor, nominal, judul kwitansi). Kata panjang tanpa spasi tetap terbaca awalnya.
```

## src/lib/cetak/tataLetak/dproInvoice.ts

### DPRO_INVOICE

Pada `export const DPRO_INVOICE = {`

```text
Invoice bertabel D'Pro A4, A5, dan A5 landscape (D3 §3.6, spec/10 §5.1), setia dengan build_invoice di
dpro-docgen/dpro_docs.py. Koordinat dalam piksel frame Figma lebar 2480; A5 potret = desain A4 dikali skala
1748/2480 (k.skala). Jarak "pt" yang di generator ditulis langsung dalam pt (mis. after=2) tidak diskalakan, sama
dengan generator. Baris Discount, PPN, Uang Muka, Pembayaran Diterima, Retur, dan Sisa Tagihan hanya muncul bila
nilainya bukan nol, jadi data contoh menghasilkan tiga baris ringkasan Figma.
```

### TINGGI_TTD_MM

Pada `const TINGGI_TTD_MM = { biasa: 26.46, lanskap: 14.11 };`

```text
Tinggi gambar tanda tangan: 26,46 mm × skala (A4/A5) atau 14,11 mm (A5 landscape), rasio dijaga.
```

### lapisanDpro

Pada `export function lapisanDpro(m: MasukanTataLetak, watermark: { x: number; y: number; w: number; h: number }) {`

```text
Dekorasi D'Pro per halaman: watermark di belakang, kop dan kaki di depan (selebar kertas, menempel tepi).
```

### judulInvoice

Pada `function judulInvoice(k: KanvasCetak, m: MasukanTataLetak, x: number, y: number, lebar: number, ukurSaja = fal`

```text
Judul invoice di (x, y) selebar `lebar`, tanpa menggerakkan kursor: gambar JUDUL_INVOICE (lebar 327 px, tengah)
bila judulnya INVOICE dan gambarnya ada; selain itu teks Carlito Bold warnaUtama 18 pt × skala, jarak huruf 1 pt.
```

### labelNomorInvoice

Pada `` export const labelNomorInvoice = (judul: string) => (judulSama(judul, "INVOICE") ? "Invoice No." : `No. ${huru ``

```text
Label nomor: "Invoice No." bila judulnya INVOICE, selain itu "No. {judul huruf judul}" (D3 §3.6 butir 2).
```

### renderDproInvoice

Pada `if (p.judulTerpisah) {`

```text
1. Judul terpisah (A4/A5), jarak bawah 62 px
```

Pada `{`

```text
2. ISSUED TO | (judul A5L) | nomor dan tanggal
```

### renderDproInvoice > hTengah

Pada `let hTengah = 0;`

```text
A5L: judul di kolom tengah, rata tengah secara tegak (cell_style bawaan generator)
```

### renderDproInvoice

Pada `{`

```text
4-5. Tabel rincian dan ringkasan
```

Pada `{`

```text
6. Terbilang dari total, label dan isi tidak dipisah halaman
```

Pada `{`

```text
7. Blok bawah tak terpotong: metode pembayaran | salam, tanda tangan, nama
```

### renderDproInvoice > catatan

Pada `const catatan = [teksUangMukaDipotong(m), syaratDicetak(m), dok.surat.catatan].filter((t): t is string => !!t?`

```text
8. Catatan tambahan di bawah blok (tidak ada di Figma; hanya bila diisi)
```

## src/lib/cetak/tataLetak/dproProposal.ts

### DPRO_PROPOSAL

Pada `export const DPRO_PROPOSAL = {`

```text
Proposal pengajuan anggaran D'Pro A4 dua halaman (D3 §3.6, spec/10 §5.2), setia dengan build_proposal di
dpro-docgen/dpro_docs.py. Halaman 1: nomor, tanggal, tujuan, event, pembuka, tabel anggaran 9 kolom dengan baris
total, dan tabel Diajukan/Disetujui. Halaman 2 (selalu halaman baru): penutup, salam dan tanda tangan, kotak Nb.
MANAGEMENT FEE, PPN, syarat pembayaran, dan catatan hanya muncul bila diisi, jadi data contoh sama dengan Figma.
```

### renderDproProposal > mA4

Pada `const mA4: MasukanTataLetak = { ...m, ukuran: "A4" };`

```text
proposal hanya A4 (UKURAN_SAH); ukuran lain tetap digambar A4
```

### renderDproProposal

Pada `k.teks([{ teks: "NO: " }, { teks: dok.nomorTampil, tebal: true }], { x: x0, lebar, ukuran: B, warna: tinta, ra`

```text
---------- Halaman 1 ----------
```

### renderDproProposal > kolom

Pada `const kolom = P.kolom.map(px);`

```text
Tabel anggaran
```

### renderDproProposal

Pada `{`

```text
Diajukan Oleh | Disetujui Oleh, tepat di bawah tabel, tidak terpotong
```

Pada `k.lanjutHalaman();`

```text
---------- Halaman 2 ----------
```

Pada `if (ttd) k.gambar(ttd, { x, y, muat: [w, ruang] }, "TANDA_TANGAN");`

```text
tanda tangan setinggi paling banyak ruang ini, rasio dijaga
```

### renderDproProposal > tambahan

Pada `const tambahan = [syaratDicetak(m), dok.surat.catatan].filter((t): t is string => !!t?.trim());`

```text
Tambahan di luar Figma, hanya bila diisi: syarat pembayaran (dengan skema termin) dan catatan
```

### kotakNb

Pada `function kotakNb(k: KanvasCetak, m: MasukanTataLetak, x0: number): void {`

```text
Kotak Nb (satu sel bergaris, rata kiri): kontak dan rekening dengan nomor gantung.
```

## src/lib/cetak/tataLetak/hkaBermerek.ts

### GARIS_TABEL

Pada `const GARIS_TABEL = "#C9D3DE";`

```text
Tata letak bermerek HKA (branded, spec/02 §12): kepala tengah, judul dengan tabel meta bergaris bawah, KEPADA dan
PEMBAYARAN KE dua kolom, tabel item berkepala aksen, TOTAL TAGIHAN, catatan bank, rekening, syarat, catatan, tanda
tangan, dan kaki bergelombang. Judul memakai warnaUtama kop (HKA tetap #1f3550, sama dengan bawaan kop generik).
```

### renderHkaBermerek

Pada `{`

```text
Judul (kiri) dan meta (kanan 27 + 50 mm), garis bawah navy 1,4 pt
```

Pada `{`

```text
KEPADA | PEMBAYARAN KE
```

### renderHkaBermerek > grid

Pada `const grid = { warna: GARIS_TABEL, tebal: 0.6 };`

```text
Tabel item: kepala aksen, grid 0,6 pt
```

### renderHkaBermerek > r

Pada `const r = ringkasanHka(m);`

```text
TOTAL TAGIHAN rata kanan (42 + 46 mm)
```

### renderHkaBermerek

Pada `if (i.catatanBank?.trim()) paragrafHka(h, i.catatanBank.trim(), 9.5, { warna: ABU.teks });`

```text
Catatan bank, rekening, syarat
```

## src/lib/cetak/tataLetak/hkaEvent.ts

### GRID

Pada `const GRID = { warna: "#9AA3AD", tebal: 0.4 };`

```text
Tampilan event HKA (spec/02 §16, D3 §3.8) untuk penawaran dan faktur mode event bertata letak HKA_*: rinci (satu
halaman detail dengan terbilang, metode pembayaran, stempel, tanda tangan), ringkas (faktur: halaman ringkas paket
lalu halaman RAB; penawaran: halaman RAB saja). Tata letak kop hanya menentukan warna, kepala tengah, dan kaki:
kaki bergelombang hanya bila kop bermerek atau surat dan punya ikon sosial atau alamat kaki.
```

### stempelDipakai

Pada `const stempelDipakai = (m: MasukanTataLetak) => (m.dok.jenis === "faktur" && m.tandaTangan && !m.dok.draf ? (m`

```text
Stempel/e-meterai: hanya faktur bukan draf, dengan izin dan permintaan yang sama dengan tanda tangan (D3 §3.3).
```

### tabelEvent

Pada `function tabelEvent(h: Hka, rab: boolean): void {`

```text
Tabel event (event_table): baris judul bagian setiap kali bagian berganti. RAB memakai kepala huruf besar.
```

### totalEvent

Pada `function totalEvent(h: Hka, denganBayar: boolean): void {`

```text
Tabel total event (totals_table): GRAND TOTAL, lalu Total Terbayar dan Sisa Tagihan faktur bila sudah dibayar.
```

### barisRekening

Pada `function barisRekening(h: Hka, x: number, lebar: number, y: number, ukuran: number, rata: "kiri" | "tengah", g`

```text
Baris rekening event (bank_lines): baris berisi 6 digit atau lebih dicetak tebal ukuran + 2.
```

### ttdEvent

Pada `function ttdEvent(h: Hka, x: number, lebar: number, y: number, salam: string, denganPenerbit: boolean, gambar:`

```text
Tanda tangan event (signature_col): salam tebal, nama penerbit huruf besar (bila diminta), gambar 22 mm atau ruang
18 mm, nama bergaris bawah tebal, jabatan. Mengembalikan tingginya; `gambar` false hanya mengukur.
```

### blokTtdEvent

Pada `function blokTtdEvent(h: Hka, sisi: "kiri" | "kanan", lebarMm: number, salam: string, denganPenerbit: boolean)`

```text
Tanda tangan event di kolom (kiri atau kanan) yang tidak terpotong.
```

### bagianButir

Pada `function bagianButir(h: Hka, judul: string, teks: string | null | undefined): void {`

```text
Judul bagian dan butir (SYARAT PEMBAYARAN, CATATAN).
```

### rinci

Pada `function rinci(h: Hka): void {`

```text
Tampilan rinci (detail_story).
```

Pada `{`

```text
Blok bawah tiga kolom 38% | 20% | 42%, tidak terpotong
```

Pada `bagianButir(h, "SYARAT PEMBAYARAN", syaratHka(m));`

```text
syarat juga untuk penawaran supaya skema termin tercetak (D3 §3.8, menutup celah HKA spec/02 §7.7)
```

### rab

Pada `function rab(h: Hka, lampiran: boolean): void {`

```text
Halaman RAB (rab_story). `lampiran` false = penawaran ringkas (RAB saja, dengan baris nomor dan syarat).
```

### ringkas

Pada `function ringkas(h: Hka): void {`

```text
Halaman ringkas faktur (summary_story), lalu halaman RAB.
```

### ringkas > paket

Pada `const paket: [string, Desimal, boolean][] = [[satuBaris(dok.event.namaEvent) || satuBaris(dok.surat.perihal) |`

```text
Tabel ringkas paket
```

### ringkas

Pada `{`

```text
Termasuk (kiri) | jatuh tempo dan rekening (kanan)
```

### renderHkaEvent

Pada `export async function renderHkaEvent(m: MasukanTataLetak, judulBerkas: string, tampilan: TampilanEventCetak, t`

```text
Tampilan event HKA. `tataLetakKop` = tata letak HKA template (menentukan kaki bergelombang). Penawaran ringkas
hanya halaman RAB; faktur ringkas halaman ringkas lalu RAB; rinci satu tampilan detail.
```

## src/lib/cetak/tataLetak/hkaMinimal.ts

### renderHkaMinimal

Pada `export async function renderHkaMinimal(m: MasukanTataLetak, judulBerkas: string): Promise<Uint8Array> {`

```text
Tata letak minimal HKA (spec/02 §14): monokrom warna aksen kop, logo kiri dan merek kanan, judul berspasi huruf besar,
meta KEPADA/TANGGAL, tabel URAIAN/QTY/SATUAN/JUMLAH tanpa harga satuan, TOTAL TAGIHAN, BAYAR KE, syarat, catatan,
tanda tangan hanya bila kop punya nama penanda tangan atau gambar tanda tangan, garis penutup tebal, kaki teks.
```

Pada `h.tinta = h.aksen || "#111111";`

```text
spec/02 §14: warna tinta minimal = warna aksen kop (cadangan #111111). Teks kaki di dekorasi tidak memakai
h.tinta (dekorasiHka memakai ABU.label), jadi perubahan sesudah mulaiHka ini hanya berlaku untuk isi dokumen.
```

Pada `{`

```text
Kepala dua kolom: logo (atau nama) kiri, merek dan teks kepala kanan, rata tengah tegak
```

### renderHkaMinimal > meta

Pada `const meta: [string, string][] = [`

```text
Meta (52 mm + sisa)
```

### renderHkaMinimal > pad

Pada `const pad: [number, number, number, number] = [9, 4, 12, 4];`

```text
Tabel item: garis atas kepala 0,8, bawah kepala 2, bawah baris terakhir 0,8
```

### renderHkaMinimal

Pada `{`

```text
Ringkasan (52 + 36 mm): garis 2 pt di atas TOTAL TAGIHAN dan di bawah baris terakhir
```

Pada `if (!kw) {`

```text
BAYAR KE
```

### renderHkaMinimal > judulBayar

Pada `const judulBayar = berspasi("BAYAR KE:");`

```text
Judul, jarak 2 mm, dan baris rekening diukur bersama lalu pindah halaman utuh (judul tidak tertinggal sendirian)
```

### renderHkaMinimal

Pada `if (i.penandaTangan?.trim() || tandaTanganDipakai(m)) {`

```text
Tanda tangan hanya bila kop punya penanda tangan atau gambarnya dibubuhkan
```

## src/lib/cetak/tataLetak/hkaStandar.ts

### SPASI_HKA

Pada `export const SPASI_HKA = 1.35;`

```text
Tata letak generik HKA (D3 §3.8, spec/02 §11-§15) dan blok bersamanya. Geometri, ukuran huruf, dan urutan blok
mengikuti generator HKA (ReportLab, Helvetica) apa adanya di atas KanvasCetak, dengan Carlito pada ukuran pt yang
sama dan label berbahasa Indonesia. Kertas selalu A4, margin kiri dan kanan 18 mm, atas 12 mm, bawah 18 mm (30 mm
bila ada ikon sosial, 42 mm untuk kaki bergelombang yang berisi ikon atau alamat kaki). Blok bersama di berkas ini
dipakai tata letak bermerek, surat, minimal, dan tampilan event.
```

Pada `export const SPASI_HKA = 1.35;`

```text
Jarak baris paragraf HKA: ukuran × 1,35 (P() generator).
```

### ASCENDER

Pada `const ASCENDER = 1950 / 2048;`

```text
Ascender Carlito (hhea 1950/2048): jarak puncak kotak baris ke garis dasar per pt ukuran huruf.
```

### tint

Pada `export function tint(hex: string, jumlah: number): string {`

```text
Campur warna HEX ke putih sebanyak `jumlah` (0,85 = sangat muda), seperti tint() generator HKA.
```

### berspasi

Pada `export const berspasi = (t: string) =>`

```text
Huruf dipisah satu spasi, antarkata tiga spasi tak putus: "INVOICE" jadi "I N V O I C E" (spaced() HKA).
```

### Hka > x0

Pada `x0: number;`

```text
tepi kiri dan lebar isi (174 mm) dalam pt
```

### OpsiDekorasi > gelombang

Pada `gelombang: boolean;`

```text
gelombang kaki warna aksen dengan alamat kaki (bermerek, surat)
```

### OpsiDekorasi > ikon

Pada `ikon: boolean;`

```text
ikon sosial di kiri bawah (dokumen biasa; tampilan event hanya bila kaki bergelombang)
```

### ikonSosial

Pada `export function ikonSosial(m: MasukanTataLetak): Ikon[] {`

```text
Ikon sosial berurutan: IG (Instagram), @ (email), f (Facebook), T (telepon), hanya yang terisi.
```

### o

Pada `export function o(h: Hka, ukuran: number, lain: Partial<OpsiTeks> = {}): OpsiTeks {`

```text
Opsi teks HKA: jarak baris 1,35 × ukuran.
```

### mulaiHka

Pada `export function mulaiHka(m: MasukanTataLetak, judulBerkas: string, d: OpsiDekorasi): Hka {`

```text
Kanvas HKA: A4, area isi, dan dekorasi setiap halaman (watermark logo 22%, ikon sosial, gelombang dan alamat kaki,
atau teks kaki). Halaman pertama sudah dibuat dan kursor di atas area isi.
```

### mulaiHka > bawah

Pada `const bawah = d.gelombang ? (deko ? 42 : 22) : ikon.length ? 30 : 18;`

```text
bawah 30 mm bila ada ikon sosial tanpa gelombang (D3 §3.8: ikon HKA menimpa isi di margin 18 mm);
gelombang tanpa ikon dan alamat tetap 19 mm tingginya, jadi margin 22 mm supaya isi tidak tertutup
```

### dekorasiHka

Pada `function dekorasiHka(k: KanvasCetak, h: Hka, d: OpsiDekorasi, ikon: Ikon[]): void {`

```text
Dekorasi halaman HKA (page_deco, spec/02 §11.4), digambar di lapisan belakang setiap halaman.
```

### dekorasiHka > dariBawah

Pada `const dariBawah = (v: number) => T - v;`

```text
y dari bawah kertas seperti ReportLab, diubah ke koordinat kanvas
```

### merekEksplisit

Pada `const merekEksplisit = (m: MasukanTataLetak) => m.identitas.judulMerek !== m.identitas.nama;`

```text
Judul merek diisi sendiri (bukan cadangan nama perusahaan).
```

### kepalaTengah

Pada `export function kepalaTengah(h: Hka): void {`

```text
Kepala tengah (centered_header, spec/02 §11.5): logo 22 mm, judul merek, teks kepala.
```

### LABEL_NOMOR_HKA

Pada `export const LABEL_NOMOR_HKA: Record<JenisCetak, string> = {`

```text
---------- Label dan angka ----------
```

### MAKS_BARIS_ALAMAT

Pada `export const MAKS_BARIS_ALAMAT = 6;`

```text
Batas baris alamat pelanggan di blok KEPADA (textarea 500 karakter, baris baru disimpan apa adanya).
```

### alamatHka

Pada `export function alamatHka(h: Hka, alamat: string | null | undefined): string | null {`

```text
Alamat pelanggan paling banyak MAKS_BARIS_ALAMAT baris. Sisanya dibuang, baris terakhir ditutup "…", dan peringatan
"teks terpotong" dicatat, supaya blok KEPADA yang digambar ber-y tetap tidak meluap keluar kertas.
```

### penerimaHka

Pada `export const penerimaHka = (m: MasukanTataLetak, kw: boolean) => satuBaris(kw ? (m.dok.kwitansi?.terimaDari ??`

```text
Nama penerima kwitansi (terima dari) atau nama pelanggan, selalu satu baris.
```

### barisLabelHka

Pada `export function barisLabelHka(`

```text
Baris label dan nilai berposisi tetap (rekening): tinggi seluruh baris diukur dulu, lalu pindah halaman bila tidak
muat (ruangUtuh), supaya tidak turun ke kaki halaman. `awalan` (mis. judul "BAYAR KE:" beserta jaraknya) ikut
diukur dan digambar sesudah pindah halaman, supaya judul tidak tertinggal sendirian di halaman sebelumnya.
```

### rpHka

Pada `export const rpHka = (m: MasukanTataLetak, d: Desimal, awalan = "Rp ") => formatRupiah(d, m.tema.gayaAngka, m.`

```text
Rupiah dengan awalan pilihan ("Rp ", "Rp. ", "Rp.", atau "").
```

### qtyBaris

Pada `export function qtyBaris(m: MasukanTataLetak, b: BarisCetak, denganSatuan = false): string {`

```text
Jumlah baris; frekuensi selain 1 ditulis sesudahnya supaya jumlah × harga tetap terbaca.
```

### namaPenerbit

Pada `export const namaPenerbit = (m: MasukanTataLetak) => (m.identitas.namaLegal || m.identitas.nama).toLocaleUpper`

```text
Nama penerbit huruf besar di blok tanda tangan: nama legal (cadangan nama perusahaan).
```

### ringkasanHka

Pada `export function ringkasanHka(m: MasukanTataLetak): { rinci: BarisTotalHka[]; total: Desimal; tambahan: BarisTo`

```text
Baris ringkasan (totals_rows HKA dengan penyesuaian D3 §3.8): Subtotal, Diskon (bila ada), Management Fee (bila
ada; HKA hanya mencetaknya di event, tetapi tanpa baris ini Total tidak sama dengan jumlah barisnya), PPN (bila
tidak 0), lalu Total, dan baris tambahan faktur (Uang muka, Pembayaran diterima, Retur, Sisa tagihan, D3 §3.2).
```

### nilaiTotal

Pada `` export const nilaiTotal = (m: MasukanTataLetak, b: BarisTotalHka, awalan = "Rp ") => (b.kurang ? `- ${rpHka(m, ``

```text
Nilai baris total: "- Rp ..." untuk pengurang.
```

### rekeningHka

Pada `export function rekeningHka(m: MasukanTataLetak): [string, string][] | null {`

```text
Rekening penerbit (entity_bank): null bila dokumen punya info bank sendiri.
```

### teksRekeningHka

Pada `export function teksRekeningHka(m: MasukanTataLetak): string {`

```text
Baris rekening sebagai teks: info bank dokumen, atau bank, nomor, dan "a.n. pemilik" (yang kosong dibuang).
```

### syaratHka

Pada `export function syaratHka(m: MasukanTataLetak): string | null {`

```text
Syarat pembayaran cetak (skema termin penawaran) ditambah daftar uang muka yang dipotong faktur.
```

### butirHka

Pada `export function butirHka(h: Hka, teks: string | null | undefined, ukuran: number, warna: string, lain: Partial`

```text
Teks berbutir mengalir di kursor selebar isi (atau kolom).
```

### paragrafHka

Pada `export function paragrafHka(h: Hka, teks: string | Segmen[], ukuran: number, lain: Partial<OpsiTeks> = {}): vo`

```text
Paragraf biasa yang mengalir antarhalaman.
```

### tanggalKeduaHka

Pada `export function tanggalKeduaHka(m: MasukanTataLetak, labelKwitansi: string): { label: string; nilai: string } `

```text
Tanggal kedua dan labelnya untuk meta: Berlaku sampai, Jatuh tempo, atau tanggal bayar kwitansi.
```

### uraianKwitansiHka

Pada `export function uraianKwitansiHka(m: MasukanTataLetak): string {`

```text
Uraian kwitansi: keperluan, atau "Pembayaran {dokumen}".
```

### jumlahKwitansiHka

Pada `export const jumlahKwitansiHka = (m: MasukanTataLetak) => m.dok.kwitansi?.jumlah ?? m.dok.ringkasan.total;`

```text
Jumlah kwitansi (jumlah diterima termasuk potongan pajak, D2 §6.3), atau total dokumen bila tanpa data kwitansi.
```

### catatanPotonganHka

Pada `export function catatanPotonganHka(h: Hka, ukuran = 9): void {`

```text
Catatan potongan PPh 23 di bawah nominal kwitansi (D3 §3.2).
```

### tandaTanganHka

Pada `export function tandaTanganHka(h: Hka): void {`

```text
---------- Tanda tangan ----------
```

Pada `export function tandaTanganHka(h: Hka): void {`

```text
Blok tanda tangan HKA (signature_block, spec/02 §11.3) di kolom kanan 62 mm: salam, nama penerbit huruf besar,
gambar 22 mm atau ruang 18 mm, nama bergaris bawah, jabatan. Tidak terpotong antarhalaman.
```

### sel

Pada `export function sel(h: Hka, isi: SelTabel["isi"], ukuran: number, lain: Partial<SelTabel> = {}): SelTabel {`

```text
---------- Tabel bantu ----------
```

Pada `export function sel(h: Hka, isi: SelTabel["isi"], ukuran: number, lain: Partial<SelTabel> = {}): SelTabel {`

```text
Sel tabel HKA dengan bawaan ukuran dan warna tinta.
```

### garisSisi

Pada `export function garisSisi(warna: string, tebal: number, sisi: ("atas" | "bawah" | "kiri" | "kanan")[]): SelTab`

```text
Garis sel hanya di sisi tertentu. Tipe garis sel mesin hanya { warna, tebal }; kotak() kanvas yang menggambarnya
menerima `sisi` juga, jadi objek ini diteruskan apa adanya.
```

### uraianBaris

Pada `export function uraianBaris(b: BarisCetak, denganNama: boolean): SelTabel["isi"] {`

```text
Isi sel uraian: nama (opsional tebal) lalu deskripsi berbutir.
```

### tabelTotalKanan

Pada `export function tabelTotalKanan(h: Hka, kolom: [number, number], baris: BarisTabel[], garis?: { warna: string;`

```text
Tabel ringkasan rata kanan: label | nilai.
```

### renderHkaStandar

Pada `export async function renderHkaStandar(m: MasukanTataLetak, judulBerkas: string): Promise<Uint8Array> {`

```text
---------- Tata letak standar (spec/02 §15) ----------
```

Pada `export async function renderHkaStandar(m: MasukanTataLetak, judulBerkas: string): Promise<Uint8Array> {`

```text
Tata letak standar: kepala tiga kolom (logo bila tampilLogo, identitas penerbit, judul dan nomor), pelanggan dan
meta, tabel item, ringkasan, syarat, rekening, catatan, tanda tangan, kaki teks. Kolom diskon baris HKA tidak ada
karena baris Produksia tidak menyimpan diskon per baris; lebarnya masuk ke kolom uraian.
```

Pada `{`

```text
1. Kepala tiga kolom, garis bawah aksen 1,2 pt
```

Pada `{`

```text
2. Pelanggan (kiri) dan meta (kanan 28 + 42 mm)
```

### renderHkaStandar > garisBaris

Pada `const garisBaris = garisSisi(ABU.garisTipis, 0.4, ["bawah"]);`

```text
3. Tabel item
```

### renderHkaStandar

Pada `if (kw) {`

```text
4. Ringkasan, syarat, rekening (kwitansi: metode pembayaran)
```

Pada `if (berbutir(dok.surat.catatan).length) {`

```text
5. Catatan
```

Pada `jarak(k, mm(6));`

```text
6. Tanda tangan
```

## src/lib/cetak/tataLetak/hkaSurat.ts

### GARIS

Pada `const GARIS = { warna: "#222222", tebal: 0.8 };`

```text
Tata letak surat / SPH HKA (letter, spec/02 §13): kepala tengah, kota dan tanggal, Nomor, Lampiran, Perihal,
Kepada, pembuka, tabel spesifikasi dengan baris total di dalamnya, catatan kiri dan kanan berbingkai, syarat,
penutup, tanda tangan, kaki bergelombang. Tetap tanpa blok rekening (perilaku HKA, D3 §3.8).
```

### renderHkaSurat > kepada

Pada `const kepada = [satuBaris(dok.kepada.up), kw ? satuBaris(dok.kwitansi?.terimaDari ?? dok.kepada.nama) : satuBa`

```text
Nomor, Lampiran, Perihal, Kepada (34 mm + sisa)
```

### renderHkaSurat > pad

Pada `const pad: [number, number, number, number] = [5, 5, 5, 5];`

```text
Tabel: grid #222 0,8 pt, kepala tengah 10, baris total di dalam tabel
```

### renderHkaSurat > kepala

Pada `const kepala = (isi: string) => sel(h, isi, 10, { font: "B", rata: "tengah", pad: [5, 1.5, 5, 1.5] });`

```text
kepala dengan pad samping kecil supaya "Satuan" muat di kolom 13 mm
```

### renderHkaSurat > kiri

Pada `const kiri = berbutir(dok.surat.catatan);`

```text
Catatan kiri dan kanan berbingkai
```

## src/lib/cetak/tataLetak/index.ts

### PilihanTataLetak

Pada `export type PilihanTataLetak = {`

```text
Dispatcher tata letak (D3 §1.6): memilih fungsi tata letak dari pilihan kop dan template. Tidak membaca basis
data; penyaji (src/lib/cetak/index.ts) atau uji menyiapkan MasukanTataLetak lengkap.
```

### PilihanTataLetak > tampilanEvent

Pada `tampilanEvent: TampilanEventCetak | null;`

```text
tampilan event HKA untuk penawaran dan faktur mode event bertata letak HKA_*; null = tata letak biasa
```

### PilihanTataLetak > judulBerkas

Pada `judulBerkas: string;`

```text
judul berkas untuk metadata PDF tata letak HKA ("Penawaran", "Invoice", ...)
```

## src/lib/cetak/tataLetak/kwitansiEntitas.ts

### Isi

Pada `type Isi = "TERIMA_DARI" | "TERBILANG" | "KEPERLUAN" | null;`

```text
Kwitansi dan invoice tulisan per entitas (D3 §3.7, spec/10 §5.3), setia dengan build di
dpro-docgen/kwitansi.py. Semua posisi dalam piksel frame lebar 2480; tinggi frame H = 1748 (A5 landscape) atau
3508 (A4). Posisi isi sama untuk kedua ukuran, hanya dekorasi yang menempel bawah bergeser H - tinggi. Isian
mengalir ke baris berposisi tetap: bila tidak muat, ukuran turun sampai 6 pt lalu baris terakhir dipotong dengan
peringatan "teks terpotong". Jenis faktur dan tagihan termin dicetak sebagai invoice tulisan.
```

### PARAMETER_KWITANSI > TAPUSSA > gambar

Pada `{ slot: "JUDUL_KWITANSI", x: 1867, y: () => 366, w: 383, h: 76, belakang: false, hanyaHal1: true },`

```text
mode invoice: JUDUL_INVOICE
```

### PARAMETER_KWITANSI > BONANOVA > gambar

Pada `{ slot: "WATERMARK", x: 2084, y: () => 0, w: 396, h: 1747, belakang: true },`

```text
A4 memakai { x: 1925, y: H - 2450, w: 555, h: 2450 } (lihat posisiGambar)
```

### LAMPIRAN_SAHARA

Pada `const LAMPIRAN_SAHARA = { jarakAtas: 400, judul: 52, jarakJudul: 50, x: 170, kolom: [130, 900, 160, 200, 360, `

```text
Lampiran item Sahara (DG:kwitansi.py tambah_lampiran_item).
```

### LEBAR_JUDUL_TEKS

Pada `const LEBAR_JUDUL_TEKS = 500;`

```text
Lebar gambar judul Nawasena yang lebarnya mengikuti rasio, bila gambarnya tidak ada (judul teks).
```

### POLA_GARIS

Pada `const POLA_GARIS = { titik: [0.5, 1.5], putus: [3, 1.5] } as const satisfies Record<string, [number, number]>;`

```text
Pola garis isian D3 §3.7 dalam pt (panjang, jarak), tidak bergantung tebal garis.
```

### BARIS_KEPERLUAN_INVOICE

Pada `const BARIS_KEPERLUAN_INVOICE = 2;`

```text
Gabungan nama baris untuk keperluan invoice tulisan paling banyak sekian baris di ukuran isian (D3 §3.7).
```

### modeInvoiceTulisan

Pada `export const modeInvoiceTulisan = (m: MasukanTataLetak) => m.dok.jenis === "faktur" || m.dok.jenis === "tagiha`

```text
Mode invoice tulisan untuk faktur dan tagihan termin (D3 §3.7).
```

### jumlahKwitansi

Pada `export function jumlahKwitansi(m: MasukanTataLetak): Desimal {`

```text
Jumlah kwitansi: nilai kwitansi; invoice tulisan memakai total dokumen (tagihan termin: total termin).
```

### keperluan

Pada `function keperluan(m: MasukanTataLetak, k: KanvasCetak, opsi: { lebar: number; ukuran: number }): string {`

```text
Keperluan invoice tulisan: perihal, nama baris digabung "; ", atau "Tagihan {nomor}". Nama baris ditambahkan satu
per satu selama gabungannya paling banyak dua baris di ukuran isian; bila ada yang tidak muat, ditutup "; dll."
(D3 §3.7 "≤ 2 baris"). Satu nama yang sendirian lebih dari dua baris tetap dipakai dan diatur isiSlotBaris.
```

### posisiGambar

Pada `function posisiGambar(gaya: GayaEntitas, g: GambarKw, H: number): { x: number; y: number; w: number | null; h:`

```text
Posisi gambar per ukuran; pengecualian watermark Bonanova A4 (D3 §3.7).
```

### renderKwitansiEntitas > slotJudul

Pada `const slotJudul: JenisAsetKop = invoice ? "JUDUL_INVOICE" : "JUDUL_KWITANSI";`

```text
gambar judul: varian INVOICE di mode invoice, dipakai hanya bila judulnya judul bawaan gambar (D3 §3.1)
```

### renderKwitansiEntitas > nb

Pada `const nb = P.nomor;`

```text
---------- Blok nomor ----------
```

### renderKwitansiEntitas > rw

Pada `const rw = P.baris;`

```text
---------- Baris isian bergaris ----------
```

### renderKwitansiEntitas > slot

Pada `let slot = 1;`

```text
baris lanjutan (isi null) sesudah baris ini menampung sisa teksnya
```

### renderKwitansiEntitas > nm

Pada `const nm = P.nominal;`

```text
---------- Kotak nominal ----------
```

### renderKwitansiEntitas

Pada `teksKotak(k, formatRupiah(jumlah, "TITIK", m.tema.desimal, { akhiran: nm.akhiran }), kotakNominal, { ukuran: p`

```text
nominal selalu bergaya TITIK seperti generator (DG:kwitansi.py), apa pun gaya angka template (D3 §3.7)
```

### renderKwitansiEntitas > bt

Pada `const bt = P.bawah;`

```text
---------- Blok bawah: pembayaran (kiri) | tanda tangan (kanan) ----------
```

### renderKwitansiEntitas > kaki

Pada `const kaki = m.tema.aset.KAKI ? P.gambar.find((g) => g.slot === "KAKI") : undefined;`

```text
batas bawah kolom kiri: margin bawah atau tepi atas kaki gaya ini (kaki digambar di lapisan depan)
```

### renderKwitansiEntitas > t

Pada `const t = bt.kiri[0];`

```text
info rekening dokumen: tab jadi spasi, turun ukuran sampai 6 pt, lalu dipotong dengan peringatan
```

### renderKwitansiEntitas

Pada `if (ttd) {`

```text
rasio gambar tanda tangan 1000:560; tanpa gambar ruangnya tetap disisakan
```

### renderKwitansiEntitas > lebarTtd

Pada `const lebarTtd = Math.min(wTtd, (h * 1000) / 560);`

```text
kotak 1000:560 di tengah kolom tanda tangan (sumbu sama dengan kota, salam, dan nama)
```

### renderKwitansiEntitas

Pada `` if (bawahKanan > k.tinggiKertas - px(BAWAH_PX) + 0.01) k.peringatan(`Blok tanda tangan melewati margin bawah d ``

```text
ruang tanda tangan sengaja dibiarkan kosong tanpa gambar (bisa ditandatangani basah, D3 §3.3)
isi kwitansi tidak boleh menimpa batas bawah; peringatan bila terjadi (mis. data contoh berubah)
```

Pada `if (P.lampiranItem && dok.lampiranItem.length) gambarLampiran(k, m);`

```text
---------- Lampiran item (Sahara) ----------
```

### gambarLampiran

Pada `function gambarLampiran(k: KanvasCetak, m: MasukanTataLetak): void {`

```text
Halaman LAMPIRAN Sahara: tabel item dengan kepala dan baris TOTAL merah.
```

Pada `k.aturArea({ atas: px(L.jarakAtas + 19), bawah: px(BAWAH_PX), kiri: px(L.x), kanan: px(KANAN_PX) });`

```text
halaman lanjutan lampiran mulai di bawah dekorasi (jarak 400 px), sama untuk halaman berikutnya bila tabel panjang
```

## src/lib/cetak/tataLetak/kwitansiPolos.ts

### KWITANSI_POLOS

Pada `export const KWITANSI_POLOS = {`

```text
Kwitansi polos (KWITANSI_POLOS, pola Kwitansi SMARA.docx tanpa Figma, D3 §3.7 dan spec/10 §5.3): A4, margin
19,05 mm, Carlito, tanpa gambar dekorasi. Merek, judul, nomor, tiga baris isian, kotak nominal, lampiran item
bila ada, lalu pembayaran (kiri) dan tanda tangan (kanan) yang tidak dipisah halaman.
```

### renderKwitansiPolos > xTitik

Pada `const xTitik = x0 + mm(P.labelMm);`

```text
baris label : nilai, nilai dibungkus
```

### renderKwitansiPolos

Pada `jarak(k, mm(3));`

```text
kotak nominal bergaris
```

### renderKwitansiPolos > item

Pada `const item = dok.lampiranItem;`

```text
lampiran item
```

### renderKwitansiPolos

Pada `jarak(k, mm(8));`

```text
pembayaran | tanda tangan, tidak dipisah halaman
```

## src/lib/cetak/terbilang.ts

### GayaTerbilang

Pada `export type GayaTerbilang = "KAPITAL" | "JUDUL";`

```text
Terbilang rupiah (D3 §3.4): algoritma HKA yang identik dengan D'Pro untuk bilangan bulat, ditulis ulang dengan
bigint. Bedanya dengan sumber: sen tidak dibulatkan (Produksia menyimpan sen, jadi terbilang sama dengan angka yang
tercetak) dan nol menjadi "nol rupiah". Fungsi murni, aman untuk komponen klien.
```

### B

Pada `const B = (n: number | string) => BigInt(n);`

```text
target kompilasi ES2017 belum mengenal literal 12n, jadi konstanta bigint dibuat lewat BigInt()
```

### terbilangRupiah

Pada `export function terbilangRupiah(nilai: Desimal | number | string, gaya: GayaTerbilang = "KAPITAL"): string {`

```text
Terbilang rupiah. KAPITAL = huruf besar semua (invoice D'Pro, HKA); JUDUL = huruf besar di awal tiap kata
(kwitansi D'Pro). Nilai dari 10^15 ke atas ditulis angka ("1000000000000000 RUPIAH", perilaku HKA). Negatif ditolak.
```

### terbilangRupiah > bulat

Pada `const bulat = d.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);`

```text
tanda diperiksa setelah pembulatan: -0,001 tercetak 0, jadi diterima sebagai nol
```

## src/lib/cetak/tipe.ts

### JenisCetakPenjualan

Pada `export type JenisCetakPenjualan = "penawaran" | "faktur" | "kwitansi" | "kwitansi-dp" | "tagihan-termin";`

```text
Tipe murni cetak (D3 §1.6, §3.2, §6.2) dan kontrak data cetak penjualan (D2 §6.3). Tanpa impor nilai dari
basis data atau Prisma, jadi aman dipakai tata letak, komponen klien, dan dataCetakPenjualan.ts (P25) yang
mengekspor ulang tipe D2 dari sini.
```

Pada `export type JenisCetakPenjualan = "penawaran" | "faktur" | "kwitansi" | "kwitansi-dp" | "tagihan-termin";`

```text
---------- Kontrak data cetak penjualan (D2 §6.3) ----------
```

Pada `export type JenisCetakPenjualan = "penawaran" | "faktur" | "kwitansi" | "kwitansi-dp" | "tagihan-termin";`

```text
Jenis dokumen penjualan yang bisa dicetak; sama dengan FormatNomor.jenis dan segmen rute /cetak/[jenis]/[id].
```

### HAK_CETAK_PENJUALAN

Pada `export const HAK_CETAK_PENJUALAN: Record<JenisCetakPenjualan, Hak> = {`

```text
Hak lihat untuk melihat atau mengunduh PDF tiap jenis (rute cetak dan aksi simpan PDF memeriksanya lebih dulu).
```

### DokumenCetakPenjualan

Pada `export type DokumenCetakPenjualan = {`

```text
Data bisnis satu dokumen penjualan untuk dicetak, disusun dataCetakPenjualan (D2). Semua uang berupa string
toFixed(2) supaya pembulatan tetap milik server.
```

### DokumenCetakPenjualan > perusahaanId

Pada `perusahaanId: string;`

```text
identitas penerbit, rekening bawaan, kop bawaan
```

### DokumenCetakPenjualan > kopSuratId

Pada `kopSuratId: string | null;`

```text
null = kop bawaan perusahaan
```

### DokumenCetakPenjualan > nomorTampil

Pada `nomorTampil: string;`

```text
nomorCetak ?? nomor internal
```

### DokumenCetakPenjualan > draf

Pada `draf: boolean;`

```text
faktur belum DISETUJUI atau tagihan termin belum diterbitkan: cetakan bertanda DRAF
```

### DokumenCetakPenjualan > judul

Pada `judul: string | null;`

```text
judulCetak; null = judul bawaan template
```

### DokumenCetakPenjualan > referensi

Pada `referensi: string | null;`

```text
referensi ?? nomor dokumen asal
```

### DokumenCetakPenjualan > event

Pada `event: EventCetak;`

```text
tanggalEvent ?? rentang tanggal proyek ("27-30 Agustus 2026")
```

### DokumenCetakPenjualan > uangMukaDipakai

Pada `uangMukaDipakai: { nomor: string; labelTermin: string | null; jumlah: string }[];`

```text
faktur: dari PemakaianUangMuka ke UangMukaPelanggan.rencanaTermin
```

### DokumenCetakPenjualan > termin

Pada `termin: { no: number; label: string; persen: string; jumlah: string; jumlahBruto: string; jatuhTempo: Date | n`

```text
penawaran: skema pembayaran
```

Pada `termin: { no: number; label: string; persen: string; jumlah: string; jumlahBruto: string; jatuhTempo: Date | n`

```text
`ditagih` (opsional): tagihan butir sudah diterbitkan; dipakai untuk status netral tanpa hak lihat bayar
```

### DokumenCetakPenjualan > konteksTermin

Pada `konteksTermin: {`

```text
tagihan termin
```

### DokumenCetakPenjualan > konteksTermin > dibayarSebelumnya

Pada `dibayarSebelumnya: string | null;`

```text
null: disembunyikan untuk pengguna tanpa uang-muka.lihat dan penerimaan.lihat (baris "Sudah dibayar" tidak dicetak)
```

### DokumenCetakPenjualan > infoBank

Pada `infoBank: string | null;`

```text
penimpa rekening; data dokumen nyata selalu null (rekening ikut perusahaan penerbit), contoh P31 boleh mengisi
```

### DokumenCetakPenjualan > namaPelanggan

Pada `namaPelanggan?: string | null;`

```text
nama pelanggan untuk nama berkas unduhan ("Invoice FJ-2026-0001 PT Klien.pdf"); kosong pada contoh P31
```

### JenisCetak

Pada `export type JenisCetak = JenisCetakPenjualan;`

```text
---------- Model cetak netral (D3 §3.2) ----------
```

Pada `export type JenisCetak = JenisCetakPenjualan;`

```text
Sama dengan JenisCetakPenjualan D2.
```

### BarisCetak > nilai

Pada `nilai: Desimal;`

```text
subtotal tersimpan
```

### DokumenCetak

Pada `export type DokumenCetak = {`

```text
Satu-satunya masukan tata letak: hasil dariDataPenjualan (uang sudah Desimal, tidak pernah Number).
```

### DokumenCetak > konteksTermin > dibayarSebelumnya

Pada `dibayarSebelumnya: Desimal | null;`

```text
null: baris "Sudah dibayar (termin sebelumnya)" tidak dicetak
```

### DokumenCetak > lampiranItem

Pada `lampiranItem: BarisCetak[];`

```text
rincian untuk kwitansi gaya Sahara dan kwitansi polos (kosong = tanpa halaman lampiran)
```

### IdentitasCetak

Pada `export type IdentitasCetak = {`

```text
Identitas penerbit di cetakan (D3 §3.1 langkah 2): kolom penimpa kop atau, bila kosong, kolom Perusahaan (D1),
ditambah kolom khusus kop. Diisi identitasCetak(kop, perusahaan) di kop.ts.
```

### IdentitasCetak > nama

Pada `nama: string;`

```text
Perusahaan.nama
```

### IdentitasCetak > namaLegal

Pada `namaLegal: string;`

```text
kosong = nama
```

### IdentitasCetak > judulMerek

Pada `judulMerek: string;`

```text
kosong = nama
```

### IdentitasCetak > teksKepala

Pada `teksKepala: string | null;`

```text
kolom khusus kop
```

### IdentitasCetak > singkatanBank

Pada `singkatanBank: string | null;`

```text
kosong = namaBank
```

### IdentitasCetak > namaKontak

Pada `namaKontak: string | null;`

```text
kosong = penandaTangan
```

### IdentitasCetak > teleponKontak

Pada `teleponKontak: string | null;`

```text
kosong = telepon
```

### TemaCetak

Pada `export type TemaCetak = {`

```text
Tema satu cetakan (D3 §3.1 langkah 9): warna kop, gaya angka, jumlah desimal dokumen, dan peta aset gambar.
```

### TemaCetak > desimal

Pada `desimal: 0 | 2;`

```text
desimalDokumen (format.ts): 2 bila ada nilai uang bersen, selain itu 0
```

### TemaCetak > aset

Pada `aset: Partial<Record<JenisAsetKop, Uint8Array>>;`

```text
isi gambar per slot (unggahan kop lebih dulu, lalu aset bawaan repo); slot tanpa gambar tidak ada
```

### OpsiCetak

Pada `export type OpsiCetak = { kopId: string | null; ukuran: "A4" | "A5" | "A5L" | null; ttd: boolean | null; tampi`

```text
Opsi dari query rute GET atau isian formulir aksi simpan PDF (D3 §6.2, dibaca bacaOpsiCetak).
```

### HasilPdf

Pada `export type HasilPdf = { isi: Uint8Array; namaBerkas: string; judul: string; ukuran: UkuranKertas; tataLetak: `

```text
Hasil render PDF (D3 §6.2). tandaTangan = gambar tanda tangan benar-benar dibubuhkan (dipakai log).
```

## src/lib/dataCetakPenjualan.ts

### Tingkat berkas

Pada `export type { DokumenCetakPenjualan, JenisCetakPenjualan } from "@/lib/cetak/tipe";`

```text
Data bisnis dokumen penjualan untuk dicetak (D2 §6.3). D2 menyusun angka dan teks; D3 (src/lib/cetak) hanya menata
letak. Semua uang dikirim sebagai string toFixed(2) supaya pembulatan tetap milik server. Bukan "use server": rute
cetak dan aksi simpan PDF memeriksa hak (HAK_CETAK_PENJUALAN) sebelum memanggil fungsi ini.

Permintaan D3 §10.1: kwitansi dan kwitansi DP membawa baris faktur atau pesanan terkait (lampiran rincian), dan
dokumen berstatus DIBATALKAN diberi draf = true supaya cetakannya bertanda DRAF.

Rekening pembayaran selalu mengikuti rekening perusahaan penerbit (dan penimpa di kop suratnya): infoBank dikirim
null, kolom infoBank lama di dokumen tidak dibaca lagi. Penyaji menaruh peringatan bila rekening belum diisi.
```

### barisCetak

Pada `function barisCetak(baris: readonly BarisSumber[]): BarisCetakData[] {`

```text
Baris cetak urut `urutan` lalu id; nama dan satuan kosong memakai data barang; nilai = subtotal tersimpan atau nilaiBaris.
```

### kepadaCetak

Pada `function kepadaCetak(d: Kepada, p: PelangganCetak): DokumenCetakPenjualan["kepada"] {`

```text
Tujuan cetak. Kepada dan U.p. selalu otomatis (tujuanOtomatis: nama event atau pelanggan, kontak pelanggan); kolom
kepada dan kepadaUp lama di dokumen diabaikan. Alamat, telepon, dan email: isian dokumen, kalau kosong data induk
pelanggan saat dicetak.
```

### eventCetak

Pada `function eventCetak(d: Event, proyek: ProyekCetak): DokumenCetakPenjualan["event"] {`

```text
Event cetak: tanggalEvent kosong = rentang tanggal proyek ("27-30 Agustus 2026").
```

### ringkasanDokumen

Pada `function ringkasanDokumen(d: { total: Uang; diskon: Uang; fee: Uang; jenisDiskon: "NOMINAL" | "PERSEN"; nilaiD`

```text
Ringkasan penawaran atau pesanan (total tanpa PPN): PPN hanya tampilan, grand total = total + PPN.
```

### ringkasanFaktur

Pada `function ringkasanFaktur(f: {`

```text
Ringkasan faktur: terbayar = uang muka + Σ(penerimaan + potongan pajak); sisa = total - terbayar - retur (rumus sisa lama).
```

### terminRencana

Pada `function terminRencana(butir: readonly { no: number; label: string; jumlah: Uang; persen: Uang; jatuhTempo: Da`

```text
Butir termin cetak dengan nilai termasuk PPN dari brutoRencana (butir terakhir menutup sisa PPN, KONTRAK-TAMBAHAN P25).
```

### nomorTampil

Pada `const nomorTampil = (d: { nomorCetak?: string | null; nomor: string }) => d.nomorCetak ?? d.nomor;`

```text
Rujukan dokumen asal penawaran: nomor cetak, kalau kosong nomor internal.
```

### dataCetakPenjualan

Pada `export async function dataCetakPenjualan(jenis: JenisCetakPenjualan, id: string, klien: Klien = db): Promise<D`

```text
Data cetak satu dokumen penjualan; null bila dokumen tidak ada (atau, untuk tagihan termin, butir bukan milik pesanan).
`jenis` memakai kosakata cetak: kwitansi = PenerimaanPenjualan, kwitansi-dp = UangMukaPelanggan, tagihan-termin =
RencanaTermin pesanan.
```

### InfoPanelCetak

Pada `export type InfoPanelCetak = { perusahaanId: string; kopSuratId: string | null; draf: boolean; modeEvent: bool`

```text
Nilai yang dibutuhkan panel Cetak di halaman detail (perusahaan, kop, tanda draf, mode dan tampilan event).
```

### infoPanelCetak

Pada `export async function infoPanelCetak(jenis: JenisCetakPenjualan, id: string, klien: Klien = db): Promise<InfoP`

```text
Kueri ringan untuk TombolCetakDokumen (tinjauan P45 R3): hanya kolom yang dipakai panel, dengan aturan draf yang sama
dengan dataCetakPenjualan. Data cetak lengkap tetap hanya dibaca rute cetak dan aksi simpan. null bila tidak ada.
```

### asalFaktur

Pada `const asalFaktur = (f: FakturCetak) => (f.pesanan?.penawaran ? nomorTampil(f.pesanan.penawaran) : (f.pesanan?.`

```text
Rujukan dokumen asal faktur: nomor tampil penawaran asal pesanan, kalau tidak ada nomor pesanan.
```

### cetakFaktur > draf

Pada `draf: f.statusPersetujuan !== "DISETUJUI" || f.status === "DIBATALKAN",`

```text
faktur belum disetujui (draf, menunggu, ditolak) atau dibatalkan dicetak bertanda DRAF
```

### cetakKwitansi > baris

Pada `baris: barisCetak(f.baris),`

```text
lampiran rincian (D3 §10.1): baris faktur yang dilunasi
```

### cetakKwitansi > kwitansi > jumlah

Pada `jumlah: s2(D(t.jumlah).plus(D(t.potonganPajak))),`

```text
nilai piutang yang dilunasi; potongan PPh 23 dicetak sebagai catatan
```

### cetakKwitansiDp > keperluan

Pada `` const keperluan = u.keperluan ?? (u.rencanaTermin ? `Pembayaran ${u.rencanaTermin.label}${p.namaEvent ? ` ${p. ``

```text
keperluan kosong: "Pembayaran {label termin} {nama event}" bila bertermin, kalau tidak keterangan uang muka
```

### cetakKwitansiDp > baris

Pada `baris: barisCetak(p.baris),`

```text
lampiran rincian (D3 §10.1): baris pesanan yang dibayar di muka
```

### cetakTagihanTermin > dibayarSebelumnya

Pada `const dibayarSebelumnya = jumlahkan(progres.butir.filter((x) => x.no < b.no).map((x) => x.dibayar)).plus(progr`

```text
Σ uang muka butir bernomor lebih kecil + uang muka tanpa termin; sisa = kontrak bruto - Σ bruto butir no <= n
```

### cetakTagihanTermin > draf

Pada `draf: !butir.ditagihPada || p.status === "DIBATALKAN",`

```text
tagihan yang belum diterbitkan dicetak bertanda DRAF
```

### cetakTagihanTermin > baris

Pada `baris: [],`

```text
kosong: D3 membangun satu baris dari konteksTermin
```

### terminTanpaBayar

Pada `function terminTanpaBayar(termin: DokumenCetakPenjualan["termin"]): DokumenCetakPenjualan["termin"] {`

```text
Status butir tanpa informasi bayar (Lunas dan Dibayar sebagian bersumber dari uang muka dan penerimaan), sama dengan PanelTermin.
```

### dataCetakUntukPengguna

Pada `export function dataCetakUntukPengguna(data: DokumenCetakPenjualan, pengguna: PenggunaSesi): DokumenCetakPenju`

```text
Data cetak untuk satu pengguna (KONTRAK-TAMBAHAN P31): kwitansi membawa baris dan ringkasan faktur yang dilunasinya,
dan kwitansi DP membawa baris, ringkasan, dan progres termin pesanannya. Pemegang penerimaan.lihat atau
uang-muka.lihat tanpa faktur.lihat (kwitansi) atau pesanan.lihat (kwitansi DP) tidak boleh melihat isi dokumen asal
itu lewat PDF, jadi bagian tersebut dikosongkan. Nomor dokumen asal dan nilai kwitansi tetap, karena tercantum di
kwitansi itu sendiri. Rute cetak dan aksi simpan PDF memanggil ini sesudah dataCetakPenjualan.

Tagihan termin dan progres termin kwitansi DP (tinjauan P31 R1): tanpa uang-muka.lihat DAN penerimaan.lihat,
pembayaran disembunyikan seperti PanelTermin, yaitu terbayar 0, sisa = nilai butir, "Sudah dibayar (termin
sebelumnya)" tidak dicetak, dan status butir hanya Ditagih atau Belum ditagih.
```

## src/lib/dokumenPenjualan.ts

### Tingkat berkas

Pada `export { nilaiBaris, bobotBaris, subtotalBaris, type BarisNilai };`

```text
Pustaka dokumen penjualan gaya HKA dan D'Pro (D2 §3). Pembantu murni dan berbasis transaksi untuk aksi penjualan
(P21, P23, P25) dan halaman (P26 sampai P28). Berkas ini bukan "use server", jadi fungsinya tidak menjadi endpoint
publik. Aturan impor L1: berkas ini boleh mengimpor akuntansi.ts, tetapi akuntansi.ts tidak boleh mengimpor berkas
ini. Pratinjau di peramban memakai salinan angka biasa di hitungDokumenKlien.ts; server tetap sumber kebenaran.
```

Pada `export { nilaiBaris, bobotBaris, subtotalBaris, type BarisNilai };`

```text
Satu fungsi nilai baris untuk semua titik hitung (D2 §3.2, DESAIN §3.1): letaknya di nilaiBaris.ts (aman untuk klien)
```

### JENIS_DOKUMEN_PENJUALAN

Pada `export const JENIS_DOKUMEN_PENJUALAN = ["penawaran", "pesanan", "faktur", "penerimaan", "uangMuka"] as const;`

```text
---------- Jenis dokumen dan label ----------
```

### LABEL_DOKUMEN_PENJUALAN

Pada `export const LABEL_DOKUMEN_PENJUALAN: Record<JenisDokumenPenjualan, string> = {`

```text
Label log, sama dengan LABEL di src/lib/aksi/hapusDokumen.ts.
```

### TEKS_PEMBUKA_BAWAAN

Pada `export const TEKS_PEMBUKA_BAWAAN =`

```text
---------- Isian awal teks (D2 §3.3) ----------
```

### SEKSI_BAWAAN

Pada `export const SEKSI_BAWAAN = ["Transportasi", "Akomodasi", "Venue", "Produksi", "Talent / Artis", "Kru / Tenaga`

```text
Pilihan seksi bawaan bila PengaturanDokumenPenjualan.daftarSeksi kosong (padanan item_sections HKA).
```

### panjang

Pada `const panjang = (s: string) => Array.from(s).length;`

```text
Panjang teks dalam code point (emoji dihitung satu).
```

### rapikanDaftarSeksi

Pada `export function rapikanDaftarSeksi(teks: string | null | undefined): string[] {`

```text
Daftar seksi pengaturan dokumen (textarea satu per baris, aturan HKA): spasi dirapikan, dipotong 60 karakter, baris
kosong dan duplikat tanpa beda huruf besar dibuang, paling banyak 60 butir.
```

### ATURAN_TEKS

Pada `export const ATURAN_TEKS = {`

```text
---------- Validasi teks (D2 §3.1) ----------
```

### KOLOM_TEKS_SURAT

Pada `export const KOLOM_TEKS_SURAT = [`

```text
Teks surat penawaran, pesanan, dan faktur (bisa diwarisi pesanan ke faktur).
```

### KOLOM_TEKS_FAKTUR

Pada `export const KOLOM_TEKS_FAKTUR = [...KOLOM_TEKS_SURAT, "judulCetak"] as const satisfies readonly KolomTeks[];`

```text
Faktur: teks surat diwarisi pesanan bila kuncinya tidak ada di formulir; judul cetak tidak diwarisi (pesanan tidak punya).
```

### rapikanTeks

Pada `export function rapikanTeks(nilai: unknown): string | null {`

```text
Dipangkas, CRLF dan CR menjadi LF, kosong menjadi null.
```

### bacaTeks

Pada `export function bacaTeks(nilai: unknown, kolom: KolomTeks): string | null {`

```text
Satu isian teks dokumen menurut ATURAN_TEKS: batas panjang, dan pola email untuk kepadaEmail.
```

### bacaTeksDokumen

Pada `export function bacaTeksDokumen<K extends KolomTeks>(`

```text
Teks dokumen dari formulir. Kunci yang ADA di formulir menimpa warisan (string kosong = sengaja dikosongkan), kunci
yang tidak ada memakai warisan (faktur dari pesanan, D2 §3.5). `bawaanSyarat` mengisi syaratPembayaran bila kuncinya
tidak ada dan warisannya kosong. Tanpa warisan, kunci yang tidak ada bernilai null: server tidak menambah teks sendiri.
```

### bacaModeDokumen

Pada `export function bacaModeDokumen(nilai: unknown): ModeDokumen {`

```text
---------- Enum dan angka ----------
```

Pada `export function bacaModeDokumen(nilai: unknown): ModeDokumen {`

```text
Mode dokumen; kosong = STANDAR.
```

### bacaTampilanEvent

Pada `export function bacaTampilanEvent(nilai: unknown, bawaan: TampilanEvent = "RINCI"): TampilanEvent {`

```text
Tampilan event; kosong = bawaan pengaturan dokumen (RINCI bila belum diatur).
```

### bacaJenisNilai

Pada `export function bacaJenisNilai(nilai: unknown, untuk: "diskon" | "fee"): JenisNilai {`

```text
Jenis diskon (bawaan NOMINAL) atau management fee (bawaan PERSEN), mengikuti bawaan kolom skema.
```

### bacaAngka

Pada `export function bacaAngka(nilai: unknown, label: string): Desimal {`

```text
Angka uang opsional: kosong = 0, selain angka sah ditolak dengan nama bidang. Tanda negatif diperiksa pemanggil.
```

### bacaNilaiAddOn

Pada `export function bacaNilaiAddOn(nilai: unknown): Desimal | null {`

```text
Add on penawaran (informasi di bawah grand total, tidak dijumlahkan): kosong = null, tidak boleh negatif.
```

### bacaTanggalIsian

Pada `export function bacaTanggalIsian(nilai: unknown, pesanTidakValid: string): Date | null {`

```text
---------- Tanggal ----------
```

Pada `export function bacaTanggalIsian(nilai: unknown, pesanTidakValid: string): Date | null {`

```text
"YYYY-MM-DD" dibaca jam 12.00 (pola aksi lama, mis. prive); kosong = null; selain itu galat dengan pesan pemanggil.
```

### bacaBerlakuSampai

Pada `export function bacaBerlakuSampai(nilai: unknown, opsi: { saatBuat: boolean; hariIni?: Date }): Date | null {`

```text
Berlaku sampai (penawaran). Saat buat tidak boleh sebelum hari ini (per hari di ZONA_WAKTU).
```

### bacaJatuhTempo

Pada `export function bacaJatuhTempo(dataFormulir: FormData, terminHari: number, tanggalFaktur: Date = new Date()): `

```text
Jatuh tempo faktur (D2 §3.5): isian ada dan sah dipakai, tidak boleh sebelum tanggal faktur. Tanpa isian, termin
pengaturan perusahaan seperti aksi lama (tanggalJatuhTempo).
```

### bacaKopSuratId

Pada `export function bacaKopSuratId(dataFormulir: FormData): string | null {`

```text
---------- Kop surat ----------
```

Pada `export function bacaKopSuratId(dataFormulir: FormData): string | null {`

```text
Isian kopSuratId mentah (dipangkas); kosong = null (kop bawaan perusahaan).
```

### pastikanKopSuratDokumen

Pada `export async function pastikanKopSuratDokumen(klien: Klien, kopSuratId: string | null, perusahaanId: string): `

```text
Kop harus ada, belum dihapus, dan milik perusahaan dokumen (D2 §3.1). null dibiarkan (kop bawaan).
```

### MAKS_BARIS_DOKUMEN

Pada `export const MAKS_BARIS_DOKUMEN = 500;`

```text
---------- Baris penawaran dan pesanan (D2 §3.3) ----------
```

### BarisDokumen

Pada `export type BarisDokumen = {`

```text
Satu baris hasil baca. barangId null = baris bebas (diselesaikan ke Barang JASA-LAIN di transaksi).
```

### uraiBarisDokumen

Pada `export function uraiBarisDokumen(larik: readonly unknown[], opsi: { mode: ModeDokumen }): BarisDokumen[] {`

```text
Membaca larik baris penawaran atau pesanan (superset bacaBaris lama). Baris tanpa barang dan tanpa nama dibuang
diam-diam, juga baris berjumlah 0 atau kurang. Mode STANDAR memaksa frekuensi 1 dan mengosongkan satuan frekuensi
serta seksi tanpa galat. `{n}` di pesan = nomor baris pada kiriman (mulai 1); urutan = posisi di antara baris yang
dipakai (0, 1, 2, ...).
```

### bacaBarisDokumen

Pada `export function bacaBarisDokumen(dataFormulir: FormData, opsi: { mode: ModeDokumen }): BarisDokumen[] {`

```text
Isian `baris` (JSON larik) formulir penawaran atau pesanan, D2 §3.3.
```

### KatalogBarisBebas

Pada `export type KatalogBarisBebas = { idBarangLain: string | null; namaBarang: ReadonlyMap<string, string> };`

```text
Katalog untuk pastikanHakBarisBebas: id Barang JASA-LAIN (bila sudah ada) dan nama asli barang katalog per id.
```

### pastikanHakBarisBebas

Pada `export function pastikanHakBarisBebas(pengguna: PenggunaSesi, baris: readonly { barangId: string | null; nama?`

```text
Baris bebas tidak punya harga katalog, jadi harganya harga nego: wajib hak harga.nego (D2 §3.3). Baris yang
barangId-nya Barang JASA-LAIN juga baris bebas, dan baris barang katalog yang namanya diganti (isian `nama` berbeda
dari nama barang) juga butuh hak itu, supaya pengendalian nego tidak bisa dilewati (tinjauan P23 S2).
```

Pada `if (asli !== undefined && rapikanSpasi(b.nama) !== rapikanSpasi(asli)) {`

```text
barang yang tidak ada ditolak pemeriksaan kepemilikan barang sesudahnya
```

### periksaHakBarisBebas

Pada `export async function periksaHakBarisBebas(klien: Klien, pengguna: PenggunaSesi, baris: readonly { barangId: s`

```text
Membaca katalog (JASA-LAIN dan nama barang baris) lalu pastikanHakBarisBebas; tanpa kueri bila pengguna boleh nego.
```

### periksaHargaNego

Pada `export async function periksaHargaNego(klien: Klien, pengguna: PenggunaSesi, daftarBaris: readonly { barangId:`

```text
Aturan harga jual di penawaran dan pesanan (dipindah dari aksi/penjualan.ts supaya buat dan ubah memakai satu aturan):
di bawah harga jual barang hanya pemegang hak "harga.nego"; di bawah harga minimum barang (bila diisi) hanya Pemilik
atau Superadmin.
```

### pastikanBarangBolehDijual

Pada `export async function pastikanBarangBolehDijual(klien: Klien, barangIds: readonly string[], barangLama: readon`

```text
Barang titipan klien atau nonaktif tidak boleh masuk BARIS BARU dokumen penjualan, sama dengan saringan pemilih di
formulir (muatOpsiDokumenPenjualan), supaya permintaan langsung yang melewati UI juga ditolak (tinjauan akhir no. 3).
`barangLama`: barang yang sudah ada di dokumen yang sedang diubah; baris lama itu tetap boleh dipertahankan walau
barangnya kemudian dinonaktifkan atau ditandai titipan.
```

### barisBerbarang

Pada `export function barisBerbarang(baris: readonly BarisDokumen[]): { barangId: string; jumlah: Desimal; harga: De`

```text
Baris berbarang (bukan baris bebas) untuk periksaHargaNego dan pastikanBarangMilik.
```

### dataBarisDokumen

Pada `export function dataBarisDokumen(baris: readonly (BarisDokumen & { barangId: string })[]) {`

```text
Data Prisma baris penawaran atau pesanan (nested create); subtotal = nilaiBaris. barangId sudah diselesaikan.
```

### FEE_NOMINAL_MAKS

Pada `export const FEE_NOMINAL_MAKS = D("100000000000000");`

```text
---------- Ringkasan nilai: diskon, fee, PPN, total (D2 §3.4) ----------
```

### ringkasanDokumen

Pada `export function ringkasanDokumen(p: {`

```text
Penawaran dan pesanan: total = subtotal - diskon + fee, TANPA PPN (arti kolom total lama). Fee dihitung dari subtotal
setelah diskon. PPN hanya tampilan dan nilai termin. Add on tidak ikut apa pun.
```

### bacaRingkasanDokumen

Pada `export function bacaRingkasanDokumen(dataFormulir: FormData, baris: readonly BarisNilai[], dokumen: "penawaran`

```text
Isian diskon dan fee formulir penawaran atau pesanan lalu ringkasan nilainya.
```

### subtotalDokumen

Pada `export function subtotalDokumen(d: { total: Angka; diskon: Angka; fee: Angka; dpp?: never }): Desimal {`

```text
Subtotal PENAWARAN dan PESANAN (D2 §3.4): subtotal = total + diskon - fee, karena total kedua dokumen itu tanpa PPN.
Tidak ada kolom subtotal. JANGAN dipakai untuk faktur (total faktur memuat PPN); pakai subtotalFaktur. Tipe menolak
objek yang punya `dpp` (kepala faktur).
```

### subtotalFaktur

Pada `export function subtotalFaktur(f: { dpp: Angka; diskon: Angka; fee: Angka }): Desimal {`

```text
Subtotal FAKTUR (dan dasar prorata retur): subtotal = dpp + diskon - fee, karena dpp = subtotal - diskon + fee.
```

### ringkasanFaktur

Pada `export function ringkasanFaktur(p: { subtotal: Desimal; diskon: Desimal; fee: Desimal; ppnPersen: Desimal }): `

```text
Faktur: dpp = subtotal - diskon + fee, PPN dari dpp, total = dpp + PPN.
```

### MasukanBarisFaktur

Pada `export type MasukanBarisFaktur =`

```text
---------- Faktur: jalur per id baris dan jalur lama (D2 §3.5) ----------
```

### bacaBarisFaktur

Pada `export function bacaBarisFaktur(dataFormulir: FormData): MasukanBarisFaktur {`

```text
Isian `baris` faktur. Semua baris dengan barisPesananId = jalur ID (komposer baru); tidak satu pun = jalur lama
(skrip uji dan seed, perilaku bacaBaris lama); campuran ditolak. Baris tanpa barang dan tanpa id dibuang.
```

### BarisPesananSumber

Pada `export type BarisPesananSumber = {`

```text
Baris pesanan yang dibutuhkan pembantu faktur (urut sesuai tampilan: urutan, lalu id).
```

### BarisPesananSumber > jumlahTerkirim

Pada `jumlahTerkirim?: Angka;`

```text
prioritas jalur lama bila data SJ tidak dikirim (tinjauan P25 T1); tanpa nilai dianggap 0
```

### PesananSumber > faktur

Pada `faktur?: readonly { fee: Angka; diskon: Angka }[];`

```text
faktur lain pesanan ini, semua status (draf juga sudah mengonsumsi baris)
```

### BarisFakturSiap

Pada `export type BarisFakturSiap = {`

```text
Baris faktur siap disimpan; nilainya nilaiBaris(baris).
```

### siapkanBarisJalurId

Pada `export function siapkanBarisJalurId(pesanan: Pick<PesananSumber, "baris">, masukan: readonly { barisPesananId:`

```text
Jalur ID: tiap id harus baris pesanan ini; jumlah dijumlahkan per id lalu dibandingkan dengan sisa yang belum
ditagih. Harga, frekuensi, dan teks diambil dari baris pesanan (nilai klien diabaikan), satu baris faktur per id,
urut seperti pesanan.
```

### jalurLamaBolehUntuk

Pada `export function jalurLamaBolehUntuk(pesanan: Pick<PesananSumber, "mode" | "baris">): boolean {`

```text
Jalur lama hanya untuk pesanan STANDAR bergaya lama: frekuensi 1 dan tanpa baris bernama. Barang yang sama di
beberapa baris tetap boleh (perilaku lama, tinjauan P23 S1): jumlahnya dibagi ke baris-baris itu.
```

### TerkirimBelumDifaktur

Pada `export type TerkirimBelumDifaktur = { barisPesananId: string; jumlah: Angka };`

```text
Barang terkirim yang belum difaktur di satu baris pesanan (satu entri per baris SJ, urut tanggal SJ).
```

### kunciBarisPesananPenjualan

Pada `export async function kunciBarisPesananPenjualan(tx: Prisma.TransactionClient, pesananId: string, ids?: readon`

```text
Urutan kunci baris pesanan penjualan (tinjauan P25 R6, P27 R1): jalur yang memperbarui jumlahTerkirim, jumlahDifaktur,
atau kolom baris pesanan mengunci baris pesanannya lebih dulu, urut id. Id tidak pernah berubah, jadi dua transaksi
selalu mengunci dengan urutan yang sama walau `urutan` baris sedang ditukar (tinjauan perbaikan P27 R2). Kuncinya
FOR NO KEY UPDATE, sama dengan UPDATE biasa, jadi tidak bentrok dengan FOR KEY SHARE dari sisipan baris SJ atau
faktur yang menaut baris itu. Tanpa `ids`: semua baris pesanan (buatFaktur dan hapus faktur). Dengan `ids`: baris itu
saja (surat jalan, hapus surat jalan, ubah tampilan pesanan).
```

### kunciBarisSuratJalanPesanan

Pada `export async function kunciBarisSuratJalanPesanan(tx: Prisma.TransactionClient, pesananId: string, barangIds?:`

```text
Kunci baris SJ (FOR UPDATE, urut id) sebelum sisa jumlahDifaktur-nya dibaca atau diubah (tinjauan P27 S1). Dipanggil
sesudah kunci baris pesanan. `barangIds` membatasi ke barang tertentu; tanpa itu semua baris SJ pesanan.
```

### kunciBarisSuratJalan

Pada `export async function kunciBarisSuratJalan(tx: Prisma.TransactionClient, ids: readonly string[]) {`

```text
Kunci baris SJ tertentu (FOR UPDATE, urut id), misalnya baris yang tercatat di KonsumsiSuratJalan sebuah faktur.
```

### bacaTerkirimBelumDifaktur

Pada `export async function bacaTerkirimBelumDifaktur(klien: Klien, pesananId: string): Promise<TerkirimBelumDifaktu`

```text
Baris SJ pesanan yang belum habis difaktur, urut tanggal SJ lalu id (urutan konsumsi transit di buatFaktur). Dipakai
jalur lama untuk mendahulukan baris pesanan yang barangnya sudah dikirim (tinjauan P25 T1).
```

### siapkanBarisJalurLama

Pada `export function siapkanBarisJalurLama(`

```text
Jalur lama (kompatibilitas): validasi sisa per barang seperti kode lama (jumlah sisa semua baris berbarang sama,
pesan sama), harga dari kiriman, frekuensi 1, teks baris kosong. Jumlah tiap baris kiriman dibagi ke baris pesanan
berbarang sama, sehingga barisPesananId terisi per potongan (tinjauan P23 S1). Kiriman yang secara kumulatif
melebihi sisa barang itu ditolak dengan pesan yang sama (tinjauan P23 R1).

Urutan pembagian (tinjauan P25 T1): lebih dulu baris pesanan yang barangnya sudah dikirim tetapi belum difaktur,
menurut `terkirim` (baris SJ urut tanggal, sama dengan urutan konsumsi transit kode lama), lalu sisanya urut
`urutan` dan id. Dengan begitu konsumsi SJ per baris pesanan sama banyak dengan konsumsi per barang kode lama, dan
HPP diakui di faktur yang sama. Tanpa `terkirim`, prioritasnya dihitung dari `jumlahTerkirim - jumlahDifaktur`.
```

Pada `for (const t of antrean) {`

```text
1) barang yang sudah dikirim dan belum difaktur, urut tanggal SJ
```

Pada `for (const b of cocok) {`

```text
2) sisanya urut urutan lalu id; jumlah ruang positif >= sisaKumulatif >= jumlah kiriman, jadi pembagian selalu habis
```

Pada `for (const b of cocok) {`

```text
satu baris faktur per baris pesanan, urut tampilan
```

### dataBarisFaktur

Pada `export function dataBarisFaktur(baris: readonly BarisFakturSiap[], nilaiTransit: readonly Desimal[] = []) {`

```text
Data Prisma baris faktur (nested create); nilaiTransit dihitung aksi saat konsumsi surat jalan.
```

### konteksProrata

Pada `export function konteksProrata(pesanan: Pick<PesananSumber, "baris" | "faktur">, daftarBaris: readonly Pick<Ba`

```text
Konteks prorata diskon dan fee nominal pesanan (D2 §3.4). `menutup` = sesudah faktur ini setiap baris pesanan sudah
ditagih penuh, sehingga faktur ini mengambil sisa pembulatan. `pesanan.baris.jumlahDifaktur` adalah nilai SEBELUM
faktur ini (dibaca sebelum transaksi).
```

### bagianProrata

Pada `export function bagianProrata(nilaiPesanan: Desimal, subtotalFaktur: Desimal, subtotalPesanan: Desimal, sudahL`

```text
Bagian nilai nominal pesanan untuk satu faktur: prorata subtotal, faktur penutup mengambil sisa, tidak melebihi sisa.
```

### feeFaktur

Pada `export function feeFaktur(p: Pick<PesananSumber, "jenisFee" | "nilaiFee" | "fee">, subtotal: Desimal, diskon: `

```text
Fee faktur dari pesanan (server, bukan formulir): PERSEN dari subtotal faktur setelah diskon, NOMINAL prorata.
```

### diskonWarisan

Pada `export function diskonWarisan(p: Pick<PesananSumber, "jenisDiskon" | "nilaiDiskon" | "diskon">, subtotal: Desi`

```text
Diskon warisan pesanan bila formulir faktur tidak mengirim diskon: PERSEN dari subtotal faktur, NOMINAL prorata.
Bagian nominal dibatasi subtotal faktur ini, supaya faktur penutup yang mewarisi sisa diskon (karena faktur lain
memakai diskon sendiri) tidak ditolak "melebihi subtotal faktur". Fee tidak dibatasi begitu.
```

### bacaDiskonFaktur

Pada `export function bacaDiskonFaktur(`

```text
Diskon faktur menurut prioritas isian (D2 §3.4): (a) jenisDiskon + nilaiDiskon, (b) isian lama `diskon` nominal
(uji-diskon), (c) warisan pesanan. Diskon melebihi subtotal ditolak dengan pesan lama.
```

### MasukanBarisRetur

Pada `export type MasukanBarisRetur =`

```text
---------- Retur: jalur per id baris faktur dan jalur lama (D2 §3.6) ----------
```

### bacaBarisRetur

Pada `export function bacaBarisRetur(dataFormulir: FormData, pesanKosong = "Minimal 1 baris barang wajib diretur"): `

```text
Isian `baris` retur; pesan kosong sama dengan aksi lama. Campuran berid dan tidak ditolak.
```

### sisaReturPerBaris

Pada `export function sisaReturPerBaris(barisFaktur: readonly BarisFakturSumber[], returSebelumnya: readonly BarisRe`

```text
Sisa yang bisa diretur per baris faktur: jumlah baris - retur yang menunjuk baris itu - bagian retur lama tanpa
barisFakturId. Retur lama (data sebelum migrasi yang ambigu) dibagi ke baris berbarang sama urut id naik sampai habis.
```

### siapkanReturJalurId

Pada `export function siapkanReturJalurId(`

```text
Jalur ID: id harus baris faktur ini, jumlah kumulatif per id dibatasi sisa, harga dan frekuensi dari baris itu.
```

### siapkanReturJalurLama

Pada `export function siapkanReturJalurLama(`

```text
Jalur lama: kiriman dijumlahkan per barang lebih dulu (tinjauan P23 R2), lalu dibatasi seperti kode lama (difaktur
dikurangi semua retur barang itu, pesan sama). Jumlahnya dibagi ke baris faktur berbarang sama urut `urutan` lalu id
menurut sisaReturPerBaris (tinjauan P23 S1); harga dan frekuensi dari baris faktur yang menerima potongan itu.
```

### returMenutup

Pada `export function returMenutup(faktur: { baris: readonly BarisFakturSumber[] }, returSebelumnya: readonly BarisR`

```text
Benar bila sesudah retur ini setiap baris faktur sudah diretur penuh, sehingga retur ini mengambil sisa diskon dan
fee faktur (pola bagianProrata).
```

### nilaiRetur

Pada `export function nilaiRetur(`

```text
Nilai retur (D2 §3.6): bruto dari nilaiBaris baris faktur yang dicocokkan; diskon dan fee faktur dibalik prorata
terhadap subtotal faktur (= dpp + diskon - fee, sama dengan bruto lama bila tanpa fee); PPN dari dpp retur. Bila
`sebelumnya` diberikan, diskon dan fee dibatasi sisa faktur sesudah retur sebelumnya, dan retur yang `menutup`
mengambil seluruh sisanya, supaya Σ retur tidak melebihi diskon atau fee faktur karena pembulatan (tinjauan P23 R3).
```

### KOLOM_SALIN_PENAWARAN_KE_PESANAN

Pada `export const KOLOM_SALIN_PENAWARAN_KE_PESANAN = [`

```text
---------- Konversi dan pewarisan kolom (D2 §3.9) ----------
```

Pada `export const KOLOM_SALIN_PENAWARAN_KE_PESANAN = [`

```text
Kolom kepala penawaran yang disalin ke pesanan saat konversi (selain nomor, tanggal, status, dan persetujuan).
```

### KOLOM_SALIN_BARIS

Pada `export const KOLOM_SALIN_BARIS = ["barangId", "jumlah", "harga", "frekuensi", "satuanFrekuensi", "bagian", "ur`

```text
Kolom baris penawaran yang disalin ke baris pesanan.
```

### KOLOM_WARISAN_FAKTUR

Pada `export const KOLOM_WARISAN_FAKTUR = ["mode", "tampilanEvent", "namaEvent", "venue", "tanggalEvent", "jenisFee"`

```text
Kolom kepala pesanan yang diwarisi faktur di server (tidak dari formulir); teks surat lewat bacaTeksDokumen.
```

### salinKolom

Pada `export function salinKolom<T extends object, K extends keyof T>(sumber: T, kolom: readonly K[]): Pick<T, K> {`

```text
Mengambil kolom tertentu dari objek sumber (konversi dan warisan).
```

### TAMPILAN_SURAT

Pada `const TAMPILAN_SURAT = [...KOLOM_TEKS_SURAT, "kopSuratId", "namaEvent", "venue", "tanggalEvent", "tampilanEven`

```text
---------- Ubah tampilan setelah simpan (D2 §3.11) ----------
```

### KOLOM_TAMPILAN

Pada `export const KOLOM_TAMPILAN = {`

```text
Daftar putih ubahTampilanDokumen. Kunci di luar daftar diabaikan diam-diam, jadi total atau diskon tidak pernah tertulis.
```

### KOLOM_TAMPILAN_BARIS

Pada `export const KOLOM_TAMPILAN_BARIS = ["nama", "deskripsi", "satuan", "keterangan", "bagian", "urutan"] as const`

```text
Kolom teks baris yang boleh diubah lewat ubahTampilanDokumen (penawaran, pesanan, faktur).
```

### bacaIsianTampilan

Pada `export function bacaIsianTampilan(jenis: JenisDokumenPenjualan, dataFormulir: FormData): { kolom: string[]; da`

```text
Isian ubahTampilanDokumen yang ada di formulir, hanya dari daftar putih jenis itu. Teks divalidasi ATURAN_TEKS,
tampilanEvent dan nilaiAddOn dibaca seperti saat buat, tanggal dibaca tanpa syarat hari ini. nomorCetak dan
kopSuratId dikembalikan apa adanya (dipangkas) untuk diperiksa pemanggil (bacaNomorCetakManual, pastikanKopSuratDokumen).
```

Pada `if ((k === "jatuhTempo" || k === "tampilanEvent") && rapikanTeks(v) === null) continue;`

```text
jatuh tempo faktur dan tampilan event tidak bisa dikosongkan: isian kosong diabaikan (kolom tidak ikut diubah)
```

### barisNamaDiganti

Pada `export function barisNamaDiganti(`

```text
Baris tampilan yang namanya benar-benar berubah dibanding tersimpan (spasi dirapikan), dalam bentuk masukan
periksaHakBarisBebas: { barangId, nama baru }. Nama kosong berarti kembali ke nama katalog (tinjauan P25 S1).
```

### bacaBarisTampilan

Pada `export function bacaBarisTampilan(dataFormulir: FormData): IsianBarisTampilan[] {`

```text
Isian `baris` ubahTampilanDokumen (JSON [{ id, nama, ... }]); hanya kolom teks dan urutan yang kuncinya ada.
```

### PANJANG_META_LOG

Pada `export const PANJANG_META_LOG = 200;`

```text
Batas panjang nilai teks di meta log perubahan.
```

### ringkasPerubahan

Pada `export function ringkasPerubahan(lama: Record<string, unknown>, baru: Record<string, unknown>, kolom: readonly`

```text
Meta log UBAH_TAMPILAN: { kolom, dari, ke } untuk kolom yang dikirim; teks dipotong 200 karakter.
```

### catatLogPenjualan

Pada `export async function catatLogPenjualan(klien: KlienDb, pelaku: PelakuLog, data: Omit<DataLog, "modul">): Prom`

```text
---------- Log ----------
```

Pada `export async function catatLogPenjualan(klien: KlienDb, pelaku: PelakuLog, data: Omit<DataLog, "modul">): Prom`

```text
Log aktivitas modul penjualan (D2 §6). Panggil dengan tx yang sama dengan perubahan datanya.
```

## src/lib/foto.ts

### tipeGambar

Pada `function tipeGambar(isi: Uint8Array): string | null {`

```text
Jenis berkas dibaca dari magic bytes, bukan dari file.type yang bisa dipalsukan klien.
```

### bacaFotoDariFormulir

Pada `export async function bacaFotoDariFormulir(`

```text
Membaca foto dari input file multiple; entri kosong yang dikirim browser saat input kosong diabaikan.
```

### bacaFotoDariFormulir > isi

Pada `const isi = new Uint8Array(await b.arrayBuffer());`

```text
Uint8Array<ArrayBuffer>, bukan Buffer: kolom Bytes Prisma 7 menolak Buffer<ArrayBufferLike>
```

## src/lib/hitungDokumenKlien.ts

### AngkaKlien

Pada `export type AngkaKlien = number | string | null | undefined;`

```text
Pratinjau angka dokumen penjualan di peramban (D2 §3.2, §3.4, §3.8): editor baris, ringkasan diskon, fee, PPN, dan
rencana termin. Tanpa Prisma dan tanpa impor apa pun, jadi aman untuk komponen klien (L10). Server tetap sumber
kebenaran (dokumenPenjualan.ts, rencanaTermin.ts); fungsi di sini meniru rumusnya untuk tampilan dan mengembalikan
pesan galat yang sama sebagai `galat` alih-alih melempar.

Semua hitungan memakai sen bulat (BigInt) dengan pembulatan half-up menjauhi nol (sama dengan ROUND_HALF_UP
Decimal), bukan float, sehingga hasilnya sama persis dengan server untuk harga bersen dan frekuensi pecahan. Isian
dibaca seperti uang() di server: dibulatkan ke 2 desimal lebih dulu. Hasil dikembalikan sebagai number untuk tampilan.
```

### MAKS_NOMINAL_SEN

Pada `const MAKS_NOMINAL_SEN = BigInt("10000000000000000");`

```text
Batas nilai termin dan fee nominal server (100.000.000.000.000), dalam sen.
```

### bagiBulat

Pada `function bagiBulat(a: bigint, b: bigint): bigint {`

```text
a / b dibulatkan half-up menjauhi nol (b > 0).
```

### keSen

Pada `function keSen(v: AngkaKlien): bigint | null {`

```text
Isian ke sen (dikali 100, dibulatkan half-up 2 desimal seperti uang()). Kosong = 0. Selain angka desimal sah
(boleh bertanda dan berpangkat, mis. "1e3") = null.
```

### keAngka

Pada `function keAngka(sen: bigint): number {`

```text
Sen ke number tampilan (lewat teks desimal, jadi tanpa galat pembagian float).
```

### angkaKlien

Pada `export function angkaKlien(v: AngkaKlien): number {`

```text
Angka isian: kosong atau tidak sah = 0, dibulatkan 2 desimal seperti server.
```

### nilaiBarisSen

Pada `function nilaiBarisSen(b: BarisKlien): bigint {`

```text
Nilai satu baris dalam sen: jumlah × frekuensi × harga, satu kali pembulatan (nilaiBaris server).
```

### persenDari

Pada `const persenDari = (nilaiSen: bigint, persenSen: bigint) => bagiBulat(nilaiSen * persenSen, SEPULUH_RIBU);`

```text
nilai × persen / 100 dibulatkan ke sen (hitungDiskon, hitungFee, hitungPpn server); keduanya dalam sen.
```

### nilaiBarisKlien

Pada `export function nilaiBarisKlien(b: BarisKlien): number {`

```text
Nilai satu baris: jumlah × frekuensi × harga, satu kali pembulatan; frekuensi kosong = 1; isian tidak sah = 0.
```

### subtotalKlien

Pada `export function subtotalKlien(baris: readonly BarisKlien[]): number {`

```text
Jumlah nilai baris (tiap baris dibulatkan dulu).
```

### ringkasanDokumenKlien

Pada `export function ringkasanDokumenKlien(p: {`

```text
Ringkasan penawaran dan pesanan: total = subtotal - diskon + fee (tanpa PPN), PPN hanya tampilan. `galat` berisi
pesan yang sama dengan server bila isian akan ditolak, dengan urutan pemeriksaan bacaRingkasanDokumen: isian diskon
dan fee dibaca dulu, lalu diskon, lalu fee. Bila ada galat, diskon dan fee pratinjau 0.
```

### pratinjauTerminKlien

Pada `export function pratinjauTerminKlien(`

```text
Pratinjau rencana termin (meniru selesaikanRencana dan brutoRencana): butir terakhir menutup sisa jumlah, sisa persen
(jumlah persen 100), dan sisa nilai kontrak termasuk PPN. Mode kosong = PERSEN.
```

### pratinjauTerminKlien > kecil

Pada `const kecil = hasil.find((h) => h.bruto <= NOL);`

```text
sama dengan periksaBrutoRencana di server: butir bernilai termasuk PPN 0 atau kurang ditolak
```

### prorataSen

Pada `function prorataSen(nilaiPesanan: bigint, subtotalFaktur: bigint, subtotalPesanan: bigint, sudahLain: bigint, `

```text
bagianProrata server: nilai pesanan dibagi menurut subtotal, faktur penutup mengambil sisa, tidak melebihi sisa.
```

### ringkasanFakturKlien

Pada `export function ringkasanFakturKlien(p: {`

```text
Pratinjau faktur penjualan dari pesanan (meniru bacaDiskonFaktur, diskonWarisan, feeFaktur, dan ringkasanFaktur):
- `diskonIsian` null = warisan pesanan (jalur c): PERSEN dari subtotal faktur, NOMINAL prorata dibatasi subtotal.
  Diisi = jalur a (jenis + nilai dari komposer).
- Fee selalu dari pesanan: PERSEN dari subtotal faktur setelah diskon, NOMINAL prorata.
- `menutup` = sesudah faktur ini semua baris pesanan tertagih penuh; `subtotalPesanan` = Σ nilai semua baris pesanan;
  `diskonLain` dan `feeLain` = Σ faktur lain pesanan ini.
DPP = subtotal - diskon + fee, PPN dari DPP, total = DPP + PPN. Bila ada galat, diskon dan fee pratinjau 0.
```

## src/lib/lembarKerja.ts

### Lembar

Pada `export type Lembar = string[][];`

```text
Baca dan tulis lembar kerja sederhana (CSV dan XLSX) tanpa pustaka luar, untuk impor data induk. Hanya lembar pertama
yang dibaca, isinya teks per sel (rumus dibaca hasil terakhirnya, gaya diabaikan). Angka tanggal Excel dikembalikan
sebagai teks angka; pemanggil yang tahu kolomnya tanggal mengubahnya lewat tanggalDariSerialExcel.
```

### bacaCsv

Pada `export function bacaCsv(teks: string): Lembar {`

```text
---------- CSV ----------
```

Pada `export function bacaCsv(teks: string): Lembar {`

```text
CSV dengan pemisah koma atau titik koma (ditebak dari baris pertama), tanda kutip ganda, BOM dibuang.
```

### buatCsv

Pada `export function buatCsv(lembar: Lembar): string {`

```text
CSV berpemisah koma dengan BOM, supaya Excel membaca huruf non ASCII dengan benar.
```

### BATAS_TERURAI

Pada `export const BATAS_TERURAI = 20 * 1024 * 1024;`

```text
---------- ZIP (cukup untuk XLSX) ----------
```

Pada `export const BATAS_TERURAI = 20 * 1024 * 1024;`

```text
Batas total isi zip yang boleh diurai untuk satu berkas XLSX (perlindungan zip bomb, temuan tinjau T1 no. 5).
```

### bacaZip

Pada `function bacaZip(buf: Buffer, batasTerurai = BATAS_TERURAI): { ambil: (nama: string) => Buffer | undefined } {`

```text
Indeks isi zip tanpa mengurai apa pun. `ambil(nama)` mengurai satu bagian saat dibutuhkan, dengan jatah ukuran
terurai bersama untuk seluruh berkas, jadi bagian yang tidak dibaca (gambar, lembar lain) tidak pernah diurai.
```

### bacaZip > eocd

Pada `let eocd = -1;`

```text
End of Central Directory dicari dari belakang (komentar zip boleh ada)
```

### bacaZip > ambil

Pada `} else return undefined;`

```text
metode lain (jarang di XLSX) tidak didukung
```

### buatZip

Pada `h.writeUInt16LE(0x0800, 6);`

```text
nama UTF-8
```

### uraiEntitas

Pada `function uraiEntitas(s: string): string {`

```text
---------- XLSX ----------
```

### amankanXml

Pada `return s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;")`

```text
karakter kendali selain tab/baris baru tidak sah di XML
```

### teksT

Pada `function teksT(xml: string): string {`

```text
Semua teks <t> di dalam potongan XML, digabung (rich text punya beberapa <r><t>).
```

### indeksKolom

Pada `function indeksKolom(ref: string): number {`

```text
"AB12" -> indeks kolom 0-based (27).
```

### bacaXlsx

Pada `export function bacaXlsx(buf: Buffer): Lembar {`

```text
Lembar pertama berkas XLSX sebagai teks per sel.
```

### bacaXlsx > zip

Pada `const zip = bacaZip(buf);`

```text
hanya workbook, relasinya, lembar pertama, dan sharedStrings yang diurai
```

### bacaXlsx > jalurLembar

Pada `let jalurLembar = "xl/worksheets/sheet1.xml";`

```text
lembar pertama menurut workbook.xml lalu relasinya; cadangan sheet1.xml
```

### buatXlsx

Pada `export function buatXlsx(lembar: Lembar, namaLembar = "Data"): Buffer {`

```text
XLSX satu lembar, semua sel teks (inlineStr), baris pertama tebal sebagai kepala kolom.
```

### tanggalDariSerialExcel

Pada `export function tanggalDariSerialExcel(teks: string): string | null {`

```text
Angka seri tanggal Excel (sistem 1900) ke "YYYY-MM-DD"; null bila bukan angka seri yang wajar.
```

### bacaLembarKerja

Pada `export function bacaLembarKerja(buf: Buffer): Lembar {`

```text
CSV atau XLSX menurut tanda tangan isi (zip = XLSX), bukan menurut nama berkas.
```

## src/lib/nomorCetak.ts

### JENIS_NOMOR_CETAK

Pada `export const JENIS_NOMOR_CETAK = ["penawaran", "faktur", "kwitansi", "kwitansi-dp", "tagihan-termin"] as const`

```text
Nomor cetak dokumen penjualan (D2 §3.7): nomor tampil per perusahaan menurut FormatNomor bertoken, terpisah dari
nomor internal (PNW-, FJ-, dst.) yang tetap unik global. Penghitung dinaikkan atomik lewat
INSERT ... ON CONFLICT ... RETURNING di transaksi dokumen pemanggil. Bukan "use server"; fungsi menerima klien
dari pemanggil (alokasiNomorCetak hanya menerima klien transaksi).
```

### JENIS_CETAK_KE_NOMOR

Pada `export const JENIS_CETAK_KE_NOMOR: Record<JenisDokumenCetak, JenisNomorCetak> = {`

```text
Peta kosakata cetak D3 (enum JenisDokumenCetak, dipakai TemplateCetak) ke kosakata D2 (FormatNomor.jenis,
JenisCetakPenjualan, rute /cetak/[jenis]) (SKEMA-CATATAN §9 no. 7).
```

### TOKEN_POLA

Pada `export const TOKEN_POLA = ["PREFIX", "KODE", "YYYY", "YY", "MM", "ROMAN", "SEQ", "SEQ2", "SEQ3"] as const;`

```text
---------- Pola dan periode ----------
```

### isiPola

Pada `export function isiPola(pola: string, a: IsianPola): string {`

```text
Isi pola dengan nilai penghitung. Tahun dan bulan diambil dari tanggal dokumen di ZONA_WAKTU (tanggalIso), bukan
jam server. {SEQ2}/{SEQ3}/{SEQ} hanya menambah nol di depan, tidak pernah memotong (12345 tetap "12345").
```

### periodeReset

Pada `export function periodeReset(reset: ResetNomor, tanggal: Date): string {`

```text
Kunci periode penghitung: "2026" (TAHUNAN), "2026-09" (BULANAN), "-" (TIDAK_PERNAH), di ZONA_WAKTU.
```

### periksaPola

Pada `export function periksaPola(pola: string, reset: ResetNomor): string {`

```text
Validasi pola terhadap token dan jenis reset; mengembalikan pola yang sudah dipangkas.
```

### bacaFormatNomor

Pada `export function bacaFormatNomor(isian: { jenis: unknown; pola: unknown; prefiks?: unknown; kode?: unknown; dig`

```text
Validasi seluruh isian format nomor (D2 §3.7 "Validasi simpan format"), kecuali nomorTerakhir yang butuh basis data
(setelNomorTerakhir). Kosong: prefiks dan kode "", digit 4, kunciDeret = jenis, reset TAHUNAN.
```

### NOMOR_TERAKHIR_MAKS

Pada `export const NOMOR_TERAKHIR_MAKS = 999_999_999;`

```text
---------- Penghitung ----------
```

Pada `export const NOMOR_TERAKHIR_MAKS = 999_999_999;`

```text
Nilai tertinggi yang boleh disetel lewat setelNomorTerakhir.
```

### setelNomorTerakhir

Pada `export async function setelNomorTerakhir(`

```text
Menyetel penghitung periode berjalan (periode dari `tanggal`, bawaan hari ini) untuk melanjutkan nomor manual lama
(mis. D'Pro sudah sampai 080). Tidak boleh lebih kecil dari penghitung sekarang; pembandingan dan penulisan dalam
satu pernyataan supaya tidak berpacu dengan alokasi yang sedang berjalan.
```

Pada `` if (p.nilai > NOMOR_TERAKHIR_MAKS) throw new Error(`Nomor terakhir paling besar ${NOMOR_TERAKHIR_MAKS.toLocale ``

```text
jauh di bawah batas kolom int supaya penghitung masih bisa naik dan melompati nomor terpakai
```

### nomorCetakTerpakai

Pada `export async function nomorCetakTerpakai(klien: KlienDb, jenis: JenisNomorCetak, perusahaanId: string, nomor: `

```text
Benar bila nomor cetak sudah dipakai dokumen lain berjenis sama di perusahaan itu (kecualiId = dokumen yang diubah).
```

### daftarNomorCetakTerpakai

Pada `async function daftarNomorCetakTerpakai(klien: KlienDb, jenis: JenisNomorCetak, perusahaanId: string, daftar: `

```text
Bagian dari `daftar` yang sudah dipakai dokumen berjenis sama di perusahaan itu (satu kueri berindeks).
```

### bacaNomorCetakManual

Pada `export async function bacaNomorCetakManual(`

```text
Nomor cetak isian manual: kosong = null (pemanggil lalu memakai alokasiNomorCetak); selain itu dipangkas, paling
panjang 60, dan unik per perusahaan di tabel jenisnya. Disimpan apa adanya; penghitung tidak naik.
```

### bacaNomorCetakManual > nomor

Pada `const nomor = typeof p.isian === "string" ? p.isian.normalize("NFC").trim() : "";`

```text
NFC supaya nomor yang tampak sama juga sama bagi indeks unik
```

### bacaNomorCetakManual

Pada `if (/[\p{Cc}\p{Cf}\u2028\u2029]/u.test(nomor)) throw new Error("Nomor cetak memuat karakter yang tidak diizink`

```text
kendali C0/C1, karakter format (arah teks, lebar nol, BOM), dan pemisah baris/paragraf Unicode
```

### KlienTransaksi

Pada `export type KlienTransaksi = Prisma.TransactionClient & { $connect?: never };`

```text
Klien transaksi saja. Prisma.TransactionClient sendiri masih menerima `db` (PrismaClient memuat semua kuncinya),
jadi $connect (yang tidak ada di klien transaksi) dilarang supaya TypeScript menolak `db` biasa.
```

### MAKS_LOMPAT_NOMOR_CETAK

Pada `export const MAKS_LOMPAT_NOMOR_CETAK = 10_000;`

```text
Paling banyak sekian nomor di atas penghitung yang diperiksa sebelum alokasi menyerah.
```

### alokasiNomorCetak

Pada `export async function alokasiNomorCetak(tx: KlienTransaksi, p: { perusahaanId: string; jenis: JenisNomorCetak;`

```text
Alokasi nomor cetak di dalam transaksi dokumen yang sama. null bila perusahaan belum punya format untuk jenis itu
atau formatnya nonaktif. ON CONFLICT ... RETURNING mengunci baris penghitung, jadi transaksi bersamaan tidak
mendapat angka sama. Bila nomor hasil penghitung sudah dipakai (mis. nomor manual di depan penghitung), dipakai
nomor bebas terkecil di atasnya (diperiksa per blok, paling jauh MAKS_LOMPAT_NOMOR_CETAK) dan penghitung dinaikkan
ke nomor itu, supaya percobaan berikutnya tidak menabrak nomor yang sama lagi. Indeks unik
[perusahaanId, nomorCetak] tetap penjaga terakhir.
```

Pada `if (/22003|out of range/i.test(String((e as Error)?.message ?? e))) {`

```text
22003 integer out of range: penghitung sudah di batas kolom int (perbaikan tinjauan P10 butir 8)
```

Pada `for (let awal = nilai, ukuran = 1; awal <= batas; awal += ukuran, ukuran = UKURAN_BLOK_LOMPAT) {`

```text
blok pertama hanya nomor hasil penghitung (jalur biasa satu kueri), blok berikutnya UKURAN_BLOK_LOMPAT nomor
```

### bentrokNomorCetak

Pada `export function bentrokNomorCetak(e: unknown): boolean {`

```text
Benar bila galat adalah P2002 dari indeks unik [perusahaanId, nomorCetak] (nama indeks ada di meta adaptor).
```

### simpanNomorCetak

Pada `export async function simpanNomorCetak<T>(nomor: string, kerja: () => Promise<T>): Promise<T> {`

```text
Menjalankan penulisan nomor cetak; P2002 pada unik nomor cetak (dua transaksi bersamaan memakai nomor sama)
diterjemahkan menjadi pesan ramah (KONTRAK-TAMBAHAN P21/P23/P25). Galat lain diteruskan apa adanya.
```

## src/lib/pdf/dokumenPenjualan.ts

### pembacaMinimumLampiran

Pada `export function pembacaMinimumLampiran(pengguna: PenggunaSesi, jenis: JenisCetakPenjualan): PenggunaSesi {`

```text
Inti "Simpan PDF ke Lampiran" dokumen penjualan (D2 §6.2 baris simpanPdfDokumen, D3 §6.2). Server saja, bukan
"use server": aksi src/lib/aksi/pdfPenjualan.ts memanggilnya sesudah wajibHakAksi, dan uji bisa memanggilnya dengan
pengguna buatan. Urutan sama dengan rute GET /cetak/[jenis]/[id]: hak lihat dokumen, opsi dari formulir,
dataCetakPenjualan, dataCetakUntukPengguna, renderPdfDokumenPenjualan. Hak unggah dan pembatasan folder diperiksa
simpanBerkas (hak lampiran jenis dokumen atau berkas.buat).

Berkas tersimpan dibaca siapa pun yang memegang hak lihat lampiran jenisnya, jadi isinya mengikuti pembaca paling
sempit, bukan penyimpan (perbaikan tinjauan P45):
- T1: PDF lampiran SELALU tanpa tanda tangan dan stempel gambar, apa pun isian formulirnya. PDF bertanda tangan hanya
  bisa diunduh langsung lewat rute GET oleh pemegang tanda-tangan-cetak.buat.
- T3: data disaring dataCetakUntukPengguna untuk pengguna sintetis yang hanya memegang hak lihat registri lampiran
  jenis itu (pembacaMinimum), mis. kwitansi tanpa baris faktur, tagihan termin tanpa angka bayar.
```

Pada `export function pembacaMinimumLampiran(pengguna: PenggunaSesi, jenis: JenisCetakPenjualan): PenggunaSesi {`

```text
Pengguna sintetis dengan hak minimum pembaca lampiran jenis cetak itu (hak lihat registri JENIS_LAMPIRAN).
```

### simpanPdfDokumenPenjualan

Pada `export async function simpanPdfDokumenPenjualan(klien: PrismaClient, pengguna: PenggunaSesi, jenis: string, id`

```text
PDF tersimpan sebagai lampiran dokumennya (tag DOKUMEN, nama = nama unduhan rute GET). Versi lama tetap sebagai riwayat.
```

Pada `export async function simpanPdfDokumenPenjualan(klien: PrismaClient, pengguna: PenggunaSesi, jenis: string, id`

```text
`opsi.perekam` hanya untuk uji: merekam teks dan gambar PDF yang disimpan.
```

Pada `if (!bolehLihatHarga(pengguna)) throw new Error(PESAN_UANG_DOKUMEN_DITOLAK);`

```text
PDF dokumen penjualan memuat angka uang, jadi peran tanpa harga tidak boleh membuatnya (tahap 1 butir 7)
```

Pada `if (e instanceof GalatCetak || e instanceof GalatIsiTerlaluTinggi) throw new Error(e.message);`

```text
pesan GalatCetak dan GalatIsiTerlaluTinggi aman ditampilkan; galat render lain hanya dicatat (tinjauan P45 R2)
```

## src/lib/pdf/laporanKeuanganProyek.ts

### Klien

Pada `type Klien = PrismaClient | Prisma.TransactionClient;`

```text
Laporan keuangan satu proyek dalam PDF (D5 §6.4, §6.5; D3 §3.9), padanan pdf_finance.py HKA. Server saja.
- dataLaporanKeuanganProyek menyusun angka dari fungsi yang sama dengan halaman /proyek/[id]/keuangan
  (ringkasanKeuanganProyek dan rincianRealisasi), jadi PDF tidak pernah berbeda dari layar. Bagian bagi hasil dan
  pembayaran ke mitra hanya dimuat untuk pemegang bagi-hasil.lihat; tanpa hak itu baris bagi laba di biaya ikut
  dibuang (rincianRealisasi denganBagiHasil false) dan jumlahnya hanya tampil sebagai keterangan. Dokumen pendapatan
  disaring hak lihat per jenis, sama dengan tab Pendapatan.
- buatPdfLaporanKeuanganProyek hanya menggambar (A4, Carlito, tanpa kop dan tanpa tanda tangan, angka gaya titik).
- simpanLaporanKeuanganProyek menyimpan PDF ke jenis lampiran laporan-keuangan-proyek; aksi server di
  src/lib/aksi/laporanKeuanganProyek.ts memanggilnya sesudah wajibHakAksi. Berkas itu dibaca setiap pemegang
  anggaran-proyek.lihat, jadi isinya selalu versi lampiran (dataLaporanKeuanganLampiran, perbaikan tinjauan P45 T2):
  tanpa bagian bagi hasil, tanpa pembayaran ke mitra, tanpa baris bagi laba, dan pendapatan hanya sebagai total.
```

### DataLaporanKeuanganProyek > biaya > baris

Pada `baris: BarisBiayaLaporan[];`

```text
urut tanggal naik, tanpa baris akun Bagi Hasil Mitra Proyek
```

### DataLaporanKeuanganProyek > biaya > terpotong

Pada `terpotong: boolean;`

```text
baris jurnal lebih banyak dari batas; tabel hanya memuat baris terbaru
```

### DataLaporanKeuanganProyek > biaya > total

Pada `total: Desimal;`

```text
Σ baris tabel
```

### DataLaporanKeuanganProyek > biaya > dibayarPerusahaan

Pada `dibayarPerusahaan: Desimal;`

```text
biaya aktual dikurangi talangan mitra yang disetujui
```

### DataLaporanKeuanganProyek > biaya > ditalangiMitra

Pada `ditalangiMitra: Desimal;`

```text
Σ talangan mitra yang disetujui (modal yang dikembalikan)
```

### DataLaporanKeuanganProyek > biaya > bagiLabaTersembunyi

Pada `bagiLabaTersembunyi: Desimal | null;`

```text
Σ bagi laba mitra yang disembunyikan karena pembaca tanpa bagi-hasil.lihat; null bila pembaca memegangnya
```

### DataLaporanKeuanganProyek > bagiHasil

Pada `bagiHasil: BagiHasilProyek | null;`

```text
null bila pembaca tidak memegang bagi-hasil.lihat (D5 §9.1 B20)
```

### DataLaporanKeuanganProyek > pembayaranMitra

Pada `pembayaranMitra: PembayaranMitraLaporan[];`

```text
pembayaran ke mitra yang disetujui, urut tanggal naik; kosong tanpa bagi-hasil.lihat dan pembayaran-mitra.lihat
```

### DataLaporanKeuanganProyek > versiLampiran

Pada `versiLampiran: boolean;`

```text
true = versi lampiran berkas (hak minimum pembaca lampiran): pendapatan hanya total, tanpa daftar dokumen
```

### dataLaporanKeuanganProyek

Pada `export async function dataLaporanKeuanganProyek(klien: Klien, proyekId: string, pengguna: PenggunaSesi): Promi`

```text
Data laporan; null bila proyek tidak ada. Tidak memeriksa anggaran-proyek.lihat: rute dan aksi memeriksanya lebih dulu.
```

### dataLaporanKeuanganProyek > pendapatan

Pada `const pendapatan: BarisPendapatanLaporan[] = [];`

```text
2. Pendapatan: jenis dan urutan sama dengan tab Pendapatan
```

### dataLaporanKeuanganProyek > rinci

Pada `const rinci = await rincianRealisasi(klien, proyekId, { denganBagiHasil: lihatBagi });`

```text
4. Biaya aktual: rincian yang sama dengan tab Biaya, baris bagi laba tidak termasuk biaya aktual
```

### dataLaporanKeuanganProyek > bh

Pada `const bh = kp.bagiHasil;`

```text
6. Pembayaran ke mitra: hanya yang disetujui (muatBagiHasil), urut tanggal naik
```

### dataLaporanKeuanganLampiran

Pada `export async function dataLaporanKeuanganLampiran(klien: Klien, proyekId: string, pengguna: PenggunaSesi): Pro`

```text
Data laporan untuk berkas lampiran laporan-keuangan-proyek (perbaikan tinjauan P45 T2): disusun untuk pengguna
sintetis yang hanya memegang hak lihat registri lampiran itu (anggaran-proyek.lihat), jadi tidak memuat bagi hasil,
pembayaran ke mitra, baris bagi laba, maupun daftar dokumen pendapatan, apa pun hak penyimpannya.
```

### namaBerkasLaporanKeuangan

Pada `export function namaBerkasLaporanKeuangan(p: { kode: string; nama: string }): string {`

```text
Nama berkas `Laporan-Keuangan-{kode}-{nama}.pdf` (D5 §6.4 butir 6, aturan HKA): dari nama proyek hanya huruf, angka,
spasi, `-`, `_`, dipangkas, spasi menjadi `-`, paling panjang 60 karakter, kosong menjadi `proyek`.
```

### HITAM

Pada `const HITAM = "#111111";`

```text
---------- Gambar ----------
```

### nilaiUang

Pada `function nilaiUang(d: DataLaporanKeuanganProyek): Desimal[] {`

```text
Semua nilai uang laporan, untuk satu jumlah desimal per dokumen (pola desimalDokumen D3 §3.4).
```

### buatPdfLaporanKeuanganProyek

Pada `export async function buatPdfLaporanKeuanganProyek(d: DataLaporanKeuanganProyek, opsi: { perekam?: Perekam } =`

```text
PDF laporan keuangan proyek (D5 §6.5). Galat GalatIsiTerlaluTinggi diteruskan ke pemanggil.
```

### buatPdfLaporanKeuanganProyek > judulBagian

Pada `const judulBagian = (teks: string, ruang = 16) => {`

```text
Judul bagian 11 pt dengan jarak 7 mm di atasnya; `ruang` = tinggi yang harus muat bersama judul (mm).
```

### buatPdfLaporanKeuanganProyek > kunciNilai

Pada `const kunciNilai = (kolomMm: number[], baris: ([string, string, boolean] | null)[][]) => {`

```text
Kunci-nilai tanpa garis; `kolom` dalam mm, baris berisi pasangan [label, nilai, tebal].
```

### buatPdfLaporanKeuanganProyek

Pada `k.teks("LAPORAN KEUANGAN PROYEK", { x: x0, lebar: W, ukuran: 8, font: "B", warna: ABU, jarakHuruf: 0.8 });`

```text
1. Kepala
```

Pada `judulBagian("1. Ringkasan");`

```text
1. Ringkasan
```

Pada `judulBagian("2. Pendapatan");`

```text
2. Pendapatan
```

Pada `judulBagian("3. Anggaran vs aktual");`

```text
3. Anggaran vs aktual
```

Pada `judulBagian("4. Biaya aktual dan pembayar");`

```text
4. Biaya aktual dan pembayar
```

Pada `if (b.terpotong)`

```text
tinjauan P45 R1: jumlah baris yang benar-benar tercetak, karena baris bagi laba di dalam batas sudah dibuang
```

### buatPdfLaporanKeuanganProyek > bh

Pada `const bh = d.bagiHasil;`

```text
5. Penyelesaian dan bagi hasil (hanya bagi-hasil.lihat)
```

### buatPdfLaporanKeuanganProyek

Pada `judulBagian("5. Penyelesaian dan bagi hasil", 95);`

```text
padanan CondPageBreak(95 mm) HKA: bagian penyelesaian tidak dimulai di dasar halaman
```

Pada `if (d.pembayaranMitra.length > 0) {`

```text
6. Pembayaran ke mitra
```

### simpanLaporanKeuanganProyek

Pada `export async function simpanLaporanKeuanganProyek(klien: PrismaClient, pengguna: PenggunaSesi, proyekId: strin`

```text
---------- Simpan ke berkas ----------
```

Pada `export async function simpanLaporanKeuanganProyek(klien: PrismaClient, pengguna: PenggunaSesi, proyekId: strin`

```text
Simpan laporan sebagai lampiran `laporan-keuangan-proyek` proyek itu (D5 §6.2 baris simpanLaporanKeuanganKeBerkas):
hak lihat diperiksa di sini, hak unggah dan pembatasan folder diperiksa simpanBerkas (anggaran-proyek.ubah atau
berkas.buat). Berkas bertag DOKUMEN; perusahaan, proyek, dan folder KEUANGAN diturunkan dari registri. Log UNGGAH
(simpanBerkas) dan CETAK (meta disimpanKeBerkas, berkasId) ditulis dalam satu transaksi. Galat yang aman
ditampilkan dilempar sebagai Error biasa.
```

Pada `export async function simpanLaporanKeuanganProyek(klien: PrismaClient, pengguna: PenggunaSesi, proyekId: strin`

```text
`opsiUji.perekam` hanya untuk uji: merekam teks PDF yang disimpan.
```

Pada `if (e instanceof GalatIsiTerlaluTinggi) throw new Error(e.message);`

```text
GalatIsiTerlaluTinggi berpesan aman; galat lain hanya dicatat
```

## src/lib/penomoran.ts

### nomorDokumenBerikutnya

Pada `export async function nomorDokumenBerikutnya(delegasi: DelegasiBernomor, prefix: string) {`

```text
Nomor dokumen berurutan per prefix per tahun, mis. PSJ-2026-0007.
Mengambil nomor terakhir yang ada (bukan count), jadi aman walau ada data yang pernah dihapus.
Catatan: masih ada celah race condition kalau dua user submit di milidetik yang sama -
unique constraint di kolom `nomor` akan menolak yang kedua, bukan diam-diam duplikat.
```

## src/lib/tipeBerkas.ts

### KeluargaBerkas

Pada `export type KeluargaBerkas = "gambar" | "pdf" | "lembar" | "video" | "arsip" | "lain";`

```text
Jenis berkas yang diterima, nama tampil, dan kepala Content-Disposition (D7 §3.3.2, §3.3.3, §3.3.10).
Murni (tanpa basis data), jadi boleh dipakai komponen klien. Tipe selalu ditentukan dari magic bytes yang
harus cocok dengan keluarga ekstensinya; File.type dari klien tidak pernah dipercaya.
```

Pada `export type KeluargaBerkas = "gambar" | "pdf" | "lembar" | "video" | "arsip" | "lain";`

```text
Keluarga tampilan berkas (ikon di halaman Berkas).
```

### TEKS

Pada `function TEKS(isi: Uint8Array): boolean {`

```text
Teks: tanpa byte 00 di 8 KB pertama dan seluruh isi UTF-8 sah.
```

### EKSTENSI_DITERIMA

Pada `export const EKSTENSI_DITERIMA: readonly string[] = Object.keys(ATURAN);`

```text
Ekstensi yang diterima (untuk atribut accept di klien; server tetap memeriksa isi).
```

### isiBerbahaya

Pada `const isiBerbahaya = (isi: Uint8Array) => teksPada(isi, "MZ") || awalan(isi, [0x7f, 0x45, 0x4c, 0x46]) || teks`

```text
Isi yang selalu ditolak apa pun ekstensinya: program Windows (MZ), ELF, dan skrip (#!).
```

### ekstensiNama

Pada `export function ekstensiNama(nama: string): string {`

```text
Ekstensi huruf kecil dari nama asli, atau "" bila tidak ada.
```

### deteksiTipe

Pada `export function deteksiTipe(isi: Uint8Array, namaAsli: string): HasilDeteksiTipe {`

```text
Deteksi tipe dari magic bytes (D7 §3.3.2). Ekstensi di luar tabel, isi yang tidak cocok, dan nama tanpa ekstensi ditolak.
```

### keluargaDariMime

Pada `export function keluargaDariMime(tipeMime: string): KeluargaBerkas {`

```text
Keluarga tampilan dari tipeMime tersimpan.
```

### disajikanInline

Pada `export function disajikanInline(tipeMime: string): boolean {`

```text
Benar bila berkas bertipe ini disajikan inline (gambar raster dan PDF).
```

### potongAman

Pada `export function potongAman(teks: string, batas: number): string {`

```text
Potong teks paling banyak `batas` unit UTF-16 tanpa membelah pasangan surrogate (emoji di batas ikut dibuang
utuh), lalu ganti surrogate tunggal yang mungkin sudah ada dengan U+FFFD supaya hasilnya selalu UTF-16 sah.
```

### utf16Sah

Pada `export function utf16Sah(teks: string): string {`

```text
Surrogate tunggal diganti U+FFFD (pengganti String.prototype.toWellFormed yang belum ada di lib ES2017).
```

### bersihkanNamaBerkas

Pada `export function bersihkanNamaBerkas(nama: string, ekstensi: string): string {`

```text
Nama tampil yang aman (D7 §3.3.3): NFC, tanpa karakter kendali dan / \ : * ? " < > |, spasi rapi, tanpa titik/spasi
di tepi, ekstensi hasil deteksi selalu di akhir (tidak ganda), total paling panjang 200 karakter.
Tambahan dari D7: karakter format Unicode (Cf: pengatur arah teks seperti U+202E, lebar nol, BOM), kendali C1, dan
pemisah baris/paragraf U+2028/U+2029 ikut dibuang supaya nama tidak bisa menyamarkan ekstensinya di tampilan.
Pemotongan per code point, jadi emoji di batas tidak terbelah.
```

### kepalaDisposisi

Pada `export function kepalaDisposisi(jenis: "inline" | "attachment", nama: string): string {`

```text
Kepala Content-Disposition RFC 5987: filename ASCII aman dan filename* UTF-8.
```

### kepalaDisposisi > tersandi

Pada `` const tersandi = encodeURIComponent(utf16Sah(nama)).replace(/['()*!]/g, (c) => `%${c.charCodeAt(0).toString(16 ``

```text
encodeURIComponent membiarkan ' ( ) * ! yang bukan attr-char RFC 5987, jadi ikut disandikan. Surrogate tunggal
diganti dulu karena encodeURIComponent melemparnya sebagai URIError.
```

## src/lib/tujuanDokumen.ts

### SumberTujuan

Pada `export type SumberTujuan = { mode: "STANDAR" | "EVENT"; namaEvent: string | null };`

```text
Tujuan dokumen penjualan yang diisi otomatis (permintaan user Desember 2026). Isian manual Kepada dan U.p. sudah
dihapus dari formulir; kolom lama di basis data dibiarkan tetapi tidak dibaca lagi. Dipakai data cetak dan halaman
detail, jadi yang tampil di layar sama dengan yang tercetak. Tanpa impor server supaya aman dipakai di mana saja.

- Kepada: nama event untuk dokumen mode event (bila nama event diisi), selain itu nama pelanggan.
- U.p.: nama kontak pelanggan, kalau kosong nama pelanggan. Dikosongkan bila sama persis dengan Kepada supaya nama
  yang sama tidak tercetak dua kali.
```

### PERINGATAN_REKENING_KOSONG

Pada `export const PERINGATAN_REKENING_KOSONG = "REKENING PERUSAHAAN BELUM DIISI. Isi di Pengaturan > Perusahaan seb`

```text
Pesan di dokumen cetak bila perusahaan penerbit belum punya nomor rekening (tidak pernah mengarang rekening).
```
