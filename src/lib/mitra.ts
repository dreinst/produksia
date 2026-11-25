import type { Prisma, PrismaClient } from "@/prisma-klien/client";

type Klien = PrismaClient | Prisma.TransactionClient;

/** Nama mitra dengan spasi dirapikan (ejaan yang disimpan). */
export function rapikanNamaMitra(nama: string): string {
  return nama.trim().replace(/\s+/g, " ");
}

/**
 * Kunci pencegah dobel data induk Mitra: huruf kecil, spasi dirapikan. Sama persis dengan rumus di migrasi
 * 20261125110000_relasi_penugasan_mitra_akses (lower(regexp_replace(btrim(nama), '\s+', ' ', 'g'))).
 */
export function kunciNamaMitra(nama: string): string {
  return rapikanNamaMitra(nama).toLowerCase();
}

/**
 * Data induk Mitra untuk nama ini: yang sudah ada dipakai (nama berbeda huruf besar kecil atau spasi tetap satu mitra),
 * kalau belum ada dibuat. Mengembalikan id dan ejaan nama di data induk.
 */
export async function mitraIndukDariNama(klien: Klien, nama: string): Promise<{ id: string; nama: string }> {
  const rapi = rapikanNamaMitra(nama);
  if (!rapi) throw new Error("Nama mitra wajib diisi");
  const namaKunci = rapi.toLowerCase();
  return klien.mitra.upsert({ where: { namaKunci }, create: { nama: rapi, namaKunci }, update: {}, select: { id: true, nama: true } });
}
