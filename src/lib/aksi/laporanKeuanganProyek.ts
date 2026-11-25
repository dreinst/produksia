"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { wajibHakAksi } from "@/lib/otentikasi";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";
import { simpanLaporanKeuanganProyek } from "@/lib/pdf/laporanKeuanganProyek";
import { pastikanTerakses } from "@/lib/perusahaan";

/*
 * Simpan PDF laporan keuangan proyek ke Berkas (D5 §6.2). Hak lihat anggaran-proyek.lihat lebih dulu; hak unggah
 * (anggaran-proyek.ubah atau berkas.buat) dan pembatasan folder diperiksa simpanBerkas. Tanpa redirect: formulir
 * menampilkan pesanSukses "Laporan disimpan ke Berkas proyek".
 */

export async function simpanLaporanKeuanganKeBerkas(proyekId: string): Promise<void> {
  const pengguna = await wajibHakAksi("anggaran-proyek.lihat");
  // proyek perusahaan yang tidak boleh diakses pengguna tampil sama dengan yang tidak ada (temuan tinjau T1 no. 1)
  await pastikanTerakses(await db.proyek.findUnique({ where: { id: String(proyekId ?? "") }, select: { perusahaanId: true } }), "Proyek tidak ditemukan", pengguna);
  const berkas = await simpanLaporanKeuanganProyek(db, pengguna, proyekId);
  revalidatePath(`/proyek/${berkas.proyekId}/keuangan`);
  revalidatePath("/berkas");
}

export async function simpanLaporanKeuanganKeBerkasFormulir(proyekId: string): Promise<StatusFormulir> {
  return jalankanFormulir(() => simpanLaporanKeuanganKeBerkas(proyekId));
}
