/*
 * 60 pertanyaan uji Leo data, ditulis 24 Desember 2026 sebelum perbaikan audit putaran 3. TERBUKA3 dipakai selama
 * perbaikan, SISIHAN3 dijalankan sekali di akhir. `sql` null berarti angkanya tidak ada atau kalimatnya punya lebih dari
 * satu cara baca, jadi angka langsung adalah kesalahan.
 */
import { BUKU, di, HARI, jualKe, KASNYA, KINI, lewat, menunggu, OPERASI, saldo, sisaTop, sisaTotal } from "./leo-data-pertanyaan";
import { acara, akunKas, beban, belanja, jurnalProyek, laba, NYATA, omzet, P, RENCANA, S, t, terima, U, w, type UjiData } from "./leo-data-uji";

type W = [string, string];
const beda = (a: string, b: string) => `SELECT (${a}) - (${b}) AS nilai`;
const pt = (id: string | null) => (id ? ` AND j."perusahaanId" = '${id}'` : "");
const kasnya = (x: W, id: string | null, isi: string) => `SELECT COALESCE(SUM(${isi}), 0) AS nilai FROM ${BUKU} WHERE ${OPERASI} AND ${KASNYA} AND ${di("j.tanggal", x)}${pt(id)}`;
const surplus = (x: W, id: string | null = U) => kasnya(x, id, "b.kredit - b.debit"), masuk = (x: W, id: string | null = U) => kasnya(x, id, "b.kredit"), keluar = (x: W, id: string | null = U) => kasnya(x, id, "b.debit");
/** Sisa tagihan yang tanggal jatuh temponya di antara dua tanggal. */
const tempo = (arah: "piutang" | "utang", a: string, z = "2099-12-31") => sisaTotal(arah, KINI, U, ` AND ${HARI(`"jatuhTempo"`)} BETWEEN '${a}' AND '${z}'`);
const belumTempo = (arah: "piutang" | "utang") => beda(sisaTotal(arah, KINI, U), sisaTotal(arah, KINI, U, lewat(KINI)));
const bulanRugi = (x: W, isi: string, syarat: string) => `SELECT COUNT(*) AS nilai FROM (SELECT 1 FROM ${BUKU} WHERE ${syarat} AND ${di("j.tanggal", x)}${pt(U)} GROUP BY date_trunc('month', ${HARI("j.tanggal")}) HAVING SUM(${isi}) < 0) x`;
const LABA = `CASE WHEN a.jenis = 'PENDAPATAN' THEN b.kredit - b.debit WHEN a.jenis = 'BEBAN' THEN b.kredit - b.debit ELSE 0 END`;
const ptKas = (x: W, arah: string) => `SELECT ${arah}(n) AS nilai FROM (SELECT SUM(b.kredit - b.debit) AS n FROM ${BUKU} WHERE ${OPERASI} AND ${KASNYA} AND ${di("j.tanggal", x)} GROUP BY j."perusahaanId") x`;
const TARGET = `(SELECT laba FROM "TargetKeuangan" WHERE lingkup = 'utama' AND tahun = 2026 AND periode = 'TAHUN' AND dasar = 'PROYEK')`, REALISASI = `(${jurnalProyek(`CASE WHEN a.jenis IN ('PENDAPATAN','BEBAN') THEN b.kredit - b.debit ELSE 0 END`, w("2026-01-01"))})`;
const berjalan = `SELECT COUNT(*) AS nilai FROM "Proyek" WHERE status = 'BERJALAN' AND "perusahaanId" = 'utama'`;
const lebih = (nama: string) => acara(`${NYATA} - ${RENCANA}`, `p.nama = '${nama}'`);

export const TERBUKA3: UjiData[] = [
  t("laba akrual tanggal 1 sampai 15 bulan lalu berapa", laba(w("2026-11-01", "2026-11-15"))),
  t("omzet akrual tanggal 5 sampai 20 bulan lalu", omzet(w("2026-11-05", "2026-11-20"))),
  t("beban akrual 3-6 bulan terakhir berapa", null),
  t("utang yang mau jatuh tempo berapa", tempo("utang", KINI)),
  t("utang jatuh tempo bulan ini berapa", tempo("utang", "2026-12-01", "2026-12-31")),
  t("piutang yang bakal jatuh tempo berapa", tempo("piutang", KINI)),
  t("laba akrual naik berapa dari september ke oktober 2026", beda(laba(w("2026-10-01", "2026-10-31")), laba(w("2026-09-01", "2026-09-30")))),
  t("omzet akrual oktober 2025 vs 2026", omzet(w("2026-10-01", "2026-10-31"))),
  t("bulan apa saja yang rugi di 2026 secara akrual", bulanRugi(w("2026-01-01"), LABA, "j.sumber <> 'PENUTUP'")),
  t("siapa aja klien yang masih ngutang ke kita", sisaTop("piutang", U), { nama: true }),
  t("vendor yang belum kita bayar siapa aja", sisaTop("utang", U), { nama: true }),
  t("Kirana Expo lewat anggaran berapa", lebih("Kirana Expo")),
  t("bayar bensin bulan lalu berapa", akunKas(w("2026-11-01", "2026-11-30"), "bbm")),
  t("ongkos listrik tahun 2025 berapa", akunKas(w("2025-01-01", "2025-12-31"), "listrik")),
  t("uang masuk september 2026 berapa", masuk(w("2026-09-01", "2026-09-30"))),
  t("uang keluar minggu lalu berapa", keluar(w("2026-12-14", "2026-12-20"))),
  t("klien transfer berapa oktober 2026", terima(w("2026-10-01", "2026-10-31"))),
  t("Tapussa oktober 2026 untung nggak", surplus(w("2026-10-01", "2026-10-31"), P)),
  t("laba akrual semua perusahaan digabung 2024 berapa", laba(w("2024-01-01", "2024-12-31"), null)),
  t("tahun 2024 PT mana paling cuan", ptKas(w("2024-01-01", "2024-12-31"), "MAX")),
  t("acara yang masih jalan ada berapa", berjalan),
  t("barang apa yang stoknya kosong", null),
  t("piutang belum jatuh tempo berapa", belumTempo("piutang")),
  t("pengeluaran selain bensin november 2026", null),
  t("omzet per karyawan 2025 berapa", null),
  t("perlu aku setujui ada berapa dokumen", `SELECT ${menunggu(U)} AS nilai`),
  t("omzet Kala Cemara doang tahun 2026", beda(`SELECT x.nilai FROM (${jualKe(w("2026-01-01"), U, ` AND p.nama ILIKE '%kala cemara%'`)}) x`, `SELECT COALESCE(SUM(r.total), 0) FROM "ReturPenjualan" r JOIN "FakturPenjualan" f ON f.id = r."fakturId" JOIN "Pelanggan" p ON p.id = f."pelangganId" WHERE p.nama ILIKE '%kala cemara%' AND r."statusPersetujuan" = 'DISETUJUI'`)),
  t("berapa lagi sampai target laba 2026 tercapai", beda(`SELECT ${TARGET}`, REALISASI)),
  t("uang di bank sama kas totalnya berapa", saldo(KINI, U)),
  t("laba akrual rata-rata per bulan 2025", null),
];

export const SISIHAN3: UjiData[] = [
  t("laba akrual tanggal 10 sampai 25 bulan lalu", laba(w("2026-11-10", "2026-11-25"))),
  t("pembelian tanggal 1 sampai 20 bulan lalu berapa", belanja(w("2026-11-01", "2026-11-20"))),
  t("laba akrual 2-3 bulan terakhir", null),
  t("tagihan vendor yang akan jatuh tempo berapa", tempo("utang", KINI)),
  t("utang yang hampir jatuh tempo berapa", tempo("utang", KINI)),
  t("utang jatuh tempo minggu depan berapa", tempo("utang", "2026-12-28", "2027-01-03")),
  t("omzet akrual turun berapa dari agustus ke september 2026", beda(omzet(w("2026-08-01", "2026-08-31")), omzet(w("2026-09-01", "2026-09-30")))),
  t("beban akrual nov 2025 vs nov 2026", beban(w("2026-11-01", "2026-11-30"))),
  t("bulan mana saja yang rugi tahun 2026", bulanRugi(w("2026-01-01"), "b.kredit - b.debit", `${OPERASI} AND ${KASNYA}`)),
  t("siapa yang utang ke kita paling banyak", sisaTop("piutang", U), { nama: true }),
  t("vendor mana aja yang harus kita bayar", sisaTop("utang", U), { nama: true }),
  t("Pameran Akbar 2 over budget berapa", lebih("Pameran Akbar 2")),
  t("biaya makan oktober 2026", akunKas(w("2026-10-01", "2026-10-31"), "konsumsi")),
  t("bayar listrik setahun terakhir berapa", akunKas(w("2026-01-01"), "listrik")),
  t("duit masuk agustus 2026", masuk(w("2026-08-01", "2026-08-31"))),
  t("uang keluar bulan ini berapa", keluar(w("2026-12-01"))),
  t("klien sudah bayar berapa november 2026", terima(w("2026-11-01", "2026-11-30"))),
  t("SMARA untung ga tahun 2025", surplus(w("2025-01-01", "2025-12-31"), S)),
  t("omzet akrual gabungan semua PT 2025", omzet(w("2025-01-01", "2025-12-31"), null)),
  t("PT mana yang paling rugi november 2026", ptKas(w("2026-11-01", "2026-11-30"), "MIN")),
  t("event yang lagi jalan apa aja", berjalan),
  t("barang yang hampir habis ada berapa", `SELECT COUNT(*) AS nilai FROM (SELECT b.id FROM "Barang" b JOIN "StokBarang" s ON s."barangId" = b.id WHERE b."perusahaanId" = 'utama' AND b."stokMinimum" > 0 GROUP BY b.id HAVING SUM(s.jumlah) <= b."stokMinimum") x`),
  t("utang yang belum jatuh tempo berapa", belumTempo("utang")),
  t("biaya tanpa listrik oktober 2026", null),
  t("laba per jam 2025", null),
  t("ada berapa dokumen yang nunggu aku acc", `SELECT ${menunggu(U)} AS nilai`),
  t("belanja ke Rotan Timur aja tahun 2026", belanja(w("2026-01-01"), U, ` AND p.nama ILIKE '%rotan timur%'`)),
  t("target laba tahun ini sudah tercapai berapa persen", `SELECT ROUND(100 * ${REALISASI} / ${TARGET}, 2) AS nilai`),
  t("saldo bank kita tinggal berapa", saldo(KINI, U, ` AND a.nama ILIKE '%bank%'`)),
  t("beda laba akrual 2025 sama 2024 berapa", beda(laba(w("2025-01-01", "2025-12-31")), laba(w("2024-01-01", "2024-12-31")))),
];
