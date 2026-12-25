# Catatan kode: skrip uji penjualan

Skrip uji regresi untuk area penjualan. Isinya skenario yang dijaga, angka harapan, dan alasan tiap pemeriksaan.

Berkas yang dibahas:

- `skrip/uji-penawaran-lead.ts`
- `skrip/uji-dp-hangus.ts`
- `skrip/uji-formulir-retur.ts`
- `skrip/uji-pengembalian-retur.ts`
- `skrip/uji-penjualan.ts`
- `skrip/uji-termin.ts`

## skrip/uji-dp-hangus.ts

Mencatat semua angka laporan sebelum pembatalan, memeriksa perubahannya satu per satu, lalu memastikan semuanya kembali persis sesudah pesanan diaktifkan lagi. Pembatalan juga dilombakan dengan tujuh aksi lain; `UJI_PUTARAN` mengatur jumlah putarannya, bawaan 6.

## skrip/uji-formulir-retur.ts

Hanya memeriksa kelas `tabel-kartu` dan nama kolom isian. Lebar di layar diperiksa lewat browser, karena skrip ini tidak memuat CSS.

## skrip/uji-penawaran-lead.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `K`: P23: penawaran dari lead CRM (D4 §3.8, §8 no. 15, §9.1 bagian 12):

  - leadId terisi: hak lead.lihat diperiksa sesudah proyek (urutan pesan lama tetap), lead dikunci dan diperiksa di transaksi penawaran (ada, tidak terarsip, perusahaan sama), leadId tersimpan, aktivitas PENAWARAN_DIBUAT tercatat;
  - leadId kosong: perilaku lama (leadId null, tanpa aktivitas);
  - konversi menyalin leadId ke pesanan tanpa memindah tahap lead; hapus penawaran tidak menyentuh lead.

  Data uji (lead, pelanggan, jasa, dokumen) dihapus; tahap dan sumber bawaan hanya dihapus bila dibuat suite ini.
- `telusuriHalaman`: Menelusuri keluaran halaman penawaran baru: komponen server FormulirDokumenPenjualan dijalankan, FormulirAksi dan elemen HTML ditelusuri anaknya, komponen klien lain dianggap daun. Mengumpulkan teks dan tautan (Link).
- `main > tahapAwal`: tahap dan sumber bawaan dibuat bila belum ada; dihapus lagi di akhir hanya bila suite ini yang membuatnya

## skrip/uji-pengembalian-retur.ts

Menguji dua sisi: cicilan, jumlah berlebih, tanggal, akun, hak peran, tahun buku tertutup, urutan hapus, jurnal, laporan, dan delapan kiriman serentak atas sisa yang sama. Juga melombakan pengembalian dengan penghapusan retur dan pembayaran: tepat satu yang boleh jadi.

## skrip/uji-penjualan.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)

## skrip/uji-termin.ts

- Pada `process.env.UJI_TANPA_SESI = "1";`: Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
- `K`: P25: rencana termin, tagihan termin, dan data cetak (D2 §9.2 uji-termin): ubah rencana penawaran dan pesanan, terbitkan dan batalkan tagihan dengan nomor cetak tagihan-termin, penjaga sudah ditagih atau dibayar, progres termin, uang muka termin dan tanpa termin, faktur final FIFO, dataCetakPenjualan untuk kelima jenis (uang berupa string, draf sesuai status), hak, dan bersih-bersih.
