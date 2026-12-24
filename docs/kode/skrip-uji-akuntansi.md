# Catatan kode: skrip uji akuntansi

Skrip uji regresi untuk area pembukuan. Isinya skenario yang dijaga, angka harapan, dan alasan tiap pemeriksaan.

Berkas yang dibahas:

- `skrip/banding-laporan-proyek.ts`
- `skrip/periksa-target-laporan.ts`
- `skrip/uji-aset-tetap.ts`
- `skrip/uji-bagan-akun.ts`
- `skrip/uji-basis-kas.ts`
- `skrip/uji-buku-besar.ts`
- `skrip/uji-diskon.ts`
- `skrip/uji-jurnal-mitra.ts`
- `skrip/uji-jurnal-penjualan.ts`
- `skrip/uji-jurnal-perusahaan.ts`
- `skrip/uji-keuangan-proyek.ts`
- `skrip/uji-laporan-keuangan-proyek.ts`
- `skrip/uji-laporan-perusahaan.ts`
- `skrip/uji-mata-uang.ts`
- `skrip/uji-nilai-baris.ts`
- `skrip/uji-notifikasi.ts`
- `skrip/uji-pajak-tautan.ts`
- `skrip/uji-pajak.ts`
- `skrip/uji-pelepasan-aset.ts`
- `skrip/uji-pph-final.ts`
- `skrip/uji-pph21.ts`
- `skrip/uji-prive.ts`
- `skrip/uji-rekonsiliasi.ts`
- `skrip/uji-target-integrasi.ts`
- `skrip/uji-tutup-buku-perusahaan.ts`
- `skrip/uji-tutup-buku.ts`
- `skrip/uji-uang-muka.ts`

## skrip/banding-laporan-proyek.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil fungsi laporan di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `keluaran`: Potret angka semua laporan proyek dan neraca ke satu berkas JSON, untuk dibandingkan sebelum dan sesudah migrasi dimensi proyek per baris jurnal (tahap 3). Hanya memanggil fungsi laporan yang tanda tangannya sama di kedua versi kode, jadi skrip yang sama dijalankan di kode lama (membaca Jurnal.proyekId) dan kode baru (membaca BarisJurnal.proyekId), lalu kedua berkas dibandingkan dengan diff.

  Pakai: npx tsx skrip/banding-laporan-proyek.ts \<berkas-keluaran.json> Hanya membaca basis data dari DATABASE_URL.
- `rapikan`: Desimal jadi teks dua angka, tanggal jadi ISO, kunci objek diurutkan, supaya diff stabil.
- `rapikan > bernomor`: daftar dokumen/jurnal diurutkan menurut nomor supaya perbedaan urutan kueri tidak terbaca sebagai perbedaan angka

## skrip/periksa-target-laporan.ts

- Berkas: Mencocokkan angka Target & Forecast dengan laporan resmi di basis data yang sedang dipakai: laba bersih dengan Laba Rugi akrual, laba proyek dengan Laba Rugi per proyek, saldo kas dengan Arus Kas dan jumlah langsung dari jurnal. Hanya membaca. Pakai: npx tsx skrip/periksa-target-laporan.ts [tahun ...]
- `cocokkanForecast`: Forecast dihitung ulang seluruhnya di SQL, tanpa memakai fungsi aplikasi.

## skrip/uji-aset-tetap.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `jalankanAbaikanRedirect`: Regresi penyusutan bulanan. Berjalan di perusahaan uji sendiri (UJI_PERUSAHAAN) supaya aset seed di perusahaan utama tidak ikut menahan urutan periode. Periode dihitung dari hari ini, jadi uji tetap berlaku kapan pun dijalankan. Yang diuji: tanggal jurnal = hari terakhir periode, periode berurutan per aset, tolak periode sebelum perolehan, tolak periode sesudah periode berjalan, dan kunci tahun buku memakai tanggal periode (bukan hari ini).
- `geser`: Geser "YYYY-MM" sebanyak n bulan.
- `main > m0`: bulan perolehan aset uji
- `main > tahunTutup`: tahun buku yang ditutup sementara untuk uji kunci tahun
- `main`: Aset lama diperoleh Desember tahun yang ditutup. Kode lama memeriksa tahun hari ini, jadi jurnal ini lolos.
- `main`: aset lama tidak dipakai lagi (akan menahan urutan periode aset baru)
- `main`: di luar permintaan HTTP revalidatePath melempar lebih dulu, jadi yang diperiksa: proses tidak ditolak karena aset lambat

## skrip/uji-bagan-akun.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `main > cobaKode`: Denda & Bunga Pajak: akun rinci daun, tidak dipakai data contoh

## skrip/uji-basis-kas.ts

- `n`: Laba Rugi & Ringkasan Pendapatan basis kas: surplus kas operasi = arus kas operasi (metode langsung);

  ```text
  kas dari pelanggan (DP + pelunasan + kas masuk langsung) = pendapatan dialokasikan + PPN titipan;
  ```

  kas masuk langsung ke pendapatan & kas keluar ke beban terbaca; prive/aset tetap tidak ikut; periode kosong nol.

## skrip/uji-buku-besar.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `main > kasBalance`: ASET = debit normal
- `main > journalIds`: Hanya hapus jurnal yang dibuat SELAMA test ini (berdasarkan waktu), bukan berdasarkan keterangan, keterangan "Setoran modal"/"Setor tunai" juga dipakai data seed dan pernah bikin cleanup salah sasaran.

## skrip/uji-diskon.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `n`: Diskon faktur penjualan (kontra-pendapatan) & omzet bruto: faktur berdiskon → jurnal Dr Piutang (net) / Dr Diskon Penjualan / Cr Pendapatan (bruto); DPP = subtotal − diskon; retur atas faktur berdiskon membalik diskon prorata; omzet Pajak & SPT tetap bruto (sebelum diskon); diskon > subtotal ditolak; hapus dokumen membalik semuanya dan buku besar tetap sinkron.

## skrip/uji-jurnal-mitra.ts

- `main`: @ts-expect-error kunci: true hanya menerima tx dari db.$transaction, bukan klien db biasa
- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `K`: Uji jurnal dan persetujuan dokumen mitra proyek (P33, D5 §3.10, §3.11, §4.1 sampai §4.6):

  1. BERKAS talanganMitra dan pembayaranMitra; data seed: periksaSinkron memuat hutangMitra nol dan cocok.
  2. Talangan diposting lewat BERKAS.posting: jurnal JU-TLM bersumber MITRA_PROYEK, milik perusahaan proyek (bukan utama), bertanda proyek, Dr beban / Cr 2-1700; posting ulang, perusahaan dokumen beda dari proyek, mitra proyek lain, dan akun Bagi Hasil sebagai beban talangan ditolak.
  3. Alur persetujuan lewat aksi bersama: ajukan (notifikasi ke pemegang talangan-mitra.setujui, bukan pengaju), setujui (jurnal, notifikasi hasil bertautan halaman dokumen P37), tolak.
  4. Pembayaran MODAL sampai sisa modal, sisa yang dipesan draf, MODAL melebihi sisa ditolak saat disetujui (P-56), LABA ke 5-1700, hak setujui pembayaran (ADMIN ditolak).
  5. hutangMitra sinkron per perusahaan dan gabungan; jurnal manual ke akun hutang mitra membuat selisih (digulung balik); akun hutang mitra belum ada atau jenisnya salah memberi pesan yang menyebut cara memperbaikinya.
  6. hapusDokumen jenis mitra: talangan yang sudah dikembalikan sebagai modal ditolak, pembayaran lalu talangan dihapus dan jurnalnya dibalik, log HAPUS bermodul bagi-hasil, hak hapus (KASIR dan ADMIN ditolak).
  7. sisaModalMitra dengan kunci ditolak tsc dan runtime untuk klien db biasa (tinjauan P33 R2).
  8. Serentak (tinjauan P33 R3): setujui pengembalian modal berpapasan dengan hapus talangan dasarnya (dua urutan), dan dua pengembalian atas sisa yang sama disetujui bersamaan. Kunci baris mitra membuat tepat satu yang lolos.

  Data uji berawalan UJM, dibersihkan di awal dan akhir. periksaSinkron(db) seimbang dan sama di awal dan akhir.
- `aksi`: Pembantu uji serentak (pola uji-kunci-persetujuan, tinjauan P33 R3): `selagiTerkunci` memegang kunci di transaksi lain sampai `selagi` selesai, `tungguAntre` menunggu sampai n proses tertahan (langsung atau berantai) oleh pemegang.
- `bersihkan`: notifikasi dan log persetujuan atau hapus tetap ada sesudah dokumennya terhapus, jadi dicari lewat awalan nomor
- `main`: dokumen yang statusnya belum disetujui tidak dihitung invarian, jadi t1 dijadikan DISETUJUI seperti sesudah setujui
- `main`: tinjauan P33 R1: tanpa akun sah buku besar dianggap 0, jadi dokumen disetujui bersaldo 500.000 membuat selisih (sebelumnya kosong 0 = 0, sehingga kartu Integritas hijau tepat saat konfigurasi akun rusak)
- `main`: A. setujui MODAL 1.200.000 dan hapus talangan 500.000 yang menjadi dasarnya mengantre di kunci mitra, dua urutan
- `main`: dibungkus objek supaya selagiTerkunci tidak menunggu janji sebelum kunci dilepas
- `main`: B. dua pengembalian 1.000.000 atas sisa 1.500.000 disetujui bersamaan: tepat satu lolos

## skrip/uji-jurnal-penjualan.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `Tx`: P21: akuntansi dokumen penjualan (D2 §4).

  1. jurnal faktur dan retur tanpa fee dan frekuensi sama dengan rumus lama (baris, urutan, keterangan);
  2. fee > 0 menambah satu baris akun fee (pemetaan tambahan atau akun pendapatan bawaan); contoh D2 §4.1;
  3. akun fee yang bukan akun rinci Pendapatan atau berada di kelompok bukan omzet ditolak;
  4. frekuensi 3 menghasilkan nilai pendapatan tiga kali lipat (faktur dan retur);
  5. nomor cetak faktur dialokasikan saat posting persetujuan bila format aktif, tidak bila nonaktif atau manual, juga lewat setujuiDokumen sungguhan; P2002 nomor cetak diterjemahkan;
  6. basis kas membagi kas uang muka dan pelunasan ke akun fee secara proporsional;
  7. hapus faktur jalur id memulihkan sisa per baris pesanan dan baris SJ; hapus pesanan dan penawaran membuang rencana termin; hak hapus dan setujui;
  8. persetujuan bersamaan (tinjauan P21 butir 1): dua setujui atas faktur atau kas masuk yang sama menghasilkan satu jurnal dan satu nomor cetak, setujui dan tolak bersamaan berakhir konsisten, ajukan ganda tercatat sekali;
  9. basis kas memakai akun Pendapatan Penjualan untuk bagian fee bila pemetaan fee ditolak aturan jurnal faktur (bukan akun rinci Pendapatan, atau di kelompok Diskon Penjualan dan Pendapatan Lain-lain), lewat satu fungsi alasanAkunFeeTidakSah yang sama dengan akunFeeManajemen (tinjauan P21 butir 3 dan tinjauan perbaikan P21 butir 3);
  10. hapus dan setujui serentak atas faktur dan kas masuk yang sama (temuan sampingan perbaikan P21): hasilnya selalu konsisten, tidak ada jurnal tanpa dokumen.

  Bagian 1-6 dan 9 berjalan di transaksi yang selalu dibatalkan. Data bagian 5 (alur sungguhan), 7, 8, dan 10 dihapus di akhir, pemetaan tambahan fee uji dipulihkan, dan periksaSinkron(db) sama dengan sebelum uji.
- `dalamTransaksiBatal`: Menjalankan fn di transaksi yang selalu dibatalkan, lalu mengembalikan hasilnya.
- `barisJurnal`: Baris jurnal sebagai teks "kode|debit|kredit|keterangan" menurut urutan sisip.
- `bersihkan`: jurnal tanpa dokumen (mis. jurnal kedua dari persetujuan ganda bila bagian 8 gagal) tetap dibersihkan
- `main > feeAwal`: pemetaan tambahan fee yang mungkin sudah ada (mis. dibuat pemilik): disimpan lalu dipulihkan
- `main > feeNolPetaRusak`: fee 0 tidak membaca pemetaan fee sama sekali: pemetaan rusak pun tidak menggagalkan faktur lama
- `main > hasilPosting`: format nonaktif: tidak ada nomor
- `main > hasilPosting > lain`: perusahaan lain tanpa format
- `main > p2002`: P2002 nomor cetak: dua faktur dengan nomor cetak sama di perusahaan sama
- `main > kasir`: alur sungguhan: faktur MENUNGGU diajukan kasir, disetujui pemilik lewat setujuiDokumen
- `main`: UM 20.083.800 = 30%: fee 1.825.800; pelunasan 46.862.200 = 70%: fee 4.260.200; total fee 6.086.000 (1/11 kas)
- `main > bobotKamar`: bobot kamar = 48.750.000 (25 × 3 malam × 650.000) × (61.750.000 − 890.000) / 61.750.000; dibulatkan per dokumen
- `main`: jalur lama (barisPesananId kosong): kode lama per barangId tetap berjalan
- `main`: rencana termin ikut terhapus bersama pesanan dan penawaran
- `main`: kunci baris tiap jenis dokumen persetujuan berjalan (nama tabel benar); id fiktif tidak mengunci apa pun
- `main > sesudahCommit`: dua aksi dijalankan serentak oleh pengguna yang sama (UJI_PENGGUNA berlaku untuk keduanya); galat revalidatePath di luar HTTP terjadi sesudah transaksi selesai, jadi dianggap sukses seperti di jalankan()
- `main`: setujui dan tolak serentak: hasil akhirnya selalu konsisten (disetujui berjurnal, atau ditolak tanpa jurnal dan nomor)
- `main`: Kas Masuk: ajukan ganda tercatat sekali, setujui ganda satu jurnal KM
- `main > p2002Bersyarat`: P2002 nomor cetak lewat updateMany bersyarat (cara posting faktur menulis nomor) tetap diterjemahkan
- `main > semuaAkun`: satu aturan: alasanAkunFeeTidakSah memberi hasil yang sama dengan akunFeeManajemen untuk setiap calon akun
- `main > hasil > pesanan`: uang muka pesanan ber-fee tetap bisa dicatat walau pemetaan fee salah (jurnal UM tidak membaca akun fee)
- `main`: UM 30% dari total: seluruh 20.083.800 tetap pendapatan kas, termasuk bagian fee 1.825.800 di akun bawaan
- `main > tungguAntre`: Urutan dibuat pasti: transaksi penahan mengunci baris dokumen, aksi pertama dijalankan dan ditunggu sampai masuk antrean kunci, baru aksi kedua, lalu penahan dilepas. Setujui lebih dulu: hapus menunggu, lalu membuang jurnal hasil persetujuan bersama dokumennya. Hapus lebih dulu: setujui ditolak "tidak ditemukan". Tanpa kunci baris di hapusDokumen, hapus membaca jurnalId lama (null) sebelum persetujuan selesai, sehingga jurnalnya tertinggal. hanya sesi yang terhalang penahan (langsung atau berantai) yang dihitung, bukan kunci proses lain (tinjauan perbaikan P22 butir 5)

## skrip/uji-jurnal-perusahaan.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil pustaka dan aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `KODE`: Uji jurnal wajib perusahaan (P11, D1 §4.1-§4.5, §4.11, D5 §2.5): catatJurnal menolak jurnal tanpa perusahaan dan akun milik perusahaan lain (D1 §9.1 kasus 22), pembungkus G5 membaca perusahaan dokumen, posting persetujuan memakai perusahaan dan pengaturan dokumen, aset (perolehan, penyusutan per perusahaan, pelepasan; kasus 9 dan 12), penilaian kurs per perusahaan (kasus 13), jurnal gaji, stok awal, hapus transaksi antar perusahaan, kunci tahun buku untuk semua perusahaan (bagian P11 dari kasus 29-30), akun standar baru, dan jasa flagship bersama. Data uji berkode UJIJP dibuat lewat db atau aksi dan dihapus di awal dan di akhir; periksaSinkron(db) seimbang sebelum dan sesudah.
- `PERIODE_GAJI`: bulan lampau yang tidak dipakai suite lain
- `TAHUN_TUTUP_UJI`: tahun tanpa data, hanya untuk menguji kunci tahun buku
- `dengan`: Menjalankan fn dengan UJI_PERUSAHAAN (dan opsional UJI_PERAN) sementara; "semua" = gabungan.
- `bulanBerikut`: "YYYY-MM" bulan sesudah p.
- `susulPenyusutanUtama`: Menyusulkan penyusutan aset perusahaan utama yang tertinggal sampai sebelum `sampai`, supaya penyusutan gabungan di periode `sampai` tidak ditolak aturan urutan periode. Mengembalikan id jurnal susulan urut dibuat.
- `dalamTxBatal`: Menjalankan fn di dalam transaksi lalu membatalkannya; mengembalikan hasil fn (data uji tidak tersimpan).
- `isoLokal`: Tanggal lokal YYYY-MM-DD (bukan UTC).
- `hapusJurnalLangsung`: Hapus jurnal langsung beserta barisnya (hanya jurnal buatan uji ini).
- `neracaJurnal`: Jumlah debit dan kredit semua jurnal satu perusahaan.
- `main > tanggalPerolehanUji`: aset diperoleh 10 hari lalu dan dilepas hari ini, jadi tidak pernah bertanggal di masa depan
- `main > hasil`: akun pengguna yang kebetulan memakai kode standar: 1-1750 dijadikan BEBAN, 2-1550 diberi pemilik
- `main`: posting aset lewat alur persetujuan
- `main > periodePny`: penyusutan: periode = bulan perolehan aset uji. Penyusutan wajib berurutan per aset dan tidak melewati periode berjalan, jadi aset seed perusahaan utama disusulkan dulu sampai bulan sebelumnya (jurnal susulan dihapus lagi).
- `main`: pelepasan mewarisi perusahaan aset
- `main`: tinjauan P11 butir 1: saat persetujuan menyala, draf dan jurnal saat disetujui juga milik pemilik barang

## skrip/uji-keuangan-proyek.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `K`: Uji mitra, bagi hasil, dan ringkasan keuangan proyek (P35, D5 §9.1). Bagian A fungsi murni bagi hasil (A1 sampai A7, ditunda dari P34). Bagian B alur basis data: B0 persiapan, B1 tampilan proyek, B2 validasi proyek lewat data induk, B3 tanda pembatasan berkas di data /proyek, B6 dan B7 ringkasan, realisasi, dan ember kategori, B10 mitra, B11 talangan, B12 contoh B, B13 pembayaran (termasuk dua pengembalian modal serentak saat buat), B14 urutan hapus, B15 persetujuan, B16 bawaan hak, B17 hitungan modul, B18 daftar keuangan per perusahaan, B21 log, B22 bersih-bersih, dan uji serentak pola E (KONTRAK-TAMBAHAN, urutan kunci keuangan proyek). B4, B5, B8, B9, B19 ada di uji-anggaran-proyek (P34); B20 (data laporan PDF) milik paket PDF laporan keuangan proyek. Data uji berawalan KPU. Kategori dan pemetaan dipulihkan seperti awal, log dan notifikasi uji dibuang, dan periksaSinkron sama di awal dan akhir. Tidak ada baris HakAksesPeran yang dibuat.
- `pegangProyekTulisMitra`: Transaksi X memegang kunci baris proyek (kunciBarisProyek) lalu menulis baris mitra, pola E tinjauan P33 S1. `tulisDulu`: mitra ditulis sebelum tahanan dilepas (X memegang proyek dan mitra), selain itu sesudahnya.
- `bagianA`: ---------- Bagian A: fungsi murni ----------
- `bagianA > tanpaTalangan`: tinjauan P35 R1: biaya aktual negatif tanpa talangan tidak memicu peringatan talangan; dengan talangan tetap muncul
- `bersihkanDokumen`: kas keluar dengan persetujuan mati langsung menjadi jurnal KAS_KELUAR tanpa DokumenKas
- `main > serentak`: dua pengembalian serentak atas sisa 2.000.000: kunci baris mitra di transaksi buat membuat tepat satu yang lolos
- `main > rinciBagi`: R4: tanpa bagi-hasil.lihat baris bagi laba per mitra dibuang, jumlahnya hanya sebagai keterangan "termasuk bagi laba"
- `main > rinciSatu`: R6: penanda terpotong
- `main`: perusahaan proyek diarsipkan: buat ditolak (pastikanPerusahaanAktif), dan draf lama tidak bisa disetujui (R2)
- `main > bebanUtama`: akun milik perusahaan lain dan tahun tertutup
- `main`: jumlah lampiran di rincian realisasi: talangan berlampiran terlihat 1 oleh PEMILIK dan ADMIN, 0 bagi ADMIN sesudah proyek dibatasi, PEMILIK (akses penuh) tetap 1
- `main`: hapus mitra berbarengan dengan buat talangan atas mitra itu: tanpa deadlock, tepat satu yang lolos
- `main`: butir termin ditagih lewat aksi P25 masuk "ditagih" ringkasan (PAKET P35 uji_baru), dan keluar lagi saat dibatalkan
- `main > p1`: E1: X memegang proyek; setujui (kunci mitra, sisipan jurnal ber-proyekId) tidak boleh tertahan; X lalu menulis mitra
- `main > p2`: E2: X memegang proyek dan sudah menulis mitra; setujui menunggu kunci mitra lalu selesai sesudah X
- `main`: E3: aksi sungguhan ubahMitraProyek (proyek lalu mitra) berbarengan dengan setujui MODAL
- `main > lepas`: posting dokumen mitra memegang kunci mitra lalu menyisipkan jurnal ber-proyekId (FOR KEY SHARE Proyek). Hapus proyek yang berjalan di tengahnya harus langsung ditolak dengan pesan jelas, tanpa menunggu kunci mitra dan tanpa deadlock. Kode lama (DELETE langsung) menunggu kunci mitra lewat cascade lalu bertemu siklus ini.
- `main > hasilSerentak`: pola skrip peninjau P35 (tinjau35b): buat talangan mitra dan hapus proyek serentak atas proyek bermitra tanpa dokumen. Mitra ikut terhapus (CASCADE), jadi hasil yang sah ada dua: talangan tersimpan dan hapus ditolak, atau proyek terhapus dan talangan ditolak "Mitra tidak ditemukan". Tidak boleh ada deadlock atau galat mentah. Kode lama (DELETE langsung) menunggu kunci mitra lewat cascade sehingga sebagian putaran berakhir deadlock.
- `main`: talangan uji dibuang lagi supaya angka hutang mitra perusahaan kedua di B18 tetap
- `main`: hapus proyek selagi baris mitranya dikunci transaksi lain (jalur dokumen mitra sebelum menyisipkan dokumen): tidak menunggu kunci itu, langsung ditolak, dan transaksi lawannya tetap selesai
- `main`: tinjauan P37 R3 (1), diubah sesudah tinjauan P44 S1: pra-kunci pesanan dan penawaran kembali FOR UPDATE, karena FOR NO KEY UPDATE membentuk kebuntuan dengan buatPengiriman (diuji di blok berikutnya). Hapus proyek selagi sisipan anak pesanan belum selesai kini menunggu sisipan itu, lalu selesai (pesanan dikosongkan proyeknya), atau ditolak "Proyek masih dipakai" bila menunggu melewati batas waktu transaksi. Sisipan anaknya tetap tersimpan.
- `main`: tinjauan P44 S1: urutan kunci buatPengiriman (sisip SJ mengambil KEY SHARE pesanan, tandaiProyek mengambil KEY SHARE Proyek, lalu status pesanan diubah) dengan hapus proyek di antara langkah 2 dan 3. Dengan FOR NO KEY UPDATE keduanya buntu (40P01 lewat P2010). Dengan FOR UPDATE, hapus menunggu SJ lalu selesai; bila tetap gagal karena kebuntuan atau batas waktu, pesannya harus "Proyek masih dipakai". SJ selalu selesai.
- `main`: beri waktu hapus mengambil kunci yang bisa ia ambil dan mulai menunggu sebelum SJ melanjutkan
- `main`: tinjauan P37 R3 (2): hapus yang menunggu kunci jalur lain melewati batas transaksi interaktif (5 detik, P2028) diterjemahkan menjadi "Proyek masih dipakai", bukan pesan galat umum. Lawannya memegang pesanan FOR SHARE seperti sinkron anggaran, yang tetap diserialkan dengan hapus. Proyek dan pesanan tidak berubah.
- `main`: berkas proyek (FK RESTRICT, D7 §3.3.7 no. 5) tetap menahan hapus, termasuk berkas di Sampah
- `main > prjH`: regresi perilaku main: proyek dengan jurnal, baris anggaran, dan konten (tanpa dokumen mitra dan berkas) tetap terhapus. Jurnal dan konten kehilangan proyekId (SET NULL), baris anggaran ikut terhapus (CASCADE).

## skrip/uji-laporan-keuangan-proyek.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server dan route handler di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `K`: Uji PDF laporan keuangan proyek (P38, D5 §6.4, §6.5, §9.1 B20):

  1. Data laporan sama dengan ringkasan halaman; B20: tanpa bagi-hasil.lihat bagian bagi hasil, pembayaran ke mitra, dan baris bagi laba tidak ada (jumlahnya hanya di keterangan), dengan hak itu ada; dokumen pendapatan disaring hak lihat per jenis.
  2. PDF diawali %PDF dan diakhiri %%EOF, isi teks lewat Perekam (judul bagian, angka, kaki halaman, penanda terpotong).
  3. Nama berkas.
  4. Rute GET /cetak/proyek/[id]/keuangan: PEMILIK 200 inline tanpa log, unduh attachment dengan satu log CETAK, KASIR dan GUDANG 403, proyek tidak ada 404.
  5. Simpan ke berkas: Berkas laporan-keuangan-proyek bertag DOKUMEN di folder KEUANGAN, isi %PDF, log UNGGAH dan CETAK; GUDANG, pengguna tanpa hak lihat, dan pengguna tanpa hak unggah ditolak; simpan kedua menjadi riwayat.

  5b. Versi lampiran (perbaikan tinjauan P45 T2): berkas yang disimpan PEMILIK tidak memuat bagi hasil, pembayaran ke

  ```text
      mitra, baris bagi laba, maupun daftar dokumen pendapatan. Penanda terpotong menyebut baris tercetak (P45 R1).
  ```

  Data uji berawalan LKP; berkas uji dihapus permanen, log dan notifikasi uji dibuang, periksaSinkron sama di awal dan akhir. Tidak ada baris HakAksesPeran yang dibuat: pengguna tanpa hak tertentu dibentuk langsung sebagai PenggunaSesi.
- `main`: perbaikan tinjauan P45 R1: penanda dan baris total menyebut jumlah baris yang benar-benar tercetak (120), bukan batas
- `main > lampiran`: berkas tersimpan dibaca setiap pemegang anggaran-proyek.lihat, jadi isinya versi hak minimum apa pun hak penyimpannya

## skrip/uji-laporan-perusahaan.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi, pustaka, dan halaman beranda di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `KODE`: Uji laporan per perusahaan dan konsistensi perusahaan (P14, D1 §4.6, §4.8, §4.9, §9.1 kasus 24 sampai 28). Data perusahaan uji UJILP dibuat lewat aksi P13 (penyesuaian, pembelian, kas, jurnal manual, prive) dan jurnal langsung, ditambah pesanan dan faktur jasa yang dibuat lewat aksi penjualan lama (masih di utama sampai P23) lalu dipindah ke perusahaan uji beserta jurnalnya. Diuji:

  - kasus 24: Neraca, Arus Kas, dan Σ debit = Σ kredit seimbang per perusahaan;
  - kasus 25: saldo setiap akun gabungan = jumlah per perusahaan;
  - setiap fungsi laporan: gabungan = jumlah per perusahaan, tanpa opsi = opsi kosong, angka utama tidak berubah oleh data perusahaan lain, dan angka perusahaan uji sesuai data;
  - kasus 26 dan 27: periksaSinkron perusahaan uji cocok dan utama tidak berubah;
  - kasus 28: periksaKonsistensiPerusahaan nol pada data bersih, dan setiap kode menemukan pelanggaran yang dibuat sengaja di transaksi yang dibatalkan;
  - kartu Integritas beranda: butir konsistensi hanya di gabungan, ikut merah bila ada pelanggaran.

  Data uji dihapus di awal dan akhir (juga saat galat); periksaSinkron(db) sama dengan sebelum uji.
- `nomorLog`: Nomor dokumen yang dibuat atau dihapus selama uji; lognya dibersihkan di akhir.
- `dengan`: Menjalankan fn dengan UJI_PERUSAHAAN dan UJI_PERAN sementara; "semua" = gabungan.
- `dalamTxBatal`: Menjalankan fn di dalam transaksi lalu membatalkannya; mengembalikan hasil fn (perubahan tidak tersimpan).
- `render`: Menjalankan komponen server (termasuk async) secara rekursif dan mengumpulkan teksnya.
- `semuaLaporan`: Hasil semua fungsi laporan untuk satu lingkup (undefined = tanpa argumen perusahaan, perilaku lama).
- `angkaPokok`: Angka pokok tiap laporan, untuk penjumlahan per perusahaan.
- `main`: penjualan masih lewat aksi lama (P23): dibuat di utama dengan jasa bersama, lalu dipindah ke perusahaan uji bersama jurnalnya
- `main`: angka perusahaan uji
- `main`: nilai stok dokumen memakai harga rata-rata 2 desimal (30 @ 9.333,33), jadi yang tepat 280.000 adalah buku besarnya
- `main`: tinjauan P14 R4: akun di kepala dokumen, termasuk draf yang belum berjurnal
- `main > ditolakDb`: tahap 3: proyek perusahaan lain di jurnal sekarang ditolak trigger DB (jurnal_proyek_sah, baris_jurnal_proyek_sah)
- `main > barisJu`: pemeriksa Integritas tetap menangkap data lama yang melanggar: trigger dimatikan di dalam transaksi yang dibatalkan

## skrip/uji-mata-uang.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `KODE_UJI`: Uji akuntansi multi mata uang.

  Aturan yang diperiksa:

  - IDR adalah mata uang fungsional: SELURUH baris jurnal tetap rupiah, tidak ada baris mata uang asing
  - faktur mata uang asing menyimpan mataUangId + kurs (snapshot) + nilaiAsli (nilai dalam mata uang itu)
  - baris jurnalnya membawa jejak mataUangAsliId/kursAsli/nilaiAsli, nilainya = nilai rupiah / kurs
  - kurs baru yang dimasukkan belakangan TIDAK mengubah jurnal yang sudah tercatat
  - penilaian kembali (revaluasi) mencatat satu jurnal JU-SK yang seimbang dan idempoten
  - transaksi memakai mata uang yang kursnya belum ada ditolak dengan pesan jelas
- `KODE_UJI`: kode ISO 4217 palsu khusus uji, supaya tidak mengganggu daftar sungguhan
- `bersihkanSisaUji > fakturUji`: Jurnal yang harus ikut dibuang: jurnal penilaian kurs + jurnal faktur milik pelanggan uji
- `iso`: Tanggal lokal, BUKAN toISOString() (UTC): server mengartikan string tanggal formulir di zona waktu lokal (`new Date(\`${nilai}T00:00:00\`)`, lihat src/lib/aksi/dataInduk.ts & sejenisnya). Antara tengah malam UTC dan tengah malam WIB (00:00-07:00 WIB), toISOString() melaporkan tanggal KEMARIN padahal dokumen yang baru dibuat sudah bertanggal HARI INI secara lokal, jadi revaluasi kurs salah menganggap dokumen itu "di masa depan" dan mengabaikannya.
- `main > akunSelisihKurs`: Akun Selisih Kurs + pemetaannya
- `main`: Aksi servernya dipanggil lewat `jalankan` karena revalidatePath hanya jalan di dalam permintaan HTTP; hasilnya diperiksa dari basis data (transaksinya sudah commit sebelum revalidatePath).

## skrip/uji-nilai-baris.ts

- `bagianPerbaikanTinjauan`: @ts-expect-error kepala faktur (punya dpp) tidak boleh masuk subtotalDokumen
- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil pustaka di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `NOL`: Uji pustaka dokumen penjualan (P20, D2 §9.2 uji-nilai-baris kasus 3 sampai 8 dan 11; kasus 1, 2, 9, 10 ada di uji-pustaka-bersama P08):

  - angka contoh D'Pro (proposal 12 baris, invoice ber-fee) dan HKA (Nawasena, Evoked, standar) lewat bacaBarisDokumen, ringkasanDokumen, dan ringkasanFaktur; penolakan diskon dan fee; prorata fee dan diskon nominal antar faktur; rencana termin; uraiTeksBerbutir;
  - pembantu lain P20: baca baris (baris bebas, mode STANDAR dan EVENT, batas), teks dokumen dan warisan, enum, tanggal, jalur ID dan jalur lama faktur dan retur, nilai retur ber-fee, daftar putih tampilan, kolom konversi, seksi;
  - pratinjau klien (hitungDokumenKlien) sama dengan server; berkas klien tanpa impor; akuntansi.ts tidak mengimpor dokumenPenjualan.ts (L1);
  - fungsi berbasis data (Barang JASA-LAIN, kop surat, batas dan progres termin, log penjualan) di transaksi yang selalu dibatalkan, jadi suite ini tidak meninggalkan data.
- `Batal`: Penanda pembatalan transaksi uji.
- `diTransaksiBatal`: Menjalankan fn di transaksi yang selalu dibatalkan di akhir.
- `acak`: Generator angka acak berbenih (mulberry32), supaya uji acak bisa diulang.
- `barisPesanan`: Baris pesanan sumber untuk pembantu faktur.
- `main > proposal`: spec/10 §4.3: proposal 064/DPRO/P1/VIII/2026, 12 baris persis, baris 3 frekuensi 5
- `main > nawasena`: spec/02 §4 hanya memuat subtotal; rincian baris di bawah rekaan yang berjumlah sama (lihat P08 penyimpangan 3)
- `main > rEvent`: angka uji-dokumen-event (D2 §4.1): sound 2 x 3 hari x 1.000.000, kamar 25 x 3 x 650.000, dokumentasi 7.000.000
- `main > pesananSisaKecil`: fee nominal tidak pernah melebihi sisa walau prorata lebih besar
- `main > da`: bacaDiskonFaktur: jalur a, b, c dan pesan lama
- `main > rencanaUji`: rencana [DP 3.000.000, Pelunasan 7.000.000]: DP bukan butir terakhir, jadi bruto = 3.000.000 + PPN
- `main > hariIni`: progres murni: termin 1 lunas, termin 2 ditagih, termin 3 lewat jatuh tempo; UM tanpa termin dan penerimaan faktur
- `main > ganda`: perbaikan tinjauan P23 S1: pesanan STANDAR berbarang ganda lewat jalur lama dibagi ke baris berbarang sama urut urutan lalu id
- `main > returGanda`: perbaikan tinjauan P23 S1/R2: retur jalur lama barang ganda dijumlahkan per barang lalu dibagi ke baris faktur urut id
- `main > rRetur`: uji-dokumen-event kasus 12: retur 5 kamar x 3 malam x 650.000 dari faktur subtotal 61.750.000, diskon 890.000, fee 6.086.000
- `main > rnd`: Angka dokumen nyata: harga rupiah bulat, jumlah bulat atau setengah, frekuensi bulat. Harga bersen, frekuensi pecahan, diskon, fee, PPN, dan termin acak ada di bagian 17 (perbaikan tinjauan P20 S3).
- `galatDari`: Pesan galat fungsi server, atau null bila lolos.
- `sen2`: Angka acak dua desimal (teks) antara 0 dan maks.
- `bagianPerbaikanTinjauan`: Bagian 17: perbaikan tinjauan P20 (S1 sampai S3, R1 sampai R6).
- `bagianPerbaikanTinjauan > rencanaS1`: contoh tinjauan: basis 20.000.001, rencana 50% lalu sisa, PPN 11%
- `bagianPerbaikanTinjauan > lepasA`: transaksi A memegang kunci butir lalu mencatat uang muka; B (batal tagihan) mulai sesudahnya dan harus menunggu A

## skrip/uji-notifikasi.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server dan route handler di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `pastikan`: Uji notifikasi dan pengingat (D7 §9.4, D4 §9.1 bagian 10): kirimNotifikasi, penggunaDenganHak (termasuk peran tambahan), notifikasi maker-checker beserta pembungkus SAVEPOINT (DESAIN G14), pengingat faktur dan tindak lanjut, baca/buka/tandai, aturPerusahaanAktif, route GET /api/notifikasi, dan hapus pengguna. Data uji: pengguna ujin-\*, kode UJIN-\*, perusahaan UJINA. Notifikasi dan log pengguna lain (mis. pemeriksa bawaan seed) dibuang menurut penanda suite: nomor dokumen uji atau teks "UJIN", bukan rentang waktu, supaya data penulis lain tidak ikut terhapus. periksaSinkron sebelum dan sesudah suite harus identik (DESAIN G15). Pemeriksa lokal melempar galat (bukan process.exit) supaya blok finally selalu membersihkan data dan baris HakAksesPeran.
- `PEMICU_GAGAL`: Pemicu sementara yang membuat sisipan Notifikasi gagal di basis data (uji G14 lewat aksi nyata).
- `bersihkan > kas`: dokumen uji: kas, faktur dan pesanan, peminjaman, beserta jurnalnya
- `bersihkan`: notifikasi dan log suite ini untuk pengguna di luar ujin-\* (pemeriksa bawaan seed); milik ujin-\* ikut terhapus Cascade
- `bersihkan`: CRM uji
- `bersihkan`: data induk dan pengguna uji (notifikasi dan sesi pengguna uji ikut terhapus, Cascade)
- `main > pemilikLain`: Pemegang kas-masuk.setujui dibuat hanya pelaku (Pemilik uji) dan Superadmin: ADMIN dimatikan lewat HakAksesPeran, Pemilik lain (termasuk bawaan seed) dinonaktifkan sementara dan dipulihkan di finally.
- `main > contohF`: batas 50 per pemeriksaan (DESAIN R-15): 51 faktur jatuh tempo dibuat langsung tanpa baris dan jurnal
- `main`: notifikasi perusahaan lain dari lingkup utama: di luar HTTP tidak ada sesi peramban, jadi lingkup tidak diganti dan tidak gagal
- `main`: notifikasi yang merujuk perusahaan arsip tetap bisa dibuka; penggantian lingkup yang ditolak tidak menggagalkannya

## skrip/uji-pajak-tautan.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil halaman di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `RUTE_KAS_KELUAR`: Bug lama B-36: halaman Pajak & SPT menaut ke /kas-bank/keluar/baru yang tidak ada (404). Tautan Kas Keluar kini ke /kas-bank/keluar (halaman dengan formulir kas keluar) dan hanya tampil bagi pemegang kas-keluar.lihat dan kas-keluar.buat. Diuji di lingkup satu perusahaan dan gabungan. Penyesuaian hak ADMIN sementara di HakAksesPeran dikembalikan di finally.
- `kumpulkanTautan`: Menjalankan komponen server secara rekursif dan mengumpulkan href semua Link serta tautan \<a>.
- `kumpulkanTautan > jalan`: komponen klien ber-hook tidak dijalankan: cukup anaknya
- `adaHalaman`: Rute /kas-bank/keluar/baru dan sejenisnya harus punya berkas halaman; pemeriksaan sederhana untuk rute statis.

## skrip/uji-pajak.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)

## skrip/uji-pelepasan-aset.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `n`: Pelepasan aset: dijual (laba/rugi vs nilai buku) atau dihapusbukukan; jurnal JU-LPS mengeluarkan aset & akumulasi penyusutan; aset yang dilepas tidak ikut penyusutan; pembatalan memulihkan status & jurnal.
- `geser`: Geser "YYYY-MM" sebanyak n bulan.
- `main > m1`: Penyusutan wajib berurutan dan tidak boleh melewati periode berjalan, jadi uji ini memakai perusahaan sendiri (aset seed perusahaan utama tidak ikut menahan urutan) dan periode yang dihitung dari hari ini.
- `main`: satu-satunya aset perusahaan uji sudah dilepas, jadi tidak ada yang disusutkan di periode berikutnya

## skrip/uji-pph-final.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `n`: Ringkasan pajak per masa & PPh Final UMKM: omzet bruto usaha dari buku besar (akun pendapatan usaha, tanpa kelompok

  ```text
  Diskon Penjualan & Pendapatan Lain-lain) = bruto faktur − retur (+ pendapatan tanpa faktur), PPh Final = omzet × tarif,
  ```

  jurnal Dr Beban PPh Final / Cr Hutang PPh Final, penolakan (ganda, periode depan/tak valid, tanpa omzet), hapus membalik jurnal, catat ulang menghasilkan jumlah yang sama.
- `main > barisOmzet`: omzet buku besar: akun pendapatan usaha (di luar kelompok 4-8xxx kontra dan 4-9xxx lain-lain pada bagan standar)

## skrip/uji-pph21.ts

- `sama`: Tes unit rumus PPh 21 (tanpa BPJS: D'Production tidak memotong BPJS) dengan tabel tarif yang tersimpan di basis data (migrasi 20261126090000). Setiap angka harapan dihitung tangan di docs/kode/skrip-uji-akuntansi.md (bagian skrip/uji-pph21.ts), supaya bisa dicek ulang tanpa menjalankan kode.
- `main`: K/2 = 54 jt + 4,5 jt kawin + 2 x 4,5 jt = 67,5 jt; K/I/0 = 54 + 54 + 4,5 = 112,5 jt
- `main`: TER bulanan TK/0 bruto 10.000.000: lapisan A 9.650.001 s.d. 10.050.000 = 2% -> 200.000
- `main`: K/1 bruto 12.000.000: lapisan B 11.600.001 s.d. 12.600.000 = 3% -> 360.000
- `main`: K/3 bruto 7.000.000: lapisan C 6.950.001 s.d. 7.350.000 = 0,5% -> 35.000
- `main`: Batas lapisan inklusif: 5.400.000 masih 0%; 5.400.001 x 0,25% = 13.500,0025 -> dibulatkan ke bawah 13.500
- `main`: Lapisan teratas: 2 miliar kategori A = 34% -> 680.000.000
- `main`: Tanpa NPWP dan NIK: 120% x 200.000 = 240.000
- `main`: Pasal 17 progresif: PKP 300 jt = 60 jt x 5% + 190 jt x 15% + 50 jt x 25% = 3 + 28,5 + 12,5 = 44 jt
- `main`: PKP 6 miliar = 3 + 28,5 + 62,5 + 1.350 (4,5 M x 30%) + 350 (1 M x 35%) jt = 1.794 jt
- `main > des`: Masa terakhir (Desember), TK/0, gaji 10 jt sebulan tanpa BPJS selama 12 bulan: bruto 120 jt, biaya jabatan 5% = 6 jt (batas 12 x 500 rb = 6 jt), neto 114 jt, PTKP 54 jt, PKP 60 jt, PPh 3 jt. Januari sampai November sudah dipotong TER 2% x 10 jt x 11 = 2,2 jt, jadi Desember 800.000.
- `main > lebih`: Lebih potong dikembalikan: sudah dipotong 3,5 jt, setahun 3 jt -> -500.000
- `main > berhenti`: Berhenti di bulan ke-3 (gaji 10 jt): bruto 30 jt, biaya jabatan 5% = 1,5 jt (batas 3 x 500 rb = 1,5 jt), neto 28,5 jt \< PTKP -> 0
- `main > dasar`: Gaji bulanan lengkap tanpa BPJS, TK/0, gaji pokok 10 jt, November: bruto pajak = gaji pokok 10.000.000 (tanpa iuran BPJS) -> TER A 9.650.001 s.d. 10.050.000 = 2% -> 200.000 diterima = 10.000.000 - 200.000 = 9.800.000
- `main > g2`: Potongan absen 4.400.000 / 22 x 2 = 400.000; kasbon 250.000 dan denda 50.000 mengurangi diterima, bukan bruto. bruto = 4.400.000 - 400.000 + tunjangan 600.000 = 4.600.000 (TER A 0%), diterima 4.600.000 - 300.000 = 4.300.000
- `main > g3`: Upah event 2 jt dan bonus 1 jt ikut bruto: 10 jt + 3 jt = 13 jt -> TER A 12.500.001 s.d. 13.750.000 = 5% -> 650.000
- `main > g5`: K/1 gaji pokok 8 jt + tunjangan keluarga 1 jt = bruto 9.000.000 -> TER B 7.300.001 s.d. 9.200.000 = 1% -> 90.000, diterima 8.910.000
- `main > g4`: Desember tanpa BPJS: 11 bulan riwayat bruto 10.000.000 dan PPh 200.000 sebulan. Setahun: bruto 120.000.000, biaya jabatan 5% = 6.000.000 (batas 12 x 500.000), iuran pensiun 0, neto 114.000.000, PTKP TK/0 54.000.000, PKP 60.000.000 -> 60 jt x 5% = 3.000.000. Sudah dipotong 11 x 200.000 = 2.200.000 -> Desember 800.000
- `main`: Pekerja lepas (PMK 168/2023) 1.200.000 untuk 3 hari: rata 400.000 \<= 450.000 -> TER harian 0%
- `main`: 3.000.000 untuk 2 hari: rata 1.500.000 -> TER harian 0,5% x 3.000.000 = 15.000; tanpa NPWP 18.000
- `main`: 2.500.000 untuk 1 hari: tepat di ambang, masih TER harian 0,5% = 12.500
- `main > atas`: 6.000.000 untuk 1 hari: di atas ambang -> 50% x 6 jt = 3 jt x 5% = 150.000
- `main > h`: Honor crew: 3 jt / 2 hari, kasbon 100.000 -> PPh 15.000, diterima 2.885.000. Inhouse: PPh lewat gaji, diterima = upah

## skrip/uji-prive.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `hariIni`: Prive (PRV: Dr Prive / Cr Kas), laporan prive per pemilik, pemetaan akun tambahan (kunci "prive"), dan aturan nego harga: di bawah harga jual perlu hak "harga.nego", di bawah harga minimum hanya Pemilik/Superadmin.
- `main`: keputusan user 2 Des 2026: harga.nego hanya Admin (Pemilik/Superadmin selalu penuh)

## skrip/uji-rekonsiliasi.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `n`: Impor mutasi rekening (CSV format Indonesia, CSV Inggris satu kolom jumlah, HTML tabel) dan rekonsiliasi: dedupe sidik, pencocokan otomatis (nominal+arah, tanggal ±3 hari), manual, lepas, hapus berkas; plus laporan umur piutang/hutang.
- `main > sisaAkun`: bersihkan sisa uji sebelumnya yang gagal di tengah jalan
- `main > hariLalu`: tanggal contoh digeser ke 10/8/6 hari lalu supaya selisih dengan buku (hari ini) selalu di dalam toleransi 31 hari
- `main`: buku: kas masuk 1.000.000 tgl hari ini (mutasi 10 hari lalu) → toleransi 0 tidak cocok, toleransi 31 cocok

## skrip/uji-target-integrasi.ts

- `main`: Januari 2199: riwayatnya Oktober sampai Desember 2198, bukan nol
- `main > kategori`: Biaya tercatat melewati anggaran: potensi ikut turun

## skrip/uji-tutup-buku-perusahaan.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil pustaka dan aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `KODE`: Uji tutup buku serentak per perusahaan (P12, D1 §4.3, K4, §9.1 kasus 29 dan 30). Jurnal tahun lalu dibuat langsung di utama dan tiga perusahaan uji: satu laba, satu rugi, satu laba nol dengan saldo. tutupTahun membuat satu JU-TUTUP per perusahaan bersaldo (seimbang, milik perusahaan itu) dan satu baris TutupBukuPerusahaan per jurnal; perusahaan tanpa saldo tidak mendapat jurnal; tahun tertutup menolak jurnal semua perusahaan; Laba Ditahan milik perusahaan lain ditolak dengan pesan yang menyebut perusahaannya; bukaKembaliTahun menghapus semua jurnal penutup, termasuk tutup buku lama tanpa rincian. Data uji berkode UJITB dihapus di awal dan di akhir; periksaSinkron(db) seimbang.
- `TAHUN_LAMA`: Tahun tanpa data untuk menguji tutup buku lama (sebelum multi perusahaan) yang tidak punya baris rincian.
- `sebagaiPeran`: Menjalankan fn dengan UJI_PERAN sementara.
- `bersihkanData`: sisa uji yang gagal di tengah: tahun lalu yang ditutup bersama perusahaan uji dibuka lewat aksinya
- `main > jurnalLamaU1`: D1 §9.1 kasus 29: U Dr Kas / Cr Pendapatan 1.000, utama 400
- `main > ldUtama`: Laba Ditahan milik utama: utama lolos, perusahaan uji pertama yang bersaldo ditolak dan seluruh tutup buku batal
- `main > saldo1`: Neraca perusahaan laba per 31 Desember: pendapatan dan beban nol, buku seimbang
- `main > hasil`: revalidatePath hanya berjalan di dalam permintaan HTTP; galat itu berarti aksi sudah selesai (pola jalankan di bantuan.ts)
- `main > tungguPenunggu`: Balapan: transaksi jurnal T1 sudah lolos pastikanTahunTerbuka tetapi belum commit saat tutup buku dimulai. Tutup buku harus menunggu T1 dan ikut menolkan jurnalnya. Jurnal T2 yang datang saat tutup buku menunggu harus ditolak sesudahnya.
- `main > pegangEksklusif`: Pemegang kunci eksklusif tiruan: transaksi yang memegang kunci tutup buku tahun `tahun` sampai dilepas
- `main > pemegangSingkat`: menunggu sebentar lalu dapat: lock_timeout kembali ke bawaan untuk sisa transaksi pencatat
- `main > pemegangLain`: R2: tutup atau buka tahun lain menunggu kunci global 0, jadi nomor JU-TUTUP tidak bentrok

## skrip/uji-tutup-buku.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `n`: Tutup buku: jurnal penutup memindahkan laba tahun ke Laba Ditahan; Laba Rugi tahun itu tetap terbaca, Neraca tetap seimbang; tahun yang ditutup terkunci (jurnal baru & penghapusan ditolak); buka kembali memulihkan.

## skrip/uji-uang-muka.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `pastikanSinkron`: Uang muka pelanggan (DP pesanan): JU-UM (Dr Kas / Cr Uang Muka Pelanggan), dipakai FIFO saat faktur (Dr Piutang − DP, Dr Uang Muka Pelanggan), status faktur & sisa tagihan memperhitungkannya, penghapusan faktur mengembalikan DP, DP yang terpakai tidak bisa dihapus, buku besar selalu sinkron.
