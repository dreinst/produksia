import { unstable_isUnrecognizedActionError } from "next/navigation";

export const JUDUL_VERSI_BARU = "Aplikasi baru saja diperbarui";
export const PESAN_VERSI_BARU = "Halaman ini masih versi lama, jadi yang barusan kamu kirim belum tersimpan.";
export const SARAN_VERSI_BARU = `${JUDUL_VERSI_BARU}. ${PESAN_VERSI_BARU} Salin dulu isian yang panjang, lalu muat ulang halaman ini dan isi lagi.`;

export function galatVersiLama(galat: unknown): boolean {
  return unstable_isUnrecognizedActionError(galat) || (galat instanceof Error && galat.name === "ChunkLoadError");
}
