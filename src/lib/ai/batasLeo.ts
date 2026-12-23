/*
 * Batas pertanyaan ke AI per pengguna. Dihitung di memori karena Produksia berjalan sebagai satu proses; hitungannya
 * mulai dari nol sesudah rilis. Bila kelak berjalan di beberapa proses, pindahkan ke basis data seperti batasMasuk.ts.
 */
const MENIT = 60_000, HARI = 24 * 60 * MENIT;
export const BATAS_MENIT = 10, BATAS_HARI = 150;

const wadah = globalThis as typeof globalThis & { __batasLeo?: Map<string, number[]> };
const catatan = (wadah.__batasLeo ??= new Map<string, number[]>());

/** Mencatat satu pertanyaan. `null` bila boleh, selain itu batas yang tercapai. */
export function pakaiJatah(penggunaId: string, kini = Date.now()): "menit" | "hari" | null {
  const milik = (catatan.get(penggunaId) ?? []).filter((t) => kini - t < HARI);
  const batas = milik.length >= BATAS_HARI ? "hari" : milik.filter((t) => kini - t < MENIT).length >= BATAS_MENIT ? "menit" : null;
  if (!batas) milik.push(kini);
  catatan.set(penggunaId, milik);
  return batas;
}
