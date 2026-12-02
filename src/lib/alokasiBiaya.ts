import type { Prisma } from "@/prisma-klien/client";
import { catatJurnal } from "@/lib/akuntansi";
import { D, format, jumlahkan, type Desimal } from "@/lib/uang";

/*
 * Alokasi Biaya Proyek (tahap 3, KEBIJAKAN-AKUNTANSI.md "Dimensi proyek"). Satu dokumen maker-checker memindahkan biaya
 * yang sudah tercatat tanpa proyek di satu akun beban ke beberapa proyek. Jurnal JU-ALB: Dr akun beban dengan proyek
 * tiap baris, Cr akun beban yang sama tanpa proyek sebesar total. Laba rugi perusahaan tidak berubah.
 *
 * Batas: total tidak boleh melebihi saldo akun itu yang belum berproyek dari awal tahun sampai tanggal dokumen
 * (jurnal penutup tidak dihitung), supaya beban tanpa proyek tidak menjadi negatif. Diperiksa saat dibuat dan lagi saat
 * disetujui di bawah kunci per perusahaan dan akun.
 */

type Tx = Prisma.TransactionClient;

/** Saldo debit akun beban yang belum berproyek, 1 Januari tahun `tanggal` sampai akhir hari `tanggal`. */
export async function saldoBebanTanpaProyek(tx: Tx, perusahaanId: string, akunId: string, tanggal: Date): Promise<Desimal> {
  const awal = new Date(tanggal.getFullYear(), 0, 1);
  const akhir = new Date(tanggal.getFullYear(), tanggal.getMonth(), tanggal.getDate(), 23, 59, 59, 999);
  const agr = await tx.barisJurnal.aggregate({
    where: { akunId, proyekId: null, jurnal: { perusahaanId, tanggal: { gte: awal, lte: akhir }, sumber: { not: "PENUTUP" } } },
    _sum: { debit: true, kredit: true },
  });
  return D(agr._sum.debit ?? 0).minus(D(agr._sum.kredit ?? 0));
}

/** Kunci per perusahaan dan akun supaya dua alokasi serentak tidak melampaui saldo tanpa proyek bersama-sama. */
export async function kunciAlokasi(tx: Tx, perusahaanId: string, akunId: string): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`alokasi-biaya:${perusahaanId}:${akunId}`}))`;
}

/** Menolak bila total melebihi saldo tanpa proyek akun itu. */
export async function pastikanSaldoCukup(tx: Tx, d: { perusahaanId: string; akunBebanId: string; tanggal: Date; jumlah: Desimal }, kodeAkun: string): Promise<void> {
  const saldo = await saldoBebanTanpaProyek(tx, d.perusahaanId, d.akunBebanId, d.tanggal);
  if (d.jumlah.gt(saldo)) {
    throw new Error(`Alokasi ${format(d.jumlah)} melebihi biaya akun ${kodeAkun} yang belum berproyek (${format(saldo)} sejak awal tahun sampai tanggal dokumen)`);
  }
}

/** Posting saat disetujui (BERKAS.alokasiBiaya) atau langsung saat alur persetujuan mati. */
export async function postingAlokasiBiayaProyek(tx: Tx, id: string): Promise<void> {
  const d = await tx.alokasiBiayaProyek.findUniqueOrThrow({
    where: { id },
    include: { akunBeban: { select: { kode: true, nama: true } }, baris: { orderBy: { urutan: "asc" }, include: { proyek: { select: { kode: true } } } } },
  });
  const jumlah = D(d.jumlah);
  if (!jumlahkan(d.baris.map((b) => D(b.jumlah))).equals(jumlah)) throw new Error(`${d.nomor}: total baris tidak sama dengan jumlah dokumen`);
  await kunciAlokasi(tx, d.perusahaanId, d.akunBebanId);
  await pastikanSaldoCukup(tx, { ...d, jumlah }, d.akunBeban.kode);
  const NOL = D(0);
  const ket = d.keterangan || `Alokasi biaya ${d.akunBeban.kode} ${d.akunBeban.nama}`;
  const jurnal = await catatJurnal(
    tx,
    "JU-ALB",
    `Alokasi Biaya Proyek ${d.nomor}: ${ket}`,
    "ALOKASI_PROYEK",
    [
      ...d.baris.map((b) => ({ akunId: d.akunBebanId, debit: D(b.jumlah), kredit: NOL, keterangan: b.keterangan || `${ket} (${b.proyek.kode})`, proyekId: b.proyekId })),
      { akunId: d.akunBebanId, debit: NOL, kredit: jumlah, keterangan: `${ket} (dari biaya tanpa proyek)`, proyekId: null },
    ],
    { tanggal: d.tanggal, perusahaanId: d.perusahaanId },
  );
  if (jurnal) await tx.alokasiBiayaProyek.update({ where: { id }, data: { jurnalId: jurnal.id } });
}
