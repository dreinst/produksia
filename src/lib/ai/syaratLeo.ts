/*
 * Kata yang wajib ada di jawaban Kimi untuk tiap topik, karena tanpanya orang bisa melewatkan syarat. Bila satu saja hilang,
 * yang tampil teks panduan aslinya. Topik baru yang panduannya menyebut foto, persetujuan, pengajuan, alasan, atau kata
 * "harus" wajib didaftarkan di sini atau di TANPA_SYARAT; skrip/uji-leo-ai.ts memeriksanya.
 */
export const SYARAT_LEO: Record<string, RegExp[]> = {
  pinjam: [/foto/i, /ajukan|diajukan/i, /gudang/i],
  kembali: [/foto/i, /ajukan|diajukan/i, /gudang/i],
  rusak: [/foto/i, /ajukan|diajukan/i, /gudang/i],
  penyesuaian: [/setuju|disetujui/i],
  setuju: [/ajukan|diajukan/i, /(pengguna|orang) lain/i],
  "ajukan-acuan": [/ajukan|diajukan/i, /simpan/i],
  "terapkan-acuan": [/setuju|disetujui/i],
  "setujui-acuan": [/grade/i, /harga/i],
  "lihat-acuan": [/setuju|disetujui/i, /klien|sementara/i],
  "hapus-vendor": [/tidak bisa (dikembalikan|dibatalkan|kembali)|permanen/i],
  jurnal: [/sama|seimbang/i],
  "rekon-bank": [/impor/i],
  "tutup-buku-langsung": [/semua perusahaan/i, /terkunci|dikunci/i],
  "kru-event": [/owner/i],
  faktur: [/ajukan|diajukan/i, /setuju|disetujui/i],
  penerimaan: [/setuju|disetujui/i],
  kas: [/ajukan|diajukan/i, /setuju|disetujui/i],
  "bayar-vendor": [/setuju|disetujui/i],
  "dp-vendor": [/owner/i, /jangan|tidak|belum/i],
  "tutup-buku": [/ajukan|diajukan/i, /setuju|menyetujui/i, /terkunci|dikunci/i],
};

/** Topik bukan soal uang yang menyebut "harus" atau sejenisnya hanya sebagai keterangan, bukan syarat mengerjakannya. */
export const TANPA_SYARAT = new Set("barang neraca neraca-saldo arus konten iklan pipeline akun piutang pdf pdf-faktur pdf-kop tambah-vendor".split(" "));
