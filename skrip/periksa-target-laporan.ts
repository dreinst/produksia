/*
 * Mencocokkan angka Target & Forecast dengan laporan resmi di basis data yang sedang dipakai: laba bersih dengan Laba Rugi
 * akrual, laba proyek dengan Laba Rugi per proyek, saldo kas dengan Arus Kas dan jumlah langsung dari jurnal. Hanya
 * membaca. Pakai: npx tsx skrip/periksa-target-laporan.ts [tahun ...]
 */
import { hitungArusKas } from "../src/lib/arusKas";
import { db } from "../src/lib/db";
import { muatTargetKeuangan } from "../src/lib/dataTargetKeuangan";
import { bacaPeriode, hitungLabaRugi } from "../src/lib/laporan";
import { potensiProyek } from "../src/lib/targetKeuangan";
import { D, jumlahkan } from "../src/lib/uang";

/** Forecast dihitung ulang seluruhnya di SQL, tanpa memakai fungsi aplikasi. */
async function cocokkanForecast(lingkup: (string | null)[], kini: Date, cocok: (nama: string, a: { toString(): string }, b: { toString(): string }) => void) {
  for (const p of lingkup) for (const dasar of ["BERSIH", "PROYEK"] as const) {
    const d = await muatTargetKeuangan(p, kini.getFullYear(), dasar, kini), nama = `${p ?? "semua"} ${dasar}`;
    const [r] = await db.$queryRaw<{ ada: number; rata: string; simpangan: string; terakhir: number }[]>`
      WITH kini AS (SELECT date_trunc('month', ${kini.toISOString()}::timestamptz AT TIME ZONE 'Asia/Jakarta') AS b),
      isi AS (SELECT date_trunc('month', (j."tanggal" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Jakarta') AS b, SUM(x."kredit" - x."debit") AS laba
        FROM "BarisJurnal" x JOIN "Jurnal" j ON j.id = x."jurnalId" JOIN "Akun" a ON a.id = x."akunId"
        WHERE a."jenis"::text IN ('PENDAPATAN','BEBAN') AND j."sumber"::text <> 'PENUTUP' AND (${p}::text IS NULL OR j."perusahaanId" = ${p})
          AND (${dasar} = 'BERSIH' OR x."proyekId" IS NOT NULL) GROUP BY 1),
      lalu AS (SELECT isi.* FROM isi, kini WHERE isi.b < kini.b),
      tiga AS (SELECT g AS b, COALESCE(l.laba, 0) AS laba, l.b IS NOT NULL AS ada FROM kini, generate_series(kini.b - interval '3 months', kini.b - interval '1 month', interval '1 month') g LEFT JOIN lalu l ON l.b = g)
      SELECT (SELECT COUNT(*) FROM lalu)::int AS ada, (SELECT COUNT(*) FROM tiga WHERE ada)::int AS terakhir, AVG(laba)::text AS rata,
        (SELECT AVG(ABS(laba - (SELECT AVG(laba) FROM tiga))) FROM tiga)::text AS simpangan FROM tiga`;
    cocok(`bulan bertransaksi ${nama}`, d.proyeksi.bertransaksi, r.ada);
    const cukup = r.ada >= 3 && r.terakhir > 0;
    cocok(`jumlah bulan forecast ${nama}`, d.proyeksi.bulan.length, cukup ? 6 : 0);
    if (cukup) { cocok(`rata-rata ${nama}`, d.proyeksi.rata.toFixed(4), D(r.rata).toFixed(4)); cocok(`simpangan ${nama}`, d.proyeksi.simpangan.toFixed(4), D(r.simpangan).toFixed(4)); }
    if (dasar === "PROYEK") continue;
    const hutang = await db.$queryRaw<{ minggu: number; n: string }[]>`
      SELECT GREATEST(-1, FLOOR(EXTRACT(EPOCH FROM (f."jatuhTempo" AT TIME ZONE 'UTC') - (date_trunc('day', ${kini.toISOString()}::timestamptz AT TIME ZONE 'Asia/Jakarta') AT TIME ZONE 'Asia/Jakarta')) / 604800))::int AS minggu,
        SUM(f."total" - COALESCE((SELECT SUM(b."jumlah" + b."potonganPajak") FROM "PembayaranPembelian" b WHERE b."fakturId" = f.id), 0) - COALESCE((SELECT SUM(t."total") FROM "ReturPembelian" t WHERE t."fakturId" = f.id), 0))::text AS n
      FROM "FakturPembelian" f WHERE f."statusPersetujuan"::text = 'DISETUJUI' AND f."jatuhTempo" IS NOT NULL AND (${p}::text IS NULL OR f."perusahaanId" = ${p}) GROUP BY 1`;
    const di = (m: number) => hutang.find((h) => h.minggu === m)?.n ?? "0";
    cocok(`utang lewat tempo ${nama}`, d.utangLewatTempo, di(-1));
    d.minggu.forEach((m, i) => cocok(`utang minggu ${i + 1} ${nama}`, m.keluar, di(i)));
    cocok(`saldo minggu 8 ${nama}`, d.minggu[7].saldo, jumlahkan([d.kasAwal, ...d.minggu.map((m) => m.masuk), ...d.minggu.map((_, i) => D(di(i)).neg()), D(di(-1)).neg()]));
    const anggaran = await db.$queryRaw<{ id: string }[]>`SELECT p.id FROM "Proyek" p WHERE (SELECT COALESCE(SUM(b."rencana"), 0) FROM "BarisAnggaranProyek" b WHERE b."proyekId" = p.id) = 0`;
    const kosong = new Set(anggaran.map((a) => a.id));
    cocok(`proyek tanpa anggaran ${nama}`, d.proyek.filter((x) => potensiProyek(x.ringkasan).laba === null).length, d.proyek.filter((x) => kosong.has(x.id)).length);
  }
}

async function main() {
  const kini = new Date(), hariIni = kini.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }), tahunKini = Number(hariIni.slice(0, 4));
  const daftarTahun = process.argv.slice(2).map(Number).filter(Number.isInteger);
  const lingkup = [null, ...(await db.perusahaan.findMany({ select: { id: true } })).map((p) => p.id)];
  let beda = 0, dicek = 0, berisi = 0;
  const cocok = (nama: string, a: { toString(): string }, b: { toString(): string }) => {
    dicek++;
    if (!D(a.toString()).isZero()) berisi++;
    if (!D(a.toString()).equals(D(b.toString()))) { beda++; console.log(`BEDA ${nama}: halaman ${a}, laporan ${b}`); }
  };
  for (const tahun of daftarTahun.length ? daftarTahun : [tahunKini - 1, tahunKini]) for (const p of lingkup) {
    const nama = `${tahun} ${p ?? "semua"}`;
    const bersih = await muatTargetKeuangan(p, tahun, "BERSIH", kini), proyek = await muatTargetKeuangan(p, tahun, "PROYEK", kini);
    const bertanda = await db.barisJurnal.findMany({ where: { proyekId: { not: null }, jurnal: p ? { perusahaanId: p } : {} }, distinct: ["proyekId"], select: { proyekId: true } });
    for (let b = 1; b <= 12; b++) {
      const dua = String(b).padStart(2, "0"), akhir = new Date(Date.UTC(tahun, b, 0)).getUTCDate();
      const periode = bacaPeriode({ dari: `${tahun}-${dua}-01`, sampai: `${tahun}-${dua}-${akhir}` }, tahun);
      const lr = await hitungLabaRugi(db, periode, { perusahaanId: p });
      cocok(`laba bersih ${nama} bulan ${b}`, bersih.bulan[b - 1].laba, lr.labaBersih);
      const perProyek = await Promise.all(bertanda.map((x) => hitungLabaRugi(db, periode, { proyekId: x.proyekId!, perusahaanId: p })));
      cocok(`laba proyek ${nama} bulan ${b}`, proyek.bulan[b - 1].laba, jumlahkan(perProyek.map((x) => x.labaBersih)));
    }
    const [mentah] = await db.$queryRaw<{ n: string }[]>`
      SELECT COALESCE(SUM(b."debit" - b."kredit"), 0)::text AS n FROM "BarisJurnal" b JOIN "Jurnal" j ON j.id = b."jurnalId" JOIN "Akun" a ON a.id = b."akunId"
      WHERE a."kasBank" AND NOT a."kelompok" AND j."tanggal" <= ${kini} AND (${p}::text IS NULL OR j."perusahaanId" = ${p})`;
    cocok(`kas jurnal ${nama}`, bersih.kasAwal, mentah.n);
    const arus = await hitungArusKas(db, bacaPeriode({ dari: "2000-01-01", sampai: hariIni }, tahunKini), { perusahaanId: p });
    cocok(`kas laporan arus kas ${nama}`, bersih.kasAwal, arus.kasAkhir);
  }
  await cocokkanForecast(lingkup, kini, cocok);
  console.log(`${dicek} angka dicek, ${berisi} tidak nol, ${beda} berbeda.`);
  if (beda) process.exitCode = 1;
}
main().finally(() => db.$disconnect());
