/*
 * Mencocokkan angka Target & Forecast dengan laporan resmi di basis data yang sedang dipakai: laba bersih dengan Laba Rugi
 * akrual, laba proyek dengan Laba Rugi per proyek, saldo kas dengan Arus Kas dan jumlah langsung dari jurnal. Hanya
 * membaca. Pakai: npx tsx skrip/periksa-target-laporan.ts [tahun ...]
 */
import { hitungArusKas } from "../src/lib/arusKas";
import { db } from "../src/lib/db";
import { muatTargetKeuangan } from "../src/lib/dataTargetKeuangan";
import { bacaPeriode, hitungLabaRugi } from "../src/lib/laporan";
import { D, jumlahkan } from "../src/lib/uang";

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
  console.log(`${dicek} angka dicek, ${berisi} tidak nol, ${beda} berbeda.`);
  if (beda) process.exitCode = 1;
}
main().finally(() => db.$disconnect());
