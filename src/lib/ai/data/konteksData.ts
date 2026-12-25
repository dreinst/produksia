import type { PeriodeData } from "@/lib/ai/periodeData";
import type { SumberSesi } from "@/lib/ai/data/hakData";
import type { Panggilan } from "@/lib/ai/data/isianData";

export type Cakupan = { panggilan: Panggilan; periode: PeriodeData[]; tanpaUkuran?: true };
export type Konteks = { cakupan: Cakupan[]; dasar: Panggilan["basis"] | ""; sampai: number };
const LAMA_KONTEKS_MS = 15 * 60_000, BANYAK_KONTEKS = 200;
const wadah = globalThis as typeof globalThis & { __konteksLeo?: Map<string, Konteks> };
const konteks = (wadah.__konteksLeo ??= new Map<string, Konteks>());
export const ambilKonteks = (kunci: string): Konteks | null => { const k = konteks.get(kunci); return k && k.sampai > Date.now() ? k : null; };
export const konteksBasi = (kunci: string): boolean => konteks.has(kunci) && !ambilKonteks(kunci);
export function lupakanKonteks(kunci: string) { const k = konteks.get(kunci); if (k) k.sampai = 0; }
export function simpanKonteks(kunci: string, isi: Omit<Konteks, "sampai">) {
  konteks.delete(kunci);
  konteks.set(kunci, { ...isi, sampai: Date.now() + LAMA_KONTEKS_MS });
  if (konteks.size > BANYAK_KONTEKS) konteks.delete(konteks.keys().next().value!);
}
export const adaKonteksData = async (sesi: SumberSesi): Promise<boolean> => !!ambilKonteks(await sesi.kunci());
