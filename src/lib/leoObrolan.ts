/*
 * Pintu masuk jawaban Leo. Panduan dan pilihan soal uang tetap ditentukan leoCari.ts. Berkas ini menambah jawaban untuk
 * obrolan umum (kemampuan Leo, sapaan, keluhan, urutan kerja), pertanyaan angka, dan pertanyaan di luar Produksia.
 * Pilihan soal uang dan pembetulan dokumen selalu diperiksa lebih dulu daripada obrolan dan pertanyaan angka.
 * Obrolan hanya dikenali bila SELURUH kalimatnya obrolan, jadi "halo, cara buat faktur" tetap dijawab dengan panduan.
 */
import { cariTopikLeo, KATA_UMUM, panduanTepat, pembetulanTertutup, tawaranLeo, type TopikLeo } from "@/lib/leoCari";
import { PEMBETULAN } from "@/lib/leoPilihan";

export type Maksud =
  | "panduan" | "pilihan" | "tertutup" | "belum" | "data" | "luar" | "kemampuan" | "siapa" | "produksia" | "alur" | "sapaan" | "terima-kasih"
  | "oke" | "maaf" | "bingung" | "ulangi" | "lanjut" | "keluhan-galat" | "keluhan-masuk" | "keluhan-lambat" | "keluhan-hilang" | "kecewa" | "keamanan" | "akun-baru" | "orang" | "kurang-jelas";

export type JawabanLeo = {
  maksud: Maksud;
  teks: string;
  /** Topik yang panduannya dijalankan. Kosong untuk obrolan dan pilihan. */
  topikId?: string;
  /** Nomor langkah (mulai 0) untuk "lanjut" dan "ga ngerti". */
  langkah?: number;
  /** Id topik untuk tombol, sudah menurut hak dan urut dari yang paling cocok. */
  saran: string[];
  /** Hanya untuk jawaban kemampuan: tombol contoh per bagian. Isinya sama dengan `saran`, tetapi dikelompokkan. */
  kelompok?: { judul: string; saran: string[] }[];
};

const himpun = (s: string) => new Set(s.split(" "));

/** Contoh topik per bagian. Yang tidak tersedia bagi perannya dilewati, dan bagian tanpa topik tidak disebut. */
const BAGIAN: [string, string][] = [
  ["Penjualan", "penawaran faktur penerimaan dp katalog"],
  ["Pembelian", "beli bayar-vendor cari-vendor terima-barang"],
  ["Persediaan", "pinjam stok kembali rusak"],
  ["Proyek", "susun-acuan lihat-acuan proyek"],
  ["Keuangan", "kas mutasi laba setuju"],
  ["Pelanggan", "lead tindak-lanjut pelanggan"],
  ["Pemasaran", "konten desain iklan"],
  ["SDM", "gaji"],
  ["Akun", "cari-dokumen sandi notifikasi"],
];

/** Kata yang boleh ikut di kalimat obrolan tanpa mengubah maksudnya. */
const PELENGKAP = himpun(
  "butuh sini mulu melulu banget bgt sekali emang memang sebenernya sebenarnya lo lu loh lho dongg deh donk ok nih wkwk wkwkwk haha hehe hihi hmm hm oh ooh eh ah nah wah wow ayo yuk leooo dulu pertama pertamanya aplikasi app apps web website program produksia sekarang " +
    "bot robot kamu kakak pak bu abang bang gan bro sis bos boss cuy coy dear all semua semuanya aku gue gw saya sendiri orang banyak terlalu agak kayak kayaknya sepertinya kenapasih gitu barusan terus tersebut punya ngomong bilang nanya tanya bertanya jawab dijawab bukan coba lagi haloo hallo helo selamat apa apaan kabar deh amat temen temenku teman temanku simpan cepet cepat ketik pencet begitu enak ditanyain ditanya dibantu diulang diulangi dulu soalnya soal hal itu ini kalau masalah kendala",
);

const SLANG: [RegExp, string][] = [
  [/\b(bs|bsa)\b/g, "bisa"], [/\b(ap|pa)\b/g, "apa"], [/\b(aj|aje|doang|ajah)\b/g, "aja"], [/\b(sy|sya|gw|gue|gua|ak|akuh)\b/g, "aku"], [/\b(km|kmu|lu|lo|elu|kau|anda)\b/g, "kamu"],
  [/\b(ga|gak|g|nggak|ngga|engga|enggak|tdk|tidak|gk|kagak|ndak)\b/g, "ga"], [/\b(sblm)\b/g, "sebelum"], [/\b(thx|thanks|thank you|tq|ty|thankyou|makasi|makasih|mksh|mksih|trims|terimakasih|tengkyu|suwun|nuhun)\b/g, "makasih"],
  [/\bterima kasih\b/g, "makasih"], [/\bassalam\S*( w\S+)*\b/g, "halo"], [/\b(eror|errror|err|galat)\b/g, "error"], [/\b(log ?in|sign ?in)\b/g, "login"], [/\blola\b/g, "lemot"], [/\b(bnyk|byk)\b/g, "banyak"], [/\b(woy|woi|oi)\b/g, "halo"], [/\bmakasi\b/g, "makasih"],
];
const rapikan = (teks: string) => {
  let s = teks.toLocaleLowerCase("id-ID").replace(/[^a-z0-9+*/\s-]/g, " ").replace(/([a-z])-(?=[a-z])/g, "$1 ").replace(/([a-z])\1{2,}/g, "$1").replace(/\b(?!app\b)([a-z]*?)([a-z])\2\b/g, "$1$2").replace(/\s+/g, " ").trim();
  for (const [pola, ganti] of SLANG) s = s.replace(pola, ganti);
  return s;
};

/** Pola obrolan. Kata di luar pola harus termasuk kata umum atau pelengkap, supaya pertanyaan kerja tidak ikut tertangkap. */
const OBROLAN: [Maksud, RegExp][] = [
  ["akun-baru", /\b(login|akun)( (untuk|buat|bagi))? (admin|karyawan|pegawai|user|orang|pengguna|staf|kru) baru\b|\b(admin|karyawan|pegawai|user|orang|pengguna|staf|kru) baru( \w+)? (login|akun)\b/],
  ["keamanan", /\b(data(nya|ku)?|aplikasi(nya)?|produksia|ini) (di sini |ini |kita )?(aman|bocor|rahasia)\b|\b(aman|bocor)( ga)? (data(nya|ku)?|aplikasi(nya)?)\b/],
  ["keluhan-hilang", /\b(data|dokumen|isian|inputan|catatan)(nya|ku)? (kok |pada |tiba tiba |jadi )*(hilang|ilang|lenyap|kosong|ga ada)\b/],
  ["keluhan-masuk", /\b(ga (bisa|dapat|berhasil|mau)|gagal|susah|error|kenapa) (di|ke)?-?(login|masuk|log)\b|\blogin(nya)? (ga bisa|gagal|error|susah|terus)|\b(lupa|salah) (login|akun)\b|\bakun(ku|nya)? (ke|ter|di)?(kunci|blokir)\b/],
  ["keluhan-lambat", /\b(lemot|lambat|lelet|lama (banget|bgt|sekali|amat)|loading(nya)?(?! ?(in|out))( terus| lama| mulu)?|lama (kebuka|dibuka|kebukanya|muncul)|muter terus|lag|ngelag|nge lag|berat)\b/],
  ["keluhan-galat", /\b(error(nya)?|bug|ngebug|nge bug|rusak|hang|ngehang|down|blank|macet|crash|ga (bisa )?(kebuka|dibuka|jalan|berfungsi|muncul|kesimpen|kesimpan|tersimpan|bisa simpan|bisa disimpan|bisa diklik|bisa dipencet|bisa ditekan|respon|bisa dipake|bisa dipakai)|gagal (terus|simpan|mulu)|keluar sendiri)\b/],
  ["alur", /\b(mulai|mulainya|start)( kerja)? (dari|darimana|dimana|gimana|apa)\b|\bharus (ngapain|mulai|ngerjain apa)\b|\b(?<!\blogin |\bakun )(admin|karyawan|pegawai|anak|user|orang) baru\b|\bbaru (aku )?(kerja|gabung|masuk|belajar|pertama|join|pakai|pake)\b|\bhari pertama\b|\bpertama kali\b|\b(alur|urutan|tahapan|flow|sop|langkah langkah|proses) (kerja|jualan|penjualan|pembelian|beli|belanja|jual|dari awal|lengkap|sampai|transaksi|bisnis|nya)\b|\b(alurnya|urutannya|urutan(nya)?( kerja(nya)?)?|tutorial|pemula|dasar dasar|belajar|(ajarin|ajari)( aku)?( dari awal)?)\b/],
  ["bingung", /\b(ga|belum|kurang) (ngerti|mengerti|paham|mudeng|jelas|nangkep|tahu|tau)\b|\b(bingung|pusing|mumet)\b|\b(gimana|apa|apaan) (sih )?(maksud(nya)?|artinya)\b|\bmaksud(nya)? (gimana|apa|kamu)\b|^(maksudnya|hah|apaan|apaan sih|apa sih|hah apa)$|\bjelasin (lagi|ulang|dong|pelan)|\blebih (jelas|sederhana|simpel)\b/],
  ["ulangi", /\b(ulangi|ulang|ulangin|repeat|sekali lagi|diulang|diulangi)\b/],
  ["lanjut", /\b(lanjut|lanjutkan|lanjutin|next|berikutnya|selanjutnya|terus apa|terus gimana|habis itu|abis itu|setelah itu|udah (selesai|kelar)|langkah (berikut|selanjut)\w*)\b/],
  ["orang", /\b(admin(nya)?|cs|customer service|call center|operator|manusia|orang asli|teknisi|it support|support|developer)\b.*\b(hubungi|kontak|ngomong|bicara|chat|telepon|nomor|mana|siapa)\b|\bhubungi siapa\b|\b(hubungi|kontak|ngomong|bicara|chat|telepon|nomor|minta tolong|lapor|tanya)\b.*\b(admin|cs|customer service|call center|operator|manusia|orang asli|teknisi|it support|support|developer|siapa)\b/],
  ["siapa", /\b(diciptakan|dibuat|dibikin|bikin|buat|buatan|ciptaan|pencipta|pembuat)( oleh)? ?(siapa|kamu|leo|nya|mu)\b|\bpembuat(mu|nya)\b/],
  ["siapa", /\b(kamu|leo|ini) (itu |ini |sebenernya |tuh )*(siapa|robot|bot|ai|manusia|orang|chatgpt|gpt|claude|gemini|mesin|asli)\b|\bsiapa (kamu|leo|namamu|nama kamu|ini|sih kamu)\b|\bnama(mu| kamu) siapa\b|\b(pakai|pake|memakai|punya) (ai|chatgpt|kecerdasan buatan)\b|\b(kamu|leo)\b.*\b(baca|lihat|liat|simpan|nyimpan|nyimpen|rekam|tahu|tau)\b.*\b(data|chat|obrolan|transaksi|percakapan)\b|\b(ini|kamu) (ai|robot|bot)\b|\b(diciptakan|dibuat|dibikin|pembuat(mu)?|bikin|buat) (oleh )?(siapa|kamu|leo)\b|\bkenalan\b|^(leo|kamu)$/],
  ["produksia", /\b(ini|produksia|aplikasi(nya)?|web(nya)?) (itu |ini |tuh |sih )*(apa|apaan|buat apa|untuk apa|gunanya|fungsinya)\b|\bapa (itu |sih )*(produksia|ini|aplikasi ini)\b|\b(gunanya|fungsinya|kegunaan(nya)?) (apa|buat)?\b/],
  ["kemampuan", /\b(fungsi|guna|kegunaan)(nya)? (leo|kamu)\b|\b(ngapain|kerjanya apa|cara (pakai|pake) (leo|kamu)|tugas(mu|nya)? apa)\b|\b(ngerti|paham|tahu|tau) (soal|tentang)? ?apa\b|\b(bisa|boleh) (ditanyain|ditanya)\b|\bada panduan apa\b|\b(bisa|bisanya|dapat) (ngapain|apa|bantu|bantuin|tanya|nanya|ditanya|jawab|melakukan|ngelakuin)\b|\bapa (aja |saja )?(yang |yg )?(kamu |leo )?(bisa|kemampuan)\b|\b(bantu|bantuin|bantuan|help|tolong|tolongin|bantuannya|minta bantuan|butuh bantuan|pertolongan|assist)\b|\b(fitur|menu|topik|panduan|kemampuan|daftar|list) ?(nya)?( leo| kamu)?( ada)?( apa)?( aja| saja| lengkap| semua)*\b|\b(boleh|mau|pengen) (tanya|nanya)\b|\bcontoh pertanyaan\b|\b(tanya|nanya) apa\b/],
  ["kecewa", /\b(ga (membantu|guna|berguna|bener|benar|sesuai|pinter|pintar|bisa apa apa)|ga nyambung|salah jawab|jawaban(nya|mu)? (salah|ngaco|aneh)|ngaco|bodoh|goblok|bego|tolol|payah|jelek|kecewa|kesel|sebel|nyebelin|bukan itu|bukan gitu|bukan begitu|salah|anjir|anjing)\b/],
  ["terima-kasih", /\b(makasih|mantap|mantul|keren|bagus|sip deh|hebat|membantu|the best|good job|love)\b/],
  ["maaf", /\b(maaf|sorry|sori|mohon maaf|mf|salah ketik|salah pencet|ga jadi|gajadi|cancel|batal)\b/],
  ["sapaan", /\b(haloo?|hallo+|helo|hello|hai|hi|hei|hey|oi|oy|woi|permisi|punten|p|ping|test|tes|pagi|siang|sore|malam|malem|apa kabar|salam|bye|dadah|sampai jumpa)\b/],
  ["oke", /\b(oke|ok|okay|okey|okeh|sip|siap|siapp|baik|iya|ya|yup|yoi|noted|udah|sudah|paham|ngerti|mengerti|jelas|bisa|berhasil|beres|kelar|gas|setuju)\b/],
];
/** Kata yang hanya muncul di dalam pola di atas dan tidak pernah menjadi pokok pertanyaan kerja. */
const DALAM_POLA = himpun(
  "sistem sistemnya parah ampun fungsi diciptakan bahasanya sama chatgpt gpt claude gemini mesin kecerdasan buatan tombol tombolnya websitenya layar layarnya tim tugasmu data datanya transaksi obrolan chat percakapan baca lihat simpan nyimpan nyimpen rekam cs customer service operator teknisi it support developer hubungi kontak bicara telepon nomor minta lapor ngobrol ga login masuk error lemot lambat lelet lama loading muter lag berat ngelag nge bug hang blank macet crash gagal ngerti mengerti paham bingung pusing maksud maksudnya artinya jelas jelasin pelan ulang ulangi ulangin awal lanjut lanjutkan lanjutin next berikutnya selanjutnya langkah " +
    "siapa ai robot manusia nama namamu bisa bisanya bantu bantuin bantuan help fitur fiturnya topik panduan kemampuan kemampuanmu daftar mulai kerja kerjaan alur alurnya urutan urutannya jualan penjualan baru admin hari pertama kali belajar kerjanya jualannya maksudku maksudmu noted siap pagi siang sore malam aplikasinya halaman halamannya webnya simpan belajar pemula tutorial makasih maaf halo hai oke sip " +
    "membantu guna salah jawaban jawabannya asli asisten pinter pintar soal hal pertanyaan ngajarin ajarin ajari diajarin proses lengkap selesai dengan sampai kepada ke tolongin pengguna user karyawan pegawai anak",
);

/** Hal yang jelas bukan urusan Produksia. */
const LUAR = /\b(cuaca|hujan|ramalan|zodiak|horoskop|resep|masak|presiden|gubernur|pemilu|politik|bola|timnas|liga|skor|film|drakor|anime|lagu|lirik|puisi|pantun|cerpen|jokes?|lelucon|ngelucu|melucu|tebak tebakan|pacar|jodoh|jomblo|cinta|cantik|ganteng|curhat|piala|dongeng|bikin\w* caption|emas|bitcoin|crypto|kripto|saham|togel|slot|judi|berita|gempa|sejarah|ibu ?kota|planet|matematika|pr sekolah|skripsi|makalah|esai|essay|terjemah\w*|translate|koding|coding|python|javascript|diet|obat|sakit|dokter|agama|doa|sholat|shalat|macet jalan|tiket (kereta|pesawat|konser)|wisata|liburan|restoran|makan (apa|siang|malam)|jam berapa|tanggal berapa|hari apa)\b/;
const HITUNG = /^(berapa |hitung(in|kan)? |hasil )*\d+ ?[x+*/-] ?\d+( berapa)?$/;

/** Pertanyaan yang meminta angka atau isi data, dan halaman tempat jawabannya. Urut dari yang paling khusus. */
const HALAMAN_DATA: [RegExp, string][] = [
  [/\b(di)?(sewa|beli|ambil|pesan|sedia)\w* (dari|ke|sama|di) (siapa|mana)\b/, "cari-vendor"],
  [/\b(target|forecast|proyeksi|prediksi)\b/, "target"],
  [/\b(piutang|nunggak|tagihan klien)\b/, "piutang faktur"],
  [/\b(hutang|utang)\b/, "hutang bayar-vendor"],
  [/\b(omzet|omset|pendapatan|pemasukan|penjualan|jualan|revenue)\b/, "pendapatan laba"],
  [/\b(laba|rugi|untung|keuntungan|profit|cuan)\b/, "laba"],
  [/\b(pengeluaran|biaya|beban)\b/, "laba kas"],
  [/\b(ppn|pph|pajak)\b/, "pajak"],
  [/\b(saldo|uang|duit|kas|rekening|bank)\b/, "mutasi arus"],
  [/\b(dipinjam|pinjaman|minjem|minjam|pinjam)\b/, "kembali pinjam"],
  [/\b(vendor|supplier|pemasok)\b/, "cari-vendor"],
  [/\b(harga|tarif|sewa)\b/, "katalog barang"],
  [/\b(aset|asset)\b/, "aset"],
  [/\b(gaji|honor)\b/, "gaji gaji-tertutup"],
  [/\b(lead|prospek|closing)\b/, "dasbor-crm lead"],
  [/\b(follower|followers|views|iklan|ads)\b/, "iklan konten"],
  [/\b(penawaran|quotation)\b/, "penawaran cari-dokumen"],
  [/\b(faktur|invoice|tagihan)\b/, "faktur cari-dokumen"],
  [/\b(klien|pelanggan|customer)\b/, "pelanggan pendapatan"],
  [/\b(event|acara|proyek|project)\b/, "proyek dashboard"],
  [/\b(stok|stock|barang|gudang|unit|sisa|led|kabel|tenda|sound|lampu|kursi|meja|panggung|genset)\b/, "stok"],
];
const WAKTU = "(hari|minggu|bulan|tahun|kemarin|besok|semester|kuartal)";
const MINTA_DATA = new RegExp(
  `\\b(berapa|brp|brapa|berapaan|ada berapa)\\b|\\b(terbesar|terbanyak|terlaris|paling (banyak|besar|laku|laris|sering|untung|rugi)|total|rekap|rangkuman|ringkasan)\\b.*\\b${WAKTU}\\b|\\b(event|acara|proyek|klien|penjualan) apa( aja| saja)? (yang )?(ada )?(di )?${WAKTU}\\b|\\bada (event|acara) apa\\b|\\b(paling (banyak|besar|laku|laris|sering|untung)|terlaris|terbesar|terbanyak)\\b|\\b(udah|sudah) (untung|capai|tercapai|(nyampe|sampai) target|balik modal)\\b|\\b(untung|rugi) (ga|atau|apa)\\b|\\bmasih (ada|sisa|cukup) (ga|gak|nggak)\\b`,
);
const RINGKAS = new RegExp(`^(omzet|penjualan|pendapatan|laba|pengeluaran|pemasukan)(nya)? ${WAKTU}\\b`);
/** "berapa" yang menanyakan cara atau aturan, jadi tetap dicari di panduan. */
const BUKAN_DATA = /\b(berapa (lama|langkah|persen|kali|jam|hari)|ukuran|cara|caranya|gimana|bagaimana|langkah)\b/;

/** Kata yang membuat pertanyaan angka menyangkut utang, piutang, atau pembayaran. Sisinya ditentukan pencarian topik. */
const SOAL_BAYAR = /\b(\w*bayar\w*|\w*tagih\w*|nunggak|\w*nagih\w*|nyicil|dp|uang muka|down ?payment|panjar|persekot|balik|balikin|dibalikin|kembaliin|dikembalikan|pengembalian|termin|pelunasan|\w*lunas\w*|\w*cicil\w*|angsuran|refund|\w*transfer\w*|setor\w*|faktur|invoice|hutang|utang|piutang|kwitansi)\b/;
const VENDOR = /\b(vendor|supplier|suplier|pemasok)(nya)?\b/, KLIEN = /\b(klien|client|pelanggan|customer|costumer)(nya)?\b/;
/** Isi rekening tampil di mutasi, uang masuk maupun keluar. */
const ISI_REKENING = /\b(saldo|rekening|kas|(uang|duit) (masuk|keluar|di|yang masuk|yang keluar))\b/;
/** Dokumen atau data disebut, jadi kalimatnya belum tentu keluhan tentang jawaban Leo. */
const MENYEBUT_DATA = /\b(transaksi|data|dokumen|catatan|isian|inputan|penjualan|pembelian|beli|jual|belanja|harga|nominal|jumlah)(nya)?\b/;

/** Urutan kerja penjualan, untuk "lanjut" sesudah satu panduan selesai. */
const URUTAN = ["penawaran", "pesanan", "dp", "kirim", "faktur", "setuju", "penerimaan"];

const SAPAAN_AWAL = /^(halo|haloo|hallo|hai|hi|hey|hei|permisi|selamat|pagi|siang|sore|malam|makasih|maaf|sorry|oke|ok|sip|siap|help|tolong|bantu|bantuin|mau tanya|mau nanya|leo|kak|dong|ya|aku|lalu|terus|sekarang) /;
/** Membuang sapaan di depan selama masih tersisa pertanyaannya. */
function tanpaSapaan(s: string): string {
  let x = s;
  while (SAPAAN_AWAL.test(x)) x = x.replace(SAPAAN_AWAL, "");
  return x.split(" ").some((k) => !KATA_UMUM.has(k) && !PELENGKAP.has(k)) ? x : s;
}

export type OpsiLeo = {
  /** Topik yang terakhir dibahas, untuk "ga ngerti", "ulangi", dan "lanjut". */
  topikTerakhir?: string | null;
  /** Langkah yang sedang tampil (mulai 0). */
  langkah?: number;
  /** true bila pertanyaan diteruskan ke AI, supaya Leo jujur saat ditanya apakah ia AI. */
  ai?: boolean;
};

/** "Siapa yang masih ngutang ke kita" menanyakan piutang, padahal kata "utang" sendiri dicari di Laporan Hutang. */
const arahkanUtang = (s: string) => s.replace(/\b(ng|ber)?h?utang(nya)? (ke|sama|pada) (kita|kami)\b/gi, "piutang pelanggan");

export function jawabLeo(mentah: string, topik: TopikLeo[], opsi: OpsiLeo = {}): JawabanLeo {
  const teks = arahkanUtang(mentah), ada = (...id: string[]) => id.filter((x) => topik.some((t) => t.id === x));
  const kelompok = BAGIAN.map(([judul, id]) => ({ judul, saran: ada(...id.split(" ")).slice(0, 3) })).filter((k) => k.saran.length);
  const contoh = kelompok.map((k) => k.saran[0]).slice(0, 5);
  const jawab = (maksud: Maksud, isi: string, saran: string[] = [], lain: Partial<JawabanLeo> = {}): JawabanLeo => ({ maksud, teks: isi, saran: [...new Set(saran)], ...lain });

  const s = rapikan(teks), kata = s.split(" ").filter(Boolean);
  if (!kata.length) return jawab("kurang-jelas", "Tulis pertanyaanmu atau tekan salah satu contoh ini.", contoh);

  const persis = topik.find((t) => rapikan(t.tanya) === s);
  if (persis) return jawab("panduan", persis.jawab, [], { topikId: persis.id });

  // "makasih, terus cara cetak faktur" dicari tanpa basa-basinya, supaya "terima kasih" tidak terbaca sebagai menerima uang
  const pokok = tanpaSapaan(s), dicari = pokok === s ? teks : pokok;
  // Pilihan soal uang dan pembetulan dokumen didahulukan, supaya aturannya tidak pernah dilangkahi obrolan.
  const hasil = cariTopikLeo(dicari, topik), tepat = !!hasil[0] && panduanTepat(dicari, hasil[0]), tawaran = tepat ? null : tawaranLeo(dicari, topik);
  const mintaData = (MINTA_DATA.test(s) && !BUKAN_DATA.test(s)) || RINGKAS.test(s);

  const terakhir = topik.find((t) => t.id === opsi.topikTerakhir);
  // pola yang memuat ".*" bisa menelan pokok kalimatnya ("lapor barang rusak ke siapa"), jadi tidak dibuang dulu
  const sisa = (pola: RegExp) => (pola.source.includes(".*") ? s : s.replace(new RegExp(pola.source, "g"), " ")).split(" ").filter((k) => k && !KATA_UMUM.has(k) && !PELENGKAP.has(k) && !DALAM_POLA.has(k));
  const ketat = OBROLAN.find(([, pola]) => pola.test(s) && !sisa(pola).length)?.[0];
  // "rusak" tanpa menyebut aplikasinya berarti barang rusak
  const maksud = ketat === "keluhan-galat" && tepat && hasil[0].id === "rusak" && !/\b(aplikasi|app|web|website|sistem|program|produksia|halaman|tombol|layar)(nya)?\b/.test(s) ? undefined : ketat;

  const soalUang = (t: TopikLeo) => !!t.uang || PEMBETULAN.has(t.id), betul = !!hasil[0] && PEMBETULAN.has(hasil[0].id);
  const disaring = !!tawaran || (tepat && soalUang(hasil[0]));
  // Satu-satunya obrolan yang boleh mendahului saringan: kalimat yang seluruhnya obrolan dan tidak menyebut data apa pun ("salah", "ulang dong").
  if (disaring && !(maksud && !MENYEBUT_DATA.test(s))) {
    if (!mintaData || betul) return tepat ? jawab("panduan", hasil[0].jawab, [], { topikId: hasil[0].id }) : jawab("pilihan", tawaran!, hasil.map((t) => t.id));
    return angkaUang();
  }
  if (maksud && !HITUNG.test(s)) return obrolan(maksud);
  if (pembetulanTertutup(dicari, topik)) return jawab("tertutup", "Membetulkan atau menghapus dokumen itu tidak terbuka untuk peranmu. Catat nomornya, lalu sampaikan ke Owner.");

  if (HITUNG.test(s) || (LUAR.test(s) && !tepat && !tawaran && !/\b(sewa|rental|beli|bayar|lampu|barang|stok)\b/.test(s))) {
    return jawab("luar", "Maaf, aku hanya bisa membantu soal cara memakai Produksia.", contoh);
  }
  if (mintaData && !betul) {
    if (SOAL_BAYAR.test(s) && (VENDOR.test(s) || KLIEN.test(s) || hasil.some(soalUang))) return angkaUang();
    const tujuan = HALAMAN_DATA.find(([pola]) => pola.test(s))?.[1].split(" ");
    if (tujuan) {
      return angka(ada(...tujuan).slice(0, 2));
    }
  }
  // Keluhan yang menyebut pekerjaannya: "error pas simpan faktur". Kata yang juga dipakai barang ("rusak") tidak ikut.
  const keluhan = /\b(error(nya)?|ngebug|bug|ngehang|hang|blank|crash|lemot|lelet|ngelag)\b/.test(s) ? OBROLAN.filter(([m]) => m.startsWith("keluhan-")).find(([, pola]) => pola.test(s))?.[0] : undefined;
  const dekat = hasil.filter((t) => t.id !== "cari-dokumen").map((t) => t.id);
  if (keluhan) {
    const j = obrolan(keluhan);
    return { ...j, saran: [...new Set([...dekat.slice(0, 2), ...j.saran])].slice(0, 4) };
  }
  if (tepat) return jawab("panduan", hasil[0].jawab, [], { topikId: hasil[0].id });
  if (tawaran) return jawab("pilihan", tawaran, hasil.map((t) => t.id));

  if (dekat.length) return jawab("belum", "Maaf, belum ada panduannya untuk pertanyaan ini. Topik terdekat:", hasil.map((t) => t.id));
  if (kata.every((k) => KATA_UMUM.has(k) || PELENGKAP.has(k) || DALAM_POLA.has(k))) {
    return jawab("kurang-jelas", "Sebutkan pekerjaannya, misalnya \"buat faktur\" atau \"pinjam barang\".", contoh);
  }
  return jawab("belum", "Aku belum punya panduan untuk itu. Coba sebutkan nama menunya, atau tanyakan ke Owner.", contoh);

  function angka(halaman: string[]): JawabanLeo {
    return halaman.length
      ? jawab("data", "Aku belum bisa membaca angka, tetapi kamu bisa melihatnya di halaman ini:", halaman)
      : jawab("data", "Aku belum bisa membaca angka, dan halamannya tidak terbuka untuk peranmu. Tanyakan ke Owner.", contoh);
  }

  /** Angka soal uang. Halamannya hanya dari sisi yang ditemukan pencarian, atau buku utang/piutang bila pihaknya disebut. */
  function angkaUang(): JawabanLeo {
    const uang = hasil.filter((t) => t.uang), pihak = VENDOR.test(s) === KLIEN.test(s) ? null : VENDOR.test(s) ? "pemasok" : "pelanggan";
    // refund dari vendor dan pengembalian ke klien berlawanan arah dengan utang dan piutang, jadi memakai hasil pencarian saja
    const wajar = pihak === "pemasok" ? "keluar" : "masuk";
    if (pihak && uang.every((t) => !t.uang!.pihak || t.uang!.pihak === pihak) && (!uang[0] || uang[0].uang!.arah === wajar)) {
      const buku = ada(pihak === "pemasok" ? "hutang" : "piutang"), cocok = uang.filter((t) => t.uang!.pihak === pihak).map((t) => t.id);
      // sisa dan tagihan dibaca di buku utang atau piutang, sedangkan DP dan pengembalian di daftarnya sendiri
      const daftar = /\b(dp|uang muka|refund|total)\b/.test(s) && !/\b(belum|sisa|utang|hutang|piutang)\b/.test(s);
      return angka([...new Set(daftar ? [...cocok, ...buku] : [...buku, ...cocok])].slice(0, 3));
    }
    if (tepat && pihak) return angka([hasil[0].id]);
    if (tepat) {
      const { arah, pihak: p } = hasil[0].uang ?? {};
      const lain = (HALAMAN_DATA.find(([pola]) => pola.test(s))?.[1].split(" ") ?? []).filter((id) => topik.some((t) => t.id === id && (!t.uang || (t.uang.arah === arah && t.uang.pihak === p))));
      return angka([...new Set([hasil[0].id, ...lain])].slice(0, 2));
    }
    if (ISI_REKENING.test(s) && !SOAL_BAYAR.test(s)) return angka([...new Set([...ada("mutasi"), ...hasil.map((t) => t.id)])]);
    return tawaran ? jawab("pilihan", tawaran, hasil.map((t) => t.id)) : angka(hasil.filter(soalUang).map((t) => t.id));
  }

  function obrolan(m: Maksud): JawabanLeo {
    const nama = kelompok.map((k) => k.judul), bagian = nama.length > 1 ? `${nama.slice(0, -1).join(", ")}, dan ${nama.at(-1)}` : nama[0];
    switch (m) {
      case "kemampuan":
        return jawab(m, `Aku memandu langkah demi langkah cara memakai Produksia: ${bagian}.`, kelompok.map((k) => k.saran[0]), { kelompok: kelompok.map((k) => ({ ...k, saran: k.saran.slice(0, 1) })) });
      case "produksia":
        return jawab(m, "Produksia adalah aplikasi untuk mencatat pekerjaan dan keuangan event. Aku Leo, pemandunya.", contoh);
      case "siapa":
        if (/\b(diciptakan|dibuat|dibikin|bikin|buat|buatan|ciptaan|pencipta|pembuat(mu|nya)?)\b/.test(s)) return jawab(m, "Aku dibuat untuk tim D'Production.", contoh);
        return jawab(m, `Aku Leo, asisten panduan Produksia. ${opsi.ai ? "Aku memakai AI Kimi" : "Aku program yang belum memakai AI"}, dan aku tidak melihat data transaksi.`, contoh);
      case "alur":
        if (/\b(beli|pembelian|belanja|vendor)\b/.test(s) && ada("beli", "terima-barang", "faktur-beli", "bayar-vendor").length === 4) {
          return jawab(m, "1) Buat pesanan pembelian. 2) Catat terima barangnya. 3) Catat faktur vendor, lalu ajukan sampai disetujui. 4) Bayar lewat faktur itu.", ["beli", "terima-barang", "faktur-beli", "bayar-vendor"]);
        }
        if (URUTAN.every((id) => ada(id).length)) {
          return jawab(m, "1) Buat penawaran, lalu ubah menjadi pesanan. 2) Catat DP dan surat jalan bila ada. 3) Buat faktur, lalu ajukan sampai disetujui. 4) Catat pelunasannya.", ["penawaran", "pesanan", "dp", "faktur", "penerimaan"]);
        }
        return jawab(m, `Mulai dari pekerjaan yang terbuka untuk peranmu: ${bagian}.`, contoh);
      case "bingung":
      case "ulangi": {
        if (!terakhir) return jawab(m, "Tulis pekerjaannya dengan singkat, misalnya \"tagih klien\" atau \"pinjam barang\".", contoh);
        const i = Math.max(0, Math.min(opsi.langkah ?? 0, terakhir.langkah.length - 1));
        if (m === "ulangi") return jawab(m, terakhir.jawab, [], { topikId: terakhir.id, langkah: 0 });
        return jawab(m, `Kerjakan langkah ${i + 1} dulu, lalu tekan Arahkan saya supaya kutunjukkan tempatnya. ${terakhir.langkah[i].teks}`, [], { topikId: terakhir.id, langkah: i });
      }
      case "lanjut": {
        if (!terakhir) return jawab(m, "Belum ada panduan yang berjalan. Pilih salah satu contoh ini.", contoh);
        const i = (opsi.langkah ?? 0) + 1;
        if (i >= terakhir.langkah.length) {
          const urut = URUTAN.indexOf(terakhir.id), berikut = urut < 0 ? [] : ada(...URUTAN.slice(urut + 1)).slice(0, 2);
          return jawab(m, `Semua langkahnya sudah selesai. ${berikut.length ? "Biasanya lanjut ke sini:" : "Tulis pekerjaan berikutnya."}`, berikut.length ? berikut : contoh);
        }
        return jawab(m, `Langkah ${i + 1} dari ${terakhir.langkah.length}: ${terakhir.langkah[i].teks}`, [], { topikId: terakhir.id, langkah: i });
      }
      case "keamanan":
        return jawab(m, "Data dibuka lewat akun, dan tiap akun hanya melihat bagian sesuai perannya. Pengecualiannya berkas yang sengaja dibagikan lewat tautan. Jaga kata sandimu dan jangan berbagi akun.", ada("sandi", "keluar"));
      case "akun-baru":
        return jawab(m, "Akun pegawai baru dibuat oleh Superadmin atau Pemilik. Sampaikan nama dan tugasnya ke mereka.", ada("menu:/pengaturan/pengguna"));
      case "keluhan-galat":
        return jawab(m, "Baca tulisan merah di halamannya, biasanya ada isian yang kurang. Kalau tidak ada, cek dulu di daftar apakah dokumennya sudah tersimpan, lalu muat ulang. Kalau masih error, kirim tangkapan layarnya ke Owner.", ada("cari-dokumen", "notifikasi"));
      case "keluhan-hilang":
        return jawab(m, "Periksa dulu pilihan perusahaan dan saringan di halamannya, lalu cari nomor dokumennya. Kalau memang dihapus, namanya tercatat di riwayat perubahan. Kalau tetap tidak ketemu, beri tahu Owner dan jangan input ulang dulu.", ada("ganti-perusahaan", "cari-dokumen", "log"));
      case "keluhan-masuk":
        return jawab(m, "Periksa lagi nama pengguna dan huruf besar kecil di kata sandinya. Kalau lupa, minta tautan kata sandi baru ke Superadmin atau Pemilik.", ada("sandi"));
      case "keluhan-lambat":
        return jawab(m, "Cek koneksi internetmu, lalu muat ulang halamannya. Kalau tetap lambat, beri tahu Owner halaman mana yang lambat.", []);
      case "kecewa":
        return jawab(m, "Maaf, jawabanku salah. Coba tulis dengan nama dokumennya, misalnya \"buat faktur klien\" atau \"bayar vendor\".", contoh);
      case "orang":
        return jawab(m, "Hubungi Owner langsung, karena aku tidak bisa menyambungkan ke orang.", contoh);
      case "terima-kasih":
        return jawab(m, "Sama-sama.");
      case "maaf":
        return jawab(m, "Tidak apa-apa.");
      case "oke":
        return jawab(m, terakhir ? "Sip. Tulis \"lanjut\" untuk langkah berikutnya." : "Sip.");
      default:
        return jawab("sapaan", "Halo, aku Leo. Tulis pekerjaanmu atau tekan salah satu contoh ini.", contoh);
    }
  }
}
