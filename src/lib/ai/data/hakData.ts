import { db } from "@/lib/db";
import { punyaHak, type PenggunaSesi } from "@/lib/hakAkses";
import { aksesSemuaPerusahaan, daftarPerusahaan, idPerusahaanTerakses, lingkupPerusahaan } from "@/lib/perusahaan";
import { sesiSaatIni } from "@/lib/otentikasi";
import type { PeriodeData } from "@/lib/ai/periodeData";
import { SIFAT, type IsiAlat, type KonteksAlat, type NamaAlat, type ParamAlat } from "@/lib/ai/alatData";
import type { PrismaClient } from "@/prisma-klien/client";

const PERAN_DATA = new Set(["PEMILIK", "SUPERADMIN"]);
export const bolehTanyaData = (p: PenggunaSesi): boolean => PERAN_DATA.has(p.peran) && punyaHak(p, "buku-besar.lihat");
export const PEMBUKA_DATA = "Tanya cara memakai Produksia atau angkanya, misalnya \u201claba bulan ini berapa\u201d. Pertanyaanmu dikirim ke layanan AI Kimi, termasuk nama atau data bisnis yang kamu tulis, jadi jangan menulis kata sandi atau nomor rekening. Angkanya dibaca dan dihitung di server Produksia, tidak dikirim ke Kimi, dan aku tidak bisa mengubah data.";

type Perusahaan = { id: string; nama: string };
export type HakBaca = { daftar: Perusahaan[]; bolehGabungan: boolean; aktif: string | null };
export type SumberSesi = { pengguna: () => Promise<PenggunaSesi | null>; aktif: () => Promise<string | null>; kunci: () => Promise<string> };

export async function hakBaca(pengguna: PenggunaSesi, aktif: string | null): Promise<HakBaca> {
  const semua = await daftarPerusahaan(true), akses = await idPerusahaanTerakses(pengguna), himpunan = akses && new Set(akses);
  const daftar = semua.filter((p) => !himpunan || himpunan.has(p.id)).map((p) => ({ id: p.id, nama: p.nama }));
  const bolehGabungan = punyaHak(pengguna, "perusahaan-gabungan.lihat") && aksesSemuaPerusahaan(himpunan, semua);
  return { daftar, bolehGabungan, aktif: aktif && daftar.some((p) => p.id === aktif) ? aktif : bolehGabungan ? null : (daftar[0]?.id ?? "") };
}

export class TanpaHak extends Error {}

export async function jalankanAlat(sesi: SumberSesi, klien: PrismaClient, alat: NamaAlat, p: ParamAlat, perusahaanId: string | null, periode: PeriodeData, kini: string): Promise<{ isi: IsiAlat; href: string }> {
  const pengguna = await sesi.pengguna();
  if (!pengguna || !bolehTanyaData(pengguna) || !SIFAT[alat].hak.every((h) => punyaHak(pengguna, h))) throw new TanpaHak();
  const h = await hakBaca(pengguna, perusahaanId);
  if (perusahaanId === null ? !h.bolehGabungan : !h.daftar.some((x) => x.id === perusahaanId)) throw new TanpaHak();
  const k: KonteksAlat = { klien, pengguna, perusahaanId, periode, kini, p };
  return { isi: await SIFAT[alat].jalan(k), href: SIFAT[alat].tautan(k) };
}

export const bacaSaja = <T,>(kerja: (klien: PrismaClient) => Promise<T>): Promise<T> =>
  db.$transaction(async (tx) => {
    await tx.$executeRawUnsafe("SET TRANSACTION READ ONLY");
    await tx.$executeRawUnsafe("SET LOCAL statement_timeout = '5s'");
    return kerja(tx as unknown as PrismaClient);
  }, { isolationLevel: "RepeatableRead", maxWait: 3_000, timeout: 12_000 });

export const sesiPermintaan = (pengguna: () => Promise<PenggunaSesi | null>): SumberSesi => ({ pengguna, aktif: async () => (await lingkupPerusahaan()).perusahaanId, kunci: async () => (await sesiSaatIni())?.id ?? "tanpa-sesi" });
