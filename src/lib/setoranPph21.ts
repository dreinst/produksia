import type { Prisma, PrismaClient } from "@/prisma-klien/client";
import { catatJurnal } from "@/lib/akuntansi";
import { akunGajiBawaan } from "@/lib/sdm";
import { D, jumlahkan, type Desimal } from "@/lib/uang";

/*
 * Setoran PPh 21 per masa pajak (keputusan user sesudah tahap 2 no. 4). Jurnal saat disetujui: Dr Hutang PPh 21
 * (pemetaan hutangPph21, 2-1310) / Cr Kas-Bank. Masa pajak penggajian = Penggajian.bulan (gaji bulanan: periode,
 * Honor Event: bulan tanggal pengakuan). Penggajian dengan PPh 21 di masa yang sudah punya setoran DISETUJUI dan belum
 * dibatalkan tidak bisa dibatalkan (src/lib/aksi/hapusDokumen.ts).
 */

type Klien = PrismaClient | Prisma.TransactionClient;
const NOL = D(0);

export const POLA_MASA = /^\d{4}-(0[1-9]|1[0-2])$/;
export const POLA_NTPN = /^[A-Z0-9]{16}$/;

/** PPh 21 terutang satu masa: jumlah PPh 21 penggajian DISETUJUI yang belum dibatalkan. */
export async function pph21TerutangMasa(klien: Klien, perusahaanId: string, masa: string): Promise<Desimal> {
  const r = await klien.penggajian.aggregate({ where: { perusahaanId, bulan: masa, statusPersetujuan: "DISETUJUI", dibatalkanPada: null }, _sum: { totalPph21: true } });
  return D(r._sum.totalPph21 ?? 0);
}

/** Jumlah setoran masa itu yang masih berlaku (draf, menunggu, atau disetujui; tidak ditolak atau dibatalkan). */
export async function setoranMasa(klien: Klien, perusahaanId: string, masa: string, kecualiId?: string): Promise<Desimal> {
  const r = await klien.setoranPph21.findMany({
    where: { perusahaanId, masaPajak: masa, dibatalkanPada: null, statusPersetujuan: { not: "DITOLAK" }, ...(kecualiId ? { NOT: { id: kecualiId } } : {}) },
    select: { jumlah: true },
  });
  return r.length ? jumlahkan(r.map((x) => x.jumlah)) : NOL;
}

/** Setoran DISETUJUI yang masih berlaku untuk masa itu (dipakai penjaga pembatalan penggajian). */
export function setoranDisetujui(klien: Klien, perusahaanId: string, masa: string) {
  return klien.setoranPph21.findFirst({ where: { perusahaanId, masaPajak: masa, statusPersetujuan: "DISETUJUI", dibatalkanPada: null }, select: { nomor: true } });
}

/** Jurnal setoran saat disetujui (atau langsung bila persetujuan mati). */
export async function postingSetoranPph21(tx: Prisma.TransactionClient, id: string) {
  const d = await tx.setoranPph21.findUniqueOrThrow({ where: { id } });
  if (d.jurnalId) return;
  const gaji = await akunGajiBawaan(tx);
  if (!gaji.hutangPph21) throw new Error("Akun Hutang PPh 21 belum dipetakan (2-1310)");
  const terutang = await pph21TerutangMasa(tx, d.perusahaanId, d.masaPajak);
  const lain = await tx.setoranPph21.aggregate({ where: { perusahaanId: d.perusahaanId, masaPajak: d.masaPajak, statusPersetujuan: "DISETUJUI", dibatalkanPada: null, NOT: { id } }, _sum: { jumlah: true } });
  if (D(d.jumlah).plus(D(lain._sum.jumlah ?? 0)).gt(terutang)) {
    throw new Error(`Setoran masa ${d.masaPajak} melebihi PPh 21 terutang ${terutang.toFixed(0)} (sudah disetor ${D(lain._sum.jumlah ?? 0).toFixed(0)})`);
  }
  const jurnal = await catatJurnal(
    tx,
    "SPP",
    `Setoran PPh 21 masa ${d.masaPajak} ${d.nomor}${d.ntpn ? ` NTPN ${d.ntpn}` : ""}`,
    "PENGGAJIAN",
    [
      { akunId: gaji.hutangPph21.id, debit: D(d.jumlah), kredit: NOL, keterangan: `Setoran PPh 21 masa ${d.masaPajak}` },
      { akunId: d.akunKasId, debit: NOL, kredit: D(d.jumlah), keterangan: `Setoran PPh 21 ${d.nomor}` },
    ],
    { tanggal: d.tanggal, perusahaanId: d.perusahaanId },
  );
  if (jurnal) await tx.setoranPph21.update({ where: { id }, data: { jurnalId: jurnal.id } });
}
