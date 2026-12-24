import type { Prisma, PrismaClient } from "@/prisma-klien/client";

type Klien = PrismaClient | Prisma.TransactionClient;
export type SumberRekening = "ABSEN" | "FORMULIR" | "IMPOR";
export type Rekening = { bankRekening?: string | null; bankNama?: string | null; bankAtasNama?: string | null };

export const empatAkhir = (r: string | null | undefined) => (r ? r.replace(/\D/g, "").slice(-4) || null : null);

export function bagianRekeningBerubah(lama: Rekening | null, baru: Rekening): string[] {
  const label: [keyof Rekening, string][] = [["bankRekening", "nomor rekening"], ["bankNama", "nama bank"], ["bankAtasNama", "atas nama"]];
  return label.filter(([k]) => k in baru && (baru[k] ?? null) !== (lama?.[k] ?? null)).map(([, l]) => l);
}

export async function catatPerubahanRekening(
  tx: Klien,
  arg: { karyawanId: string; lama: Rekening | null; baru: Rekening; sumber: SumberRekening; pengguna: { id: string; nama: string } | null },
): Promise<{ rekeningPerluVerifikasi?: true; rekeningDiubahOlehId?: string | null }> {
  const berubah = bagianRekeningBerubah(arg.lama, arg.baru);
  if (!berubah.length) return {};
  const tidakAdaRekening = !("bankRekening" in arg.baru ? arg.baru.bankRekening : arg.lama?.bankRekening);
  await tx.logRekeningKaryawan.create({
    data: {
      karyawanId: arg.karyawanId,
      sumber: arg.sumber,
      penggunaId: arg.pengguna?.id ?? null,
      penggunaNama: arg.pengguna?.nama ?? (arg.sumber === "ABSEN" ? "dproabsent" : "sistem"),
      akhirLama: empatAkhir(arg.lama?.bankRekening),
      akhirBaru: empatAkhir("bankRekening" in arg.baru ? arg.baru.bankRekening : arg.lama?.bankRekening),
      rincian: berubah.join(", "),
    },
  });
  if (tidakAdaRekening) return { rekeningPerluVerifikasi: undefined, rekeningDiubahOlehId: arg.pengguna?.id ?? null };
  return { rekeningPerluVerifikasi: true, rekeningDiubahOlehId: arg.pengguna?.id ?? null };
}

export async function pastikanRekeningTerverifikasi(tx: Klien, karyawanIds: string[], konteks: string) {
  if (!karyawanIds.length) return;
  const belum = await tx.karyawan.findMany({ where: { id: { in: karyawanIds }, rekeningPerluVerifikasi: true }, select: { kode: true, nama: true }, orderBy: { kode: "asc" } });
  if (belum.length) {
    throw new Error(`${konteks} ditolak: rekening ${belum.map((k) => `${k.kode} - ${k.nama}`).join(", ")} berubah dan belum diverifikasi SDM (Data Induk Karyawan)`);
  }
}
