/*
 * Pertanyaan data beserta jawaban pembandingnya dari SQL yang ditulis terpisah dari fungsi laporan aplikasi.
 * `pilih` adalah panggilan alat yang benar, dipakai server tiruan saat menguji alat tanpa Kimi.
 */
import { hariIniWib } from "@/lib/waktu";

export type TanyaUji = { tanya: string; sql: string; pilih: Record<string, unknown>; lalu?: { tanya: string; pilih: Record<string, unknown> }; aktif?: string | null; nama?: boolean };
export const KINI = hariIniWib(), T = Number(KINI.slice(0, 4)), B = Number(KINI.slice(5, 7));
const dua = (n: number) => String(n).padStart(2, "0");
const akhir = (t: number, b: number) => `${t}-${dua(b)}-${dua(new Date(Date.UTC(t, b, 0)).getUTCDate())}`;
const batas = (x: string) => (x > KINI && x.slice(0, 4) === KINI.slice(0, 4) ? KINI : x);
export const bulan = (t: number, b: number, z = b): [string, string] => [`${t}-${dua(b)}-01`, batas(akhir(t, z))];
export const tahun = (t: number): [string, string] => [`${t}-01-01`, batas(`${t}-12-31`)];
const LALU: [number, number] = B === 1 ? [T - 1, 12] : [T, B - 1];

export const HARI = (k: string) => `((${k} AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Jakarta')::date`;
export const di = (k: string, [a, z]: [string, string]) => `${HARI(k)} BETWEEN '${a}' AND '${z}'`;
export const pt = (k: string, id: string | null) => (id ? ` AND ${k}."perusahaanId" = '${id}'` : "");
export const BUKU = `"BarisJurnal" b JOIN "Jurnal" j ON j.id = b."jurnalId" JOIN "Akun" a ON a.id = b."akunId"`;
export const PENDAPATAN = `CASE WHEN a.jenis = 'PENDAPATAN' THEN b.kredit - b.debit ELSE 0 END`, BEBAN = `CASE WHEN a.jenis = 'BEBAN' THEN b.debit - b.kredit ELSE 0 END`;
export const akrual = (isi: string, w: [string, string], id: string | null) => `SELECT COALESCE(SUM(${isi}), 0) AS nilai FROM ${BUKU} WHERE j.sumber <> 'PENUTUP' AND ${di("j.tanggal", w)}${pt("j", id)}`;
export const LABA = `${PENDAPATAN} - (${BEBAN})`;
/** Lawan dari baris kas, tanpa pendanaan dan investasi: sama dengan surplus kas operasi. */
export const OPERASI = `NOT a."kasBank" AND a.jenis <> 'MODAL' AND NOT (a.jenis = 'KEWAJIBAN' AND a.kode LIKE '2-2%') AND NOT (a.jenis = 'ASET' AND (a.kode LIKE '1-2%' OR a.kode LIKE '1-3%'))`;
export const KASNYA = `EXISTS (SELECT 1 FROM "BarisJurnal" k JOIN "Akun" ka ON ka.id = k."akunId" WHERE k."jurnalId" = j.id AND ka."kasBank")`;
export const kas = (w: [string, string], id: string | null) => `SELECT COALESCE(SUM(b.kredit - b.debit), 0) AS nilai FROM ${BUKU} WHERE ${OPERASI} AND ${KASNYA} AND ${di("j.tanggal", w)}${pt("j", id)}`;
export const saldo = (sampai: string, id: string | null, lain = "") => `SELECT SUM(b.debit - b.kredit) AS nilai FROM ${BUKU} WHERE a."kasBank" AND ${HARI("j.tanggal")} <= '${sampai}'${pt("j", id)}${lain}`;
export const gerakKas = (w: [string, string], id: string | null, syarat: string) => `SELECT COALESCE(SUM(b.kredit - b.debit), 0) AS nilai FROM ${BUKU} WHERE NOT a."kasBank" AND ${syarat} AND ${KASNYA} AND ${di("j.tanggal", w)}${pt("j", id)}`;
/** Sisa tiap faktur: total dikurangi pembayaran (dan uang muka untuk penjualan) sampai tanggalnya. */
export const sisa = (arah: "piutang" | "utang", sampai: string, id: string | null) => arah === "piutang"
  ? `SELECT f.id, f."jatuhTempo", p.nama, f.total - COALESCE(f."uangMuka", 0) - COALESCE((SELECT SUM(x.jumlah + x."potonganPajak") FROM "PenerimaanPenjualan" x WHERE x."fakturId" = f.id AND ${HARI("x.tanggal")} <= '${sampai}'), 0) - COALESCE((SELECT SUM(x.total) FROM "ReturPenjualan" x WHERE x."fakturId" = f.id AND x."statusPersetujuan" = 'DISETUJUI' AND ${HARI("x.tanggal")} <= '${sampai}'), 0) AS sisa FROM "FakturPenjualan" f JOIN "Pelanggan" p ON p.id = f."pelangganId" WHERE f.status <> 'DIBATALKAN' AND f."statusPersetujuan" = 'DISETUJUI' AND ${HARI("f.tanggal")} <= '${sampai}'${pt("f", id)}`
  : `SELECT f.id, f."jatuhTempo", p.nama, f.total - COALESCE((SELECT SUM(x.jumlah + x."potonganPajak") FROM "PembayaranPembelian" x WHERE x."fakturId" = f.id AND ${HARI("x.tanggal")} <= '${sampai}'), 0) - COALESCE((SELECT SUM(x.total) FROM "ReturPembelian" x WHERE x."fakturId" = f.id AND x."statusPersetujuan" = 'DISETUJUI' AND ${HARI("x.tanggal")} <= '${sampai}'), 0) AS sisa FROM "FakturPembelian" f JOIN "Pemasok" p ON p.id = f."pemasokId" WHERE f.status <> 'DIBATALKAN' AND f."statusPersetujuan" = 'DISETUJUI' AND ${HARI("f.tanggal")} <= '${sampai}'${pt("f", id)}`;
export const sisaTotal = (arah: "piutang" | "utang", sampai: string, id: string | null, lain = "") => `SELECT COALESCE(SUM(sisa), 0) AS nilai FROM (${sisa(arah, sampai, id)}) s WHERE sisa > 0${lain}`;
export const lewat = (sampai: string) => ` AND ${HARI(`"jatuhTempo"`)} < '${sampai}'`;
export const sisaTop = (arah: "piutang" | "utang", id: string | null, urut = "DESC") => `SELECT nama, SUM(sisa) AS nilai FROM (${sisa(arah, KINI, id)}) s WHERE sisa > 0 GROUP BY nama ORDER BY 2 ${urut} LIMIT 1`;
export const jualKe = (w: [string, string], id: string | null, lain = "") => `SELECT p.nama, SUM(b.kredit - b.debit) AS nilai FROM ${BUKU} JOIN "FakturPenjualan" f ON f."jurnalId" = j.id JOIN "Pelanggan" p ON p.id = f."pelangganId" WHERE a.jenis = 'PENDAPATAN' AND ${di("j.tanggal", w)}${pt("j", id)}${lain} GROUP BY p.nama ORDER BY 2 DESC LIMIT 1`;
export const beli = (w: [string, string], id: string | null, lain = "") => `FROM "FakturPembelian" f JOIN "Pemasok" p ON p.id = f."pemasokId" WHERE f.status <> 'DIBATALKAN' AND f."statusPersetujuan" = 'DISETUJUI' AND ${di("f.tanggal", w)}${pt("f", id)}${lain}`;
export const anggaran = `(SELECT r."proyekId", SUM(r.rencana) AS n FROM "BarisAnggaranProyek" r GROUP BY 1)`;
/** Nilai kontrak contoh berasal dari pesanan penjualannya. */
export const proyek = (isi: string, id: string | null, lain = "") => `SELECT p.nama, ${isi} AS nilai FROM "Proyek" p LEFT JOIN ${anggaran} g ON g."proyekId" = p.id LEFT JOIN (SELECT "proyekId", SUM(total) AS n FROM "PesananPenjualan" GROUP BY 1) k ON k."proyekId" = p.id WHERE TRUE${pt("p", id)}${lain}`;
export const menunggu = (id: string | null) => ["FakturPenjualan", "FakturPembelian", "DokumenKas", "PenyesuaianPersediaan", "PeminjamanBarang", "LaporanKerusakanBarang", "AsetTetap", "Penggajian", "TalanganMitra", "PembayaranMitra", "SetoranPph21", "AlokasiBiayaProyek"].map((t) => `(SELECT COUNT(*) FROM "${t}" x WHERE x."statusPersetujuan" = 'MENUNGGU'${pt("x", id)})`).join(" + ");

const U = "utama", S = "smara", P = "tapussa";
const lr = (fokus = "laba", x = {}) => ({ alat: "laba_rugi", fokus, ...x }), ak = { basis: "akrual" };
const q = (tanya: string, sql: string, pilih: Record<string, unknown>, lain: Partial<TanyaUji> = {}): TanyaUji => ({ tanya, sql, pilih, aktif: U, ...lain });

export const TANYA_DATA: TanyaUji[] = [
  // laba rugi
  q("laba bulan ini berapa?", kas(bulan(T, B), U), lr("laba", { periode: "bulan_ini" })),
  q("laba bulan lalu", kas(bulan(...LALU), U), lr("laba", { periode: "bulan_lalu" })),
  q("untung kita tahun 2025 berapa", kas(tahun(2025), U), lr()),
  q("laba bersih akrual 2024", akrual(LABA, tahun(2024), U), lr("laba", ak)),
  q("laba akrual SMARA tahun 2025 berapa", akrual(LABA, tahun(2025), S), lr("laba", { ...ak, perusahaan: S })),
  q("laba akrual semua perusahaan tahun lalu", akrual(LABA, tahun(T - 1), null), lr("laba", { ...ak, perusahaan: "semua" })),
  q("pendapatan akrual kuartal 2 2026", akrual(PENDAPATAN, bulan(2026, 4, 6), U), lr("pendapatan", ak)),
  q("beban akrual maret 2025 berapa ya", akrual(BEBAN, bulan(2025, 3), U), lr("beban", ak)),
  q("total pengeluaran akrual Tapussa november 2026", akrual(BEBAN, bulan(2026, 11), P), lr("beban", { ...ak, perusahaan: P })),
  q("margin laba akrual 2025 berapa persen", `SELECT ROUND(100 * SUM(${LABA}) / SUM(${PENDAPATAN}), 2) AS nilai FROM ${BUKU} WHERE j.sumber <> 'PENUTUP' AND ${di("j.tanggal", tahun(2025))}${pt("j", U)}`, lr("margin", ak)),
  q("rugi atau untung kita di agustus 2024?", kas(bulan(2024, 8), U), lr()),
  q("bulan mana laba akrual paling besar di 2025", `SELECT MAX(n) AS nilai FROM (SELECT SUM(${LABA}) AS n FROM ${BUKU} WHERE j.sumber <> 'PENUTUP' AND ${di("j.tanggal", tahun(2025))}${pt("j", U)} GROUP BY date_trunc('month', ${HARI("j.tanggal")})) x`, lr("laba", { ...ak, bagi: "bulan" })),
  q("bulan apa laba akrual paling kecil tahun 2024", `SELECT MIN(n) AS nilai FROM (SELECT SUM(${LABA}) AS n FROM ${BUKU} WHERE j.sumber <> 'PENUTUP' AND ${di("j.tanggal", tahun(2024))}${pt("j", U)} GROUP BY date_trunc('month', ${HARI("j.tanggal")})) x`, lr("laba", { ...ak, bagi: "bulan", urut: "terkecil" })),
  q("perusahaan mana yang laba akrualnya paling besar tahun 2026", `SELECT MAX(n) AS nilai FROM (SELECT SUM(${LABA}) AS n FROM ${BUKU} WHERE j.sumber <> 'PENUTUP' AND ${di("j.tanggal", tahun(2026))} GROUP BY j."perusahaanId") x`, lr("laba", { ...ak, bagi: "perusahaan" })),
  q("bandingkan laba akrual 2024 dan 2025", akrual(LABA, tahun(2025), U), lr("laba", ak)),
  q("biaya akrual terbesar tahun 2026 apa?", `SELECT a.nama, SUM(b.debit - b.kredit) AS nilai FROM ${BUKU} WHERE a.jenis = 'BEBAN' AND j.sumber <> 'PENUTUP' AND ${di("j.tanggal", tahun(2026))}${pt("j", U)} GROUP BY a.nama ORDER BY 2 DESC LIMIT 1`, lr("beban", { ...ak, daftar: true, batas: 1 }), { nama: true }),
  q("kalau bulan sebelumnya?", kas(bulan(...LALU), U), lr("laba", { periode: "bulan_lalu", lanjut: true }), { lalu: { tanya: "laba bulan ini berapa?", pilih: lr("laba", { periode: "bulan_ini" }) } }),
  q("kalau SMARA?", akrual(LABA, tahun(2025), S), lr("laba", { ...ak, perusahaan: S, lanjut: true }), { lalu: { tanya: "laba akrual tahun 2025 berapa", pilih: lr("laba", ak) } }),
  q("per perusahaan gimana?", `SELECT MAX(n) AS nilai FROM (SELECT SUM(${LABA}) AS n FROM ${BUKU} WHERE j.sumber <> 'PENUTUP' AND ${di("j.tanggal", tahun(2025))} GROUP BY j."perusahaanId") x`, lr("laba", { ...ak, bagi: "perusahaan", lanjut: true }), { lalu: { tanya: "laba akrual tahun 2025 berapa", pilih: lr("laba", ak) } }),
  // kas
  q("saldo kas sekarang berapa", saldo(KINI, U), { alat: "saldo_kas", fokus: "saldo" }),
  q("uang di bank ada berapa?", saldo(KINI, U, ` AND a.nama ILIKE '%bank%'`), { alat: "saldo_kas", fokus: "saldo", cari: "bank" }),
  q("saldo kas dan bank semua perusahaan", saldo(KINI, null), { alat: "saldo_kas", fokus: "saldo", perusahaan: "semua" }),
  q("berapa saldo kas per akhir 2025", saldo("2025-12-31", U), { alat: "saldo_kas", fokus: "saldo" }),
  q("arus kas operasi tahun 2025 berapa", gerakKas(tahun(2025), U, OPERASI), { alat: "arus_kas", fokus: "operasi" }),
  q("kas naik atau turun berapa di oktober 2026", gerakKas(bulan(2026, 10), U, "TRUE"), { alat: "arus_kas", fokus: "kenaikan" }),
  q("berapa kas akhir Tapussa bulan juni 2025", saldo("2025-06-30", P), { alat: "arus_kas", fokus: "kas_akhir", perusahaan: P }),
  // piutang dan utang
  q("total piutang sekarang", sisaTotal("piutang", KINI, U), { alat: "piutang", fokus: "total" }),
  q("siapa klien yang piutangnya paling besar?", sisaTop("piutang", U), { alat: "piutang", fokus: "total", daftar: true, batas: 1 }, { nama: true }),
  q("piutang yang lewat jatuh tempo berapa", sisaTotal("piutang", KINI, U, lewat(KINI)), { alat: "piutang", fokus: "jatuh_tempo" }),
  q("berapa faktur yang belum dibayar klien", `SELECT COUNT(*) AS nilai FROM (${sisa("piutang", KINI, U)}) s WHERE sisa > 0`, { alat: "piutang", fokus: "jumlah_faktur" }),
  q("piutang PT Bintang Selatan berapa?", sisaTotal("piutang", KINI, U, " AND nama = 'PT Bintang Selatan'"), { alat: "piutang", fokus: "total", cari: "PT Bintang Selatan" }),
  q("piutang semua perusahaan berapa", sisaTotal("piutang", KINI, null), { alat: "piutang", fokus: "total", perusahaan: "semua" }),
  q("total utang kita ke vendor", sisaTotal("utang", KINI, U), { alat: "utang", fokus: "total" }),
  q("vendor mana yang utangnya paling banyak?", sisaTop("utang", U), { alat: "utang", fokus: "total", daftar: true, batas: 1 }, { nama: true }),
  q("utang SMARA berapa", sisaTotal("utang", KINI, S), { alat: "utang", fokus: "total", perusahaan: S }),
  q("piutang per akhir juni 2026 berapa", sisaTotal("piutang", "2026-06-30", U), { alat: "piutang", fokus: "total" }),
  q("hutang ke CV Tenda Makmur masih berapa", sisaTotal("utang", KINI, U, " AND nama = 'CV Tenda Makmur'"), { alat: "utang", fokus: "total", cari: "CV Tenda Makmur" }),
  // penjualan dan pembelian
  q("total penjualan 2025 berapa", akrual(PENDAPATAN, tahun(2025), U), { alat: "penjualan", fokus: "total" }),
  q("klien terbesar tahun 2025 siapa", jualKe(tahun(2025), U), { alat: "penjualan", fokus: "total", daftar: true, batas: 1 }, { nama: true }),
  q("omzet dari PT Garuda Pangan tahun 2024 dan 2025 berapa", jualKe(tahun(2025), U, " AND p.nama = 'PT Garuda Pangan'"), { alat: "penjualan", fokus: "total", cari: "PT Garuda Pangan" }),
  q("ada berapa faktur penjualan di 2026", `SELECT COUNT(*) AS nilai FROM "FakturPenjualan" f WHERE f."statusPersetujuan" = 'DISETUJUI' AND ${di("f.tanggal", tahun(2026))}${pt("f", U)}`, { alat: "penjualan", fokus: "jumlah_faktur" }),
  q("berapa penjualan semester 1 2026", akrual(PENDAPATAN, bulan(2026, 1, 6), U), { alat: "penjualan", fokus: "total" }),
  q("total belanja ke vendor tahun 2025", `SELECT SUM(f.total) AS nilai ${beli(tahun(2025), U)}`, { alat: "pembelian", fokus: "total" }),
  q("vendor yang paling banyak kita belanjakan di 2026 siapa", `SELECT p.nama, SUM(f.total) AS nilai ${beli(tahun(2026), U)} GROUP BY p.nama ORDER BY 2 DESC LIMIT 1`, { alat: "pembelian", fokus: "total", daftar: true, batas: 1 }, { nama: true }),
  q("pembelian oktober 2026 berapa", `SELECT SUM(f.total) AS nilai ${beli(bulan(2026, 10), U)}`, { alat: "pembelian", fokus: "total" }),
  q("belanja ke PT Sound Nusantara total berapa tahun 2025", `SELECT SUM(f.total) AS nilai ${beli(tahun(2025), U, " AND p.nama = 'PT Sound Nusantara'")}`, { alat: "pembelian", fokus: "total", cari: "PT Sound Nusantara" }),
  // stok
  q("stok Kursi Futura berapa", `SELECT SUM(s.jumlah) AS nilai FROM "StokBarang" s JOIN "Barang" b ON b.id = s."barangId" WHERE b.nama = 'Kursi Futura'`, { alat: "stok", fokus: "jumlah", cari: "Kursi Futura" }),
  q("nilai persediaan sekarang berapa", `SELECT SUM(s.jumlah * b."hargaBeli") AS nilai FROM "StokBarang" s JOIN "Barang" b ON b.id = s."barangId" WHERE b.jenis = 'BARANG'${pt("b", U)}`, { alat: "stok", fokus: "nilai" }),
  q("barang apa yang stoknya paling sedikit di SMARA", `SELECT b.nama, SUM(s.jumlah) AS nilai FROM "StokBarang" s JOIN "Barang" b ON b.id = s."barangId" WHERE s.jumlah <> 0${pt("b", S)} GROUP BY b.nama ORDER BY 2 LIMIT 1`, { alat: "stok", fokus: "jumlah", daftar: true, urut: "terkecil", batas: 1, perusahaan: S }, { nama: true }),
  q("ada berapa jenis barang di stok Tapussa", `SELECT COUNT(DISTINCT b.id) AS nilai FROM "StokBarang" s JOIN "Barang" b ON b.id = s."barangId" WHERE TRUE${pt("b", P)}`, { alat: "stok", fokus: "jenis", perusahaan: P }),
  // proyek
  q("proyek mana yang nilai kontraknya paling besar", `${proyek("k.n", U, " AND k.n IS NOT NULL")} ORDER BY 2 DESC LIMIT 1`, { alat: "proyek", fokus: "kontrak", daftar: true, batas: 1 }, { nama: true }),
  q("berapa proyek yang masih berjalan di Tapussa", `SELECT COUNT(*) AS nilai FROM "Proyek" p WHERE p.status = 'BERJALAN'${pt("p", P)}`, { alat: "proyek", fokus: "jumlah", status: "BERJALAN", perusahaan: P }),
  q("total anggaran NET proyek tahun 2025 berapa", `SELECT SUM(r.rencana) AS nilai FROM "BarisAnggaranProyek" r JOIN "Proyek" p ON p.id = r."proyekId" WHERE ${di(`p."tanggalMulai"`, tahun(2025))}${pt("p", U)}`, { alat: "proyek", fokus: "anggaran" }),
  q("event mana yang margin persennya paling kecil di 2026", `${proyek("ROUND(100 * (k.n - g.n) / k.n, 1)", U, ` AND g.n > 0 AND ${di(`p."tanggalMulai"`, tahun(2026))}`)} ORDER BY 2 LIMIT 1`, { alat: "proyek", fokus: "margin_persen", daftar: true, urut: "terkecil", batas: 1 }, { nama: true }),
  q("biaya aktual semua proyek SMARA tahun 2026", `SELECT SUM(b.debit - b.kredit) AS nilai FROM ${BUKU} JOIN "Proyek" p ON p.id = b."proyekId" WHERE a.jenis = 'BEBAN' AND ${di("j.tanggal", tahun(2026))}${pt("p", S)}`, { alat: "proyek", fokus: "aktual", perusahaan: S }),
  q("berapa event yang kita kerjakan tahun 2024", `SELECT COUNT(*) AS nilai FROM "Proyek" p WHERE ${di(`p."tanggalMulai"`, tahun(2024))}${pt("p", U)}`, { alat: "proyek", fokus: "jumlah" }),
  // rancangan, vendor, target, persetujuan
  q("berapa rancangan RAB yang menunggu disetujui", `SELECT COUNT(*) AS nilai FROM "RancanganEvent" r WHERE r."statusPersetujuan" = 'MENUNGGU'`, { alat: "rancangan", fokus: "menunggu", perusahaan: "semua" }, { aktif: null }),
  q("harga jual rancangan Gathering Kantor berapa", `SELECT s."totalHarga" AS nilai FROM "PersetujuanRancangan" s JOIN "RancanganEvent" r ON r.id = s."rancanganId" WHERE r.nama LIKE 'Gathering Kantor%'`, { alat: "rancangan", fokus: "harga", cari: "Gathering Kantor" }),
  q("vendor mana yang punya Panel LED P3?", `SELECT COUNT(DISTINCT "pemasokId") AS nilai FROM "BarangPemasok" WHERE nama = 'Panel LED P3'`, { alat: "vendor_barang", fokus: "jumlah_vendor", cari: "Panel LED P3" }),
  q("harga NET termurah untuk Kursi Tiffany berapa", `SELECT MIN("netSatuan") AS nilai FROM "BarangPemasok" WHERE nama = 'Kursi Tiffany'`, { alat: "vendor_barang", fokus: "termurah", cari: "Kursi Tiffany" }),
  q("target laba tahun ini berapa", `SELECT laba AS nilai FROM "TargetKeuangan" WHERE lingkup = 'utama' AND tahun = ${T} AND dasar = 'PROYEK'`, { alat: "target_forecast", fokus: "target" }),
  q("target laba sudah tercapai berapa persen", `SELECT ROUND(100 * SUM(${LABA}) / (SELECT laba FROM "TargetKeuangan" WHERE lingkup = 'utama' AND tahun = ${T} AND dasar = 'PROYEK'), 2) AS nilai FROM ${BUKU} WHERE j.sumber <> 'PENUTUP' AND b."proyekId" IS NOT NULL AND ${HARI("j.tanggal")} BETWEEN '${T}-01-01' AND '${T}-12-31'${pt("j", U)}`, { alat: "target_forecast", fokus: "capaian" }),
  q("ada berapa dokumen yang menunggu persetujuan", `SELECT ${menunggu(U)} AS nilai`, { alat: "menunggu_persetujuan", fokus: "jumlah" }),
  q("dokumen nunggu persetujuan di semua perusahaan berapa", `SELECT ${menunggu(null)} AS nilai`, { alat: "menunggu_persetujuan", fokus: "jumlah", perusahaan: "semua" }),
];
