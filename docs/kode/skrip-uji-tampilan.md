# Catatan kode: skrip uji tampilan

## skrip/uji-beranda-modul.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil halaman, aksi, dan pustaka di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### PREFIKS

Pada `const PREFIKS = "ujimodul-";`

```text
Uji tab Pemasaran dan Keuangan Proyek di beranda (paket DF4): rumus iklan Decimal (contoh angka D6 §3.3), rumus
ringkasan keuangan proyek (contoh D5 §3.7), ringkasan konten, desain, dan iklan pada data uji di dua perusahaan,
keuangan proyek yang biaya dan pendapatannya sama dengan LPJ, panel per hak dan per lingkup, dan tautan panel.
Tambahan P01: faktur draf yang memakai sisa DP tidak mengubah ditagih dan diterima, jumlahTotal dan keterangan batas
500 proyek, sisa percobaan terputus dibersihkan di awal, serta periksaSinkron dan angka jurnal, akun, stok sama
sebelum dan sesudah suite.
Data uji memakai perusahaan UJM1/UJM2, pengguna ujimodul-*, dan kode UJM-*; semuanya dibersihkan di akhir.
```

### render

Pada `async function render(node: ReactNode): Promise<{ teks: string; href: string[] }> {`

```text
Menjalankan komponen server (termasuk async) secara rekursif untuk mengumpulkan teks dan href.
```

### ruteAda

Pada `function ruteAda(href: string): boolean {`

```text
Tautan internal harus menuju halaman yang ada; segmen yang tidak ada boleh cocok dengan folder [id].
```

### bersihkanDataUji

Pada `async function bersihkanDataUji() {`

```text
Hapus data uji pemasaran dan proyek langsung (juga sisa percobaan yang terputus). Dokumen berjurnal dihapus lewat hapusDokumen di main.
```

### PREFIKS_PROYEK_MASSAL

Pada `const PREFIKS_PROYEK_MASSAL = "UJM-PRJ-M";`

```text
Kode proyek massal untuk menguji batas 500 proyek daftarKeuanganProyek (milik perusahaan uji UJM2).
```

### bersihkanDokumenProyekUji

Pada `async function bersihkanDokumenProyekUji(): Promise<string[]> {`

```text
Dokumen berjurnal data uji keuangan proyek (pelanggan UJM-CUST, akun UJM-*), termasuk sisa percobaan yang terputus
(pastikan memanggil process.exit, jadi pembersihan akhir bisa terlewat). Dihapus lewat hapusDokumen supaya jurnal,
uang muka, dan progres pesanan ikut dibalik: kas, penerimaan, faktur (terbaru dulu), uang muka, pesanan, penawaran.
Mengembalikan nomor dokumen dan jurnal yang disentuh, untuk membersihkan log aktivitasnya.
```

### bersihkanDokumenProyekUji > hapus

Pada `` await jalankan(`hapus ${d.nomor}`, () => hapusDokumen(jenis, d.id)).catch((e: unknown) => console.warn(`[bersi ``

```text
jalankan mengabaikan galat revalidatePath di luar permintaan HTTP (datanya sudah terhapus saat itu)
```

### potretAkuntansi

Pada `async function potretAkuntansi() {`

```text
Angka pembanding pembersihan: jumlah jurnal, baris jurnal, akun, dan baris stok beserta totalnya.
```

### main

Pada `await bersihkanDokumenProyekUji();`

```text
sisa percobaan yang terputus: dokumen berjurnal dulu, lalu data induk proyek, lalu data uji lain
```

Pada `pastikan(["/pemasaran/konten", "/pemasaran/desain", "/pemasaran/iklan"].every((h) => panelGab.href.includes(h)`

```text
P46: tautan "Buka ..." per kartu dan judul konten mendatang ke lacinya
```

Pada `pastikan(panelSayaD.href.some((h) => h.startsWith("/pemasaran/desain?tugas=")), "DESAINER: judul tugas desain `

```text
P46: judul tugas desain saya ke laci tugas, baris konten dan desain menunggu ke daftar Pemasaran
```

Pada `await jalankan("PNW jasa 2 × 1.000.000 (proyek uji)", () => buatPenawaran(formulir({ pelangganId: pelanggan.id`

```text
dua unit: faktur pertama menagih satu unit, sisanya untuk kasus faktur draf di bagian 13
```

Pada `` await db.proyek.createMany({ data: Array.from({ length: BATAS_PROYEK_MUAT }, (_, i) => ({ kode: `${PREFIKS_PRO ``

```text
lebih dari 500 proyek berjalan dalam satu lingkup: daftar dan total terpotong, jumlahTotal tetap semua proyek
```

## skrip/uji-beranda.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil halaman dan pustaka di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### PREFIKS

Pada `const PREFIKS = "ujiberanda-";`

```text
Uji beranda per tab (paket DF3): pilihan tab menurut hak, jalur keuangan tanpa baris tab bagi Kasir,
fungsi baca CRM (statistikCrm D4 §3.12, tindakLanjutSaya), data panel Tugas Saya, Penjualan, dan Sistem
menurut lingkup perusahaan, penolakan panel tanpa hak, dan tautan panel hanya ke rute yang sudah ada.
Tambahan P01: tab tersedia:false lewat daftar definisi uji, jalur BerandaKosong lewat pengguna IKLAN nyata yang hak
lihat pemasarannya dicabut sementara, dan peminjaman ajuan GUDANG yang hanya dihitung bagi Pemilik/Superadmin.
Data uji memakai perusahaan UJB1/UJB2 dan pengguna ujiberanda-*; semuanya dibersihkan di akhir.
```

### cariDangkal

Pada `function cariDangkal(node: ReactNode, tipe: unknown): ReactElement<Record<string, unknown>>[] {`

```text
Cari elemen bertipe tertentu di pohon tanpa menjalankan komponen (melihat apa yang dirender halaman langsung).
```

### render

Pada `async function render(node: ReactNode): Promise<{ teks: string; href: string[] }> {`

```text
Menjalankan komponen server (termasuk async) secara rekursif untuk mengumpulkan teks dan href.
Komponen klien (Link, AngkaBergerak) tidak dijalankan: href Link dicatat, nilai AngkaBergerak dicatat sebagai teks.
```

### ruteAda

Pada `function ruteAda(href: string): boolean {`

```text
Tautan internal harus menuju halaman yang ada di src/app/(aplikasi); segmen yang tidak ada boleh cocok dengan folder [param].
```

### HAK_DICABUT_IKLAN

Pada `const HAK_DICABUT_IKLAN = ["konten.lihat", "tugas-desain.lihat", "kampanye.lihat"] as const;`

```text
Hak lihat modul pemasaran IKLAN yang dicabut sementara untuk menguji BerandaKosong (lewat HakAksesPeran).
```

### bersihkanDataUji

Pada `async function bersihkanDataUji() {`

```text
Hapus data uji (juga sisa percobaan yang terputus). Urutan aman FK: dokumen, tindak lanjut, lead, perusahaan (tahap Cascade), pengguna.
```

### main > definisiUji

Pada `const definisiUji = TAB_BERANDA.map((t) => (t.kode === "pemasaran" ? { ...t, tersedia: false } : t));`

```text
tab yang belum tersedia tidak pernah muncul walau haknya ada, dan ?tab ke sana jatuh ke tab bawaan
```

### main > uIklan

Pada `` const uIklan = await db.pengguna.create({ data: { namaPengguna: `${PREFIKS}iklan`, nama: "Uji Beranda Iklan",  ``

```text
Jalur BerandaKosong: pengguna IKLAN nyata yang hak lihat modul pemasarannya dicabut sementara. Penyesuaian
dihapus sebelum pemeriksaan (pastikan menghentikan proses bila gagal), supaya HakAksesPeran tidak tertinggal.
```

### main > sekarang

Pada `const sekarang = new Date("2026-11-09T05:00:00Z");`

```text
9 Nov 2026 12.00 WIB
```

### main > L2

Pada `const L2 = await lead(p1.id, t2.id, "2500000", "Instagram", uB.id, "2026-10-31T22:00:00Z");`

```text
1 Nov 05.00 WIB
```

### main

Pada `await lead(p1.id, t3.id, "10000000", "Referensi", uA.id, "2026-08-15T03:00:00Z", { ditutup: "2026-10-31T18:00:`

```text
ditutup 1 Nov 01.00 WIB
```

Pada `await lead(p1.id, t1.id, "500000", "Iklan", null, "2026-05-31T18:00:00Z");`

```text
1 Jun 01.00 WIB: masuk jendela 6 bulan
```

### main > uGudang

Pada `` const uGudang = await db.pengguna.create({ data: { namaPengguna: `${PREFIKS}gudang`, nama: "Uji Beranda Gudang ``

```text
Peminjaman yang diajukan pengguna GUDANG hanya boleh disetujui Pemilik/Superadmin (pastikanBolehSetujui peminjaman)
```

### main > awalP1

Pada `const awalP1 = await muatRingkasanSistem(p1.id);`

```text
basis data kerja boleh berisi log dari suite lain (dan perusahaan lain), jadi aktivitas dibandingkan lewat selisih
```

### main

Pada `pastikan(sisGab.aktivitas7Hari - sebelumMasuk.aktivitas7Hari === 3, "gabungan menghitung ketiga log uji, tanpa`

```text
tiga log uji: tanpa perusahaan (MASUK), perusahaan p2, dan perusahaan p1. Gabungan menghitung ketiganya; lingkup p1
menghitung log p1 ditambah catatan tanpa perusahaan, jadi log p2 tidak ikut.
```

Pada `pastikan(!sisGab.terbaru.some((l) => l.nomor === "UJB-CRM") && sisGab.terbaru.length <= 8, "daftar terbaru tan`

```text
P04: daftar terbaru memakai syaratLogTerlihat (D7 §3.7.4); tanpa penglihat hanya catatan tanpa modul
```

Pada `pastikan(semuaHref.includes("/crm/dasbor"), "tab penjualan: tautan Buka dasbor CRM ke /crm/dasbor");`

```text
P46: tautan panel ke halaman baru (CRM dan detail faktur)
```

## skrip/uji-cari-global.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil pustaka dan halaman di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### AWALAN

Pada `const AWALAN = "UJICG";`

```text
Uji pencarian global "Pekerjaan & Berkas" (P46, D7 §3.6, HAK.md §7 no. 14, DESAIN G12 dan H5): batas minimal 2
karakter, kelompok per hak dengan PenggunaSesi sintetis, tautan Proyek per hak, Dokumen mitra, saringan berkas
(folder terbatas dan lampiran modul), lingkup utama lawan gabungan, batas 10 per kelompok, syaratNomorDokumen lewat
nomor cetak, dan halaman /cari. Semua data berawalan UJICG dibuat langsung lalu dibersihkan. Tanpa HakAksesPeran.
```

### render

Pada `async function render(node: ReactNode): Promise<{ teks: string; href: string[] }> {`

```text
Menjalankan komponen server secara rekursif; Link dan FormulirAksi (klien) tidak dijalankan, anaknya tetap dibaca.
```

### main > tahap

Pada `` const tahap = async (perusahaanId: string) => (await db.tahapLead.create({ data: { perusahaanId, nama: `${AWAL ``

```text
tahap lead sementara per perusahaan (urutan besar supaya tidak bentrok dengan tahap yang ada), dihapus di akhir
```

## skrip/uji-daftar-pilihan.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil halaman dan aksi di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### ID

Pada `const ID = "ujdp-satu";`

```text
Daftar Pilihan (P44 e.12): editor tertanam Sumber lead dan Seksi baris dokumen. Editor memakai aksi dan hak halaman
asalnya, jadi uji ini memeriksa (1) halaman memasang editor hanya bagi yang berhak, (2) isian yang dikirim editor
lewat aksi yang terpasang di formulirnya mengubah data seperti halaman asal, (3) isian bawaan dokumen lainnya tidak
ikut terhapus saat menyimpan seksi, (4) hak ditegakkan oleh aksi, bukan hanya oleh tampilan.
Data uji: perusahaan UJDP, dibuat dan dihapus di sini. Penyesuaian hak ADMIN sementara di HakAksesPeran dikembalikan di finally.
```

### telusuri

Pada `async function telusuri(node: ReactNode | Promise<ReactNode>): Promise<Hasil> {`

```text
Menelusuri keluaran halaman: komponen server dijalankan, FormulirAksi dicatat beserta isian di dalamnya.
```

### kirim

Pada `async function kirim(peran: string, f: FormTelusur, timpa: Record<string, string> = {}) {`

```text
Mengirim formulir seperti peramban: aksi yang terpasang, dijalankan sebagai peran. console.error dibungkam (revalidatePath di luar permintaan HTTP).
```

### main > sisa

Pada `let sisa = h2;`

```text
sisakan satu sumber: hapus sampai tinggal satu, yang terakhir ditolak
```

### main

Pada `await db.pengaturanDokumenPenjualan.upsert({`

```text
bawaan dokumen lain yang harus selamat
```

Pada `await db.pengaturanDokumenPenjualan.deleteMany({ where: { perusahaanId: ID } });`

```text
tanpa baris pengaturan sama sekali: menyimpan seksi membuat baris dengan bawaan skema
```

## skrip/uji-menu.ts

### BEKU_DOKUMEN_PERSETUJUAN

Pada `const BEKU_DOKUMEN_PERSETUJUAN = ["faktur", "faktur-pembelian", "kas-masuk", "kas-keluar", "penyesuaian", "pem`

```text
Menu bilah samping (src/lib/menu.ts, DESAIN.md G19). Tanpa basis data.
1. Menu tiap peran sama dengan salinan beku menu HEAD 84c3670 (BilahSamping.tsx sebelum dipindah) yang disaring
   hak bawaan, ditambah entri yang dipasang paket sesudahnya (TAMBAHAN_PER_PAKET).
2. Setiap href di seluruh data menu punya page.tsx atau route.ts di src/app (tidak ada tautan mati).
3. aktifDi untuk semua href lama sama dengan fungsi lama pada sampel path.
4. Grup tanpa tautan terlihat dibuang, dan data menu tidak lagi ditulis di BilahSamping.tsx.
5. Bilah samping merender menuBagian: tiga bagian (Operasional, Keuangan, Administrasi) dan grup Pengaturan.
   menuBagian hanya menyusun ulang hasil menuTerlihat, jadi butir 1 tetap menjaga href, hak, label, dan urutan
   tautan di dalam grup (bagian 7 di bawah memeriksa penyusunan ulangnya).

Paket yang memasang menu baru menambah entrinya di src/lib/menu.ts DAN di TAMBAHAN_PER_PAKET di bawah.
Salinan beku (BEKU_*) tidak pernah diubah.
```

Pada `const BEKU_DOKUMEN_PERSETUJUAN = ["faktur", "faktur-pembelian", "kas-masuk", "kas-keluar", "penyesuaian", "pem`

```text
---------------------------------------------------------------------------------------------------------------
Salinan beku menu HEAD 84c3670 (src/komponen/BilahSamping.tsx baris 15-152), hanya nama konstanta yang diganti.
---------------------------------------------------------------------------------------------------------------
```

### BEKU_OPERASIONAL > tautan

Pada `{ href: "/sdm/setoran-pph21", label: "Setoran PPh 21", kode: "SPP", hak: "penggajian.lihat" },`

```text
Paket A (keputusan user sesudah tahap 2 no. 4)
```

### BEKU_PENGATURAN

Pada `{ href: "/pengaturan/tarif-pph21", label: "Tarif PPh 21", ikon: "calculate", hak: "pengaturan.tulis" },`

```text
Paket A (keputusan user sesudah tahap 2 no. 3)
```

### TautanAtasBaru

Pada `type TautanAtasBaru = { href: string; label: string; ikon: string; hak: Hak };`

```text
---------------------------------------------------------------------------------------------------------------
Entri menu yang dipasang paket sesudah P03. Urutan larik = urutan pemasangan. `setelah` menunjuk href (tautan)
atau judul (grup) yang sudah ada di menu harapan pada saat entri itu dipasang.
---------------------------------------------------------------------------------------------------------------
```

### TAMBAHAN_PER_PAKET

Pada `{ paket: "P07", letak: "atas", setelah: "/persetujuan", tautan: { href: "/berkas", label: "Berkas", ikon: "fol`

```text
P03 tidak menambah entri.
```

### AtasHarapan

Pada `type AtasHarapan = { href: string; label: string; ikon: string; boleh: (p: PenggunaSesi) => boolean };`

```text
---------------------------------------------------------------------------------------------------------------
Menu harapan = salinan beku + tambahan, lalu disaring dengan aturan lama.
---------------------------------------------------------------------------------------------------------------
```

### menuHarapan > administrasi

Pada `administrasi: bekuSaringGrup(HARAPAN.administrasi, p).map((g) => ({`

```text
tahap 1 butir 3: peran tanpa harga (Gudang) hanya melihat barang fisik, jadi labelnya "Barang"
```

### bentuk

Pada `function bentuk(m: MenuTerlihat) {`

```text
Bentuk menu yang dirender (tanpa fungsi syarat), untuk dibandingkan.
```

### AKAR_APP

Pada `const AKAR_APP = "src/app";`

```text
---------------------------------------------------------------------------------------------------------------
Rute: href punya page.tsx (atau route.ts) di src/app. Grup rute "(x)" transparan, segmen dinamis "[x]" cocok
dengan segmen apa pun, "[...x]" dan "[[...x]]" menelan sisa segmen.
---------------------------------------------------------------------------------------------------------------
```

### main

Pada `for (const [peran, tambahan] of [["KASIR", ["SOSMED"]], ["GUDANG", ["DESAINER"]], ["ADMIN", ["IKLAN", "DESAINE`

```text
Pengguna berperan tambahan: hak gabungan menentukan tautan, peran utama menentukan Beranda/Persetujuan.
```

### main > kasirTanpaPersetujuan

Pada `const kasirTanpaPersetujuan = penggunaSintetis("KASIR", hitungHak("KASIR", DOKUMEN_PERSETUJUAN.flatMap((k) => `

```text
Hak yang diubah lewat Pengaturan › Hak Akses ikut menentukan menu (penyesuaian tanpa basis data).
```

### main

Pada `for (const peran of ["ADMIN", "SOSMED", "IKLAN", "DESAINER"] as const) {`

```text
P07 (D7 §7.8): Berkas untuk pemegang berkas.lihat, Akses Berkas hanya untuk berkas.akses-penuh
```

Pada `for (const peran of ["SUPERADMIN", "PEMILIK", "ADMIN"] as const) {`

```text
P24 (D1 §7.3): Transaksi Antar Perusahaan di grup Buku Besar sesudah Jurnal Umum, hanya untuk antar-perusahaan.lihat
```

Pada `for (const peran of ["SUPERADMIN", "PEMILIK", "ADMIN"] as const) {`

```text
P32 (D4 §7.1, D7 §7.8, HAK.md §2.6): grup CRM sesudah Penjualan untuk lead.lihat, Pengaturan CRM hanya pengaturan-crm.ubah
```

Pada `pastikan(atas.indexOf("/berkas") === atas.indexOf("/persetujuan") + 1 && atur.indexOf("/pengaturan/log-aktivit`

```text
Akses Berkas cukup sesudah Log Aktivitas (tidak harus tepat sesudahnya): HAK.md §2.6 menaruh Pengaturan CRM dan
Daftar Pilihan di antara keduanya, dan paket pemiliknya menyisip dengan setelah: "/pengaturan/log-aktivitas".
```

Pada `for (const peran of ["SUPERADMIN", "PEMILIK", "ADMIN", "KASIR", "SOSMED", "IKLAN", "DESAINER"] as const) {`

```text
P36 (D5 §7.6, HAK.md §2.6, DESAIN R12/R13): Proyek & Event sesudah Berkas untuk proyek.lihat (KASIR ikut, P-61),
Kategori Anggaran Proyek sesudah Pemetaan Akun untuk kategori-anggaran.ubah
```

Pada `for (const peran of DAFTAR_PERAN) {`

```text
P37 (D5 §7.6, HAK.md §2.6): Keuangan Proyek di grup Rekonsiliasi sesudah LPJ untuk anggaran-proyek.lihat; KASIR tidak.
Dokumen mitra ikut alur persetujuan; peran yang membuat atau menyetujuinya sudah melihat Persetujuan sebelumnya.
```

Pada `for (const peran of ["SUPERADMIN", "PEMILIK", "ADMIN", "SOSMED", "IKLAN", "DESAINER"] as const) {`

```text
P42 (D6 §7.1, D7 §7.8): grup Pemasaran sesudah CRM; Konten untuk konten.lihat, Desain untuk tugas-desain.lihat
```

Pada `for (const peran of ["SUPERADMIN", "PEMILIK", "ADMIN", "IKLAN"] as const) {`

```text
P43 (D6 §7.1, D7 §7.8): Iklan sesudah Desain hanya untuk kampanye.lihat (SOSMED dan DESAINER tanpa Iklan)
```

Pada `for (const peran of DAFTAR_PERAN) {`

```text
P44 (D7 §7.7, §7.8): Daftar Pilihan tepat sesudah Pengaturan CRM dan sebelum Akses Berkas, hanya untuk pengaturan.tulis
```

### main > periksaBagian

Pada `function periksaBagian(p: PenggunaSesi, nama: string) {`

```text
menuBagian(p) harus berisi grup dan tautan yang sama persis dengan menuTerlihat(p), hanya letak grupnya yang diatur ulang.
```

### main > sumberKaki

Pada `const sumberKaki = readFileSync("src/komponen/ui/KakiHalaman.tsx", "utf8");`

```text
Bilah samping: panel terlipat tetap di DOM (hidden), kaki tanpa "PostgreSQL", kredit pembuat satu sumber dengan KakiHalaman.
```
