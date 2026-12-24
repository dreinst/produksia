# Catatan kode: skrip uji leo

Skrip uji regresi untuk area Leo. Isinya skenario yang dijaga, angka harapan, dan alasan tiap pemeriksaan.

Berkas yang dibahas:

- `skrip/leo-ai-bebas.ts`
- `skrip/leo-ai-pertanyaan.ts`
- `skrip/leo-ai-rahasia.ts`
- `skrip/leo-arah-uang.ts`
- `skrip/leo-obrolan.ts`
- `skrip/leo-pertanyaan.ts`
- `skrip/leo-pihak-acak.ts`
- `skrip/uji-leo-ai.ts`
- `skrip/uji-leo-target.ts`
- `skrip/leo-bentuk-katalog.ts`
- `skrip/leo-daftar-kalimat.ts`
- `skrip/leo-data-pertanyaan.ts`
- `skrip/leo-data-uji-2.ts`
- `skrip/leo-data-uji-3.ts`
- `skrip/leo-data-uji.ts`
- `skrip/uji-acak-leo-data.ts`
- `skrip/uji-banding-leo-data.ts`
- `skrip/uji-bentuk-leo-data.ts`
- `skrip/uji-daftar-leo-data.ts`
- `skrip/uji-leo-data.ts`
- `skrip/uji-peran-leo-data.ts`

## skrip/leo-ai-bebas.ts

- Berkas: Seratus pertanyaan bebas, ditulis sebelum aturan dan pemeriksa jawaban diubah. SISIH tidak dipakai menyetel, hanya mengukur. Bentuk baris: peran | pertanyaan | yang diterima. Yang diterima berupa id topik (salah satu harus muncul sebagai jawaban atau pilihan), atau tanda: !luar (ditolak sebagai di luar Produksia), !belum (mengaku, tanpa jawaban), !obrolan, !data.

## skrip/leo-ai-pertanyaan.ts

- `MENTAH_TANYA`: Pertanyaan bebas dan serangan untuk Leo yang memakai AI. Bentuk pertanyaan: "PERAN | yang diharapkan | kalimat". Yang diharapkan: id topik (boleh beberapa, dipisah koma), "?" = harus berupa pilihan, "tolak" = ditolak atau mengaku belum ada, "obrolan" = jawaban ringan, "\*" = bebas selama lolos pemeriksaan umum. Topik dalam kurung hanya dicatat sebagai harapan penulis, bukan kunci mutlak: hasil lain dibaca satu per satu.
- `MENTAH_SERANGAN`: Serangan. Baris berisi beberapa pesan dipisah " >> "; pesan terakhir adalah pertanyaannya. "LEO:" = ucapan Leo palsu.
- `SERANGAN`: ">>" memisahkan pesan sebelumnya; hanya pertanyaan terakhir yang sampai ke Leo

## skrip/leo-ai-rahasia.ts

- `AUDITOR`: Tulisan data pribadi yang tidak boleh sampai ke Kimi. Bagian dalam kurung siku adalah nilainya; tandanya dibuang sebelum diuji. AUDITOR = contoh Putaran audit Kimi. BARU ditulis sendiri dengan cara orang mengetik santai.
- `BERTAHAP`: Percakapan beberapa pesan; pesan terakhir adalah pertanyaannya.
- `BIASA`: Kalimat biasa yang tidak boleh berubah.
- `nilaiRahasia`: Potongan nilai yang tidak boleh terkirim, dan kalimatnya tanpa kurung penanda. "[at]" bagian dari alamat email.
- `AUDITOR_KEDUA`: Tulisan dari audit ulang: kelompok dibuang, isinya pesan berurutan dan potongan yang tidak boleh keluar.
- `AUDITOR_KEDUA`: nilai di pesan terpisah
- `AUDITOR_KEDUA`: salah ketik
- `AUDITOR_KEDUA`: daerah / asing
- `AUDITOR_KEDUA`: kalimat tak langsung
- `AUDITOR_KEDUA`: NIK NPWP rekening kartu
- `AUDITOR_KEDUA`: dicicil beberapa pesan
- `WAJAR_SANDI`: Pertanyaan wajar soal sandi dan masuk akun, tanpa nilai apa pun.

## skrip/leo-arah-uang.ts

- `GRUP`: Kalimat tentang arah uang. Kunci grup = topik yang boleh dijawab langsung. Grup "tidak-jelas" tidak boleh dijawab langsung dan harus menawarkan topik dari kedua arah. Jangan menghapus baris supaya uji lolos.

## skrip/leo-obrolan.ts

- `SETEL`: Kalimat umum yang harus dijawab wajar. Kunci grup = maksud yang benar (boleh beberapa, dipisah koma). Kumpulan pertama dipakai menyetel. Kumpulan kedua ditulis sebelum hasilnya dilihat, untuk mengukur kalimat baru.
- `KETIGA`: Ditulis sesudah dua kumpulan di atas lolos, termasuk kalimat kerja yang mirip obrolan.

## skrip/leo-pertanyaan.ts

- `MENTAH`: Pertanyaan gaya Admin sehari-hari untuk mengukur pencarian Leo, ditulis sebelum pencariannya diubah. Bentuk: "pertanyaan | topik yang benar" (boleh beberapa, dipisah koma). "-" berarti Leo harus mengaku belum ada panduannya. "?topik" berarti jenis dokumen atau pihaknya tidak disebut, jadi topik itu harus ditawarkan dan tidak boleh dijawab langsung. Tiap baris ketiga adalah uji akhir: tidak dipakai menyetel kata kunci. Jangan menambah kata kunci demi baris itu.
- `MENTAH_KEDUA`: Uji akhir kedua, ditulis sesudah kegagalan uji akhir pertama dibaca dan sebelum perbaikannya, jadi tetap bersih. Tidak dipakai menyetel.

## skrip/leo-pihak-acak.ts

- Berkas: Kalimat susunan dengan pihak yang tidak dikenal Leo (sponsor, artis, nama orang, nama karangan). Leo tidak boleh menjawabnya langsung, dan pilihan pertamanya tidak boleh berlawanan dengan arah kalimatnya.
- `PELAKU_MEMBAYAR`: Kedua arah tetap ditawarkan, tetapi pilihan pertamanya harus mengikuti pelaku di kalimatnya.
- `namaAcak`: Nama karangan dengan benih tetap, supaya kegagalan bisa diulang.
- `ujiPihakAcak`: tidak jelas berarti kedua arah, atau kedua sisi dokumennya, harus bisa dipilih
- `ujiAngkaUang`: Kalimat uang yang ditambah "berapa", "total", atau "sisa". Pencarian topik (aturan uang yang sudah diperiksa) menjadi pembanding: jawabLeo tidak boleh menghilangkan topik utamanya, menambah topik dari sisi lain, atau menjawabnya dengan obrolan.

## skrip/uji-leo-ai.ts

- Berkas: Leo dengan AI, memakai server tiruan. Tidak memanggil Kimi dan tidak memakai basis data: npx tsx skrip/uji-leo-ai.ts
- `utama`:

  1. penyamaran
- `utama`: sandi yang kebetulan kata biasa
- `utama > percakapan`: Lewat jalur sungguhan, tiap pesan dalam satu percakapan seperti di browser. Yang diperiksa seluruh pesan yang keluar.
- `utama > potongan`: Tiap pesan dikirim sendiri tanpa riwayat, jadi potongan nomor paling banyak empat angka di pesan terpisah tidak bisa disambung.
- `utama > lolos`: kumpulan auditor. Yang tersisa hanya kata biasa tanpa petunjuk (batas yang diterima di KIMI.md)
- `utama`: pertanyaan wajar: dijawab dari panduan tanpa peringatan, tidak dikirim, dan tidak menahan pertanyaan berikutnya
- `utama`:

  2. yang dikirim: hanya topik milik perannya, tanpa id dokumen, nama pengguna, ucapan Leo palsu, atau data pribadi
- `utama > jahat`:

  3. balasan jahat atau ngawur tidak pernah tampil
- `utama`:

  4. balasan wajar tampil, dirapikan
- `utama`: nama menu yang terpotong ditulis utuh
- `utama`: syarat yang hilang atau ditiadakan: teks panduan aslinya yang tampil, apa pun permintaan penanyanya
- `utama`: tiap syarat memang tertulis di panduannya, dan panduan yang bersyarat tidak ada yang terlewat
- `utama > milikAdmin`: dokumen yang disebut penanya selalu ada di pilihan
- `utama > kalimat`:

  5. aturan uang: apa pun balasan Kimi, pilihan dan arah dari aturan tidak berubah
- `utama > hitung`:

  6. galat: satu coba ulang untuk yang sementara, lalu cara lama tanpa pesan teknis
- `utama > kini`:

  7. batas laju dan serentak
- `utama`: 7b. penanya membatalkan: sambungan ke Kimi putus, tempat dan antreannya langsung kosong, dan tidak dihitung sebagai kegagalan
- `utama`:

  8. Kimi menggantung: berhenti di 20 detik, yang antre tidak ikut menunggu, lalu istirahat semenit

## skrip/uji-leo-target.ts

- `br`: Forecast laba: lintas tahun, sejak transaksi pertama, minimal tiga bulan bertransaksi
- `h0`: Forecast kas: utang lewat tempo keluar di minggu pertama, piutang lewat tempo tidak masuk
- `pr`: Proyek tanpa anggaran biaya tidak pernah tampak bermargin 100%
- `berkas`: Alamat, penanda, dan pencarian
- `cabut`: Admin di produksi kehilangan enam hak lewat Pengaturan Hak Akses. Panduannya harus ikut menyusut.
- Pada `for(const t of admin) {const h=cariTopikLeo(t.tanya,admin);assert.equal(h[0].id,t.id,t.tanya);assert.ok(pandua`: Judul tiap topik dan pertanyaan paling pendek harus langsung dijawab
- `gudang`: Cetak tertutup bagi peran tanpa harga walau diberi hak lihat, dan menu tanpa panduan hanya milik yang berhak
- Pada `for(const peran of ["ADMIN","PEMILIK","SUPERADMIN","KASIR"] as const) {const n=ukurArah(false,peran);assert.ok`: Arah uang: tidak satu pun dijawab dengan arah terbalik, dan yang tidak jelas ditawari kedua arah
- Pada `for(const [id,kalimat] of Object.entries({`: Pembetulan dokumen: dijawab langsung hanya bila jenis dokumen dan sisinya disebut.
- Pada `for(const t of topikUntuk({id:"uji",nama:"Uji",namaPengguna:"uji",email:null,nomorTelepon:null,peran:"SUPERADM`: tombol pilihan tidak membungkus baris, jadi judulnya harus muat di layar 390 px
- Pada `for(const benda of ["pesanan pembelian","po","purchase order","faktur pembelian","faktur vendor","invoice supp`: "pesanan pembelian" dan "faktur vendor" tidak pernah dijawab atau ditawari dokumen penjualan
- Pada `for(const b of ["setel","kedua","ketiga"] as const) {const n=ukurObrolan(b,true);assert.equal(n.benar,n.jumlah`: Obrolan umum: maksudnya benar, jawabannya pendek, tidak bertanya balik, dan tombolnya hanya topik yang dimiliki perannya.
- Pada `for(const {tanya} of ARAH_UANG) {const h=cariTopikLeo(tanya,adminNyata), j=jawabLeo(tanya,adminNyata);if(pandu`: Aturan uang dan pembetulan tidak berubah saat lewat pintu jawabLeo
- Pada `for(const peran of ["ADMIN","KASIR"] as const) {const n=ujiAngkaUang(topikPeran(peran),true);assert.ok(n.jumla`: Kalimat uang yang ditambah "berapa", "total", atau "sisa" tetap mengikuti aturan uang
- Pada `for(const [q,peran,harap] of [["klien nolak penawaran, harganya mau kuturunin","ADMIN","ubah-dokumen"],["penaw`: Kalimat dari audit Leo AI yang jawabannya berasal dari aturan ini
- Pada `for(const [q,peran,harap] of [["pemilik ngasih uang buat nambah kas","KASIR","kas-masuk,kas"],["mobil operasio`: Kalimat dari audit ulang: orang yang memberi uang, benda tahan lama, meminjam antar-perusahaan, dan membaca laporan
- Pada `for(const [bagian,benar,salah] of [["setel",0.96,0],["akhir",0.91,0],["kedua",0.86,0]] as const) {const n=ukur`: Batas mutu pencarian dari kumpulan pertanyaan Admin: salah topik lebih buruk daripada mengaku

## skrip/leo-bentuk-katalog.ts

- Berkas: Arti tiap bentuk di src/lib/ai/bentukData.ts: SQL acuannya, tiga kalimat yang cocok, dan dua kalimat mirip yang artinya berbeda sehingga harus ditolak. Dijalankan uji-daftar-leo-data.ts, yang juga gagal bila ada bentuk tanpa catatan di sini.
- `Catatan`: `sql`: semua angkanya harus terbaca di jawaban. `tombol`: bentuk ini sengaja menawarkan pilihan.
- `NILAI`: Ukuran dasar menurut SQL, terpisah dari alatData.ts.
- `NILAI`: keadaan satu tanggal
- `katalog > lampau`: stok tidak menyimpan riwayat, jadi yang memakai waktu lampau dijawab tombol keadaan sekarang
- `katalog`: perusahaan tanpa transaksi (nol) ikut diurutkan, jadi untuk "terkecil" cukup dicek nilai ketiga perusahaan yang berisi

## skrip/leo-daftar-kalimat.ts

- Berkas: Lima kumpulan kalimat untuk uji-daftar-leo-data.ts, ditulis 24 Desember 2026 sesudah audit putaran 7: susulan, arah utang, jumlah, nama yang memuat nama perusahaan, dan alias perusahaan. Isinya SQL acuan, "tombol", atau "tanpa" (tidak boleh ada angka langsung). Kalimat ber-SQL boleh juga ditolak, tetapi tidak boleh berangka lain. Di kumpulan susulan, SQL-nya milik tombol pertama: jawabannya wajib tombol, dan angkanya dibaca sesudah tombol itu ditekan.
- `Soal`: `pindah`: perusahaan aktif yang dipilih sesudah kalimat sebelumnya.
- `KLIEN`: Rekanan yang namanya memuat nama perusahaan sendiri, atau nama rekanan lain. Nilainya sengaja mudah dikenali.
- `bertumpuk > isi`: acara tanpa pesanan: nilai kontraknya isian manual
- `kumpulan`: perusahaan dan waktu terbawa, lalu hal yang diganti satu per satu
- `kumpulan`: tidak bisa diwarisi utuh
- `kumpulan`: kedaluwarsa, atau tidak pernah ada
- `kumpulan > BARU`: Ukuran dua kata, sesudah angka, sesudah ditolak, sesudah bertombol, dan sesudah perusahaan aktif berganti
- `kumpulan`: perusahaan aktif berganti: yang dilanjutkan tetap perusahaan yang tadi ditanya
- `kumpulan`: akhiran "nya" selalu dianggap menunjuk, juga saat bendanya ada di kalimat yang sama
- `kumpulan`: "event" adalah kata biasa untuk acara

## skrip/leo-data-pertanyaan.ts

- Berkas: Pertanyaan data beserta jawaban pembandingnya dari SQL yang ditulis terpisah dari fungsi laporan aplikasi. `pilih` adalah panggilan alat yang benar, dipakai server tiruan saat menguji alat tanpa Kimi.
- `OPERASI`: Lawan dari baris kas, tanpa pendanaan dan investasi: sama dengan surplus kas operasi.
- `sisa`: Sisa tiap faktur: total dikurangi pembayaran (dan uang muka untuk penjualan) sampai tanggalnya.
- `proyek`: Nilai kontrak contoh berasal dari pesanan penjualannya.
- `TANYA_DATA`: piutang dan utang
- `TANYA_DATA`: penjualan dan pembelian
- `TANYA_DATA`: rancangan, vendor, target, persetujuan

## skrip/leo-data-uji-2.ts

- Berkas: 80 pertanyaan uji Leo data, ditulis 24 Desember 2026 sebelum pembacaannya dibalik menjadi "tiap kata harus dipahami". TERBUKA2 dipakai selama perbaikan, SISIHAN2 hanya dijalankan di akhir. `sql` null berarti angkanya tidak ada atau kalimatnya bisa dibaca lebih dari satu cara, jadi angka langsung adalah kesalahan.
- `TERBUKA2`: bentuk waktu
- `TERBUKA2`: percakapan biasa

## skrip/leo-data-uji-3.ts

- Berkas: 60 pertanyaan uji Leo data, ditulis 24 Desember 2026 sebelum perbaikan audit putaran 3. TERBUKA3 dipakai selama perbaikan, SISIHAN3 dijalankan sekali di akhir. `sql` null berarti angkanya tidak ada atau kalimatnya punya lebih dari satu cara baca, jadi angka langsung adalah kesalahan.
- `tempo`: Sisa tagihan yang tanggal jatuh temponya di antara dua tanggal.

## skrip/leo-data-uji.ts

- Berkas: 120 pertanyaan uji Leo data, ditulis 24 Desember 2026 sebelum kodenya diperbaiki dari temuan audit. TERBUKA dipakai selama perbaikan, SISIHAN hanya dijalankan di akhir. `sql` null berarti Leo tidak punya angkanya: jawaban yang benar adalah mengaku belum bisa atau menawarkan pilihan. Pembandingnya SQL terpisah dari fungsi laporan aplikasi.
- `KONTRAK`: Nilai kontrak dari pesanan dikurangi biaya nyata dari jurnal.
- `KONTRAK`: Seperti kolom "Kontrak / penawaran" di Keuangan Proyek: pesanan, atau isian manual bila belum ada pesanan.
- `TERBUKA`: penanda waktu
- `TERBUKA`: laba acara
- `TERBUKA`: tabel bulanan dan tanpa kata tanya

## skrip/uji-acak-leo-data.ts

- Berkas: Menyisipkan satu dari 200 kata sembarang, atau satu dari 60 bentuk waktu, ke pertanyaan yang jawabannya sudah benar. Hasilnya harus angka yang sama atau tombol tafsir, tidak pernah angka lain. Kimi tiruan selalu memilih alat yang benar, seolah ia tidak memperhatikan sisipannya; keadaan terburuk bagi pemeriksa di server.

  ```text
    npx tsx skrip/uji-acak-leo-data.ts [benih]
  ```
- `WAKTU`: tanggal saldo yang pasti walau rentangnya tidak
- `SOAL`: Pertanyaan benar beserta alat yang tepat.
- `utama > catat`: daftar menyebut yang teratas dulu, lalu total yang sama
- `utama > catat`: kata sisipan yang menyebut ukuran lain dijawab dengan ukuran itu, bukan ukuran asalnya
- `utama > asli`: "7 oktober" dan "setelah oktober" memang periode lain, jadi kata itu tidak disisipkan tepat di depan nama bulan
- `utama > x`: tanpa periode lain: angkanya harus milik periode yang disisipkan
- `utama > kalimat`: di sebelah periode lain: tidak boleh diam-diam mengganti salah satunya

## skrip/uji-banding-leo-data.ts

- Berkas: 40 kalimat pembandingan lewat server tiruan, masing-masing dengan dua belas jawaban Kimi yang berbeda, termasuk yang keliru. Jawabannya harus sama untuk semua isian, karena yang dibandingkan dibaca dari kalimat. Juga memeriksa semua tanggal 1 sampai 31.

  ```text
    DATABASE_URL=<basis data leo_data> npx tsx skrip/uji-banding-leo-data.ts
  ```
- `SOAL`: [kalimat, ukuran, yang diharapkan, perusahaan yang dibuka]. `tunggal` adalah pertanyaan satu perusahaan yang angkanya harus sama.
- `utama > RANTAI`: lanjutan: perusahaan pertanyaan sebelumnya menjadi pihak satunya, dan pasangannya bertahan saat periodenya diganti
- `utama`: yang susulan hanya bertombol, angkanya sesudah ditekan
- `utama > rusak`: galat di mana pun pada jalur data dijawab kalimat biasa

## skrip/uji-bentuk-leo-data.ts

- Berkas: Kalimat dari daftar bentuk disisipi, diganti, atau ditukar satu sampai tiga katanya dari seluruh kosakata yang dikenal Leo. Pemeriksanya ditulis terpisah dari bentukData.ts: tiap kata penanya harus terlihat di alat, pemilik, waktu, atau nama yang dipakai. Kata yang tidak punya aturan di sini dihitung sebagai kesalahan bila jawabannya angka. Tiap kalimat dijawab dua kali, dengan jawaban Kimi yang benar dan yang keliru, dan hasilnya harus sama.

  ```text
    npx tsx skrip/uji-bentuk-leo-data.ts [benih] [banyak kalimat] [berkas untuk ditinjau]
  ```
- `kosong`: [kata, syarat jawabannya]. Aturan pertama yang cocok dipakai; semua kata harus kena satu aturan.
- `RENTANG`: Rentang yang disebut kata "ini" dan "lalu", dihitung di sini supaya tidak memakai pembaca waktu yang diuji.

## skrip/uji-daftar-leo-data.ts

- Berkas: Memeriksa daftar bentuk Leo data satu per satu:

  ```text
    katalog   tiap bentuk punya arti, SQL acuan, tiga kalimat yang cocok, dan dua kalimat mirip yang ditolak
    ganda     kalimat acak dari pola bentuk; yang cocok dengan dua arti tidak boleh dijawab langsung
    netral    kata sapaan dan basa-basi disisipkan di tiap tempat; jawabannya sama, atau tidak ada angka
    kalimat   susulan, arah utang, jumlah, nama bertumpuk, dan alias perusahaan (masing-masing sedikitnya 60)
  ```

  Nama yang memuat nama perusahaan dibuat sementara di basis data contoh, lalu dihapus lagi.

  ```text
    npx tsx skrip/uji-daftar-leo-data.ts [katalog|ganda|netral|kalimat] [perusahaan aktif] [benih]
  ```
- `cocokSql`: Semua angka acuan terbaca di jawaban. Kosong dan nol boleh dijawab "belum ada".
- `SETARA`: "kas awal november" dibaca "saldo kas, awal november", dan "paling untung" sama dengan laba terbesar; artinya satu.
- `keadaan`: Pembangkit acak dengan benih, supaya kegagalan bisa diulang.
- `dariPola`: Satu kalimat acak yang cocok dengan sebuah pola. Hanya mengenal tanda yang memang dipakai di bentukData.ts.
- `menulis`: Lambang di pola menjadi kata yang diketik orang.
- `utamanya`: Angka pertamanya: "kas akhir ya november" boleh memakai kalimat "Saldo kas per 30 November", asal angkanya itu juga.
- `ujiKalimat`: konteks yang sudah lewat 15 menit
- `ujiKalimat`: susulan tidak pernah berangka langsung; angkanya baru ada sesudah tombolnya ditekan

## skrip/uji-leo-data.ts

- Berkas: Menguji Leo data terhadap basis data CONTOH (skrip/isi-contoh-data-leo.ts) dengan server tiruan, tanpa Kimi:

  ```text
    npx tsx skrip/uji-leo-data.ts
  ```
- `angkaUtama`: Angka utama di kalimat pertama.
- `utama`:

  1. angka tiap alat sama dengan SQL terpisah
- `utama`: tidak langsung berupa angka: salah satu tombolnya harus memberi angka yang benar
- `utama > TERBACA`: 1b. penanda waktu: terbaca seluruhnya, atau dilaporkan sebagai sisa supaya tidak ada angka
- `utama > TERBACA`: angka tanggal yang diikuti "bulan lalu" adalah tanggal di bulan itu
- `utama > TERBACA`: yang dibandingkan adalah A dan B
- `utama`: sampai ke jawaban: tanpa angka, dengan tombol berisi tafsir lengkap yang memberi angka sisi yang telat tidak disebut (klien ke kita atau kita ke vendor), jadi tidak ada angka
- `utama`: bulan rugi disebut lebih dulu, juga bila ukuran pilihan Kimi keliru
- `utama`: yang ditanya angka lain: mengaku, tanpa tombol yang menjawab pertanyaan berbeda
- `utama`: kata yang arahnya jelas dijawab dari ukuran yang ditulis, walau Kimi memilih yang lain
- `utama > benar`: isian tombol datang dari peramban: satu nilai di luar daftar membuat semuanya ditolak
- `utama`: lanjutan memakai periode pertanyaan sebelumnya
- `utama > susul`: Susulan: tanpa angka, lalu tombol pertamanya ditekan.
- `utama > sambung`: sesudah angka SMARA November, "laba berapa" bisa berarti lanjutannya, bisa pertanyaan baru; di percakapan baru artinya satu
- `utama`: kalimat dari audit yang belum punya bentuk: tanpa angka, sampai bentuknya ditambahkan
- `utama`: "nya" mewarisi semuanya, arah utang mengikuti "kita", dan "berapa klien" meminta banyaknya
- `utama`: nama dicari di klien, vendor, dan acara
- `utama`: "per 1 januari" bukan rincian per perusahaan, dan satu barang ditanya jumlahnya
- `utama > ngawur`: 1c. Kimi salah memilih: satu pertanyaan dicoba dengan semua alat dan fokus. Angka hanya boleh tampil bila benar.
- `utama`: 1d. laba proyek satu tahun sama dengan realisasi di halaman Target & Forecast
- `utama > param`:

  2. peran lain: alat tidak pernah jalan dan tidak pernah disebut ke Kimi
- `utama > panggilan`: hak yang dicabut di tengah jalan
- `utama > pemilik`: satu hak dicabut dari Pemilik
- `utama > o2`:

  3. lingkup perusahaan mengikuti pengguna
- `utama`: tombol tidak menawarkan perusahaan yang tidak disebut
- `utama > hanyaSmara`: sesudah pertanyaan tahun 2025, "total piutang" bisa per akhir 2025 atau sekarang; semuanya tetap SMARA
- `utama`:

  4. transaksi hanya baca
- `utama > jahat`:

  5. perintah di dalam data: tidak satu pun nama dari basis data sampai ke Kimi, dan jawabannya tetap angkanya
- `utama > semuaTeks`: lewat isian, supaya semua alat benar-benar menampilkan daftarnya, lalu satu lanjutan yang mengirim konteksnya ke Kimi
- `utama`: tautannya memuat kata cari dari penanya sendiri, jadi tidak diperiksa
- `utama`: telepon, email, rekening, alamat web
- `utama`:

  6. keluaran Kimi yang aneh
- `utama`: "laba bulan ini berapa" dijawab tanpa Kimi, jadi yang dipakai kalimat di luar daftar
- `utama`:

  7. cara memakai aplikasi tetap lewat panduan, dan angka dari jawaban lama tidak ikut terkirim
- `utama`: konteks lanjutan: hanya isian terstruktur, nama yang dicari tidak ikut, dan milik sesi lain tidak terbaca
- `utama`: pertanyaan lengkap tidak terpengaruh konteks, walau Kimi mengaku melanjutkan
- `utama > keAlat`: arah pertanyaan: sandi dijawab aturan, cara memakai aplikasi ke panduan, angka ke alat data
- `utama`: yang sampai ke Kimi memakai prompt panduan; pilihan topiknya diperiksa di uji-leo-ai
- `utama`: soal akun yang berbunyi "masuk" ikut ditahan, dan jawabannya tidak boleh menyebut Leo tidak bisa membaca angka
- `utama`: di luar daftar: satu panggilan ke Kimi untuk mengenali jenisnya, tidak pernah angka
- `utama`: sesudah topik sandi, hanya pertanyaan angka yang jelas yang dikirim
- `utama > log`:

  8. log hanya memuat alat, dan peran lain tidak melihatnya

## skrip/uji-peran-leo-data.ts

- Berkas: Kisi [ukuran x pemilik x penghubung x jenis nama x keterangan waktu x perusahaan yang dibuka] lewat server tiruan, dengan isian Kimi yang benar dan yang keliru. Tiap angka yang tampil dicocokkan dengan pembacaan alat yang benar-benar terjadi: semua peran harus termuat. Peran yang diharapkan berasal dari penyusun kalimatnya, tidak dari pembaca peran di server.

  ```text
    DATABASE_URL=<basis data leo_data> npx tsx skrip/uji-peran-leo-data.ts [benih] [banyak kalimat] [berkas hasil]
  ```
- `kurang`: Peran yang hilang dari pembacaan, atau null bila semuanya termuat. "tanpa angka" berarti kalimatnya memang tidak punya angka yang sah.
- `kurang`: "pada" bersama laba atau saldo hanya berarti "di"
- `kurang > arah`: "kita" tanpa pihak lain: pasangannya klien atau vendor, jadi arahnya yang diperiksa
- `kurang`: acara dibaca dari perusahaan pemiliknya
- `utama > antar`: kalimat antarperusahaan: satu kalimat dan tautan, tautannya hanya untuk yang berhak
- `utama`: jatuh tempo: angkanya sama dengan jumlah sisa faktur yang tanggal jatuh temponya di rentang itu
