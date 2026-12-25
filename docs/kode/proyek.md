# Catatan kode: proyek

Proyek dan acara: anggaran, RAB, katalog, grade, alokasi biaya, dan sinkron dengan absensi. Isinya rumus, urutan, dan batas yang berlaku.

Berkas yang dibahas:

- `skrip/pustaka/imporKatalog.ts`
- `skrip/pustaka/imporKatalogBiaya.ts`
- `src/app/api/integrasi/v1/acara-absen/[absenEventId]/route.ts`
- `src/app/api/integrasi/v1/proyek/route.ts`
- `src/komponen/acuan-event/BantuanTabel.tsx`
- `src/komponen/acuan-event/EditorRancangan.tsx`
- `src/komponen/acuan-event/FormRancangan.tsx`
- `src/komponen/acuan-event/LencanaRancangan.tsx`
- `src/komponen/acuan-event/TabelRab.tsx`
- `src/komponen/acuan-event/keadaanTabel.ts`
- `src/komponen/beranda/PanelProyek.tsx`
- `src/komponen/proyek/AngkaMargin.tsx`
- `src/komponen/proyek/FilterProyek.tsx`
- `src/komponen/proyek/IsianBarisAnggaran.tsx`
- `src/komponen/proyek/IsianBayarMitra.tsx`
- `src/komponen/proyek/LencanaProyek.tsx`
- `src/komponen/proyek/PanelHargaJualUsulan.tsx`
- `src/komponen/proyek/PilihWarnaProyek.tsx`
- `src/komponen/proyek/TitikWarnaProyek.tsx`
- `src/komponen/sdm/EditorHonorEvent.tsx`
- `src/lib/acuanEvent.ts`
- `src/lib/aksi/acuanEvent.ts`
- `src/lib/aksi/anggaranProyek.ts`
- `src/lib/aksi/gradeEvent.ts`
- `src/lib/aksi/katalog.ts`
- `src/lib/aksi/katalogBiaya.ts`
- `src/lib/aksi/kategoriAnggaran.ts`
- `src/lib/aksi/penugasan.ts`
- `src/lib/aksi/proyek.ts`
- `src/lib/catatanAnggaran.ts`
- `src/lib/contohRab.ts`
- `src/lib/filterProyek.ts`
- `src/lib/gradeEvent.ts`
- `src/lib/hitunganModulProyek.ts`
- `src/lib/katalog.ts`
- `src/lib/katalogBaris.ts`
- `src/lib/katalogBiaya.ts`
- `src/lib/kategoriAnggaran.ts`
- `src/lib/proyek.ts`
- `src/lib/sinkron.ts`
- `src/lib/sinkronAnggaran.ts`
- `src/lib/tabelRab.ts`

## skrip/pustaka/imporKatalog.ts

- `ItemJson`: Impor katalog harga dari berkas JSON hasil ekstrak proposal (skrip/impor-katalog.ts, data di skrip/data/). Berkas JSON menyalin proposal apa adanya (termasuk baris kembar), lalu fungsi di sini:
  - periksaTotal: mencocokkan qty x harga tiap baris, subtotal subkategori, total kategori, dan grand total dengan angka PDF, tanpa menyentuh basis data;
  - rencanaKatalog: menyusun item dari bagian `katalog` (kurasi: nama generik, kategori per lini layanan DPRO, baris kembar digabung, titipan klien dipisah) dan memastikan setiap baris proposal terpakai tepat sekali;
  - imporKatalog: menulis kategori dan item secara idempoten (kategori dicari dari nama dan induk, item dari kode P\<nomor>-\<no baris>), termasuk peralihan dari impor versi pertama yang mengikuti susunan proposal.
- `KategoriJson > selisihDijelaskan`: selisih total PDF terhadap rincian yang sudah diketahui sebabnya
- `ItemKurasiJson`: Item katalog hasil kurasi: merujuk baris proposal di `asal`; isian yang tidak ditulis diambil dari baris pertama.
- `periksaTotal`: Cocokkan angka JSON dengan angka PDF. Selisih = hitung - PDF.
- `ItemRencana > namaAsli`: nama baris asal di proposal (tanpa kembar)
- `ItemRencana > tempat`: [kategori, subkategori atau null]
- `Rencana > digabung`: baris kembar yang digabung ke item lain: kode lama (hasil impor versi pertama) -> kode item
- `Rencana > kategoriLama`: kategori bentukan impor versi pertama (menurut susunan proposal), dibersihkan saat peralihan
- `rencanaKatalog`: Rencana katalog dari bagian `katalog` berkas JSON: item kurasi (nama generik, kategori per lini layanan) dan baris titipan klien. Setiap baris proposal harus dipakai tepat sekali, entah sebagai asal item atau sebagai titipan. Kode item = P\<nomor>-\<baris asal pertama>, sama dengan kode impor versi pertama, supaya peralihan bisa mengenalinya.
- `rencanaKatalog > kodePerAsal`: kode per baris asal, untuk merujuk komponen paket
- `rencanaKatalog > perKode`: harga paket = jumlah komponen
- `rencanaKatalog > ks`: paket yang ditawarkan tidak boleh memuat titipan klien (tinjauan akhir no. 4)
- `imporKatalog`: Tulis rencana ke basis data dalam satu transaksi (pemanggil membuka transaksinya). Idempoten: menjalankan ulang tidak membuat kategori, item, maupun komponen ganda dan tidak mengubah item yang sudah dikurasi (harga dan nama yang sudah diubah admin tidak tertimpa).
  Peralihan dari impor versi pertama (item bersumber sama dengan keteranganSumber kosong): item diberi nama generik (nama lama dicatat di riwayat), dipindah ke kategori lini layanan, titipan dinonaktifkan, baris kembar yang digabung dinonaktifkan, lalu kategori susunan proposal yang sudah kosong dihapus. Harga hanya diisi bila sebelumnya belum ditetapkan.
- `imporKatalog > posisi`: urutan di kategori mengikuti urutan berkas; dasar = urutan terbesar yang sudah ada saat item pertama masuk
- `imporKatalog`: komponen lebih dulu supaya paket bisa merujuknya
- `imporKatalog`: baris kembar yang dulu tercatat sendiri: nonaktif, keluar dari kategori, dan menunjuk ke item gabungannya
- `imporKatalog > kotor`: paket aktif hasil impor (termasuk komponen lama yang kini digabung dan dinonaktifkan) tidak boleh memuat komponen titipan atau nonaktif; impor dibatalkan supaya datanya dibetulkan dulu (tinjauan akhir no. 4)
- `imporKatalog`: kategori susunan proposal dari impor versi pertama yang sudah kosong dihapus (subkategori dulu)
- `bacaKatalogJson`: Baca dan periksa bentuk berkas JSON katalog.

## skrip/pustaka/imporKatalogBiaya.ts

- `Klien`: Impor Katalog Biaya dari berkas usulan hasil ekstraksi kwitansi dan proposal (kontrak di /Users/mcdonny/ndru/produksia-katalog/KONTRAK-KATALOG.md), dipakai skrip/impor-katalog-biaya.ts. Bukan "use server".
  Idempoten: item dicocokkan lewat kunci nama (huruf kecil, spasi tunggal). Item yang sudah ada TIDAK diubah harga, nama, satuan, maupun statusnya (harga hanya berubah lewat Pemilik atau pengajuan); yang ditambahkan hanya kategori yang belum tertaut. Beda harga dilaporkan supaya bisa diajukan dari halaman Katalog Biaya. Item `perluDicek` masuk MENUNGGU (belum muncul di pilihan baris anggaran sampai Pemilik memverifikasi), sisanya TERVERIFIKASI dengan harga pertama tercatat di riwayat.
  Kategori usulan dicocokkan dulu dengan kategori yang ada (tanpa beda huruf besar), lalu lewat peta kategori (nama usulan ke nama kategori yang ada, mis. "Sound, Lighting & LED" ke Produksi; bawaan di skrip/peta-kategori-katalog.json). Yang tetap tidak cocok dilaporkan di belumTerpetakan dan hanya dibuat (urutan 1000) bila `buatKategori`, yang dipakai sesudah user menyetujui daftar itu; tanpa itu kategori tersebut dilewati, dan item tanpa satu pun kategori dikenal dilewati. Item berharga 0 boleh masuk, ditandai "Perlu dicek", dan memicu notifikasi ke Pemilik (sinkronTandaHargaNol).
- `RencanaItem > adaId`: isi untuk item yang sudah ada
- `PetaKategori`: Peta kategori: nama kategori usulan ke nama kategori yang sudah ada.
- `RencanaImpor > dipetakan`: kategori usulan yang diarahkan peta ke kategori yang ada, dengan jumlah barisnya
- `RencanaImpor > belumTerpetakan`: kategori usulan yang tidak ada dan tidak ada di peta, dengan jumlah barisnya (dibuat hanya dengan buatKategori)
- `susunCatatan`: Catatan asal harga untuk item impor: kepercayaan, jumlah kemunculan, kisaran, dan catatan ekstraksi, ≤500 karakter.
- `susunRencanaImpor`: Membaca dan memeriksa larik usulan, lalu menyusun rencana terhadap isi basis data sekarang (tanpa menulis).
- `susunRencanaImpor`: kategori yang pasti ada saat diterapkan (kategori bawaan yang disiapkan skrip bila tabel masih kosong)
- `susunRencanaImpor > peta`: peta: kunci nama usulan ke nama kategori yang ada; tujuan yang tidak ada diabaikan dengan peringatan
- `susunRencanaImpor > dipakai`: kategori yang benar-benar dibutuhkan item yang akan ditulis
- `terapkanRencanaImpor`: Menulis rencana dalam satu transaksi. Hasil: jumlah yang benar-benar ditulis (dijalankan ulang = semua nol).
- `terapkanRencanaImpor`: createMany + skipDuplicates: impor serentak atau item yang ditambah di sela rencana tidak digandakan

## src/app/api/integrasi/v1/acara-absen/[absenEventId]/route.ts

- Berkas: PUT /api/integrasi/v1/acara-absen/{absenEventId}: tautan acara absen ke Proyek; proyekId null melepas tautan.

## src/app/api/integrasi/v1/proyek/route.ts

- Berkas: GET /api/integrasi/v1/proyek?status=&diubahSejak= untuk pilihan proyek di form acara dproabsent (internal, HMAC).

## src/komponen/acuan-event/BantuanTabel.tsx

- `angka`: Dua panel bantu di atas tabel RAB: usulan qty menurut skala, dan kebutuhan yang biasanya ada di jenis event ini.

## src/komponen/acuan-event/EditorRancangan.tsx

- `DataHarga`: Editor rancangan RAB. `harga` null bagi peran tanpa grade-event.kelola: isian NET dan kartu biaya tidak dirender, dan datanya memang tidak dikirim server. `resmi` = harga resmi hitungan server untuk butir terpilih, null selama grade belum dipilih; peran tanpa `harga` hanya membacanya. Isian memakai state, dan simpan memanggil aksi langsung (bukan \<form action>) supaya isian tetap utuh saat server menolak. Halaman memasang ulang komponen ini lewat key={versi} sesudah tersimpan. data-label ditulis di sini (teksnya sama dengan judul kolom) supaya label isian di HP sudah ada sejak HTML pertama, tidak menunggu LabelTabelKartu.
- `DataHarga > marginDisetujui`: Margin di potret persetujuan; null = belum disetujui, dipakai margin grade saat ini.
- `Baris`: Angka disimpan sebagai teks isian supaya "1," yang belum selesai diketik tidak hilang.
- `EditorRancangan > satuanResmi`: Harga resmi satuan: null = belum ada harga, undefined = baru dicentang dan dihitung server sesudah disimpan.
- `EditorRancangan > totalResmi`: sesudah tersimpan dipakai total server, selama diubah dipakai jumlah baris di layar

## src/komponen/acuan-event/FormRancangan.tsx

- `KartuContoh`: Formulir rancangan baru: jenis event, RAB contoh, lalu nama dan skala. `harga` hanya dikirim server ke pemegang grade-event.kelola. Contoh pertama di tiap jenis (barangnya paling banyak) terpilih dari awal.

## src/komponen/acuan-event/LencanaRancangan.tsx

- `LencanaRancangan`: Status satu rancangan acuan event di daftar dan di kepala halamannya.

## src/komponen/acuan-event/TabelRab.tsx

- `HargaTabel`: Editor rancangan berbentuk tabel RAB. `harga` null bagi peran tanpa grade-event.kelola: NET, margin, harga jual lama, dan setelan persennya tidak dirender dan memang tidak dikirim server. `resmi` = harga resmi hitungan server per kunci barang, null selama grade belum dipilih; peran tanpa `harga` hanya membacanya.

  Komponen tidak dipasang ulang sesudah disimpan, supaya lipatan, saringan, dan letak kursor tetap. Harga dibaca dari props menurut kunci, sedangkan isian tinggal di keadaan. `versiDasar` = versi yang menjadi dasar isian di layar: bila props membawa versi lain sementara ada isian yang belum disimpan, isian dan versi lama dipertahankan supaya server menolak simpanannya, bukan menimpa pekerjaan orang lain diam-diam.
- `HargaTabel > marginDisetujui`: Margin di potret persetujuan; null = belum disetujui, dipakai margin grade saat ini.
- `HargaTabel > contoh`: Total di RAB contoh sebagai pembanding; null = mulai dari tabel kosong.
- `PropsTabel > tab`: Tab lain di samping tabel, isinya dirender server.
- `TabelRab`: isian barang atau bagian yang baru ditambahkan langsung difokuskan
- `TabelRab > hitung`: Angka tiap barang. Objek net dipertahankan per baris oleh memo BarisBarang lewat isinya, bukan identitasnya.
- `TabelRab > totalJual`: sesudah tersimpan dipakai total server, selama diubah dipakai jumlah baris di layar
- `TabelRab > simpan`: yang diketik selagi menyimpan belum ikut terkirim, jadi tetap dihitung belum tersimpan
- `TabelRab > bukaMenu > r`: letaknya dihitung terhadap wadah, bukan layar, jadi menu ikut bergulir bersama barisnya
- `TabelRab > tombolKeyboard`: Enter turun satu baris di kolom yang sama (Shift+Enter naik), Alt+panah menggeser barang, Ctrl atau Cmd+S menyimpan.

## src/komponen/acuan-event/keadaanTabel.ts

- `Hapusan`: Keadaan tabel RAB di peramban: bagian, barang, dan hapusan yang masih bisa diurungkan. Urutan barang di larik adalah urutan di tiap bagian; urutan antarbagian mengikuti larik bagian.
- `kunciBaru`: Kunci baris atau bagian baru; server hanya menerima huruf kecil, angka, dan tanda hubung.
- `pereduksiTabel > cocok`: nama yang dipilih dari saran ikut mengisi satuan, ukuran, dan kategorinya selama barisnya belum disentuh
- `pereduksiTabel > ada`: bagian asalnya bisa sudah dihapus sesudah barang ini; barangnya lalu masuk ke bagian pertama

## src/komponen/beranda/PanelProyek.tsx

- `STATUS_PROYEK_AKTIF`: Status proyek yang dianggap aktif di beranda (pilihan status data induk: BERJALAN, SELESAI, BATAL).
- `BARIS_TAMPIL`: Jumlah baris proyek yang ditampilkan; total tetap dari semua proyek aktif dalam lingkup.
- `teksPersen`: Persen margin seragam satu desimal, mis. "35,0%".
- `PanelProyek`: Tab "Keuangan Proyek" beranda: proyek berjalan dalam lingkup perusahaan dengan pendapatan (kontrak), tagihan, penerimaan, anggaran, biaya aktual, dan margin kas (rumus D5 §3.7, biaya dari jurnal bertanda proyek seperti LPJ). Dijaga anggaran-proyek.lihat (HAK.md), jadi nama proyek selalu menaut ke /proyek/{id}/keuangan yang memakai hak yang sama; tautan ke LPJ hanya bagi pemegang rekonsiliasi.lihat.

## src/komponen/proyek/AngkaMargin.tsx

- `AngkaMargin`: Angka margin (D5 §7.3, padanan Margin HKA): rose bila negatif, persen kecil di sampingnya bila ada.

## src/komponen/proyek/FilterProyek.tsx

- `FilterProyek`: Saringan proyek di atas daftar (D5 §7.3): formulir GET dengan satu pilihan "proyek". "Semua proyek" = tanpa saringan, "Tanpa proyek" = dokumen tanpa proyek. Proyek yang diarsipkan atau batal tidak ditawarkan kecuali sedang terpilih, dan status selain Berjalan ditulis sebagai akhiran. `tambahan` berisi parameter lain yang ikut dipertahankan (mis. q dan saringan lain); halaman selalu kembali ke halaman 1.

  Pilihan dengan tetikus atau sentuhan langsung dikirim (D5 §7.3). Perubahan lewat panah papan ketik tidak dikirim, karena di Windows panah pada pilihan yang tertutup langsung mengganti nilai; pengguna papan ketik menekan Enter atau tombol "Terapkan" yang muncul saat mendapat fokus (tinjauan P15 butir 5).

  Id proyek yang ada tetapi tidak ada di `daftar` (mis. proyek perusahaan lain sesudah lingkup diganti) tetap tampil sebagai "Proyek di luar lingkup" supaya saringan yang aktif terlihat (tinjauan P15 butir 4).
- `FilterProyek`: tersembunyi sampai mendapat fokus (Tab dari pilihan); tanpa JS pengguna juga memakainya

## src/komponen/proyek/IsianBarisAnggaran.tsx

- `AwalBarisAnggaran`: Isian baris anggaran proyek dengan pilihan Katalog Biaya: Kategori dulu, lalu Item di kategori itu. Data pilihan dimuat sekali di server (muatPilihanKatalogBiaya) dan disaring di sini tanpa permintaan baru. Item terpilih mengisi satuan dan harga baku yang tidak bisa diketik (harga paten); pengguna cukup mengisi jumlah, rencana terhitung. Server menghitung ulang dari katalog, jadi angka di sini hanya pratinjau. "Tanpa item katalog" = uraian dan rencana bebas.
- `AwalBarisAnggaran > itemBiayaId`: Salinan item di baris yang sedang diubah
- `IsianBarisAnggaran > itemLama`: item baris lama tetap dikenali walau sudah nonaktif atau tidak ada lagi di kategori ini (salinannya yang dipakai)
- `IsianBarisAnggaran > refKategori`: React mengosongkan formulir sesudah aksi server selesai (juga saat galat). Pilihan terkendali ditulis ulang sesudah reset bawaan (microtask) supaya yang tampil tetap sama dengan state.
- `IsianBarisAnggaran > gantiKategori`: item yang tidak ada di kategori baru dilepas
- `IsianBarisAnggaran`: kunci berbeda per mode supaya React tidak memakai ulang \<input> uraian bebas sebagai isian jumlah terkendali

## src/komponen/proyek/IsianBayarMitra.tsx

- `AngkaBayarMitra`: Angka mitra untuk isian bayar (sudah Number). null bila pengguna tidak memegang bagi-hasil.lihat.
- `AngkaBayarMitra > modalTerutang`: jumlah bawaan MODAL: modal terutang, paling banyak sisa modal
- `AngkaBayarMitra > sisaModal`: sisa modal seperti batas server: talangan disetujui dikurangi pengembalian modal yang belum ditolak (termasuk draf)
- `IsianBayarMitra`: Isian mitra, jenis, dan jumlah Pembayaran ke Mitra (D5 §7.2). Jenis bawaan MODAL bila modal mitra masih terutang, jumlah bawaan = terutang jenis itu, dan keduanya diisi ulang saat mitra atau jenis diganti. Tanpa angka (pengguna tanpa hak lihat bagi hasil) isian tetap bisa dipakai tanpa nilai bawaan. Server tetap memvalidasi semuanya.

## src/komponen/proyek/LencanaProyek.tsx

- `LencanaProyek`: Lencana proyek: titik warna + nama proyek, kode sebagai judul (padanan ProjectBadge HKA, D5 §7.3). Tidak dirender bila dokumen tanpa proyek. Dipakai domain lain di kolom daftar mereka.

## src/komponen/proyek/PanelHargaJualUsulan.tsx

- `rp`: Panel "Harga jual usulan" di keuangan proyek (src/lib/gradeEvent.ts). Hanya untuk pemegang grade-event.kelola (Superadmin dan Pemilik); bagi peran lain komponen ini tidak memuat apa pun, jadi grade dan margin tidak ikut terkirim ke peramban. Biaya = total anggaran proyek (ringkasan.anggaran dari ringkasanKeuanganProyek, baris anggaran tanpa PPN). Grade dipilih di panel ini juga, bukan di formulir data induk Proyek yang dipakai Admin. Usulan dihitung saat halaman dibuka dan tidak mengubah penawaran, faktur, atau nilai kontrak.

## src/komponen/proyek/PilihWarnaProyek.tsx

- `NAMA_WARNA`: Nama warna untuk pembaca layar, urut WARNA_PROYEK.
- `PilihWarnaProyek`: Pilihan warna proyek (D5 §7.3): radio `name="warna"` delapan contoh warna ditambah "Tanpa warna" (nilai kosong). Komponen server tanpa hook; warna di luar daftar (data lama) tetap terpilih sebagai satu pilihan tambahan.

## src/komponen/proyek/TitikWarnaProyek.tsx

- `WARNA_PROYEK_BAWAAN`: Warna bawaan proyek tanpa warna (abu-abu HKA).
- `TitikWarnaProyek`: Titik warna proyek 10 px (D5 §7.3). Warna sudah divalidasi #rrggbb saat disimpan; tanpa warna memakai abu-abu. Tanpa hook, jadi bisa dipakai di komponen server maupun klien.

## src/komponen/sdm/EditorHonorEvent.tsx

- `EditorHonorEvent`: Baris Honor Event dari rekap absen. Upah dari absen tidak bisa diubah di sini; yang bisa diubah hanya hari kerja (dasar rata-rata harian PPh 21 pekerja lepas) dan potongan kasbon crew lepas. Angka dihitung ulang di server.

## src/lib/acuanEvent.ts

- `DASAR_HARGA`: Acuan RAB per jenis event: tipe dan hitungan murni, tanpa basis data dan tanpa Prisma, supaya dipakai server dan komponen klien. Acuan dihitung dari RAB nyata di luar repo dan dimuat lewat skrip/impor-acuan-event.ts.

  Rancangan = daftar butir. Tiap butir punya jumlah dan tiga harga NET (terendah, median, tertinggi) yang sudah dikalikan skala event. NET, grade, dan margin hanya untuk pemegang grade-event.kelola (Superadmin dan Pemilik). Penyusun lain (Admin) hanya menerima harga resmi yang sudah dibulatkan, dihitung di src/lib/persetujuanAcuan.ts. Peran lain menerima ButirTim dari butirUntukTim, yang disusun dari daftar kolom yang boleh.
- `Butir > harga`: NET satuan dari acuan; null = belum ada harga.
- `Butir > netIsi`: NET satuan yang diisi Pemilik, mengalahkan harga acuan.
- `ButirTim`: Butir tanpa satu pun angka harga.
- `susunButir`: Butir awal dari acuan untuk satu skala. Kebutuhan wajib dan sering terpilih, opsional tidak.
- `susunButir > perSatuan`: tanpa NET pun jumlahnya tetap berguna (misalnya medali satu per peserta); harganya diisi menyusul
- `susunButir > b`: rentang mengikuti skala yang sama dengan median
- `netSatuan`: NET satuan yang berlaku: isian Pemilik, lalu harga acuan menurut dasar yang dipilih. null = belum ada harga.
- `ringkasRancangan`: Total butir terpilih. Butir tanpa harga tidak dihitung nol diam-diam: namanya dikembalikan di tanpaHarga.
- `hargaResmiPratinjau`: Pratinjau harga resmi satuan di peramban selagi Pemilik mengedit: NET / (1 - margin), dibulatkan ke atas menjadi dua angka penting (di bawah Rp100: rupiah bulat). Hasilnya sama dengan hargaResmi di src/lib/persetujuanAcuan.ts, yang menjadi sumber angka tersimpan; di sini dihitung dengan BigInt karena Prisma.Decimal tidak dibawa ke klien.
- `HargaResmiTampil`: Harga resmi untuk ditampilkan. `satuan` hanya berisi butir terpilih; null = belum ada harga dan tidak masuk total.
- `butirUntukTim`: Butir untuk peran tanpa NET: disusun dari kolom yang boleh, jadi kolom baru tidak ikut terkirim tanpa sengaja.
- `tanggalDariHariH`: Tanggal kalender (YYYY-MM-DD) dari hari H ditambah selisih hari; hMulai -30 = 30 hari sebelum hari H.
- `AWALAN_KUNCI_ACUAN`: Awalan BarisAnggaranProyek.kunciSumber untuk baris hasil penerapan rancangan: acuan:\<id rancangan>:\<kunci butir>.
- `gabungKiriman`: Menggabungkan kiriman formulir ke butir tersimpan. Nama, kategori, satuan, dan harga butir acuan selalu dari server. `bolehNet` false: NET dari kiriman diabaikan dan NET tersimpan dipertahankan. Bila skala berubah, jumlah yang masih sama dengan hitungan lama ikut dihitung ulang, sedangkan jumlah yang sudah diubah tim dibiarkan. Butir tersimpan yang tidak ada di kiriman hanya dihapus bila berupa tambahan.

## src/lib/aksi/acuanEvent.ts

- `MODUL`: Aksi rancangan RAB dari acuan event (src/lib/acuanEvent.ts). Menyusun, mengajukan, dan menarik kembali cukup dengan acuan-event.kelola. NET, dasar harga, grade, persetujuan, revisi, dan penerapan ke anggaran proyek menuntut grade-event.kelola (Superadmin dan Pemilik), dan diperiksa di sini, bukan hanya dengan menyembunyikan isian.

  Status memakai StatusPersetujuan dan kolom yang sama dengan dokumen lain (src/lib/persetujuan.ts):

  ```text
    DRAFT atau DITOLAK (dikembalikan) > MENUNGGU > DISETUJUI > diterapkan, dan revisi mengembalikan DISETUJUI ke DRAFT.
  ```

  Tidak lewat BERKAS dan setujuiDokumen karena dua aturannya berbeda: Pemilik boleh menyetujui rancangannya sendiri tanpa mengajukan, dan tiap transisi menuntut nomor versi supaya yang disetujui persis yang dilihat. Keterangan log dan notifikasi terbaca Admin, jadi tidak memuat NET, dasar harga, grade, margin, atau harga.
- `buatRancangan`: Isian `contoh` menentukan bentuknya: kunci ContohRab atau teks kosong (tabel kosong) menghasilkan rancangan berbentuk tabel. Tanpa isian itu yang dibuat bentuk lama yang diringkas per kebutuhan; formulirnya sudah tidak ada, tetapi jalurnya dipertahankan supaya bentuk lama tetap teruji selama rancangannya masih bisa dibuka.
- `kunciRancangan`: Mengunci baris rancangan, lalu menolak yang tidak terakses dan formulir usang. Status diperiksa pemanggil.
- `pastikanBisaDiubah`: `pemeriksa` = pemegang grade-event.kelola, yang boleh membetulkan rancangan selagi memeriksa.
- `bacaSetelanHarga`: Dasar harga dan grade hanya dibaca dari pemegang NET; kiriman peran lain diabaikan.
- `simpanTabelRancangan`: Menyimpan rancangan berbentuk tabel, lalu mengembalikan versi barunya. Persentase fee dan PPN hanya dari pemegang NET.
- `ajukanRancangan`: DRAFT atau DITOLAK menjadi MENUNGGU. Pemilik diberi notifikasi dan rancangannya muncul di halaman Persetujuan.
- `tarikRancangan`: MENUNGGU kembali ke DRAFT atas permintaan penyusun.
- `beritahuHasil`: Notifikasi hasil pemeriksaan ke pengaju, atau ke pembuatnya bila disetujui tanpa pernah diajukan.
- `kembalikanRancangan`: MENUNGGU menjadi DITOLAK dengan catatan wajib; penyusun membetulkan lalu mengajukan lagi.
- `setujuiRancangan`: Menyetujui rancangan dan menyimpan potret harga resminya. Boleh dari DRAFT, DITOLAK, atau MENUNGGU, termasuk rancangan yang dibuat penyetujunya sendiri. `totalDilihat` = total harga resmi di layar penyetuju; margin grade diatur di halaman lain dan tidak menaikkan versi rancangan, jadi tanpa pembanding ini harga yang terkunci bisa berbeda dari yang dilihat.
- `revisiRancangan`: DISETUJUI kembali ke DRAFT. Potret lamanya tetap tersimpan sebagai riwayat untuk Pemilik.
- `volume`: Qty dan freq ditulis terpisah untuk rancangan berbentuk tabel, supaya terbaca seperti di RAB-nya.
- `STATUS_PENERIMA`: Proyek yang boleh menerima rancangan: masih berjalan atau ditunda.
- `BarisTerapan`: Yang ditulis saat penerapan, disimpan di RancanganEvent.penerapan sebagai pembanding pembatalan.
- `Penerapan`: null = grade proyek tidak diubah
- `terapkanRancangan`: Tiap butir di potret persetujuan menjadi satu baris anggaran proyek, memakai NET dari potret. Management Fee dan PPN bukan biaya, jadi tidak menjadi baris, dan Proyek.nilaiKontrak tidak diubah: Pemilik mengisinya sendiri di data proyek. Satuan, jumlah, dan harga satuan ditulis di catatan karena CHECK BarisAnggaranProyek_item_check hanya mengizinkan kolomnya untuk baris item Katalog Biaya. Urutan kunci: rancangan, lalu proyek. Rancangan yang sudah diterapkan ditolak, jadi klik ganda tidak menggandakan baris.
- `selisihBaris`: Nama baris yang isinya tidak lagi sama dengan yang ditulis saat penerapan, beserta sebabnya.
- `batalkanPenerapan`: Membatalkan penerapan: semua baris anggaran acuan:\<id>: dihapus dan rancangan kembali DISETUJUI. Ditolak bila ada baris yang sudah diubah, dihapus, atau dirujuk data lain, supaya pekerjaan orang tidak hilang. Grade proyek yang ikut dipasang dikembalikan hanya bila belum disentuh lagi. Bila proyeknya sudah dihapus, barisnya ikut hilang bersama proyek, jadi yang dilepas tinggal rancangannya.
- `batalkanPenerapan`: dikunci dulu supaya baris yang sedang diubah pengguna lain tidak terhapus tanpa terbaca

## src/lib/aksi/anggaranProyek.ts

- `MODUL`: Aksi anggaran proyek (D5 §3.5, §3.6, §6.2): baris anggaran, sinkron dari penawaran atau pesanan, dan samakan anggaran biaya LPJ. Baris anggaran adalah anak proyek tanpa jurnal; perusahaan log = perusahaan proyek. Aksi ini dipakai tab Anggaran di halaman /proyek/{id}/keuangan.
- `IsianItem`: Item Katalog Biaya terpilih: jumlah dari isian; nama, satuan, dan harga dibaca dari katalog di server (harga paten).
- `bacaIsianBaris`: Isian baris anggaran (D5 §3.5); kategori diselesaikan di dalam transaksi. Dengan item Katalog Biaya (itemBiayaId), uraian dan rencana dari formulir diabaikan: uraian = nama item, rencana = jumlah × harga baku (selesaikanItem).
- `selesaikanItem`: Salinan item Katalog Biaya untuk baris (harga paten): item baru harus aktif, terverifikasi, dan ada di kategori terpilih, lalu nama, satuan, dan harganya disalin. Baris yang sudah memakai item yang sama mempertahankan salinan lamanya (perubahan harga katalog tidak mengubah anggaran yang sudah disusun) kecuali pengguna mencentang "pakai harga baku terbaru". Tanpa item: kolom salinan dikosongkan.
- `uraianLog`: Keterangan log: "Sewa sound (2 paket × Rp 3.500.000)" atau uraian bebas.
- `selesaikanKategori`: kategoriBaru terisi = cari atau buat kategori itu; selain itu kategoriId wajib ada.
- `ambilProyek`: proyek perusahaan lain = tidak ditemukan (temuan tinjau T1 no. 1)
- `pastikanAdaKategori`: Kategori bawaan diterapkan malas bila tabel kategori masih kosong (D5 §3.4).
- `ambilBaris`: Baris harus milik proyek dari argumen terikat (padanan _item HKA).
- `ubahBarisAnggaran`: Ubah lima isian baris; kolom sumber (acuan, sumber, kunci, tanda, tanda hilang) tidak disentuh.
- `ubahBarisAnggaran > catatan`: peran tanpa NET hanya melihat sebagian catatan; potongan yang tersembunyi tidak boleh hilang karena simpanannya
- `hapusBarisAnggaran`: Hapus fisik; sinkron berikutnya membuat ulang baris impor yang dihapus (D5 §3.5).
- `bacaSumber`: Isian `sumber` = "penawaran:{id}" atau "pesanan:{id}".
- `sinkronAnggaranDariDokumen`: Impor (panggilan pertama untuk dokumen itu) atau sinkron anggaran dari penawaran atau pesanan proyek yang sama (D5 §3.6). Transaksi mengunci dokumen sumber (FOR SHARE) lalu baris proyek (FOR NO KEY UPDATE), dan baris dokumen dibaca sesudahnya, sehingga dua sinkron serentak berjalan bergiliran dan tidak menggandakan baris, serta tidak saling mengunci dengan hapus atau ubah dokumen (tinjauan P34 S1).
- `samakanAnggaranBiayaProyek`: Samakan anggaran biaya event (kolom lama yang dibaca LPJ) dengan total rencana anggaran (D5 §3.5). Hanya lewat tombol, tidak pernah otomatis. Hak anggaran-proyek.ubah DAN data-induk.tulis. Ditolak bila proyek belum punya baris anggaran; tombolnya juga tidak ditampilkan dalam keadaan itu.
- `samakanAnggaranBiayaProyek`: proyek lama tanpa baris anggaran: jangan menolkan angka LPJ yang sudah dipakai (tinjauan P34 R3)

## src/lib/aksi/gradeEvent.ts

- `simpanMarginGrade`: Aksi grade event (src/lib/gradeEvent.ts). Keduanya hanya untuk pemegang grade-event.kelola (Superadmin dan Pemilik, HAK_TERTINGGI_SAJA) dan diperiksa di sini, bukan hanya dengan menyembunyikan formulir. Margin per grade adalah pengaturan global, jadi hanya pengguna berakses ke semua perusahaan yang boleh mengubahnya (seperti tarif PPh 21). Setiap perubahan dicatat di log aktivitas modul "grade-event" dengan nilai lama dan baru; modul itu hanya terlihat bagi pemegang grade-event.kelola. Mengubah margin tidak menyentuh data proyek: usulan harga dihitung saat dilihat.
- `simpanMarginGrade`: Simpan margin keempat grade. Isian `margin-A` dst. wajib; `lama-A` dst. = nilai saat formulir dibuka (cegah timpa).
- `tetapkanGradeProyek`: Tetapkan grade proyek dari isian `grade` (A sampai D, kosong = hapus grade). Tidak mengubah dokumen apa pun.
- `tetapkanGradeProyek`: kunci nasihat per proyek (bukan kunci baris Proyek, supaya urutan kunci keuangan proyek tidak terganggu): dua penetapan serentak tercatat berurutan dengan nilai lama yang benar

## src/lib/aksi/katalog.ts

- `HAK`: Aksi katalog harga (hak `katalog.kelola`). Kategori = KelompokBarang dua tingkat, item = Barang. Penyusun dokumen tidak memanggil aksi ini; mereka hanya memilih item di formulir penawaran dan pesanan.
- `simpanKategoriKatalog`: Tambah (id null) atau ubah kategori. Induk harus kategori tingkat atas; kategori yang punya anak tetap di atas.
- `aturAktifKategoriKatalog`: Aktifkan atau nonaktifkan kategori. Item di dalamnya tidak diubah, tetapi tidak ditawarkan selama kategorinya nonaktif.
- `urutkanKatalog`: Simpan urutan saudara: `ids` = semua kategori satu induk (atau semua item satu kategori) dalam urutan baru. Daftar harus persis sama himpunannya dengan isi tingkat itu sekarang, supaya urutan dari layar basi ditolak.
- `urutkanKatalog > terlihat`: item perusahaan yang tidak boleh diakses tidak tampil, jadi urutannya dipertahankan di belakang
- `bacaKomponen`: Isian `komponen` (JSON [{komponenId, jumlah}]) formulir item. Kosong = bukan paket.
- `simpanItemKatalog`: Tambah (id null) atau ubah item katalog. Item baru berjenis JASA dengan kode KTL berikutnya; pemiliknya dipilih di formulir (bawaan perusahaan utama) dan tidak bisa diganti di sini sesudahnya. Harga paket dihitung dari komponen. Perubahan harga dicatat di RiwayatHargaBarang dan log, lalu paket yang memakai item ini dihitung ulang. Dokumen yang sudah tersimpan tidak disentuh.
- `simpanItemKatalog > titipanKlien`: titipan klien (hadiah uang, voucher, honor juri) bukan produk DPRO: disimpan untuk catatan, tidak ditawarkan
- `simpanItemKatalog > hasilId > hargaKomponen`: komponen: ada, bukan diri sendiri, bukan paket, milik perusahaan yang sama atau bersama; item yang sudah jadi komponen paket lain tidak boleh menjadi paket (satu tingkat)
- `simpanItemKatalog > hasilId`: paket aktif tanpa komponen titipan atau nonaktif, dan item yang jadi titipan tidak boleh tetap di paket aktif
- `aturAktifItemKatalog`: Aktifkan atau nonaktifkan item. Nonaktif = tidak ditawarkan lagi di pemilih dokumen; dokumen lama tetap.
- `aturAktifItemKatalog`: komponen paket aktif tidak boleh dinonaktifkan; paket berkomponen titipan atau nonaktif tidak boleh diaktifkan

## src/lib/aksi/katalogBiaya.ts

- `Tx`: Aksi Katalog Biaya (src/lib/katalogBiaya.ts), dipakai halaman /data-induk/katalog-biaya. Semua butuh hak katalog-biaya.kelola. Pemilik dan Superadmin (peran tertinggi) menambah item terverifikasi, mengubah harga, nama, satuan, dan status aktif langsung; peran lain menambah item yang menunggu verifikasi, dan mengajukan harga, nama, satuan, dan status aktif baru ke Pemilik (satu pengajuan per jenis per item). Kategori dan catatan berlaku langsung untuk semua pemegang hak; hapus dan verifikasi khusus Pemilik/Superadmin. Log memakai modul anggaran-proyek (katalog dipakai anggaran proyek, dan pemegang hak lihat anggaran yang melihat halamannya).
- `bacaKategori`: Kategori terpilih (kotak centang name="kategoriId"), minimal satu, semuanya harus ada.
- `namaBentrok`: Galat unik namaKunci item (dua tambah serentak dengan nama sama).
- `tambahItemBiaya`: Item baru. Pemilik/Superadmin: langsung terverifikasi dan harga pertamanya tercatat di riwayat. Peran lain: item MENUNGGU (belum muncul di pilihan baris anggaran) dan pengajuan ITEM_BIAYA_BARU dikirim ke Pemilik.
- `ubahHargaItemBiaya`: ---------- Ubah harga (langsung atau pengajuan) ----------
- `ubahHargaItemBiaya`: Harga baru item terverifikasi. Pemilik/Superadmin: berlaku langsung dan tercatat di riwayat dan log. Peran lain: pengajuan HARGA_ITEM_BIAYA dengan nilai lama dan baru, satu pengajuan menunggu per item. `hargaDilihat` = harga yang tampil saat formulir dibuka; bila sudah berubah, pengguna diminta memuat ulang supaya tidak mengajukan dari potret usang.
- `ubahItemBiaya`: ---------- Ubah rincian item ----------
- `ubahItemBiaya`: Rincian item selain harga. Semua pemegang hak mengubah kategori dan catatan langsung. Nama, satuan, dan status aktif: Pemilik/Superadmin langsung; peran lain lewat pengajuan ke Pemilik, satu per bidang yang berubah (nama dan satuan ikut menentukan arti harga, jadi diperlakukan seperti harganya). Isian tersembunyi namaDilihat, satuanDilihat, dan aktifDilihat memuat nilai saat formulir dibuka; bila sudah berubah, pengguna diminta memuat ulang supaya formulir usang tidak mengembalikan nilai lama. Harga tidak diubah di sini.
- `ubahItemBiaya`: satuan baru mengubah arti harga; pengajuan harga yang menunggu dibuat untuk satuan lama
- `verifikasiItemBiaya`: ---------- Verifikasi dan hapus (Pemilik/Superadmin) ----------
- `verifikasiItemBiaya`: Verifikasi langsung oleh Pemilik/Superadmin untuk item yang menunggu tanpa pengajuan (item impor yang perlu dicek) atau item yang pengajuannya sudah ditolak. Item dengan pengajuan menunggu diputuskan dari halaman Persetujuan.
- `hapusItemBiaya`: Hapus item yang belum pernah dipakai baris anggaran (yang sudah dipakai cukup dinonaktifkan).

## src/lib/aksi/kategoriAnggaran.ts

- `MODUL`: Aksi kategori anggaran proyek dan pemetaan akun beban (D5 §3.4, §6.2), hak `kategori-anggaran.ubah` (DESAIN H2). Kategori dan pemetaan global untuk semua perusahaan, jadi log tanpa perusahaan. Halaman pemakainya /pengaturan/kategori-anggaran dibuat paket halaman proyek; aksi di sini tidak me-redirect.
- `namaBentrok`: P2002 pada namaKunci: nama kategori sudah dipakai (balapan antara pemeriksaan dan tulis).
- `ubahKategoriAnggaran`: Ganti nama (kategori bawaan juga boleh); keunikan dicek ulang.
- `hapusKategoriAnggaran`: Hapus kategori yang bukan bawaan dan tidak dipakai baris anggaran maupun item Katalog Biaya; pemetaannya ikut terhapus (Cascade).
- `hapusKategoriAnggaran`: baris anggaran ditambahkan di antara pemeriksaan dan hapus (FK Restrict)
- `simpanPemetaanKategori`: Pemetaan akun beban ke kategori (D5 §3.4): isian `kategori_{akunId}` = id kategori, atau kosong untuk menghapus pemetaan (akun mengikuti pemetaan induknya). Hanya akun yang isiannya dikirim yang diproses. Akun harus berjenis BEBAN (rinci maupun kelompok); akun Bagi Hasil Mitra Proyek ditolak. Semua perubahan dalam satu transaksi dengan kunci advisory, dan log UBAH_PEMETAAN hanya bila ada yang berubah.
- `simpanPemetaanKategori`: akun milik perusahaan di luar AksesPerusahaan pengguna = tidak ditemukan (temuan tinjau T1 no. 1)
- `siapkanKategoriBawaan`: Tombol "Siapkan kategori bawaan": terapkanKategoriAnggaranBawaan, log BUAT bila ada yang dibuat.

## src/lib/aksi/penugasan.ts

- `PANJANG_PERAN`: Penugasan karyawan ke proyek (PenugasanProyek, brief integrasi 7.1). Karyawan perusahaan mana pun boleh ditugaskan ke proyek perusahaan mana pun: crew dicatat di perusahaan utama dan bekerja di event perusahaan lain lewat penugasan, biayanya ditagih antar perusahaan. Mengubah penugasan butuh hak tulis data induk Proyek; honor hanya boleh diisi pemegang sdm.tulis dan hanya tampil bagi pemegang sdm.lihat. Tidak ada jurnal.
- `galatUnik`: Pelanggaran kunci unik Prisma (karyawan, proyek, peran).
- `tambahPenugasan > proyek`: proyek perusahaan lain = tidak ditemukan (temuan tinjau T1 no. 1); karyawan perusahaan mana pun tetap boleh ditugaskan
- `tambahPenugasan > keterangan`: Nominal honor tidak dicatat: log modul proyek terbaca pemegang hak proyek tanpa sdm.lihat (temuan tinjau T1 no. 7)
- `hapusPenugasanFormulir`: Dipakai lewat .bind(null, proyekId, penugasanId); argumen useActionState diabaikan

## src/lib/aksi/proyek.ts

- `POLA_WARNA`: Tampilan proyek (D5 §3.1): warna lencana dan nama klien teks bebas. Tidak menjurnal. Hak data-induk.tulis. Halaman /proyek/[id] dibuat paket halaman proyek; formulirnya memakai ubahTampilanProyekFormulir dengan pesanSukses "Tampilan proyek disimpan".
- `ubahTampilanProyek > proyek`: proyek perusahaan lain = tidak ditemukan (temuan tinjau T1 no. 1)

## src/lib/catatanAnggaran.ts

- `PEMISAH`: Catatan baris anggaran hasil impor RAB dan penerapan rancangan memuat harga, misalnya "Volume 2 Unit, jual satuan Rp ..., NET satuan Rp ...". Bagi peran tanpa grade-event.kelola, potongan yang memuat harga dibuang di server sebelum dirender. Data di basis data tidak diubah, dan potongan yang tersembunyi disambung lagi saat baris itu disimpan.
- `RUMUS`: Rumus perkalian dari sel Excel, misalnya "=(3\*4\*250)+1000", biasanya hitungan harga dalam ribuan.
- `VOLUME`: Volume dan ukuran boleh berangka besar, asal tidak menyebut harga.
- `catatanTanpaHarga`: Catatan yang boleh dibaca peran tanpa NET; null bila tidak ada yang tersisa.
- `gabungCatatan`: Catatan yang disimpan saat peran tanpa NET mengubah baris: potongan harga yang tidak ia lihat tetap ada.

## src/lib/contohRab.ts

- `Basis`: Bacaan ContohRab untuk rancangan berbentuk tabel. Hasil pencariHarga memuat NET dan hanya dipakai di server; yang boleh ke peramban hanya saranBarang, yang isinya nama, satuan, ukuran, dan kategori.
- `pencariHarga`: NET untuk barang yang baru ditambahkan: dari acuan jenis event ini, lalu dari barang RAB lama bernama dan bersatuan sama. Beberapa RAB dengan nama yang sama menjadi rentang terendah, median, tertinggi.
- `saranBarang`: Nama barang yang pernah ada di RAB lama, satu per nama, tanpa harga. RAB sejenis didahulukan.

## src/lib/filterProyek.ts

- `FilterProyek`: Saringan proyek bersama lewat parameter "?proyek=" (D5 §6.3, §7.3), pengganti useProjectFilter/useProjectScope HKA. Berkas ini murni (hanya `import type`), jadi aman diimpor komponen klien FilterProyek maupun halaman server.

  - ""       = semua proyek (tanpa saringan)
  - "tanpa"  = dokumen tanpa proyek
  - lainnya  = id proyek

  Model tanpa kolom proyekId sendiri (faktur, penerimaan, retur) dibungkus pemanggil lewat relasi induknya, mis. `{ pesanan: whereFilterProyek(f) }`; saringan tidak dipasang sama sekali bila f === "". Bila relasi induknya opsional (mis. FakturPenjualan.pesananId), pakai whereFilterProyekLewat supaya dokumen tanpa induk ikut "Tanpa proyek".
- `STATUS_TERSEMBUNYI`: Status proyek yang tidak ditawarkan di pilihan (D5 §3.1), kecuali sedang terpilih.
- `POLA_ID`: Bentuk id yang diterima (cuid dan id buatan seed); nilai lain dianggap "semua" supaya parameter rusak tidak menyaring apa pun.
- `bacaFilterProyek`: Nilai "?proyek=" dari searchParams halaman. Larik memakai nilai pertama; nilai kosong atau tidak sah = "" (semua).
- `whereFilterProyek`: Penyaring Prisma: {} untuk semua, { proyekId: null } untuk tanpa proyek, { proyekId } untuk satu proyek.
- `WhereLewat`: Penyaring lewat relasi induk yang opsional (tinjauan P15 butir 10B). "Tanpa proyek" mencakup dokumen tanpa induk (`kolomFk` null) dan dokumen yang induknya tanpa proyek; satu proyek = induknya berproyek itu. Contoh: `whereFilterProyekLewat("pesanan", "pesananId", f)`.
- `proyekBawaan`: Proyek bawaan formulir baru dari "?proyek=" (setara defaultProject HKA): id bila parameternya id proyek, null untuk "" dan "tanpa". Bila `pilihan` diberikan (mis. hasil daftarProyekAktif(db, lingkup.perusahaanId)), id hanya dipakai bila ada di pilihan itu, jadi proyek perusahaan lain, diarsipkan, atau batal tidak pernah terpilih otomatis.
- `filterProyekSah`: Id proyek yang sudah tidak ada dianggap "semua" (perilaku HKA). "" dan "tanpa" dikembalikan apa adanya.
- `opsiFilterProyek`: Proyek yang ditawarkan FilterProyek: semua kecuali yang diarsipkan atau batal, ditambah proyek yang sedang terpilih walau statusnya tersembunyi. Urutan masukan dipertahankan.

## src/lib/gradeEvent.ts

- `KODE_GRADE`: Grade event (permintaan Andrew 14 Des 2026): proyek diberi grade A sampai D, tiap grade punya margin yang dicari. Berkas ini murni (tanpa basis data): daftar grade, pembaca isian margin, dan rumus harga jual usulan. Tabelnya GradeEvent dan GradeProyek (migrasi 20261214090000_grade_event); halaman dan aksinya hanya untuk pemegang grade-event.kelola (Superadmin dan Pemilik, HAK_TERTINGGI_SAJA).

  Margin dihitung dari harga jual: hargaJual = biaya / (1 - margin/100), dibulatkan ke rupiah bulat (setengah ke atas). Biaya 1.000.000 dengan margin 20% menjadi 1.250.000, laba kotornya 250.000 (20% dari harga jual). Fitur ini hanya memberi usulan: tidak ada faktur, penawaran, nilaiKontrak, atau dokumen lain yang diubah.
- `MARGIN_AWAL`: Nilai awal acuan, sama dengan isi migrasi; Superadmin dan Pemilik bebas mengubahnya di Pengaturan › Grade Event.
- `pastikanMarginSah`: Melempar galat bila margin di luar 0 sampai kurang dari 100 atau lebih dari dua desimal.
- `bacaMargin`: Membaca margin dari isian formulir. Boleh koma atau titik desimal dan tanda % di belakang ("20", "33,33", "7.5%"). Ditolak: kosong, negatif, bukan angka, 100 ke atas, dan lebih dari dua desimal.
- `hitungHargaJualUsulan`: Harga jual usulan dari biaya dan margin (persen dari harga jual). Harga jual dibulatkan ke rupiah bulat setengah ke atas; laba kotor = harga jual dikurangi biaya (dua desimal, karena biaya anggaran boleh bersen).
- `hitungHargaJualUsulan > hargaJual`: biaya × 100 / (100 - margin): sama dengan biaya / (1 - margin/100) tanpa pecahan berulang di penyebut
- `teksMargin`: Margin untuk tampilan, mis. "20%" atau "33,33%".
- `isianMargin`: Nilai isian formulir untuk margin (koma desimal), mis. "12,5".

## src/lib/hitunganModulProyek.ts

- `Klien`: Hitungan pekerjaan per modul di daftar proyek (D5 §3.3). Bukan "use server". Setiap penghitung satu kueri GROUP BY per proyek untuk semua proyek di halaman; proyek tanpa item mendapat { total: 0, terbuka: 0 }. Kolom hanya tampil dan dihitung bila pengguna memegang hak lihat modulnya (dipilih pemanggil lewat `hak`).

  `tautan` menuju halaman modul yang membaca "?proyek=" (bacaFilterProyek). Halaman konten, kampanye, dan tugas desain belum ada, jadi tautannya null sampai paket halamannya memasang (sel tampil tanpa tautan).
- `PENGHITUNG_MODUL_PROYEK > hitung`: terbuka = masih draf dan status komersial draf atau terkirim (HKA draft/sent)
- `PENGHITUNG_MODUL_PROYEK > hitung`: terbuka = belum disetujui atau belum lunas (HKA draft/sent/overdue)
- `PENGHITUNG_MODUL_PROYEK > hitung`: penerimaan Produksia langsung disetujui, jadi tidak ada yang terbuka (D5 §3.3)
- `PENGHITUNG_MODUL_PROYEK > hitung`: belum diarsipkan; terbuka = belum terbit
- `PENGHITUNG_MODUL_PROYEK > hitung`: belum diarsipkan; terbuka = direncanakan, aktif, atau dijeda
- `PENGHITUNG_MODUL_PROYEK > hitung`: belum diarsipkan; terbuka = belum selesai
- `penghitungTerlihat`: Penghitung yang boleh dipakai pengguna dengan `punya(hak)`.
- `hitungModulProyek`: Hitungan semua penghitung terpilih untuk proyekIds: proyekId -> kunci modul -> hitungan. Penghitung dijalankan berurutan supaya aman dipakai dengan tx interaktif.

## src/lib/katalog.ts

- `Klien`: Katalog harga untuk penyusunan proposal dan dokumen penjualan. Katalog memakai data induk yang sudah ada: kategori = KelompokBarang (pohon induk-anak, dipakai dua tingkat: kategori dan subkategori), item = Barang (nama, deskripsi, satuan, harga jual, pemilik perusahaan). Kolom tambahan katalog ada di Barang (satuan durasi, aktif, urutan, sumber, harga belum ditetapkan) dan dua model di blok akhir skema: KomponenPaketBarang dan RiwayatHargaBarang. Harga di dokumen disalin ke baris saat dipilih, jadi perubahan harga katalog tidak pernah menyentuh dokumen yang sudah tersimpan.
- `AWALAN_KODE_KATALOG`: Kode Barang yang dibuat katalog: KTL-00001 dan seterusnya.
- `teksKatalog`: Teks satu baris: dirapikan, kosong jadi null, terlalu panjang ditolak.
- `hargaPaket`: Harga paket = jumlah (harga komponen × jumlah komponen), dibulatkan ke sen.
- `catatPerubahanHarga`: Catat perubahan harga jual ke RiwayatHargaBarang dan LogAktivitas, di transaksi yang sama dengan perubahannya. Tidak mencatat apa pun bila harganya sama.
- `hitungUlangHargaPaket`: Hitung ulang harga jual paket dari komponennya, simpan bila berubah, dan catat riwayatnya. Paket tanpa komponen dibiarkan. Mengembalikan harga baru (null bila bukan paket).
- `perbaruiPaketPemakai`: Sesudah harga satu barang berubah: hitung ulang semua paket yang memakainya sebagai komponen.
- `kodeKatalogBerikutnya`: Kode KTL berikutnya. Dipanggil di transaksi yang memegang kunci advisory katalog (kunciKatalog).
- `pastikanPaketAktifBersih`: Paket aktif (bukan titipan) tidak boleh memuat komponen titipan klien atau nonaktif, karena paketnya tetap dijual dan harganya ikut menghitung komponen itu (tinjauan akhir no. 4). Dipanggil SESUDAH penulisan, di transaksi yang memegang kunciKatalog, dengan saringan paket atau komponen yang baru diubah; galat membatalkan transaksinya. `itemId` = item yang sedang diubah, supaya pesannya menyebut sisi yang benar.
- `kunciKatalog`: Kunci advisory transaksi untuk penulisan katalog (kode baru, urutan, komponen paket) supaya tidak saling balap.
- `datarkanKategori`: Urutkan kategori jadi daftar datar berlabel ("Golf › Perlengkapan Golf") dengan induk sebelum anaknya. Kategori yang induknya tidak ada di daftar diperlakukan sebagai akar. Tingkat ketiga dan seterusnya tetap tampil di bawah induknya (data lama), walau formulir katalog hanya membuat dua tingkat.
- `muatPilihanFormulirKatalog`: Pilihan formulir item katalog: kategori aktif berlabel (plus kategori item sekarang walau nonaktif) dan calon komponen paket (item aktif bukan paket, perusahaan boleh diakses, tanpa item yang sedang diubah).

## src/lib/katalogBaris.ts

- `SATUAN_KATALOG`: Pengisian baris dokumen penjualan dari katalog harga (aman untuk komponen klien, tanpa basis data). Dipakai EditorBarisPenjualan dan diuji skrip/uji-katalog.ts. Semua yang diisi hanya isian awal: pengguna tetap bisa mengubahnya di baris, dan harga yang sudah tersimpan di dokumen tidak pernah mengikuti katalog lagi.
- `SATUAN_KATALOG`: Pilihan satuan dan satuan durasi yang ditawarkan formulir katalog (isian tetap bebas).
- `ItemKatalogBaris > aktif`: false = item nonaktif yang hanya ikut karena sudah ada di dokumen (halaman ubah)
- `ItemKatalogBaris > komponen`: komponen paket (kosong = bukan paket)
- `IsianBarisKatalog`: Bagian baris yang diisi dari katalog (subset BarisEditor).
- `deskripsiBawaan`: Deskripsi bawaan item: deskripsi katalog, atau daftar komponen untuk paket tanpa deskripsi.
- `isiDariKatalog`: Isian baris saat item katalog dipilih. Isian yang masih sama dengan bawaan item sebelumnya (atau kosong) diganti bawaan item baru; isian yang sudah diketik pengguna dibiarkan. Harga selalu diganti harga katalog saat ini.
- `kategoriTurunan`: id kategori dan semua turunannya (urutan mengikuti `kategori`, yang sudah didatarkan induk sebelum anak).
- `itemKategori`: Item aktif satu kategori (tanpa turunan) menurut urutan katalog lalu nama.
- `barisDariKategori`: Baris untuk "tambah satu kategori sekaligus": item aktif kategori itu lalu subkategorinya berurutan, semuanya berseksi nama kategori yang dipilih. Komponen paket yang paketnya ikut ditambahkan dilewati supaya nilainya tidak terhitung dua kali.

## src/lib/katalogBiaya.ts

- `Klien`: Katalog Biaya: item biaya baku (nama, satuan, harga paten) yang dipilih lewat Kategori lalu Item. Global untuk semua perusahaan seperti KategoriAnggaran, dan sengaja tidak terikat anggaran: Baris Anggaran proyek memakainya sekarang, Kas Keluar atau kasbon nanti membaca katalog yang sama lewat muatPilihanKatalogBiaya. Pemakai menyimpan salinan nama, satuan, dan harga saat item dipilih, jadi perubahan harga di katalog tidak mengubah dokumen lama.

  Aturan ubah (maker-checker, sama dengan Harga Minimum di src/lib/pengajuanPerubahan.ts): Pemilik dan Superadmin mengubah harga dan memverifikasi item langsung; peran lain (Admin) mengajukan harga baru (HARGA_ITEM_BIAYA) dan item barunya menunggu verifikasi (ITEM_BIAYA_BARU) sampai Pemilik menyetujui. Tiap perubahan harga yang berlaku tercatat di RiwayatHargaItemBiaya. Nama, satuan, dan status aktif mengikuti pola yang sama (NAMA_, SATUAN_, AKTIF_ITEM_BIAYA).

  Harga 0 boleh, tetapi item seperti itu ditandai "Perlu dicek" di katalog, pilihan item, dan baris anggaran, dan Pemilik serta Superadmin mendapat notifikasi berkunci per item (sinkronTandaHargaNol) yang dihapus lagi begitu harganya di atas 0. Berkas ini bukan "use server"; aksinya di src/lib/aksi/katalogBiaya.ts.
- `BATAS_HARGA_ITEM`: Batas harga satuan dan jumlah (sama dengan batas uang anggaran proyek, Rp 10 triliun).
- `LABEL_HARGA_NOL`: Label tanda untuk item atau baris berharga 0.
- `hargaNol`: Benar bila harga (Desimal, teks, atau angka) sama dengan 0.
- `SATUAN_BAKU`: Satuan baku yang disarankan di formulir (KONTRAK-KATALOG.md); satuan lain tetap boleh.
- `bacaNamaItem`: Nama item dari isian: dirapikan, 1-150 karakter.
- `bacaSatuanItem`: Satuan dari isian: dirapikan, huruf kecil, 1-20 karakter.
- `bacaHargaItem`: Harga satuan dari isian: angka 2 desimal, tidak negatif (0 boleh), paling besar Rp 10 triliun.
- `sasaranItem`: Ringkasan item untuk sasaran pengajuan dan log: "Sewa sound 5000 watt (per paket)".
- `PilihanItemBiaya`: Bentuk item di pilihan formulir: harga sebagai teks supaya bisa dikirim ke komponen klien tanpa kehilangan presisi.
- `muatPilihanKatalogBiaya`: Data pilihan Kategori lalu Item untuk formulir pemakai katalog, dimuat SEKALI di server lalu disaring di klien tanpa permintaan baru per pilihan. Hanya item aktif yang sudah terverifikasi. `tambahanIds` = item yang tetap perlu dikenali formulir walau sudah nonaktif (mis. item baris yang sedang diubah).
- `kunciItemBiaya`: Kunci baris item (FOR UPDATE) lalu baca harga dan statusnya; null bila item sudah dihapus.
- `catatRiwayatHargaItem`: Mencatat satu baris riwayat harga (harga pertama: hargaLama null).
- `terapkanPengajuanItemBiaya`: Menerapkan pengajuan Katalog Biaya yang disetujui (dipanggil terapkanPengajuanPerubahan di transaksi persetujuan). Item dikunci dulu, lalu nilainya dibandingkan dengan potret saat diajukan. Bila sudah berubah (Pemilik mengubah langsung, atau pengajuan lain disetujui lebih dulu), persetujuan ditolak supaya potret usang tidak menimpa nilai terbaru; Pemilik menolak pengajuan itu dan pengaju mengajukan ulang.
- `terapkanPengajuanItemBiaya`: ITEM_BIAYA_BARU: item masih menunggu dan harganya masih sama dengan yang diajukan
- `tandaiItemBaruDitolak`: Sesudah pengajuan item baru ditolak: item yang masih menunggu ditandai DITOLAK (tidak muncul di pilihan).
- `teksAktif`: "aktif" atau "nonaktif": nilai teks status aktif di pengajuan AKTIF_ITEM_BIAYA.
- `pastikanTanpaPengajuanHarga`: Satuan menentukan arti harga, jadi satuan tidak boleh berganti selama pengajuan harga atau verifikasi item baru (yang dibuat untuk satuan lama) masih menunggu. Dipakai ubah langsung, pengajuan satuan, dan persetujuannya.
- `kunciNotifikasiHargaNol`: Kunci notifikasi harga 0 per item (unik per penerima, jadi tidak terkirim dua kali).
- `sinkronTandaHargaNol`: Menyelaraskan tanda harga 0 satu item dengan notifikasinya. Item berharga 0 yang tidak ditolak: Pemilik dan Superadmin (pemegang perubahan-owner.setujui) mendapat notifikasi "Item katalog berharga 0 perlu dicek: \<nama>", sekali per penerima; judulnya ikut nama terbaru. Harga di atas 0, item ditolak, atau item terhapus: notifikasinya dihapus. Dipanggil setiap kali harga atau nama item berubah (tambah, impor, ubah langsung, persetujuan, hapus).

## src/lib/kategoriAnggaran.ts

- `Klien`: Kategori anggaran proyek (D5 §2.6, §3.4): kategori bawaan HKA, normalisasi nama (padanan _canon HKA), cari atau buat kategori, pemetaan akun beban bawaan, dan resolusi akun ke kategori (pemetaan terdekat ke atas pohon akun menang). Kategori dan pemetaannya global untuk semua perusahaan karena bagan akun bersama. Bukan "use server".
- `KATEGORI_BAWAAN`: Sembilan kategori HKA (D5 §2.6) beserta kode akun beban yang dipetakan bawaan.
- `URUTAN_KATEGORI_LAINNYA`: Urutan kategori bawaan "Lainnya" (cadangan kategori baris impor tanpa bagian dan tanpa akun beban barang).
- `URUTAN_KATEGORI_BUATAN`: Urutan kategori buatan pengguna atau impor.
- `rapikanNama`: Spasi dirapikan: potongan tanpa spasi kosong digabung satu spasi (D5 §3.4).
- `kunciNama`: Kunci unik tanpa beda huruf besar (pengganti _canon HKA).
- `bacaNamaKategori`: Nama kategori dari isian formulir: dirapikan, 1-60 karakter.
- `cariAtauBuatKategori`: Kategori dengan kunci nama yang sama, atau kategori baru (urutan 1000) bila belum ada. Ejaan kategori yang sudah ada selalu menang ("venue" memakai "Venue"). Dua panggilan serentak dengan nama sama tetap menghasilkan satu kategori (unik namaKunci + skipDuplicates). `baru` = kategori dibuat panggilan ini.
- `alasanLewatiPemetaanBawaan`: Alasan akun berkode bawaan tidak diberi pemetaan bawaan, atau null bila cocok. Akun harus berjenis BEBAN, kelompok atau rinci sama dengan bagan standar, DAN namanya (dirapikan, tanpa beda huruf besar) sama dengan bagan standar, karena kode standar bisa sudah dipakai akun buatan pengguna dengan arti lain (tinjauan P34 R4).
- `terapkanKategoriAnggaranBawaan`: Menerapkan kategori bawaan dan pemetaan akunnya (D5 §3.4), idempoten. Kategori bawaan dikenali dari tanda `bawaan` dan urutannya, jadi kategori bawaan yang sudah diganti nama tidak dibuat ulang; kategori buatan pengguna yang namanya sama dengan kategori bawaan dijadikan kategori bawaan itu.

  Pemetaan bawaan hanya dibuat untuk kategori bawaan yang baru dibuat (atau baru dijadikan bawaan) di panggilan ini (tinjauan P34 S2). Pemetaan yang sengaja dikosongkan pengguna sesudah kategori ada tidak pernah dibuat ulang oleh "Terapkan ke sistem", "Siapkan kategori bawaan", atau sinkron. Ini menyimpang dari kalimat D5 §3.4 ("akun yang belum punya pemetaan"). Pemetaan juga hanya untuk akun yang lolos alasanLewatiPemetaanBawaan, dan pemetaan buatan pengguna tidak pernah ditimpa.

  `akunBaru` (tinjauan P36 S1): id akun yang baru dibuat terapkanBaganAkunStandar di panggilan yang sama. Akun itu tetap diberi pemetaan bawaan walaupun kategorinya sudah ada (misalnya 5-1500 dan 5-1600 sesudah "Siapkan kategori bawaan" dijalankan lebih dulu). Akun yang baru lahir tidak mungkin sudah dikosongkan pengguna, jadi keputusan S2 tetap terjaga.
- `terapkanKategoriAnggaranBawaan > perluPemetaan`: kategori yang baru dibuat memetakan semua akun berkodenya; kategori lama hanya memetakan akun yang baru dibuat
- `pemetaanBawaanDilewati`: Akun berkode pemetaan bawaan yang tidak punya pemetaan dan tidak lolos alasanLewatiPemetaanBawaan: daftar periksa manual di halaman Kategori Anggaran Proyek dan sesudah deploy (CATATAN-DEPLOY). Akun yang dikosongkan pengguna dengan sengaja tetapi lolos aturan tidak dicantumkan.
- `kategoriLainnya`: Kategori bawaan "Lainnya" (dikenali dari urutannya, jadi tetap ditemukan sesudah diganti nama), dibuat bila belum ada.
- `MAKS_TINGKAT`: Batas tingkat penelusuran induk akun (pengaman siklus, D5 §3.4).
- `penentuKategori`: Penentu kategori satu akun dari peta induk dan pemetaan langsung (murni): mulai dari akun itu, naik ke induk, pemetaan pertama menang; berhenti pada siklus atau sesudah 20 tingkat; tanpa pemetaan = null ("Belum dikategorikan").
- `muatPetaKategori`: Peta akun ke kategori anggaran dan nama kategori (D5 §6.3), dimuat sekali per permintaan.
- `muatPetaKategori > akun`: berurutan: klien bisa berupa transaksi interaktif, yang tidak boleh menjalankan kueri bersamaan

## src/lib/proyek.ts

- `Klien`: Proyek/event sebagai dimensi transaksi: pesanan (penjualan & pembelian) menyimpan proyekId dan mewariskannya ke semua jurnal otomatisnya; jurnal manual/kas bisa memilih proyek. Dari situ dihitung Laba Rugi per event dan Rekonsiliasi Event (LPJ): proposal/kontrak → pesanan → faktur/DP → kas masuk, anggaran biaya → pembelian/beban → kas keluar, laba/rugi event.
- `bacaProyekId`: Membaca proyekId opsional dari formulir dan memastikan proyeknya ada. `perusahaanId` diisi (dokumen akar berperusahaan): proyek harus milik perusahaan itu (D1 §3.4). Tanpa argumen ketiga = perilaku lama (dipakai PJ/BR).
- `bacaProyekId > ada`: proyek perusahaan yang tidak boleh diakses diperlakukan sama dengan proyek yang tidak ada (temuan tinjau T1 no. 1)
- `daftarProyekAktif`: Daftar proyek untuk pilihan formulir: yang batal dan diarsipkan disembunyikan (D5 §3.1). `perusahaanId` diisi: hanya proyek perusahaan itu. Kosong: semua perusahaan yang boleh diakses pengguna.
- `daftarProyekAktif > where`: tanpa perusahaanId: semua perusahaan yang boleh diakses pengguna (temuan tinjau T1 no. 1)
- `SUMBER_BEBAN_LAIN`: Sumber jurnal yang bebannya tampil sebagai "beban lain" di LPJ: jurnal manual dan kas, ditambah biaya event yang ditagihkan perusahaan lain (ANTAR_PERUSAHAAN, D1 §8.2), jurnal dokumen mitra (MITRA_PROYEK, D5 §8 no. 9), dan Alokasi Biaya Proyek (ALOKASI_PROYEK, tahap 3).
- `ringkasanProyek`: Semua angka LPJ satu proyek, langsung dari dokumen & jurnal yang bertanda proyek itu.
- `ringkasanProyek`: dimensi proyek per baris (tahap 3): jurnal yang punya minimal satu baris proyek ini, dengan semua barisnya
- `ringkasanProyek > kumpul`: Laba rugi event dari baris jurnal bertanda proyek. Baris proyek lain dan baris tanpa proyek di jurnal yang sama tidak dihitung.
- `ringkasanProyek > bersih`: Kas Keluar yang dibagi ke beberapa proyek: satu baris kas tanpa proyek (supaya tetap cocok dengan satu mutasi bank di rekonsiliasi), jadi kas proyek ini = selisih baris lawan milik proyek ini (KEBIJAKAN-AKUNTANSI.md).
- `daftarRingkasanProyek`: Ringkasan singkat semua proyek untuk daftar LPJ. `perusahaanId` diisi: hanya proyek perusahaan itu.
- `STATUS_PROYEK`: ---------- Status dan tampilan proyek (D5 §3.1) ----------
- `WARNA_PROYEK`: Delapan warna proyek HKA (PROJECT_COLORS); kosong = abu-abu bawaan #71717a.
- `validasiProyek`: Validasi khusus proyek untuk data hasil bacaData data induk (D5 §3.1). Bidang yang tidak ada (undefined) tidak diperiksa, jadi pembuatan tanpa status tetap memakai bawaan skema BERJALAN.
- `labelKlienProyek`: Klien yang ditampilkan: pelanggan terdaftar, kalau tidak ada nama klien bebas proyek.

## src/lib/sinkron.ts

- `Perbandingan`: Pemeriksaan sinkronisasi buku besar ↔ dokumen/stok. Dipakai kartu Integritas di beranda dan skrip regresi `skrip/uji-sinkron.ts`. Setiap selisih ≠ 0 berarti ada jalur yang tidak menjurnal (atau menjurnal dua kali), harus diperlakukan sebagai bug.

  Semua angka dijumlahkan di PostgreSQL (aggregate / SUM) sehingga biayanya tetap kecil berapa pun banyaknya dokumen; tidak ada baris yang dimuat ke memori.

  opsi.perusahaanId (D1 §4.9) membatasi pemeriksaan ke satu perusahaan: jurnal menurut Jurnal.perusahaanId, dokumen menurut perusahaanId-nya, dan stok menurut pemilik barang (K3: barang stok milik tepat satu perusahaan, jadi stok, peminjaman, dan kerusakannya ikut perusahaan itu). Tanpa perusahaanId semua kueri sama persis dengan sebelumnya.
- `HasilSinkron > hutangMitra`: Hutang Mitra Proyek = Σ talangan DISETUJUI − Σ pengembalian modal DISETUJUI (D5 §4.4); tanpa akun sah, buku besar = 0
- `TOLERANSI`: pembulatan harga rata-rata ke 2 desimal
- `periksaSinkron`: Σ stok × harga pokok rata-rata (hanya BARANG)
- `periksaSinkron`: Peminjaman Barang tidak mengurangi StokBarang (KEBIJAKAN-AKUNTANSI 8c): barang yang dipinjam sudah termasuk di nilai stok di atas, jadi tidak ditambahkan balik di sini. Laporan Kerusakan Barang: sama alasannya dengan Peminjaman Barang di atas, tapi tanpa "jumlahKembali" (tidak ada alur kembali, begitu disetujui, dianggap rusak permanen selamanya sampai ditautkan).
- `periksaSinkron`: Hanya dokumen yang sudah DISETUJUI (jurnalnya ada di buku besar); draf & yang menunggu persetujuan dikecualikan supaya angka dokumen selalu sama dengan saldo buku besar. Lihat src/lib/persetujuan.ts.
- `periksaSinkron`: Σ per baris pesanan pembelian: (BARANG diterima − sudah difaktur) × harga pesanan (negatif bila faktur mendahului TB)
- `periksaSinkron`: Σ (BARANG dikirim − sudah difaktur) × harga pokok saat kirim
- `periksaSinkron`: D5 §4.4: dokumen mitra yang sudah disetujui (jurnalnya ada); akun Hutang Mitra Proyek dari pemetaan tambahan atau 2-1700
- `periksaSinkron > akunPersediaan`: saldo tiap akun pembanding dalam satu groupBy (bukan satu kueri per akun)
- `periksaSinkron > sisaPiutang`: Piutang: Σ (total faktur − uang muka dipakai) − Σ (penerimaan + potongan pajak) − Σ retur
- `periksaSinkron > sisaHutang`: Hutang: Σ total faktur − Σ (pembayaran + potongan pajak) − Σ retur
- `periksaSinkron > dokumenMitra`: Akun peran belum ada atau tidak sah (jenis salah, akun kelompok): buku besar dianggap 0, jadi dokumen mitra disetujui yang masih bersaldo tetap terlihat selisih (tinjauan P33 R1). Tanpa dokumen bersaldo hasilnya 0 = 0.
- `KodeKonsumsiSj`: ---------- Catatan konsumsi surat jalan (tinjauan perbaikan P27 R4) ----------
- `periksaKonsumsiSj`: Invarian catatan konsumsi surat jalan (KonsumsiSuratJalan). Kerusakan di sini tidak terlihat periksaSinkron, karena dokumen dan buku besar sama-sama mencatat transit. Semua harus 0:

  1. baris faktur tercatat (konsumsiSjTercatat) yang nilaiTransit-nya beda dari jumlah nilai catatannya;
  2. baris SJ yang jumlah catatan konsumsinya melebihi jumlahDifaktur-nya;
  3. baris SJ atau baris pesanan penjualan dengan jumlahDifaktur di luar 0..jumlah (dijaga CHECK sejak migrasi 20261112100000_batas_jumlah_difaktur, tetap dihitung untuk berjaga-jaga);
  4. catatan konsumsi pada faktur konsumsiSjTercatat = false (hapus faktur seperti itu membuang catatan lewat kaskade tanpa membalik SJ-nya). Hanya buatFaktur yang menulis catatan, selalu dengan penanda true.

  Tiap kode membawa sampai lima nomor dokumen (faktur, surat jalan, atau pesanan) sebagai petunjuk letaknya (tinjauan perbaikan P27 tahap 2 T6). Dihitung di PostgreSQL dalam satu kueri, tanpa memuat baris ke memori.
- `KodeKonsistensi`: ---------- Konsistensi perusahaan (D1 §4.9) ----------
- `nm`: Nama tabel atau kolom bertanda kutip. Hanya untuk konstanta di berkas ini, tidak pernah untuk masukan pengguna.
- `bedaInduk`: Baris tabel `t` yang perusahaannya berbeda dengan induk lewat kolom `fk` (induk `ti`, kolom perusahaan `kp` di induk).
- `DOKUMEN_BERJURNAL`: Dokumen berjurnal: perusahaan dokumen = perusahaan jurnalnya.
- `ANAK_INDUK`: Dokumen turunan [tabel, kolom induk, tabel induk]. PJ dan BR dibandingkan dengan penyesuaian yang ditautkan.
- `ANAK_INDUK`: CRM (D4 §3.13 butir 4): tahap, tindak lanjut, dan penawaran berlead satu perusahaan dengan lead
- `ANAK_INDUK`: kerja tim (D6 §3.0 butir 5): tugas desain mewarisi konten atau kampanyenya
- `AKUN_KEPALA`: Akun di kepala dokumen [tabel, kolom akun] (tinjauan P14 R4). Dokumen berjurnal sudah tertangkap AKUN_JURNAL, tetapi draf yang belum disetujui belum punya jurnal. Akun bersama (perusahaanId null) selalu boleh.
- `DOKUMEN_BERGUDANG`: Dokumen bergudang [tabel, kolom gudang].
- `DATA_BERPROYEK`: Data berproyek. Peminjaman dan laporan kerusakan sengaja tidak ikut (catatan B D1 §3.3).
- `BARIS_BERBARANG`: Tabel baris ber-barangId [tabel baris, kolom kepala, tabel kepala].
- `TABEL_ENTITAS_BERKAS`: Tabel entitas tiap `Berkas.jenisEntitas` (registri JENIS_LAMPIRAN di berkas.ts). Lampiran mewarisi perusahaan entitasnya. Disalin di sini supaya berkas ini tetap bebas sesi; uji-laporan-perusahaan memastikan setiap jenis lampiran punya tabel di peta ini.
- `aturanKonsistensi > hitung`: TutupBuku.jurnalId selalu JU-TUTUP utama (P12); jurnal penutup perusahaan lain ada di TutupBukuPerusahaan
- `aturanKonsistensi > hitung`: anggaran proyek (KONTRAK-TAMBAHAN P34): dokumen sumber impor anggaran satu perusahaan dengan proyek barisnya
- `aturanKonsistensi > hitung`: konsumsi SJ: faktur dan surat jalan yang dikonsumsinya harus satu perusahaan (perbaikan tinjauan P27)
- `aturanKonsistensi > hitung`: dimensi proyek per baris jurnal (tahap 3): proyek baris wajib milik perusahaan jurnalnya
- `aturanKonsistensi > hitung`: kreatif iklan (KONTRAK-TAMBAHAN P41): berkas kreatif milik perusahaan kampanye iklannya
- `aturanKonsistensi > kode`: kontrak P30: kop dokumen milik perusahaan dokumen (D3 §3.1), gambar kop terlampir ke kopnya sendiri
- `periksaKonsistensiPerusahaan`: Pemeriksaan konsistensi perusahaan untuk lingkup gabungan (D1 §4.9): menghitung data yang perusahaannya tidak cocok dengan jurnal, induk, akun, gudang, proyek, barang, karyawan, entitas lampiran, atau kop suratnya. Semua harus 0. Satu kueri berisi sub-kueri COUNT; tidak ada baris yang dimuat ke memori.
- `UMUR_SIMPANAN_KONSISTENSI`: Umur simpanan hasil konsistensi untuk beranda (tinjauan P14 S1).
- `UMUR_SIMPANAN_GAGAL`: Umur simpanan hasil yang gagal, supaya kueri berat yang gagal tidak diulang di setiap muat (tinjauan P16 R5).
- `periksaKonsistensiTersimpan`: periksaKonsistensiPerusahaan dengan simpanan memori per proses selama 60 detik, untuk kartu Integritas beranda gabungan (tinjauan P14 S1). Kueri ini memindai banyak tabel penuh, jadi tidak dijalankan di setiap muat beranda. Permintaan yang datang bersamaan berbagi satu kueri. Hasil gagal disimpan 20 detik saja, lalu dicoba lagi. Halaman integritas (P19) tetap memanggil periksaKonsistensiPerusahaan langsung.
- `lupakanKonsistensiTersimpan`: Mengosongkan simpanan periksaKonsistensiTersimpan (dipakai uji).

## src/lib/sinkronAnggaran.ts

- `Klien`: Sinkron anggaran proyek dari penawaran atau pesanan (D5 §3.6, padanan import/sync HKA): baris sumber, kunci baris "{nama}|{bagian}|{n}" huruf kecil, tanda isi dokumen (16 karakter awal SHA-1), kategori baris baru, penerapan sinkron di dalam transaksi pemanggil, dan status basi per dokumen. Bukan "use server"; hak diperiksa aksi.
- `beriKunci`: Kunci per baris: nama dan bagian huruf kecil, lalu urutan kemunculan pasangan itu (mulai 1).
- `tandaSumber`: Tanda isi dokumen sumber: 16 karakter awal SHA-1 dari pasangan [kunci, nilai 2 desimal] semua baris.
- `muatBarisSumber`: Dokumen sumber beserta barisnya (urut `urutan` lalu id), atau null bila tidak ada. Nama baris = `nama` atau nama barang; nilai penawaran = `subtotal`, pesanan = nilaiBaris (jumlah × frekuensi × harga).
- `kolomSumber`: Kolom sumber baris anggaran untuk satu jenis dokumen.
- `terapkanSinkronAnggaran`: Menerapkan sinkron satu dokumen sumber ke baris anggaran proyek (D5 §3.6 langkah 4 sampai 7) di transaksi pemanggil, yang sudah mengunci baris proyek. Baris anggaran yang cocok per kunci hanya diperbarui kolom sumbernya (rencana, uraian, kategori, vendor, dan catatan tidak disentuh); baris sumber tanpa pasangan menjadi baris baru berencana 0; baris anggaran tanpa pasangan ditandai `dihapusDariSumber` dan tetap dihitung.
- `terapkanSinkronAnggaran > namaBagian`: bagian dokumen boleh sampai 80 karakter; nama kategori paling panjang 60. Kategori dari bagian dicari atau dibuat urut kunci nama, supaya dua sinkron proyek berbeda yang sama-sama membuat kategori baru menunggu di indeks unik namaKunci dengan urutan yang sama dan tidak saling mengunci (tinjauan P34 S1)
- `kunciDokumenSumber`: Kunci dokumen sumber FOR SHARE (tinjauan P34 S1). Wajib menjadi perintah pertama transaksi sinkron, sebelum kunciBarisProyek: sisipan baris anggaran ber-sumberPenawaranId/sumberPesananId mengambil FOR KEY SHARE dokumen itu, jadi tanpa kunci di depan sinkron bisa saling mengunci dengan hapus dokumen (yang memegang dokumen lalu mengosongkan kolom sumber baris anggaran). FOR SHARE juga membuat sinkron bergiliran dengan ubah dokumen, sehingga isi yang dibaca tidak basi. Urutan seluruh jalur: dokumen sumber, Proyek, MitraProyek.
- `sinkronDokumenDalamTransaksi`: Isi transaksi sinkron satu dokumen sumber (D5 §3.6): kunci dokumen sumber, kunci baris proyek, baca ulang dokumen (isi dan pemiliknya bisa berubah sejak pemeriksaan di luar transaksi), lalu terapkanSinkronAnggaran. Dipisah dari aksi supaya uji serentak bisa menjalankannya dengan klien transaksi yang ditahan.
- `statusSinkronAnggaran`: Status sinkron per dokumen sumber yang punya baris anggaran di proyek ini (padanan _sync_state HKA). Kunci peta "{jenis}:{id}". `basi` = ada baris anggaran yang tandanya berbeda dari tanda dokumen sekarang. Tanpa baris impor = peta kosong. Dokumen yang sudah pindah ke proyek lain tidak dicantumkan, karena sinkronnya pasti ditolak "bukan milik proyek" (tinjauan P34 R1); baris anggarannya tetap ada dan tetap dihitung.

## src/lib/tabelRab.ts

- Berkas: Rancangan acuan event berbentuk tabel RAB: bagian berhuruf berisi barang satu per satu, lalu Management Fee dan PPN di bawahnya. Tipe dan hitungan murni tanpa Prisma, dipakai server dan komponen klien.

  Barang memperluas Butir (src/lib/acuanEvent.ts), jadi harga resmi, potret, dan penerapan memakai jalur yang sama. `jumlah` = qty x freq dan selalu ditulis server; kalau suatu saat tidak cocok (rancangan pernah disimpan kode lama yang hanya mengenal jumlah), yang dipakai `jumlah` lewat barisTabel. `pilih` selalu true: barang yang tidak perlu dihapus.

  harga, netIsi, jualLama, dan cek hanya untuk pemegang grade-event.kelola. Peran lain menerima barangUntukTim.
- `Barang > asal`: Isi baris saat diambil dari RAB contoh; null = ditambah belakangan.
- `Barang > jualLama`: Harga jual satuan di RAB contoh, hanya pembanding.
- `Barang > cek`: Catatan pemeriksaan dari RAB contoh, misalnya qty x freq yang tidak cocok.
- `BarangTim`: Barang tanpa satu pun angka harga.
- `HargaBarang`: Angka per barang yang hanya untuk Pemilik dan Superadmin.
- `IsiContohRab`: Isi satu ContohRab.isi, ditulis skrip/impor-contoh-rab.ts.
- `hurufBagian`: A, B, ... Z, AA, AB: huruf bagian mengikuti urutannya di tabel.
- `barisTabel`: Barang dari kolom butir. Bila jumlahnya tidak lagi sama dengan qty x freq, jumlah yang dipercaya.
- `susunTabel`: Tabel awal dari RAB contoh, atau satu bagian kosong. Qty dan freq disalin apa adanya.
- `barangUntukTim`: Barang untuk peran tanpa NET, disusun dari kolom yang boleh.
- `CariHarga`: Harga acuan untuk barang baru, dicari dari nama dan satuan yang sama persis.
- `KirimanBarang > salinDari`: Kunci barang asal bila baris ini hasil gandakan; harganya disalin server.
- `terimaTabel`: Isi tabel yang dikirim formulir menjadi barang tersimpan. Yang tidak ada di kiriman berarti dihapus. Harga acuan, harga jual lama, catatan pemeriksaan, dan isi asal selalu dari server; NET dari kiriman hanya dibaca bila `bolehNet`.
- `terimaTabel > urutan`: urutan simpanan mengikuti urutan bagian, lalu urutan di dalamnya
- `perluDicek`: Yang perlu diperiksa Pemilik: catatan dari RAB contoh dan barang yang isinya diganti sesudah NET-nya diambil.
- `KakiRab`: Bagian bawah RAB: Total, Management Fee, Sub total, PPN, Grand Total. Fee dan PPN dibulatkan ke rupiah.
- `hitungKaki > persen`: sen dan perseratus persen sebagai bilangan bulat, supaya 0,5 rupiah selalu naik dan sama di server dan peramban
- `IKUT_PESERTA`: ---------- Usulan qty menurut skala ----------
- `usulanSkala`: Usulan qty dan freq dari perbandingan skala contoh dan skala rancangan. Hanya barang yang jelas mengikuti peserta, hari, atau titik, dan dihitung dari qty contoh, jadi menerapkannya dua kali tidak melipatgandakan apa pun.
- `usulanSkala`: qty yang jauh di bawah jumlah peserta (piala, meja) tidak dianggap mengikuti peserta
- `belumAda`: Kebutuhan yang belum terwakili: tidak ada barang yang memuat dua kata pertama namanya.
