# Catatan kode: skrip uji umum

## skrip/asap-halaman.ts

### ALAMAT

Pada `const ALAMAT = process.env.ALAMAT ?? "http://localhost:3000";`

```text
Uji asap halaman: membuat sesi login langsung di basis data, lalu mengambil tiap halaman lewat HTTP
dan memastikan balasannya 200 serta memuat penanda yang diharapkan. Gunanya menangkap galat runtime
(kueri Prisma salah, komponen melempar) yang tidak terlihat dari `next build` maupun skrip regresi.

Cara pakai (butuh server hidup, mis. `npm run start` di terminal lain):
  ALAMAT=http://localhost:3000 npx tsx skrip/asap-halaman.ts
```

## skrip/beban.ts

### base

Pada `const base = process.env.BEBAN_URL ?? "http://localhost:3100";`

```text
Uji beban sederhana untuk build produksi (jalankan `npm run build && npx next start -p 3100` dulu):
membuat satu sesi Pemilik langsung di tabel Sesi, lalu menembak N permintaan serentak ke halaman-halaman
berat dan mencetak p50/p95/maks serta jumlah yang sukses. Sesi uji dihapus di akhir.
  BEBAN_URL=http://localhost:3100 BEBAN_SERENTAK=30 npx tsx skrip/beban.ts
```

### main > pengguna

Pada `let pengguna = await db.pengguna.findUnique({ where: { namaPengguna: "owner" } });`

```text
pakai akun "owner" (seed) bila ada; kalau basis data kosong (produksi baru), buat pengguna uji sementara
```

### main > ukur > hasil

Pada `return { ms: performance.now() - t0, ok: r.status === 200 && html.includes('aria-label="Navigasi utama"') };`

```text
sukses = 200 DAN benar-benar halaman aplikasi (ada navigasi utama), bukan pengalihan ke /masuk
```

### main

Pada `for (const j of halaman) await ukur(j, 2);`

```text
pemanasan
```

## skrip/data-uji-acuan.ts

### AWALAN

Pada `export const AWALAN = "UJAE";`

```text
Data buatan untuk uji acuan event (uji-acuan-event.ts, uji-persetujuan-acuan.ts, dan asap-acuan-event.ts). Semua angka karangan dan sengaja
ganjil supaya mudah dicari di respons mentah. Awalan UJAE; dibersihkan di awal dan akhir.
```

### tanpaId

Pada `export const tanpaId = (teks: string) => teks.replace(/\bc[a-z0-9]{24}\b/g, "[id]");`

```text
Teks harga yang tidak boleh muncul di respons peran tanpa NET (angka mentah dan yang sudah diformat).
```

Pada `export const tanpaId = (teks: string) => teks.replace(/\bc[a-z0-9]{24}\b/g, "[id]");`

```text
Id cuid bisa memuat deretan angka yang kebetulan sama dengan harga uji, jadi dibuang sebelum harga dicari di respons.
```

### KUNCI_CONTOH

Pada `export const KUNCI_CONTOH = "ujae-contoh";`

```text
RAB contoh karangan: empat barang, satu tanpa NET, satu ber-NET 0 yang sudah menjadi null, dan satu yang perlu dicek.
```

### bersihkanAcuanUji

Pada `await db.$transaction(async (tx) => {`

```text
potret persetujuan sengaja tidak bisa dihapus (trigger); hanya pembersih data uji ini yang mematikannya sebentar
```

### isiAcuanUji > impor

Pada `const impor = await db.barisAnggaranProyek.create({ data: { proyekId: proyek.id, kategoriId: kategori.id, desk`

```text
satu baris anggaran hasil impor (tertaut ke BarangPemasok) dan satu yang diisi tim di aplikasi
```

## skrip/tebak-balik-acuan.ts

### folder

Pada `const folder = process.argv.find((a) => a.startsWith("--acuan="))?.slice(8);`

```text
Uji tebak balik: seberapa sering Admin bisa menebak margin dari harga resmi yang ia terima. Bukan uji lolos atau gagal,
hasilnya angka untuk dibaca manusia, jadi namanya tidak berawalan uji-. Berkas acuan (harga asli) ada di luar repo:

  npx tsx skrip/tebak-balik-acuan.ts --acuan=<folder> [--rab=<folder RAB contoh>]

Dengan --rab yang diuji adalah rancangan berbentuk tabel: tiap RAB contoh ber-NET menjadi satu bahan, semua barangnya
disimpan apa adanya. Serangan 4 tidak berlaku untuk barang contoh karena skala dan qty tidak mengubah harga satuannya.

Penyerang hanya menerima keluaran hargaTampil, dengan semua kebutuhan dicentang (Admin memang bisa melakukannya).
 1. Kelipatan Rp500: margin yang membuat paling banyak harga kembali menjadi kelipatan Rp500 (audit S4).
 2. Tahu pembulatan: tiap harga berarti NET ada di satu interval. Versi hitung = interval yang memuat NET bulat
    terbanyak; versi peluang = kemungkinan terbesar menurut kebiasaan harga bulat.
 3. Ganti grade: harga bulat sebelum dan sesudah grade diganti, dicari pasangan margin yang cocok dengan semua butir.
 4. Pancing skala: peserta dan titik diubah berulang untuk mencari titik loncat pembulatan, yang memberi harga persis
    per satuan bagi butir yang mengikuti skala. Admin memang boleh mengubah skala selama rancangan masih draf.
```

### TABEL

Pada `const TABEL = folderRab`

```text
Bentuk tabel: harga satuan per barang, sudah tanpa barang yang belum ber-NET.
```

### GRID

Pada `const GRID = Array.from({ length: 5999 }, (_, i) => (i + 1) / 100);`

```text
Semua margin yang mungkin menurut penyerang tanpa daftar grade: 0,01 sampai 59,99.
```

### sebelum

Pada `const sebelum = (h: number) => { if (h <= 100) return h - 1; const l = 10 ** (Math.floor(Math.log10(h)) - 1); `

```text
Batas bawah interval harga persis: harga bulat sebelumnya.
```

### hitungBulat

Pada `const hitungBulat = (P: number[]) => (m: number) => P.filter((h) => { const f = 1 - m / 100, atas = h * f, baw`

```text
Jumlah interval yang memuat NET satu atau dua angka penting berakhiran 0 atau 5 di posisi kedua.
```

### pas > f

Pada `const f = 1 - x / 100, g = 1 - y / 100;`

```text
NET yang sama harus ada di kedua interval; toleransi Rp1 untuk pembulatan ke rupiah sebelum dua angka penting
```

### Tingkat berkas

Pada `tebak += 1 / cocok.length;`

```text
peluang benar bila menebak acak di antara pasangan yang masih cocok
```

### pancing4

Pada `const pancing4 = baru(), pancingBebas = baru(), pancingTahu4 = baru(), pancingTahuBebas = baru();`

```text
4. pancing skala: tiap butir yang mengikuti peserta atau titik memberi harga persis per satuan lewat titik loncatnya
```

### lo

Pada `let lo = 1, hi: number = maks;`

```text
cari skala terbesar yang harganya masih di bawah harga di skala terbesar
```

### skor

Pada `const skor = (tahuSkala: boolean) => (c: number) => persis.reduce((t, { u, galat, p }) => {`

```text
tahuSkala: Admin juga tahu peserta dan titik acara contoh, jadi biaya paket aslinya ikut dicoba
```

## skrip/uji-baris-ganda.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### K

Pada `const K = "GND";`

```text
P23: barang yang sama di beberapa baris dokumen penjualan (D2 §9.2 uji-baris-ganda, perbaikan pencocokan per id):
 1. pesanan EVENT dengan barang sama di dua seksi dan dua baris bebas; 2. SJ per baris; 3. faktur jalur ID hanya
 menyentuh baris pesanan dan baris SJ-nya; 4. kiriman rakitan ditolak; 5. faktur kedua menutup semua baris;
 6. retur jalur ID memakai harga baris faktur itu; jalur lama faktur dan retur pada pesanan STANDAR berbarang ganda
 membagi jumlah ke baris berbarang sama (tinjauan P23 S1); 7. hapus faktur jalur ID hanya membalik barisnya; 8. jalur
 lama pada pesanan bergaya lama tetap lolos dan hapusnya sama dengan cabang lama; 8b. tinjauan P23 R1-R5 (sisa
 kumulatif, faktur serentak, prorata retur, surat jalan rujukan, klaim konversi); 8c. perbaikan P25: konversi membaca
 baris penawaran di dalam transaksi sesudah klaim, jadi ubahPenawaran yang selesai tepat sebelumnya ikut tersalin;
 8d. perbaikan tinjauan P25: jalur lama barang ganda mendahulukan baris yang sudah dikirim sehingga HPP diakui dan
 transit habis (T1), SJ yatim dari data lama dikonsumsi lintas baris dan dibalik saat faktur dihapus, serta faktur
 jalur lama dibagi ulang di dalam transaksi (R6); 9. bersih-bersih dan sinkron.
```

### selagiTerkunci

Pada `async function selagiTerkunci<T>(pegang: (tx: Prisma.TransactionClient) => Promise<unknown>, selagi: (pid: num`

```text
Penahan memegang kunci di transaksi sendiri sampai `selagi` selesai (pola uji-kunci-persetujuan).
```

### tungguAntre

Pada `async function tungguAntre(pidPenahan: number, n: number) {`

```text
Menunggu sampai n sesi terhalang penahan, langsung atau lewat sesi lain yang juga menunggu.
```

### aksi

Pada `async function aksi(k: () => Promise<unknown>): Promise<string> {`

```text
Galat redirect atau revalidatePath di luar HTTP terjadi sesudah transaksi selesai, jadi dianggap sukses.
```

### berantre

Pada `async function berantre(pegang: (tx: Prisma.TransactionClient) => Promise<unknown>, kerja: (() => Promise<unkn`

```text
Kerja dijalankan berurutan masuk antrean di belakang penahan, lalu penahan dilepas. Hasil "ok" atau pesan galat.
```

### uji

Pada `await jalankan("PSJ lama STANDAR 4 @ 100.000", () => buatPesanan(formulir({ pelangganId: pelanggan.id, baris: `

```text
pesanan bergaya lama (STANDAR, barang tunggal) untuk bagian 4 dan 8
```

### uji > difakturSemua

Pada `const difakturSemua = barisPsj.every((l) => Number(l.jumlahDifaktur) >= Number(l.jumlah));`

```text
ekspresi daftar pesanan (src/app/(aplikasi)/penjualan/pesanan/page.tsx): difaktur semua
```

### uji

Pada `await jalankan("PSJ STANDAR barang ganda 1 @ 100.000 + 1 @ 150.000", () => buatPesanan(formulir({ pelangganId:`

```text
pesanan STANDAR berbarang ganda lewat komposer lama (tinjauan P23 S1): jalur lama membagi jumlah per barang ke
baris berbarang sama urut urutan lalu id; sisa diperiksa per barang dan kumulatif
```

Pada `await jalankan("PSJ STANDAR barang ganda kedua 1 @ 100.000 + 2 @ 100.000", () => buatPesanan(formulir({ pelang`

```text
pesanan berbarang ganda lain: satu baris kiriman 2 unit dibagi ke dua baris pesanan
```

Pada `await harusDitolak("retur jalur lama 1 + 2 unit atas faktur gabungan (kumulatif 3, tinjauan P23 R2)", () => bu`

```text
retur jalur lama atas faktur berbarang ganda: dijumlahkan per barang lalu dibagi ke baris faktur urut urutan
```

### uji > putaran

Pada `if (cabangLama) await db.barisFakturPenjualan.updateMany({ where: { fakturId: f.id }, data: { barisPesananId: `

```text
baris faktur lama (sebelum migrasi) tidak punya barisPesananId: hapus memakai kode lama per barangId
```

### bagianTinjauan

Pada `async function bagianTinjauan(d: { pelanggan: { id: string }; gudang: { id: string }; barang: { id: string } }`

```text
Bagian 8b: tinjauan P23 R1 (faktur serentak jalur lama), R3 (prorata fee dan diskon retur), R5 (klaim konversi).
```

Pada `await jalankan("PSJ jasa 2 @ 100", () => buatPesanan(formulir({ pelangganId: d.pelanggan.id, baris: [{ barangI`

```text
R1: dua faktur jalur lama serentak atas sisa yang sama; yang kedua ditolak di dalam transaksi
```

Pada `await jalankan("PSJ jasa tiga baris @ 100, diskon 5, fee nominal 5", () =>`

```text
R3: faktur tiga baris @ 100 dengan fee dan diskon nominal 5; tiga retur satu baris tidak melebihi 5
```

Pada `await jalankan("PNW jasa 1 @ 100", () => buatPenawaran(formulir({ pelangganId: d.pelanggan.id, baris: [{ baran`

```text
R5: penawaran ditolak tepat saat konversi menunggu kunci baris penawaran
```

Pada `console.log("=== 8c. Konversi sesudah ubah penawaran serentak ===");`

```text
8c (perbaikan P25): ubahPenawaran dan konversi menunggu kunci baris penawaran yang sama. Konversi membaca penawaran
sebelum ubah selesai, tetapi pesanan harus memuat isi sesudah ubah karena baris dibaca ulang sesudah klaim.
```

Pada `await jalankan("PNW-K jasa 1 @ 100", () => buatPenawaran(formulir({ pelangganId: d.pelanggan.id, ppnPersen: 0,`

```text
urutan sebaliknya: konversi menang, ubah yang menunggu ditolak, pesanan memuat baris asli
```

### bagianTransit

Pada `async function bagianTransit(d: { pelanggan: { id: string }; gudang: { id: string }; barang: { id: string } })`

```text
Bagian 8d: perbaikan tinjauan P25 T1 (HPP jalur lama barang ganda, SJ yatim) dan R6 (bagi ulang di transaksi).
```

### bagianTransit > modal

Pada `` const modal = await db.akun.findUniqueOrThrow({ where: { kode: `UJI-${K}-MODAL` } }); ``

```text
tiga unit tambahan untuk tiga surat jalan bagian ini, dengan harga pokok yang sama (50.000)
```

### bagianTransit > psjT

Pada `const psjT = await pesananBaru("T1", [110_000, 120_000]);`

```text
T1: SJ hanya untuk baris B. Faktur jalur lama 1 unit wajib jatuh ke B dan mengonsumsi SJ B (kode lama: per barang)
```

### bagianTransit > psjO

Pada `const psjO = await pesananBaru("SJ yatim", [130_000, 140_000]);`

```text
SJ yatim: data lama menumpuk jumlahDifaktur di baris A tanpa mengonsumsi SJ A (kode lama mengonsumsi per barang)
```

### bagianTransit > psjR

Pada `const psjR = await pesananBaru("R6", [160_000, 170_000]);`

```text
R6: faktur lain selesai selagi faktur jalur lama menunggu; pembagian diulang dari baris yang dibaca di transaksi
```

## skrip/uji-batas-masuk.ts

### main

Pada `async function main() {`

```text
Pembatas laju masuk (anti brute-force): setelah 5 kegagalan per akun, percobaan berikutnya ditolak
(backoff); reset saat berhasil memulihkan akun; kunci IP terpisah dari kunci akun.
```

### main > IP2

Pada `const IP2 = "203.0.113.88";`

```text
kunci IP terpisah: banyak kegagalan lintas akun dari satu IP tetap mengunci IP itu
```

## skrip/uji-css-kaca.ts

### css

Pada `const css = readFileSync("src/app/globals.css", "utf8");`

```text
Laci menu di HP tampak tembus pandang di Chrome karena build produksi menyisakan hanya -webkit-backdrop-filter pada
.kaca: lightningcss membuang backdrop-filter tanpa awalan bila -webkit-backdrop-filter ditulis sesudahnya, dan Chrome
tidak menjalankan versi berawalan. Skrip ini memotong tiap blok aturan di globals.css yang memakai backdrop-filter,
menjalankannya lewat lightningcss (minify, target bawaan Next) seperti build, lalu memastikan versi tanpa awalan
tetap ada. Tanpa target pun hasilnya harus berisi versi tanpa awalan.
```

### blok

Pada `const blok = [...css.matchAll(/([^{}]+)\{([^{}]*backdrop-filter[^{}]*)\}/g)].map((m) => ({ selector: m[1].trim`

```text
Blok aturan sederhana (selector { ... }) yang isinya menyebut backdrop-filter.
```

### pola

Pada `const pola = transform({ filename: "x.css", code: Buffer.from(".x{backdrop-filter:blur(1px);-webkit-backdrop-f`

```text
kontrol negatif: pola penyebab bug (versi berawalan sesudah versi tanpa awalan) memang terbuang, jadi uji ini bisa gagal
```

## skrip/uji-hapus.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### main > ptAset

Pada `const ptAset = await db.perusahaan.create({ data: { kode: "HPSUJI", nama: "PT Uji Hapus Aset", urutan: 94 } })`

```text
Penyusutan wajib berurutan per aset dan tidak melewati periode berjalan: aset uji ditaruh di perusahaan sendiri
supaya aset seed perusahaan utama tidak menahan urutan, dan periodenya bulan berjalan.
```

## skrip/uji-log.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil halaman dan pustaka di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### AWALAN

Pada `const AWALAN = "UJLOG-";`

```text
Uji log aktivitas diperluas (P04, D7 §3.7): catatAktivitas (potong nomor dan keterangan, pengguna semu tanpa
penggunaId), catatMasuk (satu baris auth, galat tidak dilempar), syaratLogTerlihat per hak modul dan ruang berkas
(cabang modul null wajib), warna lencana, saringan halaman, dan halaman Log Aktivitas per peran dan lingkup.
Semua baris uji bernomor berawalan UJLOG- atau ujilog-, dihapus di awal dan di akhir.
```

### cariDangkal

Pada `function cariDangkal(node: ReactNode, tipe: unknown): ReactElement<Record<string, unknown>>[] {`

```text
Cari elemen bertipe tertentu di pohon tanpa menjalankan komponen anak.
```

### teksDangkal

Pada `function teksDangkal(node: ReactNode): string {`

```text
Semua teks di pohon (tanpa menjalankan komponen anak).
```

### bukaHalaman

Pada `async function bukaHalaman(peran: PeranPengguna, perusahaan: string, param: Record<string, string> = {}) {`

```text
Render halaman Log Aktivitas sebagai peran dan lingkup tertentu; kembalikan total KontrolDaftar dan pohonnya.
```

### main > barisHalaman

Pada `const barisHalaman = (pohon: ReactNode, nomor: string) => {`

```text
baris lama (modul null) dirender sama: lencana rose, tanpa lencana modul, tanpa rincian meta
```

### main

Pada `` await db.logAktivitas.create({ data: { penggunaNama: "Skrip Uji", aksi: `${AWALAN}RAHASIA`, jenis: "Uji", nomo ``

```text
opsi Aksi (groupBy) tidak memuat aksi dari modul yang tidak boleh dilihat
```

## skrip/uji-pengaman.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

## skrip/uji-pengaturan-global.ts

### AWALAN

Pada `const AWALAN = "UJIPG";`

```text
Uji regresi pengaturan global dan tarif PPh 21 (keputusan user sesudah tahap 2 no. 3 dan 5). Pengaturan yang
berlaku untuk semua perusahaan (tahun buku, alur persetujuan, pemetaan akun, bagan akun, mata uang, hak akses,
tarif PPh 21) ditolak bagi pengguna yang aksesnya dibatasi ke sebagian perusahaan, walaupun perannya Owner.
Tarif PPh 21 berversi: versi baru dibaca untuk tanggal sesudah berlaku mulai, versi lama untuk sebelumnya, dan
versi yang berlaku mundur sebelum dokumen gaji yang sudah disetujui ditolak. Data uji berawalan UJIPG.
```

### main > pengaturanAwal

Pada `const pengaturanAwal = await db.pengaturanPerusahaan.findUnique({ where: { id: "default" }, select: { tahunBuk`

```text
---------- pengaturan global ditolak bagi akses terbatas ----------
```

### main

Pada `await sebagai("admin", () => harusDitolak("Admin tidak boleh mengubah tarif", () => simpanParameterPph(formuli`

```text
---------- tarif PPh 21 berversi ----------
```

### main > kas

Pada `const kas = await db.akun.findFirstOrThrow({ where: { kode: "1-1100" }, select: { id: true } });`

```text
versi mundur sebelum dokumen gaji yang sudah disetujui ditolak
```

## skrip/uji-peran-tambahan.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### pastikan

Pada `function pastikan(kondisi: unknown, pesan: string): asserts kondisi {`

```text
Peran tambahan per pengguna lewat aksi Pengaturan › Pengguna (D7 §3.1.2, §6.6): nilai yang boleh, nilai yang sama
dengan peran utama dibuang, penanda peranTambahanDikirim, pencabutan sesi, aturan akun sendiri, aturan akun
Superadmin/Pemilik, hak efektif gabungan, dan hak lingkup gabungan yang hanya datang dari peran utama. Semua pengguna uji berawalan "ujipt-". Pemeriksa lokal melempar galat
(bukan process.exit) supaya blok finally selalu menghapus pengguna uji dan baris HakAksesPeran buatan suite ini.
```

### formulirPengguna

Pada `function formulirPengguna(x: IsianPengguna): FormData {`

```text
FormData formulir pengguna; peranTambahan bisa berulang (kotak centang), penanda hanya bila diminta.
```

### bersihkan

Pada `await db.pengguna.deleteMany({ where: { namaPengguna: { startsWith: PREFIKS } } });`

```text
sesi ikut terhapus (Cascade)
```

### main

Pada `await db.pengguna.deleteMany({ where: { namaPengguna: { startsWith: PREFIKS } } });`

```text
Di awal hanya sisa pengguna uji yang dibuang; baris HakAksesPeran yang tersisa berarti suite lain bocor.
```

### main > pemilikId

Pada `` const pemilikId = (await db.pengguna.create({ data: { nama: "Pemilik Uji PT", namaPengguna: `${PREFIKS}pemilik ``

```text
Pemilik uji nyata untuk aturan akun sendiri dan sasaran aturan Superadmin/Pemilik.
```

### main

Pada `await harusDitolak("buat pengguna berperan KASIR", () =>`

```text
peran Kasir tidak bisa diberikan lagi (keputusan user 2 Des 2026); pengguna KASIR lama ditiru lewat basis data
```

Pada `await buatSesi(admin.id);`

```text
Sesi Pemilik uji menjadi pembanding: perubahan tambahan pengguna lain tidak boleh ikut mencabutnya.
```

Pada `await db.hakAksesPeran.create({ data: { peran: "ADMIN", hak: "pengguna.kelola", boleh: true } });`

```text
ADMIN yang dibuka hak pengguna.kelola tetap tidak boleh menyentuh akun Pemilik.
```

## skrip/uji-pustaka-bersama.ts

### main > alokasiDenganDbBiasa

Pada `alokasiNomorCetak(db, { perusahaanId: pt.id, jenis: "penawaran", tanggal: sep2026 });`

```text
@ts-expect-error alokasiNomorCetak hanya menerima klien transaksi, bukan db biasa
```

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil pustaka di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### KODE_PT

Pada `const KODE_PT = "UJPB1";`

```text
Uji pustaka hitung bersama (P08): nilaiBaris/bobotBaris/subtotalBaris (D2 §3.2, §9.2 kasus 1, 2) dengan angka
contoh D'Pro dan HKA, nomor cetak (D2 §3.7, §9.2 kasus 9, 10, ditambah alokasi di basis data: bersamaan, reset,
deret bersama, lompat bentrok, nomor manual, format nonaktif), format dan terbilang cetak (D3 §3.4), serta
keamanan impor berkas yang dipakai komponen klien. Data basis data memakai perusahaan uji berkode UJPB1 yang
dihapus beserta FormatNomor, PenghitungNomor, penawaran, dan pelanggannya di awal dan di akhir.
```

### acakBerbenih

Pada `function acakBerbenih(benih: number) {`

```text
Pembangkit acak berbenih (mulberry32) supaya 1.000 pasangan uji sama di setiap putaran.
```

### main > jumlah

Pada `const jumlah = (1 + Math.floor(acak() * 1_000_000)) / 100;`

```text
0,01 sampai 10.000
```

### main > harga

Pada `const harga = Math.floor(acak() * 10_000_000_001) / 100;`

```text
0 sampai 100.000.000
```

### main > invoiceDpro

Pada `const invoiceDpro = [29_990_900, 5_850_000, 7_815_000, 5_400_000, 24_110_700].map((harga) => ({ jumlah: 1, har`

```text
Invoice D'Pro 071/DPRO-INV2/IX/2026 (spec/10 §4.3): lima baris berjumlah 1, fee nominal 7.316.660
```

### main > proposalDpro

Pada `const proposalDpro = [`

```text
Proposal D'Pro 064/DPRO/P1/VIII/2026 (spec/10 §4.3): 12 baris persis, baris 3 frekuensi 5
```

### main > nawasena

Pada `const nawasena = [`

```text
HKA "Nawasena" (spec/02 §4): subtotal 65.500.000, fee 10%, PPN 11% dari DPP. Rincian baris uji HKA tidak ada
di arsip, jadi empat baris event di bawah ini rekaan yang berjumlah 65.500.000.
```

### main > malamTahunBaru

Pada `const malamTahunBaru = tgl("2026-12-31T16:30:00Z");`

```text
23.30 WIB 31 Des
```

### main > pagiTahunBaru

Pada `const pagiTahunBaru = tgl("2026-12-31T17:30:00Z");`

```text
00.30 WIB 1 Jan
```

### main

Pada `await db.formatNomor.create({ data: { perusahaanId: pt.id, jenis: "penawaran", pola: "{SEQ3}/{KODE}/P1/{ROMAN}`

```text
deret bersama: penawaran dengan kunci deret yang sama melanjutkan urutan faktur
```

Pada `pastikan((await alokasi("faktur", tgl("2027-01-05T05:00:00Z"))) === "001/DPRO-INV2/I/2027" && (await nilaiPeng`

```text
reset tahunan
```

Pada `await db.formatNomor.create({ data: { perusahaanId: pt.id, jenis: "kwitansi", pola: "KW-{YY}{MM}-{SEQ2}", kunc`

```text
reset bulanan
```

Pada `await db.formatNomor.create({ data: { perusahaanId: pt.id, jenis: "tagihan-termin", pola: "TG-{SEQ}", kunciDer`

```text
tidak pernah reset
```

### main > sebelumSerentak

Pada `const sebelumSerentak = (await nilaiPenghitung("surat-ujpb", "2026"))!;`

```text
bersamaan: lima transaksi serentak mendapat nomor berbeda
```

### main

Pada `await db`

```text
alokasi di transaksi yang batal tidak memakan nomor
```

### main > kunciSurat

Pada `const kunciSurat = { perusahaanId_kunciDeret_periode: { perusahaanId: pt.id, kunciDeret: "surat-ujpb", periode`

```text
perbaikan tinjauan P08 butir 1: 20 nomor manual berurutan di atas penghitung dilompati sekaligus, penghitung ikut naik
```

### main

Pada `await db.penghitungNomor.update({ where: kunciSurat, data: { nilai: 1000 } });`

```text
blok kedua lompatan: 600 nomor terpakai di atas penghitung (lebih dari satu blok 500)
```

### main > nilaiMaks

Pada `const nilaiMaks = 2_147_483_647;`

```text
tidak ada nomor bebas dalam batas (di sini batas nilai kolom penghitung): galat menyebut nomor bentrok, penghitung tetap
```

### main

Pada `await db.penghitungNomor.update({ where: kunciSurat, data: { nilai: nilaiMaks } });`

```text
perbaikan tinjauan P10 butir 8: penghitung tepat di batas kolom int memberi pesan, bukan galat Postgres mentah,
dan setelNomorTerakhir menolak nilai di atas NOMOR_TERAKHIR_MAKS
```

### main > alokasiDenganDbBiasa

Pada `const alokasiDenganDbBiasa = () =>`

```text
perbaikan tinjauan P08 butir 9: TypeScript menolak db biasa (tsc di CI gagal bila baris berikut tidak lagi galat)
```

### main

Pada `for (const [label, isian] of [["lebar nol", "071/DPRO\u200B"], ["RLO", "071/\u202EORPD"], ["BOM di tengah (BOM`

```text
perbaikan tinjauan P08 butir 7: karakter format dan kendali C1 ditolak, nomor dinormalkan NFC
```

Pada `await harusDitolak("terbilang bukan angka", async () => terbilangRupiah("abc"), "Angka tidak valid: abc");`

```text
perbaikan tinjauan P08 butir 14: masukan tidak sah memakai pesan yang sama dengan D(); tanda diperiksa setelah pembulatan
```

### main > berkasKlien

Pada `const berkasKlien = ["src/lib/nilaiBaris.ts", "src/lib/cetak/tipe.ts", "src/lib/cetak/format.ts", "src/lib/cet`

```text
perbaikan tinjauan P08 butir 12: impor dibaca dari isi berkas utuh (termasuk impor bertingkat baris), lalu impor
nilai ke @/lib/* ditelusuri rekursif supaya impor tidak langsung juga diperiksa
```

### main > polaTerlarang

Pada `const polaTerlarang = /^(?:@\/lib\/db|@\/prisma-klien\/client|@\/lib\/otentikasi|@\/lib\/berkas|@\/lib\/log|no`

```text
perbaikan tinjauan P10 butir 5: modul bawaan Node lain, impor relatif (dinormalkan ke alias @/), import() dinamis,
dan require() ikut diperiksa
```

### main > keBerkas

Pada `return null;`

```text
coba calon berikutnya
```

### main

Pada `if (jenisTipe) continue;`

```text
impor tipe dihapus saat kompilasi
```

## skrip/uji-tinjau-akhir.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### K

Pada `const K = "TTA";`

```text
Uji regresi temuan tinjauan akhir (TEMUAN-TINJAU-AKHIR.md, HEAD 0eb4aff). Tiap bagian memakai skenario gagal yang
ditemukan peninjau dan memastikan skenario itu kini ditolak.
 1. Alokasi bertanggal mundur tidak boleh memakai biaya yang sudah dialokasikan dokumen bertanggal lebih akhir.
 2. Jurnal biaya asal yang sudah dialokasikan tidak bisa dihapus (jurnal umum, dokumen kas); kartu Integritas
    menangkap beban tanpa proyek yang negatif.
 3. Barang titipan klien atau nonaktif ditolak server di baris BARU penawaran dan pesanan (permintaan langsung);
    baris lama di penawaran yang diubah tetap boleh.
 4. Paket aktif tidak boleh memuat komponen titipan atau nonaktif, dari dua arah: mengisi komponen paket aktif, dan
    menandai titipan atau menonaktifkan item yang jadi komponen paket aktif; mengaktifkan paket berkomponen kotor.
 5. Harga jual dan harga minimum Barang lewat data induk wajib `katalog.kelola`; Gudang tetap bisa mengubah kolom lain.
 6. Jurnal berproyek X yang ditandai proyek Y tidak mengosongkan baris X (tandaiProyek dan trigger jurnal_proyek_ke_baris).
Data uji berawalan TTA dan dibuang di awal dan akhir.
```

### bersihkan > aju

Pada `const aju = await db.pengajuanPerubahan.findMany({ where: { sasaran: { startsWith: K } }, select: { nomor: tru`

```text
pengajuan Harga Minimum dari Admin (src/lib/pengajuanPerubahan.ts) beserta log dan notifikasinya
```

### main > hariIni

Pada `const hariIni = new Date().toISOString().slice(0, 10);`

```text
jurnal umum dan kas keluar selalu bertanggal hari ini, jadi alokasinya juga hari ini
```

### main

Pada `aturPersetujuan(true);`

```text
dokumen kas hanya ada saat alur persetujuan hidup (mode langsung hanya membuat jurnal KK)
```

Pada `await biaya(kas.id, b2.id, 60_000, hariIni, "kredit beban mentah");`

```text
tiru data lama yang rusak: kredit beban tanpa proyek langsung lewat catatJurnal (bukan jalur aksi)
```

### main > isiBarang

Pada `const isiBarang = (ubah: Record<string, string | number>) =>`

```text
isian formulir ubah lengkap (bidang kosong = dihapus), harga hanya ikut bila disebut
```

### main > isiBarangGudang

Pada `const isiBarangGudang = (ubah: Record<string, string | number>) =>`

```text
Gudang tidak menerima harga sama sekali (tahap 1 butir 1): formulirnya tanpa isian harga, dan harga apa pun yang
terkirim ditolak, termasuk nilai yang sama dengan nilai lama (kalau diterima, Gudang bisa menebak harga lewat galat)
```

### main

Pada `await denganPeran("GUDANG", () => harusDitolak("Gudang mengubah warna tanpa isian harga (formulir tanpa harga)`

```text
Gudang hanya menambah barang (tahap 1 butir 2): mengubah tanpa isian harga pun ditolak
```

### main > ajuGdg

Pada `const ajuGdg = await db.pengajuanPerubahan.findFirst({ where: { barangId: gdg.id, statusPersetujuan: "MENUNGGU`

```text
Harga Minimum dari selain Pemilik menjadi pengajuan (keputusan pemilik sesudah panduan Admin); harga jual langsung
```

### main

Pada `` await db.$executeRaw`UPDATE "Jurnal" SET "proyekId" = ${prA.id} WHERE "id" = ${j6b.id}`; ``

```text
tiru data lama: kepala A padahal satu baris kosong
```

## skrip/uji-ukuran-segmen.ts

### latin1

Pada `const latin1 = (b: Uint8Array) => Buffer.from(b).toString("latin1");`

```text
Uji ukuran huruf per segmen di KanvasCetak dan sel tabel (sisa P30). Tanpa basis data.
 1. Positif: segmen berukuran lebih kecil diukur dan digambar dengan ukurannya sendiri (lebar lebih sempit, operator
    Tf di PDF), sejajar pada garis dasar yang sama, tinggi baris tetap dari ukuran dasar, dan tercatat di perekam.
 2. Tidak berubah: teks tanpa ukuran segmen, atau berukuran sama dengan ukuran dasar, menghasilkan PDF, perekam, dan
    ukuran yang sama persis dengan sebelumnya (tanpa kunci `potongan` di perekam).
 3. Sel tabel: segmen kecil di sel Segmen[] dan sel berbutir, kata yang dipotong per huruf, ukuran tidak sah jatuh
    ke ukuran dasar, baris tabel tidak lebih tinggi karena segmen kecil.
```

### isiAliran

Pada `function isiAliran(b: Uint8Array): string {`

```text
Isi aliran halaman PDF (yang bisa di-inflate), tanpa tanggal pembuatan.
```

Pada `return hasil.join("\n");`

```text
gambar atau aliran tanpa kompresi
```

### operasiTeks

Pada `function operasiTeks(pdf: Uint8Array): { ukuran: number; y: number }[] {`

```text
Pasangan (ukuran Tf, y garis dasar dari Tm) per potongan teks (operator TJ) di aliran konten, berurutan; potongan beruntun berukuran sama digabung.
```

### main > wNama

Pada `const wNama = { lebar: k.ukur("Nama d", OPSI).lebar - k.ukur("d", OPSI).lebar };`

```text
"Nama " dengan spasi: ukur membuang spasi penutup baris, jadi hitung dari "Nama d" dikurangi "d"
```
