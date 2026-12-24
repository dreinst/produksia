import type { PrismaClient, Prisma } from "@/prisma-klien/client";
import { D, type Desimal } from "@/lib/uang";
import { akunGajiBawaan, nilaiPelunasanHonor, sisaPotonganLama } from "@/lib/sdm";

type Klien = PrismaClient | Prisma.TransactionClient;
const NOL = D(0);

export type BarisSubledger = { kunci: string; label: string; kode: string | null; bukuBesar: Desimal; dokumen: Desimal; selisih: Desimal; sinkron: boolean };

export async function periksaSubledgerGaji(klien: Klien, perusahaanId?: string): Promise<BarisSubledger[]> {
  const gaji = await akunGajiBawaan(klien);
  const target: { kunci: string; label: string; akun: { id: string; kode: string } | null; aset: boolean }[] = [
    { kunci: "pph21", label: "Hutang PPh 21", akun: gaji.hutangPph21, aset: false },
    { kunci: "upah", label: "Hutang Gaji dan Upah", akun: gaji.hutangUpah, aset: false },
    { kunci: "kasbon", label: "Kasbon (Piutang Lain-lain)", akun: gaji.piutangKasbon, aset: true },
  ];
  const dokumen = new Map<string, Desimal>();
  const tambah = (akun: { id: string } | null, nilai: Desimal) => {
    if (akun && !nilai.isZero()) dokumen.set(akun.id, (dokumen.get(akun.id) ?? NOL).plus(nilai));
  };
  const saring = perusahaanId ? { perusahaanId } : {};
  const docs = await klien.penggajian.findMany({
    where: { ...saring, statusPersetujuan: "DISETUJUI", dibatalkanPada: null },
    select: { jenis: true, jurnalPelunasanId: true, baris: true },
  });
  const kasbonKaryawan = new Map<string, Desimal>();
  const kasbon = (karyawanId: string, nilai: Desimal) => kasbonKaryawan.set(karyawanId, (kasbonKaryawan.get(karyawanId) ?? NOL).plus(nilai));
  for (const g of docs) {
    for (const b of g.baris) {
      tambah(gaji.hutangPph21, D(b.pph21));
      tambah(gaji.piutangKasbon, D(b.kasbon).neg());
      if (!D(b.kasbon).isZero()) kasbon(b.karyawanId, D(b.kasbon).neg());
      if (g.jenis === "HONOR_EVENT") tambah(gaji.hutangUpah, D(b.diterima));
      else {
        tambah(gaji.hutangUpah, D(b.upahEvent).neg());
        tambah(gaji.hutangPotongan, sisaPotonganLama(b));
      }
    }
    if (g.jenis === "HONOR_EVENT" && g.jurnalPelunasanId) tambah(gaji.hutangUpah, nilaiPelunasanHonor(g.baris).neg());
  }
  const [setoran, kasKasbon] = await Promise.all([
    klien.setoranPph21.aggregate({ where: { ...saring, statusPersetujuan: "DISETUJUI", dibatalkanPada: null }, _sum: { jumlah: true } }),
    klien.dokumenKas.findMany({ where: { ...saring, statusPersetujuan: "DISETUJUI", karyawanId: { not: null } }, select: { karyawanId: true, jenis: true, jumlah: true } }),
  ]);
  tambah(gaji.hutangPph21, D(setoran._sum.jumlah ?? 0).neg());
  for (const k of kasKasbon) {
    const nilai = k.jenis === "KELUAR" ? D(k.jumlah) : D(k.jumlah).neg();
    tambah(gaji.piutangKasbon, nilai);
    kasbon(k.karyawanId!, nilai);
  }
  const ids = target.map((t) => t.akun?.id).filter((x): x is string => Boolean(x));
  const [semua, dariKas] = await Promise.all([
    klien.barisJurnal.groupBy({ by: ["akunId"], where: { akunId: { in: ids }, jurnal: saring }, _sum: { debit: true, kredit: true } }),
    klien.barisJurnal.groupBy({ by: ["akunId"], where: { akunId: { in: ids }, jurnal: { ...saring, sumber: { in: ["KAS_MASUK", "KAS_KELUAR"] } } }, _sum: { debit: true, kredit: true } }),
  ]);
  const saldo = (rows: typeof semua, akunId: string, aset: boolean) => {
    const r = rows.find((x) => x.akunId === akunId);
    const d = D(r?._sum.debit ?? 0), k = D(r?._sum.kredit ?? 0);
    return aset ? d.minus(k) : k.minus(d);
  };
  const hasil = target.map((t) => {
    if (!t.akun) return { kunci: t.kunci, label: t.label, kode: null, bukuBesar: NOL, dokumen: NOL, selisih: NOL, sinkron: true };
    const bukuBesar = saldo(semua, t.akun.id, t.aset);
    const dok = (dokumen.get(t.akun.id) ?? NOL).plus(t.kunci === "kasbon" ? NOL : saldo(dariKas, t.akun.id, t.aset));
    const selisih = bukuBesar.minus(dok);
    return { kunci: t.kunci, label: t.label, kode: t.akun.kode, bukuBesar, dokumen: dok, selisih, sinkron: selisih.isZero() };
  });
  const negatif = [...kasbonKaryawan.values()].filter((v) => v.isNegative());
  const totalNegatif = negatif.reduce((a, b) => a.plus(b), NOL);
  hasil.push({ kunci: "kasbon-negatif", label: "Kasbon per karyawan tidak minus", kode: gaji.piutangKasbon?.kode ?? null, bukuBesar: NOL, dokumen: totalNegatif, selisih: totalNegatif, sinkron: negatif.length === 0 });
  return hasil;
}
