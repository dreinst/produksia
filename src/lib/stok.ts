import type { Prisma } from "@/prisma-klien/client";
import { D, format, kali, uang, type Desimal } from "@/lib/uang";

type Tx = Prisma.TransactionClient;

export async function kurangiStok(tx: Tx, barangId: string, gudangId: string, jumlah: Desimal, labelBarang: string) {
  await pastikanStokTersedia(tx, barangId, gudangId, jumlah, labelBarang);
  await tx.stokBarang.update({
    where: { barangId_gudangId: { barangId, gudangId } },
    data: { jumlah: { decrement: jumlah } },
  });
}

export async function pastikanStokTersedia(tx: Tx, barangId: string, gudangId: string, jumlah: Desimal, labelBarang: string, kecualiPeminjamanId?: string) {
  const stok = await tx.stokBarang.findUnique({ where: { barangId_gudangId: { barangId, gudangId } } });
  const diLuar = (await petaDiLuar(tx, { gudangId, barangIds: [barangId], kecualiPeminjamanId })).get(kunciDiLuar(barangId, gudangId)) ?? D(0);
  const tersedia = D(stok?.jumlah ?? 0).minus(diLuar);
  if (tersedia.lt(jumlah)) {
    throw new Error(
      `Stok ${labelBarang} tidak cukup di gudang ini (tersedia ${format(tersedia)}${diLuar.gt(0) ? `, ${format(diLuar)} sedang dipinjam` : ""}, diminta ${format(jumlah)})`,
    );
  }
}

export const kunciDiLuar = (barangId: string, gudangId: string) => `${barangId}|${gudangId}`;

export async function petaDiLuar(
  klien: Pick<Tx, "barisPeminjamanBarang">,
  saring: { gudangId?: string; barangIds?: string[]; kecualiPeminjamanId?: string } = {},
): Promise<Map<string, Desimal>> {
  const baris = await klien.barisPeminjamanBarang.findMany({
    where: {
      ...(saring.barangIds ? { barangId: { in: saring.barangIds } } : {}),
      peminjaman: {
        statusPersetujuan: "DISETUJUI",
        penyesuaianId: null,
        ...(saring.gudangId ? { gudangId: saring.gudangId } : {}),
        ...(saring.kecualiPeminjamanId ? { id: { not: saring.kecualiPeminjamanId } } : {}),
      },
    },
    select: { barangId: true, jumlah: true, jumlahKembali: true, peminjaman: { select: { gudangId: true } } },
  });
  const peta = new Map<string, Desimal>();
  for (const b of baris) {
    const sisa = D(b.jumlah).minus(D(b.jumlahKembali));
    if (sisa.lte(0)) continue;
    const k = kunciDiLuar(b.barangId, b.peminjaman.gudangId);
    peta.set(k, (peta.get(k) ?? D(0)).plus(sisa));
  }
  return peta;
}

export function bandingId(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export async function kunciBarangUrut(tx: Tx, barangIds: readonly string[]): Promise<Map<string, "BARANG" | "JASA">> {
  const ids = [...new Set(barangIds)];
  if (ids.length === 0) return new Map();
  const baris = await tx.$queryRaw<{ id: string; jenis: "BARANG" | "JASA" }[]>`SELECT "id", "jenis"::text AS "jenis" FROM "Barang" WHERE "id" = ANY(${ids}::text[]) ORDER BY "id" FOR NO KEY UPDATE`;
  return new Map(baris.map((b) => [b.id, b.jenis]));
}

export async function kunciStokUrut(tx: Tx, pasangan: { barangId: string; gudangId: string; buatKosong?: boolean }[]) {
  const unik = new Map<string, { barangId: string; gudangId: string; buatKosong: boolean }>();
  for (const p of pasangan) {
    const k = `${p.barangId}\u0000${p.gudangId}`;
    unik.set(k, { barangId: p.barangId, gudangId: p.gudangId, buatKosong: !!p.buatKosong || !!unik.get(k)?.buatKosong });
  }
  const urut = [...unik.values()].sort((x, y) => bandingId(x.barangId, y.barangId) || bandingId(x.gudangId, y.gudangId));
  const jenis = await kunciBarangUrut(tx, urut.map((p) => p.barangId));
  for (const p of urut) {
    if (p.buatKosong && jenis.get(p.barangId) === "BARANG") {
      await tx.$executeRaw`INSERT INTO "StokBarang" ("barangId", "gudangId", "jumlah") VALUES (${p.barangId}, ${p.gudangId}, 0) ON CONFLICT ("barangId", "gudangId") DO NOTHING`;
    }
    await tx.$queryRaw`SELECT 1 FROM "StokBarang" WHERE "barangId" = ${p.barangId} AND "gudangId" = ${p.gudangId} FOR UPDATE`;
  }
}

export function urutBarang<T extends { barangId: string }>(baris: readonly T[]): T[] {
  return [...baris].sort((x, y) => bandingId(x.barangId, y.barangId));
}

export async function tambahStok(tx: Tx, barangId: string, gudangId: string, jumlah: Desimal) {
  await tx.stokBarang.upsert({
    where: { barangId_gudangId: { barangId, gudangId } },
    create: { barangId, gudangId, jumlah },
    update: { jumlah: { increment: jumlah } },
  });
}

export async function labelBarang(tx: Tx, itemIds: string[]): Promise<Map<string, string>> {
  const daftarBarang = await tx.barang.findMany({ where: { id: { in: itemIds } }, select: { id: true, kode: true, nama: true } });
  return new Map(daftarBarang.map((i) => [i.id, `${i.kode} - ${i.nama}`]));
}

export async function perbaruiHargaRata(tx: Tx, barangId: string, jumlahMasuk: Desimal, hargaMasuk: Desimal, stokSudahTermasuk: boolean) {
  const barang = await tx.barang.findUniqueOrThrow({ where: { id: barangId }, select: { jenis: true, hargaBeli: true } });
  if (barang.jenis !== "BARANG" || jumlahMasuk.lte(0)) return;
  const agregat = await tx.stokBarang.aggregate({ where: { barangId }, _sum: { jumlah: true } });
  const stokTotal = D(agregat._sum.jumlah ?? 0);
  const stokLama = stokSudahTermasuk ? stokTotal.minus(jumlahMasuk) : stokTotal;
  const stokBaru = stokSudahTermasuk ? stokTotal : stokTotal.plus(jumlahMasuk);
  if (stokBaru.lte(0)) return;
  const nilaiLama = kali(stokLama.gt(0) ? stokLama : D(0), barang.hargaBeli);
  const hargaBaru = uang(nilaiLama.plus(kali(jumlahMasuk, hargaMasuk)).div(stokBaru));
  await tx.barang.update({ where: { id: barangId }, data: { hargaBeli: hargaBaru } });
}

export async function sesuaikanHargaRata(tx: Tx, barangId: string, selisihNilai: Desimal) {
  if (selisihNilai.isZero()) return;
  const barang = await tx.barang.findUniqueOrThrow({ where: { id: barangId }, select: { jenis: true, hargaBeli: true } });
  if (barang.jenis !== "BARANG") return;
  const agregat = await tx.stokBarang.aggregate({ where: { barangId }, _sum: { jumlah: true } });
  const stokTotal = D(agregat._sum.jumlah ?? 0);
  if (stokTotal.lte(0)) return;
  const hargaBaru = uang(kali(stokTotal, barang.hargaBeli).plus(selisihNilai).div(stokTotal));
  await tx.barang.update({ where: { id: barangId }, data: { hargaBeli: hargaBaru } });
}

export async function jenisBarang(tx: Tx, itemIds: string[]): Promise<Map<string, "BARANG" | "JASA">> {
  const daftar = await tx.barang.findMany({ where: { id: { in: [...new Set(itemIds)] } }, select: { id: true, jenis: true } });
  return new Map(daftar.map((b) => [b.id, b.jenis]));
}

export async function ubahNilaiStok(tx: Tx, barangId: string, selisihJumlah: Desimal, selisihNilai: Desimal) {
  const barang = await tx.barang.findUniqueOrThrow({ where: { id: barangId }, select: { jenis: true, hargaBeli: true } });
  if (barang.jenis !== "BARANG") return;
  const agregat = await tx.stokBarang.aggregate({ where: { barangId }, _sum: { jumlah: true } });
  const stokTotal = D(agregat._sum.jumlah ?? 0);
  const stokLama = stokTotal.minus(selisihJumlah);
  const nilaiBaru = kali(stokLama.gt(0) ? stokLama : D(0), barang.hargaBeli).plus(selisihNilai);
  if (stokTotal.lte(0)) return;
  const hargaBaru = uang(nilaiBaru.div(stokTotal));
  await tx.barang.update({ where: { id: barangId }, data: { hargaBeli: hargaBaru.lt(0) ? D(0) : hargaBaru } });
}
