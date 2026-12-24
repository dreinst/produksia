# Catatan kode: skrip uji pemasaran dan crm

## skrip/uji-crm-halaman.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil pustaka di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### AWALAN

Pada `const AWALAN = "UjiCRMH ";`

```text
Uji perbaikan tinjauan P32 untuk halaman CRM dan daftar:
- S1: tombol dan pengalihan "Buat penawaran" dari lead hanya bila formulir penawaran baru (P26) akan menerima lead
  itu (perusahaan lead = perusahaan lingkup aktif, atau gabungan/lingkup arsip, dan perusahaan lead aktif).
- R2: `?hal=` di luar 1..MAKS_HALAMAN atau bukan bilangan bulat aman dianggap halaman 1; input normal identik.
- R3: tautan "{n} lainnya" pipeline membawa saringan aktif, dan daftar yang dibuka berisi lead yang sama.
Data uji: perusahaan UJICRMHB (aktif) dan UJICRMHX (diarsipkan), pelanggan UJICRMH-P1, lead berawalan "UjiCRMH ".
Semuanya dihapus di akhir.
```

### diterimaFormulirPenawaran

Pada `async function diterimaFormulirPenawaran(leadId: string, perusahaanFormulirId: string | null) {`

```text
Salinan pencarian lead halaman penawaran baru (P26, `penjualan/penawaran/baru/page.tsx`) sebagai pembanding.
```

### main > maks

Pada `const maks = await baca({ hal: String(MAKS_HALAMAN) }, 50);`

```text
hal terbesar yang diterima tetap aman untuk Prisma (skip muat 64 bit) dan memberi daftar kosong
```

### main > owner

Pada `const owner = await db.pengguna.findUniqueOrThrow({ where: { namaPengguna: "owner" }, select: { id: true } });`

```text
daftar lead yang dibuka tautan (q, sumber, pic, tahap dari URL) berisi lead yang sama dengan kolom pipeline
```

## skrip/uji-crm.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### AWALAN

Pada `const AWALAN = "UjiCRM ";`

```text
Uji pustaka dan aksi CRM (P22, D4 §9.1 kecuali bagian 10 pengingat di uji-notifikasi.ts dan bagian 12 penawaran dari
lead di uji-penawaran-lead.ts P23). Data uji: perusahaan UJICRMB dan UJICRMC, pengguna nonaktif uji-crm-nonaktif,
karyawan KRY-UJICRM (bila admin belum punya karyawan), pelanggan UJICRM-P1, lead dan tindak lanjut berawalan
"UjiCRM ". Pengguna seed owner, owner2, admin, dan kasir dipakai sebagai pelaku nyata. Semua data uji, notifikasi
untuk pengguna seed sejak uji mulai, dan log modul crm sejak uji mulai dihapus di akhir. CRM tidak membuat jurnal.
Bagian 17b (perbaikan tinjauan P22) memakai perusahaan UJICRMR1 sampai UJICRMR4 dan penyesuaian hak sementara
ADMIN tanpa lead.lihat, keduanya dibuang lagi.
```

### AWALAN_KODE_R1

Pada `const AWALAN_KODE_R1 = "UJICRMR";`

```text
Perusahaan baru per putaran uji serentak buatLead dan pengaturan (tinjauan P22 R1).
```

### bersihkan

Pada `async function bersihkan(mulai: Date | null) {`

```text
Membersihkan semua data uji (di awal untuk sisa putaran yang terhenti, dan di akhir).
```

### main

Pada `async function main() {`

```text
penyesuaian hak ADMIN lead.lihat bagian 17b dipulihkan di finally-nya sendiri, jadi baris milik pengguna tidak
dihapus di sini (tinjauan perbaikan P22 butir 6)
```

### main > formUbah

Pada `const formUbah = async (leadId: string, o: Record<string, string> = {}) => {`

```text
Formulir ubah yang mengirim ulang isi lead sekarang (opsional kosong = "").
```

### main

Pada `await sebagai("owner", () =>`

```text
satu sebagai() di luar Promise.all: sebagai() bersarang serentak memulihkan UJI_PENGGUNA dengan urutan yang salah
```

Pada `if (!punyaHak("ADMIN", "data-induk.tulis")) await harusDitolak("ADMIN tanpa data-induk.tulis", () => konversiL`

```text
ADMIN memegang lead.ubah; konversi butuh juga data-induk.tulis (D4 §3.16)
```

### main > notifPengingat

Pada `const notifPengingat = (penggunaId: string, judul: string) => db.notifikasi.count({ where: { penggunaId, judul`

```text
S1: penerima berganti mengosongkan diingatkanPada, jadi penerima baru tetap diingatkan
```

### main > kalahAwalAdmin

Pada `const kalahAwalAdmin = await jumlahNotif(admin.id, "Deal kalah: ");`

```text
R3: PIC dan penerima pengingat yang kehilangan lead.lihat tidak diberi tahu
```

### main > kunciHakAdmin

Pada `const kunciHakAdmin = { peran_hak: { peran: "ADMIN" as const, hak: "lead.lihat" } };`

```text
penyesuaian yang sudah ada (dipasang pengguna) disimpan lalu dipulihkan persis
```

### main

Pada `for (let i = 1; i <= 4; i++) {`

```text
R1: buatLead dan tambah tahap atau sumber serentak di perusahaan yang belum pernah membuka CRM
```

Pada `await buatLeadK("K6", { namaUsaha: "CV Konversi Uji Enam", telepon: "0811 7777 6001", whatsapp: "0811 7777 600`

```text
R4: kode manual berpola otomatis ditolak; nomor otomatis yang habis memberi pesan jelas
```

### main > plgMaks

Pada `` const plgMaks = await db.pelanggan.create({ data: { kode: `PLG-${tahunUsaha}-999999999`, nama: "Pelanggan Uji  ``

```text
kode itu tetap bisa dibuat dari Data Induk (di luar CRM): nomor otomatis berikutnya ditolak dengan pesan jelas
```

## skrip/uji-desain.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### AWALAN

Pada `const AWALAN = "UJI-D6";`

```text
Uji pustaka dan aksi Tugas Desain (P40, D6 §9.3 D1 sampai D14, pola D6 §9.1), ditambah pewarisan perusahaan tugas
manual dari konten (K17 bagian tugas), brief dibaca langsung lewat detailTugasDesain (K9), dan dua penautan serentak
ke konten yang sama. Data uji berawalan "UJI-D6", pengguna sementara uji-d6-*, akun seed owner, owner2, admin, kasir,
superadmin. Berkas uji PNG 8 byte lewat simpanBerkas, dibuang lewat aksi berkas. Tanpa baris HakAksesPeran.
```

### aksiSukses

Pada `function aksiSukses(h: PromiseSettledResult<unknown>): boolean {`

```text
Hasil Promise.allSettled dari aksi: sukses bila lolos atau berakhir revalidate/redirect (di luar HTTP).
```

### main > kampanyeU

Pada `` const kampanyeU = await db.kampanye.create({ data: { nama: `${AWALAN} Kampanye utama`, proyekId: proyekA.id, d ``

```text
kampanye uji dibuat langsung (aksi kampanye milik P41)
```

### main > formUbahTugas

Pada `const formUbahTugas = async (id: string, o: Record<string, string | null> = {}) => {`

```text
Formulir ubah tugas: isi tugas sekarang ditambah perubahan.
```

### main

Pada `await sebagai(SOS, () => pindahStatusDesainDariPapan(t1.id, "REVISI", "warna kurang kontras"));`

```text
versi papan: transaksi selesai lebih dulu, revalidasi di luar HTTP menjadi galat yang dikembalikan, bukan dilempar
```

### main > diubahT2

Pada `const diubahT2 = (await db.tugasDesain.findUniqueOrThrow({ where: { id: t2.id } })).diubahPada;`

```text
T2 dibuat seolah selesai 40 hari lalu (diubahPada diisi lewat SQL supaya @updatedAt tidak menimpanya)
```

### main > kontenS1

Pada `` const kontenS1 = await kontenBaru(`${AWALAN} Konten S1`); ``

```text
S1: melepas konten yang kuncinya dipegang tugas butuh tugas-desain.hapus atau tugas-desain.setujui
```

### main

Pada `await sebagai("owner", () => jalankan("owner setujui tugas S1 langsung", () => pindahStatusDesain(tS1.id, "DIS`

```text
S1: tugas Disetujui dipindah ke konten lain kembali Ditugaskan dengan log STATUS dan N7
```

Pada `await sebagai("owner", () => jalankan("owner setujui tugas S1 lagi", () => pindahStatusDesain(tS1.id, "DISETUJ`

```text
S2: status Permintaan dari formulir untuk tugas yang bukan Permintaan mengikuti jalur biasa (log sebenarnya).
Sejak perbaikan tinjauan P43 R2, Permintaan dengan desainer terisi ditolak di formulir dan papan, jadi asersi
semula (ADMIN menyimpan Permintaan dengan desainer tetap terisi, lalu N7) diganti penolakan itu ditambah jalur
yang mengosongkan desainer.
```

### main > galatUnik

Pada `let galatUnik: unknown = null;`

```text
R1: galat unik kunciKontenAktif dari adapter pg dikenali
```

### main > JUDUL_R4

Pada `` const JUDUL_R4 = `${AWALAN} R4 kampanye`; ``

```text
R4: brief konten dan kampanye hanya bagi pemegang hak lihatnya
```

### main

Pada `pastikan(hakTautanPemasaran("/pemasaran/konten?konten=x") === "konten.lihat" && hakTautanPemasaran("/pemasaran`

```text
R5: penerima notifikasi disaring hak lihat tautannya
```

Pada `await harusDitolak("Superadmin sebagai desainer", () => pastikanPenanggungJawab(db, superadmin.id, "tugas-desa`

```text
R6: Superadmin ditolak sebagai penanggung jawab baru
```

### main > kontenR7

Pada `` const kontenR7 = await kontenBaru(`${AWALAN} Konten R7`); ``

```text
R7: kirim ke desain dengan desainer kosong dan desainer konten yang tidak lagi berhak
```

## skrip/uji-iklan.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### AWALAN

Pada `const AWALAN = "UJI-D6";`

```text
Uji pustaka dan aksi Perencana Iklan Meta (P41, D6 §9.4 I1 sampai I9, pola D6 §9.1), ditambah pemeriksaan konsistensi
kreatif iklan terhadap perusahaan kampanye (KONTRAK-TAMBAHAN P41). Data uji berawalan "UJI-D6" (kampanye, proyek),
pengguna sementara uji-d6-*, akun seed owner dan admin. Berkas uji PNG 8 byte lewat simpanBerkas. Tanpa jurnal,
tanpa notifikasi, tanpa baris HakAksesPeran.
```

### main > dasarUji

Pada `const dasarUji = { jangkauan: 1, klik: 2, leads: 3, konversi: 4 };`

```text
perbaikan tinjauan P41 R8: aturanHasil dan dasarHasil dari satu peta; INTERAKSI tanpa hitungan otomatis
```

### main > tanpaLihatBerkas

Pada `const tanpaLihatBerkas: PenggunaSesi = { ...sesi(ownerP), hak: HAK_BAWAAN.PEMILIK.filter((h) => !h.startsWith(`

```text
perbaikan tinjauan P41 R4: nama kreatif hanya bila berkasnya terlihat bagi pembaca, tugas desain hanya bagi tugas-desain.lihat
```

## skrip/uji-konten.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### AWALAN

Pada `const AWALAN = "UJI-D6";`

```text
Uji pustaka dan aksi Perencana Konten (P39, D6 §9.2 K1 sampai K22, pola D6 §9.1). Data uji berawalan "UJI-D6"
(judul konten, kode proyek), pengguna sementara uji-d6-sosmed, uji-d6-iklan, uji-d6-desainer, uji-d6-desainer2,
ditambah akun seed owner, admin, kasir, superadmin sebagai pelaku nyata. Pelaku tanpa hak tertentu memakai
PenggunaSesi buatan, bukan baris HakAksesPeran. Baris PengaturanPemasaran utama dan smara disalin di awal dan
dipulihkan di akhir. Aksi tinjauan desain milik P40 tidak dipakai di sini: K11 memasang status tugas lewat basis
data, dan pewarisan perusahaan tugas manual (K17) diuji uji-desain.ts.
```

### bersihkan

Pada `async function bersihkan(mulai: Date | null) {`

```text
Menghapus data uji D6 (sisa putaran yang terhenti, dan di akhir). `mulai` = log dan notifikasi sejak uji mulai.
```

### main > formUbah

Pada `const formUbah = async (id: string, o: Record<string, string | null> = {}) => {`

```text
Formulir ubah: isi konten sekarang ditambah perubahan.
```

### main

Pada `await db.tugasDesain.update({ where: { id: tugas.id }, data: { status: "DISETUJUI" } });`

```text
aksi tinjauan desain milik P40 (uji-desain); di sini status tugas dipasang langsung
```

Pada `await sebagai(SOS, () => jalankan("ke TERJADWAL sesudah disetujui", () => pindahStatusKonten(kM.id, "TERJADWAL`

```text
negatif: pindah maju tidak menyentuh persetujuan
```

Pada `await sebagai(SOS, () => jalankan("SOSMED memundurkan ke DRAF", () => pindahStatusKonten(kM.id, "DRAF")));`

```text
positif: mundur ke Draf
```

Pada `await sebagai(SOS, () => harusDitolak("jadwalkan sesudah dimundurkan", () => pindahStatusKonten(kM.id, "TERJAD`

```text
negatif: tanpa penyetuju tidak bisa menjadwalkan sebelum disetujui ulang
```

Pada `await sebagai(SOS, () => jalankan("DRAF ke IDE", () => pindahStatusKonten(kM.id, "IDE")));`

```text
mundur ke Draf berikutnya (persetujuan sudah TIDAK_ADA) tidak menambah riwayat DITARIK
```

Pada `await sebagai(SOS, () => jalankan("ajukan ulang", () => ajukanKonten(kM.id, formulir({}))));`

```text
diajukan dan disetujui ulang membuka jalan ke TERJADWAL
```

Pada `await sebagai(SOS, () => jalankan("formulir ubah status ke IDE", async () => ubahKonten(kM.id, await formUbah(`

```text
mundur ke IDE juga mencabut, lewat formulir ubah
```

Pada `await sebagai("owner", () => jalankan("owner menyetujui langsung lagi", () => pindahStatusKonten(kM.id, "DISET`

```text
mundur ke DESAIN juga mencabut: visual bisa diganti di tahap itu, jadi tidak boleh langsung dijadwalkan lagi
```

### main > tanpaLihatTugas

Pada `const tanpaLihatTugas: PenggunaSesi = { ...sesiPemilik, hak: HAK_BAWAAN.PEMILIK.filter((h) => !h.startsWith("t`

```text
perbaikan tinjauan P41 R4: tugas aktif (desainer, revisi) hanya bagi pemegang tugas-desain.lihat
```
