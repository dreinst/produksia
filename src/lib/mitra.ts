import type { Prisma, PrismaClient } from "@/prisma-klien/client";

type Klien = PrismaClient | Prisma.TransactionClient;

export function rapikanNamaMitra(nama: string): string {
  return nama.trim().replace(/\s+/g, " ");
}

export function kunciNamaMitra(nama: string): string {
  return rapikanNamaMitra(nama).toLowerCase();
}

export async function mitraIndukDariNama(klien: Klien, nama: string): Promise<{ id: string; nama: string }> {
  const rapi = rapikanNamaMitra(nama);
  if (!rapi) throw new Error("Nama mitra wajib diisi");
  const namaKunci = rapi.toLowerCase();
  return klien.mitra.upsert({ where: { namaKunci }, create: { nama: rapi, namaKunci }, update: {}, select: { id: true, nama: true } });
}
