import { hariIniWib } from "@/lib/waktu";
import { bacaWaktu } from "@/lib/ai/periodeData";

export const BENDA = /\b(laba|rugi|labanya|untung|keuntungan|profit|cuan|omzet|omset|pendapatan|pemasukan|pengeluaran|biaya|beban|ongkos|transfer|bensin|listrik|boncos|kas|saldo|bank|duit|uang|arus|piutang|(ng|ber)?h?utang|lunas|dilunasi|lunasin|tagihan|faktur|invoice|penjualan|jualan|pembelian|belanja|pembayaran|penerimaan|stok|stock|barang|persediaan|proyek|project|event|acara|anggaran|kontrak|net|margin|rancangan|rab|vendor|pemasok|supplier|klien|client|pelanggan|customer|target|forecast|perkiraan|proyeksi|persetujuan|disetujui|dokumen|jatuh tempo|(di)?bayar(kan)?|gaji|budget|pelunasan|setoran|acc|approve|surplus|defisit|(belum|blm) (di)?(bayar|lunas|tagih)|ditagih|menunggak|nunggak)(nya)?\b/;
const MINTA = /\b(berapa|sekarang|saat ini|gabungan|digabung|masih|kurang|gak|nggak|ga|gedean|(semua|per) perusahaan|brp|brapa|siapa|mana|paling|total|jumlah|bandingkan|banding|dibanding(kan)?|vs|daftar|list|naik|turun|sisa|belum|blm|perkiraan|prediksi|proyeksi|bulan depan|boncos|abis|bandingin|apa saja|apa aja|rekap|ringkasan|top|tercapai|capaian|menipis|menunggu|nunggu|habis|cukup|sehat|kondisi|posisi|tampilkan|sebutkan|kasih tahu|cek|kenapa|nunggak|ter(besar|kecil|banyak|sedikit|tinggi|rendah|mahal|murah|baru|lama|laris))\b/;
export const CARA = /\b(cara(nya)?|langkah(nya)?|gimana (kalau|kalo|biar|supaya|nyatat|catat)|apa itu|apa arti|artinya|maksud(nya)?|bedanya|tombol|menu|bikin|membuat|buat(?! (bayar|beli|belanja|nutup|gaji|bulan|tahun|event|proyek))|tambah|menambah|input|catat|nyatat|mencatat|ubah|mengubah|edit|hapus|cetak|kirim|setujui|batalkan|harus (ke|di|pakai)|lihat(nya)? di ?mana|di ?mana (lihat|liat|cek))\b/;
export const rapi = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}/-]+/gu, " ").trim();

const UKURAN_AWAL = /^(total |jumlah |nilai |sisa )?(laba|untung|omzet|omset|pendapatan|saldo|piutang|h?utang|biaya|beban|pengeluaran|anggaran|kontrak|margin|harga|stok|belanja|pembelian|penjualan|pembayaran|penerimaan|target|kas|bensin|bbm|listrik|net|realisasi|perkiraan)\b/;
const SOAL_PANDUAN = /^(laba rugi|harga pokok|kas (masuk|keluar|kecil)|target forecast|penjualan tunai|piutang usaha|h?utang usaha)$|\b(salah|rusak|hilang|retur|batal|dibatalkan|catat|dicatat|laporan|kosong|tidak (muncul|cocok|bisa|sama)|gak|ga|nggak|error|dobel)\b/;

export function tampakData(tanya: string, adaKonteks = false, kini = hariIniWib()): boolean {
  const s = rapi(tanya);
  if (/\b(perlu|menunggu|nunggu|butuh|harus)( di| aku| saya| kita)* ?(setujui|acc|approve)\b/.test(s) && /\b(berapa|brp|apa|ada)\b/.test(s)) return true;
  if (!s || CARA.test(s)) return false;
  const waktu = bacaWaktu(tanya, kini), adaPeriode = waktu.periode.length + waktu.sisa.length > 0;
  if (BENDA.test(s) && (MINTA.test(s) || adaPeriode || (UKURAN_AWAL.test(s) && s.includes(" ") && !SOAL_PANDUAN.test(s)))) return true;
  return adaKonteks && s.split(" ").length <= 7 && (adaPeriode || MINTA.test(s) || /\bper\b|^(kalau|kalo|terus|trus|yang|yg|dan)\b/.test(s));
}

export const CONTOH_WAKTU = " Tulis periodenya, misalnya \u201cNovember 2026\u201d atau \u201c1 sampai 15 November\u201d.";
