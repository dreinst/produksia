const NOMOR_WA_GUDANG = "6285704874029";
const NOMOR_WA_SUPERADMIN = "6282228555254";

export function nomorTujuanKonfirmasi(peranPengaju: string | null | undefined): string {
  return peranPengaju === "GUDANG" ? NOMOR_WA_SUPERADMIN : NOMOR_WA_GUDANG;
}

export function tautanWhatsApp(nomor: string, pesan: string): string {
  const digit = nomor.replace(/[^0-9]/g, "");
  return `https://wa.me/${digit}?text=${encodeURIComponent(pesan)}`;
}

type BarisPesan = { kode: string; nama: string; jumlah: number; satuan: string };

function daftarBarisTeks(baris: BarisPesan[]): string {
  return baris.map((b) => `- ${b.kode} ${b.nama} x${b.jumlah.toLocaleString("id-ID")} ${b.satuan}`).join("\n");
}

export function pesanKonfirmasiPinjam(nomor: string, namaPengambil: string, baris: BarisPesan[]): string {
  return `Halo, saya ${namaPengambil} mau pinjam barang berikut (${nomor}):\n${daftarBarisTeks(baris)}\n\nMohon konfirmasi persetujuannya sebelum saya bawa keluar ya. Terima kasih.`;
}

export function pesanKonfirmasiKembali(nomor: string, namaPengambil: string, baris: BarisPesan[]): string {
  return `Halo, saya ${namaPengambil} mau mengembalikan barang pinjaman berikut (${nomor}):\n${daftarBarisTeks(baris)}\n\nMohon dicek dan dikonfirmasi kembalinya ya. Terima kasih.`;
}

export function pesanKonfirmasiKerusakan(nomor: string, namaPelapor: string, baris: BarisPesan[]): string {
  return `Halo, saya ${namaPelapor} mau lapor barang rusak berikut (${nomor}):\n${daftarBarisTeks(baris)}\n\nMohon dicek dan dikonfirmasi ya, supaya stoknya segera disesuaikan. Terima kasih.`;
}
