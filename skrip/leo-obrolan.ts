/*
 * Kalimat umum yang harus dijawab wajar. Kunci grup = maksud yang benar (boleh beberapa, dipisah koma).
 * Kumpulan pertama dipakai menyetel. Kumpulan kedua ditulis sebelum hasilnya dilihat, untuk mengukur kalimat baru.
 */
const SETEL: Record<string, string> = {
  kemampuan: "kamu bisa apa saja?|kamu bisa apa aja|bisa apa aja sih kamu|bantuin dong|help|tolong bantu aku|fitur apa aja|fiturnya apa aja|menu apa aja yang ada|apa yang bisa kamu bantu|leo bisa ngapain|aku boleh tanya apa aja|bs bantu ap aja|mau nanya dong|butuh bantuan nih",
  produksia: "ini apa|ini aplikasi apa|produksia itu apa|aplikasi ini buat apa",
  siapa: "kamu siapa|siapa kamu|kamu robot?|kamu AI bukan|ini robot atau orang|kamu pake AI ga|nama kamu siapa|kamu bisa lihat data transaksi ga",
  sapaan: "halo|haloo leo|hai|selamat pagi|assalamualaikum|permisi kak|p|tes|apa kabar",
  "terima-kasih": "makasih|terima kasih ya leo|thanks|makasih banyak kak|mantap",
  oke: "oke|ok siap|sip|iya|udah paham", maaf: "maaf|sorry salah ketik|ga jadi deh",
  bingung: "ga ngerti|aku ga paham|gimana maksudnya|maksudnya?|bingung nih|ga jelas|jelasin lagi dong",
  ulangi: "ulangi|ulang dong|coba ulangi lagi", lanjut: "lanjut|terus gimana|next|habis itu apa|udah selesai, lanjut",
  "keluhan-galat": "error terus|kok error|aplikasinya error|halamannya blank|ga bisa disimpan|error pas simpan faktur",
  "keluhan-masuk": "ga bisa login|gagal login terus|kenapa ga bisa masuk", "keluhan-lambat": "lemot|lemot banget|kok lama banget loadingnya",
  kecewa: "jawabannya salah|kamu ga membantu|bukan itu maksudku", orang: "mau ngomong sama admin|hubungi cs dong",
  alur: "aku harus mulai dari mana|admin baru|aku admin baru nih|alur jualan|urutan kerjanya gimana|alur penjualan dari awal|hari pertama kerja harus ngapain",
  data: "omzet bulan ini berapa|stok LED sisa berapa|saldo bank sekarang berapa|piutang klien berapa|laba bulan kemarin berapa|ada berapa event bulan ini|event apa aja minggu ini|barang paling laku apa|utang ke vendor berapa|udah untung belum bulan ini|berapa total penjualan tahun ini|kabel masih ada ga",
  luar: "cuaca besok gimana|resep nasi goreng|siapa presiden indonesia|bikinin puisi dong|1+1 berapa|skor bola semalam|ceritain lelucon|harga bitcoin berapa",
  panduan: "halo, cara buat penawaran gimana|makasih, terus cara cetak faktur gimana|leo tolong bantu cara pinjam barang|help cara tambah vendor|lupa password",
  pilihan: "halo sponsor transfer uang|tolong faktur salah harga|bantuin dong kasih dp artis",
};
const KEDUA: Record<string, string> = {
  kemampuan: "kamu ngerti soal apa aja|bisa minta tolong ga|apa aja yang bisa ditanyain|list fitur dong|leo bantu aku dong|ada panduan apa aja di sini",
  siapa: "kamu manusia atau bot|leo itu siapa sih|kamu chatgpt ya|kamu nyimpen obrolan ini ga", produksia: "ini web apa ya|apa sih produksia itu",
  sapaan: "hey leo|siang kak|halo ada orang", "terima-kasih": "tengkyu leo|makasih ya udah dibantu|keren banget", oke: "oke deh noted|ya udah",
  bingung: "masih belum ngerti|pusing aku|maksud kamu apa", ulangi: "bisa diulang ga", lanjut: "abis itu ngapain|langkah selanjutnya apa",
  "keluhan-galat": "kok ga bisa diklik ya|aplikasi ngehang|gagal simpan mulu", "keluhan-masuk": "temenku ga bisa login", "keluhan-lambat": "webnya lelet amat|muter terus dari tadi",
  kecewa: "ga guna banget|ngaco jawabannya", orang: "kalau ada masalah hubungi siapa", alur: "baru pertama pake aplikasi ini mulai darimana|sop jualan gimana|ajarin aku dari awal",
  data: "bulan ini untung berapa|klien terbesar kita siapa|sisa stok kabel tray berapa|berapa uang di bca|target tahun ini udah tercapai belum|penawaran yang keluar bulan ini berapa",
  luar: "lagu yang enak apa|terjemahin ke bahasa inggris|makan siang apa ya|12 x 7", panduan: "hai leo mau bikin surat jalan|oke sekarang cara cetak kwitansi",
};
/** Ditulis sesudah dua kumpulan di atas lolos, termasuk kalimat kerja yang mirip obrolan. */
const KETIGA: Record<string, string> = {
  kemampuan: "leo ngapain aja sih|bisa bantu apa?|kamu kerjanya apa|gimana cara pakai leo", sapaan: "woy|malem leo", "terima-kasih": "makasi bnyk", oke: "sipp", maaf: "gajadi|batal",
  bingung: "hah?|apaan sih|kurang ngerti nih bahasanya", ulangi: "tolong diulang", lanjut: "terus abis itu gimana", "keluhan-galat": "errornya kenapa ya|tombolnya ga bisa dipencet",
  "keluhan-hilang": "kok datanya hilang", "keluhan-masuk": "akunku kekunci", "keluhan-lambat": "websitenya lama kebuka", kecewa: "jawabannya ga nyambung|salah", orang: "minta nomor admin",
  alur: "aku baru join tim|alur pembelian", data: "berapa klien kita sekarang|penjualan bulan lalu gimana|total pengeluaran event kemarin|harga sewa led berapa|uang masuk bulan ini berapa",
  luar: "siapa yang menang piala dunia|ceritain dongeng|bikinin caption instagram|harga emas hari ini|kamu cantik deh", pilihan: "berapa dp sponsor",
  panduan: "lanjutkan pesanan jadi faktur|barang rusak|lapor barang rusak ke siapa|ga bisa buat faktur|bantu bayar vendor|sudah bayar vendor", belum: "alur pinjam barang|faktur ga muncul|fitur persetujuan|menu faktur|belajar bikin faktur",
};
export const OBROLAN_UJI = { setel: SETEL, kedua: KEDUA, ketiga: KETIGA };
