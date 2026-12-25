"use server";

import { wajibHakAksi } from "@/lib/otentikasi";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { nomorDokumenTerkunci } from "@/lib/penomoran";
import { kunciFakturPenjualan, kunciUangMukaPesanan } from "@/lib/kunciDokumen";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";
import { D, format, bacaUang, jumlahkan, terbesar } from "@/lib/uang";
import { catatJurnalPenerimaanPenjualan, catatJurnalUangMuka, tandaiProyek } from "@/lib/akuntansi";
import { pastikanAkunKasBank } from "@/lib/baganAkun";
import { pastikanDokumenSah } from "@/lib/dokumenSah";
import { dataLangsungDisetujui } from "@/lib/persetujuan";
import { wajibRupiah } from "@/lib/mataUang";
import { ambilPengaturanPerusahaan, hitungPpn, pesanAkunPajakBelumDiatur } from "@/lib/pengaturanPerusahaan";
import { PERUSAHAAN_UTAMA, PESAN_DATA_TIDAK_ADA, pastikanTerakses, perusahaanDariInduk } from "@/lib/perusahaan";
import { NOL, KOLOM_TEKS_PENERIMAAN, KOLOM_TEKS_UANG_MUKA, bacaTeksDokumen, pastikanKopSuratDokumen, rapikanTeks } from "@/lib/penjualan/isianDokumen";
import { nilaiBrutoKontrak, pastikanPembayaranTermin } from "@/lib/rencanaTermin";
import { statusFaktur } from "@/lib/statusFaktur";
import { bacaNomorCetakIsian, nomorCetakDokumen, tulisBernomor, kopIsian } from "@/lib/penjualan/isianAksi";

export async function buatPenerimaan(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("penerimaan.buat");
  await wajibRupiah(db, dataFormulir);
  const fakturId = String(dataFormulir.get("fakturId") ?? "");
  const akunId = String(dataFormulir.get("akunId") ?? "");
  const metodeBayar = String(dataFormulir.get("metodeBayar") ?? "TUNAI");
  if (!fakturId) throw new Error("Faktur wajib dipilih");
  if (!akunId) throw new Error("Akun Kas/Bank penerima wajib dipilih");
  const jumlah = bacaUang(dataFormulir.get("jumlah"), "Jumlah bayar");
  const potonganMentah = dataFormulir.get("potonganPajak");
  const potonganPajak = typeof potonganMentah === "string" && potonganMentah.trim() !== "" ? bacaUang(potonganMentah, "Potongan PPh 23", { allowZero: true }) : D(0);
  const indukPerusahaan = await db.fakturPenjualan.findUnique({ where: { id: fakturId }, select: { perusahaanId: true } });
  if (indukPerusahaan) await pastikanTerakses(indukPerusahaan, PESAN_DATA_TIDAK_ADA, pengguna);
  const pengaturan = await ambilPengaturanPerusahaan(db, indukPerusahaan?.perusahaanId ?? PERUSAHAAN_UTAMA);
  if (potonganPajak.gt(0) && !pengaturan.akunPph23DimukaId) throw new Error(pesanAkunPajakBelumDiatur("Akun Pajak Dibayar Dimuka (PPh 23)", pengaturan.nama));

  const induk = await db.fakturPenjualan.findUniqueOrThrow({ where: { id: fakturId }, select: { perusahaanId: true, nomor: true } });
  const perusahaanId = perusahaanDariInduk(induk, dataFormulir);
  await pastikanAkunKasBank(db, akunId, perusahaanId);
  const bayarBruto = jumlah.plus(potonganPajak);
  const teks = bacaTeksDokumen(dataFormulir, KOLOM_TEKS_PENERIMAAN);
  const kopSuratIdIsian = kopIsian(dataFormulir);
  const nomorCetakManual = await bacaNomorCetakIsian(dataFormulir, "kwitansi", perusahaanId);
  const tanggal = new Date();

  await db.$transaction(async (tx) => {
    await kunciFakturPenjualan(tx, fakturId);
    const faktur = await tx.fakturPenjualan.findUniqueOrThrow({ where: { id: fakturId }, include: { penerimaan: true, retur: true, pesanan: { select: { proyekId: true } } } });
    pastikanDokumenSah(faktur, "pembayaran");
    if (faktur.status === "LUNAS") throw new Error("Faktur ini sudah lunas");
    const sudahDibayar = jumlahkan(faktur.penerimaan.map((r) => D(r.jumlah).plus(r.potonganPajak)));
    const sudahDiretur = jumlahkan(faktur.retur.map((r) => r.total));
    const sisa = D(faktur.total).minus(faktur.uangMuka).minus(sudahDibayar).minus(sudahDiretur);
    if (bayarBruto.gt(sisa)) {
      throw new Error(`Jumlah bayar + potongan pajak melebihi sisa tagihan (sisa ${format(sisa)})`);
    }
    const status = statusFaktur(D(faktur.total), D(faktur.uangMuka).plus(sudahDibayar).plus(bayarBruto), sudahDiretur);

    const kopSuratId = await pastikanKopSuratDokumen(tx, kopSuratIdIsian, perusahaanId);
    const nomorCetak = await nomorCetakDokumen(tx, nomorCetakManual, { perusahaanId, jenis: "kwitansi", tanggal });
    const nomor = await nomorDokumenTerkunci(tx, tx.penerimaanPenjualan, "TRM");
    const penerimaan = await tulisBernomor(nomorCetak, () =>
      tx.penerimaanPenjualan.create({
        data: { nomor, tanggal, perusahaanId, pelangganId: faktur.pelangganId, fakturId, akunId, jumlah, potonganPajak, metodeBayar, ...teks, kopSuratId, nomorCetak, ...dataLangsungDisetujui(pengguna) },
      }),
    );
    await tx.fakturPenjualan.update({ where: { id: fakturId }, data: { status } });
    const jurnal = await catatJurnalPenerimaanPenjualan(tx, penerimaan, faktur.nomor, pengaturan.akunPph23DimukaId);
    if (jurnal) await tx.penerimaanPenjualan.update({ where: { id: penerimaan.id }, data: { jurnalId: jurnal.id } });
    await tandaiProyek(tx, jurnal, faktur.pesanan?.proyekId);
  });

  revalidatePath("/penjualan/penerimaan");
  revalidatePath("/penjualan/faktur");
  redirect("/penjualan/penerimaan");
}

export async function buatUangMuka(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("uang-muka.buat");
  await wajibRupiah(db, dataFormulir);
  const pesananId = String(dataFormulir.get("pesananId") ?? "");
  const akunId = String(dataFormulir.get("akunId") ?? "");
  const metodeBayar = String(dataFormulir.get("metodeBayar") ?? "TRANSFER");
  const keterangan = String(dataFormulir.get("keterangan") ?? "").trim() || null;
  const rencanaTerminId = rapikanTeks(dataFormulir.get("rencanaTerminId"));
  if (!pesananId) throw new Error("Pesanan wajib dipilih");
  if (!akunId) throw new Error("Akun Kas/Bank penerima wajib dipilih");
  const jumlah = bacaUang(dataFormulir.get("jumlah"), "Jumlah uang muka");

  const induk = await pastikanTerakses(await db.pesananPenjualan.findUnique({ where: { id: pesananId }, select: { perusahaanId: true, nomor: true } }), PESAN_DATA_TIDAK_ADA, pengguna);
  const perusahaanId = perusahaanDariInduk(induk, dataFormulir);
  await pastikanAkunKasBank(db, akunId, perusahaanId);
  const pengaturan = await ambilPengaturanPerusahaan(db, perusahaanId);
  const teks = bacaTeksDokumen(dataFormulir, KOLOM_TEKS_UANG_MUKA);
  const kopSuratIdIsian = kopIsian(dataFormulir);
  const nomorCetakManual = await bacaNomorCetakIsian(dataFormulir, "kwitansi-dp", perusahaanId);
  const tanggal = new Date();

  await db.$transaction(async (tx) => {
    await kunciUangMukaPesanan(tx, pesananId);
    const pesanan = await tx.pesananPenjualan.findUniqueOrThrow({ where: { id: pesananId }, include: { baris: true, uangMuka: true, rencanaTermin: { select: { id: true } } } });
    pastikanDokumenSah({ nomor: pesanan.nomor, status: pesanan.status }, "uang muka");
    if (pesanan.baris.every((b) => D(b.jumlahDifaktur).gte(b.jumlah))) throw new Error(`${pesanan.nomor} sudah difaktur seluruhnya; uang muka tidak lagi bisa ditambahkan`);
    const nilaiBruto =
      pesanan.rencanaTermin.length > 0
        ? nilaiBrutoKontrak(pesanan.total, pesanan.ppnPersen)
        : D(pesanan.total).plus(pengaturan.pkp ? hitungPpn(D(pesanan.total), pengaturan.tarifPpnPersen) : NOL);
    const batas = nilaiBruto.minus(jumlahkan(pesanan.uangMuka.map((u) => u.jumlah)));
    if (jumlah.gt(batas)) throw new Error(`Uang muka melebihi nilai pesanan yang belum tertutup DP (maks ${format(terbesar(batas, NOL))})`);
    if (rencanaTerminId) await pastikanPembayaranTermin(tx, { rencanaTerminId, pesananId, jumlah });
    const kopSuratId = await pastikanKopSuratDokumen(tx, kopSuratIdIsian, perusahaanId);
    const nomorCetak = await nomorCetakDokumen(tx, nomorCetakManual, { perusahaanId, jenis: "kwitansi-dp", tanggal });
    const nomor = await nomorDokumenTerkunci(tx, tx.uangMukaPelanggan, "UM");
    const uangMuka = await tulisBernomor(nomorCetak, () =>
      tx.uangMukaPelanggan.create({
        data: { nomor, tanggal, perusahaanId, pelangganId: pesanan.pelangganId, pesananId, akunId, jumlah, metodeBayar, keterangan, rencanaTerminId, ...teks, kopSuratId, nomorCetak, ...dataLangsungDisetujui(pengguna) },
      }),
    );
    const jurnal = await catatJurnalUangMuka(tx, uangMuka, pesanan.nomor);
    if (jurnal) await tx.uangMukaPelanggan.update({ where: { id: uangMuka.id }, data: { jurnalId: jurnal.id } });
    await tandaiProyek(tx, jurnal, pesanan.proyekId);
  });

  revalidatePath("/penjualan/uang-muka");
  revalidatePath("/penjualan/pesanan");
  redirect("/penjualan/uang-muka");
}

export async function buatPenerimaanFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => buatPenerimaan(dataFormulir));
}

export async function buatUangMukaFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => buatUangMuka(dataFormulir));
}
