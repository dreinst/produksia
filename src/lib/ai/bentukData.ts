/*
 * Daftar bentuk pertanyaan yang boleh dijawab dengan angka langsung.
 *
 * Satu bentuk adalah susunan kalimat utuh: jenis tanyanya, ukurannya, pembagiannya, tempat waktunya, dan nama yang boleh
 * menyaringnya. Kalimat diseragamkan dulu ("hutang" menjadi "utang", "paling gede" menjadi "terbesar"), waktu menjadi W,
 * perusahaan sendiri menjadi P, "kita" menjadi K, "semua perusahaan" menjadi S. Hasilnya harus cocok dengan satu pola dari
 * awal sampai akhir. Satu kata saja yang tidak punya tempat membuat kalimatnya tidak terurai, dan tidak ada angka langsung.
 *
 * Bentuk yang punya dua arti sama wajar menghasilkan dua isi; keduanya ditawarkan sebagai tombol.
 */
import type { NamaAlat, ParamAlat } from "@/lib/ai/alatData";
import type { Waktu } from "@/lib/ai/periodeData";

export type JenisNama = "klien" | "vendor" | "acara" | "barang" | "akun" | "rancangan";
export type Isi = Partial<Pick<ParamAlat, "status" | "basis" | "daftar" | "urut">> & {
  alat: NamaAlat; fokus: string; batas?: number; bagi?: "bulan" | "perusahaan"; banding?: "sebelumnya"; syarat?: "rugi" | "untung";
  /** jenis nama yang dicari; isi ini hanya berlaku bila namanya memang tercatat sebagai jenis itu */
  jenis?: JenisNama;
  /** kata cari tetap, misalnya "bank" */
  cari?: string;
  /** "tempo": waktunya rentang tanggal jatuh tempo, "mau": sama, mulai hari ini, "posisi": hanya keadaan satu tanggal */
  waktu?: "tempo" | "mau" | "posisi";
  /** arah hubungannya tidak tertulis, jadi hanya ditawarkan sebagai tombol */
  ragu?: true;
};
export type Terbaca = {
  id: string; isi: Isi[];
  /** nomor kata yang menjadi nama, awal dan akhirnya */
  nama?: [number, number];
  pemilik: "aktif" | "semua" | string;
  /** perusahaan yang disandingkan; "aktif" berarti yang sedang dibuka */
  antara?: string[];
  /** dijajarkan dengan "dan", tanpa selisih */
  jajar?: boolean;
  /** ukuran kedua, untuk "piutang dan utang" */
  kedua?: Isi; selisih?: boolean;
  sekarang: boolean; duaWaktu: boolean;
};

/* ---------- menyeragamkan kata ---------- */

const kamus = (o: Record<string, string>) => new Map(Object.entries(o).flatMap(([ke, dari]) => dari.split(" ").map((x) => [x, ke] as const)));
const SERAGAM = kamus({
  berapa: "brp brapa berapakah", laba: "untung keuntungan profit cuan menguntungkan surplus", rugi: "merugi kerugian boncos tekor defisit", omzet: "omset revenue", penjualan: "jualan", utang: "hutang ngutang berutang berhutang",
  klien: "client pelanggan customer costumer", vendor: "pemasok supplier suplier", acara: "proyek project event", barang: "item", stok: "stock persediaan", anggaran: "budget bujet budjet", faktur: "invoice", uang: "duit dana",
  biaya: "beban pengeluaran ongkos", pembelian: "belanja belanjaan belanjakan beli", pemasukan: "pendapatan", bayar: "bayarkan bayarin lunasi lunasin melunasi membayar transfer setor", dibayar: "dilunasi dibayarkan dilunasin terbayar", telat: "terlambat nunggak menunggak overdue",
  harus: "perlu mesti wajib kudu musti", yang: "yg", gak: "ga nggak enggak engga ngga tidak tdk gk", sudah: "udah udh telah dah", belum: "blm", siapa: "sapa", saja: "aja aj doang", kalau: "kalo klo", terus: "trus lalu nah", K: "kita kami kt",
  dibanding: "dibandingkan dibandingin vs versus ketimbang banding lawan", bandingkan: "bandingin bandingkan", selisih: "beda perbedaan", dengan: "dg dgn sama ama sm", dan: "serta", gimana: "bagaimana gmn", habis: "abis kepakai terpakai", akrual: "accrual",
  pt: "cv entitas", rekening: "rek", tiap: "per setiap", berjalan: "jalan berlangsung aktif", selesai: "kelar beres", rancangan: "rab", persetujuan: "approval", disetujui: "acc approve setujui", menunggu: "nunggu tunggu pending", sekarang: "skrg kini", untuk: "utk buat", ke: "kepada",
  lewat: "melewati liwat", akan: "bakal bakalan hampir segera", mau: "ingin pengen pengin", nyata: "aktual riil", perkiraan: "forecast prediksi proyeksi estimasi", tercapai: "dicapai capaian pencapaian", kekurangan: "kekurangan", rincian: "daftar list", nilai: "nominal", melebihi: "melampaui jebol over",
});
/** Ungkapan beberapa kata menjadi satu kata. Dijalankan berurutan sesudah kata tunggalnya seragam. */
const UNGKAPAN: [RegExp, string][] = ([
  ["saat ini", "sekarang"], ["masing masing", "tiap"], ["paling (?:besar|tinggi|banyak|gede)|tertinggi|terbanyak|tergede|maksimal", "terbesar"], ["paling (?:kecil|rendah|sedikit|dikit)|terendah|tersedikit|minimal", "terkecil"],
  ["(?:paling|ter) laba", "laba terbesar"], ["(?:paling|ter) rugi", "laba terkecil"], ["paling telat", "telat terbesar"], ["paling utang", "utang terbesar"], ["paling murah", "termurah"], ["paling mahal", "termahal"],
  ["(?:semua|seluruh) (?:perusahaan|pt|grup|group)(?: (?:digabung|gabungan))?|gabungan (?:semua |seluruh )?(?:perusahaan|pt)|(?:semua )?digabung(?: semua)?(?: (?:perusahaan|pt))?|gabungan|konsolidasi", "S"],
  ["(?:perusahaan|usaha|bisnis|pt) K", "K"], ["siapa saja", "siapa"], ["apa saja", "apa"], ["mana saja", "mana"], ["(?:di|pada|untuk|selama|sepanjang|dalam|periode) (?=W(?: |$))", ""], ["(?<=^|(?:^| )(?:di|punya|milik) )(?:perusahaan|pt) (?=P)", ""],
] as [string, string][]).map(([p, g]) => [new RegExp(`(?<=^| )(?:${p})(?= |$|(?<= )[A-Z])`, "g"), g]);
/** Kata yang tidak mengubah arti di mana pun letaknya. */
export const NETRAL: ReadonlySet<string> = new Set("tolong tlg dong donk deh sih ya yaa yah yak nih tuh loh lho lah kan coba mohon please pls makasih thanks permisi halo hallo hai hi hei".split(" "));
/** Panggilan dan sahutan yang juga bisa menjadi nama atau penilaian ("piutang Leo", "laba oke gak"), jadi hanya dilepas di awal atau di ujung kalimat. */
const PANGGILAN = new Set("leo mimin kak kakak oke ok".split(" ")), PELAKU = /^(?:utang|ngutang|piutang|bayar|dibayar|belum|sudah|masih|telat|harus|punya|laba|rugi|habis|jual)$/, UJUNG_TANYA = /^(?:berapa|gimana|siapa|apa|mana|W|sekarang|gak)$/;
/** "berapa rupiah": yang diminta uang, bukan banyaknya. */
const UANG = /^(?:rupiah|rp)$/;
/** Sapaan yang juga bisa berarti orang ("utang bos"), jadi hanya di awal sebelum ajakan atau di ujung sesudah "berapa". */
const SAPAAN = "(?:min|admin|bos|boss|pak|bu|bang|gan|mas|mbak)";
const PEMBUKA = new RegExp(`^(?:${SAPAAN} (?=(?:K |saya |aku |sy |gue )?(?:mau|minta|cek|lihat|info|bisa|kasih)(?: |$)))?(?:(?:K|saya|aku|sy|gue) )?(?:(?:mau|minta|bisa|butuh) )?(?:(?:kasih|beri) )?(?:(?:tahu|tau|lihat|liat|cek|ngecek|tampilkan|tunjukkan|sebutkan|hitung|hitungkan|info|informasi|tanya|nanya) )?(?:(?:K|aku|saya) )?(?=\\S)`);

type Tok = { k: string; a: number; z: number };
const gabungkan = (xs: Tok[], pola: RegExp, ganti: string): Tok[] => {
  const s = xs.map((t) => t.k).join(" "), awal: number[] = [];
  let n = 0;
  for (const t of xs) { awal.push(n); n += t.k.length + 1; }
  const hasil: Tok[] = [];
  let i = 0;
  for (const m of s.matchAll(pola)) {
    const isi = m[0].trimEnd();
    if (!isi) continue;
    const dari = awal.indexOf(m.index), banyak = isi.split(" ").length;
    if (dari < i) continue;
    hasil.push(...xs.slice(i, dari));
    if (ganti) for (const k of ganti.split(" ")) hasil.push({ k, a: xs[dari].a, z: xs[dari + banyak - 1].z });
    i = dari + banyak;
  }
  return [...hasil, ...xs.slice(i)];
};

/* ---------- potongan pola ---------- */

const Q = "(?:(?:ada |sudah |total |jumlah )?berapa(?: banyak| total)?|gimana|total)";
/** Hanya untuk angka yang memang bersisa: saldo, utang, piutang, stok. "Omzet tinggal berapa" bukan pertanyaan omzet. */
const QS = "(?:(?:ada |sudah |total |jumlah |masih |masih ada |tinggal |sisa )?berapa(?: banyak| total| lagi)?|gimana|total)", QT = "(?:(?:ada |total |jumlah )?berapa|gimana|total)", GAK = "(?:gak|atau gak|apa gak)";
/** Nama: sampai tujuh kata apa saja selain waktu dan perusahaan sendiri. Kebenarannya diperiksa ke basis data. */
const N = "(?<nama>(?![WPKS](?: |$))\\S+(?: (?![WPKS](?: |$))\\S+){0,6}?)";
const PEMILIK = "(?:(?:punya |milik |di |pada )?P|K di P|K yang di P|K|(?:di )?S)(?: saja)?", PEMILIK_HUB = "(?:(?:punya |milik |di )?P|K|(?:di )?S)(?: saja)?";
const T = "(?:W|sekarang)", TOT = "(?:(?:total|jumlah) )?(?:nilai |besar )?", AKRUAL = "(?:(?:secara |basis |versi )?akrual)", BESAR = "(?<urut>terbesar|terkecil)", APA = "(?:siapa|apa|mana)";

type Ukuran = { u: string; isi: Isi; /** boleh diberi keterangan akrual */ basis?: true; /** angka menurut orang lain, jadi perusahaan sendiri bisa menjadi lawannya */ hub?: true; persen?: true; /** tidak dipecah per bulan atau per perusahaan */ tunggal?: true };
const lr = (fokus: string, basis: "kas" | "akrual" = "kas"): Isi => ({ alat: "laba_rugi", fokus, basis });
/** Ukuran dasar. Bentuk di bawah menyusunnya dengan pemilik, waktu, pembagian, dan pembanding. */
const UKURAN: Record<string, Ukuran> = {
  laba: { u: "laba(?: bersih)?(?: usaha| perusahaan)?", isi: lr("laba"), basis: true },
  labaKas: { u: "laba (?:bersih )?(?:basis )?kas", isi: lr("laba") },
  labaKotor: { u: "laba kotor", isi: lr("laba_kotor") },
  margin: { u: "(?:persentase )?margin(?: laba)?(?: bersih)?", isi: lr("margin"), basis: true, persen: true },
  omzet: { u: "omzet(?: usaha| perusahaan)?", isi: lr("pendapatan", "akrual"), basis: true },
  penjualan: { u: "penjualan", isi: { alat: "penjualan", fokus: "total" }, basis: true },
  masuk: { u: "(?:pemasukan|(?:uang|kas) (?:yang )?masuk)", isi: lr("pemasukan"), basis: true },
  biaya: { u: "biaya", isi: lr("beban"), basis: true },
  keluar: { u: "(?:(?:uang|kas) (?:yang )?keluar|biaya kas)", isi: lr("beban") },
  saldo: { u: "(?:saldo(?: kas| uang)?(?: dan bank)?|saldo bank dan kas|(?:uang )?kas(?: dan bank)?|uang (?:di )?(?:bank dan kas|kas dan bank|bank dengan kas|kas dengan bank)|posisi kas)", isi: { alat: "saldo_kas", fokus: "saldo" } },
  bank: { u: "(?:(?:saldo |uang )(?:di )?(?:bank|rekening|rekening bank))", isi: { alat: "saldo_kas", fokus: "saldo", cari: "bank" } },
  tunai: { u: "(?:(?:saldo )?(?:uang |kas )?tunai(?: di kas)?)", isi: { alat: "saldo_kas", fokus: "saldo", cari: "kas" } },
  piutang: { u: "(?:sisa )?piutang(?: usaha)?(?: klien| (?:ke|dari|di) klien)?", isi: { alat: "piutang", fokus: "total" }, hub: true },
  utang: { u: "(?:sisa )?utang(?: usaha| dagang)?(?: vendor| (?:ke|di) vendor)?", isi: { alat: "utang", fokus: "total" }, hub: true },
  pembelian: { u: "pembelian(?: (?:ke |dari |di )?vendor)?", isi: { alat: "pembelian", fokus: "total" } },
  dibayar: { u: "(?:pembayaran|bayar|uang (?:yang )?(?:sudah )?dibayar|pelunasan) ke vendor", isi: { alat: "pembayaran", fokus: "ke_vendor" } },
  diterima: { u: "(?:(?:pembayaran|pelunasan|penerimaan|setoran|uang(?: yang)?(?: masuk| diterima| K terima)?)(?: masuk)? dari klien|penerimaan klien)", isi: { alat: "pembayaran", fokus: "dari_klien" } },
  nilaiStok: { u: "nilai (?:stok|barang)(?: barang)?(?: di gudang)?", isi: { alat: "stok", fokus: "nilai" } },
  arusKas: { u: "arus kas(?: bersih)?", isi: { alat: "arus_kas", fokus: "kenaikan" } },
  arusOperasi: { u: "arus kas (?:operasi|operasional)", isi: { alat: "arus_kas", fokus: "operasi" }, tunggal: true },
  arusInvestasi: { u: "arus kas investasi", isi: { alat: "arus_kas", fokus: "investasi" }, tunggal: true },
  arusPendanaan: { u: "arus kas pendanaan", isi: { alat: "arus_kas", fokus: "pendanaan" }, tunggal: true },
  kasAwal: { u: "(?:saldo )?kas awal", isi: { alat: "arus_kas", fokus: "kas_awal" }, tunggal: true },
  kasAkhir: { u: "(?:saldo )?kas akhir", isi: { alat: "arus_kas", fokus: "kas_akhir" }, tunggal: true },
};
UKURAN.masuk.isi = lr("pendapatan");

type Konteks = { m: RegExpMatchArray & { groups?: Record<string, string> }; s: string };
type Bentuk = { id: string; pola: RegExp; isi: Isi[] | ((x: Konteks) => Isi[]); antar?: boolean; kedua?: Isi; hub?: boolean; /** sengaja menawarkan utang dan piutang, jadi tidak disaring menurut arahnya */ duaArah?: true };
export const daftarBentuk: Bentuk[] = [];
const tambah = (id: string, pola: string | string[], isi: Bentuk["isi"], lain: Partial<Bentuk> = {}) => { for (const p of [pola].flat()) daftarBentuk.push({ id, pola: new RegExp(`^(?:${p})$`), isi, ...lain }); };
const urut = (x: Konteks): Isi["urut"] => (x.m.groups?.urut === "terkecil" ? "terkecil" : "terbesar");
const berbasis = (u: Ukuran, x: Konteks): Isi => (u.basis && /(?:^| )akrual(?: |$)/.test(x.s) && u.isi.alat === "laba_rugi" ? { ...u.isi, basis: "akrual" } : u.isi);

/** Kalimat satu angka: ukuran, dengan pemilik, waktu, dan "berapa" di tempat yang wajar. Paling banyak satu tiap macam. */
const satuAngka = (u: string, o: { hub?: boolean; basis?: boolean; tanya?: string; ekor?: string; depan?: string; q?: string } = {}) => {
  const milik = o.hub ? PEMILIK_HUB : PEMILIK, b = o.basis ? `(?: ${AKRUAL})?` : "", kata = o.q ?? (o.hub ? QS : Q), q = o.tanya ? `(?:${o.tanya}|${kata})` : kata, e = o.ekor ? ` ${o.ekor}` : "";
  return `(?:${T} )?(?:${q} )?(?:(?:${o.depan ?? (o.hub ? "K|S" : "P|K|S")}) )?(?:${T} )?${u}${b}(?: ${milik})?${e}(?: ${T})?(?: ${milik})?${b}(?: ${q})?(?: ${T})?${b}`;
};

for (const [nama, u] of Object.entries(UKURAN)) {
  const b = u.basis ? `(?: ${AKRUAL})?` : "", o = { hub: u.hub, basis: u.basis, tanya: u.persen ? "berapa persen" : undefined, q: u.isi.alat === "saldo_kas" ? QS : undefined }, milik = u.hub ? PEMILIK_HUB : PEMILIK;
  tambah(`${nama}: berapa`, satuAngka(`${u.persen ? "" : TOT}${u.u}`, o), (x) => [berbasis(u, x)], { hub: u.hub });
  if (u.tunggal) continue;
  const inti = `${u.u}${b}`;
  // dua waktu
  const banding = "(?:dibanding|dibanding dengan|dan|dengan|atau)", arah = "(?:naik|turun)(?: (?:atau|apa) (?:naik|turun))?";
  tambah(`${nama}: dua waktu`, [
    `(?:(?:bandingkan|selisih) )?(?:(?:P|K|S) )?${inti}(?: ${milik})? W(?: ${banding} W)+(?: ${Q})?`, `(?:(?:bandingkan|selisih) )?${inti} W ${milik}(?: ${banding} W)+(?: ${Q})?`, `(?:bandingkan |selisih )?${inti}(?: ${milik})? W ${banding} ${inti} W`,
    `(?:${arah} )?${inti}(?: ${milik})?(?: W)? ${arah}(?: berapa| gak)? (?:(?:dari|dibanding) )?W(?: ke W)?`, `${arah} ${inti}(?: ${milik})? W (?:dibanding|dan|dari) W`,
  ], (x) => [berbasis(u, x)], { hub: u.hub });
  tambah(`${nama}: naik atau turun`, [`${inti}(?: ${milik})? W ${arah}(?: berapa| gak)?`, `W ${inti}(?: ${milik})? ${arah}(?: berapa| gak)?`], (x) => [{ ...berbasis(u, x), banding: "sebelumnya" }], { hub: u.hub });
  // per bulan dan per perusahaan
  const bagi = (bg: "bulan" | "perusahaan", e: string, siapaMilik: string) => {
    tambah(`${nama}: per ${bg}`, [`${TOT}${inti}${siapaMilik} tiap ${e}(?: W)?(?: ${Q})?`, `${TOT}${inti}${siapaMilik}(?: W)? tiap ${e}(?: ${Q})?`], (x) => [{ ...berbasis(u, x), bagi: bg }], { hub: u.hub });
    tambah(`${nama}: ${bg} terbesar atau terkecil`, [
      `(?:W )?${e} ${APA}(?: yang)? ${inti}${siapaMilik}(?: yang)? ${BESAR}${siapaMilik}(?: W)?${b}`, `(?:W )?${inti}${siapaMilik}(?: yang)? ${BESAR}(?: W)?(?: (?:ada )?di)? ${e} ${APA}(?: W)?`, `${inti}${siapaMilik}(?: tiap ${e})?(?: W)?(?: tiap ${e})? ${e} (?:mana|apa)(?: yang)? ${BESAR}`, `${inti}${siapaMilik}(?: tiap ${e}(?: W)?| W tiap ${e}) mana(?: yang)? ${BESAR}`,
      `(?:W )?${e}(?: (?:dengan|yang))? ${inti}(?: yang)? ${BESAR}(?: W)?(?: (?:${APA}))?`,
    ], (x) => [{ ...berbasis(u, x), bagi: bg, urut: urut(x) }], { hub: u.hub });
  };
  // stok hanya punya keadaan sekarang, jadi "nilai stok per bulan" tidak bisa dijawab
  if (!/^(bank|tunai|nilaiStok)$/.test(nama)) bagi("bulan", "bulan", `(?: ${milik})?`);
  bagi("perusahaan", "(?:perusahaan|pt)", "(?: K)?");
  // dua perusahaan. Untuk utang dan piutang hanya dengan kata banding, karena "utang kita dan SMARA" bisa berarti utang di antara keduanya
  const X = "(?:di |punya |milik )?[KP]", w = "(?: W)?";
  tambah(`${nama}: dua perusahaan`, [
    `(?:W )?${inti} ${X}${w} dibanding(?: dengan| ${inti})? ${X}(?: (?:dan|dengan) ${X})*${w}(?: (?:gimana|berapa))?`, ...(u.hub ? [] : [`${inti}${w} dibanding P${w}(?: (?:gimana|berapa))?`]), `(?:W )?dibanding ${X} ${inti} ${X}${w}(?: gimana)?`, `(?:bandingkan|selisih) ${inti}${w} ${X} (?:dan|dengan) (?:${inti} )?${X}${w}(?: berapa)?`, `(?:bandingkan|selisih) ${inti} ${X}${w} (?:dan|dengan) ${X}(?: berapa)?`,
    ...(u.hub ? [] : [`(?:W )?${inti} ${X} lebih (?:besar|kecil) dari ${X}${w}(?: gak| berapa)?`, `(?:W )?${inti} ${X}(?:(?: ${X})* (?:dan|atau) ${X})${w}(?: berapa)?`]), `(?:W )?(?:mana yang )?${inti}(?: yang)? terbesar(?: mana)? [KP] (?:atau|dan|dengan) [KP]${w}`,
  ], (x) => [berbasis(u, x)], { antar: true });
}
const DUA: [string, string, Isi, Isi][] = [["piutang", "utang", UKURAN.piutang.isi, UKURAN.utang.isi], ["saldo", "utang", UKURAN.saldo.isi, UKURAN.utang.isi], ["saldo", "piutang", UKURAN.saldo.isi, UKURAN.piutang.isi], ["omzet", "biaya", lr("pendapatan", "akrual"), lr("beban", "akrual")], ["omzet", "laba", lr("pendapatan", "akrual"), lr("laba", "akrual")], ["masuk", "keluar", lr("pendapatan"), lr("beban")]];
for (const [a, b, x, y] of DUA) for (const [p, r, i, j] of [[a, b, x, y], [b, a, y, x]] as const) tambah(`${p} dan ${r}`, `(?:${T} )?(?:bandingkan |total |jumlah )?${UKURAN[p].u}(?: K| P)? (?:dan|dibanding|dengan) ${UKURAN[r].u}(?: K| P)?(?: ${T})?(?: berapa)?`, [i], { kedua: j });

// laba yang ditanya sebagai untung atau rugi
tambah("laba: untung atau rugi", [satuAngka(`(?:sudah )?(?:laba|rugi)(?: bersih)? (?:atau|apa) (?:laba|rugi)`, { basis: true }), satuAngka(`(?:sudah )?(?:laba|rugi)(?: bersih)? ${GAK}`), satuAngka("(?:sudah )?rugi", { basis: true }), satuAngka(`(?:sudah )?(?:laba|rugi)`, { ekor: GAK })], (x) => [berbasis(UKURAN.laba, x)]);
tambah("laba: perusahaan paling untung atau rugi", [`(?:W )?(?:perusahaan|pt) ${APA}(?: yang)? laba ${BESAR}(?: W)?(?: ${AKRUAL})?`], (x) => [{ ...berbasis(UKURAN.laba, x), bagi: "perusahaan", urut: urut(x) }]);
tambah("laba: bulan yang rugi", [`bulan ${APA}(?: K| P)?(?: yang)?(?: K| P)? (?<syarat>rugi|laba)(?: K| P)?(?: W)?(?: ${AKRUAL})?`], (x) => [{ ...berbasis(UKURAN.laba, x), bagi: "bulan", syarat: x.m.groups?.syarat === "rugi" ? "rugi" : "untung" }]);
tambah("laba: perusahaan yang rugi", [`(?:perusahaan|pt) ${APA}(?: yang)? (?<syarat>rugi|laba)(?: W)?(?: ${AKRUAL})?`], (x) => [{ ...berbasis(UKURAN.laba, x), bagi: "perusahaan", syarat: x.m.groups?.syarat === "rugi" ? "rugi" : "untung" }]);
tambah("kas: naik atau turun", [satuAngka("kas (?:naik|turun)(?: (?:atau|apa) (?:naik|turun))?"), satuAngka("(?:kenaikan|penurunan|perubahan) kas(?: bersih)?")], [UKURAN.arusKas.isi]);
tambah("pemasukan atau pengeluaran: rincian", [`(?:W )?(?:biaya|uang keluar)(?: ${PEMILIK})?(?: yang)? ${BESAR}(?: ${PEMILIK})?(?: W)?(?: (?:untuk )?apa)?(?: W)?(?: ${AKRUAL})?`, `(?:W )?biaya (?:apa|mana)(?: yang)? ${BESAR}(?: W)?`, `(?:rincian )?(?:biaya|uang keluar)(?: ${PEMILIK})?(?: W)?(?: tiap (?:akun|jenis|kategori|pos)| (?:untuk )?apa)(?: W)?`, `rincian (?:biaya|uang keluar)(?: ${PEMILIK})?(?: W)?`, `biaya akrual ${BESAR}(?: W)?(?: apa)?`],
  (x) => [{ ...berbasis(UKURAN.biaya, x), daftar: true, urut: urut(x) }]);
tambah("saldo: tiap rekening", [`(?:${T} )?(?:rincian )?saldo(?: kas| uang)?(?: ${PEMILIK})?(?: di)? (?:tiap|semua) (?:rekening|akun|bank)(?: bank| kas| kas dan bank)?(?: ${PEMILIK})?(?: ${T})?(?: ${Q})?`, `rincian saldo(?: kas| bank| rekening| kas dan bank)?(?: ${PEMILIK})?(?: ${T})?`, `(?:isi|saldo) rekening tiap (?:bank|akun)(?: ${Q})?`], [{ alat: "saldo_kas", fokus: "saldo", daftar: true, batas: 12 }]);

/* ---------- utang, piutang, dan jatuh temponya ---------- */

const TEMPO_LEWAT = "(?:yang )?(?:(?:sudah )?lewat (?:tanggal )?(?:jatuh )?tempo|sudah jatuh tempo|(?:sudah )?telat(?: (?:bayar|dibayar))?)", TEMPO_BELUM = "(?:yang )?(?:(?:masih )?belum (?:lewat )?jatuh tempo|jatuh tempo (?:masih )?(?:lama|nanti|jauh))", TEMPO_AKAN = "(?:yang )?(?:akan|mau) jatuh tempo", TEMPO_PADA = "(?:yang )?jatuh tempo", HARUS = "(?:yang )?(?:masih )?harus (?:K )?(?:dibayar|bayar)(?: K)?";
const KE_KITA = "(?:ke|dengan) K";
const HUB: { alat: "piutang" | "utang"; jenis: JenisNama; benda: string[]; bernama: string[] }[] = [
  { alat: "piutang", jenis: "klien", benda: [`(?:sisa )?piutang(?: usaha)?(?: K)?(?: klien| (?:ke|dari|di) klien)?`, `tagihan(?: K)? (?:ke |dari )?klien`, `(?:klien (?:masih )?(?:punya )?utang|utang klien)(?: ${KE_KITA})?`, `utang (?:orang )?ke K`, `(?:yang )?belum dibayar klien`],
    bernama: [`(?:sisa )?piutang(?: usaha)?(?: ${PEMILIK_HUB})? (?:(?:ke|dari|di|dengan|pada) )?(?:klien )?${N}`, `tagihan(?: K)? (?:ke|klien|ke klien) ${N}`, `utang (?:klien )?${N} ${KE_KITA}`, `${N} (?:masih )?(?:punya )?utang ${KE_KITA}`, `${N} (?:masih )?belum bayar K`] },
  { alat: "utang", jenis: "vendor", benda: [`(?:sisa )?utang(?: usaha| dagang)?(?: K)?(?: vendor| (?:ke|di) vendor)?`, `tagihan (?:dari |ke )?vendor`, `K (?:masih )?(?:punya )?utang(?: ke vendor)?`],
    bernama: [`(?:sisa )?utang(?: ${PEMILIK_HUB})? (?:(?:ke|di|dengan|pada) (?:vendor )?|vendor )${N}`, `(?:sisa )?utang K ${N}`, `tagihan (?:dari|vendor|dari vendor) ${N}`, `K (?:masih )?(?:punya )?utang (?:ke|dengan) (?:vendor )?${N}`] },
];
for (const h of HUB) {
  const o = { hub: true, depan: "S" }, bersih: Isi = { alat: h.alat, fokus: "total" }, harus = h.alat === "piutang" ? `${HARUS} klien|(?:yang )?harus dibayar` : `${HARUS}(?: ke vendor)?`;
  const susun = (benda: string, dasar: Isi) => {
    const kalimat = (ekor: string) => satuAngka(`${TOT}${benda}`, { ...o, ekor });
    tambah(`${h.alat}: lewat jatuh tempo`, [kalimat(TEMPO_LEWAT), kalimat("(?:yang )?jatuh tempo sekarang")], [{ ...dasar, fokus: "jatuh_tempo", waktu: "posisi" }], { hub: true });
    tambah(`${h.alat}: belum jatuh tempo`, kalimat(TEMPO_BELUM), [{ ...dasar, fokus: "belum_jatuh_tempo", waktu: "posisi" }], { hub: true });
    tambah(`${h.alat}: akan jatuh tempo`, kalimat(TEMPO_AKAN), [{ ...dasar, fokus: "akan_jatuh_tempo", waktu: "mau" }], { hub: true });
    tambah(`${h.alat}: jatuh tempo pada satu waktu`, [`(?:${QS} )?${TOT}${benda}(?: ${PEMILIK_HUB})? (?:${TEMPO_PADA}|${harus}) W(?: ${PEMILIK_HUB})?(?: ${QS})?`, `W (?:${QS} )?${TOT}${benda} (?:${TEMPO_PADA}|${harus})(?: ${QS})?`, `(?:${QS} )?${TOT}${benda} W (?:yang )?harus dibayar(?: ${QS})?`], [{ ...dasar, fokus: "akan_jatuh_tempo", waktu: "tempo" }], { hub: true });
    // tanpa waktu, "yang jatuh tempo" bisa yang sudah lewat, bisa yang akan datang
    tambah(`${h.alat}: jatuh tempo tanpa waktu`, `(?:${QS} )?${TOT}${benda}(?: ${PEMILIK_HUB})? ${TEMPO_PADA}(?: ${PEMILIK_HUB})?(?: ${QS})?`, [{ ...dasar, fokus: "jatuh_tempo", waktu: "posisi" }, { ...dasar, fokus: "akan_jatuh_tempo", waktu: "mau" }], { hub: true });
    tambah(`${h.alat}: harus dibayar`, `(?:${QS} )?${TOT}${benda}(?: ${PEMILIK_HUB})? (?:${harus}|(?:yang )?(?:masih )?belum (?:K )?(?:dibayar|bayar|lunas))(?: ${QS})?`, [dasar], { hub: true });
  };
  for (const b of h.benda) { susun(b, bersih); tambah(`${h.alat}: berapa`, satuAngka(`${TOT}${b}`, o), [bersih], { hub: true }); }
  for (const b of h.bernama) {
    const isi: Isi = { ...bersih, jenis: h.jenis };
    susun(`${b}(?: saja)?`, isi);
    tambah(`${h.alat}: satu ${h.jenis}`, `(?:${T} )?(?:${QS} )?${TOT}${b}(?: saja)?(?: ${T})?(?: (?:di )?P)?(?: ${QS})?(?: ${T})?`, /^\(\?:sisa \)\?piutang/.test(b) ? [isi, { alat: "proyek", fokus: "piutang", jenis: "acara" }] : [isi], { hub: true });
  }
}
tambah("utang: harus dibayar pada satu waktu", [`(?:${Q} )?(?:total )?(?:yang )?(?:masih )?(?:harus K bayar|K harus bayar|harus dibayar K)(?: ke vendor)? W(?: ${Q})?`, `W K harus bayar(?: ke vendor)?(?: ${Q})?`], [{ alat: "utang", fokus: "akan_jatuh_tempo", waktu: "tempo" }], { hub: true });
tambah("utang: harus dibayar", [`(?:${Q} )?(?:yang )?(?:masih )?(?:harus K bayar|K harus bayar)(?: ke vendor)?(?: ${Q})?`], [{ alat: "utang", fokus: "total" }], { hub: true });
tambah("utang: yang belum kita bayar", [`(?:${Q} )?(?:yang )?(?:masih )?(?:belum K bayar|K belum bayar|belum dibayar K)(?: ke vendor)?(?: sekarang)?(?: ${Q})?`], [{ alat: "utang", fokus: "total" }], { hub: true });
tambah("utang: kita utang ke satu vendor", [`K (?:masih )?(?:punya )?utang ${Q} (?:ke|dengan) (?:vendor )?${N}`, `K (?:masih )?(?:punya )?utang (?:(?:ke|dengan) )?(?:vendor )?${N} ${Q}`], [{ alat: "utang", fokus: "total", jenis: "vendor" }], { hub: true });
tambah("piutang: harus dibayar klien pada satu waktu", [`(?:${Q} )?(?:yang )?harus dibayar klien W(?: ${Q})?`], [{ alat: "piutang", fokus: "akan_jatuh_tempo", waktu: "tempo" }], { hub: true });
// "utang Kala Cemara": bisa utang kita ke sana, bisa utangnya ke kita
tambah("utang: arah tidak ditulis", `(?:${Q} )?(?:sisa )?utang ${N}(?: ${Q})?`, [{ alat: "utang", fokus: "total", jenis: "vendor" }, { alat: "piutang", fokus: "total", jenis: "klien", ragu: true }], { hub: true });
tambah("utang: satu vendor belum dibayar", [`${N} (?:masih )?(?:harus|belum) (?:K )?(?:dibayar|bayar)(?: ${Q})?`], [{ alat: "utang", fokus: "total", jenis: "vendor" }], { hub: true });
tambah("tagihan: tanpa arah", satuAngka(`${TOT}tagihan`, { hub: true }), [{ alat: "piutang", fokus: "total" }, { alat: "utang", fokus: "total" }], { hub: true });
const DARI_PT = "(?: (?:punya |milik )?P)?", ADA_BERAPA = "ada berapa(?: banyak)?";
const BANYAK = "(?:(?:ada )?berapa(?: banyak)?|jumlah|banyak|total)", BELUM = "(?: yang)?(?: masih)? belum", UJUNG = `(?: ${PEMILIK_HUB})?(?: ${T})?(?: berapa)?`;
tambah("piutang: banyaknya faktur", [`${BANYAK} faktur (?:penjualan|klien)${BELUM} (?:lunas|dibayar|bayar)(?: klien)?${UJUNG}`, `${BANYAK} faktur${BELUM} (?:dibayar|dilunasi) klien${UJUNG}`, `${BANYAK} tagihan (?:ke )?klien${BELUM} (?:lunas|dibayar)${UJUNG}`], [{ alat: "piutang", fokus: "jumlah_faktur" }], { hub: true });
tambah("piutang: banyaknya klien", [`${BANYAK} klien${DARI_PT}(?: yang)?(?: masih)? (?:(?:punya )?utang|belum bayar|belum lunas)(?: ${KE_KITA})?${UJUNG}`, `klien(?: yang)?(?: masih)? (?:utang|belum bayar|belum lunas)(?: ${KE_KITA}| K)? ${ADA_BERAPA}`], [{ alat: "piutang", fokus: "jumlah_pihak" }], { hub: true });
export const UTANG_KE_VENDOR = "utang: perusahaan sendiri ke satu vendor";
tambah(UTANG_KE_VENDOR, [`(?:${QS} )?(?:sisa |total )?utang P (?:ke|di|dengan|pada) (?:vendor )?${N}(?: ${QS})?`, `P (?:masih )?(?:punya )?utang(?: ${QS})? (?:ke|dengan) (?:vendor )?${N}(?: ${QS})?`], [{ alat: "utang", fokus: "total", jenis: "vendor" }], { hub: true });
tambah("piutang: banyaknya klien yang telat", [`${BANYAK} klien${DARI_PT}(?: yang)?(?: sudah| masih)? (?:telat(?: bayar)?|lewat jatuh tempo)(?: ${KE_KITA}| K)?${UJUNG}`, `klien(?: yang)?(?: sudah| masih)? (?:telat(?: bayar)?|lewat jatuh tempo)(?: ${KE_KITA}| K)? ${ADA_BERAPA}`], [{ alat: "piutang", fokus: "jumlah_telat" }], { hub: true });
tambah("utang: banyaknya vendor yang telat", [`${BANYAK} vendor${DARI_PT}(?: yang)?(?: sudah| masih)? telat (?:K bayar|dibayar)(?: K)?${UJUNG}`], [{ alat: "utang", fokus: "jumlah_telat" }], { hub: true });
tambah("utang: banyaknya faktur", [`${BANYAK} (?:tagihan (?:dari )?vendor|faktur (?:vendor|pembelian))${BELUM} (?:lunas|dibayar|K bayar|dibayar K)${UJUNG}`, `${BANYAK} (?:faktur|tagihan)${BELUM} (?:K bayar|dibayar K)${UJUNG}`], [{ alat: "utang", fokus: "jumlah_faktur" }], { hub: true });
tambah("utang: banyaknya vendor", [`${BANYAK} vendor${DARI_PT}${BELUM} (?:lunas|dibayar|K bayar|dibayar K)${UJUNG}`, `${BANYAK} vendor(?: yang)?(?: masih)? harus K bayar`, `vendor${BELUM} (?:dibayar|lunas|K bayar) ${ADA_BERAPA}`], [{ alat: "utang", fokus: "jumlah_pihak" }], { hub: true });
// "faktur belum lunas" tanpa menyebut penjualan atau pembelian: dua arah sama wajarnya
tambah("faktur belum lunas: arah tidak ditulis", [`${BANYAK} faktur${BELUM} (?:lunas|dibayar)${UJUNG}`, `faktur${BELUM} (?:lunas|dibayar)(?: ${PEMILIK_HUB})? (?:ada )?berapa`], [{ alat: "piutang", fokus: "jumlah_faktur" }, { alat: "utang", fokus: "jumlah_faktur" }], { hub: true });

/* ---------- daftar per nama, terbesar dan terkecil ---------- */

type Rinci = { e: string; m: string; isi: Isi; /** arti kedua yang sama wajarnya */ lain?: Isi; hub?: true; /** susunan tanpa menyebut klien, vendor, atau acaranya; hanya bila ukurannya sendiri sudah menunjuk ke sana */ tanpaE?: [string, string]; alias?: string[] };
const RINCI: Record<string, Rinci> = {
  "piutang per klien": { e: "klien", m: "(?:piutang|utang|tagihan)", tanpaE: ["piutang", "(?:siapa|mana)"], isi: { alat: "piutang", fokus: "total" }, hub: true, alias: [
    `siapa(?: klien)?(?: yang)?(?: masih)?(?: punya)? (?:utang|belum bayar|belum lunas)(?: ${KE_KITA})?(?: ${BESAR})?`, `siapa(?: klien)?(?: yang)?(?: masih)? belum bayar K(?: ${BESAR})?`, `siapa(?: klien)?(?: yang)? ${BESAR} (?:utang|belum bayar)(?: ${KE_KITA})?`, `siapa(?: klien)?(?: yang)? utang ${BESAR} ${KE_KITA}`, `klien(?: mana)?(?: yang)?(?: masih)? (?:utang|belum lunas|ngutang K)(?: ${KE_KITA})?(?: siapa)?`, `klien(?: mana)?(?: yang)? (?:ngutang K ${BESAR}|${BESAR} ngutang K)`, `klien(?: mana)?(?: yang)?(?: masih)? belum bayar(?: ${KE_KITA}| K)?(?: siapa)?`, `klien(?: mana)?(?: yang)? ${BESAR} (?:utang|piutang)(?: ${KE_KITA})?(?: siapa)?`,
    `klien(?: mana)?(?: yang)? utang ${BESAR}(?: ${KE_KITA})(?: siapa)?`, `utang ${KE_KITA} ${BESAR} siapa`] },
  "piutang lewat tempo per klien": { e: "klien", m: "(?:piutang|utang|tagihan) (?:yang )?(?:telat|lewat jatuh tempo)", tanpaE: ["piutang (?:yang )?(?:telat|lewat jatuh tempo)", "siapa"], isi: { alat: "piutang", fokus: "jatuh_tempo", waktu: "posisi" }, hub: true, alias: [`(?:siapa|klien(?: mana| siapa)?)(?: yang)?(?: ${BESAR})? telat(?: bayar)?(?: ${KE_KITA}| K)?(?: siapa)?`, `(?:siapa(?: klien)? )?yang telat (?<urut2>terbesar)(?: siapa)?`, `siapa yang telat bayar K`, `yang ${BESAR} telat(?: siapa)?`] },
  "utang per vendor": { e: "vendor", m: "(?:utang|tagihan)(?: K)?", isi: { alat: "utang", fokus: "total" }, hub: true, alias: [
    `K(?: masih)?(?: punya)? utang(?: ${BESAR})? ke (?:siapa|vendor (?:mana|siapa|apa))`, `K(?: masih)?(?: punya)? utang ke (?:siapa|vendor (?:mana|siapa|apa)) ${BESAR}`, `K(?: yang)? ${BESAR}(?: punya)? utang ke (?:siapa|vendor (?:mana|siapa|apa))`, `vendor(?: mana| siapa)?(?: yang)?(?: masih)? (?:belum|harus) (?:K bayar|dibayar)(?: K)?(?: (?:siapa|${BESAR}))?`, `siapa(?: vendor)?(?: yang)?(?: masih)? (?:(?:belum|harus) K bayar|belum dibayar(?: K)?|harus dibayar K)`, `(?:siapa|vendor (?:mana|siapa)) (?:yang )?utang ${BESAR} K`, `(?:siapa|vendor (?:mana|siapa)) (?:yang )?${BESAR} utang K`, `vendor (?:mana|siapa) (?:yang )?utang K ${BESAR}`, `utang(?: ${BESAR} K| K ${BESAR}) siapa`, `utang(?: K)? ke (?:vendor )?(?:siapa|mana)(?: yang)? ${BESAR}`, `utang(?: K)?(?: yang)? ${BESAR} ke (?:vendor )?(?:siapa|mana)`] },
  "omzet per klien": { e: "klien", m: "(?:omzet|penjualan)", tanpaE: ["penjualan", "siapa"], isi: { alat: "penjualan", fokus: "total" }, alias: [`klien ${BESAR}(?: ${PEMILIK})?(?: W)?(?: siapa)?`, `siapa klien ${BESAR}(?: ${PEMILIK})?(?: W)?`, `W klien ${BESAR}(?: siapa)?`] },
  "pembelian per vendor": { e: "vendor", m: "(?:pembelian|K pembelian)", tanpaE: ["pembelian", "siapa"], isi: { alat: "pembelian", fokus: "total" }, alias: [`vendor(?: yang)? ${BESAR} K pembelian(?: W)?(?: siapa)?`] },
  "pembayaran per vendor": { e: "vendor", m: "(?:pembayaran|dibayar)", isi: { alat: "pembayaran", fokus: "ke_vendor" } },
  "laba per acara": { e: "acara", m: "laba(?: bersih)?", isi: { alat: "laba_proyek", fokus: "laba" }, alias: [`acara(?: ${APA})?(?: ${PEMILIK})?(?: yang)?(?: ${PEMILIK})? laba ${BESAR}(?: ${PEMILIK})?(?: W)?(?: ${APA})?`] },
  "margin per acara": { e: "acara", m: "margin(?: persen)?", isi: { alat: "proyek", fokus: "margin_persen" }, lain: { alat: "laba_proyek", fokus: "margin_persen" } },
  "omzet per acara": { e: "acara", m: "(?:omzet|penjualan|pemasukan)", isi: { alat: "laba_proyek", fokus: "pendapatan" } },
  "kontrak per acara": { e: "acara", m: "(?:nilai )?kontrak", isi: { alat: "proyek", fokus: "kontrak" } },
  "anggaran per acara": { e: "acara", m: "anggaran(?: biaya)?", isi: { alat: "proyek", fokus: "anggaran" } },
  "biaya per acara": { e: "acara", m: "biaya(?: nyata)?", isi: { alat: "proyek", fokus: "aktual" } },
  "stok per barang": { e: "barang", m: "(?:jumlah )?stok", tanpaE: ["stok", "(?:apa|mana)"], isi: { alat: "stok", fokus: "jumlah" } },
  "nilai stok per barang": { e: "barang", m: "nilai stok", tanpaE: ["nilai stok", "(?:apa|mana)"], isi: { alat: "stok", fokus: "nilai" } },
};
for (const [id, r] of Object.entries(RINCI)) {
  const milik = `(?: ${r.hub ? PEMILIK_HUB : PEMILIK})?`, t = `(?: ${T})?`, isi = (x: Konteks): Isi[] => { const n = Number(x.m.groups?.banyak ?? 0); return [r.isi, r.lain].flatMap((y) => (y ? [{ ...y, daftar: true, urut: urut(x), ...(n ? { batas: n } : {}) }] : [])); }, banyak = "(?:(?<banyak>[1-9]|1[0-2]) )?";
  tambah(id, [
    `(?:${T} )?(?:siapa |apa )?${banyak}${r.e}${milik}(?: ${APA})?(?: yang| dengan)?${milik} ${r.m}(?: yang)? ${BESAR}${milik}${t}(?: ${APA})?`, `(?:${T} )?${r.m}${milik}(?: yang)? ${BESAR}(?: (?:dari|ke|di))? ${r.e}${milik}${t} ${APA}${t}`, `${r.m}(?: (?:dari|ke|di))? ${r.e} ${APA}(?: yang)? ${BESAR}${milik}${t}`,
    ...(r.tanpaE ? [`(?:${T} )?${r.tanpaE[0]}${milik}(?: yang)? ${BESAR}(?: (?:dari|di))?${milik}${t} ${r.tanpaE[1]}${t}`, `${r.tanpaE[0]}(?: (?:dari|di))? ${r.tanpaE[1]}(?: yang)? ${BESAR}${milik}${t}`] : []),
    `(?:rincian )?${TOT}${r.m}${milik} tiap ${r.e}${milik}${t}(?: ${APA}(?: yang)? ${BESAR})?`, `(?:rincian )?${TOT}${r.m}${milik}${t} tiap ${r.e}(?: ${APA}(?: yang)? ${BESAR})?`, `top ${banyak}${r.e} ${r.m}${milik}${t}`, ...(r.alias ?? []).map((a) => `${a}(?:${milik})${/W/.test(a) ? "" : t}`),
  ], isi, { hub: r.hub });
}

// "siapa utang kita": bisa yang berutang ke kita, bisa yang kita utangi; begitu juga "utang terbesar siapa"
for (const [ekor, pola] of [["", [`siapa(?: yang)?(?: masih)?(?: punya)? (?:utang|ngutang) K`, `utang siapa`]], [` ${BESAR}`, [`siapa(?: yang)? (?:utang|ngutang) K ${BESAR}`, `siapa(?: yang)? ${BESAR} ngutang K`, `utang ${BESAR} siapa`, `utang siapa(?: yang)? ${BESAR}`]]] as const)
  tambah(`utang per nama: arah tidak ditulis${ekor && ", terbesar"}`, pola.map((p) => `${p}(?: P)?(?: ${T})?`), (x) => [{ alat: "piutang", fokus: "total", daftar: true, urut: urut(x) }, { alat: "utang", fokus: "total", daftar: true, urut: urut(x) }], { hub: true, duaArah: true });

/* ---------- acara ---------- */

const A = "(?:acara )?", acara = (fokus: string, alat: NamaAlat = "proyek"): Isi => ({ alat, fokus, jenis: "acara" }), semuaAcara = (fokus: string, alat: NamaAlat = "proyek"): Isi => ({ alat, fokus });
/** Satu acara: "<ukuran> acara X" dan "X <ukuran>". */
const satuAcara = (id: string, u: string, isi: Isi[], belakang = u) => tambah(id, [`(?:W )?(?:${Q} )?${TOT}${u} (?:dari |untuk )?${A}${N}(?: saja)?(?: W)?(?: berapa(?: persen)?)?`, `${A}${N} (?:${belakang})(?: W)?(?: berapa(?: persen)?)?`], isi);
satuAcara("acara: laba", "(?:laba|rugi)(?: bersih)?", [acara("laba", "laba_proyek")], `(?:laba|rugi)(?: bersih)?(?: ${GAK}| (?:atau|apa) (?:laba|rugi))?`);
satuAcara("acara: laba akrual", "laba(?: bersih)? akrual", [{ ...acara("laba", "laba_proyek"), basis: "akrual" }]);
satuAcara("acara: margin", "margin", [acara("margin_persen"), acara("margin_persen", "laba_proyek")]);
satuAcara("acara: margin rencana", "(?:margin rencana|rencana margin)", [acara("margin_persen")]);
satuAcara("acara: margin laba", "margin (?:laba|nyata)", [acara("margin_persen", "laba_proyek")]);
satuAcara("acara: biaya nyata", "biaya nyata", [acara("aktual")], "biaya nyata|(?:sudah )?habis(?: biaya)?");
satuAcara("biaya: bayar satu akun", "bayar", [{ ...lr("beban"), jenis: "akun" }]);
satuAcara("biaya satu acara atau satu akun", "biaya", [acara("aktual"), { ...lr("beban"), jenis: "akun" }], "biaya(?: sudah)?(?: habis)?");
tambah("biaya satu acara atau satu akun", [`biaya ${A}${N} (?:sudah )?habis(?: berapa)?`, `(?:biaya |bayar )?${N}(?: W)? habis(?: berapa)?(?: W)?`], [acara("aktual"), { ...lr("beban"), jenis: "akun" }]);
tambah("biaya: satu akun akrual", `(?:${Q} )?biaya ${N} akrual(?: W)?(?: ${Q})?`, [{ ...lr("beban", "akrual"), jenis: "akun" }]);
tambah("biaya: satu akun", `(?:W )?(?:berapa )?${N}(?: W)?(?: total)?(?: berapa)?(?: W)?`, [{ ...lr("beban"), jenis: "akun" }]);
satuAcara("acara: anggaran", "(?:anggaran(?: biaya)?|biaya rencana|rencana biaya)", [acara("anggaran")]);
satuAcara("acara: sisa anggaran", "sisa anggaran(?: biaya)?", [acara("sisa_anggaran")]);
tambah("acara: sisa anggaran", [`anggaran(?: biaya)? ${A}${N} (?:masih|tinggal|sisa|masih sisa) berapa`, `anggaran(?: biaya)? ${A}${N} sisa`], [acara("sisa_anggaran")]);
tambah("acara: melebihi anggaran", `${A}${N} (?:sudah )?(?:lewat|melebihi) anggaran(?: berapa| ${GAK})?`, [acara("melebihi_anggaran")]);
satuAcara("acara: nilai kontrak", "kontrak", [acara("kontrak")], "(?:nilai )?kontrak");
tambah("acara: sudah ditagih", [`${A}${N} sudah ditagih(?: berapa)?(?: ke klien)?`, `berapa (?:yang )?sudah ditagih dari ${A}${N}`], [acara("ditagih")]);
tambah("acara: belum ditagih", [`${A}${N} (?:yang )?belum ditagih(?: berapa)?`, `${A}${N} (?:tinggal |masih )?berapa yang belum ditagih`, `(?:berapa )?(?:nilai )?kontrak ${A}${N} yang belum ditagih(?: berapa)?`, `(?:berapa )?(?:kontrak )?(?:yang )?belum ditagih dari ${A}${N}(?: berapa)?`], [acara("belum_ditagih")]);
tambah("acara: sudah dibayar klien", [`${A}${N} sudah dibayar(?: oleh)? klien(?: berapa)?`, `${A}${N} sudah dibayar berapa(?: oleh)? klien`, `(?:berapa )?uang (?:yang )?(?:sudah )?diterima dari acara ${N}(?: berapa)?`], [acara("diterima")]);
satuAcara("acara: piutang", "piutang", [acara("piutang"), { alat: "piutang", fokus: "total", jenis: "klien" }]);
satuAcara("omzet: satu acara atau satu klien", "(?:omzet|penjualan|pemasukan)(?: (?:dari|ke))?(?: klien)?", [acara("pendapatan", "laba_proyek"), { alat: "penjualan", fokus: "total", jenis: "klien" }]);
tambah("omzet: satu acara atau satu klien, dua waktu", `(?:bandingkan )?(?:omzet|penjualan) (?:(?:dari|ke) )?(?:klien |acara )?${N} W (?:dan|dibanding|dengan) W(?: berapa)?`, [acara("pendapatan", "laba_proyek"), { alat: "penjualan", fokus: "total", jenis: "klien" }]);
const JALAN = "(?:yang )?(?:(?:masih|sedang|lagi) )?berjalan", SELESAI = "(?:yang )?(?:sudah )?selesai";
tambah("acara: banyaknya", [`(?:W )?(?:ada )?berapa(?: banyak)? acara(?: ${PEMILIK})?(?: (?:yang K kerjakan|yang ada))?(?: W)?`, `(?:jumlah|total) acara(?: ${PEMILIK})?(?: W)?(?: berapa)?`, `(?:ada )?berapa acara(?: ${PEMILIK})? (?:yang )?mulai W`], [semuaAcara("jumlah")]);
for (const [pola, status] of [[JALAN, "BERJALAN"], [SELESAI, "SELESAI"]] as const) {
  tambah(`acara: ${status.toLowerCase()}`, [`(?:(?:ada )?berapa(?: banyak)?|jumlah) acara(?: ${PEMILIK})? ${pola}(?: ${PEMILIK})?(?: sekarang)?`, `(?:jumlah )?acara(?: ${PEMILIK})? ${pola}(?: ${PEMILIK})?(?: ada)? berapa`], [{ ...semuaAcara("jumlah"), status }]);
  tambah(`acara: daftar ${status.toLowerCase()}`, [`(?:rincian )?acara(?: ${PEMILIK})?(?: ${APA})? ${pola}(?: ${PEMILIK})?(?: sekarang)?(?: ${APA})?`], [{ ...semuaAcara("jumlah"), status, daftar: true }]);
}
const seluruhAcara = (id: string, u: string, isi: Isi) => tambah(id, [`(?:W )?(?:berapa )?${TOT}${u} (?:semua )?acara(?: ${PEMILIK})?(?: W)?(?: berapa(?: persen)?)?`], [isi]);
seluruhAcara("acara: total kontrak", "kontrak", semuaAcara("kontrak")); seluruhAcara("acara: total anggaran", "anggaran(?: biaya| net)?", semuaAcara("anggaran")); seluruhAcara("acara: total biaya nyata", "biaya(?: nyata)?", semuaAcara("aktual"));
seluruhAcara("acara: total laba", "laba(?: bersih)?", semuaAcara("laba", "laba_proyek")); seluruhAcara("acara: total omzet", "(?:omzet|penjualan)", semuaAcara("pendapatan", "laba_proyek"));
tambah("acara: total kontrak yang mulai pada satu waktu", `${TOT}kontrak acara yang mulai W(?: berapa)?`, [semuaAcara("kontrak")]);
tambah("acara: total belum ditagih", [`(?:berapa )?${TOT}kontrak (?:acara )?(?:yang )?belum ditagih(?: ${PEMILIK})?(?: berapa)?`], [semuaAcara("belum_ditagih")]);
tambah("acara: daftar belum ditagih", [`(?:rincian )?acara(?: ${APA})? (?:yang )?belum ditagih(?: ${PEMILIK})?(?: ${APA})?`], [{ ...semuaAcara("belum_ditagih"), daftar: true, batas: 12 }]);
tambah("acara: daftar yang rugi", [`acara(?: ${PEMILIK})?(?: ${APA})? (?:yang )?rugi(?: ${PEMILIK})?(?: W)?(?: ${APA})?`], [{ ...semuaAcara("rugi", "laba_proyek"), daftar: true, urut: "terkecil" }]);
tambah("acara: daftar melebihi anggaran", [`(?:biaya )?acara(?: ${APA})?(?: yang)?(?: biaya)? (?:lewat|melebihi) anggaran(?: ${PEMILIK})?(?: ${APA})?`], [{ ...semuaAcara("melebihi_anggaran"), daftar: true }]);

/* ---------- transaksi, stok, dokumen, target, rancangan ---------- */

tambah("pembelian: satu vendor", [`(?:W )?(?:berapa )?${TOT}pembelian(?: K)? (?:ke |dari |di )?(?:vendor )?${N}(?: saja)?(?: W)?(?: total)?(?: berapa)?(?: W)?`], [{ alat: "pembelian", fokus: "total", jenis: "vendor" }]);
tambah("pembelian: banyaknya faktur", [`(?:(?:ada )?berapa(?: banyak)?|jumlah) faktur pembelian(?: ${PEMILIK})?(?: W)?`], [{ alat: "pembelian", fokus: "jumlah_faktur" }]);
tambah("penjualan: banyaknya faktur", [`(?:(?:ada )?berapa(?: banyak)?|jumlah) faktur (?:penjualan|yang diterbitkan)(?: ${PEMILIK})?(?: W)?`], [{ alat: "penjualan", fokus: "jumlah_faktur" }]);
tambah("pembayaran: ke vendor", [`(?:W )?(?:berapa )?(?:yang )?(?:sudah )?K (?:sudah )?bayar ke vendor(?: W)?(?: berapa)?(?: W)?`, `(?:berapa )?uang (?:yang )?(?:sudah )?K bayar ke vendor(?: W)?(?: berapa)?`], [UKURAN.dibayar.isi]);
tambah("pembayaran: satu vendor", [`(?:W )?(?:berapa )?(?:total )?(?:pembayaran|bayar) ke (?:vendor )?${N}(?: W)?(?: berapa)?(?: W)?`, `(?:W )?(?:berapa )?(?:uang )?(?:yang )?(?:sudah )?K (?:sudah )?bayar (?:ke )?(?:vendor )?${N}(?: W)?(?: berapa)?(?: W)?`], [{ ...UKURAN.dibayar.isi, jenis: "vendor" }]);
tambah("penerimaan: dari klien", [`(?:W )?klien (?:sudah )?bayar(?: K)?(?: berapa)?(?: W)?`], [UKURAN.diterima.isi]);
tambah("penerimaan: satu klien", [`(?:W )?(?:berapa )?(?:pembayaran|pelunasan|penerimaan|uang(?: yang)?(?: sudah)? (?:diterima|masuk|K terima))(?: (?:yang )?masuk)? dari (?:klien )?${N}(?: W)?(?: berapa)?(?: W)?`, `(?:klien )?${N} (?:sudah )?bayar(?: K| ke K)?(?: W)? berapa(?: W)?`], [{ ...UKURAN.diterima.isi, jenis: "klien" }]);
tambah("pembayaran: tanpa arah", satuAngka("(?:total )?(?:pembayaran|pelunasan)"), [UKURAN.dibayar.isi, UKURAN.diterima.isi]);
tambah("stok: satu barang", [`(?:berapa )?(?:(?:total|jumlah) )?stok (?:barang )?${N}(?: ${PEMILIK})?(?: sekarang)?(?: ${QS})?`], [{ alat: "stok", fokus: "jumlah", jenis: "barang" }]);
tambah("stok: nilai satu barang", [`nilai stok ${N}(?: berapa)?`], [{ alat: "stok", fokus: "nilai", jenis: "barang" }]);
tambah("stok: semua barang", [`(?:berapa )?(?:total |jumlah )?stok (?:semua )?barang(?: ${PEMILIK})?(?: sekarang)?(?: ${QS})?`], [{ alat: "stok", fokus: "jumlah" }]);
tambah("stok: banyaknya jenis", [`(?:ada )?berapa jenis barang(?: di (?:gudang|stok))?(?: ${PEMILIK})?`], [{ alat: "stok", fokus: "jenis" }]);
tambah("stok: menipis", [`(?:ada )?berapa barang yang (?:menipis|(?:akan|mau) habis)`, `barang (?:yang )?(?:stok )?(?:menipis|(?:akan|mau) habis)(?: ada)? berapa`], [{ alat: "stok", fokus: "menipis" }]);
tambah("stok: daftar menipis", [`barang(?: ${APA})? (?:yang )?(?:stok )?(?:menipis|(?:akan|mau) habis)(?: ${APA})?`, `stok (?:barang )?${APA} (?:yang )?(?:menipis|(?:akan|mau) habis)`], [{ alat: "stok", fokus: "menipis", daftar: true, urut: "terkecil" }]);
const TUNGGU = "(?:menunggu(?: di)?|harus(?: di)?|yang harus|yang menunggu) ?(?:persetujuan|disetujui)";
tambah("dokumen: menunggu persetujuan", [`(?:ada )?berapa(?: banyak)? dokumen(?: ${PEMILIK})?(?: yang)? ${TUNGGU}(?: ${PEMILIK})?`, `(?:jumlah )?dokumen(?: yang)? ${TUNGGU}(?: ${PEMILIK})?(?: (?:ada )?berapa)?`, `(?:ada )?berapa dokumen(?: yang)? (?:menunggu|harus) (?:aku|saya|K) disetujui`, `ada (?:berapa )?(?:dokumen )?yang harus (?:aku|saya) disetujui(?: gak)?(?: berapa)?`], [{ alat: "menunggu_persetujuan", fokus: "jumlah" }]);
tambah("target: nilainya", [satuAngka("target laba", { q: QT })], [{ alat: "target_forecast", fokus: "target" }]);
tambah("target: capaian", [`target(?: laba)?(?: K| P)?(?: W)? (?:sudah )?tercapai(?: berapa(?: persen)?)?`, `(?:sudah )?(?:berapa persen )?tercapai target laba(?: K| P)?(?: W)?(?: berapa(?: persen)?)?`, `berapa persen target laba(?: K| P)?(?: W)? (?:sudah )?tercapai`], [{ alat: "target_forecast", fokus: "capaian" }]);
tambah("target: kekurangan", [`(?:sisa |kekurangan )target laba(?: K| P)?(?: W)?(?: berapa)?`, `target(?: laba)?(?: K| P)?(?: W)? (?:kurang|sisa) berapa(?: lagi)?`, `berapa lagi (?:sampai|ke) target laba(?: W)?(?: tercapai)?`], [{ alat: "target_forecast", fokus: "sisa" }]);
tambah("target: realisasi", [satuAngka("realisasi laba(?: acara)?")], [{ alat: "target_forecast", fokus: "realisasi" }]);
tambah("perkiraan: laba", [`(?:berapa )?perkiraan laba(?: acara)?(?: K| P)?(?: W)?(?: berapa)?`], [{ alat: "target_forecast", fokus: "forecast" }]);
tambah("rancangan: banyaknya", [`(?:ada )?berapa rancangan(?: acara)?(?: ${PEMILIK})?`], [{ alat: "rancangan", fokus: "jumlah" }]);
tambah("rancangan: menunggu", [`(?:ada )?berapa rancangan(?: rancangan)?(?: yang)? ${TUNGGU}`], [{ alat: "rancangan", fokus: "menunggu" }]);
tambah("rancangan: harga jual", [`harga jual rancangan ${N}(?: berapa)?`], [{ alat: "rancangan", fokus: "harga", jenis: "rancangan" }]);
tambah("rancangan: NET", [`(?:total )?net rancangan ${N}(?: berapa)?`], [{ alat: "rancangan", fokus: "net", jenis: "rancangan" }]);
tambah("barang vendor: penyedia", [`(?:vendor (?:siapa |mana )?|siapa (?:vendor )?)(?:yang )?(?:punya|jual|menyediakan|sedia) (?:barang )?${N}`], [{ alat: "vendor_barang", fokus: "jumlah_vendor", daftar: true, jenis: "barang" }]);
tambah("barang vendor: harga", [`(?:harga )?(?:net )?(?:satuan )?(?<harga>termurah|termahal) (?:untuk )?${N}(?: berapa)?`, `(?:harga )?net ${N} (?<harga>termurah|termahal)(?: berapa| dari vendor (?:mana|siapa))?`], (x) => [{ alat: "vendor_barang", fokus: x.m.groups!.harga, jenis: "barang" }]);

/* ---------- membaca kalimat ---------- */

/** Semua kata yang dipakai pola atau penyeragaman. Nama yang isinya hanya kata seperti ini tidak dianggap nama. */
export const KOSAKATA: ReadonlySet<string> = new Set([...daftarBentuk.flatMap((b) => b.pola.source.replace(/\(\?<\w+>|\\S|\(\?[:!=]/g, " ").split(/[^a-z]+/)), ...SERAGAM.keys(), ...SERAGAM.values(), ...UNGKAPAN.flatMap(([p]) => p.source.split(/[^a-z]+/)), ...NETRAL, ...PANGGILAN,
  ..."mau ingin sebelum setelah sesudah sampai sejak antara antar sesama tanpa kecuali selain hanya cuma bukan jangan rata naik turun lebih kurang kira sekitar semua seluruh sebagian lama baru lalu depan besok kemarin nanti owner bos direktur final gagal dikurangi ditambah dikali dibagi bila jika ketika saat sambil setiap sering selalu lagi juga pun malah hari minggu bulan tahun awal akhir dulu itu ini adalah oleh atas bawah luar dalam tentang soal hal data angka laporan ringkasan rekap gaji rupiah".split(" ").filter((x) => x !== "gaji")].filter((x) => x.length > 1));

export type Kalimat = { tok: Tok[]; s: string; pt: string[]; /** satuan uangnya ditulis */ rupiah?: true };
/** Kalimat yang sudah diseragamkan. `pt` nomor kata yang menyebut perusahaan sendiri beserta id-nya. */
export function seragamkan(w: Waktu, pt: Map<number, string>): Kalimat {
  const kata = w.kata, ada = (k: string) => SERAGAM.has(k) || KOSAKATA.has(k);
  let tok: Tok[] = [];
  const urutanPt: string[] = [];
  kata.forEach((t, i) => {
    const akhir = tok.at(-1), sambung = akhir && akhir.z === i - 1;
    if (t.pakai) { if (sambung && akhir.k === "W") akhir.z = i; else tok.push({ k: "W", a: i, z: i }); return; }
    if (pt.has(i)) { if (sambung && akhir.k === "P" && urutanPt.at(-1) === pt.get(i)) akhir.z = i; else { tok.push({ k: "P", a: i, z: i }); urutanPt.push(pt.get(i)!); } return; }
    if (t.k === "-" || NETRAL.has(t.k) || UANG.test(t.k)) return;
    const pangkal = t.k.length > 5 && t.k.endsWith("nya") && ada(t.k.slice(0, -3)) ? t.k.slice(0, -3) : t.k;
    tok.push({ k: SERAGAM.get(pangkal) ?? pangkal, a: i, z: i });
  });
  while (tok.length > 1 && PANGGILAN.has(tok[0].k) && !PELAKU.test(tok[1].k)) tok = tok.slice(1);
  while (tok.length > 1 && PANGGILAN.has(tok.at(-1)!.k) && UJUNG_TANYA.test(tok.at(-2)!.k)) tok = tok.slice(0, -1);
  // "untung gak bulan lalu" bertanya, tetapi "laba tidak di bulan lalu" mengingkari: "tidak" di tengah kalimat bukan "gak"
  tok.forEach((t, i) => { if (/^(?:tidak|tdk)$/.test(kata[t.a].k) && i < tok.length - 1 && !/^(?:atau|apa)$/.test(tok[i - 1]?.k ?? "")) t.k = "tidak"; });
  // "siapa ngutang kita" kata kerja, jadi arahnya tidak sama dengan "utang kita"
  tok.forEach((t, i) => { if (/^(?:ngutang|berutang|berhutang)(?:nya)?$/.test(kata[t.a].k) && tok[i + 1]?.k === "K") t.k = "ngutang"; });
  for (const [p, g] of UNGKAPAN) tok = gabungkan(tok, p, g);
  const buka = tok.map((t) => t.k).join(" ").match(PEMBUKA)?.[0].trim() ?? "";
  // "kita utang berapa": kitanya pelaku, bukan pembuka, jadi hanya dibuang bila diikuti ajakan
  if (/(?:^| )(?:mau|minta|bisa|butuh|kasih|beri|tahu|tau|lihat|liat|cek|ngecek|tampilkan|tunjukkan|sebutkan|hitung|hitungkan|info|informasi|tanya|nanya)(?: |$)/.test(buka)) tok = tok.slice(buka.split(" ").length);
  if (tok.length > 1 && new RegExp(`^${SAPAAN}$`).test(tok.at(-1)!.k) && /^(berapa|gimana|W|gak)$/.test(tok.at(-2)!.k)) tok = tok.slice(0, -1);
  return { tok, s: tok.map((t) => t.k).join(" "), pt: urutanPt, ...(kata.some((t) => UANG.test(t.k)) ? { rupiah: true as const } : {}) };
}

const hitung = (s: string, pola: RegExp) => (s.match(pola) ?? []).length;

/*
 * Arah utang dibaca sekali lagi dari kalimatnya, terpisah dari pola bentuknya: "utang kita" kita ke vendor, "utang ke kita"
 * klien ke kita. Bentuk yang arahnya berlawanan dibuang; kalimat yang menunjuk ke dua arah sekaligus tidak dijawab.
 */
const KE_VENDOR = /(?<=^| )(?:utang (?:(?:terbesar|terkecil|yang|usaha|dagang) )*K|K (?:yang )?(?:masih )?(?:punya )?utang|vendor|pembelian|(?:belum|harus|sudah|telat) K bayar|K (?:masih )?(?:harus|belum|telat) bayar|dibayar (?:oleh )?K)(?= |$)/;
const DARI_KLIEN = /(?<=^| )(?:piutang|klien|penjualan|utang (?:\S+ )*?(?:ke|dengan) K|(?:belum|telat|harus) bayar (?:(?:ke|dengan) )?K|K (?:masih )?belum dibayar)(?= |$)/;
const searah = (alat: NamaAlat, s: string) => (alat !== "piutang" && alat !== "utang") || !(alat === "utang" ? DARI_KLIEN : KE_VENDOR).test(s);
/** "berapa klien ...", "jumlah faktur ...": yang diminta banyaknya, jadi tidak pernah dijawab rupiah. */
const BENDA_HITUNG = "(?:klien|vendor|faktur|acara|dokumen|rancangan|barang|jenis|perusahaan|pt|bulan|rekening|transaksi|orang|pihak|nota|kwitansi)";
const MINTA_BANYAK = new RegExp(`(?<=^| )(?:berapa|jumlah|banyak|total)(?: (?:banyak|total|jumlah|semua))* ${BENDA_HITUNG}(?= |$)|^(?:W |rincian )?${BENDA_HITUNG}(?= ).* (?:ada berapa|berapa banyak|banyak)$`);
const HITUNGAN = new Set(["jumlah", "jumlah_faktur", "jumlah_pihak", "jumlah_telat", "jenis", "menipis", "menunggu", "jumlah_vendor"]);
const sesuaiPermintaan = (i: Isi, s: string) => !MINTA_BANYAK.test(s) || HITUNGAN.has(i.fokus);

/** Semua bentuk terdaftar yang mengurai kalimat itu utuh. Dua bentuk tanpa nama yang artinya berbeda dikembalikan dua-duanya; `pas` memeriksa waktunya. */
export function bacaBentuk(x: Kalimat, pas: (b: Terbaca) => boolean = () => true): Terbaca[] {
  const banyakW = hitung(x.s, /(?<=^| )W(?= |$)/g), sekarang = /(?<=^| )sekarang(?= |$)/.test(x.s), hasil: Terbaca[] = [];
  for (const b of daftarBentuk) {
    const m = x.s.match(new RegExp(b.pola.source, "d")) as (RegExpMatchArray & { indices: { groups?: Record<string, [number, number]> } }) | null;
    if (!m) continue;
    const dua = b.id.includes("dua waktu"), pemilik = hitung(x.s, /(?<=^| )[PS](?= |$)/g);
    if (!dua && (banyakW > 1 || (banyakW && sekarang))) continue;
    if (!b.antar && !b.kedua && pemilik > 1) continue;
    // dua ukuran hanya untuk satu pemilik, dan "kita" bersama nama perusahaan berarti dua pihak kecuali "kita di SMARA"
    if (!b.antar && (new Set(x.pt).size > 1 || (x.pt.length > 0 && /(?<=^| )K(?= |$)/.test(x.s) && !/K (?:yang )?di P/.test(x.s)))) continue;
    // "utang kita di SMARA" menyebut lawan utangnya, bukan pemiliknya
    if (b.hub && pemilik && /(?<=^| )K(?= |$)/.test(x.s)) continue;
    const isi = (typeof b.isi === "function" ? b.isi({ m, s: x.s }) : b.isi).filter((i) => (b.kedua || b.duaArah || searah(i.alat, x.s)) && sesuaiPermintaan(i, x.s) && !(x.rupiah && HITUNGAN.has(i.fokus))), letak = m.indices.groups?.nama;
    if (!isi.length) continue;
    // "harga termurah kedua kursi": urutan, tidak termasuk nama
    if (/^(?:kedua|ketiga|keempat|kelima)(?: |$)/.test(m.groups?.nama ?? "")) continue;
    const nama: Terbaca["nama"] = letak ? [x.s.slice(0, letak[0]).split(" ").length - 1, x.s.slice(0, letak[1]).split(" ").length - 1] : undefined;
    const antara = b.antar ? [...x.s.matchAll(/(?<=^| )[PK](?= |$)/g)].reduce<string[]>((xs, y) => [...xs, y[0] === "K" ? "aktif" : x.pt[hitung(x.s.slice(0, y.index), /(?<=^| )P(?= |$)/g)]], []) : undefined;
    // "laba dibanding SMARA": pihak satunya perusahaan yang sedang dibuka
    if (antara?.length === 1) antara.unshift("aktif");
    if (antara && new Set(antara).size !== antara.length) continue;
    hasil.push({ id: b.id, isi, nama: nama && [x.tok[nama[0]].a, x.tok[nama[1]].z], pemilik: x.pt.length ? x.pt[0] : /(?<=^| )S(?= |$)/.test(x.s) ? "semua" : "aktif", antara, jajar: !!antara && !/dibanding|bandingkan|selisih|terbesar|lebih/.test(x.s), kedua: b.kedua, selisih: /dibanding|bandingkan/.test(x.s), sekarang, duaWaktu: dua });
  }
  const sah = hasil.filter(pas), pasti = sah.filter((h) => !h.nama), arti = (h: Terbaca) => JSON.stringify([h.isi, h.antara, h.kedua, h.duaWaktu]);
  return pasti.length ? pasti.filter((h, i) => pasti.findIndex((y) => arti(y) === arti(h)) === i) : sah;
}

/* ---------- yang selalu ditolak ---------- */

/** Utang, piutang, atau transaksi di antara perusahaan sendiri, dalam sebutan apa pun. */
export function antarPerusahaan(mentah: string, x: Kalimat): boolean {
  const s = mentah.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim(), hub = /(utang|piutang|tagih|pinjam|talang|saling|transaksi|transfer|bayar|setor|kewajiban|lunas)/.test(s);
  if (/\binter ?(company|co|pt|perusahaan)\b|\bantar ?(perusahaan|pt|cv|entitas|grup|group)\w*\b/.test(s) && !/\b(laba|untung|omzet|omset|biaya|penjualan|pendapatan)\w*\b/.test(s)) return true;
  if (hub && /\b(antar|antara|sesama|inter|lintas)( \w+)? (pt|cv|perusahaan|entitas|grup|group|unit|usaha|bisnis|kita|kami|sendiri)\b|\b(afiliasi|berelasi|internal|satu grup|sister|perusahaan sendiri|pt sendiri|perusahaan lain|pt lain|sebelah)\b/.test(s)) return true;
  const pihak = hitung(x.s, /(?<=^| )[PK](?= |$)/g);
  const disandingkan = /(?<=^| )(?:dibanding|bandingkan)(?= |$)/.test(x.s);
  return hub && x.pt.length > 0 && !disandingkan && (pihak > 1 || /(?<=^| )(?:ke|dari|dengan|terhadap|pada|untuk|atas|di) P(?= |$)|(?<=^| )P (?:ke|dari|dengan|utang|bayar|belum|pinjam|nagih|tagih)/.test(x.s));
}
/** "PT mana yang labanya naik": arahnya tidak pernah disaring, jadi tidak ada angka yang menjawabnya. */
export const tanyaArah = (x: Kalimat): boolean => /(?<=^| )(?:siapa|apa|mana|rincian|berapa (?:perusahaan|pt|bulan|acara|klien|vendor))(?= |$)/.test(x.s) && /(?<=^| )(?:naik|turun|meningkat|menurun|membaik|memburuk|tumbuh|bertumbuh|anjlok|merosot|melonjak|berubah|kenaikan|penurunan|peningkatan|stabil)(?= |$)/.test(x.s);
