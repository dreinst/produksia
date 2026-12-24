import type { Prisma, PrismaClient } from "@/prisma-klien/client";
import { saldoAkunPeriode, type AkunSaldo } from "@/lib/laporan";
import { D, jumlahkan, type Desimal } from "@/lib/uang";

type Klien = PrismaClient | Prisma.TransactionClient;

export function akhirTahun(tahun: number): Date {
  return new Date(tahun, 11, 31, 23, 59, 59, 999);
}
export function awalTahun(tahun: number): Date {
  return new Date(tahun, 0, 1, 0, 0, 0, 0);
}

export async function kunciTahunBuku(klien: Klien, tahun: number, eksklusif: boolean) {
  if (eksklusif) {
    await klien.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('tutup-buku'), 0)`;
    await klien.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('tutup-buku'), ${tahun}::int)`;
    return;
  }
  const [coba] = await klien.$queryRaw<{ dapat: boolean }[]>`SELECT pg_try_advisory_xact_lock_shared(hashtext('tutup-buku'), ${tahun}::int) AS "dapat"`;
  if (coba?.dapat) return;
  await klien.$executeRaw`SET LOCAL lock_timeout = '3s'`;
  try {
    await klien.$executeRaw`SELECT pg_advisory_xact_lock_shared(hashtext('tutup-buku'), ${tahun}::int)`;
  } catch (e) {
    if (sqlState(e) === "55P03") throw new Error(`Tutup buku tahun ${tahun} sedang berjalan. Coba lagi sebentar lagi.`);
    throw e;
  }
  await klien.$executeRaw`SET LOCAL lock_timeout = DEFAULT`;
}

function sqlState(e: unknown): string | null {
  const x = e as { code?: unknown; meta?: { code?: unknown; driverAdapterError?: { cause?: { originalCode?: unknown } } } } | null;
  for (const k of [x?.meta?.driverAdapterError?.cause?.originalCode, x?.meta?.code, x?.code]) {
    if (typeof k === "string" && /^[0-9A-Z]{5}$/.test(k)) return k;
  }
  return null;
}

export async function pastikanTahunTerbuka(klien: Klien, tanggal: Date) {
  const tahun = tanggal.getFullYear();
  await kunciTahunBuku(klien, tahun, false);
  const tutup = await klien.tutupBuku.findUnique({
    where: { tahun },
    include: { jurnal: { select: { nomor: true } }, rincianPerusahaan: { select: { jurnal: { select: { nomor: true } } } } },
  });
  if (tutup) {
    const lain = tutup.rincianPerusahaan.map((r) => r.jurnal?.nomor).filter((n): n is string => !!n).sort();
    const nomor = tutup.jurnal ? tutup.jurnal.nomor : lain.join(", ");
    throw new Error(
      `Tahun buku ${tahun} sudah ditutup${nomor ? ` (jurnal penutup ${nomor})` : ""}; buka kembali di Buku Besar › Tutup Buku sebelum mencatat atau menghapus transaksi bertanggal ${tahun}`,
    );
  }
}

export type BarisPenutupan = { akunId: string; kode: string; nama: string; jenis: string; saldo: Desimal };
export type RingkasanPenutupan = {
  tahun: number;
  pendapatan: BarisPenutupan[];
  beban: BarisPenutupan[];
  totalPendapatan: Desimal;
  totalBeban: Desimal;
  labaBersih: Desimal;
  jumlahJurnal: number;
};

export async function ringkasanPenutupan(klien: Klien, tahun: number, perusahaanId?: string | null): Promise<RingkasanPenutupan> {
  const milik = perusahaanId ? { perusahaanId } : {};
  const [daftar, jumlahJurnal] = await Promise.all([
    saldoAkunPeriode(klien as PrismaClient, awalTahun(tahun), akhirTahun(tahun), true, milik),
    klien.jurnal.count({ where: { tanggal: { gte: awalTahun(tahun), lte: akhirTahun(tahun) }, sumber: { not: "PENUTUP" }, ...milik } }),
  ]);
  const ambil = (jenis: string) =>
    daftar
      .filter((a: AkunSaldo) => !a.kelompok && a.jenis === jenis && !a.saldo.isZero())
      .map((a) => ({ akunId: a.id, kode: a.kode, nama: a.nama, jenis: a.jenis, saldo: a.saldo }));
  const pendapatan = ambil("PENDAPATAN");
  const beban = ambil("BEBAN");
  const totalPendapatan = jumlahkan(pendapatan.map((b) => b.saldo));
  const totalBeban = jumlahkan(beban.map((b) => b.saldo));
  return { tahun, pendapatan, beban, totalPendapatan, totalBeban, labaBersih: totalPendapatan.minus(totalBeban), jumlahJurnal };
}

const NOL = D(0);

export type BarisJurnalPenutup = { akunId: string; debit: Desimal; kredit: Desimal; keterangan: string };

export function barisJurnalPenutup(ringkasan: RingkasanPenutupan, labaDitahanId: string): BarisJurnalPenutup[] {
  const { tahun } = ringkasan;
  const baris: BarisJurnalPenutup[] = [
    ...ringkasan.pendapatan.map((b) => ({ akunId: b.akunId, debit: b.saldo.gt(0) ? b.saldo : NOL, kredit: b.saldo.lt(0) ? b.saldo.neg() : NOL, keterangan: `Tutup ${b.kode} ${b.nama} ${tahun}` })),
    ...ringkasan.beban.map((b) => ({ akunId: b.akunId, debit: b.saldo.lt(0) ? b.saldo.neg() : NOL, kredit: b.saldo.gt(0) ? b.saldo : NOL, keterangan: `Tutup ${b.kode} ${b.nama} ${tahun}` })),
  ];
  const laba = ringkasan.labaBersih;
  if (!laba.isZero()) {
    baris.push({ akunId: labaDitahanId, debit: laba.lt(0) ? laba.neg() : NOL, kredit: laba.gt(0) ? laba : NOL, keterangan: `${laba.gte(0) ? "Laba" : "Rugi"} bersih ${tahun} ke Laba Ditahan` });
  }
  return baris;
}

export type PerusahaanPenutupan = { id: string; kode: string; nama: string; aktif: boolean };
export type PenutupanPerusahaan = { perusahaan: PerusahaanPenutupan; ringkasan: RingkasanPenutupan };

export async function ringkasanPenutupanPerPerusahaan(klien: Klien, tahun: number): Promise<PenutupanPerusahaan[]> {
  const daftar = await klien.perusahaan.findMany({ select: { id: true, kode: true, nama: true, aktif: true }, orderBy: [{ urutan: "asc" }, { nama: "asc" }] });
  const hasil: PenutupanPerusahaan[] = [];
  for (const perusahaan of daftar) hasil.push({ perusahaan, ringkasan: await ringkasanPenutupan(klien, tahun, perusahaan.id) });
  return hasil;
}

export function punyaSaldoPenutupan(r: RingkasanPenutupan): boolean {
  return r.pendapatan.length + r.beban.length > 0;
}

export async function pratinjauTutupBuku(klien: Klien, tahun: number): Promise<PenutupanPerusahaan[]> {
  return (await ringkasanPenutupanPerPerusahaan(klien, tahun)).filter((x) => punyaSaldoPenutupan(x.ringkasan));
}
