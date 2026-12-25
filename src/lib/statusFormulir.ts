import { unstable_rethrow } from "next/navigation";

export type StatusFormulir = { galat: string | null; ok?: boolean; versiLama?: boolean };

function galatInternalTakTerduga(galat: unknown): boolean {
  if (!(galat instanceof Error)) return true;
  if (galat.constructor?.name !== "Error") return true;
  const x = galat as { code?: unknown; errno?: unknown; syscall?: unknown; severity?: unknown; clientVersion?: unknown };
  return x.code != null || x.errno != null || x.syscall != null || x.severity != null || x.clientVersion != null;
}

export function kodeSqlState(e: { code?: unknown; meta?: unknown }): string | null {
  const meta = e.meta as { code?: unknown; driverAdapterError?: { cause?: { originalCode?: unknown } } } | undefined;
  for (const k of [meta?.driverAdapterError?.cause?.originalCode, meta?.code, e.code]) {
    if (typeof k === "string" && /^[0-9A-Z]{5}$/.test(k)) return k;
  }
  return null;
}

const SQLSTATE_MASIH_DIPAKAI = new Set(["23503", "23001"]);

export function galatMasihDipakai(galat: unknown): boolean {
  const e = galat as { code?: unknown; meta?: unknown } | null;
  return e?.code === "P2003" || SQLSTATE_MASIH_DIPAKAI.has(kodeSqlState(e ?? {}) ?? "");
}

function pesanRamah(galat: unknown): string {
  const e = galat as { code?: string; message?: string; meta?: { target?: string[] } };
  if (e?.code === "P2002") {
    const bidang = e.meta?.target?.join(", ");
    return bidang
      ? `Data dengan ${bidang} yang sama sudah ada (harus unik).`
      : "Data dengan nilai yang sama sudah ada (harus unik).";
  }
  if (galatMasihDipakai(e)) {
    return "Data ini masih dipakai oleh data/transaksi lain, tidak bisa dihapus atau diubah.";
  }
  if (e?.code === "P2025") {
    return "Data tidak ditemukan (mungkin sudah dihapus).";
  }
  if (e?.message?.includes("StokBarang_jumlah_tidak_negatif")) {
    return "Stok tidak cukup. Muat ulang halaman lalu coba lagi.";
  }
  if (e?.message?.includes("BarisPeminjamanBarang_kembali_tidak_melebihi")) {
    return "Jumlah kembali melebihi yang dibawa keluar. Muat ulang halaman lalu coba lagi.";
  }
  if (e?.message?.includes("Barang_barang_wajib_milik_perusahaan")) {
    return "Barang jenis BARANG wajib milik satu perusahaan. Pilih perusahaan pemiliknya.";
  }
  if (galatInternalTakTerduga(galat)) return "Terjadi kesalahan. Coba lagi.";
  return e?.message || "Terjadi kesalahan. Coba lagi.";
}

export async function jalankanFormulir(fungsi: () => Promise<void>): Promise<StatusFormulir> {
  try {
    await fungsi();
    return { galat: null, ok: true };
  } catch (galat) {
    unstable_rethrow(galat);
    console.error("[aksi formulir]", galat);
    return { galat: pesanRamah(galat) };
  }
}

export async function jalankanFormulirHasil<T>(fungsi: () => Promise<T>): Promise<StatusFormulir & { hasil?: T }> {
  try {
    const hasil = await fungsi();
    return { galat: null, ok: true, hasil };
  } catch (galat) {
    unstable_rethrow(galat);
    console.error("[aksi formulir]", galat);
    return { galat: pesanRamah(galat) };
  }
}
