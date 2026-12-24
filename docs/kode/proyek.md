# Catatan kode: proyek

## src/app/api/integrasi/v1/acara-absen/[absenEventId]/route.ts

### Berkas

```text
PUT /api/integrasi/v1/acara-absen/{absenEventId}: tautan acara absen ke Proyek; proyekId null melepas tautan.
```

## src/app/api/integrasi/v1/proyek/route.ts

### Berkas

```text
GET /api/integrasi/v1/proyek?status=&diubahSejak= untuk pilihan proyek di form acara dproabsent (internal, HMAC).
```

## src/komponen/acuan-event/BantuanTabel.tsx

### angka

Pada `const angka = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 2 });`

```text
Dua panel bantu di atas tabel RAB: usulan qty menurut skala, dan kebutuhan yang biasanya ada di jenis event ini.
```

## src/komponen/acuan-event/EditorRancangan.tsx

### DataHarga

Pada `export type DataHarga = {`

```text
Editor rancangan RAB. `harga` null bagi peran tanpa grade-event.kelola: isian NET dan kartu biaya tidak dirender, dan
datanya memang tidak dikirim server. `resmi` = harga resmi hitungan server untuk butir terpilih, null selama grade
belum dipilih; peran tanpa `harga` hanya membacanya. Isian memakai state, dan simpan memanggil aksi langsung (bukan
<form action>) supaya isian tetap utuh saat server menolak. Halaman memasang ulang komponen ini lewat key={versi}
sesudah tersimpan. data-label ditulis di sini (teksnya sama dengan judul kolom) supaya label isian di HP sudah ada
sejak HTML pertama, tidak menunggu LabelTabelKartu.
```

### DataHarga > marginDisetujui

Pada `marginDisetujui: number | null;`

```text
Margin di potret persetujuan; null = belum disetujui, dipakai margin grade saat ini.
```

### Baris

Pada `type Baris = ButirTim & { teksJumlah: string; harga: Harga | null; teksNet: string };`

```text
Angka disimpan sebagai teks isian supaya "1," yang belum selesai diketik tidak hilang.
```

### EditorRancangan > satuanResmi

Pada `const satuanResmi = (b: Baris): number | null | undefined => {`

```text
Harga resmi satuan: null = belum ada harga, undefined = baru dicentang dan dihitung server sesudah disimpan.
```

### EditorRancangan > totalResmi

Pada `const totalResmi = resmi && !berubah ? resmi.total : baris.filter((b) => b.pilih).reduce((t, b) => t + (jumlah`

```text
sesudah tersimpan dipakai total server, selama diubah dipakai jumlah baris di layar
```

## src/komponen/acuan-event/FormRancangan.tsx

### KartuContoh

Pada `export type KartuContoh = {`

```text
Formulir rancangan baru: jenis event, RAB contoh, lalu nama dan skala. `harga` hanya dikirim server ke pemegang
grade-event.kelola. Contoh pertama di tiap jenis (barangnya paling banyak) terpilih dari awal.
```

## src/komponen/acuan-event/LencanaRancangan.tsx

### LencanaRancangan

Pada `export default function LencanaRancangan({ status, diterapkan, proyek }: { status: StatusPersetujuan; diterapk`

```text
Status satu rancangan acuan event di daftar dan di kepala halamannya.
```

## src/komponen/acuan-event/TabelRab.tsx

### HargaTabel

Pada `export type HargaTabel = {`

```text
Editor rancangan berbentuk tabel RAB. `harga` null bagi peran tanpa grade-event.kelola: NET, margin, harga jual lama,
dan setelan persennya tidak dirender dan memang tidak dikirim server. `resmi` = harga resmi hitungan server per kunci
barang, null selama grade belum dipilih; peran tanpa `harga` hanya membacanya.

Komponen tidak dipasang ulang sesudah disimpan, supaya lipatan, saringan, dan letak kursor tetap. Harga dibaca dari
props menurut kunci, sedangkan isian tinggal di keadaan. `versiDasar` = versi yang menjadi dasar isian di layar: bila
props membawa versi lain sementara ada isian yang belum disimpan, isian dan versi lama dipertahankan supaya server
menolak simpanannya, bukan menimpa pekerjaan orang lain diam-diam.
```

### HargaTabel > marginDisetujui

Pada `marginDisetujui: number | null;`

```text
Margin di potret persetujuan; null = belum disetujui, dipakai margin grade saat ini.
```

### HargaTabel > contoh

Pada `contoh: { nama: string; net: number; jual: number; tanda: string | null } | null;`

```text
Total di RAB contoh sebagai pembanding; null = mulai dari tabel kosong.
```

### PropsTabel > tab

Pada `tab: { kunci: string; label: string; isi: ReactNode }[];`

```text
Tab lain di samping tabel, isinya dirender server.
```

### TabelRab

Pada `useEffect(() => {`

```text
isian barang atau bagian yang baru ditambahkan langsung difokuskan
```

### TabelRab > hitung

Pada `const hitung = useMemo(() => isi.barang.map((b) => {`

```text
Angka tiap barang. Objek net dipertahankan per baris oleh memo BarisBarang lewat isinya, bukan identitasnya.
```

### TabelRab > totalJual

Pada `const totalJual = resmi && !berubah ? resmi.total : hitung.reduce((t, x) => t + (x.jumlah ?? 0), 0);`

```text
sesudah tersimpan dipakai total server, selama diubah dipakai jumlah baris di layar
```

### TabelRab > simpan

Pada `if (suntingan.current === pada) setBerubah(false);`

```text
yang diketik selagi menyimpan belum ikut terkirim, jadi tetap dihitung belum tersimpan
```

### TabelRab > bukaMenu > r

Pada `const r = tombol.getBoundingClientRect(), w = wadah.current!.getBoundingClientRect();`

```text
letaknya dihitung terhadap wadah, bukan layar, jadi menu ikut bergulir bersama barisnya
```

### TabelRab > tombolKeyboard

Pada `const tombolKeyboard = (e: KeyboardEvent<HTMLDivElement>) => {`

```text
Enter turun satu baris di kolom yang sama (Shift+Enter naik), Alt+panah menggeser barang, Ctrl atau Cmd+S menyimpan.
```

## src/komponen/acuan-event/keadaanTabel.ts

### Hapusan

Pada `type Hapusan = { nama: string; barang: { b: BarisUi; posisi: number }[]; bagian?: { b: Bagian; posisi: number `

```text
Keadaan tabel RAB di peramban: bagian, barang, dan hapusan yang masih bisa diurungkan. Urutan barang di larik adalah
urutan di tiap bagian; urutan antarbagian mengikuti larik bagian.
```

### kunciBaru

Pada `` export const kunciBaru = (awalan: "tambahan-" | "b") => `${awalan}${Date.now().toString(36)}-${(nomor++).toStr ``

```text
Kunci baris atau bagian baru; server hanya menerima huruf kecil, angka, dan tanda hubung.
```

### pereduksiTabel > cocok

Pada `const cocok = saran.get(a.nama.toLowerCase());`

```text
nama yang dipilih dari saran ikut mengisi satuan, ukuran, dan kategorinya selama barisnya belum disentuh
```

### pereduksiTabel > ada

Pada `const ada = new Set(bagian.map((b) => b.id));`

```text
bagian asalnya bisa sudah dihapus sesudah barang ini; barangnya lalu masuk ke bagian pertama
```

## src/komponen/beranda/PanelProyek.tsx

### STATUS_PROYEK_AKTIF

Pada `export const STATUS_PROYEK_AKTIF = "BERJALAN";`

```text
Status proyek yang dianggap aktif di beranda (pilihan status data induk: BERJALAN, SELESAI, BATAL).
```

### BARIS_TAMPIL

Pada `const BARIS_TAMPIL = 10;`

```text
Jumlah baris proyek yang ditampilkan; total tetap dari semua proyek aktif dalam lingkup.
```

### teksPersen

Pada `` export const teksPersen = (p: Desimal | null) => (p === null ? "-" : `${Number(p).toLocaleString("id-ID", { mi ``

```text
Persen margin seragam satu desimal, mis. "35,0%".
```

### PanelProyek

Pada `export default async function PanelProyek({ pengguna, perusahaanId }: { pengguna: PenggunaSesi; perusahaanId: `

```text
Tab "Keuangan Proyek" beranda: proyek berjalan dalam lingkup perusahaan dengan pendapatan (kontrak), tagihan,
penerimaan, anggaran, biaya aktual, dan margin kas (rumus D5 §3.7, biaya dari jurnal bertanda proyek seperti LPJ).
Dijaga anggaran-proyek.lihat (HAK.md), jadi nama proyek selalu menaut ke /proyek/{id}/keuangan yang memakai hak
yang sama; tautan ke LPJ hanya bagi pemegang rekonsiliasi.lihat.
```

## src/komponen/proyek/AngkaMargin.tsx

### AngkaMargin

Pada `export default function AngkaMargin({ nilai, persen }: { nilai: { toString(): string }; persen?: { toString():`

```text
Angka margin (D5 §7.3, padanan Margin HKA): rose bila negatif, persen kecil di sampingnya bila ada.
```

## src/komponen/proyek/FilterProyek.tsx

### FilterProyek

Pada `export default function FilterProyek({`

```text
Saringan proyek di atas daftar (D5 §7.3): formulir GET dengan satu pilihan "proyek". "Semua proyek" = tanpa
saringan, "Tanpa proyek" = dokumen tanpa proyek. Proyek yang diarsipkan atau batal tidak ditawarkan kecuali sedang
terpilih, dan status selain Berjalan ditulis sebagai akhiran. `tambahan` berisi parameter lain yang ikut
dipertahankan (mis. q dan saringan lain); halaman selalu kembali ke halaman 1.

Pilihan dengan tetikus atau sentuhan langsung dikirim (D5 §7.3). Perubahan lewat panah papan ketik tidak dikirim,
karena di Windows panah pada pilihan yang tertutup langsung mengganti nilai; pengguna papan ketik menekan Enter
atau tombol "Terapkan" yang muncul saat mendapat fokus (tinjauan P15 butir 5).

Id proyek yang ada tetapi tidak ada di `daftar` (mis. proyek perusahaan lain sesudah lingkup diganti) tetap tampil
sebagai "Proyek di luar lingkup" supaya saringan yang aktif terlihat (tinjauan P15 butir 4).
```

Pada `<button type="submit" className="tombol tombol-garis tombol-kecil sr-only focus:not-sr-only">`

```text
tersembunyi sampai mendapat fokus (Tab dari pilihan); tanpa JS pengguna juga memakainya
```

## src/komponen/proyek/IsianBarisAnggaran.tsx

### AwalBarisAnggaran

Pada `export type AwalBarisAnggaran = {`

```text
Isian baris anggaran proyek dengan pilihan Katalog Biaya: Kategori dulu, lalu Item di kategori itu. Data pilihan
dimuat sekali di server (muatPilihanKatalogBiaya) dan disaring di sini tanpa permintaan baru. Item terpilih mengisi
satuan dan harga baku yang tidak bisa diketik (harga paten); pengguna cukup mengisi jumlah, rencana terhitung. Server
menghitung ulang dari katalog, jadi angka di sini hanya pratinjau. "Tanpa item katalog" = uraian dan rencana bebas.
```

### AwalBarisAnggaran > itemBiayaId

Pada `itemBiayaId: string | null;`

```text
Salinan item di baris yang sedang diubah
```

### IsianBarisAnggaran > itemLama

Pada `const itemLama = awal?.itemBiayaId && awal.satuan && awal.hargaSatuan ? { id: awal.itemBiayaId, nama: awal.des`

```text
item baris lama tetap dikenali walau sudah nonaktif atau tidak ada lagi di kategori ini (salinannya yang dipakai)
```

### IsianBarisAnggaran > refKategori

Pada `const refKategori = useRef<HTMLSelectElement>(null);`

```text
React mengosongkan formulir sesudah aksi server selesai (juga saat galat). Pilihan terkendali ditulis ulang
sesudah reset bawaan (microtask) supaya yang tampil tetap sama dengan state.
```

### IsianBarisAnggaran > gantiKategori

Pada `if (itemId && !pilihan.item.some((i) => i.id === itemId && i.kategoriIds.includes(k)) && !(itemLama && itemId `

```text
item yang tidak ada di kategori baru dilepas
```

### IsianBarisAnggaran

Pada `{terpilih ? (`

```text
kunci berbeda per mode supaya React tidak memakai ulang <input> uraian bebas sebagai isian jumlah terkendali
```

## src/komponen/proyek/IsianBayarMitra.tsx

### AngkaBayarMitra

Pada `export type AngkaBayarMitra = {`

```text
Angka mitra untuk isian bayar (sudah Number). null bila pengguna tidak memegang bagi-hasil.lihat.
```

### AngkaBayarMitra > modalTerutang

Pada `modalTerutang: number;`

```text
jumlah bawaan MODAL: modal terutang, paling banyak sisa modal
```

### AngkaBayarMitra > sisaModal

Pada `sisaModal: number;`

```text
sisa modal seperti batas server: talangan disetujui dikurangi pengembalian modal yang belum ditolak (termasuk draf)
```

### IsianBayarMitra

Pada `export default function IsianBayarMitra({ mitra, mitraAwal }: { mitra: MitraIsianBayar[]; mitraAwal?: string }`

```text
Isian mitra, jenis, dan jumlah Pembayaran ke Mitra (D5 §7.2). Jenis bawaan MODAL bila modal mitra masih terutang,
jumlah bawaan = terutang jenis itu, dan keduanya diisi ulang saat mitra atau jenis diganti. Tanpa angka (pengguna
tanpa hak lihat bagi hasil) isian tetap bisa dipakai tanpa nilai bawaan. Server tetap memvalidasi semuanya.
```

## src/komponen/proyek/LencanaProyek.tsx

### LencanaProyek

Pada `export default function LencanaProyek({ proyek }: { proyek: { kode: string; nama: string; warna?: string | nul`

```text
Lencana proyek: titik warna + nama proyek, kode sebagai judul (padanan ProjectBadge HKA, D5 §7.3). Tidak dirender
bila dokumen tanpa proyek. Dipakai domain lain di kolom daftar mereka.
```

## src/komponen/proyek/PanelHargaJualUsulan.tsx

### rp

Pada `` const rp = (v: { toString(): string }) => `Rp ${Number(v.toString()).toLocaleString("id-ID", { maximumFraction ``

```text
Panel "Harga jual usulan" di keuangan proyek (src/lib/gradeEvent.ts). Hanya untuk pemegang grade-event.kelola
(Superadmin dan Pemilik); bagi peran lain komponen ini tidak memuat apa pun, jadi grade dan margin tidak ikut
terkirim ke peramban. Biaya = total anggaran proyek (ringkasan.anggaran dari ringkasanKeuanganProyek, baris anggaran
tanpa PPN). Grade dipilih di panel ini juga, bukan di formulir data induk Proyek yang dipakai Admin. Usulan dihitung
saat halaman dibuka dan tidak mengubah penawaran, faktur, atau nilai kontrak.
```

## src/komponen/proyek/PilihWarnaProyek.tsx

### NAMA_WARNA

Pada `const NAMA_WARNA: Record<(typeof WARNA_PROYEK)[number], string> = {`

```text
Nama warna untuk pembaca layar, urut WARNA_PROYEK.
```

### PilihWarnaProyek

Pada `export default function PilihWarnaProyek({ nilai, nonaktif = false }: { nilai: string | null; nonaktif?: boole`

```text
Pilihan warna proyek (D5 §7.3): radio `name="warna"` delapan contoh warna ditambah "Tanpa warna" (nilai kosong).
Komponen server tanpa hook; warna di luar daftar (data lama) tetap terpilih sebagai satu pilihan tambahan.
```

## src/komponen/proyek/TitikWarnaProyek.tsx

### WARNA_PROYEK_BAWAAN

Pada `export const WARNA_PROYEK_BAWAAN = "#71717a";`

```text
Warna bawaan proyek tanpa warna (abu-abu HKA).
```

### TitikWarnaProyek

Pada `export default function TitikWarnaProyek({ warna }: { warna?: string | null }) {`

```text
Titik warna proyek 10 px (D5 §7.3). Warna sudah divalidasi #rrggbb saat disimpan; tanpa warna memakai abu-abu.
Tanpa hook, jadi bisa dipakai di komponen server maupun klien.
```

## src/komponen/sdm/EditorHonorEvent.tsx

### EditorHonorEvent

Pada `export default function EditorHonorEvent({ proyekId, barisAwal }: { proyekId: string; barisAwal: BarisHonorSer`

```text
Baris Honor Event dari rekap absen. Upah dari absen tidak bisa diubah di sini; yang bisa diubah hanya hari kerja
(dasar rata-rata harian PPh 21 pekerja lepas) dan potongan kasbon crew lepas. Angka dihitung ulang di server.
```

## src/lib/acuanEvent.ts

### DASAR_HARGA

Pada `export const DASAR_HARGA = ["terendah", "median", "tertinggi"] as const;`

```text
Acuan RAB per jenis event: tipe dan hitungan murni, tanpa basis data dan tanpa Prisma, supaya dipakai server dan
komponen klien. Acuan dihitung dari RAB nyata di luar repo dan dimuat lewat skrip/impor-acuan-event.ts.

Rancangan = daftar butir. Tiap butir punya jumlah dan tiga harga NET (terendah, median, tertinggi) yang sudah
dikalikan skala event. NET, grade, dan margin hanya untuk pemegang grade-event.kelola (Superadmin dan Pemilik).
Penyusun lain (Admin) hanya menerima harga resmi yang sudah dibulatkan, dihitung di src/lib/persetujuanAcuan.ts.
Peran lain menerima ButirTim dari butirUntukTim, yang disusun dari daftar kolom yang boleh.
```

### Butir > harga

Pada `harga: Harga | null;`

```text
NET satuan dari acuan; null = belum ada harga.
```

### Butir > netIsi

Pada `netIsi: number | null;`

```text
NET satuan yang diisi Pemilik, mengalahkan harga acuan.
```

### ButirTim

Pada `export type ButirTim = Omit<Butir, "harga" | "netIsi">;`

```text
Butir tanpa satu pun angka harga.
```

### susunButir

Pada `export function susunButir(acuan: IsiAcuan, skala: Skala): Butir[] {`

```text
Butir awal dari acuan untuk satu skala. Kebutuhan wajib dan sering terpilih, opsional tidak.
```

### susunButir > perSatuan

Pada `const perSatuan = !!k.jumlah && (k.cara === "per satuan" ? !!k.hargaNet : !k.biayaNet);`

```text
tanpa NET pun jumlahnya tetap berguna (misalnya medali satu per peserta); harganya diisi menyusul
```

### susunButir > b

Pada `const b = k.biayaNet;`

```text
rentang mengikuti skala yang sama dengan median
```

### netSatuan

Pada `export function netSatuan(b: Pick<Butir, "harga" | "netIsi">, dasar: DasarHarga): number | null {`

```text
NET satuan yang berlaku: isian Pemilik, lalu harga acuan menurut dasar yang dipilih. null = belum ada harga.
```

### ringkasRancangan

Pada `export function ringkasRancangan(butir: readonly Butir[], dasar: DasarHarga): RingkasanRancangan {`

```text
Total butir terpilih. Butir tanpa harga tidak dihitung nol diam-diam: namanya dikembalikan di tanpaHarga.
```

### hargaResmiPratinjau

Pada `export function hargaResmiPratinjau(net: number, marginPersen: number): number {`

```text
Pratinjau harga resmi satuan di peramban selagi Pemilik mengedit: NET / (1 - margin), dibulatkan ke atas menjadi dua
angka penting (di bawah Rp100: rupiah bulat). Hasilnya sama dengan hargaResmi di src/lib/persetujuanAcuan.ts, yang
menjadi sumber angka tersimpan; di sini dihitung dengan BigInt karena Prisma.Decimal tidak dibawa ke klien.
```

### HargaResmiTampil

Pada `export type HargaResmiTampil = { satuan: Record<string, number | null>; total: number };`

```text
Harga resmi untuk ditampilkan. `satuan` hanya berisi butir terpilih; null = belum ada harga dan tidak masuk total.
```

### butirUntukTim

Pada `export function butirUntukTim(b: Butir): ButirTim {`

```text
Butir untuk peran tanpa NET: disusun dari kolom yang boleh, jadi kolom baru tidak ikut terkirim tanpa sengaja.
```

### tanggalDariHariH

Pada `export function tanggalDariHariH(hariH: string, selisih: number): string {`

```text
Tanggal kalender (YYYY-MM-DD) dari hari H ditambah selisih hari; hMulai -30 = 30 hari sebelum hari H.
```

### AWALAN_KUNCI_ACUAN

Pada `export const AWALAN_KUNCI_ACUAN = "acuan:";`

```text
Awalan BarisAnggaranProyek.kunciSumber untuk baris hasil penerapan rancangan: acuan:<id rancangan>:<kunci butir>.
```

### gabungKiriman

Pada `export function gabungKiriman(tersimpan: readonly Butir[], kiriman: readonly KirimanButir[], opsi: { bolehNet:`

```text
Menggabungkan kiriman formulir ke butir tersimpan. Nama, kategori, satuan, dan harga butir acuan selalu dari server.
`bolehNet` false: NET dari kiriman diabaikan dan NET tersimpan dipertahankan. Bila skala berubah, jumlah yang masih
sama dengan hitungan lama ikut dihitung ulang, sedangkan jumlah yang sudah diubah tim dibiarkan. Butir tersimpan yang
tidak ada di kiriman hanya dihapus bila berupa tambahan.
```

## src/lib/aksi/acuanEvent.ts

### MODUL

Pada `const MODUL = "acuan-event" as const;`

```text
Aksi rancangan RAB dari acuan event (src/lib/acuanEvent.ts). Menyusun, mengajukan, dan menarik kembali cukup dengan
acuan-event.kelola. NET, dasar harga, grade, persetujuan, revisi, dan penerapan ke anggaran proyek menuntut
grade-event.kelola (Superadmin dan Pemilik), dan diperiksa di sini, bukan hanya dengan menyembunyikan isian.

Status memakai StatusPersetujuan dan kolom yang sama dengan dokumen lain (src/lib/persetujuan.ts):
  DRAFT atau DITOLAK (dikembalikan) > MENUNGGU > DISETUJUI > diterapkan, dan revisi mengembalikan DISETUJUI ke DRAFT.
Tidak lewat BERKAS dan setujuiDokumen karena dua aturannya berbeda: Pemilik boleh menyetujui rancangannya sendiri tanpa
mengajukan, dan tiap transisi menuntut nomor versi supaya yang disetujui persis yang dilihat.
Keterangan log dan notifikasi terbaca Admin, jadi tidak memuat NET, dasar harga, grade, margin, atau harga.
```

### buatRancangan

Pada `export async function buatRancangan(fd: FormData) {`

```text
Isian `contoh` menentukan bentuknya: kunci ContohRab atau teks kosong (tabel kosong) menghasilkan rancangan berbentuk
tabel. Tanpa isian itu yang dibuat bentuk lama yang diringkas per kebutuhan; formulirnya sudah tidak ada, tetapi
jalurnya dipertahankan supaya bentuk lama tetap teruji selama rancangannya masih bisa dibuka.
```

### kunciRancangan

Pada `async function kunciRancangan(tx: Prisma.TransactionClient, id: string, versi: number, pengguna: { id: string `

```text
Mengunci baris rancangan, lalu menolak yang tidak terakses dan formulir usang. Status diperiksa pemanggil.
```

### pastikanBisaDiubah

Pada `function pastikanBisaDiubah(r: Keadaan, pemeriksa: boolean) {`

```text
`pemeriksa` = pemegang grade-event.kelola, yang boleh membetulkan rancangan selagi memeriksa.
```

### bacaSetelanHarga

Pada `function bacaSetelanHarga(k: { dasarHarga?: string; gradeKode?: string }, bolehNet: boolean): { dasarHarga?: D`

```text
Dasar harga dan grade hanya dibaca dari pemegang NET; kiriman peran lain diabaikan.
```

### simpanTabelRancangan

Pada `export async function simpanTabelRancangan(id: string, k: KirimanTabelRancangan): Promise<number> {`

```text
Menyimpan rancangan berbentuk tabel, lalu mengembalikan versi barunya. Persentase fee dan PPN hanya dari pemegang NET.
```

### ajukanRancangan

Pada `export async function ajukanRancangan(id: string, versi: number) {`

```text
DRAFT atau DITOLAK menjadi MENUNGGU. Pemilik diberi notifikasi dan rancangannya muncul di halaman Persetujuan.
```

### tarikRancangan

Pada `export async function tarikRancangan(id: string, versi: number) {`

```text
MENUNGGU kembali ke DRAFT atas permintaan penyusun.
```

### beritahuHasil

Pada `async function beritahuHasil(tx: Prisma.TransactionClient, r: { id: string; nama: string; perusahaanId: string`

```text
Notifikasi hasil pemeriksaan ke pengaju, atau ke pembuatnya bila disetujui tanpa pernah diajukan.
```

### kembalikanRancangan

Pada `export async function kembalikanRancangan(id: string, versi: number, catatan: string) {`

```text
MENUNGGU menjadi DITOLAK dengan catatan wajib; penyusun membetulkan lalu mengajukan lagi.
```

### setujuiRancangan

Pada `export async function setujuiRancangan(id: string, versi: number, totalDilihat: number) {`

```text
Menyetujui rancangan dan menyimpan potret harga resminya. Boleh dari DRAFT, DITOLAK, atau MENUNGGU, termasuk rancangan
yang dibuat penyetujunya sendiri. `totalDilihat` = total harga resmi di layar penyetuju; margin grade diatur di halaman
lain dan tidak menaikkan versi rancangan, jadi tanpa pembanding ini harga yang terkunci bisa berbeda dari yang dilihat.
```

### revisiRancangan

Pada `export async function revisiRancangan(id: string, versi: number) {`

```text
DISETUJUI kembali ke DRAFT. Potret lamanya tetap tersimpan sebagai riwayat untuk Pemilik.
```

### volume

Pada `` const volume = (b: ButirPotret) => (b.qty === undefined ? `${b.jumlah.toLocaleString("id-ID")} ${b.satuan}` :  ``

```text
Qty dan freq ditulis terpisah untuk rancangan berbentuk tabel, supaya terbaca seperti di RAB-nya.
```

### STATUS_PENERIMA

Pada `const STATUS_PENERIMA = ["BERJALAN", "DITUNDA"];`

```text
Proyek yang boleh menerima rancangan: masih berjalan atau ditunda.
```

### BarisTerapan

Pada `type BarisTerapan = { deskripsi: string; vendor: string | null; rencana: string; catatan: string; kategoriId: `

```text
Yang ditulis saat penerapan, disimpan di RancanganEvent.penerapan sebagai pembanding pembatalan.
```

### Penerapan

Pada `type Penerapan = { proyekId: string; proyekKode: string; baris: BarisTerapan[];`

```text
null = grade proyek tidak diubah
```

### terapkanRancangan

Pada `export async function terapkanRancangan(id: string, versi: number, proyekId: string, pasangGrade: boolean) {`

```text
Tiap butir di potret persetujuan menjadi satu baris anggaran proyek, memakai NET dari potret. Management Fee dan PPN
bukan biaya, jadi tidak menjadi baris, dan Proyek.nilaiKontrak tidak diubah: Pemilik mengisinya sendiri di data proyek. Satuan, jumlah, dan harga
satuan ditulis di catatan karena CHECK BarisAnggaranProyek_item_check hanya mengizinkan kolomnya untuk baris item
Katalog Biaya. Urutan kunci: rancangan, lalu proyek. Rancangan yang sudah diterapkan ditolak, jadi klik ganda tidak
menggandakan baris.
```

### selisihBaris

Pada `function selisihBaris(ditulis: BarisTerapan[], ada: (Omit<BarisTerapan, "rencana" | "kunciSumber"> & { kunciSu`

```text
Nama baris yang isinya tidak lagi sama dengan yang ditulis saat penerapan, beserta sebabnya.
```

### batalkanPenerapan

Pada `export async function batalkanPenerapan(id: string, versi: number) {`

```text
Membatalkan penerapan: semua baris anggaran acuan:<id>: dihapus dan rancangan kembali DISETUJUI. Ditolak bila ada baris
yang sudah diubah, dihapus, atau dirujuk data lain, supaya pekerjaan orang tidak hilang. Grade proyek yang ikut
dipasang dikembalikan hanya bila belum disentuh lagi. Bila proyeknya sudah dihapus, barisnya ikut hilang bersama
proyek, jadi yang dilepas tinggal rancangannya.
```

Pada `` await tx.$queryRaw`SELECT 1 FROM "BarisAnggaranProyek" WHERE "proyekId" = ${p.proyekId} AND starts_with("kunci ``

```text
dikunci dulu supaya baris yang sedang diubah pengguna lain tidak terhapus tanpa terbaca
```

## src/lib/aksi/anggaranProyek.ts

### MODUL

Pada `const MODUL = "anggaran-proyek" as const;`

```text
Aksi anggaran proyek (D5 §3.5, §3.6, §6.2): baris anggaran, sinkron dari penawaran atau pesanan, dan samakan
anggaran biaya LPJ. Baris anggaran adalah anak proyek tanpa jurnal; perusahaan log = perusahaan proyek. Aksi ini
dipakai tab Anggaran di halaman /proyek/{id}/keuangan.
```

### IsianItem

Pada `type IsianItem = { itemBiayaId: string; jumlah: Desimal; pakaiHargaTerbaru: boolean };`

```text
Item Katalog Biaya terpilih: jumlah dari isian; nama, satuan, dan harga dibaca dari katalog di server (harga paten).
```

### bacaIsianBaris

Pada `function bacaIsianBaris(fd: FormData): IsianBaris {`

```text
Isian baris anggaran (D5 §3.5); kategori diselesaikan di dalam transaksi. Dengan item Katalog Biaya (itemBiayaId),
uraian dan rencana dari formulir diabaikan: uraian = nama item, rencana = jumlah × harga baku (selesaikanItem).
```

### selesaikanItem

Pada `async function selesaikanItem(`

```text
Salinan item Katalog Biaya untuk baris (harga paten): item baru harus aktif, terverifikasi, dan ada di kategori
terpilih, lalu nama, satuan, dan harganya disalin. Baris yang sudah memakai item yang sama mempertahankan salinan
lamanya (perubahan harga katalog tidak mengubah anggaran yang sudah disusun) kecuali pengguna mencentang "pakai
harga baku terbaru". Tanpa item: kolom salinan dikosongkan.
```

### uraianLog

Pada `` const uraianLog = (s: SalinanItem) => (s.itemBiayaId && s.jumlah && s.hargaSatuan ? `${s.deskripsi} (${format( ``

```text
Keterangan log: "Sewa sound (2 paket × Rp 3.500.000)" atau uraian bebas.
```

### selesaikanKategori

Pada `async function selesaikanKategori(tx: Parameters<typeof cariAtauBuatKategori>[0], isian: IsianBaris): Promise<`

```text
kategoriBaru terisi = cari atau buat kategori itu; selain itu kategoriId wajib ada.
```

### ambilProyek

Pada `return pastikanTerakses(await db.proyek.findUnique({ where: { id: String(proyekId ?? "") }, select: { id: true`

```text
proyek perusahaan lain = tidak ditemukan (temuan tinjau T1 no. 1)
```

### pastikanAdaKategori

Pada `async function pastikanAdaKategori() {`

```text
Kategori bawaan diterapkan malas bila tabel kategori masih kosong (D5 §3.4).
```

### ambilBaris

Pada `async function ambilBaris(proyekId: string, barisId: string) {`

```text
Baris harus milik proyek dari argumen terikat (padanan _item HKA).
```

### ubahBarisAnggaran

Pada `export async function ubahBarisAnggaran(proyekId: string, barisId: string, dataFormulir: FormData) {`

```text
Ubah lima isian baris; kolom sumber (acuan, sumber, kunci, tanda, tanda hilang) tidak disentuh.
```

### ubahBarisAnggaran > catatan

Pada `const catatan = punyaHak(pengguna, "grade-event.kelola") ? isian.catatan : gabungCatatan(lama.catatan, isian.c`

```text
peran tanpa NET hanya melihat sebagian catatan; potongan yang tersembunyi tidak boleh hilang karena simpanannya
```

### hapusBarisAnggaran

Pada `export async function hapusBarisAnggaran(proyekId: string, barisId: string) {`

```text
Hapus fisik; sinkron berikutnya membuat ulang baris impor yang dihapus (D5 §3.5).
```

### bacaSumber

Pada `function bacaSumber(v: string): { jenis: JenisSumberAnggaran; id: string } {`

```text
Isian `sumber` = "penawaran:{id}" atau "pesanan:{id}".
```

### sinkronAnggaranDariDokumen

Pada `export async function sinkronAnggaranDariDokumen(proyekId: string, dataFormulir: FormData) {`

```text
Impor (panggilan pertama untuk dokumen itu) atau sinkron anggaran dari penawaran atau pesanan proyek yang sama
(D5 §3.6). Transaksi mengunci dokumen sumber (FOR SHARE) lalu baris proyek (FOR NO KEY UPDATE), dan baris dokumen
dibaca sesudahnya, sehingga dua sinkron serentak berjalan bergiliran dan tidak menggandakan baris, serta tidak
saling mengunci dengan hapus atau ubah dokumen (tinjauan P34 S1).
```

### samakanAnggaranBiayaProyek

Pada `export async function samakanAnggaranBiayaProyek(proyekId: string) {`

```text
Samakan anggaran biaya event (kolom lama yang dibaca LPJ) dengan total rencana anggaran (D5 §3.5). Hanya lewat
tombol, tidak pernah otomatis. Hak anggaran-proyek.ubah DAN data-induk.tulis. Ditolak bila proyek belum punya baris
anggaran; tombolnya juga tidak ditampilkan dalam keadaan itu.
```

Pada `if (total._count === 0) throw new Error("Proyek belum punya baris anggaran");`

```text
proyek lama tanpa baris anggaran: jangan menolkan angka LPJ yang sudah dipakai (tinjauan P34 R3)
```

## src/lib/aksi/gradeEvent.ts

### simpanMarginGrade

Pada `export async function simpanMarginGrade(dataFormulir: FormData) {`

```text
Aksi grade event (src/lib/gradeEvent.ts). Keduanya hanya untuk pemegang grade-event.kelola (Superadmin dan Pemilik,
HAK_TERTINGGI_SAJA) dan diperiksa di sini, bukan hanya dengan menyembunyikan formulir. Margin per grade adalah
pengaturan global, jadi hanya pengguna berakses ke semua perusahaan yang boleh mengubahnya (seperti tarif PPh 21).
Setiap perubahan dicatat di log aktivitas modul "grade-event" dengan nilai lama dan baru; modul itu hanya terlihat
bagi pemegang grade-event.kelola. Mengubah margin tidak menyentuh data proyek: usulan harga dihitung saat dilihat.
```

Pada `export async function simpanMarginGrade(dataFormulir: FormData) {`

```text
Simpan margin keempat grade. Isian `margin-A` dst. wajib; `lama-A` dst. = nilai saat formulir dibuka (cegah timpa).
```

### tetapkanGradeProyek

Pada `export async function tetapkanGradeProyek(proyekId: string, dataFormulir: FormData) {`

```text
Tetapkan grade proyek dari isian `grade` (A sampai D, kosong = hapus grade). Tidak mengubah dokumen apa pun.
```

Pada `` await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`grade-proyek:${proyek.id}`}))`; ``

```text
kunci nasihat per proyek (bukan kunci baris Proyek, supaya urutan kunci keuangan proyek tidak terganggu):
dua penetapan serentak tercatat berurutan dengan nilai lama yang benar
```

## src/lib/aksi/katalog.ts

### HAK

Pada `const HAK = "katalog.kelola" as const;`

```text
Aksi katalog harga (hak `katalog.kelola`). Kategori = KelompokBarang dua tingkat, item = Barang. Penyusun dokumen
tidak memanggil aksi ini; mereka hanya memilih item di formulir penawaran dan pesanan.
```

### simpanKategoriKatalog

Pada `export async function simpanKategoriKatalog(id: string | null, dataFormulir: FormData) {`

```text
---------------------------------------------------------------- kategori
```

Pada `export async function simpanKategoriKatalog(id: string | null, dataFormulir: FormData) {`

```text
Tambah (id null) atau ubah kategori. Induk harus kategori tingkat atas; kategori yang punya anak tetap di atas.
```

### aturAktifKategoriKatalog

Pada `export async function aturAktifKategoriKatalog(id: string, aktif: boolean) {`

```text
Aktifkan atau nonaktifkan kategori. Item di dalamnya tidak diubah, tetapi tidak ditawarkan selama kategorinya nonaktif.
```

### urutkanKatalog

Pada `export async function urutkanKatalog(jenis: "kategori" | "item", wadahId: string | null, ids: string[]) {`

```text
Simpan urutan saudara: `ids` = semua kategori satu induk (atau semua item satu kategori) dalam urutan baru. Daftar
harus persis sama himpunannya dengan isi tingkat itu sekarang, supaya urutan dari layar basi ditolak.
```

### urutkanKatalog > terlihat

Pada `const terlihat: string[] = [];`

```text
item perusahaan yang tidak boleh diakses tidak tampil, jadi urutannya dipertahankan di belakang
```

### KomponenMasukan

Pada `type KomponenMasukan = { komponenId: string; jumlah: Desimal };`

```text
---------------------------------------------------------------- item
```

### bacaKomponen

Pada `function bacaKomponen(raw: FormDataEntryValue | null): KomponenMasukan[] {`

```text
Isian `komponen` (JSON [{komponenId, jumlah}]) formulir item. Kosong = bukan paket.
```

### simpanItemKatalog

Pada `export async function simpanItemKatalog(id: string | null, dataFormulir: FormData): Promise<string> {`

```text
Tambah (id null) atau ubah item katalog. Item baru berjenis JASA dengan kode KTL berikutnya; pemiliknya dipilih di
formulir (bawaan perusahaan utama) dan tidak bisa diganti di sini sesudahnya. Harga paket dihitung dari komponen.
Perubahan harga dicatat di RiwayatHargaBarang dan log, lalu paket yang memakai item ini dihitung ulang.
Dokumen yang sudah tersimpan tidak disentuh.
```

### simpanItemKatalog > titipanKlien

Pada `const titipanKlien = dataFormulir.get("titipanKlien") === "on";`

```text
titipan klien (hadiah uang, voucher, honor juri) bukan produk DPRO: disimpan untuk catatan, tidak ditawarkan
```

### simpanItemKatalog > hasilId > hargaKomponen

Pada `let hargaKomponen: { harga: Desimal; jumlah: Desimal; belum: boolean }[] = [];`

```text
komponen: ada, bukan diri sendiri, bukan paket, milik perusahaan yang sama atau bersama; item yang sudah jadi
komponen paket lain tidak boleh menjadi paket (satu tingkat)
```

### simpanItemKatalog > hasilId

Pada `await pastikanPaketAktifBersih(tx, barang.id);`

```text
paket aktif tanpa komponen titipan atau nonaktif, dan item yang jadi titipan tidak boleh tetap di paket aktif
```

### aturAktifItemKatalog

Pada `export async function aturAktifItemKatalog(id: string, aktif: boolean) {`

```text
Aktifkan atau nonaktifkan item. Nonaktif = tidak ditawarkan lagi di pemilih dokumen; dokumen lama tetap.
```

Pada `await pastikanPaketAktifBersih(tx, b.id);`

```text
komponen paket aktif tidak boleh dinonaktifkan; paket berkomponen titipan atau nonaktif tidak boleh diaktifkan
```

## src/lib/aksi/katalogBiaya.ts

### Tx

Pada `type Tx = Prisma.TransactionClient;`

```text
Aksi Katalog Biaya (src/lib/katalogBiaya.ts), dipakai halaman /data-induk/katalog-biaya. Semua butuh hak
katalog-biaya.kelola. Pemilik dan Superadmin (peran tertinggi) menambah item terverifikasi, mengubah harga, nama,
satuan, dan status aktif langsung; peran lain menambah item yang menunggu verifikasi, dan mengajukan harga, nama,
satuan, dan status aktif baru ke Pemilik (satu pengajuan per jenis per item). Kategori dan catatan berlaku langsung
untuk semua pemegang hak; hapus dan verifikasi khusus Pemilik/Superadmin. Log memakai modul anggaran-proyek (katalog
dipakai anggaran proyek, dan pemegang hak lihat anggaran yang melihat halamannya).
```

### bacaKategori

Pada `async function bacaKategori(klien: Tx, fd: FormData): Promise<{ id: string; nama: string }[]> {`

```text
Kategori terpilih (kotak centang name="kategoriId"), minimal satu, semuanya harus ada.
```

### namaBentrok

Pada `function namaBentrok(e: unknown): boolean {`

```text
Galat unik namaKunci item (dua tambah serentak dengan nama sama).
```

### tambahItemBiaya

Pada `export async function tambahItemBiaya(dataFormulir: FormData) {`

```text
---------- Tambah item ----------
```

Pada `export async function tambahItemBiaya(dataFormulir: FormData) {`

```text
Item baru. Pemilik/Superadmin: langsung terverifikasi dan harga pertamanya tercatat di riwayat. Peran lain: item
MENUNGGU (belum muncul di pilihan baris anggaran) dan pengajuan ITEM_BIAYA_BARU dikirim ke Pemilik.
```

### ubahHargaItemBiaya

Pada `export async function ubahHargaItemBiaya(id: string, dataFormulir: FormData) {`

```text
---------- Ubah harga (langsung atau pengajuan) ----------
```

Pada `export async function ubahHargaItemBiaya(id: string, dataFormulir: FormData) {`

```text
Harga baru item terverifikasi. Pemilik/Superadmin: berlaku langsung dan tercatat di riwayat dan log. Peran lain:
pengajuan HARGA_ITEM_BIAYA dengan nilai lama dan baru, satu pengajuan menunggu per item. `hargaDilihat` = harga yang
tampil saat formulir dibuka; bila sudah berubah, pengguna diminta memuat ulang supaya tidak mengajukan dari potret usang.
```

### ubahItemBiaya

Pada `export async function ubahItemBiaya(id: string, dataFormulir: FormData): Promise<void> {`

```text
---------- Ubah rincian item ----------
```

Pada `export async function ubahItemBiaya(id: string, dataFormulir: FormData): Promise<void> {`

```text
Rincian item selain harga. Semua pemegang hak mengubah kategori dan catatan langsung. Nama, satuan, dan status aktif:
Pemilik/Superadmin langsung; peran lain lewat pengajuan ke Pemilik, satu per bidang yang berubah (nama dan satuan ikut
menentukan arti harga, jadi diperlakukan seperti harganya). Isian tersembunyi namaDilihat, satuanDilihat, dan
aktifDilihat memuat nilai saat formulir dibuka; bila sudah berubah, pengguna diminta memuat ulang supaya formulir
usang tidak mengembalikan nilai lama. Harga tidak diubah di sini.
```

Pada `if (ubahSatuan) await pastikanTanpaPengajuanHarga(tx, item, "mengganti satuan");`

```text
satuan baru mengubah arti harga; pengajuan harga yang menunggu dibuat untuk satuan lama
```

### verifikasiItemBiaya

Pada `export async function verifikasiItemBiaya(id: string) {`

```text
---------- Verifikasi dan hapus (Pemilik/Superadmin) ----------
```

Pada `export async function verifikasiItemBiaya(id: string) {`

```text
Verifikasi langsung oleh Pemilik/Superadmin untuk item yang menunggu tanpa pengajuan (item impor yang perlu dicek)
atau item yang pengajuannya sudah ditolak. Item dengan pengajuan menunggu diputuskan dari halaman Persetujuan.
```

### hapusItemBiaya

Pada `export async function hapusItemBiaya(id: string) {`

```text
Hapus item yang belum pernah dipakai baris anggaran (yang sudah dipakai cukup dinonaktifkan).
```

## src/lib/aksi/kategoriAnggaran.ts

### MODUL

Pada `const MODUL = "anggaran-proyek" as const;`

```text
Aksi kategori anggaran proyek dan pemetaan akun beban (D5 §3.4, §6.2), hak `kategori-anggaran.ubah` (DESAIN H2).
Kategori dan pemetaan global untuk semua perusahaan, jadi log tanpa perusahaan. Halaman pemakainya
/pengaturan/kategori-anggaran dibuat paket halaman proyek; aksi di sini tidak me-redirect.
```

### namaBentrok

Pada `function namaBentrok(e: unknown): boolean {`

```text
P2002 pada namaKunci: nama kategori sudah dipakai (balapan antara pemeriksaan dan tulis).
```

### ubahKategoriAnggaran

Pada `export async function ubahKategoriAnggaran(id: string, dataFormulir: FormData) {`

```text
Ganti nama (kategori bawaan juga boleh); keunikan dicek ulang.
```

### hapusKategoriAnggaran

Pada `export async function hapusKategoriAnggaran(id: string) {`

```text
Hapus kategori yang bukan bawaan dan tidak dipakai baris anggaran maupun item Katalog Biaya; pemetaannya ikut terhapus (Cascade).
```

Pada `if (galatMasihDipakai(e)) {`

```text
baris anggaran ditambahkan di antara pemeriksaan dan hapus (FK Restrict)
```

### simpanPemetaanKategori

Pada `export async function simpanPemetaanKategori(dataFormulir: FormData) {`

```text
Pemetaan akun beban ke kategori (D5 §3.4): isian `kategori_{akunId}` = id kategori, atau kosong untuk menghapus
pemetaan (akun mengikuti pemetaan induknya). Hanya akun yang isiannya dikirim yang diproses. Akun harus berjenis
BEBAN (rinci maupun kelompok); akun Bagi Hasil Mitra Proyek ditolak. Semua perubahan dalam satu transaksi dengan
kunci advisory, dan log UBAH_PEMETAAN hanya bila ada yang berubah.
```

Pada `await pastikanTerakses(a, "Akun tidak ditemukan");`

```text
akun milik perusahaan di luar AksesPerusahaan pengguna = tidak ditemukan (temuan tinjau T1 no. 1)
```

### siapkanKategoriBawaan

Pada `export async function siapkanKategoriBawaan() {`

```text
Tombol "Siapkan kategori bawaan": terapkanKategoriAnggaranBawaan, log BUAT bila ada yang dibuat.
```

## src/lib/aksi/penugasan.ts

### PANJANG_PERAN

Pada `const PANJANG_PERAN = 60;`

```text
Penugasan karyawan ke proyek (PenugasanProyek, brief integrasi 7.1). Karyawan perusahaan mana pun boleh ditugaskan ke
proyek perusahaan mana pun: crew dicatat di perusahaan utama dan bekerja di event perusahaan lain lewat penugasan,
biayanya ditagih antar perusahaan. Mengubah penugasan butuh hak tulis data induk Proyek; honor hanya boleh diisi
pemegang sdm.tulis dan hanya tampil bagi pemegang sdm.lihat. Tidak ada jurnal.
```

### galatUnik

Pada `const galatUnik = (e: unknown) => (e as { code?: unknown } | null)?.code === "P2002";`

```text
Pelanggaran kunci unik Prisma (karyawan, proyek, peran).
```

### tambahPenugasan > proyek

Pada `const proyek = await pastikanTerakses(await db.proyek.findUnique({ where: { id: String(proyekId ?? "") }, sele`

```text
proyek perusahaan lain = tidak ditemukan (temuan tinjau T1 no. 1); karyawan perusahaan mana pun tetap boleh ditugaskan
```

### tambahPenugasan > keterangan

Pada `` keterangan: `${karyawan.kode} - ${karyawan.nama} ditugaskan sebagai ${peran}${honor ? ", dengan honor" : ""}`, ``

```text
Nominal honor tidak dicatat: log modul proyek terbaca pemegang hak proyek tanpa sdm.lihat (temuan tinjau T1 no. 7)
```

### hapusPenugasanFormulir

Pada `export async function hapusPenugasanFormulir(proyekId: string, penugasanId: string) {`

```text
Dipakai lewat .bind(null, proyekId, penugasanId); argumen useActionState diabaikan
```

## src/lib/aksi/proyek.ts

### POLA_WARNA

Pada `const POLA_WARNA = /^#[0-9a-f]{6}$/;`

```text
Tampilan proyek (D5 §3.1): warna lencana dan nama klien teks bebas. Tidak menjurnal. Hak data-induk.tulis. Halaman
/proyek/[id] dibuat paket halaman proyek; formulirnya memakai ubahTampilanProyekFormulir dengan pesanSukses
"Tampilan proyek disimpan".
```

### ubahTampilanProyek > proyek

Pada `const proyek = await pastikanTerakses(await db.proyek.findUnique({ where: { id: String(proyekId ?? "") }, sele`

```text
proyek perusahaan lain = tidak ditemukan (temuan tinjau T1 no. 1)
```

## src/lib/catatanAnggaran.ts

### PEMISAH

Pada `const PEMISAH = /(\s*\|\s*|,\s+|;\s*|\.\s+|\s*\n\s*)/;`

```text
Catatan baris anggaran hasil impor RAB dan penerapan rancangan memuat harga, misalnya "Volume 2 Unit, jual satuan
Rp ..., NET satuan Rp ...". Bagi peran tanpa grade-event.kelola, potongan yang memuat harga dibuang di server sebelum
dirender. Data di basis data tidak diubah, dan potongan yang tersembunyi disambung lagi saat baris itu disimpan.
```

### RUMUS

Pada `const RUMUS = /=\s*\(?\d|\)\s*\+\s*\d/;`

```text
Rumus perkalian dari sel Excel, misalnya "=(3*4*250)+1000", biasanya hitungan harga dalam ribuan.
```

### VOLUME

Pada `const VOLUME = /^(volume|ukuran|hitungan rab)\b/i;`

```text
Volume dan ukuran boleh berangka besar, asal tidak menyebut harga.
```

### catatanTanpaHarga

Pada `export const catatanTanpaHarga = (catatan: string | null): string | null => (catatan ? pilah(catatan).tampil |`

```text
Catatan yang boleh dibaca peran tanpa NET; null bila tidak ada yang tersisa.
```

### gabungCatatan

Pada `export function gabungCatatan(lama: string | null, baru: string | null): string | null {`

```text
Catatan yang disimpan saat peran tanpa NET mengubah baris: potongan harga yang tidak ia lihat tetap ada.
```

## src/lib/contohRab.ts

### Basis

Pada `type Basis = Pick<Prisma.TransactionClient, "contohRab">;`

```text
Bacaan ContohRab untuk rancangan berbentuk tabel. Hasil pencariHarga memuat NET dan hanya dipakai di server; yang boleh
ke peramban hanya saranBarang, yang isinya nama, satuan, ukuran, dan kategori.
```

### pencariHarga

Pada `export async function pencariHarga(basis: Basis, acuan: IsiAcuan, skala: Skala): Promise<CariHarga> {`

```text
NET untuk barang yang baru ditambahkan: dari acuan jenis event ini, lalu dari barang RAB lama bernama dan bersatuan sama.
Beberapa RAB dengan nama yang sama menjadi rentang terendah, median, tertinggi.
```

### saranBarang

Pada `export async function saranBarang(basis: Basis, jenis: string): Promise<SaranBarang[]> {`

```text
Nama barang yang pernah ada di RAB lama, satu per nama, tanpa harga. RAB sejenis didahulukan.
```

## src/lib/filterProyek.ts

### FilterProyek

Pada `export type FilterProyek = "" | "tanpa" | string;`

```text
Saringan proyek bersama lewat parameter "?proyek=" (D5 §6.3, §7.3), pengganti useProjectFilter/useProjectScope HKA.
Berkas ini murni (hanya `import type`), jadi aman diimpor komponen klien FilterProyek maupun halaman server.
- ""       = semua proyek (tanpa saringan)
- "tanpa"  = dokumen tanpa proyek
- lainnya  = id proyek
Model tanpa kolom proyekId sendiri (faktur, penerimaan, retur) dibungkus pemanggil lewat relasi induknya, mis.
`{ pesanan: whereFilterProyek(f) }`; saringan tidak dipasang sama sekali bila f === "". Bila relasi induknya opsional
(mis. FakturPenjualan.pesananId), pakai whereFilterProyekLewat supaya dokumen tanpa induk ikut "Tanpa proyek".
```

### STATUS_TERSEMBUNYI

Pada `const STATUS_TERSEMBUNYI = new Set(["DIARSIP", "BATAL"]);`

```text
Status proyek yang tidak ditawarkan di pilihan (D5 §3.1), kecuali sedang terpilih.
```

### POLA_ID

Pada `const POLA_ID = /^[A-Za-z0-9_-]{1,64}$/;`

```text
Bentuk id yang diterima (cuid dan id buatan seed); nilai lain dianggap "semua" supaya parameter rusak tidak menyaring apa pun.
```

### bacaFilterProyek

Pada `export function bacaFilterProyek(param: ParamHalaman): FilterProyek {`

```text
Nilai "?proyek=" dari searchParams halaman. Larik memakai nilai pertama; nilai kosong atau tidak sah = "" (semua).
```

### whereFilterProyek

Pada `export function whereFilterProyek(f: FilterProyek): { proyekId?: string | null } {`

```text
Penyaring Prisma: {} untuk semua, { proyekId: null } untuk tanpa proyek, { proyekId } untuk satu proyek.
```

### WhereLewat

Pada `type WhereLewat<R extends string, K extends string> = Partial<Record<R, { proyekId: string | null }>> & {`

```text
Penyaring lewat relasi induk yang opsional (tinjauan P15 butir 10B). "Tanpa proyek" mencakup dokumen tanpa induk
(`kolomFk` null) dan dokumen yang induknya tanpa proyek; satu proyek = induknya berproyek itu.
Contoh: `whereFilterProyekLewat("pesanan", "pesananId", f)`.
```

### proyekBawaan

Pada `export function proyekBawaan(param: ParamHalaman, pilihan?: readonly { id: string }[]): string | null {`

```text
Proyek bawaan formulir baru dari "?proyek=" (setara defaultProject HKA): id bila parameternya id proyek, null untuk
"" dan "tanpa". Bila `pilihan` diberikan (mis. hasil daftarProyekAktif(db, lingkup.perusahaanId)), id hanya dipakai
bila ada di pilihan itu, jadi proyek perusahaan lain, diarsipkan, atau batal tidak pernah terpilih otomatis.
```

### filterProyekSah

Pada `export async function filterProyekSah(klien: Klien, f: FilterProyek): Promise<FilterProyek> {`

```text
Id proyek yang sudah tidak ada dianggap "semua" (perilaku HKA). "" dan "tanpa" dikembalikan apa adanya.
```

### opsiFilterProyek

Pada `export function opsiFilterProyek<T extends ProyekPilihan>(daftar: readonly T[], nilai: FilterProyek): T[] {`

```text
Proyek yang ditawarkan FilterProyek: semua kecuali yang diarsipkan atau batal, ditambah proyek yang sedang terpilih
walau statusnya tersembunyi. Urutan masukan dipertahankan.
```

## src/lib/gradeEvent.ts

### KODE_GRADE

Pada `export const KODE_GRADE = ["A", "B", "C", "D"] as const;`

```text
Grade event (permintaan Andrew 14 Des 2026): proyek diberi grade A sampai D, tiap grade punya margin yang dicari.
Berkas ini murni (tanpa basis data): daftar grade, pembaca isian margin, dan rumus harga jual usulan. Tabelnya
GradeEvent dan GradeProyek (migrasi 20261214090000_grade_event); halaman dan aksinya hanya untuk pemegang
grade-event.kelola (Superadmin dan Pemilik, HAK_TERTINGGI_SAJA).

Margin dihitung dari harga jual: hargaJual = biaya / (1 - margin/100), dibulatkan ke rupiah bulat (setengah ke atas).
Biaya 1.000.000 dengan margin 20% menjadi 1.250.000, laba kotornya 250.000 (20% dari harga jual).
Fitur ini hanya memberi usulan: tidak ada faktur, penawaran, nilaiKontrak, atau dokumen lain yang diubah.
```

### MARGIN_AWAL

Pada `export const MARGIN_AWAL: Record<KodeGrade, number> = { A: 20, B: 15, C: 10, D: 5 };`

```text
Nilai awal acuan, sama dengan isi migrasi; Superadmin dan Pemilik bebas mengubahnya di Pengaturan › Grade Event.
```

### pastikanMarginSah

Pada `export function pastikanMarginSah(margin: Desimal, label = "Margin"): void {`

```text
Melempar galat bila margin di luar 0 sampai kurang dari 100 atau lebih dari dua desimal.
```

### bacaMargin

Pada `export function bacaMargin(mentah: FormDataEntryValue | string | null | undefined, label = "Margin"): Desimal `

```text
Membaca margin dari isian formulir. Boleh koma atau titik desimal dan tanda % di belakang ("20", "33,33", "7.5%").
Ditolak: kosong, negatif, bukan angka, 100 ke atas, dan lebih dari dua desimal.
```

### hitungHargaJualUsulan

Pada `export function hitungHargaJualUsulan(biaya: Desimal | string | number, margin: Desimal | string | number): Ha`

```text
Harga jual usulan dari biaya dan margin (persen dari harga jual). Harga jual dibulatkan ke rupiah bulat setengah ke
atas; laba kotor = harga jual dikurangi biaya (dua desimal, karena biaya anggaran boleh bersen).
```

### hitungHargaJualUsulan > hargaJual

Pada `const hargaJual = b.mul(SERATUS).div(SERATUS.minus(m)).toDecimalPlaces(0, Prisma.Decimal.ROUND_HALF_UP);`

```text
biaya × 100 / (100 - margin): sama dengan biaya / (1 - margin/100) tanpa pecahan berulang di penyebut
```

### teksMargin

Pada `export function teksMargin(margin: Desimal | string | number): string {`

```text
Margin untuk tampilan, mis. "20%" atau "33,33%".
```

### isianMargin

Pada `export function isianMargin(margin: Desimal | string | number): string {`

```text
Nilai isian formulir untuk margin (koma desimal), mis. "12,5".
```

## src/lib/hitunganModulProyek.ts

### Klien

Pada `type Klien = PrismaClient | Prisma.TransactionClient;`

```text
Hitungan pekerjaan per modul di daftar proyek (D5 §3.3). Bukan "use server". Setiap penghitung satu kueri GROUP BY
per proyek untuk semua proyek di halaman; proyek tanpa item mendapat { total: 0, terbuka: 0 }. Kolom hanya tampil dan
dihitung bila pengguna memegang hak lihat modulnya (dipilih pemanggil lewat `hak`).

`tautan` menuju halaman modul yang membaca "?proyek=" (bacaFilterProyek). Halaman konten, kampanye, dan tugas desain
belum ada, jadi tautannya null sampai paket halamannya memasang (sel tampil tanpa tautan).
```

### PENGHITUNG_MODUL_PROYEK > hitung

Pada `hitung: async (klien, ids) =>`

```text
terbuka = masih draf dan status komersial draf atau terkirim (HKA draft/sent)
```

Pada `hitung: async (klien, ids) =>`

```text
terbuka = belum disetujui atau belum lunas (HKA draft/sent/overdue)
```

Pada `hitung: async (klien, ids) =>`

```text
penerimaan Produksia langsung disetujui, jadi tidak ada yang terbuka (D5 §3.3)
```

Pada `hitung: async (klien, ids) =>`

```text
belum diarsipkan; terbuka = belum terbit
```

Pada `hitung: async (klien, ids) =>`

```text
belum diarsipkan; terbuka = direncanakan, aktif, atau dijeda
```

Pada `hitung: async (klien, ids) =>`

```text
belum diarsipkan; terbuka = belum selesai
```

### penghitungTerlihat

Pada `export function penghitungTerlihat(punya: (hak: Hak) => boolean): PenghitungModulProyek[] {`

```text
Penghitung yang boleh dipakai pengguna dengan `punya(hak)`.
```

### hitungModulProyek

Pada `export async function hitungModulProyek(klien: Klien, proyekIds: string[], penghitung: readonly PenghitungModu`

```text
Hitungan semua penghitung terpilih untuk proyekIds: proyekId -> kunci modul -> hitungan. Penghitung dijalankan
berurutan supaya aman dipakai dengan tx interaktif.
```

## src/lib/imporKatalog.ts

### ItemJson

Pada `export type ItemJson = {`

```text
Impor katalog harga dari berkas JSON hasil ekstrak proposal (skrip/impor-katalog.ts, data di skrip/data/). Berkas
JSON menyalin proposal apa adanya (termasuk baris kembar), lalu fungsi di sini:
- periksaTotal: mencocokkan qty x harga tiap baris, subtotal subkategori, total kategori, dan grand total dengan
  angka PDF, tanpa menyentuh basis data;
- rencanaKatalog: menyusun item dari bagian `katalog` (kurasi: nama generik, kategori per lini layanan DPRO, baris
  kembar digabung, titipan klien dipisah) dan memastikan setiap baris proposal terpakai tepat sekali;
- imporKatalog: menulis kategori dan item secara idempoten (kategori dicari dari nama dan induk, item dari kode
  P<nomor>-<no baris>), termasuk peralihan dari impor versi pertama yang mengikuti susunan proposal.
```

### KategoriJson > selisihDijelaskan

Pada `selisihDijelaskan?: { jumlah: number; catatan: string };`

```text
selisih total PDF terhadap rincian yang sudah diketahui sebabnya
```

### ItemKurasiJson

Pada `export type ItemKurasiJson = {`

```text
Item katalog hasil kurasi: merujuk baris proposal di `asal`; isian yang tidak ditulis diambil dari baris pertama.
```

### periksaTotal

Pada `export function periksaTotal(data: KatalogJson): HasilPeriksa {`

```text
Cocokkan angka JSON dengan angka PDF. Selisih = hitung - PDF.
```

### ItemRencana > namaAsli

Pada `namaAsli: string[];`

```text
nama baris asal di proposal (tanpa kembar)
```

### ItemRencana > tempat

Pada `tempat: [string, string | null];`

```text
[kategori, subkategori atau null]
```

### Rencana > digabung

Pada `digabung: { kode: string; keKode: string; nama: string }[];`

```text
baris kembar yang digabung ke item lain: kode lama (hasil impor versi pertama) -> kode item
```

### Rencana > kategoriLama

Pada `kategoriLama: { nama: string; induk: string | null }[];`

```text
kategori bentukan impor versi pertama (menurut susunan proposal), dibersihkan saat peralihan
```

### rencanaKatalog

Pada `export function rencanaKatalog(data: KatalogJson): Rencana {`

```text
Rencana katalog dari bagian `katalog` berkas JSON: item kurasi (nama generik, kategori per lini layanan) dan baris
titipan klien. Setiap baris proposal harus dipakai tepat sekali, entah sebagai asal item atau sebagai titipan.
Kode item = P<nomor>-<baris asal pertama>, sama dengan kode impor versi pertama, supaya peralihan bisa mengenalinya.
```

### rencanaKatalog > kodePerAsal

Pada `const kodePerAsal = new Map<string, string>();`

```text
kode per baris asal, untuk merujuk komponen paket
```

### rencanaKatalog > perKode

Pada `const perKode = new Map(item.map((x) => [x.kode, x]));`

```text
harga paket = jumlah komponen
```

### rencanaKatalog > ks

Pada `` if (!x.titipan && k.titipan) throw new Error(`Komponen ${k.nama} di paket ${x.nama} adalah titipan klien`); ``

```text
paket yang ditawarkan tidak boleh memuat titipan klien (tinjauan akhir no. 4)
```

### imporKatalog

Pada `export async function imporKatalog(tx: Prisma.TransactionClient, data: KatalogJson, pelaku: PelakuLog): Promis`

```text
Tulis rencana ke basis data dalam satu transaksi (pemanggil membuka transaksinya). Idempoten: menjalankan ulang
tidak membuat kategori, item, maupun komponen ganda dan tidak mengubah item yang sudah dikurasi (harga dan nama yang
sudah diubah admin tidak tertimpa).

Peralihan dari impor versi pertama (item bersumber sama dengan keteranganSumber kosong): item diberi nama generik
(nama lama dicatat di riwayat), dipindah ke kategori lini layanan, titipan dinonaktifkan, baris kembar yang digabung
dinonaktifkan, lalu kategori susunan proposal yang sudah kosong dihapus. Harga hanya diisi bila sebelumnya belum
ditetapkan.
```

### imporKatalog > posisi

Pada `const posisi = new Map<ItemRencana, number>();`

```text
urutan di kategori mengikuti urutan berkas; dasar = urutan terbesar yang sudah ada saat item pertama masuk
```

### imporKatalog

Pada `for (const i of [...r.item.filter((x) => !x.komponen.length), ...r.item.filter((x) => x.komponen.length)]) {`

```text
komponen lebih dulu supaya paket bisa merujuknya
```

Pada `for (const g of r.digabung) {`

```text
baris kembar yang dulu tercatat sendiri: nonaktif, keluar dari kategori, dan menunjuk ke item gabungannya
```

### imporKatalog > kotor

Pada `const kotor = await tx.komponenPaketBarang.findMany({`

```text
paket aktif hasil impor (termasuk komponen lama yang kini digabung dan dinonaktifkan) tidak boleh memuat komponen
titipan atau nonaktif; impor dibatalkan supaya datanya dibetulkan dulu (tinjauan akhir no. 4)
```

### imporKatalog

Pada `if (adaImporLama) {`

```text
kategori susunan proposal dari impor versi pertama yang sudah kosong dihapus (subkategori dulu)
```

### bacaKatalogJson

Pada `export function bacaKatalogJson(teks: string): KatalogJson {`

```text
Baca dan periksa bentuk berkas JSON katalog.
```

## src/lib/imporKatalogBiaya.ts

### Klien

Pada `type Klien = PrismaClient | Prisma.TransactionClient;`

```text
Impor Katalog Biaya dari berkas usulan hasil ekstraksi kwitansi dan proposal (kontrak di
/Users/mcdonny/ndru/produksia-katalog/KONTRAK-KATALOG.md), dipakai skrip/impor-katalog-biaya.ts. Bukan "use server".

Idempoten: item dicocokkan lewat kunci nama (huruf kecil, spasi tunggal). Item yang sudah ada TIDAK diubah harga,
nama, satuan, maupun statusnya (harga hanya berubah lewat Pemilik atau pengajuan); yang ditambahkan hanya kategori
yang belum tertaut. Beda harga dilaporkan supaya bisa diajukan dari halaman Katalog Biaya. Item `perluDicek` masuk
MENUNGGU (belum muncul di pilihan baris anggaran sampai Pemilik memverifikasi), sisanya TERVERIFIKASI dengan harga
pertama tercatat di riwayat.

Kategori usulan dicocokkan dulu dengan kategori yang ada (tanpa beda huruf besar), lalu lewat peta kategori (nama
usulan ke nama kategori yang ada, mis. "Sound, Lighting & LED" ke Produksi; bawaan di skrip/peta-kategori-katalog.json).
Yang tetap tidak cocok dilaporkan di belumTerpetakan dan hanya dibuat (urutan 1000) bila `buatKategori`, yang dipakai
sesudah user menyetujui daftar itu; tanpa itu kategori tersebut dilewati, dan item tanpa satu pun kategori dikenal
dilewati. Item berharga 0 boleh masuk, ditandai "Perlu dicek", dan memicu notifikasi ke Pemilik (sinkronTandaHargaNol).
```

### RencanaItem > adaId

Pada `adaId: string | null;`

```text
isi untuk item yang sudah ada
```

### PetaKategori

Pada `export type PetaKategori = Record<string, string>;`

```text
Peta kategori: nama kategori usulan ke nama kategori yang sudah ada.
```

### RencanaImpor > dipetakan

Pada `dipetakan: { asal: string; ke: string; baris: number }[];`

```text
kategori usulan yang diarahkan peta ke kategori yang ada, dengan jumlah barisnya
```

### RencanaImpor > belumTerpetakan

Pada `belumTerpetakan: { nama: string; baris: number }[];`

```text
kategori usulan yang tidak ada dan tidak ada di peta, dengan jumlah barisnya (dibuat hanya dengan buatKategori)
```

### susunCatatan

Pada `function susunCatatan(b: BarisUsulan): string | null {`

```text
Catatan asal harga untuk item impor: kepercayaan, jumlah kemunculan, kisaran, dan catatan ekstraksi, ≤500 karakter.
```

### susunRencanaImpor

Pada `export async function susunRencanaImpor(`

```text
Membaca dan memeriksa larik usulan, lalu menyusun rencana terhadap isi basis data sekarang (tanpa menulis).
```

Pada `for (const k of opsi.kategoriTambahan ?? []) if (!kategoriAda.has(kunciNama(k))) kategoriAda.set(kunciNama(k),`

```text
kategori yang pasti ada saat diterapkan (kategori bawaan yang disiapkan skrip bila tabel masih kosong)
```

### susunRencanaImpor > peta

Pada `const peta = new Map<string, string>();`

```text
peta: kunci nama usulan ke nama kategori yang ada; tujuan yang tidak ada diabaikan dengan peringatan
```

### susunRencanaImpor > dipakai

Pada `const dipakai = new Set([...rencana.baru.flatMap((r) => r.kategori), ...rencana.sudahAda.flatMap((r) => r.kate`

```text
kategori yang benar-benar dibutuhkan item yang akan ditulis
```

### terapkanRencanaImpor

Pada `export async function terapkanRencanaImpor(`

```text
Menulis rencana dalam satu transaksi. Hasil: jumlah yang benar-benar ditulis (dijalankan ulang = semua nol).
```

### terapkanRencanaImpor > { count }

Pada `const { count } = await tx.itemBiaya.createMany({`

```text
createMany + skipDuplicates: impor serentak atau item yang ditambah di sela rencana tidak digandakan
```

## src/lib/katalog.ts

### Klien

Pada `type Klien = PrismaClient | Prisma.TransactionClient;`

```text
Katalog harga untuk penyusunan proposal dan dokumen penjualan. Katalog memakai data induk yang sudah ada:
kategori = KelompokBarang (pohon induk-anak, dipakai dua tingkat: kategori dan subkategori), item = Barang
(nama, deskripsi, satuan, harga jual, pemilik perusahaan). Kolom tambahan katalog ada di Barang (satuan durasi,
aktif, urutan, sumber, harga belum ditetapkan) dan dua model di blok akhir skema: KomponenPaketBarang dan
RiwayatHargaBarang. Harga di dokumen disalin ke baris saat dipilih, jadi perubahan harga katalog tidak pernah
menyentuh dokumen yang sudah tersimpan.
```

### AWALAN_KODE_KATALOG

Pada `export const AWALAN_KODE_KATALOG = "KTL-";`

```text
Kode Barang yang dibuat katalog: KTL-00001 dan seterusnya.
```

### teksKatalog

Pada `export function teksKatalog(nilai: unknown, label: string, batas: number, wajib = false): string | null {`

```text
Teks satu baris: dirapikan, kosong jadi null, terlalu panjang ditolak.
```

### hargaPaket

Pada `export function hargaPaket(komponen: readonly { harga: Desimal | string | number; jumlah: Desimal | string | n`

```text
Harga paket = jumlah (harga komponen × jumlah komponen), dibulatkan ke sen.
```

### catatPerubahanHarga

Pada `export async function catatPerubahanHarga(`

```text
Catat perubahan harga jual ke RiwayatHargaBarang dan LogAktivitas, di transaksi yang sama dengan perubahannya.
Tidak mencatat apa pun bila harganya sama.
```

### hitungUlangHargaPaket

Pada `export async function hitungUlangHargaPaket(tx: Klien, pelaku: PelakuLog, paketId: string, keterangan: string)`

```text
Hitung ulang harga jual paket dari komponennya, simpan bila berubah, dan catat riwayatnya. Paket tanpa komponen
dibiarkan. Mengembalikan harga baru (null bila bukan paket).
```

### perbaruiPaketPemakai

Pada `export async function perbaruiPaketPemakai(tx: Klien, pelaku: PelakuLog, komponenId: string, namaKomponen: str`

```text
Sesudah harga satu barang berubah: hitung ulang semua paket yang memakainya sebagai komponen.
```

### kodeKatalogBerikutnya

Pada `export async function kodeKatalogBerikutnya(tx: Klien): Promise<string> {`

```text
Kode KTL berikutnya. Dipanggil di transaksi yang memegang kunci advisory katalog (kunciKatalog).
```

### pastikanPaketAktifBersih

Pada `export async function pastikanPaketAktifBersih(tx: Klien, itemId: string): Promise<void> {`

```text
Paket aktif (bukan titipan) tidak boleh memuat komponen titipan klien atau nonaktif, karena paketnya tetap dijual
dan harganya ikut menghitung komponen itu (tinjauan akhir no. 4). Dipanggil SESUDAH penulisan, di transaksi yang
memegang kunciKatalog, dengan saringan paket atau komponen yang baru diubah; galat membatalkan transaksinya.
`itemId` = item yang sedang diubah, supaya pesannya menyebut sisi yang benar.
```

### kunciKatalog

Pada `export async function kunciKatalog(tx: Prisma.TransactionClient): Promise<void> {`

```text
Kunci advisory transaksi untuk penulisan katalog (kode baru, urutan, komponen paket) supaya tidak saling balap.
```

### datarkanKategori

Pada `export function datarkanKategori<T extends KategoriDatar>(daftar: readonly T[]): (T & { label: string; tingkat`

```text
Urutkan kategori jadi daftar datar berlabel ("Golf › Perlengkapan Golf") dengan induk sebelum anaknya. Kategori
yang induknya tidak ada di daftar diperlakukan sebagai akar. Tingkat ketiga dan seterusnya tetap tampil di bawah
induknya (data lama), walau formulir katalog hanya membuat dua tingkat.
```

### muatPilihanFormulirKatalog

Pada `export async function muatPilihanFormulirKatalog(klien: Klien, saringAkses: object, kecualiId: string | null, `

```text
Pilihan formulir item katalog: kategori aktif berlabel (plus kategori item sekarang walau nonaktif) dan calon
komponen paket (item aktif bukan paket, perusahaan boleh diakses, tanpa item yang sedang diubah).
```

## src/lib/katalogBaris.ts

### SATUAN_KATALOG

Pada `export const SATUAN_KATALOG = ["Pax", "Pcs", "Paket", "Orang", "Unit", "Sleeve", "Lembar", "Team", "M"] as con`

```text
Pengisian baris dokumen penjualan dari katalog harga (aman untuk komponen klien, tanpa basis data). Dipakai
EditorBarisPenjualan dan diuji skrip/uji-katalog.ts. Semua yang diisi hanya isian awal: pengguna tetap bisa
mengubahnya di baris, dan harga yang sudah tersimpan di dokumen tidak pernah mengikuti katalog lagi.
```

Pada `export const SATUAN_KATALOG = ["Pax", "Pcs", "Paket", "Orang", "Unit", "Sleeve", "Lembar", "Team", "M"] as con`

```text
Pilihan satuan dan satuan durasi yang ditawarkan formulir katalog (isian tetap bebas).
```

### ItemKatalogBaris > aktif

Pada `aktif?: boolean;`

```text
false = item nonaktif yang hanya ikut karena sudah ada di dokumen (halaman ubah)
```

### ItemKatalogBaris > komponen

Pada `komponen?: readonly { id: string; nama: string }[];`

```text
komponen paket (kosong = bukan paket)
```

### IsianBarisKatalog

Pada `export type IsianBarisKatalog = {`

```text
Bagian baris yang diisi dari katalog (subset BarisEditor).
```

### deskripsiBawaan

Pada `export function deskripsiBawaan(item: ItemKatalogBaris | undefined): string {`

```text
Deskripsi bawaan item: deskripsi katalog, atau daftar komponen untuk paket tanpa deskripsi.
```

### isiDariKatalog

Pada `export function isiDariKatalog(`

```text
Isian baris saat item katalog dipilih. Isian yang masih sama dengan bawaan item sebelumnya (atau kosong) diganti
bawaan item baru; isian yang sudah diketik pengguna dibiarkan. Harga selalu diganti harga katalog saat ini.
```

### kategoriTurunan

Pada `export function kategoriTurunan(kategoriId: string, kategori: readonly KategoriBaris[]): string[] {`

```text
id kategori dan semua turunannya (urutan mengikuti `kategori`, yang sudah didatarkan induk sebelum anak).
```

### itemKategori

Pada `export function itemKategori<T extends ItemKatalogBaris>(kategoriId: string | null, item: readonly T[]): T[] {`

```text
Item aktif satu kategori (tanpa turunan) menurut urutan katalog lalu nama.
```

### barisDariKategori

Pada `export function barisDariKategori<T extends ItemKatalogBaris>(kategoriId: string, kategori: readonly KategoriB`

```text
Baris untuk "tambah satu kategori sekaligus": item aktif kategori itu lalu subkategorinya berurutan, semuanya
berseksi nama kategori yang dipilih. Komponen paket yang paketnya ikut ditambahkan dilewati supaya nilainya
tidak terhitung dua kali.
```

## src/lib/katalogBiaya.ts

### Klien

Pada `type Klien = PrismaClient | Prisma.TransactionClient;`

```text
Katalog Biaya: item biaya baku (nama, satuan, harga paten) yang dipilih lewat Kategori lalu Item. Global untuk semua
perusahaan seperti KategoriAnggaran, dan sengaja tidak terikat anggaran: Baris Anggaran proyek memakainya sekarang,
Kas Keluar atau kasbon nanti membaca katalog yang sama lewat muatPilihanKatalogBiaya. Pemakai menyimpan salinan nama,
satuan, dan harga saat item dipilih, jadi perubahan harga di katalog tidak mengubah dokumen lama.

Aturan ubah (maker-checker, sama dengan Harga Minimum di src/lib/pengajuanPerubahan.ts): Pemilik dan Superadmin
mengubah harga dan memverifikasi item langsung; peran lain (Admin) mengajukan harga baru (HARGA_ITEM_BIAYA) dan item
barunya menunggu verifikasi (ITEM_BIAYA_BARU) sampai Pemilik menyetujui. Tiap perubahan harga yang berlaku tercatat di
RiwayatHargaItemBiaya. Nama, satuan, dan status aktif mengikuti pola yang sama (NAMA_, SATUAN_, AKTIF_ITEM_BIAYA).

Harga 0 boleh, tetapi item seperti itu ditandai "Perlu dicek" di katalog, pilihan item, dan baris anggaran, dan
Pemilik serta Superadmin mendapat notifikasi berkunci per item (sinkronTandaHargaNol) yang dihapus lagi begitu
harganya di atas 0. Berkas ini bukan "use server"; aksinya di src/lib/aksi/katalogBiaya.ts.
```

### BATAS_HARGA_ITEM

Pada `export const BATAS_HARGA_ITEM = D("10000000000000");`

```text
Batas harga satuan dan jumlah (sama dengan batas uang anggaran proyek, Rp 10 triliun).
```

### LABEL_HARGA_NOL

Pada `export const LABEL_HARGA_NOL = "Perlu dicek";`

```text
Label tanda untuk item atau baris berharga 0.
```

### hargaNol

Pada `export function hargaNol(harga: Desimal | Prisma.Decimal | string | number | null | undefined): boolean {`

```text
Benar bila harga (Desimal, teks, atau angka) sama dengan 0.
```

### SATUAN_BAKU

Pada `export const SATUAN_BAKU = ["pcs", "unit", "paket", "hari", "jam", "orang", "lembar", "meter", "set", "bulan",`

```text
Satuan baku yang disarankan di formulir (KONTRAK-KATALOG.md); satuan lain tetap boleh.
```

### bacaNamaItem

Pada `export function bacaNamaItem(v: FormDataEntryValue | string | null | undefined): string {`

```text
Nama item dari isian: dirapikan, 1-150 karakter.
```

### bacaSatuanItem

Pada `export function bacaSatuanItem(v: FormDataEntryValue | string | null | undefined): string {`

```text
Satuan dari isian: dirapikan, huruf kecil, 1-20 karakter.
```

### bacaHargaItem

Pada `export function bacaHargaItem(v: FormDataEntryValue | string | number | null | undefined, label = "Harga"): De`

```text
Harga satuan dari isian: angka 2 desimal, tidak negatif (0 boleh), paling besar Rp 10 triliun.
```

### sasaranItem

Pada `export function sasaranItem(item: { nama: string; satuan: string }): string {`

```text
Ringkasan item untuk sasaran pengajuan dan log: "Sewa sound 5000 watt (per paket)".
```

### PilihanItemBiaya

Pada `export type PilihanItemBiaya = { id: string; nama: string; satuan: string; harga: string; kategoriIds: string[`

```text
Bentuk item di pilihan formulir: harga sebagai teks supaya bisa dikirim ke komponen klien tanpa kehilangan presisi.
```

### muatPilihanKatalogBiaya

Pada `export async function muatPilihanKatalogBiaya(klien: Klien, tambahanIds: string[] = []): Promise<PilihanKatalo`

```text
Data pilihan Kategori lalu Item untuk formulir pemakai katalog, dimuat SEKALI di server lalu disaring di klien tanpa
permintaan baru per pilihan. Hanya item aktif yang sudah terverifikasi. `tambahanIds` = item yang tetap perlu dikenali
formulir walau sudah nonaktif (mis. item baris yang sedang diubah).
```

### kunciItemBiaya

Pada `export async function kunciItemBiaya(tx: Tx, id: string): Promise<{ id: string; nama: string; satuan: string; `

```text
Kunci baris item (FOR UPDATE) lalu baca harga dan statusnya; null bila item sudah dihapus.
```

### catatRiwayatHargaItem

Pada `export async function catatRiwayatHargaItem(`

```text
Mencatat satu baris riwayat harga (harga pertama: hargaLama null).
```

### terapkanPengajuanItemBiaya

Pada `export async function terapkanPengajuanItemBiaya(`

```text
Menerapkan pengajuan Katalog Biaya yang disetujui (dipanggil terapkanPengajuanPerubahan di transaksi persetujuan).
Item dikunci dulu, lalu nilainya dibandingkan dengan potret saat diajukan. Bila sudah berubah (Pemilik mengubah
langsung, atau pengajuan lain disetujui lebih dulu), persetujuan ditolak supaya potret usang tidak menimpa nilai
terbaru; Pemilik menolak pengajuan itu dan pengaju mengajukan ulang.
```

Pada `` if (item.status === "TERVERIFIKASI") throw new Error(`Item ${p.sasaran} sudah diverifikasi; tolak pengajuan ${ ``

```text
ITEM_BIAYA_BARU: item masih menunggu dan harganya masih sama dengan yang diajukan
```

### tandaiItemBaruDitolak

Pada `export async function tandaiItemBaruDitolak(tx: Tx, itemBiayaId: string | null): Promise<void> {`

```text
Sesudah pengajuan item baru ditolak: item yang masih menunggu ditandai DITOLAK (tidak muncul di pilihan).
```

### teksAktif

Pada `export function teksAktif(aktif: boolean): "aktif" | "nonaktif" {`

```text
"aktif" atau "nonaktif": nilai teks status aktif di pengajuan AKTIF_ITEM_BIAYA.
```

### pastikanTanpaPengajuanHarga

Pada `export async function pastikanTanpaPengajuanHarga(tx: Tx, item: { id: string; nama: string }, tindakan: string`

```text
Satuan menentukan arti harga, jadi satuan tidak boleh berganti selama pengajuan harga atau verifikasi item baru
(yang dibuat untuk satuan lama) masih menunggu. Dipakai ubah langsung, pengajuan satuan, dan persetujuannya.
```

### kunciNotifikasiHargaNol

Pada `` export const kunciNotifikasiHargaNol = (itemBiayaId: string) => `katalog-biaya-harga-0:${itemBiayaId}`; ``

```text
Kunci notifikasi harga 0 per item (unik per penerima, jadi tidak terkirim dua kali).
```

### sinkronTandaHargaNol

Pada `export async function sinkronTandaHargaNol(tx: Klien, itemBiayaId: string): Promise<void> {`

```text
Menyelaraskan tanda harga 0 satu item dengan notifikasinya. Item berharga 0 yang tidak ditolak: Pemilik dan
Superadmin (pemegang perubahan-owner.setujui) mendapat notifikasi "Item katalog berharga 0 perlu dicek: <nama>",
sekali per penerima; judulnya ikut nama terbaru. Harga di atas 0, item ditolak, atau item terhapus: notifikasinya
dihapus. Dipanggil setiap kali harga atau nama item berubah (tambah, impor, ubah langsung, persetujuan, hapus).
```

## src/lib/kategoriAnggaran.ts

### Klien

Pada `type Klien = PrismaClient | Prisma.TransactionClient;`

```text
Kategori anggaran proyek (D5 §2.6, §3.4): kategori bawaan HKA, normalisasi nama (padanan _canon HKA), cari atau buat
kategori, pemetaan akun beban bawaan, dan resolusi akun ke kategori (pemetaan terdekat ke atas pohon akun menang).
Kategori dan pemetaannya global untuk semua perusahaan karena bagan akun bersama. Bukan "use server".
```

### KATEGORI_BAWAAN

Pada `export const KATEGORI_BAWAAN: readonly { nama: string; urutan: number; kodeAkun: readonly string[] }[] = [`

```text
Sembilan kategori HKA (D5 §2.6) beserta kode akun beban yang dipetakan bawaan.
```

### URUTAN_KATEGORI_LAINNYA

Pada `export const URUTAN_KATEGORI_LAINNYA = 90;`

```text
Urutan kategori bawaan "Lainnya" (cadangan kategori baris impor tanpa bagian dan tanpa akun beban barang).
```

### URUTAN_KATEGORI_BUATAN

Pada `export const URUTAN_KATEGORI_BUATAN = 1000;`

```text
Urutan kategori buatan pengguna atau impor.
```

### rapikanNama

Pada `export function rapikanNama(s: string): string {`

```text
Spasi dirapikan: potongan tanpa spasi kosong digabung satu spasi (D5 §3.4).
```

### kunciNama

Pada `export function kunciNama(s: string): string {`

```text
Kunci unik tanpa beda huruf besar (pengganti _canon HKA).
```

### bacaNamaKategori

Pada `export function bacaNamaKategori(v: FormDataEntryValue | null): string {`

```text
Nama kategori dari isian formulir: dirapikan, 1-60 karakter.
```

### cariAtauBuatKategori

Pada `export async function cariAtauBuatKategori(tx: Klien, namaMentah: string): Promise<{ id: string; nama: string;`

```text
Kategori dengan kunci nama yang sama, atau kategori baru (urutan 1000) bila belum ada. Ejaan kategori yang sudah ada
selalu menang ("venue" memakai "Venue"). Dua panggilan serentak dengan nama sama tetap menghasilkan satu kategori
(unik namaKunci + skipDuplicates). `baru` = kategori dibuat panggilan ini.
```

### alasanLewatiPemetaanBawaan

Pada `export function alasanLewatiPemetaanBawaan(a: { kode: string; nama: string; jenis: string; kelompok: boolean }`

```text
Alasan akun berkode bawaan tidak diberi pemetaan bawaan, atau null bila cocok. Akun harus berjenis BEBAN, kelompok
atau rinci sama dengan bagan standar, DAN namanya (dirapikan, tanpa beda huruf besar) sama dengan bagan standar,
karena kode standar bisa sudah dipakai akun buatan pengguna dengan arti lain (tinjauan P34 R4).
```

### terapkanKategoriAnggaranBawaan

Pada `export async function terapkanKategoriAnggaranBawaan(klien: Klien, opsi: { akunBaru?: string[] } = {}): Promis`

```text
Menerapkan kategori bawaan dan pemetaan akunnya (D5 §3.4), idempoten. Kategori bawaan dikenali dari tanda `bawaan`
dan urutannya, jadi kategori bawaan yang sudah diganti nama tidak dibuat ulang; kategori buatan pengguna yang
namanya sama dengan kategori bawaan dijadikan kategori bawaan itu.

Pemetaan bawaan hanya dibuat untuk kategori bawaan yang baru dibuat (atau baru dijadikan bawaan) di panggilan ini
(tinjauan P34 S2). Pemetaan yang sengaja dikosongkan pengguna sesudah kategori ada tidak pernah dibuat ulang oleh
"Terapkan ke sistem", "Siapkan kategori bawaan", atau sinkron. Ini menyimpang dari kalimat D5 §3.4 ("akun yang belum
punya pemetaan"). Pemetaan juga hanya untuk akun yang lolos alasanLewatiPemetaanBawaan, dan pemetaan buatan
pengguna tidak pernah ditimpa.

`akunBaru` (tinjauan P36 S1): id akun yang baru dibuat terapkanBaganAkunStandar di panggilan yang sama. Akun itu tetap
diberi pemetaan bawaan walaupun kategorinya sudah ada (misalnya 5-1500 dan 5-1600 sesudah "Siapkan kategori bawaan"
dijalankan lebih dulu). Akun yang baru lahir tidak mungkin sudah dikosongkan pengguna, jadi keputusan S2 tetap terjaga.
```

### terapkanKategoriAnggaranBawaan > perluPemetaan

Pada `const perluPemetaan = KATEGORI_BAWAAN.filter((k) => baruDiPanggilanIni.has(k.urutan) || akunBaru.size > 0);`

```text
kategori yang baru dibuat memetakan semua akun berkodenya; kategori lama hanya memetakan akun yang baru dibuat
```

### pemetaanBawaanDilewati

Pada `export async function pemetaanBawaanDilewati(klien: Klien): Promise<PemetaanBawaanDilewati[]> {`

```text
Akun berkode pemetaan bawaan yang tidak punya pemetaan dan tidak lolos alasanLewatiPemetaanBawaan: daftar periksa
manual di halaman Kategori Anggaran Proyek dan sesudah deploy (CATATAN-DEPLOY). Akun yang dikosongkan pengguna
dengan sengaja tetapi lolos aturan tidak dicantumkan.
```

### kategoriLainnya

Pada `export async function kategoriLainnya(tx: Klien): Promise<{ id: string; nama: string }> {`

```text
Kategori bawaan "Lainnya" (dikenali dari urutannya, jadi tetap ditemukan sesudah diganti nama), dibuat bila belum ada.
```

### MAKS_TINGKAT

Pada `const MAKS_TINGKAT = 20;`

```text
Batas tingkat penelusuran induk akun (pengaman siklus, D5 §3.4).
```

### penentuKategori

Pada `export function penentuKategori(induk: ReadonlyMap<string, string | null>, langsung: ReadonlyMap<string, strin`

```text
Penentu kategori satu akun dari peta induk dan pemetaan langsung (murni): mulai dari akun itu, naik ke induk,
pemetaan pertama menang; berhenti pada siklus atau sesudah 20 tingkat; tanpa pemetaan = null ("Belum dikategorikan").
```

### muatPetaKategori

Pada `export async function muatPetaKategori(klien: Klien): Promise<{ kategoriUntukAkun: (akunId: string) => string `

```text
Peta akun ke kategori anggaran dan nama kategori (D5 §6.3), dimuat sekali per permintaan.
```

### muatPetaKategori > akun

Pada `const akun = await klien.akun.findMany({ select: { id: true, indukId: true } });`

```text
berurutan: klien bisa berupa transaksi interaktif, yang tidak boleh menjalankan kueri bersamaan
```

## src/lib/proyek.ts

### Klien

Pada `type Klien = PrismaClient | Prisma.TransactionClient;`

```text
Proyek/event sebagai dimensi transaksi: pesanan (penjualan & pembelian) menyimpan proyekId dan
mewariskannya ke semua jurnal otomatisnya; jurnal manual/kas bisa memilih proyek. Dari situ dihitung
Laba Rugi per event dan Rekonsiliasi Event (LPJ): proposal/kontrak → pesanan → faktur/DP → kas masuk,
anggaran biaya → pembelian/beban → kas keluar, laba/rugi event.
```

### bacaProyekId

Pada `export async function bacaProyekId(dataFormulir: FormData, klien: Klien = db, perusahaanId?: string): Promise<`

```text
Membaca proyekId opsional dari formulir dan memastikan proyeknya ada. `perusahaanId` diisi (dokumen akar
berperusahaan): proyek harus milik perusahaan itu (D1 §3.4). Tanpa argumen ketiga = perilaku lama (dipakai PJ/BR).
```

### bacaProyekId > ada

Pada `const ada = await pastikanTerakses(await klien.proyek.findUnique({ where: { id: proyekId }, select: { id: true`

```text
proyek perusahaan yang tidak boleh diakses diperlakukan sama dengan proyek yang tidak ada (temuan tinjau T1 no. 1)
```

### daftarProyekAktif

Pada `export async function daftarProyekAktif(klien: Klien = db, perusahaanId?: string | null) {`

```text
Daftar proyek untuk pilihan formulir: yang batal dan diarsipkan disembunyikan (D5 §3.1). `perusahaanId` diisi:
hanya proyek perusahaan itu. Kosong: semua perusahaan yang boleh diakses pengguna.
```

### daftarProyekAktif > where

Pada `where: { status: { notIn: ["BATAL", "DIARSIP"] }, ...(perusahaanId ? { perusahaanId } : await saringAksesPerus`

```text
tanpa perusahaanId: semua perusahaan yang boleh diakses pengguna (temuan tinjau T1 no. 1)
```

### SUMBER_BEBAN_LAIN

Pada `const SUMBER_BEBAN_LAIN: readonly string[] = ["MANUAL", "KAS_KELUAR", "KAS_MASUK", "ANTAR_PERUSAHAAN", "MITRA_`

```text
Sumber jurnal yang bebannya tampil sebagai "beban lain" di LPJ: jurnal manual dan kas, ditambah biaya event yang
ditagihkan perusahaan lain (ANTAR_PERUSAHAAN, D1 §8.2), jurnal dokumen mitra (MITRA_PROYEK, D5 §8 no. 9), dan
Alokasi Biaya Proyek (ALOKASI_PROYEK, tahap 3).
```

### ringkasanProyek

Pada `export async function ringkasanProyek(klien: Klien, proyekId: string): Promise<RingkasanProyek | null> {`

```text
Semua angka LPJ satu proyek, langsung dari dokumen & jurnal yang bertanda proyek itu.
```

### ringkasanProyek > [penawaran, pesanan, psb, jurnal]

Pada `klien.jurnal.findMany({`

```text
dimensi proyek per baris (tahap 3): jurnal yang punya minimal satu baris proyek ini, dengan semua barisnya
```

### ringkasanProyek > kumpul

Pada `const kumpul = new Map<string, { kode: string; nama: string; jenis: string; jumlah: Desimal }>();`

```text
Laba rugi event dari baris jurnal bertanda proyek. Baris proyek lain dan baris tanpa proyek di jurnal yang sama
tidak dihitung.
```

### ringkasanProyek > bersih

Pada `const bersih = jumlahkan(milik.map((b) => D(b.debit).minus(b.kredit)));`

```text
Kas Keluar yang dibagi ke beberapa proyek: satu baris kas tanpa proyek (supaya tetap cocok dengan satu mutasi
bank di rekonsiliasi), jadi kas proyek ini = selisih baris lawan milik proyek ini (KEBIJAKAN-AKUNTANSI.md).
```

### daftarRingkasanProyek

Pada `export async function daftarRingkasanProyek(klien: Klien = db, perusahaanId?: string | null) {`

```text
Ringkasan singkat semua proyek untuk daftar LPJ. `perusahaanId` diisi: hanya proyek perusahaan itu.
```

### STATUS_PROYEK

Pada `export const STATUS_PROYEK = ["BERJALAN", "DITUNDA", "SELESAI", "DIARSIP", "BATAL"] as const;`

```text
---------- Status dan tampilan proyek (D5 §3.1) ----------
```

### WARNA_PROYEK

Pada `export const WARNA_PROYEK = ["#18181b", "#2563eb", "#0891b2", "#059669", "#d97706", "#dc2626", "#db2777", "#7c`

```text
Delapan warna proyek HKA (PROJECT_COLORS); kosong = abu-abu bawaan #71717a.
```

### validasiProyek

Pada `export function validasiProyek(data: Record<string, unknown>): void {`

```text
Validasi khusus proyek untuk data hasil bacaData data induk (D5 §3.1). Bidang yang tidak ada (undefined) tidak
diperiksa, jadi pembuatan tanpa status tetap memakai bawaan skema BERJALAN.
```

### labelKlienProyek

Pada `export function labelKlienProyek(p: { pelanggan?: { nama: string } | null; namaKlien: string | null }): string`

```text
Klien yang ditampilkan: pelanggan terdaftar, kalau tidak ada nama klien bebas proyek.
```

## src/lib/sinkron.ts

### Perbandingan

Pada `export type Perbandingan = { bukuBesar: Desimal; dokumen: Desimal; selisih: Desimal; sinkron: boolean };`

```text
Pemeriksaan sinkronisasi buku besar ↔ dokumen/stok. Dipakai kartu Integritas di beranda
dan skrip regresi `skrip/uji-sinkron.ts`. Setiap selisih ≠ 0 berarti ada jalur yang tidak
menjurnal (atau menjurnal dua kali), harus diperlakukan sebagai bug.

Semua angka dijumlahkan di PostgreSQL (aggregate / SUM) sehingga biayanya tetap kecil
berapa pun banyaknya dokumen; tidak ada baris yang dimuat ke memori.

opsi.perusahaanId (D1 §4.9) membatasi pemeriksaan ke satu perusahaan: jurnal menurut Jurnal.perusahaanId, dokumen
menurut perusahaanId-nya, dan stok menurut pemilik barang (K3: barang stok milik tepat satu perusahaan, jadi stok,
peminjaman, dan kerusakannya ikut perusahaan itu). Tanpa perusahaanId semua kueri sama persis dengan sebelumnya.
```

### HasilSinkron > hutangMitra

Pada `hutangMitra: Perbandingan;`

```text
Hutang Mitra Proyek = Σ talangan DISETUJUI − Σ pengembalian modal DISETUJUI (D5 §4.4); tanpa akun sah, buku besar = 0
```

### TOLERANSI

Pada `const TOLERANSI = D(1);`

```text
pembulatan harga rata-rata ke 2 desimal
```

### periksaSinkron > [pemetaan, total, akunPersediaanBarang, nilaiStokRaw, nilaiR

Pada `` klien.$queryRaw<Jumlah>`SELECT COALESCE(SUM(s."jumlah" * b."hargaBeli"), 0) AS nilai FROM "StokBarang" s JOIN  ``

```text
Σ stok × harga pokok rata-rata (hanya BARANG)
```

Pada `` klien.$queryRaw<Jumlah>` ``

```text
Peminjaman Barang tidak mengurangi StokBarang (KEBIJAKAN-AKUNTANSI 8c): barang yang dipinjam sudah termasuk di
nilai stok di atas, jadi tidak ditambahkan balik di sini.
Laporan Kerusakan Barang: sama alasannya dengan Peminjaman Barang di atas, tapi tanpa "jumlahKembali"
(tidak ada alur kembali — begitu disetujui, dianggap rusak permanen selamanya sampai ditautkan).
```

Pada `klien.fakturPenjualan.aggregate({ where: { statusPersetujuan: "DISETUJUI", ...saringDok }, _sum: { total: true`

```text
Hanya dokumen yang sudah DISETUJUI (jurnalnya ada di buku besar); draf & yang menunggu persetujuan dikecualikan
supaya angka dokumen selalu sama dengan saldo buku besar. Lihat src/lib/persetujuan.ts.
```

Pada `` klien.$queryRaw<Jumlah>` ``

```text
Σ per baris pesanan pembelian: (BARANG diterima − sudah difaktur) × harga pesanan (negatif bila faktur mendahului TB)
```

Pada `p`

```text
Σ (BARANG dikirim − sudah difaktur) × harga pokok saat kirim
```

Pada `akunKeuanganProyek(klien),`

```text
D5 §4.4: dokumen mitra yang sudah disetujui (jurnalnya ada); akun Hutang Mitra Proyek dari pemetaan tambahan atau 2-1700
```

### periksaSinkron > akunPersediaan

Pada `const akunPersediaan = [...new Set([pemetaan.persediaanId, ...akunPersediaanBarang.map((b) => b.akunPersediaan`

```text
saldo tiap akun pembanding dalam satu groupBy (bukan satu kueri per akun)
```

### periksaSinkron > sisaPiutang

Pada `const sisaPiutang = D(fakturJual._sum.total ?? 0).minus(fakturJual._sum.uangMuka ?? 0).minus(terimaJual._sum.j`

```text
Piutang: Σ (total faktur − uang muka dipakai) − Σ (penerimaan + potongan pajak) − Σ retur
```

### periksaSinkron > sisaHutang

Pada `const sisaHutang = D(fakturBeli._sum.total ?? 0).minus(bayarBeli._sum.jumlah ?? 0).minus(bayarBeli._sum.potong`

```text
Hutang: Σ total faktur − Σ (pembayaran + potongan pajak) − Σ retur
```

### periksaSinkron > dokumenMitra

Pada `const dokumenMitra = D(talanganAgg._sum.jumlah ?? 0).minus(modalMitraAgg._sum.jumlah ?? 0);`

```text
Akun peran belum ada atau tidak sah (jenis salah, akun kelompok): buku besar dianggap 0, jadi dokumen mitra
disetujui yang masih bersaldo tetap terlihat selisih (tinjauan P33 R1). Tanpa dokumen bersaldo hasilnya 0 = 0.
```

### KodeKonsumsiSj

Pada `export type KodeKonsumsiSj = "TRANSIT_CATATAN" | "CATATAN_MELEBIHI_DIFAKTUR" | "DIFAKTUR_DI_LUAR_BATAS" | "CAT`

```text
---------- Catatan konsumsi surat jalan (tinjauan perbaikan P27 R4) ----------
```

### periksaKonsumsiSj

Pada `export async function periksaKonsumsiSj(klien: PrismaClient | Prisma.TransactionClient = db): Promise<HasilKon`

```text
Invarian catatan konsumsi surat jalan (KonsumsiSuratJalan). Kerusakan di sini tidak terlihat periksaSinkron, karena
dokumen dan buku besar sama-sama mencatat transit. Semua harus 0:
1. baris faktur tercatat (konsumsiSjTercatat) yang nilaiTransit-nya beda dari jumlah nilai catatannya;
2. baris SJ yang jumlah catatan konsumsinya melebihi jumlahDifaktur-nya;
3. baris SJ atau baris pesanan penjualan dengan jumlahDifaktur di luar 0..jumlah (dijaga CHECK sejak migrasi
   20261112100000_batas_jumlah_difaktur, tetap dihitung untuk berjaga-jaga);
4. catatan konsumsi pada faktur konsumsiSjTercatat = false (hapus faktur seperti itu membuang catatan lewat kaskade
   tanpa membalik SJ-nya). Hanya buatFaktur yang menulis catatan, selalu dengan penanda true.
Tiap kode membawa sampai lima nomor dokumen (faktur, surat jalan, atau pesanan) sebagai petunjuk letaknya (tinjauan
perbaikan P27 tahap 2 T6). Dihitung di PostgreSQL dalam satu kueri, tanpa memuat baris ke memori.
```

### KodeKonsistensi

Pada `export type KodeKonsistensi =`

```text
---------- Konsistensi perusahaan (D1 §4.9) ----------
```

### nm

Pada `` const nm = (nama: string) => Prisma.raw(`"${nama}"`); ``

```text
Nama tabel atau kolom bertanda kutip. Hanya untuk konstanta di berkas ini, tidak pernah untuk masukan pengguna.
```

### bedaInduk

Pada `const bedaInduk = (t: string, fk: string, ti: string, kp = "perusahaanId", kpAnak = "perusahaanId") =>`

```text
Baris tabel `t` yang perusahaannya berbeda dengan induk lewat kolom `fk` (induk `ti`, kolom perusahaan `kp` di induk).
```

### DOKUMEN_BERJURNAL

Pada `const DOKUMEN_BERJURNAL = [`

```text
Dokumen berjurnal: perusahaan dokumen = perusahaan jurnalnya.
```

### ANAK_INDUK

Pada `const ANAK_INDUK: [string, string, string][] = [`

```text
Dokumen turunan [tabel, kolom induk, tabel induk]. PJ dan BR dibandingkan dengan penyesuaian yang ditautkan.
```

Pada `["Lead", "tahapId", "TahapLead"],`

```text
CRM (D4 §3.13 butir 4): tahap, tindak lanjut, dan penawaran berlead satu perusahaan dengan lead
```

Pada `["TugasDesain", "kontenId", "Konten"],`

```text
kerja tim (D6 §3.0 butir 5): tugas desain mewarisi konten atau kampanyenya
```

### AKUN_KEPALA

Pada `const AKUN_KEPALA: [string, string][] = [`

```text
Akun di kepala dokumen [tabel, kolom akun] (tinjauan P14 R4). Dokumen berjurnal sudah tertangkap AKUN_JURNAL, tetapi
draf yang belum disetujui belum punya jurnal. Akun bersama (perusahaanId null) selalu boleh.
```

### DOKUMEN_BERGUDANG

Pada `const DOKUMEN_BERGUDANG: [string, string][] = [`

```text
Dokumen bergudang [tabel, kolom gudang].
```

### DATA_BERPROYEK

Pada `const DATA_BERPROYEK = ["PenawaranPenjualan", "PesananPenjualan", "PesananPembelian", "Jurnal", "DokumenKas", `

```text
Data berproyek. Peminjaman dan laporan kerusakan sengaja tidak ikut (catatan B D1 §3.3).
```

### BARIS_BERBARANG

Pada `const BARIS_BERBARANG: [string, string, string][] = [`

```text
Tabel baris ber-barangId [tabel baris, kolom kepala, tabel kepala].
```

### TABEL_ENTITAS_BERKAS

Pada `export const TABEL_ENTITAS_BERKAS: Record<string, string> = {`

```text
Tabel entitas tiap `Berkas.jenisEntitas` (registri JENIS_LAMPIRAN di berkas.ts). Lampiran mewarisi perusahaan
entitasnya. Disalin di sini supaya berkas ini tetap bebas sesi; uji-laporan-perusahaan memastikan setiap jenis
lampiran punya tabel di peta ini.
```

### aturanKonsistensi > hitung

Pada `` Prisma.sql`SELECT COUNT(*) FROM "TutupBuku" x JOIN "Jurnal" j ON j."id" = x."jurnalId" WHERE j."perusahaanId"  ``

```text
TutupBuku.jurnalId selalu JU-TUTUP utama (P12); jurnal penutup perusahaan lain ada di TutupBukuPerusahaan
```

Pada `...[["sumberPenawaranId", "PenawaranPenjualan"], ["sumberPesananId", "PesananPenjualan"]].map(`

```text
anggaran proyek (KONTRAK-TAMBAHAN P34): dokumen sumber impor anggaran satu perusahaan dengan proyek barisnya
```

Pada `` Prisma.sql`SELECT COUNT(*) FROM "KonsumsiSuratJalan" x JOIN "BarisFakturPenjualan" bf ON bf."id" = x."barisFak ``

```text
konsumsi SJ: faktur dan surat jalan yang dikonsumsinya harus satu perusahaan (perbaikan tinjauan P27)
```

Pada `` Prisma.sql`SELECT COUNT(*) FROM "BarisJurnal" b JOIN "Jurnal" j ON j."id" = b."jurnalId" JOIN "Proyek" p ON p. ``

```text
dimensi proyek per baris jurnal (tahap 3): proyek baris wajib milik perusahaan jurnalnya
```

Pada `` Prisma.sql`SELECT COUNT(*) FROM "Iklan" x JOIN "SetIklan" s ON s."id" = x."setIklanId" JOIN "Kampanye" k ON k. ``

```text
kreatif iklan (KONTRAK-TAMBAHAN P41): berkas kreatif milik perusahaan kampanye iklannya
```

### aturanKonsistensi > kode

Pada `kode: "KOP_DOKUMEN",`

```text
kontrak P30: kop dokumen milik perusahaan dokumen (D3 §3.1), gambar kop terlampir ke kopnya sendiri
```

### periksaKonsistensiPerusahaan

Pada `export async function periksaKonsistensiPerusahaan(klien: PrismaClient | Prisma.TransactionClient = db): Promi`

```text
Pemeriksaan konsistensi perusahaan untuk lingkup gabungan (D1 §4.9): menghitung data yang perusahaannya tidak cocok
dengan jurnal, induk, akun, gudang, proyek, barang, karyawan, entitas lampiran, atau kop suratnya. Semua harus 0. Satu kueri
berisi sub-kueri COUNT; tidak ada baris yang dimuat ke memori.
```

### UMUR_SIMPANAN_KONSISTENSI

Pada `const UMUR_SIMPANAN_KONSISTENSI = 60_000;`

```text
Umur simpanan hasil konsistensi untuk beranda (tinjauan P14 S1).
```

### UMUR_SIMPANAN_GAGAL

Pada `const UMUR_SIMPANAN_GAGAL = 20_000;`

```text
Umur simpanan hasil yang gagal, supaya kueri berat yang gagal tidak diulang di setiap muat (tinjauan P16 R5).
```

### periksaKonsistensiTersimpan

Pada `export function periksaKonsistensiTersimpan(): Promise<HasilKonsistensi> {`

```text
periksaKonsistensiPerusahaan dengan simpanan memori per proses selama 60 detik, untuk kartu Integritas beranda
gabungan (tinjauan P14 S1). Kueri ini memindai banyak tabel penuh, jadi tidak dijalankan di setiap muat beranda.
Permintaan yang datang bersamaan berbagi satu kueri. Hasil gagal disimpan 20 detik saja, lalu dicoba lagi. Halaman
integritas (P19) tetap memanggil periksaKonsistensiPerusahaan langsung.
```

### lupakanKonsistensiTersimpan

Pada `export function lupakanKonsistensiTersimpan() {`

```text
Mengosongkan simpanan periksaKonsistensiTersimpan (dipakai uji).
```

## src/lib/sinkronAnggaran.ts

### Klien

Pada `type Klien = PrismaClient | Prisma.TransactionClient;`

```text
Sinkron anggaran proyek dari penawaran atau pesanan (D5 §3.6, padanan import/sync HKA): baris sumber, kunci baris
"{nama}|{bagian}|{n}" huruf kecil, tanda isi dokumen (16 karakter awal SHA-1), kategori baris baru, penerapan
sinkron di dalam transaksi pemanggil, dan status basi per dokumen. Bukan "use server"; hak diperiksa aksi.
```

### beriKunci

Pada `export function beriKunci(baris: readonly { nama: string; bagian: string; nilai: Desimal; akunBebanBarangId: s`

```text
Kunci per baris: nama dan bagian huruf kecil, lalu urutan kemunculan pasangan itu (mulai 1).
```

### tandaSumber

Pada `export function tandaSumber(baris: readonly BarisSumber[]): string {`

```text
Tanda isi dokumen sumber: 16 karakter awal SHA-1 dari pasangan [kunci, nilai 2 desimal] semua baris.
```

### muatBarisSumber

Pada `export async function muatBarisSumber(klien: Klien, jenis: JenisSumberAnggaran, id: string): Promise<DokumenSu`

```text
Dokumen sumber beserta barisnya (urut `urutan` lalu id), atau null bila tidak ada. Nama baris = `nama` atau nama
barang; nilai penawaran = `subtotal`, pesanan = nilaiBaris (jumlah × frekuensi × harga).
```

### kolomSumber

Pada `const kolomSumber = (jenis: JenisSumberAnggaran) => (jenis === "penawaran" ? "sumberPenawaranId" : "sumberPesa`

```text
Kolom sumber baris anggaran untuk satu jenis dokumen.
```

### terapkanSinkronAnggaran

Pada `export async function terapkanSinkronAnggaran(tx: Klien, proyekId: string, dok: DokumenSumber, waktu: Date): P`

```text
Menerapkan sinkron satu dokumen sumber ke baris anggaran proyek (D5 §3.6 langkah 4 sampai 7) di transaksi pemanggil,
yang sudah mengunci baris proyek. Baris anggaran yang cocok per kunci hanya diperbarui kolom sumbernya (rencana,
uraian, kategori, vendor, dan catatan tidak disentuh); baris sumber tanpa pasangan menjadi baris baru berencana 0;
baris anggaran tanpa pasangan ditandai `dihapusDariSumber` dan tetap dihitung.
```

### terapkanSinkronAnggaran > namaBagian

Pada `const namaBagian = (s: BarisSumber) => [...s.bagian].slice(0, PANJANG_NAMA_KATEGORI).join("");`

```text
bagian dokumen boleh sampai 80 karakter; nama kategori paling panjang 60. Kategori dari bagian dicari atau dibuat
urut kunci nama, supaya dua sinkron proyek berbeda yang sama-sama membuat kategori baru menunggu di indeks unik
namaKunci dengan urutan yang sama dan tidak saling mengunci (tinjauan P34 S1)
```

### kunciDokumenSumber

Pada `export async function kunciDokumenSumber(tx: Prisma.TransactionClient, jenis: JenisSumberAnggaran, id: string)`

```text
Kunci dokumen sumber FOR SHARE (tinjauan P34 S1). Wajib menjadi perintah pertama transaksi sinkron, sebelum
kunciBarisProyek: sisipan baris anggaran ber-sumberPenawaranId/sumberPesananId mengambil FOR KEY SHARE dokumen itu,
jadi tanpa kunci di depan sinkron bisa saling mengunci dengan hapus dokumen (yang memegang dokumen lalu mengosongkan
kolom sumber baris anggaran). FOR SHARE juga membuat sinkron bergiliran dengan ubah dokumen, sehingga isi yang
dibaca tidak basi. Urutan seluruh jalur: dokumen sumber, Proyek, MitraProyek.
```

### sinkronDokumenDalamTransaksi

Pada `export async function sinkronDokumenDalamTransaksi(`

```text
Isi transaksi sinkron satu dokumen sumber (D5 §3.6): kunci dokumen sumber, kunci baris proyek, baca ulang dokumen
(isi dan pemiliknya bisa berubah sejak pemeriksaan di luar transaksi), lalu terapkanSinkronAnggaran. Dipisah dari
aksi supaya uji serentak bisa menjalankannya dengan klien transaksi yang ditahan.
```

### statusSinkronAnggaran

Pada `export async function statusSinkronAnggaran(klien: Klien, proyekId: string): Promise<Map<string, StatusSinkron`

```text
Status sinkron per dokumen sumber yang punya baris anggaran di proyek ini (padanan _sync_state HKA). Kunci peta
"{jenis}:{id}". `basi` = ada baris anggaran yang tandanya berbeda dari tanda dokumen sekarang. Tanpa baris impor =
peta kosong. Dokumen yang sudah pindah ke proyek lain tidak dicantumkan, karena sinkronnya pasti ditolak "bukan milik
proyek" (tinjauan P34 R1); baris anggarannya tetap ada dan tetap dihitung.
```

## src/lib/tabelRab.ts

### Berkas

```text
Rancangan acuan event berbentuk tabel RAB: bagian berhuruf berisi barang satu per satu, lalu Management Fee dan PPN di
bawahnya. Tipe dan hitungan murni tanpa Prisma, dipakai server dan komponen klien.

Barang memperluas Butir (src/lib/acuanEvent.ts), jadi harga resmi, potret, dan penerapan memakai jalur yang sama.
`jumlah` = qty x freq dan selalu ditulis server; kalau suatu saat tidak cocok (rancangan pernah disimpan kode lama yang
hanya mengenal jumlah), yang dipakai `jumlah` lewat barisTabel. `pilih` selalu true: barang yang tidak perlu dihapus.

harga, netIsi, jualLama, dan cek hanya untuk pemegang grade-event.kelola. Peran lain menerima barangUntukTim.
```

### Barang > asal

Pada `asal: AsalBarang | null;`

```text
Isi baris saat diambil dari RAB contoh; null = ditambah belakangan.
```

### Barang > jualLama

Pada `jualLama: number | null;`

```text
Harga jual satuan di RAB contoh, hanya pembanding.
```

### Barang > cek

Pada `cek: string;`

```text
Catatan pemeriksaan dari RAB contoh, misalnya qty x freq yang tidak cocok.
```

### BarangTim

Pada `export type BarangTim = Pick<Barang, "kunci" | "nama" | "kategori" | "satuan" | "jumlah" | "vendor" | "catatan`

```text
Barang tanpa satu pun angka harga.
```

### HargaBarang

Pada `export type HargaBarang = { harga: Harga | null; netIsi: number | null; jualLama: number | null; cek: string }`

```text
Angka per barang yang hanya untuk Pemilik dan Superadmin.
```

### IsiContohRab

Pada `export type IsiContohRab = {`

```text
Isi satu ContohRab.isi, ditulis skrip/impor-contoh-rab.ts.
```

### hurufBagian

Pada `export function hurufBagian(i: number): string {`

```text
A, B, ... Z, AA, AB: huruf bagian mengikuti urutannya di tabel.
```

### barisTabel

Pada `export function barisTabel(butir: unknown): Barang[] {`

```text
Barang dari kolom butir. Bila jumlahnya tidak lagi sama dengan qty x freq, jumlah yang dipercaya.
```

### susunTabel

Pada `export function susunTabel(contoh: (ContohAsal & { isi: IsiContohRab }) | null): { tabel: TabelRancangan; bara`

```text
Tabel awal dari RAB contoh, atau satu bagian kosong. Qty dan freq disalin apa adanya.
```

### barangUntukTim

Pada `export function barangUntukTim(b: Barang): BarangTim {`

```text
Barang untuk peran tanpa NET, disusun dari kolom yang boleh.
```

### CariHarga

Pada `export type CariHarga = (nama: string, satuan: string) => Harga | null;`

```text
Harga acuan untuk barang baru, dicari dari nama dan satuan yang sama persis.
```

### KirimanBarang > salinDari

Pada `salinDari?: string;`

```text
Kunci barang asal bila baris ini hasil gandakan; harganya disalin server.
```

### terimaTabel

Pada `export function terimaTabel(tersimpan: readonly Barang[], tabel: TabelRancangan, k: KirimanTabel, opsi: { bole`

```text
Isi tabel yang dikirim formulir menjadi barang tersimpan. Yang tidak ada di kiriman berarti dihapus. Harga acuan, harga
jual lama, catatan pemeriksaan, dan isi asal selalu dari server; NET dari kiriman hanya dibaca bila `bolehNet`.
```

### terimaTabel > urutan

Pada `const urutan = new Map(bagian.map((b, i) => [b.id, i]));`

```text
urutan simpanan mengikuti urutan bagian, lalu urutan di dalamnya
```

### perluDicek

Pada `export function perluDicek(b: Pick<BarangTim, "nama" | "satuan" | "ukuran" | "asal">, h: Pick<HargaBarang, "ha`

```text
Yang perlu diperiksa Pemilik: catatan dari RAB contoh dan barang yang isinya diganti sesudah NET-nya diambil.
```

### KakiRab

Pada `export type KakiRab = { total: number; fee: number; subTotal: number; ppn: number; grandTotal: number };`

```text
Bagian bawah RAB: Total, Management Fee, Sub total, PPN, Grand Total. Fee dan PPN dibulatkan ke rupiah.
```

### hitungKaki > persen

Pada `const persen = (sen: bigint, p: number) => Number((sen * BigInt(Math.round(p * 100)) + BigInt(500_000)) / BigI`

```text
sen dan perseratus persen sebagai bilangan bulat, supaya 0,5 rupiah selalu naik dan sama di server dan peramban
```

### IKUT_PESERTA

Pada `const IKUT_PESERTA = /\b(medali|medal|jersey|kaos|bib|race ?pack|goodie|souvenir|merchandise|snack|makan|dinne`

```text
---------- Usulan qty menurut skala ----------
```

### usulanSkala

Pada `export function usulanSkala(barang: readonly BarangTim[], contoh: ContohAsal | null, skala: Skala): Usulan[] {`

```text
Usulan qty dan freq dari perbandingan skala contoh dan skala rancangan. Hanya barang yang jelas mengikuti peserta, hari,
atau titik, dan dihitung dari qty contoh, jadi menerapkannya dua kali tidak melipatgandakan apa pun.
```

Pada `if (peserta && peserta !== skala.peserta && SATUAN_ORANG.test(a.satuan) && IKUT_PESERTA.test(a.nama) && a.qty `

```text
qty yang jauh di bawah jumlah peserta (piala, meja) tidak dianggap mengikuti peserta
```

### belumAda

Pada `export function belumAda<T extends { nama: string }>(kebutuhan: readonly T[], barang: readonly { nama: string `

```text
Kebutuhan yang belum terwakili: tidak ada barang yang memuat dua kata pertama namanya.
```
