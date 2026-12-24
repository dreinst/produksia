import type { Prisma, PrismaClient } from "@/prisma-klien/client";

type Klien = PrismaClient | Prisma.TransactionClient;

export const KODE_BARANG_LAIN = "JASA-LAIN";
export const NAMA_BARANG_LAIN = "Item lain-lain";

export const PILIHAN_BEBAS = "__bebas";

export async function pastikanBarangLainLain(tx: Klien): Promise<string> {
  const b = await tx.barang.upsert({
    where: { kode: KODE_BARANG_LAIN },
    create: { kode: KODE_BARANG_LAIN, nama: NAMA_BARANG_LAIN, jenis: "JASA", satuan: "paket", hargaBeli: 0, hargaJual: 0, perusahaanId: null },
    update: {},
    select: { id: true, jenis: true, perusahaanId: true },
  });
  if (b.jenis !== "JASA") throw new Error(`Kode barang ${KODE_BARANG_LAIN} sudah dipakai barang jenis BARANG. Ganti kode barang itu supaya baris bebas bisa dipakai`);
  if (b.perusahaanId !== null) throw new Error(`Barang ${KODE_BARANG_LAIN} harus jasa bersama (tanpa perusahaan). Kosongkan perusahaan barang itu di Data Induk supaya baris bebas bisa dipakai`);
  return b.id;
}

export function isiBarangLainLain<T extends { barangId: string | null }>(baris: readonly T[], idLain: string): (T & { barangId: string })[] {
  return baris.map((b) => ({ ...b, barangId: b.barangId ?? idLain }));
}
