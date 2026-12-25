"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { catatJurnalPengembalianRetur, tandaiProyek } from "@/lib/akuntansi";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";
import { pastikanAkunKasBank } from "@/lib/baganAkun";
import { pastikanDokumenSah } from "@/lib/dokumenSah";
import { kunciFakturPembelian, kunciFakturPenjualan } from "@/lib/kunciDokumen";
import { catatAktivitas } from "@/lib/log";
import { wajibRupiah } from "@/lib/mataUang";
import { wajibHakAksi } from "@/lib/otentikasi";
import { SISI_RETUR, bacaFakturRetur, sisaPerRetur, type SisiRetur } from "@/lib/pengembalianRetur";
import { nomorDokumenTerkunci } from "@/lib/penomoran";
import { dataLangsungDisetujui } from "@/lib/persetujuan";
import { PESAN_DATA_TIDAK_ADA, pastikanTerakses, perusahaanDariInduk } from "@/lib/perusahaan";
import { bacaUang, format } from "@/lib/uang";
import { pastikanBukanMasaDepan, tanggalIso } from "@/lib/waktu";

const teks = (fd: FormData, kunci: string) => String(fd.get(kunci) ?? "").trim();
const PANJANG_CATATAN = 500;

function bacaTanggalPengembalian(fd: FormData, tanggalRetur: Date): Date {
  const isian = teks(fd, "tanggal");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isian)) throw new Error("Tanggal pengembalian wajib diisi");
  const tanggal = new Date(`${isian}T12:00:00`);
  if (Number.isNaN(tanggal.getTime()) || tanggalIso(tanggal) !== isian) throw new Error("Tanggal pengembalian tidak valid");
  pastikanBukanMasaDepan(isian);
  if (isian < tanggalIso(tanggalRetur)) throw new Error("Tanggal pengembalian tidak boleh sebelum tanggal returnya");
  return tanggal;
}

async function catatPengembalian(sisi: SisiRetur, dataFormulir: FormData) {
  const s = SISI_RETUR[sisi];
  const pengguna = await wajibHakAksi(`${s.hak}.buat`);
  await wajibRupiah(db, dataFormulir);
  const returId = teks(dataFormulir, "returId");
  const akunId = teks(dataFormulir, "akunId");
  if (!returId) throw new Error("Retur wajib dipilih");
  if (!akunId) throw new Error("Akun Kas/Bank wajib dipilih");
  const jumlah = bacaUang(dataFormulir.get("jumlah"), "Jumlah pengembalian");
  const catatan = teks(dataFormulir, "catatan");
  if (catatan.length > PANJANG_CATATAN) throw new Error(`Catatan paling panjang ${PANJANG_CATATAN} huruf`);

  const pilih = { where: { id: returId }, select: { id: true, nomor: true, tanggal: true, fakturId: true, perusahaanId: true } } as const;
  const induk = await pastikanTerakses(sisi === "jual" ? await db.returPenjualan.findUnique(pilih) : await db.returPembelian.findUnique(pilih), PESAN_DATA_TIDAK_ADA, pengguna);
  const perusahaanId = perusahaanDariInduk(induk, dataFormulir);
  const tanggal = bacaTanggalPengembalian(dataFormulir, induk.tanggal);
  await pastikanAkunKasBank(db, akunId, perusahaanId);

  await db.$transaction(async (tx) => {
    await (sisi === "jual" ? kunciFakturPenjualan : kunciFakturPembelian)(tx, induk.fakturId);
    const pilihFaktur = { where: { id: induk.fakturId }, select: { nomor: true, status: true, statusPersetujuan: true, pesanan: { select: { proyekId: true } } } } as const;
    const faktur = sisi === "jual" ? await tx.fakturPenjualan.findUniqueOrThrow(pilihFaktur) : await tx.fakturPembelian.findUniqueOrThrow(pilihFaktur);
    pastikanDokumenSah(faktur, "pengembalian uang");
    const [hitung] = await bacaFakturRetur(tx, sisi, [induk.fakturId]);
    const sisa = sisaPerRetur(hitung).get(returId)?.sisa;
    if (!sisa) throw new Error(PESAN_DATA_TIDAK_ADA);
    if (sisa.lte(0)) throw new Error(`Tidak ada uang yang harus dikembalikan untuk ${induk.nomor}`);
    if (jumlah.gt(sisa)) throw new Error(`Jumlah pengembalian melebihi sisa yang harus dikembalikan (sisa ${format(sisa)})`);

    const nomor = await nomorDokumenTerkunci(tx, sisi === "jual" ? tx.pengembalianReturPenjualan : tx.pengembalianReturPembelian, s.awalan);
    const data = { nomor, tanggal, perusahaanId, returId, fakturId: induk.fakturId, akunId, jumlah, catatan: catatan || null, ...dataLangsungDisetujui(pengguna) };
    const dokumen = sisi === "jual" ? await tx.pengembalianReturPenjualan.create({ data }) : await tx.pengembalianReturPembelian.create({ data });
    const jurnal = await catatJurnalPengembalianRetur(tx, sisi, dokumen, induk.nomor);
    const tautkan = { where: { id: dokumen.id }, data: { jurnalId: jurnal!.id } };
    if (sisi === "jual") await tx.pengembalianReturPenjualan.update(tautkan);
    else await tx.pengembalianReturPembelian.update(tautkan);
    await tandaiProyek(tx, jurnal, faktur.pesanan?.proyekId);
    await catatAktivitas(tx, pengguna, {
      aksi: "BUAT",
      jenis: s.label,
      nomor,
      modul: sisi === "jual" ? "penjualan" : "pembelian",
      keterangan: `Uang retur ${induk.nomor} (${faktur.nomor}) dikembalikan ${s.arah}`,
      meta: { jumlah: jumlah.toFixed(2), tanggal: tanggalIso(tanggal) },
      entitasId: dokumen.id,
      perusahaanId,
    });
  });

  for (const jalur of [s.daftar, s.daftarRetur, sisi === "jual" ? "/penjualan/faktur" : "/pembelian/faktur"]) revalidatePath(jalur);
  redirect(s.daftar);
}

export async function buatPengembalianReturPenjualan(dataFormulir: FormData) {
  await catatPengembalian("jual", dataFormulir);
}
export async function buatPengembalianReturPembelian(dataFormulir: FormData) {
  await catatPengembalian("beli", dataFormulir);
}
export async function buatPengembalianReturPenjualanFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => buatPengembalianReturPenjualan(dataFormulir));
}
export async function buatPengembalianReturPembelianFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => buatPengembalianReturPembelian(dataFormulir));
}
