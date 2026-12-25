"use server";

import { wajibHakAksi } from "@/lib/otentikasi";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { nomorDokumenTerkunci } from "@/lib/penomoran";
import { kunciFakturPenjualan } from "@/lib/kunciDokumen";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";
import { D, jumlahkan } from "@/lib/uang";
import { kunciStokUrut, tambahStok, jenisBarang } from "@/lib/stok";
import { catatJurnalReturPenjualan, tandaiProyek } from "@/lib/akuntansi";
import { pastikanDokumenSah } from "@/lib/dokumenSah";
import { dataLangsungDisetujui } from "@/lib/persetujuan";
import { wajibRupiah } from "@/lib/mataUang";
import { ambilPengaturanPerusahaan } from "@/lib/pengaturanPerusahaan";
import { PESAN_DATA_TIDAK_ADA, pastikanGudangMilik, pastikanTerakses, perusahaanDariInduk } from "@/lib/perusahaan";
import { NOL } from "@/lib/penjualan/isianDokumen";
import { bacaBarisRetur, nilaiRetur, returMenutup, siapkanBarisRetur } from "@/lib/penjualan/barisRetur";
import { statusFaktur } from "@/lib/statusFaktur";
import { pastikanFeeTidakNegatif } from "@/lib/penjualan/isianAksi";

export async function buatRetur(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("retur-penjualan.buat");
  await wajibRupiah(db, dataFormulir);
  const fakturId = String(dataFormulir.get("fakturId") ?? "");
  const gudangId = String(dataFormulir.get("gudangId") ?? "");
  const alasan = String(dataFormulir.get("alasan") ?? "").trim();
  if (!fakturId) throw new Error("Faktur wajib dipilih");
  if (!gudangId) throw new Error("Gudang wajib dipilih");

  const masukan = bacaBarisRetur(dataFormulir, "Minimal 1 baris barang wajib diretur");

  const induk = await pastikanTerakses(await db.fakturPenjualan.findUnique({ where: { id: fakturId }, select: { perusahaanId: true, nomor: true } }), PESAN_DATA_TIDAK_ADA, pengguna);
  const perusahaanId = perusahaanDariInduk(induk, dataFormulir);
  await pastikanGudangMilik(db, [gudangId], perusahaanId);
  const pengaturan = await ambilPengaturanPerusahaan(db, perusahaanId);

  await db.$transaction(async (tx) => {
    await kunciFakturPenjualan(tx, fakturId);
    const faktur = await tx.fakturPenjualan.findUniqueOrThrow({
      where: { id: fakturId },
      include: { baris: { orderBy: [{ urutan: "asc" }, { id: "asc" }] }, retur: { include: { baris: true } }, penerimaan: true, pesanan: { select: { proyekId: true } } },
    });
    pastikanDokumenSah(faktur, "retur");
    const returSebelumnya = faktur.retur.flatMap((r) => r.baris);
    const barisRetur = siapkanBarisRetur(faktur, returSebelumnya, masukan);
    const { diskon, fee, dpp, ppn, total } = nilaiRetur(faktur, barisRetur, { sebelumnya: faktur.retur, menutup: returMenutup(faktur, returSebelumnya, barisRetur) });
    pastikanFeeTidakNegatif(fee);
    const sudahDibayar = jumlahkan(faktur.penerimaan.map((r) => D(r.jumlah).plus(r.potonganPajak)));
    const sudahDiretur = jumlahkan(faktur.retur.map((r) => r.total));
    const status = statusFaktur(D(faktur.total), D(faktur.uangMuka).plus(sudahDibayar), sudahDiretur.plus(total));

    const idBarang = barisRetur.map((l) => l.barangId);
    const daftarJenis = await jenisBarang(tx, idBarang);
    await kunciStokUrut(tx, barisRetur.filter((l) => daftarJenis.get(l.barangId) === "BARANG").map((l) => ({ barangId: l.barangId, gudangId, buatKosong: true })));
    const daftarBarangRetur = await tx.barang.findMany({ where: { id: { in: idBarang } }, select: { id: true, hargaBeli: true } });
    const hargaPokokBarang = new Map(daftarBarangRetur.map((b) => [b.id, D(b.hargaBeli)]));
    const nomor = await nomorDokumenTerkunci(tx, tx.returPenjualan, "RJ");
    const retur = await tx.returPenjualan.create({
      data: {
        nomor,
        perusahaanId,
        fakturId,
        gudangId,
        alasan: alasan || null,
        total,
        diskon,
        fee,
        dpp,
        ppn,
        ...dataLangsungDisetujui(pengguna),
        baris: {
          create: barisRetur.map((l) => ({
            barangId: l.barangId,
            jumlah: l.jumlah,
            hargaPokok: daftarJenis.get(l.barangId) === "BARANG" ? (hargaPokokBarang.get(l.barangId) ?? NOL) : NOL,
            barisFakturId: l.barisFakturId,
          })),
        },
      },
    });

    for (const l of barisRetur) {
      if (daftarJenis.get(l.barangId) === "BARANG") await tambahStok(tx, l.barangId, gudangId, l.jumlah);
    }
    await tx.fakturPenjualan.update({ where: { id: fakturId }, data: { status } });

    const jurnal = await catatJurnalReturPenjualan(tx, { nomor: retur.nomor, total, ppn, diskon, fee, perusahaanId }, barisRetur, pengaturan.akunPpnKeluaranId);
    if (jurnal) await tx.returPenjualan.update({ where: { id: retur.id }, data: { jurnalId: jurnal.id } });
    await tandaiProyek(tx, jurnal, faktur.pesanan?.proyekId);
  });

  revalidatePath("/penjualan/retur");
  revalidatePath("/penjualan/faktur");
  redirect("/penjualan/retur");
}

export async function buatReturFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => buatRetur(dataFormulir));
}
