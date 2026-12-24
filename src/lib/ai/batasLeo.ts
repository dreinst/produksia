const MENIT = 60_000, HARI = 24 * 60 * MENIT;
export const BATAS_MENIT = 10, BATAS_HARI = 150;

const wadah = globalThis as typeof globalThis & { __batasLeo?: Map<string, number[]> };
const catatan = (wadah.__batasLeo ??= new Map<string, number[]>());

export function pakaiJatah(penggunaId: string, kini = Date.now()): "menit" | "hari" | null {
  const milik = (catatan.get(penggunaId) ?? []).filter((t) => kini - t < HARI);
  const batas = milik.length >= BATAS_HARI ? "hari" : milik.filter((t) => kini - t < MENIT).length >= BATAS_MENIT ? "menit" : null;
  if (!batas) milik.push(kini);
  catatan.set(penggunaId, milik);
  return batas;
}
