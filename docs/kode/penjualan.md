# Catatan kode: penjualan

Alur penjualan dari penawaran sampai retur dan termin. Isinya aturan jumlah, status, dan konversi antardokumen.

Berkas yang dibahas:

- `src/komponen/PemilihBarisSisa.tsx`
- `src/komponen/PenyusunFaktur.tsx`
- `src/komponen/penjualan/EditorBarisBarang.tsx`
- `src/komponen/penjualan/EditorBarisPenjualan.tsx`
- `src/komponen/penjualan/EditorRencanaTermin.tsx`
- `src/komponen/penjualan/EditorTeksBaris.tsx`
- `src/komponen/penjualan/FormulirItemKatalog.tsx`
- `src/komponen/penjualan/IsianKwitansi.tsx`
- `src/komponen/penjualan/KelolaKatalog.tsx`
- `src/komponen/penjualan/LencanaStatusKomersial.tsx`
- `src/komponen/penjualan/PanelTermin.tsx`
- `src/komponen/penjualan/PemilihBarisRetur.tsx`
- `src/komponen/penjualan/TagihanTerminTersimpan.tsx`
- `src/komponen/penjualan/TeksBerbutir.tsx`
- `src/lib/aksi/pembatalanPesanan.ts`
- `src/lib/aksi/pengembalianRetur.ts`
- `src/lib/aksi/penjualan/penawaranPesanan.ts`
- `src/lib/aksi/penjualan/penerimaanUangMuka.ts`
- `src/lib/aksi/penjualan/pengirimanFaktur.ts`
- `src/lib/aksi/penjualan/retur.ts`
- `src/lib/pembatalanPesanan.ts`
- `src/lib/pengembalianRetur.ts`
- `src/lib/penjualan/barisFaktur.ts`
- `src/lib/penjualan/barisRetur.ts`
- `src/lib/penjualan/isianAksi.ts`
- `src/lib/rencanaTermin.ts`
- `src/lib/statusFaktur.ts`

## src/komponen/PemilihBarisSisa.tsx

- `PemilihBarisSisa`: Dipakai pengiriman (Kuantitas Kirim) dan penerimaan barang (Kuantitas Terima); `jumlahSudah` adalah yang sudah dikirim atau diterima
- `PemilihBarisSisa`: Mobile (\< md): satu kartu per baris
- `PemilihBarisSisa`: Desktop (md+): tabel biasa

## src/komponen/PenyusunFaktur.tsx

- `BarisPenyusun > frekuensi`: penjualan (D2 §7.4): frekuensi mode event, satuan frekuensi, seksi, dan deskripsi baris pesanan
- `PenjualanPenyusun`: Props tambahan cabang penjualan (D2 §7.4). Tanpa prop ini komposer berperilaku lama (pembelian tidak pernah mengirimnya). Diskon awal = warisan pesanan (jalur c, tidak dikirim); diubah = jenisDiskon + nilaiDiskon (jalur a). Fee dihitung seperti feeFaktur server dan hanya ditampilkan.
- `PenjualanPenyusun > subtotalPesanan`: Σ nilai semua baris pesanan (dasar prorata)
- `PenjualanPenyusun > ppnAwal`: PPN awal komposer dari pesanan (D2 §3.9); undefined = tarif perusahaan seperti semula
- `PenjualanPenyusun > ppnPesananNol`: pesanan tanpa termin ber-PPN 0%: komposer tetap mulai dari tarif perusahaan, tetapi memberi peringatan
- `PropsPenyusun > dokumenSebelumnya`: dokumen tahap sebelumnya: SJ (penjualan) atau TB (pembelian)
- `PropsPenyusun > pemetaan > akunLawan`: Piutang (penjualan) / Hutang (pembelian)
- `PropsPenyusun > pemetaan > pendapatanAtauPersediaan`: Pendapatan (penjualan) / Barang belum ditagih (pembelian)
- `PropsPenyusun > pemetaan > ppn`: PPN Keluaran (penjualan) / PPN Masukan (pembelian)
- `PropsPenyusun > pemetaan > barangTerkirim`: penjualan: lawan HPP untuk barang yang sudah dikirim (SJ)
- `PropsPenyusun > pemetaan > uangMuka`: penjualan: Uang Muka Pelanggan
- `PropsPenyusun > pemetaan > diskon`: penjualan: Diskon Penjualan (kontra-pendapatan)
- `PropsPenyusun > pajak`: status PKP perusahaan & tarif bawaan; non-PKP selalu 0%
- `PropsPenyusun > uangMukaTersedia`: Penjualan: sisa uang muka pesanan yang bisa dipakai mengurangi piutang faktur ini
- `PropsPenyusun > event`: Penjualan: event pesanan; pendapatan sebaiknya diakui (difaktur) setelah acara selesai (PSAK 72)
- `PenyusunFaktur`: diskon cabang penjualan baru: null = warisan pesanan (tidak dikirim, server jalur c)
- `PenyusunFaktur > opsiPpn`: penjualan: tarif pesanan yang berbeda dari tarif sekarang (mis. 11 lawan 12) ikut ditawarkan; pembelian tetap 0 dan tarif
- `PenyusunFaktur > hitung > r`: angka sama dengan server: sen bulat, diskon dan fee prorata pesanan (hitungDokumenKlien.ts)
- `PenyusunFaktur > hitung > diskon`: Diskon faktur (penjualan): DPP PPN = subtotal − diskon; pendapatan tetap dijurnal bruto, diskon ke akun kontra
- `PenyusunFaktur > seimbang`: penjualan baru: dibandingkan per sen supaya sisa pembulatan float tidak memberi tanda "Tidak seimbang"
- `PenyusunFaktur`: penjualan baru: baris per id baris pesanan (jalur ID); tanpa prop penjualan JSON lama
- `PenyusunFaktur > judulSeksi`: mode event: judul seksi disisipkan saat seksi berganti (D2 §7.4)

## src/komponen/penjualan/EditorBarisBarang.tsx

- `Props > bolehNego`: false = harga terkunci mengikuti harga bawaan (pengguna tanpa hak "harga.nego")
- `Props > bolehBawahMinimum`: true untuk Pemilik/Superadmin: boleh di bawah harga minimum barang

## src/komponen/penjualan/EditorBarisPenjualan.tsx

- `OpsiBarangPenjualan`: Editor baris penawaran dan pesanan penjualan (D2 §7.4). Dikendalikan PenyusunDokumenPenjualan (baris ikut ringkasan dan rencana termin). Barang JASA-LAIN tidak ada di daftar (disaring halaman); baris bebas dikirim dengan barangId kosong dan nama. Mode standar menyembunyikan frekuensi dan seksi (server memaksa frekuensi 1). EditorBarisBarang lama tetap dipakai pembelian.
- `OpsiBarangPenjualan`: Barang yang ditawarkan; kolom katalog (kategori, durasi, urutan, paket) opsional untuk barang tambahan halaman ubah.
- `BarisEditor > barangId`: "" = belum dipilih, BEBAS = item bebas tanpa katalog, selain itu id barang
- `BEBAS`: Pilihan "Item bebas". Komponen server memakai PILIHAN_BEBAS dari barangLainLain.ts (nilainya sama).
- `barisDipakai`: Baris yang dipakai server: punya barang atau nama, dan jumlah > 0 (uraiBarisDokumen membuang sisanya diam-diam).
- `barisKiriman`: Isian JSON `baris` (bentuk D2 §3.3). Frekuensi dan seksi hanya di mode event.
- `EditorBarisPenjualan > kelompokkan > indeks`: seksi di luar daftar: sesudah seksi daftar, berkelompok menurut kemunculan pertama
- `EditorBarisPenjualan > kunciSeksi`: subtotal per kelompok seksi berdampingan (mode event), ditampilkan di bawah baris terakhir kelompok
- `EditorBarisPenjualan`: pemilih bertingkat katalog: kategori per baris hanya menyaring pilihan barang (tidak dikirim ke server)
- `EditorBarisPenjualan > tambahKategori`: baris kosong yang belum diisi apa pun diganti isi kategori
- `EditorBarisPenjualan`: tabel baris tetap tabel di HP; petunjuk dan bayangan tepi menandakan kolom lain bisa digeser (tinjauan akhir no. 10)
- `EditorBarisPenjualan > hargaTerkunci`: tanpa hak nego harga dan nama baca saja, termasuk baris bebas dari nilai awal (halaman ubah): server selalu menolak baris bebas untuk pengguna tanpa harga.nego (periksaHakBarisBebas)

## src/komponen/penjualan/EditorRencanaTermin.tsx

- `ButirTerminAwal`: Editor rencana termin (D2 §3.8, §7.4). Butir terakhir selalu menutup sisa nilai kontrak, jadi jenis dan nilainya tidak diisi. Angka pratinjau dari pratinjauTerminKlien (meniru selesaikanRencana dan brutoRencana server). Isian tersembunyi `namaInput` berisi JSON [{ label, mode, nilai, jatuhTempo }] yang dibaca bacaRencanaTermin.
- `EditorRencanaTermin > basis`: total dokumen sebelum PPN
- `EditorRencanaTermin > kiriman`: butir terakhir dikirim tanpa nilai dan berjenis persen: server menutup sisanya

## src/komponen/penjualan/EditorTeksBaris.tsx

- `BarisTeksAwal`: Editor teks baris untuk halaman Ubah tampilan penawaran, pesanan, dan faktur (D2 §7.2). Hanya kolom tampilan yang diubah: nama tampil, deskripsi, satuan, keterangan, seksi (mode event), dan urutan. Jumlah, harga, dan barang tidak pernah ikut terkirim. Isian tersembunyi `baris` berisi JSON [{ id, nama, deskripsi, satuan, keterangan, urutan, bagian? }] untuk semua baris (bacaBarisTampilan); nama yang tidak berubah tidak diperiksa hak nego di server.
- `BarisTeksAwal > label`: label katalog, mis. "JSA-001 - Sound system"
- `BarisTeksAwal > namaKatalog`: nama dan satuan katalog untuk placeholder (kosong = memakai katalog)
- `EditorTeksBaris > event`: mode event: kolom seksi tampil dan ikut terkirim
- `EditorTeksBaris > bolehNego`: tanpa hak nego harga, nama tampil baca saja (mengganti nama butuh harga.nego, D2 §7.4)

## src/komponen/penjualan/FormulirItemKatalog.tsx

- `NilaiItemKatalog`: Formulir tambah atau ubah item katalog. Bila komponen paket diisi, harga satuan dihitung dari komponen (server menghitung ulang) dan isian harga dikunci. Pemilik perusahaan hanya dipilih saat item dibuat.
- `FormulirItemKatalog > daftarPerusahaan`: diisi hanya saat item baru: pilihan pemilik
- `FormulirItemKatalog > bolehJadiPaket`: false bila item ini sudah menjadi komponen paket lain
- `FormulirItemKatalog > pilihanSah`: saat item baru, komponen harus milik perusahaan yang dipilih atau bersama (server memeriksa ulang)

## src/komponen/penjualan/IsianKwitansi.tsx

- `IsianKwitansi`: Isian kuitansi penerimaan dan uang muka (D2 §7.5): judul, nomor cetak, terima dari, keperluan, kop, dan catatan (penerimaan). Tanpa hook, boleh menjadi anak FormulirAksi. Nama isian = KOLOM_TEKS_PENERIMAAN atau KOLOM_TEKS_UANG_MUKA ditambah kopSuratId dan nomorCetak.
- `IsianKwitansi > namaPelanggan`: placeholder "Terima dari"
- `IsianKwitansi > denganCatatan`: penerimaan punya kolom catatan; uang muka tidak

## src/komponen/penjualan/KelolaKatalog.tsx

- `KategoriKelola`: Halaman kelola katalog harga (klien): cari, tampilkan nonaktif, tambah dan ubah kategori, aktif/nonaktif, dan urutan kategori serta item lewat seret (layar lebar) atau tombol naik turun (semua layar). Urutan dikirim sebagai daftar lengkap satu wadah; server menolak daftar dari layar basi.
- `KelolaKatalog > simpanUrutan`: Pindahkan `id` ke posisi `ke` (indeks di daftar lengkap wadah), lalu simpan urutan lengkap wadah itu.
- `KelolaKatalog > geser`: Geser satu langkah di antara saudara yang tampil (yang tersembunyi tetap di tempatnya relatif).
- `FormKategori`: Formulir tambah (kategori null) atau ubah kategori. Induk hanya kategori tingkat atas.

## src/komponen/penjualan/LencanaStatusKomersial.tsx

- `GAYA_STATUS_KOMERSIAL`: Label dan warna status klien penawaran (D2 §7.2).

## src/komponen/penjualan/PanelTermin.tsx

- `Props > bolehUbah`: hak pesanan.ubah: terbitkan dan batalkan tagihan
- `Props > bolehBayar`: tautan "Catat pembayaran" (uang-muka.buat dan pesanan belum difaktur semua)
- `Props > lihatBayar`: uang-muka.lihat dan penerimaan.lihat: angka diterima, dibayar, sisa, progres, dan status bayar per butir. Tanpa itu panel hanya menampilkan rencana dan status tagih (tinjauan P27 R4).
- `PanelTermin`: Termin pembayaran (D2 §3.8, §7.3). Penawaran: tabel rencana saja (nilai termasuk PPN dari brutoRencana, butir terakhir menutup sisa PPN). Pesanan: progres dari hitungProgresTermin beserta tombol per butir (terbitkan dan batalkan tagihan memakai aksi P25, catat pembayaran ke formulir uang muka). Tombol cetak tagihan dipasang P45.
- `PanelTermin`: status bayar (Lunas, Dibayar sebagian, lewat jatuh tempo) bersumber dari uang muka dan penerimaan
- `AksiButir`: Tombol per butir. Tanpa lihatBayar (tinjauan perbaikan P27 R5) tombol hanya mengikuti status tagih, supaya pemegang pesanan.ubah tanpa hak lihat uang muka dan penerimaan tidak bisa menyimpulkan butir mana yang sudah dibayar dari tombol yang muncul. Server tetap menolak terbitkan butir yang sudah lunas, batal butir yang sudah dibayar, dan bayar yang melebihi sisa.
- `AksiButir > batal`: server menolak batal bila butir sudah punya uang muka; dibayar menghitung semua uang muka butir
- `AksiButir > cetak`: PDF tagihan termin hanya untuk butir yang sudah diterbitkan (halaman pesanan sudah memeriksa pesanan.lihat, hak cetak tagihan termin); angka bayar di PDF disaring dataCetakUntukPengguna, jadi tidak bergantung lihatBayar

## src/komponen/penjualan/PemilihBarisRetur.tsx

- `BarisFakturOpsi`: `id` (opsional, retur penjualan): id baris faktur. Bila ada, JSON memakai `barisFakturId` dan `sisa` menjadi batas isian; tanpa `id` (retur pembelian) perilaku lama per barangId.

## src/komponen/penjualan/TagihanTerminTersimpan.tsx

- `TagihanTerminTersimpan`: Tagihan termin per butir di halaman detail pesanan: tombol Cetak (panel P31 dengan Simpan PDF ke Lampiran, hanya untuk butir yang sudah ditagih) dan daftar lampiran butir itu (jenis lampiran `rencana-termin`). Butir yang belum ditagih hanya tampil bila masih punya berkas yang terlihat bagi pengguna, misalnya sesudah tagihannya dibatalkan. Hak dan lingkup dibaca ulang di sini: panel cetak butuh pesanan.lihat, daftar lampiran memakai syarat berkas terlihat (hak lihat jenis, folder terbatas, proyek terbatas), jadi berkas yang tersembunyi tidak ikut menampilkan butirnya.

## src/komponen/penjualan/TeksBerbutir.tsx

- `Isi`: Teks berbutir (deskripsi baris, catatan, syarat) sebagai paragraf dan daftar (D2 §6.3, §7.2). Isinya dirender sebagai teks React biasa, tanpa dangerouslySetInnerHTML, jadi markup di teks pengguna tidak pernah dijalankan.
- `kelompokkan`: Butir berurutan menjadi satu daftar; sub-butir menempel ke butir sebelumnya (atau butir kosong bila tidak ada).

## src/lib/aksi/pembatalanPesanan.ts

- `batalkanPesanan`: Mengunci uang muka per pesanan, baris pesanan, lalu rencana termin, dan baru membaca keadaannya. Isian tersembunyi `dp` berisi nomor dan sisa uang muka yang dilihat pengguna. Bila sudah berbeda dari database, kiriman ditolak supaya uang yang tidak disebut di layar tidak ikut menjadi pendapatan.
- `jumlahDipakai` uang muka dinaikkan sebesar sisanya. Dengan begitu semua pembaca sisa uang muka, termasuk aplikasi versi lama saat rilis dimundurkan, melihat sisa nol tanpa perlu tahu soal pembatalan.

## src/lib/aksi/pengembalianRetur.ts

- `buatPengembalianReturPenjualan`: Uang keluar ke pelanggan (KRJ). Langsung disetujui seperti penerimaan dan pembayaran, karena returnya sudah melewati persetujuan.
- `buatPengembalianReturPembelian`: Uang masuk dari pemasok (KRB), dengan pemeriksaan yang sama.
- Jumlah uang disimpan di `meta` log. Keterangan log tidak memuat angka karena bisa dibaca peran tanpa hak harga.

## src/lib/aksi/penjualan/penawaranPesanan.ts

- Berkas di src/lib/aksi/penjualan: Aksi dokumen penjualan. Perusahaan (D1 §3.3): penawaran dan pesanan adalah dokumen akar (isian perusahaanId, kalau kosong lingkup), dokumen lain mewarisi induknya, dan jurnal selalu mengikuti dokumennya. Pengaturan pajak dan termin dibaca dari perusahaan dokumen. Perluasan D2 §6.1: mode event, baris bebas, diskon dan management fee, rencana termin, teks surat, kop, nomor cetak; faktur dan retur memakai baris per id (jalur lama dipertahankan untuk pemanggil lama). Penawaran dari lead CRM (D4 §3.8). Pembantu murni ada di src/lib/penjualan, rencanaTermin.ts, nomorCetak.ts, dan barangLainLain.ts supaya tidak menjadi endpoint publik.
- `bacaDokumenAkar`: Isian bersama penawaran dan pesanan (D2 §3.1-§3.4, §3.8). Urutan pemeriksaan lama tetap: pelanggan, baris, harga, proyek; perusahaan (akar) dan kepemilikan barang di antaranya (D1 §8.3). PPN hanya untuk tampilan dan nilai termin.
- `bacaDokumenAkar`: baris bebas, baris JASA-LAIN, dan nama barang katalog yang diganti butuh harga.nego (tinjauan P23 S2)
- `bacaDokumenAkar > perusahaanId`: dokumen akar (D1 §3.3): perusahaan dari isian atau lingkup; barang dan proyek harus milik perusahaan itu
- `dataKepalaAkar`: Kolom kepala bersama penawaran dan pesanan hasil bacaDokumenAkar.
- `selesaikanBaris`: Baris bebas diselesaikan ke Barang JASA-LAIN di dalam transaksi dokumen (D2 §3.3 langkah 7).
- `dataBarisPesanan`: Baris pesanan (nested create): seperti dataBarisDokumen, tanpa kolom subtotal (BarisPesananPenjualan tidak punya).
- `buatPenawaran > leadId`: penawaran dari lead CRM (D4 §3.8): butuh hak lihat lead; lead dan perusahaannya diperiksa di dalam transaksi
- `buatPenawaran > penawaran > data`: Penawaran belum ikut alur persetujuan (tidak menghasilkan jurnal); lihat DOKUMENTASI-PERSETUJUAN-KURS-BACKUP.md
- `buatPenawaran > tautanLead`: detail lead bila halaman CRM sudah ada (P32 mengisi tautanLeadNotifikasi), bila belum daftar penawaran
- `konversiPenawaranKePesanan > penawaran`: pemeriksaan awal saja; isi yang disalin dibaca ulang di dalam transaksi sesudah klaim (perbaikan P25) penawaran perusahaan yang tidak boleh diakses diperlakukan sama dengan penawaran yang tidak ada (temuan tinjau T1 no. 1)
- `konversiPenawaranKePesanan`: klaim penawaran lebih dulu, supaya dua konversi bersamaan tidak sama-sama lolos; status komersial ikut disyaratkan supaya penawaran yang baru saja ditolak atau kedaluwarsa tidak ikut dikonversi (tinjauan P23 R5)
- `konversiPenawaranKePesanan > isi`: klaim sudah memegang kunci baris penawaran, jadi ubahPenawaran yang selesai sebelum klaim sudah terlihat di sini dan ubahPenawaran sesudahnya ditolak (penawaran tidak lagi DRAF). Kepala, baris, dan rencana termin dibaca di sini, bukan dari bacaan di luar transaksi (perbaikan P25).
- `konversiPenawaranKePesanan`: pesanan mewarisi perusahaan penawaran (dokumen anak, D1 §3.3), juga bila perusahaannya sudah diarsipkan
- `buatPesanan`: Jalan pintas "Simpan & Buat Faktur": pesanan tetap tercatat (kontrak), langsung ke komposer faktur pesanan ini
- `buatPenawaranFormulir`: ---------- Varian untuk \<FormulirAksi> (mengembalikan pesan error, bukan throw) ----------
- `konversiPenawaranKePesananFormulir`: Dipakai lewat .bind(null, penawaranId); argumen (prevState, dataFormulir) dari useActionState sengaja diabaikan

## src/lib/aksi/penjualan/penerimaanUangMuka.ts

- `buatPenerimaan > indukPerusahaan`: catatan A D1 §3.3: akun PPh 23 dibayar dimuka dari pengaturan perusahaan faktur, di posisi pemeriksaan lama
- `buatPenerimaan`: faktur perusahaan yang tidak boleh diakses ditolak sama dengan faktur yang tidak ada (temuan tinjau T1 no. 1)
- `buatPenerimaan > perusahaanId`: dokumen anak mewarisi perusahaan faktur; akun kas harus milik perusahaan itu atau bersama
- `buatPenerimaan > teks`: kuitansi (D2 §3.1): judul, terima dari, keperluan, catatan, kop, nomor cetak
- `buatUangMuka`: ---------- Uang Muka Pelanggan (DP pesanan) ----------
- `buatUangMuka`: DP diterima di muka atas sebuah pesanan: Dr Kas/Bank / Cr Uang Muka Pelanggan; dipakai mengurangi piutang saat faktur dibuat.
- `buatUangMuka > perusahaanId`: dokumen anak mewarisi perusahaan pesanan; akun kas harus milik perusahaan itu atau bersama
- `buatUangMuka > nilaiBruto`: Batas wajar: seluruh DP ≤ nilai pesanan termasuk PPN. Pesanan bertermin memakai tarif PPN pesanan dan rumus bruto termin (butir terakhir menutup sisa), supaya termin terakhir bisa dibayar penuh (KONTRAK-TAMBAHAN P23). Pesanan tanpa termin memakai rumus lama dari pengaturan perusahaan pesanan.
- `buatUangMuka > teks`: kuitansi DP (D2 §3.1): judul, terima dari, keperluan, kop, nomor cetak
- `buatUangMuka`: pembayaran termin: butir milik pesanan ini, dikunci, dan Σ uang muka butir ≤ nilai butir termasuk PPN (D2 §3.8)

## src/lib/aksi/penjualan/pengirimanFaktur.ts

- `buatPengiriman > pengiriman > data > tanggal`: tanggal diambil sesudah kunci, jadi faktur yang selesai lebih dulu selalu bertanggal lebih awal dari surat jalan ini (pemeriksaan "surat jalan sesudah faktur" di hapus faktur, tinjauan perbaikan P27 S2)
- `buatPengiriman`: tidak boleh mengirim lebih dari sisa pesanan; barang harus sama dengan baris pesanannya (pola TB, tinjauan P13)
- `buatPengiriman > perusahaanId`: dokumen anak mewarisi perusahaan pesanan; gudang harus milik perusahaan itu atau bersama
- `buatPengiriman`: Kunci dulu (stok lalu baris pesanan, urut id), baru baris pesanan dibaca ulang dan surat jalan ditulis (tinjauan perbaikan P27 S1). Faktur atau surat jalan lain atas baris yang sama yang selesai lebih dulu ikut terhitung: sisa kirim diperiksa ulang, dan porsi "sudah difaktur" dihitung dari jumlahDifaktur yang segar.
- `buatPengiriman`: harga pokok rata-rata dibaca sesudah kunci stok, jadi sama dengan nilai saat stok dikurangi
- `buatPengiriman > barisNilai`: nilai barang keluar = harga pokok rata-rata saat ini; porsi yang sudah difaktur lebih dulu langsung jadi HPP
- `buatPengiriman`: JASA tidak punya stok: surat jalan hanya mencatat bahwa jasanya sudah diserahkan
- `bagiUlangJalurLama`: Jalur lama di dalam transaksi (tinjauan P25 R6 dan T1): pembagian diulang dari baris pesanan dan baris SJ yang dibaca sesudah semua baris pesanan dikunci (buatFaktur), jadi faktur lain yang selesai lebih dulu ikut terhitung dan kiriman yang masih muat di baris lain tetap lolos seperti kode lama. Subtotal di luar transaksi sudah dipakai untuk diskon, fee, dan PPN; bila pembagian baru memberi subtotal lain (pembulatan nilai per potongan), kiriman ditolak supaya angka faktur tidak bergeser diam-diam.
- `Konsumsi`: Satu baris SJ yang dikonsumsi satu baris faktur (ditulis ke KonsumsiSuratJalan).
- `konsumsiSj`: Konsumsi baris SJ urut tanggal SJ lalu id sampai `butuh` habis. Baris SJ sudah dikunci (kunciBarisSuratJalanPesanan), jadi sisa yang dibaca di sini tidak bisa diambil faktur lain sebelum transaksi ini selesai (tinjauan P27 S1). Mengembalikan jumlah yang belum terpenuhi.
- `konsumsiSjYatim`: Baris SJ "yatim": barang terkirim yang belum difaktur, padahal baris pesanannya sudah penuh ditagih. Ini terjadi pada data dari kode lama, yang menaikkan jumlahDifaktur di baris pesanan pertama tetapi mengonsumsi SJ per barang. Baris itu tidak akan pernah mengonsumsinya sendiri, jadi potongan faktur berbarang sama yang kekurangan SJ mengambilnya lintas baris (urut tanggal SJ), supaya HPP per barang sama dengan kode lama dan transit tidak tertahan selamanya (tinjauan P25 T1). Data yang dibuat kode baru tidak punya SJ yatim, jadi hasilnya sama dengan konsumsi per baris. Konsumsinya ikut tercatat di KonsumsiSuratJalan, jadi hapus faktur membalik baris SJ yang persis sama (tinjauan P27 T1).
- `buatFaktur > masukan`: jalur ID (komposer, baris per barisPesananId) atau jalur lama ({ barangId, jumlah, harga }), D2 §3.5
- `buatFaktur > indukPerusahaan`: catatan A D1 §3.3: pengaturan pajak perusahaan pesanan dibaca di posisi lama supaya urutan pesan galat tetap; pesanan yang tidak ada memakai utama sementara, lalu findUniqueOrThrow di bawah melempar galat lama
- `buatFaktur`: pesanan perusahaan yang tidak boleh diakses ditolak sama dengan pesanan yang tidak ada (temuan tinjau T1 no. 1)
- `buatFaktur`: surat jalan rujukan (opsional) harus milik pesanan ini, jadi otomatis milik perusahaan yang sama (tinjauan P23 R4)
- `buatFaktur > daftarBaris`: harga, frekuensi, dan teks baris dari pesanan (jalur ID); jalur lama memeriksa sisa per barang seperti kode lama dan mendahulukan baris pesanan yang barangnya sudah dikirim (tinjauan P25 T1)
- `buatFaktur`: Diskon faktur: kontra-pendapatan; DPP PPN = subtotal − diskon + fee (UU PPN Pasal 1 angka 18), omzet PPh Final tetap bruto
- `buatFaktur > pengaturanDokumen`: teks surat, kop, dan kolom event diwarisi pesanan; kunci teks yang ada di formulir menimpa warisan (D2 §3.5)
- `buatFaktur`: jatuh tempo isian diperiksa di posisi lama (urutan pesan galat tetap); tanggal faktur dan jatuh tempo yang disimpan dihitung ulang di dalam transaksi sesudah kunci baris pesanan
- `buatFaktur > perluPersetujuan`: Alur persetujuan: kalau dinyalakan, faktur lahir sebagai DRAFT dan jurnalnya baru dicatat saat disetujui
- `buatFaktur > kopSuratId`: kop isian harus milik perusahaan dokumen; kop warisan pesanan yang sudah dihapus dilepas saja
- `buatFaktur`: Semua baris pesanan dikunci urut id lalu dibaca ulang (tinjauan P25 R6, P27 R1 dan R2). Faktur serentak atas pesanan yang sama berjalan bergiliran, jadi pembagian jalur lama dan konteks prorata dihitung dari keadaan sesudah faktur sebelumnya selesai.
- `buatFaktur > tanggal`: Tanggal faktur diambil sesudah kunci, seperti surat jalan (tinjauan perbaikan P27 tahap 2 T3): urutan tanggal faktur dan surat jalan satu pesanan sama dengan urutan commit, jadi pemeriksaan "lebih baru" dan "SJ sesudah faktur" di hapus tidak bisa saling menahan. Jatuh tempo bawaan dihitung dari tanggal ini.
- `buatFaktur > difaktur`: kedua jalur: faktur lain yang dibuat bersamaan tidak boleh membuat baris pesanan tertagih melebihi jumlahnya (tinjauan P23 R1); kiriman sah tidak pernah memicunya karena sisa sudah diperiksa sebelum transaksi. Diperiksa dari baris yang dibaca sesudah kunci SEBELUM ditulis, supaya pesan ini yang muncul, bukan pelanggaran CHECK jumlahDifaktur \<= jumlah (tinjauan perbaikan P27 S2).
- `buatFaktur > diskonSegar`: Diskon dan fee warisan (prorata, faktur penutup mengambil sisa) dihitung ulang dari baris dan faktur yang dibaca sesudah kunci. Bila berbeda dengan hitungan di luar transaksi (faktur lain selesai lebih dulu, mis. faktur ini ternyata menutup pesanan), tolak supaya angka faktur tidak bergeser diam-diam (tinjauan P27 R2).
- `buatFaktur`: HPP diakui untuk barang yang sudah dikirim: konsumsi baris SJ baris pesanan ini (urut tanggal) yang belum difaktur. Konsumsinya terjadi SEKARANG (saat draf) karena baris surat jalan tidak boleh dipakai dua faktur; nilainya disimpan per baris faktur supaya jurnal HPP bisa dicatat belakangan saat faktur disetujui, dan setiap baris SJ yang dipakai dicatat di KonsumsiSuratJalan supaya hapus faktur membaliknya persis (tinjauan P27 T1, S2). Baris SJ barang ini dikunci dulu, urut id, sesudah kunci baris pesanan (tinjauan P27 S1). Jalur lama: jumlah per barang sudah dibagi ke baris pesanannya (siapkanBarisJalurLama), jadi selalu per id.
- `buatFaktur > sisaUangMuka`: Uang muka pesanan dipakai urut tanggal (FIFO); dibaca ulang di dalam transaksi supaya dua faktur bersamaan tidak memakai DP yang sama
- `buatFaktur`: jurnal dan nomor cetak otomatis dicatat saat faktur disetujui (src/lib/persetujuan.ts)
- `buatFaktur`: Nomor cetak faktur dialokasikan saat jurnalnya dicatat (D2 §3.7). Jalur langsung: sekarang, sebelum jurnal; hanya ditulis bila faktur belum bernomor (nomor manual tidak pernah ditimpa).

## src/lib/aksi/penjualan/retur.ts

- `buatRetur > masukan`: jalur ID (baris per barisFakturId) atau jalur lama ({ barangId, jumlah }), D2 §3.6
- `buatRetur > perusahaanId`: dokumen anak mewarisi perusahaan faktur; gudang harus milik perusahaan itu atau bersama
- `buatRetur > returSebelumnya`: tidak boleh meretur lebih dari jumlah yang pernah difakturkan (dikurangi retur sebelumnya); harga dan frekuensi dari baris faktur yang dicocokkan
- `buatRetur`: diskon dan management fee faktur ikut dibalik prorata nilai baris yang diretur, dibatasi sisa sesudah retur sebelumnya; retur yang menutup semua baris mengambil sisanya (tinjauan P23 R3)
- `buatRetur > jurnal`: perusahaan dikirim eksplisit (G5), tidak dibaca ulang dari nomor retur

## src/lib/pembatalanPesanan.ts

- `bacaRencanaBatal`: Dipakai halaman konfirmasi dan aksi simpan, jadi keduanya memakai syarat yang sama. Tagihan termin yang sudah dibayar tidak menghalangi, karena tagihan seperti itu tidak bisa dibatalkan dan pesanannya akan buntu.

## src/lib/pengembalianRetur.ts

- `kelebihanFaktur`: Uang muka terpakai, pembayaran, potongan PPh 23, dan retur yang disetujui, dikurangi total faktur. Nilai di bawah nol dianggap nol.
- `sisaPerRetur`: Kelebihan faktur dibagi mulai dari retur terbaru. Retur lama yang hanya mengurangi tagihan tidak ikut mendapat sisa.
- `sisaReturFaktur`: Dibaca di dalam transaksi sesudah baris faktur dikunci, supaya dua kiriman serentak tidak memakai sisa yang sama.
- `pastikanPengembalianTertutup`: Dipanggil sesudah pembayaran, uang muka, atau retur dihapus. Melempar galat bila uang yang sudah dikembalikan melebihi kelebihan yang tersisa.

## src/lib/penjualan/barisFaktur.ts

- `MasukanBarisFaktur`: ---------- Faktur: jalur per id baris dan jalur lama (D2 §3.5) ----------
- `bacaBarisFaktur`: Isian `baris` faktur. Semua baris dengan barisPesananId = jalur ID (komposer baru); tidak satu pun = jalur lama (skrip uji dan seed, perilaku bacaBaris lama); campuran ditolak. Baris tanpa barang dan tanpa id dibuang.
- `BarisPesananSumber`: Baris pesanan yang dibutuhkan pembantu faktur (urut sesuai tampilan: urutan, lalu id).
- `BarisPesananSumber > jumlahTerkirim`: prioritas jalur lama bila data SJ tidak dikirim (tinjauan P25 T1); tanpa nilai dianggap 0
- `PesananSumber > faktur`: faktur lain pesanan ini, semua status (draf juga sudah mengonsumsi baris)
- `BarisFakturSiap`: Baris faktur siap disimpan; nilainya nilaiBaris(baris).
- `siapkanBarisJalurId`: Jalur ID: tiap id harus baris pesanan ini; jumlah dijumlahkan per id lalu dibandingkan dengan sisa yang belum ditagih. Harga, frekuensi, dan teks diambil dari baris pesanan (nilai klien diabaikan), satu baris faktur per id, urut seperti pesanan.
- `jalurLamaBolehUntuk`: Jalur lama hanya untuk pesanan STANDAR bergaya lama: frekuensi 1 dan tanpa baris bernama. Barang yang sama di beberapa baris tetap boleh (perilaku lama, tinjauan P23 S1): jumlahnya dibagi ke baris-baris itu.
- `TerkirimBelumDifaktur`: Barang terkirim yang belum difaktur di satu baris pesanan (satu entri per baris SJ, urut tanggal SJ).
- `kunciBarisPesananPenjualan`: Urutan kunci baris pesanan penjualan (tinjauan P25 R6, P27 R1): jalur yang memperbarui jumlahTerkirim, jumlahDifaktur, atau kolom baris pesanan mengunci baris pesanannya lebih dulu, urut id. Id tidak pernah berubah, jadi dua transaksi selalu mengunci dengan urutan yang sama walau `urutan` baris sedang ditukar (tinjauan perbaikan P27 R2). Kuncinya FOR NO KEY UPDATE, sama dengan UPDATE biasa, jadi tidak bentrok dengan FOR KEY SHARE dari sisipan baris SJ atau faktur yang menaut baris itu. Tanpa `ids`: semua baris pesanan (buatFaktur dan hapus faktur). Dengan `ids`: baris itu saja (surat jalan, hapus surat jalan, ubah tampilan pesanan).
- `kunciBarisSuratJalanPesanan`: Kunci baris SJ (FOR UPDATE, urut id) sebelum sisa jumlahDifaktur-nya dibaca atau diubah (tinjauan P27 S1). Dipanggil sesudah kunci baris pesanan. `barangIds` membatasi ke barang tertentu; tanpa itu semua baris SJ pesanan.
- `kunciBarisSuratJalan`: Kunci baris SJ tertentu (FOR UPDATE, urut id), misalnya baris yang tercatat di KonsumsiSuratJalan sebuah faktur.
- `bacaTerkirimBelumDifaktur`: Baris SJ pesanan yang belum habis difaktur, urut tanggal SJ lalu id (urutan konsumsi transit di buatFaktur). Dipakai jalur lama untuk mendahulukan baris pesanan yang barangnya sudah dikirim (tinjauan P25 T1).
- `siapkanBarisJalurLama`: Jalur lama (kompatibilitas): validasi sisa per barang seperti kode lama (jumlah sisa semua baris berbarang sama, pesan sama), harga dari kiriman, frekuensi 1, teks baris kosong. Jumlah tiap baris kiriman dibagi ke baris pesanan berbarang sama, sehingga barisPesananId terisi per potongan (tinjauan P23 S1). Kiriman yang secara kumulatif melebihi sisa barang itu ditolak dengan pesan yang sama (tinjauan P23 R1).
  Urutan pembagian (tinjauan P25 T1): lebih dulu baris pesanan yang barangnya sudah dikirim tetapi belum difaktur, menurut `terkirim` (baris SJ urut tanggal, sama dengan urutan konsumsi transit kode lama), lalu sisanya urut `urutan` dan id. Dengan begitu konsumsi SJ per baris pesanan sama banyak dengan konsumsi per barang kode lama, dan HPP diakui di faktur yang sama. Tanpa `terkirim`, prioritasnya dihitung dari `jumlahTerkirim - jumlahDifaktur`.
- `siapkanBarisJalurLama`:
  1) barang yang sudah dikirim dan belum difaktur, urut tanggal SJ
- `siapkanBarisJalurLama`:
  2) sisanya urut urutan lalu id; jumlah ruang positif >= sisaKumulatif >= jumlah kiriman, jadi pembagian selalu habis
- `siapkanBarisJalurLama`: satu baris faktur per baris pesanan, urut tampilan
- `dataBarisFaktur`: Data Prisma baris faktur (nested create); nilaiTransit dihitung aksi saat konsumsi surat jalan.
- `konteksProrata`: Konteks prorata diskon dan fee nominal pesanan (D2 §3.4). `menutup` = sesudah faktur ini setiap baris pesanan sudah ditagih penuh, sehingga faktur ini mengambil sisa pembulatan. `pesanan.baris.jumlahDifaktur` adalah nilai SEBELUM faktur ini (dibaca sebelum transaksi).
- `bagianProrata`: Bagian nilai nominal pesanan untuk satu faktur: prorata subtotal, faktur penutup mengambil sisa, tidak melebihi sisa.
- `feeFaktur`: Fee faktur dari pesanan (server, bukan formulir): PERSEN dari subtotal faktur setelah diskon, NOMINAL prorata.
- `diskonWarisan`: Diskon warisan pesanan bila formulir faktur tidak mengirim diskon: PERSEN dari subtotal faktur, NOMINAL prorata. Bagian nominal dibatasi subtotal faktur ini, supaya faktur penutup yang mewarisi sisa diskon (karena faktur lain memakai diskon sendiri) tidak ditolak "melebihi subtotal faktur". Fee tidak dibatasi begitu.
- `bacaDiskonFaktur`: Diskon faktur menurut prioritas isian (D2 §3.4): (a) jenisDiskon + nilaiDiskon, (b) isian lama `diskon` nominal (uji-diskon), (c) warisan pesanan. Diskon melebihi subtotal ditolak dengan pesan lama.

## src/lib/penjualan/barisRetur.ts

- `MasukanBarisRetur`: ---------- Retur: jalur per id baris faktur dan jalur lama (D2 §3.6) ----------
- `bacaBarisRetur`: Isian `baris` retur; pesan kosong sama dengan aksi lama. Campuran berid dan tidak ditolak.
- `sisaReturPerBaris`: Sisa yang bisa diretur per baris faktur: jumlah baris - retur yang menunjuk baris itu - bagian retur lama tanpa barisFakturId. Retur lama (data sebelum migrasi yang ambigu) dibagi ke baris berbarang sama urut id naik sampai habis.
- `siapkanReturJalurId`: Jalur ID: id harus baris faktur ini, jumlah kumulatif per id dibatasi sisa, harga dan frekuensi dari baris itu.
- `siapkanReturJalurLama`: Jalur lama: kiriman dijumlahkan per barang lebih dulu (tinjauan P23 R2), lalu dibatasi seperti kode lama (difaktur dikurangi semua retur barang itu, pesan sama). Jumlahnya dibagi ke baris faktur berbarang sama urut `urutan` lalu id menurut sisaReturPerBaris (tinjauan P23 S1); harga dan frekuensi dari baris faktur yang menerima potongan itu.
- `returMenutup`: Benar bila sesudah retur ini setiap baris faktur sudah diretur penuh, sehingga retur ini mengambil sisa diskon dan fee faktur (pola bagianProrata).
- `nilaiRetur`: Nilai retur (D2 §3.6): bruto dari nilaiBaris baris faktur yang dicocokkan; diskon dan fee faktur dibalik prorata terhadap subtotal faktur (= dpp + diskon - fee, sama dengan bruto lama bila tanpa fee); PPN dari dpp retur. Bila `sebelumnya` diberikan, diskon dan fee dibatasi sisa faktur sesudah retur sebelumnya, dan retur yang `menutup` mengambil seluruh sisanya, supaya Σ retur tidak melebihi diskon atau fee faktur karena pembulatan (tinjauan P23 R3).

## src/lib/penjualan/isianAksi.ts

- `bacaBarisJumlah`: Baris jumlah saja (pengiriman).
- `pastikanFeeTidakNegatif`: Management fee hasil hitung wajib >= 0 di semua dokumen (KONTRAK-TAMBAHAN P23); fee negatif membuat jurnal tidak seimbang.
- `bacaNomorCetakIsian`: Isian nomor cetak manual (dipangkas, unik per perusahaan di tabel jenisnya); kosong = null, sehingga nomor otomatis dialokasikan di transaksi dokumen bila format jenis itu aktif.
- `nomorCetakDokumen`: Nomor manual, atau nomor otomatis dari FormatNomor perusahaan dokumen (null bila format belum ada atau nonaktif).
- `tulisBernomor`: Penulisan dokumen bernomor cetak: P2002 pada unik nomor cetak menjadi "Nomor cetak ... sudah dipakai dokumen lain."
- `kopIsian`: Kop isian formulir untuk dokumen; null = kop bawaan perusahaan. Kop harus milik perusahaan dokumen dan belum dihapus.

## src/lib/rencanaTermin.ts

- `Klien`: Rencana termin penawaran dan pesanan (D2 §3.8): validasi dan hitung butir, nilai termasuk PPN, batas pembayaran per butir, aturan ubah, dan progres per pesanan. Berkas ini bukan "use server": pembantu untuk aksi (P23, P25) dan halaman. Tagihan termin bukan faktur dan tidak pernah menyentuh jurnal; pembayarannya berupa uang muka.
- `ButirTerminMasukan`: Satu butir kiriman formulir (isian tersembunyi `rencanaTermin`, JSON larik).
- `ButirTermin`: Butir hasil hitung, siap disimpan ke RencanaTermin.
- `bacaRencanaTermin`: Membaca isian `rencanaTermin`. Tidak ada, kosong, atau "[]" berarti tanpa termin.
- `bacaTanggalButir`: Tanggal "YYYY-MM-DD" dibaca jam 12.00 (pola aksi lama, mis. prive); kosong = null, salah = galat.
- `selesaikanRencana`: Menyelesaikan rencana termin terhadap basis (= total dokumen, DPP kontrak sebelum PPN). Butir terakhir selalu menutup sisa (basis dikurangi butir sebelumnya), jadi jumlah semua butir tepat sama dengan basis.
- `selesaikanRencana > persen`: persen butir terakhir juga menutup sisa, jadi jumlah persen yang tampil dan tercetak selalu 100
- `brutoButir`: Nilai satu jumlah termasuk PPN dokumen: jumlah + hitungPpn(jumlah, tarif). Dipakai untuk butir selain yang terakhir.
- `nilaiBrutoKontrak`: Nilai kontrak termasuk PPN: total + hitungPpn(total, pesanan.ppnPersen), satu kali pembulatan PPN. Untuk pesanan bertermin, ini juga batas Σ uang muka per pesanan (KONTRAK-TAMBAHAN P23), sehingga termin terakhir bisa dibayar penuh.
- `brutoRencana`: Nilai termasuk PPN setiap butir satu rencana (tampilan, cetak, batas pembayaran, dan progres memakai fungsi ini). Butir diurutkan menurut nomor. Butir selain yang terakhir = brutoButir(jumlah); butir terakhir = nilaiBrutoKontrak(Σ jumlah) dikurangi Σ bruto butir sebelumnya, jadi PPN ditutup butir terakhir seperti DPP-nya dan Σ bruto selalu sama dengan nilai kontrak termasuk PPN. Hasil sejajar dengan butir terurut.
- `periksaBrutoRencana`: Butir yang nilainya termasuk PPN 0 atau kurang ditolak saat rencana disimpan (tinjauan P22 R2): butir terakhir = kontrak bruto dikurangi bruto butir sebelumnya, yang bisa 0 bila butir sebelumnya dibulatkan ke atas pada nominal sen. Butir seperti itu akan langsung "Lunas" tanpa dibayar. Pesan sama dengan pratinjauTerminKlien.
- `dataButirTermin`: Data Prisma butir baru (nested create di penawaran atau pesanan). perusahaanId selalu milik induk (D2 §10.6 no. 7).
- `salinButirKePesanan`: Salinan butir penawaran untuk pesanan hasil konversi (D2 §3.8, §3.9): jumlah dan persen disalin persis karena basisnya sama; nomor cetak dan tanggal tagih tidak ikut.
- `pastikanRencanaPesananBolehDiubah`: Rencana termin pesanan hanya boleh diganti selama tidak satu butir pun sudah ditagih atau dibayar.
- `pastikanTagihanBolehDibatalkan`: Tagihan termin hanya bisa dibatalkan selama belum ada uang muka untuk butir itu.
- `periksaBatasTermin`: Batas pembayaran satu butir (murni): butir harus milik pesanan uang muka, dan Σ uang muka butir + jumlah baru tidak boleh melebihi nilai butir termasuk PPN menurut brutoRencana (butir terakhir menutup sisa PPN). `rencana` berisi semua butir pesanan itu. Batas per pesanan tetap diperiksa aksi uang muka (lihat nilaiBrutoKontrak).
- `kunciButirTermin`: Mengunci baris butir (FOR UPDATE) di dalam transaksi pemanggil, lalu membaca butir, rencana pesanannya, dan uang muka butir itu SESUDAH kunci didapat. Semua jalur yang bergantung pada "butir sudah dibayar atau belum" (bayar termin, batal tagihan) wajib lewat sini supaya tidak berlomba. null bila butir tidak ada.
- `pastikanPembayaranTermin`: Batas pembayaran butir di dalam transaksi uang muka: lewat kunciButirTermin, jadi dua pembayaran bersamaan untuk butir yang sama (atau pembayaran dan batal tagihan) tidak sama-sama lolos. PPN memakai tarif pesanan. Mengembalikan butir untuk keterangan (label).
- `pastikanBatalTagihanTermin`: Pemeriksaan batalkanTagihanTermin (P25, D2 §6.2) di dalam transaksi batal tagihan: butir dikunci lalu uang mukanya dihitung ulang, sehingga tagihan tidak bisa dibatalkan bersamaan dengan pembayaran butir yang sama. Butir harus milik pesanan (bukan penawaran). Mengembalikan butir (nomorCetak lama untuk meta log).
- `hitungProgresTermin`: Progres termin satu pesanan (D2 §3.8, dihitung, tidak disimpan). Semua uang muka pesanan dihitung, termasuk yang belum disetujui, sama dengan batas pembayaran butir. Penerimaan faktur dihitung jumlah ditambah potongan pajak, yaitu nilai piutang yang lunas (rumus sisa faktur lama). Lewat jatuh tempo dibandingkan per hari di ZONA_WAKTU.
- `progresTermin`: Progres termin pesanan dari basis data; null bila pesanan tidak ada.

## src/lib/statusFaktur.ts

- `statusFaktur`: Status faktur dari total, penerimaan, dan retur: LUNAS bila (dibayar + retur) ≥ total. Dipakai penjualan, pembelian, dan hapus dokumen.
