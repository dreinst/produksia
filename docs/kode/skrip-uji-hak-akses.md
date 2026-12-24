# Catatan kode: skrip uji hak akses

## skrip/uji-hak-akses-baru.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### pastikan

Pada `function pastikan(kondisi: unknown, pesan: string): asserts kondisi {`

```text
Kunci hak sesudah peleburan HKA (desain HAK.md): 179 kunci (171 ditambah katalog.kelola, perubahan-owner.lihat/setujui, katalog-biaya.kelola, grade-event.kelola, acuan-event.kelola, pemasok.hapus, dan target-keuangan.kelola), bawaan eksplisit sepuluh peran, bagian lama
ADMIN beku + HAK_ADMIN_BARU, matriks Pengaturan › Hak Akses yang merender dan memproses semua aksi, dan
peran tambahan per pengguna. Suite ini berjalan tepat sebelum uji-hak-akses.ts (urut abjad), jadi semua
baris HakAksesPeran dihapus di blok finally. Di awal suite tabel itu harus sudah kosong; sisa baris berarti suite
sebelumnya bocor dan suite ini gagal. Pemeriksa lokal melempar galat (bukan process.exit) supaya blok finally tetap
berjalan saat gagal.
```

### KOLOM_TABEL

Pada `const KOLOM_TABEL: readonly PeranPengguna[] = ["ADMIN", "KASIR", "GUDANG", "KRU", "GUEST", "SOSMED", "IKLAN", `

```text
Salinan tabel HAK.md §2.1 (kolom: ADMIN KASIR GUDANG KRU GUEST SOSMED IKLAN DESAINER; y = bawaan, - = bukan)
```

### TABEL_BAWAAN > "berkas.akses-penuh"

Pada `"berkas.akses-penuh": "--------",`

```text
HAK_TERTINGGI_SAJA
```

### TABEL_BAWAAN > "katalog.kelola"

Pada `"katalog.kelola": "y-------",`

```text
katalog harga: Admin (Pemilik dan Superadmin selalu penuh)
```

### TABEL_BAWAAN > "perubahan-owner.lihat"

Pada `"perubahan-owner.lihat": "y-------",`

```text
Pengajuan ke Pemilik (Harga Minimum, tutup/buka tahun buku): Admin melihat daftar pengajuan, menyetujui hanya Pemilik
```

### TABEL_BAWAAN > "perubahan-owner.setujui"

Pada `"perubahan-owner.setujui": "--------",`

```text
HAK_TERTINGGI_SAJA
```

### TABEL_BAWAAN > "katalog-biaya.kelola"

Pada `"katalog-biaya.kelola": "y-------",`

```text
Katalog Biaya: Admin menambah item (menunggu verifikasi) dan mengajukan harga; Pemilik/Superadmin langsung
```

### TABEL_BAWAAN > "grade-event.kelola"

Pada `"grade-event.kelola": "--------",`

```text
Grade event: margin per grade dan grade proyek hanya untuk Superadmin dan Pemilik
```

Pada `"grade-event.kelola": "--------",`

```text
HAK_TERTINGGI_SAJA
```

### TABEL_BAWAAN > "pemasok.hapus"

Pada `"pemasok.hapus": "--------",`

```text
HAK_TERTINGGI_SAJA
```

### TABEL_BAWAAN > "target-keuangan.kelola"

Pada `"target-keuangan.kelola": "--------",`

```text
HAK_TERTINGGI_SAJA
```

### TABEL_BAWAAN > "acuan-event.kelola"

Pada `"acuan-event.kelola": "y-------",`

```text
Acuan RAB event: Admin menyusun rancangan tanpa NET
```

### BAWAAN_PERAN_BARU

Pada `const BAWAAN_PERAN_BARU: Record<"SOSMED" | "IKLAN" | "DESAINER", readonly string[]> = {`

```text
Salinan daftar literal HAK.md §2.4
```

### formulirHalaman

Pada `async function formulirHalaman(peranBertanda: readonly PeranPengguna[], ubah: (isian: Map<string, boolean>) =>`

```text
Formulir seperti yang dikirim halaman: penanda untuk `peranBertanda` dan kotak tercentang untuk setiap hak efektif yang punya kotak.
```

### jumlahLogHakAkses

Pada `const jumlahLogHakAkses = () => db.logAktivitas.count({ where: { jenis: "Hak Akses" } });`

```text
Dihitung sebagai selisih jumlah total, bukan saringan waktu: stempel waktu log bermikrodetik bisa jatuh di milidetik yang sama dengan penanda.
```

### main

Pada `pastikan(PERAN_DAPAT_DIATUR.every((p) => (p === "ADMIN") === punyaHak(p, "harga.nego")), "bawaan harga.nego ha`

```text
harga.nego hanya ADMIN (keputusan user 2 Des 2026): penyesuaian peran lain diabaikan, centangnya tidak disimpan
```

Pada `await db.hakAksesPeran.create({ data: { peran: "DESAINER", hak: "tugas-desain.ubah", boleh: false } });`

```text
Penyesuaian dari tabel dibaca untuk peran tambahan juga
```

Pada `` await db.pengguna.create({ data: { namaPengguna: `${PREFIKS_UJI}admin-desainer`, nama: "Uji Admin Desainer", p ``

```text
Pengguna sungguhan dengan peran tambahan
```

### hapusPenggunaUji

Pada `async function hapusPenggunaUji() {`

```text
Sisa pengguna uji ujih-* beserta sesinya (juga dari putaran yang terputus).
```

### Tingkat berkas

Pada `await hapusPenggunaUji();`

```text
Di awal hanya sisa pengguna uji yang dihapus. HakAksesPeran sengaja tidak dihapus (HAK.md §6.2 no. 1): baris yang
sudah ada berarti suite yang berjalan lebih dulu meninggalkan penyesuaian, dan itu harus terlihat sebagai kegagalan.
```

Pada `await bersihkan(mulaiUji);`

```text
penghapusan penuh hanya di sini
```

## skrip/uji-hak-akses.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### sesi

Pada `const sesi = (peran: PenggunaSesi["peran"], hak: readonly Hak[]): PenggunaSesi => ({ id: "x", nama: "Uji", nam`

```text
Aksi server diakhiri revalidatePath() yang melempar di luar Next, tetapi efek DB-nya sudah tersimpan.
```

Pada `const sesi = (peran: PenggunaSesi["peran"], hak: readonly Hak[]): PenggunaSesi => ({ id: "x", nama: "Uji", nam`

```text
Hak akses per dokumen: bawaan tiap peran masuk akal, penyesuaian dari Pengaturan › Hak Akses
menambah/mengurangi hak (kecuali Superadmin/Pemilik dan hak-akses.kelola), tersimpan sebagai selisih
terhadap bawaan, dan bisa dipulihkan.
```

### main > isianCobaSdm

Pada `const isianCobaSdm: Record<string, string> = {};`

```text
Simulasikan formulir sungguhan: semua kotak bawaan tetap tercentang, PLUS mencoba menyalakan
sdm.tulis/penggajian.lihat untuk Gudang (harus diabaikan, bukan cuma "tidak disentuh").
```

### main > isian

Pada `const isian: Record<string, string> = {};`

```text
formulir: semua kotak bawaan tercentang, kecuali KASIR|faktur.buat dimatikan dan GUDANG|faktur.lihat + GUDANG|kas-masuk.buat dinyalakan
```

### main

Pada `isian["ADMIN|hak-akses.kelola"] = "on";`

```text
harus diabaikan
```

Pada `await jalankan("simpan ulang", () => simpanHakAkses(formulir(isian)));`

```text
simpan ulang tanpa perubahan → tidak ada baris baru
```

Pada `isian["KASIR|faktur.buat"] = "on";`

```text
kembalikan satu hak ke bawaan lewat formulir → barisnya hilang
```

## skrip/uji-lupa-kata-sandi-notifikasi.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### AWALAN

Pada `const AWALAN = "uji-lksn-";`

```text
Notifikasi lonceng untuk permintaan lupa kata sandi: permintaan baru memberi tahu semua pengguna aktif pemegang
pengguna.kelola. Nama pengguna tidak dikenal, akun nonaktif, dan permintaan yang tidak digandakan tidak memicu
notifikasi, respons ke peminta selalu sama, dan galat notifikasi tidak menggagalkan permintaan.
```

### main > adminBerhak

Pada `const adminBerhak = harapan.has(adminUji.id);`

```text
ADMIN tidak memegang pengguna.kelola secara bawaan; di basis data yang memberinya lewat Hak Akses, ADMIN ikut menerima
```

## skrip/uji-lupa-kata-sandi.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### main

Pada `async function main() {`

```text
Lupa kata sandi tanpa email: permintaan dari halaman masuk → Superadmin/Pemilik/Admin membuat tautan
sekali pakai (24 jam) → pengguna membuat kata sandi baru → sesi lama dicabut. Nama pengguna yang tidak ada
tidak menghasilkan galat (tidak membocorkan keberadaan akun) dan permintaan terbuka tidak digandakan.
```
