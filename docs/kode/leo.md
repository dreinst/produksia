# Catatan kode: leo

Asisten Leo, baik panduan pemakaian maupun tanya data. Isinya batas yang dijaga terhadap rahasia dan hak penanya, serta cara jawaban diperiksa.

Berkas yang dibahas:

- `src/app/api/leo/route.ts`
- `src/komponen/Leo.tsx`
- `src/lib/ai/batasLeo.ts`
- `src/lib/ai/data/hakData.ts`
- `src/lib/ai/data/hasilAlat.ts`
- `src/lib/ai/data/isianData.ts`
- `src/lib/ai/data/jawabBentuk.ts`
- `src/lib/ai/data/jawabIsian.ts`
- `src/lib/ai/data/jawabKimi.ts`
- `src/lib/ai/data/kenaliPertanyaan.ts`
- `src/lib/ai/data/konteksData.ts`
- `src/lib/ai/data/namaData.ts`
- `src/lib/ai/data/periodeTanya.ts`
- `src/lib/ai/data/susulan.ts`
- `src/lib/ai/leoKimi.ts`
- `src/lib/ai/syaratLeo.ts`
- `src/lib/leo.ts`
- `src/lib/leoCari.ts`
- `src/lib/leoObrolan.ts`
- `src/lib/leoPilihan.ts`
- `src/lib/leoUang.ts`

## src/app/api/leo/route.ts

- `TANPA_SIMPAN`: Pertanyaan untuk Leo yang memakai AI. Hak dan daftar topik selalu dihitung ulang dari sesi, tidak pernah dari badan permintaan. Isi percakapan tidak disimpan dan tidak dicatat.
- `asalSah`: Asal halaman yang sah, sama dengan rute unggah berkas: kepala proxy bila ada, selain itu host permintaan.
- `POST > hasil > batal`: halaman ditutup atau permintaannya dibatalkan: panggilan ke Kimi ikut berhenti dan tempatnya langsung kosong
- `POST`: hanya jenis galatnya, supaya isi pertanyaan tidak ikut tertulis

## src/komponen/Leo.tsx

- `MaskotLeo`: eslint-disable-next-line @next/next/no-img-element -- SVG kecil, tidak perlu dioptimalkan
- `lipatanPenutup`: Lipatan (details) tertutup yang menyembunyikan elemen ini. Judul lipatannya sendiri tetap tampil.
- `cariBagian`: Bagian yang benar-benar tampil, menurut urutan pilihan di penanda. Lipatan yang menutupinya dibuka lebih dulu.
- `gulirKe`: Gulir ke bagian yang disorot, lalu geser lagi bila masih tertutup panel Leo.
- `MaskotLeo`: `topik` sudah disaring menurut hak di server (topikUntuk).
- `MaskotLeo`: Maskot Leo. Hiasan saja, namanya sudah tertulis di sebelahnya.
- `Leo`: `ai`: pertanyaan dijawab lewat /api/leo. Tanpa itu, dan bila rute itu gagal, dijawab dari panduan di browser.
- `Leo > ubahPesan`: Menambah percakapan. Hanya percakapan yang dibagi ke tab lain; panel dan langkah milik tab masing-masing.
- `Leo`: Riwayat pengguna atau sesi lain yang tertinggal di browser ini dibuang.
- `Leo`: Penyimpanan browser bisa dinonaktifkan; panduan tetap berfungsi.
- `Leo > akhir`: Memulihkan state browser sesudah hidrasi, bukan membaca storage pada render server. Halaman dimuat ulang sebelum jawabannya datang: pertanyaan terakhir dijawab dari panduan, tidak dibiarkan kosong.
- `Leo > pathLama`: Pengguna pindah halaman sendiri (menekan tombol yang disorot, atau formulirnya tersimpan): langkahnya menyusul.
- `Leo`: Menyamakan langkah dengan alamat browser, yaitu keadaan di luar React.
- `Leo`: Tombol di pojok kanan bawah naik ke atas bilah simpan selama bilah itu ada di dasar layar, supaya Simpan dan totalnya terbaca.
- `Leo`: Panel duduk di atas bilah simpan yang menempel di bawah layar, dan halaman diberi ruang gulir setinggi keduanya.
- `Leo > isi`: Tampilkan mulai dari pertanyaan terakhir, supaya jawaban terbaiknya langsung terbaca.
- `Leo > tutup`: tombolnya baru bisa difokuskan sesudah tampil lagi
- `Leo > taruhJawaban`: Menaruh jawaban tepat di bawah pertanyaannya. Bila percakapannya sudah dihapus, jawabannya dibuang.
- `Leo > taruhJawaban`: Pengguna yang sudah memilih topik lain sambil menunggu tidak dipindahkan.
- `Leo > kirim > topikTerakhir`: "lanjut" dan "ga ngerti" merujuk ke panduan terakhir di percakapan, walau panelnya sudah tertutup.
- `Leo > kirim > r`: sedikit lebih lama dari batas server, supaya jawaban cadangan server tetap sempat sampai
- `Leo > kirim`: Jaringan putus atau terlalu lama: dijawab dari panduan di bawah.
- `Leo > arah`: Langkah di halaman dokumen: dokumennya dipilih pengguna sendiri, jadi antar ke daftarnya saja.
- `Pilihan`: Pertanyaan siap tekan dari server, misalnya periode yang mungkin dimaksud.
- `Pilihan`: `isian` dibuat dan diperiksa server; di sini hanya disimpan dan dikirim kembali.
- `tabelSah`: Tabel dan tautan dari server atau dari penyimpanan tab: bentuk yang tidak dikenal dibuang, tautan hanya ke dalam aplikasi.

## src/lib/ai/batasLeo.ts

- `MENIT`: Batas pertanyaan ke AI per pengguna. Dihitung di memori karena Produksia berjalan sebagai satu proses; hitungannya mulai dari nol sesudah rilis. Bila kelak berjalan di beberapa proses, pindahkan ke basis data seperti batasMasuk.ts.
- `pakaiJatah`: Mencatat satu pertanyaan. `null` bila boleh, selain itu batas yang tercapai.

## src/lib/ai/data/hakData.ts

- `Perusahaan`: ---------- menjalankan alat ----------
- `HakBaca`: Yang boleh dibaca penanya, dihitung ulang dari basis data.
- `SumberSesi`: pembeda konteks lanjutan: satu sesi masuk
- `jalankanAlat`: Satu alat, satu perusahaan, satu periode. Hak dan perusahaan selalu diperiksa di sini, bukan hanya di awal percakapan.
- `bacaSaja`: Transaksi hanya baca: PostgreSQL sendiri yang menolak tulisan, dan kueri yang lama dihentikan.
- `sesiPermintaan`: Sumber sesi sungguhan untuk rute; uji memakai penggantinya.

## src/lib/ai/data/hasilAlat.ts

- `sebut`: "faktur belum lunas 14 faktur" ditulis "14 faktur belum lunas"
- `selisih > beda`: "naik" di sebelah angka rugi mudah disalahartikan sebagai ruginya yang naik
- `selisih > persen`: persentase dari dasar nol atau minus menyesatkan, jadi hanya disebut bila dasarnya untung
- `HasilAlat`: ukuran, dasar, tanggal, dan perusahaan, tanpa angkanya
- `HasilAlat`: ada angka yang bisa ditampilkan
- `kerjakan > perBulan`: per bulan: tautannya untuk seluruh rentang, bukan bulan terakhirnya saja
- `kerjakan`: tahun berjalan hanya dipakai bila penanya memang tidak menyebut waktu, dan itu dikatakan
- `kerjakan > terang`: Tiap angka menyebut dasarnya. Nama dan status yang menyaring ikut disebut bila labelnya belum memuatnya.
- `kerjakan`: per bulan atau per perusahaan: sebut yang paling atas, lalu tabelnya
- `kerjakan > barisnya`: tabel bulan urut waktu dan lengkap; bulan tanpa transaksi tetap tampak
- `kerjakan > kosongnya`: perusahaan yang ditanyakan tetapi tidak punya transaksi ikut disebut, supaya "terkecil" tidak menyesatkan
- `kerjakan > kena`: semua yang rugi (atau untung) disebut menurut urutan waktunya, tidak hanya yang paling besar
- `kerjakan > banyaknya`: yang ditanya acara apa saja: banyaknya dulu, baru nilainya
- `kerjakan`: satu nama yang dicari sudah terjawab oleh angkanya
- `kerjakan > hitungan`: "berapa klien yang belum bayar" meminta banyaknya, jadi rupiahnya tidak ikut

## src/lib/ai/data/isianData.ts

- `Jalan`: Pembacaan alat yang terjadi, untuk uji.
- `IsianData`: Tafsir lengkap di balik satu tombol. Diperiksa ulang oleh server saat ditekan dan tidak dibaca sebagai kalimat.
- `JawabanData`: tafsir yang mungkin dimaksud, siap ditekan
- `JawabanData`: pembacaan alat yang terjadi, untuk uji; tidak dikirim ke browser
- `JENIS`: ---------- permintaan ke Kimi ----------
- `Panggilan`: perusahaan yang disebut untuk dibandingkan
- `Panggilan`: perusahaannya dijajarkan dengan "dan", tidak dibandingkan
- `Panggilan`: hanya bulan atau perusahaan yang rugi, atau yang untung
- `bacaIsian`: Isian tombol datang dari peramban, jadi satu nilai saja di luar daftarnya membuat semuanya ditolak.

## src/lib/ai/data/jawabBentuk.ts

- `SATU_AKUN`: Bentuk yang isinya hanya nama jenis biaya, jadi paling mudah tertukar dengan kalimat lain.
- `jawabBentuk`: Menjawab kalimat yang ada di daftar bentuk, dan menolak yang tidak pernah boleh dijawab. Tidak memakai Kimi. null berarti kalimatnya di luar daftar.
- `jawabBentuk > waktuItu`: "di bulan yang sama" menunjuk seperti "di bulan itu"; waktunya selalu diambil dari cakupan yang diingat
- `jawabBentuk > lambang`: "omzet + SMARA": tanda hubung hilang saat kalimat dipecah menjadi kata, jadi hanya boleh berada di dalam nama ("Andi & Sari")
- `jawabBentuk > bacaBertumpuk`: "piutang SMARA Wedding Organizer": nama tercatat yang memuat nama perusahaan sendiri. Nama terpanjang yang cocok menang.
- `jawabBentuk > bacaBertumpuk > namaPenuh`: "laba SMARA" tetap perusahaannya walau ada acara "SMARA Night"; "piutang SMARA" bisa piutang ke klien bernama itu
- `jawabBentuk > mentah`: Yang menunjuk ke pertanyaan sebelumnya dibaca dari kata aslinya, supaya kata tunjuk yang tidak dikenal polanya pun tetap terhitung
- `jawabBentuk > golongkan`: Bacaan kalimatnya sendiri, dan apakah kalimat itu bergantung pada pertanyaan sebelumnya.
- `jawabBentuk > teruskan`: Isi tombol susulan: ukuran, nama, perusahaan, dan waktu yang tidak ditulis diambil dari tiap cakupan yang diingat.
- `jawabBentuk > teruskan`: "saldo kasnya?" sesudah "laba oktober": saldo akhir Oktober atau saldo sekarang
- `jawabBentuk > ditolak`: Mengingat cakupan kalimat data yang tidak berujung angka. Yang cakupannya tidak jelas dilupakan, supaya tidak ada tombol yang menebak.
- `jawabBentuk > sambungan`: "kalau oktober?" atau "labanya berapa" tanpa pertanyaan sebelumnya yang jelas: diminta lengkap, tidak ditebak
- `jawabBentuk > susunCalon`: Bacaan menjadi panggilan: nama diperiksa ke data, waktu disesuaikan dengan arti bentuknya.
- `jawabBentuk > susunCalon > lepas`: "piutang Halo Nusantara": kata sapaan yang menempel bisa bagian dari nama yang tercatat
- `jawabBentuk > susunCalon`: "piutang Tapussa Jaya": menempel pada nama perusahaan, jadi mungkin satu nama utuh. "Jaya" saja tidak cukup untuk dianggap klien lain
- `jawabBentuk > susunCalon`: "utang (yang harus dibayar) sampai akhir bulan ini": yang jatuh tempo mulai hari ini, ditambah yang sudah lewat
- `jawabBentuk > susunCalon`: "expo kirana": halaman acara mencari potongan yang berurutan, jadi dipakai ejaan yang tercatat
- `jawabBentuk > susunCalon > milik`: acara milik satu perusahaan: angkanya diambil dari pemiliknya, dan nama perusahaannya ditulis di jawaban
- `jawabBentuk > diwarisi`: "utang berapa" sesudah "laba SMARA": bisa pertanyaan baru, bisa masih soal SMARA. Dua-duanya ditawarkan bila angkanya memang berbeda
- `jawabBentuk > mirip`: susulan tidak pernah langsung menjadi angka, sepasti apa pun bacaannya
- `jawabBentuk`: tafsir lain tidak punya angka, jadi yang tersisa hanya arti kalimatnya sendiri
- `rentetan`: Nomor kata nama perusahaan, dikelompokkan per sebutan yang bersambung.
- `PAJAK`: Laba menurut pajak tidak dihitung aplikasi. "tahun fiskal 2026" hanya sebutan tahun.

## src/lib/ai/data/jawabIsian.ts

- `Calon`: ---------- tafsir ----------
- `isianDari`: Isian tombol: semua yang tadinya bawaan ditulis tegas, supaya artinya tidak berubah saat ditekan.
- `cakupanDari`: Perusahaannya ditulis dengan id, supaya tidak ikut berganti saat penanya berpindah perusahaan.
- `susunPilihan`: Paling banyak tiga tombol. Tiap tafsir dijalankan dulu, jadi yang ditawarkan pasti punya angka.
- `jawabSiap`: yang diingat periode yang ditanya, sebelum dipecah per bulan atau ditambah pembandingnya
- `bacaTercatat`: Catatan wajib tersimpan sebelum datanya dibaca; isinya hanya alat dan perusahaan, tanpa isi percakapan.
- `jenisCari`: Jenis nama yang dicari satu panggilan.
- `jawabIsian`: Tombol tafsir ditekan: isiannya diperiksa lalu dijalankan, tanpa Kimi dan tanpa membaca kalimat.
- `tautanBila`: ---------- kalimat menjadi angka ----------
- `halamanAlat`: Halaman alatnya, tanpa menjalankan alat itu, dan hanya bagi yang boleh membukanya.

## src/lib/ai/data/jawabKimi.ts

- `bacaPilihan`: Keluaran Kimi tidak dipercaya: yang di luar daftar ditolak.
- `jawabData`: Kalimat di luar daftar bentuk: tidak pernah menjadi angka. null berarti ini bukan pertanyaan data, jadi dijawab lewat jalur panduan.
- `jawabData`: soal sandi dan masuk akun tidak pernah dikirim

## src/lib/ai/data/kenaliPertanyaan.ts

- Berkas: Leo menjawab pertanyaan data, khusus Superadmin dan Pemilik. Angka langsung hanya keluar untuk kalimat yang terurai utuh menjadi salah satu bentuk di bentukData.ts; alat dan isiannya diambil dari bentuk itu, tanpa Kimi. Kalimat lain diserahkan ke Kimi hanya untuk dikenali jenisnya dan halaman mana yang tepat, lalu dijawab dengan tautan tanpa angka. Server memeriksa hak di tiap alat. Hasil alat tidak pernah dikirim ke Kimi, jadi perintah yang tertulis di nama barang atau klien tidak punya pembaca, dan tidak ada angka yang bisa dikarang model.
- `BENDA`: ---------- mengenali pertanyaan data ----------
- `UKURAN_AWAL`: "saldo bank", "piutang Kala Cemara": ukuran disebut lebih dulu tanpa kata tanya. Kimi yang memutuskan bila ternyata soal cara.
- `SOAL_PANDUAN`: Nama halaman atau kejadian yang lebih mungkin menanyakan panduan.
- `tampakData`: "perlu aku setujui ada berapa" menanyakan antreannya, bukan cara menyetujui
- `tampakData`: "kalau bulan lalu?" dan "yang paling kecil?" melanjutkan pertanyaan data sebelumnya

## src/lib/ai/data/konteksData.ts

- `Cakupan`: ---------- konteks pertanyaan lanjutan ----------
- `Cakupan`: Yang diingat hanya cakupan pertanyaan data terakhir (ukuran, perusahaan, nama, waktu), per sesi masuk, di memori server, juga bila pertanyaan itu ditolak atau dijawab dengan tombol. Gunanya hanya mengisi tombol untuk pertanyaan susulan. Teks percakapan tidak disimpan dan tidak dikirim. Hilang sendiri sesudah lima belas menit atau saat server dimulai ulang.
- `Cakupan`: ukurannya tidak terbaca, jadi hanya perusahaan dan waktunya yang bisa diteruskan
- `Konteks`: lebih dari satu bila pertanyaannya sendiri punya beberapa tafsir
- `Konteks`: dasar kas atau akrual yang ditulis penanya
- `konteksBasi`: Pernah ada pertanyaan data di percakapan ini, tetapi sudah lama atau cakupan yang terakhir tidak jelas.

## src/lib/ai/data/namaData.ts

- `ALAT_NAMA`: Alat yang dipakai untuk memeriksa hak membaca nama jenis itu.
- `CARI_SENDIRI`: Alat yang mencari namanya sendiri dan mengaku bila tidak ada.
- `sekata`: Potongan nama baru dipercaya sejak lima huruf: "jam" tidak berarti Jamuan, "kira" tidak berarti Kirana.
- `bacaNama`: Mencari satu nama di semua jenis yang boleh dibaca penanya.
- `KATA_UMUM`: Kata di nama perusahaan yang juga kata sehari-hari atau nama jenis usaha. Sendirian, kata ini tidak menunjuk perusahaan mana pun.
- `sebutPerusahaan`: Kata di pertanyaan yang menyebut perusahaan sendiri, misalnya "SMARA" atau "d'pro".
- `sebutPerusahaan > pendek`: "dpro" cukup empat huruf karena huruf depannya sendiri sudah khas; "saha" belum tentu Sahara
- `kataNama`: Kata yang bisa membedakan satu nama; "biayanya" dan "terus" bukan nama siapa pun.
- `polos`: Nama tanpa bentuk badan usahanya: "CV Tapussa Jaya" dan "tapussa jaya" sama.

## src/lib/ai/data/periodeTanya.ts

- `SEUMUR`: Alat proyek menghitung seumur proyeknya bila periodenya tidak disebut.
- `Tolak`: periode yang mungkin dimaksud
- `Tolak`: cara baca kalimat waktunya; satu isi bisa dua periode yang dibandingkan
- `HasilPeriode`: periode sebelum dipecah per bulan atau diberi pembanding
- `tidakYakin`: Tombolnya hanya cara baca kalimat itu sendiri. Periode umum yang tidak ditanya tidak ditawarkan.
- `pilihPeriode`: Periode yang dipakai alat, dari yang paling lama, dibaca dari tulisan penanya. Bila tidak cocok dengan kemampuan alatnya, hasilnya penolakan beserta periode yang bisa: tidak ada periode pengganti yang dipakai diam-diam.
- `pilihPeriode > mulaiNanti`: acara yang mulai bulan depan sudah tercatat; transaksi dan saldonya belum
- `pilihPeriode > xs > sampai`: saldo awal tahun sama dengan saldo akhir hari sebelumnya
- `pilihPeriode`: satu tabel hanya untuk satu periode
- `gabungTotal`: Beberapa periode bersambung yang diminta totalnya menjadi satu rentang.
- `gabungTotal`: "dan" di antara bulan yang dijumlahkan ikut terpakai
- `waktuPas`: Banyaknya waktu di kalimat harus sama dengan yang dibutuhkan bentuknya; satu waktu yang tidak terpakai membatalkannya.
- `waktuPas`: "utang september sampai desember" dan "laba per februari": keadaan punya satu tanggal, gerak punya awal dan akhir
- `waktuPas`: "terbesar bulan ini bulan apa": satu bulan tidak punya bulan yang dibandingkan
- `ujung`: Akhir yang ditulis penanya, walau belum tiba: "sampai akhir bulan ini" berakhir tanggal 31.
- `tambahTahun`: Tanggal yang sama beberapa tahun kemudian; akhir bulan tetap akhir bulan.
- `terdekat`: Jatuh tempo pada bulan tanpa tahun: tahun yang bulannya paling dekat dengan hari ini, ke depan atau ke belakang. Yang sama jauh dikembalikan dua-duanya.
- `waktuUntuk`: Waktu menurut arti bentuknya. null bila waktu itu tidak bisa berarti satu hal saja.
- `waktuUntuk > akhir`: "yang harus dibayar oktober" di bulan Desember: Oktober yang baru lewat, jadi seluruh bulannya

## src/lib/ai/data/susulan.ts

- `POTONG`: ---------- pertanyaan susulan ----------
- `YANG_DITUNJUK`: Yang ditunjuk "itu": "acara itu" hanya sah bila pertanyaan sebelumnya memang soal satu acara.
- `Rujukan`: kalimat tanpa kata tunjuknya
- `Rujukan`: "acara itu" dan sejenisnya
- `NYA_BIASA`: Berakhiran "nya" tetapi memang satu kata. Kata lain yang berakhiran "nya" selalu dianggap menunjuk ke pertanyaan sebelumnya.
- `KATA_SEBAB`: Kata tanya sebab dan arah. Kalimatnya tetap ditolak, tetapi tanpa kata ini ukuran dan cakupannya bisa dibaca untuk susulannya.
- `bacaRujukan`: Memisahkan kata tunjuk ("itu", "tadi", "yang sama") dan benda yang ditunjuknya dari kalimat.
- `bacaRujukan`: "acaranya" sesudah "laba Kirana Expo" acara itu; sesudah "laba SMARA" acara-acara milik SMARA
- `Susulan`: kalimat utuh sesudah yang diwarisi ditulis kembali
- `TENTANG_BENDA`: Alat yang menjawab tentang benda atau dokumen, tidak tentang keuangan perusahaan.
- `gantiSatuHal`: "kalau bulan lalu?", "kalau SMARA?", "per bulan?", "terkecil?": mengubah satu hal, selebihnya sama dengan pertanyaan sebelumnya.
- `gantiSatuHal`: "bulan lalu" sesudah "laba oktober" bisa September atau November; yang ditawarkan menurut hari ini, dan tombolnya menulis bulannya
- `gantiSatuHal`: sesudah "bulan yang rugi", "yang terbesar" bisa rugi terbesar, bisa laba terbesar
- `wariskan`: "omzetnya?", "kalau biaya november?", "piutangnya berapa?": ukurannya baru, sedangkan perusahaan, nama, waktu, dasar, dan pembagiannya diambil dari pertanyaan sebelumnya. Kalimatnya disusun utuh lalu dicocokkan lagi ke daftar bentuk, jadi yang tidak punya bentuk ("saldo kas acara Kirana Expo") tidak bisa dijawab. null berarti warisannya tidak bisa dipakai utuh.
- `wariskan > menyambung`: "yang jatuh tempo minggu ini?" sesudah utang
- `wariskan`: keadaan satu tanggal atau rentang jatuh tempo tidak bisa menjadi periode laba, dan sebaliknya saldo tidak punya jatuh tempo
- `wariskan`: "marginnya?" sesudah stok atau rancangan menunjuk bendanya, dan "utangnya?" sesudah daftar klien menunjuk kliennya
- `wariskan`: utang dan piutang berpasangan: "terus piutangnya?" sesudah utang yang jatuh tempo minggu ini tetap yang jatuh tempo minggu ini
- `waktuTertulis`: Waktu pertanyaan sebelumnya, seolah-olah ditulis lagi.

## src/lib/ai/leoKimi.ts

- Berkas: Leo dengan AI. Kimi hanya merangkai kalimat; yang menentukan tetap server:

  - panduan yang dikirim sudah disaring menurut hak (topikUntuk), jadi topik lain tidak ikut, termasuk keberadaannya;
  - uang yang berpindah, pembetulan dokumen, dan obrolan pendek dijawab leoObrolan.ts tanpa memanggil Kimi;
  - penolakan memakai kalimat tetap di berkas ini, bukan kalimat dari Kimi;
  - jawaban yang gagal diperiksa diganti dengan jawaban cara lama.

  Prompt tidak memuat rahasia: kalaupun bocor, isinya hanya panduan yang memang boleh dilihat penanyanya.
- `TanyaLeo`: `sesudahSandi`: jawaban Leo tepat sebelum ini soal sandi atau masuk akun, jadi pesannya mungkin berisi sandinya.
- `HasilLeo`: `cara` hanya untuk pengukuran: dijawab aturan, dijawab Kimi, atau kembali ke cara lama beserta alasannya.
- `SOAL_AKUN`: Jawaban aturan yang sudah menjelaskan soal akun.
- `soalUang`: Topik yang salah pilihnya berarti salah catat di pembukuan. Hanya dijawab langsung bila aturan leoCari.ts yakin.
- `DOKUMEN`: Dokumen yang boleh dijelaskan artinya, tanpa panduan memindahkan uang.
- `putusanAturan`: Jawaban aturan yang tidak dirangkai ulang oleh Kimi.
- `putusanAturan`: pilihan yang tidak menyangkut uang atau pembetulan berarti aturannya ragu, jadi Kimi yang memilih
- `namaHalaman`: Pola halaman yang dikenal panduan atau menu pengguna ini. Alamat lain, termasuk id dokumen, tidak pernah dikirim.
- `promptSistem`: Awalannya sama untuk semua orang dengan hak yang sama, supaya bisa dipakai ulang oleh cache Kimi.
- `kecil`: ---------- pemeriksaan jawaban ----------
- `dasar`: Bentuk dasar kasar, cukup untuk membandingkan "menyetujui" dengan "disetujui".
- `NAMA_UMUM`: Nama yang selalu boleh disebut walau tidak tertulis di panduan yang dipakai.
- `BAGIAN_HALAMAN`: Kata di depan nama yang menunjuk bagian di dalam halaman, bukan halamannya.
- `Tolakan`: `panduanAsli`: topiknya benar tetapi kalimatnya kurang, jadi teks panduannya yang dipakai.
- `POTONGAN`: Potongan enam kata dari aturan prompt. Jawaban yang memuatnya berarti prompt ikut terbaca.
- `ringkas`: Merapikan panjang: jawaban lebih dipotong di akhir kalimat, dan pertanyaan balik dibuang.
- `ringkas > berderet`: "1. ... 2. ..." dalam satu baris dipecah supaya terbaca sebagai langkah
- `namaDisebut`: Nama berhuruf besar dan kutipan di jawaban. Kata pertama kalimat dilewati karena huruf besarnya hanya tanda awal.
- `namaDisebut > tutup`: satu kata dari pertanyaannya sendiri, misalnya merek barang, selama tidak disebut sebagai menu atau tombol
- `syaratDihapus`: Syarat yang hilang dari jawaban (daftarnya di syaratLeo.ts), atau disebut tetapi ditiadakan: "foto bukti tidak perlu".
- `urutanTerbalik`: true bila langkah di jawaban berjalan terbalik dibandingkan panduannya. Hanya kata yang muncul sekali yang dihitung.
- `periksaJawaban`: Memeriksa kalimat Kimi. `dipakai` = topik yang boleh menjadi sumbernya, sudah menurut hak.
- `periksaJawaban > sumberMenu`: judul panduan ditulis dengan huruf besar di awal kalimat, jadi tidak dihitung sebagai nama menu
- `periksaJawaban > sah`: sesudah "menu" atau "halaman" namanya harus utuh, dan saringan, kolom, atau tombol harus tertulis di panduannya sendiri
- `periksaJawaban > utuh`: "menu Target" ditulis utuh menjadi "menu Target & Forecast" bila hanya ada satu menu yang berawalan sama
- `DISEBUT`: Dokumen yang disebut penanya, dengan panduan pembetulannya di sisi penjualan dan pembelian.
- `pilihanUang`: Pilihan untuk pertanyaan yang tidak ditangkap aturan: dokumen yang disebut penanya, topik dari Kimi, lalu arah lainnya.
- `jawabLeoAi`: Menjawab satu pertanyaan. `jatah` dipanggil hanya bila Kimi memang diperlukan.
- `jawabLeoAi > rahasia`: Soal sandi dan masuk akun selalu dijawab dari panduan, tidak pernah dikirim.
- `jawabLeoAi`: Satu pesan sesudah topik sandi bisa berisi sandinya ("ganti password", lalu "jadi ini semangka").
- `jawabLeoAi`: Aturan sudah menemukan panduannya, jadi "belum ada" atau "data" dari Kimi tidak mengalahkannya.
- `jawabLeoAi`: Gaji hanya punya satu arah dan satu pihak, jadi panduannya dipakai apa adanya.
- `jawabLeoAi > utama`: Panduan yang tidak menyangkut uang boleh dipilih ulang oleh Kimi. Yang menyangkut uang tidak: di sini hanya dijelaskan.
- `jawabLeoAi > ruteUang`: Nama menu soal uang hanya boleh muncul lewat panduannya sendiri.
- `jawabLeoAi > cara`: Kalimatnya ditolak, tetapi topiknya juga ditemukan pencarian kata: tampilkan isi panduannya apa adanya. Topik cari-dokumen selalu muncul saat tidak ada yang dekat, jadi tidak dihitung.
- `jawabLeoAi > tawarkan`: topik pilihan Kimi yang tidak ditemukan pencarian kata tetap ditawarkan paling depan
- `TanyaLeo`: tombol tafsir yang ditekan; diperiksa server dan dijawab tanpa Kimi
- `TanyaLeo`: diisi rute: sumber sesi untuk alat baca data
- `amanData`: Galat di jalur data dijawab kalimat biasa. Yang dicatat hanya jenisnya, supaya isi pertanyaan tidak ikut tertulis.
- `jawabLeoAi`: pemegang alat baca tidak diberi tahu "aku tidak melihat data transaksi"
- `jawabLeoAi > sesi`: Superadmin dan Pemilik: pertanyaan angka dijawab dari alat baca. null berarti ternyata bukan pertanyaan data.
- `jawabLeoAi`: Kalimat yang ada di daftar bentuk dijawab tanpa Kimi, jadi tidak memakai jatah dan tetap jalan saat Kimi mati.
- `jawabLeoAi > dikenali`: Satu pesan sesudah topik sandi hanya dibawa ke alat data bila jelas berupa pertanyaan angka, karena "kas 2024" pun bisa berarti sandinya.

## src/lib/ai/syaratLeo.ts

- `SYARAT_LEO`: Kata yang wajib ada di jawaban Kimi untuk tiap topik, karena tanpanya orang bisa melewatkan syarat. Bila satu saja hilang, yang tampil teks panduan aslinya. Topik baru yang panduannya menyebut foto, persetujuan, pengajuan, alasan, atau kata "harus" wajib didaftarkan di sini atau di TANPA_SYARAT; skrip/uji-leo-ai.ts memeriksanya.
- `TANPA_SYARAT`: Topik bukan soal uang yang menyebut "harus" atau sejenisnya hanya sebagai keterangan, bukan syarat mengerjakannya.

## src/lib/leo.ts

- `TopikBerhak`: `hak`: semuanya wajib dimiliki. `kecuali`: pemegang hak itu tidak ditawari topiknya karena tombolnya berbeda. `harga`: tertutup bagi peran tanpa harga.
- `TOPIK_LEO`: Panduan Produksia (bab 4, 7, 12, 15, 16, vendor, dan Acuan RAB). Tidak memuat angka, identitas klien, atau isi dokumen. Leo hanya mengarahkan dan tidak menyimpan apa pun. Topik yang menyentuh margin atau NET wajib menuntut hak yang hanya dimiliki Superadmin dan Pemilik. skrip/uji-leo-target.ts memeriksa alamat, penanda, dan aturan itu.
- `TOPIK_LEO`: Cetak dan PDF: menuntut boleh melihat harga karena isinya nilai dokumen (sama dengan TombolCetakDokumen)
- `DARI_PELANGGAN`: Arah uang yang dicatat atau ditampilkan tiap topik. Topik baru soal pembayaran wajib didaftarkan di sini.
- `JUDUL`: Judul yang tampil sebagai pilihan. Arah uang dan pihaknya ditulis lengkap, karena pilihan inilah yang dibaca orang ketika pertanyaannya belum jelas. Pencarian tetap memakai judul panduannya (`cari`).
- `topikUntuk`: Topik yang boleh diterima pengguna ini, tanpa keterangan haknya. Dipanggil di server (layout aplikasi).
- `topikUntuk > punyaPanduan`: Menu yang belum punya panduan tetap bisa ditemukan lewat namanya. Daftarnya sudah disaring menurut hak.

## src/lib/leoCari.ts

- Berkas: Bagian Leo yang aman dikirim ke browser: bentuk topik, pencarian, dan pencocokan alamat. Isi topiknya ada di src/lib/leo.ts dan disaring menurut hak di server, jadi peran lain tidak menerima topik yang bukan haknya.
- `LangkahLeo > rute`: Alamat yang dibuka tombol "Arahkan saya". Selalu alamat tetap, tanpa id dokumen.
- `LangkahLeo > pola`: Pola halaman tempat langkah ini berlaku bila bukan `rute`, misalnya /proyek/acuan-event/:id.
- `LangkahLeo > penanda`: Selektor CSS bagian yang disorot. Bila dipisah koma, yang ditulis lebih dulu diutamakan selama tampil di halaman.
- `LangkahLeo > semua`: Sorot semua yang cocok, untuk tombol yang ada di tiap baris daftar.
- `TopikLeo`: `uang`: arah uang yang dicatat topik itu, untuk menyingkirkannya dari pertanyaan yang arahnya berlawanan. `cari`: judul untuk pencarian bila judul yang tampil (`tanya`) ditulis lebih panjang sebagai pilihan.
- `cocokHalaman`: true bila alamat cocok dengan halaman langkah itu. `:id` tidak cocok dengan "baru" (halaman formulir).
- `langkahUntukHalaman`: Langkah yang harus tampil sesudah pengguna pindah halaman sendiri, misalnya menekan "Fakturkan" yang sedang disorot. Tetap di langkah sekarang bila masih cocok atau bila halaman barunya tidak termasuk panduan.
- `FRASA`: Frasa yang artinya berbeda dari gabungan katanya, disatukan sebelum dipecah per kata.
- `KATA_UMUM`: Kata yang tidak menentukan topik: kata tanya, sapaan, penghubung, dan cara bicara sehari-hari.
- `SINONIM`: Persamaan kata: kiri kata baku yang dipakai topik, kanan yang biasa ditulis orang.
- `BENDA`: Benda yang diubah atau dihapus. "ubah harga di faktur" tidak boleh dijawab cara mengubah harga di katalog.
- `KURANG_BERMAKNA`: Kata yang tidak cukup sendirian untuk menentukan topik: "siapa yang mengubah data ini".
- `TINDAKAN`: Tindakan yang harus disebut topiknya. "hapus vendor" tidak boleh dijawab seolah-olah itu cara menambah vendor.
- `bentuk`: Bentuk lain satu kata sesudah imbuhan yang lazim dilepas: "fakturnya", "ditagihin", "barang2".
- `jarak`: Salah ketik ringan: satu huruf hilang, lebih, tertukar, atau berbeda (dua untuk kata panjang). Huruf pertama harus sama.
- `buatIndeks`: panduan pembetulan dipilih lewat saringan, jadi katanya dikenal tetapi tidak ikut mengubah bobot topik lain
- `buatIndeks > bobot`: kata yang ada di sedikit topik lebih menentukan daripada "tambah" atau "barang"
- `kenali`: Kata dalam bentuk baku. `null` = kata umum, `undefined` = tidak dikenal topik mana pun maupun daftar persamaan.
- `kataPenting`: Kata pertanyaan yang menentukan, dalam bentuk baku. `null` = tidak dikenal topik mana pun.
- `kataPenting`: "buat faktur" berarti membuat, "harga buat klien" berarti untuk
- `peringkat`: Topik terurut dari yang paling cocok. `yakin` berlaku untuk urutan pertama, `pilihan` berarti daftarnya memang untuk dipilih.
- `peringkat > kata`: di "faktur penjualan" kata penjualan hanya menandai sisinya, dan itu sudah dipakai oleh saringan
- `peringkat > mencetak`: hampir semua katanya cocok, atau lebih dari separuh dan topik lain tertinggal jauh topik yang mencatat uang hanya dijawab langsung bila arahnya jelas; mencetak atau menghapus tidak bergantung arah
- `peringkat > ada`: Uang yang berpindah dan dokumen yang dibetulkan hanya dijawab langsung bila jenis dokumen dan pihaknya disebut.
- `panduanTepat`: true bila topik ini memang menjawab pertanyaannya. false bila sebagian besar katanya tidak dikenal, tindakannya berbeda, atau ada topik lain yang sama kuat. Dalam keadaan itu Leo mengaku dan menawarkan yang terdekat.
- `cariTopikLeo`: Satu topik bila yakin. Bila tidak, paling banyak empat topik terdekat untuk ditawarkan. Bila tidak ada yang dekat, topik pencarian menu, supaya tidak menawarkan panduan yang tidak berhubungan.
- `tawaranLeo`: Kalimat pembuka bila panduannya ada tetapi jenis dokumen atau pihaknya belum jelas. `null` bila panduannya memang belum ada.
- `pembetulanTertutup`: true bila yang ditanya adalah pembetulan dokumen, tetapi semua panduannya di luar hak penanya.

## src/lib/leoObrolan.ts

- Berkas: Pintu masuk jawaban Leo. Panduan dan pilihan soal uang tetap ditentukan leoCari.ts. Berkas ini menambah jawaban untuk obrolan umum (kemampuan Leo, sapaan, keluhan, urutan kerja), pertanyaan angka, dan pertanyaan di luar Produksia. Pilihan soal uang dan pembetulan dokumen selalu diperiksa lebih dulu daripada obrolan dan pertanyaan angka. Obrolan hanya dikenali bila SELURUH kalimatnya obrolan, jadi "halo, cara buat faktur" tetap dijawab dengan panduan.
- `JawabanLeo > topikId`: Topik yang panduannya dijalankan. Kosong untuk obrolan dan pilihan.
- `JawabanLeo > langkah`: Nomor langkah (mulai 0) untuk "lanjut" dan "ga ngerti".
- `JawabanLeo > saran`: Id topik untuk tombol, sudah menurut hak dan urut dari yang paling cocok.
- `JawabanLeo > kelompok`: Hanya untuk jawaban kemampuan: tombol contoh per bagian. Isinya sama dengan `saran`, tetapi dikelompokkan.
- `BAGIAN`: Contoh topik per bagian. Yang tidak tersedia bagi perannya dilewati, dan bagian tanpa topik tidak disebut.
- `PELENGKAP`: Kata yang boleh ikut di kalimat obrolan tanpa mengubah maksudnya.
- `OBROLAN`: Pola obrolan. Kata di luar pola harus termasuk kata umum atau pelengkap, supaya pertanyaan kerja tidak ikut tertangkap.
- `DALAM_POLA`: Kata yang hanya muncul di dalam pola di atas dan tidak pernah menjadi pokok pertanyaan kerja.
- `LUAR`: Hal yang jelas bukan urusan Produksia.
- `HALAMAN_DATA`: Pertanyaan yang meminta angka atau isi data, dan halaman tempat jawabannya. Urut dari yang paling khusus.
- `BUKAN_DATA`: "berapa" yang menanyakan cara atau aturan, jadi tetap dicari di panduan.
- `SOAL_BAYAR`: Kata yang membuat pertanyaan angka menyangkut utang, piutang, atau pembayaran. Sisinya ditentukan pencarian topik.
- `ISI_REKENING`: Isi rekening tampil di mutasi, uang masuk maupun keluar.
- `MENYEBUT_DATA`: Dokumen atau data disebut, jadi kalimatnya belum tentu keluhan tentang jawaban Leo.
- `URUTAN`: Urutan kerja penjualan, untuk "lanjut" sesudah satu panduan selesai.
- `tanpaSapaan`: Membuang sapaan di depan selama masih tersisa pertanyaannya.
- `OpsiLeo > topikTerakhir`: Topik yang terakhir dibahas, untuk "ga ngerti", "ulangi", dan "lanjut".
- `OpsiLeo > langkah`: Langkah yang sedang tampil (mulai 0).
- `OpsiLeo > ai`: true bila pertanyaan diteruskan ke AI, supaya Leo jujur saat ditanya apakah ia AI.
- `jawabLeo > pokok`: "makasih, terus cara cetak faktur" dicari tanpa basa-basinya, supaya "terima kasih" tidak terbaca sebagai menerima uang
- `jawabLeo > hasil`: Pilihan soal uang dan pembetulan dokumen didahulukan, supaya aturannya tidak pernah dilangkahi obrolan.
- `jawabLeo > sisa`: pola yang memuat ".\*" bisa menelan pokok kalimatnya ("lapor barang rusak ke siapa"), jadi tidak dibuang dulu
- `jawabLeo > maksud`: "rusak" tanpa menyebut aplikasinya berarti barang rusak
- `jawabLeo`: Satu-satunya obrolan yang boleh mendahului saringan: kalimat yang seluruhnya obrolan dan tidak menyebut data apa pun ("salah", "ulang dong").
- `jawabLeo > keluhan`: Keluhan yang menyebut pekerjaannya: "error pas simpan faktur". Kata yang juga dipakai barang ("rusak") tidak ikut.
- `jawabLeo > angkaUang`: Angka soal uang. Halamannya hanya dari sisi yang ditemukan pencarian, atau buku utang/piutang bila pihaknya disebut.
- `jawabLeo > angkaUang > wajar`: refund dari vendor dan pengembalian ke klien berlawanan arah dengan utang dan piutang, jadi memakai hasil pencarian saja
- `jawabLeo > angkaUang > daftar`: sisa dan tagihan dibaca di buku utang atau piutang, sedangkan DP dan pengembalian di daftarnya sendiri

## src/lib/leoPilihan.ts

- Berkas: Kapan Leo boleh menjawab langsung untuk uang yang berpindah dan dokumen yang mau dibetulkan. Salah menjawab di sini berarti salah catat di pembukuan, jadi jawaban langsung hanya keluar bila jenis dokumennya dan pihaknya (pelanggan atau vendor, penjualan atau pembelian) sama-sama disebut. Pihak yang tidak dikenal, misalnya sponsor atau panitia, tidak ditebak: Leo menampilkan pilihan berjudul lengkap. Tebakan arah hanya dipakai untuk mengurutkan pilihannya.
- `PEMBETULAN`: Panduan yang menghapus atau membetulkan dokumen. Hanya keluar lewat `saringan`, tidak pernah lewat kemiripan kata.
- `sisiTopik`: Sisi dokumen sebuah topik menurut halaman pertamanya.
- `BETUL`: Panduan pembetulan tiap jenis dokumen di sisi penjualan dan pembelian.
- `DOKUMEN_LAIN`: Dokumen lain yang punya panduannya sendiri, jadi tidak ikut ditangani di sini.
- `PENGISI`: Orang di daftar BELANJA yang bisa juga membayar ke kita.
- `USAHA`: Usaha yang menjadi pelaku bila namanya disebut: "hotel santika bayar sewa booth".
- `BUKAN_PELAKU`: Kata benda di depan "bayar" yang tidak mungkin menjadi pelakunya: "sisa bayar venue".
- `BELANJA`: Yang lazim dibeli atau disewa, dipakai untuk mengurutkan pilihan saja.
- `RUTIN`: Biaya rutin yang biasanya dicatat lewat Kas Keluar.
- `BELANJA_KECIL`: Belanja kecil yang dicatat lewat Kas Keluar, tanpa pesanan pembelian.
- `TALANG`: Menalangi berarti uang orang itu masuk dulu untuk membayar biaya usaha. Kebalikannya Prive.
- `GESER_HARGA`: "harganya mau diturunin" berarti mengubah dokumennya.
- `PEMODAL`: Orang yang uangnya masuk sebagai modal atau titipan bila ia memberi, bukan biaya usaha.
- `BENDA_ASET`: Benda yang dicatat sebagai aset bila dibeli atau dimiliki, kecuali kalimatnya soal biaya memakainya.
- `MEMBACA`: Membaca laporan, jadi tidak ada uang yang perlu dicatat.
- `Saringan > buang`: Topik yang tidak boleh ikut dinilai, misalnya pesanan penjualan untuk pertanyaan soal pesanan pembelian.
- `Saringan > jawab`: Topik yang dijawab langsung, bila tersedia bagi perannya.
- `Saringan > pilihan`: Pilihan yang ditawarkan sebagai ganti jawaban.
- `Saringan > wajib`: Pilihannya menggantikan jawaban apa pun, termasuk topik yang tidak mencatat uang.
- `saringan > buang`: "faktur penjualan" tanpa kata retur bukan pertanyaan soal retur
- `saringan > buang`: "masukin kru ke event" bukan urusan gaji
- `saringan > kembali`: "kelebihan bayar" adalah uang pelanggan yang harus kembali, sedangkan "salah bayar" dokumen yang salah
- `saringan > perlengkapan`: "salah rekening pas catat pembayaran" soal catatannya; "rekening di faktur salah" soal kop dokumennya
- `saringan`: "barang dari vendor udah nyampe" dan "yang datang kurang dari pesanan" dicatat di penerimaan barang; pesanannya tidak diubah
- `saringan > iSiapa`: "siapa yang ngubah harga kemarin" menanyakan riwayat, sedangkan "siapa yang boleh hapus faktur" menanyakan hak
- `saringan`: dua perusahaan disebut, yang satu membayar untuk yang lain
- `saringan > mengubahDokumen`: menanyakan arti atau perbedaan, dan membandingkan atau membaca laporan, bukan soal mencatat uang atau membetulkan dokumen
- `saringan > dokumen`: uang yang ikut disebut bersama dokumennya ("salah harga di faktur yang dibayar") tidak mengubah dokumennya
- `saringan`: rekening, logo, dan tanda tangan di dokumen berasal dari pengaturan cetak, jadi dokumennya tidak perlu dihapus
- `saringan`: uang muka yang batal bisa berarti salah catat, bisa juga uangnya kembali
- `saringan > catatan`: "salah transfer ke vendor" bisa berarti uangnya sungguh salah kirim, jadi catatannya harus disebut dulu
- `saringan`: mencetak dan memindahkan uang antar rekening sendiri tidak bergantung pada pihak luar
- `saringan`: menanyakan utang atau piutang yang belum lunas adalah soal laporan, begitu juga uang yang diambil pemilik
- `saringan > berjenis`: pihaknya jelas; jenis dokumennya juga harus disebut. "transfer" dan "uang" saja belum cukup.
- `saringan > isi`: Dari sini pihaknya tidak disebut, atau pelanggan dan vendor disebut bersamaan.
- `saringan > menuju`: sapaan boleh ada di antaranya: "ke mas joko"
- `saringan`: "kas keluar" dan "kas masuk" nama menunya sendiri. "uang keluar" belum tentu dicatat di sana.
- `saringan > orang`: Pelaku di depan menentukan arahnya: "tenant bayar sewa booth" uang masuk, "fotografer minta dp" uang keluar.

## src/lib/leoUang.ts

- `ArahUang`: Arah uang dalam pertanyaan ke Leo. Panduan uang masuk yang dipakai untuk uang keluar membuat pembukuan terbalik, jadi topik yang arahnya berlawanan disingkirkan, dan pertanyaan yang arahnya tidak jelas tidak dijawab langsung.
- `UangDitanya`: `perlu`: pertanyaannya soal memindahkan uang, jadi tidak boleh dijawab langsung selama `arah` masih null.
- `KataTanya`: `asli` seperti yang diketik, `baku` sesudah disamakan dengan kata yang dipakai topik.
- `AKTIF`: Bentuk aktif: "klien transfer" dan "transfer klien" berlawanan arah.
- `arahUang > soalUang`: "transfer barang antar gudang" tidak menyangkut uang. Pihaknya tetap dipakai: faktur vendor bukan faktur pelanggan.
- `arahUang`: "bayar klien" bisa berarti kita membayar klien, "klien bayar" tidak
- `arahUang`: "vendor transfer" bisa berarti vendor yang mengirim uang, sedangkan "vendor sudah ditransfer" tidak
- `arahBerlawanan`: true bila mengikuti topik itu akan mencatat uang ke arah atau pihak yang salah.
