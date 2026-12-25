import type { Prisma } from "@/prisma-klien/client";
import { tahunIniWib } from "@/lib/waktu";

type DelegasiBernomor = {
  findFirst: (args: {
    where: { nomor: { startsWith: string } };
    orderBy: { nomor: "desc" };
    select: { nomor: true };
  }) => Promise<{ nomor: string } | null>;
  findMany: (args: { where: { nomor: { startsWith: string } }; select: { nomor: true } }) => Promise<{ nomor: string }[]>;
};

const URUT_TERAKHIR_EMPAT_DIGIT = 9999;

export async function nomorDokumenBerikutnya(delegasi: DelegasiBernomor, prefix: string) {
  const base = `${prefix}-${tahunIniWib()}-`;
  const terakhir = await delegasi.findFirst({
    where: { nomor: { startsWith: base } },
    orderBy: { nomor: "desc" },
    select: { nomor: true },
  });
  const urutan = (nomor: string) => {
    const n = parseInt(nomor.slice(base.length), 10);
    return Number.isFinite(n) ? n : 0;
  };
  let lastSeq = terakhir ? urutan(terakhir.nomor) : 0;
  if (lastSeq >= URUT_TERAKHIR_EMPAT_DIGIT) {
    const semua = await delegasi.findMany({ where: { nomor: { startsWith: base } }, select: { nomor: true } });
    lastSeq = semua.reduce((maks, d) => Math.max(maks, urutan(d.nomor)), lastSeq);
  }
  const seq = lastSeq + 1;
  return `${base}${String(seq).padStart(4, "0")}`;
}

export async function nomorDokumenTerkunci(tx: Prisma.TransactionClient, delegasi: DelegasiBernomor, prefix: string) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`nomor-dokumen:${prefix}`}))`;
  return nomorDokumenBerikutnya(delegasi, prefix);
}
