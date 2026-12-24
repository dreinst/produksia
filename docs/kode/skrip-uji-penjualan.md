# Catatan kode: skrip uji penjualan

## skrip/uji-penawaran-lead.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### K

Pada `const K = "PNL";`

```text
P23: penawaran dari lead CRM (D4 §3.8, §8 no. 15, §9.1 bagian 12):
- leadId terisi: hak lead.lihat diperiksa sesudah proyek (urutan pesan lama tetap), lead dikunci dan diperiksa di
  transaksi penawaran (ada, tidak terarsip, perusahaan sama), leadId tersimpan, aktivitas PENAWARAN_DIBUAT tercatat;
- leadId kosong: perilaku lama (leadId null, tanpa aktivitas);
- konversi menyalin leadId ke pesanan tanpa memindah tahap lead; hapus penawaran tidak menyentuh lead.
Data uji (lead, pelanggan, jasa, dokumen) dihapus; tahap dan sumber bawaan hanya dihapus bila dibuat suite ini.
```

### telusuriHalaman

Pada `async function telusuriHalaman(node: ReactNode | Promise<ReactNode>): Promise<HasilHalaman> {`

```text
Menelusuri keluaran halaman penawaran baru: komponen server FormulirDokumenPenjualan dijalankan, FormulirAksi dan
elemen HTML ditelusuri anaknya, komponen klien lain dianggap daun. Mengumpulkan teks dan tautan (Link).
```

### main > tahapAwal

Pada `const tahapAwal = new Map<string, number>();`

```text
tahap dan sumber bawaan dibuat bila belum ada; dihapus lagi di akhir hanya bila suite ini yang membuatnya
```

## skrip/uji-penjualan.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

## skrip/uji-termin.ts

### Tingkat berkas

Pada `process.env.UJI_TANPA_SESI = "1";`

```text
Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### K

Pada `const K = "UJITRM";`

```text
P25: rencana termin, tagihan termin, dan data cetak (D2 §9.2 uji-termin): ubah rencana penawaran dan pesanan,
terbitkan dan batalkan tagihan dengan nomor cetak tagihan-termin, penjaga sudah ditagih atau dibayar, progres
termin, uang muka termin dan tanpa termin, faktur final FIFO, dataCetakPenjualan untuk kelima jenis (uang berupa
string, draf sesuai status), hak, dan bersih-bersih.
```
