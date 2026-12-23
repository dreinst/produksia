import type { Prisma } from "@/prisma-klien/client";
import { susunButir, type Harga, type IsiAcuan, type Skala } from "@/lib/acuanEvent";
import { kunciHarga, type CariHarga, type IsiContohRab } from "@/lib/tabelRab";

/*
 * Bacaan ContohRab untuk rancangan berbentuk tabel. Hasil pencariHarga memuat NET dan hanya dipakai di server; yang boleh
 * ke peramban hanya saranBarang, yang isinya nama, satuan, ukuran, dan kategori.
 */

type Basis = Pick<Prisma.TransactionClient, "contohRab">;

/**
 * NET untuk barang yang baru ditambahkan: dari acuan jenis event ini, lalu dari barang RAB lama bernama dan bersatuan sama.
 * Beberapa RAB dengan nama yang sama menjadi rentang terendah, median, tertinggi.
 */
export async function pencariHarga(basis: Basis, acuan: IsiAcuan, skala: Skala): Promise<CariHarga> {
  const net = new Map<string, number[]>();
  for (const { isi } of await basis.contohRab.findMany({ where: { ditahan: false }, select: { isi: true } })) {
    for (const b of (isi as unknown as IsiContohRab).bagian) for (const x of b.barang) {
      if (x.netSatuan === null) continue;
      const k = kunciHarga(x.deskripsi, x.satuan);
      net.set(k, [...(net.get(k) ?? []), x.netSatuan]);
    }
  }
  const kebutuhan = new Map(susunButir(acuan, skala).filter((b) => b.harga).map((b) => [kunciHarga(b.nama, b.satuan), b.harga!]));
  return (nama, satuan): Harga | null => {
    const k = kunciHarga(nama, satuan);
    const n = net.get(k)?.toSorted((a, b) => a - b);
    if (kebutuhan.has(k)) return kebutuhan.get(k)!;
    return n ? { terendah: n[0], median: n.length % 2 ? n[(n.length - 1) / 2] : (n[n.length / 2 - 1] + n[n.length / 2]) / 2, tertinggi: n[n.length - 1], jumlahData: n.length } : null;
  };
}

export type SaranBarang = { nama: string; satuan: string; ukuran: string; kategori: string };

/** Nama barang yang pernah ada di RAB lama, satu per nama, tanpa harga. RAB sejenis didahulukan. */
export async function saranBarang(basis: Basis, jenis: string): Promise<SaranBarang[]> {
  const semua = await basis.contohRab.findMany({ orderBy: { urut: "asc" }, select: { jenis: true, isi: true } });
  const hasil = new Map<string, SaranBarang>();
  for (const { isi } of [...semua.filter((c) => c.jenis === jenis), ...semua.filter((c) => c.jenis !== jenis)]) {
    for (const b of (isi as unknown as IsiContohRab).bagian) for (const x of b.barang) {
      const k = x.deskripsi.toLowerCase();
      if (!hasil.has(k)) hasil.set(k, { nama: x.deskripsi, satuan: x.satuan, ukuran: x.ukuran, kategori: x.kategori });
    }
  }
  return [...hasil.values()];
}
