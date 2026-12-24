import { D } from "@/lib/uang";
import { tanggalIso } from "@/lib/waktu";

export type StatusPeminjaman = "TERBUKA" | "SELESAI" | "SELISIH" | "DISESUAIKAN";

export const LABEL_STATUS_PEMINJAMAN: Record<StatusPeminjaman, { label: string; kelas: string }> = {
  TERBUKA: { label: "Terbuka", kelas: "lencana-amber" },
  SELESAI: { label: "Selesai", kelas: "lencana-emerald" },
  SELISIH: { label: "Selisih", kelas: "lencana-rose" },
  DISESUAIKAN: { label: "Disesuaikan", kelas: "lencana-slate" },
};

export function sisaBaris(b: { jumlah: unknown; jumlahKembali: unknown }): number {
  return D(b.jumlah as string).minus(D(b.jumlahKembali as string)).toNumber();
}

export function statusPeminjaman(p: { ditutupPada: Date | null; penyesuaianId: string | null; baris: { jumlah: unknown; jumlahKembali: unknown }[] }): StatusPeminjaman {
  if (p.penyesuaianId) return "DISESUAIKAN";
  if (!p.ditutupPada) return "TERBUKA";
  return p.baris.some((b) => sisaBaris(b) > 0) ? "SELISIH" : "SELESAI";
}

export function terlambat(p: { rencanaKembali: Date | null; ditutupPada: Date | null }, sekarang: Date = new Date()): boolean {
  return !p.ditutupPada && !!p.rencanaKembali && tanggalIso(p.rencanaKembali) < tanggalIso(sekarang);
}

export function menungguKonfirmasiBaris(b: { jumlahDiajukanKembali: unknown; jumlahKembali: unknown }): number {
  return D(b.jumlahDiajukanKembali as string).minus(D(b.jumlahKembali as string)).toNumber();
}

export function hanyaPeminjamanSendiri(pengguna: { peran: string }): boolean {
  return pengguna.peran === "KRU" || pengguna.peran === "GUEST";
}

export function peminjamanMilik(p: { dicatatOlehId: string | null }, penggunaId: string): boolean {
  return p.dicatatOlehId === penggunaId;
}

export function saringPeminjamanSendiri(pengguna: { id: string; peran: string }): { dicatatOlehId?: string } {
  return hanyaPeminjamanSendiri(pengguna) ? { dicatatOlehId: pengguna.id } : {};
}

export function pastikanPeminjamanSendiri(pengguna: { id: string; peran: string }, dokumen: { dicatatOlehId: string | null }, pesan = "Dokumen peminjaman tidak ditemukan"): void {
  if (hanyaPeminjamanSendiri(pengguna) && !peminjamanMilik(dokumen, pengguna.id)) throw new Error(pesan);
}
