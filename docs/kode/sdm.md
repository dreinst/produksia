# Catatan kode: sdm

## src/app/api/integrasi/v1/karyawan-absen/[absenUserId]/route.ts

### Berkas

```text
PUT /api/integrasi/v1/karyawan-absen/{absenUserId}: upsert crew dari dproabsent (internal, HMAC, Idempotency-Key).
```

## src/komponen/sdm/BagianRekapAbsen.tsx

### statusRekap

Pada `export function statusRekap(g: { nomor: string; statusPersetujuan: string; jurnalPelunasanId: string | null } `

```text
Label status rekap dari dokumen Honor Event yang memakainya.
```

### rekapAbsen

Pada `export async function rekapAbsen(lingkup: string | null) {`

```text
Rekap kehadiran dari dproabsent untuk halaman Penggajian. Honor Event selalu dibukukan di DPRO, jadi daftar ini hanya
untuk pengguna berakses DPRO dengan lingkup DPRO atau semua (null bila tidak). Proyek milik perusahaan yang tidak bisa
diakses pengguna disamarkan. Berisi rekap aktif (versi terbaru) 30 terakhir dan kiriman yang ditolak 409.
```

## src/komponen/sdm/EditorBarisPenggajian.tsx

### EditorBarisPenggajian

Pada `export default function EditorBarisPenggajian({ daftarKaryawan }: { daftarKaryawan: OpsiKaryawan[] }) {`

```text
Baris Proses Gaji: satu baris per karyawan yang diikutkan, terisi awal dari komponen gaji bawaan
data induk (bisa disesuaikan untuk bulan ini). Karyawan yang tidak dibayar bulan ini tinggal dihapus barisnya.
```

## src/komponen/sdm/EditorGajiBulanan.tsx

### EditorGajiBulanan

Pada `export default function EditorGajiBulanan({ perusahaanId, bulan, barisAwal }: { perusahaanId: string; bulan: s`

```text
Baris Proses Gaji berincian. Gaji pokok, tunjangan, upah event inhouse, dan PPh 21 dihitung server
(pratinjauGajiBulanan, rumus yang sama dengan saat disimpan); di sini hanya alpa, bonus, kasbon, potongan lain, dan
tanda bulan terakhir yang bisa diubah. Alpa = hari kerja kantor tanpa keterangan, diisi SDM dengan alasan (tidak
diambil dari rekap event absen). Karyawan yang tidak dibayar bulan ini dihapus barisnya.
```

## src/komponen/sdm/ImporKaryawan.tsx

### ImporKaryawan

Pada `export default function ImporKaryawan() {`

```text
Formulir impor karyawan: pilih berkas, Pratinjau (galat per baris), lalu Simpan. Dikirim lewat onSubmit, bukan atribut
action, supaya React tidak mengosongkan pilihan berkas sesudah pratinjau; tombol Simpan mengirim ulang berkas yang sama.
```

Pada `<ul className="md:hidden space-y-2">`

```text
HP: satu kartu per baris supaya galat terbaca tanpa geser ke samping
```

## src/komponen/sdm/PanelKaryawan.tsx

### PanelKaryawan

Pada `export default async function PanelKaryawan({ id, pengguna }: { id: string; pengguna: PenggunaSesi }) {`

```text
Bagian tambahan detail karyawan: status dan log rekening (temuan tinjau T2 no. 4), riwayat kehadiran event dari
rekap absen, Honor Event, dan arsip honor lama. Nama proyek milik perusahaan yang tidak bisa diakses disamarkan.
```

## src/lib/aksi/imporKaryawan.ts

### BarisPratinjauImpor

Pada `export type BarisPratinjauImpor = { nomor: number; kode: string; nama: string; aksi: "BARU" | "UBAH"; galat: s`

```text
Ringkasan per baris untuk pratinjau; isi baris (NIK, rekening) sengaja tidak dikirim balik ke peramban.
```

### segarkanDaftar

Pada `function segarkanDaftar() {`

```text
revalidatePath di luar permintaan Next (skrip uji) melempar galat; data sudah tersimpan, jadi galat itu diabaikan.
```

### imporKaryawanFormulir

Pada `export async function imporKaryawanFormulir(_sebelumnya: StatusImporKaryawan, dataFormulir: FormData): Promise`

```text
Satu aksi untuk dua tombol: langkah=pratinjau hanya memeriksa, langkah=simpan memeriksa ulang lalu menyimpan
semuanya dalam satu transaksi. Berkas yang sama dikirim ulang saat simpan, jadi tidak ada keadaan sementara di server.
```

## src/lib/aksi/penggajian.ts

### NOL

Pada `const NOL = D(0);`

```text
Aksi payroll gabungan: gaji bulanan berincian (PPh 21 tanpa BPJS, kasbon, potongan absen, upah event inhouse), Honor
Event per proyek dari rekap absen, pelunasan honor lewat kas, dan komponen gaji berversi yang disetujui Owner.
Semua angka dihitung ulang di server (src/lib/penggajianSiapkan.ts); isian klien hanya alpa (dengan alasan), bonus, kasbon,
potongan lain, bulan terakhir (gaji) serta hari kerja dan kasbon (honor).
```

### dataBarisGaji > kasbon

Pada `kasbon: h.kasbon,`

```text
kolom BPJS dibiarkan bawaan 0: D'Production tanpa BPJS
```

### buatGajiBulananBerincian

Pada `export async function buatGajiBulananBerincian(dataFormulir: FormData) {`

```text
---------- gaji bulanan berincian ----------
```

Pada `export async function buatGajiBulananBerincian(dataFormulir: FormData) {`

```text
Proses gaji bulanan berincian (formulir baru, isian `hitung=1`). Satu dokumen per perusahaan per bulan. Honor event
karyawan inhouse yang sudah disetujui ikut dilunasi di sini (ditandai lunasLewatGajiId saat draf dibuat, supaya
tidak terpakai dua kali).
```

Pada `` await pastikanRekeningTerverifikasi(tx, baris.map((b) => b.karyawan.id), `Gaji ${bulan}`); ``

```text
gaji bulanan dibayar dari kas saat jurnalnya dicatat; rekening yang berubah wajib diverifikasi dulu (T2 no. 4)
```

### buatGajiBulananBerincian > alpaLog

Pada `` const alpaLog = baris.filter((b) => b.hasil.alpa > 0).map((b) => `${b.karyawan.kode} ${b.hasil.alpa} hari (${b ``

```text
alpa dan alasannya ikut tercatat di log (keputusan user atas temuan tinjau T2 no. 1)
```

### pratinjauGajiBulanan

Pada `export async function pratinjauGajiBulanan(perusahaanId: string, bulan: string, isian: IsianGaji[]) {`

```text
Pratinjau baris gaji untuk formulir (angka sama dengan yang akan disimpan). Nilai dikirim sebagai teks.
```

Pada `await pastikanTerakses({ perusahaanId: String(perusahaanId ?? "") }, "Perusahaan tidak ditemukan");`

```text
perusahaan di luar AksesPerusahaan pengguna = tidak ditemukan (temuan tinjau T1 no. 1)
```

### honorKeBerikutnya

Pada `async function honorKeBerikutnya(tx: Prisma.TransactionClient, proyekId: string) {`

```text
---------- Honor Event ----------
```

Pada `async function honorKeBerikutnya(tx: Prisma.TransactionClient, proyekId: string) {`

```text
Nomor urut honor berikutnya untuk proyek (1, 2, ...), dihitung dari dokumen honor yang tidak dibatalkan.
```

### buatHonorEvent

Pada `export async function buatHonorEvent(dataFormulir: FormData) {`

```text
Honor Event: satu dokumen per proyek, baris dari rekap kehadiran absen yang belum dipakai. Jurnal (saat disetujui)
Dr 5-1200 bertanda proyek / Cr Hutang PPh 21 / Cr 1-1700 kasbon / Cr Hutang Gaji dan Upah. Tanggal dokumen = tanggal
pengakuan (bulan event), jadi upah event karyawan inhouse diakui di bulan event walau dibayar lewat gaji.
```

Pada `await kunciKaryawan(tx, (await siapkanHonorEvent(tx, proyekId, isian, undefined, tanggal)).baris.flatMap((b) =`

```text
karyawan honor baru diketahui dari rekap: kunci dulu, lalu hitung ulang supaya saldo kasbon dibaca sesudah kunci
```

### buatHonorEvent > bulanDok

Pada `const bulanDok = tanggal.toISOString().slice(0, 7);`

```text
temuan tinjau T2 no. 6: honor diakui di bulan selesainya acara, bukan bulan bebas pilihan petugas
```

### buatHonorEvent

Pada `` await tx.$queryRaw`SELECT 1 FROM "RekapKehadiranMasuk" WHERE "id" = ANY(${rekapIds}) FOR UPDATE`; ``

```text
kunci baris rekap supaya dua petugas tidak memakai rekap yang sama bersamaan
```

### g > data > perusahaanId

Pada `perusahaanId: PERUSAHAAN_UTAMA,`

```text
honor selalu di DPRO (keputusan user sesudah tahap 2 no. 1); proyek perusahaan lain hanya rujukan
```

### pastikanHonorBoleh

Pada `async function pastikanHonorBoleh(pengguna: { id: string }, proyekId: string) {`

```text
Syarat membuat Honor Event: honor dibukukan di DPRO, jadi pengguna harus berakses ke DPRO dan ke perusahaan pemilik
proyek, dan lingkup aktif harus DPRO atau semua perusahaan.
```

### pratinjauHonorEvent

Pada `export async function pratinjauHonorEvent(proyekId: string, isian: IsianHonor[], tanggal?: string) {`

```text
Pratinjau baris Honor Event (angka sama dengan saat disimpan).
```

### lunasiHonorEvent

Pada `export async function lunasiHonorEvent(dataFormulir: FormData) {`

```text
Pelunasan Honor Event lewat kas: bagian crew lepas (yang diterima) dibayar dari akun kas yang dipilih.
```

### ajukanKomponenGaji

Pada `export async function ajukanKomponenGaji(dataFormulir: FormData) {`

```text
---------- komponen gaji berversi ----------
```

Pada `export async function ajukanKomponenGaji(dataFormulir: FormData) {`

```text
Ajukan satu versi komponen gaji karyawan inhouse. Berlaku setelah disetujui Owner.
```

### ajukanKomponenGaji > data > ikutBpjsKesehatan

Pada `ikutBpjsKesehatan: false,`

```text
D'Production tanpa BPJS: kolom ikutBpjs* tidak dipakai lagi
```

### putuskanKomponenGaji

Pada `export async function putuskanKomponenGaji(dataFormulir: FormData) {`

```text
Setujui atau tolak satu pengajuan komponen gaji. Hanya Owner (PEMILIK) atau SUPERADMIN, dan bukan pengajunya.
Setelah disetujui, Karyawan.gajiPokok dan tunjangan diperbarui ke versi yang berlaku bulan ini.
```

### segarkanGajiKaryawan

Pada `async function segarkanGajiKaryawan(tx: Prisma.TransactionClient, karyawanId: string) {`

```text
Salin versi komponen gaji yang berlaku bulan ini ke Karyawan.gajiPokok dan tunjangan (tampilan data induk).
```

### buatGajiBulananFormulir

Pada `export async function buatGajiBulananFormulir(_s: StatusFormulir, f: FormData) {`

```text
---------- varian <FormulirAksi> ----------
```

## src/lib/imporKaryawan.ts

### Klien

Pada `type Klien = PrismaClient | Prisma.TransactionClient;`

```text
Impor karyawan dari CSV atau XLSX (brief integrasi, keputusan 6: staf tetap kantor tidak punya sumber data lain).
Alurnya pratinjau dulu (galat per baris), lalu simpan sekaligus dalam satu transaksi; bila ada satu baris bergalat,
tidak ada yang disimpan. Kode yang sudah ada diperbarui, kode baru dibuat. Karyawan yang tertaut ke dproabsent
(absenUserId) tidak boleh diubah lewat impor karena nama, HP, dan rekeningnya milik dproabsent.

Gaji (keputusan user sesudah tahap 2 no. 2): impor hanya boleh mengisi gaji AWAL karyawan baru, dan itu dicatat
sebagai versi Komponen Gaji pertama yang menunggu persetujuan Owner (kolom Karyawan.gajiPokok baru terisi setelah
disetujui). Gaji karyawan lama yang berbeda dari berkas ditolak; ubah lewat halaman Komponen Gaji.
```

### lembarTemplat

Pada `export function lembarTemplat(): Lembar {`

```text
Lembar templat: kepala kolom, satu baris contoh, dan baris petunjuk nilai.
```

### HasilBarisImpor

Pada `export type HasilBarisImpor = { nomor: number; kode: string; nama: string; aksi: "BARU" | "UBAH"; galat: strin`

```text
Kode baru: semua kolom (kosong = bawaan). Kode lama: hanya kolom yang ada di berkas dan selnya terisi.
```

### periksaImporKaryawan

Pada `export async function periksaImporKaryawan(klien: Klien, lembar: Lembar, bolehPerusahaan: ReadonlySet<string> `

```text
Memeriksa semua baris lembar (baris pertama = kepala kolom, urutan bebas, nama kolom templat atau kunci). Tidak
menulis apa pun. `bolehPerusahaan` menyaring perusahaan yang boleh diakses pengguna (null = semua).
```

### periksaImporKaryawan > perusahaanGaji

Pada `const perusahaanGaji = new Map<string, Set<string>>();`

```text
Perusahaan penggajian per karyawan lama: penjaga ganti pemilik sama dengan formulir data induk (temuan tinjau T1 no. 3)
```

### periksaImporKaryawan > hasil > ptLama

Pada `const ptLama = lama ? perusahaan.find((p) => p.id === lama.perusahaanId) : undefined;`

```text
kode lama tanpa isian perusahaan: pemilik tetap
```

### periksaImporKaryawan > hasil > KOLOM_KE_DATA

Pada `const KOLOM_KE_DATA: Record<string, (keyof DataBarisImpor)[]> = { perusahaan: ["perusahaanId"], departemen: ["`

```text
Kode lama: kolom yang tidak ada di berkas atau selnya kosong tidak menimpa data lama (temuan tinjau T1 no. 2)
```

### periksaImporKaryawan > hasil > isi

Pada `if (k === "gajiPokok" || k === "tunjangan") return false;`

```text
gaji karyawan lama hanya lewat Komponen Gaji
```

### simpanImporKaryawan

Pada `export async function simpanImporKaryawan(`

```text
Menyimpan baris yang sudah lolos periksaImporKaryawan (dipanggil di dalam transaksi). Karyawan baru bergaji dibuat
dengan gaji 0 plus satu versi Komponen Gaji MENUNGGU ("Gaji awal dari impor"), berlaku mulai bulan bergabung (atau
bulan ini). Mengembalikan jumlah baru, ubah, dan versi gaji yang diajukan.
```

Pada `if (lama) {`

```text
perubahan rekening lewat impor dicatat dan perlu verifikasi SDM (temuan tinjau T2 no. 4)
```

## src/lib/integritasGaji.ts

### periksaSubledgerGaji

Pada `export async function periksaSubledgerGaji(klien: Klien, perusahaanId?: string): Promise<BarisSubledger[]> {`

```text
Cek subledger penggajian (halaman Integritas): saldo akun Hutang PPh 21, Hutang Gaji dan Upah, dan 1-1700 kasbon
dibandingkan dengan saldo yang disusun dari dokumen sumbernya:
 - Penggajian disetujui dan tidak dibatalkan: PPh 21, potongan lama tanpa rincian,
   honor event (yang diterima masuk Hutang Upah), pelunasan honor lewat kas, upah event inhouse yang dilunasi gaji,
   dan potongan kasbon;
 - Setoran PPh 21 disetujui yang belum dibatalkan (mengurangi Hutang PPh 21);
 - Kas Masuk dan Kas Keluar ke Hutang PPh 21 dan Hutang Upah (setoran pajak lama), dibaca dari jurnal bersumber
   KAS_MASUK dan KAS_KELUAR, karena saat alur persetujuan mati kas tanpa karyawan dicatat langsung tanpa DokumenKas.
Kasbon disusun per karyawan dari dokumennya saja (temuan tinjau T2 no. 9), tidak dari jurnal: Kas Keluar kasbon
disetujui menambah, Kas Masuk kasbon disetujui dan potongan kasbon di penggajian disetujui mengurangi. Kasbon selalu
punya DokumenKas berkaryawan (aksi/jurnal.ts), jadi jumlahnya harus sama dengan saldo 1-1700. Baris tambahan
"kasbon-negatif" menandai karyawan yang potongannya melebihi kasbon yang diberikan.
Jurnal manual (Jurnal Umum) ke akun-akun ini tidak punya dokumen sumber, jadi muncul sebagai selisih.
Saldo normal: kewajiban = kredit - debit, kasbon (aset) = debit - kredit.
```

### periksaSubledgerGaji > hasil > dok

Pada `const dok = (dokumen.get(t.akun.id) ?? NOL).plus(t.kunci === "kasbon" ? NOL : saldo(dariKas, t.akun.id, t.aset`

```text
kasbon hanya dari dokumen (bukan jurnal kas), supaya perbandingan dengan buku besar tidak tautologis
```

## src/lib/karyawan.ts

### DAFTAR_PTKP

Pada `export const DAFTAR_PTKP = ["TK/0", "TK/1", "TK/2", "TK/3", "K/0", "K/1", "K/2", "K/3", "K/I/0", "K/I/1", "K/I`

```text
Aturan isian Karyawan yang dipakai formulir data induk, impor CSV/XLSX, dan skrip impor crew. Murni (tanpa db), jadi
boleh diimpor komponen klien untuk pratinjau.
```

### rapikanTelepon

Pada `export function rapikanTelepon(teks: string | null | undefined): string | null {`

```text
Nomor HP ke bentuk 62xxxxxxxxxx (sama dengan dproabsent). null bila kosong; galat bila bukan nomor HP.
```

### rapikanNik

Pada `export function rapikanNik(teks: string | null | undefined): string | null {`

```text
NIK 16 digit. null bila kosong.
```

### rapikanNpwp

Pada `export function rapikanNpwp(teks: string | null | undefined): string | null {`

```text
NPWP 15 atau 16 digit, tanda baca dibuang. null bila kosong.
```

### rapikanRekening

Pada `export function rapikanRekening(teks: string | null | undefined): string | null {`

```text
Nomor rekening: angka saja (spasi dan tanda hubung dibuang), 5 sampai 20 digit. null bila kosong.
```

### samarkanRekening

Pada `export function samarkanRekening(rekening: string | null | undefined): string {`

```text
Nomor rekening yang ditampilkan di daftar: hanya 4 digit terakhir.
```

## src/lib/penggajianHitung.ts

### NOL

Pada `const NOL = D(0);`

```text
Rumus payroll gabungan, murni (tanpa basis data). Tabel tarif masuk sebagai argumen (dibaca dari LapisanTarifPph dan
ParameterPph21 oleh src/lib/penggajianTarif.ts), jadi tes unit bisa memakai tabel yang sama dengan produksi atau tabel
buatan sendiri. D'Production tidak memotong BPJS (keputusan user 2 Des 2026): tidak ada iuran di rumus, jurnal, maupun
slip; kolom BPJS di BarisPenggajian dan tabel TarifBpjs dibiarkan tetapi tidak dipakai.
Logika gaji mengikuti UAS SIA (src/lib/inti/penggajian.ts): potongan absen =
gaji pokok / hari kerja x alpa, bonus dan upah event ikut bruto, potongan manual mengurangi yang diterima tetapi
tidak mengurangi bruto. PPh 21 memakai aturan PP 58/2023 dan PMK 168/2023 (UAS masih metode disetahunkan lama):
 - pegawai tetap Januari sampai November (dan bukan bulan terakhir): TER bulanan kategori A, B, C x bruto;
 - bulan terakhir (Desember atau berhenti bekerja): PPh setahun Pasal 17 atas PKP, dikurangi PPh yang sudah dipotong;
 - pekerja lepas (honor event): rata-rata bruto sehari sampai ambang (Rp2.500.000) memakai TER harian, di atasnya
   tarif Pasal 17 x 50% bruto, dihitung per pembayaran tanpa akumulasi.
Tanpa NPWP dan tanpa NIK: PPh 20% lebih tinggi (pengali 120%). PPh dibulatkan ke bawah ke rupiah penuh, potongan
absen dibulatkan ke rupiah terdekat.
```

### Lapisan

Pada `export type Lapisan = { batasAtas: Desimal | null; persen: Desimal };`

```text
Satu lapisan tarif. batasAtas inklusif, null = lapisan terakhir. persen dalam persen (0,25 = 0,25%).
```

### Ptkp

Pada `type Ptkp = { kawin: boolean; istriDigabung: boolean; tanggungan: number };`

```text
---------- PTKP dan kategori TER ----------
```

### bacaPtkp

Pada `export function bacaPtkp(status: string | null | undefined): Ptkp {`

```text
"TK/0", "K/2", "K/I/1". Kosong atau tidak dikenal dibaca TK/0 (paling tinggi pajaknya, aman bagi pemotong).
```

### kategoriTer

Pada `export function kategoriTer(status: string | null | undefined): "A" | "B" | "C" {`

```text
PP 58/2023 pasal 4: A = TK/0, TK/1, K/0; B = TK/2, TK/3, K/1, K/2; C = K/3. K/I/n mengikuti K/n.
```

### nilaiPtkp

Pada `export function nilaiPtkp(status: string | null | undefined, param: TabelPph["param"]): Desimal {`

```text
PTKP setahun.
```

### persenLapisan

Pada `export function persenLapisan(lapisan: Lapisan[], nilai: Desimal): Desimal {`

```text
---------- tarif ----------
```

Pada `export function persenLapisan(lapisan: Lapisan[], nilai: Desimal): Desimal {`

```text
Persen lapisan pertama yang batas atasnya >= nilai. Galat bila nilai melewati lapisan terakhir yang berbatas.
```

### pajakProgresif

Pada `export function pajakProgresif(pkp: Desimal, lapisan: Lapisan[]): Desimal {`

```text
Tarif progresif Pasal 17 atas PKP (batasAtas kumulatif).
```

### pph21TerBulanan

Pada `export function pph21TerBulanan(bruto: Desimal, status: string | null | undefined, tabel: TabelPph, tanpaNpwp `

```text
PPh 21 TER bulanan = tarif kategori x bruto sebulan.
```

### InputTahunan > brutoSetahun

Pada `brutoSetahun: Desimal;`

```text
Bruto Januari sampai bulan ini (termasuk bulan ini)
```

### InputTahunan > iuranPensiunSetahun

Pada `iuranPensiunSetahun: Desimal;`

```text
Iuran pensiun (JHT, JP) yang dibayar karyawan Januari sampai bulan ini; selalu 0 di D'Production (tanpa BPJS)
```

### InputTahunan > jumlahBulan

Pada `jumlahBulan: number;`

```text
Jumlah bulan bekerja di tahun ini (untuk batas biaya jabatan)
```

### InputTahunan > sudahDipotong

Pada `sudahDipotong: Desimal;`

```text
PPh 21 yang sudah dipotong Januari sampai bulan sebelumnya
```

### HasilTahunan > pph21

Pada `pph21: Desimal;`

```text
PPh setahun dikurangi yang sudah dipotong; negatif = lebih potong yang dikembalikan
```

### pph21Tahunan

Pada `export function pph21Tahunan(input: InputTahunan, tabel: TabelPph): HasilTahunan {`

```text
Masa pajak terakhir: PPh setahun Pasal 17 atas PKP (dibulatkan ke bawah ribuan), dikurangi yang sudah dipotong.
```

### pph21Lepas

Pada `export function pph21Lepas(bruto: Desimal, hari: number, tabel: TabelPph, tanpaNpwp = false): HasilLepas {`

```text
Pekerja lepas (PMK 168/2023 pasal 16): rata-rata bruto sehari = bruto / hari. Sampai ambang: TER harian x bruto.
Di atas ambang: tarif Pasal 17 atas 50% bruto pembayaran ini (tanpa akumulasi).
```

### RiwayatTahunIni

Pada `export type RiwayatTahunIni = { bruto: Desimal; pph21: Desimal; iuranPensiun: Desimal; jumlahBulan: number };`

```text
---------- gaji bulanan ----------
```

### InputGajiBulanan > bulanTerakhir

Pada `bulanTerakhir: boolean;`

```text
Desember atau bulan terakhir bekerja: PPh dihitung setahun
```

### InputGajiBulanan > riwayat

Pada `riwayat: RiwayatTahunIni;`

```text
Gaji Januari sampai bulan sebelumnya di tahun yang sama (dokumen disetujui dan tidak dibatalkan)
```

### HasilGajiBulanan > potongan

Pada `potongan: Desimal;`

```text
pph21 + kasbon + potongan lain
```

### InputHonor

Pada `export type InputHonor = { upah: Desimal; hari: number; jenis: "INHOUSE" | "FREELANCE"; tanpaNpwp: boolean; ka`

```text
---------- honor event ----------
```

### hitungHonor

Pada `export function hitungHonor(input: InputHonor, tabel: TabelPph): HasilHonor {`

```text
Honor satu orang di satu dokumen Honor Event. Crew lepas: PPh 21 pekerja lepas dipotong di sini. Karyawan INHOUSE:
PPh 0 di sini, karena upah eventnya dibayar dan dipajaki bersama gaji bulanan (penghasilan tidak teratur).
```

## src/lib/penggajianLama.ts

### Berkas

```text
Proses Gaji lama (gaji pokok, tunjangan, dan potongan diketik per baris). Keputusan user sesudah tahap 2 no. 2:
semua perubahan gaji wajib lewat Komponen Gaji berversi yang disetujui Owner, jadi fungsi ini BUKAN lagi aksi server
(berkas ini tanpa "use server", tidak diimpor halaman mana pun) dan menolak berjalan di produksi. Yang tersisa hanya
pemakaian seed data contoh dan uji lama (aturan perusahaan, jurnal, persetujuan). Penggajian di aplikasi memakai
buatGajiBulananBerincian (src/lib/aksi/penggajian.ts) yang membaca Komponen Gaji berlaku.
```

### perusahaanPenggajian

Pada `async function perusahaanPenggajian(dataFormulir: FormData, karyawanIds: string[]): Promise<string> {`

```text
Perusahaan penggajian: isian perusahaanId, kalau kosong lingkup aktif. Di lingkup gabungan tanpa isian, perusahaan
diambil dari karyawan yang diikutkan (semuanya harus satu perusahaan), supaya formulir lama yang belum mengirim
perusahaan tetap bisa dipakai pemegang lingkup gabungan.
```

Pada `if (pemilik.length === 0) throw new Error("Karyawan tidak ditemukan");`

```text
pesan sama dengan lingkup satu perusahaan
```

Pada `return perusahaanDokumenBaru(dariKaryawan);`

```text
memeriksa perusahaan ada dan aktif
```

### buatPenggajian

Pada `export async function buatPenggajian(dataFormulir: FormData) {`

```text
Proses Gaji: satu dokumen per periode (bulan) per perusahaan, mencakup semua karyawan yang diikutkan.
Jurnal GJ: Dr Beban Gaji Pokok (per akun, karyawan bisa punya akun sendiri, mis. Upah Harian/Honor Volunteer)
+ Dr Beban Tunjangan (per akun) / Cr Hutang Potongan Gaji (bila ada potongan) / Cr Kas-Bank (gaji bersih).
Koreksi = batalkan (dokumen disetujui dibalik dengan jurnal GJB, draf dihapus) lalu proses ulang periode itu.
```

Pada `if (proyekId) await bacaProyekId(dataFormulir, db, perusahaanId);`

```text
urutan galat lama dipertahankan: keberadaan proyek dicek di atas, kepemilikannya sesudah perusahaan diketahui
```

Pada `if (await db.penggajian.findFirst({ where: { jenis: "GAJI_BULANAN", perusahaanId, bulan: periode, batalKe: 0 }`

```text
D1 §2.4.3: satu penggajian per (perusahaan, bulan); pesan lama tetap
```

### buatPenggajian > akunJurnal

Pada `const akunJurnal = new Set<string>([akunKasId]);`

```text
D1 §3.4: semua akun jurnal GJ (beban per karyawan, tunjangan, potongan, kas) milik perusahaan penggajian atau
bersama, diperiksa sebelum dokumen dibuat supaya draf tidak lolos lalu gagal saat disetujui. Akunnya sama dengan
yang dipakai catatJurnalPenggajian.
```

### buatPenggajian > perluPersetujuan

Pada `const perluPersetujuan = await persetujuanWajib(db);`

```text
Alur persetujuan: dokumen gaji dibuat sebagai DRAFT, jurnalnya (beban gaji & kas keluar)
baru dicatat saat disetujui pengguna lain — kontrol paling penting di siklus penggajian.
```

### penggajian > data > periode

Pada `periode: kunciPeriodeGaji(perusahaanId, periode),`

```text
D1 §2.4.3: periode = kunci unik (utama: sama dengan bulan), bulan = bulan gaji untuk semua perusahaan
```

## src/lib/penggajianSiapkan.ts

### dokumenHidup

Pada `const dokumenHidup = { dibatalkanPada: null, statusPersetujuan: { not: "DITOLAK" as const } };`

```text
Penyiapan baris Penggajian dari data: komponen gaji versi berlaku, riwayat setahun untuk masa pajak terakhir,
saldo kasbon, honor event karyawan inhouse yang belum dilunasi, dan baris Honor Event dari rekap kehadiran. Alpa gaji
bulanan TIDAK diambil dari rekap event absen (temuan tinjau T2 no. 1): rekap menghitung SESI tanpa absen sah di satu
acara, bukan hari kerja kantor. Alpa diisi SDM per bulan dengan alasan. Bila kelak absen punya presensi kantor,
sumbernya wajib dihitung per tanggal unik, bukan per sesi. Dipakai halaman (pratinjau) dan aksi simpan, jadi angka yang tampil sama dengan yang disimpan.
```

Pada `const dokumenHidup = { dibatalkanPada: null, statusPersetujuan: { not: "DITOLAK" as const } };`

```text
Dokumen penggajian yang dihitung sebagai "sudah terjadi": tidak dibatalkan dan tidak ditolak.
```

### komponenBerlaku

Pada `export async function komponenBerlaku(klien: Klien, karyawanIds: string[], bulan: string) {`

```text
Versi komponen gaji berlaku di bulan itu per karyawan (DISETUJUI, berlakuMulai <= bulan, paling akhir).
```

### kunciKaryawan

Pada `export async function kunciKaryawan(tx: Prisma.TransactionClient, karyawanIds: string[]): Promise<void> {`

```text
Kunci baris karyawan (urut id supaya tidak saling menunggu) sebelum saldoKasbon dibaca di transaksi yang memotong
kasbon (temuan tinjau T2 no. 9). Dua penggajian serentak untuk karyawan yang sama jadi berurutan, sehingga yang kedua
membaca saldo sesudah potongan yang pertama dan tidak memotong saldo yang sama dua kali.
```

### saldoKasbon

Pada `export async function saldoKasbon(klien: Klien, karyawanIds: string[], kecualiPenggajianId?: string): Promise<`

```text
Saldo kasbon per karyawan: kas keluar 1-1700 disetujui - kas masuk 1-1700 disetujui - potongan kasbon dokumen hidup.
```

### riwayatTahunIni

Pada `export async function riwayatTahunIni(klien: Klien, perusahaanId: string, karyawanIds: string[], bulan: string`

```text
Gaji Januari sampai bulan sebelumnya (tahun yang sama) yang sudah disetujui, untuk masa pajak terakhir.
```

Pada `r.bruto = r.bruto.plus(b.metodePph ? b.brutoPajak : D(b.gajiPokok).plus(b.tunjangan));`

```text
baris lama tanpa rincian: bruto = gaji pokok + tunjangan
```

### honorInhouseTertunda

Pada `export async function honorInhouseTertunda(klien: Klien, perusahaanId: string, bulan: string, karyawanIds?: st`

```text
Baris honor event karyawan INHOUSE yang sudah disetujui dan belum dilunasi lewat gaji, bertanggal sampai akhir bulan.
```

### IsianGaji > alpa

Pada `alpa?: number;`

```text
Hari kerja kantor tidak hadir tanpa keterangan, diisi SDM
```

### IsianGaji > catatanAlpa

Pada `catatanAlpa?: string | null;`

```text
Alasan alpa, wajib bila alpa > 0
```

### siapkanGajiBulanan

Pada `export async function siapkanGajiBulanan(klien: Klien, perusahaanId: string, bulan: string, isian?: IsianGaji[`

```text
Baris gaji bulanan. Tanpa isian: semua karyawan aktif perusahaan itu yang punya komponen gaji berlaku atau honor
inhouse tertunda, dengan isian bawaan (alpa 0, bulan terakhir = Desember). Dengan isian: hanya
karyawan di isian, dengan nilai isian. Galat bila isian tidak sah (kasbon melebihi saldo, karyawan tanpa komponen).
```

### tanggalWib

Pada `const tanggalWib = (d: Date) => new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 10);`

```text
---------- Honor Event ----------
```

### hariAcara

Pada `export function hariAcara(mulai: Date | null, selesai: Date | null): number {`

```text
Jumlah hari kalender WIB acara (mulai sampai selesai), paling sedikit 1.
```

### siapkanHonorEvent

Pada `export async function siapkanHonorEvent(klien: Klien, proyekId: string, isian?: IsianHonor[], untukPenggajianI`

```text
Bahan Honor Event satu proyek: rekap kehadiran yang belum dipakai (tidak diganti, belum masuk dokumen) dari semua
acara absen yang tertaut ke proyek itu. Satu baris per crew (gabungan semua acara). Hari kerja bawaan: hari kapten
untuk kapten, jumlah hari kalender acara yang diikuti untuk crew (rekap tidak memuat tanggal per sesi). Tanggal
bawaan = tanggal selesai acara terakhir (WIB), paling lambat hari ini; bulanAcara = bulan tanggal itu, dan tanggal
dokumen wajib di bulan itu (temuan tinjau T2 no. 6). Tarif PPh dibaca per tanggal dokumen, bukan per hari ini.

Honor selalu dibukukan di DPRO (keputusan user sesudah tahap 2 no. 1), jadi crew wajib karyawan DPRO walau proyeknya
milik perusahaan lain.
```

## src/lib/penggajianTarif.ts

### TABEL_PPH

Pada `export const TABEL_PPH = ["TER_A", "TER_B", "TER_C", "TER_HARIAN", "PASAL17"] as const;`

```text
Pembaca tabel tarif PPh 21 dari basis data (LapisanTarifPph, ParameterPph21). Versi yang dipakai di tanggal T = baris
dengan berlakuMulai <= T yang paling akhir, per tabel atau per kunci parameter. Versi baru dibuat Owner lewat halaman
Pengaturan, Tarif PPh 21 (src/lib/aksi/tarifPph.ts). Tabel TarifBpjs tidak dibaca: D'Production tanpa BPJS.
```

### akhirBulan

Pada `export function akhirBulan(bulan: string): Date {`

```text
Hari terakhir bulan "YYYY-MM" (tanggal acuan tarif untuk gaji bulan itu).
```

## src/lib/sdm.ts

### UTAMA

Pada `const UTAMA = "utama";`

```text
Sama dengan PERUSAHAAN_UTAMA di perusahaan.ts; disalin supaya berkas ini tidak memuat modul sesi (D1 §3.1).
```

### kunciPeriodeGaji

Pada `export function kunciPeriodeGaji(perusahaanId: string, bulan: string): string {`

```text
Kunci unik Penggajian.periode (D1 §2.4.3, §8.2, F20): perusahaan utama = "YYYY-MM" (sama dengan bulan, perilaku
lama), perusahaan lain = "YYYY-MM@<perusahaanId>". Kode baru membaca kolom `bulan`, bukan kunci ini. Diekspor ulang
dari perusahaan.ts.
```

### AkunRingkas

Pada `type AkunRingkas = { id: string; kode: string; nama: string };`

```text
Siklus SDM: akun bawaan penggajian. Prioritas: Pemetaan tambahan (kunci di bawah), kalau belum diatur jatuh ke akun
standar Bagan Akun EO/WO (lihat BAGAN-AKUN.md):
  bebanGaji 5-2100 Gaji Pokok · bebanTunjangan 5-2500 BPJS & Tunjangan · bebanBonus 5-2400 THR & Bonus ·
  bebanHonorEvent 5-1200 Biaya Langsung Event · hutangPph21 2-1310 · hutangUpah 2-1450 Hutang Gaji dan Upah ·
  piutangKasbon 1-1700 ·
  pendapatanPotonganGaji 4-9000 Pendapatan Lain-lain (potongan lain, mis. denda) ·
  hutangPotongan 2-1310 (kunci lama "hutangPotonganGaji"): hanya untuk potongan baris lama tanpa rincian.
D'Production tidak memotong BPJS (keputusan user 2 Des 2026): akun 2-1460 Hutang BPJS dan beban iuran BPJS tidak
dipakai jurnal penggajian.
```

### wajibAkunGaji

Pada `export function wajibAkunGaji(gaji: AkunGajiBawaan, k: keyof AkunGajiBawaan): AkunRingkas {`

```text
Akun wajib ada; pesan galat menyebut kode standar dan kunci pemetaan tambahannya.
```

### sisaPotonganLama

Pada `export function sisaPotonganLama(b: { potongan: Desimal | number | string; pph21: Desimal | number | string; k`

```text
Sisa potongan tanpa rincian (baris lama, atau baris yang dibuat aksi lama dengan potongan bebas): potongan dikurangi
PPh 21, kasbon, dan potongan lain. Untuk baris berincian hasilnya 0.
```

### sisi

Pada `function sisi(akunId: string, nilai: Desimal, kredit: boolean, keterangan: string): BarisJ {`

```text
Nilai positif ke sisi yang diminta, negatif dibalik ke sisi seberang (PPh lebih potong di bulan terakhir).
```

### susunJurnalPenggajian

Pada `export async function susunJurnalPenggajian(tx: Tx, penggajianId: string) {`

```text
Jurnal satu dokumen Penggajian yang SUDAH tersimpan, dicatat saat dibuat (persetujuan mati) atau saat DISETUJUI.

Gaji bulanan (GJ):
  Dr Beban Gaji Pokok per akun karyawan (gaji pokok - potongan absen) · Dr Beban Tunjangan · Dr Beban Bonus ·
  Dr Hutang Gaji dan Upah (upah event karyawan inhouse yang sudah diakui Honor Event di bulan event)
  Cr Hutang PPh 21 · Cr 1-1700 (kasbon) · Cr Pendapatan Lain-lain
  (potongan lain) · Cr Hutang Potongan Gaji (hanya sisa potongan lama tanpa rincian) · Cr Kas-Bank (diterima).
Honor Event (GJ, selalu di DPRO, bertanda proyek bila proyek milik DPRO): Dr 5-1200 Biaya Langsung Event (bruto) / Cr Hutang PPh 21 / Cr 1-1700 (kasbon) /
  Cr Hutang Gaji dan Upah (yang diterima; crew lepas dilunasi lewat kas, karyawan inhouse lewat gaji bulanan).
```

### periksaAkunJurnalPenggajian

Pada `export async function periksaAkunJurnalPenggajian(tx: Tx, penggajianId: string) {`

```text
Periksa akun jurnal dokumen sebelum disimpan sebagai draf: akun rinci dan milik perusahaan dokumen (D1 §3.4).
```

### proyekJurnal

Pada `async function proyekJurnal(tx: Tx, g: { proyekId: string | null; perusahaanId: string }) {`

```text
Dimensi proyek jurnal gaji atau honor. Honor Event selalu dibukukan di DPRO (keputusan user sesudah tahap 2 no. 1),
tanpa jurnal antar perusahaan; proyek perusahaan lain hanya disimpan sebagai rujukan di dokumen (Penggajian.proyekId),
jadi jurnal hanya bertanda proyek bila proyeknya milik perusahaan dokumen.
```

### catatJurnalPenggajian > jurnal

Pada `{ tanggal: g.tanggal, proyekId: await proyekJurnal(tx, g), ...opsi, perusahaanId: g.perusahaanId },`

```text
jurnal gaji selalu milik perusahaan penggajian (D1 §4.1), apa pun isi opsi
```

### nilaiPelunasanHonor

Pada `export function nilaiPelunasanHonor(baris: { jenisKaryawan: string | null; diterima: Desimal | number | string`

```text
Bagian honor yang dilunasi lewat kas: baris crew lepas (karyawan inhouse dilunasi lewat gaji bulanan).
```

### catatJurnalPelunasanHonor

Pada `export async function catatJurnalPelunasanHonor(tx: Tx, penggajianId: string, akunKasId: string, tanggal: Date`

```text
Jurnal pelunasan Honor Event lewat kas: Dr Hutang Gaji dan Upah / Cr Kas-Bank, bertanda proyek bila proyek milik DPRO.
```

### ringkasanPenggajian

Pada `export function ringkasanPenggajian(g: {`

```text
Keterangan log aktivitas untuk satu dokumen Penggajian (dipakai saat dibuat maupun saat disetujui).
```

### daftarKaryawanAktif

Pada `export async function daftarKaryawanAktif(klien: Klien = db, perusahaanId?: string | null) {`

```text
Karyawan aktif untuk formulir Proses Gaji, dengan komponen gaji bawaan dari data induk. `perusahaanId` diisi: hanya
karyawan perusahaan itu. Kosong: semua (perilaku lama).
```
