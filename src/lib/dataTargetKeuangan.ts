import { Prisma } from "@/prisma-klien/client";
import { db } from "@/lib/db";
import { D, jumlahkan, type Desimal } from "@/lib/uang";
import { hitungLabaRugiBulanan } from "@/lib/laporan";
import { daftarKeuanganProyek } from "@/lib/keuanganProyek";
import { laporanPiutang, laporanHutang } from "@/lib/laporanRekanan";
import { type DasarTarget, proyeksiBulanan } from "@/lib/targetKeuangan";

/** Realisasi laba proyek = pendapatan dikurangi semua beban bertanda proyek, berdasarkan tanggal jurnal.
 * Bukan total margin kontrak, sehingga faktur dan termin tidak dihitung ulang sebagai pendapatan. */
export async function muatTargetKeuangan(perusahaanId: string | null, tahun: number, dasar: DasarTarget, sekarang = new Date()) {
  const tanggalAcuan = new Date(sekarang.toLocaleString("en-US", { timeZone: "Asia/Jakarta" }));
  const tahunKini = tanggalAcuan.getFullYear();
  const selesai = tahun < tahunKini ? 12 : tahun === tahunKini ? tanggalAcuan.getMonth() : 0;
  const batas = sekarang;
  const [bulanan, sebelumnya, proyekBulanan, proyekLalu, proyek, grade, saldo, piutang, hutang] = await Promise.all([
    hitungLabaRugiBulanan(db, tahun, { perusahaanId }),
    hitungLabaRugiBulanan(db, tahun - 1, { perusahaanId }),
    labaProyekBulanan(tahun, perusahaanId), labaProyekBulanan(tahun - 1, perusahaanId),
    daftarKeuanganProyek(db, {}, perusahaanId),
    db.gradeProyek.findMany({ where: { proyek: perusahaanId ? { perusahaanId } : {} }, include: { grade: true } }),
    db.barisJurnal.aggregate({ where: { akun: { kasBank: true, kelompok: false }, jurnal: { tanggal: { lte: batas }, ...(perusahaanId ? { perusahaanId } : {}) } }, _sum: { debit: true, kredit: true } }),
    laporanPiutang(db, batas, perusahaanId), laporanHutang(db, batas, perusahaanId),
  ]);
  const bulan = bulanan.bulan.map((b,i) => ({ bulan: i + 1, pendapatan: dasar === "BERSIH" ? b.pendapatan : proyekBulanan[i].pendapatan, laba: dasar === "BERSIH" ? b.labaBersih : proyekBulanan[i].laba }));
  const riwayat = bulan.slice(0, selesai).map(b => b.laba);
  const musim = dasar === "BERSIH" ? sebelumnya.bulan.map(b => b.labaBersih) : proyekLalu.map(b => b.laba);
  const adaMusim = musim.some(n => !n.isZero());
  const proyeksi = proyeksiBulanan(riwayat, adaMusim ? musim : []);
  let kas = D(saldo._sum.debit ?? 0).minus(saldo._sum.kredit ?? 0);
  const kasAwal = kas;
  const hariMulai = new Date(`${sekarang.toLocaleDateString("en-CA", {timeZone:"Asia/Jakarta"})}T00:00:00+07:00`);
  const semuaPiutang = piutang.kelompok.flatMap(k => k.faktur), semuaHutang = hutang.kelompok.flatMap(k => k.faktur);
  const minggu = Array.from({length:8},(_,i) => {
    const dari = new Date(hariMulai.getTime() + i * 7 * 86400000), sampai = new Date(dari.getTime() + 7 * 86400000);
    const masuk = jumlahkan(semuaPiutang.filter(f => f.jatuhTempo && f.jatuhTempo >= dari && f.jatuhTempo < sampai).map(f => f.sisa));
    const keluar = jumlahkan(semuaHutang.filter(f => f.jatuhTempo && f.jatuhTempo >= dari && f.jatuhTempo < sampai).map(f => f.sisa));
    kas = kas.plus(masuk).minus(keluar);
    return { dari, masuk, keluar, saldo: kas };
  });
  const perGrade = new Map(grade.map(g => [g.proyekId, g.grade]));
  const proyekDinilai = proyek.baris.map(p => ({ ...p, grade: perGrade.get(p.id) ?? null }));
  const perusahaan = dasar === "BERSIH" ? await db.perusahaan.findMany({where: perusahaanId ? {id:perusahaanId} : {},select:{id:true,nama:true}}) : [];
  const rincianPerusahaan = await Promise.all(perusahaan.map(async p => ({...p, laporan:await hitungLabaRugiBulanan(db,tahun,{perusahaanId:p.id})})));
  return { bulan, selesai, proyeksi, kasAwal, minggu, proyek: proyekDinilai, rincianPerusahaan, terpotong: proyek.jumlahTotal > proyek.baris.length, adaMusim, tanpaJatuhTempo: semuaPiutang.filter(f => !f.jatuhTempo).length + semuaHutang.filter(f => !f.jatuhTempo).length, lewatTempo: jumlahkan(semuaPiutang.filter(f => f.jatuhTempo && f.jatuhTempo < hariMulai).map(f => f.sisa)) };
}

async function labaProyekBulanan(tahun: number, perusahaanId: string | null) {
  const dari = new Date(`${tahun}-01-01T00:00:00+07:00`), sampai = new Date(`${tahun+1}-01-01T00:00:00+07:00`);
  const rows = await db.$queryRaw<{ bulan: number; pendapatan: Desimal; laba: Desimal }[]>`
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
