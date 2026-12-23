import { Prisma } from "@/prisma-klien/client";
import { db } from "@/lib/db";
import type { PrismaClient } from "@/prisma-klien/client";
import { D, type Desimal } from "@/lib/uang";
import { hitungLabaRugiBulanan } from "@/lib/laporan";
import { daftarKeuanganProyek } from "@/lib/keuanganProyek";
import { laporanPiutang, laporanHutang } from "@/lib/laporanRekanan";
import { type BulanRiwayat, type DasarTarget, forecastKas, proyeksiBulanan, susunRiwayat } from "@/lib/targetKeuangan";

/** Realisasi laba proyek = pendapatan dikurangi semua beban bertanda proyek, berdasarkan tanggal jurnal.
 * Bukan total margin kontrak, sehingga faktur dan termin tidak dihitung ulang sebagai pendapatan. */
export async function muatTargetKeuangan(perusahaanId: string | null, tahun: number, dasar: DasarTarget, sekarang = new Date(), klien: PrismaClient = db) {
  const tanggalAcuan = new Date(sekarang.toLocaleString("en-US", { timeZone: "Asia/Jakarta" }));
  const tahunKini = tanggalAcuan.getFullYear();
  const selesai = tahun < tahunKini ? 12 : tahun === tahunKini ? tanggalAcuan.getMonth() : 0;
  const batas = sekarang;
  const [bulanan, proyekBulanan, riwayatBaris, proyek, grade, saldo, piutang, hutang] = await Promise.all([
    hitungLabaRugiBulanan(klien, tahun, { perusahaanId }),
    labaProyekBulanan(tahun, perusahaanId, klien), riwayatLaba(perusahaanId, dasar, klien),
    daftarKeuanganProyek(klien, {}, perusahaanId),
    klien.gradeProyek.findMany({ where: { proyek: perusahaanId ? { perusahaanId } : {} }, include: { grade: true } }),
    klien.barisJurnal.aggregate({ where: { akun: { kasBank: true, kelompok: false }, jurnal: { tanggal: { lte: batas }, ...(perusahaanId ? { perusahaanId } : {}) } }, _sum: { debit: true, kredit: true } }),
    laporanPiutang(klien, batas, perusahaanId), laporanHutang(klien, batas, perusahaanId),
  ]);
  const bulan = bulanan.bulan.map((b,i) => ({ bulan: i + 1, pendapatan: dasar === "BERSIH" ? b.pendapatan : proyekBulanan[i].pendapatan, laba: dasar === "BERSIH" ? b.labaBersih : proyekBulanan[i].laba }));
  // Forecast selalu mulai bulan berjalan dan memakai semua bulan selesai, juga yang ada di tahun sebelumnya.
  const kini = { tahun: tahunKini, bulan: tanggalAcuan.getMonth() + 1 };
  const riwayat = susunRiwayat(riwayatBaris, kini);
  const proyeksi = proyeksiBulanan(riwayat, kini);
  // Untuk peringatan laba turun: bulan selesai sampai akhir tahun terpilih.
  const tren = tahun > tahunKini ? [] : riwayat.filter(b => b.tahun <= tahun).map(b => b.laba);
  const kasAwal = D(saldo._sum.debit ?? 0).minus(saldo._sum.kredit ?? 0);
  const hariMulai = new Date(`${sekarang.toLocaleDateString("en-CA", {timeZone:"Asia/Jakarta"})}T00:00:00+07:00`);
  const semuaPiutang = piutang.kelompok.flatMap(k => k.faktur), semuaHutang = hutang.kelompok.flatMap(k => k.faktur);
  const kas = forecastKas(kasAwal, hariMulai, semuaPiutang, semuaHutang);
  const perGrade = new Map(grade.map(g => [g.proyekId, g.grade]));
  const proyekDinilai = proyek.baris.map(p => ({ ...p, grade: perGrade.get(p.id) ?? null }));
  const perusahaan = dasar === "BERSIH" ? await klien.perusahaan.findMany({where: perusahaanId ? {id:perusahaanId} : {},select:{id:true,nama:true}}) : [];
  const rincianPerusahaan = await Promise.all(perusahaan.map(async p => ({...p, laporan:await hitungLabaRugiBulanan(klien,tahun,{perusahaanId:p.id})})));
  return {
    bulan, selesai, tren, proyeksi, kasAwal, ...kas, proyek: proyekDinilai, rincianPerusahaan, terpotong: proyek.jumlahTotal > proyek.baris.length,
    tanpaJatuhTempo: semuaPiutang.filter(f => !f.jatuhTempo).length + semuaHutang.filter(f => !f.jatuhTempo).length,
  };
}

/** Laba per bulan kalender dari jurnal pertama, dijumlahkan di PostgreSQL menurut zona waktu usaha. */
async function riwayatLaba(perusahaanId: string | null, dasar: DasarTarget, klien: PrismaClient): Promise<BulanRiwayat[]> {
  const rows = await klien.$queryRaw<{ tahun: number; bulan: number; laba: Desimal; transaksi: number }[]>`
    SELECT EXTRACT(YEAR FROM t.wib)::int AS tahun, EXTRACT(MONTH FROM t.wib)::int AS bulan, SUM(t.nilai) AS laba, COUNT(*)::int AS transaksi
    FROM (SELECT (j."tanggal" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Jakarta' AS wib, b."kredit" - b."debit" AS nilai
      FROM "BarisJurnal" b JOIN "Jurnal" j ON j.id = b."jurnalId" JOIN "Akun" a ON a.id = b."akunId"
      WHERE a."jenis" IN ('PENDAPATAN','BEBAN') AND j."sumber" <> 'PENUTUP'
        ${dasar === "PROYEK" ? Prisma.sql`AND b."proyekId" IS NOT NULL` : Prisma.empty}
        ${perusahaanId ? Prisma.sql`AND j."perusahaanId" = ${perusahaanId}` : Prisma.empty}) t
    GROUP BY 1, 2`;
  return rows.map(r => ({ ...r, laba: D(r.laba) }));
}

async function labaProyekBulanan(tahun: number, perusahaanId: string | null, klien: PrismaClient) {
  const dari = new Date(`${tahun}-01-01T00:00:00+07:00`), sampai = new Date(`${tahun+1}-01-01T00:00:00+07:00`);
  const rows = await klien.$queryRaw<{ bulan: number; pendapatan: Desimal; laba: Desimal }[]>`
    SELECT EXTRACT(MONTH FROM ((j."tanggal" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Jakarta'))::int AS bulan,
      SUM(CASE WHEN a."jenis" = 'PENDAPATAN' THEN b."kredit" - b."debit" ELSE 0 END) AS pendapatan,
      SUM(b."kredit" - b."debit") AS laba
    FROM "BarisJurnal" b JOIN "Jurnal" j ON j.id = b."jurnalId" JOIN "Akun" a ON a.id = b."akunId"
    WHERE b."proyekId" IS NOT NULL AND a."jenis" IN ('PENDAPATAN','BEBAN') AND j."sumber" <> 'PENUTUP'
      AND j.tanggal >= ${dari} AND j.tanggal < ${sampai}
      ${perusahaanId ? Prisma.sql`AND j."perusahaanId" = ${perusahaanId}` : Prisma.empty}
    GROUP BY 1`;
  return Array.from({length:12},(_,i) => { const b = rows.find(r => r.bulan === i+1); return {pendapatan:D(b?.pendapatan ?? 0), laba:D(b?.laba ?? 0)}; });
}
