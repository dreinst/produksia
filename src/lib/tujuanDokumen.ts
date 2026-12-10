/*
 * Tujuan dokumen penjualan yang diisi otomatis (permintaan user Desember 2026). Isian manual Kepada dan U.p. sudah
 * dihapus dari formulir; kolom lama di basis data dibiarkan tetapi tidak dibaca lagi. Dipakai data cetak dan halaman
 * detail, jadi yang tampil di layar sama dengan yang tercetak. Tanpa impor server supaya aman dipakai di mana saja.
 *
 * - Kepada: nama event untuk dokumen mode event (bila nama event diisi), selain itu nama pelanggan.
 * - U.p.: nama kontak pelanggan, kalau kosong nama pelanggan. Dikosongkan bila sama persis dengan Kepada supaya nama
 *   yang sama tidak tercetak dua kali.
 */

export type SumberTujuan = { mode: "STANDAR" | "EVENT"; namaEvent: string | null };
export type PelangganTujuan = { nama: string; namaKontak: string | null };

const isi = (s: string | null | undefined) => (s && s.trim() ? s.trim() : null);

export function tujuanOtomatis(dok: SumberTujuan, pelanggan: PelangganTujuan): { kepada: string; up: string | null } {
  const kepada = (dok.mode === "EVENT" ? isi(dok.namaEvent) : null) ?? pelanggan.nama;
  const up = isi(pelanggan.namaKontak) ?? pelanggan.nama;
  return { kepada, up: up === kepada ? null : up };
}

/** Pesan di dokumen cetak bila perusahaan penerbit belum punya nomor rekening (tidak pernah mengarang rekening). */
export const PERINGATAN_REKENING_KOSONG = "REKENING PERUSAHAAN BELUM DIISI. Isi di Pengaturan > Perusahaan sebelum dokumen ini dikirim ke klien.";
