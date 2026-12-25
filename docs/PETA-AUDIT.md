# Peta audit

Titik mulai untuk memeriksa repo ini. Bagian 1 sampai 14 diurutkan menurut risiko: uang dan buku besar dulu, tampilan terakhir. Dibaca terhadap kode per 25 Des 2026, sesudah perbaikan pembayaran dan Leo data digabung. Nama berkas, fungsi, penjaga database, dan skrip uji di sini diperiksa `skrip/cek-peta-audit.mjs`; kebenaran kalimatnya tetap harus kamu cocokkan ke kode.

## Cara memakai

1. Baca aturan satu bagian, lalu buka fungsi yang disebut di baris "Kode".
2. Jalankan uji bagian itu. Uji menulis dan menghapus data, jadi `DATABASE_URL` harus menunjuk database lokal kosong. Tidak ada penjaga yang menolak alamat produksi, kecuali di skrip impor yang memakai `skrip/tujuan-basis-data.ts`.
3. Catat temuan dengan nama berkas, nomor baris, dan langkah mengulanginya.

Menyiapkan database uji (isi `DATABASE_URL` di berkas .env dulu; `npm run seed` menghapus seluruh isi database):

```
npm run migrasi && npm run seed
npm run tipe && npm run lint && node skrip/cek-peta-audit.mjs
```

Baris "Jalankan" di tiap bagian berhenti di kegagalan pertama. Uji memakai pola `UJI_TANPA_SESI`, yang diabaikan saat NODE_ENV production (`src/lib/otentikasi.ts`).

Pola yang berlaku di seluruh aplikasi: aksi server ada di `src/lib/aksi/`, dimulai dengan `wajibHakAksi`, menulis di dalam transaksi, dan punya pasangan berakhiran Formulir yang mengubah galat menjadi pesan. Halaman dimulai dengan `wajibHak`. Uang dihitung dengan Decimal di `src/lib/uang.ts`, tidak dengan angka biasa.

## 1. Jurnal dan buku besar

Harus selalu benar:
- Total debit sama persis dengan total kredit di setiap jurnal.
- Setiap jurnal punya satu perusahaan, dan akun yang dipakai milik perusahaan itu atau akun bersama.
- Akun kelompok tidak pernah menerima baris jurnal.
- Proyek di jurnal atau di barisnya milik perusahaan yang sama dengan jurnalnya.
- Saldo akun persediaan, piutang, hutang, uang muka, barang terkirim, dan barang belum ditagih sama dengan jumlah dokumennya, dengan toleransi Rp1.

Kode: `src/lib/akuntansi.ts` (`catatJurnal`, `ambilPemetaanAkun`), `src/lib/baganAkun.ts` (`pastikanAkunRinci`, `pastikanAkunMilik`), `src/lib/aksi/jurnal.ts` (`buatJurnalSeimbang`, `buatJurnalManual`), `src/lib/sinkron.ts` (`periksaSinkron`).
Jurnal juga ditulis langsung, tanpa lewat `catatJurnal`, di `src/lib/tutupBukuInti.ts`, `src/lib/aksi/asetTetap.ts`, `src/lib/aksi/pajak.ts`, `src/lib/aksi/prive.ts`, dan `src/lib/aksi/jurnal.ts`. Periksa keseimbangan di tiap tempat itu.
Penjaga database: trigger `baris_jurnal_proyek_sah`, `jurnal_proyek_sah`, `jurnal_proyek_ke_baris`, `proyek_pemilik_jurnal_sah`.
Bukti: `uji-buku-besar` menolak jurnal timpang dan memeriksa saldo; `uji-jurnal-perusahaan` menolak akun perusahaan lain; `uji-dimensi-proyek-baris` mencoba menembus trigger; `uji-sinkron-dokumen` memastikan tagihan negatif dan pembayaran atas dokumen tidak sah dilaporkan; `uji-sinkron` membandingkan buku besar dengan dokumen.
Jalankan: `for u in buku-besar jurnal-perusahaan jurnal-penjualan dimensi-proyek-baris sinkron sinkron-dokumen; do npx tsx skrip/uji-$u.ts || break; done`

Belum diuji atau belum dijaga: database tidak punya CHECK untuk debit sama dengan kredit maupun nilai negatif di BarisJurnal. SQL langsung atau penulis jurnal baru bisa menyimpan jurnal timpang, dan baru terlihat dari `periksaSinkron`.

## 2. Saldo dan tutup buku

Harus selalu benar:
- Dokumen bertanggal di tahun yang sudah ditutup ditolak, termasuk hapus dan pembalikannya.
- Tutup buku membuat satu jurnal penutup per perusahaan yang punya saldo laba rugi.
- Jumlah laba per perusahaan sama dengan laba gabungan.
- Tutup buku tidak bisa berjalan bersamaan dengan pencatatan dokumen di tahun yang sama.
- Hanya pengguna yang berhak atas semua perusahaan yang bisa menutup atau membuka tahun.

Kode: `src/lib/tutupBuku.ts` (`kunciTahunBuku`, `pastikanTahunTerbuka`, `barisJurnalPenutup`), `src/lib/tutupBukuInti.ts` (`tutupTahunDalamTransaksi`, `bukaKembaliTahunDalamTransaksi`, `periksaSiapTutup`), `src/lib/aksi/tutupBuku.ts`, `src/lib/laporan.ts` (`bacaPeriode`).
Penjaga database: indeks unik `PengajuanPerubahan_menunggu_tahun_key` (satu pengajuan menunggu per tahun). Kunci tahun adalah advisory lock, bukan constraint.
Bukti: `uji-tutup-buku` memeriksa isi jurnal penutup dan penolakan sesudahnya; `uji-tutup-buku-perusahaan` memeriksa laba per perusahaan; `uji-laporan` dan `uji-laporan-perusahaan` memeriksa neraca dan laba rugi; `uji-tanggal-wib` memeriksa tanggal hari ini dan larangan masa depan di sekitar tengah malam dan 07.00 WIB.
Jalankan: `for u in tutup-buku tutup-buku-perusahaan laporan laporan-perusahaan tanggal-wib; do npx tsx skrip/uji-$u.ts || break; done`

Belum diuji: `pastikanTahunTerbuka` harus dipanggil sendiri oleh tiap aksi. Tidak ada uji yang mendaftar semua penulis jurnal lalu memastikan panggilannya ada.

## 3. Penjualan dan piutang

Harus selalu benar:
- Jumlah dikirim dan jumlah difaktur tidak melebihi jumlah dipesan.
- Penerimaan ditambah potongan pajak tidak melebihi sisa faktur.
- Uang muka yang dipakai tidak melebihi uang muka yang tersedia.
- Retur tidak melebihi jumlah yang difaktur, dan membalik diskon menurut bagiannya.
- Uang retur yang dikembalikan tidak melebihi kelebihan bayar fakturnya, juga saat dikirim serentak (KEBIJAKAN-AKUNTANSI.md bagian 8m).
- Uang muka dari pesanan yang batal menjadi pendapatan satu kali, sebesar sisa yang belum dipakai faktur, dan tidak bisa dipakai lagi. Pembatalan dan faktur, surat jalan, uang muka, atau tagihan termin yang dikirim serentak tidak boleh sama-sama jadi.
- Pembayaran dan retur hanya untuk faktur yang disetujui dan tidak dibatalkan, dan sisanya dihitung sesudah induknya dikunci (KEBIJAKAN-AKUNTANSI.md bagian 8m).
- Faktur mengambil harga pokok dari surat jalan yang belum difaktur, dan satu surat jalan tidak dihitung dua kali.

Kode: `src/lib/pembatalanPesanan.ts` (`bacaRencanaBatal`), `src/lib/aksi/pembatalanPesanan.ts` (`batalkanPesanan`), `src/lib/pengembalianRetur.ts` (`sisaReturFaktur`, `pastikanPengembalianTertutup`), `src/lib/aksi/pengembalianRetur.ts` (`buatPengembalianReturPenjualan`), `src/lib/aksi/penjualan/pengirimanFaktur.ts` (`buatPengiriman`, `buatFaktur`), `src/lib/aksi/penjualan/penerimaanUangMuka.ts` (`buatPenerimaan`, `buatUangMuka`), `src/lib/aksi/penjualan/retur.ts` (`buatRetur`), `src/lib/penjualan/barisFaktur.ts` (`siapkanBarisFaktur`, `kunciBarisPesananPenjualan`), `src/lib/penjualan/nilaiDokumen.ts` (`ringkasanFaktur`), `src/lib/penjualan/barisRetur.ts` (`nilaiRetur`), `src/lib/akuntansi.ts` (`catatJurnalFakturPenjualan`, `catatJurnalPenerimaanPenjualan`, `catatJurnalReturPenjualan`, `catatJurnalPembatalanPesanan`), `src/lib/rencanaTermin.ts`, `src/lib/nomorCetak.ts`, `src/lib/dokumenSah.ts` (`pastikanDokumenSah`), `src/lib/kunciDokumen.ts` (`kunciFakturPenjualan`, `kunciFakturPembelian`, `kunciBarisPesananPembelian`, `kunciUangMukaPesanan`), `src/lib/penomoran.ts` (`nomorDokumenTerkunci`).
Penjaga database: `BarisPesananPenjualan_jumlahDifaktur_batas`, `BarisPengiriman_jumlahDifaktur_batas`, `KonsumsiSuratJalan_jumlah_positif`, `RencanaTermin_no_1_sampai_4`, `RencanaTermin_jumlah_positif`, `PembatalanPesanan_jumlah_tidak_negatif`, `UangMukaHangus_jumlah_positif`, `UangMukaHangus_uangMukaId_key`, `PembatalanPesanan_pesananId_key`.
Bukti: `uji-pengaman` menolak kirim, faktur, dan bayar berlebih satu per satu; `uji-konsumsi-sj`, `uji-konsumsi-sj-tahap2`, dan `uji-konsumsi-sj-lanjut` memeriksa pemakaian surat jalan; `uji-uang-muka`, `uji-diskon`, `uji-termin`, dan `uji-nilai-baris` memeriksa hitungannya; `uji-bayar-dokumen-sah` memeriksa status dokumen di penjualan dan pembelian; `uji-serentak-pembayaran` mengirim serentak di sembilan jalur (`UJI_PUTARAN` mengatur jumlah putaran, bawaan 8); `uji-serentak-nomor` mengirim bersamaan 28 jenis nomor di semua bagian dan melewati nomor 9999; `uji-dp-hangus` memeriksa pembatalan pesanan, laporannya, dan tujuh lomba serentak.
Jalankan: `for u in pengaman konsumsi-sj konsumsi-sj-tahap2 konsumsi-sj-lanjut uang-muka diskon termin nilai-baris baris-ganda bayar-dokumen-sah serentak-pembayaran serentak-nomor pengembalian-retur dp-hangus; do npx tsx skrip/uji-$u.ts || break; done`

Belum diuji:
- `uji-penjualan` hanya mencetak nilai yang diharapkan tanpa membandingkannya. Lulusnya skrip itu berarti alurnya tidak melempar galat, belum berarti angkanya benar.

## 4. Pembelian dan utang

Harus selalu benar:
- Jumlah diterima dan jumlah difaktur tidak melebihi jumlah dipesan.
- Pembayaran ditambah potongan tidak melebihi sisa faktur pembelian.
- Uang yang diterima kembali dari pemasok tidak melebihi kelebihan bayar fakturnya.
- Barang yang diterima tetapi belum ditagih tercatat di akunnya sampai faktur pemasok masuk.

Kode: `src/lib/aksi/pengembalianRetur.ts` (`buatPengembalianReturPembelian`), `src/lib/aksi/pembelian.ts` (`buatPenerimaanBarang`, `buatFakturPembelian`, `buatPembayaranPembelian`, `buatReturPembelian`), `src/lib/akuntansi.ts` (`catatJurnalPenerimaanBarang`, `catatJurnalFakturPembelian`, `catatJurnalPembayaranPembelian`).
Penjaga database: tidak ada. Berbeda dengan sisi penjualan, jumlah diterima dan jumlah difaktur di BarisPesananPembelian tidak punya CHECK.
Bukti: `uji-bayar-dokumen-sah`, `uji-serentak-pembayaran`, dan `uji-pengembalian-retur` di bagian 3 juga mencakup pembelian; `uji-persediaan` memeriksa selisih harga pesanan dan faktur; `uji-pajak` memeriksa PPN masukan dan PPh 23; `uji-satukan-pemasok` memeriksa penggabungan pemasok.
Jalankan: `for u in pembelian persediaan pajak satukan-pemasok hapus; do npx tsx skrip/uji-$u.ts || break; done`

Belum diuji: pesanan dengan barang yang sama di dua baris (Perlu diperiksa nomor 1). `uji-pembelian` juga hanya mencetak nilai harapan.

## 5. Kas dan bank

Harus selalu benar:
- Uang masuk dan keluar tercatat di akun yang ditandai kas atau bank.
- Semua dokumen, pembayaran, pelanggan, dan pemasok memakai rupiah dengan kurs 1.
- Kasbon karyawan selalu menyebut karyawannya.
- Mutasi bank yang sama tidak diimpor dua kali.
- Mutasi hanya dicocokkan dengan baris buku yang akun dan nominalnya sama.
- Transaksi antar perusahaan selalu menghasilkan dua jurnal.

Kode: `src/lib/aksi/jurnal.ts` (`buatKasMasuk`, `buatKasKeluar`, `periksaKasbon`), `src/komponen/kas-bank/HalamanKas.tsx` (`JENIS_KAS`), `src/lib/aksi/rekonsiliasi.ts` (`imporMutasi`, `cocokkanOtomatis`, `cocokkanManual`), `src/lib/mutasiBank.ts` (`bacaMutasi`, `sidikMutasi`), `src/lib/aksi/antarPerusahaan.ts` (`buatTransaksiAntarPerusahaan`), `src/lib/aksi/prive.ts` (`buatPrive`), `src/lib/baganAkun.ts` (`pastikanAkunKasBank`), `src/lib/arusKas.ts`, `src/lib/basisKas.ts`, `src/lib/mataUang.ts` (`wajibRupiah`, `wajibDokumenRupiah`).
Bukti: `uji-akun-kas` menolak akun yang bukan kas atau bank dan akun perusahaan lain di penerimaan, uang muka, pembayaran pembelian, kas masuk, dan kas keluar; `uji-rekonsiliasi`, `uji-prive`, `uji-basis-kas`, `uji-multi-perusahaan`, dan `uji-rupiah` (semua jalur masuk menolak mata uang selain IDR dan kurs selain 1); `uji-halaman-kas` menjaga kolom dan sisi debit kredit di halaman kas masuk dan kas keluar.
Jalankan: `for u in halaman-kas rekonsiliasi prive basis-kas rupiah multi-perusahaan pendapatan akun-kas; do npx tsx skrip/uji-$u.ts || break; done`

Belum dijaga:
- Akun tidak punya kolom aktif, jadi akun kas yang sudah tidak dipakai tetap bisa dipilih selama ditandai kas atau bank.
- Transaksi antar perusahaan tidak melewati persetujuan. Itu keputusan di KEBIJAKAN-AKUNTANSI.md bagian 8f, jadi yang diperiksa adalah siapa yang memegang haknya.

## 6. Persediaan dan harga pokok

Harus selalu benar:
- Stok per gudang tidak pernah negatif.
- Barang yang sedang dipinjam tidak bisa dijual atau dipinjam lagi.
- Harga pokok memakai rata-rata bergerak, dan nilai persediaan di buku sama dengan stok dikali harga pokok, dengan selisih pembulatan harga pokok ke dua desimal.
- Hasil beberapa transaksi stok yang bersamaan sama dengan mengerjakannya satu per satu.
- Penyesuaian yang disetujui ditolak bila stoknya sudah berubah sejak diajukan.
- Peminjaman dan laporan kerusakan tidak membuat jurnal.

Kode: `src/lib/stok.ts` (`kurangiStok`, `tambahStok`, `kunciBarangUrut`, `kunciStokUrut`, `pastikanStokTersedia`, `perbaruiHargaRata`, `ubahNilaiStok`), `src/lib/aksi/persediaan.ts`, `src/lib/aksi/peminjaman.ts` (`buatPeminjamanBarang`), `src/lib/aksi/kerusakan.ts` (`buatLaporanKerusakan`).
Penjaga database: `StokBarang_jumlah_tidak_negatif`, `BarisPeminjamanBarang_kembali_tidak_melebihi`, `BarisPeminjamanBarang_diajukan_kembali_tidak_melebihi`, `Barang_barang_wajib_milik_perusahaan`.
Bukti: `uji-persediaan`, `uji-peminjaman`, `uji-peminjaman-sendiri`, `uji-kerusakan`, `uji-antrean-gudang`, dan `uji-kunci-persetujuan`; `uji-serentak-stok` mengirim lima campuran transaksi stok bersamaan lalu membandingkan stok dan nilainya dengan buku besar.
Jalankan: `for u in persediaan peminjaman peminjaman-sendiri kerusakan antrean-gudang kunci-persetujuan serentak-stok; do npx tsx skrip/uji-$u.ts || break; done`

## 7. Penggajian dan pajak

Harus selalu benar:
- Satu karyawan digaji bulanan satu kali per bulan, dan honor per acara satu kali.
- Komponen gaji hanya diputuskan Pemilik atau Superadmin, dan bukan oleh pengajunya.
- Gaji yang sudah disetujui tidak dihapus; pembatalannya memakai jurnal pembalik.
- Setoran PPh 21 tidak melebihi yang terutang.
- PPh Final tercatat satu kali per perusahaan per bulan.
- Penyusutan aset berjalan berurutan, tanpa bulan yang terlewati.

Kode: `src/lib/penggajianHitung.ts` (`hitungGajiBulanan`, `pph21TerBulanan`, `pph21Tahunan`), `src/lib/penggajianSiapkan.ts` (`siapkanGajiBulanan`, `saldoKasbon`), `src/lib/aksi/penggajian.ts` (`buatGajiBulananBerincian`, `buatHonorEvent`, `putuskanKomponenGaji`), `src/lib/sdm.ts` (`susunJurnalPenggajian`), `src/lib/setoranPph21.ts` (`postingSetoranPph21`), `src/lib/integritasGaji.ts` (`periksaSubledgerGaji`), `src/lib/aksi/pajak.ts` (`catatPphFinal`), `src/lib/aksi/asetTetap.ts` (`jalankanPenyusutanBulanan`, `lepasAset`).
Penjaga database: indeks unik `Penggajian_gaji_bulanan_unik` dan `Penggajian_honor_event_unik`, CHECK `Penggajian_honor_lengkap`.
Bukti: `uji-pph21` memeriksa angka TER dan Pasal 17; `uji-payroll-gabungan` memeriksa alur gaji, kasbon, dan setoran; `uji-penggajian` memeriksa jurnal pembalik.
Jalankan: `for u in pph21 payroll-gabungan penggajian pajak pph-final aset-tetap pelepasan-aset log-sdm; do npx tsx skrip/uji-$u.ts || break; done`

Perlu diingat: `uji-penggajian` membuat gajinya lewat `src/lib/penggajianLama.ts`, yang tidak dipakai aplikasi. Jalur yang dipakai diuji di `uji-payroll-gabungan`.
Belum diperiksa: kecocokan tabel tarif dengan peraturan terbaru. Uji hanya membandingkan kode dengan angka yang ditulis di uji itu sendiri.

## 8. Persetujuan

Harus selalu benar:
- Pembuat atau pengaju dokumen tidak bisa menyetujui dokumennya sendiri.
- Jurnal, stok, dan status berubah dalam satu transaksi, dan hanya satu kali walau tombol ditekan bersamaan.
- Dokumen yang belum disetujui tidak punya jurnal.
- Isi rancangan yang sudah disetujui tidak bisa diubah.

Kode: `src/lib/persetujuan.ts` (`BERKAS`, `pastikanTransisi`, `pastikanBukanPengaju`, `persetujuanWajib`), `src/lib/aksi/persetujuan.ts` (`ajukanDokumen`, `setujuiDokumen`, `tolakDokumen`), `src/lib/ajukanPerubahan.ts` (`buatPengajuanPerubahan`), `src/lib/pengajuanPerubahan.ts`, `src/lib/persetujuanAcuan.ts` (`hargaResmi`, `hitungResmi`).
Objek `BERKAS` mendaftar 13 jenis dokumen; mulai dari sana untuk melihat apa yang dikerjakan saat disetujui.
Penjaga database: trigger `persetujuan_rancangan_tetap` dan `persetujuan_rancangan_tetap_kosongkan`, CHECK `PengajuanPerubahan_isian_jenis_check`, indeks unik `PengajuanPerubahan_menunggu_barang_key` dan `PengajuanPerubahan_menunggu_item_biaya_key`.
Bukti: `uji-persetujuan` memeriksa alur dan pemisahan tugas; `uji-kunci-persetujuan` menyetujui dari dua koneksi sekaligus; `uji-persetujuan-acuan` dan `uji-pengajuan-perubahan` memeriksa rancangan dan perubahan data induk.
Jalankan: `for u in persetujuan kunci-persetujuan persetujuan-acuan pengajuan-perubahan; do npx tsx skrip/uji-$u.ts || break; done`

Perlu diingat: saklar persetujuan bisa dimatikan di pengaturan. Saat mati, dokumen langsung disetujui dengan pembuatnya sebagai penyetuju.

## 9. Hapus dan batal dokumen

Harus selalu benar:
- Dokumen yang sudah punya turunan (faktur yang sudah dibayar, surat jalan yang sudah difaktur) tidak bisa dihapus.
- Menghapus dokumen mengembalikan stok, harga pokok, progres pesanan, dan jurnalnya sekaligus.
- Jurnal otomatis dan jurnal penutup tidak bisa dihapus langsung.
- Menghapus Pembatalan Pesanan mengembalikan status pesanan dan uang mukanya, dan jurnal pendapatannya hilang.
- Setiap penghapusan tercatat di log aktivitas.

Kode: `src/lib/aksi/hapusDokumen.ts` (`hapusDokumen`: hak, akses perusahaan, kunci, lalu `PENGHAPUS`), satu fungsi per jenis dokumen di `src/lib/hapus/` (misalnya `src/lib/hapus/penjualan.ts` (`hapusFaktur`, `hapusPembatalanPesanan`) dan `src/lib/hapus/bersama.ts` (`hapusJurnal`)), `src/lib/log.ts`.
Bukti: `uji-hapus` menghapus satu rantai penjualan dan pembelian lalu memeriksa sinkron di tiap langkah; `uji-jurnal-penjualan` menghapus faktur ber-fee dan pesanan bertermin; `uji-log` memeriksa catatannya.
Jalankan: `for u in hapus jurnal-penjualan log kop-sampah; do npx tsx skrip/uji-$u.ts || break; done`

Perlu diingat: jurnal dokumen biasa dihapus fisik, bukan dibalik. Jejaknya hanya ada di log aktivitas. Yang memakai jurnal pembalik hanya penggajian yang disetujui, setoran PPh 21, dan alokasi biaya proyek.

## 10. Hak akses dan lingkup perusahaan

Harus selalu benar:
- Setiap aksi dan halaman memeriksa hak di server; menyembunyikan tombol saja tidak cukup.
- Pengguna yang dibatasi ke satu perusahaan tidak melihat atau mengubah dokumen perusahaan lain, termasuk lewat alamat langsung, cetak, dan unduhan.
- Peran Gudang, Kru, dan Guest tidak menerima harga atau nilai uang di respons server.
- API integrasi hanya menerima permintaan bertanda tangan HMAC berumur paling lama 5 menit dan menolak yang datang lewat proxy.

Kode: `src/lib/hakAkses.ts` (`hitungHakPengguna`, `bolehLihatHarga`, `hakUangDitolak`, `PERAN_TANPA_HARGA`), `src/lib/otentikasi.ts` (`wajibHak`, `wajibHakAksi`, `penggunaSaatIni`), `src/lib/perusahaan.ts` (`aksesPerusahaan`, `pastikanTerakses`, `lingkupPerusahaan`, `pastikanGudangMilik`, `pastikanBarangMilik`), `src/lib/integrasi/tanda.ts` (`periksaTanda`), `src/lib/integrasi/masuk.ts` (`ruteIntegrasi`).
Bukti: `uji-hak-akses`, `uji-hak-akses-baru`, `uji-akses-perusahaan`, `uji-lingkup-perusahaan`, `uji-harga-gudang`, dan `uji-harga-dokumen-gudang`. Dua yang terakhir memeriksa isi respons mentah. API integrasi diuji di `uji-payroll-gabungan`: tanda tangan salah, kedaluwarsa, lewat proxy, dan kiriman ulang.
Jalankan: `for u in hak-akses hak-akses-baru peran-tambahan akses-perusahaan lingkup-perusahaan lingkup-halaman perusahaan-aksi harga-gudang harga-dokumen-gudang; do npx tsx skrip/uji-$u.ts || break; done`

Perlu diingat: pengguna tanpa baris di tabel AksesPerusahaan berhak atas semua perusahaan. Akun baru yang lupa diatur mendapat akses ke semuanya, sebatas hak perannya.
Belum diuji: tidak ada uji yang mendaftar semua aksi dan halaman lalu memastikan `wajibHakAksi` atau `wajibHak` dipanggil.

## 11. Login dan sandi

Harus selalu benar:
- Sandi disimpan sebagai hash scrypt, token sesi sebagai SHA-256.
- Lima kegagalan per akun atau dua puluh per alamat IP dalam 15 menit menahan percobaan berikutnya.
- Semua sesi pengguna dicabut saat sandinya berganti.
- Permintaan atur ulang sandi menjawab sama untuk akun yang ada maupun tidak ada, dan paling banyak lima kali per alamat IP dalam 15 menit.
- Alamat IP dibaca dari sisi proxy (`JUMLAH_PROXY`, lihat DEPLOY.md), dan alamat pribadi tidak dihitung sebagai satu orang di batas atur ulang.

Kode: `src/lib/aksi/otentikasi.ts` (`masuk`, `buatPemilikPertama`, `gantiKataSandi`, `mintaAturUlang`, `pakaiTautanAturUlang`), `src/lib/kataSandi.ts`, `src/lib/batasMasuk.ts`, `src/lib/aksi/pengguna.ts` (`buatTautanAturUlang`), `src/proxy.ts`.
`src/proxy.ts` hanya melihat ada tidaknya cookie. Pemeriksaan sesi yang sebenarnya ada di `penggunaSaatIni`.
Bukti: `uji-batas-masuk`, `uji-batas-atur-ulang`, `uji-lupa-kata-sandi`, dan `uji-lupa-kata-sandi-notifikasi`.
Jalankan: `for u in batas-masuk batas-atur-ulang lupa-kata-sandi lupa-kata-sandi-notifikasi; do npx tsx skrip/uji-$u.ts || break; done`

Belum diuji: `masuk` dan `buatPemilikPertama` lewat HTTP, dan tujuan sesudah login (Perlu diperiksa nomor 2 dan 3).

## 12. Berkas dan cetak

Harus selalu benar:
- Berkas hanya terlihat oleh pengguna yang berhak atas dokumen tempat berkas itu menempel.
- Jenis berkas ditentukan dari isinya; SVG dan berkas yang tidak dikenal ditolak.
- Tautan publik punya masa berlaku, bisa dicabut, dan hanya hash tokennya yang disimpan.
- Cetak memeriksa hak, perusahaan, dan hak melihat harga, lalu mencatatnya di log.

Kode: `src/lib/lampiran/simpan.ts` (`simpanBerkas`), `src/lib/lampiran/akses.ts` (`ambilBerkasTerlihat`, `bolehAksesBerkas`), `src/lib/lampiran/tautan.ts` (`buatTautanBagiBerkas`, `bacaTautanPublik`), `src/lib/lampiran/daftar.ts` (`bacaUntukDikirim`), `src/lib/tipeBerkas.ts`, `src/app/api/berkas/[id]/route.ts`, `src/app/b/[token]/route.ts`, `src/app/cetak/[jenis]/[id]/route.ts`, `src/app/api/foto/[id]/route.ts`.
Penjaga database: `Berkas_ukuran_dalam_batas`, `Notifikasi_tautan_internal`, `Notifikasi_tautan_tanpa_kendali`.
Bukti: `uji-berkas`, `uji-rute-cetak`, `uji-cetak`, `uji-simpan-pdf`, dan `uji-pustaka-bersama`.
Jalankan: `for u in berkas rute-cetak cetak simpan-pdf pustaka-bersama nomor-cetak; do npx tsx skrip/uji-$u.ts || break; done`

Belum diuji: hasil cetak dilihat mata. Uji memeriksa teks dan posisi yang direkam, bukan tampilan PDF.

## 13. Leo

Harus selalu benar:
- Leo hanya menawarkan panduan yang sesuai hak penggunanya.
- Pertanyaan yang menyentuh sandi dijawab dari panduan dan tidak dikirim ke layanan AI.
- Jawaban AI yang tidak lolos pemeriksaan diganti jawaban panduan.
- Hanya Pemilik dan Superadmin yang punya hak buku besar yang mendapat jawaban angka (`bolehTanyaData`). Hak tiap alat dan perusahaan yang boleh dilihat diperiksa lagi sebelum membaca.
- Angka dibaca aplikasi sendiri di transaksi READ ONLY, dan hanya bila seluruh kalimat cocok dengan satu bentuk terdaftar yang artinya satu. Selain itu Leo memberi tombol pilihan atau menolak tanpa angka.
- Kimi tidak pernah menerima hasil bacaan. Untuk pertanyaan data di luar daftar bentuk, yang dikirim hanya kalimat pengguna yang sudah disamarkan (paling panjang 500 huruf), dan jawabannya hanya dipakai untuk mengenali jenis pertanyaannya. Untuk pertanyaan cara pakai, yang dikirim kalimat yang disamarkan, nama halaman yang dibuka, peran, dan panduan menurut hak penanya.

Kode panduan dan AI: `src/app/api/leo/route.ts`, `src/lib/leo.ts` (`topikUntuk`), `src/lib/leoObrolan.ts` (`jawabLeo`), `src/lib/ai/leoKimi.ts` (`jawabLeoAi`, `pesanPengguna`, `periksaJawaban`), `src/lib/ai/samarkan.ts` (`menyentuhSandi`, `memuatRahasia`, `samarkan`), `src/lib/ai/batasLeo.ts` (`pakaiJatah`), `src/lib/ai/kimi.ts` (`kimiAktif`, `tanyaKimi`).
Kode data: `src/lib/ai/data/hakData.ts` (`bolehTanyaData`, `hakBaca`, `jalankanAlat`, `bacaSaja`), `src/lib/ai/data/jawabBentuk.ts` (`jawabBentuk`), `src/lib/ai/data/jawabKimi.ts` (`jawabData`), `src/lib/ai/bentukData.ts` (`daftarBentuk`, `bacaBentuk`), `src/lib/ai/alatData.ts` (`SIFAT`), `src/lib/ai/periodeData.ts` (`bacaWaktu`). Aturan jawabannya di docs/LEO-DATA.md.
Bukti: `uji-leo-ai` memakai layanan tiruan; `uji-leo-target` memeriksa panduan dan hitungan Target & Forecast; `uji-leo-data`, `uji-bentuk-leo-data`, `uji-peran-leo-data`, dan `uji-tanggal-sama-leo-data` membandingkan jawaban dengan SQL tersendiri.
Jalankan: `for u in leo-ai leo-target target-integrasi; do npx tsx skrip/uji-$u.ts || break; done`, lalu `npm run siapkan-leo` dan `npm run uji-leo` di database kosong yang namanya memuat leo_data.

Belum diuji: jatah 10 pertanyaan per menit dan 150 per hari disimpan di memori proses, jadi kembali nol saat aplikasi dimulai ulang dan tidak dibagi bila prosesnya lebih dari satu.

## 14. CRM

Harus selalu benar:
- Lead baru memakai tahap dan sumber milik perusahaannya, dan PIC-nya pengguna yang berhak membuka CRM.
- Pipeline tiap perusahaan diawali tahap Berjalan dan selalu punya tahap Menang dan Kalah. Lead yang dipindah ke Kalah wajib beralasan.
- Satu lead menjadi paling banyak satu pelanggan, juga saat tombolnya ditekan bersamaan.
- Lead diarsipkan, tidak dihapus. Lead terarsip tidak bisa diubah, dikonversi, atau dibuatkan penawaran.
- Penawaran dari lead memakai perusahaan lead itu.
- CRM tidak menulis jurnal.

Kode: `src/lib/aksi/crm.ts` (`buatLead`, `pindahTahapLead`, `konversiLeadKePelanggan`, `tautkanLeadKePelanggan`, `arsipkanLead`, `buatTindakLanjut`, `hapusTahapLead`), `src/lib/crm/pengaturan.ts` (`validasiRujukanLead`, `periksaInvarianTahap`, `kunciPengaturanCrm`), `src/lib/crm/konversi.ts` (`kunciLeadAktif`, `pastikanLeadUntukPenawaran`, `cariPelangganMirip`, `kodePelangganBerikutnya`), `src/lib/crm/isian.ts` (`bacaIsianLead`), `src/lib/crm/statistik.ts` (`statistikCrm`), `src/lib/crm/daftar.ts` (`whereLead`), `src/lib/pengingat.ts` (`periksaPengingatTindakLanjut`).
Penjaga database: `Lead_nilaiEstimasi_tidak_negatif`, `TahapLead_urutan_positif`, `TahapLead_perusahaanId_nama_key`, `SumberLead_perusahaanId_nama_key`.
Bukti: `uji-crm` memeriksa hak, isian, tahap, konversi, arsip, tindak lanjut, dan statistik; `uji-penawaran-lead` memeriksa penawaran dari lead; `uji-crm-halaman` memeriksa saringan dan tautan; `uji-serentak-nomor` mengonversi delapan lead sekaligus.
Jalankan: `for u in crm crm-halaman penawaran-lead; do npx tsx skrip/uji-$u.ts || break; done`

## Perlu diperiksa

Nomor 1 sampai 4 berasal dari membaca kode dan belum diulang.

1. `buatFakturPembelian` mencari baris pesanan menurut barang, sehingga barang yang muncul di dua baris menumpuk di baris pertama.
2. `tujuanAman` di `src/lib/aksi/otentikasi.ts` menolak alamat berawalan dua garis miring, tetapi tidak menolak garis miring diikuti garis miring terbalik, yang dibaca browser sebagai alamat luar.
3. Token atur ulang sandi di tabel PermintaanAturUlang disimpan apa adanya selama 24 jam, sedangkan token sesi disimpan sebagai hash.
4. Uang muka dari pesanan batal selalu menjadi pendapatan. Mengembalikannya ke pelanggan belum punya dokumen, dan sisa pesanan yang sudah difaktur sebagian belum bisa dibatalkan.
5. Batas hari laporan (`bacaPeriode` di `src/lib/laporan.ts`) dan tahun buku dibaca dari zona proses server. Env TZ server harus Asia/Jakarta; docker-compose.yml dan DEPLOY.md menyetelnya. Di proses UTC, transaksi pukul 00.00 sampai 07.00 WIB masuk hari sebelumnya.
6. Harga Beli barang yang diubah tangan saat stoknya masih ada mengubah nilai stok tanpa jurnal, sehingga nilai persediaan berbeda dari buku besar sampai dibuatkan penyesuaian.

Dokumen lama yang bertentangan dengan kode:

- KEBIJAKAN-AKUNTANSI.md bagian 8c menulis peminjaman tidak lewat persetujuan. Kode punya jenis peminjaman di `BERKAS`, dan `src/lib/aksi/peminjaman.ts` menolak pengembalian sebelum dokumennya disetujui.
- ARCHITECTURE.md bagian 6.4 menyebut 22 jenis dokumen berhak, sedangkan `uji-hak-akses` menghitung 39.

## Tidak perlu dibaca

- `src/prisma-klien/`: dibangkitkan dari `prisma/schema.prisma` oleh `npm run siapkan` dan tidak ada di git. Baca skemanya.
- `prisma/migrations/`: riwayat yang tidak boleh diubah. Buka hanya untuk isi CHECK atau trigger yang disebut di atas.
- `docs/kode/`: catatan yang dulu berupa komentar kode. Cari menurut nama fungsi bila alasannya tidak jelas, tidak perlu dibaca urut.
- `docs/KONSEP-GUFINN-PRODUKSIA.md` dan AUDIT.md: konsep yang belum dibangun dan riwayat perbaikan lama.
- `src/aset-cetak/` dan `skrip/data/`: aset cetak dan data masukan impor, tanpa logika.
- `src/lib/cetak/mesin/`: penggambar kanvas dan tabel PDF. Salahnya terlihat di cetakan, dan angkanya sudah dihitung sebelum sampai ke sini.
- `skrip/impor-*.ts`, `skrip/ukur-*.ts`, `skrip/asap-*.ts`: alat yang dijalankan tangan. Baca hanya sebelum menjalankannya terhadap produksi.
