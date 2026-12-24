# Catatan kode: skrip uji pemasaran dan crm

Skrip uji regresi untuk area pemasaran dan CRM. Isinya skenario yang dijaga, angka harapan, dan alasan tiap pemeriksaan.

Berkas yang dibahas:

- `skrip/uji-crm-halaman.ts`
- `skrip/uji-crm.ts`
- `skrip/uji-desain.ts`
- `skrip/uji-iklan.ts`
- `skrip/uji-konten.ts`

## skrip/uji-crm-halaman.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil pustaka di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `AWALAN`: Uji perbaikan tinjauan P32 untuk halaman CRM dan daftar:

  - S1: tombol dan pengalihan "Buat penawaran" dari lead hanya bila formulir penawaran baru (P26) akan menerima lead itu (perusahaan lead = perusahaan lingkup aktif, atau gabungan/lingkup arsip, dan perusahaan lead aktif).
  - R2: `?hal=` di luar 1..MAKS_HALAMAN atau bukan bilangan bulat aman dianggap halaman 1; input normal identik.
  - R3: tautan "{n} lainnya" pipeline membawa saringan aktif, dan daftar yang dibuka berisi lead yang sama.

  Data uji: perusahaan UJICRMHB (aktif) dan UJICRMHX (diarsipkan), pelanggan UJICRMH-P1, lead berawalan "UjiCRMH ". Semuanya dihapus di akhir.
- `diterimaFormulirPenawaran`: Salinan pencarian lead halaman penawaran baru (P26, `penjualan/penawaran/baru/page.tsx`) sebagai pembanding.
- `main > maks`: hal terbesar yang diterima tetap aman untuk Prisma (skip muat 64 bit) dan memberi daftar kosong
- `main > owner`: daftar lead yang dibuka tautan (q, sumber, pic, tahap dari URL) berisi lead yang sama dengan kolom pipeline

## skrip/uji-crm.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `AWALAN`: Uji pustaka dan aksi CRM (P22, D4 §9.1 kecuali bagian 10 pengingat di uji-notifikasi.ts dan bagian 12 penawaran dari lead di uji-penawaran-lead.ts P23). Data uji: perusahaan UJICRMB dan UJICRMC, pengguna nonaktif uji-crm-nonaktif, karyawan KRY-UJICRM (bila admin belum punya karyawan), pelanggan UJICRM-P1, lead dan tindak lanjut berawalan "UjiCRM ". Pengguna seed owner, owner2, admin, dan kasir dipakai sebagai pelaku nyata. Semua data uji, notifikasi untuk pengguna seed sejak uji mulai, dan log modul crm sejak uji mulai dihapus di akhir. CRM tidak membuat jurnal. Bagian 17b (perbaikan tinjauan P22) memakai perusahaan UJICRMR1 sampai UJICRMR4 dan penyesuaian hak sementara ADMIN tanpa lead.lihat, keduanya dibuang lagi.
- `AWALAN_KODE_R1`: Perusahaan baru per putaran uji serentak buatLead dan pengaturan (tinjauan P22 R1).
- `bersihkan`: Membersihkan semua data uji (di awal untuk sisa putaran yang terhenti, dan di akhir).
- `main`: penyesuaian hak ADMIN lead.lihat bagian 17b dipulihkan di finally-nya sendiri, jadi baris milik pengguna tidak dihapus di sini (tinjauan perbaikan P22 butir 6)
- `main > formUbah`: Formulir ubah yang mengirim ulang isi lead sekarang (opsional kosong = "").
- `main`: satu sebagai() di luar Promise.all: sebagai() bersarang serentak memulihkan UJI_PENGGUNA dengan urutan yang salah
- `main`: ADMIN memegang lead.ubah; konversi butuh juga data-induk.tulis (D4 §3.16)
- `main > notifPengingat`: S1: penerima berganti mengosongkan diingatkanPada, jadi penerima baru tetap diingatkan
- `main > kalahAwalAdmin`: R3: PIC dan penerima pengingat yang kehilangan lead.lihat tidak diberi tahu
- `main > kunciHakAdmin`: penyesuaian yang sudah ada (dipasang pengguna) disimpan lalu dipulihkan persis
- `main`: R1: buatLead dan tambah tahap atau sumber serentak di perusahaan yang belum pernah membuka CRM
- `main`: R4: kode manual berpola otomatis ditolak; nomor otomatis yang habis memberi pesan jelas
- `main > plgMaks`: kode itu tetap bisa dibuat dari Data Induk (di luar CRM): nomor otomatis berikutnya ditolak dengan pesan jelas

## skrip/uji-desain.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `AWALAN`: Uji pustaka dan aksi Tugas Desain (P40, D6 §9.3 D1 sampai D14, pola D6 §9.1), ditambah pewarisan perusahaan tugas manual dari konten (K17 bagian tugas), brief dibaca langsung lewat detailTugasDesain (K9), dan dua penautan serentak ke konten yang sama. Data uji berawalan "UJI-D6", pengguna sementara uji-d6-\*, akun seed owner, owner2, admin, kasir, superadmin. Berkas uji PNG 8 byte lewat simpanBerkas, dibuang lewat aksi berkas. Tanpa baris HakAksesPeran.
- `aksiSukses`: Hasil Promise.allSettled dari aksi: sukses bila lolos atau berakhir revalidate/redirect (di luar HTTP).
- `main > kampanyeU`: kampanye uji dibuat langsung (aksi kampanye milik P41)
- `main > formUbahTugas`: Formulir ubah tugas: isi tugas sekarang ditambah perubahan.
- `main`: versi papan: transaksi selesai lebih dulu, revalidasi di luar HTTP menjadi galat yang dikembalikan, bukan dilempar
- `main > diubahT2`: T2 dibuat seolah selesai 40 hari lalu (diubahPada diisi lewat SQL supaya @updatedAt tidak menimpanya)
- `main > kontenS1`: S1: melepas konten yang kuncinya dipegang tugas butuh tugas-desain.hapus atau tugas-desain.setujui
- `main`: S1: tugas Disetujui dipindah ke konten lain kembali Ditugaskan dengan log STATUS dan N7
- `main`: S2: status Permintaan dari formulir untuk tugas yang bukan Permintaan mengikuti jalur biasa (log sebenarnya). Sejak perbaikan tinjauan P43 R2, Permintaan dengan desainer terisi ditolak di formulir dan papan, jadi asersi semula (ADMIN menyimpan Permintaan dengan desainer tetap terisi, lalu N7) diganti penolakan itu ditambah jalur yang mengosongkan desainer.
- `main > galatUnik`: R1: galat unik kunciKontenAktif dari adapter pg dikenali
- `main > JUDUL_R4`: R4: brief konten dan kampanye hanya bagi pemegang hak lihatnya
- `main`: R5: penerima notifikasi disaring hak lihat tautannya
- `main`: R6: Superadmin ditolak sebagai penanggung jawab baru
- `main > kontenR7`: R7: kirim ke desain dengan desainer kosong dan desainer konten yang tidak lagi berhak

## skrip/uji-iklan.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `AWALAN`: Uji pustaka dan aksi Perencana Iklan Meta (P41, D6 §9.4 I1 sampai I9, pola D6 §9.1), ditambah pemeriksaan konsistensi kreatif iklan terhadap perusahaan kampanye (KONTRAK-TAMBAHAN P41). Data uji berawalan "UJI-D6" (kampanye, proyek), pengguna sementara uji-d6-\*, akun seed owner dan admin. Berkas uji PNG 8 byte lewat simpanBerkas. Tanpa jurnal, tanpa notifikasi, tanpa baris HakAksesPeran.
- `main > dasarUji`: perbaikan tinjauan P41 R8: aturanHasil dan dasarHasil dari satu peta; INTERAKSI tanpa hitungan otomatis
- `main > tanpaLihatBerkas`: perbaikan tinjauan P41 R4: nama kreatif hanya bila berkasnya terlihat bagi pembaca, tugas desain hanya bagi tugas-desain.lihat

## skrip/uji-konten.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `AWALAN`: Uji pustaka dan aksi Perencana Konten (P39, D6 §9.2 K1 sampai K22, pola D6 §9.1). Data uji berawalan "UJI-D6" (judul konten, kode proyek), pengguna sementara uji-d6-sosmed, uji-d6-iklan, uji-d6-desainer, uji-d6-desainer2, ditambah akun seed owner, admin, kasir, superadmin sebagai pelaku nyata. Pelaku tanpa hak tertentu memakai PenggunaSesi buatan, bukan baris HakAksesPeran. Baris PengaturanPemasaran utama dan smara disalin di awal dan dipulihkan di akhir. Aksi tinjauan desain milik P40 tidak dipakai di sini: K11 memasang status tugas lewat basis data, dan pewarisan perusahaan tugas manual (K17) diuji uji-desain.ts.
- `bersihkan`: Menghapus data uji D6 (sisa putaran yang terhenti, dan di akhir). `mulai` = log dan notifikasi sejak uji mulai.
- `main > formUbah`: Formulir ubah: isi konten sekarang ditambah perubahan.
- `main`: aksi tinjauan desain milik P40 (uji-desain); di sini status tugas dipasang langsung
- `main`: negatif: pindah maju tidak menyentuh persetujuan
- `main`: positif: mundur ke Draf
- `main`: negatif: tanpa penyetuju tidak bisa menjadwalkan sebelum disetujui ulang
- `main`: mundur ke Draf berikutnya (persetujuan sudah TIDAK_ADA) tidak menambah riwayat DITARIK
- `main`: diajukan dan disetujui ulang membuka jalan ke TERJADWAL
- `main`: mundur ke IDE juga mencabut, lewat formulir ubah
- `main`: mundur ke DESAIN juga mencabut: visual bisa diganti di tahap itu, jadi tidak boleh langsung dijadwalkan lagi
- `main > tanpaLihatTugas`: perbaikan tinjauan P41 R4: tugas aktif (desainer, revisi) hanya bagi pemegang tugas-desain.lihat
