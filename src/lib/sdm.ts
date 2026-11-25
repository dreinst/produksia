import type { PrismaClient, Prisma } from "@/prisma-klien/client";
import { db } from "@/lib/db";
import { akunPemetaanTambahan, pastikanAkunMilik, pastikanAkunRinci } from "@/lib/baganAkun";
import { catatJurnal, type OpsiJurnal } from "@/lib/akuntansi";
import { D, format, jumlahkan, type Desimal } from "@/lib/uang";

/** Sama dengan PERUSAHAAN_UTAMA di perusahaan.ts; disalin supaya berkas ini tidak memuat modul sesi (D1 §3.1). */
const UTAMA = "utama";

/**
 * Kunci unik Penggajian.periode (D1 §2.4.3, §8.2, F20): perusahaan utama = "YYYY-MM" (sama dengan bulan, perilaku
 * lama), perusahaan lain = "YYYY-MM@<perusahaanId>". Kode baru membaca kolom `bulan`, bukan kunci ini. Diekspor ulang
 * dari perusahaan.ts.
 */
export function kunciPeriodeGaji(perusahaanId: string, bulan: string): string {
  return perusahaanId === UTAMA ? bulan : `${bulan}@${perusahaanId}`;
}

type Klien = PrismaClient | Prisma.TransactionClient;
type Tx = Prisma.TransactionClient;

/*
 * Siklus SDM: akun bawaan penggajian. Prioritas: Pemetaan tambahan (kunci di bawah), kalau belum diatur jatuh ke akun
 * standar Bagan Akun EO/WO (lihat BAGAN-AKUN.md):
 *   bebanGaji 5-2100 Gaji Pokok · bebanTunjangan 5-2500 BPJS & Tunjangan · bebanBonus 5-2400 THR & Bonus ·
 *   bebanBpjs 5-2500 (iuran BPJS bagian perusahaan) · bebanHonorEvent 5-1200 Biaya Langsung Event ·
 *   hutangPph21 2-1310 · hutangBpjs 2-1460 · hutangUpah 2-1450 Hutang Gaji dan Upah · piutangKasbon 1-1700 ·
 *   pendapatanPotonganGaji 4-9000 Pendapatan Lain-lain (potongan lain, mis. denda) ·
 *   hutangPotongan 2-1310 (kunci lama "hutangPotonganGaji"): hanya untuk potongan baris lama tanpa rincian.
 */
type AkunRingkas = { id: string; kode: string; nama: string };
export type AkunGajiBawaan = {
  bebanGaji: AkunRingkas | null;
  bebanTunjangan: AkunRingkas | null;
  hutangPotongan: AkunRingkas | null;
  bebanBonus: AkunRingkas | null;
  bebanBpjs: AkunRingkas | null;
  bebanHonorEvent: AkunRingkas | null;
  hutangPph21: AkunRingkas | null;
  hutangBpjs: AkunRingkas | null;
  hutangUpah: AkunRingkas | null;
  piutangKasbon: AkunRingkas | null;
  pendapatanPotonganGaji: AkunRingkas | null;
};

const AKUN_GAJI: Record<keyof AkunGajiBawaan, { kunci: string; kode: string; label: string }> = {
  bebanGaji: { kunci: "bebanGaji", kode: "5-2100", label: "Beban Gaji" },
  bebanTunjangan: { kunci: "bebanTunjangan", kode: "5-2500", label: "Beban Tunjangan" },
  hutangPotongan: { kunci: "hutangPotonganGaji", kode: "2-1310", label: "Hutang Potongan Gaji" },
  bebanBonus: { kunci: "bebanBonus", kode: "5-2400", label: "Beban Bonus" },
  bebanBpjs: { kunci: "bebanBpjs", kode: "5-2500", label: "Beban BPJS Perusahaan" },
  bebanHonorEvent: { kunci: "bebanHonorEvent", kode: "5-1200", label: "Biaya Langsung Event" },
  hutangPph21: { kunci: "hutangPph21", kode: "2-1310", label: "Hutang PPh 21" },
  hutangBpjs: { kunci: "hutangBpjs", kode: "2-1460", label: "Hutang BPJS" },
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

/** Akun wajib ada; pesan galat menyebut kode standar dan kunci pemetaan tambahannya. */
export function wajibAkunGaji(gaji: AkunGajiBawaan, k: keyof AkunGajiBawaan): AkunRingkas {
  const a = gaji[k];
  if (!a) {
    const d = AKUN_GAJI[k];
    throw new Error(`Akun ${d.label} belum ada. Terapkan Bagan Akun Standar (${d.kode}) atau atur Pemetaan Akun > Pemetaan tambahan "${d.kunci}"`);
  }
  return a;
}

const NOL = D(0);

/** Total BPJS satu baris: bagian karyawan dan bagian perusahaan. */
export function bpjsBaris(b: {
  bpjsKesKaryawan: Desimal | number | string; bpjsJhtKaryawan: Desimal | number | string; bpjsJpKaryawan: Desimal | number | string;
  bpjsKesPerusahaan: Desimal | number | string; bpjsJhtPerusahaan: Desimal | number | string; bpjsJpPerusahaan: Desimal | number | string;
  bpjsJkkPerusahaan: Desimal | number | string; bpjsJkmPerusahaan: Desimal | number | string;
}) {
  const karyawan = jumlahkan([b.bpjsKesKaryawan, b.bpjsJhtKaryawan, b.bpjsJpKaryawan]);
  const perusahaan = jumlahkan([b.bpjsKesPerusahaan, b.bpjsJhtPerusahaan, b.bpjsJpPerusahaan, b.bpjsJkkPerusahaan, b.bpjsJkmPerusahaan]);
  return { karyawan, perusahaan };
}

/**
 * Sisa potongan tanpa rincian (baris lama, atau baris yang dibuat aksi lama dengan potongan bebas): potongan dikurangi
 * PPh 21, BPJS karyawan, kasbon, dan potongan lain. Untuk baris berincian hasilnya 0.
 */
export function sisaPotonganLama(b: Parameters<typeof bpjsBaris>[0] & { potongan: Desimal | number | string; pph21: Desimal | number | string; kasbon: Desimal | number | string; potonganLain: Desimal | number | string }) {
  return D(b.potongan).minus(b.pph21).minus(bpjsBaris(b).karyawan).minus(b.kasbon).minus(b.potonganLain);
}

type BarisJ = { akunId: string; debit: Desimal; kredit: Desimal; keterangan: string };
/** Nilai positif ke sisi yang diminta, negatif dibalik ke sisi seberang (PPh lebih potong di bulan terakhir). */
function sisi(akunId: string, nilai: Desimal, kredit: boolean, keterangan: string): BarisJ {
  const kr = kredit ? !nilai.isNegative() : nilai.isNegative();
  return { akunId, debit: kr ? NOL : nilai.abs(), kredit: kr ? nilai.abs() : NOL, keterangan };
}

/**
 * Jurnal satu dokumen Penggajian yang SUDAH tersimpan, dicatat saat dibuat (persetujuan mati) atau saat DISETUJUI.
 *
 * Gaji bulanan (GJ):
 *   Dr Beban Gaji Pokok per akun karyawan (gaji pokok - potongan absen) · Dr Beban Tunjangan · Dr Beban Bonus ·
 *   Dr Beban BPJS (bagian perusahaan) · Dr Hutang Gaji dan Upah (upah event karyawan inhouse yang sudah diakui
 *   Honor Event di bulan event)
 *   Cr Hutang PPh 21 · Cr Hutang BPJS (karyawan + perusahaan) · Cr 1-1700 (kasbon) · Cr Pendapatan Lain-lain
 *   (potongan lain) · Cr Hutang Potongan Gaji (hanya sisa potongan lama tanpa rincian) · Cr Kas-Bank (diterima).
 * Honor Event (GJ, bertanda proyek): Dr 5-1200 Biaya Langsung Event (bruto) / Cr Hutang PPh 21 / Cr 1-1700 (kasbon) /
 *   Cr Hutang Gaji dan Upah (yang diterima; crew lepas dilunasi lewat kas, karyawan inhouse lewat gaji bulanan).
 */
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
    let bpjsKaryawan = NOL, bpjsPerusahaan = NOL, sisaLama = NOL;
    for (const b of g.baris) {
      const akunKaryawan = b.karyawan.akunBebanId ?? bebanGaji.id;
      tambah(akunKaryawan, D(b.gajiPokok).minus(b.potonganAbsen));
      const akunTunj = gaji.bebanTunjangan?.id ?? akunKaryawan;
      if (!D(b.tunjangan).isZero()) tunjangan.set(akunTunj, (tunjangan.get(akunTunj) ?? NOL).plus(b.tunjangan));
      const bp = bpjsBaris(b);
      bpjsKaryawan = bpjsKaryawan.plus(bp.karyawan);
      bpjsPerusahaan = bpjsPerusahaan.plus(bp.perusahaan);
      sisaLama = sisaLama.plus(sisaPotonganLama(b));
    }
    for (const [akunId, v] of peta) baris.push({ akunId, debit: v, kredit: NOL, keterangan: `Beban gaji pokok ${g.bulan}` });
    for (const [akunId, v] of tunjangan) baris.push({ akunId, debit: v, kredit: NOL, keterangan: `Beban tunjangan ${g.bulan}` });
    const bonus = total("bonus");
    if (!bonus.isZero()) baris.push({ akunId: wajibAkunGaji(gaji, "bebanBonus").id, debit: bonus, kredit: NOL, keterangan: `Bonus ${g.bulan}` });
    if (!bpjsPerusahaan.isZero()) baris.push({ akunId: wajibAkunGaji(gaji, "bebanBpjs").id, debit: bpjsPerusahaan, kredit: NOL, keterangan: `Iuran BPJS perusahaan ${g.bulan}` });
    const upah = total("upahEvent");
    if (!upah.isZero()) baris.push({ akunId: wajibAkunGaji(gaji, "hutangUpah").id, debit: upah, kredit: NOL, keterangan: `Pelunasan honor event inhouse lewat gaji ${g.bulan}` });
    if (!pph.isZero()) baris.push(sisi(wajibAkunGaji(gaji, "hutangPph21").id, pph, true, `PPh 21 gaji ${g.bulan}`));
    if (!bpjsKaryawan.plus(bpjsPerusahaan).isZero()) baris.push(sisi(wajibAkunGaji(gaji, "hutangBpjs").id, bpjsKaryawan.plus(bpjsPerusahaan), true, `Iuran BPJS ${g.bulan}`));
    if (!kasbon.isZero()) baris.push(sisi(wajibAkunGaji(gaji, "piutangKasbon").id, kasbon, true, `Potongan kasbon ${g.bulan}`));
    const potLain = total("potonganLain");
    if (!potLain.isZero()) baris.push(sisi(wajibAkunGaji(gaji, "pendapatanPotonganGaji").id, potLain, true, `Potongan lain gaji ${g.bulan}`));
    if (!sisaLama.isZero()) baris.push(sisi(wajibAkunGaji(gaji, "hutangPotongan").id, sisaLama, true, `Potongan gaji ${g.bulan}`));
    baris.push(sisi(g.akunKasId, D(g.totalDibayar), true, `Pembayaran gaji ${g.bulan}`));
  }
  return { g, baris };
}

/** Periksa akun jurnal dokumen sebelum disimpan sebagai draf: akun rinci dan milik perusahaan dokumen (D1 §3.4). */
export async function periksaAkunJurnalPenggajian(tx: Tx, penggajianId: string) {
  const { g, baris } = await susunJurnalPenggajian(tx, penggajianId);
  const akun = [...new Set(baris.filter((b) => !b.debit.isZero() || !b.kredit.isZero()).map((b) => b.akunId))];
  await pastikanAkunRinci(tx, akun);
  await pastikanAkunMilik(tx, akun, g.perusahaanId);
}

export async function catatJurnalPenggajian(tx: Tx, penggajianId: string, opsi: OpsiJurnal = {}) {
  const { g, baris } = await susunJurnalPenggajian(tx, penggajianId);
  const jurnal = await catatJurnal(
    tx,
    "GJ",
    g.jenis === "HONOR_EVENT" ? `Honor Event ${g.nomor}${g.keterangan ? `: ${g.keterangan}` : ""}` : `Penggajian ${g.bulan}${g.keterangan ? `: ${g.keterangan}` : ""}`,
    "PENGGAJIAN",
    baris,
    // jurnal gaji selalu milik perusahaan penggajian (D1 §4.1), apa pun isi opsi
    { tanggal: g.tanggal, proyekId: g.proyekId, ...opsi, perusahaanId: g.perusahaanId },
  );
  if (jurnal) {
    await tx.penggajian.update({ where: { id: g.id }, data: { jurnalId: jurnal.id } });
  }
  return jurnal;
}

/** Bagian honor yang dilunasi lewat kas: baris crew lepas (karyawan inhouse dilunasi lewat gaji bulanan). */
export function nilaiPelunasanHonor(baris: { jenisKaryawan: string | null; diterima: Desimal | number | string }[]): Desimal {
  return jumlahkan(baris.filter((b) => b.jenisKaryawan !== "INHOUSE").map((b) => b.diterima));
}

/** Jurnal pelunasan Honor Event lewat kas: Dr Hutang Gaji dan Upah / Cr Kas-Bank, bertanda proyek. */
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
    { tanggal, proyekId: g.proyekId, perusahaanId: g.perusahaanId },
  );
}

/** Keterangan log aktivitas untuk satu dokumen Penggajian (dipakai saat dibuat maupun saat disetujui). */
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

/**
 * Karyawan aktif untuk formulir Proses Gaji, dengan komponen gaji bawaan dari data induk. `perusahaanId` diisi: hanya
 * karyawan perusahaan itu. Kosong: semua (perilaku lama).
 */
export async function daftarKaryawanAktif(klien: Klien = db, perusahaanId?: string | null) {
  return klien.karyawan.findMany({
    where: { status: "AKTIF", ...(perusahaanId ? { perusahaanId } : {}) },
    orderBy: { nama: "asc" },
    select: { id: true, kode: true, nama: true, jabatan: true, gajiPokok: true, tunjangan: true, departemen: { select: { nama: true } } },
  });
}
