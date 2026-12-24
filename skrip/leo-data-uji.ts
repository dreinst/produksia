/*
 * 120 pertanyaan uji Leo data, ditulis 24 Desember 2026 sebelum kodenya diperbaiki dari temuan audit. TERBUKA dipakai
 * selama perbaikan, SISIHAN hanya dijalankan di akhir. `sql` null berarti Leo tidak punya angkanya: jawaban yang benar
 * adalah mengaku belum bisa atau menawarkan pilihan. Pembandingnya SQL terpisah dari fungsi laporan aplikasi.
 */
import { akrual, beli, BEBAN, BUKU, di, gerakKas, HARI, jualKe, kas, KASNYA, KINI, LABA, lewat, OPERASI, PENDAPATAN, pt, saldo, sisa, sisaTop, sisaTotal } from "./leo-data-pertanyaan";

export type UjiData = { tanya: string; sql: string | null; aktif: string | null; nama?: boolean; lalu?: string };
export const U = "utama", S = "smara", P = "tapussa";
type W = [string, string];
export const w = (a: string, z = KINI): W => [a, z];
export const t = (tanya: string, sql: string | null, lain: Partial<UjiData> = {}): UjiData => ({ tanya, sql, aktif: U, ...lain });
export const laba = (x: W, id: string | null = U) => akrual(LABA, x, id), omzet = (x: W, id: string | null = U) => akrual(PENDAPATAN, x, id), beban = (x: W, id: string | null = U) => akrual(BEBAN, x, id);
export const akunKas = (x: W, nama: string, id: string | null = U) => `SELECT COALESCE(SUM(b.debit - b.kredit), 0) AS nilai FROM ${BUKU} WHERE a.nama ILIKE '%${nama}%' AND ${KASNYA} AND ${di("j.tanggal", x)}${pt("j", id)}`;
/** Nilai kontrak dari pesanan dikurangi biaya nyata dari jurnal. */
/** Seperti kolom "Kontrak / penawaran" di Keuangan Proyek: pesanan, atau isian manual bila belum ada pesanan. */
export const KONTRAK = `COALESCE(NULLIF((SELECT COALESCE(SUM(total), 0) FROM "PesananPenjualan" o WHERE o."proyekId" = p.id), 0), p."nilaiKontrak", 0)`;
export const NYATA = `(SELECT COALESCE(SUM(b.debit - b.kredit), 0) FROM ${BUKU} WHERE b."proyekId" = p.id AND a.jenis = 'BEBAN' AND j.sumber <> 'PENUTUP')`;
export const RENCANA = `(SELECT COALESCE(SUM(rencana), 0) FROM "BarisAnggaranProyek" r WHERE r."proyekId" = p.id)`;
export const acara = (isi: string, syarat: string, urut = "") => `SELECT p.nama, ${isi} AS nilai FROM "Proyek" p WHERE ${syarat} ${urut}`;
export const labaAcara = (nama: string) => acara(`${KONTRAK} - ${NYATA}`, `p.nama = '${nama}'`);
export const urutLaba = (id: string, arah: string, lain = "") => acara(`${KONTRAK} - ${NYATA}`, `p."perusahaanId" = '${id}' AND ${NYATA} > 0${lain}`, `ORDER BY 2 ${arah} LIMIT 1`);
export const jurnalProyek = (isi: string, x: W, id: string | null = U) => `SELECT COALESCE(SUM(${isi}), 0) AS nilai FROM ${BUKU} WHERE b."proyekId" IS NOT NULL AND j.sumber <> 'PENUTUP' AND ${di("j.tanggal", x)}${pt("j", id)}`;
export const bayar = (x: W, id: string | null = U, lain = "") => `SELECT COALESCE(SUM(x.jumlah), 0) AS nilai FROM "PembayaranPembelian" x JOIN "Pemasok" p ON p.id = x."pemasokId" WHERE ${di("x.tanggal", x)}${pt("x", id)}${lain}`;
export const terima = (x: W, id: string | null = U, lain = "") => `SELECT COALESCE(SUM(x.jumlah), 0) AS nilai FROM "PenerimaanPenjualan" x JOIN "Pelanggan" p ON p.id = x."pelangganId" WHERE ${di("x.tanggal", x)}${pt("x", id)}${lain}`;
export const belanja = (x: W, id: string | null = U, lain = "") => `SELECT COALESCE(SUM(f.total), 0) AS nilai ${beli(x, id, `${lain} AND f.status <> 'DIBATALKAN'`)}`;
export const puncak = (x: W, arah = "MAX", id = U) => `SELECT ${arah}(n) AS nilai FROM (SELECT SUM(${LABA}) AS n FROM ${BUKU} WHERE j.sumber <> 'PENUTUP' AND ${di("j.tanggal", x)}${pt("j", id)} GROUP BY date_trunc('month', ${HARI("j.tanggal")})) x`;

export const TERBUKA: UjiData[] = [
  // penanda waktu
  t("laba akrual 3 sampai 18 oktober 2026 berapa", laba(w("2026-10-03", "2026-10-18"))),
  t("laba akrual dari tanggal 1 sampai 15 september 2026", laba(w("2026-09-01", "2026-09-15"))),
  t("beban akrual 10-25 agustus 2025", beban(w("2025-08-10", "2025-08-25"))),
  t("omzet akrual 25 desember 2025 sampai 15 januari 2026", omzet(w("2025-12-25", "2026-01-15"))),
  t("laba akrual sejak september berapa", laba(w("2026-09-01"))),
  t("pengeluaran kas sejak 5 november 2026", `SELECT COALESCE(SUM(b.debit - b.kredit), 0) AS nilai FROM ${BUKU} WHERE ${OPERASI} AND a.jenis <> 'PENDAPATAN' AND NOT (a.kode LIKE '1-13%') AND NOT (a.kode LIKE '2-12%') AND NOT (a.kode LIKE '2-13%') AND ${KASNYA} AND ${di("j.tanggal", w("2026-11-05"))}${pt("j", U)}`),
  t("laba akrual empat bulan terakhir", laba(w("2026-09-01"))),
  t("omzet akrual 6 bulan terakhir berapa", omzet(w("2026-07-01"))),
  t("laba akrual semester 2 tahun lalu berapa", laba(w("2025-07-01", "2025-12-31"))),
  t("omzet akrual kuartal 3 tahun lalu", omzet(w("2025-07-01", "2025-09-30"))),
  t("laba akrual q2 2024", laba(w("2024-04-01", "2024-06-30"))),
  t("laba akrual 10/11/2026 berapa", laba(w("2026-11-10", "2026-11-10"))),
  t("omzet akrual 01/07/2025 sampai 31/08/2025", omzet(w("2025-07-01", "2025-08-31"))),
  t("laba akrual bulan 9 tahun 2025", laba(w("2025-09-01", "2025-09-30"))),
  t("laba akrual jul-sep 2025 berapa", laba(w("2025-07-01", "2025-09-30"))),
  t("laba akrual nopember 2025", laba(w("2025-11-01", "2025-11-30"))),
  t("laba akrual awal tahun sampai april 2026", laba(w("2026-01-01", "2026-04-30"))),
  t("laba akrual awal bulan lalu berapa", null),
  t("omzet pas lebaran kemarin berapa", null),
  t("laba pertengahan tahun 2025 berapa", null),
  t("laba tiga bulan pertama 2025 berapa", kas(w("2025-01-01", "2025-03-31"), U)),
  t("laba akrual 2024 sampai 2025", laba(w("2024-01-01", "2025-12-31"))),
  t("saldo kas per 15/09/2026", saldo("2026-09-15", U)),
  t("piutang per 31 maret 2026 berapa", sisaTotal("piutang", "2026-03-31", U)),
  t("berapa kas kita akhir tahun lalu", saldo("2025-12-31", U)),
  // laba acara
  t("untung event Zamrud Fair berapa", labaAcara("Zamrud Fair")),
  t("laba acara Opal Night berapa", null),
  t("laba bersih proyek Pameran Nusantara 53", labaAcara("Pameran Nusantara 53")),
  t("event mana yang paling untung", urutLaba(U, "DESC"), { nama: true }),
  t("acara apa yang labanya paling kecil", urutLaba(U, "ASC"), { nama: true }),
  t("event SMARA yang paling untung apa", urutLaba(S, "DESC"), { nama: true }),
  t("laba semua proyek bulan september 2026", jurnalProyek(LABA, w("2026-09-01", "2026-09-30"))),
  t("biaya aktual proyek bulan oktober 2026 berapa", jurnalProyek(BEBAN, w("2026-10-01", "2026-10-31"))),
  t("berapa persen margin acara Topaz Kosong", null, { aktif: S }),
  // ukuran
  t("berapa yang sudah kita bayar ke vendor bulan oktober 2026", bayar(w("2026-10-01", "2026-10-31"))),
  t("total pembayaran ke CV Tenda Makmur tahun 2025", bayar(w("2025-01-01", "2025-12-31"), U, " AND p.nama = 'CV Tenda Makmur'")),
  t("uang yang diterima dari PT Garuda Pangan tahun 2025 berapa", terima(w("2025-01-01", "2025-12-31"), U, " AND p.nama = 'PT Garuda Pangan'")),
  t("tagihan vendor yang masuk november 2026 berapa", belanja(w("2026-11-01", "2026-11-30"))),
  t("prediksi omzet bulan depan", null),
  t("target omzet tahun ini berapa", null),
  t("rata-rata omzet per bulan 2025 berapa", null),
  t("cicilan bank kita sisa berapa", null),
  t("berapa penawaran yang masih terbuka", null),
  t("perkiraan laba tahun 2028", null),
  t("berapa jumlah karyawan kita", null),
  t("total nilai kontrak event yang sudah selesai di 2025", acara(`SUM(${KONTRAK})`, `p."perusahaanId" = 'utama' AND p.status = 'SELESAI' AND ${di(`p."tanggalMulai"`, w("2025-01-01", "2025-12-31"))}`).replace("p.nama, ", "")),
  // tabel bulanan dan tanpa kata tanya
  t("laba akrual per bulan 2024", puncak(w("2024-01-01", "2024-12-31"))),
  t("omzet akrual tahun 2024", omzet(w("2024-01-01", "2024-12-31"))),
  t("saldo bank", saldo(KINI, U, " AND a.nama ILIKE '%bank%'")),
  t("piutang CV Lintas Kreasi", sisaTotal("piutang", KINI, U, " AND nama = 'CV Lintas Kreasi'")),
  t("utang vendor", sisaTotal("utang", KINI, U)),
  t("kontrak Kirana Expo", acara(KONTRAK, "p.nama = 'Kirana Expo'")),
  t("bbm agustus 2026", akunKas(w("2026-08-01", "2026-08-31"), "BBM")),
  t("anggaran proyek Wisuda Merdeka 61", acara(RENCANA, "p.nama = 'Wisuda Merdeka 61'")),
  // perusahaan
  t("laba akrual smara agustus sampai oktober 2025", laba(w("2025-08-01", "2025-10-31"), S)),
  t("omzet akrual tapussa sejak juli 2026", omzet(w("2026-07-01"), P)),
  t("utang semua perusahaan yang lewat jatuh tempo", sisaTotal("utang", KINI, null, lewat(KINI))),
  t("laba PT Maju Terus tahun ini berapa", null),
  // lanjutan
  t("kalau tahun sebelumnya?", laba(w("2024-01-01", "2024-12-31")), { lalu: "laba akrual tahun 2025 berapa" }),
  t("kalau dari tanggal 1 sampai 10?", null, { lalu: "saldo kas sekarang berapa" }),
];

export const SISIHAN: UjiData[] = [
  t("laba akrual 7 sampai 21 november 2025 berapa", laba(w("2025-11-07", "2025-11-21"))),
  t("omzet akrual tgl 1 s/d 20 desember 2026", omzet(w("2026-12-01", "2026-12-20"))),
  t("beban akrual 5 maret 2026 hingga 12 april 2026", beban(w("2026-03-05", "2026-04-12"))),
  t("laba akrual 1-10-2026 sampai 15-10-2026", laba(w("2026-10-01", "2026-10-15"))),
  t("laba akrual november 2025 sampai februari 2026", laba(w("2025-11-01", "2026-02-28"))),
  t("laba akrual mulai juni 2026 berapa", laba(w("2026-06-01"))),
  t("omzet akrual dari agustus 2026 sampai sekarang", omzet(w("2026-08-01"))),
  t("beban akrual lima bulan terakhir", beban(w("2026-08-01"))),
  t("laba akrual 2 tahun terakhir berapa", laba(w("2025-01-01"))),
  t("laba akrual semester 1 tahun ini", laba(w("2026-01-01", "2026-06-30"))),
  t("omzet akrual triwulan 4 2024", omzet(w("2024-10-01", "2024-12-31"))),
  t("laba akrual kuartal lalu berapa", laba(w("2026-07-01", "2026-09-30"))),
  t("omzet akrual 12/08/2025 berapa", omzet(w("2025-08-12", "2025-08-12"))),
  t("beban akrual bulan 3 2026", beban(w("2026-03-01", "2026-03-31"))),
  t("laba akrual apr-jun 2024", laba(w("2024-04-01", "2024-06-30"))),
  t("omzet akrual pebruari 2026 berapa", omzet(w("2026-02-01", "2026-02-28"))),
  t("laba akhir tahun 2025 berapa", null),
  t("omzet minggu pertama november berapa", null),
  t("laba waktu natal tahun lalu", null),
  t("laba beberapa bulan terakhir berapa", null),
  t("laba kapan-kapan di 2025 yang paling bagus bulan apa akrual", puncak(w("2025-01-01", "2025-12-31"))),
  t("laba akrual januari dan maret 2026", laba(w("2026-03-01", "2026-03-31"))),
  t("saldo kas 30 juni 2026 berapa", saldo("2026-06-30", U)),
  t("utang vendor per akhir september 2026", sisaTotal("utang", "2026-09-30", U)),
  t("kas semua perusahaan per 1/1/2026", saldo("2026-01-01", null)),
  t("laba event Kirana Expo berapa", labaAcara("Kirana Expo")),
  t("untung rugi acara Mega Rugi Show", null),
  t("laba acara Wisuda Merdeka 61 berapa", labaAcara("Wisuda Merdeka 61")),
  t("proyek apa yang paling menguntungkan tahun ini", null),
  t("5 event paling untung di tapussa", urutLaba(P, "DESC"), { nama: true }),
  t("acara mana yang tekor", null),
  t("laba proyek tahun 2024 berapa", jurnalProyek(LABA, w("2024-01-01", "2024-12-31"))),
  t("biaya proyek SMARA kuartal 4 2025", jurnalProyek(BEBAN, w("2025-10-01", "2025-12-31"), S)),
  t("margin event Zamrud Fair berapa persen", acara(`ROUND(100 * (${KONTRAK} - ${NYATA}) / ${KONTRAK}, 2)`, "p.nama = 'Zamrud Fair'")),
  t("pembayaran ke vendor tahun 2026 berapa", bayar(w("2026-01-01"))),
  t("uang masuk dari klien bulan november 2026 berapa", terima(w("2026-11-01", "2026-11-30"))),
  t("kita sudah bayar UD Rotan Timur berapa", bayar(w("2026-01-01"), U, " AND p.nama = 'UD Rotan Timur'")),
  t("belanja vendor SMARA semester 2 2025", belanja(w("2025-07-01", "2025-12-31"), S)),
  t("omzet kira-kira januari tahun depan", null),
  t("proyeksi pengeluaran bulan depan", null),
  t("rata-rata pengeluaran per bulan tahun ini", null),
  t("pinjaman bank sisa berapa", null),
  t("quotation yang ditolak ada berapa", null),
  t("berapa pajak ppn november 2026", null),
  t("berapa komisi sales bulan ini", null),
  t("nilai kontrak proyek yang mulai oktober 2026", acara(`SUM(${KONTRAK})`, `p."perusahaanId" = 'utama' AND ${di(`p."tanggalMulai"`, w("2026-10-01", "2026-10-31"))}`).replace("p.nama, ", "")),
  t("omzet akrual per bulan tahun 2025, mana paling kecil", `SELECT MIN(n) AS nilai FROM (SELECT SUM(${PENDAPATAN}) AS n FROM ${BUKU} WHERE j.sumber <> 'PENUTUP' AND ${di("j.tanggal", w("2025-01-01", "2025-12-31"))}${pt("j", U)} GROUP BY date_trunc('month', ${HARI("j.tanggal")})) x`),
  t("piutang Universitas Contoh", sisaTotal("piutang", KINI, U, " AND nama = 'Universitas Contoh'")),
  t("saldo kas", saldo(KINI, U)),
  t("beban akrual juli 2025", beban(w("2025-07-01", "2025-07-31"))),
  t("biaya konsumsi mei 2026", akunKas(w("2026-05-01", "2026-05-31"), "Konsumsi")),
  t("stok genset 60 kva", `SELECT SUM(s.jumlah) AS nilai FROM "StokBarang" s JOIN "Barang" b ON b.id = s."barangId" WHERE b.nama = 'Genset 60 kVA'`),
  t("arus kas operasi 1 juli sampai 30 september 2025", gerakKas(w("2025-07-01", "2025-09-30"), U, OPERASI)),
  t("vendor dengan utang terbesar di tapussa", sisaTop("utang", P), { nama: true }),
  t("klien terbesar kuartal 3 2026", jualKe(w("2026-07-01", "2026-09-30"), U), { nama: true }),
  t("omzet akrual semua perusahaan oktober sampai november 2026", omzet(w("2026-10-01", "2026-11-30"), null)),
  t("berapa faktur penjualan yang belum lunas di smara", `SELECT COUNT(*) AS nilai FROM (${sisa("piutang", KINI, S)}) s WHERE sisa > 0`),
  t("laba anak perusahaan di Bali berapa", null),
  t("kalau dua bulan terakhir?", omzet(w("2026-11-01")), { lalu: "omzet akrual oktober 2026 berapa" }),
  t("kalau yang tapussa?", omzet(w("2025-07-01", "2025-09-30"), P), { lalu: "omzet akrual kuartal 3 2025 berapa" }),
];
