/*
 * Bagian Leo yang aman dikirim ke browser: bentuk topik, pencarian, dan pencocokan alamat. Isi topiknya ada di
 * src/lib/leo.ts dan disaring menurut hak di server, jadi peran lain tidak menerima topik yang bukan haknya.
 */
import { PEMBETULAN, saringan, sisiTopik } from "@/lib/leoPilihan";
import { arahBerlawanan, arahUang, type ArahUang } from "@/lib/leoUang";

export type LangkahLeo = {
  teks: string;
  /** Alamat yang dibuka tombol "Arahkan saya". Selalu alamat tetap, tanpa id dokumen. */
  rute: string;
  /** Pola halaman tempat langkah ini berlaku bila bukan `rute`, misalnya /proyek/acuan-event/:id. */
  pola?: string;
  /** Selektor CSS bagian yang disorot. Bila dipisah koma, yang ditulis lebih dulu diutamakan selama tampil di halaman. */
  penanda?: string;
  /** Sorot semua yang cocok, untuk tombol yang ada di tiap baris daftar. */
  semua?: boolean;
};
/**
 * `uang`: arah uang yang dicatat topik itu, untuk menyingkirkannya dari pertanyaan yang arahnya berlawanan.
 * `cari`: judul untuk pencarian bila judul yang tampil (`tanya`) ditulis lebih panjang sebagai pilihan.
 */
export type TopikLeo = { id: string; tanya: string; cari?: string; kata: string; jawab: string; langkah: LangkahLeo[]; uang?: ArahUang };

/** true bila alamat cocok dengan halaman langkah itu. `:id` tidak cocok dengan "baru" (halaman formulir). */
export function cocokHalaman(langkah: LangkahLeo, path: string): boolean {
  const pola = (langkah.pola ?? langkah.rute).split("/"), nyata = path.split("/");
  return pola.length === nyata.length && pola.every((p, i) => (p === ":id" ? !!nyata[i] && nyata[i] !== "baru" : p === nyata[i]));
}

/**
 * Langkah yang harus tampil sesudah pengguna pindah halaman sendiri, misalnya menekan "Fakturkan" yang sedang disorot.
 * Tetap di langkah sekarang bila masih cocok atau bila halaman barunya tidak termasuk panduan.
 */
export function langkahUntukHalaman(langkah: LangkahLeo[], sekarang: number, path: string): number {
  if (!langkah[sekarang] || cocokHalaman(langkah[sekarang], path)) return sekarang;
  const lanjut = langkah.findIndex((l, i) => i > sekarang && cocokHalaman(l, path));
  return lanjut === -1 ? sekarang : lanjut;
}

/** Frasa yang artinya berbeda dari gabungan katanya, disatukan sebelum dipecah per kata. */
const FRASA: [RegExp, string][] = [
  [/\b(purchase order)\b/g, "po"], [/\b(delivery order|surat jalan)\b/g, "suratjalan"], [/\b(sales order|(pesanan|order) penjualan)\b/g, "so"],
  [/\b(down ?payment|uang muka)\b/g, "dp"], [/\bfollow ?up\b/g, "fu"], [/\b(stock|stok) opname?\b/g, "opname"],
  [/\b(cash ?flow|arus kas)\b/g, "aruskas"], [/\b(profit (and )?loss|laba rugi|untung rugi)\b/g, "labarugi"],
  [/\b(trial balance|neraca saldo)\b/g, "neracasaldo"], [/\bbalance sheet\b/g, "neraca"], [/\b(kata sandi|kata kunci)\b/g, "sandi"],
  [/\blog ?out\b/g, "logout"], [/\bjatuh tempo\b/g, "jatuhtempo"], [/\brekening koran\b/g, "rekeningkoran"], [/\bbuku besar\b/g, "bukubesar"],
  [/\btutup buku\b/g, "tutupbuku"], [/\bkas masuk\b/g, "kasmasuk"], [/\b(kas|uang|duit) keluar\b/g, "kaskeluar"], [/\btanda tangan\b/g, "ttd"],
  [/\bloading out\b/g, "loadingout"], [/\bloading in\b/g, "loadingin"], [/\btindak lanjut\b/g, "fu"], [/\bperubahan modal\b/g, "perubahanmodal"],
  [/\b(ubah|ganti|jadikan) (penawaran|quotation) (men)?jadi (so|pesanan|order)\b/g, "penawaran konversi pesanan"],
  [/\b(men)?jadi (so|pesanan|order)\b/g, "konversi pesanan"],
  [/\b(kirim|ngirim|mengirim) (uang|duit|dp|termin)\b/g, "transfer $2"], [/\bdr\b/g, "dari"],
  [/\bpetty cash\b/g, "kaskeluar"], [/\bantar pt\b/g, "antar perusahaan"],
];

/** Kata yang tidak menentukan topik: kata tanya, sapaan, penghubung, dan cara bicara sehari-hari. */
export const KATA_UMUM = new Set(
  ("cara untuk buat2 yang yg saya aku kamu kita kami bisa bagaimana gimana gmn gmana mau ingin pengen taruh naruh lain per dan dari apa itu ini dengan leo tolong siapa ada saja aja gak ga nggak engga tidak ngga enggak supaya biar lalu langkah panduan " +
    "dimana mana kemana darimana di ke daerah bagian sebelah letak tempat posisi menu halaman fitur sistem cek check lihat liat ngecek melihat jika kalau kalo kl klo kapan kenapa knp mengapa kok koq ya yah dong sih deh nih tuh kan " +
    "harus perlu mesti sudah udah udh dah belum blm masih lagi lg abis habis terus trus trs pas saat waktu sebelum sesudah setelah nanti buat pakai pake dipakai lewat oleh pada dalam atau juga jadi cuma hanya " +
    "mulai mulainya caranya muncul munculnya keluarnya ngapain begini gini gitu begitu tahu tau kasih tahu mohon bantu minta tolongin the how to where is my i want can a an of for in please pls min kak bang mas mbak halo hai no nya berapa mana2 sampai si hari bulan minggu kemarin besok lusa sekarang tadi").split(" "),
);

/** Persamaan kata: kiri kata baku yang dipakai topik, kanan yang biasa ditulis orang. */
const SINONIM: Record<string, string> = {
  pelanggan: "customer customers cust client clients klien konsumen buyer pembeli costumer",
  pemasok: "vendor vendors supplier suppliers suplier suplayer",
  faktur: "invoice invoices inv infois fakturkan",
  penawaran: "quotation quotations quote quot proposal",
  pesanan: "order orderan so pesenan pesan",
  konversi: "convert konversikan",
  cetak: "print printing ngeprint nyetak mencetak dicetak printout",
  pratinjau: "preview priview previu prevew",
  unduh: "download donlot donlod dowload mengunduh export ekspor",
  unggah: "upload aplod uplod mengunggah diupload",
  hapus: "delete remove menghapus dihapus batal batalin batalkan membatalkan dibatalkan cancel buang",
  ubah: "edit ganti mengganti gantiin mengubah diubah ngubah rubah revisi koreksi update betulin perbaiki memperbaiki membetulkan mengatur atur",
  tambah: "bikin buat bikinin membuat create nambah nambahin menambah tambahin tambahkan input nginput masukin masukkan memasukkan catat nyatat catet nyatet mencatat dicatat new baru isi ngisi diisi",
  dp: "panjar deposit",
  cicil: "nyicil cicilan mencicil angsur angsuran",
  transfer: "tf trf transferan ditransfer mentransfer",
  setor: "setoran disetor",
  refund: "direfund",
  bayar: "bayarin pembayaran payment dibayar bayaran membayar pay",
  lunas: "lunasin pelunasan dilunasi melunasi",
  tagih: "tagihan nagih menagih penagihan ditagih billing",
  stok: "stock",
  barang: "item items brg",
  proyek: "event events acara project projek",
  anggaran: "budget",
  hutang: "utang",
  kembali: "balik balikin dibalikin kembaliin kembalikan pengembalian mengembalikan dikembalikan pulang",
  pinjam: "minjam minjem pinjem peminjaman meminjam dipinjam",
  rusak: "kerusakan",
  laporan: "report lapor laporin melaporkan",
  setuju: "persetujuan approve approval acc disetujui setujui menyetujui",
  ajukan: "pengajuan diajukan mengajukan submit",
  sandi: "password pasword pass pw",
  kirim: "pengiriman dikirim ngirim mengirim send delivery",
  terima: "penerimaan diterima menerima nerima",
  beli: "pembelian membeli purchase beliin",
  jual: "penjualan menjual sales",
  impor: "import mengimpor diimpor",
  perusahaan: "pt company",
  aset: "asset",
  labarugi: "laba rugi untung keuntungan profit",
  pendapatan: "omzet omset revenue income",
  penyusutan: "depresiasi menyusutkan",
  telepon: "hp telp telpon phone wa",
  lead: "leads prospek calon",
  konten: "content",
  posting: "postingan post",
  desain: "design desainer designer",
  iklan: "ads ad beriklan",
  kategori: "kelompok category",
  berkas: "file files",
  lampiran: "attachment",
  gaji: "honor upah payroll salary penggajian",
  kru: "crew karyawan pegawai staf staff",
  cari: "nyari mencari search find",
  pindah: "mindahin pindahin memindah memindahkan geser",
  pemilik: "owner",
  rekening: "rek",
  kwitansi: "kuitansi",
  opname: "so-fisik",
  uang: "duit",
  notifikasi: "notif",
  pengingat: "reminder",
  tanggal: "tgl",
  rekonsiliasi: "cocokin cocokkan mencocokkan rekon",
  dashboard: "dasbor beranda",
};
const BAKU = new Map(Object.entries(SINONIM).flatMap(([baku, lain]) => [[baku, baku], ...lain.split(" ").map((k) => [k, baku])] as [string, string][]));

/** Benda yang diubah atau dihapus. "ubah harga di faktur" tidak boleh dijawab cara mengubah harga di katalog. */
const BENDA = new Set("faktur penawaran pesanan dp penerimaan kwitansi suratjalan jurnal pelanggan pemasok barang gudang proyek akun aset lead rab harga".split(" "));
/** Kata yang tidak cukup sendirian untuk menentukan topik: "siapa yang mengubah data ini". */
const KURANG_BERMAKNA = new Set("tambah ubah data dokumen tanggal kru laporan".split(" "));

/** Tindakan yang harus disebut topiknya. "hapus vendor" tidak boleh dijawab seolah-olah itu cara menambah vendor. */
const TINDAKAN = new Set(["hapus", "ubah", "retur", "cetak", "unduh", "unggah", "kirim", "impor", "arsip", "gabung"]);

const pecah = (teks: string) => {
  let s = teks.toLocaleLowerCase("id-ID").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ");
  for (const [pola, ganti] of FRASA) s = s.replace(pola, ganti);
  return s.split(" ").filter(Boolean);
};

/** Bentuk lain satu kata sesudah imbuhan yang lazim dilepas: "fakturnya", "ditagihin", "barang2". */
function* bentuk(k: string) {
  yield k;
  const tanpaAngka = k.replace(/2$/, "");
  const akhir = [tanpaAngka, ...["nya", "kan", "in", "an", "i"].filter((a) => tanpaAngka.endsWith(a) && tanpaAngka.length - a.length >= 4).map((a) => tanpaAngka.slice(0, -a.length))];
  for (const x of akhir) {
    yield x;
    for (const a of ["di", "ke", "ng"]) if (x.startsWith(a) && x.length - a.length >= 4) yield x.slice(a.length);
  }
}

/** Salah ketik ringan: satu huruf hilang, lebih, tertukar, atau berbeda (dua untuk kata panjang). Huruf pertama harus sama. */
function jarak(a: string, b: string, batas: number): number {
  if (a[0] !== b[0] || Math.abs(a.length - b.length) > batas) return Infinity;
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i ? (j ? 0 : i) : j)));
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}

type Indeks = { isi: { t: TopikLeo; judul: Set<string>; semua: Set<string> }[]; bobot: Map<string, number>; tidakDikenal: number };
const baku = (k: string) => BAKU.get(k) ?? k;

function buatIndeks(topik: TopikLeo[]): Indeks {
  const kata = (s: string) => pecah(s).filter((k) => !KATA_UMUM.has(k)).map(baku);
  const isi = topik.map((t) => {
    const judul = new Set(kata(t.cari ?? t.tanya));
    return { t, judul, semua: new Set([...judul, ...kata(t.kata)]) };
  });
  const jumlah = new Map<string, number>();
  // panduan pembetulan dipilih lewat saringan, jadi katanya dikenal tetapi tidak ikut mengubah bobot topik lain
  for (const x of isi) if (!PEMBETULAN.has(x.t.id)) for (const k of x.semua) jumlah.set(k, (jumlah.get(k) ?? 0) + 1);
  for (const x of isi) for (const k of x.semua) if (!jumlah.has(k)) jumlah.set(k, 1);
  // kata yang ada di sedikit topik lebih menentukan daripada "tambah" atau "barang"
  const bobot = new Map([...jumlah].map(([k, n]) => [k, Math.log(1 + isi.length / n)]));
  return { isi, bobot, tidakDikenal: Math.log(1 + isi.length / 3) };
}

const indeksDaftar = new WeakMap<TopikLeo[], Indeks>(), indeksTopik = new WeakMap<TopikLeo, Indeks>();
function indeks(topik: TopikLeo[]): Indeks {
  let x = indeksDaftar.get(topik);
  if (!x) {
    x = buatIndeks(topik);
    indeksDaftar.set(topik, x);
    for (const t of topik) indeksTopik.set(t, x);
  }
  return x;
}

/** Kata dalam bentuk baku. `null` = kata umum, `undefined` = tidak dikenal topik mana pun maupun daftar persamaan. */
function kenali(k: string, ix: Indeks): string | null | undefined {
  const dikenal = (x: string) => ix.bobot.has(baku(x)) || BAKU.has(x);
  if (KATA_UMUM.has(k)) return null;
  for (const b of bentuk(k)) {
    if (dikenal(b)) return baku(b);
    if (b !== k && KATA_UMUM.has(b)) return null;
  }
  if (k.length < 5) return undefined;
  const batas = k.length > 8 ? 2 : 1;
  let terdekat = batas + 1, ketemu: string | undefined;
  for (const calon of [...ix.bobot.keys(), ...BAKU.keys()]) {
    if (calon.length < 5) continue;
    const j = jarak(k, calon, batas);
    if (j < terdekat) [terdekat, ketemu] = [j, baku(calon)];
  }
  return ketemu;
}

/** Kata pertanyaan yang menentukan, dalam bentuk baku. `null` = tidak dikenal topik mana pun. */
function kataPenting(kata: string[], ix: Indeks): (string | null)[] {
  const hasil: (string | null)[] = [];
  for (const k of kata) {
    // "buat faktur" berarti membuat, "harga buat klien" berarti untuk
    if (k === "buat" && !hasil.length && ix.bobot.has("tambah")) {
      hasil.push("tambah");
      continue;
    }
    const b = kenali(k, ix);
    if (b === null || (b === undefined && k.length < 3)) continue;
    hasil.push(b !== undefined && (ix.bobot.has(b) || TINDAKAN.has(b)) ? b : null);
  }
  return [...new Set(hasil.filter((k) => k !== null)), ...hasil.filter((k) => k === null)];
}

const rapikan = (s: string) => s.toLocaleLowerCase("id-ID").replace(/[^a-z0-9]+/g, " ").trim();

/** Topik terurut dari yang paling cocok. `yakin` berlaku untuk urutan pertama, `pilihan` berarti daftarnya memang untuk dipilih. */
function peringkat(teks: string, ix: Indeks): { urut: TopikLeo[]; yakin: boolean; pilihan?: boolean; tertutup?: boolean } {
  const mentah = pecah(teks), semuaKata = kataPenting(mentah, ix);
  // di "faktur penjualan" kata penjualan hanya menandai sisinya, dan itu sudah dipakai oleh saringan
  const kata = semuaKata.includes("faktur") ? semuaKata.filter((k) => k !== "jual") : semuaKata;
  const bobot = (k: string | null) => (k === null ? ix.tidakDikenal : (ix.bobot.get(k) ?? ix.tidakDikenal));
  const total = kata.reduce((n, k) => n + bobot(k), 0);
  const uang = arahUang(mentah.map((asli) => ({ asli, baku: kenali(asli, ix) ?? asli })), (k) => KATA_UMUM.has(k));
  const mengubah = kata.includes("ubah") || kata.includes("hapus");
  const judulPersis = ix.isi.find((x) => rapikan(x.t.tanya) === rapikan(teks));
  if (judulPersis) return { urut: [judulPersis.t], yakin: true };
  const tanya = mentah.map((asli) => ({ asli, baku: kenali(asli, ix) ?? asli }));
  const gerbang = saringan(tanya, uang, (k) => KATA_UMUM.has(k));
  const urut = ix.isi
    .filter((x) => !(x.t.uang && arahBerlawanan(uang, x.t.uang)) && !gerbang.buang(x.t.id, sisiTopik(x.t)))
    .map((x) => {
      const kena = kata.filter((k): k is string => k !== null && x.semua.has(k)), jumlah = kena.reduce((n, k) => n + bobot(k), 0);
      const diJudul = kena.filter((k) => x.judul.has(k));
      return { t: x.t, cakupan: total ? jumlah / total : 0, skor: jumlah + 0.3 * diJudul.reduce((n, k) => n + bobot(k), 0) + (x.judul.size ? diJudul.length / x.judul.size : 0), kurang:
          kata.some((k) => k !== null && !x.semua.has(k) && (TINDAKAN.has(k) || (mengubah && BENDA.has(k)) || (uang.perlu && !!x.t.uang && (k === "dp" || k === "termin")))) ||
          (uang.perlu && !!uang.pihak && !!x.t.uang && !x.t.uang.pihak), bermakna: kena.some((k) => !KURANG_BERMAKNA.has(k)) };
    })
    .filter((x) => x.cakupan > 0)
    .sort((a, b) => Number(a.kurang) - Number(b.kurang) || b.skor - a.skor);
  const [satu, dua] = urut;
  const kedua = !dua || dua.kurang ? 0 : dua.skor / (satu?.skor || 1);
  // hampir semua katanya cocok, atau lebih dari separuh dan topik lain tertinggal jauh
  // topik yang mencatat uang hanya dijawab langsung bila arahnya jelas; mencetak atau menghapus tidak bergantung arah
  const mencetak = kata.some((k) => k === "cetak" || k === "unduh" || k === "pratinjau");
  const arahAman = !uang.perlu || mencetak || (satu?.t.uang ? !!uang.arah && (!uang.pihak || !!satu.t.uang.pihak) : kata.some((k) => k === "hapus" || k === "ubah" || k === "impor" || k === "unggah"));
  const yakin = !!satu && !satu.kurang && satu.bermakna && arahAman && ((satu.cakupan >= 0.7 && kedua < 0.95) || (satu.cakupan >= 0.55 && kedua < 0.6));
  // Uang yang berpindah dan dokumen yang dibetulkan hanya dijawab langsung bila jenis dokumen dan pihaknya disebut.
  const ada = (id: string) => ix.isi.find((x) => x.t.id === id);
  const jawab = gerbang.jawab ? ada(gerbang.jawab) : undefined;
  if (jawab) return { urut: [jawab.t], yakin: true };
  if (gerbang.pilihan && !(yakin && !satu.t.uang && !gerbang.wajib)) {
    const pilihan = [...new Set(gerbang.pilihan)].map((id) => ada(id)?.t).filter((t) => !!t);
    return { urut: pilihan.slice(0, 4), yakin: false, pilihan: pilihan.length > 0, tertutup: !pilihan.length && gerbang.pilihan.length > 0 && gerbang.pilihan.every((id) => PEMBETULAN.has(id)) };
  }
  const dekat = urut.filter((x) => x.cakupan >= 0.25 && x.skor > satu.skor * 0.6).slice(0, 4);
  return yakin ? { urut: [satu.t], yakin: true } : { urut: dekat.map((x) => x.t), yakin: false };
}

/**
 * true bila topik ini memang menjawab pertanyaannya. false bila sebagian besar katanya tidak dikenal, tindakannya
 * berbeda, atau ada topik lain yang sama kuat. Dalam keadaan itu Leo mengaku dan menawarkan yang terdekat.
 */
export function panduanTepat(teks: string, topik: TopikLeo): boolean {
  const { urut, yakin } = peringkat(teks, indeksTopik.get(topik) ?? buatIndeks([topik]));
  return yakin && urut[0] === topik;
}

/**
 * Satu topik bila yakin. Bila tidak, paling banyak empat topik terdekat untuk ditawarkan. Bila tidak ada yang dekat,
 * topik pencarian menu, supaya tidak menawarkan panduan yang tidak berhubungan.
 */
export function cariTopikLeo(teks: string, topik: TopikLeo[]): TopikLeo[] {
  if (!teks.trim()) return topik.slice(0, 6);
  const { urut, yakin } = peringkat(teks, indeks(topik));
  if (yakin) return [urut[0]];
  return urut.length ? urut : topik.filter((t) => t.id === "cari-dokumen");
}

/** Kalimat pembuka bila panduannya ada tetapi jenis dokumen atau pihaknya belum jelas. `null` bila panduannya memang belum ada. */
export function tawaranLeo(teks: string, topik: TopikLeo[]): string | null {
  return teks.trim() && peringkat(teks, indeks(topik)).pilihan ? "Supaya tidak salah catat, pilih dulu yang kamu maksud:" : null;
}

/** true bila yang ditanya adalah pembetulan dokumen, tetapi semua panduannya di luar hak penanya. */
export function pembetulanTertutup(teks: string, topik: TopikLeo[]): boolean {
  return !!teks.trim() && !!peringkat(teks, indeks(topik)).tertutup;
}
