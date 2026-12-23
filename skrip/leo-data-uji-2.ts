/*
 * 80 pertanyaan uji Leo data, ditulis 24 Desember 2026 sebelum pembacaannya dibalik menjadi "tiap kata harus dipahami".
 * TERBUKA2 dipakai selama perbaikan, SISIHAN2 hanya dijalankan di akhir. `sql` null berarti angkanya tidak ada atau
 * kalimatnya bisa dibaca lebih dari satu cara, jadi angka langsung adalah kesalahan.
 */
import { KINI, lewat, OPERASI, gerakKas, saldo, sisaTotal, jualKe } from "./leo-data-pertanyaan";
import { acara, akunKas, bayar, beban, belanja, jurnalProyek, KONTRAK, laba, labaAcara, NYATA, omzet, P, puncak, RENCANA, S, t, terima, U, w, type UjiData } from "./leo-data-uji";

const kasSurplus = (a: string, z: string, id: string | null = U) => gerakKas([a, z], id, OPERASI);
const DITAGIH = `(SELECT COALESCE(SUM(f.total - COALESCE((SELECT SUM(r.total) FROM "ReturPenjualan" r WHERE r."fakturId" = f.id AND r."statusPersetujuan" = 'DISETUJUI'), 0)), 0) FROM "FakturPenjualan" f JOIN "PesananPenjualan" o ON o.id = f."pesananId" WHERE o."proyekId" = p.id AND f."statusPersetujuan" = 'DISETUJUI')`;
const satu = (isi: string, nama: string) => acara(isi, `p.nama = '${nama}'`);
const banyakAcara = (syarat: string) => `SELECT COUNT(*) AS nilai FROM "Proyek" p WHERE ${syarat}`;
const rugiAcara = (nama: string, a: string, z: string) => jurnalProyek("b.kredit - b.debit", [a, z]).replace(`b."proyekId" IS NOT NULL`, `a.jenis IN ('PENDAPATAN','BEBAN') AND b."proyekId" = (SELECT id FROM "Proyek" WHERE nama = '${nama}')`);

export const TERBUKA2: UjiData[] = [
  // bentuk waktu
  t("laba akrual Oktober-2025", laba(w("2025-10-01", "2025-10-31"))),
  t("omzet Q2-2025 berapa ya", omzet(w("2025-04-01", "2025-06-30"))),
  t("laba akrual q4/2024 berapa", laba(w("2024-10-01", "2024-12-31"))),
  t("beban akrual Mar-2026", beban(w("2026-03-01", "2026-03-31"))),
  t("laba akrual 7-2026 berapa", laba(w("2026-07-01", "2026-07-31"))),
  t("laba akrual H2 2025", laba(w("2025-07-01", "2025-12-31"))),
  t("omzet akrual H1-2025 dong", omzet(w("2025-01-01", "2025-06-30"))),
  t("laba akrual dua minggu lalu berapa", laba(w("2026-12-07", "2026-12-13"))),
  t("laba akrual 3 bulan lalu berapa", laba(w("2026-09-01", "2026-09-30"))),
  t("laba akrual triwulan kedua 2026", laba(w("2026-04-01", "2026-06-30"))),
  t("laba akrual setelah september 2026 berapa", laba(w("2026-10-01"))),
  t("omzet akrual tahun buku 2025 berapa", omzet(w("2025-01-01", "2025-12-31"))),
  t("laba akrual 2026-03 berapa", laba(w("2026-03-01", "2026-03-31"))),
  t("laba akrual kecuali november 2026 berapa", null),
  t("omzet hampir setahun ini berapa", null),
  t("laba akrual selain q1 2026", null),
  // ukuran
  t("acara mana yang melebihi anggaran", acara(`${NYATA} - ${RENCANA}`, `p."perusahaanId" = 'utama' AND ${RENCANA} > 0 AND ${NYATA} > ${RENCANA}`, "ORDER BY 2 DESC LIMIT 1"), { nama: true }),
  t("sisa anggaran acara Zamrud Fair berapa", satu(`${RENCANA} - ${NYATA}`, "Zamrud Fair")),
  t("kontrak acara Zamrud Fair yang belum ditagih berapa", satu(`${KONTRAK} - ${DITAGIH}`, "Zamrud Fair")),
  t("piutang acara Zamrud Fair berapa", null),
  t("rata-rata omzet per acara 2025", null),
  t("omzet per klien 2025 siapa paling besar", jualKe(["2025-01-01", "2025-12-31"], U), { nama: true }),
  t("laba tanpa gaji november 2026 berapa", null),
  t("listrik september 2026 berapa", akunKas(["2026-09-01", "2026-09-30"], "listrik")),
  t("berapa pengeluaran kas selain gaji oktober 2026", null),
  t("biaya yang belum dibayar november 2026", null),
  t("pajak yang belum disetor berapa", null),
  // nama
  t("penjualan acara Zamrud Fair berapa", rugiAcara("Zamrud Fair", "2000-01-01", KINI).replace("b.kredit - b.debit", "CASE WHEN a.jenis = 'PENDAPATAN' THEN b.kredit - b.debit ELSE 0 END")),
  t("piutang Kirana Expo berapa", null),
  t("laba akrual acara Kirana Expo tahun 2026", rugiAcara("Kirana Expo", "2026-01-01", KINI)),
  t("piutang PT Tidak Ada Sama Sekali berapa", null),
  t("total bayar ke CV Tenda Makmur tahun 2026", bayar(["2026-01-01", KINI], U, ` AND p.nama = 'CV Tenda Makmur'`)),
  // lanjutan
  t("kalau utangnya?", sisaTotal("utang", KINI, S), { lalu: "total piutang SMARA sekarang" }),
  t("yang lewat jatuh tempo aja?", sisaTotal("piutang", KINI, U, lewat(KINI)), { lalu: "total piutang sekarang berapa" }),
  t("kalau Tapussa?", laba(w("2026-10-01", "2026-10-31"), P), { lalu: "laba akrual oktober 2026 berapa" }),
  t("yang Zamrud?", labaAcara("Zamrud Fair"), { lalu: "laba acara Kirana Expo berapa" }),
  // percakapan biasa
  t("halo leo, tolong dong laba akrual kita juli 2026 berapa ya kak", laba(w("2026-07-01", "2026-07-31"))),
  t("bos mau tau saldo bank per 31 oktober 2026", saldo("2026-10-31", U, ` AND a.nama ILIKE '%bank%'`)),
  t("naik apa turun laba akrual november dibanding oktober 2026", laba(w("2026-11-01", "2026-11-30"))),
  t("laba akrual SMARA sama Tapussa november 2026 gimana", null),
];

export const SISIHAN2: UjiData[] = [
  t("laba akrual Februari-2026 berapa", laba(w("2026-02-01", "2026-02-28"))),
  t("omzet q1/2026", omzet(w("2026-01-01", "2026-03-31"))),
  t("laba akrual Q4-2025 dong", laba(w("2025-10-01", "2025-12-31"))),
  t("beban akrual Ags-2025 berapa", beban(w("2025-08-01", "2025-08-31"))),
  t("laba akrual 09/2025", laba(w("2025-09-01", "2025-09-30"))),
  t("laba akrual H1 2025 berapa", laba(w("2025-01-01", "2025-06-30"))),
  t("omzet akrual h2/2025", omzet(w("2025-07-01", "2025-12-31"))),
  t("laba akrual empat minggu lalu", laba(w("2026-11-23", "2026-11-29"))),
  t("omzet akrual dua tahun lalu berapa", omzet(w("2024-01-01", "2024-12-31"))),
  t("beban akrual triwulan pertama 2025", beban(w("2025-01-01", "2025-03-31"))),
  t("laba akrual sesudah oktober 2026", laba(w("2026-11-01"))),
  t("laba akrual paruh kedua 2025 berapa", laba(w("2025-07-01", "2025-12-31"))),
  t("laba akrual akhir-akhir ini berapa", null),
  t("omzet akrual di luar maret 2026", null),
  t("laba akrual minus desember 2025 berapa", null),
  t("omzet akrual sekitar juni 2026", null),
  t("biaya acara apa aja yang jebol anggaran", acara(`${NYATA} - ${RENCANA}`, `p."perusahaanId" = 'utama' AND ${RENCANA} > 0 AND ${NYATA} > ${RENCANA}`, "ORDER BY 2 DESC LIMIT 1"), { nama: true }),
  t("sisa budget Mega Rugi Show", satu(`${RENCANA} - ${NYATA}`, "Mega Rugi Show")),
  t("berapa yang belum ditagih dari acara Kirana Expo", satu(`${KONTRAK} - ${DITAGIH}`, "Kirana Expo")),
  t("ada berapa acara yang mulai di 2025", banyakAcara(`p."perusahaanId" = 'utama' AND ((p."tanggalMulai" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Jakarta')::date BETWEEN '2025-01-01' AND '2025-12-31'`)),
  t("laba per karyawan 2025", null),
  t("bulan apa laba akrual paling tinggi di 2025", puncak(["2025-01-01", "2025-12-31"])),
  t("laba sebelum pajak november 2026", null),
  t("biaya transport akrual oktober 2026", beban(w("2026-10-01", "2026-10-31")).replace(" WHERE ", " WHERE a.nama ILIKE '%transport%' AND ")),
  t("pengeluaran di atas 10 juta november 2026", null),
  t("piutang yang hampir jatuh tempo berapa", null),
  t("utang acara Zamrud Fair", null),
  t("omzet acara Kirana Expo berapa", rugiAcara("Kirana Expo", "2000-01-01", KINI).replace("b.kredit - b.debit", "CASE WHEN a.jenis = 'PENDAPATAN' THEN b.kredit - b.debit ELSE 0 END")),
  t("utang ke Kala Cemara berapa", null),
  t("laba akrual acara Zamrud Fair 2026", rugiAcara("Zamrud Fair", "2026-01-01", KINI)),
  t("pembelian dari UD Antah Berantah 2026", null),
  t("uang yang kita bayar ke Rotan Timur berapa di 2026", bayar(["2026-01-01", KINI], U, ` AND p.nama = 'UD Rotan Timur'`)),
  t("kalau piutangnya?", sisaTotal("piutang", KINI, P), { lalu: "total utang tapussa sekarang" }),
  t("terus september?", omzet(w("2026-09-01", "2026-09-30"), S), { lalu: "omzet akrual SMARA agustus 2026" }),
  t("kalau kas?", kasSurplus("2026-09-01", "2026-09-30"), { lalu: "laba akrual september 2026 berapa" }),
  t("yang SMARA?", saldo(KINI, S), { lalu: "saldo kas sekarang berapa" }),
  t("min tolong cek belanja ke vendor bulan oktober 2026 totalnya berapa", belanja(["2026-10-01", "2026-10-31"])),
  t("penerimaan dari klien semester 1 2026", terima(["2026-01-01", "2026-06-30"])),
  t("saldo kas dan bank tapussa akhir juni 2026 berapa", saldo("2026-06-30", P)),
  t("omzet akrual 2025 turun apa naik dari 2024", omzet(w("2025-01-01", "2025-12-31"))),
];
