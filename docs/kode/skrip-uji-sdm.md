# Catatan kode: skrip uji sdm

## skrip/uji-impor-karyawan.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### AW

Pada `const AW = "UJIIMP";`

```text
Impor karyawan CSV dan XLSX: pembaca lembar kerja, templat, pratinjau galat per baris, simpan atomik. Kode UJIIMP.
```

### main > lembarXml

Pada `const lembarXml = Buffer.from('<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Kode</t></is></`

```text
zip bomb (temuan tinjau T1 no. 5): bagian lain tidak diurai, bagian yang dibaca dibatasi total ukuran terurai
```

## skrip/uji-log-sdm.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil halaman dan pustaka di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### AWALAN

Pada `const AWALAN = "UJLSDM-";`

```text
Kebocoran nilai gaji lewat Log Aktivitas (temuan penyusunan panduan Admin). Catatan SDM lama ditulis tanpa modul,
sehingga terlihat bagi semua pemegang log-aktivitas.lihat, termasuk Admin yang tidak punya hak SDM. Uji ini:
 1. catatan tanpa modul berjenis SDM (JENIS_LOG_SDM) tidak terlihat Admin di syaratLogTerlihat, halaman Log
    Aktivitas (daftar dan pencarian), dan panel Sistem beranda; Pemilik tetap melihatnya;
 2. catatan bermodul sdm juga tertutup bagi Admin;
 3. tidak ada lagi catatan SDM tanpa modul di basis data selain baris uji (migrasi 20261208090000_log_sdm terpasang);
 4. tiap pencatat log langsung (logAktivitas.create) yang menulis jenis SDM juga menulis modul "sdm", dan dokumen
    persetujuan SDM (Penggajian, Setoran PPh 21) memakai modulLog "sdm".
Baris uji bernomor berawalan UJLSDM- dan dihapus di awal dan akhir.
```

### berkasSumber

Pada `function berkasSumber(folder: string): string[] {`

```text
Semua berkas .ts/.tsx di bawah folder (tanpa klien Prisma hasil generate).
```

### panggilanCreate

Pada `function panggilanCreate(teks: string): string[] {`

```text
Isi argumen panggilan logAktivitas.create( ... ) sampai kurung penutupnya.
```

## skrip/uji-payroll-gabungan.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### n

Pada `const n = (v: { toString(): string } | null | undefined) => Number(v ?? 0);`

```text
Payroll gabungan ujung ke ujung: gaji bulanan karyawan X di perusahaan uji (komponen gaji berversi, kasbon lewat
1-1700, Januari sampai Desember: TER lalu Pasal 17 setahun), lalu Honor Event dari rekap absen untuk proyek milik
perusahaan uji yang dibukukan di DPRO (keputusan user sesudah tahap 2 no. 1) dengan crew DPRO (A, B lepas; Y inhouse):
aturan versi 409, penggantian draf, tanggal wajib bulan acara, pelunasan lewat kas, honor inhouse dilunasi gaji
bulanan DPRO, pembatalan berantai (honor yang sudah dilunasi ditolak), subledger Integritas, serta API integrasi
(HMAC, Traefik, Idempotency-Key).
```

### main

Pada `process.env.UJI_PERUSAHAAN = pt.id;`

```text
lingkup aksi = perusahaan uji
```

### main > a

Pada `` const a = await db.karyawan.create({ data: { kode: `PGJD-A-${tag}`, nama: "Andi Crew", jenis: "FREELANCE", npw ``

```text
crew honor selalu karyawan DPRO
```

### main > ajukan

Pada `const ajukan = formulir({ karyawanId: x.id, berlakuMulai: "2025-01", gajiPokok: 10_000_000, hariKerja: 22, ala`

```text
---------- komponen gaji berversi ----------
```

### main

Pada `await harusDitolak("kas keluar ke 1-1700 tanpa karyawan ditolak", () => buatKasKeluar(formulir({ akunKasId: ka`

```text
---------- kasbon lewat 1-1700 ----------
```

Pada `for (let m = 1; m <= 11; m++) {`

```text
---------- gaji Januari sampai Desember 2025 ----------
```

Pada `pastikan(n(bj.brutoPajak) === 10_000_000 && n(bj.pph21) === 200_000 && bj.metodePph === "TER_A" && n(bj.diteri`

```text
tanpa BPJS: bruto pajak 10.000.000 x TER A 2% = 200.000; diterima 10 jt - 200.000 = 9.800.000
```

Pada `pastikan(des.baris[0].metodePph === "PASAL17_TAHUNAN" && n(des.baris[0].pph21) === 800_000, "Desember: Pasal 1`

```text
bruto setahun 120 jt - biaya jabatan 6 jt - PTKP 54 jt = PKP 60 jt -> PPh setahun 3.000.000 - 11 x 200.000 = 800.000
```

### main > kunci

Pada `const kunci = process.env.INTEGRASI_ABSEN_KUNCI!, rahasia = process.env.INTEGRASI_ABSEN_RAHASIA!;`

```text
---------- API integrasi lewat rute ----------
```

### main > minta > headers

Pada `headers: { "Content-Type": "application/json", ...headerTanda({ kunci, rahasia, metode, pathQuery, badan, wakt`

```text
Idempotency-Key ikut ditandatangani (kontrak 2 Des 2026)
```

### main > sahUntuk

Pada `const sahUntuk = async (req: Request, res: Response) =>`

```text
Jawaban rute wajib bertanda tangan Produksia dan terikat ke X-Tanda permintaannya.
```

### main > tukar

Pada `` const tukar = minta("PUT", pathCrew, badanCrew, { "Idempotency-Key": `${kunciIdem}-a` }); ``

```text
Idempotency-Key ikut ditandatangani: kunci ditukar sesudah tanda tangan dibuat ditolak 401
```

### main > besar

Pada `const besar = JSON.stringify({ nama: "x".repeat(1_100_000), telepon: null, aktif: true, bank: { rekening: null`

```text
badan lebih dari 1 MB ditolak 413 sebelum dibaca
```

### main > kunciMacet

Pada `` const kunciMacet = `${kunciIdem}-macet`; ``

```text
klaim Idempotency-Key "sedang diproses" yang macet lebih dari 5 menit diklaim ulang
```

### main

Pada `pastikan((await terapkanAcaraAbsen(String(eventId), { proyekId: "tidak-ada", nama: "x", mulai: null, selesai: `

```text
---------- tautan acara dan rekap ----------
```

Pada `aturPersetujuan(true);`

```text
---------- Honor Event (dibukukan di DPRO) ----------
```

Pada `process.env.UJI_PERUSAHAAN = PERUSAHAAN_UTAMA;`

```text
honor dan gaji crew DPRO
```

Pada `pastikan(n(ba.pph21) === 15_000 && ba.metodePph === "TER_HARIAN" && n(ba.diterima) === 2_985_000, "honor A 3.0`

```text
A ber-NPWP 3 jt / 2 hari = 1,5 jt sehari: TER harian 0,5% = 15.000. B tanpa NPWP 1 jt / 2 hari: 0,5% x 120% = 6.000.
```

Pada `await db.karyawan.update({ where: { id: a.id }, data: { bankRekening: "1111222233", bankAtasNama: "Andi Crew" `

```text
---------- rekening berubah memblokir pelunasan sampai diverifikasi (T2 no. 4) ----------
```

Pada `await db.karyawan.update({ where: { id: a.id }, data: { rekeningDiubahOlehId: superadmin.id } });`

```text
seolah superadmin yang mengubah lewat formulir
```

### main > ajukanY

Pada `const ajukanY = formulir({ karyawanId: y.id, berlakuMulai: "2026-01", gajiPokok: 10_000_000, hariKerja: 22, al`

```text
---------- honor inhouse dilunasi gaji bulan event (DPRO) ----------
```

### main > bawaanNov

Pada `const bawaanNov = await siapkanGajiBulanan(db, PERUSAHAAN_UTAMA, "2026-11", [{ karyawanId: y.id }]);`

```text
Alpa gaji bulanan tidak diambil dari rekap event (rekap X memuat alpa 1 sesi), hanya dari isian SDM (temuan T2 no. 1)
```

### main > bn

Pada `const bn = nov.baris[0];`

```text
alpa 1 hari dari SDM -> potongan 10 jt / 22 = 454.545; bruto 10 jt - 454.545 + upah 500.000 = 10.045.455
```

### main

Pada `await harusDitolak("batal honor yang sudah dibayar lewat gaji ditolak", () => hapusDokumen("penggajian", he.id`

```text
---------- pembatalan berantai ----------
```

### main > eventDpro

Pada `const eventDpro = acak + 7;`

```text
---------- proyek milik DPRO: jurnal bertanda proyek; honor belum dilunasi boleh dibatalkan ----------
```

### main > hutangPph

Pada `const hutangPph = await db.akun.findUniqueOrThrow({ where: { kode: "2-1310" } });`

```text
---------- Setoran PPh 21 (keputusan 4): dokumen maker-checker per masa, acuan penjaga pembatalan ----------
```

### main > jejak

Pada `const jejak: string[] = [];`

```text
T2 no. 9: dua transaksi yang memotong kasbon karyawan yang sama berjalan berurutan
```

### bersihkan

Pada `async function bersihkan(perusahaanId: string) {`

```text
Hapus semua data perusahaan uji (dipanggil di akhir, dan di awal untuk sisa run yang gagal di tengah).
```

Pada `await db.karyawan.deleteMany({ where: { OR: [{ perusahaanId }, { absenUserId: { in: karyawan.map((k) => (k.abs`

```text
crew yang dibuat lewat PUT karyawan-absen (perusahaan utama) memakai absenUserId acak + 50
```

### bersihkanDpro

Pada `async function bersihkanDpro() {`

```text
Hapus data uji di sisi DPRO: crew berkode PGJD-*, proyek PGJD-P-*, honor dan gaji yang memuat crew itu, kasbon,
jurnal, rekap, dan tautan acaranya. Dipanggil di awal (sisa run gagal) dan di akhir.
```

### bersihkanDpro > nomor

Pada `const nomor = (await db.penggajian.findMany({ where: { id: { in: gaji.map((g) => g.id) } }, select: { nomor: t`

```text
jurnal pembalik pelunasan dan jurnal lain yang menyebut nomor dokumen uji
```

## skrip/uji-penggajian.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### n

Pada `const n = (v: { toString(): string }) => Number(v);`

```text
Siklus SDM/Penggajian: proses gaji satu periode untuk beberapa karyawan (gaji pokok, tunjangan,
potongan), jurnal Dr Beban Gaji Pokok + Tunjangan / Cr Hutang Potongan / Cr Kas-Bank, dan terhubung
otomatis ke Laba Rugi (akrual & kas), Arus Kas, dan periksaSinkron tanpa kode tambahan di laporan itu.
```

### main > upahHarian

Pada `const upahHarian = await db.akun.findUniqueOrThrow({ where: { kode: "5-2200" } });`

```text
Upah Harian
```

### main > periodeUji

Pada `` const periodeUji = `2019-0${(tag % 8) + 1}`.slice(0, 7); ``

```text
periode lampau unik & tidak dipakai suite lain
```

### main > kasReport

Pada `const kasReport = await labaRugiKas(db, periodeLaporan);`

```text
periode 2019 dipakai khusus uji ini (kode unik per run), jadi kasReport bulan itu murni dari jurnal penggajian ini:
Cr Kas 4.650.000 dipecah per akun lawan → Dr Beban (gross 4.800.000, "pengeluaran") dan Cr Hutang Potongan
(150.000, belum jadi kas keluar bulan ini → "penerimaan lain"); bersih -4.650.000, sama dengan kas yang keluar.
```
