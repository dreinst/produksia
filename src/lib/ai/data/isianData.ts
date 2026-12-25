import { rentang, type PeriodeData } from "@/lib/ai/periodeData";
import { ALAT, SIFAT, URUT, type NamaAlat, type ParamAlat } from "@/lib/ai/alatData";
import type { HakBaca } from "@/lib/ai/data/hakData";

export type Jalan = { alat: NamaAlat; fokus: string; cari: string; pt: string | null; dari: string; sampai: string };
export type IsianData = { alat: NamaAlat; fokus: string; perusahaan: string; cari: string; status: string; basis: string; daftar: boolean; urut: string; batas: number; bagi: string; banding: string; antara?: string[]; syarat?: "rugi" | "untung"; tepat?: boolean; periode: { dari: string; sampai: string }[] };
export type PilihanData = { label: string; isian: IsianData };
export type TabelLeo = { kepala: string[]; baris: string[][] };
export type JawabanData = { teks: string; tabel?: TabelLeo; sumber?: { label: string; href: string }[]; pilihan?: PilihanData[]; cara: string; jalan?: Jalan[] };

export const JENIS = ["data", "bukan_data", "rahasia", "ubah", "aturan", "tidak_ada"] as const;
const BANDING = ["tidak", "sebelumnya", "tahun_sebelumnya"] as const, BAGI = ["tidak", "bulan", "perusahaan"] as const;
const STATUS = ["", "BERJALAN", "DITUNDA", "SELESAI", "DIARSIP", "BATAL", "DRAFT", "MENUNGGU", "DISETUJUI", "DITOLAK"] as const;

export type Panggilan = ParamAlat & { alat: NamaAlat; perusahaan: string; banding: (typeof BANDING)[number]; bagi: (typeof BAGI)[number]; batas: number; antara?: string[]; jajar?: boolean; syarat?: "rugi" | "untung" };

const BATAS_BARIS = 12;
export const rapiCari = (v: unknown): string => (typeof v === "string" ? v.replace(/[^\p{L}\p{N}\s.,&'/-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60) : "");

export function bacaIsian(v: unknown, h: HakBaca, kini: string): { c: Panggilan; periode: PeriodeData[] } | null {
  const x = v as Partial<IsianData> | null;
  if (!x || typeof x !== "object" || !ALAT.includes(x.alat as NamaAlat)) return null;
  const alat = x.alat as NamaAlat, tanggal = (t: unknown): t is string => typeof t === "string" && /^20\d\d-\d\d-\d\d$/.test(t) && !Number.isNaN(Date.parse(`${t}T00:00:00Z`)) && new Date(`${t}T00:00:00Z`).toISOString().startsWith(t);
  const terdaftar = (id: unknown) => h.daftar.some((p) => p.id === id);
  const sah = SIFAT[alat].fokus.includes(x.fokus!) && (terdaftar(x.perusahaan) || (x.perusahaan === "semua" && h.bolehGabungan)) && STATUS.includes(x.status as "") && (x.basis === "kas" || x.basis === "akrual") && typeof x.daftar === "boolean"
    && URUT.includes(x.urut as "terbesar") && BAGI.includes(x.bagi as "tidak") && BANDING.includes(x.banding as "tidak") && Number.isInteger(x.batas) && x.batas! >= 1 && x.batas! <= BATAS_BARIS && typeof x.cari === "string" && rapiCari(x.cari) === x.cari
    && (x.tepat === undefined || typeof x.tepat === "boolean") && (x.syarat === undefined || x.syarat === "rugi" || x.syarat === "untung")
    && (x.antara === undefined || (Array.isArray(x.antara) && x.antara.length <= h.daftar.length && x.antara.every(terdaftar))) && Array.isArray(x.periode) && x.periode.length <= 12;
  if (!sah) return null;
  const periode: PeriodeData[] = [];
  for (const p of x.periode as { dari?: unknown; sampai?: unknown }[]) {
    if (!p || !tanggal(p.dari) || !tanggal(p.sampai) || p.dari > p.sampai) return null;
    periode.push(rentang(p.dari, p.sampai, kini));
  }
  return { periode, c: { alat, fokus: x.fokus!, perusahaan: x.perusahaan!, cari: x.cari!, status: x.status as "", basis: x.basis as "kas", daftar: x.daftar!, urut: x.urut as "terbesar", batas: x.batas!, bagi: x.bagi as "tidak", banding: x.banding as "tidak", antara: x.antara?.length ? x.antara : undefined, syarat: x.syarat, tepat: x.tepat } };
}

export const REKANAN = new Set<NamaAlat>(["piutang", "utang"]);
