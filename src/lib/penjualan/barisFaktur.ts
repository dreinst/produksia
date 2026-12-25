import type { Prisma } from "@/prisma-klien/client";
import type { JenisNilai, ModeDokumen } from "@/prisma-klien/enums";
import { D, bacaUang, format, jumlahkan, terbesar, terkecil, uang, type Desimal } from "@/lib/uang";
import { nilaiBaris, subtotalBaris } from "@/lib/nilaiBaris";
import { NOL, rapikanTeks, bacaJenisNilai, bacaAngka, bacaJsonBaris, objek, idTeks, angkaMentah, type Klien, type Angka } from "@/lib/penjualan/isianDokumen";
import { hitungDiskon, hitungFee } from "@/lib/penjualan/nilaiDokumen";

export type MasukanBarisFaktur =
  | { jalur: "ID"; baris: { barisPesananId: string; barangId?: string | null; jumlah: Desimal }[] }
  | { jalur: "LAMA"; baris: { barangId: string; jumlah: Desimal; harga: Desimal }[] };

export function bacaBarisFaktur(dataFormulir: FormData): MasukanBarisFaktur {
  const larik = bacaJsonBaris(dataFormulir.get("baris"), "Minimal 1 baris barang wajib diisi").map(objek);
  const dipakai = larik.filter((l) => idTeks(l.barisPesananId) || idTeks(l.barangId));
  const berId = dipakai.filter((l) => idTeks(l.barisPesananId));
  if (berId.length > 0 && berId.length < dipakai.length) throw new Error("Baris faktur harus semuanya memakai baris pesanan atau semuanya tidak");
  if (berId.length > 0) {
    const baris = berId.map((l) => ({ barisPesananId: idTeks(l.barisPesananId)!, barangId: idTeks(l.barangId), jumlah: uang(angkaMentah(l.jumlah)) })).filter((l) => l.jumlah.gt(0));
    if (baris.length === 0) throw new Error("Minimal 1 baris barang dengan jumlah > 0 wajib diisi");
    return { jalur: "ID", baris };
  }
  const baris = dipakai.map((l) => ({ barangId: idTeks(l.barangId)!, jumlah: uang(angkaMentah(l.jumlah)), harga: uang(angkaMentah(l.harga)) })).filter((l) => l.jumlah.gt(0));
  if (baris.length === 0) throw new Error("Minimal 1 baris barang dengan jumlah > 0 wajib diisi");
  if (baris.some((l) => l.harga.isNegative())) throw new Error("Harga tidak boleh negatif");
  return { jalur: "LAMA", baris };
}

export type BarisPesananSumber = {
  id: string;
  barangId: string;
  jumlah: Angka;
  jumlahDifaktur: Angka;
  jumlahTerkirim?: Angka;
  harga: Angka;
  frekuensi: Angka;
  satuanFrekuensi: string | null;
  bagian: string | null;
  urutan: number;
  nama: string | null;
  deskripsi: string | null;
  satuan: string | null;
  keterangan: string | null;
};

export type PesananSumber = {
  mode: ModeDokumen;
  baris: readonly BarisPesananSumber[];
  jenisDiskon: JenisNilai;
  nilaiDiskon: Angka;
  diskon: Angka;
  jenisFee: JenisNilai;
  nilaiFee: Angka;
  fee: Angka;
  faktur?: readonly { fee: Angka; diskon: Angka }[];
};

export type BarisFakturSiap = {
  barisPesananId: string | null;
  barangId: string;
  jumlah: Desimal;
  harga: Desimal;
  frekuensi: Desimal;
  satuanFrekuensi: string | null;
  bagian: string | null;
  urutan: number;
  nama: string | null;
  deskripsi: string | null;
  satuan: string | null;
  keterangan: string | null;
};

const urutBarisPesanan = (baris: readonly BarisPesananSumber[]) => [...baris].sort((a, b) => a.urutan - b.urutan || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

export function siapkanBarisJalurId(pesanan: Pick<PesananSumber, "baris">, masukan: readonly { barisPesananId: string; jumlah: Desimal }[]): BarisFakturSiap[] {
  const peta = new Map(pesanan.baris.map((b) => [b.id, b]));
  const diminta = new Map<string, Desimal>();
  for (const l of masukan) {
    if (!peta.has(l.barisPesananId)) throw new Error("Baris pesanan tidak ditemukan di pesanan ini");
    diminta.set(l.barisPesananId, (diminta.get(l.barisPesananId) ?? NOL).plus(l.jumlah));
  }
  const hasil: BarisFakturSiap[] = [];
  for (const b of urutBarisPesanan(pesanan.baris)) {
    const jumlah = diminta.get(b.id);
    if (!jumlah) continue;
    const sisa = D(b.jumlah).minus(D(b.jumlahDifaktur));
    if (jumlah.gt(sisa)) throw new Error(`Kuantitas faktur melebihi sisa yang belum ditagih (sisa ${format(sisa)}, diminta ${format(jumlah)})`);
    hasil.push({
      barisPesananId: b.id,
      barangId: b.barangId,
      jumlah,
      harga: D(b.harga),
      frekuensi: D(b.frekuensi),
      satuanFrekuensi: b.satuanFrekuensi,
      bagian: b.bagian,
      urutan: b.urutan,
      nama: b.nama,
      deskripsi: b.deskripsi,
      satuan: b.satuan,
      keterangan: b.keterangan,
    });
  }
  return hasil;
}

export function jalurLamaBolehUntuk(pesanan: Pick<PesananSumber, "mode" | "baris">): boolean {
  if (pesanan.mode !== "STANDAR") return false;
  return pesanan.baris.every((b) => D(b.frekuensi).equals(1) && !b.nama);
}

export type TerkirimBelumDifaktur = { barisPesananId: string; jumlah: Angka };

export async function kunciBarisPesananPenjualan(tx: Prisma.TransactionClient, pesananId: string, ids?: readonly string[]) {
  if (ids === undefined) {
    await tx.$queryRaw`SELECT "id" FROM "BarisPesananPenjualan" WHERE "pesananId" = ${pesananId} ORDER BY "id" FOR NO KEY UPDATE`;
  } else if (ids.length > 0) {
    await tx.$queryRaw`SELECT "id" FROM "BarisPesananPenjualan" WHERE "pesananId" = ${pesananId} AND "id" = ANY(${[...new Set(ids)]}::text[]) ORDER BY "id" FOR NO KEY UPDATE`;
  }
}

export async function kunciBarisSuratJalanPesanan(tx: Prisma.TransactionClient, pesananId: string, barangIds?: readonly string[]) {
  if (barangIds === undefined) {
    await tx.$queryRaw`SELECT "id" FROM "BarisPengiriman" WHERE "pengirimanId" IN (SELECT "id" FROM "PengirimanPesanan" WHERE "pesananId" = ${pesananId}) ORDER BY "id" FOR UPDATE`;
  } else if (barangIds.length > 0) {
    await tx.$queryRaw`SELECT "id" FROM "BarisPengiriman" WHERE "pengirimanId" IN (SELECT "id" FROM "PengirimanPesanan" WHERE "pesananId" = ${pesananId}) AND "barangId" = ANY(${[...new Set(barangIds)]}::text[]) ORDER BY "id" FOR UPDATE`;
  }
}

export async function kunciBarisSuratJalan(tx: Prisma.TransactionClient, ids: readonly string[]) {
  if (ids.length === 0) return;
  await tx.$queryRaw`SELECT "id" FROM "BarisPengiriman" WHERE "id" = ANY(${[...new Set(ids)]}::text[]) ORDER BY "id" FOR UPDATE`;
}

export async function bacaTerkirimBelumDifaktur(klien: Klien, pesananId: string): Promise<TerkirimBelumDifaktur[]> {
  const baris = await klien.barisPengiriman.findMany({
    where: { pengiriman: { pesananId } },
    orderBy: [{ pengiriman: { tanggal: "asc" } }, { id: "asc" }],
    select: { barisPesananId: true, jumlah: true, jumlahDifaktur: true },
  });
  return baris.map((b) => ({ barisPesananId: b.barisPesananId, jumlah: D(b.jumlah).minus(D(b.jumlahDifaktur)) })).filter((b) => b.jumlah.gt(0));
}

export function siapkanBarisJalurLama(
  pesanan: Pick<PesananSumber, "mode" | "baris">,
  masukan: readonly { barangId: string; jumlah: Desimal; harga: Desimal }[],
  terkirim?: readonly TerkirimBelumDifaktur[],
): BarisFakturSiap[] {
  if (!jalurLamaBolehUntuk(pesanan)) throw new Error("Faktur pesanan ini wajib dibuat dari komposer faktur (baris pesanan per id)");
  const urut = urutBarisPesanan(pesanan.baris);
  const dipakai = new Map<string, Desimal>();
  const ruang = (b: BarisPesananSumber) => D(b.jumlah).minus(D(b.jumlahDifaktur)).minus(dipakai.get(b.id) ?? NOL);
  const antrean = (terkirim ?? urut.map((b) => ({ barisPesananId: b.id, jumlah: D(b.jumlahTerkirim ?? 0).minus(D(b.jumlahDifaktur)) }))).map((t) => ({
    id: t.barisPesananId,
    sisa: terbesar(D(t.jumlah), NOL),
  }));
  const hasil: BarisFakturSiap[] = [];
  for (const l of masukan) {
    const cocok = urut.filter((b) => b.barangId === l.barangId);
    if (cocok.length === 0) throw new Error("Barang tidak ada di pesanan ini");
    const sisa = jumlahkan(cocok.map((b) => D(b.jumlah).minus(D(b.jumlahDifaktur))));
    const sisaKumulatif = jumlahkan(cocok.map(ruang));
    if (l.jumlah.gt(sisa) || l.jumlah.gt(sisaKumulatif)) {
      throw new Error(`Kuantitas faktur melebihi sisa yang belum ditagih (sisa ${format(terkecil(sisa, sisaKumulatif))}, diminta ${format(l.jumlah)})`);
    }
    const petaCocok = new Map(cocok.map((b) => [b.id, b]));
    const bagian = new Map<string, Desimal>();
    let tersisa = l.jumlah;
    const ambilKe = (b: BarisPesananSumber, batas: Desimal) => {
      const ambil = terkecil(terkecil(terbesar(ruang(b), NOL), batas), tersisa);
      if (ambil.lte(0)) return NOL;
      dipakai.set(b.id, (dipakai.get(b.id) ?? NOL).plus(ambil));
      bagian.set(b.id, (bagian.get(b.id) ?? NOL).plus(ambil));
      tersisa = tersisa.minus(ambil);
      return ambil;
    };
    for (const t of antrean) {
      if (tersisa.lte(0)) break;
      const b = petaCocok.get(t.id);
      if (b && t.sisa.gt(0)) t.sisa = t.sisa.minus(ambilKe(b, t.sisa));
    }
    for (const b of cocok) {
      if (tersisa.lte(0)) break;
      ambilKe(b, tersisa);
    }
    for (const b of cocok) {
      const jumlah = bagian.get(b.id);
      if (!jumlah) continue;
      hasil.push({ barisPesananId: b.id, barangId: l.barangId, jumlah, harga: l.harga, frekuensi: D(1), satuanFrekuensi: null, bagian: null, urutan: hasil.length, nama: null, deskripsi: null, satuan: null, keterangan: null });
    }
  }
  return hasil;
}

export function siapkanBarisFaktur(pesanan: Pick<PesananSumber, "mode" | "baris">, masukan: MasukanBarisFaktur, terkirim?: readonly TerkirimBelumDifaktur[]): BarisFakturSiap[] {
  return masukan.jalur === "ID" ? siapkanBarisJalurId(pesanan, masukan.baris) : siapkanBarisJalurLama(pesanan, masukan.baris, terkirim);
}

export function dataBarisFaktur(baris: readonly BarisFakturSiap[], nilaiTransit: readonly Desimal[] = []) {
  return baris.map((l, i) => ({
    barangId: l.barangId,
    jumlah: l.jumlah,
    harga: l.harga,
    subtotal: nilaiBaris(l),
    nilaiTransit: nilaiTransit[i] ?? NOL,
    frekuensi: l.frekuensi,
    satuanFrekuensi: l.satuanFrekuensi,
    bagian: l.bagian,
    urutan: l.urutan,
    nama: l.nama,
    deskripsi: l.deskripsi,
    satuan: l.satuan,
    keterangan: l.keterangan,
    barisPesananId: l.barisPesananId,
  }));
}

export type KonteksProrata = { subtotalPesanan: Desimal; feeLain: Desimal; diskonLain: Desimal; menutup: boolean };

export function konteksProrata(pesanan: Pick<PesananSumber, "baris" | "faktur">, daftarBaris: readonly Pick<BarisFakturSiap, "barisPesananId" | "jumlah">[]): KonteksProrata {
  const tambahan = new Map<string, Desimal>();
  for (const l of daftarBaris) if (l.barisPesananId) tambahan.set(l.barisPesananId, (tambahan.get(l.barisPesananId) ?? NOL).plus(l.jumlah));
  const menutup = pesanan.baris.every((b) => D(b.jumlahDifaktur).plus(tambahan.get(b.id) ?? NOL).gte(D(b.jumlah)));
  return {
    subtotalPesanan: subtotalBaris(pesanan.baris),
    feeLain: jumlahkan((pesanan.faktur ?? []).map((f) => f.fee)),
    diskonLain: jumlahkan((pesanan.faktur ?? []).map((f) => f.diskon)),
    menutup,
  };
}

export function bagianProrata(nilaiPesanan: Desimal, subtotalFaktur: Desimal, subtotalPesanan: Desimal, sudahLain: Desimal, menutup: boolean): Desimal {
  const sisa = terbesar(nilaiPesanan.minus(sudahLain), NOL);
  if (nilaiPesanan.isZero() || subtotalPesanan.lte(0)) return NOL;
  if (menutup) return sisa;
  return terkecil(uang(nilaiPesanan.mul(subtotalFaktur).div(subtotalPesanan)), sisa);
}

export function feeFaktur(p: Pick<PesananSumber, "jenisFee" | "nilaiFee" | "fee">, subtotal: Desimal, diskon: Desimal, ctx: KonteksProrata): Desimal {
  if (p.jenisFee === "PERSEN") return hitungFee(subtotal.minus(diskon), "PERSEN", D(p.nilaiFee));
  return bagianProrata(D(p.fee), subtotal, ctx.subtotalPesanan, ctx.feeLain, ctx.menutup);
}

export function diskonWarisan(p: Pick<PesananSumber, "jenisDiskon" | "nilaiDiskon" | "diskon">, subtotal: Desimal, ctx: KonteksProrata): Desimal {
  if (p.jenisDiskon === "PERSEN") return hitungDiskon(subtotal, "PERSEN", D(p.nilaiDiskon));
  return terkecil(bagianProrata(D(p.diskon), subtotal, ctx.subtotalPesanan, ctx.diskonLain, ctx.menutup), terbesar(subtotal, NOL));
}

export function bacaDiskonFaktur(
  dataFormulir: FormData,
  subtotal: Desimal,
  pesanan: Pick<PesananSumber, "jenisDiskon" | "nilaiDiskon" | "diskon">,
  ctx: KonteksProrata,
): { jenisDiskon: JenisNilai; nilaiDiskon: Desimal; diskon: Desimal } {
  let hasil: { jenisDiskon: JenisNilai; nilaiDiskon: Desimal; diskon: Desimal };
  const diskonLama = dataFormulir.get("diskon");
  if (rapikanTeks(dataFormulir.get("jenisDiskon")) !== null) {
    const jenisDiskon = bacaJenisNilai(dataFormulir.get("jenisDiskon"), "diskon");
    const nilaiDiskon = bacaAngka(dataFormulir.get("nilaiDiskon"), "Diskon");
    hasil = { jenisDiskon, nilaiDiskon, diskon: hitungDiskon(subtotal, jenisDiskon, nilaiDiskon) };
  } else if (typeof diskonLama === "string" && diskonLama.trim() !== "") {
    const diskon = bacaUang(diskonLama, "Diskon", { allowZero: true });
    hasil = { jenisDiskon: "NOMINAL", nilaiDiskon: diskon, diskon };
  } else {
    const diskon = diskonWarisan(pesanan, subtotal, ctx);
    hasil = { jenisDiskon: pesanan.jenisDiskon, nilaiDiskon: pesanan.jenisDiskon === "PERSEN" ? uang(pesanan.nilaiDiskon) : diskon, diskon };
  }
  if (hasil.diskon.gt(subtotal)) throw new Error(`Diskon (${format(hasil.diskon)}) melebihi subtotal faktur (${format(subtotal)})`);
  return hasil;
}
