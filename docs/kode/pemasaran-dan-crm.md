# Catatan kode: pemasaran dan crm

## src/komponen/beranda/PanelCrmBeranda.tsx

### PanelCrmBeranda

Pada `export default async function PanelCrmBeranda({ pengguna, perusahaanId }: { pengguna: PenggunaSesi; perusahaan`

```text
Ringkasan CRM untuk tab "Penjualan & CRM" beranda (D4 §7.5). Angka dari statistikCrm menurut lingkup perusahaan.
Pada lingkup gabungan tiap tindak lanjut diberi lencana perusahaan, sama dengan tab Tugas Saya. Tautan "Buka dasbor
CRM" ke /crm/dasbor, dan judul tindak lanjut ke lead-nya (/crm/lead/{id}) atau ke /crm/tindak-lanjut bila tanpa lead.
```

## src/komponen/beranda/PanelPemasaran.tsx

### muatDataPemasaran

Pada `export async function muatDataPemasaran(pengguna: PenggunaSesi, perusahaanId: string | null): Promise<DataPema`

```text
Data tab Pemasaran (D7 §3.5): konten bila konten.lihat, tugas desain bila tugas-desain.lihat, iklan bila
kampanye.lihat. Bagian tanpa hak bernilai null dan kuerinya tidak dijalankan. Semua menurut lingkup perusahaan.
```

### kali

Pada `` const kali = (n: { toFixed(d: number): string }) => `${Number(n.toFixed(2)).toLocaleString("id-ID", { minimumF ``

```text
ROAS dua desimal dengan koma, mis. "3,84x".
```

### TautanBuka

Pada `function TautanBuka({ href, ikon, children }: { href: string; ikon: string; children: ReactNode }) {`

```text
Tautan "Buka ..." di kaki kartu, menuju halaman modul yang haknya sama dengan syarat kartu itu.
```

### PanelPemasaran

Pada `export default async function PanelPemasaran({ pengguna, perusahaanId }: { pengguna: PenggunaSesi; perusahaanI`

```text
Tab "Pemasaran" beranda (D7 §7.4): kartu Konten, Tugas desain, dan Iklan Meta, masing-masing bersyarat hak, dengan
tautan "Buka kalender konten" (konten.lihat), "Buka tugas desain" (tugas-desain.lihat), dan "Buka iklan"
(kampanye.lihat). Judul konten mendatang membuka lacinya di Perencana Konten. Lencana memakai LencanaPemasaran.
```

Pada `<li key={k.id} className="py-2 text-sm space-y-1">`

```text
Judul memakai lebar penuh; platform dan tanggal tidak dipatahkan; lencana boleh turun ke baris berikutnya.
```

## src/komponen/crm/DaftarTindakLanjut.tsx

### TindakLanjutTampil

Pada `export type TindakLanjutTampil = {`

```text
Daftar tindak lanjut (D4 §7.3): judul, jatuh tempo, lencana status (Terlambat bila MENUNGGU dan sudah lewat),
tautan lead (tidak tampil di detail lead), penerima, catatan, lalu tombol status, Ubah (di <details>), dan Hapus.
Tombol memakai pesanSuksesHalaman karena barisnya bisa hilang dari daftar tersaring sesudah aksi; halaman
pemakai memasang <PesanSuksesHalaman />.
```

### TindakLanjutTampil > lead

Pada `lead?: { nama: string; namaUsaha: string } | null;`

```text
tidak dibutuhkan bila tampilLead false (detail lead)
```

### DaftarTindakLanjut > bolehUbah

Pada `bolehUbah: boolean;`

```text
lead.ubah: status dan ubah
```

### DaftarTindakLanjut > bolehHapus

Pada `bolehHapus: boolean;`

```text
lead.hapus
```

### DaftarTindakLanjut > pengguna

Pada `pengguna: { id: string; nama: string }[];`

```text
pilihan penerima untuk formulir ubah
```

### DaftarTindakLanjut

Pada `` <select id={`ubah-tl-${t.id}-penerima`} name="ditugaskanKeId" defaultValue={penerimaTerdaftar ? (t.ditugaskanK ``

```text
"" = penerima tetap (kontrak P22), juga untuk penerima yang sudah tidak memenuhi syarat
```

## src/komponen/crm/FilterLead.tsx

### NilaiFilterLead

Pada `export type NilaiFilterLead = { q?: string; tahap?: string; status?: string; sumber?: string; pic?: string; ur`

```text
Saringan lead (D4 §7.3), formulir GET tanpa JavaScript dengan gaya FilterPeriode. Dipakai daftar lead (lengkap) dan
pipeline (ringkas: cari, sumber, dan PIC; tahap dan status sudah menjadi kolom papan). Nilai yang dipertahankan
(q, tag, arsip, perusahaan) dikirim sebagai isian tersembunyi.
```

### FilterLead > tahap

Pada `tahap?: OpsiTahapFilter[];`

```text
tahap lingkup; di gabungan berisi perusahaan sehingga dikelompokkan per perusahaan
```

### FilterLead > aturUlang

Pada `aturUlang: string;`

```text
alamat "Atur ulang" (tanpa saringan)
```

### FilterLead

Pada `{ringkas && (`

```text
mode ringkas (pipeline) tidak punya KontrolDaftar, jadi kotak cari ada di sini
```

## src/komponen/crm/FormulirLead.tsx

### NilaiFormulirLead

Pada `export type NilaiFormulirLead = {`

```text
Isian lead (D4 §7.3, §3.1) di dalam FormulirAksi. Mode buat mengirim perusahaanId tersembunyi dan tahap awal; mode
ubah tanpa tahap dan perusahaan. PIC: "" = bawaan (buat: pembuat; ubah: PIC tetap), "-" = tanpa PIC. Tag dikirim
sebagai teks dipisah koma, field tambahan sebagai textarea "Nama: Nilai" per baris (kontrak P22).
```

### FormulirLead > perusahaanId

Pada `perusahaanId?: string;`

```text
wajib untuk mode buat (isian tersembunyi)
```

### FormulirLead > sumber

Pada `sumber: string[];`

```text
nama sumber perusahaan lead; mode ubah menambah sumber lama bila sudah dihapus dari daftar
```

### FormulirLead > pengguna

Pada `pengguna: { id: string; nama: string }[];`

```text
pengguna aktif pemegang lead.lihat
```

### FormulirLead > picLama

Pada `picLama?: { id: string; nama: string } | null;`

```text
PIC tersimpan yang sudah tidak memenuhi syarat (ditandai nonaktif supaya simpan tanpa mengubah PIC tidak gagal)
```

### FormulirLead > tahapAwal

Pada `tahapAwal?: { id: string; nama: string }[];`

```text
tahap berjenis Berjalan, hanya mode buat
```

### FormulirLead > picTerpilih

Pada `const picTerpilih = mode === "ubah" ? (picLama ? "" : (v?.picId ?? "-")) : "";`

```text
PIC lama yang tidak lagi memenuhi syarat dikirim "" (PIC tetap), karena id-nya akan ditolak validasi server
```

## src/komponen/crm/FormulirTindakLanjut.tsx

### FormulirTindakLanjut

Pada `export default function FormulirTindakLanjut({`

```text
Formulir pengingat tindak lanjut baru (D4 §3.5, §7.3). Dari detail lead: leadId tersembunyi dan perusahaan
mengikuti lead. Tanpa lead: halaman mengirim `kolomPerusahaan` (KolomPerusahaan) supaya gabungan wajib memilih.
"Tugaskan ke" kosong = pembuat sendiri.
```

### FormulirTindakLanjut > pengguna

Pada `pengguna: { id: string; nama: string }[];`

```text
pengguna aktif pemegang lead.lihat
```

### FormulirTindakLanjut > penggunaId

Pada `penggunaId: string;`

```text
pengguna sesi, tidak diulang di daftar karena sudah menjadi opsi "Saya"
```

## src/komponen/crm/LinimasaLead.tsx

### AktivitasTampil

Pada `export type AktivitasTampil = { id: string; jenis: JenisAktivitasLead; meta: unknown; isi: string | null; peng`

```text
Linimasa aktivitas lead (D4 §3.6): lencana jenis, teks yang dirangkai teksAktivitas (meta rusak memberi "?"),
pelaku dan waktu. Catatan dicetak apa adanya dengan baris barunya.
```

## src/komponen/crm/PanelStatistikCrm.tsx

### persen

Pada `` const persen = (x: { toFixed(n: number): string }) => `${Number(x.toFixed(1)).toLocaleString("id-ID", { maximu ``

```text
Isi dasbor CRM (D4 §7.5): empat KPI, corong pipeline per perusahaan, kinerja sales dan sumber, tren 6 bulan, dan
tindak lanjut jatuh tempo. Semua angka dari statistikCrm (agregat di basis data). Kartu "Pendapatan lunas" hanya
untuk pemegang faktur.lihat; tanpa hak itu diganti "Tingkat konversi".
```

## src/komponen/crm/PapanPipeline.tsx

### PapanPipeline

Pada `export default function PapanPipeline({`

```text
Papan pipeline lead (D4 §3.11, §7.3) di atas Kanban generik P15. Kartu diseret atau dipindah lewat "Pindah ke
tahap"; tujuan berjenis Kalah membuka dialog alasan wajib. Validasinya diulang di server (pindahTahapLead menolak
Kalah tanpa alasan), jadi dialog di sini hanya kemudahan. Tanpa lead.ubah papan hanya-baca.
```

### PapanPipeline > kolomKalah

Pada `kolomKalah: string[];`

```text
id tahap berjenis Kalah
```

## src/komponen/iklan/FormulirIklan.tsx

### KelompokKreatif

Pada `export type KelompokKreatif = { label: string; berkas: { id: string; nama: string }[] };`

```text
Pilihan kreatif: berkas yang terlihat bagi pembaca, dikelompokkan menurut asalnya.
```

### FormulirIklan

Pada `export default function FormulirIklan({`

```text
Formulir iklan (D6 §7.8 no. 4), di dalam <details> halaman detail kampanye. Pilihan kreatif berasal dari lampiran
kampanye dan berkas hasil tugas desain yang menaut kampanye ini, keduanya sudah disaring hak lihat pembaca; nilai
sekarang selalu ikut (kreatif yang tidak terlihat ditulis "Berkas tersembunyi" supaya tidak terlepas saat disimpan).
Server tetap memeriksa perusahaan dan hak lihat berkas.
```

### FormulirIklan > kreatifSekarang

Pada `kreatifSekarang?: { id: string; nama: string } | null;`

```text
kreatif iklan ini bila tidak ada di `kreatif` (mis. tersembunyi bagi pembaca atau sudah dibuang)
```

## src/komponen/iklan/FormulirKampanye.tsx

### FormulirKampanye

Pada `export default function FormulirKampanye({`

```text
Formulir kampanye iklan (D6 §7.7) untuk halaman baru dan ubah. Perusahaan hanya diisi saat membuat (KolomPerusahaan:
baca saja di lingkup satu perusahaan, pilihan wajib di gabungan); saat ubah perusahaan tidak bisa diganti.
```

### FormulirKampanye > buat

Pada `buat?: { lingkup: Lingkup; daftar: RingkasPerusahaan[] };`

```text
isian perusahaan untuk kampanye baru; tanpa ini formulir ubah
```

### FormulirKampanye > proyek

Pada `proyek: { id: string; label: string }[];`

```text
pilihan proyek, `label` sudah berawalan kode perusahaan bila perlu
```

## src/komponen/iklan/FormulirSetIklan.tsx

### FormulirSetIklan

Pada `export default function FormulirSetIklan({`

```text
Formulir set iklan (D6 §7.8 no. 3), dipakai di dalam <details> halaman detail kampanye. `awalan` membuat id isian unik
per formulir (mis. "ubah-set-{id}-", spec/06 §7.2).
```

## src/komponen/pemasaran/KalenderKonten.tsx

### SelKalenderKonten

Pada `export type SelKalenderKonten = {`

```text
Kisi kalender bulanan Perencana Konten (D6 §7.2 no. 3, §7.13). Selalu 42 sel mulai Senin (gridKalender). Tiap konten
menaut ke laci konten. Bila boleh membuat konten, klik dua kali sel membuka laci konten baru bertanggal itu, dan tiap
sel punya tombol kecil "add" untuk papan ketik dan layar sentuh (tampil saat fokus atau hover, selalu tampil di layar
sempit). Tanpa impor basis data; semua label tanggal disiapkan server.
```

### SelKalenderKonten > hari

Pada `hari: string;`

```text
angka hari, mis. "18"
```

### SelKalenderKonten > label

Pada `label: string;`

```text
tanggal untuk aria-label, mis. "18 Nov 2026"
```

### KalenderKonten > hrefBaru

Pada `hrefBaru: string;`

```text
URL laci konten baru (sudah berisi "?...konten=baru"); komponen menambah "&tanggal=YYYY-MM-DD"
```

### KalenderKonten

Pada `if ((e.target as HTMLElement).closest("a, button")) return;`

```text
klik dua kali pada tautan konten atau tombol tambah di dalam sel bukan permintaan konten baru
```

## src/komponen/pemasaran/LaciKonten.tsx

### STATUS_PENYETUJU

Pada `const STATUS_PENYETUJU: readonly StatusKonten[] = ["DISETUJUI", "TERJADWAL", "TERBIT"];`

```text
Laci konten di Perencana Konten (D6 §7.3). Dibuka lewat ?konten=id atau ?konten=baru. Komponen server: membaca
detail konten, pilihan formulir, dan hak pembaca sendiri, lalu merender isinya di dalam Laci (klien). Konten milik
perusahaan di luar lingkup aktif hanya memberi pemberitahuan (D6 §3.0 no. 5). Tombol hanya disembunyikan menurut
hak; aksi server tetap memeriksa hak dan keadaan konten.
```

### denganNilai

Pada `function denganNilai(daftar: Opsi[], nilai: Opsi | null | undefined): Opsi[] {`

```text
Pilihan dengan nilai sekarang selalu ikut, walau sudah tidak ada di daftar.
```

### LaciKonten > kembali

Pada `kembali: string;`

```text
query string tampilan sekarang (tanpa konten dan tanggal), dikirim sebagai isian tersembunyi `kembali`
```

### LaciKonten > tanggalAwal

Pada `tanggalAwal?: string | null;`

```text
prapengisian tanggal terbit konten baru ("YYYY-MM-DD")
```

### LaciKonten > proyekAwal

Pada `proyekAwal?: string | null;`

```text
prapengisian proyek konten baru (saringan halaman yang menunjuk satu proyek)
```

### LaciKonten > k

Pada `const k = kMentah && (await bolehAksesPerusahaan(kMentah.perusahaanId)) ? kMentah : null;`

```text
perusahaan yang tidak boleh diakses diperlakukan sama dengan data yang tidak ada (temuan tinjau T1 no. 1)
```

### LaciKonten > [perusahaanAktif, proyek, smm, desainer]

Pada `db.proyek.findMany({`

```text
pola daftarProyekAktif (tanpa batal dan arsip) ditambah perusahaan, untuk kode perusahaan di lingkup gabungan
```

### LaciKonten > pengaturan

Pada `const pengaturan = perusahaanId`

```text
Konten baru di lingkup gabungan belum punya perusahaan: pilihan jenis dan pilar = gabungan daftar semua perusahaan aktif.
```

### LaciKonten > desainBelumBeres

Pada `const desainBelumBeres = !konten.desainSudahBeres;`

```text
dari detailKonten, jadi tetap benar bagi pembaca tanpa tugas-desain.lihat (perbaikan tinjauan P43 R5)
```

### LaciKonten

Pada `<p className="text-sm text-slate-500">Konten ini sudah punya tugas desain.</p>`

```text
detailKonten tidak mengirim tugas aktif kepada pembaca tanpa tugas-desain.lihat (perbaikan tinjauan P41 R4)
```

### IsianKirimDesain

Pada `function IsianKirimDesain({ awalan, opsiDesainer, desainerAwal, tenggatAwal }: { awalan: "" | "desain"; opsiDe`

```text
Empat isian "Kirim ke desain" (D6 §3.1.5): nama berawalan `desain` di formulir konten, tanpa awalan di formulir kecil.
```

## src/komponen/pemasaran/LaciTugasDesain.tsx

### STATUS_JALUR_SENDIRI

Pada `const STATUS_JALUR_SENDIRI: readonly StatusTugasDesain[] = ["DITINJAU", "REVISI"];`

```text
Laci tugas desain (D6 §7.5). Dibuka lewat ?tugas=id atau ?tugas=baru (prapengisian ?konten= dan ?kampanye=).
Komponen server: membaca detail tugas, pilihan formulir, dan hak pembaca sendiri. Tugas milik perusahaan di luar
lingkup aktif hanya memberi pemberitahuan (D6 §3.0 no. 5). Konten atau kampanye terkait yang tidak boleh dilihat
pembaca dikirim ulang sebagai isian tersembunyi, karena ubah tugas mengganti semua isian. Berkas hasil memakai jenis
lampiran hasil-desain bertag HASIL (kontrak P40).
```

### LaciTugasDesain > kembali

Pada `kembali: string;`

```text
query string tampilan sekarang (tanpa tugas, konten, kampanye), dikirim sebagai isian tersembunyi `kembali`
```

### LaciTugasDesain > t

Pada `const t = tMentah && (await bolehAksesPerusahaan(tMentah.perusahaanId)) ? tMentah : null;`

```text
perusahaan yang tidak boleh diakses diperlakukan sama dengan data yang tidak ada (temuan tinjau T1 no. 1)
```

### LaciTugasDesain > [kontenMentah, kampanyeMentah]

Pada `const [kontenMentah, kampanyeMentah] = baru`

```text
prapengisian tugas baru dari konten atau kampanye (hanya yang aktif dan boleh dilihat pembaca)
```

### LaciTugasDesain > kontenPrefill

Pada `const kontenPrefill = kontenMentah && (await bolehAksesPerusahaan(kontenMentah.perusahaanId)) ? kontenMentah :`

```text
perusahaan yang tidak boleh diakses diperlakukan sama dengan data yang tidak ada (temuan tinjau T1 no. 1)
```

### LaciTugasDesain

Pada `if (induk && lingkup.perusahaanId !== null && induk.perusahaanId !== lingkup.perusahaanId) {`

```text
induk prapengisian milik perusahaan di luar lingkup aktif: hanya pemberitahuan, tanpa formulir dan tanpa membaca
pilihan perusahaan itu (perbaikan tinjauan P43 R1, D6 §3.0 no. 5)
```

### LaciTugasDesain > kontenTerkunci

Pada `const kontenTerkunci = !!t?.kunciKontenAktif && !peninjau && !boleh("tugas-desain.hapus");`

```text
Konten yang kuncinya dipegang tugas ini hanya boleh dilepas atau diganti peninjau atau pemegang tugas-desain.hapus
(penjaga ubahTugasDesain). Pembaca lain melihatnya sebagai teks dan nilainya dikirim tersembunyi (tinjauan P43 R5).
```

## src/komponen/pemasaran/LencanaPemasaran.tsx

### Lencana

Pada `function Lencana({ gaya }: { gaya: GayaLabel }) {`

```text
Lencana modul Pemasaran (D6 §7.10, §7.12). Satu komponen per enum, dengan peta bertipe Record<Enum, ...> dari
labelPemasaran.ts, karena enum yang berbeda memakai kunci yang sama (DISETUJUI, DITINJAU, SELESAI). Tanpa hook,
jadi bisa dipakai di komponen server maupun klien.
```

### LencanaPersetujuanKonten

Pada `export function LencanaPersetujuanKonten({ status }: { status: StatusPersetujuanKonten }) {`

```text
Tidak merender apa pun untuk TIDAK_ADA.
```

### TitikPlatform

Pada `export function TitikPlatform({ platform, denganLabel = false }: { platform: PlatformKonten; denganLabel?: boo`

```text
Titik warna platform; `denganLabel` menambah nama platform di sebelahnya.
```

## src/komponen/pemasaran/PengaturanDaftarPemasaran.tsx

### PengaturanDaftarPemasaran

Pada `export default async function PengaturanDaftarPemasaran({ perusahaanId }: { perusahaanId: string }) {`

```text
Editor daftar jenis dan pilar konten satu perusahaan (D6 §7.9). Dipasang halaman Daftar Pilihan (P44) sebagai bagian
"Jenis & pilar konten"; halaman itu yang memegang wajibHak dan pilihan perusahaan. Isi awal dari
ambilPengaturanPemasaran (bawaan bila perusahaan belum punya baris). Id isian berawalan perusahaan supaya unik bila
beberapa editor tampil di satu halaman.
```

## src/komponen/pemasaran/RiwayatRevisiDesain.tsx

### RiwayatRevisiDesain

Pada `export default async function RiwayatRevisiDesain({ revisi, pengguna }: { revisi: BarisRevisi[]; pengguna: Pen`

```text
Riwayat revisi desain (D6 §7.5 no. 7), terbaru dulu. Daftar berkas dibaca dari salinan JSON, tetapi hanya berkas yang
lolos ambilBerkasTerlihat bagi pembaca yang diberi nama dan tautan /api/berkas/{id}. Berkas yang sudah dibuang atau
tersembunyi bagi pembaca (folder, proyek, slot kop) tampil "Berkas tidak tersedia" tanpa nama (perbaikan tinjauan P43 R4).
```

## src/komponen/pengaturan/EditorSumberLead.tsx

### EditorSumberLead

Pada `export default function EditorSumberLead({`

```text
Editor sumber lead satu perusahaan di halaman Daftar Pilihan (P44 e.12). Memakai aksi dan hak Pengaturan CRM yang
sudah ada (tambahSumberLead dan hapusSumberLead, wajib pengaturan-crm.ubah); halaman pemasang memegang wajibHak,
pilihan perusahaan aktif, dan hanya memasang komponen ini bila pengguna memegang pengaturan-crm.ubah. Perusahaan yang
belum punya baris sumber menampilkan daftar bawaan tanpa tombol hapus: menambah sumber pertama menyalin bawaan lebih
dulu (pastikanBawaanCrm di aksi), baru sesudah itu butir bisa dihapus.
```

### EditorSumberLead > sumber

Pada `sumber: { id: string; nama: string }[];`

```text
baris sumber milik perusahaan; kosong = belum diatur
```

### EditorSumberLead > bawaan

Pada `bawaan: readonly string[];`

```text
daftar yang tampil bila belum diatur
```

## src/lib/aksi/crm.ts

### RUTE_LEAD

Pada `const RUTE_LEAD = "/crm/lead";`

```text
Aksi CRM (D4 §6.2): lead, pindah tahap, catatan, arsip dan pulihkan, konversi ke pelanggan, tindak lanjut, serta
pengaturan tahap pipeline dan sumber lead per perusahaan. Setiap aksi memanggil wajibHakAksi lebih dulu; versi
...Formulir membungkus versi lempar dengan jalankanFormulir. Argumen hasil .bind bisa diubah klien, jadi setiap
aksi ber-id memeriksa ulang keberadaan, arsip, dan perusahaan barisnya. CRM tidak pernah membuat jurnal (D4 §4).
```

### RUTE_DAFTAR_PILIHAN

Pada `const RUTE_DAFTAR_PILIHAN = "/pengaturan/daftar-pilihan";`

```text
Daftar Pilihan menanam editor sumber lead, jadi ikut disegarkan.
```

### pastikanLeadTerakses

Pada `async function pastikanLeadTerakses(leadId: string) {`

```text
Lead ada dan perusahaannya boleh diakses pengguna (temuan tinjau T1 no. 1); selain itu galat "Lead tidak ditemukan".
```

### isian

Pada `const isian = (fd: FormData, k: string) => {`

```text
Teks isian dipangkas (kosong = "").
```

### buatLead

Pada `export async function buatLead(dataFormulir: FormData) {`

```text
---------- Lead ----------
```

### buatLead > id

Pada `await kunciPengaturanCrm(tx, perusahaanId, false);`

```text
kunci bersama lebih dulu, baru bawaan: urutan sama dengan aksi pengaturan (kunci eksklusif lalu bawaan), jadi
sisipan tahap bawaan pertama kali tidak bisa saling menunggu dengan tambah tahap atau sumber (tinjauan P22 R1)
```

### ubahLead

Pada `export async function ubahLead(leadId: string, dataFormulir: FormData) {`

```text
Ubah isian lead tanpa tahap dan perusahaan (D4 §3.4). Tidak ada perubahan = tidak menulis apa pun.
```

### pindahTahapLead

Pada `export async function pindahTahapLead(leadId: string, dataFormulir: FormData) {`

```text
Pindah tahap (D4 §3.3): tahap tujuan milik perusahaan lead; Kalah wajib alasan; tahap sama = tanpa menulis apa pun.
Update bersyarat tahap lama mencegah meta "dari" yang salah saat dua orang memindah bersamaan.
```

### pindahTahapLead > pic

Pada `const pic = l.picId ? await pastikanPenggunaCrm(tx, l.picId, "PIC").catch(() => null) : null;`

```text
PIC bisa kehilangan lead.lihat atau dinonaktifkan sesudah ditetapkan: periksa ulang sebelum memberi tahu (tinjauan P22 R3)
```

### pindahTahapLeadDariPapan

Pada `export async function pindahTahapLeadDariPapan(leadId: string, tahapId: string, alasan: string): Promise<Statu`

```text
Jalur papan kanban (seret atau pilihan "Pindah ke tahap"); validasi sama persis dengan formulir.
```

### SudahDikonversi

Pada `class SudahDikonversi extends Error {}`

```text
---------- Konversi ke pelanggan (D4 §3.7, §6.5) ----------
```

Pada `class SudahDikonversi extends Error {}`

```text
Penanda internal: lead sudah diklaim transaksi lain. Tidak pernah keluar dari aksi.
```

### kodeBentrok

Pada `function kodeBentrok(e: unknown): boolean {`

```text
P2002 pada kolom kode Pelanggan (meta adaptor memuat nama indeks atau kolom).
```

### tujuanSesudahKonversi

Pada `async function tujuanSesudahKonversi(leadId: string, lanjut: string, pengguna: Parameters<typeof punyaHak>[0])`

```text
Sesudah konversi: formulir penawaran bila diminta dan tidak terhalang perusahaan lead (tinjauan P32 S1), selain itu detail lead.
```

### konversiLeadKePelanggan

Pada `export async function konversiLeadKePelanggan(leadId: string, dataFormulir: FormData) {`

```text
Konversi lead menjadi pelanggan baru. Klaim lead atomik (updateMany bersyarat pelangganId null) di transaksi yang
sama dengan pembuatan pelanggan: dua klik bersamaan menghasilkan tepat satu pelanggan. Lead yang sudah
berpelanggan dianggap sukses (idempoten).
```

### konversiLeadKePelanggan > penjual

Pada `const penjual = lead.picId`

```text
karyawan per perusahaan: utamakan karyawan PIC di perusahaan lead, kalau tidak ada yang paling dulu dibuat
```

### tautkanLeadKePelanggan

Pada `export async function tautkanLeadKePelanggan(leadId: string, pelangganId: string, dataFormulir: FormData) {`

```text
Tautkan lead ke pelanggan yang sudah ada; data pelanggan tidak diubah. Lead yang sudah berpelanggan: idempoten.
```

### bacaJudul

Pada `function bacaJudul(fd: FormData) {`

```text
---------- Tindak lanjut (D4 §3.5) ----------
```

### buatTindakLanjut > perusahaanTanpaLead

Pada `const perusahaanTanpaLead = leadId ? null : await perusahaanDokumenBaru(dataFormulir);`

```text
perusahaan dari lead (isian perusahaanId diabaikan); tanpa lead lewat perusahaanDokumenBaru
```

### tindakLanjutTerbuka

Pada `async function tindakLanjutTerbuka(tx: Parameters<Parameters<typeof db.$transaction>[0]>[0], id: string) {`

```text
Tindak lanjut di dalam transaksi: ada, dan bila berlead, lead tidak terarsip (lead dikunci FOR SHARE supaya arsip
menunggu). Mengembalikan baris tindak lanjut.
```

### ubahTindakLanjut

Pada `export async function ubahTindakLanjut(id: string, dataFormulir: FormData) {`

```text
Ubah judul, jatuh tempo, catatan, penerima. Jatuh tempo atau penerima berubah = pengingat dikirim lagi
(diingatkanPada null), supaya penerima baru tetap diingatkan walau penerima lama sudah (tinjauan P22 S1).
```

### ubahStatusTindakLanjut

Pada `export async function ubahStatusTindakLanjut(id: string, status: string) {`

```text
Status MENUNGGU, SELESAI, DIBATALKAN ke segala arah; sama = tanpa menulis apa pun.
```

### RUTE_PENGATURAN_TAHAP

Pada `const RUTE_PENGATURAN_TAHAP = [RUTE_PENGATURAN, RUTE_PIPELINE, RUTE_LEAD, RUTE_DASBOR];`

```text
---------- Pengaturan tahap pipeline dan sumber lead (D4 §3.2) ----------
```

### pastikanNamaTahapBebas

Pada `async function pastikanNamaTahapBebas(tx: Parameters<Parameters<typeof db.$transaction>[0]>[0], perusahaanId: `

```text
Nama tahap belum dipakai tahap lain perusahaan itu (tanpa beda huruf besar).
```

### tambahTahapLead

Pada `export async function tambahTahapLead(dataFormulir: FormData) {`

```text
Tambah tahap: Berjalan disisipkan setelah tahap Berjalan terakhir; Menang dan Kalah di akhir.
```

### tahapTerkunci

Pada `async function tahapTerkunci(tx: Parameters<Parameters<typeof db.$transaction>[0]>[0], id: string) {`

```text
Tahap dibaca dari basis data (perusahaan dari baris tahap, bukan dari klien) lalu dikunci pengaturan perusahaannya.
```

### ubahTahapLead

Pada `export async function ubahTahapLead(id: string, dataFormulir: FormData) {`

```text
Ubah nama dan jenis. Jenis tahap yang dipakai lead mana pun (termasuk terarsip) tidak bisa diubah.
```

### geserTahapLead

Pada `export async function geserTahapLead(id: string, arah: string) {`

```text
Geser tahap satu langkah (tukar urutan dengan tetangga).
```

### hapusTahapLead

Pada `export async function hapusTahapLead(id: string) {`

```text
Hapus tahap yang tidak dipakai lead mana pun (termasuk terarsip); urutan dirapikan lagi.
```

### hapusSumberLead

Pada `export async function hapusSumberLead(id: string) {`

```text
Hapus sumber; lead yang memakainya tetap menyimpan teksnya. Sumber terakhir tidak bisa dihapus.
```

## src/lib/aksi/desain.ts

### RUTE_DESAIN

Pada `const RUTE_DESAIN = "/pemasaran/desain";`

```text
Aksi Tugas Desain (D6 §6.3). Setiap aksi memanggil wajibHakAksi lebih dulu, membaca isian di luar transaksi, lalu
menulis tugas, riwayat revisi, log, dan notifikasi N5 sampai N10 di satu transaksi. Urutan kunci sama dengan aksi
konten: konten yang ditaut lebih dulu, baru baris tugas. Modul ini tidak membuat jurnal (D6 §4).
```

### terjemahkanUnikTugas

Pada `function terjemahkanUnikTugas(galat: unknown): never {`

```text
Galat unik kunciKontenAktif (dua penautan serentak) menjadi pesan yang sama dengan pemeriksaan biasa.
```

### buatTugasDesain

Pada `export async function buatTugasDesain(dataFormulir: FormData) {`

```text
---------- Buat dan ubah ----------
```

Pada `export async function buatTugasDesain(dataFormulir: FormData) {`

```text
Buat tugas desain manual (D6 §6.3): perusahaan dan proyek kosong diwarisi dari konten lalu kampanye terkait, desainer
yang diisi menjadikan status Permintaan sebagai Ditugaskan, konten yang ditaut naik ke Desain, dan peninjau yang
membuat langsung Disetujui mencatat revisi #0 beserta N8 dan N10.
```

### buatTugasDesain > induk

Pada `const induk = konten ?? kampanye;`

```text
anak mewarisi perusahaan induknya; isian perusahaan hanya dipakai tugas tanpa konten dan kampanye (D6 §3.0 no. 5)
```

### ubahTugasDesain

Pada `export async function ubahTugasDesain(id: string, dataFormulir: FormData) {`

```text
Ubah tugas desain (D6 §6.3): ganti semua isian, status lewat penjaga, desainer berganti dicatat TUGASKAN dengan N5,
konten baru ditaut dikunci lalu dinaikkan, proyek berubah memindah lampiran (referensi dan hasil), lalu "Simpan &
ajukan untuk ditinjau" (lanjut=tinjau) di transaksi yang sama.
```

### ubahTugasDesain > rujukan

Pada `const rujukan = await bacaRujukanTugas(tx, pengguna, isian, { lama: awal });`

```text
konten yang baru ditaut dikunci di bacaRujukanTugas sebelum baris tugas, urutan kunci sama dengan ubahKonten
```

### ubahTugasDesain

Pada `if (lama.kunciKontenAktif && kontenId !== lama.kontenId && !punyaHak(pengguna, "tugas-desain.hapus") && !punya`

```text
Melepas atau mengganti konten yang kuncinya dipegang tugas ini membuka penjaga "desain harus disetujui dulu" di
konten lama, jadi butuh hak yang sama kuatnya dengan arsip tugas atau tinjauan (perbaikan tinjauan P41 S1).
```

### ubahTugasDesain > tinjauUlang

Pada `const tinjauUlang = !!kontenId && kontenId !== lama.kontenId && (lama.status === "DISETUJUI" || lama.status ==`

```text
Tugas yang sudah Disetujui atau Selesai dipindah ke konten lain belum pernah ditinjau untuk konten itu: kembali
ke Ditugaskan (Permintaan bila tanpa desainer) lewat terapkanStatusDesain, dengan log STATUS dan N7.
```

### ubahTugasDesain > otomatis

Pada `const otomatis = !!desainerId && statusIsian === "PERMINTAAN" && lama.status === "PERMINTAAN";`

```text
desainer diisi pada tugas yang memang masih Permintaan: disimpan Ditugaskan tanpa N7 (N5 penugasan sudah
memberi tahu). Status lama selain Permintaan mengikuti jalur biasa (perbaikan tinjauan P41 S2).
```

### ubahTugasDesain

Pada `if (!!desainerId && statusIsian === "PERMINTAAN" && lama.status !== "PERMINTAAN") throw new Error(PESAN_KOSONG`

```text
Permintaan dengan desainer terisi tidak boleh tersimpan (D6 §3.2.2), jadi tugas yang sudah lewat Permintaan
hanya bisa kembali ke sana sesudah desainernya dikosongkan (perbaikan tinjauan P43 R2)
```

### pindahStatusDesain

Pada `export async function pindahStatusDesain(id: string, ke: string, catatan?: string | null) {`

```text
---------- Status, tinjauan, arsip ----------
```

Pada `export async function pindahStatusDesain(id: string, ke: string, catatan?: string | null) {`

```text
Pindah status dari papan atau tombol pindah (D6 §3.2.2): Ditinjau lewat ajukan tinjauan, Disetujui lewat setujui
langsung, Revisi lewat minta revisi dengan `catatan` dari dialog kolom Revisi.
```

### pindahStatusDesainDariPapan

Pada `export async function pindahStatusDesainDariPapan(id: string, ke: string, alasan: string): Promise<StatusFormu`

```text
Prop `pindah` komponen Kanban (D4 §7.4): `alasan` = catatan dialog kolom Revisi.
```

### tinjauDesain

Pada `export async function tinjauDesain(id: string, dataFormulir: FormData) {`

```text
Tinjau desain (D6 §3.2.4): hanya dari Ditinjau; SETUJUI atau REVISI dengan catatan wajib.
```

### arsipkanTugasDesain

Pada `export async function arsipkanTugasDesain(id: string) {`

```text
Arsip lunak (D6 §3.2.5): kunci konten dilepas, jadi konten boleh dikirim ke desain lagi dan diajukan tanpa syarat.
```

## src/lib/aksi/iklan.ts

### Klien

Pada `type Klien = Prisma.TransactionClient;`

```text
Aksi Perencana Iklan Meta (D6 §6.4): kampanye, set iklan, iklan, dan laporan harian. Setiap aksi memanggil wajibHakAksi
lebih dulu. Aksi anak memastikan kampanye induknya aktif dan, untuk aksi ber-id anak, membaca kampanyeId dari basis
data (argumen .bind bisa diubah klien, S06 §7.3). Data iklan diketik manual tanpa integrasi API Meta, tidak menjurnal,
dan tidak mengirim notifikasi (D6 §3.3 no. 9).
```

### buatKampanye

Pada `export async function buatKampanye(dataFormulir: FormData) {`

```text
---------- Kampanye ----------
```

### ubahKampanye

Pada `export async function ubahKampanye(id: string, dataFormulir: FormData) {`

```text
Ubah kampanye (perusahaan tidak bisa diubah). Status berubah dicatat STATUS; proyek berubah memindah lampiran.
```

### arsipkanKampanye

Pada `export async function arsipkanKampanye(id: string) {`

```text
Arsip lunak (D6 §3.3 no. 8): set iklan, iklan, dan laporan tidak diubah tetapi ikut tersembunyi.
```

### setIklanAktif

Pada `async function setIklanAktif(tx: Klien, id: string) {`

```text
---------- Set iklan ----------
```

Pada `async function setIklanAktif(tx: Klien, id: string) {`

```text
Set iklan beserta kampanye aktifnya; kampanyeId dibaca dari basis data.
```

### ubahSetIklan

Pada `export async function ubahSetIklan(id: string, dataFormulir: FormData) {`

```text
Ubah set iklan; kampanyenya tidak bisa diganti (menutup S04 §11.1 no. 7).
```

### hapusSetIklan

Pada `export async function hapusSetIklan(id: string) {`

```text
Hapus fisik set iklan; ditolak bila masih berisi iklan (FK Restrict sebagai pengaman).
```

### PESAN_KREATIF_TIDAK_ADA

Pada `const PESAN_KREATIF_TIDAK_ADA = "Berkas kreatif tidak ditemukan";`

```text
---------- Iklan ----------
```

### pastikanKreatif

Pada `async function pastikanKreatif(tx: Klien, pengguna: PenggunaSesi, berkasId: string, kampanye: Pick<Kampanye, "`

```text
Berkas kreatif (D6 §3.3 no. 3): berkas yang terlihat bagi pelaku menurut ambilBerkasTerlihat (belum dibuang, isi
belum dihapus, hak lihat, folder dan proyek tidak tersembunyi, dan aturan slot tanda tangan dan stempel kop),
lalu milik perusahaan kampanye (perbaikan tinjauan P41 R3). Semua kegagalan memakai pesan yang sama supaya
keberadaan berkas lain tidak terbaca.
```

### pastikanSetMilik

Pada `async function pastikanSetMilik(tx: Klien, setIklanId: string, kampanyeId: string): Promise<void> {`

```text
Set iklan tujuan harus milik kampanye yang sama.
```

### ubahIklan

Pada `export async function ubahIklan(id: string, dataFormulir: FormData) {`

```text
Ubah iklan; boleh pindah ke set iklan lain di kampanye yang sama. Kreatif yang tidak berubah tidak diperiksa ulang.
```

### pesanLaporanGanda

Pada `` const pesanLaporanGanda = (tanggal: Date) => `Laporan tanggal ${formatTanggal(tanggal)} untuk kampanye ini sud ``

```text
---------- Laporan harian ----------
```

### pastikanTanggalBebas

Pada `async function pastikanTanggalBebas(tx: Klien, kampanyeId: string, tanggal: Date, kecualiId?: string): Promise`

```text
Satu laporan per kampanye per tanggal (P-65): diperiksa dengan rentang hari, @@unique sebagai pengaman.
```

### catatMetrikIklan > kampanye

Pada `const kampanye = await kunciKampanyeAktif(tx, kampanyeId, true);`

```text
kunci eksklusif kampanye: dua laporan bertanggal sama yang dikirim serentak diperiksa bergiliran
```

### ubahMetrikIklan

Pada `export async function ubahMetrikIklan(id: string, dataFormulir: FormData) {`

```text
Ubah laporan: semua isian diganti, termasuk nilai manual yang dikosongkan (kembali dihitung otomatis).
```

## src/lib/aksi/konten.ts

### RUTE_KONTEN

Pada `const RUTE_KONTEN = "/pemasaran/konten";`

```text
Aksi Perencana Konten (D6 §6.2). Setiap aksi memanggil wajibHakAksi lebih dulu, membaca isian di luar transaksi,
lalu menulis data, riwayat persetujuan, log, dan notifikasi di satu transaksi yang diawali kunci baris konten.
Argumen hasil .bind bisa diubah klien, jadi setiap aksi ber-id membaca ulang konten dan menolak yang sudah
diarsipkan. Modul ini tidak membuat jurnal (D6 §4).
```

### terjemahkanUnikTugas

Pada `function terjemahkanUnikTugas(galat: unknown): never {`

```text
Galat unik kunciKontenAktif (dua klik serentak) menjadi pesan yang sama dengan pemeriksaan biasa (D6 §3.1.5 no. 4).
```

### bidangBerubah

Pada `function bidangBerubah(lama: Konten, baru: Partial<Record<keyof Konten, unknown>>): string[] {`

```text
Nama bidang yang berubah antara konten lama dan data baru (untuk log UBAH; kosong = tidak ada perubahan).
```

### buatKonten

Pada `export async function buatKonten(dataFormulir: FormData) {`

```text
---------- Buat dan ubah ----------
```

### ubahKonten

Pada `export async function ubahKonten(id: string, dataFormulir: FormData) {`

```text
Ubah konten (D6 §6.2): ganti semua isian, status lewat penjaga dan efeknya, proyek baru ikut ke tugas desain aktif
yang mewarisinya dan ke lampiran, lalu tindak lanjut "Simpan & ajukan persetujuan" (lanjut=ajukan) atau "Simpan &
kirim ke desain" (lanjut=desain) di transaksi yang sama, supaya desainer selalu membaca brief yang baru disimpan.
```

### ubahKonten > tugas

Pada `const tugas = await tx.tugasDesain.findUnique({ where: { kunciKontenAktif: id }, select: { id: true, proyekId:`

```text
tugas aktif ikut pindah hanya bila proyeknya memang warisan konten (D6 §3.2.5)
```

### pindahStatusKonten

Pada `export async function pindahStatusKonten(id: string, ke: string) {`

```text
---------- Status, persetujuan, arsip ----------
```

Pada `export async function pindahStatusKonten(id: string, ke: string) {`

```text
Pindah status dari papan kanban atau tombol pindah (D6 §6.2). Tujuan Ditinjau dialihkan ke ajukan persetujuan.
```

### pindahStatusKontenDariPapan

Pada `export async function pindahStatusKontenDariPapan(id: string, ke: string): Promise<StatusFormulir> {`

```text
Prop `pindah` komponen Kanban (D4 §7.4, parameter ketiga alasan diabaikan karena konten tidak memakai dialog alasan;
fungsi dengan parameter lebih sedikit tetap cocok dengan tipe prop itu).
```

### arsipkanKonten

Pada `export async function arsipkanKonten(id: string) {`

```text
Arsip lunak (D6 §3.1.6): riwayat, lampiran, dan tugas desain yang tertaut tidak diubah.
```

### kirimKeDesain

Pada `export async function kirimKeDesain(kontenId: string, dataFormulir: FormData) {`

```text
---------- Kirim ke desain ----------
```

Pada `export async function kirimKeDesain(kontenId: string, dataFormulir: FormData) {`

```text
Kirim ke desain lewat formulir kecil (D6 §3.1.5), untuk pemegang tugas-desain.buat yang mungkin tidak punya
konten.ubah (mis. peran IKLAN). Hak kedua konten.lihat diperiksa sesudah hak aksi, urutan sama dengan HKA.
```

## src/lib/aksi/pengaturanPemasaran.ts

### bacaDaftar

Pada `function bacaDaftar(dataFormulir: FormData, nama: string, label: string): string[] {`

```text
Aksi daftar jenis dan pilar konten per perusahaan (D6 §6.5). Hak sementara pengaturan.tulis (sama dengan
settings.edit HKA yang hanya Owner); bila halaman Daftar Pilihan menetapkan kunci lain, cukup ganti wajibHakAksi.
Kedua larik selalu dikirim saat menyimpan (M-5).
```

### simpanPengaturanPemasaran

Pada `await pastikanTerakses({ perusahaanId }, "Perusahaan tidak ditemukan");`

```text
perusahaan di luar AksesPerusahaan pengguna = tidak ditemukan (temuan tinjau T1 no. 1)
```

## src/lib/crm.ts

### Tingkat berkas

Pada `export { periksaPengingatTindakLanjut } from "@/lib/pengingat";`

```text
Pustaka CRM (D4 §6.3). Bukan "use server": konstanta, validator isian, bawaan tahap dan sumber per perusahaan,
invarian tahap, kueri daftar, konversi ke pelanggan, linimasa, notifikasi, dan log modul crm. Dipakai aksi
src/lib/aksi/crm.ts, halaman CRM (P32), aksi penjualan (P23), dan uji. Tidak boleh diimpor komponen klien.
Statistik dan tindak lanjut saya (bagian bawah) dibuat dashboard DF3 dan bentuknya tetap.
```

Pada `export { periksaPengingatTindakLanjut } from "@/lib/pengingat";`

```text
Pengingat tindak lanjut tinggal di pengingat.ts supaya pengingat.ts tidak mengimpor crm.ts (DESAIN L3, F9).
```

### SYARAT_TINDAK_LANJUT_TERLIHAT

Pada `export const SYARAT_TINDAK_LANJUT_TERLIHAT = { OR: [{ leadId: null }, { lead: { dihapusPada: null } }] } satis`

```text
Tindak lanjut milik lead terarsip disembunyikan (D4 §3.5). Selalu digabung lewat AND supaya tidak menimpa OR lain.
```

### ringkasRupiah

Pada `export function ringkasRupiah(n: Desimal | number | string): string {`

```text
Tampilan ringkas rupiah (padanan idrShort HKA): "Rp 1,5 M", "Rp 12,3 jt", selain itu "Rp 950.000".
```

### bulat1

Pada `function bulat1(pembilang: number, penyebut: number): Desimal {`

```text
Persen satu desimal, pembulatan setengah ke atas pada Decimal (D4 §3.12).
```

### bulanTerakhir

Pada `export function bulanTerakhir(n: number, sekarang: Date = new Date()): { bulan: string; label: string }[] {`

```text
n bulan terakhir sampai bulan `sekarang` di zona usaha, urut lama ke baru: [{ bulan: "2026-06", label: "Jun 2026" }, ...].
```

### statistikCrm

Pada `export async function statistikCrm(klien: KlienDb, sekarang: Date = new Date(), perusahaanId: string | null = `

```text
Statistik dasbor CRM (D4 §3.12). perusahaanId null = gabungan (penjumlahan tanpa eliminasi).
Semua jumlah diagregasi di PostgreSQL; tidak ada lead yang dimuat ke memori untuk dijumlahkan.
```

### statistikCrm > perPicPeta

Pada `const perPicPeta = new Map<string | null, { lead: number; menang: number; nilaiMenang: Desimal }>();`

```text
kinerja per PIC
```

### statistikCrm > perSumberPeta

Pada `const perSumberPeta = new Map<string, { lead: number; menang: number; nilaiMenang: Desimal }>();`

```text
kinerja per sumber
```

### statistikCrm > jumlahPerTahap

Pada `const jumlahPerTahap = new Map(perTahap.map((g) => [g.tahapId, g._count._all]));`

```text
corong: per perusahaan dalam lingkup, per tahap urut; tahap tanpa lead = 0
```

### tindakLanjutSaya

Pada `export async function tindakLanjutSaya(klien: KlienDb, penggunaId: string, batas = 10, perusahaanId: string | `

```text
Tindak lanjut MENUNGGU yang ditugaskan ke pengguna, urut jatuh tempo naik, tanpa milik lead terarsip.
perusahaanId (tambahan di posisi terakhir, null = gabungan) dipakai beranda supaya ikut lingkup perusahaan.
```

### tindakLanjutTerlambat

Pada `export function tindakLanjutTerlambat(t: { jatuhTempo: Date; status?: StatusTindakLanjut }, sekarang: Date = n`

```text
Terlambat tidak disimpan: MENUNGGU dan jatuh tempo sudah lewat (D4 §3.5).
```

### ID_SKRIP_UJI

Pada `const ID_SKRIP_UJI = "skrip-uji";`

```text
===================== Perluasan P22 (D4 §3, §6.3) =====================
```

### idTersimpan

Pada `const idTersimpan = (pengguna: { id: string }) => (pengguna.id === ID_SKRIP_UJI ? null : pengguna.id);`

```text
Id pengguna yang boleh disimpan sebagai FK (pengguna semu skrip uji = null).
```

### TAHAP_BAWAAN

Pada `export const TAHAP_BAWAAN: readonly { nama: string; jenis: JenisTahapLead }[] = [`

```text
---------- Konstanta ----------
```

### NILAI_ESTIMASI_MAKS

Pada `export const NILAI_ESTIMASI_MAKS = D("9999999999999999.99");`

```text
Batas nilai estimasi sama dengan batas uang data induk (Decimal(18, 2)).
```

### LABEL_JENIS_AKTIVITAS

Pada `export const LABEL_JENIS_AKTIVITAS: Record<JenisAktivitasLead, { label: string; cls: string }> = {`

```text
Lencana jenis aktivitas linimasa (D4 §3.6).
```

### LABEL_BIDANG_LEAD

Pada `export const LABEL_BIDANG_LEAD = {`

```text
Bidang lead yang dibandingkan saat ubah, berurutan (D4 §3.4), dengan label linimasa.
```

### teks

Pada `function teks(v: FormDataEntryValue | null | undefined): string | null {`

```text
---------- Teks isian ----------
```

Pada `function teks(v: FormDataEntryValue | null | undefined): string | null {`

```text
Teks dipangkas; kosong = null.
```

### panjang

Pada `const panjang = (s: string) => Array.from(s).length;`

```text
Panjang per code point (emoji dihitung satu).
```

### rapikanSpasi

Pada `const rapikanSpasi = (s: string) => s.trim().replace(/\s+/g, " ");`

```text
Spasi ganda dirapikan (nama tahap, sumber, tag).
```

### kunciNama

Pada `export const kunciNama = (s: string) => rapikanSpasi(s).toLocaleLowerCase("id-ID");`

```text
Kunci pembanding tanpa beda huruf besar.
```

### bacaTag

Pada `export function bacaTag(v: FormDataEntryValue | null): string[] {`

```text
Tag: dipisah koma, dirapikan, huruf kecil, tanpa duplikat; maksimal 20, tiap tag maksimal 40 karakter.
```

### bacaFieldTambahan

Pada `export function bacaFieldTambahan(v: FormDataEntryValue | null): Record<string, string> {`

```text
Field tambahan: satu pasangan per baris "Nama: Nilai" (dipisah titik dua pertama). Baris kosong dilewati. Nama sama
tanpa beda huruf besar: yang terakhir menimpa (HKA). Maksimal 30 pasangan.
```

### pasanganFieldTambahan

Pada `export function pasanganFieldTambahan(json: unknown): [string, string][] {`

```text
Field tambahan tersimpan (JSON) sebagai pasangan teks; nilai bukan teks diabaikan.
```

### teksFieldTambahan

Pada `export function teksFieldTambahan(json: unknown): string {`

```text
Isi textarea field tambahan untuk formulir ubah (kebalikan bacaFieldTambahan).
```

### bacaNilaiEstimasi

Pada `export function bacaNilaiEstimasi(v: FormDataEntryValue | null): Desimal {`

```text
Nilai estimasi: kosong = 0, uang() 2 desimal, tidak negatif, paling besar 9999999999999999,99.
```

### IsianLead > sumber

Pada `sumber: string;`

```text
Mentah dari formulir; nama baku dicocokkan validasiRujukanLead
```

### IsianLead > picId

Pada `picId: string;`

```text
"" = bawaan, "-" = tanpa PIC, selain itu id pengguna
```

### IsianLead > tahapId

Pada `tahapId: string;`

```text
Hanya saat buat; "" = tahap urutan terkecil
```

### bacaIsianLead

Pada `export function bacaIsianLead(dataFormulir: FormData, mode: "buat" | "ubah"): IsianLead {`

```text
Validasi murni isian lead (D4 §3.1), tanpa rujukan basis data. Mode ubah mengabaikan tahapId.
```

### daftarPenggunaCrm

Pada `export async function daftarPenggunaCrm(klien: KlienDb): Promise<PenerimaHak[]> {`

```text
---------- Pengguna CRM ----------
```

Pada `export async function daftarPenggunaCrm(klien: KlienDb): Promise<PenerimaHak[]> {`

```text
Pengguna aktif yang hak efektifnya memuat lead.lihat (termasuk peran tambahan), urut nama (DESAIN F8).
```

### pastikanPenggunaCrm

Pada `export async function pastikanPenggunaCrm(klien: KlienDb, id: string, label: string): Promise<{ id: string; na`

```text
Pengguna `id` harus ada, aktif, dan memegang lead.lihat. `label` = "PIC" atau "Penerima tindak lanjut" (awal pesan).
Mengembalikan { id, nama }.
```

### penggunaBawaan

Pada `async function penggunaBawaan(klien: KlienDb, pengguna: PenggunaSesi): Promise<string | null> {`

```text
Pembuat sebagai PIC atau penerima bawaan: hanya bila pengguna nyata yang memenuhi syarat; selain itu null.
```

### pastikanBawaanCrm

Pada `export async function pastikanBawaanCrm(klien: KlienDb, perusahaanId: string): Promise<void> {`

```text
---------- Tahap dan sumber per perusahaan ----------
```

Pada `export async function pastikanBawaanCrm(klien: KlienDb, perusahaanId: string): Promise<void> {`

```text
Tahap dan sumber bawaan dibuat malas per perusahaan (D4 §3.2): bila perusahaan belum punya tahap, 9 tahap bawaan;
bila belum punya sumber, 7 sumber bawaan. Idempoten: unik (perusahaanId, nama) dan skipDuplicates membuat dua
panggilan serentak tetap menghasilkan 9 tahap dan 7 sumber. Hapus tahap dan sumber tidak pernah menyisakan nol.
```

### kunciPengaturanCrm

Pada `export async function kunciPengaturanCrm(tx: KlienDb, perusahaanId: string, eksklusif: boolean): Promise<void>`

```text
Kunci advisory pengaturan CRM satu perusahaan sampai transaksi selesai. Eksklusif untuk ubah tahap atau sumber,
bersama untuk aksi lead yang membaca jenis tahap (buat, pindah tahap), supaya jenis tahap tidak berubah di tengahnya.
```

### rapikanUrutanTahap

Pada `export async function rapikanUrutanTahap(tx: KlienDb, perusahaanId: string): Promise<void> {`

```text
Urutan tahap dirapatkan menjadi 1..N mengikuti urutan sekarang (lalu waktu dibuat).
```

### periksaInvarianTahap

Pada `export async function periksaInvarianTahap(tx: KlienDb, perusahaanId: string): Promise<void> {`

```text
Invarian daftar tahap satu perusahaan (D4 §3.2), diperiksa di dalam transaksi sebelum commit: minimal satu Menang
dan satu Kalah, tahap pertama Berjalan, nama unik tanpa beda huruf besar, urutan rapat 1..N, paling banyak 20.
```

### bacaNamaPengaturan

Pada `export function bacaNamaPengaturan(v: FormDataEntryValue | null, apa: "tahap" | "sumber"): string {`

```text
Nama tahap atau sumber baru: dirapikan, 1-60 karakter.
```

### RujukanLead

Pada `export type RujukanLead = { sumber: string; picId: string | null; tahap: { id: string; nama: string; jenis: Je`

```text
---------- Rujukan lead ----------
```

### validasiRujukanLead

Pada `export async function validasiRujukanLead(`

```text
Rujukan isian lead (D4 §3.1): sumber dicocokkan tanpa beda huruf besar ke SumberLead perusahaan lead (nama baku
yang disimpan; saat ubah nilai yang sama persis dengan sumber lama tetap diterima), PIC ("" = bawaan, "-" = tanpa),
dan tahap awal (hanya saat buat: kosong = urutan terkecil, harus milik perusahaan dan berjenis Berjalan).
```

### bedaLead

Pada `export function bedaLead(lama: LeadBanding, baru: LeadBanding): BidangLead[] {`

```text
Bidang yang berubah, berurutan (D4 §3.4): teks kosong = null, nilai estimasi dengan Decimal.equals, tag sebagai
himpunan, field tambahan sebagai himpunan pasangan (urutan diabaikan).
```

### catatAktivitasLead

Pada `export async function catatAktivitasLead(`

```text
---------- Linimasa ----------
```

Pada `export async function catatAktivitasLead(`

```text
Satu entri linimasa lead. `pengguna` boleh pengguna semu skrip uji (disimpan tanpa penggunaId).
```

### teksAktivitas

Pada `export function teksAktivitas(a: { jenis: JenisAktivitasLead; meta: unknown; isi?: string | null }): string {`

```text
Teks tampil entri linimasa (D4 §3.6), dirangkai dari jenis dan meta. Meta yang rusak atau tidak lengkap tidak
melempar: kunci yang hilang tampil "?".
```

### tautanLeadNotifikasi

Pada `export function tautanLeadNotifikasi(leadId: string): string | null {`

```text
---------- Notifikasi dan log ----------
```

Pada `export function tautanLeadNotifikasi(leadId: string): string | null {`

```text
Tautan notifikasi lead ke halaman detailnya (D4 §3.14). Tipe tetap string | null supaya pemanggil lama tidak berubah.
```

### tautanTindakLanjutNotifikasi

Pada `export function tautanTindakLanjutNotifikasi(leadId: string | null): string | null {`

```text
Tautan notifikasi tindak lanjut: detail lead bila berlead, selain itu daftar tindak lanjut (D4 §3.14).
```

### beritahu

Pada `export async function beritahu(`

```text
Notifikasi CRM (D4 §3.14) di transaksi aksi pemicu. Penerima null, "skrip-uji", duplikat, dan pelaku dibuang
(kirimNotifikasi); daftar kosong tidak menulis apa pun.
```

### catatLogCrm

Pada `export async function catatLogCrm(`

```text
Log aktivitas modul crm (D4 §3.15). Panggil dengan tx yang sama dengan perubahan datanya.
```

### FilterLead

Pada `export type FilterLead = {`

```text
---------- Daftar, cari, filter ----------
```

### FilterLead > pic

Pada `pic?: string | null;`

```text
id pengguna, "saya", atau "tanpa"
```

### FilterLead > arsip

Pada `arsip?: boolean;`

```text
true = hanya lead terarsip (halaman memastikan hak lead.hapus)
```

### whereLead

Pada `export function whereLead(f: FilterLead, o: { perusahaanId: string | null; penggunaId: string | null }): Prism`

```text
Klausa daftar lead (D4 §3.10): semua saringan digabung AND, ditambah perusahaan lingkup bila bukan gabungan.
Nilai yang tidak dikenal diabaikan. Pencarian teks pada nama, nama usaha, email, telepon, WhatsApp, dan tag utuh.
```

### URUTAN_LEAD

Pada `export const URUTAN_LEAD = {`

```text
Urutan daftar lead (D4 §3.10); nilai lain = terbaru.
```

### cariLead

Pada `export async function cariLead(klien: KlienDb, q: string, perusahaanId: string | null = null): Promise<HasilCa`

```text
Pencarian global lead (D4 §8 no. 17, D7): minimal 2 karakter, tanpa lead terarsip, mengikuti lingkup (null =
gabungan), 10 terbaru. Pemanggil memeriksa hak lead.lihat.
```

### tautanLeadTahap

Pada `export function tautanLeadTahap(tahapId: string, saringan: { q?: string; sumber?: string; pic?: string }): str`

```text
Tautan "{n} lainnya" kolom pipeline ke daftar lead (tinjauan P32 R3): tahap ditambah saringan pipeline yang aktif
(q, sumber, pic; nama parameternya sama di daftar lead), supaya daftar yang dibuka berisi lead yang sama dengan
hitungan kolom.
```

### kunciLeadAktif

Pada `export async function kunciLeadAktif(tx: KlienDb, leadId: string) {`

```text
---------- Lead aktif, penawaran ----------
```

Pada `export async function kunciLeadAktif(tx: KlienDb, leadId: string) {`

```text
Mengunci baris lead (FOR SHARE) di transaksi pemanggil lalu memastikan lead ada dan tidak terarsip. Arsip lead
(update) menunggu sampai transaksi ini selesai, jadi data yang ditulis bersama lead tidak bisa menyusul arsip.
```

### pastikanLeadUntukPenawaran

Pada `export async function pastikanLeadUntukPenawaran(klien: KlienDb, leadId: string, perusahaanId: string | null) `

```text
Penawaran dari lead (D4 §3.8, dipakai buatPenawaran P23 di dalam transaksinya): lead ada dan tidak terarsip, dan
milik perusahaan penawaran. perusahaanId null = pemeriksaan perusahaan dilewati.
```

### halanganPenawaranLead

Pada `export function halanganPenawaranLead(perusahaanLead: { id: string; nama: string; aktif: boolean }, perusahaan`

```text
Halangan membuka formulir penawaran baru dari lead (tinjauan P32 S1). Halaman penawaran baru (P26) mencari lead
di perusahaan formulir (`perusahaanFormulir(lingkup)`: perusahaan lingkup bila satu perusahaan aktif, null di
gabungan dan lingkup arsip) dan hanya bila perusahaan lead aktif. Di luar itu formulirnya menolak lead dan terbuka
kosong, jadi tombol dan pengalihan dari lead dimatikan dengan pesan ini. null = boleh.
```

### rutePenawaranLead

Pada `export async function rutePenawaranLead(klien: KlienDb, leadId: string, perusahaanFormulirId: string | null): `

```text
Rute formulir penawaran baru dari lead, atau null bila lead tidak ada atau ada halangan (halanganPenawaranLead).
```

### POLA_KODE_PELANGGAN_MANUAL

Pada `export const POLA_KODE_PELANGGAN_MANUAL = /^\S{1,30}$/;`

```text
---------- Konversi ke pelanggan ----------
```

### POLA_KODE_PELANGGAN_OTOMATIS

Pada `export const POLA_KODE_PELANGGAN_OTOMATIS = /^PLG-\d{4}-\d+$/;`

```text
Pola kode otomatis. Kode manual berpola ini ditolak saat konversi (tinjauan P22 R4): kode manual seperti
PLG-2026-999999999 membuat nomor berikutnya 10 digit, di luar jangkauan MAX, sehingga setiap konversi otomatis
tahun itu bentrok.
```

### MAKS_NOMOR_PELANGGAN_OTOMATIS

Pada `export const MAKS_NOMOR_PELANGGAN_OTOMATIS = 999_999_999;`

```text
Nomor terbesar yang dibaca MAX (9 digit, muat di INTEGER).
```

### kodePelangganBerikutnya

Pada `export async function kodePelangganBerikutnya(tx: KlienDb, sekarang: Date = new Date()): Promise<string> {`

```text
Kode pelanggan otomatis PLG-{tahun}-{NNNN}; tahun dari zona usaha (bukan jam server). Bila nomor terbesar sudah
mencapai batas 9 digit (kode itu dibuat manual dari Data Induk), galat menyebut kodenya alih-alih bentrok berulang.
```

### kodePelangganBerikutnya > [baris]

Pada `` const [baris] = await tx.$queryRaw<{ maks: number | null }[]>` ``

```text
posisi wajib ::int: substring(teks FROM teks) adalah bentuk pola regex, bukan posisi
```

### angkaTelepon

Pada `export function angkaTelepon(t: string | null | undefined): string {`

```text
Angka telepon untuk pembanding: hanya digit, awalan 62 menjadi 0.
```

### cariPelangganMirip

Pada `export async function cariPelangganMirip(`

```text
Pelanggan yang mirip lead (D4 §3.7), maksimal 5: nama sama setelah huruf kecil dan spasi dirapikan, telepon sama
(hanya digit, 62 menjadi 0) dengan telepon atau WhatsApp lead bila lead punya minimal 7 digit, atau email sama
tanpa beda huruf besar.
```

### bacaJatuhTempoTindakLanjut

Pada `export function bacaJatuhTempoTindakLanjut(v: FormDataEntryValue | null): Date {`

```text
---------- Waktu tindak lanjut ----------
```

Pada `export function bacaJatuhTempoTindakLanjut(v: FormDataEntryValue | null): Date {`

```text
Jatuh tempo tindak lanjut dari isian datetime-local (jam dinding zona usaha), tahun 2000-2100.
```

## src/lib/desain.ts

### Klien

Pada `type Klien = PrismaClient | Prisma.TransactionClient;`

```text
Pustaka tugas desain (D6 §6.1). Bukan "use server". Berisi fungsi baca beranda dari paket dashboard
(ringkasanDesainBeranda, tugasLewatTenggat), penjaga dan efek status tugas (D6 §3.2.2), ajukan tinjauan dengan syarat
minimal satu berkas hasil aktif, setujui dan minta revisi dengan nomor revisi serta salinan nama berkas, pewarisan
perusahaan dan proyek dari konten atau kampanye, pembaca isian, dan fungsi baca halaman Tugas Desain. Berkas ini
tidak mengimpor konten.ts (L4): konten dibaca dan dinaikkan statusnya lewat Prisma langsung.
```

### SYARAT_TUGAS_AKTIF

Pada `export const SYARAT_TUGAS_AKTIF = { diarsipkanPada: null } satisfies Prisma.TugasDesainWhereInput;`

```text
Tugas aktif = belum diarsipkan (D6 §3.0 no. 6).
```

### STATUS_BERES

Pada `const STATUS_BERES: readonly StatusTugasDesain[] = ["DISETUJUI", "SELESAI"];`

```text
Status yang dianggap sudah beres untuk tanda "Lewat tenggat" dan syarat pengajuan konten.
```

### tugasLewatTenggat

Pada `export function tugasLewatTenggat(t: { tenggat: Date | null; status: StatusTugasDesain }, sekarang: Date = new`

```text
Lewat tenggat = tenggat sebelum hari ini (ZONA_WAKTU) dan status belum Disetujui/Selesai (D6 §3.2.5).
```

### RingkasanDesainBeranda > ditugaskanKeSaya

Pada `ditugaskanKeSaya: number;`

```text
Tugas yang ditugaskan ke pengguna dan belum Selesai (Disetujui ikut dihitung, seperti HKA).
```

### RingkasanDesainBeranda > tugasSaya

Pada `tugasSaya: TugasSaya[];`

```text
Paling banyak 10 tugas itu, urut tenggat naik, tanpa tenggat paling akhir.
```

### RingkasanDesainBeranda > revisiSaya

Pada `revisiSaya: number;`

```text
Tugas pengguna yang berstatus Revisi.
```

### RingkasanDesainBeranda > menungguTinjauan

Pada `menungguTinjauan: number;`

```text
Semua tugas dalam lingkup yang berstatus Ditinjau.
```

### RingkasanDesainBeranda > perStatus

Pada `perStatus: { status: StatusTugasDesain; jumlah: number }[];`

```text
Semua status urut kanban, termasuk yang nol.
```

### ringkasanDesainBeranda

Pada `export async function ringkasanDesainBeranda(klien: Klien, penggunaId: string, perusahaanId?: string | null): `

```text
Ringkasan tugas desain untuk beranda (D6 §6.6, S04 §6.2). perusahaanId null/undefined = gabungan.
Tugas arsip tidak ikut.
```

### PESAN_TUGAS_TIDAK_ADA

Pada `export const PESAN_TUGAS_TIDAK_ADA = "Tugas desain tidak ditemukan";`

```text
---------- Penjaga dan efek status (D6 §3.2.2 sampai §3.2.4) ----------
```

### galatUnikKunciKonten

Pada `export function galatUnikKunciKonten(galat: unknown): boolean {`

```text
Galat unik indeks kunciKontenAktif (dua penautan serentak ke konten yang sama). Adapter pg Prisma 7 tidak mengisi
meta.target; nama indeks ada di meta.driverAdapterError, jadi seluruh meta yang dicocokkan (perbaikan tinjauan P41 R1).
```

### JalurStatusDesain

Pada `export type JalurStatusDesain = "formulir" | "papan";`

```text
Jalur perubahan status: formulir buat/ubah, atau papan kanban dan tombol pindah.
```

### cekStatusDesain

Pada `export function cekStatusDesain(pengguna: PenggunaSesi, ke: string, jalur: JalurStatusDesain, catatan?: string`

```text
Penjaga status tugas desain (D6 §3.2.2), diperiksa berurutan. Hanya dipanggil bila status benar-benar berubah. Di jalur
papan, tujuan DITINJAU dialihkan pemanggil ke ajukan tinjauan, dan tujuan REVISI butuh catatan dari dialog kolom Revisi.
Formulir buat/ubah tidak pernah memasang Ditinjau atau Revisi; keduanya punya jalurnya sendiri.
```

### kunciTugasAktif

Pada `export async function kunciTugasAktif(tx: Klien, id: string): Promise<TugasDesain> {`

```text
Kunci baris tugas (FOR UPDATE) lalu baca ulang; melempar bila tidak ada atau sudah diarsipkan.
```

Pada `return pastikanTerakses(t, PESAN_TUGAS_TIDAK_ADA);`

```text
tugas perusahaan yang tidak boleh diakses pengguna tampil sama dengan yang tidak ada (temuan tinjau T1 no. 1)
```

### ubahTugasBersyarat

Pada `async function ubahTugasBersyarat(tx: Klien, tugas: Pick<TugasDesain, "id" | "status">, data: Prisma.TugasDesa`

```text
Ubah bersyarat status lama (D6 §3.0 no. 7); 0 baris = sudah diubah orang lain.
```

### BerkasRevisi

Pada `export type BerkasRevisi = { id: string; nama: string };`

```text
Satu berkas di riwayat revisi: nama disalin supaya riwayat tetap terbaca walau berkasnya dibuang (D6 §3.2.4 no. 6).
```

### bacaBerkasRevisi

Pada `export function bacaBerkasRevisi(json: Prisma.JsonValue): BerkasRevisi[] {`

```text
Membaca kolom JSON berkasSebelumnya/berkasBaru; nilai yang rusak diabaikan.
```

### berkasHasilAktif

Pada `export async function berkasHasilAktif(klien: Klien, tugasId: string): Promise<BerkasRevisi[]> {`

```text
Berkas hasil aktif tugas (lampiran hasil-desain bertag HASIL), tanpa melihat hak pembaca, urut unggah naik.
```

### tulisRevisi

Pada `async function tulisRevisi(tx: Klien, tugas: TugasDesain, pengguna: PenggunaSesi, keputusan: "DISETUJUI" | "MI`

```text
Baris revisi baru: berkas sebelumnya = berkas baru baris terakhir, berkas baru = hasil aktif sekarang.
```

### setujuiDesainInternal

Pada `export async function setujuiDesainInternal(tx: Klien, tugas: TugasDesain, pengguna: PenggunaSesi, catatan: st`

```text
Setujui desain (D6 §3.2.4), dari tinjauan atau "setujui langsung" (papan, formulir, buat). Nomor = jumlah revisi
(persetujuan pertama tanpa revisi tercatat #0). N8 ke desainer, N10 ke SMM dan pembuat konten aktif yang tertaut.
```

### mintaRevisiInternal

Pada `export async function mintaRevisiInternal(tx: Klien, tugas: TugasDesain, pengguna: PenggunaSesi, catatan: stri`

```text
Minta revisi (D6 §3.2.4), dari tinjauan atau seret ke kolom Revisi. Nomor = jumlah revisi + 1, catatan wajib, N9 ke
desainer. Tugas yang masih Permintaan belum dikerjakan siapa pun, jadi tidak bisa direvisi.
```

### ajukanTinjauanInternal

Pada `export async function ajukanTinjauanInternal(tx: Klien, tugas: TugasDesain, pengguna: PenggunaSesi): Promise<v`

```text
Ajukan untuk ditinjau (D6 §3.2.3 langkah 2 sampai 4), dipakai semua jalur. Syarat berkas hasil diperiksa di server,
jadi seret kanban tidak bisa melewatinya. N6 ke pemegang tugas-desain.setujui.
```

### terapkanStatusDesain

Pada `export async function terapkanStatusDesain(tx: Klien, tugas: TugasDesain, ke: StatusTugasDesain, pengguna: Pen`

```text
Efek perubahan status tugas (D6 §3.2.2, tabel aturan otomatis). Prasyarat: `ke` berbeda dari status sekarang dan lolos
cekStatusDesain. Ditinjau lewat ajukan, Disetujui lewat setujui langsung, Revisi lewat minta revisi; status lain
mencatat STATUS dan N7 ke desainer.
```

### IsianTugas

Pada `export type IsianTugas = {`

```text
---------- Isian, rujukan, dan pewarisan (D6 §3.2.1, §3.2.5) ----------
```

### IsianTugas > status

Pada `status: string | null;`

```text
status mentah (null bila tidak dikirim)
```

### bacaIsianTugas

Pada `export function bacaIsianTugas(fd: FormData): IsianTugas {`

```text
Pembaca isian tugas desain tanpa kueri. Ubah mengganti semua isian; kosong menjadi null.
```

### bacaRujukanTugas

Pada `export async function bacaRujukanTugas(`

```text
Konten dan kampanye terkait (D6 §3.2.1): harus aktif; pelaku harus memegang hak lihat modulnya; keduanya satu
perusahaan; konten belum punya tugas aktif lain (`tugasId` = tugas yang sedang diubah). Konten yang baru ditaut
dikunci FOR UPDATE supaya tidak berlomba dengan kirim ke desain. Nilai yang sama dengan tugas lama tidak diperiksa
ulang. `perusahaanId` diisi saat ubah: induk harus milik perusahaan tugas.
```

Pada `konten = await pastikanTerakses(await tx.konten.findFirst({ where: { id: isian.kontenId, ...(baru ? { diarsipk`

```text
konten dan kampanye perusahaan yang tidak boleh diakses tampil sama dengan yang tidak ada (temuan tinjau T1 no. 1)
```

### pastikanDesainerTugas

Pada `export async function pastikanDesainerTugas(tx: Klien, desainerId: string | null, lama?: Pick<TugasDesain, "de`

```text
Desainer tugas: pengguna aktif yang memegang tugas-desain.ubah; nilai sama dengan tugas lama tidak diperiksa ulang.
```

### naikkanKontenKeDesain

Pada `export async function naikkanKontenKeDesain(tx: Klien, pengguna: PenggunaSesi, konten: NonNullable<RujukanTuga`

```text
Konten yang baru ditaut tugas naik dari Ide/Draf ke Desain (D6 §3.2.1, juga lewat ubah tugas), dengan log STATUS
konten. Konten berstatus lain tidak diubah.
```

### catatPenugasanDesainer

Pada `export async function catatPenugasanDesainer(tx: Klien, pengguna: PenggunaSesi, tugas: TugasDesain, desainerLa`

```text
Catatan penugasan desainer (D6 §3.2.2): log TUGASKAN dan N5 bila desainer diisi atau diganti ke orang lain.
```

### catatLogTugas

Pada `export async function catatLogTugas(tx: Klien, pengguna: PenggunaSesi, tugas: TugasDesain, aksi: "BUAT" | "UBA`

```text
Log BUAT, UBAH, STATUS, dan ARSIP tugas (dipakai aksi).
```

### SaringanTugas

Pada `export type SaringanTugas = {`

```text
---------- Fungsi baca halaman Tugas Desain (D6 §6.6) ----------
```

### SaringanTugas > proyek

Pada `proyek?: string;`

```text
"" atau undefined = semua, "tanpa" = tanpa proyek, selain itu id proyek
```

### SaringanTugas > saya

Pada `saya?: boolean;`

```text
hanya tugas yang desainernya pembaca
```

### bacaSaringanTugas

Pada `export function bacaSaringanTugas(p: ParamMentah): SaringanTugas {`

```text
Saringan dari query string halaman; nilai tidak dikenal diabaikan.
```

### HARI_KOLOM_SELESAI

Pada `export const HARI_KOLOM_SELESAI = 30;`

```text
Kolom Selesai papan hanya memuat tugas yang selesai 30 hari terakhir (menurut diubahPada).
```

### BATAS_KARTU_KOLOM_TUGAS

Pada `export const BATAS_KARTU_KOLOM_TUGAS = 100;`

```text
Batas kartu per kolom papan; sisanya lewat tampilan Daftar.
```

### tugasKanban

Pada `export async function tugasKanban(klien: Klien, saringan: SaringanTugas, penggunaId: string, perusahaanId?: st`

```text
Papan tugas desain (D6 §6.6): tugas aktif tersaring per status; kolom SELESAI hanya 30 hari terakhir.
```

### kolomKanbanTugas

Pada `export function kolomKanbanTugas(kolom: readonly KolomTugas[], hrefDaftar?: (status: StatusTugasDesain) => str`

```text
Kolom papan tugas: id = kunci status, judul = label dan jumlah.
```

### kartuKanbanTugas

Pada `export function kartuKanbanTugas(t: TugasRingkas, opsi: { href: (id: string) => string; sekarang?: Date }): Ka`

```text
Kartu kanban tugas (D6 §7.4 no. 3): subjudul perencana bila tertaut konten aktif, baris proyek, tenggat (dengan tanda
lewat tenggat), desainer dan nomor revisi, lencana prioritas. Murni.
```

### tugasDaftar

Pada `export async function tugasDaftar(klien: Klien, saringan: SaringanTugas, param: Pick<ParamDaftar, "q" | "lewat`

```text
Daftar tugas (D6 §6.6) dipaginasi, cari judul dan deskripsi, urut tenggat naik (tanpa tenggat terakhir).
```

### DetailTugasDesain > konten

Pada `konten: NonNullable<DetailTugasMentah["konten"]> | null;`

```text
konten aktif yang tertaut (brief dibaca langsung, tanpa salinan); null bila tanpa konten, sudah diarsipkan, atau
pembaca tidak memegang konten.lihat
```

### DetailTugasDesain > kontenDiarsipkan

Pada `kontenDiarsipkan: boolean;`

```text
benar bila tugas tertaut konten yang sudah diarsipkan ("Konten terkait sudah diarsipkan."); false tanpa konten.lihat
```

### DetailTugasDesain > kampanye

Pada `kampanye: DetailTugasMentah["kampanye"];`

```text
kampanye tertaut; null bila tanpa kampanye atau pembaca tidak memegang kampanye.lihat
```

### detailTugasDesain

Pada `export async function detailTugasDesain(klien: Klien, id: string, pengguna: PenggunaSesi): Promise<DetailTugas`

```text
Laci tugas desain (D6 §6.6): tugas beserta desainer, proyek, kampanye, konten aktif (seluruh isian brief dan SMM), dan
riwayat revisi (terbaru dulu, 100). Brief konten hanya bagi pemegang konten.lihat dan kampanye hanya bagi pemegang
kampanye.lihat (D6 §3.6, perbaikan tinjauan P41 R4); kontenId dan kampanyeId tugas tetap ada untuk formulir ubah.
null bila tidak ada atau sudah diarsipkan.
```

## src/lib/iklan.ts

### Klien

Pada `type Klien = PrismaClient | Prisma.TransactionClient;`

```text
Pustaka Perencana Iklan Meta (D6 §3.3, §6.1). Bukan "use server". Berisi rumus turunan (semua Prisma.Decimal,
pembulatan uang() 2 desimal setengah ke atas) dan ringkasanIklan dari paket dashboard (rumus tidak diubah), ditambah
pembaca isian kampanye, set iklan, iklan, dan laporan harian, kunci kampanye aktif, daftarKampanye, dan
kampanyeLengkap untuk halaman.
```

### DasarMetrik

Pada `export type DasarMetrik = {`

```text
Angka dasar satu laporan harian (atau jumlah beberapa laporan).
```

### BarisMetrik

Pada `export type BarisMetrik = DasarMetrik & {`

```text
Laporan harian beserta nilai manual (null = otomatis).
```

### TotalMetrik > cpr

Pada `cpr: Desimal | null;`

```text
null bila laporan berasal dari kampanye dengan tujuan berbeda (CPR lintas tujuan tidak bermakna).
```

### KOLOM_HASIL

Pada `const KOLOM_HASIL: Record<TujuanKampanye, "leads" | "konversi" | "klik" | "jangkauan" | null> = {`

```text
Kolom dasar "hasil" otomatis per tujuan kampanye, satu-satunya sumber untuk dasarHasil dan aturanHasil (perbaikan
tinjauan P41 R8). INTERAKSI tidak punya dasar: hasil otomatisnya 0, jadi CPR hanya ada bila hasil diisi manual.
```

### dasarHasil

Pada `export function dasarHasil(m: Pick<DasarMetrik, "jangkauan" | "klik" | "leads" | "konversi">, tujuan: TujuanKa`

```text
Dasar "hasil" otomatis menurut tujuan kampanye (KOLOM_HASIL). INTERAKSI = 0 (isi manual bila ingin CPR).
```

### hitungCtr

Pada `export function hitungCtr(klik: number, tayangan: number): Desimal {`

```text
CTR persen = klik × 100 ÷ tayangan; perkalian dulu, baru pembagian.
```

### hitungCpc

Pada `export function hitungCpc(belanja: Angka, klik: number): Desimal {`

```text
CPC rupiah per klik.
```

### hitungCpm

Pada `export function hitungCpm(belanja: Angka, tayangan: number): Desimal {`

```text
CPM rupiah per 1000 tayangan.
```

### hitungCpr

Pada `export function hitungCpr(belanja: Angka, hasil: number): Desimal {`

```text
Biaya per hasil.
```

### hitungRoas

Pada `export function hitungRoas(pendapatan: Angka, belanja: Angka): Desimal {`

```text
ROAS (kali) = pendapatan ÷ belanja.
```

### turunanMetrik

Pada `export function turunanMetrik(m: BarisMetrik, tujuan: TujuanKampanye): TurunanMetrik {`

```text
Turunan satu laporan harian (D6 §3.3 no. 5): nilai manual menimpa hitungan.
```

### JumlahDasar

Pada `export type JumlahDasar = DasarMetrik & { hasilEfektif: number };`

```text
Dasar yang sudah dijumlah, ditambah hasilEfektif yang dijumlah per laporan.
```

### totalDariJumlah

Pada `export function totalDariJumlah(j: JumlahDasar, satuTujuan = true): TotalMetrik {`

```text
Total dari angka dasar yang sudah dijumlah: CTR, CPC, CPM, CPR, ROAS dihitung ulang dari jumlah, nilai manual per laporan
diabaikan (seperti totals HKA). satuTujuan = false membuat CPR null.
```

### totalMetrik

Pada `export function totalMetrik(baris: readonly BarisMetrik[], tujuan: TujuanKampanye | readonly TujuanKampanye[])`

```text
Total beberapa laporan harian satu tujuan (atau tujuan berbeda per baris bila diberikan lewat tujuanPerBaris).
```

### SaringanIklan > proyek

Pada `proyek?: string;`

```text
"" atau undefined = semua, "tanpa" = kampanye tanpa proyek, selain itu id proyek
```

### RingkasanIklan > perKampanye

Pada `perKampanye: BarisKampanyeRingkas[];`

```text
Urut dibuatPada turun.
```

### ringkasanIklan

Pada `export async function ringkasanIklan(klien: Klien, saringan: SaringanIklan = {}, perusahaanId?: string | null)`

```text
Ringkasan iklan (D6 §3.3 no. 6): kampanye aktif (belum diarsip) yang tersaring, jumlah per status, anggaran rencana,
dan total metrik. Angka laporan dijumlah dengan dua groupBy per kampanye (semua baris; baris yang hasil-nya diisi
manual), jadi hasilEfektif = Σ hasil manual + Σ dasar baris yang tidak manual tanpa memuat semua baris.
perusahaanId null/undefined = gabungan.
```

### ringkasanIklan > perKampanye > ds

Pada `const ds = dasar(s);`

```text
dasar baris otomatis = dasar semua baris − dasar baris yang hasil-nya manual
```

### PESAN_KAMPANYE_TIDAK_ADA

Pada `export const PESAN_KAMPANYE_TIDAK_ADA = "Kampanye tidak ditemukan";`

```text
---------- Kunci dan pembaca isian (D6 §3.3 no. 1 sampai 4) ----------
```

### kunciKampanyeAktif

Pada `export async function kunciKampanyeAktif(tx: Klien, id: string, eksklusif = false): Promise<Kampanye> {`

```text
Kunci baris kampanye lalu baca ulang; melempar bila tidak ada atau sudah diarsipkan. `eksklusif` (FOR UPDATE) untuk
ubah dan arsip kampanye serta laporan harian (unik per tanggal); aksi anak lain cukup FOR SHARE supaya kampanye tidak
diarsipkan di tengah jalan.
```

Pada `return pastikanTerakses(k, PESAN_KAMPANYE_TIDAK_ADA);`

```text
kampanye perusahaan yang tidak boleh diakses pengguna tampil sama dengan yang tidak ada (temuan tinjau T1 no. 1)
```

### bacaIsianKampanye

Pada `export function bacaIsianKampanye(fd: FormData): IsianKampanye {`

```text
Isian kampanye (D6 §3.3 no. 1). Proyek dibaca terpisah dengan bacaProyekId terhadap perusahaan kampanye.
```

### bacaIsianSetIklan

Pada `export function bacaIsianSetIklan(fd: FormData): IsianSetIklan {`

```text
Isian set iklan (D6 §3.3 no. 2). Kampanye diambil dari argumen aksi, tidak dari isian.
```

### urlTujuanSah

Pada `export function urlTujuanSah(url: string): boolean {`

```text
URL tujuan iklan harus http:// atau https:// (mencegah javascript: ikut dirender sebagai tautan). Murni.
```

### bacaIsianIklan

Pada `export function bacaIsianIklan(fd: FormData): IsianIklan {`

```text
Isian iklan (D6 §3.3 no. 3). Kepemilikan set iklan dan berkas kreatif diperiksa aksi di dalam transaksi.
```

### bacaIsianMetrik

Pada `export function bacaIsianMetrik(fd: FormData): IsianMetrik {`

```text
Isian laporan harian (D6 §3.3 no. 4). Kosong pada hasil dan nilai CTR/CPC/CPM manual = dihitung otomatis.
```

### rentangHariLaporan

Pada `export function rentangHariLaporan(tanggal: Date): { gte: Date; lt: Date } {`

```text
Rentang satu hari (ZONA_WAKTU) untuk tanggal laporan, dipakai pemeriksaan unik per kampanye per tanggal.
```

### ParamMentah

Pada `type ParamMentah = Record<string, string | string[] | undefined>;`

```text
---------- Fungsi baca halaman (D6 §6.6) ----------
```

### bacaSaringanIklan

Pada `export function bacaSaringanIklan(p: ParamMentah): SaringanIklan {`

```text
Saringan dari query string halaman; nilai tidak dikenal diabaikan. q diambil dari param daftar.
```

### daftarKampanye

Pada `export async function daftarKampanye(klien: Klien, saringan: SaringanIklan, param: Pick<ParamDaftar, "q" | "le`

```text
Tabel kampanye halaman Perencana Iklan (D6 §6.6): kampanye aktif tersaring dipaginasi param (urut dibuat terbaru),
dengan total metrik per kampanye yang dihitung hanya untuk baris halaman itu (dua groupBy seperti ringkasanIklan).
```

### LaporanIklan

Pada `export type LaporanIklan = KampanyeLengkapMentah["metrik"][number] & {`

```text
Satu laporan harian beserta turunannya; `manual` menandai CTR/CPC/CPM/hasil yang diketik (bukan hitungan).
```

### KampanyeLengkap > iklan

Pada `iklan: (IklanLengkap & { kreatifTersembunyi: boolean })[];`

```text
berkasKreatif null bila tanpa kreatif ATAU berkasnya tidak terlihat bagi pembaca (`kreatifTersembunyi` benar)
```

### KampanyeLengkap > total

Pada `total: TotalMetrik;`

```text
total dari jumlah angka dasar; nilai manual per laporan diabaikan (D6 §3.3 no. 5)
```

### KampanyeLengkap > tugasDesain

Pada `tugasDesain: KampanyeLengkapMentah["tugasDesain"];`

```text
tugas desain aktif yang menaut kampanye ini; kosong bila pembaca tidak memegang tugas-desain.lihat
```

### kampanyeLengkap

Pada `export async function kampanyeLengkap(klien: Klien, id: string, pengguna: PenggunaSesi): Promise<KampanyeLengk`

```text
Detail kampanye (D6 §6.6): kampanye, perusahaan, proyek, set iklan (urut dibuat), iklan (urut dibuat, dengan nama set
dan berkas kreatif), laporan harian (tanggal terbaru dulu, dengan turunan per baris), total, dan tugas desain aktif
yang menaut kampanye ini. Berkas kreatif hanya ditampilkan bila terlihat bagi `pengguna` (ambilBerkasTerlihat), dan
tugas desain hanya bagi pemegang tugas-desain.lihat (perbaikan tinjauan P41 R4). null bila tidak ada atau sudah
diarsipkan.
```

### aturanHasil

Pada `export function aturanHasil(tujuan: TujuanKampanye): string | null {`

```text
Nama kolom dasar "hasil" otomatis menurut tujuan kampanye, untuk label formulir dan KPI (mis. "leads" untuk "Hasil =
leads"). null untuk INTERAKSI, yang tidak punya hitungan otomatis: UI menulis "isi manual, tanpa hitungan otomatis".
```

## src/lib/konten.ts

### Klien

Pada `type Klien = PrismaClient | Prisma.TransactionClient;`

```text
Pustaka konten media sosial (D6 §6.1). Bukan "use server". Berisi fungsi baca beranda (ringkasanKontenBeranda untuk
tab Pemasaran, kontenSaya untuk tab Tugas Saya, dari paket dashboard), penjaga dan efek status konten (D6 §3.1.2),
ajukan dan tinjau persetujuan, kirim ke desain (menulis TugasDesain lewat Prisma, L4), pembaca isian formulir, serta
fungsi baca halaman Perencana Konten (kalender, kanban, daftar, laci). Fungsi yang menulis selalu menerima tx dari
aksi, supaya data, riwayat, log, dan notifikasi tersimpan di satu transaksi.
```

### SYARAT_KONTEN_AKTIF

Pada `export const SYARAT_KONTEN_AKTIF = { diarsipkanPada: null } satisfies Prisma.KontenWhereInput;`

```text
Konten aktif = belum diarsipkan (D6 §3.0 no. 6).
```

### HARI_KONTEN_MENDATANG

Pada `export const HARI_KONTEN_MENDATANG = 14;`

```text
Jumlah hari ke depan untuk daftar "konten mendatang" beranda (S04 §6.1).
```

### geserTanggalIso

Pada `export function geserTanggalIso(iso: string, hari: number): string {`

```text
"2026-11-09" + n hari, dihitung dengan Date.UTC supaya bebas zona proses.
```

### awalHariLokal

Pada `export function awalHariLokal(iso: string): Date {`

```text
Awal hari (00.00 jam dinding ZONA_WAKTU) untuk tanggal ISO.
```

### RingkasanKontenBeranda > perStatus

Pada `perStatus: { status: StatusKonten; jumlah: number }[];`

```text
Semua status urut kanban, termasuk yang nol.
```

### RingkasanKontenBeranda > mendatang

Pada `mendatang: KontenMendatang[];`

```text
Paling banyak 10 konten dengan hari ini ≤ tanggal terbit ≤ hari ini + 14 (ZONA_WAKTU), urut tanggal naik.
```

### ringkasanKontenBeranda

Pada `export async function ringkasanKontenBeranda(klien: Klien, perusahaanId?: string | null): Promise<RingkasanKon`

```text
Ringkasan konten untuk panel beranda (D6 §6.6, S04 §6.1). perusahaanId null/undefined = gabungan.
Konten arsip tidak ikut. Daftar mendatang memuat status apa pun (termasuk TERBIT), seperti HKA.
```

### AlasanKontenSaya

Pada `export type AlasanKontenSaya = "DITOLAK" | "LEWAT_TERBIT" | "REVISI_DESAIN" | "DESAIN_SIAP" | "AKAN_TERBIT" | `

```text
Alasan konten masuk kartu "Konten saya" di tab Tugas Saya, urut dari yang paling mendesak.
```

### STATUS_KONTEN_BELUM_SELESAI

Pada `const STATUS_KONTEN_BELUM_SELESAI: readonly StatusKonten[] = ["IDE", "DRAF"];`

```text
Status konten yang masih harus dikerjakan penanggung jawabnya (belum masuk desain atau tinjauan).
```

### STATUS_DESAIN_SIAP

Pada `const STATUS_DESAIN_SIAP: readonly StatusTugasDesain[] = ["DISETUJUI", "SELESAI"];`

```text
Status tugas desain yang berarti desainnya sudah bisa dipakai untuk mengajukan konten (D6 §3.2.2).
```

### STATUS_KONTEN_SIAP_TERBIT

Pada `const STATUS_KONTEN_SIAP_TERBIT: readonly StatusKonten[] = ["DISETUJUI", "TERJADWAL"];`

```text
Status konten yang sudah boleh terbit tetapi belum diterbitkan; penerbitan dicatat manual (D6 §3.1).
```

### KontenSaya > statusDesain

Pada `statusDesain: StatusTugasDesain | null;`

```text
Status tugas desain aktif konten ini (paling banyak satu, D6 §3.2.1), null bila tidak ada.
```

### alasanKontenSaya

Pada `export function alasanKontenSaya(`

```text
Alasan sebuah konten perlu perhatian penanggung jawabnya: ditolak penyetuju, sudah Disetujui/Terjadwal tetapi tanggal
terbitnya sebelum `dari` (awal hari ini) dan belum ditandai Terbit, desainnya sedang direvisi, desainnya sudah
disetujui sementara konten masih di tahap Desain (siap diajukan), akan terbit dalam rentang [dari, sampai) dan belum
terbit, sudah Disetujui tanpa tanggal terbit, atau masih Ide/Draf. Kosong = tidak perlu tindakan. Murni, diuji langsung.
```

### menungguPenyetujuSaja

Pada `export function menungguPenyetujuSaja(k: { statusPersetujuan: StatusPersetujuanKonten; alasan: readonly Alasan`

```text
Konten yang alasannya hanya AKAN_TERBIT sementara persetujuannya masih MENUNGGU: yang harus bertindak penyetuju,
bukan penanggung jawab konten. Di kartu Konten saya diurutkan paling akhir (sesudah BELUM_SELESAI), supaya ide dan
draf tanpa tanggal milik pengguna sendiri tidak terdesak keluar dari batas baris. Murni, diuji langsung.
```

### kontenSaya

Pada `export async function kontenSaya(klien: Klien, penggunaId: string, perusahaanId?: string | null, batas = 10): `

```text
Konten yang ditangani pengguna (sebagai Social Media Manager konten itu, atau pembuatnya bila SMM belum diisi) dan
perlu tindakan menurut alasanKontenSaya, termasuk yang tanggal terbitnya sudah lewat tetapi belum ditandai Terbit dan
yang akan terbit 14 hari ke depan. Hanya konten aktif dalam
lingkup perusahaan (null/undefined = gabungan). Urut alasan paling mendesak (yang hanya menunggu penyetuju paling akhir,
lihat menungguPenyetujuSaja), lalu tanggal terbit (kosong terakhir).
`total` = semua konten yang memenuhi syarat; `baris` paling banyak `batas`.
```

### STATUS_DESAIN_BOLEH_AJUKAN

Pada `const STATUS_DESAIN_BOLEH_AJUKAN: readonly StatusTugasDesain[] = ["DISETUJUI", "SELESAI"];`

```text
---------- Penjaga dan efek status (D6 §3.1.2 sampai §3.1.5) ----------
```

Pada `const STATUS_DESAIN_BOLEH_AJUKAN: readonly StatusTugasDesain[] = ["DISETUJUI", "SELESAI"];`

```text
Status tugas desain yang berarti desain sudah boleh dipakai untuk mengajukan konten.
```

### JalurStatusKonten

Pada `export type JalurStatusKonten = "formulir" | "papan";`

```text
Jalur perubahan status: formulir buat/ubah, atau papan kanban dan tombol pindah.
```

### cekStatusKonten

Pada `export function cekStatusKonten(`

```text
Penjaga status konten (D6 §3.1.2), diperiksa berurutan. `konten` null = konten baru (persetujuan dianggap TIDAK_ADA).
Hanya dipanggil bila status benar-benar berubah (D6 §3.0 no. 9). Di jalur papan, tujuan DITINJAU tidak ditolak di sini
karena pemanggil mengalihkannya ke ajukanKontenInternal.
```

### kunciKonten

Pada `export async function kunciKonten(tx: Klien, id: string): Promise<Konten | null> {`

```text
Kunci baris konten (FOR UPDATE) lalu baca ulang. null bila tidak ada atau sudah diarsipkan.
```

### kunciKontenAktif

Pada `export async function kunciKontenAktif(tx: Klien, id: string): Promise<Konten> {`

```text
Kunci konten aktif; melempar "Konten tidak ditemukan" bila tidak ada atau sudah diarsipkan.
```

Pada `return pastikanTerakses(await kunciKonten(tx, id), PESAN_KONTEN_TIDAK_ADA);`

```text
konten perusahaan yang tidak boleh diakses pengguna tampil sama dengan yang tidak ada (temuan tinjau T1 no. 1)
```

### ubahBersyarat

Pada `async function ubahBersyarat(tx: Klien, konten: Pick<Konten, "id" | "status" | "statusPersetujuan">, data: { s`

```text
Ubah status bersyarat keadaan lama (D6 §3.0 no. 7); 0 baris = sudah diubah orang lain.
```

### beritahuDisetujui

Pada `async function beritahuDisetujui(tx: Klien, pengguna: PenggunaSesi, konten: Pick<Konten, "id" | "judul" | "per`

```text
N3: konten disetujui, ke SMM dan pembuat konten.
```

### tinjauKontenInternal

Pada `export async function tinjauKontenInternal(tx: Klien, konten: Konten, pengguna: PenggunaSesi, keputusan: "SETU`

```text
Tinjauan konten yang sedang MENUNGGU (D6 §3.1.4 langkah 4): SETUJUI memasang status dan persetujuan DISETUJUI,
TOLAK memasang status DRAF dan persetujuan DITOLAK. Riwayat, log, dan notifikasi N3 atau N4 di tx yang sama.
Validasi keputusan dan masukan dilakukan aksi.
```

### terapkanStatusKonten

Pada `export async function terapkanStatusKonten(tx: Klien, konten: Konten, ke: StatusKonten, pengguna: PenggunaSesi`

```text
Efek perubahan status konten (D6 §3.1.2, tabel efek). Prasyarat: `ke` berbeda dari status sekarang, bukan DITINJAU,
dan sudah lolos cekStatusKonten. Keluar dari tinjauan saat menunggu menarik pengajuan otomatis, kecuali penyetuju yang
memindah ke Disetujui (sama dengan tinjauan setuju). Penyetuju yang memasang Disetujui tanpa pengajuan mencatat
"setujui langsung". Konten yang persetujuannya Disetujui lalu dimundurkan ke Ide atau Draf kehilangan persetujuannya
(TIDAK_ADA) dengan riwayat DITARIK, jadi harus diajukan dan disetujui ulang.
```

Pada `await ubahBersyarat(tx, konten, { status: ke, statusPersetujuan: "TIDAK_ADA" });`

```text
Mundur ke Ide, Draf, atau Desain mencabut persetujuan: isi atau visualnya bisa berubah lagi di tahap itu, jadi konten
harus diajukan dan disetujui ulang sebelum bisa dijadwalkan (tinjauan sisa pekerjaan, temuan 1).
Riwayat DISETUJUI lama tetap ada sebagai jejak, tetapi entri DITARIK di atasnya menandai bahwa sudah tidak berlaku.
```

### ajukanKontenInternal

Pada `export async function ajukanKontenInternal(tx: Klien, konten: Konten, pengguna: PenggunaSesi, catatan: string `

```text
Ajukan persetujuan (D6 §3.1.3 langkah 2 sampai 5), dipakai semua jalur (tombol, formulir "Simpan & ajukan", papan).
Penjaga desain diperiksa dari tugas aktif konten tanpa memandang hak pelaku (S04 §11.1 no. 5). Boleh dari status apa pun.
```

### beritahuPenugasanKonten

Pada `export async function beritahuPenugasanKonten(`

```text
N1 (D6 §3.4): SMM atau desainer konten yang baru diisi atau diganti (tidak kosong) diberi tahu.
```

### IsianKirimDesain > desainerId

Pada `desainerId: string | null;`

```text
kosong = desainer konten
```

### IsianKirimDesain > tenggat

Pada `tenggat: Date | null;`

```text
kosong = tanggal terbit konten dikurangi HARI_TENGGAT_DESAIN hari
```

### bacaIsianKirimDesain

Pada `export function bacaIsianKirimDesain(fd: FormData, awalan: "" | "desain" = ""): IsianKirimDesain {`

```text
Isian "Kirim ke desain" (D6 §3.1.5 langkah 3). `awalan` = "" untuk formulir kecil kirimKeDesain, "desain" untuk bagian
lipat formulir konten (isian desainDesainerId, desainTenggat, desainPrioritas, desainDeskripsi).
```

### tenggatBawaanDesain

Pada `export function tenggatBawaanDesain(tanggalTerbit: Date | null): Date | null {`

```text
Tenggat bawaan tugas dari konten: tanggal terbit dikurangi 2 hari, dihitung dari tanggal ISO (bukan jam server).
```

### buatTugasDariKonten

Pada `export async function buatTugasDariKonten(tx: Klien, konten: Konten, pengguna: PenggunaSesi, isian: IsianKirim`

```text
Kirim ke desain (D6 §3.1.5 langkah 2 sampai 7) di tx pemanggil, sesudah konten dikunci. Membuat TugasDesain lewat
Prisma (desain.ts tidak diimpor balik, L4), menaikkan konten Ide/Draf ke Desain, mengisi desainer konten bila kosong,
mencatat log tugas BUAT dan TUGASKAN, dan mengirim N5. Mengembalikan id tugas.
```

### buatTugasDariKonten > desainerId

Pada `const desainerId = isian.desainerId`

```text
Isian kosong memakai desainer konten. Bila desainer itu sudah tidak aktif atau tidak berhak, pesannya menunjuk
isian yang harus diisi, bukan pesan umum penanggung jawab (perbaikan tinjauan P41 R7).
```

### catatKontenBaru

Pada `export async function catatKontenBaru(tx: Klien, konten: Konten, pengguna: PenggunaSesi): Promise<void> {`

```text
Catatan konten yang baru dibuat (D6 §6.2 buatKonten): log BUAT; bila dibuat langsung Disetujui oleh penyetuju, riwayat
DISETUJUI, log SETUJUI, dan N3; lalu N1 untuk SMM dan desainer.
```

### catatUbahKonten

Pada `export async function catatUbahKonten(tx: Klien, konten: Konten, pengguna: PenggunaSesi, bidang: readonly stri`

```text
Catatan ubah isian konten: log UBAH dengan daftar bidang yang berubah.
```

### IsianKonten

Pada `export type IsianKonten = {`

```text
---------- Isian formulir konten (D6 §3.1.1) ----------
```

### IsianKonten > status

Pada `status: string | null;`

```text
status mentah dari formulir (null bila tidak dikirim), divalidasi cekStatusKonten bila berubah
```

### bacaIsianKonten

Pada `export function bacaIsianKonten(fd: FormData): IsianKonten {`

```text
Pembaca isian konten tanpa kueri. Ubah konten mengganti semua isian (seperti PUT HKA); kosong menjadi null. Status
yang tidak dikirim bernilai null: pemanggil memakai IDE saat buat dan status sekarang saat ubah.
```

### pastikanPenanggungJawabKonten

Pada `export async function pastikanPenanggungJawabKonten(tx: Klien, isian: Pick<IsianKonten, "smmId" | "desainerId"`

```text
Penanggung jawab konten (D6 §3.1.1): SMM harus memegang konten.ubah, desainer tugas-desain.ubah. Nilai yang sama
dengan konten lama tidak diperiksa ulang, supaya konten lama tetap bisa diubah walau hak orangnya sudah berubah.
```

### SaringanKonten

Pada `export type SaringanKonten = {`

```text
---------- Fungsi baca halaman Perencana Konten (D6 §6.6) ----------
```

### SaringanKonten > bulan

Pada `bulan?: string;`

```text
"YYYY-MM"; kosong = bulan berjalan (ZONA_WAKTU)
```

### SaringanKonten > proyek

Pada `proyek?: string;`

```text
"" atau undefined = semua, "tanpa" = konten tanpa proyek, selain itu id proyek
```

### bulanBerjalan

Pada `export function bulanBerjalan(sekarang: Date = new Date()): string {`

```text
Bulan berjalan "YYYY-MM" menurut ZONA_WAKTU.
```

### geserBulan

Pada `export function geserBulan(bulan: string, n: number): string {`

```text
"2026-12" + n bulan.
```

### bacaSaringanKonten

Pada `export function bacaSaringanKonten(p: ParamMentah): SaringanKonten {`

```text
Saringan dari query string halaman; nilai tidak dikenal diabaikan (dianggap kosong).
```

### gridKalender

Pada `export function gridKalender(bulan: string): string[] {`

```text
42 tanggal "YYYY-MM-DD" kisi kalender bulan `bulan` ("YYYY-MM"): mulai Senin pada atau sebelum tanggal 1, dihitung
dengan Date.UTC supaya bebas zona proses.
```

### gridKalender > mundur

Pada `const mundur = (awal.getUTCDay() + 6) % 7;`

```text
Senin = 0
```

### KontenRingkas

Pada `export type KontenRingkas = Omit<BarisKontenMentah, "tugasDesain"> & { tugasAktif: { id: string; status: Statu`

```text
Baris konten ringkas untuk kalender, kanban, dan daftar. `tugasAktif` = tugas desain aktif (paling banyak satu).
```

### kontenKalender

Pada `export async function kontenKalender(klien: Klien, saringan: SaringanKonten, perusahaanId?: string | null): Pr`

```text
Konten kalender (D6 §6.6): konten aktif yang tanggal terbitnya di dalam 42 hari kisi bulan, tersaring platform,
status, persetujuan, dan proyek, dikelompokkan per tanggal (ZONA_WAKTU). `tanpaTanggal` = jumlah konten tersaring
yang belum dijadwalkan (catatan bawah kalender).
```

### BATAS_KARTU_KOLOM

Pada `export const BATAS_KARTU_KOLOM = 100;`

```text
Batas kartu per kolom papan (risiko D6 §10.3 no. 12); sisanya lewat tautan ke tampilan Daftar.
```

### kontenKanban

Pada `export async function kontenKanban(klien: Klien, saringan: SaringanKonten, perusahaanId?: string | null): Prom`

```text
Konten papan kanban (D6 §6.6): konten bertanggal di bulan terpilih ditambah konten tanpa tanggal, dikelompokkan per
status urut kolom. Tiap kolom paling banyak BATAS_KARTU_KOLOM kartu; `jumlah` = semua konten kolom itu.
```

### kolomKanbanKonten

Pada `export function kolomKanbanKonten(kolom: readonly KolomKonten[], hrefDaftar?: (status: StatusKonten) => string`

```text
Kolom papan konten: id = kunci status, judul = label dan jumlah (D6 §7.2 no. 4).
```

### teksTerbit

Pada `export function teksTerbit(k: { tanggalTerbit: Date | null; jamTerbit: string | null }): string | null {`

```text
Tanggal dan jam terbit untuk tampilan, mis. "10 Des 2026 10:00"; null bila belum dijadwalkan.
```

### kartuKanbanKonten

Pada `export function kartuKanbanKonten(k: KontenRingkas, opsi: { lihatDesain: boolean; href: (id: string) => string`

```text
Kartu kanban konten (D6 §7.2 no. 4): subjudul platform dan jenis, baris proyek dan tanggal terbit, lencana persetujuan
menunggu dan status desain (hanya bila pembaca boleh melihat tugas desain), titik warna platform. Murni.
```

### kontenDaftar

Pada `export async function kontenDaftar(klien: Klien, saringan: SaringanKonten, param: Pick<ParamDaftar, "q" | "lew`

```text
Daftar konten (D6 §6.6) dipaginasi param (30 per halaman), cari judul, caption, dan tagar, urut tanggal terbit naik
(belum dijadwalkan terakhir) lalu dibuat terbaru.
```

### BATAS_RIWAYAT_KONTEN

Pada `export const BATAS_RIWAYAT_KONTEN = 100;`

```text
Jumlah riwayat dan revisi yang dimuat laci konten (D6 §3.1.7, §6.6).
```

### DetailKonten > tugasAktif

Pada `tugasAktif: DetailKontenMentah["tugasDesain"][number] | null;`

```text
tugas desain aktif; null bila tidak ada ATAU pembaca tidak memegang tugas-desain.lihat (D6 §3.1.7)
```

### DetailKonten > adaTugasAktif

Pada `adaTugasAktif: boolean;`

```text
benar bila konten punya tugas desain aktif, apa pun hak pembacanya (penjaga ajukan dan kirim ke desain)
```

### DetailKonten > desainSudahBeres

Pada `desainSudahBeres: boolean;`

```text
benar bila konten tanpa tugas aktif atau desainnya sudah Disetujui/Selesai, apa pun hak pembacanya. Penjaga tombol
"Simpan & ajukan persetujuan", sama dengan ajukanKontenInternal (perbaikan tinjauan P43 R5). Tanpa data tugas.
```

### detailKonten

Pada `export async function detailKonten(klien: Klien, id: string, pengguna: PenggunaSesi): Promise<DetailKonten | n`

```text
Laci konten (D6 §6.6): konten beserta perusahaan, proyek, SMM, desainer, riwayat persetujuan (terbaru dulu, 100), dan
tugas desain aktif (dengan desainer dan 20 revisi terbaru) yang hanya diisi bila `pengguna` memegang
tugas-desain.lihat (perbaikan tinjauan P41 R4). null bila tidak ada atau sudah diarsipkan.
```

## src/lib/labelPemasaran.ts

### WarnaLencana

Pada `export type WarnaLencana = "slate" | "blue" | "cyan" | "amber" | "emerald" | "indigo" | "rose";`

```text
Label, urutan, dan warna lencana modul Pemasaran (D6 §7.12). Sumber tunggal untuk panel beranda, halaman, dan
komponen. Tanpa impor db, jadi aman untuk komponen klien. Kelas lencana memakai `lencana lencana-<warna>` yang sudah
ada di globals.css.
```

### HARI_TENGGAT_DESAIN

Pada `export const HARI_TENGGAT_DESAIN = 2;`

```text
Hari sebelum tanggal terbit yang dipakai sebagai tenggat bawaan tugas desain dari konten (D6 §3.1.5).
```

### STATUS_PERSETUJUAN_KONTEN

Pada `export const STATUS_PERSETUJUAN_KONTEN: Record<StatusPersetujuanKonten, GayaLabel | null> = {`

```text
TIDAK_ADA tidak ditampilkan sebagai lencana.
```

### TITIK_PLATFORM

Pada `export const TITIK_PLATFORM: Record<PlatformKonten, string> = { INSTAGRAM: "bg-pink-500", FACEBOOK: "bg-blue-6`

```text
Warna titik platform di kalender dan kanban.
```

### JENIS_KONTEN_BAWAAN

Pada `export const JENIS_KONTEN_BAWAAN: readonly string[] = ["Feed", "Carousel", "Reels", "Story", "Video", "Thread"`

```text
Daftar pilihan bawaan bila perusahaan belum punya baris PengaturanPemasaran (D6 §7.9).
```

### kelasLencana

Pada `export function kelasLencana(warna: WarnaLencana): string {`

```text
Kelas CSS lencana untuk satu warna.
```

### KELAS_BATANG

Pada `export const KELAS_BATANG: Record<WarnaLencana, string> = {`

```text
Warna isi batang (BatangStatus) yang sejalan dengan warna lencana.
```

### nadaKanban

Pada `export function nadaKanban(warna: WarnaLencana): "blue" | "emerald" | "rose" | "amber" | "slate" {`

```text
Komponen Kanban D4 hanya mengenal lima nada: cyan menjadi blue dan indigo menjadi emerald.
```

## src/lib/mitra.ts

### rapikanNamaMitra

Pada `export function rapikanNamaMitra(nama: string): string {`

```text
Nama mitra dengan spasi dirapikan (ejaan yang disimpan).
```

### kunciNamaMitra

Pada `export function kunciNamaMitra(nama: string): string {`

```text
Kunci pencegah dobel data induk Mitra: huruf kecil, spasi dirapikan. Sama persis dengan rumus di migrasi
20261125110000_relasi_penugasan_mitra_akses (lower(regexp_replace(btrim(nama), '\s+', ' ', 'g'))).
```

### mitraIndukDariNama

Pada `export async function mitraIndukDariNama(klien: Klien, nama: string): Promise<{ id: string; nama: string }> {`

```text
Data induk Mitra untuk nama ini: yang sudah ada dipakai (nama berbeda huruf besar kecil atau spasi tetap satu mitra),
kalau belum ada dibuat. Mengembalikan id dan ejaan nama di data induk.
```

## src/lib/pemasaran.ts

### Klien

Pada `type Klien = PrismaClient | Prisma.TransactionClient;`

```text
Pembantu bersama modul Pemasaran (D6 §3.0, §3.4, §3.5, §6.1): pembaca isian, penanggung jawab, notifikasi, log,
pengaturan daftar jenis dan pilar, URL kembali, dan pencarian. Bukan "use server" dan tidak memakai db langsung:
klien basis data selalu dikirim pemanggil. Tidak mengimpor konten.ts maupun desain.ts (L4), jadi keduanya boleh
memakai berkas ini tanpa siklus impor.
```

### idTersimpan

Pada `export function idTersimpan(pengguna: { id: string }): string | null {`

```text
Pengguna semu skrip regresi tidak ada di tabel Pengguna, jadi tidak boleh ditulis sebagai kunci asing (D6 §3.0 no. 8).
```

### mentah

Pada `const mentah = (fd: FormData, nama: string) => String(fd.get(nama) ?? "").trim();`

```text
---------- Pembaca isian (D6 §3.0 no. 2) ----------
```

### teksWajib

Pada `export function teksWajib(fd: FormData, nama: string, label: string, maks: number): string {`

```text
Teks wajib 1 sampai `maks` karakter setelah dipangkas.
```

### teksOpsional

Pada `export function teksOpsional(fd: FormData, nama: string, label: string, maks: number): string | null {`

```text
Teks opsional; kosong = null.
```

### tanggalDariIso

Pada `export function tanggalDariIso(t: string): Date | null {`

```text
"2026-12-10" menjadi Date pukul 12.00 waktu server (pola tanggal dokumen lain); null bila tidak sah.
```

### tanggalOpsional

Pada `export function tanggalOpsional(fd: FormData, nama: string, label: string): Date | null {`

```text
Tanggal opsional berformat YYYY-MM-DD yang benar-benar ada (2026-02-30 ditolak); kosong = null.
```

### jamOpsional

Pada `export function jamOpsional(fd: FormData, nama: string): string | null {`

```text
Jam terbit JJ:MM; kosong = null.
```

### enumWajib

Pada `export function enumWajib<T extends string>(fd: FormData, nama: string, daftar: readonly T[], bawaan: T, label`

```text
Nilai enum; kosong = `bawaan`, di luar daftar = "<label> tidak dikenal".
```

### UANG_MAKS

Pada `const UANG_MAKS = uang("9999999999999999.99");`

```text
Batas angka uang yang muat di Decimal(18, 2).
```

### uangOpsional

Pada `export function uangOpsional(fd: FormData, nama: string, label: string): Desimal {`

```text
Uang opsional 0 atau lebih; kosong = 0.
```

### uangBolehKosong

Pada `export function uangBolehKosong(fd: FormData, nama: string, label: string): Desimal | null {`

```text
Uang opsional yang boleh kosong (null), mis. nilai CTR/CPC/CPM manual.
```

### bulatOpsional

Pada `export function bulatOpsional(fd: FormData, nama: string, label: string, opsi: { bolehKosong: true }): number `

```text
Bilangan bulat 0 atau lebih; kosong = 0, atau null bila `bolehKosong`.
```

### idOpsional

Pada `export function idOpsional(fd: FormData, nama: string): string | null {`

```text
Id opsional dari isian (kosong = null), dipangkas.
```

### pastikanPenanggungJawab

Pada `export async function pastikanPenanggungJawab(klien: Klien, id: string | null | undefined, hak: Hak, label: st`

```text
---------- Penanggung jawab (D6 §3.0 no. 3) ----------
```

Pada `export async function pastikanPenanggungJawab(klien: Klien, id: string | null | undefined, hak: Hak, label: st`

```text
Penanggung jawab (SMM, desainer) harus pengguna yang ada, aktif, dan hak efektifnya (peran utama dan tambahan beserta
penyesuaian Hak Akses) memuat `hak`. Kosong = null. Pengganti check_member HKA.
```

Pada `if (!p || !p.aktif || p.peran === "SUPERADMIN") throw new Error(gagal);`

```text
Superadmin (admin IT) tidak pernah menjadi penanggung jawab, sama dengan pilihan formulir (perbaikan tinjauan P41 R6).
Pemanggil tidak memeriksa ulang nilai lama, jadi aturan ini hanya berlaku untuk pilihan baru.
```

### pilihanPenanggungJawab

Pada `export async function pilihanPenanggungJawab(klien: Klien, hak: Hak): Promise<{ id: string; nama: string }[]> `

```text
Pilihan penanggung jawab di formulir: pengguna aktif yang memegang `hak`, tanpa peran utama SUPERADMIN, urut nama.
```

### penerimaMenurutHak

Pada `export async function penerimaMenurutHak(klien: Klien, hak: Hak): Promise<string[]> {`

```text
Penerima "semua pemegang hak X" untuk N2 dan N6 (D6 §3.4): pengguna aktif yang memegang hak itu tanpa peran utama
SUPERADMIN, kecuali bila hanya Superadmin yang memegangnya (kontrak P05, penerima tidak pernah nol).
```

### NotifikasiPemasaran

Pada `export type NotifikasiPemasaran = {`

```text
---------- Notifikasi dan log (D6 §3.4, §3.5) ----------
```

### kirimNotifikasiPemasaran

Pada `export async function kirimNotifikasiPemasaran(tx: Klien, n: NotifikasiPemasaran): Promise<number> {`

```text
Notifikasi modul Pemasaran di transaksi aksi pemicu. kirimNotifikasi membuang null, pelaku, duplikat, dan pengguna
yang tidak aktif, lalu memotong judul (120) dan isi (500). Mengembalikan jumlah notifikasi yang tersimpan.
```

### hakTautanPemasaran

Pada `export function hakTautanPemasaran(tautan: string): Hak | null {`

```text
Hak lihat halaman tujuan tautan notifikasi Pemasaran; null untuk tautan lain.
```

### penerimaBerhak

Pada `async function penerimaBerhak(tx: Klien, ids: readonly (string | null | undefined)[], hak: Hak): Promise<strin`

```text
Penerima tersimpan (SMM, desainer, pembuat konten) yang sekarang masih memegang hak lihat halaman tautannya, menurut
hak efektif (peran utama dan tambahan beserta penyesuaian Hak Akses). Penerima yang haknya sudah dicabut tidak lagi
menerima judul konten atau masukan penyetuju (perbaikan tinjauan P41 R5, pola penerima CRM).
```

### LogPemasaran > jenis

Pada `jenis: string;`

```text
label manusiawi, mis. "Konten Media Sosial"
```

### LogPemasaran > label

Pada `label: string;`

```text
judul atau nama data saat kejadian (kolom nomor log, dipotong 120)
```

### catatLogPemasaran

Pada `export async function catatLogPemasaran(tx: Klien, pengguna: { id: string; nama: string }, l: LogPemasaran): P`

```text
Log aktivitas modul Pemasaran (D6 §3.5). Panggil dengan tx yang sama dengan perubahan datanya.
```

### JENIS_LOG_KONTEN

Pada `export const JENIS_LOG_KONTEN = "Konten Media Sosial";`

```text
Label jenis log per modul (D6 §3.5).
```

### tautanKonten

Pada `` export const tautanKonten = (id: string) => `/pemasaran/konten?konten=${id}`; ``

```text
Tautan notifikasi dan pencarian (D6 §3.4).
```

### PengaturanPemasaranData

Pada `export type PengaturanPemasaranData = { jenisKonten: string[]; pilarKonten: string[] };`

```text
---------- Pengaturan daftar jenis dan pilar konten (D6 §6.5, §7.9) ----------
```

### ambilPengaturanPemasaran

Pada `export async function ambilPengaturanPemasaran(klien: Klien, perusahaanId: string): Promise<PengaturanPemasara`

```text
Daftar jenis dan pilar konten perusahaan; bawaan bila perusahaan belum punya baris. Selalu dua larik (M-5).
```

### rapikanDaftarPilihan

Pada `export function rapikanDaftarPilihan(teks: string): string[] {`

```text
Normalisasi satu daftar dari textarea (seperti item_sections HKA): pisah baris, pangkas, spasi ganda jadi satu,
potong 60 karakter, buang kosong, buang duplikat tanpa beda huruf besar (yang pertama menang), paling banyak 50 butir.
```

### geserHari

Pada `export function geserHari(iso: string, hari: number): string {`

```text
---------- Tanggal dan URL (D6 §6.1) ----------
```

Pada `export function geserHari(iso: string, hari: number): string {`

```text
"2026-11-09" + n hari, dihitung dengan Date.UTC supaya bebas zona proses.
```

### KUNCI_KEMBALI

Pada `export const KUNCI_KEMBALI = ["tampilan", "bulan", "platform", "status", "persetujuan", "proyek", "prioritas",`

```text
Kunci query string tampilan yang boleh diteruskan saat kembali dari laci (D6 §6.1).
```

### urlKembali

Pada `export function urlKembali(fd: FormData, dasar: string, tambah: Record<string, string> = {}): string {`

```text
URL tujuan sesudah buat: `dasar` ditambah kunci tampilan yang dikenal dari isian tersembunyi `kembali` (query string
tampilan saat ini), lalu `tambah`. Nilai isian tidak pernah dipakai sebagai URL, jadi tidak ada pengalihan terbuka.
```

### HasilCariPemasaran

Pada `export type HasilCariPemasaran = { id: string; judul: string; keterangan: string; perusahaanId: string; tautan`

```text
---------- Pencarian global (D6 §6.6, dipasang P46 di /cari) ----------
```

### KelompokCariPemasaran > konten

Pada `konten: HasilCariPemasaran[] | null;`

```text
null = pengguna tidak punya hak lihat modul itu (kelompok tidak ditampilkan)
```

### cariPemasaran

Pada `export async function cariPemasaran(klien: Klien, q: string, pengguna: PenggunaSesi, perusahaanId?: string | n`

```text
Tiga kelompok hasil pencarian: konten (judul, caption, tagar), tugas desain (judul, deskripsi), kampanye (nama).
Data arsip tidak ikut. perusahaanId null/undefined = gabungan.
```

## src/lib/whatsapp.ts

### NOMOR_WA_GUDANG

Pada `const NOMOR_WA_GUDANG = "<nomor>";`

```text
Tautan wa.me berisi pesan siap kirim, dipakai tombol "Konfirmasi via WhatsApp" di Peminjaman &
Laporan Kerusakan Barang. Tujuannya supaya Gudang (atau Pemilik/Superadmin kalau Gudang sendiri
yang mengajukan) benar-benar dapat notifikasi langsung, bukan cuma menunggu dicek di aplikasi.
```

Pada `const NOMOR_WA_GUDANG = "<nomor>";`

```text
Nomor WA Gudang (dipakai sebagai tujuan konfirmasi normal).
```

### NOMOR_WA_SUPERADMIN

Pada `const NOMOR_WA_SUPERADMIN = "<nomor>";`

```text
Nomor WA Superadmin (tujuan konfirmasi kalau pengaju SENDIRI berperan Gudang - Gudang tidak boleh konfirmasi ke sesama Gudang).
```

### nomorTujuanKonfirmasi

Pada `export function nomorTujuanKonfirmasi(peranPengaju: string | null | undefined): string {`

```text
Tujuan konfirmasi: Gudang biasa, KECUALI pengajunya sendiri berperan Gudang -> ke Superadmin.
```

### tautanWhatsApp

Pada `export function tautanWhatsApp(nomor: string, pesan: string): string {`

```text
Tautan wa.me; nomor boleh format 62... atau +62..., dibersihkan ke digit saja sesuai spesifikasi wa.me.
```
