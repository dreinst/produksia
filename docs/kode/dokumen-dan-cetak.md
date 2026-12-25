# Catatan kode: dokumen dan cetak

Dokumen penjualan, penomoran, kop surat, mesin cetak PDF, tata letak, dan pengelolaan berkas. Isinya aturan isi dokumen serta batas tampilan cetak.

Berkas yang dibahas:

- `src/app/(aplikasi)/berkas/page.tsx`
- `src/app/(aplikasi)/pengaturan/berkas/page.tsx`
- `src/app/(aplikasi)/pengaturan/perusahaan/dokumen/page.tsx`
- `src/app/(aplikasi)/pengaturan/perusahaan/kop/[id]/page.tsx`
- `src/app/(aplikasi)/pengaturan/perusahaan/kop/page.tsx`
- `src/app/api/berkas/[id]/route.ts`
- `src/app/api/berkas/route.ts`
- `src/app/api/cetak/kop/[kopId]/aset/route.ts`
- `src/app/api/foto/[id]/route.ts`
- `src/app/cetak/[jenis]/[id]/route.ts`
- `src/app/cetak/aset-bawaan/[gaya]/[slot]/route.ts`
- `src/app/cetak/contoh/[kopId]/route.ts`
- `src/app/cetak/proyek/[id]/keuangan/route.ts`
- `src/komponen/TombolHapusDokumen.tsx`
- `src/komponen/beranda/PanelPenjualanDokumen.tsx`
- `src/komponen/berkas/DialogPratinjauGambar.tsx`
- `src/komponen/berkas/FormulirTautanBagi.tsx`
- `src/komponen/berkas/IkonBerkas.tsx`
- `src/komponen/berkas/LampiranBerkas.tsx`
- `src/komponen/berkas/PemilihBerkas.tsx`
- `src/komponen/berkas/TombolSalin.tsx`
- `src/komponen/cetak/FormulirCetak.tsx`
- `src/komponen/cetak/PanelCetak.tsx`
- `src/komponen/cetak/PilihKopSurat.tsx`
- `src/komponen/cetak/PratinjauPdf.tsx`
- `src/komponen/cetak/TautanCetak.tsx`
- `src/komponen/cetak/UnggahAsetKop.tsx`
- `src/komponen/dokumen/DokumenFisik.tsx`
- `src/komponen/kas-bank/DaftarDokumenKasDraf.tsx`
- `src/komponen/pengaturan/EditorSeksiDokumen.tsx`
- `src/komponen/penjualan/FormulirDokumenPenjualan.tsx`
- `src/komponen/penjualan/IsianTeksDokumen.tsx`
- `src/komponen/penjualan/KartuPratinjauDokumen.tsx`
- `src/komponen/penjualan/NomorDokumenCetak.tsx`
- `src/komponen/penjualan/PenyusunDokumenPenjualan.tsx`
- `src/komponen/penjualan/RingkasanNilaiDokumen.tsx`
- `src/komponen/penjualan/TabelBarisDokumen.tsx`
- `src/komponen/penjualan/TombolCetakDokumen.tsx`
- `src/komponen/proyek/PerusahaanDokumenMitra.tsx`
- `src/komponen/ui/PemilihFoto.tsx`
- `src/lib/aksi/berkas.ts`
- `src/lib/aksi/dokumenPenjualan.ts`
- `src/lib/aksi/hapusDokumen.ts`
- `src/lib/aksi/kopSurat.ts`
- `src/lib/aksi/pdfPenjualan.ts`
- `src/lib/berkas.ts`
- `src/lib/cetak/aset.ts`
- `src/lib/cetak/contoh.ts`
- `src/lib/cetak/dariDataPenjualan.ts`
- `src/lib/cetak/format.ts`
- `src/lib/cetak/index.ts`
- `src/lib/cetak/kop.ts`
- `src/lib/cetak/mesin/kanvas.ts`
- `src/lib/cetak/mesin/tabel.ts`
- `src/lib/cetak/tataLetak/blok.ts`
- `src/lib/cetak/tataLetak/dproInvoice.ts`
- `src/lib/cetak/tataLetak/dproProposal.ts`
- `src/lib/cetak/tataLetak/hkaBermerek.ts`
- `src/lib/cetak/tataLetak/hkaEvent.ts`
- `src/lib/cetak/tataLetak/hkaMinimal.ts`
- `src/lib/cetak/tataLetak/hkaStandar.ts`
- `src/lib/cetak/tataLetak/hkaSurat.ts`
- `src/lib/cetak/tataLetak/index.ts`
- `src/lib/cetak/tataLetak/kwitansiEntitas.ts`
- `src/lib/cetak/tataLetak/kwitansiPolos.ts`
- `src/lib/cetak/terbilang.ts`
- `src/lib/cetak/tipe.ts`
- `src/lib/dataCetakPenjualan.ts`
- `src/lib/dokumenPenjualan.ts`
- `src/lib/foto.ts`
- `src/lib/hitungDokumenKlien.ts`
- `src/lib/lembarKerja.ts`
- `src/lib/nomorCetak.ts`
- `src/lib/pdf/buktiPengembalian.ts`
- `src/lib/pdf/dokumenPenjualan.ts`
- `src/lib/pdf/laporanKeuanganProyek.ts`
- `src/lib/penomoran.ts`
- `src/lib/tipeBerkas.ts`
- `src/lib/tujuanDokumen.ts`

## src/app/(aplikasi)/berkas/page.tsx

- `tautanBerkas`: Query string /berkas dari pasangan yang terisi.
- `RUTE_DETAIL_LAMPIRAN`: Halaman detail tujuan "Menempel di" yang tidak ada di menu: detail kampanye (kampanye.lihat), detail proyek (proyek.lihat), keuangan proyek (anggaran-proyek.lihat), dan dokumen mitra (talangan-mitra.lihat, pembayaran-mitra.lihat). Hak halaman itu sama dengan hakLihat jenis lampirannya, jadi pembaca berkas boleh membukanya.
- `HalamanBerkas`: Halaman Berkas (D7 §7.2): folder terlihat, unggah umum, daftar berkas dengan aksi per baris, dan Sampah.
- `HalamanBerkas`: sorot di Sampah hanya mencari berkas yang memang dibuang, supaya baris aktif tidak tampil di tabel Sampah
- `HalamanBerkas > hrefMenu`: "Menempel di": label entitas bertaut, atau "(sudah dihapus)" untuk lampiran yatim (D7 §3.3.15). Tabel Sampah tidak punya kolom ini, jadi entitasnya tidak dibaca.
- `HalamanBerkas > entitas > jalur`: tautan hanya dirender bila rutenya ada: alamat menu (G19) atau halaman detail yang haknya sama dengan hakLihat jenis lampirannya (RUTE_DETAIL_LAMPIRAN, P46)
- `AksiBaris`: Tombol per baris; tiap tombol hanya tampil bila bolehAksesBerkas untuk aksinya (D7 §7.2 no. 3).
- `AksiBaris > pilihanFolder`: pilihan folder dan proyek selalu memuat nilai sekarang, walau proyeknya sudah batal
- `AksiBaris`: pemegang hak hapus tanpa hak bagikan tetap boleh melihat dan mencabut tautan aktif

## src/app/(aplikasi)/pengaturan/berkas/page.tsx

- `HalamanAksesBerkas`: Akses Berkas (D7 §7.6): pembatasan folder per peran, folder buatan, pembatasan berkas per proyek, dan penyimpanan.
- `HalamanAksesBerkas > saringProyek`: proyek perusahaan yang tidak boleh diakses tidak ditawarkan dan ?proyek= miliknya diabaikan (temuan tinjau T1 no. 1)
- `HalamanAksesBerkas`: berkas yang sudah dihapus permanen tidak dihitung: tidak tampil di mana pun dan tidak menahan folder

## src/app/(aplikasi)/pengaturan/perusahaan/dokumen/page.tsx

- `CONTOH_POLA`: Pengaturan dokumen penjualan dan format nomor cetak per perusahaan (D2 §7.7). ?perusahaan= memilih perusahaan; kosong = perusahaan lingkup aktif, gabungan = utama. Diakses dari kartu "Dokumen cetak" di halaman perusahaan, tanpa menu sendiri. Server memvalidasi semua isian (simpanPengaturanDokumenPenjualan, simpanFormatNomor).
- `HalamanPengaturanDokumen > terakses`: hanya perusahaan yang boleh diakses pengguna; id lain diperlakukan sama dengan id tak dikenal (temuan tinjau T1 no. 1)
- `HalamanPengaturanDokumen`: isian tersembunyi lebih dulu: kotak tidak dicentang mengirim aktif=0 (bacaCentang membaca nilai terakhir)

## src/app/(aplikasi)/pengaturan/perusahaan/kop/[id]/page.tsx

- `HalamanUbahKopSurat`: eslint-disable-next-line @next/next/no-img-element -- gambar kop privat dari rute berhak akses, bukan aset statis
- `LABEL_GAYA`: Ubah satu kop surat (D3 §7.2): gaya, kepala dan kaki, kontak, penimpa identitas, warna; gambar kop per slot (unggah lewat POST /api/cetak/kop/[kopId]/aset); template per jenis dokumen dengan tautan pratinjau contoh; hapus kop. Hak pengaturan.tulis untuk halaman dan semua aksinya.
- `HalamanUbahKopSurat > bolehTtd`: gambar tanda tangan dan stempel juga butuh hak tanda tangan cetak (tinjauan P31 R4)

## src/app/(aplikasi)/pengaturan/perusahaan/kop/page.tsx

- `LABEL_GAYA`: Daftar kop surat satu perusahaan (D3 §7.2). ?perusahaan= memilih perusahaan; kosong = lingkup aktif, gabungan = utama. Tanpa menu sendiri: dibuka dari kartu "Dokumen cetak" di halaman perusahaan. Semua aksi lewat src/lib/aksi/kopSurat.ts (pengaturan.tulis).
- `HalamanKopSurat > terakses`: hanya perusahaan yang boleh diakses pengguna; id lain diperlakukan sama dengan id tak dikenal (temuan tinjau T1 no. 1)

## src/app/api/berkas/[id]/route.ts

- `GET`: Pratinjau (gambar dan PDF inline) dan unduh (?unduh=1, selalu attachment) satu berkas (D7 §3.3.10). Wajib masuk; berkas yang tidak boleh dilihat dijawab 404 supaya keberadaannya tidak bocor.

## src/app/api/berkas/route.ts

- `galat`: Unggah satu berkas (D7 §3.3.9). Lewat route handler, bukan aksi server, karena badan sampai 25 MB sedangkan aksi dibatasi 3 MB. Route handler tidak ikut pemeriksaan Origin bawaan aksi server, jadi asal permintaan diperiksa di sini. Jalur /api/berkas dikeluarkan dari matcher src/proxy.ts supaya badan tidak disangga proxy sebelum rute berjalan: sesi, asal, hak, dan Content-Length diperiksa lebih dulu, lalu badan dibaca dengan aliran yang dipotong di batas.
- `asalSah`: Asal halaman yang sah: proto dan host dari kepala proxy (bila ada), selain itu host permintaan.

## src/app/api/cetak/kop/[kopId]/aset/route.ts

- `runtime`: Unggah satu gambar kop (D3 §6.3 butir 4). Lewat route handler, bukan aksi server (K7), dengan pemeriksaan sesi, asal permintaan (aturan POST /api/berkas, D7 §3.3.9), hak pengaturan.tulis, dan Content-Length sebelum badan dibaca. Gambar diperiksa periksaAsetKop (2 MB, PNG/JPEG, dimensi dari kepala berkas, lalu periksaGambar sinkron) sebelum disimpan, jadi gambar rusak ditolak tanpa mematikan proses. Berkas disimpan privat sebagai lampiran kop-surat milik perusahaan kop; gambar lama slot itu dibuang ke Sampah di transaksi yang sama dengan baris AsetKopSurat baru.
- `BATAS_PERMINTAAN`: Batas badan permintaan: gambar 2 MB ditambah kepala multipart.
- `asalSah`: Asal halaman yang sah: proto dan host dari kepala proxy (bila ada), selain itu host permintaan (sama dengan /api/berkas).
- `POST`: slot tanda tangan dan stempel juga butuh hak tanda tangan cetak (tinjauan P31 R4)
- `POST`: kop perusahaan yang tidak boleh diakses dijawab sama dengan kop yang tidak ada (temuan tinjau T1 no. 1)
- `POST > berkas`: berkas dibuat dari salinan isi yang sudah diperiksa, jadi yang tersimpan persis yang lolos pemeriksaan
- `POST`: slot dicatat di berkasnya supaya tetap diketahui sesudah gambar dilepas ke Sampah (hak lihat tanda tangan dan stempel)
- `POST`: kompensasi: berkas baru dibuang supaya tidak ada lampiran kop yatim

## src/app/api/foto/[id]/route.ts

- `GET`: Isi foto barang / foto bukti peminjaman. Wajib masuk; hak mengikuti pemilik foto.
- `GET > pemilik`: foto milik barang, peminjaman, atau laporan kerusakan perusahaan yang tidak boleh diakses dijawab sama dengan foto yang tidak ada (temuan tinjau T1 no. 1); foto profil dan barang bersama tidak berpemilik
- `GET`: Foto profil: siapa pun yang sudah masuk boleh melihat (dipakai avatar di daftar pengguna), tidak sensitif.
- `GET > etag`: Isi foto tidak pernah berubah (hapus = id hilang), jadi aman di-cache lama di peramban; private agar CDN tidak ikut menyimpan.

## src/app/cetak/[jenis]/[id]/route.ts

- `runtime`: PDF satu dokumen penjualan (D3 §6.3 butir 1). Di luar /api supaya pengguna tanpa cookie dialihkan proxy ke /masuk?kembali=/cetak/... lalu kembali ke PDF sesudah masuk. Pratinjau dibuka di tab baru atau disematkan kartu "Pratinjau dokumen" di halaman detail (iframe asal yang sama). Untuk itu next.config.ts melonggarkan header HANYA rute ini menjadi X-Frame-Options SAMEORIGIN dan frame-ancestors 'self' (alasan keamanan ada di sana); halaman lain tetap DENY dan 'none'. Log CETAK modul dokumen hanya untuk unduhan dan cetakan bertanda tangan; kartu pratinjau mengirim ttd=0 sehingga tidak tercatat.
- `GET`: semua jenis cetak di sini dokumen uang; peran tanpa harga tidak menerima PDF-nya (tahap 1 butir 7)
- `GET`: dokumen perusahaan yang tidak boleh diakses dijawab sama dengan dokumen yang tidak ada (temuan tinjau T1 no. 1)

## src/app/cetak/aset-bawaan/[gaya]/[slot]/route.ts

- `runtime`: Pratinjau gambar bawaan repo per gaya entitas dan slot (D3 §6.3 butir 3) untuk halaman Kop & Template. Hak pengaturan.tulis. Gaya dan slot dicocokkan dengan daftar putih; tidak ada path dari pengguna yang sampai ke sistem berkas. Tanda tangan dan stempel tidak pernah punya gambar bawaan (404).

## src/app/cetak/contoh/[kopId]/route.ts

- `runtime`: Pratinjau template satu kop dengan data contoh (D3 §6.3 butir 2), dibuka dari halaman Kop & Template. Hak pengaturan.tulis. Data contoh D'Pro dan HKA (src/lib/cetak/contoh.ts) diberi perusahaan dan kop milik kop ini, lalu dirender penyaji yang sama dengan dokumen nyata, berstempel CONTOH. Identitas yang tercetak berasal dari kop dan perusahaannya. Tanda tangan hanya bila kop punya gambarnya dan pengguna memegang tanda-tangan-cetak.buat. Tanpa log.
- `namaContoh`: Data contoh yang paling cocok untuk jenis dan tata letak terpilih.
- `GET`: kop perusahaan yang tidak boleh diakses dijawab sama dengan kop yang tidak ada (temuan tinjau T1 no. 1)

## src/app/cetak/proyek/[id]/keuangan/route.ts

- `runtime`: PDF laporan keuangan satu proyek (D5 §6.4). Di luar /api, jadi pengguna tanpa cookie dialihkan proxy ke /masuk?kembali=... Pratinjau dibuka di tab baru (inline) tanpa log; ?unduh=1 menjadi attachment dan dicatat CETAK modul anggaran-proyek. Header keamanan global tidak dilonggarkan. Bagian bagi hasil hanya untuk bagi-hasil.lihat (diatur dataLaporanKeuanganProyek).
- `GET > milik`: proyek perusahaan yang tidak boleh diakses dijawab sama dengan proyek yang tidak ada (temuan tinjau T1 no. 1)

## src/komponen/TombolHapusDokumen.tsx

- `TombolHapusDokumen`: Tombol "Hapus" untuk dokumen transaksi: membalik stok, jurnal, dan status dokumen induk dalam satu transaksi. `kembaliKeDaftar` (halaman detail dokumen penjualan) mengalihkan ke daftar jenisnya sesudah berhasil.
- `TombolHapusDokumen > label`: Teks tombol; "Batalkan" untuk dokumen yang dibalik dengan jurnal pembalik, bukan dihapus.

## src/komponen/beranda/PanelPenjualanDokumen.tsx

- `muatPenjualanDokumen`: Data panel dokumen penjualan (D7 §3.5): penawaran per status (penawaran.lihat), faktur belum lunas dan pendapatan lunas tahun buku berjalan (faktur.lihat). Bagian tanpa hak bernilai null dan kuerinya tidak dijalankan. Faktur belum lunas memakai definisi beranda keuangan: DISETUJUI, status bukan LUNAS, sisa = total - uang muka

  - penerimaan (termasuk potongan pajak) - retur.
- `muatPenjualanDokumen > urut`: jatuh tempo terdekat dulu; tanpa jatuh tempo paling akhir
- `LABEL_STATUS_DOKUMEN`: Label status penawaran (sama dengan LencanaStatus).

## src/komponen/berkas/DialogPratinjauGambar.tsx

- `DialogPratinjauGambar`: eslint-disable-next-line @next/next/no-img-element -- berkas privat lewat route handler, bukan aset statis
- `DialogPratinjauGambar`: Tombol pratinjau dan dialog gambar (D7 §7.3), pola DialogVerifikasi: latar gelap, kotak role="dialog", tutup lewat Escape, klik latar, atau tombol Tutup. Gambar dimuat dari /api/berkas/{id} (hak dinilai di route handler). Nama berkas dirender di \<bdi> supaya karakter arah teks di nama tidak membalik teks di sekitarnya. Lapisan dialog dipasang ke document.body lewat portal. Bila dirender di tempat, sel lekat tabel (td-lekat, sticky z-10) mengurungnya di konteks tumpukan sel itu, sehingga tombol baris lain dan bilah atas tampil di atas dialog.
- `DialogPratinjauGambar > tanpaIkon`: true: tombol hanya berisi label (mis. nama berkas sebagai pemicu)

## src/komponen/berkas/FormulirTautanBagi.tsx

- `FormulirTautanBagi`: Membuat tautan bagi publik (D7 §3.3.13, §7.2 no. 3). Token hanya ditampilkan sekali dari hasil aksi, jadi formulir memakai useActionState sendiri (bukan FormulirAksi) supaya tautannya bisa dibaca dan disalin.
- `DaftarTautanAktif`: Daftar tautan aktif beserta tombol Cabut. Dipakai di dalam FormulirTautanBagi, dan sendirian untuk pemegang hak hapus berkas yang tidak punya hak bagikan (D7 §3.3.13 no. 3: mereka boleh mencabut, tetapi tidak membuat tautan).

## src/komponen/berkas/IkonBerkas.tsx

- `IKON_KELUARGA`: Ikon jenis berkas (D7 §7.3). Ditulis sebagai `ikon: "x"` supaya tertangkap skrip subset font. Tanpa hook dan tanpa akses basis data, jadi bisa dirender di komponen server maupun klien.
- `ukuranBerkas`: Ukuran tampil: "x,x MB" mulai 1.000.000 byte, selain itu KB dibulatkan (paling kecil 1 KB).

## src/komponen/berkas/LampiranBerkas.tsx

- `MAKS_LAMPIRAN`: Lampiran satu entitas (D7 §7.3). Komponen server; dipasang domain pemilik halaman detail (D2/D3 dokumen, D5 biaya proyek, D6 laci konten, tugas, dan kampanye). Pembantu di bawah juga dipakai halaman /berkas.
- `petaTautanAktif`: Tautan bagi aktif per berkas beserta boleh-tidaknya pengguna mencabut (pembuat, hak hapus berkas, atau akses penuh). Dimuat untuk berkas yang boleh dibagikan ATAU dihapus pengguna, karena pemegang hak hapus boleh mencabut tautan.
- `NamaBerkas`: Nama berkas sebagai pemicu: gambar membuka pratinjau, PDF membuka tab baru, jenis lain teks biasa. Nama selalu di \<bdi> supaya karakter arah teks di nama tidak memengaruhi teks di sekitarnya. Penyamaran ekstensi di dalam nama itu sendiri (mis. U+202E) dicegah bersihkanNamaBerkas saat nama disimpan, bukan oleh \<bdi>.
- `TautanAktifSaja`: Tautan aktif untuk pemegang hak hapus tanpa hak bagikan: hanya daftar dan tombol Cabut, tanpa formulir pembuatan.
- `LampiranBerkas > bolehUnggah`: penyaring tambahan dari domain (mis. dokumen yang sudah final)
- `LampiranBerkas`: saluran pesan sukses per kartu: halaman atau laci yang memasang beberapa kartu tidak menampilkan pesan Buang dan Cabut berlipat (perbaikan tinjauan P43 R3)

## src/komponen/berkas/PemilihBerkas.tsx

- `BATAS_UKURAN`: Sama dengan BATAS_UKURAN_BERKAS di src/lib/berkas.ts (25 MB); server tetap memeriksa ulang.
- `kirim`: Kirim satu berkas ke POST /api/berkas lewat XMLHttpRequest supaya kemajuan unggah bisa ditampilkan.
- `PemilihBerkas`: Pemilih dan pengunggah berkas (D7 §7.3): berkas dipilih banyak sekaligus (paling banyak 20), yang melebihi 25 MB ditandai dan tidak diunggah, lalu dikirim satu per satu. Galat tiap berkas berasal dari jawaban JSON server.

## src/komponen/berkas/TombolSalin.tsx

- `TombolSalin`: Menyalin teks ke papan klip; label berubah "Tersalin" selama 2 detik (D7 §7.3).

## src/komponen/cetak/FormulirCetak.tsx

- `UkuranOpsi`: Ukuran kertas yang dikirim ke rute cetak (bacaOpsiCetak).
- `OpsiKopCetak`: Pilihan cetak satu kop, dihitung PanelCetak di server (D3 §3.1): ukuran sah, nilai awal, dan alasan tanpa tanda tangan.
- `OpsiKopCetak > id`: null = kop polos (perusahaan belum punya kop)
- `OpsiKopCetak > alasanTanpaTtd`: null = tanda tangan bisa dibubuhkan
- `OpsiKopCetak > tampilanEvent`: tampilan event bisa dipilih (dokumen mode event bertata letak HKA)
- `FormulirCetak`: Formulir cetak klien (D3 §7.1). Pratinjau lewat formulir GET ke /cetak/{jenis}/{id} di tab baru (lolos CSP form-action 'self' tanpa window.open); Unduh PDF berupa tautan download ke alamat yang sama dengan ?unduh=1. Bila `aksiSimpan` diisi (P45), tombol "Simpan PDF ke Lampiran" mengirim pilihan yang sama ke aksi server, kecuali tanda tangan: PDF lampiran selalu disimpan tanpa tanda tangan dan stempel (perbaikan tinjauan P45 T1), karena lampiran terbuka bagi semua pemegang hak lihat dokumen. Server tetap menentukan ulang tanda tangan unduhan menurut hak dan status dokumen.
- `FormulirCetak > kueri`: nilai sama dengan yang dikirim formulir pratinjau (kop hanya bila kop sungguhan dipilih)
- `FormulirCetak`: Unduh lewat tautan download, bukan submit ke tab baru: unduhan terjadi di tab ini tanpa membuka lalu menutup tab kosong, jadi tidak bergantung pada aturan popup dan unduhan otomatis tiap peramban.

## src/komponen/cetak/PanelCetak.tsx

- `PanelCetak`: Panel cetak satu dokumen penjualan (D3 §7.1), dipasang tombol cetak di halaman detail (P45). Memuat kop perusahaan dokumen, lalu untuk tiap kop menghitung template efektif (pilihKopDanTemplate, aturan yang sama dengan penyaji): ukuran sah, ukuran dan tanda tangan awal, dan apakah tampilan event bisa dipilih. Alasan tanpa tanda tangan: dokumen draf, peran tanpa tanda-tangan-cetak.buat, atau kop tanpa gambar tanda tangan. Pemasang wajib memeriksa HAK_CETAK_PENJUALAN[jenis] lebih dulu.

## src/komponen/cetak/PilihKopSurat.tsx

- `PilihKopSurat`: Pilihan kop surat untuk formulir dokumen penjualan (D3 §7.1): "Bawaan perusahaan" (nilai kosong) ditambah kop yang belum dihapus milik perusahaan dokumen. Server tetap memeriksa isian lewat pastikanKopSuratDokumen (D2).

## src/komponen/cetak/PratinjauPdf.tsx

- `bisaSemat`: Layar lg ke atas dan peramban bisa menampilkan PDF di dalam halaman (navigator.pdfViewerEnabled).
- `PratinjauPdf`: Pratinjau PDF dokumen di dalam halaman. Mulai lg, bila peramban punya penampil PDF, PDF disematkan di iframe yang baru dimuat saat mendekati layar (loading="lazy"). Di layar kecil, peramban tanpa penampil PDF, dan saat render server, yang tampil tombol "Buka pratinjau" ke tab baru, jadi PDF tidak dibuat untuk iframe yang tidak terlihat. `src` sudah memuat ttd=0 (pratinjau tidak dicatat sebagai cetak) dan penanda versi dari server.

## src/komponen/cetak/TautanCetak.tsx

- `TautanCetak`: Tautan cepat ke PDF satu dokumen penjualan (D3 §7.1), dibuka di tab baru. Sengaja \<a>, bukan \<Link>: tujuannya rute PDF, bukan halaman aplikasi. Pemasang (panel termin, tombol cetak P45) memeriksa hak lihat dokumennya sendiri.

## src/komponen/cetak/UnggahAsetKop.tsx

- `BATAS_UKURAN`: Sama dengan BATAS_UKURAN_ASET_KOP (src/lib/cetak/kop.ts); server memeriksa ulang ukuran, format, dan dimensi.
- `UnggahAsetKop`: Unggah satu gambar kop (D3 §7.1): pilih PNG atau JPEG, periksa ukuran di peramban, kirim ke POST /api/cetak/kop/{kopId}/aset, lalu muat ulang data halaman. Galat dari jawaban JSON server ditampilkan apa adanya.

## src/komponen/dokumen/DokumenFisik.tsx

- `JenisFisik`: Sisi fisik dokumen penjualan untuk peran tanpa harga (Gudang dan sejenisnya) yang diberi hak lihat dokumen lewat HakAksesPeran (tahap 1 butir 7). Kueri di sini hanya memilih kolom non uang, jadi harga, diskon, pajak, subtotal, total, dan nilai uang lain tidak pernah sampai ke HTML maupun payload RSC.

## src/komponen/kas-bank/DaftarDokumenKasDraf.tsx

- `DaftarDokumenKasDraf`: Kas Masuk / Kas Keluar yang belum masuk buku besar (draf, menunggu, atau ditolak). Dokumen yang sudah disetujui tidak tampil di sini: begitu disetujui, jurnal KM/KK-nya dibuat dan barisnya muncul di tabel jurnal halaman yang sama. `perusahaanId` = lingkup halaman (KONTRAK-TAMBAHAN P18): string = hanya draf perusahaan itu, null = gabungan dengan kolom Perusahaan, tidak diisi = semua draf tanpa kolom (perilaku lama).

## src/komponen/pengaturan/EditorSeksiDokumen.tsx

- `BawaanDokumen`: Editor seksi baris dokumen penjualan satu perusahaan di halaman Daftar Pilihan (P44 e.12). Memakai aksi dan hak halaman Dokumen & Nomor Cetak yang sudah ada (simpanPengaturanDokumenPenjualan, wajib pengaturan.tulis). Aksi itu menyimpan semua bawaan dokumen sekaligus, jadi isian lainnya (syarat pembayaran, tampilan event, paragraf pembuka dan penutup) dikirim ulang apa adanya lewat isian tersembunyi supaya tidak terhapus. Halaman pemasang memegang wajibHak("pengaturan.tulis") dan pilihan perusahaan aktif.

## src/komponen/penjualan/FormulirDokumenPenjualan.tsx

- `OpsiDokumenPenjualan`: Formulir penawaran dan pesanan penjualan (D2 §7.2) untuk satu perusahaan penerbit. Pilihan barang, proyek, kop, seksi, pajak, dan bawaan teks dimuat untuk perusahaan itu (muatOpsiDokumenPenjualan); server tetap memvalidasi. Isian perusahaan mengikuti pola formulir akar halaman lama (KONTRAK-TAMBAHAN): lingkup utama hanya isian tersembunyi, lingkup perusahaan lain bidang baca saja, gabungan bidang baca saja dengan tautan ganti perusahaan.
- `muatOpsiDokumenPenjualan`: Pilihan formulir untuk perusahaan dokumen. Barang JASA-LAIN tidak ditawarkan (baris bebas memakai barangId kosong).
- `muatOpsiDokumenPenjualan`: katalog: item nonaktif dan item di kategori nonaktif tidak ditawarkan (halaman ubah menambahkan barang baris lama)
- `kategoriTawaran`: Kategori katalog untuk pemilih bertingkat: aktif dan induknya aktif, dan berisi item yang ditawarkan (langsung atau lewat subkategori). Urutan induk sebelum anak dengan label "Induk › Anak".
- `BidangPerusahaan`: Bidang perusahaan dokumen: tersembunyi (lingkup utama), atau baca saja dengan petunjuk atau tautan ganti.
- `TampilPerusahaan`: "tetap" = halaman ubah: baca saja, perusahaan dokumen yang sudah tersimpan tidak bisa diganti.
- `FormulirDokumenPenjualan > lead`: prapengisian dari lead CRM (D4 §8 no. 16). `href` diisi halaman hanya bila pengguna berhak melihat lead dan lead itu ada di lingkupnya; tanpa itu nama lead tampil sebagai teks biasa.
- `FormulirDokumenPenjualan > tombolLain`: tombol tambahan sesudah tombol simpan (mis. "Simpan & Buat Faktur")
- `FormulirDokumenPenjualan > pesanSukses`: pesan sukses dan tujuan sesudah berhasil untuk aksi yang tidak mengalihkan sendiri (halaman ubah)
- `FormulirDokumenPenjualan > petunjukNomor`: petunjuk isian nomor cetak khusus (halaman ubah: isian kosong tidak mengubah nomor)
- `FormulirDokumenPenjualan`: min hanya untuk formulir tanpa nilai awal: tanggal tersimpan yang sudah lewat tetap boleh disimpan ulang (ubahPenawaran)
- `PilihPerusahaanPenerbit`: Kartu pilih perusahaan penerbit untuk lingkup gabungan (D2 §7.1).

## src/komponen/penjualan/IsianTeksDokumen.tsx

- `KopPilihan`: Isian teks surat dokumen penjualan (D2 §7.2): judul dan nomor cetak, alamat dan kontak tujuan surat, paragraf, catatan, syarat pembayaran, dan kop. Tanpa hook dan tanpa impor server, jadi boleh dipakai komponen server maupun klien (PenyusunFaktur). Nama isian sama dengan kolom yang dibaca server (KOLOM_TEKS_\* di dokumenPenjualan.ts); batas panjang di sini hanya bantuan, server tetap memeriksa.
- `TUJUAN`: Kepada, U.p., dan info rekening tidak lagi diisi manual (src/lib/tujuanDokumen.ts): Kepada = nama event atau pelanggan, U.p. = kontak pelanggan, rekening = rekening perusahaan penerbit. Kolom lamanya tidak dikirim formulir, jadi nilai lama di basis data tidak tertimpa dan tidak dipakai lagi.
- `Isian`: email memakai type="text" + inputMode: validasi email peramban lebih ketat dari POLA_EMAIL server, dan isian di dalam \<details> tertutup yang ditolak peramban memblokir kirim tanpa pesan. Server tetap memvalidasi.
- `PilihKopSurat`: Pilihan kop surat milik perusahaan dokumen. Tidak dirender bila perusahaan belum punya kop (kunci tidak dikirim).
- `IsianTeksDokumen > nilai`: nilai awal per nama isian (teks surat, kopSuratId, nomorCetak, judulCetak)
- `IsianTeksDokumen > tampilkanJudulNomor`: judul cetak dan nomor cetak (penawaran dan faktur; pesanan tidak punya)
- `IsianTeksDokumen > nomorOtomatis`: format nomor cetak aktif untuk jenis ini: nomor kosong diisi otomatis
- `IsianTeksDokumen > petunjukNomor`: petunjuk isian nomor cetak yang menimpa petunjuk bawaan (mis. halaman ubah: kosong berarti tidak berubah)
- `IsianTeksDokumen > awalan`: awalan id isian, supaya dua isian di satu halaman tidak bentrok

## src/komponen/penjualan/KartuPratinjauDokumen.tsx

- `versiPratinjau`: Penanda versi pratinjau: berubah tiap render server, jadi iframe dimuat ulang sesudah aksi di halaman yang sama.
- `alamatPratinjau`: Alamat PDF pratinjau: tanpa tanda tangan (ttd=0) supaya tidak tercatat sebagai cetak; unduhan tetap ?unduh=1.
- `KartuPratinjauDokumen`: Kartu "Pratinjau dokumen" di halaman detail dokumen penjualan: PDF yang sama dengan hasil cetak (kop dan template bawaan dokumen), supaya Pemilik dan Superadmin bisa memeriksa isi sebelum menyetujui dan Admin melihat hasil suntingannya. Tidak tampil tanpa hak lihat jenis cetak. `pilihan` dipakai pesanan untuk memilih butir termin. Pratinjau tidak bertanda tangan; tanda tangan dan stempel hanya ada di unduhan.

## src/komponen/penjualan/NomorDokumenCetak.tsx

- `NomorDokumenCetak`: Nomor internal dokumen (lencana + mono) dengan nomor cetak di bawahnya bila ada (D2 §7.2).

## src/komponen/penjualan/PenyusunDokumenPenjualan.tsx

- `NilaiAwalPenyusun`: Penyusun isi penawaran dan pesanan penjualan (D2 §7.2, §7.4): mode, isian event, baris, diskon, management fee, PPN, add on (penawaran), dan rencana termin. Angka pratinjau dari hitungDokumenKlien.ts (sen bulat, rumus sama dengan server). Nama isian = yang dibaca buatPenawaran, buatPesanan, dan ubahPenawaran.
- `PenyusunDokumenPenjualan > daftarKategori`: kategori katalog aktif, induk sebelum anak (pemilih bertingkat di editor baris)
- `PenyusunDokumenPenjualan > pajak`: status PKP dan tarif perusahaan dokumen; non-PKP selalu 0%
- `PenyusunDokumenPenjualan`: non-PKP selalu 0% (server memakai 0 karena isian tidak dirender); tarif tersimpan yang berbeda dari tarif sekarang ditambahkan sebagai opsi supaya nilai terpilih sama dengan yang terkirim dan dipratinjau
- `PenyusunDokumenPenjualan`: Isian event selalu dirender (disembunyikan di mode Standar) supaya semua kunci selalu terkirim (kontrak P25) dan ketikan tidak hilang saat mode ditukar. Mode Standar mengirim nama event, venue, dan tanggal kosong (isian aslinya dinonaktifkan sehingga tidak ikut terkirim), jadi nilai event tersimpan dikosongkan. Tampilan cetak event tetap terkirim apa adanya (lewat isian tersembunyi) karena hanya dipakai saat mode Event.
- `PenyusunDokumenPenjualan`: di layar sempit isian turun ke baris sendiri supaya tidak melewati kartu (tinjauan akhir no. 10)

## src/komponen/penjualan/RingkasanNilaiDokumen.tsx

- `Props > uangMuka`: pemakaian uang muka per kuitansi DP, urut tanggal; href hanya untuk halaman yang ada
- `RingkasanNilaiDokumen`: Ringkasan nilai dokumen (D2 §7.2). Penawaran dan pesanan: total tersimpan TANPA PPN (subtotal - diskon + fee), PPN hanya tampilan dari total itu, lalu add on di luar total. Faktur: DPP, PPN, dan total tersimpan, lalu uang muka dipakai, terbayar (termasuk potongan PPh 23), retur, dan sisa dengan rumus sisa faktur lama.
- `RingkasanNilaiDokumen > tanpaRincian`: faktur lama tanpa baris pemakaian tetap menampilkan kolom uangMuka

## src/komponen/penjualan/TabelBarisDokumen.tsx

- `BarisTampil`: Baris dokumen siap tampil: nama dan satuan sudah memakai nilai tampil atau katalog.
- `barisTampil`: Baris Prisma penawaran, pesanan, atau faktur (dengan barang) menjadi BarisTampil. Tanpa `this`, aman untuk .map.
- `barisTampil > subtotal`: subtotal tersimpan (penawaran, faktur); pesanan tidak punya kolom ini, jadi dihitung nilaiBaris
- `kelompokkan`: Baris berurutan dengan seksi sama dikelompokkan (urutan dokumen dipertahankan, D2 §3.6).
- `TabelBarisDokumen`: Rincian baris dokumen penjualan (D2 §7.2, §7.3): nama dengan deskripsi berbutir, qty dan satuan, frekuensi di mode event, harga, jumlah, dan keterangan (kolom hanya tampil bila ada isinya). Di mode event judul seksi disisipkan saat seksi berganti, dan tiap seksi bernama ditutup subtotalnya.

## src/komponen/penjualan/TombolCetakDokumen.tsx

- `TombolCetakDokumen`: Tombol "Unduh PDF" dan "Cetak" di kepala halaman detail dokumen penjualan (D2 §7.2, DESAIN G10). Unduh PDF adalah tautan biasa (\<a download>) ke rute cetak dengan ?unduh=1 dan opsi bawaan dokumen (termasuk tanda tangan bawaan template bila peran berhak), jadi unduhan tidak membuka tab kosong. Cetak membuka panel cetak P31 (kop, ukuran, tanda tangan, tampilan event) dengan Pratinjau PDF di tab baru, Unduh PDF sesuai pilihan, dan Simpan PDF ke Lampiran. Tidak tampil tanpa hak lihat jenis cetak; Simpan hanya bila pengguna boleh mengunggah lampiran dokumen itu. Nilai panel dibaca infoPanelCetak (kueri ringan, tinjauan P45 R3), bukan data cetak lengkap.
- `TombolCetakDokumen`: Di bawah lg tombol ini berada di sisi kiri kepala halaman, jadi panel yang menempel ke tepi kanan tombol terpotong di kiri layar. Di sana panel mengalir biasa di bawah tombol dan baris tombol terbuka selebar baris (open:max-lg:w-full). Position fixed tidak dipakai karena pembungkus halaman memegang animasi transform sehingga menjadi acuan fixed. Mulai lg panel tetap melayang di bawah tombol, rata kanan.

## src/komponen/proyek/PerusahaanDokumenMitra.tsx

- `PerusahaanProyek`: Bagian perusahaan di formulir Talangan Mitra dan Pembayaran ke Mitra (tinjauan P37 S2). Dokumen mitra selalu dibukukan ke perusahaan proyek, bukan lingkup aktif, jadi formulir menyebut perusahaannya bila lingkup aktif berbeda. Perusahaan yang diarsipkan menggantikan formulir dengan pesan, karena server menolak dokumen baru untuknya.

## src/komponen/ui/PemilihFoto.tsx

- `kompres`: Kompresi di klien supaya foto HP (3-8 MB) muat di batas 1 MB server. Gagal dekode: kirim berkas asli.
- `PemilihFoto`: Input foto kamera untuk formulir aksi server: tombol besar, pratinjau, dan kompresi sebelum kirim.
- `PemilihFoto`: React me-reset formulir tiap aksi server selesai (juga saat gagal) dan itu mengosongkan input file, padahal pratinjau masih tampil. Berkas ditulis ulang setelah reset bawaan berjalan (microtask) supaya validasi required tetap lolos saat kirim ulang. Bila aksi sukses, FormulirAksi memasang ulang isian sehingga komponen ini mulai kosong lagi.
- `PemilihFoto > saatPilih > semua`: Pilihan terbaru menang: maksimal 1 berarti ganti, lebih dari 1 berarti ditambah lalu dipotong dari depan.
- `PemilihFoto`: Input tersembunyi: gelembung validasi bawaan tidak terlihat, jadi pesan ditampilkan sendiri di bawah tombol.

## src/lib/aksi/berkas.ts

- `teks`: Aksi berkas (D7 §6.3). Unggah tidak lewat aksi server (badan sampai 25 MB, aksi dibatasi 3 MB), tetapi lewat POST /api/berkas. Pernyataan pertama tiap aksi: wajibMasukAksi (hak dinilai per berkas sesudahnya) atau wajibHakAksi("berkas.akses-penuh").
- `berkasUntukAksi`: Berkas aktif yang terlihat dan boleh dikenai aksi; selain itu galat dengan pesan yang tidak membocorkan keberadaan.
- `ubahBerkas`: ---------- Ganti nama dan pindah (D7 §3.3.11) ----------
- `ubahBerkas > namaTampil`: Isian nama di panel Ubah berisi nama tanpa ekstensi. Bila tidak diubah, nama lama dipertahankan apa adanya, karena membangun ulang nama bisa mengubahnya diam-diam (ekstensi ganda "a.pdf.pdf" atau ekstensi berhuruf besar "FOTO.JPG").
- `buangBerkas`: ---------- Buang, pulihkan, hapus permanen (D7 §3.3.12) ----------
- `pulihkanBerkas > r`: tautan yang sudah dicabut saat dibuang tidak dihidupkan lagi
- `hapusPermanenBerkas`: berkas perusahaan yang tidak boleh diakses pengguna tampil sama dengan yang tidak ada (temuan tinjau T1 no. 1)
- `asalSitus`: ---------- Tautan bagi publik (D7 §3.3.13) ----------
- `asalSitus`: Asal situs untuk tautan lengkap; kosong di luar permintaan HTTP (skrip uji).
- `simpanAksesFolder`: ---------- Akses folder per peran (D7 §3.3.6) ----------
- `pastikanNamaFolderUnik`: ---------- Folder buatan (D7 §3.3.17) ----------
- `hapusFolderBerkas > aktif`: Berkas yang sudah dihapus permanen tidak bisa dipindah lagi, jadi tidak menahan folder: metadatanya dipindah ke LAINNYA. Berkas aktif dan berkas di Sampah tetap menahan folder. Unggahan serentak ke folder ini ditahan FK.
- `simpanAksesBerkasProyek`: ---------- Akses berkas per proyek (D7 §3.3.7) ----------
- `ubahBerkasFormulir`: ---------- Versi formulir (useActionState) ----------

## src/lib/aksi/dokumenPenjualan.ts

- `LABEL_STATUS_KOMERSIAL`: Aksi dokumen penjualan sesudah simpan (D2 §6.2, P25): ubah penawaran draf, status komersial, tampilan cetak semua dokumen, rencana termin, tagihan termin, pengaturan dokumen, dan format nomor cetak. Pembantu murni ada di dokumenPenjualan.ts, rencanaTermin.ts, dan nomorCetak.ts. Tidak ada aksi di sini yang membuat atau mengubah jurnal. Log memakai catatLogPenjualan (modul "penjualan"). Simpan PDF (simpanPdfDokumen) milik P31/P45.
- `HAK_UBAH`: Hak ubah per jenis dokumen (D2 §3.12). Jenis yang tidak dikenal ditolak sebelum hak diperiksa.
- `JENIS_NOMOR`: Jenis nomor cetak untuk kolom nomorCetak dokumen (pesanan tidak punya nomor cetak).
- `wajibHakJenisAksi`: Sesi diperiksa lebih dulu, baru jenis dan hak (tinjauan P25 R3), supaya pemanggil tanpa sesi selalu mendapat penolakan sesi, bukan pesan validasi jenis.
- `ubahPenawaran`: Mengubah penawaran yang belum dikonversi (D2 §3.11): semua isian buatPenawaran dengan aturan yang sama. Perusahaan tidak bisa diganti. Kunci teks yang tidak ada di formulir memakai nilai tersimpan; nomor cetak hanya berubah bila diisi nomor manual baru; baris dan rencana termin diganti seluruhnya dan rencana diselesaikan ulang terhadap total baru (KONTRAK-TAMBAHAN P23/P25).
- `ubahPenawaran > perusahaan`: perusahaan arsip ditolak seperti perusahaanDokumenBaru di buat (tinjauan P25 R5)
- `ubahPenawaran > pelangganId`: urutan pemeriksaan sama dengan buatPenawaran: pelanggan, baris, hak nego, barang, proyek
- `ubahPenawaran > barangLama`: baris lama boleh tetap memakai barang yang kini nonaktif atau titipan; barang baru tidak (tinjauan akhir no. 3)
- `ubahPenawaran > berlakuSampai`: berlaku sampai yang tidak diubah boleh sudah lewat; tanggal baru tidak boleh sebelum hari ini (aturan buat)
- `ubahPenawaran > leadId`: lead: kunci leadId yang ada di formulir mengganti tautan (kosong = lepas); lead baru diperiksa seperti saat buat
- `ubahPenawaran > isianNomor`: nomor cetak: otomatis tetap; nomor manual baru boleh mengganti (unik per perusahaan, kecuali dokumen ini)
- `ubahPenawaran`: bersyarat status DRAF: konversi yang berjalan bersamaan menang atau kalah utuh (klaimnya juga bersyarat)
- `ubahStatusPenawaran`: Status komersial penawaran (D2 §3.10). Penawaran yang sudah dikonversi terkunci di Diterima.
- `ubahStatusPenawaran`: kunci baris penawaran supaya bergiliran dengan konversi dan ubah status lain
- `ubahTampilanDokumen`: Mengubah kolom tampilan dokumen (daftar putih KOLOM_TAMPILAN, D2 §3.11) dan teks baris. Kunci di luar daftar putih diabaikan, jadi nilai uang tidak pernah tertulis. Nomor cetak manual unik per perusahaan; nomor cetak faktur yang sudah disetujui hanya untuk pemegang faktur.setujui. Faktur dikunci seperti persetujuan supaya tidak berlomba dengan posting nomor cetak.
- `ubahTampilanDokumen > awal`: dokumen perusahaan yang tidak boleh diakses pengguna tampil sama dengan yang tidak ada (temuan tinjau T1 no. 1)
- `ubahTampilanDokumen`: baris pesanan dikunci urut id sebelum kepala dan barisnya ditulis, urutan yang sama dengan faktur dan surat jalan, jadi urutan isian formulir (atau `urutan` yang ditukar) tidak bisa membuat deadlock (tinjauan perbaikan P27 R2)
- `ubahTampilanDokumen`: aturan jatuh tempo sama dengan buat faktur (tinjauan P25 R4)
- `ubahTampilanDokumen`: mengganti nama baris memakai aturan nego yang sama dengan buat (tinjauan P25 S1): nama barang katalog yang diganti dan baris bebas (JASA-LAIN) butuh harga.nego; nama yang tidak berubah tidak diperiksa
- `ubahRencanaTermin`: Mengganti seluruh rencana termin (D2 §3.8): penawaran selama DRAF; pesanan selama tidak satu butir pun ditagih atau dibayar. Basis = total dokumen. Butir pesanan dikunci FOR UPDATE lebih dulu, jadi pembayaran atau penerbitan tagihan yang berjalan bersamaan menunggu lalu melihat rencana baru.
- `terbitkanTagihanTermin`: Menerbitkan tagihan termin satu butir pesanan (D2 §6.2): ditagihPada diisi bila kosong, nomor cetak diisi bila kosong (manual atau otomatis "tagihan-termin", ditulis bersyarat nomorCetak null), jatuh tempo diperbarui bila diisi. Terbit ulang tanpa perubahan tidak mengubah apa pun. Tidak ada jurnal.
- `terbitkanTagihanTermin`: Butir yang sudah lunas (dibayar sebelum ditagih) tidak diberi tagihan bernomor cetak (tinjauan perbaikan P27 tahap 2 T4). Tombol terbit tanpa hak lihat bayar tetap tampil, jadi penolakan ini yang menjaga; pesannya sama untuk semua.
- `batalkanTagihanTermin`: Membatalkan tagihan termin (D2 §6.2): ditagihPada dan nomorCetak dikosongkan (lubang nomor diterima). Ditolak bila butir sudah dibayar. Pemeriksaan dan penulisan di satu transaksi lewat pastikanBatalTagihanTermin (kunci butir).
- `bacaPerusahaanIsian`: ---------- Pengaturan dokumen dan format nomor ----------
- `bacaPerusahaanIsian`: perusahaan yang tidak boleh diakses pengguna diperlakukan sama dengan yang tidak ada (temuan tinjau T1 no. 1)
- `simpanPengaturanDokumenPenjualan`: Pengaturan dokumen penjualan per perusahaan (D2 §6.2): syarat pembayaran, tampilan event, seksi, teks penawaran.
- `simpanPengaturanDokumenPenjualan`: Daftar Pilihan menanam editor seksi baris, jadi ikut disegarkan
- `bacaCentang`: Isian boolean formulir: nilai terakhir (kotak centang sesudah isian tersembunyi); tidak ada = bawaan.
- `simpanFormatNomor`: Format nomor cetak per perusahaan dan jenis (D2 §3.7). Jenis berkunci deret sama wajib memakai reset yang sama (KONTRAK-TAMBAHAN P28). nomorTerakhir menyetel penghitung periode berjalan, tidak boleh mundur.
- `simpanFormatNomor > f > reset`: "resetNomor" dipakai halaman pengaturan: isian bernama "reset" menimpa method form.reset() di peramban, sehingga reset formulir React sesudah aksi gagal. Kunci lama "reset" tetap diterima.
- `simpanFormatNomor`: kunci penasihat per (perusahaan, kunci deret) supaya dua simpan format serentak berkunci deret sama tidak lolos pemeriksaan reset deret bersama. Bukan FOR UPDATE pada Perusahaan, karena itu menahan setiap sisipan dokumen perusahaan (FOR KEY SHARE) dan bisa deadlock dengan alokasi nomor cetak (tinjauan P25 R2).
- `hapusFormatNomor`: Menghapus format nomor; penghitung dibiarkan supaya nomor tidak terulang bila format dipasang lagi.
- `ubahPenawaranFormulir`: ---------- Varian untuk \<FormulirAksi> ----------
- `batalkanTagihanTerminFormulir`: Dipakai lewat .bind(null, id); argumen (prevState, dataFormulir) dari useActionState sengaja diabaikan

## src/lib/aksi/hapusDokumen.ts

- `Tx`: Menghapus dokumen transaksi = MEMBALIK seluruh efeknya dalam satu transaksi: stok fisik & harga pokok, jurnal (dihapus), progres pesanan (terkirim/difaktur/diterima), dan status dokumen induk. Dokumen yang sudah punya turunan (faktur yang sudah diterima bayarannya, pesanan yang sudah dikirim, …) ditolak dengan pesan yang menyebut apa yang harus dihapus lebih dulu. Setiap penghapusan dicatat di LogAktivitas. "Ubah" dokumen = hapus lalu buat ulang, supaya jejak stok/jurnal selalu konsisten.
- `hapusJurnal > periksa`: satu titik untuk semua jalur hapus (jurnal manual, dokumen kas, pembatalan dokumen lain): biaya yang sudah dialokasikan ke proyek tidak boleh hilang dari sisi tanpa proyek (tinjauan akhir no. 2)
- `JENIS_LOG_SDM_HAPUS`: Dokumen SDM yang log hapusnya memuat nilai gaji; ditulis bermodul "sdm" supaya hanya terlihat pemegang sdm.lihat.
- `HAK_HAPUS`: Hak yang dibutuhkan untuk menghapus tiap jenis dokumen (jurnal diperiksa menurut sumbernya).
- `HAPUS_BERPERSETUJUAN`: Jenis hapus untuk setiap jenis dokumen persetujuan (BERKAS). Record lengkap, jadi jenis persetujuan baru gagal tsc sampai dipetakan di sini. Pengajuan ke Pemilik tidak bisa dihapus (jejak audit), jadi dikecualikan.
- `BATAS_WAKTU_HAPUS`: Batas waktu transaksi hapus, sama dengan persetujuan: hapus dokumen berpersetujuan bisa menunggu setujui yang sedang berjalan (faktur berbaris banyak) di dalam transaksinya (tinjauan perbaikan P22, catatan batas waktu).
- `kunciStokBaris`: Kunci stok untuk baris dokumen yang mutasinya akan dibalik (satu gudang).
- `pemilikDokumen`: Perusahaan pemilik dokumen yang akan dihapus (temuan tinjau T1 no. 1). Transaksi antar perusahaan milik dua perusahaan, jadi menghapusnya butuh akses ke keduanya. null = dokumen tidak ada.
- `hapusDokumen > pengguna`: Jurnal & dokumen kas haknya ditentukan setelah datanya dibaca (menurut sumber jurnal / jenis kas)
- `hapusDokumen > pemilik`: dokumen perusahaan yang tidak boleh diakses ditolak dengan pesan yang sama dengan dokumen yang tidak ada
- `hapusDokumen > jenisPersetujuan`: Dokumen berpersetujuan dikunci lebih dulu, sebelum statusnya dibaca (perbaikan tinjauan P21). Hapus yang berjalan bersamaan dengan persetujuan menunggu persetujuan selesai, lalu membaca status dan jurnalId terbaru, sehingga jurnalnya ikut dihapus. Bila hapus lebih dulu, persetujuan mendapat "tidak ditemukan". Mode "hapus" (FOR UPDATE) dipakai karena DELETE di bawah butuh kunci itu; sisipan baris anak ber-FK menunggu sejak awal tanpa memegang apa pun, jadi tidak ada siklus dengan penerimaan, retur, pembayaran, atau pelepasan (tinjauan perbaikan P22).
- `hapusDokumen`: rencana termin ikut terhapus (kaskade juga ada, ditulis eksplisit seperti baris; D2 §4.6). Lampiran berkas tidak dibuang (DESAIN G11)
- `hapusDokumen`: Baris pesanan dikunci urut id lebih dulu, sama dengan faktur, surat jalan, dan hapus keduanya (tinjauan perbaikan P27 tahap 2 T2). Surat jalan dan faktur dibaca sesudah kunci, jadi faktur yang selesai selagi hapus ini menunggu ikut menahan hapus, bukan tertinggal tanpa pesanan (FK faktur ON DELETE SET NULL). buatUangMuka TIDAK mengunci baris pesanan, jadi uang muka yang selesai sesudah bacaan di bawah tidak tertahan kunci ini; ia membuat DELETE gagal oleh FK Restrict (P2003) dan seluruh hapus dibatalkan, yang diterjemahkan menjadi pesan di bawah (tinjauan P31 R3, urutan kunci sengaja tidak diubah).
- `hapusDokumen`: penjaga uang muka di atas menjamin tidak ada UM yang menaut butir termin (FK Restrict); G11: lampiran tetap
- `hapusDokumen`: baris pesanan dikunci sesudah stok, urut id seperti buatPengiriman dan faktur (tinjauan P27 R1). Faktur pesanan dibaca ulang sesudah kunci: faktur yang selesai selagi hapus ini menunggu ikut diperiksa, jadi pesannya jelas, bukan galat FK mentah dari KonsumsiSuratJalan (tinjauan perbaikan P27 R1).
- `hapusDokumen > pemakai`: pengaman FK Restrict KonsumsiSuratJalan: baris SJ yang masih tercatat dikonsumsi faktur tidak boleh hilang
- `hapusDokumen`: urut barangId supaya kunci Barang (harga rata) berurutan sama dengan kunci stok (tinjauan P22b T4)
- `hapusDokumen`: Kunci baris pesanan (urut id) lalu baris SJ (urut id), urutan yang sama dengan buatFaktur (tinjauan P27 R1, S1). Faktur dan surat jalan pesanan dibaca SESUDAH kunci (tinjauan perbaikan P27 S2): buatFaktur, buatPengiriman, dan hapus surat jalan memegang kunci baris pesanan sampai commit, jadi faktur atau surat jalan yang selesai selagi hapus ini menunggu ikut diperiksa.
- `hapusDokumen > sjDikonsumsi`: SJ yang barisnya dikonsumsi faktur ini (tercatat) bukan SJ "sesudah" faktur ini walau tanggalnya lebih baru (faktur menunggu kunci selagi SJ itu selesai); tanpa pengecualian ini faktur dan SJ saling menahan hapus
- `hapusDokumen > pesanTidakCocok`: Baris faktur jalur id (barisPesananId terisi) membalik tepat baris pesanannya, sehingga barang yang muncul di beberapa baris pesanan tidak menumpuk di baris pertama (D2 §4.6, bug B-10 / §10.5 no. 6). Pembalik bersyarat: progres faktur baris pesanan tidak pernah turun di bawah nol (CHECK jumlahDifaktur 0..jumlah).
- `hapusDokumen > kandidat`: Tanpa barisPesananId (faktur lama atas barang ganda): kurangi baris pesanan berbarang sama urut terbalik (urutan lalu id turun), masing-masing sampai jumlahDifaktur-nya, hingga jumlah baris faktur habis (tinjauan perbaikan P27 tahap 2 T1). Migrasi 20261112100000 membagi ulang data lama B-10 urut naik, jadi faktur lama tetap bisa dihapus apa pun baris yang dulu menampung progresnya. Ditolak hanya bila totalnya kurang.
- `hapusDokumen`: Konsumsi SJ dibalik persis menurut catatan KonsumsiSuratJalan (tinjauan P27 T1, S2): hanya baris SJ yang benar-benar dipakai faktur ini, sebanyak yang dipakainya, termasuk SJ yatim baris pesanan lain. Catatannya ikut terhapus (kaskade) bersama baris faktur. Pembaliknya bersyarat (tinjauan perbaikan P27 S2): baris SJ yang jumlahDifaktur-nya lebih kecil dari catatan berarti data rusak, jadi hapus ditolak, tidak diturunkan sampai negatif.
- `hapusDokumen`: Faktur lama tanpa catatan konsumsi: perilaku kode lama 46729a2, kembalikan konsumsi transit ke baris SJ terbaru lebih dulu (kebalikan urutan konsumsi), dibatasi jumlah baris faktur. Baris dengan barisPesananId (hasil isi ulang migrasi lebur, barangnya tunggal di pesanan) memakai baris SJ baris pesanan itu, yang sama dengan per barang. Dua batas tambahan (tinjauan perbaikan P27 S2 dan S3):

  - per baris SJ hanya porsi yang tidak tercatat milik faktur lain (jumlahDifaktur dikurangi catatan konsumsi);
  - bila pesanan masih punya faktur lain, pembalikan berhenti begitu nilainya mencapai nilaiTransit baris faktur (nilai yang dulu benar-benar dikonsumsinya), jadi baris bertransit 0 tidak mengembalikan SJ milik faktur lain. Tanpa faktur lain, semua konsumsi SJ pesanan milik faktur ini, jadi aturan lama berlaku utuh.

  Batas yang tersisa: SJ berharga pokok 0 tidak terlihat oleh batas nilai (dampak nilainya juga 0). Pada data lama B-10 atau ber-SJ yatim, baris SJ terbaru bisa milik faktur lain dengan harga pokok berbeda, sehingga pecahan unit dibalik di baris SJ yang bukan miliknya; nilai transitnya tetap dalam batas (tinjauan perbaikan P27 tahap 2 T5).
- `hapusDokumen`: dibulatkan ke bawah supaya nilai yang dibalik tidak melewati nilaiTransit (tinjauan perbaikan P27 tahap 2 T5)
- `hapusDokumen > pemakaian`: kembalikan uang muka yang dipakai faktur ini ke DP asalnya
- `hapusDokumen > d`: D1 §4.5: kedua jurnal (pemberi dan penerima) dibalik bersama dokumennya
- `hapusDokumen`: modul sama dengan log CATAT supaya visibilitas dan saringan modulnya konsisten (tinjauan P24 T5)
- `hapusDokumen > d`: D5 §4.6: baris dokumen sudah dikunci mode hapus di atas; talangan yang sudah dikembalikan sebagai modal ditolak
- `hapusDokumen > d`: Draf, menunggu, atau ditolak: dihapus. Disetujui: dokumen tetap sebagai jejak, jurnalnya dibalik bertanggal sama (keputusan user sesudah tahap 2 no. 4), supaya masa itu kembali tercatat belum disetor.
- `hapusDokumen > pembalik`: pembalik menyalin proyek setiap baris (dimensi proyek per baris, tahap 3)
- `hapusDokumen > d`: draf dihapus fisik; yang sudah disetujui dibatalkan lewat jurnal pembalik bertanggal sama (proyek per baris ikut disalin), dokumen tetap ada sebagai jejak
- `hapusDokumen`: Jurnal KM/KK hasil persetujuan milik DokumenKas yang disetujui. Tombol hapus di halaman Kas dan Jurnal mengirim jenis "jurnal", jadi dokumen kasnya ikut dihapus bersama jurnalnya (tinjauan P22b T1), tidak hanya jurnalnya (dokumen Disetujui tanpa jurnal). Jurnal KM/KK mode langsung tidak punya dokumen kas.
- `hapusDokumen`: Penyesuaian yang belum disetujui belum memindahkan stok maupun membuat jurnal: tidak ada yang perlu dibalik
- `hapusDokumen`: baris yang stoknya ditambah kembali (penyesuaian turun) dibuat nol bila belum ada (tinjauan P22b T3)
- `hapusDokumen`: stok harus masih ada di gudang tujuan; bila sudah terpakai, kurangiStok menolak dengan pesan jelas
- `hapusDokumen > d`: Tidak menjurnal dan tidak menyentuh StokBarang (KEBIJAKAN-AKUNTANSI 8c): menghapus dokumen membuat barang yang masih tercatat di luar kembali dihitung tersedia di gudang.
- `hapusDokumen > d`: Tidak menjurnal, tapi SUDAH menyentuh stok sejak disetujui (lihat src/lib/persetujuan.ts, berkas "kerusakan"): tidak ada alur "kembali", jadi seluruh jumlah tiap baris dikembalikan.
- `hapusDokumen > dipakai`: honor karyawan inhouse yang sudah masuk gaji bulanan harus dilepas dulu lewat pembatalan gaji itu
- `hapusDokumen`: temuan tinjau T2 no. 3: uang honor sudah keluar ke crew. Membalik pelunasan akan menghidupkan lagi hutang dan kas yang sebenarnya sudah terpakai, jadi pembatalan ditolak; koreksi lewat dokumen kas tersendiri.
- `hapusDokumen > sekarang`: Gaji yang sudah masuk buku besar tidak dihapus fisik: jurnal asal tetap, lalu dibalik oleh jurnal GJB bertanggal SAMA dengan jurnal asal (debit dan kredit ditukar), supaya beban bulan asal tidak dobel saat bulan itu diproses ulang. catatJurnal menolak bila tahun asal sudah ditutup. Dokumen tetap ada sebagai jejak, bertanda dibatalkan, dan kuncinya dilepas supaya bulan (atau rekap absen proyek) bisa diproses ulang.
- `hapusDokumen`: keputusan user sesudah tahap 2 no. 4: acuannya dokumen Setoran PPh 21 masa itu, bukan tebakan debit 2-1310
- `hapusDokumen > balik`: pembalik gaji menurunkan beban tanpa proyek seperti hapus jurnal; dijaga sama (tinjauan akhir no. 2)
- `hapusDokumen > balik > hasil`: pembalik menyalin proyek setiap baris (dimensi proyek per baris, tahap 3)
- `hapusDokumen`: lepas honor inhouse yang dilunasi gaji ini dan rekap absen yang dipakai honor ini
- `hapusDokumen`: draf atau ditolak: baris honor inhouse dan rekap absen terlepas lewat onDelete SetNull
- `hapusDokumen`: bulan, bukan periode: periode perusahaan selain utama berisi kunci internal YYYY-MM@id (utama identik)
- `hapusDokumen > jurnal`: id = jurnalId satu periode penyusutan (bisa memuat beberapa aset)
- `hapusDokumenFormulir`: Dipakai lewat .bind(null, jenis, id); argumen (prevState, dataFormulir) dari useActionState sengaja diabaikan
- `DAFTAR_SESUDAH_HAPUS`: Daftar tujuan sesudah hapus dari halaman detail; tetap di kode supaya tujuan pengalihan tidak bisa diatur klien.
- `hapusDokumenLaluKembaliFormulir`: Tombol Hapus di halaman detail: sama dengan hapusDokumenFormulir, lalu mengalihkan ke daftar jenisnya bila berhasil, karena halaman detail dokumen yang sudah terhapus menjadi 404. Galat tetap dikembalikan ke formulir.

## src/lib/aksi/kopSurat.ts

- `Tx`: Aksi kop surat dan template cetak (D3 §6.1). Semua aksi memegang pengaturan.tulis. Isian dibaca dan divalidasi di luar transaksi, lalu satu transaksi untuk perubahan dan log (modul pengaturan, jenis "Kop Surat" atau "Template Cetak"). Baris Perusahaan pemilik kop dikunci FOR NO KEY UPDATE di awal transaksi, jadi buat, jadikan bawaan, dan hapus kop di satu perusahaan berjalan bergiliran: nama unik dan satu kop bawaan per perusahaan tetap terjaga, dan sisipan dokumen yang merujuk perusahaan itu (KEY SHARE) tidak tertahan. Unggah gambar kop lewat POST /api/cetak/kop/[kopId]/aset.
- `KOLOM_TEKS`: Kolom teks kop (D3 §3.5): batas khusus kop dari catatan skema di docs/kode/basis-data.md, penimpa identitas dari batas Perusahaan (D1 §3.7).
- `KOLOM_TANPA_NILAI_LOG`: Kolom rekening yang nilainya tidak ditulis ke log (hanya nama kolomnya).
- `kunciPerusahaanKop`: Kunci baris Perusahaan pemilik kop (FOR NO KEY UPDATE) supaya aksi kop satu perusahaan berjalan bergiliran.
- `pastikanNamaUnik`: Nama kop unik tanpa beda huruf besar di antara kop belum terhapus perusahaan itu (dibaca sesudah kunci).
- `kopAktif`: Kop aktif (belum dihapus) sesudah perusahaannya dikunci; argumen hasil .bind diperiksa ulang di sini.
- `kopAktif > awal`: kop perusahaan yang tidak boleh diakses pengguna tampil sama dengan yang tidak ada (temuan tinjau T1 no. 1)
- `ubahKopSurat`: Ubah kop (D3 §6.1): daftar putih kolom gaya, kepala dan kaki, kontak, penimpa identitas, warna, dan tampilan. perusahaanId tidak bisa diubah. Kolom teks yang tidak dikirim tetap; yang dikirim kosong menjadi null (teksSalam kembali ke "Hormat kami,"). Kotak tampilLogo dan tampilWatermark dibaca bila formulir mengirim penanda kotakTampil.
- `jadikanKopBawaan`: ---------- Kop bawaan dan hapus ----------
- `jadikanKopBawaanFormulir`: Dipakai lewat .bind(null, id); argumen (prevState, dataFormulir) dari useActionState sengaja diabaikan
- `hapusKopSurat`: Hapus lunak (D3 §3.5): dihapusPada diisi dan bawaan dilepas. Bila kop bawaan yang dihapus dan perusahaan masih punya kop lain, kop dengan diubahPada terbaru dijadikan bawaan di transaksi yang sama. Gambar dan berkasnya dibiarkan. Dokumen yang merujuk kop ini dicetak dengan kop bawaan perusahaan (pilihKop melewati kop terhapus).
- `hapusKopSuratFormulir`: Dipakai lewat .bind(null, id); argumen (prevState, dataFormulir) dari useActionState sengaja diabaikan
- `IsianTemplateBaris`: ---------- Template per jenis dokumen ----------
- `terakhir`: Nilai terakhir sebuah kunci (pola isian tersembunyi "0" lalu kotak centang "1").
- `simpanTemplateCetak`: Simpan template per jenis dokumen (D3 §6.1): `tataLetak_J` kosong menghapus baris (ikut tata letak umum), selain itu baris di-upsert. Semua baris divalidasi dulu (galatTemplate, judul paling panjang 60), baru ditulis dalam satu transaksi. Jenis yang kuncinya tidak dikirim tidak disentuh.
- `hapusAsetKop`: ---------- Hapus gambar kop ----------
- `hapusAsetKop`: Hapus gambar satu slot: baris AsetKopSurat dihapus dan berkasnya dibuang ke Sampah (buangSatuBerkas D7). Slot tanda tangan dan stempel juga butuh tanda-tangan-cetak.buat (tinjauan P31 R4). Baris kop dikunci FOR NO KEY UPDATE sebelum aset dibaca, sama dengan rute unggah, lalu aset dihapus bersyarat id yang dibaca (tinjauan P31 R5), jadi hapus yang berpapasan dengan unggah slot yang sama mendapat pesan jelas, bukan galat P2025.
- `hapusAsetKopFormulir`: Dipakai lewat .bind(null, kopId, jenis); argumen (prevState, dataFormulir) dari useActionState sengaja diabaikan

## src/lib/aksi/pdfPenjualan.ts

- `HALAMAN`: Aksi "Simpan PDF ke Lampiran" dokumen penjualan (D2 §6.2, DESAIN F4). Isian formulir sama dengan rute cetak GET: `kop`, `ukuran`, `ttd`, `tampilan`. Tanpa redirect: FormulirCetak menampilkan pesanSukses dan LampiranBerkas di halaman detail memuat PDF baru sesudah revalidasi.
- `simpanPdfDokumen`: dokumen perusahaan yang tidak boleh diakses pengguna tampil sama dengan yang tidak ada (temuan tinjau T1 no. 1)

## src/lib/berkas.ts

- Pada `export { bersihkanNamaBerkas, deteksiTipe, kepalaDisposisi, ekstensiNama, keluargaDariMime, disajikanInline, t`: Pustaka berkas (D7 §3.3, §6.1). Isi berkas disimpan di PostgreSQL (IsiBerkas), metadatanya di Berkas. Bukan "use server": dipakai route handler, aksi server, halaman, domain lain, dan skrip uji. Semua fungsi menerima klien (db atau tx) dari pemanggil; tidak ada yang mengimpor db langsung.
- `BATAS_UKURAN_BERKAS`: ---------- Konstanta (D7 §3.3.1) ----------
- `BATAS_UKURAN_BERKAS`: 25 MB, sama dengan batas unggah HKA.
- `BATAS_PERMINTAAN_UNGGAH`: Batas badan permintaan unggah: berkas + 1 MiB kepala multipart.
- `idTersimpan`: Pengguna semu skrip uji tidak ada di tabel Pengguna, jadi tidak boleh ditulis sebagai kunci asing.
- `dalamTransaksi`: Jalankan fn dalam transaksi bila klien masih db; bila klien sudah tx, langsung di tx itu.
- `dalamTransaksi`: unggahan 25 MB bisa lebih lama dari batas bawaan transaksi interaktif (5 detik)
- `InfoEntitas`: ---------- Registri jenis lampiran (D7 §3.3.4, DESAIN §3.3) ----------
- `JenisLampiran > hakLihat`: syarat mutlak melihat berkas jenis ini
- `JenisLampiran > hakUnggah`: salah satu cukup, untuk unggah tanpa berkas.buat
- `JenisLampiran > hakUbah`: ganti nama/pindah folder tanpa berkas.ubah
- `JenisLampiran > hakHapus`: buang/pulihkan tanpa berkas.hapus
- `JenisLampiran > folderKunci`: berkas tetap tersembunyi bila folder ini tersembunyi, walau dipindah ke folder lain
- `JenisLampiran > baca`: pembaca entitas; null bila tidak ada, terarsip, atau terhapus
- `JenisLampiran > tautan`: halaman entitas; info dipakai jenis yang tautannya butuh proyek
- `jurnal > baca > d`: proyek lampiran = proyek kepala jurnal (tahap 3: terisi hanya bila semua baris berproyek sama); jurnal yang dibagi ke beberapa proyek tidak membatasi lampirannya ke satu proyek
- `JENIS_LAMPIRAN > proyek > label`: HAK.md §7 no. 13: lihat lewat proyek.lihat (peran pemasaran ikut), ubah tetap data-induk.tulis
- `JENIS_LAMPIRAN > proyek > tautan`: halaman detail proyek memakai hak yang sama dengan hakLihat jenis ini (P46)
- `JENIS_LAMPIRAN > "rencana-termin" > label`: PDF tagihan termin (D2); pesanan.ubah ikut karena tagihan termin diterbitkan lewat hak itu
- `JENIS_LAMPIRAN > "laporan-keuangan-proyek" > label`: terpisah dari jenis proyek supaya PDF berisi margin dan bagi hasil tidak terbuka bagi pemegang proyek.lihat saja (D5 §5.3)
- `jenisLampiran`: Entri registri untuk jenis tersimpan; undefined untuk null atau jenis tak dikenal.
- `JENIS_CETAK_KE_LAMPIRAN`: Pemetaan jenis cetak penjualan ke jenis lampiran (DESAIN §3.3).
- `AksiBerkas`: ---------- Hak per berkas (D7 §3.3.5) ----------
- `bolehAksesBerkas`: Hak aksi atas berkas menurut jenis lampirannya. Pembatasan folder/proyek dinilai terpisah (berkasTersembunyi).
- `bolehAksesBerkas`: jenis tak dikenal
- `bolehAksesBerkas`:

  1. modul tidak boleh dilihat
- `bolehAksesBerkas`:

  2. hak berkas umum
- `bolehAksesBerkas`:

  3. bagikan selalu butuh berkas.bagikan
- `bolehAksesBerkas`:

  4. lewat hak lihat modul
- `jenisLampiranTanpaHakLihat`: ---------- Ruang tersembunyi dan syarat kueri (D7 §3.3.8) ----------
- `jenisLampiranTanpaHakLihat`: Jenis lampiran yang hak lihatnya tidak dimiliki pengguna: berkasnya dan catatan log-nya tersembunyi.
- `ruangTersembunyi`: Folder terbatas dan proyek terbatas yang tidak boleh dibuka pengguna, ditambah perusahaan yang boleh diakses (AksesPerusahaan, temuan tinjau T1 no. 1). null = akses penuh: berkas.akses-penuh DAN boleh semua perusahaan.
- `SLOT_KOP_TANDA_TANGAN`: Slot kop bernilai hukum (D3): gambarnya butuh pengaturan.tulis DAN tanda-tangan-cetak.buat (tinjauan P31 R4).
- `syaratBerkasTerlihat`: Syarat Prisma berkas terlihat (daftar, pencarian, lampiran, hitungan). Cabang null ditulis eksplisit karena di SQL NOT IN bernilai NULL untuk kolom NULL, sehingga berkas umum dan berkas tanpa proyek ikut hilang tanpa cabang itu. Berkas kop surat mengikuti ambilBerkasTerlihat: tanpa tanda-tangan-cetak.buat hanya gambar yang terpasang di slot selain tanda tangan dan stempel yang terlihat (tinjauan P33 R4).
- `syaratBerkasTerlihat > AND`: berkas perusahaan yang tidak boleh diakses pengguna tidak pernah terlihat (temuan tinjau T1 no. 1)
- `syaratBerkasTerlihat > AND > OR`: sudah dilepas ke Sampah: slot yang tercatat di berkas; null (tidak diketahui) tetap tertutup karena NOT IN null
- `MetaBerkas`: Metadata berkas tanpa isi biner.
- `ambilBerkasTerlihat`: Metadata berkas yang boleh dilihat pengguna, atau null bila tidak ada, sudah dibuang (kecuali opsi.sampah), isinya sudah dihapus permanen, tersembunyi oleh ruang, atau tidak lolos hak lihat. Tidak pernah membaca isi.
- `ambilBerkasTerlihat`: Gambar kop tanpa tanda-tangan-cetak.buat: hanya yang berslot selain tanda tangan dan stempel. Slot dibaca dari pemasangan saat ini, lalu dari slotKop di berkasnya (berkas yang sudah dilepas ke Sampah). Slot yang tidak diketahui (berkas kop yang bukan dari rute aset kop, atau log lama tidak memulihkannya) tetap tertutup.
- `catatLogBerkas`: ---------- Log berkas (D7 §3.3.16) ----------
- `catatLogBerkas`: Catatan log modul berkas. meta selalu memuat folder, folderKunci, jenisEntitas, dan proyekId (null ditulis sebagai JSON null, bukan dihilangkan) karena syaratLogTerlihat membandingkan keempat path itu.
- `metaRuangLog`: Empat kunci meta yang disaring syaratLogTerlihat. Dipakai juga pencatat log berkas di luar catatLogBerkas.
- `HasilBerkas`: ---------- Unggah (D7 §3.3.9) ----------
- `MasukanBerkas > perusahaanId`: perusahaan unggahan umum; kosong = isian perusahaanId di dataFormulir, lalu lingkup aktif
- `bolehUnggahSesuatu`: Benar bila pengguna boleh mengunggah ke setidaknya satu tujuan (berkas umum atau salah satu jenis lampiran). Dipakai POST /api/berkas untuk menolak 403 sebelum badan permintaan dibaca.
- `bacaFormulirTerbatas`: Membaca badan multipart paling banyak `batas` byte. Pengurai formulir berhenti begitu jumlah byte melewati batas, jadi formulir dari badan yang lebih besar dari batas tidak pernah dirakit. 413 bila melewati batas, 400 bila formulirnya tidak valid. Cabang "melewati batas" hanya lapis kedua: rute sudah memeriksa Content-Length dan parser HTTP Node berhenti di Content-Length. Aliran sumber sengaja tidak dibatalkan (cancel): di route handler cancel menghancurkan IncomingMessage beserta soketnya, sehingga jawaban 413 bisa tidak sampai ke klien.
- `bacaFormulirTerbatas > terbatas`: aliran tarik: potongan berikutnya baru dibaca saat pengurai formulir memintanya, jadi tidak ada yang disangga di depan
- `MB`: dibulatkan ke atas supaya berkas yang sedikit di atas batas tidak tertulis "25 MB"
- `simpanBerkas`: Menyimpan satu berkas (metadata, isi, dan log UNGGAH dalam satu transaksi). Galat validasi dikembalikan sebagai { ok: false, status, galat }, tidak dilempar; galat tak terduga dilempar.
- `simpanBerkas > berkas`:

  1. berkas sungguhan (peramban mengirim File kosong tanpa nama bila tidak ada yang dipilih)
- `simpanBerkas`:

  2. ukuran dari kepala File
- `simpanBerkas > jenisMasukan`:

  3. tujuan lampiran
- `simpanBerkas`: entitas perusahaan yang tidak boleh diakses pengguna dijawab sama dengan yang tidak ada (temuan tinjau T1 no. 1)
- `simpanBerkas > perusahaanId`:

  4. perusahaan dan proyek: lampiran mewarisi entitas, unggahan umum memilih sendiri
- `simpanBerkas`: hanya galat validasi (Error biasa dari perusahaanDokumenBaru) yang diteruskan ke klien; galat Prisma, koneksi, dan galat tak terduga lain dilempar supaya dijawab 500 tanpa rincian
- `simpanBerkas > folderKode`:

  5. folder
- `simpanBerkas > tagMasukan`:

  6. tag
- `simpanBerkas > jenisEntitas`: 7, 8. hak dan pembatasan
- `simpanBerkas > isi`: 9, 10, 11. isi, tipe dari magic bytes, nama, sidik
- `simpanBerkas > nilai`:

  12. satu transaksi: metadata, isi, log
- `HasilKirim`: ---------- Pratinjau, unduh, dan tautan publik (D7 §3.3.10, §3.3.13) ----------
- `bacaUntukDikirim`: Isi berkas untuk GET /api/berkas/[id]. Tidak berhak dijawab 404 (bukan 403) supaya keberadaan berkas tidak bocor. Pratinjau: If-None-Match yang cocok dijawab 304 tanpa membaca isi (private, no-cache + ETag). Unduhan (?unduh=1) tidak pernah 304 dan tidak boleh disimpan cache peramban (private, no-store), jadi setiap unduhan dicatat UNDUH.
- `hashTokenBagi`: SHA-256 heksadesimal token tautan bagi (yang tersimpan hanya hash-nya).
- `tautanPublikBerlaku`: Baris tautan yang masih berlaku (belum dicabut, belum kedaluwarsa, berkasnya aktif dan isinya ada), atau null.
- `bacaTautanPublik`: Isi berkas untuk GET /b/[token] (tanpa sesi). Pembatasan folder/proyek tidak dinilai: tautan adalah izin eksplisit. Selalu attachment. Tidak menulis LogAktivitas; penghitung unduhan ada di baris tautan.
- `periksaTautanPublik`: Jawaban HEAD /b/[token]: status dan kepala yang sama dengan GET, tanpa membaca isi dan tanpa menaikkan penghitung unduhan (pengambil pratinjau tautan seperti WhatsApp sering mengirim HEAD lebih dulu).
- `buatTautanBagiBerkas`: Membuat tautan bagi publik (D7 §3.3.13): berkas aktif terlihat, aksi bagikan boleh, masa berlaku 1/7/30 hari (kosong = 7), tautan aktif kurang dari 10. Yang disimpan hanya hash token; token asli dikembalikan sekali dan tidak pernah masuk log.
- `buatTautanBagiBerkas > tautanId > terkunci`: baris berkas dikunci supaya permintaan serentak dihitung bergantian dan batas 10 tautan aktif tidak terlewati syarat dihapusPada/isiDihapusPada diulang di bawah kunci: berkas yang dibuang sesudah pemeriksaan awal tidak boleh mendapat tautan baru, karena tautan itu akan hidup lagi saat berkas dipulihkan
- `SaringBerkas`: ---------- Daftar, folder, pencarian (D7 §3.3.14, §3.6, §6.1) ----------
- `SaringBerkas > proyekId`: id proyek, atau null untuk berkas tanpa proyek; undefined = semua
- `SaringBerkas > tag`: REFERENSI ikut memuat tag null (dibaca REFERENSI)
- `SaringBerkas > perusahaanId`: lingkup satu perusahaan; null/undefined = gabungan
- `SaringBerkas > id`: satu berkas saja (?sorot=)
- `daftarBerkasTerlihat`: Daftar berkas yang terlihat beserta totalnya.
- `daftarFolderTerlihat`: Folder yang terlihat beserta jumlah berkas aktif terlihat di dalamnya. Folder tersembunyi tidak didaftar.
- `cariBerkas`: Pencarian nama berkas untuk /cari (paling banyak 10), memakai syarat terlihat yang sama dengan daftar.
- `ringkasPenyimpanan`: Penyimpanan terpakai: berkas yang isinya belum dihapus permanen (termasuk Sampah).
- `bacaIsiBerkas`: ---------- Pembantu untuk domain (D7 §3.3.14, DESAIN §3.1) ----------
- `bacaIsiBerkas`: Isi biner tanpa cek hak, hanya untuk penyaji cetak (gambar kop privat). null bila isi sudah dihapus permanen.
- `daftarBerkasAktifEntitas`: Berkas aktif satu entitas tanpa melihat hak pembaca (mis. syarat "minimal satu berkas HASIL" D6).
- `buangSatuBerkas`: Buang satu berkas aktif ke Sampah di transaksi pemanggil, cabut semua tautan aktifnya, dan catat BUANG. Tanpa cek hak (pemanggil yang memeriksa). false bila berkas tidak ada atau sudah tidak aktif.
- `buangLampiranEntitas`: Buang semua lampiran aktif satu entitas (opsional satu tag) dan cabut tautannya. Satu log BUANG bila ada yang dibuang. Dipakai domain baru saat entitasnya dihapus fisik; tidak dipakai untuk dokumen akuntansi lama.
- `buangLampiranEntitas`: folder log = folder kunci jenis (atau bawaannya), supaya catatan lampiran folder terbatas ikut tersembunyi
- `sinkronProyekLampiran`: Proyek lampiran mengikuti entitasnya (aktif dan Sampah). Dipanggil domain saat proyek entitas berubah.
- `rapikanPeranBoleh`: ---------- Pembantu aksi pengaturan berkas (dipakai src/lib/aksi/berkas.ts) ----------
- `rapikanPeranBoleh`: Peran boleh dari isian: SUPERADMIN/PEMILIK dibuang, selain PERAN_DAPAT_DIATUR ditolak, hasil unik dan terurut.
- `kodeFolderDariNama`: Kode folder buatan dari nama (D7 §3.3.17): huruf besar, selain A-Z0-9 jadi _, _ beruntun dirapikan, _ di tepi dibuang, maksimal 30, diawali huruf (selain itu diawali F_). Kode yang terlalu pendek untuk batasan basis data (minimal 2 karakter) juga diawali F_.
- `kodeFolderUnik`: Kode bebas bentrok: akhiran _2, _3, dst., tetap paling panjang 30.
- `bacaNamaFolder`: Nama folder dari isian: dipangkas, 1-40 karakter.

## src/lib/cetak/aset.ts

- `Font`: Aset cetak bawaan repo (D3 §1.5) dan validasi gambar sinkron (D3 §6.4). Hanya untuk server: membaca berkas dan memuat pdfkit. Folder src/aset-cetak ikut .next/standalone lewat outputFileTracingIncludes di next.config.ts; server standalone menjalankan process.chdir ke foldernya, jadi process.cwd() menunjuk ke tempat yang benar di next dev, next start standalone, dan skrip uji.
- `Font`: Varian Carlito: Regular, Bold, Italic, BoldItalic.
- `jalurFont`: Jalur absolut berkas font Carlito.
- `SLOT_TANPA_BAWAAN`: Slot yang tidak pernah punya aset bawaan: hanya dari unggahan privat (D3 §1.5, DESAIN.md G9).
- `namaBerkasSlot`: Nama berkas slot: KOP = kop.png, JUDUL_INVOICE = judul-invoice.png.
- `folderGaya`: Folder gaya: DPRO = dpro.
- `asetBawaan`: Gambar bawaan repo untuk gaya entitas dan slot, atau null bila tidak ada (mis. Bonanova tanpa kop, atau slot tanda tangan dan stempel). Gaya dan slot dicocokkan dengan enum, jadi masukan dari URL tidak bisa keluar folder. Hasil disimpan di memori: objek yang sama dipakai ulang, sehingga kanvas menanam gambarnya sekali per PDF.
- `PESAN_GAMBAR_TIDAK_SAH`: ---------- Validasi gambar sinkron (D3 §6.4) ----------
- `PESAN_GAMBAR_FORMAT`: PNG dengan kedalaman selain 8 bit, tRNS pada PNG abu-abu atau RGB, dan JPEG selain SOF0/SOF1/SOF2. Semuanya struktural sah, tetapi png-js/pdfkit merendernya salah tanpa galat (masker alfa rusak, piksel nol, warna kunci salah) atau pembaca PDF tidak mendukung DCTDecode-nya.
- `PESAN_GAMBAR_TERLALU_BESAR`: Resolusi melewati batas memori (lebar × tinggi atau data piksel mentah), walau ukuran berkasnya kecil.
- `PIKSEL_GAMBAR_MAKS`: Batas lebar × tinggi PNG (penyimpangan D3 §6.4): kop D'Pro 2480 × 415 masih jauh di bawahnya.
- `DATA_MENTAH_GAMBAR_MAKS`: Batas data piksel mentah PNG sesudah inflate, diperiksa SEBELUM inflate (penyimpangan D3 §6.4).
- `GambarTidakSah`: Galat validasi; `pesan` berisi teks untuk pengguna bila berbeda dari PESAN_GAMBAR_TIDAK_SAH.
- `crc32`: CRC-32 PNG (polinom 0xEDB88320). Ditulis sendiri supaya tidak bergantung pada zlib.crc32 (Node 22.2+).
- `ADAM7`: Adam7: [xMulai, yMulai, xLangkah, yLangkah]
- `periksaPng`: Memeriksa PNG tanpa melempar dari callback asinkron: tanda tangan, rantai chunk dan CRC, IHDR, PLTE untuk palet, inflate IDAT sinkron, panjang data per baris (termasuk Adam7), dan byte filter 0-4 di awal setiap baris. png-js mendekode piksel di callback zlib dan melempar di sana, sehingga galat yang lolos pemeriksaan ini mematikan proses.
- `periksaPng`: png-js menghitung bait per piksel sebagai pecahan untuk kedalaman \< 8 bit (palet ber-tRNS dan interlace rusak), membuang bait rendah 16 bit, dan membaca tRNS abu-abu/RGB dengan salah. Hanya 8 bit dan tRNS palet yang aman.
- `periksaJpeg`: JPEG: FF D8 di awal, segmen sampai SOF (C0-CF kecuali C4, C8, CC) untuk lebar dan tinggi, dan FF D9 ada. Hanya SOF0, SOF1, dan SOF2 yang diterima: lossless (SOF3) dan aritmetika (SOF9 ke atas) tidak didukung kebanyakan pembaca PDF.
- `dokumenUji`: Dokumen uji untuk openImage, dibuat sekali: konstruktor mengurai Carlito (±600 KB) lewat fontkit.
- `sudahDiperiksa`: Hasil validasi per objek. Aset bawaan (asetBawaan) adalah objek yang sama di setiap PDF, jadi tidak diperiksa ulang di setiap cetakan. Pemanggil tidak boleh mengubah isi Uint8Array sesudah diperiksa.
- `periksaGambar`: Validasi gambar yang akan digambar pdfkit, seluruhnya sinkron sehingga semua galat bisa ditangkap (D3 §6.4). JANGAN memvalidasi dengan menggambar di PDF uji: PNG rusak melempar dari callback zlib png-js dan mematikan proses. Galat apa pun menjadi Error dengan PESAN_GAMBAR_TIDAK_SAH, PESAN_GAMBAR_FORMAT, atau PESAN_GAMBAR_TERLALU_BESAR (ketiganya aman ditampilkan); alasan teknisnya ada di `cause`.
- `periksaGambar`: pemeriksaan akhir: pdfkit mengenali formatnya (sinkron; GIF, WebP, SVG ditolak di sini)

## src/lib/cetak/contoh.ts

- `Uang`: Data contoh cetak (D3 §1.6): angka uji generator D'Pro (spec/10 §4.3, contoh/\*.json milik pengguna) dan angka HKA (spec/02 §4). Dipakai pratinjau template dan uji tata letak. Bentuknya data D2 (uang string toFixed(2)) supaya melewati dariDataPenjualan yang sama dengan dokumen nyata. Murni data, tanpa basis data dan tanpa berkas.

  Data rekaan ditandai di docs/kode/dokumen-dan-cetak.md (bagian src/lib/cetak/contoh.ts): kwitansi dan invoice tulisan Nawasena, kwitansi SMARA, rincian baris HKA "Nawasena" dan "Evoked" (arsip HKA hanya memuat subtotalnya), serta rincian baris invoice tulisan DPRO 8.261.539.
- `tgl`: Siang WIB supaya tanggal kalender sama di zona mana pun.
- `ringkasan`: dpp = subtotal - diskon + fee, total = dpp + ppn, sisa = total - terbayar - retur (rumus D2).
- `INVOICE_DPRO`: ---------- D'Pro (spec/10 §4.3) ----------
- `INVOICE_DPRO`: contoh/invoice.json: total 73.166.600, management fee 10% 7.316.660, grand total 80.483.260.
- `PROPOSAL_DPRO`: contoh/proposal.json: 12 baris, total biaya langsung 159.515.000, diskon 890.000, grand total 158.625.000, add on 3.625.000.
- `PROPOSAL_DPRO > baris`: data asli: keterangan menulis 6 kali makan, freq 5 (jangan diperbaiki, spec/10 §4.3)
- `INVOICE_TULISAN_DPRO`: Invoice tulisan DPRO (contoh Azalia): 8.261.539. Rincian satu baris rekaan; angka dan pelanggan dari spec/10 §4.3.
- `KWITANSI_DPRO`: contoh/kw-dpro.json
- `KWITANSI_TAPUSSA`: contoh/kw-tapussa.json
- `KWITANSI_BONANOVA`: contoh/kw-bonanova.json: digunakan_untuk_2 menjadi baris baru di keperluan.
- `KWITANSI_SAHARA`: contoh/kw-sahara.json: dua item lampiran, total 531.000.
- `KWITANSI_NAWASENA`: Rekaan: kuitansi Nawasena (arsip hanya memuat contoh buatan admin dengan salah ketik nominal).
- `INVOICE_TULISAN_NAWASENA`: Rekaan: invoice tulisan Nawasena.
- `KWITANSI_SMARA`: Rekaan: kwitansi SMARA (template Kwitansi SMARA.docx tanpa contoh isi) dengan lampiran dua item.
- `HKA_STANDAR`: ---------- HKA (spec/02 §4) ----------
- `HKA_STANDAR`: Standar: qty 2 x 1.000.000 dengan diskon baris 10% (Produksia: harga 900.000), diskon dokumen 5%, PPN 11%.
- `HKA_NAWASENA`: Event "Nawasena", rinci: subtotal 65.500.000 (empat baris rekaan, sama dengan uji pustaka bersama), fee 10%, PPN 11%.
- `HKA_EVOKED`: Event "Evoked", ringkas: subtotal 18.135.000 (enam baris rekaan), fee 10%, PPN 0, terbayar 13.300.000, sisa 6.648.500.
- `DATA_CONTOH`: Data D2 contoh (uang string), urut menurut kegunaan.
- `dokumenContoh`: Dokumen contoh dalam model cetak netral (salinan baru tiap panggilan).
- `KWITANSI_CONTOH`: Kwitansi contoh per gaya entitas (dan SMARA untuk kwitansi polos).
- `EntitasContoh`: ---------- Identitas dan warna per entitas (spec/10 §1.1, §1.2, §6.2; preset kop D3 §3.1) ----------
- `IDENTITAS_CONTOH > DPRO`: namaBank "BANK CENTRAL ASIA" = penimpa kop preset DPRO (invoice mencetak nama bank panjang)
- `WARNA_CONTOH`: Warna preset kop (D3 §3.1 PRESET_KOP); yang tidak disebut preset memakai bawaan skema KopSurat.

## src/lib/cetak/dariDataPenjualan.ts

- `D`: Pemetaan data cetak penjualan D2 (uang berupa string toFixed(2)) ke model cetak netral D3 §3.2 (uang berupa Desimal). Satu-satu, tanpa hitung ulang: pembulatan tetap milik server. Hanya `import type` dari kontrak D2 (DESAIN.md L6), dan Decimal diambil dari klien Prisma versi peramban, jadi berkas ini tidak pernah memuat basis data. Tata letak hanya menerima hasil fungsi ini.
- `dariDataPenjualan > skemaTermin`: jumlahBruto = termasuk PPN (D3 §3.2)
- `dariDataPenjualan > lampiranItem`: rincian kwitansi gaya Sahara dan kwitansi polos: baris faktur atau pesanan terkait (D3 §3.2)

## src/lib/cetak/format.ts

- Pada `export { kepalaDisposisi } from "@/lib/tipeBerkas";`: Format angka, tanggal, nama berkas, dan teks untuk cetak (D3 §3.4). Fungsi murni tanpa basis data; Decimal dari klien Prisma versi peramban (kelasnya sama dengan Prisma.Decimal server), jadi aman untuk komponen klien.
- Pada `export { kepalaDisposisi } from "@/lib/tipeBerkas";`: Kepala Content-Disposition (D7 §3.3.10). Satu fungsi bersama dengan rute berkas (DESAIN F6), letaknya di tipeBerkas.ts.
- `desimalDokumen`: 2 bila ada satu nilai uang di dokumen yang punya sen bukan nol, selain itu 0. Satu dokumen memakai satu jumlah desimal.
- `formatAngka`: Angka dengan pemisah ribuan manual (tidak bergantung ICU): TITIK = 1.234,50; KOMA = 1,234.50. Dibulatkan half-up ke `jumlahDesimal` (nilai uang sudah 2 desimal). Negatif diawali "-".
- `formatAngka`: -0 (mis. -0,004 dibulatkan) ditulis tanpa tanda
- `formatRupiah`: Rupiah: awalan + formatAngka + akhiran; negatif "-Rp 90.000". Bonanova: { akhiran: ",-" } menjadi "Rp 500.000,-".
- `formatJumlah`: Kuantitas seperti %g: nol di belakang desimal dibuang, tanpa pemisah ribuan ("6", "1,5" TITIK, "1.5" KOMA).
- `BULAN`: ---------- Tanggal (zona ZONA_WAKTU lewat tanggalIso, nama bulan sendiri) ----------
- `formatTanggalPanjang`: "21 September 2026"
- `formatTanggalPendek`: "21/09/2026"
- `bulanRomawi`: Bulan romawi I-XII di zona tampilan.
- `rentangTanggalTeks`: Rentang tanggal untuk teks event: sama hari "21 September 2026"; sama bulan "27-30 Agustus 2026"; beda bulan "30 Agustus - 2 September 2026"; beda tahun "30 Desember 2026 - 2 Januari 2027". Urutan masukan dirapikan.
- `namaBerkasAman`: Nama berkas PDF: "{judulBerkas} {nomor}" dengan \ / : \* ? " \< > | diganti "-", karakter kendali dan format Unicode (pengatur arah teks, lebar nol) dibuang, spasi dirapikan, paling panjang 120 karakter, akhiran " (DRAF)" bila draf, lalu ".pdf". Dipakai rute cetak dan aksi simpan PDF supaya nama unduhan dan nama lampiran sama.
- `bersihkanTeks`: Teks siap gambar: NFC, \r\n dan \r jadi \n, \t jadi spasi, karakter kendali lain dibuang (kecuali \n). Bila `adaGlyph` diberikan (mesin cetak memeriksa cmap Carlito), karakter tanpa glyph diganti "?". Tanpa pemeriksa, karakter lain dibiarkan.

## src/lib/cetak/index.ts

- Pada `export { GalatCetak } from "@/lib/cetak/kop";`: Penyaji cetak dokumen penjualan (D3 §6.2): satu-satunya pintu dari data D2 ke PDF. Dipakai rute GET /cetak/[jenis]/[id] dan pratinjau contoh (P31), serta aksi simpan PDF D2 (P45). Tidak memeriksa hak lihat dokumen: pemanggil wajib memeriksa HAK_CETAK_PENJUALAN lebih dulu. Hak tanda-tangan-cetak.buat diperiksa di sini (D3 §3.3). Juga mengekspor mesin dan format untuk laporan keuangan proyek (D5).
- `terakhir`: Nilai terakhir sebuah kunci (pola isian tersembunyi "0" lalu kotak centang "1").
- `bacaOpsiCetak`: Baca opsi cetak dari query rute GET atau FormData aksi simpan PDF (D3 §6.2): `kop` (id kop), `ukuran` (A4, A5, A5L; kosong = template), `ttd` (nilai terakhir: 1/on/true atau 0/false), `tampilan` (rinci/ringkas). Nilai yang tidak dikenal menjadi GalatCetak 400.
- `nilaiUang`: Semua nilai uang dokumen, untuk jumlah desimal cetak (desimalDokumen, D3 §3.4).
- `renderPdfDokumenPenjualan`: Pilih kop dan template, siapkan identitas, tema, dan aset, lalu render PDF (D3 §3.1, §3.3). Tanda tangan dan stempel hanya diminta bila `ttd` (atau template.tandaTanganBawaan saat ttd kosong) DAN pengguna memegang tanda-tangan-cetak.buat; tata letak sendiri menolak draf dan kop tanpa gambarnya. `HasilPdf.tandaTangan` = gambar tanda tangan atau stempel benar-benar tergambar. Galat: GalatCetak (kop atau perusahaan tidak cocok) dan GalatIsiTerlaluTinggi (isi tidak muat); keduanya aman ditampilkan.
- `renderPdfDokumenPenjualan`: Rekening ikut perusahaan penerbit (dan penimpa kopnya). Bila nomornya belum diisi, slot rekening yang biasa dipakai penimpa infoBank menampilkan peringatan supaya dokumen tidak terkirim tanpa rekening; rekening tidak pernah dikarang.

## src/lib/cetak/kop.ts

- `KlienDb`: Kop surat dan template cetak (D3 §3.1, §3.5): pemilihan kop, template, tata letak, ukuran, gaya angka, judul, dan tampilan event; identitas cetak (kop menimpa Perusahaan); pemuatan aset gambar (unggahan privat Berkas dulu, lalu aset bawaan repo); preset kop D'Pro; dan batas unggahan aset kop. Hanya untuk server (membaca basis data dan berkas). Tata letak tidak pernah memanggil berkas ini; penyaji (src/lib/cetak/index.ts) yang menyiapkan masukannya.
- `JENIS_DOKUMEN_CETAK`: ---------- Tabel aturan (D3 §3.1) ----------
- `JENIS_DOKUMEN_CETAK`: Jenis data D2 ke enum template.
- `UKURAN_SAH`: Ukuran sah per tata letak; elemen pertama = bawaan.
- `GAYA_ANGKA_BAWAAN`: Semua tata letak memakai titik ("Rp 80.483.260") sesuai keputusan P-29; koma tetap bisa dipilih per template.
- `judulBerkasCetak`: Judul berkas unduhan per jenis (D3 §3.1 tabel judul).
- `tataLetakHka`: Tata letak HKA (dokumen mode event bertata letak ini memakai tampilan event bertema kop).
- `galatTemplate`: Pesan galat untuk satu baris template (D3 §3.5), atau null bila sah. Dipakai aksi simpan template (P31) dan pengaman pemilihan template.
- `IsianTemplate`: ---------- Preset kop (D3 §3.1) ----------
- `KW`: Kwitansi: tanda tangan hanya bila dicentang (perilaku bot, spec/10 §9.1 no. 11).
- `PRESET_KOP`: Preset kop per entitas D'Pro. Identitas, rekening, dan penanda tangan TIDAK disalin (sudah di Perusahaan, D1 §2.5); preset hanya mengisi gaya, warna, kolom khusus kop, dan template. DPRO mengisi penimpa namaBank supaya invoice mencetak nama bank panjang seperti Figma tanpa mengubah data perusahaan.
- `PRESET_PERUSAHAAN`: Usulan preset untuk perusahaan standar D1 (formulir buat kop).
- `KopCetak`: Kop untuk dicetak: baris KopSurat, atau kop polos virtual (id null) bila perusahaan belum punya kop.
- `kopPolos`: Kop polos virtual (D3 §3.1 langkah 1.5): identitas Perusahaan saja, warna bawaan skema, tata letak standar.
- `GalatCetak`: Galat cetak yang aman ditampilkan, dengan status HTTP untuk rute cetak (D3 §6.2). Diekspor ulang src/lib/cetak.
- `pilihKop`: Kop untuk satu dokumen (D3 §3.1 langkah 1): `kopId` pilihan (wajib milik perusahaan dokumen dan belum dihapus, selain itu GalatCetak 400), kop dokumen (dilewati diam-diam bila dihapus atau beda perusahaan), kop bawaan perusahaan (diubahPada terbaru bila lebih dari satu), kop pertama urut nama, lalu kop polos virtual.
- `PilihanCetak > template`: baris TemplateCetak, atau bawaan kop (tata letak umum, A4) bila tidak ada
- `PilihanCetak > tampilanEvent`: tampilan event HKA (penawaran dan faktur mode event bertata letak HKA_\*); null = tata letak biasa
- `pilihKopDanTemplate`: Pilih kop, template, tata letak, ukuran, tampilan event, gaya angka, dan judul (D3 §3.1 langkah 1, 3-8). Template yang tidak sah lagi (tata letak tidak cocok jenis, atau kwitansi entitas tanpa gaya entitas) jatuh ke tata letak umum kop dengan peringatan di perekam, bukan galat.
- `KOLOM_PENIMPA`: ---------- Identitas dan tema ----------
- `identitasCetak`: Identitas cetak (D3 §3.1 langkah 2): setiap kolom penimpa kop, bila kosong kolom Perusahaan bernama sama. nama = Perusahaan.nama; namaLegal dan judulMerek kosong = nama. singkatanBank, namaKontak, teleponKontak dibiarkan null bila kosong (tata letak memakai namaBank, penandaTangan, telepon sebagai cadangan).
- `temaKop`: Warna dan tampilan tema dari kop (tanpa gaya angka, desimal, dan aset yang diisi penyaji).
- `SLOT_TATA_LETAK`: Slot gambar dekorasi yang dipakai tiap tata letak (tanda tangan dan stempel ditambah penyaji bila boleh).
- `SLOT_PRIVAT`: Slot tanpa aset bawaan repo: hanya unggahan privat (tidak pernah disalin dari generator D'Pro).
- `muatAsetKop`: Aset gambar kop untuk slot yang diminta (D3 §3.1 langkah 10): AsetKopSurat yang berkasnya aktif, isinya masih ada, dan terlampir ke kop ini lebih dulu; bila tidak ada atau gagal pemeriksaan, aset bawaan repo menurut gaya entitas (kecuali TANDA_TANGAN dan STEMPEL). Aset unggahan yang gagal diperiksa dilewati dengan peringatan di perekam, jadi gambar rusak tidak pernah sampai ke pdfkit.
- `BATAS_UKURAN_ASET_KOP`: Batas ukuran berkas aset kop (D3 §3.5).
- `SISI_ASET_KOP_MAKS`: Batas sisi aset kop dari kepala berkas, diperiksa SEBELUM periksaGambar mengurai seluruh piksel (kontrak P30).
- `sisiDariKepala`: Lebar dan tinggi dari kepala PNG (IHDR) atau JPEG (SOF) tanpa mengurai piksel; null bila tidak terbaca.
- `periksaAsetKop`: Pemeriksaan aset kop sebelum disimpan atau dipakai: ada isinya, paling besar 2 MB, PNG atau JPEG dari tanda tangannya, sisi 16 sampai 6000 piksel menurut kepala berkas, lalu periksaGambar. Semua galat berupa Error yang pesannya aman ditampilkan (pesan periksaGambar diteruskan apa adanya, kontrak P09).
- `LABEL_SLOT_ASET`: Label slot gambar kop (halaman Kop & Template dan log).

## src/lib/cetak/mesin/kanvas.ts

- Pada `export type { Font };`: KanvasCetak (D3 §3.10): pembungkus pdfkit untuk tata letak setia. Semua koordinat dalam pt dari tepi kiri atas kertas. pdfkit tidak pernah dibiarkan menambah halaman atau membungkus teks sendiri: kanvas memecah baris dengan pengukur pdfkit (widthOfString), menggambar per potongan dengan lineBreak: false, dan memutuskan pindah halaman lewat pastikanRuang. Gambar hanya yang lolos periksaGambar (sekali per objek), atau berkas di src/aset-cetak.
- `Segmen`: Segmen teks. `ukuran` (pt) opsional: tanpa ukuran, segmen memakai OpsiTeks.ukuran. Tinggi baris tetap dari OpsiTeks.ukuran, jadi ukuran segmen dimaksudkan lebih kecil atau sama (mis. deskripsi di bawah nama); segmen yang lebih besar bisa menyentuh baris di atasnya. Baris dengan ukuran campuran diluruskan pada garis dasar yang sama.
- `BarisTeksCetak`: Bentuk BarisTeks D2 (src/lib/teksBerbutir.ts, P20); ditulis struktural supaya mesin tidak bergantung pada D2.
- `OpsiTeks > y`: Tanpa y: digambar di kursor dan kursor turun setinggi teks. Dengan y: kursor tidak berubah.
- `OpsiTeks > tinggiBaris`: Angka = kelipatan spasi tunggal (1,3 = spasi 1,3 Word); { pasti } = tinggi baris dalam pt. Bawaan 1.
- `OpsiTeks > jarakHuruf`: Jarak antarhuruf dalam pt.
- `OpsiTeks > rentang`: Hanya baris hasil pemecahan dengan indeks dari \<= i \< sampai yang digambar; baris `dari` diletakkan di y (atau di kursor). Dipakai gambarTabel untuk memecah baris tabel yang lebih tinggi dari satu halaman. Diabaikan oleh ukur.
- `GalatIsiTerlaluTinggi`: Isi yang tetap tidak muat walau sudah di halaman kosong (mis. satu baris teks atau gambar yang lebih tinggi dari area halaman). Pesannya aman ditampilkan ke pengguna; pemanggil (rute cetak, aksi simpan PDF) menangkapnya.
- `Perekam > teks`: `potongan` hanya terisi pada baris yang memuat segmen berukuran lain dari `ukuran` (fitur ukuran per segmen).
- `SKALA_KERTAS`: Skala desain D'Pro: 1 untuk A4 dan A5 landscape, 1748/2480 untuk A5 potret (D3 §3.6).
- `GayaGaris`: Garis. `pola` = [panjang garis, jarak] dalam pt, mengalahkan pola bawaan `gaya` yang sebanding tebal (dipakai bila desain menetapkan pola tetap, mis. titik 0,5/1,5 pt dan putus 3/1,5 pt di kwitansi D3 §3.7).
- `Potongan`: Potongan teks satu font dan satu ukuran di dalam satu baris.
- `KanvasCetak > simpananLebar`: simpanan lebarTeks, kunci `${font}|${ukuran}|${jarakHuruf}|${teks}`
- `KanvasCetak > skala`: Skala bawaan untuk px() dan ukuranHuruf() bila argumen s tidak diberikan (tata letak A5 potret: 1748/2480).
- `KanvasCetak`: pdfkit tidak menyimpan font di kunci nama terdaftar bila font bernama sama sudah ada (Regular dari opsi `font`), sehingga setiap font("R") membuka dan mengurai TTF lagi. Simpan sendiri supaya font() memakai cache.
- `KanvasCetak > px`: Piksel frame desain (lebar 2480 = 210 mm) ke pt: mm = px × 210 / 2480 × s.
- `KanvasCetak > ukuranHuruf`: Ukuran huruf dari piksel frame: round(px × 0,24003 × s × 2) / 2.
- `KanvasCetak > halamanBaru`: Halaman baru dengan lapisan belakang (digambar sekarang) dan depan (digambar saat selesai, per halaman).
- `KanvasCetak > aturArea`: Area isi dalam pt dari tepi kertas; berlaku untuk halaman ini dan halaman lanjutan. Kursor ke atas area.
- `KanvasCetak > sisa`: Tinggi tersisa di area isi halaman ini.
- `KanvasCetak > pastikanRuang`: Pindah ke halaman lanjutan (kertas dan lapisan sama) bila sisa() \< tinggi. Mengembalikan true bila halaman ditambah. Halaman yang masih kosong tidak ditambah lagi walau isinya lebih tinggi dari satu halaman: tanpa `ketat` hanya peringatan dicatat, dengan `ketat` dilempar GalatIsiTerlaluTinggi supaya isi tidak terpotong diam-diam.
- `KanvasCetak > halamanKosong`: Kursor masih di atas area isi (belum ada isi yang mengalir di halaman ini).
- `KanvasCetak`: Tinggi area isi satu halaman penuh.
- `KanvasCetak > lanjutHalaman`: Pindah ke halaman lanjutan dengan kertas dan lapisan halaman ini.
- `KanvasCetak > adaGlyph`: Pemeriksa glyph per font dengan simpanan per titik kode (pencarian cmap fontkit mahal bila diulang per huruf).
- `KanvasCetak > lebarTeks`: Lebar teks per (font, ukuran, jarak huruf, teks). Pemecah baris mengukur kata yang sama berulang kali (catatan orkestrator sesudah perbaikan P30), jadi lebar potongan sampai 64 karakter disimpan per kanvas. Lebar hanya bergantung pada keempat kunci itu; penggambar selalu memanggil aturFont sendiri sebelum doc.text.
- `KanvasCetak > potongSegmen`: Teks atau segmen dibersihkan (bersihkanTeks dengan glyph Carlito font masing-masing) dan dipecah per font.
- `KanvasCetak > potongSegmen > ukuran`: ukuran segmen yang bukan angka positif diabaikan (jatuh ke ukuran dasar), supaya pdfkit tidak menerima NaN
- `KanvasCetak > susunBaris`: Pemecah baris: paragraf per "\n", kata dipisah spasi, kata yang lebih lebar dari baris dipotong per huruf.
- `KanvasCetak > susunBaris > paragraf`: paragraf berisi deret token (kata atau spasi), dengan kata yang boleh melintasi beberapa segmen
- `KanvasCetak > susunBaris > pertama`: indenPertama berlaku untuk baris pertama setiap paragraf, seperti inden baris pertama Word
- `KanvasCetak > susunBaris`: satu kata lebih lebar dari baris: potong per huruf
- `KanvasCetak > susunBaris`: paragraf kosong atau hanya spasi tetap satu baris kosong (jarak antarparagraf dari Word atau textarea)
- `KanvasCetak > susunBaris`: teks kosong sama sekali: nol baris
- `KanvasCetak > ukur`: Ukuran teks bila digambar dengan opsi ini (tanpa menggambar).
- `KanvasCetak > teks`: Menggambar teks dan mengembalikan tingginya. Tidak pernah memicu halaman baru.
- `KanvasCetak > gambarBaris > geser`: segmen berukuran lain diluruskan pada garis dasar potongan berukuran dasar; ukuran dasar tidak bergeser
- `KanvasCetak > gabungUkuran`: Potongan berurutan berukuran sama digabung (untuk perekam).
- `KanvasCetak > butir`: Teks berbutir D2: butir inden 3 mm dengan "•", sub-butir inden 8 mm dengan "▪" (Carlito tidak punya "■").
- `KanvasCetak > teksBerbutir`: Menggambar teks berbutir, mengembalikan tinggi. Tanpa y: dimulai di kursor dan kursor turun.
- `KanvasCetak > teksBerbutir > ke`: indeks baris dihitung lintas butir; penanda hanya digambar bersama baris pertama butirnya
- `KanvasCetak > teksMuat`: Teks yang harus muat di kotak: ukuran diturunkan 0,5 pt sampai paling banyak `baris` baris dan setinggi kotak, tidak di bawah ukuranMin. Bila tetap tidak muat, baris berlebih dibuang dan diakhiri "…" (peringatan dicatat). Isi diletakkan di tengah kotak secara vertikal.
- `KanvasCetak > lingkaran`: Lingkaran berisi warna (ikon sosial tata letak HKA).
- `KanvasCetak > bentuk`: Bidang tertutup berisi warna dari deret langkah: `ke` memulai, `garis` menarik garis lurus, `kurva` menarik kurva Bezier kubik [kontrol1 x, y, kontrol2 x, y, ujung x, y]. Dipakai gelombang kaki tata letak HKA.
- `KanvasCetak > gambar`: Gambar PNG/JPEG. Uint8Array harus lolos periksaGambar (diperiksa sekali per objek di sini juga); string harus jalur di dalam src/aset-cetak. Objek yang sama ditanam sekali per PDF walau digambar di banyak halaman. Ukuran: w saja atau h saja menjaga rasio; w dan h meregang; muat [w, h] memasukkan gambar ke kotak dengan rasio tetap, diratakan `rata` (bawaan tengah) secara mendatar dan di tengah secara tegak.
- `KanvasCetak > bukaGambar`: Gambar terbuka (periksaGambar sekali per objek), dipakai ulang di setiap halaman.
- `KanvasCetak > ukuranGambar`: Lebar dan tinggi piksel gambar seperti yang akan digambar `gambar` (sisi ditukar bila orientasi EXIF JPEG lebih dari 4), tanpa menggambar. Dipakai tata letak untuk menyisakan ruang yang sama persis dengan gambarnya.
- `KanvasCetak > stempelStatus`: Teks diagonal (mis. DRAF) di tengah setiap halaman sebagai lapisan paling depan (D3 §3.3).
- `KanvasCetak > gambarStempel`: sudut negatif di sistem koordinat pdfkit (y ke bawah) = naik dari kiri bawah ke kanan atas
- `KanvasCetak > selesai`: Menggambar lapisan depan dan stempel setiap halaman, menutup dokumen, dan mengembalikan isi PDF.

## src/lib/cetak/mesin/tabel.ts

- `SelTabel`: Tabel di atas KanvasCetak (D3 §3.10): sel gabung (span), latar, garis per sel, perataan mendatar dan tegak, sel uang "Rp" kiri dan angka kanan (pola tab_cell generator D'Pro), zebra, baris total, dan kepala yang diulang di setiap halaman. Baris tidak pernah terpotong: bila tidak muat di sisa halaman, seluruh baris pindah ke halaman berikutnya. Jalan terakhir (tinjauan P09 temuan 3): baris yang lebih tinggi dari satu halaman penuh dipecah per baris teks di setiap sel, dan sel yang isinya sudah habis kosong di lanjutannya. Bila satu baris teks pun tidak muat di halaman kosong, GalatIsiTerlaluTinggi dilempar. Satuan pt. Kursor kanvas berada di bawah tabel setelah selesai.
- `SelTabel > span`: Jumlah kolom yang digabung, bawaan 1.
- `SelTabel > garis`: undefined = garisBawaan tabel; null = tanpa garis.
- `SelTabel > pad`: [atas, kanan, bawah, kiri] dalam pt, bawaan [2, 3, 2, 3].
- `SelTabel > rpKiri`: "Rp" rata kiri dan isi (angka) rata kanan di sel yang sama.
- `SelTabel > tinggiBaris`: Tinggi baris teks, diteruskan ke OpsiTeks.
- `DefTabel > kolom`: Lebar tiap kolom dalam pt.
- `DefTabel > ulangKepala`: Ulang kepala di halaman lanjutan, bawaan true.
- `DefTabel > zebra`: Latar baris data ganjil (kedua, keempat, ...) yang selnya tidak berlatar.
- `DefTabel > barisTotal`: Baris terakhir dianggap baris total: latar untuk sel tanpa latar dan garis atas setebal garisAtas selebar tabel.
- `gambarBaris`: Menggambar baris di kursor. Tanpa `potongan`: seluruh baris setinggi b.tinggi. Dengan `potongan`: sepotong baris yang dipecah, setinggi `tinggi`, dan sel ke-i hanya menggambar baris teks rentang[i] dengan perataan atas.
- `tinggiBarisSel`: Tinggi satu baris teks sel (semua baris teks satu sel setinggi sama).
- `gambarBarisTerpecah`: Baris yang lebih tinggi dari satu halaman penuh: digambar sepotong demi sepotong mulai di kursor. Tiap potongan memuat sebanyak mungkin baris teks utuh per sel di sisa halaman (pad atas dan bawah sel diulang), lalu pindah halaman dan mengulang kepala. Potongan terakhir setinggi sisa isi terpanjang.
- `gambarBarisTerpecah > baruPindah`: true sesudah pindah halaman (dan kepala diulang). Bila tetap tidak ada kemajuan, pindah lagi tidak akan membantu: kepala ditambah satu baris teks lebih tinggi dari area halaman (tinjauan P11 butir 3).
- `gambarBarisTerpecah > gayaPotongan`: garis atas baris total hanya di potongan pertama; latarnya tetap di lanjutan
- `gambarTabel`: Menggambar tabel mulai di kursor kanvas, pindah halaman bila perlu, lalu kursor diletakkan di bawah tabel.
- `gambarTabel > ruangPenuh`: baris yang tidak muat di halaman penuh (sesudah kepala yang diulang) dipecah; tinggi awalnya = satu baris teks
- `gambarTabel`: kepala tidak boleh sendirian di dasar halaman: kepala dan baris pertama dipindah bersama

## src/lib/cetak/tataLetak/blok.ts

- `MasukanTataLetak`: Blok bersama tata letak cetak (D3 §3.10) di atas KanvasCetak: masukan tata letak, dekorasi gambar per slot, aliran teks yang pindah halaman per baris, teks berbutir, format uang per tema, baris tagihan termin, dan pemecah baris untuk isian kwitansi. Tata letak tidak pernah membaca basis data: semua masukan datang lewat MasukanTataLetak.
- `MasukanTataLetak`: Satu permintaan render untuk fungsi tata letak (dispatcher renderDokumen milik P30 menyusunnya).
- `MasukanTataLetak > judul`: judul hasil D3 §3.1 langkah 8: dok.judul ?? template.judul ?? judul bawaan jenis
- `MasukanTataLetak > tandaTangan`: Tanda tangan diminta dan pengguna berhak (D3 §3.3 butir a dan c). Draf dan aset TANDA_TANGAN kosong diperiksa tata letak sendiri (tandaTanganDipakai), jadi gambar tidak pernah dibubuhkan di draf.
- `MasukanTataLetak > stempel`: Teks stempel diagonal untuk dokumen bukan draf (mis. "CONTOH" di pratinjau template); kosong = tanpa stempel. Dokumen draf selalu berstempel "DRAF" dan nilai ini diabaikan (stempel draf tidak bisa dimatikan).
- `tandaTanganDipakai`: Gambar tanda tangan yang benar-benar dibubuhkan: diminta, bukan draf, dan kop punya asetnya.
- `buatKanvas`: Kanvas baru dengan metadata, skala desain kertas, dan stempel draf.
- `petaAsetBawaan`: Peta aset bawaan repo untuk satu gaya entitas (tanpa TANDA_TANGAN dan STEMPEL, yang hanya dari unggahan).
- `gambarSlot`: Menggambar aset slot bila ada; mengembalikan ukuran tergambar atau null.
- `tinggiGambarSlot`: Tinggi gambar slot bila digambar selebar w (rasio asli, orientasi EXIF sama dengan `gambar`), tanpa menggambar. null bila slot tanpa gambar; pemanggil memilih gambar atau teks dengan syarat yang sama (hasil !== null).
- `persen`: Persen tanpa nol di belakang: 11.00 jadi "11", 2.5 jadi "2,5" (TITIK).
- `hurufJudul`: Huruf besar di awal tiap kata ("TAGIHAN TERMIN" jadi "Tagihan Termin").
- `judulSama`: Judul sama dengan judul bawaan gambar (tanpa beda huruf besar), D3 §3.1 "Judul gambar".
- `satuBaris`: Kolom satu baris di cetak (nama pelanggan, event, tanggal event): baris baru dan spasi di sekitarnya dirapikan menjadi satu spasi, supaya data dari luar formulir tidak mendorong blok atas melewati tabel dan kaki.
- `kotaTanggal`: "{kota}, {tanggal panjang}", tanpa kota bila kosong.
- `isiTokenRekening`: Token rekening identitas; token kosong dibuang beserta spasi gandanya (D3 §3.7 blok bawah).
- `berbutir`: Teks berbutir D2 dalam bentuk mesin.
- `isiUraian`: Isi sel uraian: nama, lalu deskripsi berbutir di bawahnya bila ada.
- `barisDicetak`: Baris yang dicetak. Tagihan termin tanpa baris dari D2: satu baris dibangun dari konteksTermin (D3 §3.2), dengan deskripsi butir posisi termin di kontrak.
- `barisDicetak > deskripsi`: null: pengguna tanpa hak lihat uang muka dan penerimaan (dataCetakUntukPengguna)
- `syaratDicetak`: Syarat pembayaran untuk cetak: penawaran bertermin mendapat "Skema pembayaran:" dan satu butir per termin (D3 §3.2), tanpa mengubah data dokumen.
- `teksUangMukaDipotong`: Daftar uang muka yang dipotong faktur (D3 §3.2).
- `jarak`: Turunkan kursor sejauh `tinggi` pt (jarak antarblok); tidak memicu halaman baru.
- `ruangUtuh`: Blok yang tidak boleh terpotong (blok tanda tangan, kotak Nb): pindah halaman bila tidak muat di sisa halaman. Bila tetap tidak muat di halaman kosong, GalatIsiTerlaluTinggi dilempar supaya isi tidak menimpa kaki diam-diam.
- `alirTeks`: Teks mengalir di kursor dan pindah halaman per baris bila tidak muat. Satu baris yang lebih tinggi dari area halaman kosong melempar GalatIsiTerlaluTinggi.
- `alirBerbutir`: Teks berbutir mengalir: tiap butir dijaga utuh bila muat, butir yang lebih tinggi dari sisa dipecah per baris.
- `prefiksTerpanjang`: Prefiks terpanjang (dalam titik kode) yang lolos `muat`; paling sedikit `minimal` titik kode. Pencarian biner.
- `pecahBaris`: Pecah teks menjadi baris selebar `lebar` dengan pengukur kanvas (kata utuh; kata yang lebih lebar dari baris dipotong per huruf dengan pencarian biner). "\n" memaksa baris baru. Dipakai isian kwitansi yang barisnya punya posisi tetap. `batas` menghentikan pemecahan begitu baris melebihi jumlah itu (hasil berisi batas + 1 baris), jadi teks sangat panjang tidak diukur seluruhnya. Satu huruf yang lebih lebar dari kolom tetap dijadikan satu baris (selalu maju), dengan peringatan.
- `pecahBaris > muat`: diukur sebagai satu baris (lebar tak terbatas), lalu dibandingkan dengan lebar kolom
- `pecahBaris`: paragraf kosong di ujung teks tidak menambah baris, jadi dibuang sebelum dipecah
- `pecahBaris > huruf`: kata yang lebih lebar dari satu baris dipotong per huruf (titik kode, jadi pasangan surrogate tidak terbelah)
- `pecahBaris`: Baris kosong di ujung hanya dibuang bila pemecahan selesai. Bila berhenti karena batas, sisa teks sesudah baris kosong itu belum masuk hasil, jadi panjang hasil harus tetap melebihi batas supaya pemanggil memotong dengan "…".
- `isiSlotBaris`: Isi teks ke sejumlah slot baris berposisi tetap: ukuran turun 0,5 pt sampai `ukuranMin`; bila tetap lebih banyak dari slot, baris terakhir dipotong dengan "…" dan peringatan "teks terpotong" dicatat (D3 §3.7). `slot` boleh fungsi ukuran huruf (jumlah baris yang muat di tinggi tertentu). Pemotongan mulai dari baris slot terakhir (yang sudah muat) ditambah baris sesudahnya, jadi kerjanya tidak bergantung pada panjang teks.
- `teksKotak`: Satu baris teks di tengah kotak secara tegak: ukuran turun sampai `ukuranMin`, lalu dipotong per huruf dengan "…" dan peringatan "teks terpotong" (nomor, nominal, judul kwitansi). Kata panjang tanpa spasi tetap terbaca awalnya.

## src/lib/cetak/tataLetak/dproInvoice.ts

- `DPRO_INVOICE`: Invoice bertabel D'Pro A4, A5, dan A5 landscape (D3 §3.6, spec/10 §5.1), setia dengan build_invoice di dpro-docgen/dpro_docs.py. Koordinat dalam piksel frame Figma lebar 2480; A5 potret = desain A4 dikali skala 1748/2480 (k.skala). Jarak "pt" yang di generator ditulis langsung dalam pt (mis. after=2) tidak diskalakan, sama dengan generator. Baris Discount, PPN, Uang Muka, Pembayaran Diterima, Retur, dan Sisa Tagihan hanya muncul bila nilainya bukan nol, jadi data contoh menghasilkan tiga baris ringkasan Figma.
- `TINGGI_TTD_MM`: Tinggi gambar tanda tangan: 26,46 mm × skala (A4/A5) atau 14,11 mm (A5 landscape), rasio dijaga.
- `lapisanDpro`: Dekorasi D'Pro per halaman: watermark di belakang, kop dan kaki di depan (selebar kertas, menempel tepi).
- `judulInvoice`: Judul invoice di (x, y) selebar `lebar`, tanpa menggerakkan kursor: gambar JUDUL_INVOICE (lebar 327 px, tengah) bila judulnya INVOICE dan gambarnya ada; selain itu teks Carlito Bold warnaUtama 18 pt × skala, jarak huruf 1 pt.
- `labelNomorInvoice`: Label nomor: "Invoice No." bila judulnya INVOICE, selain itu "No. {judul huruf judul}" (D3 §3.6 butir 2).
- `renderDproInvoice`:

  1. Judul terpisah (A4/A5), jarak bawah 62 px
- `renderDproInvoice`:

  2. ISSUED TO | (judul A5L) | nomor dan tanggal
- `renderDproInvoice > hTengah`: A5L: judul di kolom tengah, rata tengah secara tegak (cell_style bawaan generator)
- `renderDproInvoice`: 4-5. Tabel rincian dan ringkasan
- `renderDproInvoice`:

  6. Terbilang dari total, label dan isi tidak dipisah halaman
- `renderDproInvoice`:

  7. Blok bawah tak terpotong: metode pembayaran | salam, tanda tangan, nama
- `renderDproInvoice > catatan`:

  8. Catatan tambahan di bawah blok (tidak ada di Figma; hanya bila diisi)

## src/lib/cetak/tataLetak/dproProposal.ts

- `DPRO_PROPOSAL`: Proposal pengajuan anggaran D'Pro A4 dua halaman (D3 §3.6, spec/10 §5.2), setia dengan build_proposal di dpro-docgen/dpro_docs.py. Halaman 1: nomor, tanggal, tujuan, event, pembuka, tabel anggaran 9 kolom dengan baris total, dan tabel Diajukan/Disetujui. Halaman 2 (selalu halaman baru): penutup, salam dan tanda tangan, kotak Nb. MANAGEMENT FEE, PPN, syarat pembayaran, dan catatan hanya muncul bila diisi, jadi data contoh sama dengan Figma.
- `renderDproProposal > mA4`: proposal hanya A4 (UKURAN_SAH); ukuran lain tetap digambar A4
- `renderDproProposal`: Diajukan Oleh | Disetujui Oleh, tepat di bawah tabel, tidak terpotong
- `renderDproProposal`: tanda tangan setinggi paling banyak ruang ini, rasio dijaga
- `renderDproProposal > tambahan`: Tambahan di luar Figma, hanya bila diisi: syarat pembayaran (dengan skema termin) dan catatan
- `kotakNb`: Kotak Nb (satu sel bergaris, rata kiri): kontak dan rekening dengan nomor gantung.

## src/lib/cetak/tataLetak/hkaBermerek.ts

- `GARIS_TABEL`: Tata letak bermerek HKA (branded, spec/02 §12): kepala tengah, judul dengan tabel meta bergaris bawah, KEPADA dan PEMBAYARAN KE dua kolom, tabel item berkepala aksen, TOTAL TAGIHAN, catatan bank, rekening, syarat, catatan, tanda tangan, dan kaki bergelombang. Judul memakai warnaUtama kop (HKA tetap #1f3550, sama dengan bawaan kop generik).
- `renderHkaBermerek`: Judul (kiri) dan meta (kanan 27 + 50 mm), garis bawah navy 1,4 pt
- `renderHkaBermerek`: KEPADA | PEMBAYARAN KE
- `renderHkaBermerek > grid`: Tabel item: kepala aksen, grid 0,6 pt
- `renderHkaBermerek > r`: TOTAL TAGIHAN rata kanan (42 + 46 mm)
- `renderHkaBermerek`: Catatan bank, rekening, syarat

## src/lib/cetak/tataLetak/hkaEvent.ts

- `GRID`: Tampilan event HKA (spec/02 §16, D3 §3.8) untuk penawaran dan faktur mode event bertata letak HKA_\*: rinci (satu halaman detail dengan terbilang, metode pembayaran, stempel, tanda tangan), ringkas (faktur: halaman ringkas paket lalu halaman RAB; penawaran: halaman RAB saja). Tata letak kop hanya menentukan warna, kepala tengah, dan kaki: kaki bergelombang hanya bila kop bermerek atau surat dan punya ikon sosial atau alamat kaki.
- `stempelDipakai`: Stempel/e-meterai: hanya faktur bukan draf, dengan izin dan permintaan yang sama dengan tanda tangan (D3 §3.3).
- `tabelEvent`: Tabel event (event_table): baris judul bagian setiap kali bagian berganti. RAB memakai kepala huruf besar.
- `totalEvent`: Tabel total event (totals_table): GRAND TOTAL, lalu Total Terbayar dan Sisa Tagihan faktur bila sudah dibayar.
- `barisRekening`: Baris rekening event (bank_lines): baris berisi 6 digit atau lebih dicetak tebal ukuran + 2.
- `ttdEvent`: Tanda tangan event (signature_col): salam tebal, nama penerbit huruf besar (bila diminta), gambar 22 mm atau ruang 18 mm, nama bergaris bawah tebal, jabatan. Mengembalikan tingginya; `gambar` false hanya mengukur.
- `blokTtdEvent`: Tanda tangan event di kolom (kiri atau kanan) yang tidak terpotong.
- `bagianButir`: Judul bagian dan butir (SYARAT PEMBAYARAN, CATATAN).
- `rinci`: Tampilan rinci (detail_story).
- `rinci`: Blok bawah tiga kolom 38% | 20% | 42%, tidak terpotong
- `rinci`: syarat juga untuk penawaran supaya skema termin tercetak (D3 §3.8, menutup celah HKA spec/02 §7.7)
- `rab`: Halaman RAB (rab_story). `lampiran` false = penawaran ringkas (RAB saja, dengan baris nomor dan syarat).
- `ringkas`: Halaman ringkas faktur (summary_story), lalu halaman RAB.
- `ringkas > paket`: Tabel ringkas paket
- `ringkas`: Termasuk (kiri) | jatuh tempo dan rekening (kanan)
- `renderHkaEvent`: Tampilan event HKA. `tataLetakKop` = tata letak HKA template (menentukan kaki bergelombang). Penawaran ringkas hanya halaman RAB; faktur ringkas halaman ringkas lalu RAB; rinci satu tampilan detail.

## src/lib/cetak/tataLetak/hkaMinimal.ts

- `renderHkaMinimal`: Tata letak minimal HKA (spec/02 §14): monokrom warna aksen kop, logo kiri dan merek kanan, judul berspasi huruf besar, meta KEPADA/TANGGAL, tabel URAIAN/QTY/SATUAN/JUMLAH tanpa harga satuan, TOTAL TAGIHAN, BAYAR KE, syarat, catatan, tanda tangan hanya bila kop punya nama penanda tangan atau gambar tanda tangan, garis penutup tebal, kaki teks.
- `renderHkaMinimal`: spec/02 §14: warna tinta minimal = warna aksen kop (cadangan #111111). Teks kaki di dekorasi tidak memakai h.tinta (dekorasiHka memakai ABU.label), jadi perubahan sesudah mulaiHka ini hanya berlaku untuk isi dokumen.
- `renderHkaMinimal`: Kepala dua kolom: logo (atau nama) kiri, merek dan teks kepala kanan, rata tengah tegak
- `renderHkaMinimal > meta`: Meta (52 mm + sisa)
- `renderHkaMinimal > pad`: Tabel item: garis atas kepala 0,8, bawah kepala 2, bawah baris terakhir 0,8
- `renderHkaMinimal`: Ringkasan (52 + 36 mm): garis 2 pt di atas TOTAL TAGIHAN dan di bawah baris terakhir
- `renderHkaMinimal`: BAYAR KE
- `renderHkaMinimal > judulBayar`: Judul, jarak 2 mm, dan baris rekening diukur bersama lalu pindah halaman utuh (judul tidak tertinggal sendirian)
- `renderHkaMinimal`: Tanda tangan hanya bila kop punya penanda tangan atau gambarnya dibubuhkan

## src/lib/cetak/tataLetak/hkaStandar.ts

- `SPASI_HKA`: Tata letak generik HKA (D3 §3.8, spec/02 §11-§15) dan blok bersamanya. Geometri, ukuran huruf, dan urutan blok mengikuti generator HKA (ReportLab, Helvetica) apa adanya di atas KanvasCetak, dengan Carlito pada ukuran pt yang sama dan label berbahasa Indonesia. Kertas selalu A4, margin kiri dan kanan 18 mm, atas 12 mm, bawah 18 mm (30 mm bila ada ikon sosial, 42 mm untuk kaki bergelombang yang berisi ikon atau alamat kaki). Blok bersama di berkas ini dipakai tata letak bermerek, surat, minimal, dan tampilan event.
- `SPASI_HKA`: Jarak baris paragraf HKA: ukuran × 1,35 (P() generator).
- `ASCENDER`: Ascender Carlito (hhea 1950/2048): jarak puncak kotak baris ke garis dasar per pt ukuran huruf.
- `tint`: Campur warna HEX ke putih sebanyak `jumlah` (0,85 = sangat muda), seperti tint() generator HKA.
- `berspasi`: Huruf dipisah satu spasi, antarkata tiga spasi tak putus: "INVOICE" jadi "I N V O I C E" (spaced() HKA).
- `Hka > x0`: tepi kiri dan lebar isi (174 mm) dalam pt
- `OpsiDekorasi > gelombang`: gelombang kaki warna aksen dengan alamat kaki (bermerek, surat)
- `OpsiDekorasi > ikon`: ikon sosial di kiri bawah (dokumen biasa; tampilan event hanya bila kaki bergelombang)
- `ikonSosial`: Ikon sosial berurutan: IG (Instagram), @ (email), f (Facebook), T (telepon), hanya yang terisi.
- `o`: Opsi teks HKA: jarak baris 1,35 × ukuran.
- `mulaiHka`: Kanvas HKA: A4, area isi, dan dekorasi setiap halaman (watermark logo 22%, ikon sosial, gelombang dan alamat kaki, atau teks kaki). Halaman pertama sudah dibuat dan kursor di atas area isi.
- `mulaiHka > bawah`: bawah 30 mm bila ada ikon sosial tanpa gelombang (D3 §3.8: ikon HKA menimpa isi di margin 18 mm); gelombang tanpa ikon dan alamat tetap 19 mm tingginya, jadi margin 22 mm supaya isi tidak tertutup
- `dekorasiHka`: Dekorasi halaman HKA (page_deco, spec/02 §11.4), digambar di lapisan belakang setiap halaman.
- `dekorasiHka > dariBawah`: y dari bawah kertas seperti ReportLab, diubah ke koordinat kanvas
- `merekEksplisit`: Judul merek diisi sendiri (bukan cadangan nama perusahaan).
- `kepalaTengah`: Kepala tengah (centered_header, spec/02 §11.5): logo 22 mm, judul merek, teks kepala.
- `MAKS_BARIS_ALAMAT`: Batas baris alamat pelanggan di blok KEPADA (textarea 500 karakter, baris baru disimpan apa adanya).
- `alamatHka`: Alamat pelanggan paling banyak MAKS_BARIS_ALAMAT baris. Sisanya dibuang, baris terakhir ditutup "…", dan peringatan "teks terpotong" dicatat, supaya blok KEPADA yang digambar ber-y tetap tidak meluap keluar kertas.
- `penerimaHka`: Nama penerima kwitansi (terima dari) atau nama pelanggan, selalu satu baris.
- `barisLabelHka`: Baris label dan nilai berposisi tetap (rekening): tinggi seluruh baris diukur dulu, lalu pindah halaman bila tidak muat (ruangUtuh), supaya tidak turun ke kaki halaman. `awalan` (mis. judul "BAYAR KE:" beserta jaraknya) ikut diukur dan digambar sesudah pindah halaman, supaya judul tidak tertinggal sendirian di halaman sebelumnya.
- `rpHka`: Rupiah dengan awalan pilihan ("Rp ", "Rp. ", "Rp.", atau "").
- `qtyBaris`: Jumlah baris; frekuensi selain 1 ditulis sesudahnya supaya jumlah × harga tetap terbaca.
- `namaPenerbit`: Nama penerbit huruf besar di blok tanda tangan: nama legal (cadangan nama perusahaan).
- `ringkasanHka`: Baris ringkasan (totals_rows HKA dengan penyesuaian D3 §3.8): Subtotal, Diskon (bila ada), Management Fee (bila ada; HKA hanya mencetaknya di event, tetapi tanpa baris ini Total tidak sama dengan jumlah barisnya), PPN (bila tidak 0), lalu Total, dan baris tambahan faktur (Uang muka, Pembayaran diterima, Retur, Sisa tagihan, D3 §3.2).
- `nilaiTotal`: Nilai baris total: "- Rp ..." untuk pengurang.
- `rekeningHka`: Rekening penerbit (entity_bank): null bila dokumen punya info bank sendiri.
- `teksRekeningHka`: Baris rekening sebagai teks: info bank dokumen, atau bank, nomor, dan "a.n. pemilik" (yang kosong dibuang).
- `syaratHka`: Syarat pembayaran cetak (skema termin penawaran) ditambah daftar uang muka yang dipotong faktur.
- `butirHka`: Teks berbutir mengalir di kursor selebar isi (atau kolom).
- `paragrafHka`: Paragraf biasa yang mengalir antarhalaman.
- `tanggalKeduaHka`: Tanggal kedua dan labelnya untuk meta: Berlaku sampai, Jatuh tempo, atau tanggal bayar kwitansi.
- `uraianKwitansiHka`: Uraian kwitansi: keperluan, atau "Pembayaran {dokumen}".
- `jumlahKwitansiHka`: Jumlah kwitansi (jumlah diterima termasuk potongan pajak, D2 §6.3), atau total dokumen bila tanpa data kwitansi.
- `catatanPotonganHka`: Catatan potongan PPh 23 di bawah nominal kwitansi (D3 §3.2).
- `tandaTanganHka`: Blok tanda tangan HKA (signature_block, spec/02 §11.3) di kolom kanan 62 mm: salam, nama penerbit huruf besar, gambar 22 mm atau ruang 18 mm, nama bergaris bawah, jabatan. Tidak terpotong antarhalaman.
- `sel`: Sel tabel HKA dengan bawaan ukuran dan warna tinta.
- `garisSisi`: Garis sel hanya di sisi tertentu. Tipe garis sel mesin hanya { warna, tebal }; kotak() kanvas yang menggambarnya menerima `sisi` juga, jadi objek ini diteruskan apa adanya.
- `uraianBaris`: Isi sel uraian: nama (opsional tebal) lalu deskripsi berbutir.
- `tabelTotalKanan`: Tabel ringkasan rata kanan: label | nilai.
- `renderHkaStandar`: ---------- Tata letak standar (spec/02 §15) ----------
- `renderHkaStandar`: Tata letak standar: kepala tiga kolom (logo bila tampilLogo, identitas penerbit, judul dan nomor), pelanggan dan meta, tabel item, ringkasan, syarat, rekening, catatan, tanda tangan, kaki teks. Kolom diskon baris HKA tidak ada karena baris Produksia tidak menyimpan diskon per baris; lebarnya masuk ke kolom uraian.
- `renderHkaStandar`:

  1. Kepala tiga kolom, garis bawah aksen 1,2 pt
- `renderHkaStandar`:

  2. Pelanggan (kiri) dan meta (kanan 28 + 42 mm)
- `renderHkaStandar > garisBaris`:

  3. Tabel item
- `renderHkaStandar`:

  4. Ringkasan, syarat, rekening (kwitansi: metode pembayaran)
- `renderHkaStandar`:

  5. Catatan
- `renderHkaStandar`:

  6. Tanda tangan

## src/lib/cetak/tataLetak/hkaSurat.ts

- `GARIS`: Tata letak surat / SPH HKA (letter, spec/02 §13): kepala tengah, kota dan tanggal, Nomor, Lampiran, Perihal, Kepada, pembuka, tabel spesifikasi dengan baris total di dalamnya, catatan kiri dan kanan berbingkai, syarat, penutup, tanda tangan, kaki bergelombang. Tetap tanpa blok rekening (perilaku HKA, D3 §3.8).
- `renderHkaSurat > kepada`: Nomor, Lampiran, Perihal, Kepada (34 mm + sisa)
- `renderHkaSurat > pad`: Tabel: grid #222 0,8 pt, kepala tengah 10, baris total di dalam tabel
- `renderHkaSurat > kepala`: kepala dengan pad samping kecil supaya "Satuan" muat di kolom 13 mm
- `renderHkaSurat > kiri`: Catatan kiri dan kanan berbingkai

## src/lib/cetak/tataLetak/index.ts

- `PilihanTataLetak`: Dispatcher tata letak (D3 §1.6): memilih fungsi tata letak dari pilihan kop dan template. Tidak membaca basis data; penyaji (src/lib/cetak/index.ts) atau uji menyiapkan MasukanTataLetak lengkap.
- `PilihanTataLetak > tampilanEvent`: tampilan event HKA untuk penawaran dan faktur mode event bertata letak HKA_\*; null = tata letak biasa
- `PilihanTataLetak > judulBerkas`: judul berkas untuk metadata PDF tata letak HKA ("Penawaran", "Invoice", ...)

## src/lib/cetak/tataLetak/kwitansiEntitas.ts

- `Isi`: Kwitansi dan invoice tulisan per entitas (D3 §3.7, spec/10 §5.3), setia dengan build di dpro-docgen/kwitansi.py. Semua posisi dalam piksel frame lebar 2480; tinggi frame H = 1748 (A5 landscape) atau 3508 (A4). Posisi isi sama untuk kedua ukuran, hanya dekorasi yang menempel bawah bergeser H - tinggi. Isian mengalir ke baris berposisi tetap: bila tidak muat, ukuran turun sampai 6 pt lalu baris terakhir dipotong dengan peringatan "teks terpotong". Jenis faktur dan tagihan termin dicetak sebagai invoice tulisan.
- `PARAMETER_KWITANSI > TAPUSSA > gambar`: mode invoice: JUDUL_INVOICE
- `PARAMETER_KWITANSI > BONANOVA > gambar`: A4 memakai { x: 1925, y: H - 2450, w: 555, h: 2450 } (lihat posisiGambar)
- `LAMPIRAN_SAHARA`: Lampiran item Sahara (DG:kwitansi.py tambah_lampiran_item).
- `LEBAR_JUDUL_TEKS`: Lebar gambar judul Nawasena yang lebarnya mengikuti rasio, bila gambarnya tidak ada (judul teks).
- `POLA_GARIS`: Pola garis isian D3 §3.7 dalam pt (panjang, jarak), tidak bergantung tebal garis.
- `BARIS_KEPERLUAN_INVOICE`: Gabungan nama baris untuk keperluan invoice tulisan paling banyak sekian baris di ukuran isian (D3 §3.7).
- `modeInvoiceTulisan`: Mode invoice tulisan untuk faktur dan tagihan termin (D3 §3.7).
- `jumlahKwitansi`: Jumlah kwitansi: nilai kwitansi; invoice tulisan memakai total dokumen (tagihan termin: total termin).
- `keperluan`: Keperluan invoice tulisan: perihal, nama baris digabung "; ", atau "Tagihan {nomor}". Nama baris ditambahkan satu per satu selama gabungannya paling banyak dua baris di ukuran isian; bila ada yang tidak muat, ditutup "; dll." (D3 §3.7 "≤ 2 baris"). Satu nama yang sendirian lebih dari dua baris tetap dipakai dan diatur isiSlotBaris.
- `posisiGambar`: Posisi gambar per ukuran; pengecualian watermark Bonanova A4 (D3 §3.7).
- `renderKwitansiEntitas > slotJudul`: gambar judul: varian INVOICE di mode invoice, dipakai hanya bila judulnya judul bawaan gambar (D3 §3.1)
- `renderKwitansiEntitas > nb`: ---------- Blok nomor ----------
- `renderKwitansiEntitas > rw`: ---------- Baris isian bergaris ----------
- `renderKwitansiEntitas > slot`: baris lanjutan (isi null) sesudah baris ini menampung sisa teksnya
- `renderKwitansiEntitas > nm`: ---------- Kotak nominal ----------
- `renderKwitansiEntitas`: nominal selalu bergaya TITIK seperti generator (DG:kwitansi.py), apa pun gaya angka template (D3 §3.7)
- `renderKwitansiEntitas > bt`: ---------- Blok bawah: pembayaran (kiri) | tanda tangan (kanan) ----------
- `renderKwitansiEntitas > kaki`: batas bawah kolom kiri: margin bawah atau tepi atas kaki gaya ini (kaki digambar di lapisan depan)
- `renderKwitansiEntitas > t`: info rekening dokumen: tab jadi spasi, turun ukuran sampai 6 pt, lalu dipotong dengan peringatan
- `renderKwitansiEntitas`: rasio gambar tanda tangan 1000:560; tanpa gambar ruangnya tetap disisakan
- `renderKwitansiEntitas > lebarTtd`: kotak 1000:560 di tengah kolom tanda tangan (sumbu sama dengan kota, salam, dan nama)
- `renderKwitansiEntitas`: ruang tanda tangan sengaja dibiarkan kosong tanpa gambar (bisa ditandatangani basah, D3 §3.3) isi kwitansi tidak boleh menimpa batas bawah; peringatan bila terjadi (mis. data contoh berubah)
- `renderKwitansiEntitas`: ---------- Lampiran item (Sahara) ----------
- `gambarLampiran`: Halaman LAMPIRAN Sahara: tabel item dengan kepala dan baris TOTAL merah.
- `gambarLampiran`: halaman lanjutan lampiran mulai di bawah dekorasi (jarak 400 px), sama untuk halaman berikutnya bila tabel panjang

## src/lib/cetak/tataLetak/kwitansiPolos.ts

- `KWITANSI_POLOS`: Kwitansi polos (KWITANSI_POLOS, pola Kwitansi SMARA.docx tanpa Figma, D3 §3.7 dan spec/10 §5.3): A4, margin 19,05 mm, Carlito, tanpa gambar dekorasi. Merek, judul, nomor, tiga baris isian, kotak nominal, lampiran item bila ada, lalu pembayaran (kiri) dan tanda tangan (kanan) yang tidak dipisah halaman.
- `renderKwitansiPolos > xTitik`: baris label : nilai, nilai dibungkus
- `renderKwitansiPolos`: kotak nominal bergaris
- `renderKwitansiPolos > item`: lampiran item
- `renderKwitansiPolos`: pembayaran | tanda tangan, tidak dipisah halaman

## src/lib/cetak/terbilang.ts

- `GayaTerbilang`: Terbilang rupiah (D3 §3.4): algoritma HKA yang identik dengan D'Pro untuk bilangan bulat, ditulis ulang dengan bigint. Bedanya dengan sumber: sen tidak dibulatkan (Produksia menyimpan sen, jadi terbilang sama dengan angka yang tercetak) dan nol menjadi "nol rupiah". Fungsi murni, aman untuk komponen klien.
- `B`: target kompilasi ES2017 belum mengenal literal 12n, jadi konstanta bigint dibuat lewat BigInt()
- `terbilangRupiah`: Terbilang rupiah. KAPITAL = huruf besar semua (invoice D'Pro, HKA); JUDUL = huruf besar di awal tiap kata (kwitansi D'Pro). Nilai dari 10^15 ke atas ditulis angka ("1000000000000000 RUPIAH", perilaku HKA). Negatif ditolak.
- `terbilangRupiah > bulat`: tanda diperiksa setelah pembulatan: -0,001 tercetak 0, jadi diterima sebagai nol

## src/lib/cetak/tipe.ts

- `JenisCetakPenjualan`: Tipe murni cetak (D3 §1.6, §3.2, §6.2) dan kontrak data cetak penjualan (D2 §6.3). Tanpa impor nilai dari basis data atau Prisma, jadi aman dipakai tata letak, komponen klien, dan dataCetakPenjualan.ts (P25) yang mengekspor ulang tipe D2 dari sini.
- `JenisCetakPenjualan`: ---------- Kontrak data cetak penjualan (D2 §6.3) ----------
- `JenisCetakPenjualan`: Jenis dokumen penjualan yang bisa dicetak; sama dengan FormatNomor.jenis dan segmen rute /cetak/[jenis]/[id].
- `HAK_CETAK_PENJUALAN`: Hak lihat untuk melihat atau mengunduh PDF tiap jenis (rute cetak dan aksi simpan PDF memeriksanya lebih dulu).
- `DokumenCetakPenjualan`: Data bisnis satu dokumen penjualan untuk dicetak, disusun dataCetakPenjualan (D2). Semua uang berupa string toFixed(2) supaya pembulatan tetap milik server.
- `DokumenCetakPenjualan > perusahaanId`: identitas penerbit, rekening bawaan, kop bawaan
- `DokumenCetakPenjualan > kopSuratId`: null = kop bawaan perusahaan
- `DokumenCetakPenjualan > nomorTampil`: nomorCetak ?? nomor internal
- `DokumenCetakPenjualan > draf`: faktur belum DISETUJUI atau tagihan termin belum diterbitkan: cetakan bertanda DRAF
- `DokumenCetakPenjualan > judul`: judulCetak; null = judul bawaan template
- `DokumenCetakPenjualan > referensi`: referensi ?? nomor dokumen asal
- `DokumenCetakPenjualan > event`: tanggalEvent ?? rentang tanggal proyek ("27-30 Agustus 2026")
- `DokumenCetakPenjualan > uangMukaDipakai`: faktur: dari PemakaianUangMuka ke UangMukaPelanggan.rencanaTermin
- `DokumenCetakPenjualan > termin`: penawaran: skema pembayaran
- `DokumenCetakPenjualan > termin`: `ditagih` (opsional): tagihan butir sudah diterbitkan; dipakai untuk status netral tanpa hak lihat bayar
- `DokumenCetakPenjualan > konteksTermin`: tagihan termin
- `DokumenCetakPenjualan > konteksTermin > dibayarSebelumnya`: null: disembunyikan untuk pengguna tanpa uang-muka.lihat dan penerimaan.lihat (baris "Sudah dibayar" tidak dicetak)
- `DokumenCetakPenjualan > infoBank`: penimpa rekening; data dokumen nyata selalu null (rekening ikut perusahaan penerbit), contoh P31 boleh mengisi
- `DokumenCetakPenjualan > namaPelanggan`: nama pelanggan untuk nama berkas unduhan ("Invoice FJ-2026-0001 PT Klien.pdf"); kosong pada contoh P31
- `JenisCetak`: ---------- Model cetak netral (D3 §3.2) ----------
- `JenisCetak`: Sama dengan JenisCetakPenjualan D2.
- `BarisCetak > nilai`: subtotal tersimpan
- `DokumenCetak`: Satu-satunya masukan tata letak: hasil dariDataPenjualan (uang sudah Desimal, tidak pernah Number).
- `DokumenCetak > konteksTermin > dibayarSebelumnya`: null: baris "Sudah dibayar (termin sebelumnya)" tidak dicetak
- `DokumenCetak > lampiranItem`: rincian untuk kwitansi gaya Sahara dan kwitansi polos (kosong = tanpa halaman lampiran)
- `IdentitasCetak`: Identitas penerbit di cetakan (D3 §3.1 langkah 2): kolom penimpa kop atau, bila kosong, kolom Perusahaan (D1), ditambah kolom khusus kop. Diisi identitasCetak(kop, perusahaan) di kop.ts.
- `IdentitasCetak > nama`: Perusahaan.nama
- `IdentitasCetak > namaLegal`: kosong = nama
- `IdentitasCetak > judulMerek`: kosong = nama
- `IdentitasCetak > teksKepala`: kolom khusus kop
- `IdentitasCetak > singkatanBank`: kosong = namaBank
- `IdentitasCetak > namaKontak`: kosong = penandaTangan
- `IdentitasCetak > teleponKontak`: kosong = telepon
- `TemaCetak`: Tema satu cetakan (D3 §3.1 langkah 9): warna kop, gaya angka, jumlah desimal dokumen, dan peta aset gambar.
- `TemaCetak > desimal`: desimalDokumen (format.ts): 2 bila ada nilai uang bersen, selain itu 0
- `TemaCetak > aset`: isi gambar per slot (unggahan kop lebih dulu, lalu aset bawaan repo); slot tanpa gambar tidak ada
- `OpsiCetak`: Opsi dari query rute GET atau isian formulir aksi simpan PDF (D3 §6.2, dibaca bacaOpsiCetak).
- `HasilPdf`: Hasil render PDF (D3 §6.2). tandaTangan = gambar tanda tangan benar-benar dibubuhkan (dipakai log).

## src/lib/dataCetakPenjualan.ts

- Pada `export type { DokumenCetakPenjualan, JenisCetakPenjualan } from "@/lib/cetak/tipe";`: Data bisnis dokumen penjualan untuk dicetak (D2 §6.3). D2 menyusun angka dan teks; D3 (src/lib/cetak) hanya menata letak. Semua uang dikirim sebagai string toFixed(2) supaya pembulatan tetap milik server. Bukan "use server": rute cetak dan aksi simpan PDF memeriksa hak (HAK_CETAK_PENJUALAN) sebelum memanggil fungsi ini.

  Permintaan D3 §10.1: kwitansi dan kwitansi DP membawa baris faktur atau pesanan terkait (lampiran rincian), dan dokumen berstatus DIBATALKAN diberi draf = true supaya cetakannya bertanda DRAF.

  Rekening pembayaran selalu mengikuti rekening perusahaan penerbit (dan penimpa di kop suratnya): infoBank dikirim null, kolom infoBank lama di dokumen tidak dibaca lagi. Penyaji menaruh peringatan bila rekening belum diisi.
- `barisCetak`: Baris cetak urut `urutan` lalu id; nama dan satuan kosong memakai data barang; nilai = subtotal tersimpan atau nilaiBaris.
- `kepadaCetak`: Tujuan cetak. Kepada dan U.p. selalu otomatis (tujuanOtomatis: nama event atau pelanggan, kontak pelanggan); kolom kepada dan kepadaUp lama di dokumen diabaikan. Alamat, telepon, dan email: isian dokumen, kalau kosong data induk pelanggan saat dicetak.
- `eventCetak`: Event cetak: tanggalEvent kosong = rentang tanggal proyek ("27-30 Agustus 2026").
- `ringkasanDokumen`: Ringkasan penawaran atau pesanan (total tanpa PPN): PPN hanya tampilan, grand total = total + PPN.
- `ringkasanFaktur`: Ringkasan faktur: terbayar = uang muka + Σ(penerimaan + potongan pajak); sisa = total - terbayar - retur (rumus sisa lama).
- `terminRencana`: Butir termin cetak dengan nilai termasuk PPN dari brutoRencana (butir terakhir menutup sisa PPN, KONTRAK-TAMBAHAN P25).
- `nomorTampil`: Rujukan dokumen asal penawaran: nomor cetak, kalau kosong nomor internal.
- `dataCetakPenjualan`: Data cetak satu dokumen penjualan; null bila dokumen tidak ada (atau, untuk tagihan termin, butir bukan milik pesanan). `jenis` memakai kosakata cetak: kwitansi = PenerimaanPenjualan, kwitansi-dp = UangMukaPelanggan, tagihan-termin = RencanaTermin pesanan.
- `InfoPanelCetak`: Nilai yang dibutuhkan panel Cetak di halaman detail (perusahaan, kop, tanda draf, mode dan tampilan event).
- `infoPanelCetak`: Kueri ringan untuk TombolCetakDokumen (tinjauan P45 R3): hanya kolom yang dipakai panel, dengan aturan draf yang sama dengan dataCetakPenjualan. Data cetak lengkap tetap hanya dibaca rute cetak dan aksi simpan. null bila tidak ada.
- `asalFaktur`: Rujukan dokumen asal faktur: nomor tampil penawaran asal pesanan, kalau tidak ada nomor pesanan.
- `cetakFaktur > draf`: faktur belum disetujui (draf, menunggu, ditolak) atau dibatalkan dicetak bertanda DRAF
- `cetakKwitansi > baris`: lampiran rincian (D3 §10.1): baris faktur yang dilunasi
- `cetakKwitansi > kwitansi > jumlah`: nilai piutang yang dilunasi; potongan PPh 23 dicetak sebagai catatan
- `cetakKwitansiDp > keperluan`: keperluan kosong: "Pembayaran {label termin} {nama event}" bila bertermin, kalau tidak keterangan uang muka
- `cetakKwitansiDp > baris`: lampiran rincian (D3 §10.1): baris pesanan yang dibayar di muka
- `cetakTagihanTermin > dibayarSebelumnya`: Σ uang muka butir bernomor lebih kecil + uang muka tanpa termin; sisa = kontrak bruto - Σ bruto butir no \<= n
- `cetakTagihanTermin > draf`: tagihan yang belum diterbitkan dicetak bertanda DRAF
- `cetakTagihanTermin > baris`: kosong: D3 membangun satu baris dari konteksTermin
- `terminTanpaBayar`: Status butir tanpa informasi bayar (Lunas dan Dibayar sebagian bersumber dari uang muka dan penerimaan), sama dengan PanelTermin.
- `dataCetakUntukPengguna`: Data cetak untuk satu pengguna (KONTRAK-TAMBAHAN P31): kwitansi membawa baris dan ringkasan faktur yang dilunasinya, dan kwitansi DP membawa baris, ringkasan, dan progres termin pesanannya. Pemegang penerimaan.lihat atau uang-muka.lihat tanpa faktur.lihat (kwitansi) atau pesanan.lihat (kwitansi DP) tidak boleh melihat isi dokumen asal itu lewat PDF, jadi bagian tersebut dikosongkan. Nomor dokumen asal dan nilai kwitansi tetap, karena tercantum di kwitansi itu sendiri. Rute cetak dan aksi simpan PDF memanggil ini sesudah dataCetakPenjualan.

  Tagihan termin dan progres termin kwitansi DP (tinjauan P31 R1): tanpa uang-muka.lihat DAN penerimaan.lihat, pembayaran disembunyikan seperti PanelTermin, yaitu terbayar 0, sisa = nilai butir, "Sudah dibayar (termin sebelumnya)" tidak dicetak, dan status butir hanya Ditagih atau Belum ditagih.

## src/lib/dokumenPenjualan.ts

- Pada `export { nilaiBaris, bobotBaris, subtotalBaris, type BarisNilai };`: Pustaka dokumen penjualan gaya HKA dan D'Pro (D2 §3). Pembantu murni dan berbasis transaksi untuk aksi penjualan (P21, P23, P25) dan halaman (P26 sampai P28). Berkas ini bukan "use server", jadi fungsinya tidak menjadi endpoint publik. Aturan impor L1: berkas ini boleh mengimpor akuntansi.ts, tetapi akuntansi.ts tidak boleh mengimpor berkas ini. Pratinjau di peramban memakai salinan angka biasa di hitungDokumenKlien.ts; server tetap sumber kebenaran.
- Pada `export { nilaiBaris, bobotBaris, subtotalBaris, type BarisNilai };`: Satu fungsi nilai baris untuk semua titik hitung (D2 §3.2, DESAIN §3.1): letaknya di nilaiBaris.ts (aman untuk klien)
- `JENIS_DOKUMEN_PENJUALAN`: ---------- Jenis dokumen dan label ----------
- `LABEL_DOKUMEN_PENJUALAN`: Label log, sama dengan LABEL di src/lib/aksi/hapusDokumen.ts.
- `TEKS_PEMBUKA_BAWAAN`: ---------- Isian awal teks (D2 §3.3) ----------
- `SEKSI_BAWAAN`: Pilihan seksi bawaan bila PengaturanDokumenPenjualan.daftarSeksi kosong (padanan item_sections HKA).
- `panjang`: Panjang teks dalam code point (emoji dihitung satu).
- `rapikanDaftarSeksi`: Daftar seksi pengaturan dokumen (textarea satu per baris, aturan HKA): spasi dirapikan, dipotong 60 karakter, baris kosong dan duplikat tanpa beda huruf besar dibuang, paling banyak 60 butir.
- `ATURAN_TEKS`: ---------- Validasi teks (D2 §3.1) ----------
- `KOLOM_TEKS_SURAT`: Teks surat penawaran, pesanan, dan faktur (bisa diwarisi pesanan ke faktur).
- `KOLOM_TEKS_FAKTUR`: Faktur: teks surat diwarisi pesanan bila kuncinya tidak ada di formulir; judul cetak tidak diwarisi (pesanan tidak punya).
- `rapikanTeks`: Dipangkas, CRLF dan CR menjadi LF, kosong menjadi null.
- `bacaTeks`: Satu isian teks dokumen menurut ATURAN_TEKS: batas panjang, dan pola email untuk kepadaEmail.
- `bacaTeksDokumen`: Teks dokumen dari formulir. Kunci yang ADA di formulir menimpa warisan (string kosong = sengaja dikosongkan), kunci yang tidak ada memakai warisan (faktur dari pesanan, D2 §3.5). `bawaanSyarat` mengisi syaratPembayaran bila kuncinya tidak ada dan warisannya kosong. Tanpa warisan, kunci yang tidak ada bernilai null: server tidak menambah teks sendiri.
- `bacaModeDokumen`: Mode dokumen; kosong = STANDAR.
- `bacaTampilanEvent`: Tampilan event; kosong = bawaan pengaturan dokumen (RINCI bila belum diatur).
- `bacaJenisNilai`: Jenis diskon (bawaan NOMINAL) atau management fee (bawaan PERSEN), mengikuti bawaan kolom skema.
- `bacaAngka`: Angka uang opsional: kosong = 0, selain angka sah ditolak dengan nama bidang. Tanda negatif diperiksa pemanggil.
- `bacaNilaiAddOn`: Add on penawaran (informasi di bawah grand total, tidak dijumlahkan): kosong = null, tidak boleh negatif.
- `bacaTanggalIsian`: "YYYY-MM-DD" dibaca jam 12.00 (pola aksi lama, mis. prive); kosong = null; selain itu galat dengan pesan pemanggil.
- `bacaBerlakuSampai`: Berlaku sampai (penawaran). Saat buat tidak boleh sebelum hari ini (per hari di ZONA_WAKTU).
- `bacaJatuhTempo`: Jatuh tempo faktur (D2 §3.5): isian ada dan sah dipakai, tidak boleh sebelum tanggal faktur. Tanpa isian, termin pengaturan perusahaan seperti aksi lama (tanggalJatuhTempo).
- `bacaKopSuratId`: Isian kopSuratId mentah (dipangkas); kosong = null (kop bawaan perusahaan).
- `pastikanKopSuratDokumen`: Kop harus ada, belum dihapus, dan milik perusahaan dokumen (D2 §3.1). null dibiarkan (kop bawaan).
- `MAKS_BARIS_DOKUMEN`: ---------- Baris penawaran dan pesanan (D2 §3.3) ----------
- `BarisDokumen`: Satu baris hasil baca. barangId null = baris bebas (diselesaikan ke Barang JASA-LAIN di transaksi).
- `uraiBarisDokumen`: Membaca larik baris penawaran atau pesanan (superset bacaBaris lama). Baris tanpa barang dan tanpa nama dibuang diam-diam, juga baris berjumlah 0 atau kurang. Mode STANDAR memaksa frekuensi 1 dan mengosongkan satuan frekuensi serta seksi tanpa galat. `{n}` di pesan = nomor baris pada kiriman (mulai 1); urutan = posisi di antara baris yang dipakai (0, 1, 2, ...).
- `bacaBarisDokumen`: Isian `baris` (JSON larik) formulir penawaran atau pesanan, D2 §3.3.
- `KatalogBarisBebas`: Katalog untuk pastikanHakBarisBebas: id Barang JASA-LAIN (bila sudah ada) dan nama asli barang katalog per id.
- `pastikanHakBarisBebas`: Baris bebas tidak punya harga katalog, jadi harganya harga nego: wajib hak harga.nego (D2 §3.3). Baris yang barangId-nya Barang JASA-LAIN juga baris bebas, dan baris barang katalog yang namanya diganti (isian `nama` berbeda dari nama barang) juga butuh hak itu, supaya pengendalian nego tidak bisa dilewati (tinjauan P23 S2).
- `pastikanHakBarisBebas`: barang yang tidak ada ditolak pemeriksaan kepemilikan barang sesudahnya
- `periksaHakBarisBebas`: Membaca katalog (JASA-LAIN dan nama barang baris) lalu pastikanHakBarisBebas; tanpa kueri bila pengguna boleh nego.
- `periksaHargaNego`: Aturan harga jual di penawaran dan pesanan (dipindah dari aksi/penjualan.ts supaya buat dan ubah memakai satu aturan): di bawah harga jual barang hanya pemegang hak "harga.nego"; di bawah harga minimum barang (bila diisi) hanya Pemilik atau Superadmin.
- `pastikanBarangBolehDijual`: Barang titipan klien atau nonaktif tidak boleh masuk BARIS BARU dokumen penjualan, sama dengan saringan pemilih di formulir (muatOpsiDokumenPenjualan), supaya permintaan langsung yang melewati UI juga ditolak (tinjauan akhir no. 3). `barangLama`: barang yang sudah ada di dokumen yang sedang diubah; baris lama itu tetap boleh dipertahankan walau barangnya kemudian dinonaktifkan atau ditandai titipan.
- `barisBerbarang`: Baris berbarang (bukan baris bebas) untuk periksaHargaNego dan pastikanBarangMilik.
- `dataBarisDokumen`: Data Prisma baris penawaran atau pesanan (nested create); subtotal = nilaiBaris. barangId sudah diselesaikan.
- `FEE_NOMINAL_MAKS`: ---------- Ringkasan nilai: diskon, fee, PPN, total (D2 §3.4) ----------
- `ringkasanDokumen`: Penawaran dan pesanan: total = subtotal - diskon + fee, TANPA PPN (arti kolom total lama). Fee dihitung dari subtotal setelah diskon. PPN hanya tampilan dan nilai termin. Add on tidak ikut apa pun.
- `bacaRingkasanDokumen`: Isian diskon dan fee formulir penawaran atau pesanan lalu ringkasan nilainya.
- `subtotalDokumen`: Subtotal PENAWARAN dan PESANAN (D2 §3.4): subtotal = total + diskon - fee, karena total kedua dokumen itu tanpa PPN. Tidak ada kolom subtotal. JANGAN dipakai untuk faktur (total faktur memuat PPN); pakai subtotalFaktur. Tipe menolak objek yang punya `dpp` (kepala faktur).
- `subtotalFaktur`: Subtotal FAKTUR (dan dasar prorata retur): subtotal = dpp + diskon - fee, karena dpp = subtotal - diskon + fee.
- `ringkasanFaktur`: Faktur: dpp = subtotal - diskon + fee, PPN dari dpp, total = dpp + PPN.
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
- `MasukanBarisRetur`: ---------- Retur: jalur per id baris faktur dan jalur lama (D2 §3.6) ----------
- `bacaBarisRetur`: Isian `baris` retur; pesan kosong sama dengan aksi lama. Campuran berid dan tidak ditolak.
- `sisaReturPerBaris`: Sisa yang bisa diretur per baris faktur: jumlah baris - retur yang menunjuk baris itu - bagian retur lama tanpa barisFakturId. Retur lama (data sebelum migrasi yang ambigu) dibagi ke baris berbarang sama urut id naik sampai habis.
- `siapkanReturJalurId`: Jalur ID: id harus baris faktur ini, jumlah kumulatif per id dibatasi sisa, harga dan frekuensi dari baris itu.
- `siapkanReturJalurLama`: Jalur lama: kiriman dijumlahkan per barang lebih dulu (tinjauan P23 R2), lalu dibatasi seperti kode lama (difaktur dikurangi semua retur barang itu, pesan sama). Jumlahnya dibagi ke baris faktur berbarang sama urut `urutan` lalu id menurut sisaReturPerBaris (tinjauan P23 S1); harga dan frekuensi dari baris faktur yang menerima potongan itu.
- `returMenutup`: Benar bila sesudah retur ini setiap baris faktur sudah diretur penuh, sehingga retur ini mengambil sisa diskon dan fee faktur (pola bagianProrata).
- `nilaiRetur`: Nilai retur (D2 §3.6): bruto dari nilaiBaris baris faktur yang dicocokkan; diskon dan fee faktur dibalik prorata terhadap subtotal faktur (= dpp + diskon - fee, sama dengan bruto lama bila tanpa fee); PPN dari dpp retur. Bila `sebelumnya` diberikan, diskon dan fee dibatasi sisa faktur sesudah retur sebelumnya, dan retur yang `menutup` mengambil seluruh sisanya, supaya Σ retur tidak melebihi diskon atau fee faktur karena pembulatan (tinjauan P23 R3).
- `KOLOM_SALIN_PENAWARAN_KE_PESANAN`: ---------- Konversi dan pewarisan kolom (D2 §3.9) ----------
- `KOLOM_SALIN_PENAWARAN_KE_PESANAN`: Kolom kepala penawaran yang disalin ke pesanan saat konversi (selain nomor, tanggal, status, dan persetujuan).
- `KOLOM_SALIN_BARIS`: Kolom baris penawaran yang disalin ke baris pesanan.
- `KOLOM_WARISAN_FAKTUR`: Kolom kepala pesanan yang diwarisi faktur di server (tidak dari formulir); teks surat lewat bacaTeksDokumen.
- `salinKolom`: Mengambil kolom tertentu dari objek sumber (konversi dan warisan).
- `TAMPILAN_SURAT`: ---------- Ubah tampilan setelah simpan (D2 §3.11) ----------
- `KOLOM_TAMPILAN`: Daftar putih ubahTampilanDokumen. Kunci di luar daftar diabaikan diam-diam, jadi total atau diskon tidak pernah tertulis.
- `KOLOM_TAMPILAN_BARIS`: Kolom teks baris yang boleh diubah lewat ubahTampilanDokumen (penawaran, pesanan, faktur).
- `bacaIsianTampilan`: Isian ubahTampilanDokumen yang ada di formulir, hanya dari daftar putih jenis itu. Teks divalidasi ATURAN_TEKS, tampilanEvent dan nilaiAddOn dibaca seperti saat buat, tanggal dibaca tanpa syarat hari ini. nomorCetak dan kopSuratId dikembalikan apa adanya (dipangkas) untuk diperiksa pemanggil (bacaNomorCetakManual, pastikanKopSuratDokumen).
- `bacaIsianTampilan`: jatuh tempo faktur dan tampilan event tidak bisa dikosongkan: isian kosong diabaikan (kolom tidak ikut diubah)
- `barisNamaDiganti`: Baris tampilan yang namanya benar-benar berubah dibanding tersimpan (spasi dirapikan), dalam bentuk masukan periksaHakBarisBebas: { barangId, nama baru }. Nama kosong berarti kembali ke nama katalog (tinjauan P25 S1).
- `bacaBarisTampilan`: Isian `baris` ubahTampilanDokumen (JSON [{ id, nama, ... }]); hanya kolom teks dan urutan yang kuncinya ada.
- `PANJANG_META_LOG`: Batas panjang nilai teks di meta log perubahan.
- `ringkasPerubahan`: Meta log UBAH_TAMPILAN: { kolom, dari, ke } untuk kolom yang dikirim; teks dipotong 200 karakter.
- `catatLogPenjualan`: Log aktivitas modul penjualan (D2 §6). Panggil dengan tx yang sama dengan perubahan datanya.

## src/lib/foto.ts

- `tipeGambar`: Jenis berkas dibaca dari magic bytes, bukan dari file.type yang bisa dipalsukan klien.
- `bacaFotoDariFormulir`: Membaca foto dari input file multiple; entri kosong yang dikirim browser saat input kosong diabaikan.
- `bacaFotoDariFormulir > isi`: Uint8Array\<ArrayBuffer>, bukan Buffer: kolom Bytes Prisma 7 menolak Buffer\<ArrayBufferLike>

## src/lib/hitungDokumenKlien.ts

- `AngkaKlien`: Pratinjau angka dokumen penjualan di peramban (D2 §3.2, §3.4, §3.8): editor baris, ringkasan diskon, fee, PPN, dan rencana termin. Tanpa Prisma dan tanpa impor apa pun, jadi aman untuk komponen klien (L10). Server tetap sumber kebenaran (dokumenPenjualan.ts, rencanaTermin.ts); fungsi di sini meniru rumusnya untuk tampilan dan mengembalikan pesan galat yang sama sebagai `galat` alih-alih melempar.

  Semua hitungan memakai sen bulat (BigInt) dengan pembulatan half-up menjauhi nol (sama dengan ROUND_HALF_UP Decimal), bukan float, sehingga hasilnya sama persis dengan server untuk harga bersen dan frekuensi pecahan. Isian dibaca seperti uang() di server: dibulatkan ke 2 desimal lebih dulu. Hasil dikembalikan sebagai number untuk tampilan.
- `MAKS_NOMINAL_SEN`: Batas nilai termin dan fee nominal server (100.000.000.000.000), dalam sen.
- `bagiBulat`: a / b dibulatkan half-up menjauhi nol (b > 0).
- `keSen`: Isian ke sen (dikali 100, dibulatkan half-up 2 desimal seperti uang()). Kosong = 0. Selain angka desimal sah (boleh bertanda dan berpangkat, mis. "1e3") = null.
- `keAngka`: Sen ke number tampilan (lewat teks desimal, jadi tanpa galat pembagian float).
- `angkaKlien`: Angka isian: kosong atau tidak sah = 0, dibulatkan 2 desimal seperti server.
- `nilaiBarisSen`: Nilai satu baris dalam sen: jumlah × frekuensi × harga, satu kali pembulatan (nilaiBaris server).
- `persenDari`: nilai × persen / 100 dibulatkan ke sen (hitungDiskon, hitungFee, hitungPpn server); keduanya dalam sen.
- `nilaiBarisKlien`: Nilai satu baris: jumlah × frekuensi × harga, satu kali pembulatan; frekuensi kosong = 1; isian tidak sah = 0.
- `subtotalKlien`: Jumlah nilai baris (tiap baris dibulatkan dulu).
- `ringkasanDokumenKlien`: Ringkasan penawaran dan pesanan: total = subtotal - diskon + fee (tanpa PPN), PPN hanya tampilan. `galat` berisi pesan yang sama dengan server bila isian akan ditolak, dengan urutan pemeriksaan bacaRingkasanDokumen: isian diskon dan fee dibaca dulu, lalu diskon, lalu fee. Bila ada galat, diskon dan fee pratinjau 0.
- `pratinjauTerminKlien`: Pratinjau rencana termin (meniru selesaikanRencana dan brutoRencana): butir terakhir menutup sisa jumlah, sisa persen (jumlah persen 100), dan sisa nilai kontrak termasuk PPN. Mode kosong = PERSEN.
- `pratinjauTerminKlien > kecil`: sama dengan periksaBrutoRencana di server: butir bernilai termasuk PPN 0 atau kurang ditolak
- `prorataSen`: bagianProrata server: nilai pesanan dibagi menurut subtotal, faktur penutup mengambil sisa, tidak melebihi sisa.
- `ringkasanFakturKlien`: Pratinjau faktur penjualan dari pesanan (meniru bacaDiskonFaktur, diskonWarisan, feeFaktur, dan ringkasanFaktur):

  - `diskonIsian` null = warisan pesanan (jalur c): PERSEN dari subtotal faktur, NOMINAL prorata dibatasi subtotal. Diisi = jalur a (jenis + nilai dari komposer).
  - Fee selalu dari pesanan: PERSEN dari subtotal faktur setelah diskon, NOMINAL prorata.
  - `menutup` = sesudah faktur ini semua baris pesanan tertagih penuh; `subtotalPesanan` = Σ nilai semua baris pesanan; `diskonLain` dan `feeLain` = Σ faktur lain pesanan ini.

  DPP = subtotal - diskon + fee, PPN dari DPP, total = DPP + PPN. Bila ada galat, diskon dan fee pratinjau 0.

## src/lib/lembarKerja.ts

- `Lembar`: Baca dan tulis lembar kerja sederhana (CSV dan XLSX) tanpa pustaka luar, untuk impor data induk. Hanya lembar pertama yang dibaca, isinya teks per sel (rumus dibaca hasil terakhirnya, gaya diabaikan). Angka tanggal Excel dikembalikan sebagai teks angka; pemanggil yang tahu kolomnya tanggal mengubahnya lewat tanggalDariSerialExcel.
- `bacaCsv`: CSV dengan pemisah koma atau titik koma (ditebak dari baris pertama), tanda kutip ganda, BOM dibuang.
- `buatCsv`: CSV berpemisah koma dengan BOM, supaya Excel membaca huruf non ASCII dengan benar.
- `BATAS_TERURAI`: ---------- ZIP (cukup untuk XLSX) ----------
- `BATAS_TERURAI`: Batas total isi zip yang boleh diurai untuk satu berkas XLSX (perlindungan zip bomb, temuan tinjau T1 no. 5).
- `bacaZip`: Indeks isi zip tanpa mengurai apa pun. `ambil(nama)` mengurai satu bagian saat dibutuhkan, dengan jatah ukuran terurai bersama untuk seluruh berkas, jadi bagian yang tidak dibaca (gambar, lembar lain) tidak pernah diurai.
- `bacaZip > eocd`: End of Central Directory dicari dari belakang (komentar zip boleh ada)
- `bacaZip > ambil`: metode lain (jarang di XLSX) tidak didukung
- `buatZip`: nama UTF-8
- `uraiEntitas`: ---------- XLSX ----------
- `amankanXml`: karakter kendali selain tab/baris baru tidak sah di XML
- `teksT`: Semua teks \<t> di dalam potongan XML, digabung (rich text punya beberapa \<r>\<t>).
- `indeksKolom`: "AB12" -> indeks kolom 0-based (27).
- `bacaXlsx`: Lembar pertama berkas XLSX sebagai teks per sel.
- `bacaXlsx > zip`: hanya workbook, relasinya, lembar pertama, dan sharedStrings yang diurai
- `bacaXlsx > jalurLembar`: lembar pertama menurut workbook.xml lalu relasinya; cadangan sheet1.xml
- `buatXlsx`: XLSX satu lembar, semua sel teks (inlineStr), baris pertama tebal sebagai kepala kolom.
- `tanggalDariSerialExcel`: Angka seri tanggal Excel (sistem 1900) ke "YYYY-MM-DD"; null bila bukan angka seri yang wajar.
- `bacaLembarKerja`: CSV atau XLSX menurut tanda tangan isi (zip = XLSX), bukan menurut nama berkas.

## src/lib/nomorCetak.ts

- `JENIS_NOMOR_CETAK`: Nomor cetak dokumen penjualan (D2 §3.7): nomor tampil per perusahaan menurut FormatNomor bertoken, terpisah dari nomor internal (PNW-, FJ-, dst.) yang tetap unik global. Penghitung dinaikkan atomik lewat INSERT ... ON CONFLICT ... RETURNING di transaksi dokumen pemanggil. Bukan "use server"; fungsi menerima klien dari pemanggil (alokasiNomorCetak hanya menerima klien transaksi).
- `JENIS_CETAK_KE_NOMOR`: Peta kosakata cetak D3 (enum JenisDokumenCetak, dipakai TemplateCetak) ke kosakata D2 (FormatNomor.jenis, JenisCetakPenjualan, rute /cetak/[jenis]) (SKEMA-CATATAN §9 no. 7).
- `TOKEN_POLA`: ---------- Pola dan periode ----------
- `isiPola`: Isi pola dengan nilai penghitung. Tahun dan bulan diambil dari tanggal dokumen di ZONA_WAKTU (tanggalIso), bukan jam server. {SEQ2}/{SEQ3}/{SEQ} hanya menambah nol di depan, tidak pernah memotong (12345 tetap "12345").
- `periodeReset`: Kunci periode penghitung: "2026" (TAHUNAN), "2026-09" (BULANAN), "-" (TIDAK_PERNAH), di ZONA_WAKTU.
- `periksaPola`: Validasi pola terhadap token dan jenis reset; mengembalikan pola yang sudah dipangkas.
- `bacaFormatNomor`: Validasi seluruh isian format nomor (D2 §3.7 "Validasi simpan format"), kecuali nomorTerakhir yang butuh basis data (setelNomorTerakhir). Kosong: prefiks dan kode "", digit 4, kunciDeret = jenis, reset TAHUNAN.
- `NOMOR_TERAKHIR_MAKS`: ---------- Penghitung ----------
- `NOMOR_TERAKHIR_MAKS`: Nilai tertinggi yang boleh disetel lewat setelNomorTerakhir.
- `setelNomorTerakhir`: Menyetel penghitung periode berjalan (periode dari `tanggal`, bawaan hari ini) untuk melanjutkan nomor manual lama (mis. D'Pro sudah sampai 080). Tidak boleh lebih kecil dari penghitung sekarang; pembandingan dan penulisan dalam satu pernyataan supaya tidak berpacu dengan alokasi yang sedang berjalan.
- `setelNomorTerakhir`: jauh di bawah batas kolom int supaya penghitung masih bisa naik dan melompati nomor terpakai
- `nomorCetakTerpakai`: Benar bila nomor cetak sudah dipakai dokumen lain berjenis sama di perusahaan itu (kecualiId = dokumen yang diubah).
- `daftarNomorCetakTerpakai`: Bagian dari `daftar` yang sudah dipakai dokumen berjenis sama di perusahaan itu (satu kueri berindeks).
- `bacaNomorCetakManual`: Nomor cetak isian manual: kosong = null (pemanggil lalu memakai alokasiNomorCetak); selain itu dipangkas, paling panjang 60, dan unik per perusahaan di tabel jenisnya. Disimpan apa adanya; penghitung tidak naik.
- `bacaNomorCetakManual > nomor`: NFC supaya nomor yang tampak sama juga sama bagi indeks unik
- `bacaNomorCetakManual`: kendali C0/C1, karakter format (arah teks, lebar nol, BOM), dan pemisah baris/paragraf Unicode
- `KlienTransaksi`: Klien transaksi saja. Prisma.TransactionClient sendiri masih menerima `db` (PrismaClient memuat semua kuncinya), jadi $connect (yang tidak ada di klien transaksi) dilarang supaya TypeScript menolak `db` biasa.
- `MAKS_LOMPAT_NOMOR_CETAK`: Paling banyak sekian nomor di atas penghitung yang diperiksa sebelum alokasi menyerah.
- `alokasiNomorCetak`: Alokasi nomor cetak di dalam transaksi dokumen yang sama. null bila perusahaan belum punya format untuk jenis itu atau formatnya nonaktif. ON CONFLICT ... RETURNING mengunci baris penghitung, jadi transaksi bersamaan tidak mendapat angka sama. Bila nomor hasil penghitung sudah dipakai (mis. nomor manual di depan penghitung), dipakai nomor bebas terkecil di atasnya (diperiksa per blok, paling jauh MAKS_LOMPAT_NOMOR_CETAK) dan penghitung dinaikkan ke nomor itu, supaya percobaan berikutnya tidak menabrak nomor yang sama lagi. Indeks unik [perusahaanId, nomorCetak] tetap penjaga terakhir.
- `alokasiNomorCetak`: 22003 integer out of range: penghitung sudah di batas kolom int (perbaikan tinjauan P10 butir 8)
- `alokasiNomorCetak`: blok pertama hanya nomor hasil penghitung (jalur biasa satu kueri), blok berikutnya UKURAN_BLOK_LOMPAT nomor
- `bentrokNomorCetak`: Benar bila galat adalah P2002 dari indeks unik [perusahaanId, nomorCetak] (nama indeks ada di meta adaptor).
- `simpanNomorCetak`: Menjalankan penulisan nomor cetak; P2002 pada unik nomor cetak (dua transaksi bersamaan memakai nomor sama) diterjemahkan menjadi pesan ramah (KONTRAK-TAMBAHAN P21/P23/P25). Galat lain diteruskan apa adanya.

## src/lib/pdf/buktiPengembalian.ts

Bukti Pengembalian Uang satu halaman untuk dua sisi. Pihak yang menyerahkan dan menerima bertukar menurut sisinya. Rute cetaknya memeriksa hak lihat, hak harga, dan perusahaan.

## src/lib/pdf/dokumenPenjualan.ts

- `pembacaMinimumLampiran`: Inti "Simpan PDF ke Lampiran" dokumen penjualan (D2 §6.2 baris simpanPdfDokumen, D3 §6.2). Server saja, bukan "use server": aksi src/lib/aksi/pdfPenjualan.ts memanggilnya sesudah wajibHakAksi, dan uji bisa memanggilnya dengan pengguna buatan. Urutan sama dengan rute GET /cetak/[jenis]/[id]: hak lihat dokumen, opsi dari formulir, dataCetakPenjualan, dataCetakUntukPengguna, renderPdfDokumenPenjualan. Hak unggah dan pembatasan folder diperiksa simpanBerkas (hak lampiran jenis dokumen atau berkas.buat).

  Berkas tersimpan dibaca siapa pun yang memegang hak lihat lampiran jenisnya, jadi isinya mengikuti pembaca paling sempit, bukan penyimpan (perbaikan tinjauan P45):

  - T1: PDF lampiran SELALU tanpa tanda tangan dan stempel gambar, apa pun isian formulirnya. PDF bertanda tangan hanya bisa diunduh langsung lewat rute GET oleh pemegang tanda-tangan-cetak.buat.
  - T3: data disaring dataCetakUntukPengguna untuk pengguna sintetis yang hanya memegang hak lihat registri lampiran jenis itu (pembacaMinimum), mis. kwitansi tanpa baris faktur, tagihan termin tanpa angka bayar.
- `pembacaMinimumLampiran`: Pengguna sintetis dengan hak minimum pembaca lampiran jenis cetak itu (hak lihat registri JENIS_LAMPIRAN).
- `simpanPdfDokumenPenjualan`: PDF tersimpan sebagai lampiran dokumennya (tag DOKUMEN, nama = nama unduhan rute GET). Versi lama tetap sebagai riwayat.
- `simpanPdfDokumenPenjualan`: `opsi.perekam` hanya untuk uji: merekam teks dan gambar PDF yang disimpan.
- `simpanPdfDokumenPenjualan`: PDF dokumen penjualan memuat angka uang, jadi peran tanpa harga tidak boleh membuatnya (tahap 1 butir 7)
- `simpanPdfDokumenPenjualan`: pesan GalatCetak dan GalatIsiTerlaluTinggi aman ditampilkan; galat render lain hanya dicatat (tinjauan P45 R2)

## src/lib/pdf/laporanKeuanganProyek.ts

- `Klien`: Laporan keuangan satu proyek dalam PDF (D5 §6.4, §6.5; D3 §3.9), padanan pdf_finance.py HKA. Server saja.

  - dataLaporanKeuanganProyek menyusun angka dari fungsi yang sama dengan halaman /proyek/[id]/keuangan (ringkasanKeuanganProyek dan rincianRealisasi), jadi PDF tidak pernah berbeda dari layar. Bagian bagi hasil dan pembayaran ke mitra hanya dimuat untuk pemegang bagi-hasil.lihat; tanpa hak itu baris bagi laba di biaya ikut dibuang (rincianRealisasi denganBagiHasil false) dan jumlahnya hanya tampil sebagai keterangan. Dokumen pendapatan disaring hak lihat per jenis, sama dengan tab Pendapatan.
  - buatPdfLaporanKeuanganProyek hanya menggambar (A4, Carlito, tanpa kop dan tanpa tanda tangan, angka gaya titik).
  - simpanLaporanKeuanganProyek menyimpan PDF ke jenis lampiran laporan-keuangan-proyek; aksi server di src/lib/aksi/laporanKeuanganProyek.ts memanggilnya sesudah wajibHakAksi. Berkas itu dibaca setiap pemegang anggaran-proyek.lihat, jadi isinya selalu versi lampiran (dataLaporanKeuanganLampiran, perbaikan tinjauan P45 T2): tanpa bagian bagi hasil, tanpa pembayaran ke mitra, tanpa baris bagi laba, dan pendapatan hanya sebagai total.
- `DataLaporanKeuanganProyek > biaya > baris`: urut tanggal naik, tanpa baris akun Bagi Hasil Mitra Proyek
- `DataLaporanKeuanganProyek > biaya > terpotong`: baris jurnal lebih banyak dari batas; tabel hanya memuat baris terbaru
- `DataLaporanKeuanganProyek > biaya > total`: Σ baris tabel
- `DataLaporanKeuanganProyek > biaya > dibayarPerusahaan`: biaya aktual dikurangi talangan mitra yang disetujui
- `DataLaporanKeuanganProyek > biaya > ditalangiMitra`: Σ talangan mitra yang disetujui (modal yang dikembalikan)
- `DataLaporanKeuanganProyek > biaya > bagiLabaTersembunyi`: Σ bagi laba mitra yang disembunyikan karena pembaca tanpa bagi-hasil.lihat; null bila pembaca memegangnya
- `DataLaporanKeuanganProyek > bagiHasil`: null bila pembaca tidak memegang bagi-hasil.lihat (D5 §9.1 B20)
- `DataLaporanKeuanganProyek > pembayaranMitra`: pembayaran ke mitra yang disetujui, urut tanggal naik; kosong tanpa bagi-hasil.lihat dan pembayaran-mitra.lihat
- `DataLaporanKeuanganProyek > versiLampiran`: true = versi lampiran berkas (hak minimum pembaca lampiran): pendapatan hanya total, tanpa daftar dokumen
- `dataLaporanKeuanganProyek`: Data laporan; null bila proyek tidak ada. Tidak memeriksa anggaran-proyek.lihat: rute dan aksi memeriksanya lebih dulu.
- `dataLaporanKeuanganProyek > pendapatan`:

  2. Pendapatan: jenis dan urutan sama dengan tab Pendapatan
- `dataLaporanKeuanganProyek > rinci`:

  4. Biaya aktual: rincian yang sama dengan tab Biaya, baris bagi laba tidak termasuk biaya aktual
- `dataLaporanKeuanganProyek > bh`:

  6. Pembayaran ke mitra: hanya yang disetujui (muatBagiHasil), urut tanggal naik
- `dataLaporanKeuanganLampiran`: Data laporan untuk berkas lampiran laporan-keuangan-proyek (perbaikan tinjauan P45 T2): disusun untuk pengguna sintetis yang hanya memegang hak lihat registri lampiran itu (anggaran-proyek.lihat), jadi tidak memuat bagi hasil, pembayaran ke mitra, baris bagi laba, maupun daftar dokumen pendapatan, apa pun hak penyimpannya.
- `namaBerkasLaporanKeuangan`: Nama berkas `Laporan-Keuangan-{kode}-{nama}.pdf` (D5 §6.4 butir 6, aturan HKA): dari nama proyek hanya huruf, angka, spasi, `-`, `_`, dipangkas, spasi menjadi `-`, paling panjang 60 karakter, kosong menjadi `proyek`.
- `nilaiUang`: Semua nilai uang laporan, untuk satu jumlah desimal per dokumen (pola desimalDokumen D3 §3.4).
- `buatPdfLaporanKeuanganProyek`: PDF laporan keuangan proyek (D5 §6.5). Galat GalatIsiTerlaluTinggi diteruskan ke pemanggil.
- `buatPdfLaporanKeuanganProyek > judulBagian`: Judul bagian 11 pt dengan jarak 7 mm di atasnya; `ruang` = tinggi yang harus muat bersama judul (mm).
- `buatPdfLaporanKeuanganProyek > kunciNilai`: Kunci-nilai tanpa garis; `kolom` dalam mm, baris berisi pasangan [label, nilai, tebal].
- `buatPdfLaporanKeuanganProyek`:

  1. Kepala
- `buatPdfLaporanKeuanganProyek`:

  1. Ringkasan
- `buatPdfLaporanKeuanganProyek`:

  2. Pendapatan
- `buatPdfLaporanKeuanganProyek`:

  3. Anggaran vs aktual
- `buatPdfLaporanKeuanganProyek`:

  4. Biaya aktual dan pembayar
- `buatPdfLaporanKeuanganProyek`: tinjauan P45 R1: jumlah baris yang benar-benar tercetak, karena baris bagi laba di dalam batas sudah dibuang
- `buatPdfLaporanKeuanganProyek > bh`:

  5. Penyelesaian dan bagi hasil (hanya bagi-hasil.lihat)
- `buatPdfLaporanKeuanganProyek`: padanan CondPageBreak(95 mm) HKA: bagian penyelesaian tidak dimulai di dasar halaman
- `buatPdfLaporanKeuanganProyek`:

  6. Pembayaran ke mitra
- `simpanLaporanKeuanganProyek`: ---------- Simpan ke berkas ----------
- `simpanLaporanKeuanganProyek`: Simpan laporan sebagai lampiran `laporan-keuangan-proyek` proyek itu (D5 §6.2 baris simpanLaporanKeuanganKeBerkas): hak lihat diperiksa di sini, hak unggah dan pembatasan folder diperiksa simpanBerkas (anggaran-proyek.ubah atau berkas.buat). Berkas bertag DOKUMEN; perusahaan, proyek, dan folder KEUANGAN diturunkan dari registri. Log UNGGAH (simpanBerkas) dan CETAK (meta disimpanKeBerkas, berkasId) ditulis dalam satu transaksi. Galat yang aman ditampilkan dilempar sebagai Error biasa.
- `simpanLaporanKeuanganProyek`: `opsiUji.perekam` hanya untuk uji: merekam teks PDF yang disimpan.
- `simpanLaporanKeuanganProyek`: GalatIsiTerlaluTinggi berpesan aman; galat lain hanya dicatat

## src/lib/penomoran.ts

- `nomorDokumenBerikutnya`: Nomor dokumen berurutan per prefix per tahun, mis. PSJ-2026-0007. Mengambil nomor terakhir yang ada (bukan count), jadi aman walau ada data yang pernah dihapus. Catatan: masih ada celah race condition kalau dua user submit di milidetik yang sama - unique constraint di kolom `nomor` akan menolak yang kedua, bukan diam-diam duplikat.
- `nomorDokumenTerkunci`: Satu-satunya cara aksi mengambil nomor. Kuncinya dipegang sampai transaksi selesai, jadi dipanggil sesudah semua kunci dokumen dan stok, tepat sebelum dokumennya dibuat. `nomorDokumenBerikutnya` tanpa kunci hanya untuk pratinjau di halaman faktur baru.
- `URUT_TERAKHIR_EMPAT_DIGIT`: Pencarian nomor terakhir mengurutkan teks, dan teks 9999 lebih besar daripada 10000. Mulai 9999 nomor terbesar dihitung sebagai angka dari semua nomor berawalan sama.

## src/lib/tipeBerkas.ts

- `KeluargaBerkas`: Jenis berkas yang diterima, nama tampil, dan kepala Content-Disposition (D7 §3.3.2, §3.3.3, §3.3.10). Murni (tanpa basis data), jadi boleh dipakai komponen klien. Tipe selalu ditentukan dari magic bytes yang harus cocok dengan keluarga ekstensinya; File.type dari klien tidak pernah dipercaya.
- `KeluargaBerkas`: Keluarga tampilan berkas (ikon di halaman Berkas).
- `TEKS`: Teks: tanpa byte 00 di 8 KB pertama dan seluruh isi UTF-8 sah.
- `EKSTENSI_DITERIMA`: Ekstensi yang diterima (untuk atribut accept di klien; server tetap memeriksa isi).
- `isiBerbahaya`: Isi yang selalu ditolak apa pun ekstensinya: program Windows (MZ), ELF, dan skrip (#!).
- `ekstensiNama`: Ekstensi huruf kecil dari nama asli, atau "" bila tidak ada.
- `deteksiTipe`: Deteksi tipe dari magic bytes (D7 §3.3.2). Ekstensi di luar tabel, isi yang tidak cocok, dan nama tanpa ekstensi ditolak.
- `keluargaDariMime`: Keluarga tampilan dari tipeMime tersimpan.
- `disajikanInline`: Benar bila berkas bertipe ini disajikan inline (gambar raster dan PDF).
- `potongAman`: Potong teks paling banyak `batas` unit UTF-16 tanpa membelah pasangan surrogate (emoji di batas ikut dibuang utuh), lalu ganti surrogate tunggal yang mungkin sudah ada dengan U+FFFD supaya hasilnya selalu UTF-16 sah.
- `utf16Sah`: Surrogate tunggal diganti U+FFFD (pengganti String.prototype.toWellFormed yang belum ada di lib ES2017).
- `bersihkanNamaBerkas`: Nama tampil yang aman (D7 §3.3.3): NFC, tanpa karakter kendali dan / \ : \* ? " \< > |, spasi rapi, tanpa titik/spasi di tepi, ekstensi hasil deteksi selalu di akhir (tidak ganda), total paling panjang 200 karakter. Tambahan dari D7: karakter format Unicode (Cf: pengatur arah teks seperti U+202E, lebar nol, BOM), kendali C1, dan pemisah baris/paragraf U+2028/U+2029 ikut dibuang supaya nama tidak bisa menyamarkan ekstensinya di tampilan. Pemotongan per code point, jadi emoji di batas tidak terbelah.
- `kepalaDisposisi`: Kepala Content-Disposition RFC 5987: filename ASCII aman dan filename\* UTF-8.
- `kepalaDisposisi > tersandi`: encodeURIComponent membiarkan ' ( ) \* ! yang bukan attr-char RFC 5987, jadi ikut disandikan. Surrogate tunggal diganti dulu karena encodeURIComponent melemparnya sebagai URIError.

## src/lib/tujuanDokumen.ts

- `SumberTujuan`: Tujuan dokumen penjualan yang diisi otomatis (permintaan user Desember 2026). Isian manual Kepada dan U.p. sudah dihapus dari formulir; kolom lama di basis data dibiarkan tetapi tidak dibaca lagi. Dipakai data cetak dan halaman detail, jadi yang tampil di layar sama dengan yang tercetak. Tanpa impor server supaya aman dipakai di mana saja.

  - Kepada: nama event untuk dokumen mode event (bila nama event diisi), selain itu nama pelanggan.
  - U.p.: nama kontak pelanggan, kalau kosong nama pelanggan. Dikosongkan bila sama persis dengan Kepada supaya nama yang sama tidak tercetak dua kali.
- `PERINGATAN_REKENING_KOSONG`: Pesan di dokumen cetak bila perusahaan penerbit belum punya nomor rekening (tidak pernah mengarang rekening).
