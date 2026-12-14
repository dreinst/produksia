import { Prisma } from "@/prisma-klien/client";
import { D, uang, type Desimal } from "@/lib/uang";

/*
 * Grade event (permintaan Andrew 14 Des 2026): proyek diberi grade A sampai D, tiap grade punya margin yang dicari.
 * Berkas ini murni (tanpa basis data): daftar grade, pembaca isian margin, dan rumus harga jual usulan. Tabelnya
 * GradeEvent dan GradeProyek (migrasi 20261214090000_grade_event); halaman dan aksinya hanya untuk pemegang
 * grade-event.kelola (Superadmin dan Pemilik, HAK_TERTINGGI_SAJA).
 *
 * Margin dihitung dari harga jual: hargaJual = biaya / (1 - margin/100), dibulatkan ke rupiah bulat (setengah ke atas).
 * Biaya 1.000.000 dengan margin 20% menjadi 1.250.000, laba kotornya 250.000 (20% dari harga jual).
 * Fitur ini hanya memberi usulan: tidak ada faktur, penawaran, nilaiKontrak, atau dokumen lain yang diubah.
 */

export const KODE_GRADE = ["A", "B", "C", "D"] as const;
export type KodeGrade = (typeof KODE_GRADE)[number];

/** Nilai awal acuan, sama dengan isi migrasi; Superadmin dan Pemilik bebas mengubahnya di Pengaturan › Grade Event. */
export const MARGIN_AWAL: Record<KodeGrade, number> = { A: 20, B: 15, C: 10, D: 5 };

export function kodeGradeSah(nilai: unknown): nilai is KodeGrade {
  return typeof nilai === "string" && (KODE_GRADE as readonly string[]).includes(nilai);
}

const SERATUS = D(100);

/** Melempar galat bila margin di luar 0 sampai kurang dari 100 atau lebih dari dua desimal. */
export function pastikanMarginSah(margin: Desimal, label = "Margin"): void {
  if (!margin.isFinite()) throw new Error(`${label} harus angka`);
  if (margin.isNegative()) throw new Error(`${label} tidak boleh negatif`);
  if (margin.gte(SERATUS)) throw new Error(`${label} harus kurang dari 100%`);
  if (margin.decimalPlaces() > 2) throw new Error(`${label} paling banyak dua angka di belakang koma`);
}

/**
 * Membaca margin dari isian formulir. Boleh koma atau titik desimal dan tanda % di belakang ("20", "33,33", "7.5%").
 * Ditolak: kosong, negatif, bukan angka, 100 ke atas, dan lebih dari dua desimal.
 */
export function bacaMargin(mentah: FormDataEntryValue | string | null | undefined, label = "Margin"): Desimal {
  const s = typeof mentah === "string" ? mentah.trim().replace(/\s*%$/, "") : "";
  if (!s) throw new Error(`${label} wajib diisi`);
  if (/^-/.test(s)) throw new Error(`${label} tidak boleh negatif`);
  if (!/^\d+([.,]\d+)?$/.test(s)) throw new Error(`${label} harus angka, contoh 20 atau 12,5`);
  const margin = D(s.replace(",", "."));
  pastikanMarginSah(margin, label);
  return margin;
}

export type HargaJualUsulan = { biaya: Desimal; margin: Desimal; hargaJual: Desimal; labaKotor: Desimal };

/**
 * Harga jual usulan dari biaya dan margin (persen dari harga jual). Harga jual dibulatkan ke rupiah bulat setengah ke
 * atas; laba kotor = harga jual dikurangi biaya (dua desimal, karena biaya anggaran boleh bersen).
 */
export function hitungHargaJualUsulan(biaya: Desimal | string | number, margin: Desimal | string | number): HargaJualUsulan {
  const b = uang(biaya);
  if (b.isNegative()) throw new Error("Biaya tidak boleh negatif");
  const m = D(margin);
  pastikanMarginSah(m);
  // biaya × 100 / (100 - margin): sama dengan biaya / (1 - margin/100) tanpa pecahan berulang di penyebut
  const hargaJual = b.mul(SERATUS).div(SERATUS.minus(m)).toDecimalPlaces(0, Prisma.Decimal.ROUND_HALF_UP);
  return { biaya: b, margin: m, hargaJual, labaKotor: uang(hargaJual.minus(b)) };
}

/** Margin untuk tampilan, mis. "20%" atau "33,33%". */
export function teksMargin(margin: Desimal | string | number): string {
  return `${Number(D(margin).toString()).toLocaleString("id-ID", { maximumFractionDigits: 2 })}%`;
}

/** Nilai isian formulir untuk margin (koma desimal), mis. "12,5". */
export function isianMargin(margin: Desimal | string | number): string {
  return D(margin).toString().replace(".", ",");
}
