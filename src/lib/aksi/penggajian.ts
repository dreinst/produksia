"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { wajibHakAksi } from "@/lib/otentikasi";
import { db } from "@/lib/db";
import { nomorDokumenBerikutnya } from "@/lib/penomoran";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";
import { D, jumlahkan, type Desimal } from "@/lib/uang";
import { pastikanAkunMilik } from "@/lib/baganAkun";
import { bolehAksesPerusahaan, kunciPeriodeGaji, lingkupPerusahaan, pastikanTerakses, perusahaanDokumenBaru, PERUSAHAAN_UTAMA } from "@/lib/perusahaan";
import { pastikanTahunTerbuka } from "@/lib/tutupBuku";
import { bacaProyekId } from "@/lib/proyek";
import { catatJurnalPelunasanHonor, catatJurnalPenggajian, nilaiPelunasanHonor, periksaAkunJurnalPenggajian } from "@/lib/sdm";
import { dataLangsungDisetujui, idPenggunaTersimpan, persetujuanWajib, dataDraf } from "@/lib/persetujuan";
import { kunciKaryawan, siapkanGajiBulanan, siapkanHonorEvent, type BarisGajiSiap, type IsianGaji, type IsianHonor } from "@/lib/penggajianSiapkan";
import { format } from "@/lib/uang";
import { pastikanRekeningTerverifikasi } from "@/lib/rekening";
import type { PenggunaSesi } from "@/lib/hakAkses";
import type { Prisma } from "@/prisma-klien/client";

/*
 * Aksi payroll gabungan: gaji bulanan berincian (PPh 21 tanpa BPJS, kasbon, potongan absen, upah event inhouse), Honor
 * Event per proyek dari rekap absen, pelunasan honor lewat kas, dan komponen gaji berversi yang disetujui Owner.
 * Semua angka dihitung ulang di server (src/lib/penggajianSiapkan.ts); isian klien hanya alpa (dengan alasan), bonus, kasbon,
 * potongan lain, bulan terakhir (gaji) serta hari kerja dan kasbon (honor).
 */

const NOL = D(0);

function bacaJson<T>(dataFormulir: FormData, nama: string, label: string): T[] {
  const mentah = dataFormulir.get(nama);
  if (typeof mentah !== "string" || !mentah) throw new Error(`${label} wajib diisi`);
  let hasil: unknown;
  try {
    hasil = JSON.parse(mentah);
  } catch {
    throw new Error(`Format ${label.toLowerCase()} tidak valid`);
  }
  if (!Array.isArray(hasil)) throw new Error(`Format ${label.toLowerCase()} tidak valid`);
  return hasil as T[];
}

function bacaTanggal(dataFormulir: FormData, nama = "tanggal"): Date {
  const teks = String(dataFormulir.get(nama) ?? "");
  const tanggal = teks ? new Date(`${teks}T12:00:00`) : new Date();
  if (Number.isNaN(tanggal.getTime())) throw new Error("Tanggal tidak valid");
  const akhirHariIni = new Date();
  akhirHariIni.setHours(23, 59, 59, 999);
  if (tanggal > akhirHariIni) throw new Error("Tanggal tidak boleh di masa depan");
  return tanggal;
}

async function bacaAkunKas(akunKasId: string, perusahaanId: string) {
  if (!akunKasId) throw new Error("Akun kas/bank wajib dipilih");
  const akunKas = await db.akun.findUnique({ where: { id: akunKasId } });
  if (!akunKas?.kasBank) throw new Error("Akun kas/bank tidak valid");
  await pastikanAkunMilik(db, [akunKasId], perusahaanId);
  return akunKas;
}

function dataBarisGaji(b: BarisGajiSiap) {
  const h = b.hasil;
  return {
    karyawanId: b.karyawan.id,
    gajiPokok: h.gajiPokok,
    tunjangan: h.tunjangan,
    potongan: h.potongan,
    keteranganPotongan: b.keteranganPotongan,
    diterima: h.diterima,
    tunjJabatan: h.tunjJabatan,
    tunjKeluarga: h.tunjKeluarga,
    tunjLain: h.tunjLain,
    hariKerja: h.hariKerja,
    alpa: h.alpa,
    catatanAlpa: b.catatanAlpa,
    potonganAbsen: h.potonganAbsen,
    upahEvent: h.upahEvent,
    bonus: h.bonus,
    brutoPajak: h.brutoPajak,
    pph21: h.pph21,
    metodePph: h.metodePph,
    bulanTerakhir: h.metodePph === "PASAL17_TAHUNAN",
    // kolom BPJS dibiarkan bawaan 0: D'Production tanpa BPJS
    kasbon: h.kasbon,
    potonganLain: h.potonganLain,
    komponenGajiId: b.komponenGajiId,
    jenisKaryawan: "INHOUSE" as const,
  };
}

type DataBaris = Omit<Prisma.BarisPenggajianCreateManyInput, "penggajianId">;
function totalDari(baris: DataBaris[]) {
  const t = (f: (b: DataBaris) => Desimal | string | number | null | undefined) => jumlahkan(baris.map((b) => D((f(b) ?? 0) as Desimal)));
  return {
    totalGajiPokok: t((b) => b.gajiPokok as Desimal),
    totalTunjangan: t((b) => b.tunjangan as Desimal),
    totalPotongan: t((b) => b.potongan as Desimal),
    totalUpahEvent: t((b) => b.upahEvent as Desimal),
    totalBonus: t((b) => b.bonus as Desimal),
    totalPph21: t((b) => b.pph21 as Desimal),
    totalKasbon: t((b) => b.kasbon as Desimal),
  };
}

async function catatLogBuat(tx: Prisma.TransactionClient, pengguna: PenggunaSesi, nomor: string, keterangan: string) {
  await tx.logAktivitas.create({
    data: { penggunaId: idPenggunaTersimpan(pengguna), penggunaNama: pengguna.nama, aksi: "BUAT", jenis: "Penggajian", nomor, keterangan, modul: "sdm" },
  });
}

// ---------- gaji bulanan berincian ----------

/**
 * Proses gaji bulanan berincian (formulir baru, isian `hitung=1`). Satu dokumen per perusahaan per bulan. Honor event
 * karyawan inhouse yang sudah disetujui ikut dilunasi di sini (ditandai lunasLewatGajiId saat draf dibuat, supaya
 * tidak terpakai dua kali).
 */
export async function buatGajiBulananBerincian(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("penggajian.buat");
  const bulan = String(dataFormulir.get("periode") ?? "").trim();
  if (!/^\d{4}-\d{2}$/.test(bulan)) throw new Error("Periode harus dipilih (bulan dan tahun)");
  const tanggal = bacaTanggal(dataFormulir);
  const keterangan = String(dataFormulir.get("keterangan") ?? "").trim() || null;
  const perusahaanId = await perusahaanDokumenBaru(dataFormulir);
  const proyekId = await bacaProyekId(dataFormulir, db, perusahaanId);
  const akunKasId = String(dataFormulir.get("akunKasId") ?? "");
  await bacaAkunKas(akunKasId, perusahaanId);
  const isian = bacaJson<IsianGaji>(dataFormulir, "baris", "Baris karyawan").filter((i) => i && i.karyawanId);
  if (!isian.length) throw new Error("Minimal 1 karyawan wajib diikutkan");
  if (await db.penggajian.findFirst({ where: { jenis: "GAJI_BULANAN", perusahaanId, bulan, batalKe: 0 } })) {
    throw new Error(`Penggajian periode ${bulan} sudah diproses. Batalkan dulu bila ingin mengoreksi`);
  }
  const perluPersetujuan = await persetujuanWajib(db);
  const nomor = await nomorDokumenBerikutnya(db.penggajian, "GJ");

  await db.$transaction(async (tx) => {
    await pastikanTahunTerbuka(tx, tanggal);
    await kunciKaryawan(tx, isian.map((i) => String(i.karyawanId)));
    const { baris } = await siapkanGajiBulanan(tx, perusahaanId, bulan, isian.map((i) => ({ ...i, karyawanId: String(i.karyawanId) })));
    // gaji bulanan dibayar dari kas saat jurnalnya dicatat; rekening yang berubah wajib diverifikasi dulu (T2 no. 4)
    await pastikanRekeningTerverifikasi(tx, baris.map((b) => b.karyawan.id), `Gaji ${bulan}`);
    const dataBaris = baris.map(dataBarisGaji);
    const tot = totalDari(dataBaris);
    const totalDibayar = jumlahkan(dataBaris.map((b) => b.diterima));
    const g = await tx.penggajian.create({
      data: {
        nomor,
        jenis: "GAJI_BULANAN",
        periode: kunciPeriodeGaji(perusahaanId, bulan),
        bulan,
        perusahaanId,
        tanggal,
        akunKasId,
        proyekId,
        ...tot,
        totalDibayar,
        keterangan,
        penggunaNama: pengguna.nama,
        ...(perluPersetujuan ? dataDraf(pengguna) : dataLangsungDisetujui(pengguna)),
        baris: { create: dataBaris },
      },
    });
    const honorIds = baris.flatMap((b) => b.honorBarisIds);
    if (honorIds.length) {
      const { count } = await tx.barisPenggajian.updateMany({ where: { id: { in: honorIds }, lunasLewatGajiId: null }, data: { lunasLewatGajiId: g.id } });
      if (count !== honorIds.length) throw new Error("Honor event inhouse sudah dipakai proses gaji lain. Muat ulang halaman");
    }
    await periksaAkunJurnalPenggajian(tx, g.id);
    if (!perluPersetujuan) await catatJurnalPenggajian(tx, g.id);
    // alpa dan alasannya ikut tercatat di log (keputusan user atas temuan tinjau T2 no. 1)
    const alpaLog = baris.filter((b) => b.hasil.alpa > 0).map((b) => `${b.karyawan.kode} ${b.hasil.alpa} hari (${b.catatanAlpa})`);
    await catatLogBuat(
      tx,
      pengguna,
      nomor,
      `Gaji ${bulan}: ${dataBaris.length} karyawan, PPh 21 ${format(tot.totalPph21)}, kasbon ${format(tot.totalKasbon)}, dibayar ${format(totalDibayar)}${alpaLog.length ? `; alpa ${alpaLog.join(", ")}` : ""}${perluPersetujuan ? "; masih draf" : ""}`,
    );
  });

  revalidatePath("/sdm/penggajian");
  revalidatePath("/buku-besar/jurnal");
  if (perluPersetujuan) revalidatePath("/persetujuan");
  redirect("/sdm/penggajian");
}

/** Pratinjau baris gaji untuk formulir (angka sama dengan yang akan disimpan). Nilai dikirim sebagai teks. */
export async function pratinjauGajiBulanan(perusahaanId: string, bulan: string, isian: IsianGaji[]) {
  await wajibHakAksi("penggajian.buat");
  try {
    // perusahaan di luar AksesPerusahaan pengguna = tidak ditemukan (temuan tinjau T1 no. 1)
    await pastikanTerakses({ perusahaanId: String(perusahaanId ?? "") }, "Perusahaan tidak ditemukan");
    const { baris, peringatan } = await siapkanGajiBulanan(db, perusahaanId, bulan, isian);
    return { ok: true as const, peringatan, baris: baris.map(serialGaji) };
  } catch (e) {
    return { ok: false as const, galat: e instanceof Error ? e.message : String(e) };
  }
}

export type BarisGajiSerial = ReturnType<typeof serialGaji>;
function serialGaji(b: BarisGajiSiap) {
  const h = b.hasil;
  const s = (d: Desimal) => d.toFixed(0);
  return {
    karyawanId: b.karyawan.id,
    kode: b.karyawan.kode,
    nama: b.karyawan.nama,
    jabatan: b.karyawan.jabatan,
    statusPtkp: b.karyawan.statusPtkp,
    tanpaNpwp: b.karyawan.tanpaNpwp,
    adaKomponen: Boolean(b.komponenGajiId),
    gajiPokok: s(h.gajiPokok),
    tunjangan: s(h.tunjangan),
    hariKerja: h.hariKerja,
    alpa: h.alpa,
    catatanAlpa: b.catatanAlpa ?? "",
    potonganAbsen: s(h.potonganAbsen),
    upahEvent: s(h.upahEvent),
    honorNomor: b.honorNomor,
    bonus: s(h.bonus),
    brutoPajak: s(h.brutoPajak),
    pph21: s(h.pph21),
    metodePph: h.metodePph,
    kasbon: s(h.kasbon),
    saldoKasbon: s(b.saldoKasbon),
    potonganLain: s(h.potonganLain),
    keteranganPotongan: b.keteranganPotongan ?? "",
    bulanTerakhir: h.metodePph === "PASAL17_TAHUNAN",
    diterima: s(h.diterima),
  };
}

// ---------- Honor Event ----------

/** Nomor urut honor berikutnya untuk proyek (1, 2, ...), dihitung dari dokumen honor yang tidak dibatalkan. */
async function honorKeBerikutnya(tx: Prisma.TransactionClient, proyekId: string) {
  const terakhir = await tx.penggajian.aggregate({ where: { jenis: "HONOR_EVENT", proyekId, batalKe: 0 }, _max: { honorKe: true } });
  return (terakhir._max.honorKe ?? 0) + 1;
}

/**
 * Honor Event: satu dokumen per proyek, baris dari rekap kehadiran absen yang belum dipakai. Jurnal (saat disetujui)
 * Dr 5-1200 bertanda proyek / Cr Hutang PPh 21 / Cr 1-1700 kasbon / Cr Hutang Gaji dan Upah. Tanggal dokumen = tanggal
 * pengakuan (bulan event), jadi upah event karyawan inhouse diakui di bulan event walau dibayar lewat gaji.
 */
export async function buatHonorEvent(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("penggajian.buat");
  const proyekId = String(dataFormulir.get("proyekId") ?? "");
  if (!proyekId) throw new Error("Proyek wajib dipilih");
  const tanggal = bacaTanggal(dataFormulir);
  const keterangan = String(dataFormulir.get("keterangan") ?? "").trim() || null;
  const isian = bacaJson<IsianHonor>(dataFormulir, "baris", "Baris honor");
  const proyek = await pastikanHonorBoleh(pengguna, proyekId);
  const akunKasId = String(dataFormulir.get("akunKasId") ?? "");
  await bacaAkunKas(akunKasId, PERUSAHAAN_UTAMA);
  const perluPersetujuan = await persetujuanWajib(db);
  const nomor = await nomorDokumenBerikutnya(db.penggajian, "GJ");

  await db.$transaction(async (tx) => {
    await pastikanTahunTerbuka(tx, tanggal);
    // karyawan honor baru diketahui dari rekap: kunci dulu, lalu hitung ulang supaya saldo kasbon dibaca sesudah kunci
    await kunciKaryawan(tx, (await siapkanHonorEvent(tx, proyekId, isian, undefined, tanggal)).baris.flatMap((b) => (b.karyawan ? [b.karyawan.id] : [])));
    const siap = await siapkanHonorEvent(tx, proyekId, isian, undefined, tanggal);
    if (!siap.rekap.length) throw new Error("Tidak ada rekap absen baru untuk proyek ini");
    if (siap.peringatan.length) throw new Error(siap.peringatan.join("; "));
    // temuan tinjau T2 no. 6: honor diakui di bulan selesainya acara, bukan bulan bebas pilihan petugas
    const bulanDok = tanggal.toISOString().slice(0, 7);
    if (siap.bulanAcara && bulanDok !== siap.bulanAcara) throw new Error(`Tanggal Honor Event harus di bulan selesainya acara (${siap.bulanAcara})`);
    const rekapIds = siap.rekap.map((r) => r.id);
    // kunci baris rekap supaya dua petugas tidak memakai rekap yang sama bersamaan
    await tx.$queryRaw`SELECT 1 FROM "RekapKehadiranMasuk" WHERE "id" = ANY(${rekapIds}) FOR UPDATE`;
    const dataBaris = siap.baris.map((b) => ({
      karyawanId: b.karyawan!.id,
      gajiPokok: NOL,
      tunjangan: NOL,
      upahEvent: b.hasil!.bruto,
      brutoPajak: b.hasil!.bruto,
      pph21: b.hasil!.pph21,
      metodePph: b.hasil!.metodePph,
      kasbon: b.hasil!.kasbon,
      potongan: b.hasil!.pph21.plus(b.hasil!.kasbon),
      diterima: b.hasil!.diterima,
      hariKerja: b.hari,
      alpa: b.alpa,
      peran: b.peran,
      menitDibayar: b.menitDibayar,
      menitLembur: b.menitLembur,
      hariKapten: b.hariKapten,
      jenisKaryawan: b.karyawan!.jenis,
    }));
    const tot = totalDari(dataBaris);
    const g = await tx.penggajian.create({
      data: {
        nomor,
        jenis: "HONOR_EVENT",
        honorKe: await honorKeBerikutnya(tx, proyekId),
        periode: `HONOR@${nomor}`,
        bulan: tanggal.toISOString().slice(0, 7),
        // honor selalu di DPRO (keputusan user sesudah tahap 2 no. 1); proyek perusahaan lain hanya rujukan
        perusahaanId: PERUSAHAAN_UTAMA,
        tanggal,
        akunKasId,
        proyekId,
        ...tot,
        totalDibayar: nilaiPelunasanHonor(dataBaris),
        keterangan,
        penggunaNama: pengguna.nama,
        ...(perluPersetujuan ? dataDraf(pengguna) : dataLangsungDisetujui(pengguna)),
        baris: { create: dataBaris },
      },
    });
    const { count } = await tx.rekapKehadiranMasuk.updateMany({ where: { id: { in: rekapIds }, penggajianId: null, diganti: false }, data: { penggajianId: g.id } });
    if (count !== rekapIds.length) throw new Error("Rekap absen sudah dipakai dokumen lain atau diganti versi baru. Muat ulang halaman");
    await periksaAkunJurnalPenggajian(tx, g.id);
    if (!perluPersetujuan) await catatJurnalPenggajian(tx, g.id);
    await catatLogBuat(tx, pengguna, nomor, `Honor Event proyek ${proyek.kode}: ${dataBaris.length} orang, bruto ${format(tot.totalUpahEvent)}, PPh 21 ${format(tot.totalPph21)}, rekap ${siap.rekap.map((r) => `#${r.absenEventId} v${r.versi}`).join(", ")}${perluPersetujuan ? "; masih draf" : ""}`);
  });

  revalidatePath("/sdm/penggajian");
  revalidatePath("/buku-besar/jurnal");
  if (perluPersetujuan) revalidatePath("/persetujuan");
  redirect("/sdm/penggajian");
}

/**
 * Syarat membuat Honor Event: honor dibukukan di DPRO, jadi pengguna harus berakses ke DPRO dan ke perusahaan pemilik
 * proyek, dan lingkup aktif harus DPRO atau semua perusahaan.
 */
async function pastikanHonorBoleh(pengguna: { id: string }, proyekId: string) {
  const proyek = await pastikanTerakses(await db.proyek.findUnique({ where: { id: String(proyekId ?? "") }, select: { perusahaanId: true, kode: true } }), "Proyek tidak ditemukan", pengguna);
  if (!(await bolehAksesPerusahaan(PERUSAHAAN_UTAMA, pengguna))) throw new Error("Honor Event dibukukan di DPRO; Anda tidak punya akses ke DPRO");
  const { perusahaanId: lingkup } = await lingkupPerusahaan();
  if (lingkup && lingkup !== PERUSAHAAN_UTAMA) throw new Error("Honor Event dibukukan di DPRO. Pilih lingkup DPRO atau semua perusahaan");
  return proyek;
}

/** Pratinjau baris Honor Event (angka sama dengan saat disimpan). */
export async function pratinjauHonorEvent(proyekId: string, isian: IsianHonor[], tanggal?: string) {
  const pengguna = await wajibHakAksi("penggajian.buat");
  try {
    await pastikanHonorBoleh(pengguna, proyekId);
    const tgl = tanggal && /^\d{4}-\d{2}-\d{2}$/.test(tanggal) ? new Date(`${tanggal}T00:00:00Z`) : undefined;
    const siap = await siapkanHonorEvent(db, proyekId, isian, undefined, tgl);
    return { ok: true as const, peringatan: siap.peringatan, tanggal: siap.tanggal, bulanAcara: siap.bulanAcara, baris: siap.baris.map(serialHonor) };
  } catch (e) {
    return { ok: false as const, galat: e instanceof Error ? e.message : String(e) };
  }
}

export type BarisHonorSerial = ReturnType<typeof serialHonor>;
function serialHonor(b: Awaited<ReturnType<typeof siapkanHonorEvent>>["baris"][number]) {
  const s = (d: Desimal | null | undefined) => (d ?? NOL).toFixed(0);
  return {
    absenUserId: b.absenUserId,
    karyawanId: b.karyawan?.id ?? null,
    kode: b.karyawan?.kode ?? null,
    nama: b.karyawan?.nama ?? null,
    jenis: b.karyawan?.jenis ?? null,
    tanpaNpwp: b.karyawan?.tanpaNpwp ?? false,
    peran: b.peran,
    jamDibayar: Math.round((b.menitDibayar / 60) * 100) / 100,
    hariKapten: b.hariKapten,
    alpa: b.alpa,
    hari: b.hari,
    bruto: s(b.hasil?.bruto),
    pph21: s(b.hasil?.pph21),
    metodePph: b.hasil?.metodePph ?? null,
    kasbon: s(b.hasil?.kasbon),
    saldoKasbon: s(b.saldoKasbon),
    diterima: s(b.hasil?.diterima),
  };
}

/** Pelunasan Honor Event lewat kas: bagian crew lepas (yang diterima) dibayar dari akun kas yang dipilih. */
export async function lunasiHonorEvent(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("penggajian.buat");
  const id = String(dataFormulir.get("id") ?? "");
  const tanggal = bacaTanggal(dataFormulir);
  const g = await db.penggajian.findUnique({ where: { id }, select: { id: true, nomor: true, jenis: true, statusPersetujuan: true, dibatalkanPada: true, jurnalPelunasanId: true, perusahaanId: true, tanggal: true, akunKasId: true } });
  if (!g || g.jenis !== "HONOR_EVENT") throw new Error("Dokumen Honor Event tidak ditemukan");
  await pastikanTerakses(g, "Dokumen Honor Event tidak ditemukan");
  if (g.dibatalkanPada) throw new Error(`${g.nomor} sudah dibatalkan`);
  if (g.statusPersetujuan !== "DISETUJUI") throw new Error(`${g.nomor} belum disetujui`);
  if (g.jurnalPelunasanId) throw new Error(`${g.nomor} sudah dilunasi`);
  const akunKasId = String(dataFormulir.get("akunKasId") ?? "") || g.akunKasId;
  await bacaAkunKas(akunKasId, g.perusahaanId);
  if (tanggal < new Date(g.tanggal.toISOString().slice(0, 10))) throw new Error("Tanggal pelunasan tidak boleh sebelum tanggal honor");
  await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT 1 FROM "Penggajian" WHERE "id" = ${id} FOR UPDATE`;
    const lagi = await tx.penggajian.findUniqueOrThrow({ where: { id }, select: { jurnalPelunasanId: true, baris: { where: { jenisKaryawan: { not: "INHOUSE" } }, select: { karyawanId: true } } } });
    if (lagi.jurnalPelunasanId) throw new Error(`${g.nomor} sudah dilunasi`);
    await pastikanRekeningTerverifikasi(tx, lagi.baris.map((b) => b.karyawanId), `Pelunasan ${g.nomor}`);
    const jurnal = await catatJurnalPelunasanHonor(tx, id, akunKasId, tanggal);
    if (!jurnal) throw new Error(`${g.nomor} tidak punya honor crew lepas yang perlu dibayar lewat kas`);
    await tx.penggajian.update({ where: { id }, data: { jurnalPelunasanId: jurnal.id, dilunasiPada: tanggal, dilunasiOlehNama: pengguna.nama, akunKasId } });
    await tx.logAktivitas.create({ data: { penggunaId: idPenggunaTersimpan(pengguna), penggunaNama: pengguna.nama, aksi: "LUNASI", jenis: "Penggajian", nomor: g.nomor, keterangan: `Honor dilunasi lewat jurnal ${jurnal.nomor}`, modul: "sdm" } });
  });
  revalidatePath("/sdm/penggajian");
  revalidatePath(`/sdm/penggajian/${id}`);
  revalidatePath("/buku-besar/jurnal");
  redirect(`/sdm/penggajian/${id}`);
}

// ---------- komponen gaji berversi ----------

/** Ajukan satu versi komponen gaji karyawan inhouse. Berlaku setelah disetujui Owner. */
export async function ajukanKomponenGaji(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("penggajian.buat");
  const karyawanId = String(dataFormulir.get("karyawanId") ?? "");
  const berlakuMulai = String(dataFormulir.get("berlakuMulai") ?? "").trim();
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(berlakuMulai)) throw new Error("Bulan mulai berlaku wajib diisi");
  const alasan = String(dataFormulir.get("alasan") ?? "").trim();
  if (!alasan) throw new Error("Alasan perubahan wajib diisi");
  const angka = (n: string) => {
    const v = D(String(dataFormulir.get(n) ?? "").trim() || 0);
    if (v.isNegative()) throw new Error("Nominal komponen gaji tidak boleh negatif");
    return v;
  };
  const hariKerja = Number(dataFormulir.get("hariKerja") ?? 22);
  if (!Number.isInteger(hariKerja) || hariKerja < 1 || hariKerja > 31) throw new Error("Hari kerja sebulan harus 1 sampai 31");
  const k = await pastikanTerakses(await db.karyawan.findUnique({ where: { id: karyawanId }, select: { id: true, kode: true, jenis: true, perusahaanId: true } }), "Karyawan tidak ditemukan");
  if (k.jenis !== "INHOUSE") throw new Error("Komponen gaji hanya untuk karyawan inhouse; crew lepas berhonor per event");
  const { perusahaanId: lingkup } = await lingkupPerusahaan();
  if (lingkup && lingkup !== k.perusahaanId) throw new Error("Karyawan ini bukan milik perusahaan di lingkup aktif");
  if (await db.komponenGaji.findFirst({ where: { karyawanId, status: "MENUNGGU" } })) throw new Error(`${k.kode} masih punya pengajuan yang menunggu keputusan Owner`);
  await db.komponenGaji.create({
    data: {
      karyawanId,
      berlakuMulai,
      gajiPokok: angka("gajiPokok"),
      tunjJabatan: angka("tunjJabatan"),
      tunjKeluarga: angka("tunjKeluarga"),
      tunjLain: angka("tunjLain"),
      hariKerja,
      // D'Production tanpa BPJS: kolom ikutBpjs* tidak dipakai lagi
      ikutBpjsKesehatan: false,
      ikutBpjsTk: false,
      alasan,
      diajukanOlehId: idPenggunaTersimpan(pengguna),
      diajukanOlehNama: pengguna.nama,
    },
  });
  await db.logAktivitas.create({ data: { penggunaId: idPenggunaTersimpan(pengguna), penggunaNama: pengguna.nama, aksi: "AJUKAN", jenis: "KomponenGaji", nomor: k.kode, keterangan: `Komponen gaji berlaku ${berlakuMulai}: ${alasan}`, modul: "sdm" } });
  revalidatePath("/sdm/komponen-gaji");
  redirect("/sdm/komponen-gaji");
}

/**
 * Setujui atau tolak satu pengajuan komponen gaji. Hanya Owner (PEMILIK) atau SUPERADMIN, dan bukan pengajunya.
 * Setelah disetujui, Karyawan.gajiPokok dan tunjangan diperbarui ke versi yang berlaku bulan ini.
 */
export async function putuskanKomponenGaji(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("penggajian.setujui");
  if (pengguna.peran !== "PEMILIK" && pengguna.peran !== "SUPERADMIN") throw new Error("Komponen gaji hanya bisa diputuskan Owner");
  const id = String(dataFormulir.get("id") ?? "");
  const setuju = dataFormulir.get("keputusan") === "setujui";
  const catatan = String(dataFormulir.get("catatan") ?? "").trim();
  if (!setuju && !catatan) throw new Error("Alasan penolakan wajib diisi");
  await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT 1 FROM "KomponenGaji" WHERE "id" = ${id} FOR UPDATE`;
    const v = await tx.komponenGaji.findUnique({ where: { id }, include: { karyawan: { select: { kode: true, perusahaanId: true } } } });
    if (!v) throw new Error("Pengajuan tidak ditemukan");
    await pastikanTerakses(v.karyawan, "Pengajuan tidak ditemukan");
    if (v.status !== "MENUNGGU") throw new Error("Pengajuan ini sudah diputuskan");
    if (v.diajukanOlehId && v.diajukanOlehId === pengguna.id) throw new Error("Pemisahan tugas: pengaju tidak boleh memutuskan pengajuannya sendiri");
    await tx.komponenGaji.update({
      where: { id },
      data: { status: setuju ? "DISETUJUI" : "DITOLAK", diputuskanOlehId: idPenggunaTersimpan(pengguna), diputuskanOlehNama: pengguna.nama, diputuskanPada: new Date(), catatanPenolakan: setuju ? null : catatan },
    });
    if (setuju) await segarkanGajiKaryawan(tx, v.karyawanId);
    await tx.logAktivitas.create({ data: { penggunaId: idPenggunaTersimpan(pengguna), penggunaNama: pengguna.nama, aksi: setuju ? "SETUJUI" : "TOLAK", jenis: "KomponenGaji", nomor: v.karyawan.kode, keterangan: `Komponen gaji berlaku ${v.berlakuMulai}${setuju ? "" : `: ${catatan}`}`, modul: "sdm" } });
  });
  revalidatePath("/sdm/komponen-gaji");
  redirect("/sdm/komponen-gaji");
}

/** Salin versi komponen gaji yang berlaku bulan ini ke Karyawan.gajiPokok dan tunjangan (tampilan data induk). */
async function segarkanGajiKaryawan(tx: Prisma.TransactionClient, karyawanId: string) {
  const bulanIni = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 7);
  const v = await tx.komponenGaji.findFirst({ where: { karyawanId, status: "DISETUJUI", berlakuMulai: { lte: bulanIni } }, orderBy: [{ berlakuMulai: "desc" }, { diputuskanPada: "desc" }] });
  if (!v) return;
  await tx.karyawan.update({ where: { id: karyawanId }, data: { gajiPokok: v.gajiPokok, tunjangan: D(v.tunjJabatan).plus(v.tunjKeluarga).plus(v.tunjLain) } });
}

// ---------- varian <FormulirAksi> ----------

export async function buatGajiBulananFormulir(_s: StatusFormulir, f: FormData) {
  return jalankanFormulir(() => buatGajiBulananBerincian(f));
}
export async function buatHonorEventFormulir(_s: StatusFormulir, f: FormData) {
  return jalankanFormulir(() => buatHonorEvent(f));
}
export async function lunasiHonorEventFormulir(_s: StatusFormulir, f: FormData) {
  return jalankanFormulir(() => lunasiHonorEvent(f));
}
export async function ajukanKomponenGajiFormulir(_s: StatusFormulir, f: FormData) {
  return jalankanFormulir(() => ajukanKomponenGaji(f));
}
export async function putuskanKomponenGajiFormulir(_s: StatusFormulir, f: FormData) {
  return jalankanFormulir(() => putuskanKomponenGaji(f));
}
