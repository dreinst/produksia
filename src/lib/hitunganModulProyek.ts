import { Prisma, type PrismaClient } from "@/prisma-klien/client";
import type { Hak } from "@/lib/hakAkses";

type Klien = PrismaClient | Prisma.TransactionClient;

export type HitunganModul = { total: number; terbuka: number };

export type KunciModulProyek = "penawaran" | "faktur" | "penerimaan" | "konten" | "kampanye" | "tugas-desain";

export type PenghitungModulProyek = {
  kunci: KunciModulProyek;
  label: string;
  hak: Hak;
  tautan: ((proyekId: string) => string) | null;
  hitung: (klien: Klien, proyekIds: string[]) => Promise<Map<string, HitunganModul>>;
};

type BarisHitung = { proyekId: string; total: number; terbuka: number };

function keMap(baris: BarisHitung[]): Map<string, HitunganModul> {
  return new Map(baris.map((b) => [b.proyekId, { total: Number(b.total), terbuka: Number(b.terbuka) }]));
}

const kosong = (ids: string[]) => ids.length === 0;

export const PENGHITUNG_MODUL_PROYEK: readonly PenghitungModulProyek[] = [
  {
    kunci: "penawaran",
    label: "Penawaran",
    hak: "penawaran.lihat",
    tautan: (id) => `/penjualan/penawaran?proyek=${encodeURIComponent(id)}`,
    hitung: async (klien, ids) =>
      kosong(ids)
        ? new Map()
        : keMap(
            await klien.$queryRaw<BarisHitung[]>`
              SELECT q."proyekId", count(*)::int AS total,
                count(*) FILTER (WHERE q."status" = 'DRAF' AND q."statusKomersial" IN ('DRAF', 'TERKIRIM'))::int AS terbuka
              FROM "PenawaranPenjualan" q WHERE q."proyekId" IN (${Prisma.join(ids)}) GROUP BY 1`,
          ),
  },
  {
    kunci: "faktur",
    label: "Faktur",
    hak: "faktur.lihat",
    tautan: (id) => `/penjualan/faktur?proyek=${encodeURIComponent(id)}`,
    hitung: async (klien, ids) =>
      kosong(ids)
        ? new Map()
        : keMap(
            await klien.$queryRaw<BarisHitung[]>`
              SELECT p."proyekId", count(*)::int AS total,
                count(*) FILTER (WHERE f."statusPersetujuan" <> 'DISETUJUI' OR f."status" <> 'LUNAS')::int AS terbuka
              FROM "FakturPenjualan" f JOIN "PesananPenjualan" p ON p."id" = f."pesananId"
              WHERE p."proyekId" IN (${Prisma.join(ids)}) GROUP BY 1`,
          ),
  },
  {
    kunci: "penerimaan",
    label: "Penerimaan",
    hak: "penerimaan.lihat",
    tautan: (id) => `/penjualan/penerimaan?proyek=${encodeURIComponent(id)}`,
    hitung: async (klien, ids) =>
      kosong(ids)
        ? new Map()
        : keMap(
            await klien.$queryRaw<BarisHitung[]>`
              SELECT p."proyekId", count(*)::int AS total, 0::int AS terbuka
              FROM "PenerimaanPenjualan" t JOIN "FakturPenjualan" f ON f."id" = t."fakturId" JOIN "PesananPenjualan" p ON p."id" = f."pesananId"
              WHERE p."proyekId" IN (${Prisma.join(ids)}) GROUP BY 1`,
          ),
  },
  {
    kunci: "konten",
    label: "Konten",
    hak: "konten.lihat",
    tautan: null,
    hitung: async (klien, ids) =>
      kosong(ids)
        ? new Map()
        : keMap(
            await klien.$queryRaw<BarisHitung[]>`
              SELECT k."proyekId", count(*)::int AS total, count(*) FILTER (WHERE k."status" <> 'TERBIT')::int AS terbuka
              FROM "Konten" k WHERE k."diarsipkanPada" IS NULL AND k."proyekId" IN (${Prisma.join(ids)}) GROUP BY 1`,
          ),
  },
  {
    kunci: "kampanye",
    label: "Kampanye",
    hak: "kampanye.lihat",
    tautan: null,
    hitung: async (klien, ids) =>
      kosong(ids)
        ? new Map()
        : keMap(
            await klien.$queryRaw<BarisHitung[]>`
              SELECT k."proyekId", count(*)::int AS total, count(*) FILTER (WHERE k."status" IN ('DIRENCANAKAN', 'AKTIF', 'DIJEDA'))::int AS terbuka
              FROM "Kampanye" k WHERE k."diarsipkanPada" IS NULL AND k."proyekId" IN (${Prisma.join(ids)}) GROUP BY 1`,
          ),
  },
  {
    kunci: "tugas-desain",
    label: "Desain",
    hak: "tugas-desain.lihat",
    tautan: null,
    hitung: async (klien, ids) =>
      kosong(ids)
        ? new Map()
        : keMap(
            await klien.$queryRaw<BarisHitung[]>`
              SELECT t."proyekId", count(*)::int AS total, count(*) FILTER (WHERE t."status" <> 'SELESAI')::int AS terbuka
              FROM "TugasDesain" t WHERE t."diarsipkanPada" IS NULL AND t."proyekId" IN (${Prisma.join(ids)}) GROUP BY 1`,
          ),
  },
];

export function penghitungTerlihat(punya: (hak: Hak) => boolean): PenghitungModulProyek[] {
  return PENGHITUNG_MODUL_PROYEK.filter((p) => punya(p.hak));
}

export async function hitungModulProyek(klien: Klien, proyekIds: string[], penghitung: readonly PenghitungModulProyek[]): Promise<Map<string, Partial<Record<KunciModulProyek, HitunganModul>>>> {
  const hasil = new Map<string, Partial<Record<KunciModulProyek, HitunganModul>>>(proyekIds.map((id) => [id, {}]));
  for (const p of penghitung) {
    const peta = await p.hitung(klien, proyekIds);
    for (const id of proyekIds) hasil.get(id)![p.kunci] = peta.get(id) ?? { total: 0, terbuka: 0 };
  }
  return hasil;
}
