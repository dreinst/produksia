import type { Prisma } from "@/prisma-klien/client";

type Tx = Prisma.TransactionClient;

export async function kunciFakturPenjualan(tx: Tx, fakturId: string) {
  await tx.$queryRaw`SELECT 1 FROM "FakturPenjualan" WHERE "id" = ${fakturId} FOR NO KEY UPDATE`;
}

export async function kunciFakturPembelian(tx: Tx, fakturId: string) {
  await tx.$queryRaw`SELECT 1 FROM "FakturPembelian" WHERE "id" = ${fakturId} FOR NO KEY UPDATE`;
}

export async function kunciBarisPesananPembelian(tx: Tx, pesananId: string) {
  await tx.$queryRaw`SELECT "id" FROM "BarisPesananPembelian" WHERE "pesananId" = ${pesananId} ORDER BY "id" FOR NO KEY UPDATE`;
}

export async function kunciUangMukaPesanan(tx: Tx, pesananId: string) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`uang-muka:${pesananId}`}))`;
}

export async function kunciFakturValas(tx: Tx, tanggal: Date, perusahaanId?: string | null) {
  const milik = perusahaanId ?? null;
  await tx.$queryRaw`SELECT "id" FROM "FakturPenjualan" WHERE "mataUangId" IS NOT NULL AND "tanggal" <= ${tanggal} AND (${milik}::text IS NULL OR "perusahaanId" = ${milik}) ORDER BY "id" FOR NO KEY UPDATE`;
  await tx.$queryRaw`SELECT "id" FROM "FakturPembelian" WHERE "mataUangId" IS NOT NULL AND "tanggal" <= ${tanggal} AND (${milik}::text IS NULL OR "perusahaanId" = ${milik}) ORDER BY "id" FOR NO KEY UPDATE`;
}
