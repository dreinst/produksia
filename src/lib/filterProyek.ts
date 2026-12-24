import type { Prisma, PrismaClient } from "@/prisma-klien/client";

export type FilterProyek = "" | "tanpa" | string;

type ParamHalaman = Record<string, string | string[] | undefined>;
type Klien = PrismaClient | Prisma.TransactionClient;

export const FILTER_TANPA_PROYEK = "tanpa";

const STATUS_TERSEMBUNYI = new Set(["DIARSIP", "BATAL"]);

const POLA_ID = /^[A-Za-z0-9_-]{1,64}$/;

export function bacaFilterProyek(param: ParamHalaman): FilterProyek {
  const mentah = param.proyek;
  const nilai = (Array.isArray(mentah) ? mentah[0] : mentah)?.trim() ?? "";
  if (nilai === FILTER_TANPA_PROYEK) return FILTER_TANPA_PROYEK;
  return POLA_ID.test(nilai) ? nilai : "";
}

export function whereFilterProyek(f: FilterProyek): { proyekId?: string | null } {
  if (f === "") return {};
  if (f === FILTER_TANPA_PROYEK) return { proyekId: null };
  return { proyekId: f };
}

type WhereLewat<R extends string, K extends string> = Partial<Record<R, { proyekId: string | null }>> & {
  OR?: (Partial<Record<K, null>> | Partial<Record<R, { proyekId: null }>>)[];
};

export function whereFilterProyekLewat<R extends string, K extends string>(
  relasi: R,
  kolomFk: K,
  f: FilterProyek,
): WhereLewat<R, K> {
  if (f === "") return {};
  if (f === FILTER_TANPA_PROYEK) return { OR: [{ [kolomFk]: null }, { [relasi]: { proyekId: null } }] } as WhereLewat<R, K>;
  return { [relasi]: { proyekId: f } } as WhereLewat<R, K>;
}

export function proyekBawaan(param: ParamHalaman, pilihan?: readonly { id: string }[]): string | null {
  const f = bacaFilterProyek(param);
  if (f === "" || f === FILTER_TANPA_PROYEK) return null;
  if (pilihan && !pilihan.some((p) => p.id === f)) return null;
  return f;
}

export async function filterProyekSah(klien: Klien, f: FilterProyek): Promise<FilterProyek> {
  if (f === "" || f === FILTER_TANPA_PROYEK) return f;
  const ada = await klien.proyek.findUnique({ where: { id: f }, select: { id: true } });
  return ada ? f : "";
}

export type ProyekPilihan = { id: string; kode: string; nama: string; status: string };

export function opsiFilterProyek<T extends ProyekPilihan>(daftar: readonly T[], nilai: FilterProyek): T[] {
  return daftar.filter((p) => p.id === nilai || !STATUS_TERSEMBUNYI.has(p.status));
}
