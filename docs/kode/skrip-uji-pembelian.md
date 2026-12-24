# Catatan kode: skrip uji pembelian

Skrip uji regresi untuk area pembelian. Isinya skenario yang dijaga, angka harapan, dan alasan tiap pemeriksaan.

Berkas yang dibahas:

- `skrip/asap-pemasok.ts`
- `skrip/data-uji-pemasok.ts`
- `skrip/uji-hapus-pemasok-peran.ts`
- `skrip/uji-kelola-pemasok.ts`
- `skrip/uji-pembelian.ts`
- `skrip/uji-satukan-pemasok.ts`

## skrip/asap-pemasok.ts

- `ALAMAT`: Uji respons mentah halaman pemasok untuk semua peran. Butuh server hidup dengan basis data yang sama:

  ```text
    ALAMAT=http://localhost:3000 npx tsx skrip/asap-pemasok.ts
  ```

  Tiap halaman diambil sebagai HTML dan RSC. Yang dicari: NET karangan, semua NET di BarangPemasok (jadi bisa dijalankan di salinan data asli), dan isi pesanan WhatsApp. Peran yang belum punya pengguna dibuatkan sementara.
- `PESANAN`: Kata kuncinya hanya potongan belakangnya, karena kotak cari memantulkan kata kunci ke respons.
- `main > cariNet`: angka utuh saja, supaya potongan nomor lain (mis. nama berkas aset) tidak dianggap NET
- `main > net`: log memuat harga katalog dan faktur yang bisa kebetulan sama dengan NET, jadi di sana hanya NET karangan yang dicari

## skrip/data-uji-pemasok.ts

- `AWALAN`: Data karangan untuk uji-satukan-pemasok.ts dan asap-pemasok.ts. Awalan UJSP; dibersihkan di awal dan akhir.
- `NET_RAHASIA`: NET karangan: tidak boleh muncul di daftar pemasok, log, atau respons peran selain Superadmin dan Pemilik.
- `isiPemasokUji > trans`: spasi ganda dan huruf besar disengaja: pencocokan nama memakai kunciNamaPemasok
- `isiPemasokUji > data`: satu baris RAB, dua nama vendor yang sama

## skrip/uji-hapus-pemasok-peran.ts

- `HAK`: Hapus pemasok hanya untuk Superadmin dan Pemilik, dengan baris HakAksesPeran yang ada di basis data (jadi bisa dijalankan di salinan produksi) dan dengan baris izin nyasar. Tidak bergantung pada nama pengguna seed.

  1. Kunci hak.  2. Aksi hapus langsung oleh 10 peran.  3. Admin dan Kasir tetap bisa menambah dan mengubah, dan mengubah tidak bisa dipakai untuk menghapus pemasok atau barangnya.
- `main`: semua nama lain dilepas, nama diganti, dan isian hapus diselundupkan ke aksi ubah

## skrip/uji-kelola-pemasok.ts

- `folder`: Tambah, ubah, dan hapus pemasok lewat aksi server, lalu langkah --hanya di skrip/satukan-pemasok.ts, dengan data karangan:

  1. Tambah.  2. Ubah dan nama lain.  3. Dua orang bersamaan.  4. Hapus.  5. Hak tiap peran.  6. Daftar dikurangi dan dibatalkan.
- `isian`: Isian seperti yang dikirim halaman, dari data `p` yang sedang dilihat.
- `main`: karakter tak terlihat, huruf lebar penuh, spasi khusus, dan aksen terurai tidak membuat pemasok kedua
- `main > imp`: hanya pemasok dari impor (id berawalan cimprab) yang boleh dikeluarkan; pemasok seed di basis data uji harus tetap

## skrip/uji-pembelian.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)

## skrip/uji-satukan-pemasok.ts

- `folder`: Penyatuan pemasok (skrip/satukan-pemasok.ts) dan pesanan WhatsApp (skrip/impor-pesanan-wa.ts) dengan data karangan:

  1. Fungsi murni.  2. Terapkan: rujukan dari semua tabel pindah, barang kembar digabung.  3. Pencarian dan nama kembar baru.
  4. Batal persis, dan ditolak bila data sudah berubah.  5. Berkas salah ditolak utuh.  6. Impor pesanan berulang.  7. Hak.
- `skrip`: --produksi: basis data uji lokal belum tentu ditandai replika, dan yang disentuh hanya nama berawalan UJSP
- `potret`: Semua baris yang tersentuh, untuk membandingkan sebelum dan sesudah batal.
- `main > isianUbah`: Isian ubah seperti yang dikirim halaman: nilai sekarang, nama lain, dan tandanya.
- `main > kembar`: data lama yang terlanjur kembar tetap bisa diubah selain namanya
- `main`: nama kembar yang masuk lewat jalan lain (mis. impor lama): pemasok hasil penyatuan yang dipertahankan, atau vendornya dilewati
