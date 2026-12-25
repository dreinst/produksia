import { db } from "@/lib/db";
import { uang, type Desimal } from "@/lib/uang";
import { bacaKopSuratId } from "@/lib/penjualan/isianDokumen";
import { alokasiNomorCetak, bacaNomorCetakManual, simpanNomorCetak, type JenisNomorCetak, type KlienTransaksi } from "@/lib/nomorCetak";

function bacaJson(raw: FormDataEntryValue | null, pesanKosong: string): unknown[] {
  if (typeof raw !== "string" || !raw) throw new Error(pesanKosong);
  let hasilBaca: unknown;
  try {
    hasilBaca = JSON.parse(raw);
  } catch {
    throw new Error("Format baris barang tidak valid");
  }
  if (!Array.isArray(hasilBaca)) throw new Error(pesanKosong);
  return hasilBaca;
}

export function bacaBarisJumlah<T extends { barangId?: string; jumlah?: string | number }>(
  dataFormulir: FormData,
  pesanKosong: string,
): (T & { jumlah: Desimal })[] {
  const hasilBaca = bacaJson(dataFormulir.get("baris"), pesanKosong) as T[];
  const daftarBaris = hasilBaca.filter((l) => l.barangId).map((l) => ({ ...l, jumlah: uang(l.jumlah) })).filter((l) => l.jumlah.gt(0));
  if (daftarBaris.length === 0) throw new Error(pesanKosong);
  return daftarBaris;
}

export function pastikanFeeTidakNegatif(fee: Desimal) {
  if (fee.isNegative()) throw new Error("Management fee tidak boleh negatif");
}

export function bacaNomorCetakIsian(dataFormulir: FormData, jenis: JenisNomorCetak, perusahaanId: string) {
  return bacaNomorCetakManual(db, { jenis, perusahaanId, isian: dataFormulir.get("nomorCetak") });
}

export async function nomorCetakDokumen(tx: KlienTransaksi, manual: string | null, p: { perusahaanId: string; jenis: JenisNomorCetak; tanggal: Date }) {
  return manual ?? (await alokasiNomorCetak(tx, p));
}

export function tulisBernomor<T>(nomorCetak: string | null, kerja: () => Promise<T>): Promise<T> {
  return nomorCetak ? simpanNomorCetak(nomorCetak, kerja) : kerja();
}

export function kopIsian(dataFormulir: FormData): string | null {
  return bacaKopSuratId(dataFormulir);
}
