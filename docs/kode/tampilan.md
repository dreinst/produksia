# Catatan kode: tampilan

Komponen antarmuka, gaya, menu, dan halaman umum. Isinya alasan pilihan tata letak dan perilaku di layar kecil.

Berkas yang dibahas:

- `src/app/globals.css`
- `src/app/layout.tsx`
- `src/komponen/BilahAtas.tsx`
- `src/komponen/BilahSamping.tsx`
- `src/komponen/CatatanGabungan.tsx`
- `src/komponen/FormulirAksi.tsx`
- `src/komponen/PesanSuksesHalaman.tsx`
- `src/komponen/beranda/BerandaKosong.tsx`
- `src/komponen/beranda/DasborModul.tsx`
- `src/komponen/beranda/KerangkaPanel.tsx`
- `src/komponen/beranda/PanelSaya.tsx`
- `src/komponen/beranda/PanelSistem.tsx`
- `src/komponen/beranda/PanelTren.tsx`
- `src/komponen/beranda/TabBeranda.tsx`
- `src/komponen/pengaturan/IsianMargin.tsx`
- `src/komponen/ui/AngkaBergerak.tsx`
- `src/komponen/ui/BatangStatus.tsx`
- `src/komponen/ui/BilahPersen.tsx`
- `src/komponen/ui/FilterPeriode.tsx`
- `src/komponen/ui/GrafikTren.tsx`
- `src/komponen/ui/GulirKeSini.tsx`
- `src/komponen/ui/Ikon.tsx`
- `src/komponen/ui/KakiHalaman.tsx`
- `src/komponen/ui/Kanban.tsx`
- `src/komponen/ui/KartuKpi.tsx`
- `src/komponen/ui/KepalaHalaman.tsx`
- `src/komponen/ui/KontrolDaftar.tsx`
- `src/komponen/ui/LabelTabelKartu.tsx`
- `src/komponen/ui/Laci.tsx`
- `src/komponen/ui/Lencana.tsx`
- `src/komponen/ui/Logo.tsx`
- `src/komponen/ui/PesanGalat.tsx`
- `src/komponen/ui/TabTautan.tsx`
- `src/komponen/ui/Toast.tsx`
- `src/lib/beranda.ts`
- `src/lib/cariGlobal.ts`
- `src/lib/daftar.ts`
- `src/lib/galatVersi.ts`
- `src/lib/menu.ts`

## src/app/globals.css

- Pada `@theme inline {`: Design system "Precision Ledger" (dari paket Stitch, lihat DESIGN.md):

  - Kanvas #f8fafc, kartu putih dengan border tipis & bayangan sangat halus
  - Helvetica untuk seluruh teks (judul, isi, angka); angka memakai tabular-nums agar rata di tabel
  - Satu tema terang; sinyal finansial: emerald (kredit/lunas), rose (debit/jatuh tempo), amber (draft/menunggu)
- Pada `--color-navy: #0b2141;`: Identitas merek Produksia: navy sebagai warna utama, oranye sebagai aksen tindakan
- Pada `color: #1e293b;`: slate-800
- Pada `overflow-x: hidden;`: Jaring pengaman lebar mobile: kalau ada elemen anak (mis. tabel lebar di dalam grid/flex tanpa min-width:0) mencoba memaksa lebih lebar dari layar, potong di sini alih-alih membuat SELURUH halaman perlu di-zoom-out. Elemen yang memang perlu digeser (tabel di .bungkus-tabel) tetap bisa digeser di dalam kotaknya sendiri karena sudah overflow-x:auto sendiri. HANYA di body, bukan html: overflow-x non-visible di html membuat browser otomatis mengubah overflow-y-nya jadi auto juga, sehingga html DAN body sama-sama jadi kotak scroll terpisah (dua scroller bertumpuk) -> scroll trackpad/mouse jadi macet-macet, cuma scrollbar asli yang jalan.
- Pada `overscroll-behavior-y: contain;`: "none" di body mematikan scroll elemen overflow-y-auto bersarang (mis. daftar menu sidebar yang fixed) di WebKit/iOS (Safari & Chrome iOS sama-sama pakai WebKit). "contain" tetap mencegah bounce/pull-to-refresh menembus ke halaman tanpa bug itu.
- Pada `.material-symbols-outlined {`: Kelas ikon Material Symbols, font-nya di-self-host lewat next/font (lihat layout.tsx)
- Pada `.bayangan-geser {`: Bayangan di tepi kotak geser yang masih menyimpan kolom (teknik background local/scroll): tepi kanan berbayang selama tabel belum digeser ke ujung, tepi kiri sesudah digeser. Sel tabel harus transparan.
- Pada `.th-lekat,`: Kolom aksi (Ubah/Hapus) tetap terlihat & bisa ditekan di layar sempit tanpa harus menggeser tabel yang lebar sampai ke ujung kanan dulu. Pasang di \<th>/\<td> terakhir (kolom aksi) tabel yang punya banyak kolom.
- Pada `@media (max-width: 767px) {`: Daftar di HP (tahap 1 butir 5): tabel ber-kelas tabel-kartu tampil sebagai kartu, satu baris satu kartu, 30 data per halaman tetap sama. Label tiap nilai diisi LabelTabelKartu dari judul kolom (atribut data-label).
- Pada `.kartu-rab {`: Tabel RAB rancangan (komponen TabelRab): rapat seperti spreadsheet, isian tanpa bingkai sampai disentuh. Di HP satu barang menjadi kartu ringkas: hanya sel pertama yang tampil sampai barisnya dibuka (data-buka).
- Pada `.geser-rab {`: relative: teks khusus pembaca layar di dalam tabel berposisi absolute dan ikut melebarkan halaman tanpa ini
- Pada `@media (min-width: 768px) {`: catatan panjang di kolom sempit bisa membuat satu baris setinggi layar, jadi dipotong sampai diklik atau difokuskan
- Pada `@keyframes muncul {`: ---------- Gerak: animasi halus, dimatikan bila pengguna memilih "kurangi gerakan" ----------
- Pada `@keyframes hanyut-a {`: ---------- Kedalaman: kanvas aurora, kartu berlapis, ubin ikon, panel navy, tombol berkilau ----------
- Pada `body {`: aurora: dua blob gradasi buram di belakang seluruh konten (tetap di kompositor, tidak mengganggu data)
- Pada `.aurora::before,`: tanpa filter: blur() (mahal di GPU perangkat lemah); kelembutan datang dari gradasi radial itu sendiri
- Pada `.kartu-statistik {`: kartu statistik: garis aksen gradasi di atas, muncul penuh saat hover
- Pada `.tombol-utama,`: tombol utama & aksen: gradasi tipis + sorot dalam + kilatan saat hover
- Pada `.tabel tbody tr:hover {`: tabel: baris sorot dengan garis aksen di kiri
- Pada `.kaca {`: bilah samping & atas: lapisan kaca tipis
- Pada `.kaca {`: Hanya backdrop-filter tanpa awalan: lightningcss (pengecil CSS Next) menambah -webkit- sendiri sesuai target peramban. Bila -webkit-backdrop-filter ditulis sesudahnya, versi tanpa awalan ikut terbuang di build produksi dan Chrome tidak memburamkan apa pun, sehingga laci menu di HP tembus pandang (skrip/uji-css-kaca.ts menjaganya).
- Pada `@keyframes gambar-garis {`: ---------- Grafik tren: garis menggambar diri, area & titik memudar masuk ----------
- Pada `.latar-masuk {`: ---------- Halaman masuk: latar ringan, satu sorot navy sangat lembut ----------
- Pada `[data-leo-sorot="true"] { outline: 3px solid #f97316; outline-offset: 5px; scroll-margin-block: 8rem; }`: Sorotan langkah panduan Leo, dibersihkan saat pindah langkah atau menutup panel.
- Pada `[data-leo-tombol] { bottom: calc(var(--leo-tombol, 0px) + 1rem); }`: Tombol Tanya Leo di pojok kanan bawah. Ruang di dasar halaman membuat isi paling bawah selalu bisa digulir ke atas tombol.
- Pada `[data-leo-panel] { bottom: calc(var(--leo-dasar, 0px) + 1rem); max-height: calc(100dvh - 6rem - var(--leo-dasa`: Panel Leo. Tinggi panel dan bilah simpan diukur di Leo.tsx, lalu halaman diberi ruang supaya semua isinya bisa digulir keluar dari balik panel. Lebar halaman tidak berubah saat panel dibuka.
- Pada `body:has([aria-modal="true"]) :is([data-leo-panel], [data-leo-tombol]) { visibility: hidden; }`: Dialog pemeriksaan dan laci harus bisa ditekan penuh, jadi Leo menyingkir sampai dialognya ditutup.

## src/app/layout.tsx

- `materialSymbols`: Ikon Material Symbols (variable font) di-self-host dari src/app/fonts, tanpa request ke Google saat runtime
- `TataLetakUtama`: Tata letak akar: hanya font & kanvas. Kerangka aplikasi (sidebar/topbar) ada di (aplikasi)/layout.tsx.

## src/komponen/BilahAtas.tsx

- `BilahAtas`: Di bawah 1024 px kotak cari dilipat menjadi tombol ikon, lalu terbuka selebar bilah atas.
- `BilahAtas > jalur`: Pindah halaman, termasuk lewat tombol mundur browser, menutup kotak cari dan menu yang terbuka.
- `BilahAtas > bukaCari`: isian harus sudah tampil sebelum bisa difokuskan
- `BilahAtas`: ⌘K / Ctrl+K memfokuskan kotak pencarian
- `BilahAtas`: fokus keluar dari tombol dan menu (tab/klik di tempat lain) → tutup
- `BilahAtas`: Di bawah 640 px menu menempel ke tepi kanan bilah atas, karena tombolnya terlalu ke kiri untuk menu selebar ini.
- `BilahAtas`: pt-2 menjembatani celah antara tombol dan menu supaya hover tidak terputus

## src/komponen/BilahSamping.tsx

- `BARIS`: Tinggi baris: 44 px di HP (target sentuh), 32 px di desktop untuk tautan atas dan grup, 28 px untuk sub-tautan. Label panjang dipotong dengan elipsis dan tetap terbaca lewat title.
- `GrupNavigasi`: Panel tertutup tetap ada di DOM (atribut hidden) supaya tautannya ikut terbaca perayap dan uji asap.
- `KUNCI_LIPAT`: Pilihan lipat bagian (Operasional, Keuangan, Administrasi) diingat di localStorage. Dibaca lewat useSyncExternalStore: render server dan render pertama klien sama-sama memakai bawaan (snapshot null), pilihan tersimpan baru dipakai sesudah hidrasi. Bila localStorage tidak bisa dipakai, pilihan hanya diingat di memori.
- `simpanLipat`: penyimpanan diblokir peramban: cukup di memori
- `AkordeonNavigasi`: Tiga bagian yang bisa dilipat, masing-masing berisi grup akordeon: di seluruh menu hanya satu grup terbuka. Grup dan bagian yang memuat halaman aktif terbuka saat halaman dimuat (state direset lewat key={pathname}).
- `AkordeonNavigasi`: Data dan aturan penyaringan menu ada di src/lib/menu.ts; komponen ini hanya merender.
- `AkordeonNavigasi`: Bagian halaman aktif terbuka apa pun pilihan tersimpannya; pengguna tetap bisa melipatnya sampai pindah halaman.
- `KakiBilah`: Kaki bilah: titik status basis data (keterangannya di title dan teks pembaca layar) dan kredit pembuat.
- `BilahSamping > perusahaanAktif`: lingkup perusahaan aktif; null = gabungan semua perusahaan
- `BilahSamping > bolehGantiTahun`: tahun buku berlaku untuk semua perusahaan: hanya pengguna berakses penuh (sama dengan syarat lingkup gabungan)
- `BilahSamping`: Perusahaan / tahun buku

## src/komponen/CatatanGabungan.tsx

- `CatatanGabungan`: Catatan laporan gabungan (D1 §4.6, §7.1): penjumlahan semua perusahaan tanpa eliminasi, dengan saldo Piutang dan Hutang Antar Perusahaan per tanggal `sampai`. Halaman merendernya hanya saat lingkup gabungan (Neraca, Neraca Saldo, Laba Rugi, Arus Kas, Perubahan Modal; Laba Rugi dan Arus Kas memakai periode.sampai). Jumlah perusahaan = perusahaan aktif ditambah perusahaan arsip yang masih punya jurnal, karena jurnal keduanya ikut dijumlah. Akun antar perusahaan yang tidak bisa dipakai tidak menggagalkan halaman; alasannya ditampilkan (kolom `masalah`). Selama ada masalah, saldo akun yang bermasalah terbaca nol, jadi angka selisih tidak ditampilkan dan tidak diberi peringatan satu sisi (tinjauan P15 butir 9, tinjauan P17 butir 3).

## src/komponen/FormulirAksi.tsx

- `Props > pesanKonfirmasi`: Kalau diisi, tampil dialog konfirmasi sebelum kirim (dipakai untuk aksi hapus).
- `Props > pesanSukses`: Pesan sukses untuk aksi yang TIDAK redirect (mis. simpan pengaturan).
- `Props > pesanSuksesHalaman`: Pesan sukses untuk aksi yang ikut melenyapkan formulir ini (mis. baris terhapus sesudah revalidasi). Ditampilkan oleh \<PesanSuksesHalaman /> yang dipasang halaman di luar baris.
- `Props > verifikasi`: Kalau diisi, sebelum kirim tampil dialog ringkasan isian + peringatan (verifikasi singkat agar tidak salah input).
- `Props > alihkanKe`: Alamat tujuan sesudah aksi yang TIDAK redirect berhasil (mis. halaman ubah kembali ke detail). Dipakai formulir berisi \<select> terkendali: React mengatur ulang formulir sesudah aksi, sehingga pilihan terkendali tampil kembali ke opsi pertama walau state-nya benar.
- `ringkasBaris`: Ringkasan hidden "baris" (JSON dari editor baris): barang (jumlah × harga) atau jurnal (debit/kredit).
- `ringkasBaris > terisi`: baris bebas penjualan (barangId kosong, bernama) ikut diringkas; JSON lama tidak punya `nama` sehingga hasilnya sama
- `ringkasBaris > penyusunBaru`: Formulir penawaran/pesanan penjualan baru (PenyusunDokumenPenjualan, bertanda isian jenisFee): jumlah baris hanya subtotal sebelum diskon, fee, dan PPN, jadi labelnya "Subtotal baris", dan angkanya dihitung dalam sen bulat lewat hitungDokumenKlien seperti server. Baris berkunci frekuensi atau nama di formulir lain dibulatkan per baris ke sen. JSON lama tetap memakai hitungan semula.
- `ringkasTermin`: Ringkasan hidden "rencanaTermin" (JSON editor termin penjualan): jumlah butir.
- `susunRingkasan`: Membaca isian formulir menjadi ringkasan label → nilai, plus peringatan menurut aturan.
- `FormulirAksi`: Pembungkus \<form> untuk aksi server:

  - menampilkan pesan galat validasi dari server (via useActionState)
  - menonaktifkan semua isian saat pengiriman berjalan (cegah dobel-klik)
  - opsional: konfirmasi sebelum kirim, atau dialog verifikasi (ringkasan isian + peringatan)
- `FormulirAksi > saluranPesan`: saluran dari \<SaluranPesanSukses> terdekat, supaya pesan halaman tampil di penampil kartu yang sama
- `FormulirAksi > aksiDipakai`: Tanpa pesanSuksesHalaman, aksi server dipakai langsung seperti semula.
- `FormulirAksi > aksiDipakai > alamatAwal`: alamat dicatat sebelum await: pesan dibuang bila pengguna sudah pindah halaman saat aksi berjalan
- `FormulirAksi`: Aksi sukses tanpa redirect: isian dipasang ulang (ganti key) supaya state komponen klien (mis. pratinjau foto, editor baris) ikut kosong seperti input biasa yang direset React.
- `FormulirAksi > refGalat`: Pesan galat tampil di atas formulir; pada formulir panjang di HP tombol kirim ada di bawah sehingga pesannya di luar layar dan terlihat seolah tidak terjadi apa-apa. Pesan baru digulir ke layar seperlunya.
- `FormulirAksi > kelas`: Isian dibungkus \<fieldset class="contents"> (agar bisa dinonaktifkan sekaligus), jadi jarak "space-y-\*" milik \<form> tidak sampai ke isian. Diterjemahkan ke flex kolom + gap yang berlaku untuk anak fieldset.
- `FormulirAksi`: tombol yang ditekan ikut dikirim ulang saat pengguna menekan "Ya, simpan" (mis. name="lanjut" value="faktur")
- Galat versi lama ditangkap di formulir, sehingga halaman tidak diganti layar galat. `onReset` menahan pengosongan otomatis React satu kali supaya isian masih bisa disalin. Galat lain berjalan seperti biasa.

## src/komponen/PesanSuksesHalaman.tsx

- `Pesan`: Pesan sukses di tingkat halaman untuk aksi yang ikut melenyapkan formulirnya sendiri (mis. Buang, Pulihkan, Hapus permanen, dan Cabut tautan: barisnya hilang sesudah revalidasi, jadi pesanSukses di dalam FormulirAksi tidak sempat tampil). FormulirAksi dengan prop pesanSuksesHalaman menulis pesannya ke sini, dan \<PesanSuksesHalaman /> yang dipasang di luar baris menampilkannya dengan gaya yang sama. Pesan hanya tampil di alamat tempat aksinya dijalankan, dan dihapus saat formulir lain dikirim, saat alamat berubah, atau saat \<PesanSuksesHalaman /> dilepas (pindah halaman). Pesan dari aksi yang selesai sesudah pengguna pindah alamat dibuang. Saluran (bawaan kosong) memisahkan penampil di halaman yang sama: pesan hanya tampil di \<PesanSuksesHalaman /> yang berada di \<SaluranPesanSukses> yang sama dengan formulir pengirimnya. Tiap kartu LampiranBerkas dan tabel laporan iklan dibungkus saluran sendiri, jadi pesannya tidak muncul berlipat atau di kartu lain (perbaikan tinjauan P43 R3).
- `SaluranPesanSukses`: Saluran pesan sukses untuk FormulirAksi dan \<PesanSuksesHalaman /> di dalamnya.
- `useSaluranPesanSukses`: Saluran tempat komponen ini berada (kosong di luar SaluranPesanSukses).
- `alamat`: Jalur + query yang sudah dinormalkan URLSearchParams, supaya sebanding dengan useSearchParams().
- `umumkanPesanSukses`: Dipanggil FormulirAksi. Saat pengiriman dimulai: umumkanPesanSukses(null) menghapus pesan lama dan mengembalikan alamat saat itu. Saat aksi sukses: umumkanPesanSukses(teks, alamatAwal) menampilkan pesan hanya bila pengguna masih di alamat yang sama.
- `titipan`: Pesan untuk halaman yang akan dibuka, dipakai aksi yang mengalihkan (mis. hapus dari halaman ubah).
- `titipPesanSukses`: Menitipkan pesan sukses ke `tujuan` (jalur, tanpa query); tampil sekali saat halaman itu terbuka, dan dibuang bila pengguna membuka halaman lain.
- `PesanSuksesHalaman`: pesan milik alamat lain dibuang supaya tidak muncul lagi saat pengguna kembali ke alamat itu
- `PesanSuksesHalaman`: sesudah efek di atas: pesan titipan baru diambil begitu alamat tujuannya terbuka

## src/komponen/beranda/BerandaKosong.tsx

- `BerandaKosong`: Beranda bagi pengguna yang tidak memegang hak satu tab pun (D7 §3.5 no. 5).

## src/komponen/beranda/DasborModul.tsx

- `DasborModul`: Beranda untuk tab selain keuangan (D7 §7.4). Kepala sapaan, lingkup perusahaan, dan tanggal; baris tab bila lebih dari satu; panel tab sebagai komponen server async di dalam Suspense. Semua angka panel mengikuti lingkupPerusahaan() (null = gabungan).
- `IsiTab`: Panel per tab; tiap panel async punya Suspense sendiri (D7 §3.5 no. 6).

## src/komponen/beranda/KerangkaPanel.tsx

- `KerangkaPanel`: Kerangka kerlip selama panel tab beranda dimuat (pola KerangkaTren).

## src/komponen/beranda/PanelSaya.tsx

- `BarisMenunggu`: Tab "Tugas Saya" (D7 §3.5, §7.4): tugas desain saya, konten saya, tindak lanjut saya, dan yang menunggu persetujuan pengguna (dokumen maker-checker, konten, dan tinjauan desain). Tiap kartu hanya tampil bila relevan bagi hak pengguna (kartuTugasSaya). Judul tugas, konten, dan tindak lanjut menaut ke laci atau lead-nya, dan baris konten serta desain yang menunggu menaut ke daftar Perencana Konten dan Tugas Desain. Tiap tautan hanya dipasang bila pengguna memegang hak lihat halaman tujuannya (KODE_MENUNGGU_PEMASARAN dan TAUTAN_MENUNGGU).
- `KODE_MENUNGGU_PEMASARAN`: Kode baris "menunggu" modul Pemasaran; sisanya dokumen maker-checker yang ditangani halaman /persetujuan.
- `TAUTAN_MENUNGGU`: Tautan baris "menunggu" Pemasaran beserta hak lihat halaman tujuannya.
- `JudulBaris`: Judul baris sebagai tautan bila `href` ada, selain itu teks biasa dengan gaya yang sama.
- `BARIS_MENUNGGU`: Baris kartu "Menunggu persetujuan Anda": hak setujui yang membuka baris itu dan cara menghitungnya. Satu-satunya sumber daftar hak setujui Tugas Saya; HAK_SETUJUI_TUGAS_SAYA (penentu kartu tampil) diturunkan dari sini.
- `BARIS_MENUNGGU > hitung`: Ajuan pengguna GUDANG hanya boleh disetujui Pemilik/Superadmin (pastikanBolehSetujui peminjaman di src/lib/persetujuan.ts), jadi bagi peran lain tidak dihitung. Syarat ditambahkan lewat AND supaya OR pemisahan tugas tetap utuh.
- `HAK_SETUJUI_TUGAS_SAYA`: Hak setujui yang dihitung kartu "Menunggu persetujuan Anda", diturunkan dari BARIS_MENUNGGU.
- `kartuTugasSaya`: Kartu tab Tugas Saya yang relevan bagi pengguna (murni, diuji langsung):

  - tugas desain: pemegang tugas-desain.ubah (yang bisa ditugasi desain, D6 §3.2.1). Bila ia juga boleh membuat tugas (peminta, mis. SOSMED, ADMIN, PEMILIK), kartunya hanya tampil saat memang ada tugas aktif yang ditugaskan kepadanya, supaya peminta tidak mendapat kartu kosong. Pelaksana murni (DESAINER) selalu mendapat kartunya.
  - konten saya: pemegang konten.ubah.
  - tindak lanjut: pemegang lead.lihat.
  - menunggu persetujuan: pemegang minimal satu hak di HAK_SETUJUI_TUGAS_SAYA.

  jumlahTugasDesainSaya = tugas aktif yang ditugaskan ke pengguna (null bila belum dihitung).
- `LENCANA_ALASAN`: Lencana alasan di kartu Konten saya; AKAN_TERBIT dan BELUM_SELESAI sudah terbaca dari tanggal dan lencana status.
- `menungguPersetujuanSaya`: Jumlah dokumen maker-checker berstatus MENUNGGU yang boleh pengguna setujui dan bukan ajuannya sendiri (pemisahan tugas, sama dengan pastikanBukanPengaju), ditambah konten yang menunggu persetujuan (konten.setujui) dan tugas desain yang menunggu tinjauan (tugas-desain.setujui), dalam lingkup perusahaan (null = gabungan). Konten dan desain tidak memakai pemisahan tugas karena penyetuju boleh meninjau ajuannya sendiri (D6 §3.1.4).
- `PanelSaya`: seperti PanelPemasaran; Ditolak sudah tampil lewat lencana alasan, jadi di sini hanya Menunggu persetujuan

## src/komponen/beranda/PanelSistem.tsx

- `kelasLencanaAksiLog`: Warna lencana aksi log untuk catatan tanpa modul (BUAT hijau, UBAH biru, HAPUS merah, lainnya abu-abu). Sumbernya gayaAksiLog di src/lib/log.ts; fungsi ini tetap diekspor untuk pemakai lama.
- `muatRingkasanSistem`: Log dalam lingkup (saringLogLingkup): satu perusahaan = log perusahaan itu ditambah log tingkat sistem (perusahaanId null). Pencatat lama tidak mengisi perusahaanId (DESAIN G13), jadi catatan tanpa perusahaan bisa berasal dari perusahaan lain; karena itu panel menandainya di subjudul. Daftar terbaru memuat catatan yang boleh dilihat pengguna (syaratLogTerlihat dengan ruang berkas tersembunyinya, D7 §3.7.4). Tanpa penglihat, hanya catatan tanpa modul yang dimuat (terbuka bagi semua pemegang log-aktivitas.lihat), tanpa catatan berjenis SDM.
- `muatRingkasanSistem`: catatan MASUK modul auth (D7 §3.7.3) baru ditulis sejak P04; selama belum ada satu pun, angka masuk tidak bermakna
- `PanelSistem`: Tab "Sistem" beranda (D7 §3.5): butuh pengguna.kelola dan log-aktivitas.lihat.

## src/komponen/beranda/PanelTren.tsx

- `PanelTren`: Kartu tren kas 12 bulan di beranda (basis kas: uang yang masuk dan keluar untuk operasi). Komponen server async di dalam \<Suspense>. perusahaanId kosong = gabungan (perilaku lama); diisi = jurnal dan akun kas perusahaan itu saja (D1 §4.8).
- `PanelTren`: halaman Laba Rugi membaca lingkup perusahaan yang sama (P17, R15)

## src/komponen/beranda/TabBeranda.tsx

- `TabBeranda`: Baris tab beranda; hanya dirender pemanggil bila tab yang boleh lebih dari satu.

## src/komponen/pengaturan/IsianMargin.tsx

- `IsianMargin`: Isian margin satu grade di Pengaturan › Grade Event. React mereset formulir aksi server setiap selesai, juga saat gagal, sehingga ketikan pengguna hilang di samping pesan galatnya. Nilai yang dikirim dicatat saat submit dan ditulis ulang sesudah reset bawaan berjalan (microtask), pola yang sama dengan PemilihFoto. Bila simpan berhasil, FormulirAksi memasang ulang isian, jadi nilainya kembali mengikuti `awal` yang baru dari server.

## src/komponen/ui/AngkaBergerak.tsx

- `AngkaBergerak`: Angka yang berjalan naik dari 0 ke nilai akhir saat pertama tampil (kira-kira 0,9 detik, easing keluar). Format Rupiah id-ID. Bila pengguna memilih "kurangi gerakan", nilai akhir langsung tampil.
- `AngkaBergerak`: kurangi gerakan atau nilai 0: biarkan nilai akhir (state awal) tampil apa adanya

## src/komponen/ui/BatangStatus.tsx

- `BatangStatus`: Batang horizontal per status (corong, jumlah per status). Lebar = nilai ÷ max(1, Σ nilai) × 100%. cls mengganti warna isi batang (bawaan bg-blue-600).

## src/komponen/ui/BilahPersen.tsx

- `BilahPersen`: Bilah persen terpakai (D5 §7.3): lebar min(100, persen)%, biru, atau rose bila lebih. persen null = bilah kosong.

## src/komponen/ui/FilterPeriode.tsx

- `FilterPeriode`: Pemilih periode laporan (GET, tanpa JavaScript): dari sampai atau hanya "per tanggal". Pintasan mengikuti tahun buku: minggu ini, bulan ini, bulan lalu, tahun buku, tahun lalu. `tambahan` = isian lain yang ikut dikirim (mis. pilihan proyek/event), `tersembunyi` = parameter yang dipertahankan.

## src/komponen/ui/GrafikTren.tsx

- `jalur > d`: kurva halus (Catmull-Rom → Bézier) supaya garis tidak patah-patah
- `GrafikTren`: Grafik area 12 bulan: pendapatan (navy) dan beban (oranye), gradasi lembut, garis "menggambar" saat tampil. SVG murni tanpa pustaka; tiap bulan punya \<title> untuk tooltip bawaan browser.

## src/komponen/ui/GulirKeSini.tsx

- `GulirKeSini`: Penanda kosong yang menggulir dirinya ke layar saat dipasang. Dipakai panel yang muncul di atas daftar sesudah tautan di bawahnya diklik (mis. panel ubah item Katalog Biaya), karena navigasi ke alamat yang sama dengan parameter baru tidak selalu menggulir ke jangkar dan panelnya tidak terlihat di HP. Beri `key` per isi panel supaya tiap panel baru ikut digulir.

## src/komponen/ui/Ikon.tsx

- `Ikon`: Ikon Material Symbols (Outlined). Nama ikon: https://fonts.google.com/icons

## src/komponen/ui/KakiHalaman.tsx

- `KakiHalaman`: eslint-disable-next-line @next/next/no-img-element -- vector logo, tanpa optimasi
- `KreditPembuat`: "Made by dreinst" dengan tautan Instagram. Satu sumber untuk KakiHalaman dan kaki bilah samping.
- `KakiHalaman`: Kredit pembuat dan pengelola: dipakai di halaman publik (masuk, lupa/atur ulang kata sandi) dan di bawah kanvas aplikasi.

## src/komponen/ui/Kanban.tsx

- `NadaKanban`: Papan kanban generik (D4 §7.4, ditambah lencana, titik, dan dialogAlasan dari D6 §7.10; DESAIN F10). Dipakai CRM (pipeline lead) dan Pemasaran (konten, tugas desain). Kartu bisa diseret ke kolom lain atau dipindah lewat pilihan "Pindah ke tahap" lalu tombol "Pindah" (layar sentuh dan papan ketik). Memilih tujuan belum memindah kartu, supaya panah papan ketik pada pilihan yang tertutup tidak langsung memindah kartu (tinjauan P15 butir 2, WCAG 3.2.2). Pemindahan optimistis: kartu langsung pindah, kembali ke posisi lama bila aksi `pindah` mengembalikan galat. Data segar datang dari revalidatePath di aksi. Sesudah pindah lewat papan ketik atau dialog, fokus kembali ke pilihan tujuan kartu itu di kolom barunya.
- `KartuKanban > lencana`: lencana kecil di kaki kartu, dirender `lencana lencana-<nada>`
- `KartuKanban > titik`: kelas warna titik di depan subjudul, mis. "bg-pink-500"
- `MintaFokus`: objek baru setiap kali diminta, supaya efek fokus berjalan lagi walau kartunya sama
- `Kanban > dialogAlasan`: per kolomId tujuan: pemindahan ke kolom itu meminta alasan lebih dulu
- `Kanban > tampilkanJumlah`: angka jumlah kartu di kepala kolom; bawaan mati karena pemakai D4 dan D6 sudah menaruh jumlah di judul atau ringkasan
- `Kanban > terpenuhi`: permintaan fokus yang sudah tuntas; dibandingkan per objek karena tiap permintaan adalah objek baru
- `Kanban`: Kartu yang pindah dipasang ulang di kolom lain, sehingga fokus jatuh ke body. Kembalikan ke pilihan tujuan kartu itu, juga bila kartu kembali ke kolom lama karena galat. Fokus yang sudah dipindah pengguna tidak direbut. Permintaan dianggap tuntas begitu aksi selesai dan data akhirnya sudah dirender (tidak sedang dalam transisi), supaya data segar berikutnya (revalidatePath aksi lain, router.refresh) tidak menarik fokus ke kartu ini lagi (tinjauan P19 temuan 2). Selama dialog alasan terbuka, permintaan ditahan.
- `Kanban > minta`: permintaan fokus lama dibuang saat kartu dipindah dengan seret, supaya fokus tidak melompat ke kartu sebelumnya
- `Kanban`: wilayah live selalu terpasang; hanya isinya yang berganti supaya pembaca layar mengumumkannya
- `PindahKartu`: Pilihan tujuan dan tombol "Pindah" per kartu. Pilihan hanya menyimpan tujuan; kartu baru dipindah saat tombol ditekan (tinjauan P15 butir 2).
- `PindahKartu > nilai`: tujuan yang sudah tidak ada (kartu baru pindah ke kolom itu) dianggap belum dipilih
- `DialogAlasan`: Dialog alasan sebelum pindah ke kolom tertentu (mis. Kalah). Pola DialogVerifikasi; isian hilang saat ditutup. Dirender ke document.body lewat portal seperti Laci: papan dipasang di dalam \<main className="animasi-masuk"> yang menyisakan transform, sehingga lapisan `fixed` tanpa portal hanya menutupi kolom konten (tinjauan P43 R7). Dialog hanya muncul sesudah interaksi di klien, jadi portal langsung tidak mengganggu hidrasi.
- `DialogAlasan`: onBatal dari induk berganti di setiap render; simpan yang terbaru supaya efek di bawah tidak berjalan ulang dan tidak merebut fokus kembali ke isian alasan (tinjauan P15 butir 6)
- `DialogAlasan > jebakFokus`: Tab dan Shift+Tab berputar di dalam dialog (aria-modal)

## src/komponen/ui/KartuKpi.tsx

- `KartuKpi`: Kartu angka ringkas untuk panel beranda dan dasbor modul. Strukturnya salinan kartu Ringkasan beranda keuangan (kartu-statistik, ubin-ikon, AngkaBergerak); Ringkasan lama tidak diubah. nilai angka dianimasikan dengan awalan (bawaan "Rp ", pakai "" untuk hitungan); nilai teks ditampilkan apa adanya.
- `KartuKpi`: Isi rata atas (tanpa justify-between) supaya angka sejajar di satu baris kartu, dengan atau tanpa subteks.

## src/komponen/ui/KepalaHalaman.tsx

- `KepalaHalaman`: Kepala halaman ala Stitch: breadcrumb kecil → judul + lencana → tombol aksi di kanan.

## src/komponen/ui/KontrolDaftar.tsx

- `KontrolDaftar`: Baris kontrol di atas tabel daftar: kotak cari (GET, tanpa JavaScript) + paginasi. Pencarian selalu mengembalikan ke halaman 1; paginasi mempertahankan kata kunci.
- `KontrolDaftar > tambahan`: Parameter query lain yang harus dipertahankan (mis. filter akun).
- `KontrolDaftar > adaSaringan`: Apakah ada saringan data yang aktif (untuk pesan "Tidak ada hasil" saat daftar kosong). Bawaannya: ada isian `tambahan` yang terisi. Kirim `false` bila `tambahan` hanya parameter yang dipertahankan, bukan saringan daftar.
- `KontrolDaftar`: saringan tambahan aktif tanpa kata kunci (temuan P04 butir 3): datanya ada, hanya tidak cocok

## src/komponen/ui/LabelTabelKartu.tsx

- `sudahDihidrasi`: Di HP, tabel daftar ber-kelas `tabel-kartu` tampil sebagai kartu (lihat globals.css). Label tiap nilai diambil dari judul kolom: komponen ini menyalin teks \<th> ke atribut data-label tiap \<td> sesuai urutan kolom (colSpan dihitung), dan mengulanginya saat baris berganti (saringan, halaman berikutnya). Data label tidak memuat nilai, hanya judul. Tabel yang belum dihidrasi React (bagian halaman yang masih mengalir) dilewati dulu supaya atributnya tidak membuat hidrasi tidak cocok; tanda sudah dihidrasi adalah properti __reactFiber pada elemen tabel.

## src/komponen/ui/Laci.tsx

- `BISA_DIFOKUS`: Laci samping kanan (D6 §7.10), pola DialogVerifikasi. Dibuka lewat parameter URL (mis. ?konten=id), jadi menutup laci berarti pindah ke `tutupHref` (URL yang sama tanpa parameter laci). Escape, klik lapisan, dan tombol Tutup menutup laci, kecuali sedang ada dialog lain di dalamnya (pratinjau gambar, dialog konfirmasi) yang memakai Escape sendiri. Bila ada isian yang sudah diubah tetapi belum disimpan, laci menanyakan dulu lewat dialog kecil di dalamnya. Fokus pindah ke judul saat dibuka dan saat judul berganti (mis. "Konten baru" menjadi "Detail konten" sesudah simpan), Tab dan Shift+Tab berputar di dalam laci, halaman di belakangnya dibuat `inert`, dan gulirnya dikunci. Server merender laci di tempatnya (tetap terbaca tanpa JavaScript). Sesudah terpasang di klien, laci dipindah ke document.body lewat portal, karena anak langsung \<main className="animasi-masuk"> menyisakan transform dari animasi masuk, sehingga `fixed` di dalamnya hanya menutupi kolom konten, bukan seluruh layar.
- `elemenFokus`: Elemen di dalam `wadah` yang bisa dicapai Tab dan sedang tampil (bukan di dalam \<details> tertutup atau inert).
- `putarFokus`: Tab dan Shift+Tab berputar di dalam `wadah` (pola jebakFokus Kanban). Event React dari portal (mis. dialog pratinjau gambar di document.body) tetap merambat ke panel laci; event yang asalnya di luar `wadah` dibiarkan supaya Tab di dialog itu tidak direbut laci.
- `adaIsianBerubah`: Isian yang nilainya sudah diubah pengguna dari nilai bawaannya. Hanya elemen yang pernah menerima input atau change yang diperiksa, supaya pilihan terkendali (tanpa defaultSelected) tidak dianggap berubah. Formulir yang sukses disimpan dipasang ulang FormulirAksi, jadi elemen lamanya sudah lepas dari dokumen.
- `KonteksTutupLaci`: Permintaan tutup laci terdekat (tanya dulu bila ada isian berubah), untuk tombol Batal di dalam isi laci.
- `Laci > subjudul`: Kalimat pendek di bawah judul (mis. "Isi data barang atau jasa baru.").
- `Laci`: pindah ke document.body sekali sesudah hidrasi (render pertama harus sama dengan HTML server)
- `Laci`: kunci gulir dan buat saudara laci di body `inert` selama laci terbuka; dipulihkan saat laci dilepas
- `Laci > dibuatInert`: pengumum rute Next dibiarkan, supaya perpindahan isi laci (mis. sesudah simpan) tetap diumumkan pembaca layar
- `Laci`: fokus ke judul saat dibuka dan saat isi laci berganti (instance yang sama dipakai ulang sesudah pengalihan)
- `Laci > mintaTutup`: Tutup langsung bila tidak ada isian berubah; selain itu tanya dulu di dalam laci.
- `Laci > batalTutup`: Kembali ke isian tanpa menutup; fokus ke judul supaya tidak jatuh ke body saat dialog tanya hilang.
- `Laci > tekan > modalLain`: dialog lain (modal) yang terbuka di dalam laci menangani Escape-nya sendiri
- `Laci`: dialog tanya: fokus ke tombol aman; sesudah batal, fokus ke judul begitu isi laci tidak lagi inert

## src/komponen/ui/Lencana.tsx

- `GAYA_STATUS`: Label tampilan (bahasa Indonesia) untuk nilai internal enum/status. Nilai di database tetap kode internal (DRAF, LUNAS, …); yang tampil ke pengguna selalu Indonesia.
- `GAYA_STATUS > TERLAMBAT`: CRM (D4 §7.6): tindak lanjut MENUNGGU yang jatuh temponya sudah lewat
- `GAYA_STATUS > BERJALAN`: Status bersama (D4 §7.6, D5 §3.1, DESAIN F17): tiap kunci ditulis sekali. BERJALAN dan SELESAI dipakai tahap lead dan status proyek; MENUNGGU dipakai tindak lanjut CRM (persetujuan dokumen tetap lewat LencanaPersetujuan).
- `GAYA_STATUS > DITUNDA`: Status proyek (D5 §3.1; DIARSIP berlabel "Diarsipkan" seperti LABEL_STATUS_PROYEK)
- `GAYA_STATUS > LEBIH_BAYAR`: Status pembayaran mitra proyek (D5 §3.13; LUNAS sudah ada di atas)
- `labelStatus`: Label Indonesia status yang sama dengan LencanaStatus (kode mentah bila tidak dikenal), untuk teks opsi dan ringkasan.
- `GAYA_PERSETUJUAN`: Status alur persetujuan (maker-checker); DISETUJUI = jurnalnya sudah masuk buku besar.
- `GAYA_DOKUMEN`: Kode dokumen (semua singkatan Indonesia): PNW Penawaran · PSJ Pesanan Penjualan · SJ Surat Jalan · FJ Faktur Penjualan · TRM Penerimaan · RJ Retur Penjualan PSB Pesanan Pembelian · TB Terima Barang · FB Faktur Pembelian · BYR Pembayaran · RB Retur Pembelian JU Jurnal Umum · KM Kas Masuk · KK Kas Keluar · AT Aset Tetap AP Transaksi Antar Perusahaan · TLM Talangan Mitra · BYM Pembayaran ke Mitra
- `NomorDokumen`: Nomor dokumen: lencana prefix berwarna + nomor monospace, mis. [FJ] FJ-2026-0001
- `Rp`: Format rupiah ringkas untuk tabel: 1.234.567

## src/komponen/ui/Logo.tsx

- `NAVY`: Logo Produksia (dibangkitkan dari public/logo/\*.svg, lihat skrip pembuat di dokumentasi). Lettermark "P" navy dengan aksen diagonal oranye; wordmark Poppins Bold sebagai path agar tampil sama di mana pun.
- `Logo`: Logo horizontal: lettermark + wordmark. `tinggi` dalam piksel.

## src/komponen/ui/TabTautan.tsx

- `TabTautan`: Tab berupa tautan GET (D5 §7.3): tab aktif ditandai aria-current="page". Tanpa JavaScript, jadi isi tab dirender server sesuai parameter URL.

## src/komponen/ui/Toast.tsx

- `Pesan`: Toast sukses di bawah tengah layar (Figma 10:777 dan 10:783), mis. "Barang tersimpan" sesudah laci tambah ditutup. Disimpan di luar React supaya tetap tampil walau komponen pengirimnya (isi laci) sudah dilepas. \<PenampilToast /> dipasang sekali di halaman yang memakainya; pesan hilang sendiri sesudah beberapa detik.
- `PenampilToast`: pesan lama dibuang saat penampilnya dilepas (pindah halaman)

## src/lib/beranda.ts

- `TabBeranda`: Tab beranda (D7 §3.5). Murni: tanpa db, jadi aman diimpor halaman, komponen, dan skrip uji. Tab ditentukan dari hak efektif pengguna, bukan dari nama peran, supaya peran yang disesuaikan di Pengaturan › Hak Akses ikut mendapat tab modul yang haknya ia pegang.
- `DefinisiTab > salahSatu`: Tampil bila pengguna memegang salah satu hak ini (kosong = tidak disyaratkan).
- `DefinisiTab > semua`: Tampil hanya bila pengguna memegang semua hak ini (kosong = tidak disyaratkan).
- `DefinisiTab > tersedia`: false = panelnya belum dibangun; tab tidak pernah muncul walau haknya ada.
- `TAB_BERANDA`: Urutan tetap (D7 §3.5 no. 2). Tab bawaan = tab pertama yang boleh.
- `TAB_BERANDA`: Tab proyek memuat angka keuangan proyek, jadi dijaga anggaran-proyek.lihat (HAK.md), bukan proyek.lihat yang juga dipegang KASIR, SOSMED, IKLAN, dan DESAINER (daftar proyek tanpa angka keuangan).
- `tabBeranda`: Tab yang boleh dibuka pengguna, urut tetap. Kosong = beranda kosong. `definisi` bawaan TAB_BERANDA; uji memakai daftar lain (mis. dengan tab `tersedia: false`) untuk memeriksa aturan tersedia tanpa mengubah daftar tab aplikasi.
- `pilihTab`: Tab aktif dari ?tab=. Nilai di luar daftar (atau tab yang tidak boleh) jatuh ke tab bawaan; null bila tidak ada tab.
- `KALIMAT_INTEGRITAS_LAMA`: Kalimat pembuka kartu Integritas & Sinkronisasi sebelum multi perusahaan.
- `kalimatIntegritas`: Kalimat pembuka kartu Integritas di tab keuangan. Kalimat lama dipakai di lingkup gabungan dan bila lingkup adalah satu-satunya perusahaan aktif (instalasi satu perusahaan tampil seperti sebelum peleburan). Selain itu kalimat menyebut nama perusahaan lingkup. `idPerusahaanAktif` = id semua perusahaan aktif.

## src/lib/cariGlobal.ts

- `MIN_KATA_CARI`: Pencarian global kelompok "Pekerjaan & Berkas" (D7 §3.6, §6.8, DESAIN G12, R1, H5). Kelompok lama di /cari tetap lintas perusahaan; kelompok di sini mengikuti lingkup aktif (perusahaanId null = gabungan). Tiap kelompok hanya dikueri bila pengguna memegang haknya, paling banyak 10 hasil, dan hanya untuk kata kunci minimal 2 karakter. Tautan setiap hasil menuju halaman yang memang boleh dibuka pemegang hak kelompok itu.
- `HasilCari > perusahaanId`: perusahaan pemilik data, untuk lencana di lingkup gabungan
- `HasilCari > lingkupAktif`: kelompok Perusahaan: benar bila perusahaan ini lingkup aktif sekarang
- `syaratNomorDokumen`: Syarat nomor dokumen penjualan untuk /cari (D2 §8.3): nomor internal ATAU nomor cetak, tanpa beda huruf besar. Dipakai penawaran, faktur, dan penerimaan. `%` dan `_` dicocokkan apa adanya (loloskanWildcard).
- `tautanProyekCari`: Tautan hasil Proyek (HAK.md §7 no. 14): detail proyek bila proyek.lihat, selain itu LPJ bila rekonsiliasi.lihat, selain itu daftar data induk proyek. null bila tidak memegang satu pun.
- `cariDokumenMitra`: Talangan mitra dan pembayaran ke mitra menurut nomor, masing-masing hanya bagi pemegang hak lihatnya (P37).
- `cariPekerjaan`: Semua kelompok "Pekerjaan & Berkas" yang boleh dilihat pengguna, urut tetap: Proyek, Dokumen mitra, Lead, Konten, Tugas desain, Kampanye, Berkas, Perusahaan. Kelompok tanpa hak tidak ikut; kelompok yang boleh tetapi kosong juga tidak ikut. Kata kunci di bawah MIN_KATA_CARI karakter menghasilkan [].
- `cariPekerjaan`: kelompok Perusahaan hanya menawarkan perusahaan yang boleh diakses (temuan tinjau T1 no. 1)

## src/lib/daftar.ts

- `UKURAN_HALAMAN`: Parameter daftar (pencarian + paginasi) yang dibaca dari query string: ?q=teks&hal=2 Dipakai semua halaman daftar bersama komponen \<KontrolDaftar>.
- `MAKS_HALAMAN`: Nomor halaman terbesar yang diterima. Di atasnya (atau bukan bilangan bulat aman) dianggap halaman 1, supaya skip tetap muat 64 bit.
- `ParamDaftar > ambil`: take
- `cocokTeks`: Klausa Prisma "contains, insensitive" untuk satu kata kunci pada beberapa kolom teks.
- `loloskanWildcard`: Loloskan `\`, `%`, dan `_` supaya `contains` Prisma (LIKE/ILIKE) mencocokkan kata kunci apa adanya, bukan sebagai wildcard. Dipakai jalur pencarian peleburan (pencarian global, lead, pemasaran, berkas). `cocokTeks` dan kueri lama `/cari` sengaja tidak diubah, jadi di sana `%` dan `_` tetap berlaku sebagai wildcard seperti sebelumnya.
- `MAKS_PANJANG_CARI`: Batas panjang kata kunci pencarian global sesudah dinormalkan.
- `normalkanKataCari`: Kata kunci pencarian dari searchParams atau pemanggil lain: elemen pertama bila larik (`?q=a&q=b`), byte NUL dibuang (PostgreSQL menolak 0x00 di teks), dirapikan, lalu dipotong `MAKS_PANJANG_CARI` karakter.

## src/lib/menu.ts

- `DOKUMEN_PERSETUJUAN`: Data menu bilah samping, tanpa basis data dan tanpa React (dipakai BilahSamping.tsx dan skrip/uji-menu.ts). Paket yang menambah halaman memasang entri menunya di sini bersamaan dengan halamannya; uji-menu.ts menolak tautan yang rutenya belum ada dan perubahan menu peran lama yang tidak tercatat. Penyaringan di sini hanya menyembunyikan tautan; pengaman sesungguhnya tetap wajibHak di tiap halaman.
- `DOKUMEN_PERSETUJUAN`: Jenis dokumen yang sudah tersambung ke alur persetujuan (lihat BERKAS di src/lib/persetujuan.ts).
- `TautanAtas`: Tautan tunggal di blok atas (Beranda, Persetujuan, ...): syarat tampilnya tidak selalu satu kunci hak.
- `GRUP_OPERASIONAL`: Data grup. Nama konstanta dan pembagian operasional/administrasi di bawah ini adalah bentuk data lama yang dijaga uji-menu.ts (salinan beku). Letak grup di bilah samping diatur terpisah oleh SUSUNAN_BAGIAN di bawah.
- `GRUP_OPERASIONAL`: CRM (D4 §7.1, D7 §7.8, DESAIN R2/R3): Pengaturan CRM ada di tautan pengaturan, bukan di grup ini
- `GRUP_OPERASIONAL`: Pemasaran (D6 §7.1, D7 §7.8, DESAIN R4): Konten dan Desain dipasang P42, Iklan P43
- `GRUP_PENGATURAN`: Grup lipat "Pengaturan" di bilah samping: semua tautan pengaturan, urutannya sama dengan TAUTAN_PENGATURAN.
- `SUSUNAN_BAGIAN`: Tiga bagian bilah samping, urut tampil. `grup` berisi judul grup; grup yang tidak disebut di sini tidak tampil, jadi grup baru wajib didaftarkan ke salah satu bagian (uji-menu.ts menolak grup yang tertinggal). `terbukaBawaan` berlaku selama pengguna belum memilih sendiri; bagian yang memuat halaman aktif tetap dibuka.
- `PERAN_TANPA_BERANDA`: Gudang, Kru & Guest tidak melihat Beranda dan kotak masuk Persetujuan: perannya murni operasional (Gudang: input/output stok; Kru/Guest: hanya ajukan peminjaman), dan persetujuan Kru/Guest sendiri sudah ada langsung di halaman Peminjaman Barang. Yang dinilai hanya peran utama.
- `bolehPersetujuan`: Kotak masuk persetujuan tampil bagi siapa pun yang boleh membuat atau menyetujui dokumen yang ikut alur itu (kecuali PERAN_TANPA_BERANDA).
- `TAUTAN_ATAS`: Blok tautan tunggal paling atas, urut tampil.
- `saringGrup`: Menyaring grup & tautan sesuai hak; grup tanpa tautan tersisa dibuang.
- `saringGrup > tautan`: peran tanpa harga (Gudang) hanya melihat barang fisik, jadi menunya cukup "Barang"
- `MenuTerlihat > atas`: Beranda, Persetujuan, dan tautan tunggal atas lain yang boleh.
- `MenuTerlihat > operasional`: Grup dari GRUP_OPERASIONAL.
- `MenuTerlihat > administrasi`: Persediaan dan Data Induk.
- `MenuTerlihat > pengaturan`: Tautan pengaturan; di bilah samping menjadi isi grup "Pengaturan".
- `menuTerlihat`: Menu yang dirender untuk pengguna ini: tautan tanpa hak dan grup kosong sudah dibuang.
- `menuBagian`: Menu seperti yang dirender bilah samping: hasil menuTerlihat disusun ke tiga bagian menurut SUSUNAN_BAGIAN. Tautan, hak, dan urutan di dalam grup tidak diubah. Bagian tanpa grup tersisa dibuang, jadi peran bermenu sedikit tidak mendapat judul bagian kosong.
- `semuaHrefMenu`: Semua href di data menu (tanpa penyaringan hak), untuk pemeriksaan rute.
- `aktifDi`: Penanda tautan aktif: cocok bila path sama dengan href atau berada di bawahnya. Pengecualian untuk href yang menjadi awalan rute milik tautan lain (/aset-tetap vs /aset-tetap/penyusutan, /rekonsiliasi vs /rekonsiliasi/kas-bank, /proyek vs /proyek/keuangan dan /proyek/{id}/keuangan milik Keuangan Proyek, D5 §7.6).
- `aktifDi`: punya tautan menu sendiri

## src/komponen/ui/PesanGalat.tsx

- Dipakai `src/app/(aplikasi)/error.tsx` dan `src/app/global-error.tsx`. Pesan asli galat hanya ditampilkan di mode pengembangan.
- Galat dari halaman versi lama diberi tombol yang memuat ulang seluruh halaman. Tombol Coba lagi bawaan Next.js tetap memakai JavaScript lama, jadi kiriman berikutnya gagal lagi.

## src/lib/galatVersi.ts

- `galatVersiLama`: Benar untuk aksi server yang tidak dikenal server (halaman dibuka sebelum rilis) dan untuk potongan JavaScript yang berkasnya sudah diganti rilis baru. Pengenalnya, `unstable_isUnrecognizedActionError`, masih berstatus unstable di Next.js 16.3, jadi periksa lagi saat Next.js dinaikkan.
