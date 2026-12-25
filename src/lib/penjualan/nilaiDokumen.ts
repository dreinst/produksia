import type { JenisNilai } from "@/prisma-klien/enums";
import { D, format, uang, type Desimal } from "@/lib/uang";
import { subtotalBaris, type BarisNilai } from "@/lib/nilaiBaris";
import { hitungPpn } from "@/lib/pengaturanPerusahaan";
import { bacaJenisNilai, bacaAngka, type Angka } from "@/lib/penjualan/isianDokumen";

export const FEE_NOMINAL_MAKS = D("100000000000000");

export function hitungDiskon(subtotal: Desimal, jenis: JenisNilai, nilai: Desimal): Desimal {
  if (nilai.isNegative()) throw new Error("Diskon tidak boleh negatif");
  if (jenis === "PERSEN") {
    if (nilai.gt(100)) throw new Error("Persen diskon tidak boleh lebih dari 100");
    return uang(subtotal.mul(nilai).div(100));
  }
  return uang(nilai);
}

export function hitungFee(dasar: Desimal, jenis: JenisNilai, nilai: Desimal): Desimal {
  if (nilai.isNegative()) throw new Error("Management fee tidak boleh negatif");
  if (jenis === "PERSEN") {
    if (nilai.gt(100)) throw new Error("Persen management fee tidak boleh lebih dari 100");
    return uang(dasar.mul(nilai).div(100));
  }
  if (nilai.gt(FEE_NOMINAL_MAKS)) throw new Error("Management fee terlalu besar");
  return uang(nilai);
}

export type RingkasanDokumen = { subtotal: Desimal; diskon: Desimal; fee: Desimal; total: Desimal };

export function ringkasanDokumen(p: {
  subtotal: Desimal;
  jenisDiskon: JenisNilai;
  nilaiDiskon: Desimal;
  jenisFee: JenisNilai;
  nilaiFee: Desimal;
  dokumen: "penawaran" | "pesanan";
}): RingkasanDokumen {
  const subtotal = uang(p.subtotal);
  const diskon = hitungDiskon(subtotal, p.jenisDiskon, p.nilaiDiskon);
  if (diskon.gt(subtotal)) throw new Error(`Diskon (${format(diskon)}) melebihi subtotal ${p.dokumen} (${format(subtotal)})`);
  const fee = hitungFee(subtotal.minus(diskon), p.jenisFee, p.nilaiFee);
  return { subtotal, diskon, fee, total: subtotal.minus(diskon).plus(fee) };
}

export function bacaRingkasanDokumen(dataFormulir: FormData, baris: readonly BarisNilai[], dokumen: "penawaran" | "pesanan") {
  const jenisDiskon = bacaJenisNilai(dataFormulir.get("jenisDiskon"), "diskon");
  const nilaiDiskon = bacaAngka(dataFormulir.get("nilaiDiskon"), "Diskon");
  const jenisFee = bacaJenisNilai(dataFormulir.get("jenisFee"), "fee");
  const nilaiFee = bacaAngka(dataFormulir.get("nilaiFee"), "Management fee");
  return { jenisDiskon, nilaiDiskon, jenisFee, nilaiFee, ...ringkasanDokumen({ subtotal: subtotalBaris(baris), jenisDiskon, nilaiDiskon, jenisFee, nilaiFee, dokumen }) };
}

export function subtotalDokumen(d: { total: Angka; diskon: Angka; fee: Angka; dpp?: never }): Desimal {
  return D(d.total).plus(D(d.diskon)).minus(D(d.fee));
}

export function subtotalFaktur(f: { dpp: Angka; diskon: Angka; fee: Angka }): Desimal {
  return D(f.dpp).plus(D(f.diskon)).minus(D(f.fee));
}

export function ringkasanFaktur(p: { subtotal: Desimal; diskon: Desimal; fee: Desimal; ppnPersen: Desimal }): { dpp: Desimal; ppn: Desimal; total: Desimal } {
  const dpp = p.subtotal.minus(p.diskon).plus(p.fee);
  const ppn = hitungPpn(dpp, p.ppnPersen);
  return { dpp, ppn, total: dpp.plus(ppn) };
}
