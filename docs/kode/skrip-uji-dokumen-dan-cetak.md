# Catatan kode: skrip uji dokumen dan cetak

## skrip/uji-berkas.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server dan pustaka di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### P

Pada `const P = "UJIB-";`

```text
Uji pustaka berkas, aksi berkas, dan jalur publik (P06, D7 §9.2): deteksi tipe, nama, unggah, hak per berkas,
pembatasan folder dan proyek, pratinjau/unduh, ubah, buang/pulihkan/hapus permanen, tautan bagi, folder buatan,
lampiran yatim, pembantu domain, pencarian, dan log berkas. Semua data berawalan UJIB- (pengguna uji-berkas-),
dibersihkan di awal dan di akhir; FolderBerkas dikembalikan ke potret awal.
```

### sebagaiPeran

Pada `async function sebagaiPeran<T>(peran: PeranPengguna, fn: () => Promise<T>): Promise<T> {`

```text
Menjalankan aksi sebagai peran tiruan (UJI_PERAN). PEMILIK = tanpa UJI_PERAN.
```

### fdGanda

Pada `function fdGanda(isian: [string, string][]): FormData {`

```text
FormData dengan nilai ganda (getAll).
```

### bersihkanData

Pada `await db.logAktivitas.deleteMany({ where: { OR: [{ nomor: { startsWith: P } }, { modul: "berkas", nomor: { con`

```text
sisa log putaran yang terhenti di tengah (pastikan langsung keluar tanpa melewati bersih-bersih akhir)
```

### cocokMatcherProxy

Pada `function cocokMatcherProxy(matcher: readonly string[]): (jalur: string) => boolean {`

```text
Pencocok matcher proxy memakai fungsi Next yang sama dengan unstable_doesMiddlewareMatch (getMiddlewareMatchers dan
getMiddlewareRouteMatcher). Dijalankan di proses node terpisah karena modul analisis Next tidak bisa dimuat sesudah
next/headers di proses skrip ini (AsyncLocalStorage tiruan).
```

### main > lewatProxy

Pada `const lewatProxy = cocokMatcherProxy(configProxy.matcher);`

```text
perbaikan tinjauan P06 butir 1: /api/berkas tidak melewati proxy, rute lain tetap
```

### main

Pada `pastikan(!lewatProxy("/api/cetak/kop/x/aset") && !lewatProxy("/api/cetak") && lewatProxy("/api/cetakx") && lew`

```text
tinjauan P31 S1: unggah gambar kop juga tidak disangga proxy; rute cetak GET (/cetak/...) tetap lewat proxy
```

### main > sumber

Pada `` const sumber = (f: string) => readFileSync(`src/${f}`, "utf8"); ``

```text
perbaikan tinjauan P07 butir 1 dan 5 (diperiksa dari sumber karena tidak ada uji peramban): dialog pratinjau lewat
portal ke document.body, dan keempat teks sukses D7 §7.10 dipasang sebagai pesan tingkat halaman
```

### main > emoji

Pada `` const emoji = bersihkanNamaBerkas(`${"a".repeat(195)}\u{1F600}\u{1F600}.pdf`, "pdf"); ``

```text
perbaikan tinjauan P06 butir 4: pemotongan tidak membelah pasangan surrogate
```

### main

Pada `pastikan(bersihkanNamaBerkas("faktur\u202Efdp.zip", "zip") === "fakturfdp.zip", "U+202E (RLO) dibuang");`

```text
butir 5: karakter arah teks, lebar nol, BOM, C1, pemisah baris dibuang
```

Pada `pastikan([PEMILIK, ADMIN, KASIR, SOSMED, IKLAN, DESAINER].every(bolehUnggahSesuatu) && !bolehUnggahSesuatu(ses`

```text
perbaikan tinjauan P06 butir 6: rute menolak 403 sebelum badan dibaca bila tidak ada tujuan unggah sama sekali
```

### main > fdKecil

Pada `const fdKecil = new FormData();`

```text
butir 1: aliran badan dipotong di batas
```

### main > klienPutus

Pada `const klienPutus = new Proxy(db, {`

```text
galat Prisma dari pembacaan perusahaan dilempar (jadi 500 di rute), bukan diteruskan ke klien sebagai 400
```

### main

Pada `await sebagaiPeran("PEMILIK", () => jalankan("FAKTUR peranBoleh kosong", () => simpanAksesFolder(fdGanda([["fo`

```text
peranBoleh kosong: hanya akses penuh
```

Pada `pastikan(unduh.kepala["Cache-Control"] === "private, no-store" && unduh.kepala.ETag === undefined, "unduh: pri`

```text
perbaikan tinjauan P06 butir 7: unduhan tidak pernah 304 dan tidak disimpan cache peramban
```

### main > ganda

Pada `` const ganda = await unggahSukses(PEMILIK, `${P}laporan.pdf.pdf`, CONTOH.pdf); ``

```text
perbaikan tinjauan P07 butir 3: nama yang tidak diubah di panel Ubah tetap persis, walau dibangun ulang akan berbeda
```

### main

Pada `pastikan((await idTerlihat(PEMILIK, { id: jpg.id, sampah: true })).size === 0 && (await idTerlihat(PEMILIK, { `

```text
perbaikan tinjauan P07 butir 2: sorot di Sampah (saring id + sampah) hanya menemukan berkas yang dibuang
```

### main > lamProyekKasir

Pada `` const lamProyekKasir = await unggahSukses(PEMILIK, `${P}lampiran-proyek.pdf`, CONTOH.pdf, { jenisEntitas: "pro ``

```text
perbaikan tinjauan P07 butir 6: pemegang hak hapus tanpa berkas.bagikan tetap melihat dan boleh mencabut tautan aktif
```

### main > kepalaPublik

Pada `const kepalaPublik = await periksaTautanPublik(db, bagi.token);`

```text
perbaikan tinjauan P06 butir 8: HEAD tanpa isi dan tanpa menaikkan penghitung
```

### main > bagiIklan

Pada `` const bagiIklan = await sebagai(`${PENGGUNA_UJI}iklan`, async () => buatTautanBagiBerkas(db, (await penggunaSa ``

```text
pembuat tautan boleh mencabut tautannya sendiri tanpa hak hapus berkas
```

### main > serentak

Pada `const serentak = await Promise.allSettled(Array.from({ length: 6 }, () => buatTautanBagiBerkas(db, PEMILIK, do`

```text
perbaikan tinjauan P06 butir 9: enam permintaan serentak saat 7 aktif, hanya tiga yang lolos
```

### main > balapan

Pada `let balapan: Promise<string> | undefined;`

```text
perbaikan tinjauan P08 butir 4: buang dikomit selagi pembuatan tautan menunggu kunci baris; tautan tidak boleh
terbuat, karena tautan itu akan hidup lagi saat berkas dipulihkan
```

### main

Pada `for (let i = 0; i < 500 && !sudahMenunggu; i++) {`

```text
perbaikan tinjauan P10 butir 10: tunggu sampai sesi lain benar-benar menunggu kunci baris ini (bukan jeda tetap),
supaya jalur "dibuang selagi menunggu kunci" yang teruji, bukan pemeriksaan awal
```

### main > diKontrak2

Pada `` const diKontrak2 = await unggahSukses(PEMILIK, `${P}kontrak-2.pdf`, CONTOH.pdf, { folderKode: "KONTRAK_UJIB" } ``

```text
perbaikan tinjauan P07 butir 4: berkas di Sampah menahan folder, berkas yang sudah dihapus permanen tidak
```

### main > refTugas

Pada `` const refTugas = await unggahSukses(PEMILIK, `${P}ref.jpg`, CONTOH.jpeg, { jenisEntitas: "tugas-desain", entit ``

```text
daftarBerkasAktifEntitas tidak bergantung hak pembaca; tag REFERENSI ikut membaca tag null
```

### main

Pada `await db.konten.update({ where: { id: konten.id }, data: { diarsipkanPada: new Date() } });`

```text
pembaca registri jenis domain baru
```

### main > tiruan

Pada `` const tiruan = (nomor: string, folderKode: string, jenisEntitas: string | null) => ({ id: `ujib-${nomor}`, nam ``

```text
perbaikan tinjauan P06 butir 2 dan 3: folder kunci dan hak lihat jenis lampiran ikut menyaring log
```

## skrip/uji-cetak.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil pustaka di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### AWALAN

Pada `const AWALAN = "CTK-UJI";`

```text
Uji kop, penyaji, dan tata letak HKA (P30, D3 §9.1 bagian pemilihan kop dan template, tanda tangan, stempel, tata
letak): pemilihan kop (?kop, kop dokumen, kop bawaan, kop pertama, polos), identitas kop menimpa perusahaan,
template, ukuran, tampilan event, gaya angka, judul, tanda tangan dan stempel hanya untuk bukan draf dan pemegang
tanda-tangan-cetak.buat (ADMIN ttd=1 bertanda tangan, KASIR tidak), stempel DRAF yang tidak bisa dimatikan, semua
tata letak dan ukuran menghasilkan PDF sah di bawah 1 detik, aset kop dari Berkas (isi dihapus, berkas dibuang,
gambar rusak, berkas kop lain jatuh ke aset bawaan repo), batas unggahan aset kop sebelum periksaGambar,
konsistensi kop dokumen, dan penjaga impor data contoh. Perusahaan, kop, template, dan berkas uji (awalan CTK)
dibuat lewat db lalu dihapus. Aset tanda tangan uji adalah gambar buatan sendiri, bukan tanda tangan asli.
```

### pngPolos

Pada `function pngPolos(lebar: number, tinggi: number, opsi: { rusak?: boolean; lebarKepala?: number } = {}): Uint8A`

```text
PNG RGBA 8-bit buatan sendiri (D3 §9.1); `rusak` = IDAT bukan zlib, `lebarKepala` menimpa lebar di IHDR saja.
```

### data

Pada `function data(nama: NamaContoh, perusahaanId: string, ubah: (d: DokumenCetakPenjualan) => void = () => {}): Do`

```text
Data contoh D2 sebagai milik perusahaan uji, dengan perubahan opsional.
```

### unggahAset

Pada `async function unggahAset(kop: { id: string; perusahaanId: string }, jenis: JenisAsetKop, isi: Uint8Array, lai`

```text
Aset kop lewat Berkas privat (jenisEntitas kop-surat, folder KOP), seperti hasil unggah P31.
```

### direktifKlien

Pada `function direktifKlien(isi: string): boolean {`

```text
Berkas sumber .ts/.tsx di bawah src.
```

Pada `function direktifKlien(isi: string): boolean {`

```text
Berkas diawali direktif "use client" sesudah komentar dan baris kosong (tinjauan P30 T9).
```

### imporLokal

Pada `function imporLokal(berkas: string): string[] {`

```text
Impor lokal (@/ dan relatif) satu berkas, diselesaikan ke jalur berkas.
```

### main

Pada `harusGagal("aset kosong", () => periksaAsetKop(new Uint8Array()), PESAN_ASET_KOSONG);`

```text
batas aset kop sebelum periksaGambar
```

Pada `harusGagal("aset IHDR 7000 piksel", () => periksaAsetKop(pngPolos(16, 16, { lebarKepala: 7000 })), PESAN_ASET_`

```text
IHDR menyatakan 7000 piksel: ditolak dari kepala tanpa mengurai piksel (IDAT sengaja tidak cocok)
```

Pada `pastikan(galatTemplate("FAKTUR", "DPRO_PROPOSAL", "A4", null)?.includes("tidak bisa dipakai untuk") === true, `

```text
template dan preset
```

### main > polos

Pada `const polos = kopPolos(p1.id);`

```text
identitas: kop menimpa perusahaan, kosong = perusahaan
```

### main

Pada `await db.kopSurat.update({ where: { id: beta.id }, data: { alamat: "Jl. Kop Beta 7", judulMerek: "Merek Beta",`

```text
identitas kop menimpa perusahaan di PDF
```

Pada `await db.kopSurat.update({ where: { id: beta.id }, data: { gayaEntitas: "DPRO" } });`

```text
template: tata letak, ukuran, gaya angka, judul
```

Pada `{`

```text
tampilan event
```

### main > m

Pada `const m: MasukanTataLetak = {`

```text
stempel null langsung di MasukanTataLetak tidak mematikan DRAF (catatan tinjauan P29)
```

### main

Pada `await unggahAset(beta, "STEMPEL", pngPolos(40, 40));`

```text
stempel e-meterai di tampilan event rinci faktur
```

Pada `for (const tl of ["HKA_STANDAR", "HKA_BERMEREK", "HKA_SURAT", "HKA_MINIMAL"] as const) {`

```text
tata letak HKA dengan angka uji HKA (spec/02 §4)
```

### main > r

Pada `const r = buatPerekam();`

```text
penawaran tagihan termin tanpa baris: baris dari konteks termin
```

### main > waktu

Pada `const waktu: string[] = [];`

```text
T1: font terdaftar memakai cache pdfkit, jadi waktu render tidak lagi sebanding jumlah potongan teks. Penjaga
utamanya _fontCount di bawah; batas jam dinding 500 x 3.000 dilonggarkan ke 10 detik supaya mesin sibuk tidak
memberi kegagalan palsu, sedangkan regresi besar (puluhan detik) tetap tertangkap (tinjauan P32 S2).
```

### main > lebar

Pada `const lebar = (t: string, ukuran: number) => k.ukur(t, { x: 0, lebar: 1e6, ukuran, font: "R" }).lebar;`

```text
lebar kata disimpan per kanvas: ukuran ulang memberi hasil yang sama dengan ukuran pertama
```

### main

Pada `{`

```text
T2: baris kosong di tengah yang melewati slot tidak menelan sisa teks diam-diam
```

Pada `{`

```text
T3: baris rekening pindah halaman utuh, tidak turun ke ikon sosial atau kaki
```

### main > yatim

Pada `const yatim: number[] = [];`

```text
R1 tinjauan P32: judul "BAYAR KE:" minimal selalu sehalaman dengan baris rekening pertamanya
```

### main

Pada `{`

```text
T4: alamat dan terima dari berbaris banyak tidak meluap keluar kertas
```

Pada `{`

```text
T5: awalan rupiah tabel surat seragam "Rp. "
```

Pada `{`

```text
T6: tinta minimal = warna aksen kop
```

Pada `for (const tampilan of ["RINCI", "RINGKAS"] as const) {`

```text
T7: retur tanpa pembayaran tercetak di tampilan event
```

## skrip/uji-dokumen-event.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### AWALAN_KODE

Pada `const AWALAN_KODE = "EVT";`

```text
P23: alur penuh dokumen penjualan mode event lewat aksi (D2 §9.2 uji-dokumen-event, angka D2 §4.1):
 1. data uji; 2. penolakan buatPenawaran (tanpa dokumen tersimpan); 3. mode STANDAR memaksa frekuensi dan seksi netral;
 4. penawaran EVENT tiga baris dengan baris bebas, diskon, fee, termin, teks; 5. konversi menyalin kolom, baris, termin;
 6. SJ mengurangi stok per unit (bukan per frekuensi); 7. uang muka termin dan batasnya; 8. faktur jalur ID dengan
 jurnal D2 §4.1 dan nomor cetak jalur langsung; 9. sinkron dan omzet pajak; 10. akun fee salah dan fee negatif;
 11. faktur lewat persetujuan; 12. retur jalur ID ber-fee; 13. pelunasan dan basis kas; 14. hak; 15. hapus berurutan.
Tambahan kontrak P23:
 16. dokumen di sesi tapussa (UJI_PERUSAHAAN) dan jurnalnya milik tapussa, rujukan milik perusahaan lain ditolak,
     nomor cetak per perusahaan saat dibuat;
 17. pengaturan pajak dari perusahaan dokumen, batas uang muka pesanan bertermin memakai nilai kontrak bruto pesanan
     (butir terakhir bisa dibayar penuh), pesanan tanpa termin memakai rumus lama, butir termin bruto 0 ditolak.
Semua data uji dihapus (dokumen lewat hapusDokumen), pemetaan fee dan HakAksesPeran dipulihkan, periksaSinkron sama.
```

### petaJurnal

Pada `async function petaJurnal(jurnalId: string | null | undefined) {`

```text
Debit dan kredit per akun satu jurnal.
```

### pelangganUji

Pada `` const pelangganUji = async () => (await db.pelanggan.findMany({ where: { kode: { startsWith: `PLG-${AWALAN_KOD ``

```text
Semua pelanggan uji (kode PLG-EVT...).
```

### bersihkan

Pada `async function bersihkan() {`

```text
Cadangan bila suite berhenti di tengah: hapus langsung dokumen dan data induk uji beserta jurnalnya.
```

### main

Pada `await db.logAktivitas.deleteMany({ where: { waktu: { gte: mulaiUji }, penggunaNama: { in: ["Skrip Uji", "Penga`

```text
log hapus dan persetujuan dokumen uji (nomor dokumen dipakai ulang pada putaran berikutnya)
```

### uji

Pada `await jalankan("PSJ EVENT kedua kru 2 × 3 hari, fee nominal 50.000", () =>`

```text
pesanan kedua (bagian 7, 10, 11): jasa 2 × 3 hari @ 100.000, fee nominal 50.000, termin 50% + sisa
```

### uji > lainLain

Pada `const lainLain = await db.barang.findUniqueOrThrow({ where: { kode: KODE_BARANG_LAIN } });`

```text
tinjauan P23 S2: JASA-LAIN dan nama barang katalog yang diganti juga butuh harga.nego
```

### uji

Pada `await sebagaiPeran("KASIR", () => harusDitolak("KASIR (tanpa harga.nego bawaan) mengganti nama barang katalog"`

```text
keputusan user 2 Des 2026: harga.nego hanya Admin, KASIR tidak lagi memegangnya secara bawaan
```

Pada `await db.notifikasi.deleteMany({ where: { judul: { contains: fj2.nomor } } });`

```text
notifikasi persetujuan (diminta, disetujui) untuk faktur uji dibuang supaya suite lain tidak terpengaruh
```

### bagianPerusahaanLain

Pada `async function bagianPerusahaanLain(d: { kas: { id: string }; modal: { id: string }; pelanggan: { id: string }`

```text
Bagian 16: dokumen dibuat di sesi tapussa (UJI_PERUSAHAAN) beserta jurnalnya milik tapussa; nomor cetak per perusahaan.
```

Pada `await harusDitolak("SJ pesanan tapussa dari gudang milik utama", () => buatPengiriman(formulir({ pesananId: ps`

```text
dokumen anak dibuat di sesi utama tetap milik tapussa (mewarisi induk, bukan lingkup)
```

### bagianPajakDanTermin

Pada `async function bagianPajakDanTermin(d: { kas: { id: string }; pelanggan: { id: string } }) {`

```text
Bagian 17: pengaturan pajak dari perusahaan dokumen, batas uang muka bertermin, butir termin bruto 0.
```

Pada `await jalankan("PSJ PKP bertermin 20.000.001, PPN 12%", () =>`

```text
pesanan bertermin dengan PPN pesanan 12% (berbeda dari tarif pengaturan 11%): batas uang muka = nilai kontrak bruto pesanan
```

Pada `await jalankan("PSJ PKP tanpa termin 1.000.000, PPN 12%", () => buatPesanan(formulir({ pelangganId: d.pelangga`

```text
pesanan tanpa termin: rumus lama dari pengaturan perusahaan pesanan (tarif 11%), bukan PPN pesanan
```

Pada `await jalankan("FJ PKP PPN 11%", () => buatFaktur(formulir({ pesananId: psjC.id, ppnPersen: 11, baris: [{ bari`

```text
faktur memakai pengaturan perusahaan pesanan: PPN 11% sah, jurnal PPN keluaran milik perusahaan PKP
```

### bagianPajakDanTermin > butirKecil

Pada `const butirKecil = [{ mode: "NOMINAL", nilai: "0.05" }, { mode: "NOMINAL", nilai: "0.01" }, { mode: "NOMINAL",`

```text
butir termin bernilai termasuk PPN 0 (tinjauan P22 R2): server dan pratinjau klien memberi pesan sama
```

## skrip/uji-harga-dokumen-gudang.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### HAK_LIHAT

Pada `` const HAK_LIHAT = DOKUMEN_UANG.map((k) => `${k}.lihat`); ``

```text
Gudang yang diberi hak dokumen jual dan beli lewat HakAksesPeran (tahap 1 butir 7, keputusan "sembunyikan angka"):
 1. Aturan: hak buat dan ubah dokumen uang ditolak bagi peran tanpa harga, hak lihat tetap boleh.
 2. Aksi: wajibHakAksi menolak faktur.buat dan penawaran.ubah walau haknya diberikan.
 3. Respons mentah HTTP (HTML dan RSC) daftar, detail, pratinjau, cetak, dan pencarian dokumen tidak memuat satu pun
    angka uang dokumen itu (semua kolom numerik header dan baris, kecuali jumlah barang). Admin sebagai pembanding
    wajib memuatnya. Butuh server hidup: ALAMAT=http://localhost:3471 npx tsx skrip/uji-harga-dokumen-gudang.ts.
Baris HakAksesPeran yang ditambahkan dibuang lagi di akhir, juga saat gagal.
```

### cek

Pada `function cek(kondisi: unknown, pesan: string) {`

```text
Seperti pastikan, tetapi tidak menghentikan proses supaya HakAksesPeran selalu dikembalikan di finally.
```

### cekDitolak

Pada `async function cekDitolak(label: string, fn: () => Promise<unknown>, potongan: string) {`

```text
Hak dokumen uang tidak masuk hak efektif peran tanpa harga, jadi aksi ditolak dengan pesan "tidak punya hak" biasa.
```

Pada `async function cekDitolak(label: string, fn: () => Promise<unknown>, potongan: string) {`

```text
Aksi harus melempar galat berisi potongan pesan; versi harusDitolak yang tidak menghentikan proses.
```

### angkaUang

Pada `async function angkaUang(tabel: string, id: string, tabelBaris?: string, kolomInduk?: string): Promise<string[`

```text
Angka uang dokumen: semua kolom numerik bernilai minimal 10.000, dalam tiga bentuk tulisan.
```

### dialihkanTanpaAkses

Pada `async function dialihkanTanpaAkses(res: Response): Promise<{ ok: boolean; teks: string }> {`

```text
Dialihkan ke tanpa akses: 3xx dengan Location, atau 200 dengan meta refresh redirect Next (halaman yang sudah mulai mengalir).
```

### ujiHttp > pj

Pada `const pj = dok[1].r;`

```text
dokumen fisik yang dibuka dari dokumen uang: surat jalan dan penerimaan barang tidak membawa harga pesanan
```

## skrip/uji-iklan-kop.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server dan route handler di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### K

Pada `const K = "UJI-IKK";`

```text
Uji kreatif iklan dari gambar kop di slot tanda tangan dan stempel (sisa P43, tinjauan P41 R3). Pelaku yang memegang
pengaturan.tulis dan kampanye.buat tetapi tidak memegang tanda-tangan-cetak.buat tidak boleh menautkan gambar tanda
tangan atau stempel sebagai kreatif iklan, dan pembaca kampanye tanpa hak itu tidak boleh melihat nama atau isinya.
 1. Positif: logo dan gambar kop yang sedang terpasang boleh menjadi kreatif bagi pelaku tanpa hak tanda tangan;
    pemegang tanda-tangan-cetak.buat (PEMILIK) boleh menautkan tanda tangan.
 2. Negatif: tanda tangan dan stempel (terpasang, diganti, atau dihapus ke Sampah) ditolak
    dengan satu pesan yang sama; ubah iklan ke gambar itu juga ditolak; gambar kop yang sudah dibuang ditolak.
 3. Pembaca: iklan berkreatif tanda tangan yang ditautkan PEMILIK tampil "tersembunyi" tanpa nama bagi pembaca tanpa
    hak tanda tangan, dan unduh lewat /api/berkas menghasilkan 404.
Data uji berawalan UJI-IKK; kop, berkas, kampanye, dan log uji dibuang; baris HakAksesPeran KASIR dipulihkan.
```

### png

Pada `function png(lebar: number, tinggi: number): Uint8Array {`

```text
PNG RGBA 8-bit buatan sendiri (pola uji-rute-cetak).
```

### unggahAsetKop

Pada `async function unggahAsetKop(kopId: string, jenis: string, isi: Uint8Array) {`

```text
POST unggah aset kop (badan multipart diserialisasi dulu supaya Content-Length terisi).
```

## skrip/uji-kop-sampah.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server dan route handler di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### K

Pada `const K = "KSM";`

```text
Uji berkas kop di Sampah (sisa P31 dan P33): slot gambar kop dicatat di Berkas.slotKop saat diunggah, sehingga
berkas yang sudah dilepas dari slotnya tetap bisa dinilai.
 1. Positif: pemegang pengaturan.tulis tanpa tanda-tangan-cetak.buat (KASIR sementara) melihat logo lama di Sampah
    (diganti dan dihapus) lewat ambilBerkasTerlihat dan daftar Sampah; PEMILIK melihat semuanya.
 2. Negatif: tanda tangan dan stempel di Sampah (diganti maupun dihapus) tetap tertutup bagi KASIR itu; berkas kop
    dengan slot tidak diketahui (null) tertutup; PEMILIK tetap melihatnya.
 3. Migrasi: pernyataan pemulihan di 20261115090000_berkas_slot_kop mengembalikan slot dari log kop dan dari
    pemasangan saat ini, lalu hasilnya sama dengan aturan di atas.
Data uji berawalan KSM; berkas dan kop uji dibuang permanen, log uji dibuang, baris HakAksesPeran KASIR dipulihkan.
```

### png

Pada `function png(lebar: number, tinggi: number): Uint8Array {`

```text
PNG RGBA 8-bit buatan sendiri (pola uji-rute-cetak).
```

### unggahAsetKop

Pada `async function unggahAsetKop(kopId: string, jenis: string, isi: Uint8Array) {`

```text
POST unggah aset kop (badan multipart diserialisasi dulu supaya Content-Length terisi).
```

### pernyataanPemulihan

Pada `function pernyataanPemulihan(): string[] {`

```text
Pernyataan UPDATE dari migrasi (tanpa ALTER TABLE), dipisah di titik koma akhir pernyataan.
```

## skrip/uji-lampiran-laporan-keuangan.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server dan halaman server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### K

Pada `const K = "LLK";`

```text
Uji daftar laporan keuangan proyek tersimpan di halaman keuangan proyek (sisa P38):
 1. Positif: sesudah Simpan PDF ke berkas, halaman memasang LampiranBerkas jenis laporan-keuangan-proyek untuk proyek
    itu (tanpa unggah manual) dan daftarnya memuat berkas yang baru disimpan; proyek lain tidak ikut.
 2. Hak akses: ADMIN (anggaran-proyek.lihat) melihat daftar; GUDANG ditolak halaman dan LampiranBerkas null.
 3. Negatif: folder KEUANGAN yang dibatasi ke peran lain menyembunyikan daftar dari ADMIN tanpa menyembunyikannya dari
    PEMILIK; berkas yang sudah dibuang ke Sampah tidak tampil.
Data uji berawalan LLK; berkas dan log uji dibuang, folder KEUANGAN dikembalikan, periksaSinkron sama di awal dan akhir.
```

### daftarDiHalaman

Pada `async function daftarDiHalaman(peran: string, proyekId: string): Promise<{ props: Record<string, unknown> | nu`

```text
Render halaman sebagai peran tertentu, lalu render LampiranBerkas yang dipasangnya; kembalikan id berkas yang terdaftar.
```

## skrip/uji-lampiran-termin.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server dan komponen server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### K

Pada `const K = "LTM";`

```text
Uji tagihan termin tersimpan di halaman detail pesanan (sisa P45): komponen TagihanTerminTersimpan memasang
TombolCetakDokumen (panel Cetak dengan Simpan PDF ke Lampiran) dan LampiranBerkas jenis rencana-termin per butir.
 1. Positif: butir yang sudah ditagih mendapat tombol Cetak dan daftar lampiran; PDF yang disimpan lewat aksi masuk
    ke lampiran butir itu (tag DOKUMEN); butir yang belum ditagih tersembunyi sampai punya berkas.
 2. Negatif: tanpa hak lihat pesanan komponen tidak menampilkan apa pun; tanpa hak unggah panel tanpa Simpan;
    butir kosong atau butir yang tidak ada tidak menampilkan apa pun.
 3. Hak akses: GUDANG tidak dapat menyimpan PDF tagihan termin dan LampiranBerkas butir tidak tampil baginya.
Data uji berawalan LTM; berkas uji dihapus permanen, periksaSinkron sama di awal dan akhir. Tidak ada baris
HakAksesPeran yang dibuat: pengguna tanpa hak tertentu dibentuk langsung sebagai PenggunaSesi.
```

### cariSemua

Pada `function cariSemua(n: ReactNode, tipe: unknown, hasil: ReactElement<Record<string, unknown>>[] = []): ReactEle`

```text
Semua elemen bertipe tertentu di pohon hasil komponen async (renderToStaticMarkup tidak bisa merender komponen async).
```

### main

Pada `pastikan(!idLampiran(await rakit(pemilik)).includes(butirDp.id), "butir yang belum ditagih dan tanpa berkas ti`

```text
butir yang belum ditagih muncul bila sudah punya berkas yang terlihat
```

## skrip/uji-mesin-cetak.ts

### latin1

Pada `const latin1 = (b: Uint8Array) => Buffer.from(b).toString("latin1");`

```text
Uji mesin PDF dasar (P09, D3 §1.4, §1.5, §3.10, §6.4): aset bawaan dan larangan TTD/cap/KTP/NPWP, checksum font,
konfigurasi Next, validasi gambar sinkron (PNG rusak ditolak tanpa mematikan proses), KanvasCetak A4/A5/A5L,
teks Carlito tertanam, pemecah baris, gambar ditanam sekali, lapisan dan stempel, serta gambarTabel dengan kepala
berulang dan baris yang tidak terpotong. Tidak menyentuh basis data.
```

### tabel

Pada `let tabel: number[] | null = null;`

```text
---------- Pembuat PNG/JPEG uji ----------
```

### kanvasUji

Pada `function kanvasUji(kertas: Kertas = KERTAS.A4, perekam: Perekam = buatPerekam(), lapisan?: Parameters<KanvasCe`

```text
Kanvas satu halaman dengan area isi 15 mm di semua sisi.
```

### main

Pada `pastikan(`

```text
satu-satunya pengecualian: PDF dokumen penjualan boleh disematkan asal yang sama (kartu pratinjau, skrip/uji-pratinjau-dokumen.ts)
```

Pada `tolakGambar("PNG palet 4 bit dengan tRNS", buatPng({ warna: 3, kedalaman: 4, lebar: 17, tinggi: 17, trns: Buff`

```text
tinjauan P09 temuan 1: bentuk yang lolos struktur tetapi dirender salah oleh png-js/pdfkit
```

### main > kosong

Pada `const kosong = zlib.deflateSync(Buffer.alloc(0));`

```text
temuan 2: batas memori diperiksa sebelum inflate (IDAT kosong, jadi pesan ini hanya muncul bila batas lebih dulu)
```

### main > sekali

Pada `const sekali = buatPng();`

```text
temuan 6: hasil validasi disimpan per objek
```

### main

Pada `{`

```text
PNG rusak yang diteruskan ke kanvas ditolak secara sinkron dan proses tetap hidup
```

### main > { k, perekam }

Pada `const { k, perekam } = kanvasUji();`

```text
kepala tidak sendirian di dasar halaman
```

Pada `const { k, perekam } = kanvasUji(KERTAS.A5_LANDSCAPE);`

```text
tinjauan P09 temuan 3: baris lebih tinggi dari satu halaman dipecah per baris teks
```

### main > { k }

Pada `const { k } = kanvasUji(KERTAS.A5_LANDSCAPE);`

```text
satu baris teks yang lebih tinggi dari halaman kosong tidak bisa dipecah
```

Pada `const { k } = kanvasUji(KERTAS.A5_LANDSCAPE);`

```text
tinjauan P11 butir 3: kepala yang diulang ditambah satu baris teks lebih tinggi dari area halaman tidak boleh
membuat halaman baru tanpa henti; sesudah satu kali pindah halaman tanpa kemajuan, galat dilempar
```

## skrip/uji-nomor-cetak.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### K

Pada `const K = "UJINC";`

```text
P25: nomor cetak dokumen penjualan (D2 §9.2 uji-nomor-cetak): tanpa format, simpan format dan validasinya, nomor
terakhir, deret bersama penawaran dan faktur, faktur lewat persetujuan, nomor manual dan lompat bentrok, alokasi
serentak, reset bulanan dan tidak pernah, format nonaktif, kuitansi, per perusahaan, pencarian nomor cetak, dan
pembersihan FormatNomor serta PenghitungNomor uji. Perbaikan tinjauan P25 R2: simpan format memakai kunci penasihat
per (perusahaan, kunci deret), jadi tidak menunggu sisipan dokumen perusahaan (FOR KEY SHARE) dan dua simpan serentak
berkunci deret sama tetap berurutan.
```

### selagiTerkunci

Pada `async function selagiTerkunci<T>(pegang: (tx: Prisma.TransactionClient) => Promise<unknown>, selagi: (pid: num`

```text
Menjalankan `selagi` sementara transaksi lain memegang kunci dari `pegang`; transaksi itu commit sesudahnya.
```

### tungguAntre

Pada `async function tungguAntre(pidPenahan: number, n: number) {`

```text
Menunggu sampai n sesi terhalang penahan, langsung atau berantai.
```

### hasilAksi

Pada `const hasilAksi = (k: Promise<unknown>) =>`

```text
revalidatePath di luar HTTP gagal sesudah transaksi selesai, jadi dianggap sukses (pola uji-baris-ganda).
```

### main > formatAwal

Pada `const formatAwal = await db.formatNomor.findMany({ where: { perusahaanId: "utama", jenis: { in: [...JENIS_UJI]`

```text
format milik pengguna untuk utama disimpan lalu dipulihkan persis
```

### uji > hasilKeyShare

Pada `const hasilKeyShare = await selagiTerkunci(`

```text
sisipan dokumen perusahaan yang sedang berjalan memegang FOR KEY SHARE pada Perusahaan; simpan format tidak menunggunya
```

### uji > deretR2

Pada `` const deretR2 = `${DERET}-r2`; ``

```text
dua simpan serentak berkunci deret sama dengan reset berbeda: berurutan, jadi yang kedua ditolak aturan deret bersama
```

### uji

Pada `await db.notifikasi.deleteMany({ where: { OR: [{ judul: { contains: fj2.nomor } }, { judul: { contains: fj3.no`

```text
notifikasi persetujuan faktur uji dibuang supaya suite lain tidak terpengaruh
```

## skrip/uji-nomor-telepon.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### PREFIKS

Pada `const PREFIKS = "ujinwa-";`

```text
Nomor WhatsApp disimpan sebagai 62... tanpa plus. Skrip ini memeriksa: normalisasi lima bentuk masukan (fungsi murni dan
lewat aksi Pengaturan > Pengguna), penolakan nomor tak valid, dan migrasi data 20261210090000 (hanya baris berawalan +62
yang berubah, aman diulang). Pengguna uji berawalan "ujinwa-" dan dibersihkan di awal dan akhir.
```

## skrip/uji-panel-cetak-sempit.ts

### sumber

Pada `const sumber = readFileSync("src/komponen/penjualan/TombolCetakDokumen.tsx", "utf8");`

```text
Panel Cetak di layar sempit (P45 Sisa, e.5). Tombol Cetak di kepala halaman berada di sisi kiri di bawah lg; panel
yang menempel ke tepi kanan tombol (absolute right-0, lebar 36rem) terpotong di kiri layar 390 px sehingga pilihan
kop, ukuran, dan tombol Pratinjau, Unduh, dan Simpan tidak terjangkau. Perbaikannya: di bawah lg panel mengalir
biasa di bawah tombol (details terbuka selebar baris), mulai lg tetap melayang rata kanan. Skrip ini menjaga
kontrak kelasnya pada sumber; pengukuran 390 px lewat peramban disimpan sebagai tangkapan layar di laporan paket.
```

## skrip/uji-pratinjau-dokumen.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil route handler di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### ASAL

Pada `const ASAL = "http://localhost";`

```text
Uji pratinjau dan cetak dokumen penjualan (permintaan user Desember 2026):
 1. tujuanOtomatis: Kepada = nama event (mode event) atau pelanggan, U.p. = kontak atau pelanggan, tanpa nama ganda.
 2. Data cetak lima jenis: Kepada dan U.p. otomatis walau kolom kepada, kepadaUp, infoBank lama berisi catatan
    revisi; infoBank selalu null; nama pelanggan terbawa untuk nama berkas.
 3. PDF: rekening perusahaan tercetak; bila rekening perusahaan (dan kop) kosong, peringatan tercetak dan nomor
    rekening lama tidak muncul (dijalankan di transaksi yang dibatalkan).
 4. Rute: pratinjau ?ttd=0 tidak mencatat log CETAK, ?unduh=1 mencatat satu log dan menjawab attachment dengan nama
    berkas berisi nomor dan nama pelanggan.
 5. Header: rute /cetak/{jenis}/{id} SAMEORIGIN dan frame-ancestors 'self'; halaman lain dan /cetak/contoh tetap
    DENY dan 'none' (konfigurasi next.config, plus HTTP sungguhan bila UJI_ALAMAT diisi, mis. http://localhost:3494).
 6. Notifikasi "Persetujuan diminta" faktur menuju halaman faktur bagi pemegang faktur.lihat (transaksi dibatalkan).
Data asli diubah hanya di dalam transaksi yang dibatalkan; log uji dihapus di akhir.
```

### main

Pada `pastikan(tujuanOtomatis({ mode: "EVENT", namaEvent: "Gala Dinner" }, { nama: "PT A", namaKontak: "Budi" }).kep`

```text
1. aturan murni
```

### main > fj

Pada `const fj = await db.fakturPenjualan.findFirst({ where: { mode: "EVENT", namaEvent: { not: null } }, orderBy: {`

```text
2 dan 3. data cetak dan PDF lima jenis dokumen nyata
```

### main

Pada `await db`

```text
catatan revisi Admin yang dulu diketik di kolom manual tidak boleh tercetak lagi
```

Pada `await tx.perusahaan.update({ where: { id: data.perusahaanId }, data: { nomorRekening: null } });`

```text
rekening perusahaan dan semua kopnya dikosongkan: peringatan menggantikan rekening
```

### main > panggil

Pada `` const panggil = (q: string) => cetakGet(new Request(`${ASAL}/cetak/faktur/${fj.id}${q}`), { params: Promise.re ``

```text
4. rute: pratinjau tanpa log, unduhan dengan log dan nama berkas rapi
```

### main > aturan

Pada `const aturan = await nextConfig.headers!();`

```text
5. header
```

### main > admin

Pada `const admin = await db.pengguna.findFirst({ where: { peran: "ADMIN", aktif: true }, select: { id: true, nama: `

```text
6. notifikasi persetujuan faktur
```

## skrip/uji-rute-cetak.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server dan route handler di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### K

Pada `const K = "RCT";`

```text
Uji rute cetak, unggah aset kop, dan aksi Kop & Template (P31, D3 §9.1 bagian rute dan aksi):
 1. Aksi kop: validasi buat (nama, preset, perusahaan), buat dari preset DPRO dengan lima template, nama unik tanpa
    beda huruf besar per perusahaan, kop bawaan pertama, jadikan bawaan, hapus lunak dengan promosi bawaan, ubah
    daftar putih (warna HEX, email, tata letak umum, perusahaanId diabaikan, log UBAH), template per jenis, hak.
 2. Unggah aset (POST /api/cetak/kop/[kopId]/aset): PNG sah lolos dan menggantikan unggahan lama, PNG rusak, GIF, dan
    gambar lebih dari 2 MB ditolak tanpa mematikan proses, Content-Length lebih dari 3 MB 413, asal beda 403, hak,
    jenis tidak dikenal, kop tidak ada; hapus unggahan. Slot tanda tangan dan stempel butuh tanda-tangan-cetak.buat
    untuk unggah, hapus, pratinjau, dan /api/berkas (tinjauan P31 R4), juga daftar /berkas, hitungan folder, dan /cari
    (tinjauan P33 R4); hapus dan unggah berpapasan (R5).
 3. GET /cetak/[jenis]/[id]: lima jenis dokumen nyata 200 PDF inline, unduh attachment, jenis tidak dikenal dan id
    acak 404, GUDANG 403, ukuran tidak sah 400, ?ukuran=A5, ?kop milik perusahaan lain 400, log CETAK hanya untuk
    unduhan dan cetakan bertanda tangan (ADMIN ttd=1 bertanda tangan, KASIR tidak), kop dokumen yang dihapus jatuh
    ke kop bawaan.
 4. Pratinjau contoh (semua preset × lima jenis PDF sah, ADMIN 403, jenis tidak dikenal 400) dan aset bawaan.
 5. Data kuitansi tanpa faktur.lihat atau pesanan.lihat dikosongkan (KONTRAK-TAMBAHAN P31); tagihan termin dan
    progres termin kwitansi DP tanpa uang-muka.lihat dan penerimaan.lihat tanpa angka bayar (tinjauan P31 R1).
 6. PanelCetak: alasan tanpa tanda tangan (draf, peran, kop tanpa gambar), ukuran sah per kop.
Data uji berawalan RCT, dibersihkan di awal dan akhir; kop bawaan utama sebelum uji dikembalikan.
```

### kertasA5

Pada `const kertasA5 = (b: Uint8Array) => /\/MediaBox \[0 0 419\.5\d* 595\.2\d*\]/.test(latin1(b));`

```text
Halaman A5 tegak (148 × 210 mm = 419,53 × 595,28 pt).
```

### png

Pada `function png(lebar: number, tinggi: number, opsi: { rusak?: boolean; isiTambahan?: number } = {}): Uint8Array `

```text
PNG RGBA 8-bit buatan sendiri; `rusak` = IDAT bukan zlib.
```

### unggah

Pada `async function unggah(kopId: string, jenis: string, isi: Uint8Array | null, opsi: { asal?: string; panjang?: s`

```text
POST unggah aset: badan multipart diserialisasi dulu supaya Content-Length terisi seperti dari peramban.
```

### tungguAntre

Pada `async function tungguAntre(pidPenahan: number, n: number) {`

```text
Menunggu sampai n sesi terhalang penahan, langsung atau berantai (pola uji-kunci-persetujuan).
```

### denganPenahan

Pada `async function denganPenahan<T>(pegang: (tx: Prisma.TransactionClient) => Promise<unknown>, isi: (pid: number)`

```text
Penahan memegang kunci lewat `pegang`; kerja dari `isi` ditunggu sesudah penahan melepas kuncinya.
```

### hasilAksi

Pada `const hasilAksi = async (k: () => Promise<unknown>): Promise<string> => {`

```text
Galat redirect atau revalidatePath di luar HTTP terjadi sesudah transaksi selesai, jadi dianggap sukses.
```

### isianDua

Pada `const isianDua = (fd: FormData, kunci: string, nilai: string) => {`

```text
Tambah nilai kedua untuk kunci yang sama (pola isian tersembunyi lalu kotak centang).
```

### main > bawaanAwal

Pada `const bawaanAwal = await db.kopSurat.findMany({ where: { perusahaanId: "utama", dihapusPada: null, bawaan: tru`

```text
kop bawaan utama sebelum uji (dikembalikan di akhir); kop lain utama di luar uji tidak disentuh
```

### main

Pada `console.log("=== 1. Aksi kop dan template ===");`

```text
---------- 1. Aksi kop ----------
```

Pada `console.log("=== 2. Unggah aset kop ===");`

```text
---------- 2. Unggah aset ----------
```

Pada `console.log("=== 2b. Slot tanda tangan tanpa tanda-tangan-cetak.buat ===");`

```text
tinjauan P31 R4: slot tanda tangan dan stempel butuh pengaturan.tulis DAN tanda-tangan-cetak.buat. KASIR diberi
pengaturan.tulis sementara (baris lama HakAksesPeran disimpan lalu dipulihkan persis).
```

### main > [bTtd, bLogo]

Pada `const [bTtd, bLogo] = await Promise.all([aset2.berkasId, logoK.berkasId].map((id) => db.berkas.findUniqueOrThr`

```text
tinjauan P33 R4: daftar /berkas, hitungan folder, dan /cari memakai syarat yang sama dengan ambilBerkasTerlihat
```

### main

Pada `console.log("=== 2c. Hapus dan unggah gambar slot yang sama berpapasan ===");`

```text
tinjauan P31 R5: hapus gambar mengunci baris kop seperti unggah, jadi keduanya bergiliran tanpa galat P2025
```

Pada `console.log("=== 3. GET /cetak/[jenis]/[id] ===");`

```text
---------- 3. Dokumen nyata ----------
```

### main > logSebelum

Pada `const logSebelum = await logCetak(fj.id);`

```text
pratinjau A5 di atas (PEMILIK, kop DPRO bergambar tanda tangan, template faktur ber-ttd) bertanda tangan, jadi dicatat
```

### main

Pada `await db.penawaranPenjualan.update({ where: { id: pnw.id }, data: { kopSuratId: generik2.id } });`

```text
kop dokumen: penawaran memakai kop generik kedua; sesudah kop itu dihapus, kop bawaan dipakai
```

Pada `console.log("=== 4. Pratinjau contoh dan aset bawaan ===");`

```text
---------- 4. Contoh dan aset bawaan ----------
```

Pada `console.log("=== 5. Data kuitansi tanpa faktur.lihat atau pesanan.lihat ===");`

```text
---------- 5. Data kuitansi tanpa hak lihat dokumen asal ----------
```

### main > t2

Pada `const t2 = psj.rencanaTermin[1];`

```text
tinjauan P31 R1: tagihan termin dan progres termin kwitansi DP tanpa uang-muka.lihat dan penerimaan.lihat
```

### main

Pada `console.log("=== 6. PanelCetak ===");`

```text
---------- 6. PanelCetak ----------
```

Pada `await jalankan("hapus TRM", () => hapusDokumen("penerimaan", trm.id));`

```text
---------- bersih ----------
```

## skrip/uji-simpan-pdf.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server dan route handler di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### K

Pada `const K = "SPD";`

```text
Uji simpan PDF dokumen penjualan ke lampiran (P45, D2 §6.2 simpanPdfDokumen, D3 §9.1 butir 6):
 1. Faktur dan kwitansi: Berkas bertag DOKUMEN di jenis lampiran yang benar (faktur, penerimaan), isi %PDF, nama
    berkas aman dan sama dengan nama unduhan rute GET, simpan kedua menjadi riwayat, log UNGGAH.
 2. Penolakan: tanpa hak lihat dokumen (GUDANG lewat aksi, pengguna tanpa faktur.lihat), tanpa hak unggah, jenis
    tidak dikenal, dokumen tidak ada, ukuran tidak sah; versi Formulir mengembalikan galat. Tidak ada berkas tersimpan.
 3. TombolCetakDokumen: tidak tampil tanpa hak lihat, Simpan hanya bagi yang boleh mengunggah lampiran.
 5. Perbaikan tinjauan P45: T1 PDF lampiran tanpa tanda tangan walau formulir meminta (kop bergambar tanda tangan
    sebagai pembanding), T3 kwitansi, kwitansi DP, dan tagihan termin disaring hak minimum pembaca lampiran, R3 nilai
    panel dari kueri ringan sama dengan data cetak lengkap untuk kelima jenis.
Data uji berawalan SPD; berkas uji dihapus permanen, log dan notifikasi uji dibuang, periksaSinkron sama di awal dan
akhir. Tidak ada baris HakAksesPeran yang dibuat: pengguna tanpa hak tertentu dibentuk langsung sebagai PenggunaSesi.
```

### png

Pada `function png(lebar: number, tinggi: number): Uint8Array {`

```text
PNG RGBA 8-bit buatan sendiri (pola uji-rute-cetak).
```

### unggahAsetKop

Pada `async function unggahAsetKop(kopId: string, jenis: string, isi: Uint8Array) {`

```text
POST unggah aset kop (badan multipart diserialisasi dulu supaya Content-Length terisi).
```

### cariPanel

Pada `function cariPanel(n: ReactNode): ReactElement<Parameters<typeof PanelCetak>[0]> | null {`

```text
Cari elemen PanelCetak di pohon hasil TombolCetakDokumen (komponen async tidak bisa dirender renderToStaticMarkup).
```

### main

Pada `` await jalankan("kop uji bertanda tangan", () => buatKopSurat(formulir({ perusahaanId: fj.perusahaanId, nama: ` ``

```text
T1: kop bergambar tanda tangan; unduhan bertanda tangan memuat gambarnya, lampiran tidak walau formulir meminta ttd
```

Pada `await jalankan("PNW termin 4.000.000", () => buatPenawaran(formulir({ pelangganId: pelanggan.id, baris: [{ bar`

```text
T3: dokumen bertermin dengan uang muka DP dan tagihan Pelunasan yang sudah diterbitkan
```

### main > JenisT3

Pada `type JenisT3 = "kwitansi" | "kwitansi-dp" | "tagihan-termin";`

```text
Tata letak kwitansi (KWITANSI_ENTITAS) tidak mencetak rincian baris, jadi untuk kwitansi dan kwitansi DP isi PDF
lampiran dibandingkan dengan render data pembaca minimum; tagihan termin dibandingkan langsung dengan PDF lengkap.
```

### main > contohId

Pada `const contohId: Record<(typeof JENIS_CETAK_PENJUALAN)[number], string> = { penawaran: pnw.id, faktur: fj.id, k`

```text
R3: kueri ringan panel sama dengan nilai dari data cetak lengkap untuk kelima jenis
```

## skrip/uji-tampilan-dokumen.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### K

Pada `const K = "UJITMP";`

```text
P25: ubah setelah simpan (D2 §9.2 uji-tampilan-dokumen): daftar putih ubahTampilanDokumen dan lognya, validasi teks
dan kop, teks baris, nomor cetak faktur disetujui, ubahPenawaran draf (baris, total, rencana termin diselesaikan
ulang), status komersial dan konversi, pengaturan dokumen penjualan, hak per jenis, dan bersih-bersih.
Perbaikan tinjauan P25: ganti nama baris lewat tampilan butuh harga.nego seperti buat (S1), sesi diperiksa sebelum
jenis (R3), jatuh tempo tidak sebelum tanggal faktur (R4), dan penawaran perusahaan arsip tidak bisa diubah (R5).
```

### main

Pada `if (pengaturanAwal) {`

```text
pengaturan dokumen utama dipulihkan persis (atau dihapus bila sebelumnya tidak ada)
```

Pada `if (!lainLainAwal) {`

```text
Barang JASA-LAIN yang dibuat baris bebas suite ini dibuang lagi bila tidak dipakai dokumen lain
```

### uji

Pada `await jalankan("PSJ dua baris", () => buatPesanan(formulir({ pelangganId: pelanggan.id, ppnPersen: 0, perihal:`

```text
dokumen dasar: pesanan, faktur, penerimaan, uang muka
```

Pada `await harusDitolak("faktur: jatuh tempo sebelum tanggal faktur", () => ubahTampilanDokumen("faktur", fj.id, fo`

```text
tinjauan P25 R4: aturan yang sama dengan buat faktur
```

Pada `await denganEnv({ UJI_TANPA_SESI: undefined }, async () => {`

```text
tinjauan P25 R3: tanpa sesi selalu ditolak sesi lebih dulu, termasuk untuk jenis yang tidak dikenal
```

Pada `await sebagaiPeran("KASIR", () => harusDitolak("KASIR (tanpa nego bawaan) mengganti nama baris bebas", () => u`

```text
keputusan user 2 Des 2026: harga.nego hanya Admin; KASIR tanpa penyesuaian pun ditolak
```

Pada `await jalankan("PNW draf tapussa", () => buatPenawaran(formulir({ perusahaanId: "tapussa", pelangganId: pelang`

```text
tinjauan P25 R5: penawaran draf milik perusahaan arsip tidak bisa diubah, seperti buat yang menolak perusahaan arsip
```

## skrip/uji-tata-letak.ts

### D

Pada `const D = (v: number | string) => new Prisma.Decimal(v);`

```text
Uji tata letak D'Pro dan kwitansi per entitas (P29, D3 §3.6, §3.7, §9.1 bagian 2): setiap tata letak dirender
dari data contoh generator D'Pro (spec/10 §4.3) dengan aset bawaan repo, lalu diperiksa lewat perekam kanvas:
PDF sah, jumlah halaman, teks di dalam area isi, tanpa peringatan luapan, angka dan terbilang dengan gaya angka
yang benar, slot gambar, baris ringkasan tambahan, draf dan tanda tangan, isian kwitansi panjang (turun ukuran lalu
dipotong dengan peringatan), dan GalatIsiTerlaluTinggi untuk blok yang tidak bisa dipecah. Tanpa basis data.
```

### dalamArea

Pada `function dalamArea(r: Perekam, ukuran: UkuranKertas, bawahPt: number): boolean {`

```text
Semua teks (kecuali stempel) berakhir di atas margin bawah desain dan tidak melewati tepi kanan kertas.
```

### periksaUmum

Pada `function periksaUmum(label: string, isi: Uint8Array, m: MasukanTataLetak, halaman: number, ukuran: UkuranKerta`

```text
Pemeriksaan umum satu hasil render.
```

### ttdUji

Pada `const ttdUji = () => new Uint8Array(asetBawaan("BONANOVA", "LOGO")!);`

```text
gambar sah pengganti tanda tangan (bukan TTD asli)
```

### isiAliran

Pada `function isiAliran(b: Uint8Array): string {`

```text
Isi semua aliran (stream) PDF yang bisa di-inflate, untuk memeriksa operator gambar seperti pola garis.
```

Pada `return hasil.join("\n");`

```text
aliran tanpa kompresi atau gambar
```

### jpegBerputar

Pada `function jpegBerputar(): Uint8Array {`

```text
JPEG minimal 64 x 16 piksel ber-EXIF orientasi 6 (diputar 90 derajat): tergambar 16 x 64.
```

### main > m

Pada `const m = masukan("invoiceDpro", "DPRO", { gayaAngka: "KOMA" });`

```text
P-29: titik jadi bawaan semua tata letak, koma Figma tetap tersedia sebagai pilihan template
```

### main > rw

Pada `const rw = PARAMETER_KWITANSI[gaya].baris;`

```text
isian baris rata bawah: teks nilai TERIMA_DARI berakhir 1,25 × ukuran di atas y baris
```

### main > nama200

Pada `` const nama200 = (i: number) => `Item ${i} ${"sewa perlengkapan panggung dan tata suara ".repeat(5)}`.slice(0,  ``

```text
T1: invoice tulisan 500 baris x 200 karakter tanpa perihal tidak boleh membuat render macet
```

### main > k

Pada `const k = new KanvasCetak({ judul: "uji", subjek: "uji", penulis: "uji", perekam: buatPerekam() });`

```text
T7: kolom lebih sempit dari satu huruf tetap selesai dan maju per titik kode
```

### main

Pada `for (const gaya of Object.keys(PARAMETER_KWITANSI) as GayaEntitas[]) {`

```text
T2: gambar tanda tangan kwitansi di tengah kolom tanda tangan, kelima gaya
```

### main > info12

Pada `const info12 = masukan("kwitansiDpro", "DPRO", { ukuran: "A5_LANDSCAPE", judul: "KWITANSI", ubah: (d) => (d.su`

```text
T3: info bank 12 baris di DPRO A5L tidak tertutup kaki; tab Bonanova tidak hilang
```

### main > titik

Pada `const titik = await renderKwitansiEntitas(masukan("kwitansiDpro", "DPRO", { ukuran: "A5_LANDSCAPE", judul: "KW`

```text
T4: pola garis isian sesuai D3 §3.7 (titik 0,5/1,5 pt, putus 3/1,5 pt)
```

### main > koma

Pada `const koma = masukan("kwitansiDpro", "DPRO", { ukuran: "A5_LANDSCAPE", judul: "KWITANSI", gayaAngka: "KOMA" })`

```text
T5: kotak nominal selalu bergaya TITIK
```

### main > nl

Pada `const nl = "PT Contoh\n\n\n\nSejahtera";`

```text
T6: kolom satu baris dirapikan
```

### main > jpeg

Pada `const jpeg = jpegBerputar();`

```text
T8: tinggi gambar label mengikuti orientasi EXIF, sama dengan yang digambar
```
