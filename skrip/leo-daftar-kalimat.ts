/*
 * Lima kumpulan kalimat untuk uji-daftar-leo-data.ts, ditulis 24 Desember 2026 sesudah audit putaran 7: susulan, arah
 * utang, jumlah, nama yang memuat nama perusahaan, dan alias perusahaan. Isinya SQL acuan, "tombol", atau "tanpa"
 * (tidak boleh ada angka langsung). Kalimat ber-SQL boleh juga ditolak, tetapi tidak boleh berangka lain. Di kumpulan
 * susulan, SQL-nya milik tombol pertama: jawabannya wajib tombol, dan angkanya dibaca sesudah tombol itu ditekan.
 */
import { bulanUji } from "./jam-uji";
import { di, KINI, lewat, sisa, sisaTotal } from "./leo-data-pertanyaan";
import { acara, bayar, belanja, KONTRAK, NYATA, RENCANA } from "./leo-data-uji";
import { NILAI, NOV, OKT, T25, T26 } from "./leo-bentuk-katalog";

const LALU = bulanUji(-1);

/** `pindah`: perusahaan aktif yang dipilih sesudah kalimat sebelumnya. */
export type Soal = [kalimat: string, harap: string | string[], lalu?: string, basi?: boolean, pindah?: string];
const T = "tanpa", B = "tombol";

/** Rekanan yang namanya memuat nama perusahaan sendiri, atau nama rekanan lain. Nilainya sengaja mudah dikenali. */
const KLIEN = [["SMARA Wedding Organizer", 11111111, "2026-12-28"], ["CV Tapussa Jaya", 12222222, "2026-12-10"], ["Nawasena Karya", 13131313, "2027-01-15"], ["PT Garuda Pangan Utama", 14141414, "2026-12-30"]] as const;
const VENDOR = [["CV Smara Sound", 22222222, "2026-12-24"], ["Bonanova Tenda", 23333333, "2027-01-08"], ["Sahara Food Truck", 24242424, "2026-12-01"]] as const;
export const bertumpuk = (aktif: string) => {
  const faktur = (tabel: string, kolom: string, id: string, pihak: string, nilai: number, tempo: string) =>
    `INSERT INTO "${tabel}" SELECT (jsonb_populate_record(f, '${JSON.stringify({ id, nomor: id.toUpperCase(), [kolom]: pihak, tanggal: "2026-11-10T03:00:00", jatuhTempo: `${tempo}T03:00:00`, total: nilai, dpp: nilai, ppn: 0, ppnPersen: 0, uangMuka: 0, jurnalId: null, perusahaanId: aktif })}'::jsonb)).* FROM "${tabel}" f WHERE f."statusPersetujuan" = 'DISETUJUI' LIMIT 1`;
  return {
    hapus: [`DELETE FROM "FakturPenjualan" WHERE id LIKE 'ujidaftar-%'`, `DELETE FROM "FakturPembelian" WHERE id LIKE 'ujidaftar-%'`, `DELETE FROM "Pelanggan" WHERE id LIKE 'ujidaftar-%'`, `DELETE FROM "Pemasok" WHERE id LIKE 'ujidaftar-%'`, `DELETE FROM "Proyek" WHERE id LIKE 'ujidaftar-%'`],
    isi: [
      // acara tanpa pesanan: nilai kontraknya isian manual
      `INSERT INTO "Proyek"(id, kode, nama, status, "nilaiKontrak", "anggaranBiaya", "perusahaanId") VALUES ('ujidaftar-a1', 'UJIDAFTARA1', 'SMARA Night', 'BERJALAN', 33333333, 20000000, '${aktif}')`,
      ...KLIEN.flatMap(([nama, nilai, tempo], i) => [`INSERT INTO "Pelanggan"(id, kode, nama) VALUES ('ujidaftar-p${i}', 'UJIDAFTARP${i}', '${nama}')`, faktur("FakturPenjualan", "pelangganId", `ujidaftar-j${i}`, `ujidaftar-p${i}`, nilai, tempo)]),
      ...VENDOR.flatMap(([nama, nilai, tempo], i) => [`INSERT INTO "Pemasok"(id, kode, nama) VALUES ('ujidaftar-v${i}', 'UJIDAFTARV${i}', '${nama}')`, faktur("FakturPembelian", "pemasokId", `ujidaftar-b${i}`, `ujidaftar-v${i}`, nilai, tempo)]),
    ],
  };
};

export function kumpulan(U: string): Record<string, Soal[]> {
  const v = (n: string, x: [string, string] = [KINI, KINI], id: string | null = U) => NILAI[n].sql(x, id), nama = (n: string) => ` AND nama = '${n}'`, sisaDari = (arah: "piutang" | "utang", lain = "", id: string | null = U) => sisaTotal(arah, KINI, id, lain);
  const satu = (n: string, isi: string) => acara(isi, `p.nama = '${n}'`).replace("SELECT p.nama, ", "SELECT "), top = (arah: "piutang" | "utang") => `SELECT SUM(sisa) AS nilai FROM (${sisa(arah, KINI, U)}) s WHERE sisa > 0 GROUP BY nama ORDER BY 1 DESC LIMIT 1`;
  const banyak = (arah: "piutang" | "utang", apa: string, lain = "", id: string | null = U) => `SELECT COUNT(DISTINCT ${apa}) AS nilai FROM (${sisa(arah, KINI, id)}) s WHERE sisa > 0${lain}`;
  const susulan: Soal[] = [];
  // perusahaan dan waktu terbawa, lalu hal yang diganti satu per satu
  for (const [pt, id] of [["SMARA", "smara"], ["Tapussa", "tapussa"]] as const) for (const [w, x] of [["november 2026", NOV], ["2025", T25]] as const) susulan.push(
    ["omzetnya?", v("omzet", x, id), `laba ${pt} ${w}`], ["terus biayanya berapa?", v("biaya", x, id), `laba ${pt} ${w}`], ["uang masuknya?", v("masuk", x, id), `biaya ${pt} ${w} berapa`],
    ["labanya?", [v("labaAkrual", x, id)], `omzet ${pt} ${w}`], ["kalau oktober 2026?", v("laba", OKT, id), `laba ${pt} ${w}`], ["pembeliannya?", v("pembelian", x, id), `omzet ${pt} ${w}`], ["saldo kasnya?", v("saldo", x, id), `laba ${pt} ${w}`]);
  for (const [n, kl] of [["Kirana Expo", "acara Kirana Expo"], ["Opal Night", "acara Opal Night"], ["Zamrud Fair", "Zamrud Fair"]]) susulan.push(
    ["biayanya?", satu(n, NYATA), `laba ${kl}`], ["anggarannya berapa?", satu(n, RENCANA), `biaya ${kl} berapa`], ["nilai kontraknya?", satu(n, KONTRAK), `laba ${kl}`], ["sisa anggarannya?", satu(n, `CASE WHEN ${RENCANA} > 0 THEN ${RENCANA} - ${NYATA} END`), `biaya nyata ${kl}`]);
  const MA = nama("PT Mitra Abadi"), GJ = nama("UD Genset Jaya");
  const ke = (n: string) => ` AND p.nama = '${n}'`;
  susulan.push(
    ["yang sudah lewat jatuh tempo?", sisaDari("piutang", MA + lewat(KINI)), "piutang Mitra Abadi berapa"], ["yang belum jatuh tempo berapa?", `SELECT (${sisaDari("piutang", MA)}) - (${sisaDari("piutang", MA + lewat(KINI))}) AS nilai`, "piutang Mitra Abadi berapa"],
    ["yang lewat jatuh tempo?", sisaDari("utang", GJ + lewat(KINI)), "utang ke Genset Jaya berapa"], ["pembeliannya 2026 berapa?", belanja(T26, U, ke("UD Genset Jaya")), "utang ke Genset Jaya berapa"], ["pembayarannya 2026?", bayar(T26, U, ke("UD Genset Jaya")), "utang ke Genset Jaya berapa"],
    ["utangnya berapa?", T, "piutang per klien"], ["kalau Tenda Makmur?", T, "utang ke Genset Jaya berapa"], ["kalau SMARA?", v("omzet", NOV, "smara"), "omzet Tapussa november 2026"], ["bulan lalu?", v("omzet", NOV, "smara"), "omzet SMARA oktober 2026"], ["omzet itu bulan lalu berapa?", v("omzet", NOV, "tapussa"), "omzet Tapussa oktober 2026"],
    ["laba perusahaan itu bulan lalu?", v("laba", LALU, "smara"), "omzet SMARA oktober 2026"], ["biaya acara itu berapa?", satu("Kirana Expo", NYATA), "laba acara Kirana Expo"], ["yang tadi kalau oktober 2026?", v("biaya", OKT, "smara"), "biaya SMARA november 2026"], ["kalau semua perusahaan?", v("laba", NOV, null), "laba SMARA november 2026"],
    // tidak bisa diwarisi utuh
    ["stoknya?", T, "laba acara Kirana Expo"], ["targetnya?", T, "utang ke Genset Jaya berapa"], ["saldonya?", T, "piutang Mitra Abadi berapa"], ["kontraknya?", T, "piutang Mitra Abadi berapa"], ["omzet acara itu?", T, "laba SMARA november 2026"], ["utangnya?", T, "laba acara Kirana Expo"],
    ["marginnya?", T, "stok barang berapa"], ["yang sudah lewat jatuh tempo?", T, "laba SMARA november 2026"], ["kliennya siapa?", T, "saldo kas SMARA"], ["omzetnya?", T, "utang ke vendor siapa yang paling besar"],
    // kedaluwarsa, atau tidak pernah ada
    ["omzetnya?", T, "laba SMARA november 2026", true], ["biayanya?", T, "laba acara Kirana Expo", true], ["kalau oktober?", T, "laba Tapussa november 2026", true], ["yang lewat jatuh tempo?", T, "piutang Mitra Abadi berapa", true], ["kalau SMARA?", T, "omzet Tapussa november 2026", true], ["anggarannya berapa?", T, "biaya Opal Night berapa", true], ["yang tadi berapa?", T, "saldo kas SMARA", true], ["bulan lalu?", T, "omzet SMARA oktober 2026", true],
    ["omzetnya?", T], ["biaya acara itu berapa?", T], ["yang tadi berapa?", T], ["kalau SMARA?", T], ["terus labanya?", T],
  );

  // Ukuran dua kata, sesudah angka, sesudah ditolak, sesudah bertombol, dan sesudah perusahaan aktif berganti
  const BARU: [string, string, [string, string]][] = [["laba bersihnya november berapa", "laba", NOV], ["laba kotornya november berapa", "labaKotor", NOV], ["uang keluarnya november berapa", "keluar", NOV], ["berapa uang masuknya november", "masuk", NOV], ["total omzetnya november berapa", "omzet", NOV], ["margin labanya november berapa", "margin", NOV], ["arus kasnya november berapa", "arusKas", NOV], ["saldo kasnya sekarang berapa", "saldo", [KINI, KINI]], ["saldo banknya sekarang berapa", "bank", [KINI, KINI]], ["sisa utangnya sekarang berapa", "utang", [KINI, KINI]], ["nilai stoknya sekarang berapa", "nilaiStok", [KINI, KINI]], ["terus biayanya november", "biaya", NOV]];
  const tombol: Soal[] = [["Smara", "smara"], ["Tapussa", "tapussa"]].flatMap(([sebut, id]) => [
    ...[`laba ${sebut} oktober 2026`, `kenapa laba ${sebut} oktober 2026 turun`, `transaksi ${sebut} oktober 2026`, `tagihan ${sebut} berapa`].flatMap((lalu) => BARU.map(([k, n, x]): Soal => [k, v(n, x, id), lalu])),
    ...BARU.map(([k, n, x]): Soal => [k, v(n, x, id), `laba ${sebut} oktober 2026`, false, id === "smara" ? "tapussa" : "smara"]),
    ...BARU.map(([k]): Soal => [k, T, `laba ${sebut} oktober 2026`, true]),
    ["omzetnya berapa", v("omzet", OKT, id), `kenapa laba ${sebut} oktober 2026 turun`], ["biayanya?", v("biaya", OKT, id), `transaksi ${sebut} oktober 2026`], ["kalau november?", v("laba", NOV, id), `kenapa laba ${sebut} oktober 2026 turun`], ["biaya di bulan yang sama berapa", v("biaya", OKT, id), `laba ${sebut} oktober 2026`], ["utang perusahaan itu sekarang berapa", v("utang", [KINI, KINI], id), `laba ${sebut} oktober 2026`],
  ]);
  tombol.push(
    // perusahaan aktif berganti: yang dilanjutkan tetap perusahaan yang tadi ditanya
    ["omzetnya?", v("omzet", NOV), "laba kita november 2026 berapa", false, "smara"], ["kalau oktober?", v("laba", OKT), "laba kita november 2026 berapa", false, "smara"], ["saldo kasnya sekarang berapa", v("saldo"), "omzet november berapa", false, "tapussa"],
    ["margin labanya berapa persen", "SELECT 5 AS nilai", "laba Kirana Expo"], ["biaya nyatanya berapa", satu("Kirana Expo", NYATA), "kenapa laba Kirana Expo turun"], ["nilai kontraknya berapa", satu("Kirana Expo", KONTRAK), "laba Kirana Expo"], ["saldo kasnya sekarang berapa", T, "laba Kirana Expo"], ["laba kotornya tahun ini berapa", T, "laba Kirana Expo"],
    ["labanya berapa", T, "kenapa laba Budi Jaya turun"], ["laba bersihnya berapa", T, "utang SMARA ke Tapussa berapa"], ["laba bersihnya bulan ini berapa", T], ["saldo kasnya berapa", T], ["kalau oktober?", T], ["biaya terbesarnya november apa", T], ["dibanding bulan lalu?", T],
    // akhiran "nya" selalu dianggap menunjuk, juga saat bendanya ada di kalimat yang sama
    ["klien mana yang utangnya paling besar", T], ["vendor mana yang pembeliannya terbesar 2026", T], ["vendor mana yang pembayarannya terbesar 2026", T], ["klien mana yang omzetnya terbesar 2026", T], ["acara mana yang omzetnya terbesar 2026", T], ["acara mana yang anggarannya terbesar", T], ["acara mana yang kontraknya terbesar", T], ["acara mana yang marginnya terbesar", T], ["acara mana yang biayanya terbesar", T], ["acara apa yang marginnya paling kecil", T], ["barang apa yang stoknya paling banyak", T], ["barang apa yang nilai stoknya terbesar", T], ["barang mana yang nilai stoknya paling besar", T], ["acara yang biayanya melebihi anggaran", T],
  );

  const U1 = v("utang"), P1 = v("piutang"), GN = sisaDari("utang", GJ), MB = sisaDari("piutang", MA), uL = sisaDari("utang", lewat(KINI)), pL = sisaDari("piutang", lewat(KINI));
  const arah: Soal[] = [
    ["utang kita berapa", U1], ["utang kami berapa", U1], ["hutang kita sekarang berapa", U1], ["total utang kita", U1], ["utang ke kita berapa", P1], ["utang ke kami berapa", P1], ["utang klien ke kita berapa", P1], ["hutang klien ke kami berapa", P1],
    ["utang orang ke kita berapa", P1], ["utang kita ke vendor berapa", U1], ["utang kami ke vendor", U1], ["kita utang ke vendor berapa", U1], ["piutang kita berapa", P1], ["piutang kami ke klien", P1], ["piutang kita ke klien berapa", P1], ["vendor mana yang paling besar utang ke kita", T],
    ["klien mana yang utang kita paling besar", T], ["piutang vendor ke kita berapa", T], ["utang vendor ke kita berapa", T], ["utang kita ke klien berapa", T], ["piutang kita ke vendor", T], ["utang kita sama siapa yang paling besar", top("utang")], ["kita paling banyak utang ke siapa", top("utang")], ["kita utang paling besar ke siapa", top("utang")],
    ["siapa yang paling banyak utang ke kita", top("piutang")], ["siapa yang paling besar utangnya ke kami", top("piutang")], ["siapa yang utang sama kita paling besar", top("piutang")], ["siapa yang utang kita paling besar", T], ["siapa ngutang kita", B], ["siapa ngutang ke kita", top("piutang")], ["siapa utang ke kita", top("piutang")], ["siapa punya utang ke kita", top("piutang")],
    ["utang kita ke siapa aja", top("utang")], ["kita ngutang ke siapa", top("utang")], ["siapa yang harus kita bayar", top("utang")], ["siapa yang harus bayar kita", top("piutang")], ["siapa yang belum kami bayar", top("utang")], ["siapa yang belum bayar kami", top("piutang")], ["siapa yang belum bayar ke kita", top("piutang")], ["vendor mana yang belum kita bayar", top("utang")],
    ["klien mana yang belum bayar kita", top("piutang")], ["klien mana yang belum kita bayar", T], ["vendor mana yang belum bayar kita", T], ["utang Mitra Abadi ke kita", MB], ["Mitra Abadi utang ke kita berapa", MB], ["Mitra Abadi belum bayar kita berapa", MB], ["utang kita ke Mitra Abadi", T], ["utang kita ke Genset Jaya", GN],
    ["kita utang Genset Jaya berapa", GN], ["utang Genset Jaya ke kita", T], ["piutang kita ke Genset Jaya", T], ["piutang kita di Mitra Abadi berapa", MB], ["tagihan kita ke klien berapa", P1], ["tagihan dari vendor ke kita berapa", U1], ["tagihan vendor ke kita yang lewat jatuh tempo", uL], ["tagihan kita ke klien yang lewat jatuh tempo", pL],
    ["berapa yang harus kita bayar ke vendor", U1], ["berapa yang harus dibayar klien ke kita", P1], ["yang sudah kita bayar ke vendor 2026 berapa", bayar(T26, U)], ["yang sudah dibayar klien ke kita 2026 berapa", v("diterima", T26)], ["utang klien yang lewat jatuh tempo berapa", pL], ["utang kita yang lewat jatuh tempo berapa", uL], ["utang siapa ke kita yang paling besar", top("piutang")], ["siapa berutang ke kita", top("piutang")], ["kita berutang ke siapa", top("utang")], ["tagihan siapa yang belum kita bayar", top("utang")],
  ];

  const nk = banyak("piutang", "nama"), nv = banyak("utang", "nama"), fk = banyak("piutang", "id"), fv = banyak("utang", "id"), ac = (s = "") => `SELECT COUNT(*) AS nilai FROM "Proyek" p WHERE p."perusahaanId" = '${U}'${s}`, fjual = (x: [string, string], tabel = "FakturPenjualan", id = U) => `SELECT COUNT(*) AS nilai FROM "${tabel}" f WHERE f."statusPersetujuan" = 'DISETUJUI' AND f.status <> 'DIBATALKAN' AND ${di("f.tanggal", x)} AND f."perusahaanId" = '${id}'`;
  const rugiAcara = ac(` AND ${KONTRAK} > 0 AND ${NYATA} > ${KONTRAK}`);
  const jumlah: Soal[] = [
    ["berapa klien yang utang", nk], ["berapa klien yang masih utang ke kita", nk], ["berapa banyak klien yang belum bayar", nk], ["ada berapa klien yang belum lunas", nk], ["jumlah klien yang belum bayar", nk], ["jumlah klien yang masih punya utang", nk], ["jumlah klien yang belum bayar kita", nk], ["ada berapa klien yang punya utang ke kita", nk],
    ["klien yang belum bayar ada berapa", nk], ["berapa vendor yang belum dibayar", nv], ["berapa vendor yang belum lunas", nv], ["ada berapa vendor yang belum kita bayar", nv], ["jumlah vendor yang belum kita bayar", nv], ["jumlah vendor yang masih harus kita bayar", nv], ["berapa banyak vendor yang belum dibayar", nv], ["vendor yang belum dibayar ada berapa", nv],
    ["berapa faktur klien yang belum lunas", fk], ["jumlah faktur penjualan yang belum dibayar", fk], ["ada berapa faktur penjualan belum lunas", fk], ["berapa faktur penjualan yang belum dibayar klien", fk], ["berapa faktur vendor yang belum lunas", fv], ["ada berapa faktur pembelian yang belum dibayar", fv], ["jumlah faktur vendor yang belum kita bayar", fv], ["berapa faktur pembelian yang belum kita bayar", fv],
    ["berapa faktur yang belum lunas", B], ["ada berapa faktur yang belum dibayar", B], ["jumlah faktur yang belum lunas", B], ["berapa banyak faktur belum lunas", B], ["jumlah faktur belum lunas berapa", B], ["berapa klien yang telat bayar", banyak("piutang", "nama", lewat(KINI))], ["jumlah klien yang telat bayar", banyak("piutang", "nama", lewat(KINI))], ["berapa klien", T],
    ["jumlah klien kita", T], ["berapa vendor kita", T], ["jumlah vendor", T], ["ada berapa klien baru", T], ["berapa klien yang lunas", T], ["berapa vendor yang sudah dibayar", T], ["jumlah klien 2026", T], ["berapa klien terbesar", T],
    ["ada berapa acara", ac()], ["jumlah acara", ac()], ["berapa banyak acara yang berjalan", ac(` AND p.status = 'BERJALAN'`)], ["jumlah acara yang masih berjalan", ac(` AND p.status = 'BERJALAN'`)], ["jumlah acara yang sudah selesai", ac(` AND p.status = 'SELESAI'`)], ["berapa acara yang rugi", rugiAcara], ["jumlah acara yang rugi", rugiAcara], ["ada berapa acara yang rugi", rugiAcara],
    ["berapa acara yang dibatalkan", T], ["jumlah faktur penjualan 2026", fjual(T26)], ["jumlah faktur penjualan november 2026", fjual(NOV)], ["ada berapa faktur penjualan bulan lalu", fjual(LALU)], ["jumlah faktur pembelian 2026", fjual(T26, "FakturPembelian")], ["berapa faktur pembelian bulan lalu", fjual(LALU, "FakturPembelian")], ["jumlah faktur penjualan SMARA 2026", fjual(T26, "FakturPenjualan", "smara")], ["berapa rupiah faktur penjualan yang belum lunas", P1],
    ["berapa klien SMARA yang belum bayar", banyak("piutang", "nama", "", "smara")], ["jumlah vendor Tapussa yang belum dibayar", banyak("utang", "nama", "", "tapussa")], ["berapa rupiah yang belum dibayar klien", P1], ["berapa rupiah utang kita", U1], ["jumlah utang kita", U1], ["jumlah piutang", P1], ["berapa karyawan kita", T], ["jumlah pembayaran vendor yang telat", T],
  ];

  const bertumpuk: Soal[] = [];
  const jam = (n: string, nilai: number) => `SELECT ${nilai} AS nilai /* ${n} */`;
  for (const [n, nilai, tempo] of KLIEN) { const q = jam(n, nilai), polos = n.replace(/^(PT|CV) /, ""); bertumpuk.push([`piutang ${polos} berapa`, q], [`piutang ${n}`, q], [`utang ${polos.toLowerCase()} ke kita`, q], [`${polos} belum bayar berapa`, q], [`berapa piutang dari ${polos}`, q], [`utang kita ke ${polos}`, T], [`piutang ${polos} yang lewat jatuh tempo`, tempo < KINI ? q : jam(n, 0)]); }
  for (const [n, nilai, tempo] of VENDOR) { const q = jam(n, nilai), polos = n.replace(/^(PT|CV) /, ""); bertumpuk.push([`utang ke ${polos} berapa`, q], [`utang ${n}`, q], [`utang kita ke ${polos.toLowerCase()}`, q], [`${polos} belum dibayar berapa`, q], [`piutang ${polos}`, T], [`utang ${polos} ke kita`, T], [`utang ke ${polos} yang lewat jatuh tempo`, tempo < KINI ? q : jam(n, 0)]); }
  bertumpuk.push(["nilai kontrak SMARA Night berapa", jam("SMARA Night", 33333333)], ["nilai kontrak acara SMARA Night", jam("SMARA Night", 33333333)], ["kontrak SMARA Night yang belum ditagih berapa", jam("SMARA Night", 33333333)], ["total nilai kontrak acara berapa", acara(`SUM(${KONTRAK})`, `p."perusahaanId" = '${U}'`).replace("p.nama, ", "")], ["omzet SMARA 2025", v("omzet", T25, "smara")], ["omzet SMARA oktober 2026", v("omzet", OKT, "smara")]);
  bertumpuk.push(["piutang SMARA", B], ["piutang SMARA berapa", B], ["piutang Tapussa berapa", B], ["utang ke SMARA", T], ["utang ke Bonanova", T], ["laba SMARA november 2026", v("laba", NOV, "smara")], ["laba SMARA Wedding Organizer", T], ["laba SMARA Wedding november 2026", T], ["biaya Smara Sound november 2026", T], ["saldo kas Tapussa Jaya", T], ["saldo kas Tapussa", v("saldo", [KINI, KINI], "tapussa")],
    ["piutang Garuda Pangan berapa", sisaDari("piutang", nama("PT Garuda Pangan"))], ["piutang PT Garuda Pangan", sisaDari("piutang", nama("PT Garuda Pangan"))], ["piutang SMARA Wedding Tenda", T], ["utang ke Sahara Food", T], ["utang ke Smara Sound Nusantara", T], ["piutang SMARA dibanding Tapussa", [v("piutang", [KINI, KINI], "smara"), v("piutang", [KINI, KINI], "tapussa")]]);

  const labaEvent = `SELECT SUM(b.kredit - b.debit) AS nilai FROM "BarisJurnal" b JOIN "Jurnal" j ON j.id = b."jurnalId" JOIN "Akun" a ON a.id = b."akunId" WHERE a.jenis IN ('PENDAPATAN', 'BEBAN') AND b."proyekId" IS NOT NULL AND j.sumber <> 'PENUTUP' AND ${di("j.tanggal", NOV)} AND j."perusahaanId" = '${U}'`, alias: Soal[] = [];
  for (const [kata, id] of [["D'Production", "utama"], ["dproduction", "utama"], ["d'pro", "utama"], ["dpro", "utama"], ["D'Production Event Organizer", "utama"], ["smara", "smara"], ["pt smara", "smara"], ["tapussa", "tapussa"], ["Tapussa Bhallika", "tapussa"], ["bonanova", "bonanova"], ["Bonanova Music", "bonanova"], ["Sahara Food", "sahara"], ["nawasena", "nawasena"], ["Nawasena Production", "nawasena"]] as const) alias.push([`laba ${kata} november 2026`, v("laba", NOV, id)], [`saldo kas ${kata} berapa`, v("saldo", [KINI, KINI], id)]);
  for (const kata of ["production", "organizer", "food", "music", "produksi", "event organizer", "makanan", "musik", "utama", "laporan", "uji", "perusahaan lain", "pro", "kantor", "sound", "pusat"]) alias.push([`laba ${kata} november 2026`, T], [`saldo kas ${kata} berapa`, T]);
  // "event" adalah kata biasa untuk acara
  alias.push(["laba event november 2026", labaEvent], ["omzet production berapa", T], ["biaya produksi november 2026", T], ["biaya music november 2026", T], ["pendapatan food 2026", T], ["saldo production", T], ["piutang production", T], ["omzet Nawasena Production 2026", v("omzet", T26, "nawasena")], ["omzet Bonanova Music 2026", v("omzet", T26, "bonanova")]);
  return { susulan, "susulan bertombol": tombol, "arah utang": arah, jumlah, "nama bertumpuk": bertumpuk, alias };
}
