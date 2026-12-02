import type { PrismaClient, Prisma } from "@/prisma-klien/client";
import { D, type Desimal } from "@/lib/uang";
import { akunGajiBawaan, nilaiPelunasanHonor, sisaPotonganLama } from "@/lib/sdm";

type Klien = PrismaClient | Prisma.TransactionClient;
const NOL = D(0);

export type BarisSubledger = { kunci: string; label: string; kode: string | null; bukuBesar: Desimal; dokumen: Desimal; selisih: Desimal; sinkron: boolean };

/*
 * Cek subledger penggajian (halaman Integritas): saldo akun Hutang PPh 21, Hutang Gaji dan Upah, dan 1-1700 kasbon
 * dibandingkan dengan saldo yang disusun dari dokumen sumbernya:
 *  - Penggajian disetujui dan tidak dibatalkan: PPh 21, potongan lama tanpa rincian,
 *    honor event (yang diterima masuk Hutang Upah), pelunasan honor lewat kas, upah event inhouse yang dilunasi gaji,
 *    dan potongan kasbon;
 *  - Setoran PPh 21 disetujui yang belum dibatalkan (mengurangi Hutang PPh 21);
 *  - Kas Masuk dan Kas Keluar ke Hutang PPh 21 dan Hutang Upah (setoran pajak lama), dibaca dari jurnal bersumber
 *    KAS_MASUK dan KAS_KELUAR, karena saat alur persetujuan mati kas tanpa karyawan dicatat langsung tanpa DokumenKas.
 * Kasbon disusun per karyawan dari dokumennya saja (temuan tinjau T2 no. 9), tidak dari jurnal: Kas Keluar kasbon
 * disetujui menambah, Kas Masuk kasbon disetujui dan potongan kasbon di penggajian disetujui mengurangi. Kasbon selalu
 * punya DokumenKas berkaryawan (aksi/jurnal.ts), jadi jumlahnya harus sama dengan saldo 1-1700. Baris tambahan
 * "kasbon-negatif" menandai karyawan yang potongannya melebihi kasbon yang diberikan.
 * Jurnal manual (Jurnal Umum) ke akun-akun ini tidak punya dokumen sumber, jadi muncul sebagai selisih.
 * Saldo normal: kewajiban = kredit - debit, kasbon (aset) = debit - kredit.
 */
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
    // kasbon hanya dari dokumen (bukan jurnal kas), supaya perbandingan dengan buku besar tidak tautologis
    const dok = (dokumen.get(t.akun.id) ?? NOL).plus(t.kunci === "kasbon" ? NOL : saldo(dariKas, t.akun.id, t.aset));
    const selisih = bukuBesar.minus(dok);
    return { kunci: t.kunci, label: t.label, kode: t.akun.kode, bukuBesar, dokumen: dok, selisih, sinkron: selisih.isZero() };
  });
  const negatif = [...kasbonKaryawan.values()].filter((v) => v.isNegative());
  const totalNegatif = negatif.reduce((a, b) => a.plus(b), NOL);
  hasil.push({ kunci: "kasbon-negatif", label: "Kasbon per karyawan tidak minus", kode: gaji.piutangKasbon?.kode ?? null, bukuBesar: NOL, dokumen: totalNegatif, selisih: totalNegatif, sinkron: negatif.length === 0 });
  return hasil;
}
