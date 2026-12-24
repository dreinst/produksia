"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { wajibHakAksi } from "@/lib/otentikasi";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";
import { simpanLaporanKeuanganProyek } from "@/lib/pdf/laporanKeuanganProyek";
import { pastikanTerakses } from "@/lib/perusahaan";

export async function simpanLaporanKeuanganKeBerkas(proyekId: string): Promise<void> {
  const pengguna = await wajibHakAksi("anggaran-proyek.lihat");
  await pastikanTerakses(await db.proyek.findUnique({ where: { id: String(proyekId ?? "") }, select: { perusahaanId: true } }), "Proyek tidak ditemukan", pengguna);
  const berkas = await simpanLaporanKeuanganProyek(db, pengguna, proyekId);
  revalidatePath(`/proyek/${berkas.proyekId}/keuangan`);
  revalidatePath("/berkas");
}

export async function simpanLaporanKeuanganKeBerkasFormulir(proyekId: string): Promise<StatusFormulir> {
  return jalankanFormulir(() => simpanLaporanKeuanganKeBerkas(proyekId));
}
