import type { PrismaClient, Prisma } from "@/prisma-klien/client";
import { db } from "@/lib/db";
import { D } from "@/lib/uang";
import { KUNCI_PARAMETER_PPH, PROGRAM_BPJS, type Lapisan, type TabelBpjs, type TabelPph } from "@/lib/penggajianHitung";

type Klien = PrismaClient | Prisma.TransactionClient;

/*
 * Pembaca tabel tarif PPh 21 dan BPJS dari basis data (LapisanTarifPph, ParameterPph21, TarifBpjs). Versi yang
 * dipakai di tanggal T = baris dengan berlakuMulai <= T yang paling akhir, per tabel atau per program.
 */

const TABEL_PPH = ["TER_A", "TER_B", "TER_C", "TER_HARIAN", "PASAL17"] as const;

export async function bacaTabelPph(tanggal: Date, klien: Klien = db): Promise<TabelPph> {
  const semua = await klien.lapisanTarifPph.findMany({ where: { berlakuMulai: { lte: tanggal } }, orderBy: [{ tabel: "asc" }, { berlakuMulai: "desc" }, { urutan: "asc" }] });
  const tabel = {} as Record<(typeof TABEL_PPH)[number], Lapisan[]>;
  for (const nama of TABEL_PPH) {
    const baris = semua.filter((b) => b.tabel === nama);
    if (!baris.length) throw new Error(`Tabel tarif PPh 21 ${nama} untuk ${tanggal.toISOString().slice(0, 10)} belum ada`);
    const terbaru = baris[0].berlakuMulai.getTime();
    tabel[nama] = baris.filter((b) => b.berlakuMulai.getTime() === terbaru).map((b) => ({ batasAtas: b.batasAtas === null ? null : D(b.batasAtas), persen: D(b.persen) }));
  }
  const param = {} as TabelPph["param"];
  const parameter = await klien.parameterPph21.findMany({ where: { berlakuMulai: { lte: tanggal } }, orderBy: { berlakuMulai: "desc" } });
  for (const k of KUNCI_PARAMETER_PPH) {
    const p = parameter.find((x) => x.kunci === k);
    if (!p) throw new Error(`Parameter PPh 21 ${k} untuk ${tanggal.toISOString().slice(0, 10)} belum ada`);
    param[k] = D(p.nilai);
  }
  return { terA: tabel.TER_A, terB: tabel.TER_B, terC: tabel.TER_C, terHarian: tabel.TER_HARIAN, pasal17: tabel.PASAL17, param };
}

export async function bacaTarifBpjs(tanggal: Date, klien: Klien = db): Promise<TabelBpjs> {
  const semua = await klien.tarifBpjs.findMany({ where: { berlakuMulai: { lte: tanggal } }, orderBy: { berlakuMulai: "desc" } });
  const hasil = {} as TabelBpjs;
  for (const p of PROGRAM_BPJS) {
    const t = semua.find((x) => x.program === p);
    if (!t) throw new Error(`Tarif BPJS ${p} untuk ${tanggal.toISOString().slice(0, 10)} belum ada`);
    hasil[p] = { persenKaryawan: D(t.persenKaryawan), persenPerusahaan: D(t.persenPerusahaan), batasUpah: t.batasUpah === null ? null : D(t.batasUpah) };
  }
  return hasil;
}

/** Hari terakhir bulan "YYYY-MM" (tanggal acuan tarif untuk gaji bulan itu). */
export function akhirBulan(bulan: string): Date {
  const [t, b] = bulan.split("-").map(Number);
  return new Date(Date.UTC(t, b, 0, 12));
}
