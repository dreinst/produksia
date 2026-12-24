import type { Prisma } from "@/prisma-klien/client";
import { tahunIniWib } from "@/lib/waktu";

type DelegasiBernomor = {
  findFirst: (args: {
    where: { nomor: { startsWith: string } };
    orderBy: { nomor: "desc" };
    select: { nomor: true };
  }) => Promise<{ nomor: string } | null>;
};

export async function nomorDokumenBerikutnya(delegasi: DelegasiBernomor, prefix: string) {
  const base = `${prefix}-${tahunIniWib()}-`;
  const terakhir = await delegasi.findFirst({
    where: { nomor: { startsWith: base } },
    orderBy: { nomor: "desc" },
    select: { nomor: true },
  });
  const lastSeq = terakhir ? parseInt(terakhir.nomor.slice(base.length), 10) : 0;
  const seq = Number.isFinite(lastSeq) ? lastSeq + 1 : 1;
  return `${base}${String(seq).padStart(4, "0")}`;
}

export async function nomorDokumenTerkunci(tx: Prisma.TransactionClient, delegasi: DelegasiBernomor, prefix: string) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`nomor-dokumen:${prefix}`}))`;
  return nomorDokumenBerikutnya(delegasi, prefix);
}
