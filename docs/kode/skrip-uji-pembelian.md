# Catatan kode: skrip uji pembelian

## skrip/asap-pemasok.ts

### ALAMAT

Pada `const ALAMAT = process.env.ALAMAT ?? "http://localhost:3000";`

```text
Uji respons mentah halaman pemasok untuk semua peran. Butuh server hidup dengan basis data yang sama:
  ALAMAT=http://localhost:3000 npx tsx skrip/asap-pemasok.ts
Tiap halaman diambil sebagai HTML dan RSC. Yang dicari: NET karangan, semua NET di BarangPemasok (jadi bisa dijalankan
di salinan data asli), dan isi pesanan WhatsApp. Peran yang belum punya pengguna dibuatkan sementara.
```

### PESANAN

Pada `const PESANAN = "pesananrahasiaujsp";`

```text
Kata kuncinya hanya potongan belakangnya, karena kotak cari memantulkan kata kunci ke respons.
```

### main > cariNet

Pada `const cariNet = (teks: string) => [...new Set(teks.match(/\d[\d.,]*\d/g) ?? [])].filter((a) => nilai.has(a.rep`

```text
angka utuh saja, supaya potongan nomor lain (mis. nama berkas aset) tidak dianggap NET
```

### main > net

Pada `const net = h.jalur.includes("log-aktivitas") ? cariNet(teks).filter((a) => NET_RAHASIA.includes(a)) : cariNet`

```text
log memuat harga katalog dan faktur yang bisa kebetulan sama dengan NET, jadi di sana hanya NET karangan yang dicari
```

## skrip/data-uji-pemasok.ts

### AWALAN

Pada `export const AWALAN = "UJSP";`

```text
Data karangan untuk uji-satukan-pemasok.ts dan asap-pemasok.ts. Awalan UJSP; dibersihkan di awal dan akhir.
```

### NET_RAHASIA

Pada `export const NET_RAHASIA = ["717171", "727272", "737373", "747474"].flatMap((a) => [a, Number(a).toLocaleStrin`

```text
NET karangan: tidak boleh muncul di daftar pemasok, log, atau respons peran selain Superadmin dan Pemilik.
```

### isiPemasokUji > trans

Pada `const trans = await buat(1, "OMEGA + Trans", "0811"), omega = await buat(2, "omega"), panel = await buat(3, "P`

```text
spasi ganda dan huruf besar disengaja: pencocokan nama memakai kunciNamaPemasok
```

### isiPemasokUji > data

Pada `b(omega.id, "1", "Megatron ujsp", 717171, true), b(trans.id, "1", "Megatron ujsp", 717171),`

```text
satu baris RAB, dua nama vendor yang sama
```

## skrip/uji-hapus-pemasok-peran.ts

### HAK

Pada `const HAK = "pemasok.hapus";`

```text
Hapus pemasok hanya untuk Superadmin dan Pemilik, dengan baris HakAksesPeran yang ada di basis data (jadi bisa dijalankan
di salinan produksi) dan dengan baris izin nyasar. Tidak bergantung pada nama pengguna seed.
 1. Kunci hak.  2. Aksi hapus langsung oleh 10 peran.  3. Admin dan Kasir tetap bisa menambah dan mengubah, dan mengubah
    tidak bisa dipakai untuk menghapus pemasok atau barangnya.
```

### main

Pada `` await jalankan(`${peran} mengubah dan melepas semua nama lain`, () => ubahDataInduk("pemasok", id, isian(awal, ``

```text
semua nama lain dilepas, nama diganti, dan isian hapus diselundupkan ke aksi ubah
```

## skrip/uji-kelola-pemasok.ts

### folder

Pada `const folder = mkdtempSync(join(tmpdir(), "uji-kelola-pemasok-"));`

```text
Tambah, ubah, dan hapus pemasok lewat aksi server, lalu langkah --hanya di skrip/satukan-pemasok.ts, dengan data karangan:
 1. Tambah.  2. Ubah dan nama lain.  3. Dua orang bersamaan.  4. Hapus.  5. Hak tiap peran.  6. Daftar dikurangi dan dibatalkan.
```

### isian

Pada `function isian(p: Awaited<ReturnType<typeof muat>>, ganti: Record<string, string> = {}, alias = p.alias.map((a`

```text
Isian seperti yang dikirim halaman, dari data `p` yang sedang dilihat.
```

### main

Pada `` for (const nama of [`${AWALAN} De\u200Blta`, `\uFEFF${AWALAN}\u00A0Delta\u200D`, `${AWALAN} De\u00ADlta`, `${A ``

```text
karakter tak terlihat, huruf lebar penuh, spasi khusus, dan aksen terurai tidak membuat pemasok kedua
```

### main > imp

Pada `` const imp = (k: string, nama: string, lain = {}) => db.pemasok.create({ data: { id: `cimprabujsp${k}`, kode: ` ``

```text
hanya pemasok dari impor (id berawalan cimprab) yang boleh dikeluarkan; pemasok seed di basis data uji harus tetap
```

## skrip/uji-pembelian.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

## skrip/uji-satukan-pemasok.ts

### folder

Pada `const folder = mkdtempSync(join(tmpdir(), "uji-pemasok-"));`

```text
Penyatuan pemasok (skrip/satukan-pemasok.ts) dan pesanan WhatsApp (skrip/impor-pesanan-wa.ts) dengan data karangan:
 1. Fungsi murni.  2. Terapkan: rujukan dari semua tabel pindah, barang kembar digabung.  3. Pencarian dan nama kembar baru.
 4. Batal persis, dan ditolak bila data sudah berubah.  5. Berkas salah ditolak utuh.  6. Impor pesanan berulang.  7. Hak.
```

### skrip

Pada `const skrip = (nama: string, ...a: string[]) => {`

```text
--produksi: basis data uji lokal belum tentu ditandai replika, dan yang disentuh hanya nama berawalan UJSP
```

### potret

Pada `const potret = async () => JSON.stringify([`

```text
Semua baris yang tersentuh, untuk membandingkan sebelum dan sesudah batal.
```

### main > isianUbah

Pada `const isianUbah = async (id: string, ganti: Record<string, string>) => {`

```text
Isian ubah seperti yang dikirim halaman: nilai sekarang, nama lain, dan tandanya.
```

### main > kembar

Pada `` const kembar = await db.pemasok.create({ data: { kode: `${AWALAN}-0`, nama: `${AWALAN} DELTA` } }); ``

```text
data lama yang terlanjur kembar tetap bisa diubah selain namanya
```

### main

Pada `` await db.pemasok.create({ data: { kode: "UJSP-1", nama: `${AWALAN} omega` } }); ``

```text
nama kembar yang masuk lewat jalan lain (mis. impor lama): pemasok hasil penyatuan yang dipertahankan, atau vendornya dilewati
```
