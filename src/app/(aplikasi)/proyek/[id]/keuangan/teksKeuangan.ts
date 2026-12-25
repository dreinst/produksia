import type { Desimal } from "@/lib/uang";

export const rp = (v: { toString(): string }) => `Rp ${Number(v.toString()).toLocaleString("id-ID")}`;

export const teksPersen = (v: Desimal | null) => (v === null ? "-" : `${Number(v.toString()).toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`);
export const ambilTeks = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");
