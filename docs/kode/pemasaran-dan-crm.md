# Catatan kode: pemasaran dan crm

CRM, konten, desain, iklan, mitra, dan pesan WhatsApp. Isinya alur status, penanggung jawab, dan aturan persetujuan.

Berkas yang dibahas:

- `src/komponen/beranda/PanelCrmBeranda.tsx`
- `src/komponen/beranda/PanelPemasaran.tsx`
- `src/komponen/crm/DaftarTindakLanjut.tsx`
- `src/komponen/crm/FilterLead.tsx`
- `src/komponen/crm/FormulirLead.tsx`
- `src/komponen/crm/FormulirTindakLanjut.tsx`
- `src/komponen/crm/LinimasaLead.tsx`
- `src/komponen/crm/PanelStatistikCrm.tsx`
- `src/komponen/crm/PapanPipeline.tsx`
- `src/komponen/iklan/FormulirIklan.tsx`
- `src/komponen/iklan/FormulirKampanye.tsx`
- `src/komponen/iklan/FormulirSetIklan.tsx`
- `src/komponen/pemasaran/KalenderKonten.tsx`
- `src/komponen/pemasaran/LaciKonten.tsx`
- `src/komponen/pemasaran/LaciTugasDesain.tsx`
- `src/komponen/pemasaran/LencanaPemasaran.tsx`
- `src/komponen/pemasaran/PengaturanDaftarPemasaran.tsx`
- `src/komponen/pemasaran/RiwayatRevisiDesain.tsx`
- `src/komponen/pengaturan/EditorSumberLead.tsx`
- `src/lib/aksi/crm.ts`
- `src/lib/aksi/desain.ts`
- `src/lib/aksi/iklan.ts`
- `src/lib/aksi/konten.ts`
- `src/lib/aksi/pengaturanPemasaran.ts`
- `src/lib/crm/aktivitas.ts`
- `src/lib/crm/daftar.ts`
- `src/lib/crm/isian.ts`
- `src/lib/crm/konversi.ts`
- `src/lib/crm/pengaturan.ts`
- `src/lib/crm/statistik.ts`
- `src/lib/desain.ts`
- `src/lib/iklan.ts`
- `src/lib/konten.ts`
- `src/lib/labelPemasaran.ts`
- `src/lib/mitra.ts`
- `src/lib/pemasaran.ts`
- `src/lib/whatsapp.ts`

## src/komponen/beranda/PanelCrmBeranda.tsx

- `PanelCrmBeranda`: Ringkasan CRM untuk tab "Penjualan & CRM" beranda (D4 §7.5). Angka dari statistikCrm menurut lingkup perusahaan. Pada lingkup gabungan tiap tindak lanjut diberi lencana perusahaan, sama dengan tab Tugas Saya. Tautan "Buka dasbor CRM" ke /crm/dasbor, dan judul tindak lanjut ke lead-nya (/crm/lead/{id}) atau ke /crm/tindak-lanjut bila tanpa lead.

## src/komponen/beranda/PanelPemasaran.tsx

- `muatDataPemasaran`: Data tab Pemasaran (D7 §3.5): konten bila konten.lihat, tugas desain bila tugas-desain.lihat, iklan bila kampanye.lihat. Bagian tanpa hak bernilai null dan kuerinya tidak dijalankan. Semua menurut lingkup perusahaan.
- `kali`: ROAS dua desimal dengan koma, mis. "3,84x".
- `TautanBuka`: Tautan "Buka ..." di kaki kartu, menuju halaman modul yang haknya sama dengan syarat kartu itu.
- `PanelPemasaran`: Tab "Pemasaran" beranda (D7 §7.4): kartu Konten, Tugas desain, dan Iklan Meta, masing-masing bersyarat hak, dengan tautan "Buka kalender konten" (konten.lihat), "Buka tugas desain" (tugas-desain.lihat), dan "Buka iklan" (kampanye.lihat). Judul konten mendatang membuka lacinya di Perencana Konten. Lencana memakai LencanaPemasaran.
- `PanelPemasaran`: Judul memakai lebar penuh; platform dan tanggal tidak dipatahkan; lencana boleh turun ke baris berikutnya.

## src/komponen/crm/DaftarTindakLanjut.tsx

- `TindakLanjutTampil`: Daftar tindak lanjut (D4 §7.3): judul, jatuh tempo, lencana status (Terlambat bila MENUNGGU dan sudah lewat), tautan lead (tidak tampil di detail lead), penerima, catatan, lalu tombol status, Ubah (di \<details>), dan Hapus. Tombol memakai pesanSuksesHalaman karena barisnya bisa hilang dari daftar tersaring sesudah aksi; halaman pemakai memasang \<PesanSuksesHalaman />.
- `TindakLanjutTampil > lead`: tidak dibutuhkan bila tampilLead false (detail lead)
- `DaftarTindakLanjut > bolehUbah`: lead.ubah: status dan ubah
- `DaftarTindakLanjut > bolehHapus`: lead.hapus
- `DaftarTindakLanjut > pengguna`: pilihan penerima untuk formulir ubah
- `DaftarTindakLanjut`: "" = penerima tetap (kontrak P22), juga untuk penerima yang sudah tidak memenuhi syarat

## src/komponen/crm/FilterLead.tsx

- `NilaiFilterLead`: Saringan lead (D4 §7.3), formulir GET tanpa JavaScript dengan gaya FilterPeriode. Dipakai daftar lead (lengkap) dan pipeline (ringkas: cari, sumber, dan PIC; tahap dan status sudah menjadi kolom papan). Nilai yang dipertahankan (q, tag, arsip, perusahaan) dikirim sebagai isian tersembunyi.
- `FilterLead > tahap`: tahap lingkup; di gabungan berisi perusahaan sehingga dikelompokkan per perusahaan
- `FilterLead > aturUlang`: alamat "Atur ulang" (tanpa saringan)
- `FilterLead`: mode ringkas (pipeline) tidak punya KontrolDaftar, jadi kotak cari ada di sini

## src/komponen/crm/FormulirLead.tsx

- `NilaiFormulirLead`: Isian lead (D4 §7.3, §3.1) di dalam FormulirAksi. Mode buat mengirim perusahaanId tersembunyi dan tahap awal; mode ubah tanpa tahap dan perusahaan. PIC: "" = bawaan (buat: pembuat; ubah: PIC tetap), "-" = tanpa PIC. Tag dikirim sebagai teks dipisah koma, field tambahan sebagai textarea "Nama: Nilai" per baris (kontrak P22).
- `FormulirLead > perusahaanId`: wajib untuk mode buat (isian tersembunyi)
- `FormulirLead > sumber`: nama sumber perusahaan lead; mode ubah menambah sumber lama bila sudah dihapus dari daftar
- `FormulirLead > pengguna`: pengguna aktif pemegang lead.lihat
- `FormulirLead > picLama`: PIC tersimpan yang sudah tidak memenuhi syarat (ditandai nonaktif supaya simpan tanpa mengubah PIC tidak gagal)
- `FormulirLead > tahapAwal`: tahap berjenis Berjalan, hanya mode buat
- `FormulirLead > picTerpilih`: PIC lama yang tidak lagi memenuhi syarat dikirim "" (PIC tetap), karena id-nya akan ditolak validasi server

## src/komponen/crm/FormulirTindakLanjut.tsx

- `FormulirTindakLanjut`: Formulir pengingat tindak lanjut baru (D4 §3.5, §7.3). Dari detail lead: leadId tersembunyi dan perusahaan mengikuti lead. Tanpa lead: halaman mengirim `kolomPerusahaan` (KolomPerusahaan) supaya gabungan wajib memilih. "Tugaskan ke" kosong = pembuat sendiri.
- `FormulirTindakLanjut > pengguna`: pengguna aktif pemegang lead.lihat
- `FormulirTindakLanjut > penggunaId`: pengguna sesi, tidak diulang di daftar karena sudah menjadi opsi "Saya"

## src/komponen/crm/LinimasaLead.tsx

- `AktivitasTampil`: Linimasa aktivitas lead (D4 §3.6): lencana jenis, teks yang dirangkai teksAktivitas (meta rusak memberi "?"), pelaku dan waktu. Catatan dicetak apa adanya dengan baris barunya.

## src/komponen/crm/PanelStatistikCrm.tsx

- `persen`: Isi dasbor CRM (D4 §7.5): empat KPI, corong pipeline per perusahaan, kinerja sales dan sumber, tren 6 bulan, dan tindak lanjut jatuh tempo. Semua angka dari statistikCrm (agregat di basis data). Kartu "Pendapatan lunas" hanya untuk pemegang faktur.lihat; tanpa hak itu diganti "Tingkat konversi".

## src/komponen/crm/PapanPipeline.tsx

- `PapanPipeline`: Papan pipeline lead (D4 §3.11, §7.3) di atas Kanban generik P15. Kartu diseret atau dipindah lewat "Pindah ke tahap"; tujuan berjenis Kalah membuka dialog alasan wajib. Validasinya diulang di server (pindahTahapLead menolak Kalah tanpa alasan), jadi dialog di sini hanya kemudahan. Tanpa lead.ubah papan hanya-baca.
- `PapanPipeline > kolomKalah`: id tahap berjenis Kalah

## src/komponen/iklan/FormulirIklan.tsx

- `KelompokKreatif`: Pilihan kreatif: berkas yang terlihat bagi pembaca, dikelompokkan menurut asalnya.
- `FormulirIklan`: Formulir iklan (D6 §7.8 no. 4), di dalam \<details> halaman detail kampanye. Pilihan kreatif berasal dari lampiran kampanye dan berkas hasil tugas desain yang menaut kampanye ini, keduanya sudah disaring hak lihat pembaca; nilai sekarang selalu ikut (kreatif yang tidak terlihat ditulis "Berkas tersembunyi" supaya tidak terlepas saat disimpan). Server tetap memeriksa perusahaan dan hak lihat berkas.
- `FormulirIklan > kreatifSekarang`: kreatif iklan ini bila tidak ada di `kreatif` (mis. tersembunyi bagi pembaca atau sudah dibuang)

## src/komponen/iklan/FormulirKampanye.tsx

- `FormulirKampanye`: Formulir kampanye iklan (D6 §7.7) untuk halaman baru dan ubah. Perusahaan hanya diisi saat membuat (KolomPerusahaan: baca saja di lingkup satu perusahaan, pilihan wajib di gabungan); saat ubah perusahaan tidak bisa diganti.
- `FormulirKampanye > buat`: isian perusahaan untuk kampanye baru; tanpa ini formulir ubah
- `FormulirKampanye > proyek`: pilihan proyek, `label` sudah berawalan kode perusahaan bila perlu

## src/komponen/iklan/FormulirSetIklan.tsx

- `FormulirSetIklan`: Formulir set iklan (D6 §7.8 no. 3), dipakai di dalam \<details> halaman detail kampanye. `awalan` membuat id isian unik per formulir (mis. "ubah-set-{id}-", spec/06 §7.2).

## src/komponen/pemasaran/KalenderKonten.tsx

- `SelKalenderKonten`: Kisi kalender bulanan Perencana Konten (D6 §7.2 no. 3, §7.13). Selalu 42 sel mulai Senin (gridKalender). Tiap konten menaut ke laci konten. Bila boleh membuat konten, klik dua kali sel membuka laci konten baru bertanggal itu, dan tiap sel punya tombol kecil "add" untuk papan ketik dan layar sentuh (tampil saat fokus atau hover, selalu tampil di layar sempit). Tanpa impor basis data; semua label tanggal disiapkan server.
- `SelKalenderKonten > hari`: angka hari, mis. "18"
- `SelKalenderKonten > label`: tanggal untuk aria-label, mis. "18 Nov 2026"
- `KalenderKonten > hrefBaru`: URL laci konten baru (sudah berisi "?...konten=baru"); komponen menambah "&tanggal=YYYY-MM-DD"
- `KalenderKonten`: klik dua kali pada tautan konten atau tombol tambah di dalam sel bukan permintaan konten baru

## src/komponen/pemasaran/LaciKonten.tsx

- `STATUS_PENYETUJU`: Laci konten di Perencana Konten (D6 §7.3). Dibuka lewat ?konten=id atau ?konten=baru. Komponen server: membaca detail konten, pilihan formulir, dan hak pembaca sendiri, lalu merender isinya di dalam Laci (klien). Konten milik perusahaan di luar lingkup aktif hanya memberi pemberitahuan (D6 §3.0 no. 5). Tombol hanya disembunyikan menurut hak; aksi server tetap memeriksa hak dan keadaan konten.
- `denganNilai`: Pilihan dengan nilai sekarang selalu ikut, walau sudah tidak ada di daftar.
- `LaciKonten > kembali`: query string tampilan sekarang (tanpa konten dan tanggal), dikirim sebagai isian tersembunyi `kembali`
- `LaciKonten > tanggalAwal`: prapengisian tanggal terbit konten baru ("YYYY-MM-DD")
- `LaciKonten > proyekAwal`: prapengisian proyek konten baru (saringan halaman yang menunjuk satu proyek)
- `LaciKonten > k`: perusahaan yang tidak boleh diakses diperlakukan sama dengan data yang tidak ada (temuan tinjau T1 no. 1)
- `LaciKonten`: pola daftarProyekAktif (tanpa batal dan arsip) ditambah perusahaan, untuk kode perusahaan di lingkup gabungan
- `LaciKonten > pengaturan`: Konten baru di lingkup gabungan belum punya perusahaan: pilihan jenis dan pilar = gabungan daftar semua perusahaan aktif.
- `LaciKonten > desainBelumBeres`: dari detailKonten, jadi tetap benar bagi pembaca tanpa tugas-desain.lihat (perbaikan tinjauan P43 R5)
- `LaciKonten`: detailKonten tidak mengirim tugas aktif kepada pembaca tanpa tugas-desain.lihat (perbaikan tinjauan P41 R4)
- `IsianKirimDesain`: Empat isian "Kirim ke desain" (D6 §3.1.5): nama berawalan `desain` di formulir konten, tanpa awalan di formulir kecil.

## src/komponen/pemasaran/LaciTugasDesain.tsx

- `STATUS_JALUR_SENDIRI`: Laci tugas desain (D6 §7.5). Dibuka lewat ?tugas=id atau ?tugas=baru (prapengisian ?konten= dan ?kampanye=). Komponen server: membaca detail tugas, pilihan formulir, dan hak pembaca sendiri. Tugas milik perusahaan di luar lingkup aktif hanya memberi pemberitahuan (D6 §3.0 no. 5). Konten atau kampanye terkait yang tidak boleh dilihat pembaca dikirim ulang sebagai isian tersembunyi, karena ubah tugas mengganti semua isian. Berkas hasil memakai jenis lampiran hasil-desain bertag HASIL (kontrak P40).
- `LaciTugasDesain > kembali`: query string tampilan sekarang (tanpa tugas, konten, kampanye), dikirim sebagai isian tersembunyi `kembali`
- `LaciTugasDesain > t`: perusahaan yang tidak boleh diakses diperlakukan sama dengan data yang tidak ada (temuan tinjau T1 no. 1)
- `LaciTugasDesain`: prapengisian tugas baru dari konten atau kampanye (hanya yang aktif dan boleh dilihat pembaca)
- `LaciTugasDesain > kontenPrefill`: perusahaan yang tidak boleh diakses diperlakukan sama dengan data yang tidak ada (temuan tinjau T1 no. 1)
- `LaciTugasDesain`: induk prapengisian milik perusahaan di luar lingkup aktif: hanya pemberitahuan, tanpa formulir dan tanpa membaca pilihan perusahaan itu (perbaikan tinjauan P43 R1, D6 §3.0 no. 5)
- `LaciTugasDesain > kontenTerkunci`: Konten yang kuncinya dipegang tugas ini hanya boleh dilepas atau diganti peninjau atau pemegang tugas-desain.hapus (penjaga ubahTugasDesain). Pembaca lain melihatnya sebagai teks dan nilainya dikirim tersembunyi (tinjauan P43 R5).

## src/komponen/pemasaran/LencanaPemasaran.tsx

- `Lencana`: Lencana modul Pemasaran (D6 §7.10, §7.12). Satu komponen per enum, dengan peta bertipe Record\<Enum, ...> dari labelPemasaran.ts, karena enum yang berbeda memakai kunci yang sama (DISETUJUI, DITINJAU, SELESAI). Tanpa hook, jadi bisa dipakai di komponen server maupun klien.
- `LencanaPersetujuanKonten`: Tidak merender apa pun untuk TIDAK_ADA.
- `TitikPlatform`: Titik warna platform; `denganLabel` menambah nama platform di sebelahnya.

## src/komponen/pemasaran/PengaturanDaftarPemasaran.tsx

- `PengaturanDaftarPemasaran`: Editor daftar jenis dan pilar konten satu perusahaan (D6 §7.9). Dipasang halaman Daftar Pilihan (P44) sebagai bagian "Jenis & pilar konten"; halaman itu yang memegang wajibHak dan pilihan perusahaan. Isi awal dari ambilPengaturanPemasaran (bawaan bila perusahaan belum punya baris). Id isian berawalan perusahaan supaya unik bila beberapa editor tampil di satu halaman.

## src/komponen/pemasaran/RiwayatRevisiDesain.tsx

- `RiwayatRevisiDesain`: Riwayat revisi desain (D6 §7.5 no. 7), terbaru dulu. Daftar berkas dibaca dari salinan JSON, tetapi hanya berkas yang lolos ambilBerkasTerlihat bagi pembaca yang diberi nama dan tautan /api/berkas/{id}. Berkas yang sudah dibuang atau tersembunyi bagi pembaca (folder, proyek, slot kop) tampil "Berkas tidak tersedia" tanpa nama (perbaikan tinjauan P43 R4).

## src/komponen/pengaturan/EditorSumberLead.tsx

- `EditorSumberLead`: Editor sumber lead satu perusahaan di halaman Daftar Pilihan (P44 e.12). Memakai aksi dan hak Pengaturan CRM yang sudah ada (tambahSumberLead dan hapusSumberLead, wajib pengaturan-crm.ubah); halaman pemasang memegang wajibHak, pilihan perusahaan aktif, dan hanya memasang komponen ini bila pengguna memegang pengaturan-crm.ubah. Perusahaan yang belum punya baris sumber menampilkan daftar bawaan tanpa tombol hapus: menambah sumber pertama menyalin bawaan lebih dulu (pastikanBawaanCrm di aksi), baru sesudah itu butir bisa dihapus.
- `EditorSumberLead > sumber`: baris sumber milik perusahaan; kosong = belum diatur
- `EditorSumberLead > bawaan`: daftar yang tampil bila belum diatur

## src/lib/aksi/crm.ts

- `RUTE_LEAD`: Aksi CRM (D4 §6.2): lead, pindah tahap, catatan, arsip dan pulihkan, konversi ke pelanggan, tindak lanjut, serta pengaturan tahap pipeline dan sumber lead per perusahaan. Setiap aksi memanggil wajibHakAksi lebih dulu; versi ...Formulir membungkus versi lempar dengan jalankanFormulir. Argumen hasil .bind bisa diubah klien, jadi setiap aksi ber-id memeriksa ulang keberadaan, arsip, dan perusahaan barisnya. CRM tidak pernah membuat jurnal (D4 §4).
- `RUTE_DAFTAR_PILIHAN`: Daftar Pilihan menanam editor sumber lead, jadi ikut disegarkan.
- `pastikanLeadTerakses`: Lead ada dan perusahaannya boleh diakses pengguna (temuan tinjau T1 no. 1); selain itu galat "Lead tidak ditemukan".
- `isian`: Teks isian dipangkas (kosong = "").
- `buatLead > id`: kunci bersama lebih dulu, baru bawaan: urutan sama dengan aksi pengaturan (kunci eksklusif lalu bawaan), jadi sisipan tahap bawaan pertama kali tidak bisa saling menunggu dengan tambah tahap atau sumber (tinjauan P22 R1)
- `ubahLead`: Ubah isian lead tanpa tahap dan perusahaan (D4 §3.4). Tidak ada perubahan = tidak menulis apa pun.
- `pindahTahapLead`: Pindah tahap (D4 §3.3): tahap tujuan milik perusahaan lead; Kalah wajib alasan; tahap sama = tanpa menulis apa pun. Update bersyarat tahap lama mencegah meta "dari" yang salah saat dua orang memindah bersamaan.
- `pindahTahapLead > pic`: PIC bisa kehilangan lead.lihat atau dinonaktifkan sesudah ditetapkan: periksa ulang sebelum memberi tahu (tinjauan P22 R3)
- `pindahTahapLeadDariPapan`: Jalur papan kanban (seret atau pilihan "Pindah ke tahap"); validasi sama persis dengan formulir.
- `SudahDikonversi`: ---------- Konversi ke pelanggan (D4 §3.7, §6.5) ----------
- `SudahDikonversi`: Penanda internal: lead sudah diklaim transaksi lain. Tidak pernah keluar dari aksi.
- `kodeBentrok`: P2002 pada kolom kode Pelanggan (meta adaptor memuat nama indeks atau kolom).
- `tujuanSesudahKonversi`: Sesudah konversi: formulir penawaran bila diminta dan tidak terhalang perusahaan lead (tinjauan P32 S1), selain itu detail lead.
- `konversiLeadKePelanggan`: Konversi lead menjadi pelanggan baru. Klaim lead atomik (updateMany bersyarat pelangganId null) di transaksi yang sama dengan pembuatan pelanggan: dua klik bersamaan menghasilkan tepat satu pelanggan. Lead yang sudah berpelanggan dianggap sukses (idempoten).
- `konversiLeadKePelanggan > penjual`: karyawan per perusahaan: utamakan karyawan PIC di perusahaan lead, kalau tidak ada yang paling dulu dibuat
- `tautkanLeadKePelanggan`: Tautkan lead ke pelanggan yang sudah ada; data pelanggan tidak diubah. Lead yang sudah berpelanggan: idempoten.
- `bacaJudul`: ---------- Tindak lanjut (D4 §3.5) ----------
- `buatTindakLanjut > perusahaanTanpaLead`: perusahaan dari lead (isian perusahaanId diabaikan); tanpa lead lewat perusahaanDokumenBaru
- `tindakLanjutTerbuka`: Tindak lanjut di dalam transaksi: ada, dan bila berlead, lead tidak terarsip (lead dikunci FOR SHARE supaya arsip menunggu). Mengembalikan baris tindak lanjut.
- `ubahTindakLanjut`: Ubah judul, jatuh tempo, catatan, penerima. Jatuh tempo atau penerima berubah = pengingat dikirim lagi (diingatkanPada null), supaya penerima baru tetap diingatkan walau penerima lama sudah (tinjauan P22 S1).
- `ubahStatusTindakLanjut`: Status MENUNGGU, SELESAI, DIBATALKAN ke segala arah; sama = tanpa menulis apa pun.
- `RUTE_PENGATURAN_TAHAP`: ---------- Pengaturan tahap pipeline dan sumber lead (D4 §3.2) ----------
- `pastikanNamaTahapBebas`: Nama tahap belum dipakai tahap lain perusahaan itu (tanpa beda huruf besar).
- `tambahTahapLead`: Tambah tahap: Berjalan disisipkan setelah tahap Berjalan terakhir; Menang dan Kalah di akhir.
- `tahapTerkunci`: Tahap dibaca dari basis data (perusahaan dari baris tahap, bukan dari klien) lalu dikunci pengaturan perusahaannya.
- `ubahTahapLead`: Ubah nama dan jenis. Jenis tahap yang dipakai lead mana pun (termasuk terarsip) tidak bisa diubah.
- `geserTahapLead`: Geser tahap satu langkah (tukar urutan dengan tetangga).
- `hapusTahapLead`: Hapus tahap yang tidak dipakai lead mana pun (termasuk terarsip); urutan dirapikan lagi.
- `hapusSumberLead`: Hapus sumber; lead yang memakainya tetap menyimpan teksnya. Sumber terakhir tidak bisa dihapus.

## src/lib/aksi/desain.ts

- `RUTE_DESAIN`: Aksi Tugas Desain (D6 §6.3). Setiap aksi memanggil wajibHakAksi lebih dulu, membaca isian di luar transaksi, lalu menulis tugas, riwayat revisi, log, dan notifikasi N5 sampai N10 di satu transaksi. Urutan kunci sama dengan aksi konten: konten yang ditaut lebih dulu, baru baris tugas. Modul ini tidak membuat jurnal (D6 §4).
- `terjemahkanUnikTugas`: Galat unik kunciKontenAktif (dua penautan serentak) menjadi pesan yang sama dengan pemeriksaan biasa.
- `buatTugasDesain`: Buat tugas desain manual (D6 §6.3): perusahaan dan proyek kosong diwarisi dari konten lalu kampanye terkait, desainer yang diisi menjadikan status Permintaan sebagai Ditugaskan, konten yang ditaut naik ke Desain, dan peninjau yang membuat langsung Disetujui mencatat revisi #0 beserta N8 dan N10.
- `buatTugasDesain > induk`: anak mewarisi perusahaan induknya; isian perusahaan hanya dipakai tugas tanpa konten dan kampanye (D6 §3.0 no. 5)
- `ubahTugasDesain`: Ubah tugas desain (D6 §6.3): ganti semua isian, status lewat penjaga, desainer berganti dicatat TUGASKAN dengan N5, konten baru ditaut dikunci lalu dinaikkan, proyek berubah memindah lampiran (referensi dan hasil), lalu "Simpan & ajukan untuk ditinjau" (lanjut=tinjau) di transaksi yang sama.
- `ubahTugasDesain > rujukan`: konten yang baru ditaut dikunci di bacaRujukanTugas sebelum baris tugas, urutan kunci sama dengan ubahKonten
- `ubahTugasDesain`: Melepas atau mengganti konten yang kuncinya dipegang tugas ini membuka penjaga "desain harus disetujui dulu" di konten lama, jadi butuh hak yang sama kuatnya dengan arsip tugas atau tinjauan (perbaikan tinjauan P41 S1).
- `ubahTugasDesain > tinjauUlang`: Tugas yang sudah Disetujui atau Selesai dipindah ke konten lain belum pernah ditinjau untuk konten itu: kembali ke Ditugaskan (Permintaan bila tanpa desainer) lewat terapkanStatusDesain, dengan log STATUS dan N7.
- `ubahTugasDesain > otomatis`: desainer diisi pada tugas yang memang masih Permintaan: disimpan Ditugaskan tanpa N7 (N5 penugasan sudah memberi tahu). Status lama selain Permintaan mengikuti jalur biasa (perbaikan tinjauan P41 S2).
- `ubahTugasDesain`: Permintaan dengan desainer terisi tidak boleh tersimpan (D6 §3.2.2), jadi tugas yang sudah lewat Permintaan hanya bisa kembali ke sana sesudah desainernya dikosongkan (perbaikan tinjauan P43 R2)
- `pindahStatusDesain`: Pindah status dari papan atau tombol pindah (D6 §3.2.2): Ditinjau lewat ajukan tinjauan, Disetujui lewat setujui langsung, Revisi lewat minta revisi dengan `catatan` dari dialog kolom Revisi.
- `pindahStatusDesainDariPapan`: Prop `pindah` komponen Kanban (D4 §7.4): `alasan` = catatan dialog kolom Revisi.
- `tinjauDesain`: Tinjau desain (D6 §3.2.4): hanya dari Ditinjau; SETUJUI atau REVISI dengan catatan wajib.
- `arsipkanTugasDesain`: Arsip lunak (D6 §3.2.5): kunci konten dilepas, jadi konten boleh dikirim ke desain lagi dan diajukan tanpa syarat.

## src/lib/aksi/iklan.ts

- `Klien`: Aksi Perencana Iklan Meta (D6 §6.4): kampanye, set iklan, iklan, dan laporan harian. Setiap aksi memanggil wajibHakAksi lebih dulu. Aksi anak memastikan kampanye induknya aktif dan, untuk aksi ber-id anak, membaca kampanyeId dari basis data (argumen .bind bisa diubah klien, S06 §7.3). Data iklan diketik manual tanpa integrasi API Meta, tidak menjurnal, dan tidak mengirim notifikasi (D6 §3.3 no. 9).
- `ubahKampanye`: Ubah kampanye (perusahaan tidak bisa diubah). Status berubah dicatat STATUS; proyek berubah memindah lampiran.
- `arsipkanKampanye`: Arsip lunak (D6 §3.3 no. 8): set iklan, iklan, dan laporan tidak diubah tetapi ikut tersembunyi.
- `setIklanAktif`: Set iklan beserta kampanye aktifnya; kampanyeId dibaca dari basis data.
- `ubahSetIklan`: Ubah set iklan; kampanyenya tidak bisa diganti (menutup S04 §11.1 no. 7).
- `hapusSetIklan`: Hapus fisik set iklan; ditolak bila masih berisi iklan (FK Restrict sebagai pengaman).
- `pastikanKreatif`: Berkas kreatif (D6 §3.3 no. 3): berkas yang terlihat bagi pelaku menurut ambilBerkasTerlihat (belum dibuang, isi belum dihapus, hak lihat, folder dan proyek tidak tersembunyi, dan aturan slot tanda tangan dan stempel kop), lalu milik perusahaan kampanye (perbaikan tinjauan P41 R3). Semua kegagalan memakai pesan yang sama supaya keberadaan berkas lain tidak terbaca.
- `pastikanSetMilik`: Set iklan tujuan harus milik kampanye yang sama.
- `ubahIklan`: Ubah iklan; boleh pindah ke set iklan lain di kampanye yang sama. Kreatif yang tidak berubah tidak diperiksa ulang.
- `pastikanTanggalBebas`: Satu laporan per kampanye per tanggal (P-65): diperiksa dengan rentang hari, @@unique sebagai pengaman.
- `catatMetrikIklan > kampanye`: kunci eksklusif kampanye: dua laporan bertanggal sama yang dikirim serentak diperiksa bergiliran
- `ubahMetrikIklan`: Ubah laporan: semua isian diganti, termasuk nilai manual yang dikosongkan (kembali dihitung otomatis).

## src/lib/aksi/konten.ts

- `RUTE_KONTEN`: Aksi Perencana Konten (D6 §6.2). Setiap aksi memanggil wajibHakAksi lebih dulu, membaca isian di luar transaksi, lalu menulis data, riwayat persetujuan, log, dan notifikasi di satu transaksi yang diawali kunci baris konten. Argumen hasil .bind bisa diubah klien, jadi setiap aksi ber-id membaca ulang konten dan menolak yang sudah diarsipkan. Modul ini tidak membuat jurnal (D6 §4).
- `terjemahkanUnikTugas`: Galat unik kunciKontenAktif (dua klik serentak) menjadi pesan yang sama dengan pemeriksaan biasa (D6 §3.1.5 no. 4).
- `bidangBerubah`: Nama bidang yang berubah antara konten lama dan data baru (untuk log UBAH; kosong = tidak ada perubahan).
- `ubahKonten`: Ubah konten (D6 §6.2): ganti semua isian, status lewat penjaga dan efeknya, proyek baru ikut ke tugas desain aktif yang mewarisinya dan ke lampiran, lalu tindak lanjut "Simpan & ajukan persetujuan" (lanjut=ajukan) atau "Simpan & kirim ke desain" (lanjut=desain) di transaksi yang sama, supaya desainer selalu membaca brief yang baru disimpan.
- `ubahKonten > tugas`: tugas aktif ikut pindah hanya bila proyeknya memang warisan konten (D6 §3.2.5)
- `pindahStatusKonten`: Pindah status dari papan kanban atau tombol pindah (D6 §6.2). Tujuan Ditinjau dialihkan ke ajukan persetujuan.
- `pindahStatusKontenDariPapan`: Prop `pindah` komponen Kanban (D4 §7.4, parameter ketiga alasan diabaikan karena konten tidak memakai dialog alasan; fungsi dengan parameter lebih sedikit tetap cocok dengan tipe prop itu).
- `arsipkanKonten`: Arsip lunak (D6 §3.1.6): riwayat, lampiran, dan tugas desain yang tertaut tidak diubah.
- `kirimKeDesain`: ---------- Kirim ke desain ----------
- `kirimKeDesain`: Kirim ke desain lewat formulir kecil (D6 §3.1.5), untuk pemegang tugas-desain.buat yang mungkin tidak punya konten.ubah (mis. peran IKLAN). Hak kedua konten.lihat diperiksa sesudah hak aksi, urutan sama dengan HKA.

## src/lib/aksi/pengaturanPemasaran.ts

- `bacaDaftar`: Aksi daftar jenis dan pilar konten per perusahaan (D6 §6.5). Hak sementara pengaturan.tulis (sama dengan settings.edit HKA yang hanya Owner); bila halaman Daftar Pilihan menetapkan kunci lain, cukup ganti wajibHakAksi. Kedua larik selalu dikirim saat menyimpan (M-5).
- `simpanPengaturanPemasaran`: perusahaan di luar AksesPerusahaan pengguna = tidak ditemukan (temuan tinjau T1 no. 1)

## src/lib/crm/aktivitas.ts

- `LABEL_JENIS_AKTIVITAS`: Lencana jenis aktivitas linimasa (D4 §3.6).
- `LABEL_BIDANG_LEAD`: Bidang lead yang dibandingkan saat ubah, berurutan (D4 §3.4), dengan label linimasa.
- `bedaLead`: Bidang yang berubah, berurutan (D4 §3.4): teks kosong = null, nilai estimasi dengan Decimal.equals, tag sebagai himpunan, field tambahan sebagai himpunan pasangan (urutan diabaikan).
- `catatAktivitasLead`: ---------- Linimasa ----------
- `catatAktivitasLead`: Satu entri linimasa lead. `pengguna` boleh pengguna semu skrip uji (disimpan tanpa penggunaId).
- `teksAktivitas`: Teks tampil entri linimasa (D4 §3.6), dirangkai dari jenis dan meta. Meta yang rusak atau tidak lengkap tidak melempar: kunci yang hilang tampil "?".
- `tautanLeadNotifikasi`: ---------- Notifikasi dan log ----------
- `tautanLeadNotifikasi`: Tautan notifikasi lead ke halaman detailnya (D4 §3.14). Tipe tetap string | null supaya pemanggil lama tidak berubah.
- `tautanTindakLanjutNotifikasi`: Tautan notifikasi tindak lanjut: detail lead bila berlead, selain itu daftar tindak lanjut (D4 §3.14).
- `beritahu`: Notifikasi CRM (D4 §3.14) di transaksi aksi pemicu. Penerima null, "skrip-uji", duplikat, dan pelaku dibuang (kirimNotifikasi); daftar kosong tidak menulis apa pun.
- `catatLogCrm`: Log aktivitas modul crm (D4 §3.15). Panggil dengan tx yang sama dengan perubahan datanya.

## src/lib/crm/daftar.ts

- `FilterLead`: ---------- Daftar, cari, filter ----------
- `FilterLead > pic`: id pengguna, "saya", atau "tanpa"
- `FilterLead > arsip`: true = hanya lead terarsip (halaman memastikan hak lead.hapus)
- `whereLead`: Klausa daftar lead (D4 §3.10): semua saringan digabung AND, ditambah perusahaan lingkup bila bukan gabungan. Nilai yang tidak dikenal diabaikan. Pencarian teks pada nama, nama usaha, email, telepon, WhatsApp, dan tag utuh.
- `URUTAN_LEAD`: Urutan daftar lead (D4 §3.10); nilai lain = terbaru.
- `cariLead`: Pencarian global lead (D4 §8 no. 17, D7): minimal 2 karakter, tanpa lead terarsip, mengikuti lingkup (null = gabungan), 10 terbaru. Pemanggil memeriksa hak lead.lihat.
- `tautanLeadTahap`: Tautan "{n} lainnya" kolom pipeline ke daftar lead (tinjauan P32 R3): tahap ditambah saringan pipeline yang aktif (q, sumber, pic; nama parameternya sama di daftar lead), supaya daftar yang dibuka berisi lead yang sama dengan hitungan kolom.

## src/lib/crm/isian.ts

- `NILAI_ESTIMASI_MAKS`: Batas nilai estimasi sama dengan batas uang data induk (Decimal(18, 2)).
- `teks`: Teks dipangkas; kosong = null.
- `panjang`: Panjang per code point (emoji dihitung satu).
- `rapikanSpasi`: Spasi ganda dirapikan (nama tahap, sumber, tag).
- `kunciNama`: Kunci pembanding tanpa beda huruf besar.
- `bacaTag`: Tag: dipisah koma, dirapikan, huruf kecil, tanpa duplikat; maksimal 20, tiap tag maksimal 40 karakter.
- `bacaFieldTambahan`: Field tambahan: satu pasangan per baris "Nama: Nilai" (dipisah titik dua pertama). Baris kosong dilewati. Nama sama tanpa beda huruf besar: yang terakhir menimpa (HKA). Maksimal 30 pasangan.
- `pasanganFieldTambahan`: Field tambahan tersimpan (JSON) sebagai pasangan teks; nilai bukan teks diabaikan.
- `teksFieldTambahan`: Isi textarea field tambahan untuk formulir ubah (kebalikan bacaFieldTambahan).
- `bacaNilaiEstimasi`: Nilai estimasi: kosong = 0, uang() 2 desimal, tidak negatif, paling besar 9999999999999999,99.
- `IsianLead > sumber`: Mentah dari formulir; nama baku dicocokkan validasiRujukanLead
- `IsianLead > picId`: "" = bawaan, "-" = tanpa PIC, selain itu id pengguna
- `IsianLead > tahapId`: Hanya saat buat; "" = tahap urutan terkecil
- `bacaIsianLead`: Validasi murni isian lead (D4 §3.1), tanpa rujukan basis data. Mode ubah mengabaikan tahapId.
- `bacaJatuhTempoTindakLanjut`: ---------- Waktu tindak lanjut ----------
- `bacaJatuhTempoTindakLanjut`: Jatuh tempo tindak lanjut dari isian datetime-local (jam dinding zona usaha), tahun 2000-2100.

## src/lib/crm/konversi.ts

- `kunciLeadAktif`: ---------- Lead aktif, penawaran ----------
- `kunciLeadAktif`: Mengunci baris lead (FOR SHARE) di transaksi pemanggil lalu memastikan lead ada dan tidak terarsip. Arsip lead (update) menunggu sampai transaksi ini selesai, jadi data yang ditulis bersama lead tidak bisa menyusul arsip.
- `pastikanLeadUntukPenawaran`: Penawaran dari lead (D4 §3.8, dipakai buatPenawaran P23 di dalam transaksinya): lead ada dan tidak terarsip, dan milik perusahaan penawaran. perusahaanId null = pemeriksaan perusahaan dilewati.
- `halanganPenawaranLead`: Halangan membuka formulir penawaran baru dari lead (tinjauan P32 S1). Halaman penawaran baru (P26) mencari lead di perusahaan formulir (`perusahaanFormulir(lingkup)`: perusahaan lingkup bila satu perusahaan aktif, null di gabungan dan lingkup arsip) dan hanya bila perusahaan lead aktif. Di luar itu formulirnya menolak lead dan terbuka kosong, jadi tombol dan pengalihan dari lead dimatikan dengan pesan ini. null = boleh.
- `rutePenawaranLead`: Rute formulir penawaran baru dari lead, atau null bila lead tidak ada atau ada halangan (halanganPenawaranLead).
- `POLA_KODE_PELANGGAN_MANUAL`: ---------- Konversi ke pelanggan ----------
- `POLA_KODE_PELANGGAN_OTOMATIS`: Pola kode otomatis. Kode manual berpola ini ditolak saat konversi (tinjauan P22 R4): kode manual seperti PLG-2026-999999999 membuat nomor berikutnya 10 digit, di luar jangkauan MAX, sehingga setiap konversi otomatis tahun itu bentrok.
- `MAKS_NOMOR_PELANGGAN_OTOMATIS`: Nomor terbesar yang dibaca MAX (9 digit, muat di INTEGER).
- `kodePelangganBerikutnya`: Kode pelanggan otomatis PLG-{tahun}-{NNNN}; tahun dari zona usaha (bukan jam server). Bila nomor terbesar sudah mencapai batas 9 digit (kode itu dibuat manual dari Data Induk), galat menyebut kodenya alih-alih bentrok berulang.
- `kodePelangganBerikutnya`: posisi wajib ::int: substring(teks FROM teks) adalah bentuk pola regex, bukan posisi
- `angkaTelepon`: Angka telepon untuk pembanding: hanya digit, awalan 62 menjadi 0.
- `cariPelangganMirip`: Pelanggan yang mirip lead (D4 §3.7), maksimal 5: nama sama setelah huruf kecil dan spasi dirapikan, telepon sama (hanya digit, 62 menjadi 0) dengan telepon atau WhatsApp lead bila lead punya minimal 7 digit, atau email sama tanpa beda huruf besar.

## src/lib/crm/pengaturan.ts

- Berkas di src/lib/crm: pustaka CRM (D4 §6.3). Bukan "use server": konstanta, validator isian, bawaan tahap dan sumber per perusahaan, invarian tahap, kueri daftar, konversi ke pelanggan, linimasa, notifikasi, dan log modul crm. Dipakai aksi src/lib/aksi/crm.ts, halaman CRM (P32), aksi penjualan (P23), dan uji. Tidak boleh diimpor komponen klien. Statistik dan tindak lanjut saya (bagian bawah) dibuat dashboard DF3 dan bentuknya tetap.
- Berkas: Pengingat tindak lanjut tinggal di pengingat.ts supaya pengingat.ts tidak mengimpor src/lib/crm (DESAIN L3, F9).
- `ID_SKRIP_UJI`: ===================== Perluasan P22 (D4 §3, §6.3) =====================
- `idTersimpan`: Id pengguna yang boleh disimpan sebagai FK (pengguna semu skrip uji = null).
- `daftarPenggunaCrm`: ---------- Pengguna CRM ----------
- `daftarPenggunaCrm`: Pengguna aktif yang hak efektifnya memuat lead.lihat (termasuk peran tambahan), urut nama (DESAIN F8).
- `pastikanPenggunaCrm`: Pengguna `id` harus ada, aktif, dan memegang lead.lihat. `label` = "PIC" atau "Penerima tindak lanjut" (awal pesan). Mengembalikan { id, nama }.
- `penggunaBawaan`: Pembuat sebagai PIC atau penerima bawaan: hanya bila pengguna nyata yang memenuhi syarat; selain itu null.
- `pastikanBawaanCrm`: ---------- Tahap dan sumber per perusahaan ----------
- `pastikanBawaanCrm`: Tahap dan sumber bawaan dibuat malas per perusahaan (D4 §3.2): bila perusahaan belum punya tahap, 9 tahap bawaan; bila belum punya sumber, 7 sumber bawaan. Idempoten: unik (perusahaanId, nama) dan skipDuplicates membuat dua panggilan serentak tetap menghasilkan 9 tahap dan 7 sumber. Hapus tahap dan sumber tidak pernah menyisakan nol.
- `kunciPengaturanCrm`: Kunci advisory pengaturan CRM satu perusahaan sampai transaksi selesai. Eksklusif untuk ubah tahap atau sumber, bersama untuk aksi lead yang membaca jenis tahap (buat, pindah tahap), supaya jenis tahap tidak berubah di tengahnya.
- `rapikanUrutanTahap`: Urutan tahap dirapatkan menjadi 1..N mengikuti urutan sekarang (lalu waktu dibuat).
- `periksaInvarianTahap`: Invarian daftar tahap satu perusahaan (D4 §3.2), diperiksa di dalam transaksi sebelum commit: minimal satu Menang dan satu Kalah, tahap pertama Berjalan, nama unik tanpa beda huruf besar, urutan rapat 1..N, paling banyak 20.
- `bacaNamaPengaturan`: Nama tahap atau sumber baru: dirapikan, 1-60 karakter.
- `RujukanLead`: ---------- Rujukan lead ----------
- `validasiRujukanLead`: Rujukan isian lead (D4 §3.1): sumber dicocokkan tanpa beda huruf besar ke SumberLead perusahaan lead (nama baku yang disimpan; saat ubah nilai yang sama persis dengan sumber lama tetap diterima), PIC ("" = bawaan, "-" = tanpa), dan tahap awal (hanya saat buat: kosong = urutan terkecil, harus milik perusahaan dan berjenis Berjalan).

## src/lib/crm/statistik.ts

- `SYARAT_TINDAK_LANJUT_TERLIHAT`: Tindak lanjut milik lead terarsip disembunyikan (D4 §3.5). Selalu digabung lewat AND supaya tidak menimpa OR lain.
- `ringkasRupiah`: Tampilan ringkas rupiah (padanan idrShort HKA): "Rp 1,5 M", "Rp 12,3 jt", selain itu "Rp 950.000".
- `bulat1`: Persen satu desimal, pembulatan setengah ke atas pada Decimal (D4 §3.12).
- `bulanTerakhir`: n bulan terakhir sampai bulan `sekarang` di zona usaha, urut lama ke baru: [{ bulan: "2026-06", label: "Jun 2026" }, ...].
- `statistikCrm`: Statistik dasbor CRM (D4 §3.12). perusahaanId null = gabungan (penjumlahan tanpa eliminasi). Semua jumlah diagregasi di PostgreSQL; tidak ada lead yang dimuat ke memori untuk dijumlahkan.
- `statistikCrm > perPicPeta`: kinerja per PIC
- `statistikCrm > perSumberPeta`: kinerja per sumber
- `statistikCrm > jumlahPerTahap`: corong: per perusahaan dalam lingkup, per tahap urut; tahap tanpa lead = 0
- `tindakLanjutSaya`: Tindak lanjut MENUNGGU yang ditugaskan ke pengguna, urut jatuh tempo naik, tanpa milik lead terarsip. perusahaanId (tambahan di posisi terakhir, null = gabungan) dipakai beranda supaya ikut lingkup perusahaan.
- `tindakLanjutTerlambat`: Terlambat tidak disimpan: MENUNGGU dan jatuh tempo sudah lewat (D4 §3.5).

## src/lib/desain.ts

- `Klien`: Pustaka tugas desain (D6 §6.1). Bukan "use server". Berisi fungsi baca beranda dari paket dashboard (ringkasanDesainBeranda, tugasLewatTenggat), penjaga dan efek status tugas (D6 §3.2.2), ajukan tinjauan dengan syarat minimal satu berkas hasil aktif, setujui dan minta revisi dengan nomor revisi serta salinan nama berkas, pewarisan perusahaan dan proyek dari konten atau kampanye, pembaca isian, dan fungsi baca halaman Tugas Desain. Berkas ini tidak mengimpor konten.ts (L4): konten dibaca dan dinaikkan statusnya lewat Prisma langsung.
- `SYARAT_TUGAS_AKTIF`: Tugas aktif = belum diarsipkan (D6 §3.0 no. 6).
- `STATUS_BERES`: Status yang dianggap sudah beres untuk tanda "Lewat tenggat" dan syarat pengajuan konten.
- `tugasLewatTenggat`: Lewat tenggat = tenggat sebelum hari ini (ZONA_WAKTU) dan status belum Disetujui/Selesai (D6 §3.2.5).
- `RingkasanDesainBeranda > ditugaskanKeSaya`: Tugas yang ditugaskan ke pengguna dan belum Selesai (Disetujui ikut dihitung, seperti HKA).
- `RingkasanDesainBeranda > tugasSaya`: Paling banyak 10 tugas itu, urut tenggat naik, tanpa tenggat paling akhir.
- `RingkasanDesainBeranda > revisiSaya`: Tugas pengguna yang berstatus Revisi.
- `RingkasanDesainBeranda > menungguTinjauan`: Semua tugas dalam lingkup yang berstatus Ditinjau.
- `RingkasanDesainBeranda > perStatus`: Semua status urut kanban, termasuk yang nol.
- `ringkasanDesainBeranda`: Ringkasan tugas desain untuk beranda (D6 §6.6, S04 §6.2). perusahaanId null/undefined = gabungan. Tugas arsip tidak ikut.
- `PESAN_TUGAS_TIDAK_ADA`: ---------- Penjaga dan efek status (D6 §3.2.2 sampai §3.2.4) ----------
- `galatUnikKunciKonten`: Galat unik indeks kunciKontenAktif (dua penautan serentak ke konten yang sama). Adapter pg Prisma 7 tidak mengisi meta.target; nama indeks ada di meta.driverAdapterError, jadi seluruh meta yang dicocokkan (perbaikan tinjauan P41 R1).
- `JalurStatusDesain`: Jalur perubahan status: formulir buat/ubah, atau papan kanban dan tombol pindah.
- `cekStatusDesain`: Penjaga status tugas desain (D6 §3.2.2), diperiksa berurutan. Hanya dipanggil bila status benar-benar berubah. Di jalur papan, tujuan DITINJAU dialihkan pemanggil ke ajukan tinjauan, dan tujuan REVISI butuh catatan dari dialog kolom Revisi. Formulir buat/ubah tidak pernah memasang Ditinjau atau Revisi; keduanya punya jalurnya sendiri.
- `kunciTugasAktif`: Kunci baris tugas (FOR UPDATE) lalu baca ulang; melempar bila tidak ada atau sudah diarsipkan.
- `kunciTugasAktif`: tugas perusahaan yang tidak boleh diakses pengguna tampil sama dengan yang tidak ada (temuan tinjau T1 no. 1)
- `ubahTugasBersyarat`: Ubah bersyarat status lama (D6 §3.0 no. 7); 0 baris = sudah diubah orang lain.
- `BerkasRevisi`: Satu berkas di riwayat revisi: nama disalin supaya riwayat tetap terbaca walau berkasnya dibuang (D6 §3.2.4 no. 6).
- `bacaBerkasRevisi`: Membaca kolom JSON berkasSebelumnya/berkasBaru; nilai yang rusak diabaikan.
- `berkasHasilAktif`: Berkas hasil aktif tugas (lampiran hasil-desain bertag HASIL), tanpa melihat hak pembaca, urut unggah naik.
- `tulisRevisi`: Baris revisi baru: berkas sebelumnya = berkas baru baris terakhir, berkas baru = hasil aktif sekarang.
- `setujuiDesainInternal`: Setujui desain (D6 §3.2.4), dari tinjauan atau "setujui langsung" (papan, formulir, buat). Nomor = jumlah revisi (persetujuan pertama tanpa revisi tercatat #0). N8 ke desainer, N10 ke SMM dan pembuat konten aktif yang tertaut.
- `mintaRevisiInternal`: Minta revisi (D6 §3.2.4), dari tinjauan atau seret ke kolom Revisi. Nomor = jumlah revisi + 1, catatan wajib, N9 ke desainer. Tugas yang masih Permintaan belum dikerjakan siapa pun, jadi tidak bisa direvisi.
- `ajukanTinjauanInternal`: Ajukan untuk ditinjau (D6 §3.2.3 langkah 2 sampai 4), dipakai semua jalur. Syarat berkas hasil diperiksa di server, jadi seret kanban tidak bisa melewatinya. N6 ke pemegang tugas-desain.setujui.
- `terapkanStatusDesain`: Efek perubahan status tugas (D6 §3.2.2, tabel aturan otomatis). Prasyarat: `ke` berbeda dari status sekarang dan lolos cekStatusDesain. Ditinjau lewat ajukan, Disetujui lewat setujui langsung, Revisi lewat minta revisi; status lain mencatat STATUS dan N7 ke desainer.
- `IsianTugas`: ---------- Isian, rujukan, dan pewarisan (D6 §3.2.1, §3.2.5) ----------
- `IsianTugas > status`: status mentah (null bila tidak dikirim)
- `bacaIsianTugas`: Pembaca isian tugas desain tanpa kueri. Ubah mengganti semua isian; kosong menjadi null.
- `bacaRujukanTugas`: Konten dan kampanye terkait (D6 §3.2.1): harus aktif; pelaku harus memegang hak lihat modulnya; keduanya satu perusahaan; konten belum punya tugas aktif lain (`tugasId` = tugas yang sedang diubah). Konten yang baru ditaut dikunci FOR UPDATE supaya tidak berlomba dengan kirim ke desain. Nilai yang sama dengan tugas lama tidak diperiksa ulang. `perusahaanId` diisi saat ubah: induk harus milik perusahaan tugas.
- `bacaRujukanTugas`: konten dan kampanye perusahaan yang tidak boleh diakses tampil sama dengan yang tidak ada (temuan tinjau T1 no. 1)
- `pastikanDesainerTugas`: Desainer tugas: pengguna aktif yang memegang tugas-desain.ubah; nilai sama dengan tugas lama tidak diperiksa ulang.
- `naikkanKontenKeDesain`: Konten yang baru ditaut tugas naik dari Ide/Draf ke Desain (D6 §3.2.1, juga lewat ubah tugas), dengan log STATUS konten. Konten berstatus lain tidak diubah.
- `catatPenugasanDesainer`: Catatan penugasan desainer (D6 §3.2.2): log TUGASKAN dan N5 bila desainer diisi atau diganti ke orang lain.
- `catatLogTugas`: Log BUAT, UBAH, STATUS, dan ARSIP tugas (dipakai aksi).
- `SaringanTugas`: ---------- Fungsi baca halaman Tugas Desain (D6 §6.6) ----------
- `SaringanTugas > proyek`: "" atau undefined = semua, "tanpa" = tanpa proyek, selain itu id proyek
- `SaringanTugas > saya`: hanya tugas yang desainernya pembaca
- `bacaSaringanTugas`: Saringan dari query string halaman; nilai tidak dikenal diabaikan.
- `HARI_KOLOM_SELESAI`: Kolom Selesai papan hanya memuat tugas yang selesai 30 hari terakhir (menurut diubahPada).
- `BATAS_KARTU_KOLOM_TUGAS`: Batas kartu per kolom papan; sisanya lewat tampilan Daftar.
- `tugasKanban`: Papan tugas desain (D6 §6.6): tugas aktif tersaring per status; kolom SELESAI hanya 30 hari terakhir.
- `kolomKanbanTugas`: Kolom papan tugas: id = kunci status, judul = label dan jumlah.
- `kartuKanbanTugas`: Kartu kanban tugas (D6 §7.4 no. 3): subjudul perencana bila tertaut konten aktif, baris proyek, tenggat (dengan tanda lewat tenggat), desainer dan nomor revisi, lencana prioritas. Murni.
- `tugasDaftar`: Daftar tugas (D6 §6.6) dipaginasi, cari judul dan deskripsi, urut tenggat naik (tanpa tenggat terakhir).
- `DetailTugasDesain > konten`: konten aktif yang tertaut (brief dibaca langsung, tanpa salinan); null bila tanpa konten, sudah diarsipkan, atau pembaca tidak memegang konten.lihat
- `DetailTugasDesain > kontenDiarsipkan`: benar bila tugas tertaut konten yang sudah diarsipkan ("Konten terkait sudah diarsipkan."); false tanpa konten.lihat
- `DetailTugasDesain > kampanye`: kampanye tertaut; null bila tanpa kampanye atau pembaca tidak memegang kampanye.lihat
- `detailTugasDesain`: Laci tugas desain (D6 §6.6): tugas beserta desainer, proyek, kampanye, konten aktif (seluruh isian brief dan SMM), dan riwayat revisi (terbaru dulu, 100). Brief konten hanya bagi pemegang konten.lihat dan kampanye hanya bagi pemegang kampanye.lihat (D6 §3.6, perbaikan tinjauan P41 R4); kontenId dan kampanyeId tugas tetap ada untuk formulir ubah. null bila tidak ada atau sudah diarsipkan.

## src/lib/iklan.ts

- `Klien`: Pustaka Perencana Iklan Meta (D6 §3.3, §6.1). Bukan "use server". Berisi rumus turunan (semua Prisma.Decimal, pembulatan uang() 2 desimal setengah ke atas) dan ringkasanIklan dari paket dashboard (rumus tidak diubah), ditambah pembaca isian kampanye, set iklan, iklan, dan laporan harian, kunci kampanye aktif, daftarKampanye, dan kampanyeLengkap untuk halaman.
- `DasarMetrik`: Angka dasar satu laporan harian (atau jumlah beberapa laporan).
- `BarisMetrik`: Laporan harian beserta nilai manual (null = otomatis).
- `TotalMetrik > cpr`: null bila laporan berasal dari kampanye dengan tujuan berbeda (CPR lintas tujuan tidak bermakna).
- `KOLOM_HASIL`: Kolom dasar "hasil" otomatis per tujuan kampanye, satu-satunya sumber untuk dasarHasil dan aturanHasil (perbaikan tinjauan P41 R8). INTERAKSI tidak punya dasar: hasil otomatisnya 0, jadi CPR hanya ada bila hasil diisi manual.
- `dasarHasil`: Dasar "hasil" otomatis menurut tujuan kampanye (KOLOM_HASIL). INTERAKSI = 0 (isi manual bila ingin CPR).
- `hitungCtr`: CTR persen = klik × 100 ÷ tayangan; perkalian dulu, baru pembagian.
- `hitungCpc`: CPC rupiah per klik.
- `hitungCpm`: CPM rupiah per 1000 tayangan.
- `hitungCpr`: Biaya per hasil.
- `hitungRoas`: ROAS (kali) = pendapatan ÷ belanja.
- `turunanMetrik`: Turunan satu laporan harian (D6 §3.3 no. 5): nilai manual menimpa hitungan.
- `JumlahDasar`: Dasar yang sudah dijumlah, ditambah hasilEfektif yang dijumlah per laporan.
- `totalDariJumlah`: Total dari angka dasar yang sudah dijumlah: CTR, CPC, CPM, CPR, ROAS dihitung ulang dari jumlah, nilai manual per laporan diabaikan (seperti totals HKA). satuTujuan = false membuat CPR null.
- `totalMetrik`: Total beberapa laporan harian satu tujuan (atau tujuan berbeda per baris bila diberikan lewat tujuanPerBaris).
- `SaringanIklan > proyek`: "" atau undefined = semua, "tanpa" = kampanye tanpa proyek, selain itu id proyek
- `RingkasanIklan > perKampanye`: Urut dibuatPada turun.
- `ringkasanIklan`: Ringkasan iklan (D6 §3.3 no. 6): kampanye aktif (belum diarsip) yang tersaring, jumlah per status, anggaran rencana, dan total metrik. Angka laporan dijumlah dengan dua groupBy per kampanye (semua baris; baris yang hasil-nya diisi manual), jadi hasilEfektif = Σ hasil manual + Σ dasar baris yang tidak manual tanpa memuat semua baris. perusahaanId null/undefined = gabungan.
- `ringkasanIklan > perKampanye > ds`: dasar baris otomatis = dasar semua baris − dasar baris yang hasil-nya manual
- `PESAN_KAMPANYE_TIDAK_ADA`: ---------- Kunci dan pembaca isian (D6 §3.3 no. 1 sampai 4) ----------
- `kunciKampanyeAktif`: Kunci baris kampanye lalu baca ulang; melempar bila tidak ada atau sudah diarsipkan. `eksklusif` (FOR UPDATE) untuk ubah dan arsip kampanye serta laporan harian (unik per tanggal); aksi anak lain cukup FOR SHARE supaya kampanye tidak diarsipkan di tengah jalan.
- `kunciKampanyeAktif`: kampanye perusahaan yang tidak boleh diakses pengguna tampil sama dengan yang tidak ada (temuan tinjau T1 no. 1)
- `bacaIsianKampanye`: Isian kampanye (D6 §3.3 no. 1). Proyek dibaca terpisah dengan bacaProyekId terhadap perusahaan kampanye.
- `bacaIsianSetIklan`: Isian set iklan (D6 §3.3 no. 2). Kampanye diambil dari argumen aksi, tidak dari isian.
- `urlTujuanSah`: URL tujuan iklan harus http:// atau https:// (mencegah javascript: ikut dirender sebagai tautan). Murni.
- `bacaIsianIklan`: Isian iklan (D6 §3.3 no. 3). Kepemilikan set iklan dan berkas kreatif diperiksa aksi di dalam transaksi.
- `bacaIsianMetrik`: Isian laporan harian (D6 §3.3 no. 4). Kosong pada hasil dan nilai CTR/CPC/CPM manual = dihitung otomatis.
- `rentangHariLaporan`: Rentang satu hari (ZONA_WAKTU) untuk tanggal laporan, dipakai pemeriksaan unik per kampanye per tanggal.
- `ParamMentah`: ---------- Fungsi baca halaman (D6 §6.6) ----------
- `bacaSaringanIklan`: Saringan dari query string halaman; nilai tidak dikenal diabaikan. q diambil dari param daftar.
- `daftarKampanye`: Tabel kampanye halaman Perencana Iklan (D6 §6.6): kampanye aktif tersaring dipaginasi param (urut dibuat terbaru), dengan total metrik per kampanye yang dihitung hanya untuk baris halaman itu (dua groupBy seperti ringkasanIklan).
- `LaporanIklan`: Satu laporan harian beserta turunannya; `manual` menandai CTR/CPC/CPM/hasil yang diketik (bukan hitungan).
- `KampanyeLengkap > iklan`: berkasKreatif null bila tanpa kreatif ATAU berkasnya tidak terlihat bagi pembaca (`kreatifTersembunyi` benar)
- `KampanyeLengkap > total`: total dari jumlah angka dasar; nilai manual per laporan diabaikan (D6 §3.3 no. 5)
- `KampanyeLengkap > tugasDesain`: tugas desain aktif yang menaut kampanye ini; kosong bila pembaca tidak memegang tugas-desain.lihat
- `kampanyeLengkap`: Detail kampanye (D6 §6.6): kampanye, perusahaan, proyek, set iklan (urut dibuat), iklan (urut dibuat, dengan nama set dan berkas kreatif), laporan harian (tanggal terbaru dulu, dengan turunan per baris), total, dan tugas desain aktif yang menaut kampanye ini. Berkas kreatif hanya ditampilkan bila terlihat bagi `pengguna` (ambilBerkasTerlihat), dan tugas desain hanya bagi pemegang tugas-desain.lihat (perbaikan tinjauan P41 R4). null bila tidak ada atau sudah diarsipkan.
- `aturanHasil`: Nama kolom dasar "hasil" otomatis menurut tujuan kampanye, untuk label formulir dan KPI (mis. "leads" untuk "Hasil = leads"). null untuk INTERAKSI, yang tidak punya hitungan otomatis: UI menulis "isi manual, tanpa hitungan otomatis".

## src/lib/konten.ts

- `Klien`: Pustaka konten media sosial (D6 §6.1). Bukan "use server". Berisi fungsi baca beranda (ringkasanKontenBeranda untuk tab Pemasaran, kontenSaya untuk tab Tugas Saya, dari paket dashboard), penjaga dan efek status konten (D6 §3.1.2), ajukan dan tinjau persetujuan, kirim ke desain (menulis TugasDesain lewat Prisma, L4), pembaca isian formulir, serta fungsi baca halaman Perencana Konten (kalender, kanban, daftar, laci). Fungsi yang menulis selalu menerima tx dari aksi, supaya data, riwayat, log, dan notifikasi tersimpan di satu transaksi.
- `SYARAT_KONTEN_AKTIF`: Konten aktif = belum diarsipkan (D6 §3.0 no. 6).
- `HARI_KONTEN_MENDATANG`: Jumlah hari ke depan untuk daftar "konten mendatang" beranda (S04 §6.1).
- `geserTanggalIso`: "2026-11-09" + n hari, dihitung dengan Date.UTC supaya bebas zona proses.
- `awalHariLokal`: Awal hari (00.00 jam dinding ZONA_WAKTU) untuk tanggal ISO.
- `RingkasanKontenBeranda > perStatus`: Semua status urut kanban, termasuk yang nol.
- `RingkasanKontenBeranda > mendatang`: Paling banyak 10 konten dengan hari ini ≤ tanggal terbit ≤ hari ini + 14 (ZONA_WAKTU), urut tanggal naik.
- `ringkasanKontenBeranda`: Ringkasan konten untuk panel beranda (D6 §6.6, S04 §6.1). perusahaanId null/undefined = gabungan. Konten arsip tidak ikut. Daftar mendatang memuat status apa pun (termasuk TERBIT), seperti HKA.
- `AlasanKontenSaya`: Alasan konten masuk kartu "Konten saya" di tab Tugas Saya, urut dari yang paling mendesak.
- `STATUS_KONTEN_BELUM_SELESAI`: Status konten yang masih harus dikerjakan penanggung jawabnya (belum masuk desain atau tinjauan).
- `STATUS_DESAIN_SIAP`: Status tugas desain yang berarti desainnya sudah bisa dipakai untuk mengajukan konten (D6 §3.2.2).
- `STATUS_KONTEN_SIAP_TERBIT`: Status konten yang sudah boleh terbit tetapi belum diterbitkan; penerbitan dicatat manual (D6 §3.1).
- `KontenSaya > statusDesain`: Status tugas desain aktif konten ini (paling banyak satu, D6 §3.2.1), null bila tidak ada.
- `alasanKontenSaya`: Alasan sebuah konten perlu perhatian penanggung jawabnya: ditolak penyetuju, sudah Disetujui/Terjadwal tetapi tanggal terbitnya sebelum `dari` (awal hari ini) dan belum ditandai Terbit, desainnya sedang direvisi, desainnya sudah disetujui sementara konten masih di tahap Desain (siap diajukan), akan terbit dalam rentang [dari, sampai) dan belum terbit, sudah Disetujui tanpa tanggal terbit, atau masih Ide/Draf. Kosong = tidak perlu tindakan. Murni, diuji langsung.
- `menungguPenyetujuSaja`: Konten yang alasannya hanya AKAN_TERBIT sementara persetujuannya masih MENUNGGU: yang harus bertindak penyetuju, bukan penanggung jawab konten. Di kartu Konten saya diurutkan paling akhir (sesudah BELUM_SELESAI), supaya ide dan draf tanpa tanggal milik pengguna sendiri tidak terdesak keluar dari batas baris. Murni, diuji langsung.
- `kontenSaya`: Konten yang ditangani pengguna (sebagai Social Media Manager konten itu, atau pembuatnya bila SMM belum diisi) dan perlu tindakan menurut alasanKontenSaya, termasuk yang tanggal terbitnya sudah lewat tetapi belum ditandai Terbit dan yang akan terbit 14 hari ke depan. Hanya konten aktif dalam lingkup perusahaan (null/undefined = gabungan). Urut alasan paling mendesak (yang hanya menunggu penyetuju paling akhir, lihat menungguPenyetujuSaja), lalu tanggal terbit (kosong terakhir). `total` = semua konten yang memenuhi syarat; `baris` paling banyak `batas`.
- `STATUS_DESAIN_BOLEH_AJUKAN`: ---------- Penjaga dan efek status (D6 §3.1.2 sampai §3.1.5) ----------
- `STATUS_DESAIN_BOLEH_AJUKAN`: Status tugas desain yang berarti desain sudah boleh dipakai untuk mengajukan konten.
- `JalurStatusKonten`: Jalur perubahan status: formulir buat/ubah, atau papan kanban dan tombol pindah.
- `cekStatusKonten`: Penjaga status konten (D6 §3.1.2), diperiksa berurutan. `konten` null = konten baru (persetujuan dianggap TIDAK_ADA). Hanya dipanggil bila status benar-benar berubah (D6 §3.0 no. 9). Di jalur papan, tujuan DITINJAU tidak ditolak di sini karena pemanggil mengalihkannya ke ajukanKontenInternal.
- `kunciKonten`: Kunci baris konten (FOR UPDATE) lalu baca ulang. null bila tidak ada atau sudah diarsipkan.
- `kunciKontenAktif`: Kunci konten aktif; melempar "Konten tidak ditemukan" bila tidak ada atau sudah diarsipkan.
- `kunciKontenAktif`: konten perusahaan yang tidak boleh diakses pengguna tampil sama dengan yang tidak ada (temuan tinjau T1 no. 1)
- `ubahBersyarat`: Ubah status bersyarat keadaan lama (D6 §3.0 no. 7); 0 baris = sudah diubah orang lain.
- `beritahuDisetujui`: N3: konten disetujui, ke SMM dan pembuat konten.
- `tinjauKontenInternal`: Tinjauan konten yang sedang MENUNGGU (D6 §3.1.4 langkah 4): SETUJUI memasang status dan persetujuan DISETUJUI, TOLAK memasang status DRAF dan persetujuan DITOLAK. Riwayat, log, dan notifikasi N3 atau N4 di tx yang sama. Validasi keputusan dan masukan dilakukan aksi.
- `terapkanStatusKonten`: Efek perubahan status konten (D6 §3.1.2, tabel efek). Prasyarat: `ke` berbeda dari status sekarang, bukan DITINJAU, dan sudah lolos cekStatusKonten. Keluar dari tinjauan saat menunggu menarik pengajuan otomatis, kecuali penyetuju yang memindah ke Disetujui (sama dengan tinjauan setuju). Penyetuju yang memasang Disetujui tanpa pengajuan mencatat "setujui langsung". Konten yang persetujuannya Disetujui lalu dimundurkan ke Ide atau Draf kehilangan persetujuannya (TIDAK_ADA) dengan riwayat DITARIK, jadi harus diajukan dan disetujui ulang.
- `terapkanStatusKonten`: Mundur ke Ide, Draf, atau Desain mencabut persetujuan: isi atau visualnya bisa berubah lagi di tahap itu, jadi konten harus diajukan dan disetujui ulang sebelum bisa dijadwalkan (tinjauan sisa pekerjaan, temuan 1). Riwayat DISETUJUI lama tetap ada sebagai jejak, tetapi entri DITARIK di atasnya menandai bahwa sudah tidak berlaku.
- `ajukanKontenInternal`: Ajukan persetujuan (D6 §3.1.3 langkah 2 sampai 5), dipakai semua jalur (tombol, formulir "Simpan & ajukan", papan). Penjaga desain diperiksa dari tugas aktif konten tanpa memandang hak pelaku (S04 §11.1 no. 5). Boleh dari status apa pun.
- `beritahuPenugasanKonten`: N1 (D6 §3.4): SMM atau desainer konten yang baru diisi atau diganti (tidak kosong) diberi tahu.
- `IsianKirimDesain > desainerId`: kosong = desainer konten
- `IsianKirimDesain > tenggat`: kosong = tanggal terbit konten dikurangi HARI_TENGGAT_DESAIN hari
- `bacaIsianKirimDesain`: Isian "Kirim ke desain" (D6 §3.1.5 langkah 3). `awalan` = "" untuk formulir kecil kirimKeDesain, "desain" untuk bagian lipat formulir konten (isian desainDesainerId, desainTenggat, desainPrioritas, desainDeskripsi).
- `tenggatBawaanDesain`: Tenggat bawaan tugas dari konten: tanggal terbit dikurangi 2 hari, dihitung dari tanggal ISO (bukan jam server).
- `buatTugasDariKonten`: Kirim ke desain (D6 §3.1.5 langkah 2 sampai 7) di tx pemanggil, sesudah konten dikunci. Membuat TugasDesain lewat Prisma (desain.ts tidak diimpor balik, L4), menaikkan konten Ide/Draf ke Desain, mengisi desainer konten bila kosong, mencatat log tugas BUAT dan TUGASKAN, dan mengirim N5. Mengembalikan id tugas.
- `buatTugasDariKonten > desainerId`: Isian kosong memakai desainer konten. Bila desainer itu sudah tidak aktif atau tidak berhak, pesannya menunjuk isian yang harus diisi, bukan pesan umum penanggung jawab (perbaikan tinjauan P41 R7).
- `catatKontenBaru`: Catatan konten yang baru dibuat (D6 §6.2 buatKonten): log BUAT; bila dibuat langsung Disetujui oleh penyetuju, riwayat DISETUJUI, log SETUJUI, dan N3; lalu N1 untuk SMM dan desainer.
- `catatUbahKonten`: Catatan ubah isian konten: log UBAH dengan daftar bidang yang berubah.
- `IsianKonten`: ---------- Isian formulir konten (D6 §3.1.1) ----------
- `IsianKonten > status`: status mentah dari formulir (null bila tidak dikirim), divalidasi cekStatusKonten bila berubah
- `bacaIsianKonten`: Pembaca isian konten tanpa kueri. Ubah konten mengganti semua isian (seperti PUT HKA); kosong menjadi null. Status yang tidak dikirim bernilai null: pemanggil memakai IDE saat buat dan status sekarang saat ubah.
- `pastikanPenanggungJawabKonten`: Penanggung jawab konten (D6 §3.1.1): SMM harus memegang konten.ubah, desainer tugas-desain.ubah. Nilai yang sama dengan konten lama tidak diperiksa ulang, supaya konten lama tetap bisa diubah walau hak orangnya sudah berubah.
- `SaringanKonten`: ---------- Fungsi baca halaman Perencana Konten (D6 §6.6) ----------
- `SaringanKonten > bulan`: "YYYY-MM"; kosong = bulan berjalan (ZONA_WAKTU)
- `SaringanKonten > proyek`: "" atau undefined = semua, "tanpa" = konten tanpa proyek, selain itu id proyek
- `bulanBerjalan`: Bulan berjalan "YYYY-MM" menurut ZONA_WAKTU.
- `geserBulan`: "2026-12" + n bulan.
- `bacaSaringanKonten`: Saringan dari query string halaman; nilai tidak dikenal diabaikan (dianggap kosong).
- `gridKalender`: 42 tanggal "YYYY-MM-DD" kisi kalender bulan `bulan` ("YYYY-MM"): mulai Senin pada atau sebelum tanggal 1, dihitung dengan Date.UTC supaya bebas zona proses.
- `gridKalender > mundur`: Senin = 0
- `KontenRingkas`: Baris konten ringkas untuk kalender, kanban, dan daftar. `tugasAktif` = tugas desain aktif (paling banyak satu).
- `kontenKalender`: Konten kalender (D6 §6.6): konten aktif yang tanggal terbitnya di dalam 42 hari kisi bulan, tersaring platform, status, persetujuan, dan proyek, dikelompokkan per tanggal (ZONA_WAKTU). `tanpaTanggal` = jumlah konten tersaring yang belum dijadwalkan (catatan bawah kalender).
- `BATAS_KARTU_KOLOM`: Batas kartu per kolom papan (risiko D6 §10.3 no. 12); sisanya lewat tautan ke tampilan Daftar.
- `kontenKanban`: Konten papan kanban (D6 §6.6): konten bertanggal di bulan terpilih ditambah konten tanpa tanggal, dikelompokkan per status urut kolom. Tiap kolom paling banyak BATAS_KARTU_KOLOM kartu; `jumlah` = semua konten kolom itu.
- `kolomKanbanKonten`: Kolom papan konten: id = kunci status, judul = label dan jumlah (D6 §7.2 no. 4).
- `teksTerbit`: Tanggal dan jam terbit untuk tampilan, mis. "10 Des 2026 10:00"; null bila belum dijadwalkan.
- `kartuKanbanKonten`: Kartu kanban konten (D6 §7.2 no. 4): subjudul platform dan jenis, baris proyek dan tanggal terbit, lencana persetujuan menunggu dan status desain (hanya bila pembaca boleh melihat tugas desain), titik warna platform. Murni.
- `kontenDaftar`: Daftar konten (D6 §6.6) dipaginasi param (30 per halaman), cari judul, caption, dan tagar, urut tanggal terbit naik (belum dijadwalkan terakhir) lalu dibuat terbaru.
- `BATAS_RIWAYAT_KONTEN`: Jumlah riwayat dan revisi yang dimuat laci konten (D6 §3.1.7, §6.6).
- `DetailKonten > tugasAktif`: tugas desain aktif; null bila tidak ada ATAU pembaca tidak memegang tugas-desain.lihat (D6 §3.1.7)
- `DetailKonten > adaTugasAktif`: benar bila konten punya tugas desain aktif, apa pun hak pembacanya (penjaga ajukan dan kirim ke desain)
- `DetailKonten > desainSudahBeres`: benar bila konten tanpa tugas aktif atau desainnya sudah Disetujui/Selesai, apa pun hak pembacanya. Penjaga tombol "Simpan & ajukan persetujuan", sama dengan ajukanKontenInternal (perbaikan tinjauan P43 R5). Tanpa data tugas.
- `detailKonten`: Laci konten (D6 §6.6): konten beserta perusahaan, proyek, SMM, desainer, riwayat persetujuan (terbaru dulu, 100), dan tugas desain aktif (dengan desainer dan 20 revisi terbaru) yang hanya diisi bila `pengguna` memegang tugas-desain.lihat (perbaikan tinjauan P41 R4). null bila tidak ada atau sudah diarsipkan.

## src/lib/labelPemasaran.ts

- `WarnaLencana`: Label, urutan, dan warna lencana modul Pemasaran (D6 §7.12). Sumber tunggal untuk panel beranda, halaman, dan komponen. Tanpa impor db, jadi aman untuk komponen klien. Kelas lencana memakai `lencana lencana-<warna>` yang sudah ada di globals.css.
- `HARI_TENGGAT_DESAIN`: Hari sebelum tanggal terbit yang dipakai sebagai tenggat bawaan tugas desain dari konten (D6 §3.1.5).
- `STATUS_PERSETUJUAN_KONTEN`: TIDAK_ADA tidak ditampilkan sebagai lencana.
- `TITIK_PLATFORM`: Warna titik platform di kalender dan kanban.
- `JENIS_KONTEN_BAWAAN`: Daftar pilihan bawaan bila perusahaan belum punya baris PengaturanPemasaran (D6 §7.9).
- `kelasLencana`: Kelas CSS lencana untuk satu warna.
- `KELAS_BATANG`: Warna isi batang (BatangStatus) yang sejalan dengan warna lencana.
- `nadaKanban`: Komponen Kanban D4 hanya mengenal lima nada: cyan menjadi blue dan indigo menjadi emerald.

## src/lib/mitra.ts

- `rapikanNamaMitra`: Nama mitra dengan spasi dirapikan (ejaan yang disimpan).
- `kunciNamaMitra`: Kunci pencegah dobel data induk Mitra: huruf kecil, spasi dirapikan. Sama persis dengan rumus di migrasi 20261125110000_relasi_penugasan_mitra_akses (lower(regexp_replace(btrim(nama), '\s+', ' ', 'g'))).
- `mitraIndukDariNama`: Data induk Mitra untuk nama ini: yang sudah ada dipakai (nama berbeda huruf besar kecil atau spasi tetap satu mitra), kalau belum ada dibuat. Mengembalikan id dan ejaan nama di data induk.

## src/lib/pemasaran.ts

- `Klien`: Pembantu bersama modul Pemasaran (D6 §3.0, §3.4, §3.5, §6.1): pembaca isian, penanggung jawab, notifikasi, log, pengaturan daftar jenis dan pilar, URL kembali, dan pencarian. Bukan "use server" dan tidak memakai db langsung: klien basis data selalu dikirim pemanggil. Tidak mengimpor konten.ts maupun desain.ts (L4), jadi keduanya boleh memakai berkas ini tanpa siklus impor.
- `idTersimpan`: Pengguna semu skrip regresi tidak ada di tabel Pengguna, jadi tidak boleh ditulis sebagai kunci asing (D6 §3.0 no. 8).
- `mentah`: ---------- Pembaca isian (D6 §3.0 no. 2) ----------
- `teksWajib`: Teks wajib 1 sampai `maks` karakter setelah dipangkas.
- `teksOpsional`: Teks opsional; kosong = null.
- `tanggalDariIso`: "2026-12-10" menjadi Date pukul 12.00 waktu server (pola tanggal dokumen lain); null bila tidak sah.
- `tanggalOpsional`: Tanggal opsional berformat YYYY-MM-DD yang benar-benar ada (2026-02-30 ditolak); kosong = null.
- `jamOpsional`: Jam terbit JJ:MM; kosong = null.
- `enumWajib`: Nilai enum; kosong = `bawaan`, di luar daftar = "\<label> tidak dikenal".
- `UANG_MAKS`: Batas angka uang yang muat di Decimal(18, 2).
- `uangOpsional`: Uang opsional 0 atau lebih; kosong = 0.
- `uangBolehKosong`: Uang opsional yang boleh kosong (null), mis. nilai CTR/CPC/CPM manual.
- `bulatOpsional`: Bilangan bulat 0 atau lebih; kosong = 0, atau null bila `bolehKosong`.
- `idOpsional`: Id opsional dari isian (kosong = null), dipangkas.
- `pastikanPenanggungJawab`: ---------- Penanggung jawab (D6 §3.0 no. 3) ----------
- `pastikanPenanggungJawab`: Penanggung jawab (SMM, desainer) harus pengguna yang ada, aktif, dan hak efektifnya (peran utama dan tambahan beserta penyesuaian Hak Akses) memuat `hak`. Kosong = null. Pengganti check_member HKA.
- `pastikanPenanggungJawab`: Superadmin (admin IT) tidak pernah menjadi penanggung jawab, sama dengan pilihan formulir (perbaikan tinjauan P41 R6). Pemanggil tidak memeriksa ulang nilai lama, jadi aturan ini hanya berlaku untuk pilihan baru.
- `pilihanPenanggungJawab`: Pilihan penanggung jawab di formulir: pengguna aktif yang memegang `hak`, tanpa peran utama SUPERADMIN, urut nama.
- `penerimaMenurutHak`: Penerima "semua pemegang hak X" untuk N2 dan N6 (D6 §3.4): pengguna aktif yang memegang hak itu tanpa peran utama SUPERADMIN, kecuali bila hanya Superadmin yang memegangnya (kontrak P05, penerima tidak pernah nol).
- `NotifikasiPemasaran`: ---------- Notifikasi dan log (D6 §3.4, §3.5) ----------
- `kirimNotifikasiPemasaran`: Notifikasi modul Pemasaran di transaksi aksi pemicu. kirimNotifikasi membuang null, pelaku, duplikat, dan pengguna yang tidak aktif, lalu memotong judul (120) dan isi (500). Mengembalikan jumlah notifikasi yang tersimpan.
- `hakTautanPemasaran`: Hak lihat halaman tujuan tautan notifikasi Pemasaran; null untuk tautan lain.
- `penerimaBerhak`: Penerima tersimpan (SMM, desainer, pembuat konten) yang sekarang masih memegang hak lihat halaman tautannya, menurut hak efektif (peran utama dan tambahan beserta penyesuaian Hak Akses). Penerima yang haknya sudah dicabut tidak lagi menerima judul konten atau masukan penyetuju (perbaikan tinjauan P41 R5, pola penerima CRM).
- `LogPemasaran > jenis`: label manusiawi, mis. "Konten Media Sosial"
- `LogPemasaran > label`: judul atau nama data saat kejadian (kolom nomor log, dipotong 120)
- `catatLogPemasaran`: Log aktivitas modul Pemasaran (D6 §3.5). Panggil dengan tx yang sama dengan perubahan datanya.
- `JENIS_LOG_KONTEN`: Label jenis log per modul (D6 §3.5).
- `tautanKonten`: Tautan notifikasi dan pencarian (D6 §3.4).
- `PengaturanPemasaranData`: ---------- Pengaturan daftar jenis dan pilar konten (D6 §6.5, §7.9) ----------
- `ambilPengaturanPemasaran`: Daftar jenis dan pilar konten perusahaan; bawaan bila perusahaan belum punya baris. Selalu dua larik (M-5).
- `rapikanDaftarPilihan`: Normalisasi satu daftar dari textarea (seperti item_sections HKA): pisah baris, pangkas, spasi ganda jadi satu, potong 60 karakter, buang kosong, buang duplikat tanpa beda huruf besar (yang pertama menang), paling banyak 50 butir.
- `geserHari`: ---------- Tanggal dan URL (D6 §6.1) ----------
- `geserHari`: "2026-11-09" + n hari, dihitung dengan Date.UTC supaya bebas zona proses.
- `KUNCI_KEMBALI`: Kunci query string tampilan yang boleh diteruskan saat kembali dari laci (D6 §6.1).
- `urlKembali`: URL tujuan sesudah buat: `dasar` ditambah kunci tampilan yang dikenal dari isian tersembunyi `kembali` (query string tampilan saat ini), lalu `tambah`. Nilai isian tidak pernah dipakai sebagai URL, jadi tidak ada pengalihan terbuka.
- `HasilCariPemasaran`: ---------- Pencarian global (D6 §6.6, dipasang P46 di /cari) ----------
- `KelompokCariPemasaran > konten`: null = pengguna tidak punya hak lihat modul itu (kelompok tidak ditampilkan)
- `cariPemasaran`: Tiga kelompok hasil pencarian: konten (judul, caption, tagar), tugas desain (judul, deskripsi), kampanye (nama). Data arsip tidak ikut. perusahaanId null/undefined = gabungan.

## src/lib/whatsapp.ts

- `NOMOR_WA_GUDANG`: Tautan wa.me berisi pesan siap kirim, dipakai tombol "Konfirmasi via WhatsApp" di Peminjaman & Laporan Kerusakan Barang. Tujuannya supaya Gudang (atau Pemilik/Superadmin kalau Gudang sendiri yang mengajukan) benar-benar dapat notifikasi langsung, bukan cuma menunggu dicek di aplikasi.
- `NOMOR_WA_GUDANG`: Nomor WA Gudang (dipakai sebagai tujuan konfirmasi normal).
- `NOMOR_WA_SUPERADMIN`: Nomor WA Superadmin (tujuan konfirmasi kalau pengaju SENDIRI berperan Gudang - Gudang tidak boleh konfirmasi ke sesama Gudang).
- `nomorTujuanKonfirmasi`: Tujuan konfirmasi: Gudang biasa, KECUALI pengajunya sendiri berperan Gudang -> ke Superadmin.
- `tautanWhatsApp`: Tautan wa.me; nomor boleh format 62... atau +62..., dibersihkan ke digit saja sesuai spesifikasi wa.me.
