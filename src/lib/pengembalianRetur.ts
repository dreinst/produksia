import type { Prisma, PrismaClient } from "@/prisma-klien/client";
import { D, format, jumlahkan, terbesar, terkecil, type Desimal } from "@/lib/uang";

type Klien = PrismaClient | Prisma.TransactionClient;
type Uang = Desimal | number | string;

export type SisiRetur = "jual" | "beli";

export const SISI_RETUR = {
  jual: { label: "Pengembalian Retur Penjualan", hak: "pengembalian-retur-penjualan", awalan: "KRJ", daftar: "/penjualan/pengembalian", daftarRetur: "/penjualan/retur", pihak: "Pelanggan", arah: "ke pelanggan" },
  beli: { label: "Pengembalian Retur Pembelian", hak: "pengembalian-retur-pembelian", awalan: "KRB", daftar: "/pembelian/pengembalian", daftarRetur: "/pembelian/retur", pihak: "Pemasok", arah: "dari pemasok" },
} as const;

export type FakturRetur = {
  id: string;
  total: Uang;
  dibayar: Desimal;
  retur: readonly { id: string; nomor: string; tanggal: Date; total: Uang }[];
  pengembalian: readonly { returId: string; jumlah: Uang }[];
};
export type SisaRetur = { dikembalikan: Desimal; sisa: Desimal };

const NOL = D(0);

export function kelebihanFaktur(f: FakturRetur): Desimal {
  return terbesar(f.dibayar.plus(jumlahkan(f.retur.map((r) => r.total))).minus(f.total), NOL);
}

export function sisaPerRetur(f: FakturRetur): Map<string, SisaRetur> {
  let bebas = terbesar(kelebihanFaktur(f).minus(jumlahkan(f.pengembalian.map((p) => p.jumlah))), NOL);
  const hasil = new Map<string, SisaRetur>();
  const terbaru = [...f.retur].sort((a, b) => b.tanggal.getTime() - a.tanggal.getTime() || (a.nomor < b.nomor ? 1 : -1));
  for (const r of terbaru) {
    const dikembalikan = jumlahkan(f.pengembalian.filter((p) => p.returId === r.id).map((p) => p.jumlah));
    const sisa = terkecil(terbesar(D(r.total).minus(dikembalikan), NOL), bebas);
    bebas = bebas.minus(sisa);
    hasil.set(r.id, { dikembalikan, sisa });
  }
  return hasil;
}

const RETUR = { select: { id: true, nomor: true, tanggal: true, total: true } } as const;
const PENGEMBALIAN = { select: { returId: true, jumlah: true } } as const;
const BAYAR = { select: { jumlah: true, potonganPajak: true } } as const;
const bruto = (b: readonly { jumlah: Uang; potonganPajak: Uang }[]) => jumlahkan(b.map((x) => D(x.jumlah).plus(D(x.potonganPajak))));

export async function bacaFakturRetur(klien: Klien, sisi: SisiRetur, fakturIds: readonly string[]): Promise<FakturRetur[]> {
  const where = { id: { in: [...new Set(fakturIds)] } };
  if (sisi === "jual") {
    const daftar = await klien.fakturPenjualan.findMany({ where, select: { id: true, total: true, uangMuka: true, penerimaan: BAYAR, retur: RETUR, pengembalian: PENGEMBALIAN } });
    return daftar.map((f) => ({ ...f, dibayar: D(f.uangMuka).plus(bruto(f.penerimaan)) }));
  }
  const daftar = await klien.fakturPembelian.findMany({ where, select: { id: true, total: true, pembayaran: BAYAR, retur: RETUR, pengembalian: PENGEMBALIAN } });
  return daftar.map((f) => ({ ...f, dibayar: bruto(f.pembayaran) }));
}

export async function sisaReturFaktur(klien: Klien, sisi: SisiRetur, fakturIds: readonly string[]): Promise<Map<string, SisaRetur>> {
  const daftar = await bacaFakturRetur(klien, sisi, fakturIds);
  return new Map(daftar.flatMap((f) => [...sisaPerRetur(f)]));
}

export async function pastikanPengembalianTertutup(tx: Prisma.TransactionClient, sisi: SisiRetur, fakturId: string) {
  const [f] = await bacaFakturRetur(tx, sisi, [fakturId]);
  const dikembalikan = jumlahkan(f.pengembalian.map((p) => p.jumlah));
  const kelebihan = kelebihanFaktur(f);
  if (dikembalikan.lte(kelebihan)) return;
  const saring = { where: { fakturId }, select: { nomor: true }, orderBy: { nomor: "asc" } } as const;
  const dokumen = sisi === "jual" ? await tx.pengembalianReturPenjualan.findMany(saring) : await tx.pengembalianReturPembelian.findMany(saring);
  throw new Error(`Uang retur faktur ini sudah dikembalikan ${format(dikembalikan)} (${dokumen.map((d) => d.nomor).join(", ")}). Hapus pengembalian itu dulu`);
}
