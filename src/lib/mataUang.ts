import type { Prisma, PrismaClient } from "@/prisma-klien/client";
import { db } from "@/lib/db";
import { D, format, uang, type Desimal } from "@/lib/uang";

type Klien = PrismaClient | Prisma.TransactionClient;

export const KODE_FUNGSIONAL_BAWAAN = "IDR";

export type MataUangRingkas = { id: string; kode: string; nama: string; simbol: string; desimal: number; fungsional: boolean };

export async function mataUangFungsional(klien: Klien = db): Promise<MataUangRingkas | null> {
  return klien.mataUang.findFirst({
    where: { fungsional: true },
    select: { id: true, kode: true, nama: true, simbol: true, desimal: true, fungsional: true },
  });
}

export async function daftarMataUangAktif(klien: Klien = db): Promise<MataUangRingkas[]> {
  return klien.mataUang.findMany({
    where: { aktif: true },
    orderBy: [{ fungsional: "desc" }, { kode: "asc" }],
    select: { id: true, kode: true, nama: true, simbol: true, desimal: true, fungsional: true },
  });
}

export async function kursPada(klien: Klien, mataUangId: string, tanggal: Date): Promise<Desimal> {
  const mu = await klien.mataUang.findUnique({ where: { id: mataUangId } });
  if (!mu) throw new Error("Mata uang tidak ditemukan");
  if (mu.fungsional) return D(1);
  const baris = await klien.kursMataUang.findFirst({
    where: { mataUangId, tanggal: { lte: tanggal } },
    orderBy: { tanggal: "desc" },
  });
  if (!baris) {
    throw new Error(
      `Kurs ${mu.kode} pada ${tanggal.toLocaleDateString("id-ID")} belum ada. Masukkan kursnya di Pengaturan › Mata Uang & Kurs lebih dulu`,
    );
  }
  return D(baris.kurs);
}

export type MataUangDokumen = {
  mataUangId: string | null;
  kurs: Desimal;
};

export async function bacaMataUangDokumen(
  klien: Klien,
  dataFormulir: FormData,
  bawaanRekananId: string | null,
  tanggal: Date,
): Promise<MataUangDokumen> {
  const dipilih = String(dataFormulir.get("mataUangId") ?? "").trim();
  const mataUangId = dipilih || bawaanRekananId || null;
  if (!mataUangId) return { mataUangId: null, kurs: D(1) };

  const mu = await klien.mataUang.findUnique({ where: { id: mataUangId } });
  if (!mu) throw new Error("Mata uang tidak ditemukan");
  if (!mu.aktif) throw new Error(`Mata uang ${mu.kode} sudah dinonaktifkan`);
  if (mu.fungsional) return { mataUangId: null, kurs: D(1) };

  const kursMentah = dataFormulir.get("kurs");
  if (typeof kursMentah === "string" && kursMentah.trim() !== "") {
    const kurs = D(kursMentah.trim()).toDecimalPlaces(6);
    if (kurs.lte(0)) throw new Error("Kurs harus lebih dari 0");
    return { mataUangId, kurs };
  }
  return { mataUangId, kurs: await kursPada(klien, mataUangId, tanggal) };
}

export function nilaiDalamMataUang(nilaiIdr: Desimal | number | string, kurs: Desimal): Desimal {
  const k = D(kurs);
  return k.gt(0) ? uang(D(nilaiIdr).div(k)) : D(nilaiIdr);
}

export async function opsiMataUangDokumen(klien: Klien = db) {
  const daftar = await klien.mataUang.findMany({
    where: { aktif: true, fungsional: false },
    orderBy: { kode: "asc" },
    include: { kurs: { orderBy: { tanggal: "desc" }, take: 1 } },
  });
  return daftar.map((m) => ({
    id: m.id,
    kode: m.kode,
    nama: m.nama,
    kursTerakhir: m.kurs[0] ? Number(m.kurs[0].kurs) : null,
  }));
}

export function teksMataUang(kode: string, nilaiAsli: Desimal | number | string, kurs: Desimal | number | string, nilaiIdr: Desimal | number | string): string {
  return `${kode} ${format(nilaiAsli)} @ ${format(kurs)} = Rp ${format(nilaiIdr)}`;
}
