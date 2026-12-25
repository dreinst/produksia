"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { catatJurnalPembatalanPesanan, tandaiProyek } from "@/lib/akuntansi";
import { kunciRencanaTerminPesanan, kunciUangMukaPesanan } from "@/lib/kunciDokumen";
import { catatAktivitas } from "@/lib/log";
import { wajibHakAksi } from "@/lib/otentikasi";
import { bacaRencanaBatal, sebutDp } from "@/lib/pembatalanPesanan";
import { kunciBarisPesananPenjualan } from "@/lib/penjualan/barisFaktur";
import { nomorDokumenTerkunci } from "@/lib/penomoran";
import { PESAN_DATA_TIDAK_ADA, pastikanTerakses } from "@/lib/perusahaan";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";
import { pastikanTahunTerbuka } from "@/lib/tutupBuku";
import { format } from "@/lib/uang";
import { bacaTanggalDokumen, tanggalIso } from "@/lib/waktu";

const teks = (fd: FormData, kunci: string) => String(fd.get(kunci) ?? "").trim();
const PANJANG_ALASAN = 500;

export async function batalkanPesanan(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("pembatalan-pesanan.buat");
  const pesananId = teks(dataFormulir, "pesananId");
  if (!pesananId) throw new Error("Pesanan wajib dipilih");
  const alasan = teks(dataFormulir, "alasan");
  if (!alasan) throw new Error("Alasan pembatalan wajib diisi");
  if (alasan.length > PANJANG_ALASAN) throw new Error(`Alasan paling panjang ${PANJANG_ALASAN} huruf`);
  const { perusahaanId } = await pastikanTerakses(await db.pesananPenjualan.findUnique({ where: { id: pesananId }, select: { perusahaanId: true } }), PESAN_DATA_TIDAK_ADA, pengguna);

  await db.$transaction(async (tx) => {
    await kunciUangMukaPesanan(tx, pesananId);
    await kunciBarisPesananPenjualan(tx, pesananId);
    await kunciRencanaTerminPesanan(tx, pesananId);
    const pesanan = await tx.pesananPenjualan.findUniqueOrThrow({ where: { id: pesananId }, select: { nomor: true, status: true, proyekId: true } });
    if (pesanan.status === "DIBATALKAN") throw new Error(`${pesanan.nomor} sudah dibatalkan`);
    const rencana = await bacaRencanaBatal(tx, pesananId);
    if (rencana.halangan.length) throw new Error(`${pesanan.nomor} belum bisa dibatalkan. ${rencana.halangan.join(". ")}`);
    if (rencana.dp.length && teks(dataFormulir, "setuju") !== "ya") throw new Error(`Centang persetujuannya dulu: ${sebutDp(rencana.dp)} menjadi pendapatan dan tidak dikembalikan`);
    if (teks(dataFormulir, "dp") !== rencana.sidik) {
      throw new Error(`Uang muka ${pesanan.nomor} berubah sejak halaman ini dibuka. Sekarang yang menjadi pendapatan Rp ${format(rencana.total)}. Muat ulang halaman lalu periksa lagi`);
    }
    const tanggal = bacaTanggalDokumen(teks(dataFormulir, "tanggal"), "Tanggal pembatalan", rencana.palingAwal, "Tanggal pembatalan tidak boleh sebelum tanggal pesanan dan uang mukanya");

    const nomor = await nomorDokumenTerkunci(tx, tx.pembatalanPesanan, "BTL");
    await pastikanTahunTerbuka(tx, tanggal);
    const pembatalan = await tx.pembatalanPesanan.create({
      data: {
        nomor,
        tanggal,
        pesananId,
        statusSebelum: pesanan.status,
        alasan,
        jumlah: rencana.total,
        dibuatOlehId: pengguna.id === "skrip-uji" ? null : pengguna.id,
        perusahaanId,
        hangus: { create: rencana.dp.map((u) => ({ uangMukaId: u.id, jumlah: u.sisa })) },
      },
    });
    for (const u of rencana.dp) await tx.uangMukaPelanggan.update({ where: { id: u.id }, data: { jumlahDipakai: { increment: u.sisa } } });
    await tx.pesananPenjualan.update({ where: { id: pesananId }, data: { status: "DIBATALKAN" } });
    const jurnal = await catatJurnalPembatalanPesanan(tx, pembatalan, pesanan.nomor, rencana.dp);
    if (jurnal) await tx.pembatalanPesanan.update({ where: { id: pembatalan.id }, data: { jurnalId: jurnal.id } });
    await tandaiProyek(tx, jurnal, pesanan.proyekId);
    await catatAktivitas(tx, pengguna, {
      aksi: "BUAT",
      jenis: "Pembatalan Pesanan",
      nomor,
      modul: "penjualan",
      keterangan: `${pesanan.nomor} dibatalkan${rencana.dp.length ? `, uang muka ${rencana.dp.map((u) => u.nomor).join(", ")} menjadi pendapatan` : ""}`,
      meta: { jumlah: rencana.total.toFixed(2), tanggal: tanggalIso(tanggal) },
      entitasId: pembatalan.id,
      perusahaanId,
    });
  });

  for (const jalur of ["/penjualan/pembatalan", "/penjualan/pesanan", "/penjualan/uang-muka", `/penjualan/pesanan/${pesananId}`, "/"]) revalidatePath(jalur);
  redirect(`/penjualan/pesanan/${pesananId}`);
}

export async function batalkanPesananFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => batalkanPesanan(dataFormulir));
}
