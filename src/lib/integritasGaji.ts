import type { PrismaClient, Prisma } from "@/prisma-klien/client";
import { D, type Desimal } from "@/lib/uang";
import { akunGajiBawaan, bpjsBaris, nilaiPelunasanHonor, sisaPotonganLama } from "@/lib/sdm";

type Klien = PrismaClient | Prisma.TransactionClient;
const NOL = D(0);

export type BarisSubledger = { kunci: string; label: string; kode: string | null; bukuBesar: Desimal; dokumen: Desimal; selisih: Desimal; sinkron: boolean };

/*
 * Cek subledger penggajian (halaman Integritas): saldo akun Hutang PPh 21, Hutang BPJS, Hutang Gaji dan Upah, dan
 * 1-1700 kasbon dibandingkan dengan saldo yang disusun dari dokumen sumbernya:
 *  - Penggajian disetujui dan tidak dibatalkan: PPh 21, BPJS (karyawan + perusahaan), potongan lama tanpa rincian,
 *    honor event (yang diterima masuk Hutang Upah), pelunasan honor lewat kas, upah event inhouse yang dilunasi gaji,
 *    dan potongan kasbon;
 *  - Kas Masuk dan Kas Keluar (setoran pajak dan BPJS, pemberian dan pengembalian kasbon), dibaca dari jurnal
 *    bersumber KAS_MASUK dan KAS_KELUAR, karena saat alur persetujuan mati kas dicatat langsung tanpa DokumenKas.
 * Jurnal manual (Jurnal Umum) ke akun-akun ini tidak punya dokumen sumber, jadi muncul sebagai selisih.
 * Saldo normal: kewajiban = kredit - debit, kasbon (aset) = debit - kredit.
 */
export async function periksaSubledgerGaji(klien: Klien, perusahaanId?: string): Promise<BarisSubledger[]> {
  const gaji = await akunGajiBawaan(klien);
  const target: { kunci: string; label: string; akun: { id: string; kode: string } | null; aset: boolean }[] = [
    { kunci: "pph21", label: "Hutang PPh 21", akun: gaji.hutangPph21, aset: false },
    { kunci: "bpjs", label: "Hutang BPJS", akun: gaji.hutangBpjs, aset: false },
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
  for (const g of docs) {
    for (const b of g.baris) {
      tambah(gaji.hutangPph21, D(b.pph21));
      tambah(gaji.hutangBpjs, (() => { const x = bpjsBaris(b); return x.karyawan.plus(x.perusahaan); })());
      tambah(gaji.piutangKasbon, D(b.kasbon).neg());
      if (g.jenis === "HONOR_EVENT") tambah(gaji.hutangUpah, D(b.diterima));
      else {
        tambah(gaji.hutangUpah, D(b.upahEvent).neg());
        tambah(gaji.hutangPotongan, sisaPotonganLama(b));
      }
    }
    if (g.jenis === "HONOR_EVENT" && g.jurnalPelunasanId) tambah(gaji.hutangUpah, nilaiPelunasanHonor(g.baris).neg());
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
  return target.map((t) => {
    if (!t.akun) return { kunci: t.kunci, label: t.label, kode: null, bukuBesar: NOL, dokumen: NOL, selisih: NOL, sinkron: true };
    const bukuBesar = saldo(semua, t.akun.id, t.aset);
    const dok = (dokumen.get(t.akun.id) ?? NOL).plus(saldo(dariKas, t.akun.id, t.aset));
    const selisih = bukuBesar.minus(dok);
    return { kunci: t.kunci, label: t.label, kode: t.akun.kode, bukuBesar, dokumen: dok, selisih, sinkron: selisih.isZero() };
  });
}
