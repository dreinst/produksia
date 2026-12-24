/*
 * Memeriksa bahwa tiap kata di pertanyaan sudah terpakai oleh tafsirnya: periode, ukuran, urutan, perusahaan, nama, atau
 * kata umum yang tidak mengubah arti. Daftarnya berisi yang dikenal, bukan yang dicurigai. Kata yang tidak ada di sini
 * ("kecuali", "hampir", "rata-rata", angka) membuat Leo menawarkan pilihan, karena angkanya mungkin menjawab
 * pertanyaan yang berbeda.
 */
import { cocokNama, SINONIM, type NamaAlat, type ParamAlat } from "@/lib/ai/alatData";

export type Kata = { k: string; pakai: boolean };
export type JenisNama = "klien" | "vendor" | "acara" | "barang" | "akun" | "rancangan" | "dokumen";
export type Tafsir = Pick<ParamAlat, "fokus" | "cari" | "status" | "basis" | "daftar" | "urut"> & { alat: NamaAlat; perusahaan: string; banding: string; bagi: string; batas: number; antara?: string[] };
export type Keadaan = {
  /** alat dan fokusnya sama dengan pertanyaan sebelumnya, jadi ukurannya tidak perlu disebut lagi */
  warisan: boolean;
  /** pertanyaan pendek yang melanjutkan pertanyaan sebelumnya */
  lanjut: boolean;
  /** alatnya sama dengan pertanyaan sebelumnya, jadi sisi utang atau piutang sudah diketahui */
  searah: boolean;
  /** dua ukuran dijawab sekaligus, misalnya kas dan utang */
  dua: boolean;
  /** jawabannya memang membandingkan dua angka */
  membandingkan: boolean;
  /** lebih dari satu periode yang tidak dijumlahkan */
  terpisah: boolean;
  /** periodenya tidak disebut, atau disebut hari ini */
  sekarang: boolean;
  /** ada periode yang disebut */
  berperiode: boolean;
};

/** Jenis nama yang bisa disaring tiap alat. */
export const NAMA_ALAT: Partial<Record<NamaAlat, JenisNama[]>> = {
  laba_rugi: ["akun"], saldo_kas: ["akun"], piutang: ["klien"], utang: ["vendor"], penjualan: ["klien"], pembelian: ["vendor"], stok: ["barang"], proyek: ["acara"], laba_proyek: ["acara"],
  rancangan: ["rancangan"], vendor_barang: ["barang", "vendor"], menunggu_persetujuan: ["dokumen"],
};
export const jenisNama = (c: Pick<Tafsir, "alat" | "fokus">): JenisNama[] => (c.alat === "pembayaran" ? [c.fokus === "ke_vendor" ? "vendor" : "klien"] : (NAMA_ALAT[c.alat] ?? []));

/**
 * Kata yang boleh lewat tanpa dijelaskan tafsirnya, ditinjau satu per satu. Syaratnya: digabung dengan kata apa pun,
 * artinya tidak mengubah angka yang diminta, atau kata yang mengubahnya tetap tertinggal dan diperiksa sendiri.
 * Yang sengaja TIDAK ada di sini karena bisa mengubah arti: mau, ingin, akan, bakal, hampir ("mau jatuh tempo"), sudah,
 * telah, belum ("sudah dibayar"), jadi ("jadi dua kali"), saya, aku ("gaji saya"), bos, pak, bu, min ("utang bos"),
 * hanya, cuma, gak, tidak, masih, lagi, terus. Yang wajar dari kata itu punya aturan sendiri di bawah, terikat pada
 * kata di sebelahnya atau tempatnya di kalimat.
 */
const UMUM = new Set([
  // kata tanya untuk satu angka; "berapa klien" dan "berapa faktur" ditahan aturannya sendiri
  "berapa brp brapa berapakah seberapa sebesar besarnya apakah gimana bagaimana gmn what how much",
  // partikel penegas, tidak pernah membawa arti sendiri
  "tolong tlg dong donk deh sih ya yaa yah yak nih nah tuh lho loh lah kah kok kan nya",
  // pemilik usahanya; arah uang seperti "utang ke kita" dibaca aturan yang lebih khusus
  "kita kt kami",
  // meminta ditampilkan, bukan menyaring; bendanya tetap diperiksa
  "tahu tau lihat liat cek ngecek coba minta kasih beri info infokan informasi kabari tampilkan tunjukkan sebut sebutkan hitung hitungin hitungkan bantu tanya nanya angka angkanya",
  // kata depan dan penyambung: "di luar", "dalam juta", "untuk vendor" masih menyisakan kata sesudahnya
  "di pada untuk utk dalam dlm selama yang yg itu adalah ialah yaitu ada kalau kalo klo of is the",
  // "omzet SMARA saja" sama dengan "omzet SMARA": yang disebut memang sudah membatasi, dan "selain gaji saja" menyisakan "selain"
  "saja aja aj doang",
  // salam dan basa-basi
  "oke ok okay halo hallo hai hi hey permisi makasih terima_kasih thanks thx please pls mohon",
  // satuan yang memang dipakai jawabannya
  "rupiah rp idr",
].join(" ").split(" "));
/** Sapaan hanya bila berdiri di tepi kalimat dan tidak menempel pada bendanya: "laba berapa bos", tetapi tidak "utang bos". */
const SAPAAN = new Set("kamu leo min mimin admin kak kakak bos boss pak bu bang gan sampean".split(" "));

const is = (c: Tafsir, alat: NamaAlat, ...fokus: string[]) => c.alat === alat && (!fokus.length || fokus.includes(c.fokus));
const kas = (c: Tafsir) => c.basis === "kas";
const REKANAN: NamaAlat[] = ["piutang", "utang"];
const beruang = (c: Tafsir) => !/^(jumlah|jenis|menipis|menunggu|rugi|melebihi_anggaran|capaian|margin_persen)/.test(c.fokus) && !(c.alat === "laba_rugi" && c.fokus === "margin");
const hitungan = (c: Tafsir) => /^(jumlah|jenis|menipis|menunggu|rugi|melebihi_anggaran)/.test(c.fokus);
const acaranya = (c: Tafsir) => c.alat === "proyek" || c.alat === "laba_proyek";
const arahMasuk = (c: Tafsir) => is(c, "pembayaran", "dari_klien"), arahKeluar = (c: Tafsir) => is(c, "pembayaran", "ke_vendor");
const klienan = (c: Tafsir) => is(c, "piutang") || is(c, "penjualan") || arahMasuk(c), vendoran = (c: Tafsir) => is(c, "utang") || is(c, "pembelian") || arahKeluar(c) || is(c, "vendor_barang");
/** Satu tabel hanya punya satu rincian: per nama, per bulan, atau per perusahaan. */
const berdaftar = (c: Tafsir) => (c.daftar && c.bagi === "tidak") || c.bagi !== "tidak" || !!c.antara?.length;
/** 0 tidak cocok, 1 ikut menjelaskan, 2 menyebut ukurannya, -1 bertentangan: katanya ditahan supaya tidak dijelaskan aturan lain. */
type Nilai = -1 | 0 | 1 | 2;
type Aturan = [pola: string, nilai: (c: Tafsir, x: Keadaan, s: string) => Nilai | boolean];

const KLIEN = "(?:klien|client|pelanggan|customer|costumer)", VENDOR = "(?:vendor|pemasok|supplier|suplier)", ACARA = "(?:proyek|project|event|acara)", BARANG = "(?:barang|item)";
const ANGGAR = "(?:anggaran|budget|budjet|bujet)", FAKTUR = "(?:faktur|invoice|tagihan)", SEMUA = "(?:semua|seluruh|total|segala)", LUNAS = "(?:bayar|bayarin|dibayar|dibayarkan|dibayarin|terbayar|lunas|lunasi|lunasin|dilunasi|dilunasin|melunasi)";
const AKU = "(?:aku|saya|sy|gue|gw|gua)", GAK = "(?:gak|ga|nggak|enggak|engga|ngga|gk|kagak|(?:apa|atau) (?:tidak|tdk|belum))", UDAH = "(?:sudah|udah|udh|telah|dah)", NAMA = "(?: •)*";
const LABA = "(?:laba|untung|keuntungan|profit|cuan)", RUGI = "(?:rugi|kerugian|merugi|boncos|tekor)";
const OMZET = "(?:omzet|omset|pendapatan|penjualan|jualan|revenue)", BIAYA = "(?:biaya|beban|pengeluaran|ongkos|ongkosnya)", RAMAL = "(?:perkiraan|perkirakan|prediksi|proyeksi|ramalan|forecast|estimasi)";
/** Ada tagihan yang belum lunas di kalimatnya. */
const UTANG = "(?:h?utang|ngutang|berutang|berhutang)", MEMBERI = "(?:kasih|ngasih|kasi|ngasi|beri|memberi|memberikan|nagih|menagih|nagihin)";
/** Tanpa salah satu kata ini, "telat bayar berapa" bisa berarti klien telat membayar kita atau kita telat membayar vendor. */
const SISI = new RegExp(`utang|tagihan|invoice|faktur|siapa|nagih|ditagih|\\b(?:kita|kami|${KLIEN}|${VENDOR})\\b`);
const BERSISA = /\b(belum|blm|masih|sisa|\w*utang|tempo|nunggak|menunggak|telat|terlambat)(nya)?\b/;
const labanya = (c: Tafsir): Nilai => (c.cari && c.alat === "laba_rugi" ? 0 : is(c, "laba_rugi", "laba") || is(c, "laba_proyek", "laba") ? 2 : is(c, "laba_proyek", "margin_persen") || is(c, "target_forecast", "realisasi", "target", "capaian", "sisa", "forecast") || is(c, "laba_rugi", "margin") ? 1 : 0);

/** Dari yang paling panjang dan khusus. Kata yang sudah dipakai satu aturan tidak dibaca aturan berikutnya. */
const ATURAN: Aturan[] = [
  // kata yang artinya bergantung pada tetangganya
  [`(?:mau|ingin|pengen|pengin|pingin|pgn) (?:tahu|tau|lihat|liat|cek|ngecek|tanya|nanya|minta|info)`, () => 1],
  [`${AKU}(?= (?:mau|ingin|pengen|pengin|pingin|pgn|minta|tanya|nanya|butuh)(?: |$))|(?<=(?:^|(?:^| )(?:laba|untung|omzet|omset|pendapatan|saldo|kas|perusahaan|usaha|bisnis|proyek|event|acara|klien|vendor|stok|barang) ))${AKU}`, () => 1],
  [`${UDAH}(?= (?:berapa|brp|ada|keluar|masuk|habis|abis|kepakai|terpakai|untung|laba|cuan|rugi|boncos|tekor|tercapai|dicapai|selesai|kelar|beres)(?: |$))`, (c) => c.alat !== "target_forecast" || c.fokus !== "target"],
  // "untung gak", "masih ada tagihan gak": tanda tanya di ujung, bukan pengingkaran
  [`(?:apa |atau )?${GAK}(?=(?: (?:•|ya|sih|bos|min|kak|berapa|brp))*$)`, () => 1],
  // arah utang: "utang ke kita" selalu piutang
  // Pelakunya menentukan: "klien ngutang ke kita" piutang, "vendor kasih utang ke kita" utang. Vendor yang berutang tidak ada laporannya.
  [`(?:yang |yg )?(?:masih |udah |sudah )?(?:punya |ada |${MEMBERI} )?${UTANG}${NAMA} (?:ke|sama|pada|dengan|kepada) (?:kita|kami)|${MEMBERI} (?:kita|kami) ${UTANG}`, (c, _x, s) => {
    const vendor = new RegExp(VENDOR).test(s), klien = new RegExp(KLIEN).test(s), alat: NamaAlat = new RegExp(`\\b${MEMBERI} `).test(s) ? "utang" : "piutang";
    return (alat === "utang" ? klien : vendor) ? -1 : is(c, alat, "total") ? 2 : is(c, alat) ? 1 : -1;
  }],
  [`${MEMBERI} ${UTANG} (?:ke|kepada|buat|untuk) ${KLIEN}`, (c) => (is(c, "piutang", "total") ? 2 : is(c, "piutang") ? 1 : -1)],
  [`(?:kita|kami) (?:masih |lagi |ada |punya )*${UTANG} (?:ke|sama|kepada|pada) (?:${VENDOR}|(?:siapa|sapa|mana)(?: saja| aja)?)`, (c) => (is(c, "utang", "total") ? 2 : is(c, "utang") ? 1 : -1)],
  // jatuh tempo punya empat keadaan yang angkanya berbeda
  [`(?:yang |yg )?(?:masih )?(?:belum|blm) (?:lewat )?(?:jatuh )?tempo`, (c, x) => (!REKANAN.includes(c.alat) ? 0 : c.fokus === (x.berperiode ? "akan_jatuh_tempo" : "belum_jatuh_tempo") ? 2 : -1)],
  [`(?:yang |yg )?jatuh tempo (?:(?:masih|baru|itu) )*(?:nanti|belum|blm|jauh|lama|mendatang)|(?:yang |yg )?(?:masih )?(?:nanti|jauh|lama)(?: lagi)? (?:jatuh )?tempo`, (c, x) => (!REKANAN.includes(c.alat) ? 0 : c.fokus === (x.berperiode ? "akan_jatuh_tempo" : "belum_jatuh_tempo") ? 2 : -1)],
  [`(?:yang |yg )?(?:mau|akan|bakal|bakalan|hampir|segera|mendekati|mulai|dekat) (?:jatuh )?tempo`, (c) => (!REKANAN.includes(c.alat) ? 0 : c.fokus === "akan_jatuh_tempo" ? 2 : -1)],
  // perusahaan dan rincian
  [`(?:per|tiap|setiap|masing masing|antar|semua masing masing) (?:perusahaan|pt|cv|entitas)|(?:perusahaan|pt) (?:yang |yg )?(?:mana|apa)(?: saja| aja)?`, (c) => c.bagi === "perusahaan"],
  [`${SEMUA}(?: gabungan)? (?:perusahaan|pt|cv|entitas|grup|group)|(?:${SEMUA} )?(?:perusahaan |pt )?(?:gabungan|digabung|gabungin|digabungin)(?: ${SEMUA})?(?: (?:perusahaan|pt))?|konsolidasi|(?:se )?grup`, (c) => c.perusahaan === "semua" || c.bagi === "perusahaan"],
  [`(?:per|tiap|setiap|masing masing) bulan|bulanan|bulan (?:yang |yg )?(?:mana|apa)(?: saja| aja)?`, (c) => c.bagi === "bulan"],
  // persetujuan dan rancangan
  [`(?:perlu|menunggu|nunggu|tunggu|butuh|minta)(?: persetujuan)? ${AKU}(?: (?:acc|setujui|approve))?`, (c) => (is(c, "menunggu_persetujuan") || is(c, "rancangan", "menunggu") ? 2 : 0)],
  [`(?:rancangan|rab)(?: event| acara| proyek)?`, (c) => (is(c, "rancangan", "jumlah") ? 2 : is(c, "rancangan"))],
  [`(?:menunggu|nunggu|tunggu|perlu|butuh|minta)(?: di)? ?(?:persetujuan|disetujui|setujui|acc|approval|approve)|pending(?: approval)?`, (c) => (is(c, "menunggu_persetujuan") || is(c, "rancangan", "menunggu") ? 2 : is(c, "rancangan") && c.status === "MENUNGGU" ? 1 : 0)],
  [`(?:menunggu|pending)`, (c) => (is(c, "rancangan", "menunggu") ? 2 : 0)],
  [`dokumen`, (c) => is(c, "menunggu_persetujuan")],
  [`harga(?: jual| penawaran)?`, (c) => (is(c, "rancangan", "harga") ? 2 : 0)],
  [`(?:total |harga )?net`, (c) => (is(c, "rancangan", "net") ? 2 : is(c, "vendor_barang", "termurah", "termahal") ? 1 : is(c, "proyek", "anggaran") ? 2 : 0)],
  // vendor barang
  [`(?:harga )?(?:yang |yg )?(?:paling murah|termurah)`, (c) => (is(c, "vendor_barang", "termurah") ? 2 : 0)],
  [`(?:harga )?(?:yang |yg )?(?:paling mahal|termahal)`, (c) => (is(c, "vendor_barang", "termahal") ? 2 : 0)],
  [`${VENDOR}(?: yang| yg)?(?: mana| apa)?(?: saja| aja)?(?: yang| yg)? (?:punya|jual|menjual|menyediakan|sedia|nyediain|menyewakan|sewain)|(?:siapa|sapa)(?: saja| aja)?(?: yang| yg)? (?:punya|jual|menjual|menyediakan|nyediain|menyewakan)`, (c) => (is(c, "vendor_barang", "jumlah_vendor") ? 2 : is(c, "vendor_barang"))],
  [`harga`, (c) => is(c, "vendor_barang", "termurah", "termahal")],
  // target dan perkiraan
  [`(?:sisa|kurang|kekurangan|kurangnya)(?: berapa)?(?: lagi)?(?: dari| ke| menuju| untuk| biar| supaya)?(?: tercapai| capai)? target`, (c) => (is(c, "target_forecast", "sisa") ? 2 : 0)],
  [`target(?: ${LABA})?(?: kita| kami)?${NAMA} (?:masih )?(?:kurang|kekurangan|kurangnya|sisa)(?: berapa)?(?: lagi)?|(?:berapa|kurang)(?: berapa)? lagi(?: (?:sampai|ke|menuju|biar|supaya|untuk))*(?: (?:capai|mencapai|nyampe|tembus))? target(?: ${LABA})?${NAMA}(?: (?:tercapai|kecapai))?`, (c) => (is(c, "target_forecast", "sisa") ? 2 : 0)],
  [`${RAMAL}(?: ${SEMUA})? (?:saldo )?kas(?: kita)?|${RAMAL} saldo`, (c) => (is(c, "target_forecast", "forecast_kas") ? 2 : 0)],
  [`${RAMAL}`, (c) => (is(c, "target_forecast", "forecast") ? 2 : 0)],
  [`(?:kira kira)`, (c) => is(c, "target_forecast", "forecast", "forecast_kas")],
  [`realisasi ${BIAYA}`, (c) => (is(c, "proyek", "aktual") ? 2 : 0)],
  [`realisasi`, (c) => (is(c, "target_forecast", "realisasi") ? 2 : is(c, "target_forecast", "target", "capaian"))],
  [`(?:persen(?:tase)? )?(?:${UDAH} )?(?:capaian|pencapaian|tercapai|mencapai|dicapai)(?: berapa persen)?`, (c) => (is(c, "target_forecast", "capaian") ? 2 : 0)],
  [`target`, (c) => (is(c, "target_forecast", "target") ? 2 : is(c, "target_forecast", "capaian", "realisasi", "sisa"))],
  // anggaran acara
  [`(?:biaya |biayanya |pengeluaran |pengeluarannya )?(?:aktual |nyata )?(?:sudah |udah )?(?:melebihi|melampaui|lebih besar dari|lebih dari|di atas|lewat|lewati|melewati|jebol|over)(?: dari)? ?${ANGGAR}|over ?budget|kelebihan ${ANGGAR}|${ANGGAR} (?:jebol|kelewat|terlampaui|lewat)`, (c) => (is(c, "proyek", "melebihi_anggaran") ? 2 : 0)],
  [`(?:sisa|sisanya|tersisa)(?: dari)? ${ANGGAR}|${ANGGAR}(?: yang| yg)? (?:tersisa|sisa|masih sisa|sisanya)`, (c) => (is(c, "proyek", "sisa_anggaran") ? 2 : 0)],
  [`(?:biaya |margin |laba |rencana )?(?:rencana )?${ANGGAR}(?: biaya)?|${BIAYA} rencana|rencana ${BIAYA}`, (c) => (is(c, "proyek", "anggaran") ? 2 : 0)],
  [`margin rencana|rencana margin`, (c) => (is(c, "proyek", "margin", "margin_persen") ? 2 : 0)],
  [`${BIAYA} (?:aktual|nyata|riil|real|sebenarnya)|${BIAYA} (?:yang )?sebenarnya`, (c) => (is(c, "proyek", "aktual") ? 2 : 0)],
  // tagihan acara
  [`(?:nilai )?(?:kontrak )?(?:yang |yg )?(?:belum|blm)(?: sempat)? (?:ditagih|tertagih|ditagihkan|menagih|ditagihin)(?: ke ${KLIEN})?|sisa kontrak`, (c) => (is(c, "proyek", "belum_ditagih") ? 2 : 0)],
  [`(?:sudah |udah |telah )?(?:ditagih|tertagih|ditagihkan)(?:(?: (?:berapa|brp))? ke ${KLIEN})?`, (c) => (is(c, "proyek", "ditagih") ? 2 : is(c, "penjualan", "total", "jumlah_faktur") ? 1 : 0)],
  [`(?:nilai |total nilai |total )?kontrak`, (c) => (is(c, "proyek", "kontrak") ? 2 : is(c, "proyek", "belum_ditagih", "ditagih"))],
  // jumlah
  [`(?:ada )?berapa(?: banyak| buah| lembar)? ${ACARA}|(?:jumlah|banyaknya|total) ${ACARA}(?= |$)|ada berapa(?: banyak)? ${ACARA}`, (c) => (is(c, "proyek", "jumlah") ? (c.daftar ? 0 : 2) : c.cari || hitungan(c) ? 0 : -1)],
  [`(?:ada )?berapa(?: banyak)? ${KLIEN}|jumlah ${KLIEN}`, (c, x, s) => ((is(c, "piutang", "jumlah_pihak") && BERSISA.test(s)) || (is(c, "penjualan", "jumlah_pihak") && x.berperiode) ? (c.daftar ? 0 : 2) : -1)],
  [`(?:ada )?berapa(?: banyak)? ${VENDOR}|jumlah ${VENDOR}`, (c, x, s) => ((is(c, "utang", "jumlah_pihak") && BERSISA.test(s)) || (is(c, "pembelian", "jumlah_pihak") && x.berperiode) || (is(c, "vendor_barang", "jumlah_vendor") && !!c.cari) ? (c.daftar && c.alat !== "vendor_barang" ? 0 : 2) : -1)],
  [`ada berapa(?: banyak| buah| lembar)? ${FAKTUR}(?: penjualan| pembelian)?|berapa (?:banyak |buah |lembar )?(?:faktur|invoice)(?: penjualan| pembelian)?|(?:jumlah|banyaknya) (?:faktur|invoice)(?: penjualan| pembelian)?`, (c, _x, s) => (c.fokus === "jumlah_faktur" && !c.daftar && (!REKANAN.includes(c.alat) || BERSISA.test(s)) && !(/\bpembelian\b/.test(s) && c.alat !== "pembelian" && c.alat !== "utang") && !(/\bpenjualan\b/.test(s) && c.alat !== "penjualan" && c.alat !== "piutang") ? 2 : c.fokus === "jumlah_faktur" ? 0 : -1)],
  [`(?:(?:ada )?berapa(?: banyak)?|jumlah) (?:jenis|macam)(?: ${BARANG})?|(?:jenis|macam) ${BARANG}`, (c) => (is(c, "stok", "jenis") ? 2 : 0)],
  [`(?:ada )?berapa(?: banyak)? (?:dokumen)`, (c) => (is(c, "menunggu_persetujuan") ? 1 : -1)],
  [`(?:ada )?berapa(?: banyak)? (?:rancangan|rab)|jumlah (?:rancangan|rab)`, (c) => (is(c, "rancangan", "jumlah", "menunggu") ? 2 : -1)],
  // yang masih harus dibayar bukan yang sudah dibayar
  [`(?:yang |yg )?(?:masih |yang |yg )*(?:harus|perlu|mesti|wajib)(?: (?:kita|kami))? ${LUNAS}`, (c, _x, s) => (c.alat === "pembayaran" ? -1 : REKANAN.includes(c.alat) && (c.cari || is(c, new RegExp(KLIEN).test(s) ? "piutang" : "utang")) ? (c.fokus === (_x.berperiode ? "akan_jatuh_tempo" : "total") ? 2 : _x.berperiode ? -1 : 1) : 0)],
  [`(?:${UDAH} )?${LUNAS}${NAMA} (?:belum|blm)`, (c) => (c.alat === "pembayaran" ? -1 : REKANAN.includes(c.alat) && c.fokus === "total" && c.cari ? 2 : 0)],
  [`(?:masih |punya |sisa )*(?:ada |punya )?tagihan`, (c) => (REKANAN.includes(c.alat) && c.fokus === "total" && c.cari ? 2 : 0)],
  // belum dibayar dan jatuh tempo
  [`(?:yang |yg )?(?:sudah |udah |telah )?(?:lewat|melewati|liwat)(?: tanggal)?(?: jatuh)? tempo(?:nya)?|(?:yang |yg )?(?:sudah |udah |telah )(?:jatuh tempo|telat|terlambat)(?: (?:bayar|dibayar))?|overdue|nunggak|menunggak|tunggakan|(?:telat|terlambat)(?: (?:bayar|dibayar))?`, (c, x, s) => (!REKANAN.includes(c.alat) ? 0 : c.fokus !== "jatuh_tempo" ? -1 : c.cari || (x.lanjut && x.searah) || SISI.test(s) ? 2 : 1)],
  [`(?:yang |yg )?jatuh tempo(?:nya)?(?: (?:di|pada))?`, (c, x) => (!REKANAN.includes(c.alat) ? 0 : (x.berperiode && x.sekarang ? /^(akan_)?jatuh_tempo$/.test(c.fokus) : c.fokus === (x.berperiode ? "akan_jatuh_tempo" : "jatuh_tempo")) ? 2 : -1)],
  [`(?:(?:yang |yg )?(?:masih )?(?:belum|blm) (?:di ?)?(?:kita|kami) ${LUNAS}|(?:kita|kami) (?:yang |yg )?(?:masih )?(?:belum|blm) ${LUNAS}|(?:masih )?(?:belum|blm) ${LUNAS} (?:ke|kepada) ${VENDOR}|(?:harus|perlu|mesti) (?:kita|kami) (?:bayar|lunasi)|(?:kita|kami) (?:harus|perlu|mesti) (?:bayar|lunasi))`, (c, x, s) => (is(c, "utang", x.berperiode && /\b(harus|perlu|mesti)\b/.test(s) ? "akan_jatuh_tempo" : "total") ? 2 : is(c, "utang"))],
  [`(?:${KLIEN} )?(?:yang |yg )?(?:masih )?(?:belum|blm) (?:kita |kami )?(?:${LUNAS}|tertagih|diterima|masuk|terima)(?: (?:oleh |dari )?${KLIEN})?`, (c, _x, s) => (new RegExp(VENDOR).test(s) ? (is(c, "utang", "total") ? 2 : is(c, "utang")) : new RegExp(KLIEN).test(s) ? (is(c, "piutang", "total") ? 2 : is(c, "piutang")) : is(c, "utang") || is(c, "piutang"))],
  [`(?:sisa |total |jumlah )?piutang(?: usaha)?(?: (?:ke |dari |di )?${KLIEN})?`, (c) => (is(c, "piutang", "total") || is(c, "proyek", "piutang") ? 2 : is(c, "piutang"))],
  [`(?:sisa |total |jumlah )?h?utang(?: usaha| dagang)?(?: (?:kita |kami )?(?:ke |kepada )?${VENDOR})?`, (c) => (is(c, "utang", "total") ? 2 : is(c, "utang"))],
  [`(?:sisa|tinggal|masih|tersisa)`, (c) => is(c, "piutang", "total") || is(c, "utang", "total") || is(c, "saldo_kas") || is(c, "stok", "jumlah") || is(c, "proyek", "belum_ditagih", "sisa_anggaran")],
  [`masih|punya|mempunyai|memiliki`, (c) => is(c, "piutang") || is(c, "utang") || is(c, "saldo_kas") || is(c, "stok") || is(c, "menunggu_persetujuan")],
  // pembayaran
  [`(?:(?:uang|duit|dana|yang|yg) )*(?:sudah |udah |telah )?(?:kita |kami )(?:sudah |udah |telah )?(?:bayar|bayarkan|keluarkan|setor|transfer)(?: (?:ke|kepada|buat|untuk) ${VENDOR})?|(?:uang |duit |total |jumlah )*(?:pembayaran|bayar|dibayar|dibayarkan|membayar|pelunasan)(?: (?:ke|kepada|buat|untuk) ${VENDOR}| ${VENDOR}| h?utang)`, (c) => (arahKeluar(c) ? 2 : 0)],
  [`${KLIEN}${NAMA} (?:yang |yg |${UDAH} )*(?:transfer|bayar|setor|ngirim|kirim uang)`, (c) => (arahMasuk(c) ? 2 : 0)],
  [`(?:uang |duit |dana )?(?:yang |yg )?(?:sudah |udah |telah )?(?:kita |kami )?(?:diterima|terima|penerimaan|menerima)(?: uang| pembayaran)?(?: (?:dari )?${KLIEN})?|(?:pembayaran|pelunasan|setoran|uang masuk|duit masuk|uang yang masuk)(?: (?:yang |yg )?(?:masuk|diterima))? dari ${KLIEN}|pelunasan (?:yang |yg )?masuk|(?:sudah |udah |telah )?dibayar(?:kan)? (?:oleh )?${KLIEN}`, (c) => (arahMasuk(c) || is(c, "proyek", "diterima") ? 2 : 0)],
  [`(?:uang |duit |total )*(?:pembayaran|pelunasan|bayar|bayaran|dibayar|dibayarkan|membayar|terbayar)(?: (?:yang |yg )?(?:masuk|keluar))?`, (c) => (c.alat === "pembayaran" ? (c.cari ? 2 : 1) : is(c, "proyek", "diterima") ? 2 : is(c, "laba_rugi", "beban") && !!c.cari && kas(c) ? 1 : 0)],
  // kas
  [`(?:arus kas|cash ?flow)(?: bersih)?`, (c) => (is(c, "arus_kas", "kenaikan") ? 2 : is(c, "arus_kas"))],
  [`(?:saldo )?(?:kas|saldo) awal|saldo pembukaan`, (c) => (is(c, "arus_kas", "kas_awal") ? 2 : 0)],
  [`(?:saldo )?(?:kas|saldo) akhir`, (c) => (is(c, "arus_kas", "kas_akhir") ? 2 : 0)],
  [`(?:kenaikan|penurunan|perubahan) kas(?: bersih)?`, (c) => (is(c, "arus_kas", "kenaikan") ? 2 : 0)],
  [`(?:aktivitas |kegiatan )?(?:operasi|operasional)`, (c) => (is(c, "arus_kas", "operasi") ? 2 : 0)],
  [`(?:aktivitas |kegiatan )?investasi`, (c) => (is(c, "arus_kas", "investasi") ? 2 : 0)],
  [`(?:aktivitas |kegiatan )?pendanaan`, (c) => (is(c, "arus_kas", "pendanaan") ? 2 : 0)],
  [`(?:basis|dasar|secara|versi) (?:kas|cash|tunai)|(?:kas|cash|tunai) (?:basis)`, (c) => is(c, "laba_rugi") && kas(c)],
  [`(?:(?:basis|dasar|secara|versi) )?(?:akrual|accrual|fiskal)`, (c) => c.basis === "akrual" || is(c, "piutang") || is(c, "utang") || is(c, "penjualan") || is(c, "target_forecast")],
  [`(?:uang|duit|dana|kas) (?:yang |yg )?(?:masuk|diterima)|pemasukan`, (c) => (is(c, "laba_rugi", "pendapatan") && kas(c) && !c.cari ? 2 : 0)],
  [`(?:uang|duit|dana|kas) (?:yang |yg )?(?:keluar|dikeluarkan|kepakai|terpakai)`, (c) => (is(c, "laba_rugi", "beban") && kas(c) ? 2 : 0)],
  [`pengeluaran kas|kas keluar`, (c) => (is(c, "laba_rugi", "beban") && kas(c) ? 2 : 0)],
  [`saldo(?: (?:kas|bank|rekening|uang|tunai))?(?: dan (?:kas|bank))?|(?:uang )?kas (?:dan|sama|plus) bank|(?:(?:uang|duit) )?(?:di )?(?:bank|rekening) (?:dan|sama|plus) (?:di )?(?:kas|tunai)|(?:uang|duit)(?: (?:kita|kami))?(?: (?:yang|yg))?(?: (?:kita|kami))? (?:ada|tersedia)|uang tunai|tunai|uang kas`, (c, _x, s) => (is(c, "saldo_kas") && !(c.cari && /\bkas (dan|sama|plus)\b/.test(s)) && !(/\bbank\b/.test(s) && !/\bkas\b/.test(s) && !c.cari) && !(/\btunai\b/.test(s) && !/\b(bank|rekening)\b/.test(s) && c.cari !== "kas") ? 2 : 0)],
  // "kalau kas?" sesudah laba bisa berarti basisnya, bisa saldonya
  [`kas (?:naik|turun)(?: (?:atau|apa) (?:naik|turun))?(?: (?:berapa|brp))?`, (c) => (is(c, "arus_kas", "kenaikan") ? 2 : 0)],
  [`uang|duit|dana`, (c, x) => (is(c, "saldo_kas") && !x.lanjut ? (x.berperiode && !x.sekarang ? 1 : 2) : is(c, "arus_kas") || c.alat === "pembayaran" || (is(c, "laba_rugi") && kas(c)))],
  [`kas`, (c, x, s) => (is(c, "saldo_kas") && c.cari && /\bkas (dan|sama|plus)\b/.test(s) ? -1 : is(c, "saldo_kas") ? (x.lanjut ? 1 : 2) : is(c, "arus_kas") || ((is(c, "laba_rugi") || c.alat === "pembayaran") && kas(c)) ? 1 : 0)],
  [`(?:di )?(?:rekening|rek)`, (c) => is(c, "saldo_kas") && !!c.cari],
  // laba
  // "bakal rugi berapa" untuk satu acara adalah rencananya, belum hasilnya
  [`(?:bakal|bakalan|akan|kira kira|perkiraan) (?:${LABA}|${RUGI})`, (c) => (is(c, "proyek", "margin") && c.cari ? 2 : acaranya(c) ? -1 : 0)],
  [`${LABA}(?: bersih)? (?:atau|apa|dan)? ?${RUGI}(?: bersih)?|${RUGI} (?:atau|apa) ${LABA}`, (c) => labanya(c)],
  [`${LABA} kotor|gross profit|margin kotor`, (c) => (is(c, "laba_rugi", "laba_kotor") ? 2 : 0)],
  [`(?:persen(?:tase)? )?margin (?:${LABA}|aktual|nyata)|persen(?:tase)? margin ${LABA}`, (c) => (is(c, "laba_rugi", "margin") || is(c, "laba_proyek", "margin_persen") ? 2 : 0)],
  [`(?:persen(?:tase)? )?margin(?: bersih)?`, (c) => (is(c, "laba_rugi", "margin") || is(c, "laba_proyek", "margin_persen") || is(c, "proyek", "margin", "margin_persen") ? 2 : 0)],
  [`persen(?:tase)? ${LABA}`, (c) => (is(c, "laba_rugi", "margin") || is(c, "laba_proyek", "margin_persen") ? 2 : 0)],
  [`(?:yang |yg )?(?:paling|ter) ?(?:untung|menguntungkan|cuan|profit)`, (c) => ((is(c, "laba_proyek", "laba") && c.daftar) || (is(c, "laba_rugi", "laba") && c.bagi !== "tidak")) && c.urut === "terbesar" ? 2 : 0],
  [`(?:yang |yg )?(?:paling|ter) ?${RUGI}`, (c) => ((((is(c, "laba_proyek", "laba") && c.daftar) || (is(c, "laba_rugi", "laba") && c.bagi !== "tidak")) && c.urut === "terkecil") || (is(c, "laba_proyek", "rugi") && c.daftar) ? 2 : 0)],
  [`${RUGI}(?: bersih)?`, (c) => (is(c, "laba_proyek", "rugi") ? 2 : labanya(c))],
  [`(?:${LABA}|surplus|defisit)(?: bersih)?(?: usaha)?`, (c) => labanya(c)],
  // omzet, biaya, belanja
  [`${OMZET}(?: usaha)?`, (c, _x, s) => (is(c, "laba_rugi", "pendapatan") && !c.cari ? (/\b(omzet|omset|penjualan|jualan|revenue)\b/.test(s) && kas(c) && !/\bkas\b/.test(s) ? 0 : 2) : is(c, "penjualan", "total") || is(c, "laba_proyek", "pendapatan") ? 2 : is(c, "penjualan") ? 1 : 0)],
  [`${BIAYA}`, (c) => ((is(c, "laba_rugi", "beban")) || is(c, "proyek", "aktual") ? 2 : is(c, "proyek", "melebihi_anggaran", "sisa_anggaran") ? 1 : 0)],
  [`habis|abis|keluar|kepakai|terpakai|dipakai`, (c) => is(c, "laba_rugi", "beban") || is(c, "proyek", "aktual")],
  [`(?:pembelian|belanja|belanjaan|belanjakan|beli)(?: (?:ke |dari |di )?${VENDOR})?|${FAKTUR} pembelian|${FAKTUR}(?: dari)? ${VENDOR}(?: (?:yang |yg )?masuk)?`, (c, _x, s) => (is(c, "pembelian", "total") ? 2 : is(c, "pembelian") || (is(c, "utang") && /\b(belum|blm)\b/.test(s)))],
  [`${FAKTUR}(?: penjualan| ke ${KLIEN})?`, (c) => is(c, "piutang") || is(c, "utang") || is(c, "penjualan")],
  [`(?:yang |yg )?(?:diterbitkan|terbit|dibuat|dikeluarkan|keluar)`, (c) => is(c, "penjualan", "jumlah_faktur", "total")],
  // stok
  [`(?:di bawah|di|mencapai|menyentuh) (?:batas )?minimum|menipis|(?:hampir|mau|nyaris) habis|(?:tinggal|sisa) sedikit|perlu restock|kritis`, (c) => (is(c, "stok", "menipis") ? 2 : 0)],
  [`nilai (?:stok|stock|persediaan|gudang|${BARANG})(?: (?:stok|persediaan))?`, (c) => (is(c, "stok", "nilai") ? 2 : 0)],
  [`(?:stok|stock|persediaan)(?: ${BARANG})?(?: di gudang)?`, (c) => (is(c, "stok", "jumlah") ? 2 : is(c, "stok"))],
  [`(?:di )?gudang`, (c) => is(c, "stok") && c.perusahaan !== "gudang"],
  // status acara dan rancangan
  [`(?:yang |yg )?(?:masih |sedang |lagi )?(?:berjalan|jalan|aktif|berlangsung)`, (c) => (c.alat === "proyek" && c.status === "BERJALAN" ? (c.fokus === "jumlah" ? 2 : 1) : 0)],
  [`(?:yang |yg )?(?:berstatus |status |${UDAH} )?(?:selesai|kelar|beres)`, (c) => (acaranya(c) && c.status === "SELESAI" ? (is(c, "proyek", "jumlah") ? 2 : 1) : 0)],
  [`(?:berstatus |status )?(?:ditunda|tertunda)`, (c) => acaranya(c) && c.status === "DITUNDA"],
  [`(?:berstatus |status )?(?:batal|dibatalkan)`, (c) => acaranya(c) && c.status === "BATAL"],
  [`(?:berstatus |status )?(?:diarsip|diarsipkan|arsip)`, (c) => acaranya(c) && c.status === "DIARSIP"],
  [`(?:berstatus |status )?(?:draft|draf)`, (c) => is(c, "rancangan") && c.status === "DRAFT"],
  [`(?:berstatus |status )?(?:disetujui|di acc)`, (c) => is(c, "rancangan") && (c.status === "DISETUJUI" || c.fokus === "net" || c.fokus === "harga")],
  [`(?:berstatus |status )?(?:ditolak)`, (c) => is(c, "rancangan") && c.status === "DITOLAK"],
  [`(?:yang |yg )?(?:mulai|dimulai|berlangsung|diadakan|digelar)`, (c, x) => c.alat === "proyek" && x.berperiode && /^(jumlah|kontrak|anggaran|margin|margin_persen)$/.test(c.fokus)],
  // siapa atau apa yang didaftar
  [`(?:per|tiap|setiap|masing masing) ${KLIEN}|(?:daftar|list|rincian|nama) ${KLIEN}`, (c) => klienan(c) && c.daftar], [`(?:per|tiap|setiap|masing masing) ${VENDOR}|(?:daftar|list|rincian|nama) ${VENDOR}`, (c) => vendoran(c) && c.daftar],
  [`(?:per|tiap|setiap|masing masing) ${ACARA}|(?:daftar|list|rincian|nama) ${ACARA}`, (c) => acaranya(c) && c.daftar], [`(?:per|tiap|setiap|masing masing) (?:akun|jenis|kategori(?: biaya)?|pos)|(?:rincian|daftar) (?:akun|${BIAYA})`, (c) => c.daftar && (is(c, "laba_rugi") || is(c, "saldo_kas"))],
  [`(?:per|tiap|setiap|masing masing) ${BARANG}|(?:daftar|list|rincian) ${BARANG}`, (c) => is(c, "stok") && c.daftar],
  [`${KLIEN} (?:yang |yg )?(?:paling |ter)(?:besar|banyak)`, (c) => (is(c, "penjualan", "total") && c.daftar && c.urut === "terbesar" ? 2 : 0)], [`(?:di)?(?:kerjakan|kerjain|tangani|garap|pegang)`, (c) => acaranya(c)],
  [`(?:${SEMUA} )?${KLIEN}`, (c) => klienan(c)], [`(?:${SEMUA} )?${VENDOR}`, (c) => vendoran(c)], [`${SEMUA} ${BARANG}`, (c) => is(c, "stok") && !c.cari], [BARANG, (c) => is(c, "stok") || is(c, "vendor_barang")],
  [`${SEMUA} ${ACARA}`, (c) => acaranya(c) && !c.cari], [ACARA, (c) => acaranya(c) || is(c, "rancangan") || (c.alat === "target_forecast" && c.fokus !== "forecast_kas")],
  [`(?:akun|pos|jenis|kategori)(?: ${BIAYA})?(?: (?:mana|apa))`, (c) => is(c, "laba_rugi") && c.daftar],
  [`untuk apa(?: saja| aja)?|buat apa(?: saja| aja)?|ke mana(?: saja| aja)?|kemana(?: saja| aja)?`, (c) => is(c, "laba_rugi", "beban") && c.daftar],
  [`siapa(?: saja| aja)?|sapa(?: aja)?|(?:yang |yg )?mana(?: saja| aja)?|apa(?: saja| aja)?|apa aja|daftar|list|rincian|rinciannya|rincikan|detail|detailnya|top|urutan|ranking|peringkat`, (c, x, s) => (/\b(siapa|sapa)\b/.test(s) ? c.daftar && c.bagi === "tidak" : berdaftar(c) || x.membandingkan)],
  // urutan
  [`(?:yang |yg )?(?:nilainya |jumlahnya )?(?:paling|ter) ?(?:besar|tinggi|banyak|gede)|terbesar|tertinggi|terbanyak|tergede|maksimum`, (c) => berdaftar(c) && c.urut !== "terkecil" && c.urut !== "terlama" && c.urut !== "terbaru"],
  [`(?:yang |yg )?(?:nilainya |jumlahnya )?(?:paling|ter) ?(?:kecil|rendah|sedikit|dikit)|terkecil|terendah|tersedikit|minimum`, (c) => berdaftar(c) && c.urut === "terkecil"],
  [`(?:yang |yg )?(?:paling baru|terbaru|terakhir)`, (c) => c.daftar && c.urut === "terbaru" && (c.alat === "proyek" || c.alat === "rancangan")],
  [`(?:yang |yg )?(?:paling lama|terlama)`, (c) => c.daftar && c.urut === "terlama" && (c.alat === "proyek" || c.alat === "rancangan")],
  // "minimal" dan "maksimal" hanya berarti terkecil dan terbesar di antara bulan atau perusahaan; selain itu bisa berarti batas
  [`minimal|maksimal`, (c, _x, s) => c.bagi !== "tidak" && c.urut === (/\bminimal\b/.test(s) ? "terkecil" : "terbesar")],
  // perbandingan
  [`(?:naik|turun)(?: (?:atau|apa))? ?(?:naik|turun)?(?: (?:berapa|brp))?(?: persen)?(?: ${GAK})?`, (_c, x) => x.membandingkan], [`(?:lebih|makin|semakin) (?:besar|kecil|tinggi|rendah|banyak|sedikit|baik|bagus|buruk)`, (_c, x) => x.membandingkan],
  [`(?:di|mem)?banding(?:kan|in|an)?(?: (?:dengan|sama|dg|dgn|ke))?|(?:bila |jika )?dibanding|ketimbang|daripada|vs|versus|lawan|selisih|beda|perbedaan|perbandingan`, (_c, x) => x.membandingkan || x.dua], [`terhadap|membaik|memburuk|berubah|perubahan|pertumbuhan|tumbuh|bertumbuh|growth`, (_c, x) => x.membandingkan],
  [`kurang dari|gedean|besaran|(?:lebih )?(?:gede|gedhe|duluan)|(?:di)?kurang(?:i|in)`, (_c, x) => x.membandingkan],
  [`(?:cukup|nutup|menutup|nutupin)(?: (?:buat|untuk|utk))?(?: (?:bayar|membayar|nutup|menutup|lunasi|melunasi))?`, (_c, x) => x.dua],
  [`dan|dengan|sama|atau|serta|dari|ke|mana(?: (?:yang|yg))?|lebih`, (_c, x) => x.membandingkan || x.dua],
  [`persen|persentase|prosentase|%`, (c, x) => x.membandingkan || c.fokus === "margin" || c.fokus === "margin_persen" || c.fokus === "capaian"],
  // angka utuh
  [`(?:total|totalnya|jumlah|jumlahnya|keseluruhan|semuanya)`, (c, x) => (beruang(c) || is(c, "stok", "jumlah") || is(c, "proyek", "jumlah") || is(c, "menunggu_persetujuan")) && !x.terpisah && !hitungan({ ...c, fokus: c.fokus === "jumlah" ? "x" : c.fokus })],
  [`nilai|nilainya|nominal|nominalnya`, (c) => beruang(c)],
  [`sekarang|skrg|saat ini|kini|terkini|per hari ini`, (c, x) => x.sekarang && !(c.alat === "laba_rugi" || c.alat === "arus_kas" || c.alat === "penjualan" || c.alat === "pembelian" || c.alat === "pembayaran" || (acaranya(c) && x.berperiode))],
  // "biaya kantor" dan "biaya usaha" hanya sebagian dari pengeluaran
  [`perusahaan|usaha|bisnis`, (c, _x, s) => c.bagi === "perusahaan" || (!c.cari && c.perusahaan !== "semua" && !new RegExp(`${BIAYA}(?:nya)? (?:usaha|bisnis)`).test(s))],
  // kata penghubung ke nama yang sudah dikenali
  [`dari`, (c) => !arahKeluar(c)], [`ke|kepada`, (c) => !arahMasuk(c)], [`oleh|atas nama|milik|punyanya`, (c) => !!c.cari], [`sama|dengan`, (c) => REKANAN.includes(c.alat) || c.daftar || is(c, "pembelian")],
  [`kenapa|mengapa|knp|kok bisa`, () => 1],
];
const POLA = ATURAN.map(([p, f]) => [new RegExp(`(?<=^| )(?:${p})(?= |$)`, "g"), f] as const);
/** Kosakata yang punya arti sendiri: tidak cukup untuk dianggap nama. */
const BERARTI = /^(kasih|ngasih|kasi|ngasi|beri|memberi|memberikan|nagih|menagih|nagihin|nanti|jauh|lama|sekitar|sepertiga|seperempat|separo|separuh|setengah|sebagian|bagian|termasuk|variabel|tetap|usd|dolar|unaudited|sementara|selanjutnya|semestinya|seharusnya|harusnya|sebenarnya|pas|saat|waktu|ketika|semasa|zaman|jaman|mau|ingin|akan|bakal|segera|telah|jadi|masih|lagi|sisa|belum|blm|sudah|tanpa|kecuali|selain|sebelum|setelah|sesudah|per|semua|paling|lebih|kurang|hampir|rata|melebihi|dan|atau|yang|dari|ke|dengan|untuk|data|total|jumlah|nilai|bersih|kotor|minus|plus|hanya|cuma)$/;

const angkaBatas = new RegExp(`(?<=^| )(\\d{1,2}) (?=(?:besar |teratas )?(?:${KLIEN}|${VENDOR}|${ACARA}|${BARANG}|akun|${BIAYA}|rancangan|teratas|terbesar|terkecil|perusahaan)(?: |$))|(?<=(?:^| )top )(\\d{1,2})(?= |$)`);
/** Banyaknya baris yang diminta: "5 klien terbesar", "top 3 vendor". */
export const batasDiminta = (s: string): number | null => { const m = s.match(angkaBatas); return m ? Number(m[1] ?? m[2]) : null; };

const potong = (s: string) => s.toLowerCase().normalize("NFKC").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** "utangnya" dibaca "utang". */
const dasarKata = (k: string) => (k.length > 6 && k.endsWith("nya") ? k.slice(0, -3) : k);

export type Paham = { sisa: number[]; utama: boolean };
/** Nomor kata yang belum terjelaskan oleh satu tafsir, dan apakah ukurannya memang disebut penanya. */
export function pahami(kata: Kata[], c: Tafsir, x: Keadaan, namaPt: Set<number>): Paham {
  const bebas = kata.map((t, i) => (t.pakai || namaPt.has(i) ? "" : t.k === "-" ? "-" : dasarKata(t.k)));
  // tanda hubung di antara dua kata biasa hanya menyambung: "rata-rata", "masing-masing"
  bebas.forEach((k, i) => { if (k === "-") bebas[i] = ""; });
  let utama = x.warisan;
  if (c.cari) {
    // hanya di tempat namanya ditulis: "rugi" kedua di "Mega Rugi Show rugi berapa" bukan bagian dari namanya
    const urutan = potong(c.cari), cari = new Set(urutan), isiKata = kata.map((t) => potong(t.k).join(" ")), awalNama = kata.findIndex((_t, i) => urutan.every((k, j) => isiKata[i + j] === k));
    kata.forEach((_t, i) => { if (bebas[i] && isiKata[i].split(" ").every((k) => cari.has(k)) && (awalNama < 0 || (i >= awalNama && i < awalNama + urutan.length))) bebas[i] = ""; });
    if (c.alat === "laba_rugi") utama = true;
  }
  // kata yang sudah terpakai menjadi titik, supaya satu ungkapan tidak menyeberanginya, kecuali tanda hubung
  const isi = bebas.map((k, i) => ({ k: k || (kata[i].k === "-" ? "" : "•"), i })).filter((t) => t.k);
  const awal: number[] = [];
  let s = "";
  for (const t of isi) { if (s) s += " "; awal.push(s.length); s += t.k; }
  const utuh = s, hapus = (a: number, n: number, tanda = "•") => { s = s.slice(0, a) + s.slice(a, a + n).replace(/[^ ]/g, tanda) + s.slice(a + n); };
  const m = s.match(angkaBatas);
  if (m && c.daftar && Number(m[1] ?? m[2]) === c.batas) hapus(m.index!, (m[1] ?? m[2]).length);
  for (const [pola, nilai] of POLA) {
    for (const h of [...s.matchAll(pola)]) {
      if (!h[0]) continue;
      const n = Number(nilai(c, x, utuh));
      if (!n) continue;
      if (n === 2) utama = true;
      hapus(h.index, h[0].length, n < 0 ? "#" : "•");
    }
  }
  // angka per acara tidak menggantikan angka perusahaan: acaranya harus disebut, atau dilanjutkan dari pertanyaan sebelumnya
  if (!c.cari && !x.lanjut && !new RegExp(`(?<=^| )${ACARA}(?= |$)`).test(utuh) && (c.alat === "laba_proyek" || (c.alat === "proyek" && /^(aktual|piutang|ditagih|diterima)$/.test(c.fokus)))) utama = false;
  const lewat = isi.map((t, j) => { const k = s.slice(awal[j], awal[j] + t.k.length); return /^•+$/.test(k) || (!k.includes("#") && (UMUM.has(k) || UMUM.has(kata[t.i].k))); });
  const biasa = isi.map((t) => t.k === "•" || UMUM.has(t.k) || SAPAAN.has(t.k)), menyapa = (j: number) => SAPAAN.has(isi[j].k) && (biasa.slice(0, j).every(Boolean) || (biasa.slice(j).every(Boolean) && biasa[j - 1]));
  const sisa = isi.filter((_t, j) => !lewat[j] && !menyapa(j)).map((t) => t.i);
  return { sisa, utama };
}

/** Kata cari yang benar-benar ditulis penanya dan bukan kata biasa saja. */
export const cariSah = (cari: string, kata: Kata[]): boolean => {
  const ada = new Set(kata.flatMap((t) => potong(t.k))), xs = potong(cari);
  return xs.length > 0 && xs.every((k) => ada.has(k)) && xs.some((k) => /\p{L}/u.test(k) && !BERARTI.test(k) && !UMUM.has(k));
};
/** Kata yang punya arti sendiri di sini, jadi tidak ditebak sebagai nama. */
export const kataDikenal = (k: string): boolean => BERARTI.test(k) || UMUM.has(k) || SAPAAN.has(k) || POLA.some(([p]) => k.replace(p, "") === "") || POLA.some(([p]) => p.source.split(/[^a-z]+/).includes(k));
export const cocokAkun = (nama: string, cari: string) => cocokNama(nama, potong(cari).map((k) => SINONIM[k] ?? k).join(" "));

/** Yang memang tidak punya alat, supaya jawabannya menyebut apa yang tidak bisa. Hanya untuk penjelasan, bukan penjaga. */
const BELUM: [RegExp, string][] = [
  [/\brata\b|\brerata\b|\baverage\b/, "rata-rata"], [/\b(di ?atas|di ?bawah|lebih dari|kurang dari|melebihi|minimal|maksimal|antara) (rp )?(?!20\d\d\b)\d/, "saringan dengan batas angka"], [/\b(separuh|setengah|dua kali|kali lipat|dibagi|dikali)\b/, "hitungan lanjutan seperti itu"], [/\bsebelum (gaji|biaya|beban|bunga)\b|\b(belum|tidak|nggak|gak) termasuk\b|\bbukan\b/, "angka dengan pengecualian"], [/\bper (faktur|invoice|transaksi|orang|peserta)\b/, "angka per satuan itu"], [/\b(dipinjam|pinjam)\b/, "barang yang dipinjam"], [/\b(habis|kosong)\b.*\b(barang|stok)\b|\b(barang|stok)\w*\b.*\b(habis|kosong)\b/, "barang yang stoknya habis"], [/\bkas\b.*\bminus\b|\bminus\b.*\bkas\b/, "kapan kas pernah minus"], [/\bmedian\b/, "median"], [/\b(dp|uang muka)\b/, "uang muka"], [/\b(penawaran|quotation)\b/, "penawaran"], [/\b(pinjaman|cicilan|angsuran|leasing)\b/, "pinjaman dan cicilan"],
  [/\b(ppn|pph|pajak)\b/, "pajak"], [/\b(karyawan|pegawai|staf|staff|kru|crew|absensi)\b/, "data karyawan"], [/\b(aset|modal|ekuitas|prive|penyusutan)\b/, "aset dan modal"], [/\b(kecuali|selain|tanpa|di ?luar|exclude)\b/, "angka dengan pengecualian"],
  [/\bkapan\b/, "kapan sesuatu terjadi"], [/\b(perkiraan|perkirakan|prediksi|proyeksi|ramalan|forecast|estimasi|bakal|kira kira|(bulan|tahun) depan)\b/, "perkiraan untuk itu"], [/\btarget(nya)?\b/, "target selain laba proyek"], [/\b(per|tiap|setiap) (hari|minggu|jam|kuartal|semester)\b|\b(harian|mingguan)\b/, "rincian per hari atau minggu"], [/\b(cabang|anak perusahaan)\b/, "angka per cabang"],
];
export const yangBelumBisa = (s: string): string | null => BELUM.find(([p]) => p.test(s))?.[1] ?? null;

const pola = (x: string) => new RegExp(`\\b${x}(?:nya)?\\b`), P_LABA = pola(`(?:${LABA}|${RUGI}|surplus|defisit|menguntungkan)`);
/** "margin" acara bisa margin rencana dari anggaran, bisa laba dari biaya yang sudah tercatat, jadi keduanya ditawarkan. */
export const marginKabur = (s: string, c: Pick<Tafsir, "alat" | "fokus">): boolean => (c.alat === "proyek" || c.alat === "laba_proyek") && /^margin/.test(c.fokus) && /\bmargin(nya)?\b/.test(s) && !/\b(rencana|aktual|nyata)\b|\bmargin (laba|untung|keuntungan)\b/.test(s);
/** Pertanyaan laba atau rugi tentang acara harus dijawab alat laba proyek, walau Kimi memilih nilai kontrak atau biayanya. */
export const soalLabaAcara = (s: string): boolean => P_LABA.test(s) && !/\b(bakal|bakalan|akan)\b/.test(s) && !/\b(margin|target|tercapai|capaian|pencapaian|realisasi)(nya)?\b/.test(s) && !/\b(kontrak|anggaran|budget)(nya)?\b/.test(s) && !pola(RAMAL).test(s) && !/\b(bulan|tahun|minggu|kuartal|semester) depan\b/.test(s);
export const soalPertumbuhan = (s: string): boolean => /\b(pertumbuhan|tumbuh|bertumbuh|growth)\b/.test(s);
export const tanyaSebab = (s: string): boolean => /\b(kenapa|mengapa|knp|sebab|penyebab\w*|gara gara|alasan\w*)\b/.test(s);
