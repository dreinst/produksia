import type { Prisma, PrismaClient } from "@/prisma-klien/client";

type Klien = PrismaClient | Prisma.TransactionClient;

export const KODE_RUPIAH = "IDR";
export const PESAN_HANYA_RUPIAH = "Semua transaksi dicatat dalam rupiah (IDR) dengan kurs 1. Isi nilainya dalam rupiah, tanpa mata uang atau kurs lain";

const BIDANG_MATA_UANG = ["mataUangId", "mataUang"] as const;

async function rupiah(klien: Klien, idAtauKode: string): Promise<boolean> {
  if (idAtauKode.toUpperCase() === KODE_RUPIAH) return true;
  return (await klien.mataUang.findUnique({ where: { id: idAtauKode }, select: { kode: true } }))?.kode === KODE_RUPIAH;
}

export async function wajibRupiah(klien: Klien, dataFormulir: FormData): Promise<void> {
  for (const nilai of dataFormulir.getAll("kurs")) {
    const kurs = String(nilai).trim();
    if (kurs && Number(kurs) !== 1) throw new Error(PESAN_HANYA_RUPIAH);
  }
  for (const nilai of BIDANG_MATA_UANG.flatMap((b) => dataFormulir.getAll(b))) {
    const isi = String(nilai).trim();
    if (isi && !(await rupiah(klien, isi))) throw new Error(PESAN_HANYA_RUPIAH);
  }
}

export async function wajibDokumenRupiah(klien: Klien, dok: { nomor: string; mataUangId: string | null; kurs: { toString(): string } }): Promise<void> {
  if (Number(dok.kurs.toString()) === 1 && (!dok.mataUangId || (await rupiah(klien, dok.mataUangId)))) return;
  throw new Error(`${dok.nomor} memakai mata uang selain rupiah. Tolak dokumen ini, lalu buat ulang dalam rupiah`);
}
