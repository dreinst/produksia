# Catatan kode: skrip uji sdm

Skrip uji regresi untuk area SDM. Isinya skenario yang dijaga, angka harapan, dan alasan tiap pemeriksaan.

Berkas yang dibahas:

- `skrip/uji-impor-karyawan.ts`
- `skrip/uji-log-sdm.ts`
- `skrip/uji-payroll-gabungan.ts`
- `skrip/uji-penggajian.ts`

## skrip/uji-impor-karyawan.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `AW`: Impor karyawan CSV dan XLSX: pembaca lembar kerja, templat, pratinjau galat per baris, simpan atomik. Kode UJIIMP.
- `main > lembarXml`: zip bomb (temuan tinjau T1 no. 5): bagian lain tidak diurai, bagian yang dibaca dibatasi total ukuran terurai

## skrip/uji-log-sdm.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil halaman dan pustaka di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `AWALAN`: Kebocoran nilai gaji lewat Log Aktivitas (temuan penyusunan panduan Admin). Catatan SDM lama ditulis tanpa modul, sehingga terlihat bagi semua pemegang log-aktivitas.lihat, termasuk Admin yang tidak punya hak SDM. Uji ini:

  1. catatan tanpa modul berjenis SDM (JENIS_LOG_SDM) tidak terlihat Admin di syaratLogTerlihat, halaman Log Aktivitas (daftar dan pencarian), dan panel Sistem beranda; Pemilik tetap melihatnya;
  2. catatan bermodul sdm juga tertutup bagi Admin;
  3. tidak ada lagi catatan SDM tanpa modul di basis data selain baris uji (migrasi 20261208090000_log_sdm terpasang);
  4. tiap pencatat log langsung (logAktivitas.create) yang menulis jenis SDM juga menulis modul "sdm", dan dokumen persetujuan SDM (Penggajian, Setoran PPh 21) memakai modulLog "sdm".

  Baris uji bernomor berawalan UJLSDM- dan dihapus di awal dan akhir.
- `berkasSumber`: Semua berkas .ts/.tsx di bawah folder (tanpa klien Prisma hasil generate).
- `panggilanCreate`: Isi argumen panggilan logAktivitas.create( ... ) sampai kurung penutupnya.

## skrip/uji-payroll-gabungan.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `n`: Payroll gabungan ujung ke ujung: gaji bulanan karyawan X di perusahaan uji (komponen gaji berversi, kasbon lewat 1-1700, Januari sampai Desember: TER lalu Pasal 17 setahun), lalu Honor Event dari rekap absen untuk proyek milik perusahaan uji yang dibukukan di DPRO (keputusan user sesudah tahap 2 no. 1) dengan crew DPRO (A, B lepas; Y inhouse): aturan versi 409, penggantian draf, tanggal wajib bulan acara, pelunasan lewat kas, honor inhouse dilunasi gaji bulanan DPRO, pembatalan berantai (honor yang sudah dilunasi ditolak), subledger Integritas, serta API integrasi (HMAC, Traefik, Idempotency-Key).
- `main`: lingkup aksi = perusahaan uji
- `main > a`: crew honor selalu karyawan DPRO
- `main > ajukan`: ---------- komponen gaji berversi ----------
- `main`: ---------- kasbon lewat 1-1700 ----------
- `main`: ---------- gaji Januari sampai Desember 2025 ----------
- `main`: tanpa BPJS: bruto pajak 10.000.000 x TER A 2% = 200.000; diterima 10 jt - 200.000 = 9.800.000
- `main`: bruto setahun 120 jt - biaya jabatan 6 jt - PTKP 54 jt = PKP 60 jt -> PPh setahun 3.000.000 - 11 x 200.000 = 800.000
- `main > kunci`: ---------- API integrasi lewat rute ----------
- `main > minta > headers`: Idempotency-Key ikut ditandatangani (kontrak 2 Des 2026)
- `main > sahUntuk`: Jawaban rute wajib bertanda tangan Produksia dan terikat ke X-Tanda permintaannya.
- `main > tukar`: Idempotency-Key ikut ditandatangani: kunci ditukar sesudah tanda tangan dibuat ditolak 401
- `main > besar`: badan lebih dari 1 MB ditolak 413 sebelum dibaca
- `main > kunciMacet`: klaim Idempotency-Key "sedang diproses" yang macet lebih dari 5 menit diklaim ulang
- `main`: ---------- tautan acara dan rekap ----------
- `main`: ---------- Honor Event (dibukukan di DPRO) ----------
- `main`: honor dan gaji crew DPRO
- `main`: A ber-NPWP 3 jt / 2 hari = 1,5 jt sehari: TER harian 0,5% = 15.000. B tanpa NPWP 1 jt / 2 hari: 0,5% x 120% = 6.000.
- `main`: ---------- rekening berubah memblokir pelunasan sampai diverifikasi (T2 no. 4) ----------
- `main`: seolah superadmin yang mengubah lewat formulir
- `main > ajukanY`: ---------- honor inhouse dilunasi gaji bulan event (DPRO) ----------
- `main > bawaanNov`: Alpa gaji bulanan tidak diambil dari rekap event (rekap X memuat alpa 1 sesi), hanya dari isian SDM (temuan T2 no. 1)
- `main > bn`: alpa 1 hari dari SDM -> potongan 10 jt / 22 = 454.545; bruto 10 jt - 454.545 + upah 500.000 = 10.045.455
- `main`: ---------- pembatalan berantai ----------
- `main > eventDpro`: ---------- proyek milik DPRO: jurnal bertanda proyek; honor belum dilunasi boleh dibatalkan ----------
- `main > hutangPph`: ---------- Setoran PPh 21 (keputusan 4): dokumen maker-checker per masa, acuan penjaga pembatalan ----------
- `main > jejak`: T2 no. 9: dua transaksi yang memotong kasbon karyawan yang sama berjalan berurutan
- `bersihkan`: Hapus semua data perusahaan uji (dipanggil di akhir, dan di awal untuk sisa run yang gagal di tengah).
- `bersihkan`: crew yang dibuat lewat PUT karyawan-absen (perusahaan utama) memakai absenUserId acak + 50
- `bersihkanDpro`: Hapus data uji di sisi DPRO: crew berkode PGJD-\*, proyek PGJD-P-\*, honor dan gaji yang memuat crew itu, kasbon, jurnal, rekap, dan tautan acaranya. Dipanggil di awal (sisa run gagal) dan di akhir.
- `bersihkanDpro > nomor`: jurnal pembalik pelunasan dan jurnal lain yang menyebut nomor dokumen uji

## skrip/uji-penggajian.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `n`: Siklus SDM/Penggajian: proses gaji satu periode untuk beberapa karyawan (gaji pokok, tunjangan, potongan), jurnal Dr Beban Gaji Pokok + Tunjangan / Cr Hutang Potongan / Cr Kas-Bank, dan terhubung otomatis ke Laba Rugi (akrual & kas), Arus Kas, dan periksaSinkron tanpa kode tambahan di laporan itu.
- `main > upahHarian`: Upah Harian
- `main > periodeUji`: periode lampau unik & tidak dipakai suite lain
- `main > kasReport`: periode 2019 dipakai khusus uji ini (kode unik per run), jadi kasReport bulan itu murni dari jurnal penggajian ini: Cr Kas 4.650.000 dipecah per akun lawan → Dr Beban (gross 4.800.000, "pengeluaran") dan Cr Hutang Potongan (150.000, belum jadi kas keluar bulan ini → "penerimaan lain"); bersih -4.650.000, sama dengan kas yang keluar.
