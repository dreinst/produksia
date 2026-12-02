"use server";

import { revalidatePath } from "next/cache";
import { wajibHakAksi } from "@/lib/otentikasi";
import { db } from "@/lib/db";
import { pastikanTerakses, PESAN_DATA_TIDAK_ADA } from "@/lib/perusahaan";
import { empatAkhir } from "@/lib/rekening";
import { catatAktivitas } from "@/lib/log";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";

/**
 * Verifikasi rekening karyawan yang berubah (temuan tinjau T2 no. 4). Hanya pemegang hak SDM ubah, dan bukan pengguna
 * yang terakhir mengubah rekening itu. Sesudahnya pelunasan honor dan gaji untuk karyawan ini boleh lagi.
 */
export async function verifikasiRekening(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("sdm.tulis");
  const id = String(dataFormulir.get("karyawanId") ?? "");
  await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT 1 FROM "Karyawan" WHERE "id" = ${id} FOR UPDATE`;
    const k = await pastikanTerakses(
      await tx.karyawan.findUnique({ where: { id }, select: { id: true, kode: true, perusahaanId: true, bankRekening: true, rekeningPerluVerifikasi: true, rekeningDiubahOlehId: true } }),
      PESAN_DATA_TIDAK_ADA,
      pengguna,
    );
    if (!k.rekeningPerluVerifikasi) throw new Error(`Rekening ${k.kode} tidak sedang menunggu verifikasi`);
    if (k.rekeningDiubahOlehId && k.rekeningDiubahOlehId === pengguna.id) throw new Error("Pemisahan tugas: rekening yang Anda ubah sendiri harus diverifikasi pengguna SDM lain");
    await tx.karyawan.update({ where: { id }, data: { rekeningPerluVerifikasi: false, rekeningDiverifikasiOleh: pengguna.nama, rekeningDiverifikasiPada: new Date() } });
    const akhir = empatAkhir(k.bankRekening);
    await tx.logRekeningKaryawan.create({ data: { karyawanId: id, sumber: "VERIFIKASI", penggunaId: pengguna.id, penggunaNama: pengguna.nama, akhirLama: akhir, akhirBaru: akhir, rincian: "rekening diverifikasi" } });
    await catatAktivitas(tx, pengguna, { aksi: "VERIFIKASI", jenis: "Rekening Karyawan", nomor: k.kode, keterangan: `Rekening berakhiran ${akhir ?? "-"} diverifikasi`, modul: "sdm", entitasId: id, perusahaanId: k.perusahaanId });
  });
  revalidatePath(`/data-induk/karyawan/${id}`);
  revalidatePath("/sdm/penggajian");
}

export async function verifikasiRekeningFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => verifikasiRekening(dataFormulir));
}
