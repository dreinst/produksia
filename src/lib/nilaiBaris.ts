import { Prisma } from "@/prisma-klien/browser";
import type { Desimal } from "@/lib/uang";

type Angka = string | number | Desimal | null | undefined;
export type BarisNilai = { jumlah: Angka; harga: Angka; frekuensi?: Angka };

function D(v: Angka): Desimal {
  if (v === null || v === undefined || v === "") return new Prisma.Decimal(0);
  try {
    const d = new Prisma.Decimal(v);
    if (!d.isFinite()) throw new Error();
    return d;
  } catch {
    throw new Error(`Angka tidak valid: ${String(v)}`);
  }
}

export function nilaiBaris(b: BarisNilai): Desimal {
  return bobotBaris(b).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

export function bobotBaris(b: BarisNilai): Desimal {
  const frekuensi = b.frekuensi === null || b.frekuensi === undefined || b.frekuensi === "" ? 1 : b.frekuensi;
  return D(b.jumlah).mul(D(frekuensi)).mul(D(b.harga));
}

export function subtotalBaris(daftar: readonly BarisNilai[]): Desimal {
  return daftar.reduce((acc, b) => acc.plus(nilaiBaris(b)), new Prisma.Decimal(0));
}
