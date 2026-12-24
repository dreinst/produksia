# Catatan kode: skrip uji akuntansi

## skrip/banding-laporan-proyek.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil fungsi laporan di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### keluaran

Pada `const keluaran = process.argv[2];`

```text
Potret angka semua laporan proyek dan neraca ke satu berkas JSON, untuk dibandingkan sebelum dan sesudah migrasi
dimensi proyek per baris jurnal (tahap 3). Hanya memanggil fungsi laporan yang tanda tangannya sama di kedua versi
kode, jadi skrip yang sama dijalankan di kode lama (membaca Jurnal.proyekId) dan kode baru (membaca
BarisJurnal.proyekId), lalu kedua berkas dibandingkan dengan diff.

Pakai: npx tsx skrip/banding-laporan-proyek.ts <berkas-keluaran.json>
Hanya membaca basis data dari DATABASE_URL.
```

### rapikan

Pada `function rapikan(x: unknown): unknown {`

```text
Desimal jadi teks dua angka, tanggal jadi ISO, kunci objek diurutkan, supaya diff stabil.
```

### rapikan > bernomor

Pada `const bernomor = isi.every((e) => e && typeof e === "object" && !Array.isArray(e) && typeof (e as Record<strin`

```text
daftar dokumen/jurnal diurutkan menurut nomor supaya perbedaan urutan kueri tidak terbaca sebagai perbedaan angka
```

## skrip/periksa-target-laporan.ts

### Berkas

```text
Mencocokkan angka Target & Forecast dengan laporan resmi di basis data yang sedang dipakai: laba bersih dengan Laba Rugi
akrual, laba proyek dengan Laba Rugi per proyek, saldo kas dengan Arus Kas dan jumlah langsung dari jurnal. Hanya
membaca. Pakai: npx tsx skrip/periksa-target-laporan.ts [tahun ...]
```

### cocokkanForecast

Pada `async function cocokkanForecast(lingkup: (string | null)[], kini: Date, cocok: (nama: string, a: { toString():`

```text
Forecast dihitung ulang seluruhnya di SQL, tanpa memakai fungsi aplikasi.
```

## skrip/uji-aset-tetap.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### jalankanAbaikanRedirect

Pada `async function jalankanAbaikanRedirect(label: string, fn: () => Promise<void>) {`

```text
Regresi penyusutan bulanan. Berjalan di perusahaan uji sendiri (UJI_PERUSAHAAN) supaya aset seed di perusahaan utama
tidak ikut menahan urutan periode. Periode dihitung dari hari ini, jadi uji tetap berlaku kapan pun dijalankan.
Yang diuji: tanggal jurnal = hari terakhir periode, periode berurutan per aset, tolak periode sebelum perolehan,
tolak periode sesudah periode berjalan, dan kunci tahun buku memakai tanggal periode (bukan hari ini).
```

### geser

Pada `function geser(p: string, n: number): string {`

```text
Geser "YYYY-MM" sebanyak n bulan.
```

### main > m0

Pada `const m0 = geser(berjalan, -2);`

```text
bulan perolehan aset uji
```

### main > tahunTutup

Pada `const tahunTutup = Number(m0.slice(0, 4)) - 1;`

```text
tahun buku yang ditutup sementara untuk uji kunci tahun
```

### main

Pada `` await jalankanAbaikanRedirect("aset lama", () => buatAsetTetap(formAset("AT-TEST-LAMA", `${tahunTutup}-12-10`) ``

```text
Aset lama diperoleh Desember tahun yang ditutup. Kode lama memeriksa tahun hari ini, jadi jurnal ini lolos.
```

Pada `await db.asetTetap.deleteMany({ where: { kode: "AT-TEST-LAMA" } });`

```text
aset lama tidak dipakai lagi (akan menahan urutan periode aset baru)
```

Pada `pastikan(!alamat.includes("belum disusutkan"), "satu aset tertinggal tidak menahan proses penyusutan");`

```text
di luar permintaan HTTP revalidatePath melempar lebih dulu, jadi yang diperiksa: proses tidak ditolak karena aset lambat
```

## skrip/uji-bagan-akun.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### main > cobaKode

Pada `const cobaKode = "5-9300";`

```text
Denda & Bunga Pajak: akun rinci daun, tidak dipakai data contoh
```

### main > bebanPokok

Pada `const bebanPokok = await db.akun.findUniqueOrThrow({ where: { kode: "5-1000" } });`

```text
kelompok
```

### main > bankKelompok

Pada `const bankKelompok = await db.akun.findUniqueOrThrow({ where: { kode: "1-1200" } });`

```text
kelompok
```

### main > pendapatanKelompok

Pada `const pendapatanKelompok = await db.akun.findUniqueOrThrow({ where: { kode: "4-1000" } });`

```text
kelompok
```

## skrip/uji-basis-kas.ts

### n

Pada `const n = (v: { toString(): string }) => Number(v);`

```text
Laba Rugi & Ringkasan Pendapatan basis kas: surplus kas operasi = arus kas operasi (metode langsung);
kas dari pelanggan (DP + pelunasan + kas masuk langsung) = pendapatan dialokasikan + PPN titipan;
kas masuk langsung ke pendapatan & kas keluar ke beban terbaca; prive/aset tetap tidak ikut; periode kosong nol.
```

## skrip/uji-buku-besar.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### main > kasBalance

Pada `const kasBalance = kasDebit - kasCredit;`

```text
ASET = debit normal
```

### main > journalIds

Pada `const journalIds = (`

```text
Hanya hapus jurnal yang dibuat SELAMA test ini (berdasarkan waktu), bukan berdasarkan keterangan —
keterangan "Setoran modal"/"Setor tunai" juga dipakai data seed dan pernah bikin cleanup salah sasaran.
```

## skrip/uji-diskon.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### n

Pada `const n = (v: { toString(): string }) => Number(v);`

```text
Diskon faktur penjualan (kontra-pendapatan) & omzet bruto:
faktur berdiskon → jurnal Dr Piutang (net) / Dr Diskon Penjualan / Cr Pendapatan (bruto); DPP = subtotal − diskon;
retur atas faktur berdiskon membalik diskon prorata; omzet Pajak & SPT tetap bruto (sebelum diskon);
diskon > subtotal ditolak; hapus dokumen membalik semuanya dan buku besar tetap sinkron.
```

## skrip/uji-jurnal-mitra.ts

### main

Pada `await harusDitolak("sisaModalMitra(db, ..., { kunci: true })", () => sisaModalMitra(db, mitra.id, { hanyaDiset`

```text
@ts-expect-error kunci: true hanya menerima tx dari db.$transaction, bukan klien db biasa
```

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### K

Pada `const K = "UJM";`

```text
Uji jurnal dan persetujuan dokumen mitra proyek (P33, D5 §3.10, §3.11, §4.1 sampai §4.6):
 1. BERKAS talanganMitra dan pembayaranMitra; data seed: periksaSinkron memuat hutangMitra nol dan cocok.
 2. Talangan diposting lewat BERKAS.posting: jurnal JU-TLM bersumber MITRA_PROYEK, milik perusahaan proyek
    (bukan utama), bertanda proyek, Dr beban / Cr 2-1700; posting ulang, perusahaan dokumen beda dari proyek, mitra
    proyek lain, dan akun Bagi Hasil sebagai beban talangan ditolak.
 3. Alur persetujuan lewat aksi bersama: ajukan (notifikasi ke pemegang talangan-mitra.setujui, bukan pengaju),
    setujui (jurnal, notifikasi hasil bertautan halaman dokumen P37), tolak.
 4. Pembayaran MODAL sampai sisa modal, sisa yang dipesan draf, MODAL melebihi sisa ditolak saat disetujui (P-56),
    LABA ke 5-1700, hak setujui pembayaran (ADMIN ditolak).
 5. hutangMitra sinkron per perusahaan dan gabungan; jurnal manual ke akun hutang mitra membuat selisih (digulung
    balik); akun hutang mitra belum ada atau jenisnya salah memberi pesan yang menyebut cara memperbaikinya.
 6. hapusDokumen jenis mitra: talangan yang sudah dikembalikan sebagai modal ditolak, pembayaran lalu talangan
    dihapus dan jurnalnya dibalik, log HAPUS bermodul bagi-hasil, hak hapus (KASIR dan ADMIN ditolak).
 7. sisaModalMitra dengan kunci ditolak tsc dan runtime untuk klien db biasa (tinjauan P33 R2).
 8. Serentak (tinjauan P33 R3): setujui pengembalian modal berpapasan dengan hapus talangan dasarnya (dua urutan), dan
    dua pengembalian atas sisa yang sama disetujui bersamaan. Kunci baris mitra membuat tepat satu yang lolos.
Data uji berawalan UJM, dibersihkan di awal dan akhir. periksaSinkron(db) seimbang dan sama di awal dan akhir.
```

### aksi

Pada `async function aksi(k: () => Promise<unknown>): Promise<string> {`

```text
Pembantu uji serentak (pola uji-kunci-persetujuan, tinjauan P33 R3): `selagiTerkunci` memegang kunci di transaksi
lain sampai `selagi` selesai, `tungguAntre` menunggu sampai n proses tertahan (langsung atau berantai) oleh pemegang.
```

### bersihkan

Pada `` for (const awal of [`TLM-${K}-`, `BYM-${K}-`]) { ``

```text
notifikasi dan log persetujuan atau hapus tetap ada sesudah dokumennya terhapus, jadi dicari lewat awalan nomor
```

### main

Pada `await db.talanganMitra.update({ where: { id: t1.id }, data: { statusPersetujuan: "DISETUJUI" } });`

```text
dokumen yang statusnya belum disetujui tidak dihitung invarian, jadi t1 dijadikan DISETUJUI seperti sesudah setujui
```

Pada `` pastikan(!s.hutangMitra.sinkron && s.hutangMitra.bukuBesar.isZero() && sama(s.hutangMitra.dokumen, 500_000), ` ``

```text
tinjauan P33 R1: tanpa akun sah buku besar dianggap 0, jadi dokumen disetujui bersaldo 500.000 membuat selisih
(sebelumnya kosong 0 = 0, sehingga kartu Integritas hijau tepat saat konfigurasi akun rusak)
```

Pada `for (const setujuiDulu of [true, false]) {`

```text
A. setujui MODAL 1.200.000 dan hapus talangan 500.000 yang menjadi dasarnya mengantre di kunci mitra, dua urutan
```

### main > [h1, h2]

Pada `return { janji: [j1, j2] };`

```text
dibungkus objek supaya selagiTerkunci tidak menunggu janji sebelum kunci dilepas
```

### main

Pada `for (let i = 0; i < 2; i++) {`

```text
B. dua pengembalian 1.000.000 atas sisa 1.500.000 disetujui bersamaan: tepat satu lolos
```

## skrip/uji-jurnal-penjualan.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### Tx

Pada `type Tx = Prisma.TransactionClient;`

```text
P21: akuntansi dokumen penjualan (D2 §4).
1. jurnal faktur dan retur tanpa fee dan frekuensi sama dengan rumus lama (baris, urutan, keterangan);
2. fee > 0 menambah satu baris akun fee (pemetaan tambahan atau akun pendapatan bawaan); contoh D2 §4.1;
3. akun fee yang bukan akun rinci Pendapatan atau berada di kelompok bukan omzet ditolak;
4. frekuensi 3 menghasilkan nilai pendapatan tiga kali lipat (faktur dan retur);
5. nomor cetak faktur dialokasikan saat posting persetujuan bila format aktif, tidak bila nonaktif atau manual,
   juga lewat setujuiDokumen sungguhan; P2002 nomor cetak diterjemahkan;
6. basis kas membagi kas uang muka dan pelunasan ke akun fee secara proporsional;
7. hapus faktur jalur id memulihkan sisa per baris pesanan dan baris SJ; hapus pesanan dan penawaran membuang
   rencana termin; hak hapus dan setujui;
8. persetujuan bersamaan (tinjauan P21 butir 1): dua setujui atas faktur atau kas masuk yang sama menghasilkan satu
   jurnal dan satu nomor cetak, setujui dan tolak bersamaan berakhir konsisten, ajukan ganda tercatat sekali;
9. basis kas memakai akun Pendapatan Penjualan untuk bagian fee bila pemetaan fee ditolak aturan jurnal faktur
   (bukan akun rinci Pendapatan, atau di kelompok Diskon Penjualan dan Pendapatan Lain-lain), lewat satu fungsi
   alasanAkunFeeTidakSah yang sama dengan akunFeeManajemen (tinjauan P21 butir 3 dan tinjauan perbaikan P21 butir 3);
10. hapus dan setujui serentak atas faktur dan kas masuk yang sama (temuan sampingan perbaikan P21): hasilnya selalu
   konsisten, tidak ada jurnal tanpa dokumen.
Bagian 1-6 dan 9 berjalan di transaksi yang selalu dibatalkan. Data bagian 5 (alur sungguhan), 7, 8, dan 10 dihapus di akhir,
pemetaan tambahan fee uji dipulihkan, dan periksaSinkron(db) sama dengan sebelum uji.
```

### dalamTransaksiBatal

Pada `async function dalamTransaksiBatal<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {`

```text
Menjalankan fn di transaksi yang selalu dibatalkan, lalu mengembalikan hasilnya.
```

### barisJurnal

Pada `async function barisJurnal(tx: Tx, jurnalId: string | null | undefined): Promise<string[]> {`

```text
Baris jurnal sebagai teks "kode|debit|kredit|keterangan" menurut urutan sisip.
```

### bersihkan

Pada `` await db.barisJurnal.deleteMany({ where: { jurnal: { keterangan: { contains: `${AWALAN}-` } } } }); ``

```text
jurnal tanpa dokumen (mis. jurnal kedua dari persetujuan ganda bila bagian 8 gagal) tetap dibersihkan
```

### main > feeAwal

Pada `const feeAwal = await db.pemetaanAkunTambahan.findUnique({ where: { kunci: KUNCI_AKUN_FEE } });`

```text
pemetaan tambahan fee yang mungkin sudah ada (mis. dibuat pemilik): disimpan lalu dipulihkan
```

### main > feeNolPetaRusak

Pada `const feeNolPetaRusak = await dalamTransaksiBatal(async (tx) => {`

```text
fee 0 tidak membaca pemetaan fee sama sekali: pemetaan rusak pun tidak menggagalkan faktur lama
```

### main > hasilPosting

Pada `await tx.formatNomor.update({ where: { perusahaanId_jenis: { perusahaanId: "utama", jenis: "faktur" } }, data:`

```text
format nonaktif: tidak ada nomor
```

### main > hasilPosting > lain

Pada `const lain = await tx.perusahaan.findFirst({ where: { id: { not: "utama" }, aktif: true }, select: { id: true `

```text
perusahaan lain tanpa format
```

### main > p2002

Pada `const p2002 = await galat(() =>`

```text
P2002 nomor cetak: dua faktur dengan nomor cetak sama di perusahaan sama
```

### main > kasir

Pada `const kasir = await db.pengguna.findUniqueOrThrow({ where: { namaPengguna: "kasir" } });`

```text
alur sungguhan: faktur MENUNGGU diajukan kasir, disetujui pemilik lewat setujuiDokumen
```

### main

Pada `` pastikan(kas.fee === "6086000.00", `basis kas: bagian fee = 6.086.000 (${kas.fee})`); ``

```text
UM 20.083.800 = 30%: fee 1.825.800; pelunasan 46.862.200 = 70%: fee 4.260.200; total fee 6.086.000 (1/11 kas)
```

### main > bobotKamar

Pada `const bobotKamar = D(48_750_000).mul(60_860_000).div(61_750_000);`

```text
bobot kamar = 48.750.000 (25 × 3 malam × 650.000) × (61.750.000 − 890.000) / 61.750.000; dibulatkan per dokumen
```

### main

Pada `await db.barisPesananPenjualan.update({ where: { id: r2.id }, data: { jumlahDifaktur: 2 } });`

```text
jalur lama (barisPesananId kosong): kode lama per barangId tetap berjalan
```

Pada `await db.barisPengiriman.deleteMany({ where: { pengirimanId: sj.id } });`

```text
rencana termin ikut terhapus bersama pesanan dan penawaran
```

Pada `for (const jenis of Object.keys(BERKAS) as JenisPersetujuan[]) {`

```text
kunci baris tiap jenis dokumen persetujuan berjalan (nama tabel benar); id fiktif tidak mengunci apa pun
```

### main > sesudahCommit

Pada `const sesudahCommit = async (k: () => Promise<unknown>) => {`

```text
dua aksi dijalankan serentak oleh pengguna yang sama (UJI_PENGGUNA berlaku untuk keduanya); galat revalidatePath
di luar HTTP terjadi sesudah transaksi selesai, jadi dianggap sukses seperti di jalankan()
```

### main

Pada `for (let i = 1; i <= 3; i++) {`

```text
setujui dan tolak serentak: hasil akhirnya selalu konsisten (disetujui berjurnal, atau ditolak tanpa jurnal dan nomor)
```

Pada `for (let i = 1; i <= 3; i++) {`

```text
Kas Masuk: ajukan ganda tercatat sekali, setujui ganda satu jurnal KM
```

### main > p2002Bersyarat

Pada `const p2002Bersyarat = await galat(() =>`

```text
P2002 nomor cetak lewat updateMany bersyarat (cara posting faktur menulis nomor) tetap diterjemahkan
```

### main > semuaAkun

Pada `const semuaAkun = await db.akun.findMany({ select: { id: true, kode: true, nama: true, jenis: true, kelompok: `

```text
satu aturan: alasanAkunFeeTidakSah memberi hasil yang sama dengan akunFeeManajemen untuk setiap calon akun
```

### main > hasil > pesanan

Pada `const pesanan = await tx.pesananPenjualan.create({`

```text
uang muka pesanan ber-fee tetap bisa dicatat walau pemetaan fee salah (jurnal UM tidak membaca akun fee)
```

### main

Pada `` pastikan(hasil.total === "20083800.00" && D(hasil.k4200).plus(hasil.bawaan).toFixed(2) === "20083800.00", `pem ``

```text
UM 30% dari total: seluruh 20.083.800 tetap pendapatan kas, termasuk bagian fee 1.825.800 di akun bawaan
```

### main > tungguAntre

Pada `const tungguAntre = async (pidPenahan: number, n: number) => {`

```text
Urutan dibuat pasti: transaksi penahan mengunci baris dokumen, aksi pertama dijalankan dan ditunggu sampai masuk
antrean kunci, baru aksi kedua, lalu penahan dilepas. Setujui lebih dulu: hapus menunggu, lalu membuang jurnal
hasil persetujuan bersama dokumennya. Hapus lebih dulu: setujui ditolak "tidak ditemukan". Tanpa kunci baris di
hapusDokumen, hapus membaca jurnalId lama (null) sebelum persetujuan selesai, sehingga jurnalnya tertinggal.
hanya sesi yang terhalang penahan (langsung atau berantai) yang dihitung, bukan kunci proses lain (tinjauan
perbaikan P22 butir 5)
```

## skrip/uji-jurnal-perusahaan.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil pustaka dan aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### KODE

Pada `const KODE = "UJIJP";`

```text
Uji jurnal wajib perusahaan (P11, D1 §4.1-§4.5, §4.11, D5 §2.5): catatJurnal menolak jurnal tanpa perusahaan dan
akun milik perusahaan lain (D1 §9.1 kasus 22), pembungkus G5 membaca perusahaan dokumen, posting persetujuan memakai
perusahaan dan pengaturan dokumen, aset (perolehan, penyusutan per perusahaan, pelepasan; kasus 9 dan 12), penilaian
kurs per perusahaan (kasus 13), jurnal gaji, stok awal, hapus transaksi antar perusahaan, kunci tahun buku untuk
semua perusahaan (bagian P11 dari kasus 29-30), akun standar baru, dan jasa flagship bersama. Data uji berkode UJIJP
dibuat lewat db atau aksi dan dihapus di awal dan di akhir; periksaSinkron(db) seimbang sebelum dan sesudah.
```

### PERIODE_GAJI

Pada `const PERIODE_GAJI = "2017-10";`

```text
bulan lampau yang tidak dipakai suite lain
```

### TAHUN_TUTUP_UJI

Pada `const TAHUN_TUTUP_UJI = 2001;`

```text
tahun tanpa data, hanya untuk menguji kunci tahun buku
```

### dengan

Pada `async function dengan<T>(isian: { perusahaan?: string; peran?: string }, fn: () => Promise<T>): Promise<T> {`

```text
Menjalankan fn dengan UJI_PERUSAHAAN (dan opsional UJI_PERAN) sementara; "semua" = gabungan.
```

### bulanBerikut

Pada `function bulanBerikut(p: string): string {`

```text
"YYYY-MM" bulan sesudah p.
```

### susulPenyusutanUtama

Pada `async function susulPenyusutanUtama(sampai: string): Promise<string[]> {`

```text
Menyusulkan penyusutan aset perusahaan utama yang tertinggal sampai sebelum `sampai`, supaya penyusutan gabungan di
periode `sampai` tidak ditolak aturan urutan periode. Mengembalikan id jurnal susulan urut dibuat.
```

### dalamTxBatal

Pada `async function dalamTxBatal<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {`

```text
Menjalankan fn di dalam transaksi lalu membatalkannya; mengembalikan hasil fn (data uji tidak tersimpan).
```

### isoLokal

Pada `` const isoLokal = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getD ``

```text
Tanggal lokal YYYY-MM-DD (bukan UTC).
```

### hapusJurnalLangsung

Pada `async function hapusJurnalLangsung(jurnalIds: string[]) {`

```text
Hapus jurnal langsung beserta barisnya (hanya jurnal buatan uji ini).
```

### neracaJurnal

Pada `async function neracaJurnal(perusahaanId: string) {`

```text
Jumlah debit dan kredit semua jurnal satu perusahaan.
```

### main > tanggalPerolehanUji

Pada `const tanggalPerolehanUji = isoLokal(new Date(hariIni.getTime() - 10 * 24 * 60 * 60 * 1000));`

```text
aset diperoleh 10 hari lalu dan dilepas hari ini, jadi tidak pernah bertanggal di masa depan
```

### main > hasil

Pada `await tx.akun.update({ where: { kode: "1-1750" }, data: { jenis: "BEBAN" } });`

```text
akun pengguna yang kebetulan memakai kode standar: 1-1750 dijadikan BEBAN, 2-1550 diberi pemilik
```

### main

Pada `aturPersetujuan(true);`

```text
posting aset lewat alur persetujuan
```

### main > periodePny

Pada `const periodePny = tanggalPerolehanUji.slice(0, 7);`

```text
penyusutan: periode = bulan perolehan aset uji. Penyusutan wajib berurutan per aset dan tidak melewati periode
berjalan, jadi aset seed perusahaan utama disusulkan dulu sampai bulan sebelumnya (jurnal susulan dihapus lagi).
```

### main

Pada `await harusDitolak("pelepasan aset perusahaan uji dengan akun laba rugi milik utama", () => lepasAset(formulir`

```text
pelepasan mewarisi perusahaan aset
```

Pada `aturPersetujuan(true);`

```text
tinjauan P11 butir 1: saat persetujuan menyala, draf dan jurnal saat disetujui juga milik pemilik barang
```

## skrip/uji-keuangan-proyek.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### K

Pada `const K = "KPU";`

```text
Uji mitra, bagi hasil, dan ringkasan keuangan proyek (P35, D5 §9.1). Bagian A fungsi murni bagi hasil (A1 sampai A7,
ditunda dari P34). Bagian B alur basis data: B0 persiapan, B1 tampilan proyek, B2 validasi proyek lewat data induk,
B3 tanda pembatasan berkas di data /proyek, B6 dan B7 ringkasan, realisasi, dan ember kategori, B10 mitra, B11
talangan, B12 contoh B, B13 pembayaran (termasuk dua pengembalian modal serentak saat buat), B14 urutan hapus, B15
persetujuan, B16 bawaan hak, B17 hitungan modul, B18 daftar keuangan per perusahaan, B21 log, B22 bersih-bersih, dan
uji serentak pola E (KONTRAK-TAMBAHAN, urutan kunci keuangan proyek). B4, B5, B8, B9, B19 ada di uji-anggaran-proyek
(P34); B20 (data laporan PDF) milik paket PDF laporan keuangan proyek.
Data uji berawalan KPU. Kategori dan pemetaan dipulihkan seperti awal, log dan notifikasi uji dibuang, dan
periksaSinkron sama di awal dan akhir. Tidak ada baris HakAksesPeran yang dibuat.
```

### pegangProyekTulisMitra

Pada `async function pegangProyekTulisMitra<T>(proyekId: string, mitraId: string, tulisDulu: boolean, selagi: (pid: `

```text
Transaksi X memegang kunci baris proyek (kunciBarisProyek) lalu menulis baris mitra, pola E tinjauan P33 S1.
`tulisDulu`: mitra ditulis sebelum tahanan dilepas (X memegang proyek dan mitra), selain itu sesudahnya.
```

### bagianA

Pada `function bagianA() {`

```text
---------- Bagian A: fungsi murni ----------
```

### bagianA > tanpaTalangan

Pada `const tanpaTalangan = hitungBagiHasil({ marginRencana: D(0), marginKas: D(500), diterima: D(0), aktual: D(-500`

```text
tinjauan P35 R1: biaya aktual negatif tanpa talangan tidak memicu peringatan talangan; dengan talangan tetap muncul
```

### bersihkanDokumen

Pada `async function bersihkanDokumen(): Promise<string[]> {`

```text
---------- Bersih-bersih ----------
```

Pada `for (const j of await db.jurnal.findMany({ where: { sumber: { in: ["KAS_MASUK", "KAS_KELUAR"] }, baris: { some`

```text
kas keluar dengan persetujuan mati langsung menjadi jurnal KAS_KELUAR tanpa DokumenKas
```

### main > serentak

Pada `const serentak = await Promise.all([aksi(() => buatPembayaranMitra(prj2.id, isiBayar({ jumlah: 1_500_000 }))),`

```text
dua pengembalian serentak atas sisa 2.000.000: kunci baris mitra di transaksi buat membuat tepat satu yang lolos
```

### main > rinciBagi

Pada `const rinciBagi = await rincianRealisasi(db, prj2.id, { denganBagiHasil: true });`

```text
R4: tanpa bagi-hasil.lihat baris bagi laba per mitra dibuang, jumlahnya hanya sebagai keterangan "termasuk bagi laba"
```

### main > rinciSatu

Pada `const rinciSatu = await rincianRealisasi(db, prj2.id, { denganBagiHasil: true, batas: 1 });`

```text
R6: penanda terpotong
```

### main

Pada `aturPersetujuan(true);`

```text
perusahaan proyek diarsipkan: buat ditolak (pastikanPerusahaanAktif), dan draf lama tidak bisa disetujui (R2)
```

### main > bebanUtama

Pada `` const bebanUtama = await db.akun.create({ data: { kode: `${K}-BUT`, nama: "Beban Uji Milik Utama", jenis: "BEB ``

```text
akun milik perusahaan lain dan tahun tertutup
```

### main

Pada `await jalankan("talangan A 1.000 berlampiran", () => buatTalanganMitra(prj2.id, isiTalangan({ mitraId: mA.id, `

```text
jumlah lampiran di rincian realisasi: talangan berlampiran terlihat 1 oleh PEMILIK dan ADMIN, 0 bagi ADMIN sesudah
proyek dibatasi, PEMILIK (akses penuh) tetap 1
```

Pada `for (let i = 0; i < 4; i++) {`

```text
hapus mitra berbarengan dengan buat talangan atas mitra itu: tanpa deadlock, tepat satu yang lolos
```

Pada `{`

```text
butir termin ditagih lewat aksi P25 masuk "ditagih" ringkasan (PAKET P35 uji_baru), dan keluar lagi saat dibatalkan
```

### main > p1

Pada `const p1 = await modalE();`

```text
E1: X memegang proyek; setujui (kunci mitra, sisipan jurnal ber-proyekId) tidak boleh tertahan; X lalu menulis mitra
```

### main > p2

Pada `const p2 = await modalE();`

```text
E2: X memegang proyek dan sudah menulis mitra; setujui menunggu kunci mitra lalu selesai sesudah X
```

### main

Pada `for (let i = 0; i < 3; i++) {`

```text
E3: aksi sungguhan ubahMitraProyek (proyek lalu mitra) berbarengan dengan setujui MODAL
```

### main > lepas

Pada `let lepas!: () => void;`

```text
posting dokumen mitra memegang kunci mitra lalu menyisipkan jurnal ber-proyekId (FOR KEY SHARE Proyek). Hapus
proyek yang berjalan di tengahnya harus langsung ditolak dengan pesan jelas, tanpa menunggu kunci mitra dan
tanpa deadlock. Kode lama (DELETE langsung) menunggu kunci mitra lewat cascade lalu bertemu siklus ini.
```

### main > hasilSerentak

Pada `const hasilSerentak = { talangan: 0, hapus: 0 };`

```text
pola skrip peninjau P35 (tinjau35b): buat talangan mitra dan hapus proyek serentak atas proyek bermitra tanpa
dokumen. Mitra ikut terhapus (CASCADE), jadi hasil yang sah ada dua: talangan tersimpan dan hapus ditolak, atau
proyek terhapus dan talangan ditolak "Mitra tidak ditemukan". Tidak boleh ada deadlock atau galat mentah.
Kode lama (DELETE langsung) menunggu kunci mitra lewat cascade sehingga sebagian putaran berakhir deadlock.
```

### main

Pada `for (const t of await db.talanganMitra.findMany({ where: { proyekId: prjD.id }, select: { id: true, nomor: tru`

```text
talangan uji dibuang lagi supaya angka hutang mitra perusahaan kedua di B18 tetap
```

Pada `{`

```text
hapus proyek selagi baris mitranya dikunci transaksi lain (jalur dokumen mitra sebelum menyisipkan dokumen):
tidak menunggu kunci itu, langsung ditolak, dan transaksi lawannya tetap selesai
```

Pada `{`

```text
tinjauan P37 R3 (1), diubah sesudah tinjauan P44 S1: pra-kunci pesanan dan penawaran kembali FOR UPDATE, karena
FOR NO KEY UPDATE membentuk kebuntuan dengan buatPengiriman (diuji di blok berikutnya). Hapus proyek selagi
sisipan anak pesanan belum selesai kini menunggu sisipan itu, lalu selesai (pesanan dikosongkan proyeknya), atau
ditolak "Proyek masih dipakai" bila menunggu melewati batas waktu transaksi. Sisipan anaknya tetap tersimpan.
```

Pada `{`

```text
tinjauan P44 S1: urutan kunci buatPengiriman (sisip SJ mengambil KEY SHARE pesanan, tandaiProyek mengambil KEY
SHARE Proyek, lalu status pesanan diubah) dengan hapus proyek di antara langkah 2 dan 3. Dengan FOR NO KEY UPDATE
keduanya buntu (40P01 lewat P2010). Dengan FOR UPDATE, hapus menunggu SJ lalu selesai; bila tetap gagal karena
kebuntuan atau batas waktu, pesannya harus "Proyek masih dipakai". SJ selalu selesai.
```

Pada `await new Promise((r) => setTimeout(r, 800));`

```text
beri waktu hapus mengambil kunci yang bisa ia ambil dan mulai menunggu sebelum SJ melanjutkan
```

Pada `{`

```text
tinjauan P37 R3 (2): hapus yang menunggu kunci jalur lain melewati batas transaksi interaktif (5 detik, P2028)
diterjemahkan menjadi "Proyek masih dipakai", bukan pesan galat umum. Lawannya memegang pesanan FOR SHARE seperti
sinkron anggaran, yang tetap diserialkan dengan hapus. Proyek dan pesanan tidak berubah.
```

Pada `{`

```text
berkas proyek (FK RESTRICT, D7 §3.3.7 no. 5) tetap menahan hapus, termasuk berkas di Sampah
```

### main > prjH

Pada `` const prjH = await db.proyek.create({ data: { kode: `PRJ-${K}-HPS`, nama: "Event Uji Hapus", perusahaanId: P2  ``

```text
regresi perilaku main: proyek dengan jurnal, baris anggaran, dan konten (tanpa dokumen mitra dan berkas) tetap
terhapus. Jurnal dan konten kehilangan proyekId (SET NULL), baris anggaran ikut terhapus (CASCADE).
```

## skrip/uji-laporan-keuangan-proyek.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server dan route handler di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### K

Pada `const K = "LKP";`

```text
Uji PDF laporan keuangan proyek (P38, D5 §6.4, §6.5, §9.1 B20):
 1. Data laporan sama dengan ringkasan halaman; B20: tanpa bagi-hasil.lihat bagian bagi hasil, pembayaran ke mitra,
    dan baris bagi laba tidak ada (jumlahnya hanya di keterangan), dengan hak itu ada; dokumen pendapatan disaring hak
    lihat per jenis.
 2. PDF diawali %PDF dan diakhiri %%EOF, isi teks lewat Perekam (judul bagian, angka, kaki halaman, penanda terpotong).
 3. Nama berkas.
 4. Rute GET /cetak/proyek/[id]/keuangan: PEMILIK 200 inline tanpa log, unduh attachment dengan satu log CETAK,
    KASIR dan GUDANG 403, proyek tidak ada 404.
 5. Simpan ke berkas: Berkas laporan-keuangan-proyek bertag DOKUMEN di folder KEUANGAN, isi %PDF, log UNGGAH dan
    CETAK; GUDANG, pengguna tanpa hak lihat, dan pengguna tanpa hak unggah ditolak; simpan kedua menjadi riwayat.
 5b. Versi lampiran (perbaikan tinjauan P45 T2): berkas yang disimpan PEMILIK tidak memuat bagi hasil, pembayaran ke
    mitra, baris bagi laba, maupun daftar dokumen pendapatan. Penanda terpotong menyebut baris tercetak (P45 R1).
Data uji berawalan LKP; berkas uji dihapus permanen, log dan notifikasi uji dibuang, periksaSinkron sama di awal dan
akhir. Tidak ada baris HakAksesPeran yang dibuat: pengguna tanpa hak tertentu dibentuk langsung sebagai PenggunaSesi.
```

### main

Pada `pastikan(pdfSah(p3.isi) && p3.halaman >= 3 && p3.teks.includes("Menampilkan 120 baris biaya terbaru") && p3.te`

```text
perbaikan tinjauan P45 R1: penanda dan baris total menyebut jumlah baris yang benar-benar tercetak (120), bukan batas
```

### main > lampiran

Pada `const lampiran = (await dataLaporanKeuanganLampiran(db, prj.id, pemilik))!;`

```text
berkas tersimpan dibaca setiap pemegang anggaran-proyek.lihat, jadi isinya versi hak minimum apa pun hak penyimpannya
```

## skrip/uji-laporan-perusahaan.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi, pustaka, dan halaman beranda di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### KODE

Pada `const KODE = "UJILP";`

```text
Uji laporan per perusahaan dan konsistensi perusahaan (P14, D1 §4.6, §4.8, §4.9, §9.1 kasus 24 sampai 28).
Data perusahaan uji UJILP dibuat lewat aksi P13 (penyesuaian, pembelian, kas, jurnal manual, prive) dan jurnal
langsung, ditambah pesanan dan faktur jasa yang dibuat lewat aksi penjualan lama (masih di utama sampai P23) lalu
dipindah ke perusahaan uji beserta jurnalnya. Diuji:
- kasus 24: Neraca, Arus Kas, dan Σ debit = Σ kredit seimbang per perusahaan;
- kasus 25: saldo setiap akun gabungan = jumlah per perusahaan;
- setiap fungsi laporan: gabungan = jumlah per perusahaan, tanpa opsi = opsi kosong, angka utama tidak berubah oleh
  data perusahaan lain, dan angka perusahaan uji sesuai data;
- kasus 26 dan 27: periksaSinkron perusahaan uji cocok dan utama tidak berubah;
- kasus 28: periksaKonsistensiPerusahaan nol pada data bersih, dan setiap kode menemukan pelanggaran yang dibuat
  sengaja di transaksi yang dibatalkan;
- kartu Integritas beranda: butir konsistensi hanya di gabungan, ikut merah bila ada pelanggaran.
Data uji dihapus di awal dan akhir (juga saat galat); periksaSinkron(db) sama dengan sebelum uji.
```

### nomorLog

Pada `const nomorLog: string[] = [];`

```text
Nomor dokumen yang dibuat atau dihapus selama uji; lognya dibersihkan di akhir.
```

### dengan

Pada `async function dengan<T>(isian: { perusahaan?: string; peran?: string }, fn: () => Promise<T>): Promise<T> {`

```text
Menjalankan fn dengan UJI_PERUSAHAAN dan UJI_PERAN sementara; "semua" = gabungan.
```

### dalamTxBatal

Pada `async function dalamTxBatal<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {`

```text
Menjalankan fn di dalam transaksi lalu membatalkannya; mengembalikan hasil fn (perubahan tidak tersimpan).
```

### render

Pada `async function render(node: ReactNode): Promise<string> {`

```text
Menjalankan komponen server (termasuk async) secara rekursif dan mengumpulkan teksnya.
```

### semuaLaporan

Pada `async function semuaLaporan(perusahaanId: string | undefined, periode: ReturnType<typeof bacaPeriode>) {`

```text
Hasil semua fungsi laporan untuk satu lingkup (undefined = tanpa argumen perusahaan, perilaku lama).
```

### angkaPokok

Pada `function angkaPokok(l: Laporan): Record<string, Desimal> {`

```text
Angka pokok tiap laporan, untuk penjumlahan per perusahaan.
```

### main

Pada `await jalankan("PSJ jasa 1.000.000", () => buatPesanan(formulir({ pelangganId: pelanggan.id, baris: [{ barangI`

```text
penjualan masih lewat aksi lama (P23): dibuat di utama dengan jasa bersama, lalu dipindah ke perusahaan uji bersama jurnalnya
```

Pada `pastikan(sama(lapU.prive.total, 75_000) && lapU.prive.rincian.length === 1 && lapU.prive.perPemilik[0]?.pemili`

```text
angka perusahaan uji
```

Pada `pastikan(sinkronU.persediaan.bukuBesar.equals(D(280_000)) && sinkronU.hutang.dokumen.equals(D(fb.total).minus(`

```text
nilai stok dokumen memakai harga rata-rata 2 desimal (30 @ 9.333,33), jadi yang tepat 280.000 adalah buku besarnya
```

Pada `await cekPelanggaran("draf KM perusahaan uji dengan akun lawan milik utama", { AKUN_DOKUMEN: 1 }, async (tx) =`

```text
tinjauan P14 R4: akun di kepala dokumen, termasuk draf yang belum berjurnal
```

### main > ditolakDb

Pada `let ditolakDb = "";`

```text
tahap 3: proyek perusahaan lain di jurnal sekarang ditolak trigger DB (jurnal_proyek_sah, baris_jurnal_proyek_sah)
```

### main > barisJu

Pada `` const barisJu = await db.barisJurnal.count({ where: { jurnal: { keterangan: `${KODE} JU` } } }); ``

```text
pemeriksa Integritas tetap menangkap data lama yang melanggar: trigger dimatikan di dalam transaksi yang dibatalkan
```

## skrip/uji-mata-uang.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### KODE_UJI

Pada `const KODE_UJI = "UJD";`

```text
Uji akuntansi multi mata uang.

Aturan yang diperiksa:
  - IDR adalah mata uang fungsional: SELURUH baris jurnal tetap rupiah, tidak ada baris mata uang asing
  - faktur mata uang asing menyimpan mataUangId + kurs (snapshot) + nilaiAsli (nilai dalam mata uang itu)
  - baris jurnalnya membawa jejak mataUangAsliId/kursAsli/nilaiAsli, nilainya = nilai rupiah / kurs
  - kurs baru yang dimasukkan belakangan TIDAK mengubah jurnal yang sudah tercatat
  - penilaian kembali (revaluasi) mencatat satu jurnal JU-SK yang seimbang dan idempoten
  - transaksi memakai mata uang yang kursnya belum ada ditolak dengan pesan jelas
```

Pada `const KODE_UJI = "UJD";`

```text
kode ISO 4217 palsu khusus uji, supaya tidak mengganggu daftar sungguhan
```

### bersihkanSisaUji > fakturUji

Pada `const fakturUji = await db.fakturPenjualan.findMany({ where: { pelanggan: { kode: "CUST-MU" } }, select: { jur`

```text
Jurnal yang harus ikut dibuang: jurnal penilaian kurs + jurnal faktur milik pelanggan uji
```

### iso

Pada `` const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate() ``

```text
Tanggal lokal, BUKAN toISOString() (UTC): server mengartikan string tanggal formulir
di zona waktu lokal (`new Date(\`${nilai}T00:00:00\`)`, lihat src/lib/aksi/dataInduk.ts
& sejenisnya). Antara tengah malam UTC dan tengah malam WIB (00:00-07:00 WIB), toISOString()
melaporkan tanggal KEMARIN padahal dokumen yang baru dibuat sudah bertanggal HARI INI secara
lokal, jadi revaluasi kurs salah menganggap dokumen itu "di masa depan" dan mengabaikannya.
```

### main > akunSelisihKurs

Pada `const akunSelisihKurs = await db.akun.create({ data: { kode: "MU-SELISIHKURS", nama: "Selisih Kurs Uji", jenis`

```text
Akun Selisih Kurs + pemetaannya
```

### main

Pada `await jalankan("jalankan penilaian kembali", () => jalankanPenilaianKurs(formulir({ tanggal: iso(mulaiUji) }))`

```text
Aksi servernya dipanggil lewat `jalankan` karena revalidatePath hanya jalan di dalam permintaan HTTP;
hasilnya diperiksa dari basis data (transaksinya sudah commit sebelum revalidatePath).
```

## skrip/uji-nilai-baris.ts

### bagianPerbaikanTinjauan

Pada `subtotalDokumen({ total: 111, diskon: 0, fee: 0, dpp: 100 });`

```text
@ts-expect-error kepala faktur (punya dpp) tidak boleh masuk subtotalDokumen
```

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil pustaka di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### NOL

Pada `const NOL = D(0);`

```text
Uji pustaka dokumen penjualan (P20, D2 §9.2 uji-nilai-baris kasus 3 sampai 8 dan 11; kasus 1, 2, 9, 10 ada di
uji-pustaka-bersama P08):
- angka contoh D'Pro (proposal 12 baris, invoice ber-fee) dan HKA (Nawasena, Evoked, standar) lewat bacaBarisDokumen,
  ringkasanDokumen, dan ringkasanFaktur; penolakan diskon dan fee; prorata fee dan diskon nominal antar faktur;
  rencana termin; uraiTeksBerbutir;
- pembantu lain P20: baca baris (baris bebas, mode STANDAR dan EVENT, batas), teks dokumen dan warisan, enum, tanggal,
  jalur ID dan jalur lama faktur dan retur, nilai retur ber-fee, daftar putih tampilan, kolom konversi, seksi;
- pratinjau klien (hitungDokumenKlien) sama dengan server; berkas klien tanpa impor; akuntansi.ts tidak mengimpor
  dokumenPenjualan.ts (L1);
- fungsi berbasis data (Barang JASA-LAIN, kop surat, batas dan progres termin, log penjualan) di transaksi yang
  selalu dibatalkan, jadi suite ini tidak meninggalkan data.
```

### Batal

Pada `class Batal extends Error {}`

```text
Penanda pembatalan transaksi uji.
```

### diTransaksiBatal

Pada `async function diTransaksiBatal(fn: (tx: Parameters<Parameters<typeof db.$transaction>[0]>[0]) => Promise<void`

```text
Menjalankan fn di transaksi yang selalu dibatalkan di akhir.
```

### acak

Pada `function acak(benih: number) {`

```text
Generator angka acak berbenih (mulberry32), supaya uji acak bisa diulang.
```

### barisPesanan

Pada `function barisPesanan(id: string, barangId: string, jumlah: number, harga: number, lain: Partial<BarisPesananS`

```text
Baris pesanan sumber untuk pembantu faktur.
```

### main > proposal

Pada `const proposal = [`

```text
spec/10 §4.3: proposal 064/DPRO/P1/VIII/2026, 12 baris persis, baris 3 frekuensi 5
```

### main > nawasena

Pada `const nawasena = bacaBarisDokumen(`

```text
spec/02 §4 hanya memuat subtotal; rincian baris di bawah rekaan yang berjumlah sama (lihat P08 penyimpangan 3)
```

### main > rEvent

Pada `const rEvent = ringkasanDokumen({ subtotal: D(61_750_000), jenisDiskon: "NOMINAL", nilaiDiskon: D(890_000), je`

```text
angka uji-dokumen-event (D2 §4.1): sound 2 x 3 hari x 1.000.000, kamar 25 x 3 x 650.000, dokumentasi 7.000.000
```

### main > pesananSisaKecil

Pada `const pesananSisaKecil = { ...pesananFee, faktur: [{ fee: 7_000_000, diskon: 0 }] };`

```text
fee nominal tidak pernah melebihi sisa walau prorata lebih besar
```

### main > da

Pada `const da = bacaDiskonFaktur(formulir({ jenisDiskon: "PERSEN", nilaiDiskon: 10 }), sub1, pesananFee, ctx1);`

```text
bacaDiskonFaktur: jalur a, b, c dan pesan lama
```

### main > rencanaUji

Pada `const rencanaUji = [{ no: 1, jumlah: 3_000_000 }, { no: 2, jumlah: 7_000_000 }];`

```text
rencana [DP 3.000.000, Pelunasan 7.000.000]: DP bukan butir terakhir, jadi bruto = 3.000.000 + PPN
```

### main > hariIni

Pada `const hariIni = new Date("2026-11-11T05:00:00Z");`

```text
progres murni: termin 1 lunas, termin 2 ditagih, termin 3 lewat jatuh tempo; UM tanpa termin dan penerimaan faktur
```

### main > ganda

Pada `const ganda = siapkanBarisFaktur({ ...pesananLama, baris: [barisPesanan("p1", "brg-1", 1, 1), barisPesanan("p2`

```text
perbaikan tinjauan P23 S1: pesanan STANDAR berbarang ganda lewat jalur lama dibagi ke baris berbarang sama urut urutan lalu id
```

### main > returGanda

Pada `const returGanda = siapkanBarisRetur(fakturRetur, [], { jalur: "LAMA", baris: [{ barangId: "brg-g", jumlah: D(`

```text
perbaikan tinjauan P23 S1/R2: retur jalur lama barang ganda dijumlahkan per barang lalu dibagi ke baris faktur urut id
```

### main > rRetur

Pada `const rRetur = nilaiRetur({ dpp: 66_946_000, diskon: 890_000, fee: 6_086_000, ppnPersen: 0 }, [{ jumlah: 5, ha`

```text
uji-dokumen-event kasus 12: retur 5 kamar x 3 malam x 650.000 dari faktur subtotal 61.750.000, diskon 890.000, fee 6.086.000
```

### main > rnd

Pada `const rnd = acak(20_261_111);`

```text
Angka dokumen nyata: harga rupiah bulat, jumlah bulat atau setengah, frekuensi bulat. Harga bersen, frekuensi
pecahan, diskon, fee, PPN, dan termin acak ada di bagian 17 (perbaikan tinjauan P20 S3).
```

### galatDari

Pada `function galatDari(fn: () => unknown): string | null {`

```text
Pesan galat fungsi server, atau null bila lolos.
```

### sen2

Pada `const sen2 = (rnd: () => number, maks: number) => (Math.floor(rnd() * maks * 100) / 100).toFixed(2);`

```text
Angka acak dua desimal (teks) antara 0 dan maks.
```

### bagianPerbaikanTinjauan

Pada `async function bagianPerbaikanTinjauan(pelangganId: string, akunKasId: string, hariIni: Date) {`

```text
Bagian 17: perbaikan tinjauan P20 (S1 sampai S3, R1 sampai R6).
```

### bagianPerbaikanTinjauan > rencanaS1

Pada `const rencanaS1 = selesaikanRencana([{ label: "DP", mode: "PERSEN", nilai: 50 }, { label: "Pelunasan" }], D("2`

```text
contoh tinjauan: basis 20.000.001, rencana 50% lalu sisa, PPN 11%
```

### bagianPerbaikanTinjauan > lepasA

Pada `let lepasA: () => void = () => {};`

```text
transaksi A memegang kunci butir lalu mencatat uang muka; B (batal tagihan) mulai sesudahnya dan harus menunggu A
```

## skrip/uji-notifikasi.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server dan route handler di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### pastikan

Pada `function pastikan(kondisi: unknown, pesan: string): asserts kondisi {`

```text
Uji notifikasi dan pengingat (D7 §9.4, D4 §9.1 bagian 10): kirimNotifikasi, penggunaDenganHak (termasuk peran
tambahan), notifikasi maker-checker beserta pembungkus SAVEPOINT (DESAIN G14), pengingat faktur dan tindak lanjut,
baca/buka/tandai, aturPerusahaanAktif, route GET /api/notifikasi, dan hapus pengguna. Data uji: pengguna ujin-*,
kode UJIN-*, perusahaan UJINA. Notifikasi dan log pengguna lain (mis. pemeriksa bawaan seed) dibuang menurut
penanda suite: nomor dokumen uji atau teks "UJIN", bukan rentang waktu, supaya data penulis lain tidak ikut terhapus.
periksaSinkron sebelum dan sesudah suite harus identik (DESAIN G15). Pemeriksa lokal melempar galat (bukan
process.exit) supaya blok finally selalu membersihkan data dan baris HakAksesPeran.
```

### PEMICU_GAGAL

Pada `const PEMICU_GAGAL = "ujin_notifikasi_gagal";`

```text
Pemicu sementara yang membuat sisipan Notifikasi gagal di basis data (uji G14 lewat aksi nyata).
```

### bersihkan > kas

Pada `const kas = await db.dokumenKas.findMany({ where: { keterangan: { startsWith: KET_KAS } }, select: { id: true,`

```text
dokumen uji: kas, faktur dan pesanan, peminjaman, beserta jurnalnya
```

### bersihkan

Pada `await db.notifikasi.deleteMany({ where: { OR: [{ judul: { contains: "UJIN" } }, ...nomorUji.flatMap((n) => [{ `

```text
notifikasi dan log suite ini untuk pengguna di luar ujin-* (pemeriksa bawaan seed); milik ujin-* ikut terhapus Cascade
```

Pada `await db.tindakLanjut.deleteMany({ where: { judul: { startsWith: "UJIN " } } });`

```text
CRM uji
```

Pada `await db.barang.deleteMany({ where: { kode: { in: ["UJIN-BRG", "UJIN-JASA"] } } });`

```text
data induk dan pengguna uji (notifikasi dan sesi pengguna uji ikut terhapus, Cascade)
```

### main > pemilikLain

Pada `const pemilikLain = (await db.pengguna.findMany({ where: { peran: "PEMILIK", aktif: true, id: { not: pemilik.i`

```text
Pemegang kas-masuk.setujui dibuat hanya pelaku (Pemilik uji) dan Superadmin: ADMIN dimatikan lewat HakAksesPeran,
Pemilik lain (termasuk bawaan seed) dinonaktifkan sementara dan dipulihkan di finally.
```

### main > contohF

Pada `const contohF = await db.fakturPenjualan.findUniqueOrThrow({ where: { id: f6.id } });`

```text
batas 50 per pemeriksaan (DESAIN R-15): 51 faktur jatuh tempo dibuat langsung tanpa baris dan jurnal
```

### main

Pada `await kirimNotifikasi(db, { penggunaIds: [kasir.id], judul: "UJIN lingkup lain", jenis: "STATUS", tautan: "/pe`

```text
notifikasi perusahaan lain dari lingkup utama: di luar HTTP tidak ada sesi peramban, jadi lingkup tidak diganti dan tidak gagal
```

Pada `await kirimNotifikasi(db, { penggunaIds: [kasir.id], judul: "UJIN perusahaan arsip", jenis: "STATUS", tautan: `

```text
notifikasi yang merujuk perusahaan arsip tetap bisa dibuka; penggantian lingkup yang ditolak tidak menggagalkannya
```

## skrip/uji-pajak-tautan.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil halaman di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### RUTE_KAS_KELUAR

Pada `const RUTE_KAS_KELUAR = "/kas-bank/keluar";`

```text
Bug lama B-36: halaman Pajak & SPT menaut ke /kas-bank/keluar/baru yang tidak ada (404). Tautan Kas Keluar kini ke
/kas-bank/keluar (halaman dengan formulir kas keluar) dan hanya tampil bagi pemegang kas-keluar.lihat dan
kas-keluar.buat. Diuji di lingkup satu perusahaan dan gabungan. Penyesuaian hak ADMIN sementara di HakAksesPeran
dikembalikan di finally.
```

### kumpulkanTautan

Pada `async function kumpulkanTautan(node: ReactNode | Promise<ReactNode>): Promise<{ href: string; teks: string }[]`

```text
Menjalankan komponen server secara rekursif dan mengumpulkan href semua Link serta tautan <a>.
```

### kumpulkanTautan > jalan

Pada `if (el.type === FormulirAksi) return anak();`

```text
komponen klien ber-hook tidak dijalankan: cukup anaknya
```

### adaHalaman

Pada `function adaHalaman(href: string): boolean {`

```text
Rute /kas-bank/keluar/baru dan sejenisnya harus punya berkas halaman; pemeriksaan sederhana untuk rute statis.
```

## skrip/uji-pajak.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

## skrip/uji-pelepasan-aset.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### n

Pada `const n = (v: { toString(): string }) => Number(v);`

```text
Pelepasan aset: dijual (laba/rugi vs nilai buku) atau dihapusbukukan; jurnal JU-LPS mengeluarkan aset &
akumulasi penyusutan; aset yang dilepas tidak ikut penyusutan; pembatalan memulihkan status & jurnal.
```

### geser

Pada `function geser(p: string, n: number): string {`

```text
Geser "YYYY-MM" sebanyak n bulan.
```

### main > m1

Pada `const m1 = tanggalIso(new Date()).slice(0, 7);`

```text
Penyusutan wajib berurutan dan tidak boleh melewati periode berjalan, jadi uji ini memakai perusahaan sendiri
(aset seed perusahaan utama tidak ikut menahan urutan) dan periode yang dihitung dari hari ini.
```

### main

Pada `` await harusDitolak(`penyusutan ${m1} melewati aset yang dilepas`, () => jalankanPenyusutanBulanan(formulir({ p ``

```text
satu-satunya aset perusahaan uji sudah dilepas, jadi tidak ada yang disusutkan di periode berikutnya
```

## skrip/uji-pph-final.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### n

Pada `const n = (v: { toString(): string }) => Number(v);`

```text
Ringkasan pajak per masa & PPh Final UMKM: omzet bruto usaha dari buku besar (akun pendapatan usaha, tanpa kelompok
Diskon Penjualan & Pendapatan Lain-lain) = bruto faktur − retur (+ pendapatan tanpa faktur), PPh Final = omzet × tarif,
jurnal Dr Beban PPh Final / Cr Hutang PPh Final, penolakan (ganda, periode depan/tak valid, tanpa omzet),
hapus membalik jurnal, catat ulang menghasilkan jumlah yang sama.
```

### main > barisOmzet

Pada `const barisOmzet = await db.barisJurnal.findMany({`

```text
omzet buku besar: akun pendapatan usaha (di luar kelompok 4-8xxx kontra dan 4-9xxx lain-lain pada bagan standar)
```

## skrip/uji-pph21.ts

### sama

Pada `const sama = (a: { toString(): string }, b: number) => Number(a.toString()) === b;`

```text
Tes unit rumus PPh 21 (tanpa BPJS: D'Production tidak memotong BPJS) dengan tabel tarif yang tersimpan di basis data (migrasi 20261126090000). Setiap
angka harapan dihitung tangan di docs/kode/skrip-uji-akuntansi.md (bagian skrip/uji-pph21.ts), supaya bisa dicek ulang tanpa menjalankan kode.
```

### main

Pada `pastikan(kategoriTer("TK/0") === "A" && kategoriTer("TK/1") === "A" && kategoriTer("K/0") === "A", "TK/0, TK/1`

```text
Kategori dan PTKP
```

Pada `pastikan(sama(nilaiPtkp("K/2", tabel.param), 67_500_000) && sama(nilaiPtkp("K/I/0", tabel.param), 112_500_000)`

```text
K/2 = 54 jt + 4,5 jt kawin + 2 x 4,5 jt = 67,5 jt; K/I/0 = 54 + 54 + 4,5 = 112,5 jt
```

Pada `pastikan(sama(pph21TerBulanan(D(10_000_000), "TK/0", tabel).pph21, 200_000), "TER A: 10.000.000 x 2% = 200.000`

```text
TER bulanan
TK/0 bruto 10.000.000: lapisan A 9.650.001 s.d. 10.050.000 = 2% -> 200.000
```

Pada `pastikan(sama(pph21TerBulanan(D(12_000_000), "K/1", tabel).pph21, 360_000), "TER B: 12.000.000 x 3% = 360.000"`

```text
K/1 bruto 12.000.000: lapisan B 11.600.001 s.d. 12.600.000 = 3% -> 360.000
```

Pada `pastikan(sama(pph21TerBulanan(D(7_000_000), "K/3", tabel).pph21, 35_000), "TER C: 7.000.000 x 0,5% = 35.000");`

```text
K/3 bruto 7.000.000: lapisan C 6.950.001 s.d. 7.350.000 = 0,5% -> 35.000
```

Pada `pastikan(sama(pph21TerBulanan(D(5_400_000), "TK/0", tabel).pph21, 0) && sama(pph21TerBulanan(D(5_400_001), "TK`

```text
Batas lapisan inklusif: 5.400.000 masih 0%; 5.400.001 x 0,25% = 13.500,0025 -> dibulatkan ke bawah 13.500
```

Pada `pastikan(sama(pph21TerBulanan(D(2_000_000_000), "TK/0", tabel).pph21, 680_000_000), "TER A lapisan terakhir 34`

```text
Lapisan teratas: 2 miliar kategori A = 34% -> 680.000.000
```

Pada `pastikan(sama(pph21TerBulanan(D(10_000_000), "TK/0", tabel, true).pph21, 240_000), "tanpa NPWP: 120% x 200.000`

```text
Tanpa NPWP dan NIK: 120% x 200.000 = 240.000
```

Pada `pastikan(sama(pajakProgresif(D(300_000_000), tabel.pasal17), 44_000_000), "Pasal 17: PKP 300 jt -> 44.000.000"`

```text
Pasal 17 progresif: PKP 300 jt = 60 jt x 5% + 190 jt x 15% + 50 jt x 25% = 3 + 28,5 + 12,5 = 44 jt
```

Pada `pastikan(sama(pajakProgresif(D(6_000_000_000), tabel.pasal17), 1_794_000_000), "Pasal 17: PKP 6 M -> 1.794.000`

```text
PKP 6 miliar = 3 + 28,5 + 62,5 + 1.350 (4,5 M x 30%) + 350 (1 M x 35%) jt = 1.794 jt
```

### main > des

Pada `const des = pph21Tahunan({ brutoSetahun: D(120_000_000), iuranPensiunSetahun: D(0), jumlahBulan: 12, status: "`

```text
Masa terakhir (Desember), TK/0, gaji 10 jt sebulan tanpa BPJS selama 12 bulan:
bruto 120 jt, biaya jabatan 5% = 6 jt (batas 12 x 500 rb = 6 jt), neto 114 jt, PTKP 54 jt, PKP 60 jt, PPh 3 jt.
Januari sampai November sudah dipotong TER 2% x 10 jt x 11 = 2,2 jt, jadi Desember 800.000.
```

### main > lebih

Pada `const lebih = pph21Tahunan({ brutoSetahun: D(120_000_000), iuranPensiunSetahun: D(0), jumlahBulan: 12, status:`

```text
Lebih potong dikembalikan: sudah dipotong 3,5 jt, setahun 3 jt -> -500.000
```

### main > berhenti

Pada `const berhenti = pph21Tahunan({ brutoSetahun: D(30_000_000), iuranPensiunSetahun: D(0), jumlahBulan: 3, status`

```text
Berhenti di bulan ke-3 (gaji 10 jt): bruto 30 jt, biaya jabatan 5% = 1,5 jt (batas 3 x 500 rb = 1,5 jt), neto 28,5 jt < PTKP -> 0
```

### main > dasar

Pada `const dasar: InputGajiBulanan = {`

```text
Gaji bulanan lengkap tanpa BPJS, TK/0, gaji pokok 10 jt, November:
bruto pajak = gaji pokok 10.000.000 (tanpa iuran BPJS) -> TER A 9.650.001 s.d. 10.050.000 = 2% -> 200.000
diterima = 10.000.000 - 200.000 = 9.800.000
```

### main > g2

Pada `const g2 = hitungGajiBulanan({ ...dasar, gajiPokok: D(4_400_000), tunjJabatan: D(600_000), alpa: 2, kasbon: D(`

```text
Potongan absen 4.400.000 / 22 x 2 = 400.000; kasbon 250.000 dan denda 50.000 mengurangi diterima, bukan bruto.
bruto = 4.400.000 - 400.000 + tunjangan 600.000 = 4.600.000 (TER A 0%), diterima 4.600.000 - 300.000 = 4.300.000
```

### main > g3

Pada `const g3 = hitungGajiBulanan({ ...dasar, upahEvent: D(2_000_000), bonus: D(1_000_000) }, tabel);`

```text
Upah event 2 jt dan bonus 1 jt ikut bruto: 10 jt + 3 jt = 13 jt -> TER A 12.500.001 s.d. 13.750.000 = 5% -> 650.000
```

### main > g5

Pada `const g5 = hitungGajiBulanan({ ...dasar, gajiPokok: D(8_000_000), tunjKeluarga: D(1_000_000), statusPtkp: "K/1`

```text
K/1 gaji pokok 8 jt + tunjangan keluarga 1 jt = bruto 9.000.000 -> TER B 7.300.001 s.d. 9.200.000 = 1% -> 90.000,
diterima 8.910.000
```

### main > g4

Pada `const g4 = hitungGajiBulanan({ ...dasar, bulanTerakhir: true, riwayat: { bruto: D(10_000_000 * 11), pph21: D(2`

```text
Desember tanpa BPJS: 11 bulan riwayat bruto 10.000.000 dan PPh 200.000 sebulan.
Setahun: bruto 120.000.000, biaya jabatan 5% = 6.000.000 (batas 12 x 500.000), iuran pensiun 0, neto 114.000.000,
PTKP TK/0 54.000.000, PKP 60.000.000 -> 60 jt x 5% = 3.000.000. Sudah dipotong 11 x 200.000 = 2.200.000 -> Desember 800.000
```

### main

Pada `pastikan(sama(pph21Lepas(D(1_200_000), 3, tabel).pph21, 0), "lepas rata 400.000 sehari: 0%");`

```text
Pekerja lepas (PMK 168/2023)
1.200.000 untuk 3 hari: rata 400.000 <= 450.000 -> TER harian 0%
```

Pada `pastikan(sama(pph21Lepas(D(3_000_000), 2, tabel).pph21, 15_000) && sama(pph21Lepas(D(3_000_000), 2, tabel, tru`

```text
3.000.000 untuk 2 hari: rata 1.500.000 -> TER harian 0,5% x 3.000.000 = 15.000; tanpa NPWP 18.000
```

Pada `pastikan(pph21Lepas(D(2_500_000), 1, tabel).metode === "TER_HARIAN" && sama(pph21Lepas(D(2_500_000), 1, tabel)`

```text
2.500.000 untuk 1 hari: tepat di ambang, masih TER harian 0,5% = 12.500
```

### main > atas

Pada `const atas = pph21Lepas(D(6_000_000), 1, tabel);`

```text
6.000.000 untuk 1 hari: di atas ambang -> 50% x 6 jt = 3 jt x 5% = 150.000
```

### main > h

Pada `const h = hitungHonor({ upah: D(3_000_000), hari: 2, jenis: "FREELANCE", tanpaNpwp: false, kasbon: D(100_000) `

```text
Honor crew: 3 jt / 2 hari, kasbon 100.000 -> PPh 15.000, diterima 2.885.000. Inhouse: PPh lewat gaji, diterima = upah
```

## skrip/uji-prive.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### hariIni

Pada `const hariIni = () => {`

```text
Prive (PRV: Dr Prive / Cr Kas), laporan prive per pemilik, pemetaan akun tambahan (kunci "prive"),
dan aturan nego harga: di bawah harga jual perlu hak "harga.nego", di bawah harga minimum hanya Pemilik/Superadmin.
```

### main

Pada `process.env.UJI_PERAN = "ADMIN";`

```text
keputusan user 2 Des 2026: harga.nego hanya Admin (Pemilik/Superadmin selalu penuh)
```

## skrip/uji-rekonsiliasi.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### n

Pada `const n = (v: { toString(): string } | null) => (v === null ? null : Number(v));`

```text
Impor mutasi rekening (CSV format Indonesia, CSV Inggris satu kolom jumlah, HTML tabel) dan rekonsiliasi:
dedupe sidik, pencocokan otomatis (nominal+arah, tanggal ±3 hari), manual, lepas, hapus berkas;
plus laporan umur piutang/hutang.
```

### main > sisaAkun

Pada `const sisaAkun = await db.akun.findUnique({ where: { kode: "REK-BANK" } });`

```text
bersihkan sisa uji sebelumnya yang gagal di tengah jalan
```

### main > hariLalu

Pada `` const hariLalu = (h: number) => { const t = new Date(Date.now() - h * 86400000); return `${String(t.getDate()) ``

```text
tanggal contoh digeser ke 10/8/6 hari lalu supaya selisih dengan buku (hari ini) selalu di dalam toleransi 31 hari
```

### main

Pada `await jalankan("KM 1.000.000 (DP klien) ke bank uji", () => buatKasMasuk(formulir({ akunKasId: bank.id, akunLa`

```text
buku: kas masuk 1.000.000 tgl hari ini (mutasi 10 hari lalu) → toleransi 0 tidak cocok, toleransi 31 cocok
```

## skrip/uji-target-integrasi.ts

### main

Pada `for(const [i,nilai] of [[10,"10"],[11,"20"],[12,"60"]] as const){`

```text
Januari 2199: riwayatnya Oktober sampai Desember 2198, bukan nol
```

### main > kategori

Pada `const kategori=await db.kategoriAnggaran.upsert({where:{namaKunci:"uji target"},update:{},create:{nama:"Uji ta`

```text
Biaya tercatat melewati anggaran: potensi ikut turun
```

## skrip/uji-tutup-buku-perusahaan.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil pustaka dan aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### KODE

Pada `const KODE = "UJITB";`

```text
Uji tutup buku serentak per perusahaan (P12, D1 §4.3, K4, §9.1 kasus 29 dan 30). Jurnal tahun lalu dibuat langsung
di utama dan tiga perusahaan uji: satu laba, satu rugi, satu laba nol dengan saldo. tutupTahun membuat satu JU-TUTUP
per perusahaan bersaldo (seimbang, milik perusahaan itu) dan satu baris TutupBukuPerusahaan per jurnal; perusahaan
tanpa saldo tidak mendapat jurnal; tahun tertutup menolak jurnal semua perusahaan; Laba Ditahan milik perusahaan
lain ditolak dengan pesan yang menyebut perusahaannya; bukaKembaliTahun menghapus semua jurnal penutup, termasuk
tutup buku lama tanpa rincian. Data uji berkode UJITB dihapus di awal dan di akhir; periksaSinkron(db) seimbang.
```

### TAHUN_LAMA

Pada `const TAHUN_LAMA = 2002;`

```text
Tahun tanpa data untuk menguji tutup buku lama (sebelum multi perusahaan) yang tidak punya baris rincian.
```

### sebagaiPeran

Pada `async function sebagaiPeran<T>(peran: string, fn: () => Promise<T>): Promise<T> {`

```text
Menjalankan fn dengan UJI_PERAN sementara.
```

### bersihkanData

Pada `for (const t of await db.tutupBuku.findMany({ where: { OR: [{ tahun: TAHUN_LAMA }, { rincianPerusahaan: { some`

```text
sisa uji yang gagal di tengah: tahun lalu yang ditutup bersama perusahaan uji dibuka lewat aksinya
```

### main > jurnalLamaU1

Pada `const jurnalLamaU1 = await jurnalLama(u1.id, "03-10", kas1.id, pend.id, 1000);`

```text
D1 §9.1 kasus 29: U Dr Kas / Cr Pendapatan 1.000, utama 400
```

### main > ldUtama

Pada `const ldUtama = await akunBaru("LD-UT", "Laba Ditahan Uji Utama", "MODAL", PERUSAHAAN_UTAMA);`

```text
Laba Ditahan milik utama: utama lolos, perusahaan uji pertama yang bersaldo ditolak dan seluruh tutup buku batal
```

### main > saldo1

Pada `const saldo1 = await saldoAkunPeriode(db, awalTahun(tahunLalu), akhirTahun(tahunLalu), false, { perusahaanId: `

```text
Neraca perusahaan laba per 31 Desember: pendapatan dan beban nol, buku seimbang
```

### main > hasil

Pada `const hasil = (p: Promise<unknown>) => p.then(() => null, (e: unknown) => ((e as Error)?.message?.includes("st`

```text
revalidatePath hanya berjalan di dalam permintaan HTTP; galat itu berarti aksi sudah selesai (pola jalankan di bantuan.ts)
```

### main > tungguPenunggu

Pada `const tungguPenunggu = async (n: number) => {`

```text
Balapan: transaksi jurnal T1 sudah lolos pastikanTahunTerbuka tetapi belum commit saat tutup buku dimulai. Tutup buku
harus menunggu T1 dan ikut menolkan jurnalnya. Jurnal T2 yang datang saat tutup buku menunggu harus ditolak sesudahnya.
```

### main > pegangEksklusif

Pada `const pegangEksklusif = async (tahun: number) => {`

```text
Pemegang kunci eksklusif tiruan: transaksi yang memegang kunci tutup buku tahun `tahun` sampai dilepas
```

### main > pemegangSingkat

Pada `const pemegangSingkat = await pegangEksklusif(tahunLalu);`

```text
menunggu sebentar lalu dapat: lock_timeout kembali ke bawaan untuk sisa transaksi pencatat
```

### main > pemegangLain

Pada `const pemegangLain = await pegangEksklusif(tahunLalu - 1);`

```text
R2: tutup atau buka tahun lain menunggu kunci global 0, jadi nomor JU-TUTUP tidak bentrok
```

## skrip/uji-tutup-buku.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### n

Pada `const n = (v: { toString(): string }) => Number(v);`

```text
Tutup buku: jurnal penutup memindahkan laba tahun ke Laba Ditahan; Laba Rugi tahun itu tetap terbaca,
Neraca tetap seimbang; tahun yang ditutup terkunci (jurnal baru & penghapusan ditolak); buka kembali memulihkan.
```

## skrip/uji-uang-muka.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### pastikanSinkron

Pada `async function pastikanSinkron(label: string) {`

```text
Uang muka pelanggan (DP pesanan): JU-UM (Dr Kas / Cr Uang Muka Pelanggan), dipakai FIFO saat faktur
(Dr Piutang − DP, Dr Uang Muka Pelanggan), status faktur & sisa tagihan memperhitungkannya,
penghapusan faktur mengembalikan DP, DP yang terpakai tidak bisa dihapus, buku besar selalu sinkron.
```
