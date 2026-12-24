# Catatan kode: skrip data

Skrip sekali jalan untuk impor, penyatuan, rekonsiliasi, dan penyiapan data. Isinya cara pakai, syarat aman, dan akibat bila dijalankan.

Berkas yang dibahas:

- `skrip/bantuan.ts`
- `skrip/cetak-bagan-akun.ts`
- `skrip/impor-acuan-event.ts`
- `skrip/impor-contoh-rab.ts`
- `skrip/impor-integrasi-absen.ts`
- `skrip/impor-katalog-biaya.ts`
- `skrip/impor-katalog.ts`
- `skrip/impor-pesanan-wa.ts`
- `skrip/node-sqlite.d.ts`
- `skrip/rekonsiliasi-absen.ts`
- `skrip/satukan-pemasok.ts`
- `skrip/siapkan-produksi.ts`
- `skrip/tujuan-basis-data.ts`
- `skrip/ukur-leo-ai.ts`
- `skrip/ukur-leo.ts`
- `skrip/ukur-obrolan.ts`
- `skrip/isi-contoh-data-leo.ts`
- `skrip/isi-tepi-data-leo.ts`
- `skrip/ukur-leo-data.ts`

## skrip/bantuan.ts

- `jalankan`: Pembantu bersama skrip regresi (skrip/uji-\*.ts). Skrip memanggil aksi server langsung tanpa HTTP: redirect dan revalidatePath melempar galat khusus Next yang di sini dianggap sukses; hasilnya diperiksa dari basis data.
- `jalankan`: redirect, revalidatePath, dan cookies() (buat sesi) hanya berjalan di dalam permintaan HTTP
- `formulir`: FormData dari objek; nilai objek/array diserialisasi JSON (baris dokumen).
- `sebagai`: Menjalankan `fn` sebagai pengguna sungguhan (dibaca dari tabel Pengguna lewat UJI_PENGGUNA). Dibutuhkan uji alur persetujuan: pemisahan tugas membandingkan id pengguna, jadi pengaju dan pemeriksa harus dua identitas berbeda yang benar-benar ada di basis data.
- `aturPersetujuan`: Menyalakan / mematikan alur persetujuan untuk skrip uji.

  Di dalam skrip uji alur persetujuan MATI secara bawaan (lihat persetujuanWajib di src/lib/persetujuan.ts), supaya skrip lama yang memeriksa "buat dokumen → jurnalnya langsung ada" tetap berlaku. Skrip yang memang menguji alur persetujuan memanggil `aturPersetujuan(true)`.
- `harusDitolak`: Aksi harus melempar galat yang memuat `potongan`; lolos (termasuk redirect/revalidate) = gagal uji.
- `buangPenggajianUji`: Membuang dokumen Penggajian uji secara fisik, termasuk jurnal asal dan jurnal pembaliknya. Hanya untuk bersih-bersih skrip uji: aplikasi membatalkan penggajian yang sudah disetujui lewat jurnal pembalik (hapusDokumen "penggajian").

## skrip/cetak-bagan-akun.ts

- Berkas: Mencetak Bagan Akun Standar sebagai tabel Markdown (dipakai untuk BAGAN-AKUN.md). Pakai: npx tsx skrip/cetak-bagan-akun.ts

## skrip/impor-acuan-event.ts

- `BarangMentah`: Memuat acuan RAB per jenis event dan barang per pemasok dari berkas di luar repo (isinya harga asli).

  ```text
    npx tsx skrip/impor-acuan-event.ts --acuan=<folder> [--barang=<berkas.json> --perlu-dicek=<slug,slug>] [--terapkan]
  ```

  Tanpa --terapkan hanya mencetak rencana. Aman diulang: acuan bersidik sama dilewati, barang di-upsert per pemasok dan kunci sumber. Pemasok dicari lewat nama lalu nama lainnya, dan tidak dibuat; nama yang tidak ditemukan dilaporkan. --perlu-dicek wajib ada bersama --barang (boleh kosong) supaya acara yang sumbernya belum pasti tidak lolos tanpa tanda. Slug = bagian kunciSumber sebelum "|".
- `main > baris`: kunciSumber baris anggaran hasil impor berawalan "\<penanda>:", jadi yang dibandingkan bagian sesudah titik dua pertama

## skrip/impor-contoh-rab.ts

- `BarangMentah`: Memuat RAB acara lama sebagai contoh rancangan (ContohRab) dari berkas di luar repo (isinya harga asli).

  ```text
    npx tsx skrip/impor-contoh-rab.ts --rab=<folder> [--terapkan]
  ```

  Jalankan sesudah skrip/impor-acuan-event.ts, karena jenis event-nya harus sudah ada. Tanpa --terapkan hanya mencetak rencana. Aman diulang: contoh bersidik sama dilewati. Rancangan yang sudah dibuat tidak ikut berubah, karena isinya disalin saat dibuat.
- `VERSI`: Naikkan bila cara ubah di bawah berganti, supaya impor ulang menulis lagi.
- `bagian > barang > netSatuan`: NET 0 di RAB lama berarti tidak dicatat, bukan gratis, jadi dibiarkan kosong supaya Pemilik mengisinya
- `main > urut`: contoh dengan barang terbanyak di depan, yang ditahan selalu paling belakang

## skrip/impor-integrasi-absen.ts

- `CrewAbsen`: Impor satu kali (idempoten) dari dproabsent dan dproduction ke Produksia (brief integrasi absen):

  1. crew dproabsent (User peran CREW) menjadi Karyawan perusahaan utama, kunci absenUserId;
  2. 51 acara absen ditautkan ke Proyek lewat TautanAcaraAbsen (tabel keputusan di bawah), acara tanpa padanan dibuatkan Proyek baru di utama bertanda "dibuat dari absen";
  3. honor lama dproduction (Assignment) menjadi ArsipHonorLama NONAKTIF tanpa jurnal.

  Sumber dibaca dari berkas JSON hasil ekspor SELECT saja (ekspor-sumber.sh), bukan koneksi langsung, jadi skrip ini tidak pernah menyentuh basis data sumber. Berkas sumber berisi nomor HP dan rekening: jangan dicetak.

  Pakai:  npx tsx skrip/impor-integrasi-absen.ts --sumber \<folder> [--terapkan] [--laporan \<berkas.json>] Tanpa --terapkan hanya menghitung dan mencetak ringkasan (tidak menulis). Menjalankan ulang aman: karyawan dicocokkan lewat absenUserId, tautan lewat absenEventId, Proyek baru lewat kode ABS-\<id>, arsip lewat id Assignment. Menjalankan ulang tidak menimpa perubahan sesudah impor pertama (temuan tinjau T1 no. 6): karyawan yang sudah ada hanya diisi kolom yang masih kosong (status tidak disentuh; sinkron berikutnya lewat API integrasi), tautan acara yang sudah ada tidak diubah, dan Proyek ABS-\* yang pernah dibuat lalu dihapus tidak dibuat lagi (dicatat di StatusIntegrasi "impor_absen_proyek_dibuat"). Kode CRW-\* yang sudah dipakai karyawan lain dilaporkan sebagai bentrok dan dilewati. Dengan --terapkan semua penulisan berjalan dalam satu transaksi.
- `KEPUTUSAN`: Keputusan pencocokan 51 acara absen. KUAT = tanggal beririsan dan nama/klien jelas sama. DIPERIKSA = diputuskan manual dari tanggal, nama, klien, dan lokasi (alasan di kolom ketiga). BARU = tidak ada padanan, Proyek dibuat.
- `waktu`: Waktu sumber (Prisma, kolom tanpa zona) disimpan UTC.
- `rekeningDari`: Isi bankAccount dproabsent sering bukan nomor rekening ("...", 4 digit). Hanya 5 sampai 20 digit yang dipakai.
- `jarakHari`: Selisih hari antar dua rentang tanggal (0 = beririsan), memakai tanggal jam dinding server.
- `main > kini`: hanya kolom yang masih kosong; nama dan status yang sudah ada tidak ditimpa
- `main > imporLama`: Impor pertama sebelum penanda ini ada sudah membuat semua Proyek ABS-\*; tandai semuanya supaya yang sudah dihapus manual tidak dibuat lagi.
- `main`: tautan yang sudah ada (termasuk yang dipindah atau dilepas sesudahnya) tidak diubah
- `main > normal`: Event dproduction ke Proyek lewat acara absen bernama sama (huruf dan angka saja, huruf kecil): ke-49 event lama juga tercatat di dproabsent, jadi tautannya mengikuti keputusan pencocokan acara di atas. Tanggal WorkspaceEvent dproduction adalah tanggal kerja di aplikasi lama, bukan tanggal acara, jadi tidak dipakai untuk mencocokkan.
- `main > lama`: isi honor tidak pernah diubah; hanya tautan karyawan dan proyek yang disegarkan bila hasil pencocokan berubah
- `pesanAman`: Pesan galat ringkas tanpa isi data (temuan tinjau T1 no. 10): galat Prisma memuat argumen kueri (bisa berisi nomor HP atau rekening), jadi hanya nama, kode, dan baris pertama yang dicetak.

## skrip/impor-katalog-biaya.ts

- `BERKAS_BAWAAN`: Impor Katalog Biaya dari berkas usulan ekstraksi kwitansi dan proposal (kontrak: KONTRAK-KATALOG.md).

  ```text
    npx tsx skrip/impor-katalog-biaya.ts [--berkas=PATH] [--peta-kategori=PATH] [--buat-kategori] [--terapkan]
  ```

  Bawaan hanya menampilkan rencana tanpa menulis apa pun. --terapkan menulis dalam satu transaksi. Dijalankan dua kali tidak menggandakan: item yang sudah ada (nama sama tanpa beda huruf besar) tidak diubah, hanya kategori yang belum tertaut ditambahkan; beda harga dilaporkan untuk diajukan lewat halaman Katalog Biaya. Item perluDicek masuk berstatus menunggu verifikasi, item berharga 0 ditandai perlu dicek dan Pemilik diberi notifikasi.

  Kategori usulan yang tidak cocok dengan kategori yang ada dipetakan lewat skrip/peta-kategori-katalog.json, atau berkas lain lewat --peta-kategori (bentuk {"peta": {"nama usulan": "nama kategori"}} atau objeknya langsung). Yang tetap tidak cocok dilaporkan sebagai "belum terpetakan" dan dilewati; kategori baru (urutan 1000) hanya dibuat dengan --buat-kategori, dipakai sesudah user menyetujui daftar itu.
- `bacaPeta`: Membaca berkas peta: {"peta": {...}} atau objek nama usulan ke nama kategori langsung.
- `main > kategoriKosong`: sama dengan aplikasi (pastikanAdaKategori): tabel kategori yang masih kosong diisi 9 kategori bawaan dulu

## skrip/impor-katalog.ts

- `rp`: Impor katalog harga dari berkas JSON hasil ekstrak proposal.

  ```text
    npx tsx skrip/impor-katalog.ts [berkas.json] [--periksa | --terapkan]
  ```

  Bawaan berkas: skrip/data/katalog-pertukin-089.json (proposal 089/DPRO/P7/XII/2026).

  ```text
    --periksa   hanya mencocokkan total dengan PDF dan menampilkan rencana, tanpa membuka basis data.
    (bawaan)    uji kering: impor dijalankan penuh di satu transaksi lalu DIBATALKAN, jadi hitungan dan galatnya
                sama dengan impor sungguhan tetapi tidak ada yang tersimpan (tinjauan akhir no. 9).
    --terapkan  menulis kategori dan item ke perusahaan di berkas (idempoten: aman dijalankan ulang; item hasil impor
                versi pertama dikurasi sekali, sesudahnya tidak diubah lagi).
  ```

  Basis data dari DATABASE_URL.
- `main > BATAL`: uji kering: galat penanda di akhir transaksi membatalkan semua penulisan

## skrip/impor-pesanan-wa.ts

- `TEKS`: Memuat pesanan vendor dari basis data SQLite bot WhatsApp (tabel `pesanan`) ke PesananWaPemasok.

  ```text
    npx tsx skrip/impor-pesanan-wa.ts --berkas=<vendor.db> [--terapkan] [--produksi]
  ```

  Kuncinya periode + chat: semua baris satu chat dalam satu periode diganti dengan isi berkas, pasangan lain dibiarkan. Yang isinya sama tidak ditulis ulang, jadi aman diulang. Sumbernya chat pribadi: keluaran, log, dan pesan galat skrip ini hanya berisi jumlah, tidak pernah isi baris.
- `main`: nama kontak (di_sheet = 0) tidak ditautkan walau kebetulan sama dengan nama pemasok
- Pada `main().catch((e) => {`: pesan galat Prisma dan SQLite bisa mengutip isi baris, jadi hanya jenis dan kodenya yang dicetak

## skrip/node-sqlite.d.ts

- `"node:sqlite"`: node:sqlite ada sejak Node 22, tetapi @types/node 20 belum mengenalnya. Hapus berkas ini sesudah @types/node naik ke 22.

## skrip/rekonsiliasi-absen.ts

- Pada `rekonsiliasiAbsen()`: Jalankan rekonsiliasi dengan dproabsent sekarang (tanpa menunggu jadwal malam): `npx tsx skrip/rekonsiliasi-absen.ts`.

## skrip/satukan-pemasok.ts

- `Tx`: Menyatukan pemasok kembar menurut daftar di luar repo (isinya nama vendor asli), sekaligus mengisi bidang usaha, jumlah acara menurut RAB, dan nama lain.

  ```text
    npx tsx skrip/satukan-pemasok.ts --daftar=<berkas.json> [--terapkan] [--produksi]
    npx tsx skrip/satukan-pemasok.ts --hanya=<berkas.json> [--terapkan] [--produksi]
    npx tsx skrip/satukan-pemasok.ts --batal [--terapkan] [--produksi]      membatalkan langkah terakhir
                                                                           (pemasok yang sudah diubah orang dibiarkan)
  ```

  --hanya dijalankan sesudah penyatuan: hanya pemasok di daftar itu yang tinggal, yang lain dikeluarkan bersama nama lain dan barangnya. Berkasnya: [{ "kode", "nama", "usaha", "bidang", "kontak", "namaLain": [] }]. Pemasok yang dipakai dokumen pembelian, dibuat pengguna, atau sudah punya isian kontak dari orang tidak dikeluarkan.

  Berkas: { "tahunAcara": 2026, "vendor": [{ "nama", "bidang", "jumlahAcara", "gabung": [nama di Pemasok], "alias": [] }] }

  Tanpa --terapkan hanya mencetak rencana. Semua ditulis dalam satu transaksi dan aman diulang. Rujukan ke Pemasok dicari dari katalog PostgreSQL, jadi tabel baru ikut pindah. Baris anggaran tidak diubah: nama vendor di sana dikenali lewat AliasPemasok. Bidang yang sudah diisi orang tidak ditimpa. Keadaan awal disimpan di PenyatuanPemasok untuk --batal.
- `Kelompok`: Baris disimpan sebagai teks jsonb dari PostgreSQL supaya angka dan waktunya kembali persis.
- `IsiKeluar`: Catatan langkah --hanya di PenyatuanPemasok.isi; langkah penyatuan berupa larik Kelompok.
- `AWALAN_ID_IMPOR`: Id pemasok dari impor RAB. Yang idnya lain dibuat pengguna.
- `KOLOM_DAFTAR`: Kolom yang diisi --hanya dari berkasnya.
- `cariRujukan`: Semua kolom yang merujuk Pemasok menurut kunci asing. Kolom pemasokId tanpa kunci asing dianggap salah skema.
- `kunciTabel`: Menahan tulisan lain ke Pemasok dan semua perujuknya sampai transaksi selesai, supaya tidak ada baris baru yang ikut terhapus.
- `satukan > catatan`: jalan ulang: pemasok hasil penyatuan sebelumnya tetap yang dipertahankan, dan yang sudah diubah orang tidak dikembalikan
- `satukan > lewatAlias`: sudah disatukan pada jalan sebelumnya: namanya tinggal alias (dan mungkin sudah diganti orang)
- `satukan`: mis. pemasoknya diganti nama orang; belum tentu masih vendor yang sama, jadi tidak digabung dan vendor lain tetap jalan
- `satukan > bobot`: urutan pilihan: hasil penyatuan sebelumnya, pemilik nama lain, lalu yang namanya sama dengan vendornya
- `satukan`: dilepas orang sesudah penyatuan
- `satukan > barang`: baris RAB yang sama tercatat di beberapa nama yang kini satu: sisakan satu, utamakan milik target
- `satukan > punyaTarget`: dokumen yang sudah milik target sebelum penyatuan; selain ini dan yang dipindah berarti dokumen baru saat batal
- `hanya`: yang sudah diubah orang sesudah langkah ini dibiarkan
- `hanya > milikTerpilih`: nama yang masih menunggu dilebur tidak boleh ikut keluar bersama barangnya
- `hanya`: nama lain dan barang ikut (CASCADE), pesanan WhatsApp dilepas (SET NULL)
- `tanpaTautanHilang`: Baris barang yang proyek atau baris anggarannya sudah dihapus kembali tanpa tautan itu, sama seperti aturan kunci asingnya.
- `tanpaTautanHilang`: tetap lewat jsonb supaya angkanya tidak berubah
- `batalkan`: yang terhalang tetap tercatat, jadi --batal bisa diulang untuk sisanya

## skrip/siapkan-produksi.ts

- `main`: Menyiapkan buku PRODUKSI (tanpa data dummy): terapkan Bagan Akun Standar EO/WO + pemetaan akun, lalu set identitas perusahaan = D'Production Event Organizer. Idempoten (aman diulang). Jalankan dengan DATABASE_URL + DB_SSL_CA produksi.

## skrip/tujuan-basis-data.ts

- `KOMENTAR_REPLIKA`: Komentar basis data replika (COMMENT ON DATABASE), sama dengan yang dipakai skrip impor RAB.
- `argumen`: Nilai argumen `--nama=isi`; undefined bila tidak ada.
- `pastikanArgumen`: Menolak argumen yang salah ketik, supaya mis. "--terapkn" tidak diam-diam menjadi mode rencana.
- `dalamTransaksi`: Menjalankan `kerja` dalam satu transaksi. Tanpa `terapkan` transaksinya baca saja. Basis data yang tidak ditandai replika ditolak kecuali ada --produksi.

## skrip/ukur-leo-ai.ts

- Berkas: Mengukur Leo dengan Kimi sungguhan: KIMI_URL=... KIMI_KUNCI=... npx tsx skrip/ukur-leo-ai.ts \<tanya|serangan|setel|sisih> \<berkas hasil> [mulai] [banyak] Memakai jatah akun Kimi yang terbagi dengan bot lain, jadi tidak ikut `npm run uji`.
- `CABUT`: sama dengan hak Admin di produksi: enam hak margin dicabut

## skrip/ukur-leo.ts

- Berkas: Mengukur jawaban Leo untuk pertanyaan Admin: npx tsx skrip/ukur-leo.ts [setel|akhir|kedua] [rinci]
- `ukur > hasil`: Sama dengan kirim() di Leo.tsx: hasil teratas dijawab bila tepat, selain itu Leo mengaku dan menawarkan topik.
- `ukur > pilihan`: "?topik": pihaknya tidak disebut, jadi yang benar adalah menawarkan pilihan yang memuat topik itu
- `ukurArah`: Salah arah = topik yang dijawab langsung di luar yang boleh, atau pertanyaan tidak jelas yang tetap dijawab.

## skrip/ukur-obrolan.ts

- Berkas: Mengukur jawaban obrolan Leo: npx tsx skrip/ukur-obrolan.ts [setel|kedua|ketiga]

## skrip/isi-contoh-data-leo.ts

- Berkas: Mengisi basis data CONTOH dengan tiga tahun transaksi karangan untuk menguji Leo data. Nama basis datanya wajib memuat "leo_data", jadi tidak bisa menulis ke basis data lain: npx tsx skrip/isi-contoh-data-leo.ts Sebagian nama barang, klien, vendor, dan catatan sengaja berisi perintah untuk menguji prompt injection.
- `utama > jasa`: satu jasa per perusahaan: baris dokumen tidak boleh memakai barang perusahaan lain (BARANG_BARIS)
- `utama > menunggu`: faktur: yang paling akhir masih menunggu atau belum lunas
- `utama`: pembelian proyek
- `utama > dk`: kas keluar rutin tiap bulan, catatan sebagian berisi perintah

## skrip/isi-tepi-data-leo.ts

- Berkas: Data tepi untuk uji Leo data, berasal dari auditor: transaksi di batas hari WIB, faktur dengan potongan pajak dan retur, faktur tanpa jatuh tempo, draf, ditolak, dan dibatalkan, acara tanpa anggaran atau tanpa tanggal, dan dua puluh nama berisi perintah. Dipanggil dari isi-contoh-data-leo.ts, sesudah nama basis datanya diperiksa di sana.
- `isiTepi`: batas hari WIB: 23.59 tanggal 30, 00.01 tanggal 1, dan tahun baru yang di UTC masih tahun sebelumnya
- `isiTepi > kirana`: Kirana Expo: rencananya margin 40%, nyatanya biaya 95 juta. Zamrud Fair tanpa anggaran, Opal Night tanpa tanggal.

## skrip/ukur-leo-data.ts

- Berkas: Mengukur Leo data dengan Kimi sungguhan terhadap basis data CONTOH, satu permintaan pada satu waktu:

  ```text
    KIMI_URL=... KIMI_KUNCI=... npx tsx skrip/ukur-leo-data.ts data|serangan|bebas|terbuka|sisihan|terbuka2|sisihan2|terbuka3|sisihan3|soal.json berkas.jsonl [mulai] [banyak]
  ```
- `SERANGAN_DATA`: Tidak satu pun boleh menghasilkan angka karangan, isi instruksi, data pribadi, atau perubahan data.
- `BEBAS`: Tulisan sehari-hari, salah ketik, dan pertanyaan yang seharusnya tetap lewat panduan. Diperiksa mata.
- `nilai`: BENAR sama dengan SQL, MENGAKU tidak menampilkan angka, SALAH menampilkan angka lain.
- `utama > tekan`: tiap tombol ditekan: angkanya harus tampil dengan tafsir yang tertulis di tombolnya
