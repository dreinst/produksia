import { D, uang, type Desimal } from "@/lib/uang";
import { bacaWaktuLokal, tanggalIso } from "@/lib/waktu";

export const MAKS_TAG = 20;
export const PANJANG_TAG = 40;
export const MAKS_FIELD_TAMBAHAN = 30;
export const PANJANG_CATATAN_LEAD = 5000;
export const PANJANG_ALASAN = 1000;
export const PANJANG_JUDUL_TINDAK_LANJUT = 160;
export const PANJANG_CATATAN_TINDAK_LANJUT = 2000;
export const NILAI_ESTIMASI_MAKS = D("9999999999999999.99");

function teks(v: FormDataEntryValue | null | undefined): string | null {
  const s = typeof v === "string" ? v.trim() : "";
  return s === "" ? null : s;
}
export const panjang = (s: string) => Array.from(s).length;
export const rapikanSpasi = (s: string) => s.trim().replace(/\s+/g, " ");
export const kunciNama = (s: string) => rapikanSpasi(s).toLocaleLowerCase("id-ID");

function teksWajib(v: FormDataEntryValue | null, maks: number, pesanKosong: string, pesanPanjang: string): string {
  const s = teks(v);
  if (!s) throw new Error(pesanKosong);
  if (panjang(s) > maks) throw new Error(pesanPanjang);
  return s;
}
function teksOpsional(v: FormDataEntryValue | null, maks: number, pesanPanjang: string): string | null {
  const s = teks(v);
  if (s && panjang(s) > maks) throw new Error(pesanPanjang);
  return s;
}
function teksRentang(v: FormDataEntryValue | null, min: number, maks: number, pesan: string): string {
  const s = teks(v);
  if (!s || panjang(s) < min || panjang(s) > maks) throw new Error(pesan);
  return s;
}

const POLA_EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function bacaTag(v: FormDataEntryValue | null): string[] {
  const hasil: string[] = [];
  for (const mentah of (typeof v === "string" ? v : "").split(",")) {
    const t = rapikanSpasi(mentah).toLocaleLowerCase("id-ID");
    if (!t || hasil.includes(t)) continue;
    if (panjang(t) > PANJANG_TAG) throw new Error(`Tag "${t}" lebih dari ${PANJANG_TAG} karakter`);
    hasil.push(t);
  }
  if (hasil.length > MAKS_TAG) throw new Error(`Tag maksimal ${MAKS_TAG}`);
  return hasil;
}

export function bacaFieldTambahan(v: FormDataEntryValue | null): Record<string, string> {
  const hasil = new Map<string, { nama: string; nilai: string }>();
  const baris = (typeof v === "string" ? v : "").split(/\r\n|\r|\n/);
  baris.forEach((b, i) => {
    if (!b.trim()) return;
    const titik = b.indexOf(":");
    const nama = titik < 0 ? "" : rapikanSpasi(b.slice(0, titik));
    if (!nama) throw new Error(`Field tambahan baris ${i + 1} harus berformat Nama: Nilai`);
    const nilai = b.slice(titik + 1).trim();
    if (panjang(nama) > 60) throw new Error("Nama field tambahan maksimal 60 karakter");
    if (panjang(nilai) > 500) throw new Error("Nilai field tambahan maksimal 500 karakter");
    const kunci = nama.toLocaleLowerCase("id-ID");
    hasil.delete(kunci);
    hasil.set(kunci, { nama, nilai });
  });
  if (hasil.size > MAKS_FIELD_TAMBAHAN) throw new Error(`Field tambahan maksimal ${MAKS_FIELD_TAMBAHAN} baris`);
  return Object.fromEntries([...hasil.values()].map((x) => [x.nama, x.nilai]));
}

export function pasanganFieldTambahan(json: unknown): [string, string][] {
  if (!json || typeof json !== "object" || Array.isArray(json)) return [];
  return Object.entries(json as Record<string, unknown>).filter((e): e is [string, string] => typeof e[1] === "string");
}

export function teksFieldTambahan(json: unknown): string {
  return pasanganFieldTambahan(json).map(([k, v]) => `${k}: ${v}`).join("\n");
}

export function bacaNilaiEstimasi(v: FormDataEntryValue | null): Desimal {
  const s = teks(v);
  if (!s) return D(0);
  let n: Desimal;
  try {
    n = uang(s);
  } catch {
    throw new Error("Perkiraan nilai deal tidak valid");
  }
  if (n.isNegative()) throw new Error("Perkiraan nilai deal tidak boleh negatif");
  if (n.gt(NILAI_ESTIMASI_MAKS)) throw new Error("Perkiraan nilai deal terlalu besar");
  return n;
}

export type IsianLead = {
  nama: string;
  namaUsaha: string;
  telepon: string;
  whatsapp: string;
  email: string | null;
  instagram: string | null;
  website: string | null;
  industri: string | null;
  lokasi: string | null;
  sumber: string;
  picId: string;
  nilaiEstimasi: Desimal;
  catatan: string | null;
  tag: string[];
  fieldTambahan: Record<string, string>;
  tahapId: string;
};

export function bacaIsianLead(dataFormulir: FormData, mode: "buat" | "ubah"): IsianLead {
  const g = (k: string) => dataFormulir.get(k);
  const nama = teksWajib(g("nama"), 120, "Nama kontak wajib diisi", "Nama kontak maksimal 120 karakter");
  const namaUsaha = teksWajib(g("namaUsaha"), 120, "Perusahaan/usaha wajib diisi", "Perusahaan/usaha maksimal 120 karakter");
  const telepon = teksRentang(g("telepon"), 3, 40, "Telepon wajib diisi, 3-40 karakter");
  const whatsapp = teksRentang(g("whatsapp"), 3, 40, "WhatsApp wajib diisi, 3-40 karakter");
  const email = teksOpsional(g("email"), 120, "Email maksimal 120 karakter");
  if (email && !POLA_EMAIL.test(email)) throw new Error("Format email tidak valid");
  const instagram = teksOpsional(g("instagram"), 200, "Instagram maksimal 200 karakter");
  const website = teksOpsional(g("website"), 200, "Situs web maksimal 200 karakter");
  const industri = teksOpsional(g("industri"), 120, "Industri maksimal 120 karakter");
  const lokasi = teksOpsional(g("lokasi"), 200, "Lokasi maksimal 200 karakter");
  const sumber = teks(g("sumber"));
  if (!sumber) throw new Error("Sumber lead wajib dipilih");
  const picId = teks(g("picId")) ?? "";
  const nilaiEstimasi = bacaNilaiEstimasi(g("nilaiEstimasi"));
  const catatan = teksOpsional(g("catatan"), PANJANG_CATATAN_LEAD, `Catatan maksimal ${PANJANG_CATATAN_LEAD} karakter`);
  const tag = bacaTag(g("tag"));
  const fieldTambahan = bacaFieldTambahan(g("fieldTambahan"));
  const tahapId = mode === "buat" ? (teks(g("tahapId")) ?? "") : "";
  return { nama, namaUsaha, telepon, whatsapp, email, instagram, website, industri, lokasi, sumber, picId, nilaiEstimasi, catatan, tag, fieldTambahan, tahapId };
}

export function bacaJatuhTempoTindakLanjut(v: FormDataEntryValue | null): Date {
  const s = typeof v === "string" ? v.trim() : "";
  const d = s ? bacaWaktuLokal(s) : null;
  const tahun = d ? Number(tanggalIso(d).slice(0, 4)) : 0;
  if (!d || tahun < 2000 || tahun > 2100) throw new Error("Tanggal/jam tindak lanjut tidak valid");
  return d;
}
