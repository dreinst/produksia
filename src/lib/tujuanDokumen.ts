export type SumberTujuan = { mode: "STANDAR" | "EVENT"; namaEvent: string | null };
export type PelangganTujuan = { nama: string; namaKontak: string | null };

const isi = (s: string | null | undefined) => (s && s.trim() ? s.trim() : null);

export function tujuanOtomatis(dok: SumberTujuan, pelanggan: PelangganTujuan): { kepada: string; up: string | null } {
  const kepada = (dok.mode === "EVENT" ? isi(dok.namaEvent) : null) ?? pelanggan.nama;
  const up = isi(pelanggan.namaKontak) ?? pelanggan.nama;
  return { kepada, up: up === kepada ? null : up };
}

export const PERINGATAN_REKENING_KOSONG = "REKENING PERUSAHAAN BELUM DIISI. Isi di Pengaturan > Perusahaan sebelum dokumen ini dikirim ke klien.";
