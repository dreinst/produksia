# Catatan kode: pembelian

Alur pembelian dan pemasok. Isinya urutan dokumen, pembatasan, dan penanganan nama pemasok.

Berkas yang dibahas:

- `src/komponen/data-induk/FormulirPemasok.tsx`
- `src/komponen/data-induk/HalamanPemasok.tsx`
- `src/komponen/data-induk/KartuBarangPemasok.tsx`
- `src/komponen/data-induk/TabelBarangPemasok.tsx`
- `src/komponen/data-induk/TombolHapusPemasok.tsx`
- `src/komponen/pembelian/PemilihBarisPenerimaan.tsx`
- `src/komponen/persediaan/AntreanPesanan.tsx`
- `src/lib/aksi/pembelian.ts`
- `src/lib/barangPemasok.ts`
- `src/lib/namaPemasok.ts`
- `src/lib/pemasok.ts`
- `src/lib/pesananTerbuka.ts`

## src/komponen/data-induk/FormulirPemasok.tsx

- `FormulirPemasok`: Formulir tambah dan ubah pemasok. Dikirim lewat onSubmit (bukan prop `action`) karena React mengosongkan isian sesudah `action` selesai, termasuk saat galat. Pasang ulang dengan `key={nilai.tanda}` supaya isian mengikuti data tersimpan.
- `FormulirPemasok`: isian yang berhasil ditambahkan dikosongkan dengan memasang ulang formulirnya
- `Isian`: pesannya di atas halaman, tombol simpannya di bawah
- `Isian`: bernama sama dengan yang di atas, jadi yang sudah diketik tetapi belum ditekan Tambahkan ikut tersimpan

## src/komponen/data-induk/HalamanPemasok.tsx

- `HalamanPemasok`: Daftar pemasok: usaha asal, nama kontak, bidang usaha, nama lain, jumlah acara menurut RAB, dan contoh barangnya. Tanpa NET untuk semua peran.
- `HalamanPemasok > tahun`: tahun cukup ditulis sekali di keterangan selama semua pemasok dihitung dari tahun yang sama
- `HalamanPemasok`: terlipat supaya kotak cari langsung terlihat di HP

## src/komponen/data-induk/KartuBarangPemasok.tsx

- `KartuBarangPemasok`: Ringkasan barang di halaman ubah pemasok; daftar lengkapnya di /data-induk/pemasok/barang?pemasok=id.

## src/komponen/data-induk/TabelBarangPemasok.tsx

- `TabelBarangPemasok`: Tabel barang per pemasok. Kolom NET hanya dirender bila server menyertakan `harga` (Superadmin dan Pemilik).

## src/komponen/data-induk/TombolHapusPemasok.tsx

- `Props > alihkanKe`: Halaman tujuan sesudah terhapus, untuk tombol di halaman pemasok itu sendiri.
- `TombolHapusPemasok`: Tombol hapus dengan dialog di dalam halaman yang menyebut nama dan jumlah barang yang ikut terhapus.
- `TombolHapusPemasok`: dialog dibuka lagi: galat lama dibuang

## src/komponen/pembelian/PemilihBarisPenerimaan.tsx

- `PemilihBarisPenerimaan`: Mobile (\< md): satu kartu per baris
- `PemilihBarisPenerimaan`: Desktop (md+): tabel biasa

## src/komponen/persediaan/AntreanPesanan.tsx

- `DaftarSisa`: Sisa kuantitas per barang; dipakai kartu HP dan tabel desktop supaya isinya sama.
- `AntreanPesanan`: Kartu antrean kerja gudang di halaman Penerimaan Barang dan Pengiriman: pesanan yang barangnya belum diterima atau dikirim semua, dengan tombol ke formulirnya. Tanpa harga dan total (lihat src/lib/pesananTerbuka.ts).
- `AntreanPesanan > hrefFormulir`: Rute formulir; id pesanan ditempel sebagai ?pesananId=
- `AntreanPesanan > gabungan`: Lingkup gabungan menampilkan kolom Perusahaan, sama dengan tabel di bawahnya
- `AntreanPesanan`: HP (\< md): kartu per pesanan, karena antrean ini dikerjakan di gudang lewat HP
- `AntreanPesanan`: Desktop (md+): tabel

## src/lib/aksi/pembelian.ts

- `buatPesananPembelian > perusahaanId`: dokumen akar (D1 §3.3): perusahaan dari isian atau lingkup; barang dan proyek harus milik perusahaan itu
- `buatPesananPembelian > data`: Pesanan pembelian belum ikut alur persetujuan (tidak menghasilkan jurnal)
- `buatPenerimaanBarang`: stok, harga rata-rata, dan jurnal memakai barangId baris formulir, jadi wajib sama dengan baris pesanan (tinjauan P13 butir 2)
- `buatPenerimaanBarang > perusahaanId`: dokumen anak mewarisi perusahaan pesanan; gudang harus milik perusahaan itu atau bersama
- `buatPenerimaanBarang > barisNilai`: nilai persediaan yang masuk = harga di pesanan pembelian
- `buatPenerimaanBarang`: urut barangId seperti kunci stok, supaya kunci Barang (harga rata) juga berurutan (tinjauan P22b T4)
- `buatFakturPembelian > indukPerusahaan`: catatan A D1 §3.3: pengaturan pajak perusahaan pesanan dibaca di posisi lama supaya urutan pesan galat tetap; bila pesanan tidak ada, pengaturan utama dipakai sementara dan findUniqueOrThrow di bawah melempar galat lama
- `buatFakturPembelian`: pesanan perusahaan yang tidak boleh diakses ditolak sama dengan pesanan yang tidak ada (temuan tinjau T1 no. 1)
- `buatFakturPembelian`: penerimaan yang ditaut harus milik pesanan ini, sehingga juga milik perusahaan yang sama (tinjauan P13 butir 6)
- `buatFakturPembelian > pemasok`: Mata uang transaksi: pilihan formulir, kalau kosong mengikuti mata uang bawaan pemasok
- `buatFakturPembelian`: urut barangId supaya kunci Barang (harga rata) berurutan sama di semua jalur (tinjauan P22b T4)
- `buatFakturPembelian`: harga faktur beda dari pesanan → selisihnya menyesuaikan harga pokok rata-rata stok
- `buatFakturPembelian`: jurnal dicatat saat faktur disetujui (src/lib/persetujuan.ts)
- `buatPembayaranPembelian > indukPerusahaan`: catatan A D1 §3.3: pengaturan perusahaan faktur dibaca di posisi lama
- `buatPembayaranPembelian`: faktur perusahaan yang tidak boleh diakses ditolak sama dengan faktur yang tidak ada (temuan tinjau T1 no. 1)
- `buatReturPembelian > jurnal`: harga pokok rata-rata tidak berubah saat barang keluar, jadi jurnal aman dihitung setelah stok berkurang
- `buatPesananPembelianFormulir`: ---------- Varian untuk \<FormulirAksi> (mengembalikan pesan error, bukan throw) ----------

## src/lib/barangPemasok.ts

- `BarisBarang`: Barang per pemasok menurut RAB, dari dua sumber: BarangPemasok (impor RAB lama, nama vendornya sudah dirapikan) dan BarisAnggaranProyek yang diisi di aplikasi sesudahnya (nama vendor sama dengan nama atau nama lain pemasok). Baris anggaran yang sudah diwakili BarangPemasok dilewati supaya tidak ganda. Baris anggaran dari rancangan acuan event (kunciSumber berawalan "acuan:") juga dilewati: isinya perkiraan, belum pernah dibeli dari vendor itu. NET 0 berarti belum diisi di RAB, bukan gratis, jadi ditampilkan sebagai belum ada. NET hanya untuk pemegang grade-event.kelola. Bagi peran lain kolom NET tidak dibaca dari basis data.
- `BarisBarang > harga`: Hanya ada untuk Superadmin dan Pemilik.
- `muatBarangPemasok`: Semua barang yang cocok, urut pemasok lalu barang. Tiap kata di `q` harus ada di nama barang.
- `muatBarangPemasok > akses`: {} = akses penuh. Prisma membuang { proyek: {} } di dalam OR, jadi saringannya hanya dipasang bila ada isinya
- `muatBarangPemasok > where`: NOT saja membuang baris ber-kunciSumber null, jadi null ditulis tersendiri
- `totalNetPasti`: Total NET yang aman dijumlahkan: tanpa baris gabungan beberapa vendor dan tanpa baris yang perlu dicek.

## src/lib/namaPemasok.ts

- `kunciNamaPemasok`: Kunci pembanding nama pemasok: huruf kecil, spasi dirapikan. Dipakai AliasPemasok.kunci dan skrip impor.
- `rapikanTeks`: Membuang karakter tak terlihat (mis. U+200B dari hasil salin tempel) dan spasi berlebih.
- `aliasBeda`: Nama lain yang perlu ditampilkan: tanpa yang hanya beda huruf besar kecil atau spasi dari nama pemasoknya.
- `teksJumlahAcara`: Jumlah acara menurut RAB, atau null bila belum diketahui: belum pernah dihitung, atau tercatat 0 padahal pemasoknya punya barang (acaranya dihitung di tahun lain).
- `gabungBarisKembar`: Baris barang impor per pemasok. Satu baris RAB untuk beberapa vendor ditulis sebagai beberapa baris berkunciSumber sama; sesudah nama kembar disatukan, sebagian jatuh ke pemasok yang sama. Yang kembar dijadikan satu, dan tanda `bersama` tinggal bila masih ada pemasok lain di baris RAB itu.

## src/lib/pemasok.ts

- `BarisPemasok`: Daftar pemasok dengan usaha, bidang, nama lain, jumlah acara, dan barangnya. NET tidak pernah ikut di sini, untuk peran mana pun; yang butuh NET memakai halaman Barang per Pemasok.
- `BarisPemasok > jumlahBarang`: Jumlah baris barang, dan yang cocok dengan kata kunci bila ada.
- `BarisPemasok > barangTercatat`: Baris barang yang ikut terhapus bila pemasoknya dihapus (tanpa baris yang dibaca dari anggaran).
- `PILIH_PEMASOK`: Data yang bisa diubah di formulir pemasok, dan yang dibandingkan lewat tandaPemasok.
- `tandaPemasok`: Sidik isi pemasok saat halaman dibuka, untuk menolak simpanan bila sementara itu sudah diubah orang lain.
- `muatDaftarPemasok`: Kata kunci dicocokkan ke identitas (nama, kode, nama lain, usaha, nama kontak, bidang) atau ke satu barang; semua katanya harus ada di tempat yang sama. Urutan hasil pencarian: nama atau bidangnya cocok, lalu yang paling banyak barang cocoknya. ponytail: disaring di memori (ratusan pemasok, sekitar seribu baris barang); pindahkan ke SQL bila datanya puluhan ribu.
- `kunciPemasok`: Tabelnya dikunci sebelum diperiksa, supaya dua simpanan serentak atau skrip penyatuan tidak saling melewati pemeriksaan.
- `kodeBerikutnya`: Kode sesudah VND- terbesar. Kode pemasok yang dilebur atau dikeluarkan skrip ikut dihitung, supaya --batal tetap bisa.
- `simpanPemasok`: Menambah (`id` null) atau mengubah pemasok beserta nama lainnya. Nama dan nama lain tidak boleh sama dengan nama utama maupun nama lain pemasok lain, tanpa membedakan huruf besar kecil dan spasi berlebih. Nama utama yang tidak diganti selalu lolos, jadi data lama yang terlanjur kembar tetap bisa diubah teleponnya. Saat nama diganti, nama lama dicatat sebagai nama lain karena RAB lama masih menyebutnya; sesudah itu bisa dilepas.
- `simpanPemasok > punya`: nama lain yang hanya beda huruf dari nama utama tidak tampil di formulir, jadi dibiarkan
- `simpanPemasok > diminta`: dibalik: ejaan pertama yang dipakai
- `hapusPemasok`: Menghapus pemasok beserta nama lain dan barang tercatatnya. Pesanan WhatsApp tetap ada tanpa tautan pemasok, dan anggaran proyek tidak tersentuh. Ditolak bila dipakai dokumen pembelian, atau bila isi dan jumlah barangnya sudah berbeda dari yang dilihat pengguna di dialog.

## src/lib/pesananTerbuka.ts

- `BATAS_PESANAN_MENUNGGU`: Antrean kerja gudang: pesanan yang masih punya BARANG (bukan jasa) untuk diterima atau dikirim.

  Gudang memegang penerimaan-barang.buat dan pengiriman.buat, tetapi tidak membuka halaman Pesanan Pembelian dan Pesanan Penjualan (lihat peran GUDANG di src/lib/hakAkses.ts). Daftar ini menjadi jalan masuknya ke formulir "Terima Barang" dan "Kirim", tampil di halaman Penerimaan Barang dan Pengiriman bagi pemegang hak buat.

  Yang dibaca hanya nomor, tanggal, nama mitra, dan sisa kuantitas per barang. Harga dan total pesanan tidak ikut, sama dengan formulir Terima Barang dan Kirim yang sudah bisa dibuka Gudang. Pesanan yang sisanya tinggal jasa tidak masuk daftar: jasa tidak menggerakkan stok, dan penyerahannya tetap dicatat dari halaman Pesanan.
- `BATAS_PESANAN_MENUNGGU`: Batas tampil; pesanan terlama lebih dulu supaya yang paling lama menunggu tidak tertimbun.
- `pesananMenungguDiterima`: Pesanan pembelian yang barangnya belum diterima semua. perusahaanId kosong = gabungan (semua perusahaan).
- `pesananMenungguDikirim`: Pesanan penjualan yang barangnya belum dikirim semua. perusahaanId kosong = gabungan (semua perusahaan).
- `select > baris`: nama dan satuan tampil baris pesanan (D2 §8.3) didahulukan, sama dengan formulir Kirim
