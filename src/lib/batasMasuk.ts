import { headers } from "next/headers";
import { db } from "@/lib/db";

const JENDELA_MS = 15 * 60 * 1000;
const BATAS_AKUN = 5;
const BATAS_IP = 20;
const BACKOFF_DASAR_MS = 60 * 1000;
const BACKOFF_MAKS_MS = JENDELA_MS;
const DELAY_PER_GAGAL_MS = 250;
const DELAY_MAKS_MS = 1000;
const BATAS_ATUR_ULANG_IP = 5;
const PRAKUNCI_ATUR_ULANG = "atur-ulang:";

export async function bacaIpKlien(): Promise<string> {
  const kepala = await headers();
  const xff = kepala.get("x-forwarded-for");
  if (xff) {
    const pertama = xff.split(",")[0]?.trim();
    if (pertama) return pertama;
  }
  return kepala.get("x-real-ip")?.trim() || "tidak-diketahui";
}

function tunggu(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function terkunci(where: { namaPengguna: string } | { ip: string }, batas: number): Promise<boolean> {
  const sejak = new Date(Date.now() - JENDELA_MS);
  const baris = await db.percobaanMasuk.findMany({
    where: { ...where, waktu: { gte: sejak } },
    orderBy: { waktu: "desc" },
    select: { waktu: true },
  });
  if (baris.length < batas) return false;
  const backoff = Math.min(BACKOFF_DASAR_MS * 2 ** (baris.length - batas), BACKOFF_MAKS_MS);
  return Date.now() < baris[0]!.waktu.getTime() + backoff;
}

export async function pastikanBolehCoba(namaPengguna: string, ip: string): Promise<void> {
  const [akunTerkunci, ipTerkunci] = await Promise.all([
    terkunci({ namaPengguna }, BATAS_AKUN),
    terkunci({ ip }, BATAS_IP),
  ]);
  if (akunTerkunci || ipTerkunci) {
    throw new Error("Terlalu banyak percobaan masuk. Coba lagi dalam beberapa menit.");
  }
}

export async function catatKegagalanMasuk(namaPengguna: string, ip: string): Promise<void> {
  await db.percobaanMasuk.deleteMany({ where: { waktu: { lt: new Date(Date.now() - JENDELA_MS) } } });
  await db.percobaanMasuk.create({ data: { namaPengguna, ip } });
  const sejak = new Date(Date.now() - JENDELA_MS);
  const jumlah = await db.percobaanMasuk.count({ where: { namaPengguna, waktu: { gte: sejak } } });
  await tunggu(Math.min(jumlah * DELAY_PER_GAGAL_MS, DELAY_MAKS_MS));
}

export async function resetPercobaanMasuk(namaPengguna: string): Promise<void> {
  await db.percobaanMasuk.deleteMany({ where: { namaPengguna } });
}

export async function lajuAturUlangTerlampaui(ip: string): Promise<boolean> {
  const kunci = PRAKUNCI_ATUR_ULANG + ip;
  const sejak = new Date(Date.now() - JENDELA_MS);
  await db.percobaanMasuk.deleteMany({ where: { ip: kunci, waktu: { lt: sejak } } });
  const jumlah = await db.percobaanMasuk.count({ where: { ip: kunci, waktu: { gte: sejak } } });
  if (jumlah >= BATAS_ATUR_ULANG_IP) return true;
  await db.percobaanMasuk.create({ data: { namaPengguna: PRAKUNCI_ATUR_ULANG, ip: kunci } });
  return false;
}
