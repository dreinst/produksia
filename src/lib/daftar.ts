export const UKURAN_HALAMAN = 30;
export const MAKS_HALAMAN = 100_000;

export type ParamDaftar = {
  q: string;
  hal: number;
  ambil: number;
  lewati: number;
};

type ParamMentah = Record<string, string | string[] | undefined>;

export async function bacaParamDaftar(searchParams: Promise<ParamMentah>, ukuran = UKURAN_HALAMAN): Promise<ParamDaftar> {
  const p = await searchParams;
  const q = (Array.isArray(p.q) ? p.q[0] : p.q ?? "").trim();
  const halMentah = Number(Array.isArray(p.hal) ? p.hal[0] : p.hal);
  const hal = Number.isSafeInteger(halMentah) && halMentah >= 1 && halMentah <= MAKS_HALAMAN ? halMentah : 1;
  return { q, hal, ambil: ukuran, lewati: (hal - 1) * ukuran };
}

export function cocokTeks(q: string) {
  return { contains: q, mode: "insensitive" as const };
}

export function loloskanWildcard(term: string): string {
  return term.replace(/[\\%_]/g, "\\$&");
}

export const MAKS_PANJANG_CARI = 100;

export function normalkanKataCari(q: string | string[] | null | undefined): string {
  const mentah = Array.isArray(q) ? q[0] : q;
  return String(mentah ?? "").replace(/\u0000/g, "").trim().slice(0, MAKS_PANJANG_CARI);
}
