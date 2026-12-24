import { isIP } from "node:net";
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

const IP_TIDAK_DIKETAHUI = "tidak-diketahui";

export function ipDariKepala(xff: string | null, xRealIp: string | null, jumlahProxy = Number(process.env.JUMLAH_PROXY ?? 1)): string {
  const rantai = (xff ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  const mundur = Number.isInteger(jumlahProxy) && jumlahProxy > 0 ? jumlahProxy : 1;
  return rantai[Math.max(rantai.length - mundur, 0)] ?? (xRealIp?.trim() || IP_TIDAK_DIKETAHUI);
}

export function ipPublik(ip: string): boolean {
  const polos = ip.toLowerCase().replace(/^::ffff:/, "");
  if (isIP(polos) === 0) return false;
  if (isIP(polos) === 6) return !/^(::1?$|f[cd]|fe[89ab])/.test(polos);
  const [a, b] = polos.split(".").map(Number);
  return !(a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168));
}

export async function bacaIpKlien(): Promise<string> {
  if (process.env.UJI_TANPA_SESI === "1" && process.env.NODE_ENV !== "production") return process.env.UJI_IP ?? IP_TIDAK_DIKETAHUI;
  const kepala = await headers();
  return ipDariKepala(kepala.get("x-forwarded-for"), kepala.get("x-real-ip"));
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
  if (!ipPublik(ip)) {
    console.warn("[atur ulang] alamat pengirim tidak terbaca atau bukan alamat publik, batas per IP dilewati; periksa header proxy");
    return false;
  }
  const kunci = PRAKUNCI_ATUR_ULANG + ip;
  const sejak = new Date(Date.now() - JENDELA_MS);
  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${kunci}))`;
    await tx.percobaanMasuk.deleteMany({ where: { ip: kunci, waktu: { lt: sejak } } });
    if ((await tx.percobaanMasuk.count({ where: { ip: kunci } })) >= BATAS_ATUR_ULANG_IP) return true;
    await tx.percobaanMasuk.create({ data: { namaPengguna: PRAKUNCI_ATUR_ULANG, ip: kunci } });
    return false;
  });
}

export async function pastikanBolehMintaAturUlang(ip: string): Promise<void> {
  if (await lajuAturUlangTerlampaui(ip)) {
    throw new Error("Terlalu banyak permintaan atur ulang dari jaringan ini. Coba lagi dalam 15 menit atau hubungi Pemilik atau Superadmin.");
  }
}
