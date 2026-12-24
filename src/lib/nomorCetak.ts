import type { JenisDokumenCetak, ResetNomor } from "@/prisma-klien/enums";
import type { Prisma } from "@/prisma-klien/client";
import type { KlienDb } from "@/lib/log";
import { tanggalIso } from "@/lib/waktu";

export const JENIS_NOMOR_CETAK = ["penawaran", "faktur", "kwitansi", "kwitansi-dp", "tagihan-termin"] as const;
export type JenisNomorCetak = (typeof JENIS_NOMOR_CETAK)[number];

export const LABEL_JENIS_NOMOR_CETAK: Record<JenisNomorCetak, string> = {
  penawaran: "Penawaran / Proposal",
  faktur: "Faktur / Invoice",
  kwitansi: "Kuitansi pelunasan",
  "kwitansi-dp": "Kuitansi uang muka",
  "tagihan-termin": "Tagihan termin",
};

export function jenisNomorCetakSah(nilai: string | null | undefined): nilai is JenisNomorCetak {
  return (JENIS_NOMOR_CETAK as readonly string[]).includes(nilai ?? "");
}

export const JENIS_CETAK_KE_NOMOR: Record<JenisDokumenCetak, JenisNomorCetak> = {
  PENAWARAN: "penawaran",
  TAGIHAN_TERMIN: "tagihan-termin",
  FAKTUR: "faktur",
  KWITANSI: "kwitansi",
  KWITANSI_DP: "kwitansi-dp",
};

export const TOKEN_POLA = ["PREFIX", "KODE", "YYYY", "YY", "MM", "ROMAN", "SEQ", "SEQ2", "SEQ3"] as const;
const ROMAWI = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

export type IsianPola = { nilai: number; tanggal: Date; prefiks: string; kode: string; digit: number };

export function isiPola(pola: string, a: IsianPola): string {
  const [yyyy, mm] = tanggalIso(a.tanggal).split("-");
  const urut = String(a.nilai);
  return pola
    .replaceAll("{PREFIX}", a.prefiks)
    .replaceAll("{KODE}", a.kode)
    .replaceAll("{YYYY}", yyyy)
    .replaceAll("{YY}", yyyy.slice(2))
    .replaceAll("{MM}", mm)
    .replaceAll("{ROMAN}", ROMAWI[Number(mm) - 1])
    .replaceAll("{SEQ3}", urut.padStart(3, "0"))
    .replaceAll("{SEQ2}", urut.padStart(2, "0"))
    .replaceAll("{SEQ}", urut.padStart(a.digit, "0"));
}

export function periodeReset(reset: ResetNomor, tanggal: Date): string {
  const [yyyy, mm] = tanggalIso(tanggal).split("-");
  return reset === "TAHUNAN" ? yyyy : reset === "BULANAN" ? `${yyyy}-${mm}` : "-";
}

const PESAN_POLA = "Pola nomor harus 3-60 karakter dan memuat {SEQ}, {SEQ2}, atau {SEQ3}";

export function periksaPola(pola: string, reset: ResetNomor): string {
  const p = pola.trim();
  if (p.length < 3 || p.length > 60) throw new Error(PESAN_POLA);
  for (const [, token] of p.matchAll(/\{([^{}]*)\}/g)) {
    if (!(TOKEN_POLA as readonly string[]).includes(token)) throw new Error(`Token {${token}} tidak dikenal`);
  }
  if (!/\{SEQ[23]?\}/.test(p)) throw new Error(PESAN_POLA);
  const adaTahun = /\{YYYY\}|\{YY\}/.test(p);
  const adaBulan = /\{MM\}|\{ROMAN\}/.test(p);
  if (reset === "TAHUNAN" && !adaTahun) throw new Error("Pola dengan reset tahunan wajib memuat {YYYY} atau {YY} supaya tidak bentrok dengan nomor tahun lalu");
  if (reset === "BULANAN" && !(adaTahun && adaBulan)) {
    throw new Error("Pola dengan reset bulanan wajib memuat tahun ({YYYY} atau {YY}) dan bulan ({MM} atau {ROMAN}) supaya tidak bentrok dengan nomor bulan lain");
  }
  return p;
}

export type IsianFormatNomor = { jenis: JenisNomorCetak; pola: string; prefiks: string; kode: string; digit: number; kunciDeret: string; reset: ResetNomor };

const RESET_SAH: readonly ResetNomor[] = ["TAHUNAN", "BULANAN", "TIDAK_PERNAH"];

export function bacaFormatNomor(isian: { jenis: unknown; pola: unknown; prefiks?: unknown; kode?: unknown; digit?: unknown; kunciDeret?: unknown; reset?: unknown }): IsianFormatNomor {
  const teks = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const jenis = teks(isian.jenis);
  if (!jenisNomorCetakSah(jenis)) throw new Error("Jenis nomor cetak tidak dikenal");
  const resetIsian = teks(isian.reset) || "TAHUNAN";
  if (!(RESET_SAH as readonly string[]).includes(resetIsian)) throw new Error("Jenis reset nomor tidak dikenal");
  const reset = resetIsian as ResetNomor;
  const pola = periksaPola(teks(isian.pola), reset);
  const prefiks = teks(isian.prefiks);
  if (!/^[A-Za-z0-9]{0,8}$/.test(prefiks)) throw new Error("Prefiks hanya huruf/angka, maksimal 8");
  const kode = teks(isian.kode);
  if (!/^[A-Za-z0-9-]{0,12}$/.test(kode)) throw new Error("Kode hanya huruf/angka/tanda hubung, maksimal 12");
  const digitIsian = teks(isian.digit) || (typeof isian.digit === "number" ? String(isian.digit) : "");
  const digit = digitIsian ? Number(digitIsian) : 4;
  if (!/^\d*$/.test(digitIsian) || !Number.isInteger(digit) || digit < 3 || digit > 8) throw new Error("Digit urut harus bilangan bulat 3-8");
  const kunciDeret = teks(isian.kunciDeret) || jenis;
  if (!/^[a-z0-9-]{1,40}$/.test(kunciDeret)) throw new Error("Kunci deret hanya huruf kecil, angka, dan tanda hubung, maksimal 40");
  return { jenis, pola, prefiks: prefiks.toUpperCase(), kode: kode.toUpperCase(), digit, kunciDeret, reset };
}

export const NOMOR_TERAKHIR_MAKS = 999_999_999;

export async function setelNomorTerakhir(
  klien: KlienDb,
  p: { perusahaanId: string; kunciDeret: string; reset: ResetNomor; nilai: number; tanggal?: Date },
): Promise<void> {
  if (!Number.isInteger(p.nilai) || p.nilai < 0) throw new Error("Nomor terakhir harus bilangan bulat 0 atau lebih");
  if (p.nilai > NOMOR_TERAKHIR_MAKS) throw new Error(`Nomor terakhir paling besar ${NOMOR_TERAKHIR_MAKS.toLocaleString("id-ID")}`);
  const periode = periodeReset(p.reset, p.tanggal ?? new Date());
  const hasil = await klien.$queryRaw<{ nilai: number }[]>`
    INSERT INTO "PenghitungNomor" ("perusahaanId", "kunciDeret", "periode", "nilai")
    VALUES (${p.perusahaanId}, ${p.kunciDeret}, ${periode}, ${p.nilai})
    ON CONFLICT ("perusahaanId", "kunciDeret", "periode") DO UPDATE SET "nilai" = EXCLUDED."nilai"
    WHERE "PenghitungNomor"."nilai" <= EXCLUDED."nilai"
    RETURNING "nilai"`;
  if (hasil.length === 0) {
    const sekarang = await klien.penghitungNomor.findUnique({ where: { perusahaanId_kunciDeret_periode: { perusahaanId: p.perusahaanId, kunciDeret: p.kunciDeret, periode } }, select: { nilai: true } });
    throw new Error(`Nomor terakhir tidak boleh lebih kecil dari penghitung sekarang (${sekarang?.nilai ?? 0})`);
  }
}

export async function nomorCetakTerpakai(klien: KlienDb, jenis: JenisNomorCetak, perusahaanId: string, nomor: string, kecualiId?: string): Promise<boolean> {
  return (await daftarNomorCetakTerpakai(klien, jenis, perusahaanId, [nomor], kecualiId)).size > 0;
}

async function daftarNomorCetakTerpakai(klien: KlienDb, jenis: JenisNomorCetak, perusahaanId: string, daftar: string[], kecualiId?: string): Promise<Set<string>> {
  const where = { perusahaanId, nomorCetak: { in: daftar }, ...(kecualiId ? { NOT: { id: kecualiId } } : {}) };
  const select = { nomorCetak: true } as const;
  let baris: { nomorCetak: string | null }[];
  switch (jenis) {
    case "penawaran":
      baris = await klien.penawaranPenjualan.findMany({ where, select });
      break;
    case "faktur":
      baris = await klien.fakturPenjualan.findMany({ where, select });
      break;
    case "kwitansi":
      baris = await klien.penerimaanPenjualan.findMany({ where, select });
      break;
    case "kwitansi-dp":
      baris = await klien.uangMukaPelanggan.findMany({ where, select });
      break;
    case "tagihan-termin":
      baris = await klien.rencanaTermin.findMany({ where, select });
      break;
  }
  return new Set(baris.flatMap((b) => (b.nomorCetak === null ? [] : [b.nomorCetak])));
}

export const PANJANG_NOMOR_CETAK = 60;

export async function bacaNomorCetakManual(
  klien: KlienDb,
  p: { jenis: JenisNomorCetak; perusahaanId: string; isian: unknown; kecualiId?: string },
): Promise<string | null> {
  const nomor = typeof p.isian === "string" ? p.isian.normalize("NFC").trim() : "";
  if (!nomor) return null;
  if (nomor.length > PANJANG_NOMOR_CETAK) throw new Error(`Nomor cetak paling panjang ${PANJANG_NOMOR_CETAK} karakter`);
  if (/[\p{Cc}\p{Cf}\u2028\u2029]/u.test(nomor)) throw new Error("Nomor cetak memuat karakter yang tidak diizinkan");
  if (await nomorCetakTerpakai(klien, p.jenis, p.perusahaanId, nomor, p.kecualiId)) throw new Error(`Nomor cetak ${nomor} sudah dipakai dokumen lain`);
  return nomor;
}

export type KlienTransaksi = Prisma.TransactionClient & { $connect?: never };

export const MAKS_LOMPAT_NOMOR_CETAK = 10_000;
const UKURAN_BLOK_LOMPAT = 500;
const NILAI_PENGHITUNG_MAKS = 2_147_483_647;

export async function alokasiNomorCetak(tx: KlienTransaksi, p: { perusahaanId: string; jenis: JenisNomorCetak; tanggal: Date }): Promise<string | null> {
  const f = await tx.formatNomor.findUnique({
    where: { perusahaanId_jenis: { perusahaanId: p.perusahaanId, jenis: p.jenis } },
    include: { perusahaan: { select: { kode: true } } },
  });
  if (!f || !f.aktif) return null;
  const periode = periodeReset(f.reset, p.tanggal);
  let nilai: number;
  try {
    [{ nilai }] = await tx.$queryRaw<{ nilai: number }[]>`
      INSERT INTO "PenghitungNomor" ("perusahaanId", "kunciDeret", "periode", "nilai")
      VALUES (${p.perusahaanId}, ${f.kunciDeret}, ${periode}, 1)
      ON CONFLICT ("perusahaanId", "kunciDeret", "periode") DO UPDATE SET "nilai" = "PenghitungNomor"."nilai" + 1
      RETURNING "nilai"`;
  } catch (e) {
    if (/22003|out of range/i.test(String((e as Error)?.message ?? e))) {
      throw new Error("Penghitung nomor cetak sudah mencapai batas tertinggi. Ganti kunci deret di pengaturan Format Nomor supaya penomoran memakai deret baru.");
    }
    throw e;
  }
  const isi = (n: number) => isiPola(f.pola, { nilai: n, tanggal: p.tanggal, prefiks: f.prefiks, kode: f.kode || f.perusahaan.kode, digit: f.digit });
  const batas = Math.min(nilai + MAKS_LOMPAT_NOMOR_CETAK - 1, NILAI_PENGHITUNG_MAKS);
  for (let awal = nilai, ukuran = 1; awal <= batas; awal += ukuran, ukuran = UKURAN_BLOK_LOMPAT) {
    const calon = Array.from({ length: Math.min(ukuran, batas - awal + 1) }, (_, i) => awal + i);
    const terpakai = await daftarNomorCetakTerpakai(tx, p.jenis, p.perusahaanId, calon.map(isi));
    const bebas = calon.find((n) => !terpakai.has(isi(n)));
    if (bebas === undefined) continue;
    if (bebas !== nilai) {
      await tx.$executeRaw`
        UPDATE "PenghitungNomor" SET "nilai" = ${bebas}
        WHERE "perusahaanId" = ${p.perusahaanId} AND "kunciDeret" = ${f.kunciDeret} AND "periode" = ${periode}`;
    }
    return isi(bebas);
  }
  throw new Error(`Nomor cetak ${isi(nilai)} sampai ${isi(batas)} sudah dipakai semua. Setel Nomor terakhir di pengaturan Format Nomor supaya penomoran melanjutkan nomor yang sudah ada.`);
}

export function bentrokNomorCetak(e: unknown): boolean {
  const g = e as { code?: unknown; meta?: unknown } | null;
  if (g?.code !== "P2002") return false;
  try {
    return JSON.stringify(g.meta ?? {}).includes("nomorCetak");
  } catch {
    return false;
  }
}

export async function simpanNomorCetak<T>(nomor: string, kerja: () => Promise<T>): Promise<T> {
  try {
    return await kerja();
  } catch (e) {
    if (bentrokNomorCetak(e)) throw new Error(`Nomor cetak ${nomor} sudah dipakai dokumen lain.`);
    throw e;
  }
}
