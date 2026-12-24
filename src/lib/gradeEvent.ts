import { Prisma } from "@/prisma-klien/client";
import { D, uang, type Desimal } from "@/lib/uang";

export const KODE_GRADE = ["A", "B", "C", "D"] as const;
export type KodeGrade = (typeof KODE_GRADE)[number];

export const MARGIN_AWAL: Record<KodeGrade, number> = { A: 20, B: 15, C: 10, D: 5 };

export function kodeGradeSah(nilai: unknown): nilai is KodeGrade {
  return typeof nilai === "string" && (KODE_GRADE as readonly string[]).includes(nilai);
}

const SERATUS = D(100);

export function pastikanMarginSah(margin: Desimal, label = "Margin"): void {
  if (!margin.isFinite()) throw new Error(`${label} harus angka`);
  if (margin.isNegative()) throw new Error(`${label} tidak boleh negatif`);
  if (margin.gte(SERATUS)) throw new Error(`${label} harus kurang dari 100%`);
  if (margin.decimalPlaces() > 2) throw new Error(`${label} paling banyak dua angka di belakang koma`);
}

export function bacaMargin(mentah: FormDataEntryValue | string | null | undefined, label = "Margin"): Desimal {
  const s = typeof mentah === "string" ? mentah.trim().replace(/\s*%$/, "") : "";
  if (!s) throw new Error(`${label} wajib diisi`);
  if (/^-/.test(s)) throw new Error(`${label} tidak boleh negatif`);
  if (!/^\d+([.,]\d+)?$/.test(s)) throw new Error(`${label} harus angka, contoh 20 atau 12,5`);
  const margin = D(s.replace(",", "."));
  pastikanMarginSah(margin, label);
  return margin;
}

export type HargaJualUsulan = { biaya: Desimal; margin: Desimal; hargaJual: Desimal; labaKotor: Desimal };

export function hitungHargaJualUsulan(biaya: Desimal | string | number, margin: Desimal | string | number): HargaJualUsulan {
  const b = uang(biaya);
  if (b.isNegative()) throw new Error("Biaya tidak boleh negatif");
  const m = D(margin);
  pastikanMarginSah(m);
  const hargaJual = b.mul(SERATUS).div(SERATUS.minus(m)).toDecimalPlaces(0, Prisma.Decimal.ROUND_HALF_UP);
  return { biaya: b, margin: m, hargaJual, labaKotor: uang(hargaJual.minus(b)) };
}

export function teksMargin(margin: Desimal | string | number): string {
  return `${Number(D(margin).toString()).toLocaleString("id-ID", { maximumFractionDigits: 2 })}%`;
}

export function isianMargin(margin: Desimal | string | number): string {
  return D(margin).toString().replace(".", ",");
}
