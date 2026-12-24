"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { wajibHakAksi } from "@/lib/otentikasi";
import { lingkupPerusahaan, pastikanAksesPerusahaan, wajibAksesPenuh } from "@/lib/perusahaan";
import { angkaTarget, bacaPilihanTarget } from "@/lib/targetKeuangan";
import { catatAktivitas } from "@/lib/log";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";
import { tahunIniWib } from "@/lib/waktu";

export async function simpanTargetKeuangan(_s: StatusFormulir, f: FormData): Promise<StatusFormulir> {
  return jalankanFormulir(async () => {
    const pengguna = await wajibHakAksi("target-keuangan.kelola");
    const { perusahaanId } = await lingkupPerusahaan();
    if (perusahaanId) await pastikanAksesPerusahaan(pengguna, perusahaanId);
    else await wajibAksesPenuh(pengguna);
    const lingkup = perusahaanId ?? "semua";
    if (f.get("lingkup") !== lingkup) throw new Error("Perusahaan aktif berubah. Muat ulang sebelum menyimpan target");
    const pilihan = bacaPilihanTarget(Object.fromEntries(["tahun","periode","nomor","dasar"].map(k => [k, String(f.get(k) ?? "")])), tahunIniWib());
    const { tahun, periode, nomorPeriode, dasar } = pilihan;
    const laba = angkaTarget(f.get("laba"), "Target laba");
    const margin = angkaTarget(f.get("margin"), "Target margin", true);
    const batasKas = angkaTarget(f.get("batasKas"), "Batas aman kas");
    const revisi = Number(f.get("revisi"));
    if (!Number.isInteger(revisi) || revisi < 0) throw new Error("Revisi target tidak sah");
    await db.$transaction(async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`target:${lingkup}:${tahun}:${periode}:${nomorPeriode}:${dasar}`}))`;
      const kunci = { lingkup, tahun, periode, nomorPeriode, dasar };
      const lama = await tx.targetKeuangan.findUnique({ where: { lingkup_tahun_periode_nomorPeriode_dasar: kunci } });
      if ((lama?.revisi ?? 0) !== revisi) throw new Error("Target sudah diubah pengguna lain. Muat ulang halaman");
      const data = { laba, margin, batasKas, revisi: revisi + 1 };
      const target = await tx.targetKeuangan.upsert({ where: { lingkup_tahun_periode_nomorPeriode_dasar: kunci }, create: { ...kunci, perusahaanId, ...data }, update: data });
      await catatAktivitas(tx, pengguna, { aksi: "UBAH", jenis: "Target Keuangan", nomor: `${tahun}/${periode}/${nomorPeriode}/${dasar}`, modul: "target-keuangan", entitasId: target.id, perusahaanId, keterangan: "Target keuangan diperbarui", meta: { lama: lama ? { laba: lama.laba.toString(), margin: lama.margin.toString(), batasKas: lama.batasKas.toString() } : null, baru: { laba: laba.toString(), margin: margin.toString(), batasKas: batasKas.toString() } } });
    });
    revalidatePath("/target-forecast");
  });
}
