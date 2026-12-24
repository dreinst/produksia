# Catatan kode: skrip uji proyek

## skrip/asap-acuan-event.ts

### ALAMAT

Pada `const ALAMAT = process.env.ALAMAT ?? "http://localhost:3000";`

```text
Uji respons mentah per peran untuk acuan event dan barang per pemasok. Butuh server hidup dengan basis data yang sama:
  ALAMAT=http://localhost:3000 npx tsx skrip/asap-acuan-event.ts
Tiap halaman diambil dua kali: HTML penuh dan muatan RSC (header RSC: 1; Next mengalihkannya ke ?_rsc=... dulu), lalu
dicari angka harga karangan. Halaman rancangan, daftar, dan /persetujuan diulang di tiap keadaan: tanpa grade, bergrade,
diajukan, disetujui, dan dibuka untuk revisi. Admin hanya boleh menerima harga resmi butir terpilih, tanpa NET, harga
persis, dasar harga, kode grade, margin, dan harga versi lama.
```

### main > periksaAdmin

Pada `const periksaAdmin = async (keadaan: string, ada: string[], terlarang: string[]) => {`

```text
Yang diterima Admin: `ada` harus tampil, `terlarang` tidak boleh ada di HTML maupun RSC.
```

### main > periksaAdmin > kataBocor

Pada `const kataBocor = jalur === jalurR ? ["margin", "Margin", "gradeKode", "marginDisetujui", "dasarHarga", "netIs`

```text
kata kunci hanya diperiksa di halaman rancangan; halaman lain memuat menu dan modul yang tidak terkait
```

### main > periksaAdmin

Pada `` if (jalur === jalurR && !rsc) for (const x of ada) cek(teks.includes(x), `${label}: memuat ${x}`); ``

```text
teks jadi hanya ada di HTML; RSC membawa props mentah komponen klien
```

### main > persis

Pada `const persis = ({ h, m }: Awaited<ReturnType<typeof hitung>>) => {`

```text
Harga persis sebelum dibulatkan (satuan, jumlah, total) dan total NET.
```

## skrip/asap-tabel-rab.ts

### ALAMAT

Pada `const ALAMAT = process.env.ALAMAT ?? "http://localhost:3000";`

```text
Uji respons mentah rancangan berbentuk tabel dan catatan anggaran. Butuh server hidup dengan basis data yang sama:
  ALAMAT=http://localhost:3000 npx tsx skrip/asap-tabel-rab.ts
Di tiap keadaan (tanpa grade, bergrade, diajukan, dikembalikan, disetujui, diterapkan, dibatalkan, revisi) HTML dan
muatan RSC halaman yang bisa dibuka Admin diperiksa: tanpa NET, harga jual lama, harga persis sebelum dibulatkan,
catatan pemeriksaan, tanda RAB contoh, kelengkapan NET, grade, dan margin. Pemilik dipakai sebagai pembanding supaya
pencarian yang tidak menemukan apa pun terbukti memang bisa menemukan.
```

### main > hitung

Pada `const hitung = async () => {`

```text
Harga resmi yang boleh tampil dan angka turunannya yang tidak boleh.
```

### main > baris

Pada `` const baris = await db.barisAnggaranProyek.findFirstOrThrow({ where: { proyekId, kunciSumber: `acuan:${id}:rab ``

```text
catatan baris anggaran: hak anggaran-proyek.lihat saja tidak cukup untuk membaca harganya
```

## skrip/periksa-contoh-rab.ts

### utama

Pada `async function utama() {`

```text
Mencocokkan RAB contoh yang sudah tersimpan di basis data dengan berkas anggaran sumbernya (di luar repo, harga asli).
Hanya membaca. Jumlah dihitung ulang dari barang di basis data, tidak memakai total yang tercatat.

  npx tsx skrip/periksa-contoh-rab.ts --data=<folder anggaran-*.json>
```

## skrip/uji-acuan-event.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### pastikan

Pada `function pastikan(kondisi: unknown, pesan: string): asserts kondisi {`

```text
Acuan RAB event dan barang per pemasok:
 1. Hitungan murni: jumlah dan harga menurut skala, total, kebutuhan tanpa harga, harga resmi, tanggal.
 2. Hak dan menu per peran; butir untuk tim tanpa satu pun angka harga.
 3. Aksi: Admin menyusun tanpa bisa mengubah NET, formulir usang ditolak, skala berubah menghitung ulang jumlah.
 4. Terapkan rancangan yang sudah disetujui (alur persetujuannya di uji-persetujuan-acuan.ts): hanya Superadmin dan Pemilik, isi baris anggaran, klik ganda serentak tidak menggandakan.
 5. Barang per pemasok: gabungan impor dan baris anggaran tanpa ganda, NET per peran, baris bersama tidak dijumlahkan.
```

### tanpaHarga

Pada `const tanpaHarga = (v: unknown) => { const t = JSON.stringify(v); return HARGA_RAHASIA.filter((h) => new RegEx`

```text
angka utuh saja: id acak bisa kebetulan memuat potongan yang sama (mis. "...9" + "0007")
```

## skrip/uji-anggaran-proyek.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### AWALAN

Pada `const AWALAN = "KPA";`

```text
Uji kategori dan anggaran proyek (P34, D5 §9.1): bagian A fungsi murni (A8 sampai A16; A1 sampai A7 bagi hasil
milik P35 bersama src/lib/bagiHasil.ts), bagian B alur basis data untuk kategori bawaan (B0), kategori dan
pemetaan (B4), baris anggaran (B5), sinkron dari penawaran dan pesanan (B8, B9), samakan anggaran biaya LPJ (B19),
dan konsistensi perusahaan sumber impor. Perbaikan tinjauan P34: sinkron serentak dengan hapus dan ubah dokumen
sumber (S1, memakai klien transaksi yang ditahan seperti skrip peninjau), pemetaan bawaan yang dikosongkan tidak
dibuat ulang (S2), ganti perusahaan proyek dengan baris anggaran dari dokumen yang pindah proyek (R1), dua sinkron
serentak yang menambah baris (R2), samakan tanpa baris anggaran (R3), dan aturan nama pemetaan bawaan (R4).
Data uji berawalan KPA (proyek, pelanggan, barang, akun, perusahaan,
kategori "KPA ..."). Kategori dan pemetaan yang tidak ada saat uji mulai dihapus lagi, nama kategori yang diganti
dipulihkan, dan penyesuaian HakAksesPeran sementara dipulihkan di finally.
```

### tungguAntre

Pada `async function tungguAntre(pid: number, n: number, percobaan = 400): Promise<boolean> {`

```text
Menunggu sampai n sesi terhalang oleh pid penahan (langsung atau berantai). false bila tidak tercapai.
```

### aksi

Pada `async function aksi(k: () => Promise<unknown>): Promise<string> {`

```text
Galat revalidatePath atau redirect di luar HTTP terjadi sesudah transaksi selesai, jadi dianggap sukses.
```

### tahanDi

Pada `function tahanDi(tx: Prisma.TransactionClient, metode: string, sampai: () => void, gerbang: Promise<void>): Pr`

```text
Proksi klien transaksi yang menahan panggilan `barisAnggaranProyek.{metode}` sampai `gerbang` dibuka (pola skrip
peninjau P34). Urutan pernyataan kode asli tidak berubah; `sampai` terpenuhi saat panggilan itu dicapai.
```

### sinkronDitahan

Pada `async function sinkronDitahan<T>(proyek: { id: string; kode: string }, sumber: { jenis: "penawaran" | "pesanan`

```text
Sinkron dokumen sumber di transaksi T1 yang ditahan pada `barisAnggaranProyek.{metode}`, lalu `selagi(pid T1)`
dijalankan, lalu tahanan dilepas. Mengembalikan hasil T1 ("ok" + hasil sinkron, atau pesan galat) dan hasil selagi.
```

### main

Pada `await jalankan("terapkanBaganAkun (pengaturan)", () => sebagai("owner", () => terapkanBaganAkun()));`

```text
aksi "Terapkan ke sistem" di Pengaturan, Bagan Akun Standar ikut menerapkan kategori bawaan (D5 §8 no. 23)
```

Pada `await db`

```text
kode standar dipakai akun dengan jenis, kelompok, atau nama lain: tidak dipetakan (tinjauan P34 R4). Kategori
Talent / Artis, Venue, Pemasaran, dan Logistik dihapus lalu dibuat ulang supaya pemetaan bawaannya dicoba lagi
(pemetaan bawaan hanya untuk kategori yang baru dibuat, S2). Semua digulung balik.
```

Pada `await tx.kategoriItemBiaya.deleteMany({ where: { kategori: { bawaan: true, urutan: { in: [10, 20, 60, 70] } } `

```text
tautan Katalog Biaya menahan hapus kategori (FK Restrict); ikut dilepas di transaksi yang digulung balik ini
```

Pada `await db`

```text
tinjauan P36 S1: kategori bawaan sudah dibuat lebih dulu (Siapkan kategori bawaan, baris anggaran, atau sinkron
pertama), lalu "Terapkan ke sistem" membuat 5-1500 dan 5-1600 yang belum ada. Kedua akun baru itu tetap dipetakan,
sedangkan akun lama yang pemetaannya dikosongkan tetap kosong (S2). Akun lama diberi kode lain supaya bagan
standar membuat akun baru berkode sama. Semua digulung balik.
```

### main > a3100

Pada `const a3100 = await akunKode("5-3100");`

```text
pemetaan bawaan yang dikosongkan pengguna tidak dibuat ulang (tinjauan P34 S2)
```

### main > venue

Pada `const venue = bawaan.find((k) => k.urutan === 20)!;`

```text
kategori bawaan yang diganti nama tidak dibuat ulang
```

### main > [sSound, sLights]

Pada `const [sSound, sLights] = pnw.baris;`

```text
baris dokumen diubah: Sound 5 juta, Lights dihapus, Stage 1,5 juta (id baris Sound berganti, kunci tetap)
```

### main

Pada `await db.barisPenawaranPenjualan.createMany({`

```text
bagian: kategori dari bagian (yang ada menang, yang baru dibuat); Lights kembali ke dokumen
```

Pada `await db.barisPenawaranPenjualan.create({ data: { penawaranId: pnw.id, barangId: bStage.id, nama: "Kabel KPA",`

```text
dokumen mendapat satu baris baru lebih dulu, jadi kedua sinkron serentak sama-sama ingin menambah baris (tinjauan P34 R2)
```

### main > pnwH

Pada `const pnwH = await pnwBaru(4_100_000);`

```text
S1a: sinkron yang menambah satu baris ditahan tepat sebelum sisipan; hapus penawaran berjalan di tengahnya.
Tanpa kunci dokumen sumber di depan, hapus (dokumen lalu baris anggaran) dan sinkron (baris anggaran lalu dokumen)
saling mengunci dan salah satunya gagal P2034.
```

### main > pnwU

Pada `const pnwU = await pnwBaru(4_200_000);`

```text
S1b: ubah penawaran saat sinkron sedang berjalan menunggu sinkron selesai (FOR SHARE), jadi sinkron tidak memakai
isi yang berubah di tengah jalan. Sesudahnya dokumen basi dan sinkron berikutnya menyamakannya.
```

### main

Pada `for (let i = 0; i < 3; i++) {`

```text
tinjauan P36 R1: sinkron pertama memegang penawaran (FOR SHARE) lalu meminta Proyek, sementara hapus proyek masuk di
antaranya. Hapus mengunci pesanan dan penawaran proyek lebih dulu, jadi menunggu sinkron selesai lalu terhapus
(baris anggaran ikut terhapus, penawaran dikosongkan proyeknya). Kode lama mengunci Proyek dulu dan deadlock.
```

### main > X

Pada `` const X = (await db.perusahaan.create({ data: { kode: `${AWALAN}X`, nama: "PT Uji KPA X", urutan: 95 } })).id; ``

```text
dokumen berbeda perusahaan dengan proyek ditolak (dipasang sementara lalu dipulihkan)
```

### main

Pada `await db.penawaranPenjualan.update({ where: { id: pnw2.id }, data: { proyekId: p3.id } });`

```text
pnw2 diimpor ke proyek dua lalu dipindah ke proyek tiga; baris anggaran proyek dua tetap menunjuk pnw2
```

Pada `await db.akunKategoriAnggaran.deleteMany({ where: { akunId: { notIn: [...pemetaanAwal.keys()] } } });`

```text
kategori dan pemetaan yang tidak ada saat mulai dibuang, nama kategori lama dipulihkan
```

## skrip/uji-dimensi-proyek-baris.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### K

Pada `const K = "DPB";`

```text
Uji dimensi proyek per baris jurnal (tahap 3, KEBIJAKAN-AKUNTANSI.md "Dimensi proyek").
 1. Satu Jurnal Umum dibagi ke dua proyek: tiap proyek hanya melihat barisnya di LPJ, laba rugi per proyek, basis
    kas, keuangan proyek, dan realisasi; jumlah kedua proyek sama dengan total jurnal (tidak ganda).
 2. Kas Keluar berincian: satu baris kas tanpa proyek, baris lawan per proyek, kas LPJ per proyek dari baris lawan.
 3. Proyek milik perusahaan lain ditolak lewat aksi Jurnal Umum, Kas Keluar, catatJurnal, insert mentah (trigger),
    dan proyek yang sudah dipakai jurnal tidak bisa dipindah perusahaannya.
 4. Alokasi Biaya Proyek: langsung dan lewat persetujuan, batas biaya tanpa proyek, pembatalan dengan pembalik.
Data uji berawalan DPB dan dibuang di akhir; periksaKonsistensiPerusahaan sama di awal dan akhir.
```

### bebanMenurutLaporan

Pada `async function bebanMenurutLaporan(proyekId: string, akunId: string, kodeAkun: string) {`

```text
Beban akun uji per proyek menurut lima pembaca laporan proyek.
```

## skrip/uji-filter-proyek.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil pustaka dan merender komponen di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### KODE

Pada `const KODE = "UJIFP";`

```text
Uji komponen UI bersama P15 (D1 §7.1, D4 §7.4, §7.6, D5 §3.1, §3.13, §7.3, D6 §7.10, DESAIN F10, F17, L10):
- bacaFilterProyek, whereFilterProyek, proyekBawaan, filterProyekSah, opsiFilterProyek untuk nilai kosong, "tanpa",
  id, dan status proyek; proyekBawaan hanya memilih proyek aktif di lingkup pengguna (KASIR tanpa hak gabungan
  tidak mendapat proyek perusahaan lain);
- saldoAntarPerusahaan (sumber CatatanGabungan) nol pada data seed, selisih terbaca bila jurnal hanya satu sisi;
- render KolomPerusahaan, CatatanGabungan, FilterProyek, LencanaProyek, Kanban, dan Lencana (kunci lama tidak berubah);
- komponen klien tidak mengimpor basis data atau perusahaan.ts selain import type.
Data berkode UJIFP (satu perusahaan arsip, satu perusahaan aktif, dan proyeknya) dibuat lewat db dan dihapus di awal
dan di akhir.
```

### main

Pada `pastikan(JSON.stringify(whereFilterProyekLewat("pesanan", "pesananId", "")) === "{}", "whereFilterProyekLewat `

```text
relasi induk opsional: faktur penjualan tanpa pesanan ikut "Tanpa proyek" (tinjauan P15 butir 10B)
```

### main > akunBerpemilik

Pada `const akunBerpemilik = await db.akun.findFirst({ where: { jenis: "PENDAPATAN", kelompok: false }, select: { id`

```text
akun antar perusahaan bermasalah: tanpa kalimat satu sisi dan tanpa amber (tinjauan P15 butir 9)
piutang antar perusahaan wajib akun Aset rinci tanpa pemilik; akun pendapatan pasti ditolak
```

### main > jumlahAngka

Pada `const jumlahAngka = (h: string) => h.split('class="angka ').length - 1;`

```text
tinjauan P17 butir 3: angka selisih tidak ditampilkan saat kalimatnya menyatakan belum bisa dihitung
```

### main > penerima

Pada `const penerima = html(createElement(KolomPerusahaan, { lingkup: lingkupSatu, daftar, nama: "penerimaId", label`

```text
selaluPilih (tinjauan P15 butir 3): pilihan wajib walau lingkup satu perusahaan, bawaan perusahaan lingkup
```

## skrip/uji-grade-event.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### pastikan

Pada `function pastikan(kondisi: unknown, pesan: string): asserts kondisi {`

```text
Pemeriksa lokal melempar galat (bukan process.exit seperti bantuan.ts) supaya blok finally tetap mengembalikan margin
grade dan membuang data uji saat gagal.
```

### AWALAN

Pada `const AWALAN = "UJGE";`

```text
Grade event (src/lib/gradeEvent.ts, src/lib/aksi/gradeEvent.ts, Pengaturan › Grade Event, panel Harga jual usulan):
 1. Rumus murni: margin dari harga jual, pembulatan rupiah, kasus 0%, 20%, 33,33%, biaya 0, margin tidak sah.
 2. Hak: grade-event.kelola hanya Superadmin dan Pemilik, terkunci di matriks Hak Akses, menu hanya untuk mereka.
 3. Aksi simpan margin: Admin dan Gudang ditolak di server, isian tidak sah ditolak tanpa mengubah data, perubahan
    tercatat dengan nilai lama dan baru, formulir usang dan simpan serentak tidak saling menimpa.
 4. Penetapan grade proyek: hanya Superadmin dan Pemilik, Proyek.diubahPada tidak bergeser, kosong = hapus grade.
 5. Mengubah margin tidak menyentuh data proyek; panel menghitung ulang saat dibuka.
 6. Panel: kosong bagi Admin, angka cocok dengan hitungan tangan, keterangan bila grade atau anggaran kosong.
 7. Log modul grade-event tidak terlihat bagi Admin; halaman pengaturan mengalihkan Admin ke /tanpa-akses.
Data uji berawalan UJGE dan dihapus di awal dan akhir; margin grade dikembalikan ke nilai semula.
```

### teks

Pada `function teks(node: ReactNode): string {`

```text
Semua teks di pohon (tanpa menjalankan komponen anak).
```

### angkaPanel

Pada `function angkaPanel(node: ReactNode, nama: string): string | null {`

```text
Teks elemen bertanda data-angka=nama di pohon panel.
```

### formMargin

Pada `function formMargin(baru: Record<string, string>, lama: Record<string, string>): FormData {`

```text
Formulir margin seperti yang dikirim halaman: margin baru dan nilai lama saat dibuka.
```

### main > ditolak

Pada `const ditolak = serentak`

```text
revalidatePath melempar galat di luar permintaan HTTP sesudah data tersimpan: itu dihitung berhasil (seperti jalankan)
```

### main

Pada `for (const b of barisAwal) await db.gradeEvent.update({ where: { kode: b.kode }, data: { margin: b.margin, diu`

```text
kembalikan margin semula (langsung ke basis data, tanpa log) dan buang data uji
```

## skrip/uji-katalog-biaya.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### K

Pada `const K = "UJKB";`

```text
Katalog Biaya (src/lib/katalogBiaya.ts) dan pemakaiannya di Baris Anggaran proyek:
 1. Hak: Admin bawaan memegang katalog-biaya.kelola tanpa menyetujui; Kasir tanpa keduanya.
 2. Item banyak kategori: Pemilik menambah item di dua kategori, langsung terverifikasi dan tercatat di riwayat.
 3. Item baru dari Admin menunggu verifikasi, tidak muncul di pilihan, dan tidak bisa dipakai di baris anggaran.
 4. Admin tidak bisa mengubah harga langsung (pengajuan dengan nilai lama dan baru), verifikasi, atau hapus.
 5. Satu pengajuan terbuka per item, berurutan dan serentak.
 6. Admin tidak bisa menyetujui; Pemilik menyetujui dan harga berlaku dengan riwayat berjejak pengajuan.
 7. Persetujuan ditolak bila harga sudah berubah; Tolak wajib alasan.
 8. Item baru disetujui (terverifikasi) dan ditolak (DITOLAK).
 9. Harga paten di baris: rencana = jumlah × harga katalog, isian rencana dari formulir diabaikan, salinan tidak ikut
    berubah saat harga katalog berubah, CHECK di basis data menolak rencana yang tidak cocok.
10. Hapus item yang dipakai dan kategori yang dipakai item ditolak; nonaktif menyembunyikan dari pilihan.
11. Impor idempoten: dijalankan dua kali tidak menggandakan, perluDicek menunggu, kategori baru hanya dengan opsi.
12. Admin mengajukan nama, satuan, dan status aktif: satu pengajuan per jenis, nilai lama dan baru, formulir usang
    ditolak, Pemilik menyetujui dan menolak, persetujuan ditolak bila nilai sudah berubah, satuan menunggu harga.
13. Harga 0: boleh, memicu notifikasi berkunci ke Pemilik/Superadmin (tambah, impor, pengajuan, ubah langsung),
    judul ikut nama, dan notifikasi hilang saat harga di atas 0, item ditolak, atau item dihapus.
14. Peta kategori impor: nama usulan dipetakan ke kategori yang ada, yang belum terpetakan dilaporkan dan hanya
    dibuat dengan buatKategori; peta bawaan hanya menuju kategori bawaan.
Data uji berawalan UJKB dan dihapus di awal dan akhir.
```

### isian

Pada `function isian(data: Record<string, string | number | undefined>, kategoriIds: string[] = []): FormData {`

```text
FormData dengan kategoriId berulang (kotak centang).
```

### main

Pada `pastikan(!tembus, "CHECK basis data menolak rencana yang tidak sama dengan jumlah × harga");`

```text
ditolak CHECK BarisAnggaranProyek_item_check
```

Pada `` await sebagai(ADMIN, () => jalankan("Admin mengajukan nama lagi", () => ubahItemBiaya(pr.id, isian({ nama: `${ ``

```text
nilai berubah sejak diajukan
```

Pada `` await sebagai(ADMIN, () => jalankan("Admin mengajukan satuan jam", () => ubahItemBiaya(pr.id, isian({ nama: `$ ``

```text
satuan tidak boleh berganti selama pengajuan harga menunggu, termasuk saat menyetujui
```

Pada `` await sebagai(ADMIN, () => jalankan("Admin mengajukan nonaktif", () => ubahItemBiaya(pr.id, isian({ nama: `${K ``

```text
menonaktifkan lewat pengajuan yang disetujui
```

Pada `pastikan(!tembusTeks, "CHECK basis data menolak pengajuan teks dengan nilai lama sama dengan baru");`

```text
ditolak CHECK PengajuanPerubahan_isian_jenis_check
```

## skrip/uji-katalog.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### K

Pada `const K = "KTLUJI";`

```text
Katalog harga (fitur/katalog-harga):
1. pengisian baris dari katalog (fungsi klien): harga, satuan, durasi, deskripsi; isian ketikan pengguna dipertahankan;
   tambah satu kategori melewati komponen paket yang paketnya ikut;
2. hak katalog.kelola: KASIR dan GUDANG ditolak, ADMIN boleh;
3. kategori dua tingkat dan nama kembar ditolak;
4. paket: harga = jumlah komponen dan ikut berubah saat harga komponen berubah, dengan riwayat dan log;
5. harga yang sudah tersimpan di penawaran tidak berubah saat harga katalog diubah;
6. item dan kategori nonaktif tidak ditawarkan di formulir dokumen;
7. urutan dari layar basi ditolak;
8. impor JSON proposal 089: kurasi (nama generik, titipan klien, paket DPRO), total cocok dengan PDF, idempoten,
   dan peralihan dari impor versi pertama.
Semua data uji dihapus di akhir.
```

### main > buatItem

Pada `const buatItem = async (nama: string, harga: string, kelompokId: string, tambahan: Record<string, string> = {}`

```text
revalidatePath melempar di luar permintaan HTTP sesudah transaksi selesai, jadi id dicari dari namanya
```

### main

Pada `await harusDitolak("nonaktifkan Bola selagi jadi komponen paket aktif", () => aturAktifItemKatalog(idBola, fal`

```text
Bola komponen paket aktif: paketnya dinonaktifkan dulu (tinjauan akhir no. 4)
```

Pada `await jalankan("nonaktifkan paket", () => aturAktifItemKatalog(idPaket, false));`

```text
satu aksi per jalankan: revalidatePath di luar permintaan HTTP melempar galat yang ditelan jalankan
```

### main > keluaran

Pada `const keluaran = execFileSync("npx", ["tsx", "skrip/impor-katalog.ts"], { encoding: "utf8", env: process.env }`

```text
skrip tanpa --terapkan = uji kering: menghitung lewat transaksi yang dibatalkan, tidak menulis (tinjauan akhir no. 9)
```

### main > flight

Pada `const flight = await db.barang.findUniqueOrThrow({ where: { kode: "P089-CHA1" } });`

```text
peralihan dari impor versi pertama: tiru keadaan lama pada beberapa item lalu impor ulang
```

## skrip/uji-proyek.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### n

Pada `const n = (v: { toString(): string }) => Number(v);`

```text
Proyek/event sebagai dimensi: penawaran → pesanan mewarisi proyek, semua jurnal turunan (UM, FJ, TRM, TB, FB, BYR, KK)
bertanda proyek, Laba Rugi per event & per bulan konsisten, dan LPJ (ringkasanProyek) menjumlahkan dengan benar.
```

## skrip/uji-sinkron.ts

### main

Pada `async function main() {`

```text
Memastikan buku besar sinkron dengan dokumen & stok pada keadaan basis data saat ini.
```

## skrip/uji-tabel-rab.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### main

Pada `async function main() {`

```text
Rancangan berbentuk tabel RAB:
 1. Hitungan murni: Management Fee, PPN, huruf bagian, qty x freq, usulan qty.
 2. Membuat dari RAB contoh dan dari tabel kosong, dan yang boleh diterima Admin.
 3. Menyimpan: tambah, gandakan, pindah, hapus; kiriman harga dari Admin diabaikan di tiap status.
 4. Dua pengguna menyimpan atau menyetujui bersamaan.
 5. Potret, penerapan, pembatalan, revisi. Fee dan PPN tidak menjadi baris biaya dan nilai kontrak tidak berubah.
 6. Catatan anggaran tanpa harga untuk peran tanpa grade-event.kelola.
```

### main > k1

Pada `const k1 = hitungKaki(1_000_000, 10, 11);`

```text
1. hitungan murni
```

### main

Pada `await sebagai("gudang", () => harusDitolak("Gudang tidak bisa membuat rancangan", () => buatRancangan(formTabe`

```text
2. membuat
```

### main > kirim

Pada `const kirim = async (ubah: (b: KirimanTabelRancangan["barang"], k: KirimanTabelRancangan) => KirimanTabelRanca`

```text
3. menyimpan
```

### main > kembar

Pada `const kembar = await kirim();`

```text
4. bersamaan
```

### main > potret

Pada `const potret = await db.persetujuanRancangan.findFirstOrThrow({ where: { rancanganId: id }, orderBy: { versi: `

```text
5. potret, penerapan, pembatalan, revisi
```

### main > mundur

Pada `const mundur = barisTabel(barisTabel(r.butir).map((x, i) => (i ? x : { ...x, jumlah: 7 })))[0];`

```text
aplikasi yang dimundurkan ke bentuk lama menyimpan `jumlah` saja; hitungan tetap memakai jumlah itu
```

### main > kabar

Pada `const kabar = JSON.stringify([`

```text
id acak (cuid) dan waktu tidak ikut diperiksa: "rp" atau deretan angka bisa muncul di sana secara kebetulan
```

### main > penuh

Pada `const penuh = "Ukuran: 3*3 M | Volume 1.500 Unit, jual satuan Rp 9.100.000, NET satuan Rp 7.600.000";`

```text
6. catatan anggaran
```
