import type { PrismaClient, Prisma } from "@/prisma-klien/client";
import { db } from "@/lib/db";
import { akunPemetaanTambahan, pastikanAkunMilik, pastikanAkunRinci } from "@/lib/baganAkun";
import { catatJurnal, type OpsiJurnal } from "@/lib/akuntansi";
import { D, format, jumlahkan, type Desimal } from "@/lib/uang";

const UTAMA = "utama";

export function kunciPeriodeGaji(perusahaanId: string, bulan: string): string {
  return perusahaanId === UTAMA ? bulan : `${bulan}@${perusahaanId}`;
}

type Klien = PrismaClient | Prisma.TransactionClient;
type Tx = Prisma.TransactionClient;

type AkunRingkas = { id: string; kode: string; nama: string };
export type AkunGajiBawaan = {
  bebanGaji: AkunRingkas | null;
  bebanTunjangan: AkunRingkas | null;
  hutangPotongan: AkunRingkas | null;
  bebanBonus: AkunRingkas | null;
  bebanHonorEvent: AkunRingkas | null;
  hutangPph21: AkunRingkas | null;
  hutangUpah: AkunRingkas | null;
  piutangKasbon: AkunRingkas | null;
  pendapatanPotonganGaji: AkunRingkas | null;
};

const AKUN_GAJI: Record<keyof AkunGajiBawaan, { kunci: string; kode: string; label: string }> = {
  bebanGaji: { kunci: "bebanGaji", kode: "5-2100", label: "Beban Gaji" },
  bebanTunjangan: { kunci: "bebanTunjangan", kode: "5-2500", label: "Beban Tunjangan" },
  hutangPotongan: { kunci: "hutangPotonganGaji", kode: "2-1310", label: "Hutang Potongan Gaji" },
  bebanBonus: { kunci: "bebanBonus", kode: "5-2400", label: "Beban Bonus" },
  bebanHonorEvent: { kunci: "bebanHonorEvent", kode: "5-1200", label: "Biaya Langsung Event" },
  hutangPph21: { kunci: "hutangPph21", kode: "2-1310", label: "Hutang PPh 21" },
  hutangUpah: { kunci: "hutangUpah", kode: "2-1450", label: "Hutang Gaji dan Upah" },
  piutangKasbon: { kunci: "piutangKasbon", kode: "1-1700", label: "Piutang Lain-lain (kasbon)" },
  pendapatanPotonganGaji: { kunci: "pendapatanPotonganGaji", kode: "4-9000", label: "Pendapatan Lain-lain" },
};

export async function akunGajiBawaan(klien: Klien = db): Promise<AkunGajiBawaan> {
  const kunci = Object.keys(AKUN_GAJI) as (keyof AkunGajiBawaan)[];
  const hasil = await Promise.all(
    kunci.map(async (k) => (await akunPemetaanTambahan(klien, AKUN_GAJI[k].kunci)) ?? (await klien.akun.findUnique({ where: { kode: AKUN_GAJI[k].kode } }))),
  );
  return Object.fromEntries(kunci.map((k, i) => [k, hasil[i] ? { id: hasil[i]!.id, kode: hasil[i]!.kode, nama: hasil[i]!.nama } : null])) as AkunGajiBawaan;
}

export function wajibAkunGaji(gaji: AkunGajiBawaan, k: keyof AkunGajiBawaan): AkunRingkas {
  const a = gaji[k];
  if (!a) {
    const d = AKUN_GAJI[k];
    throw new Error(`Akun ${d.label} belum ada. Terapkan Bagan Akun Standar (${d.kode}) atau atur Pemetaan Akun > Pemetaan tambahan "${d.kunci}"`);
  }
  return a;
}

const NOL = D(0);

export function sisaPotonganLama(b: { potongan: Desimal | number | string; pph21: Desimal | number | string; kasbon: Desimal | number | string; potonganLain: Desimal | number | string }) {
  return D(b.potongan).minus(b.pph21).minus(b.kasbon).minus(b.potonganLain);
}

type BarisJ = { akunId: string; debit: Desimal; kredit: Desimal; keterangan: string };
function sisi(akunId: string, nilai: Desimal, kredit: boolean, keterangan: string): BarisJ {
  const kr = kredit ? !nilai.isNegative() : nilai.isNegative();
  return { akunId, debit: kr ? NOL : nilai.abs(), kredit: kr ? nilai.abs() : NOL, keterangan };
}

export async function susunJurnalPenggajian(tx: Tx, penggajianId: string) {
  const g = await tx.penggajian.findUniqueOrThrow({
    where: { id: penggajianId },
    include: { baris: { include: { karyawan: { select: { akunBebanId: true } } } } },
  });
  const gaji = await akunGajiBawaan(tx);
  const baris: BarisJ[] = [];
  const peta = new Map<string, Desimal>();
  const tambah = (akunId: string, nilai: Desimal) => {
    if (!nilai.isZero()) peta.set(akunId, (peta.get(akunId) ?? NOL).plus(nilai));
  };
  const total = (k: "pph21" | "kasbon" | "potonganLain" | "upahEvent" | "bonus" | "diterima") => jumlahkan(g.baris.map((b) => b[k]));
  const pph = total("pph21");
  const kasbon = total("kasbon");

  if (g.jenis === "HONOR_EVENT") {
    const bruto = total("upahEvent");
    baris.push({ akunId: wajibAkunGaji(gaji, "bebanHonorEvent").id, debit: bruto, kredit: NOL, keterangan: `Honor event ${g.nomor}` });
    if (!pph.isZero()) baris.push(sisi(wajibAkunGaji(gaji, "hutangPph21").id, pph, true, `PPh 21 honor event ${g.nomor}`));
    if (!kasbon.isZero()) baris.push(sisi(wajibAkunGaji(gaji, "piutangKasbon").id, kasbon, true, `Potongan kasbon ${g.nomor}`));
    baris.push(sisi(wajibAkunGaji(gaji, "hutangUpah").id, total("diterima"), true, `Hutang honor event ${g.nomor}`));
  } else {
    const bebanGaji = wajibAkunGaji(gaji, "bebanGaji");
    const tunjangan = new Map<string, Desimal>();
    let sisaLama = NOL;
    for (const b of g.baris) {
      const akunKaryawan = b.karyawan.akunBebanId ?? bebanGaji.id;
      tambah(akunKaryawan, D(b.gajiPokok).minus(b.potonganAbsen));
      const akunTunj = gaji.bebanTunjangan?.id ?? akunKaryawan;
      if (!D(b.tunjangan).isZero()) tunjangan.set(akunTunj, (tunjangan.get(akunTunj) ?? NOL).plus(b.tunjangan));
      sisaLama = sisaLama.plus(sisaPotonganLama(b));
    }
    for (const [akunId, v] of peta) baris.push({ akunId, debit: v, kredit: NOL, keterangan: `Beban gaji pokok ${g.bulan}` });
    for (const [akunId, v] of tunjangan) baris.push({ akunId, debit: v, kredit: NOL, keterangan: `Beban tunjangan ${g.bulan}` });
    const bonus = total("bonus");
    if (!bonus.isZero()) baris.push({ akunId: wajibAkunGaji(gaji, "bebanBonus").id, debit: bonus, kredit: NOL, keterangan: `Bonus ${g.bulan}` });
    const upah = total("upahEvent");
    if (!upah.isZero()) baris.push({ akunId: wajibAkunGaji(gaji, "hutangUpah").id, debit: upah, kredit: NOL, keterangan: `Pelunasan honor event inhouse lewat gaji ${g.bulan}` });
    if (!pph.isZero()) baris.push(sisi(wajibAkunGaji(gaji, "hutangPph21").id, pph, true, `PPh 21 gaji ${g.bulan}`));
    if (!kasbon.isZero()) baris.push(sisi(wajibAkunGaji(gaji, "piutangKasbon").id, kasbon, true, `Potongan kasbon ${g.bulan}`));
    const potLain = total("potonganLain");
    if (!potLain.isZero()) baris.push(sisi(wajibAkunGaji(gaji, "pendapatanPotonganGaji").id, potLain, true, `Potongan lain gaji ${g.bulan}`));
    if (!sisaLama.isZero()) baris.push(sisi(wajibAkunGaji(gaji, "hutangPotongan").id, sisaLama, true, `Potongan gaji ${g.bulan}`));
    baris.push(sisi(g.akunKasId, D(g.totalDibayar), true, `Pembayaran gaji ${g.bulan}`));
  }
  return { g, baris };
}

export async function periksaAkunJurnalPenggajian(tx: Tx, penggajianId: string) {
  const { g, baris } = await susunJurnalPenggajian(tx, penggajianId);
  const akun = [...new Set(baris.filter((b) => !b.debit.isZero() || !b.kredit.isZero()).map((b) => b.akunId))];
  await pastikanAkunRinci(tx, akun);
  await pastikanAkunMilik(tx, akun, g.perusahaanId);
}

async function proyekJurnal(tx: Tx, g: { proyekId: string | null; perusahaanId: string }) {
  if (!g.proyekId) return null;
  const p = await tx.proyek.findUnique({ where: { id: g.proyekId }, select: { perusahaanId: true } });
  return p?.perusahaanId === g.perusahaanId ? g.proyekId : null;
}

export async function catatJurnalPenggajian(tx: Tx, penggajianId: string, opsi: OpsiJurnal = {}) {
  const { g, baris } = await susunJurnalPenggajian(tx, penggajianId);
  const jurnal = await catatJurnal(
    tx,
    "GJ",
    g.jenis === "HONOR_EVENT" ? `Honor Event ${g.nomor}${g.keterangan ? `: ${g.keterangan}` : ""}` : `Penggajian ${g.bulan}${g.keterangan ? `: ${g.keterangan}` : ""}`,
    "PENGGAJIAN",
    baris,
    { tanggal: g.tanggal, proyekId: await proyekJurnal(tx, g), ...opsi, perusahaanId: g.perusahaanId },
  );
  if (jurnal) {
    await tx.penggajian.update({ where: { id: g.id }, data: { jurnalId: jurnal.id } });
  }
  return jurnal;
}

export function nilaiPelunasanHonor(baris: { jenisKaryawan: string | null; diterima: Desimal | number | string }[]): Desimal {
  return jumlahkan(baris.filter((b) => b.jenisKaryawan !== "INHOUSE").map((b) => b.diterima));
}

export async function catatJurnalPelunasanHonor(tx: Tx, penggajianId: string, akunKasId: string, tanggal: Date) {
  const g = await tx.penggajian.findUniqueOrThrow({ where: { id: penggajianId }, include: { baris: true } });
  const nilai = nilaiPelunasanHonor(g.baris);
  if (!nilai.gt(0)) return null;
  const gaji = await akunGajiBawaan(tx);
  return catatJurnal(
    tx,
    "GJL",
    `Pelunasan honor event ${g.nomor}`,
    "PENGGAJIAN",
    [
      { akunId: wajibAkunGaji(gaji, "hutangUpah").id, debit: nilai, kredit: NOL, keterangan: `Pelunasan honor ${g.nomor}` },
      { akunId: akunKasId, debit: NOL, kredit: nilai, keterangan: `Pembayaran honor ${g.nomor}` },
    ],
    { tanggal, proyekId: await proyekJurnal(tx, g), perusahaanId: g.perusahaanId },
  );
}

export function ringkasanPenggajian(g: {
  periode: string;
  totalGajiPokok: Desimal | number | string;
  totalTunjangan: Desimal | number | string;
  totalPotongan: Desimal | number | string;
  totalDibayar: Desimal | number | string;
  baris: unknown[];
}): string {
  return `Periode ${g.periode}: ${g.baris.length} karyawan, gaji pokok ${format(g.totalGajiPokok)}, tunjangan ${format(g.totalTunjangan)}, potongan ${format(g.totalPotongan)}, dibayar ${format(g.totalDibayar)}`;
}

export async function daftarKaryawanAktif(klien: Klien = db, perusahaanId?: string | null) {
  return klien.karyawan.findMany({
    where: { status: "AKTIF", ...(perusahaanId ? { perusahaanId } : {}) },
    orderBy: { nama: "asc" },
    select: { id: true, kode: true, nama: true, jabatan: true, gajiPokok: true, tunjangan: true, departemen: { select: { nama: true } } },
  });
}
