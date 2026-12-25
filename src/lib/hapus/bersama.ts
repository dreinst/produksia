import { kunciStokUrut } from "@/lib/stok";
import type { PenggunaSesi } from "@/lib/hakAkses";
import { Prisma } from "@/prisma-klien/client";
import { pastikanTahunTerbuka } from "@/lib/tutupBuku";
import { jagaTanpaProyek } from "@/lib/alokasiBiaya";
import { SISI_RETUR } from "@/lib/pengembalianRetur";

export type Tx = Prisma.TransactionClient;
export type JenisDokumen =
  | "penawaran"
  | "pesanan"
  | "pembatalanPesanan"
  | "pengiriman"
  | "faktur"
  | "penerimaan"
  | "uangMuka"
  | "returPenjualan"
  | "pesananPembelian"
  | "penerimaanBarang"
  | "fakturPembelian"
  | "pembayaran"
  | "returPembelian"
  | "pengembalianReturPenjualan"
  | "pengembalianReturPembelian"
  | "jurnal"
  | "dokumenKas"
  | "penyesuaian"
  | "pindahBarang"
  | "peminjamanBarang"
  | "laporanKerusakan"
  | "pphFinal"
  | "prive"
  | "aset"
  | "penyusutan"
  | "pelepasanAset"
  | "penggajian"
  | "antarPerusahaan"
  | "talanganMitra"
  | "pembayaranMitra"
  | "setoranPph21"
  | "alokasiBiaya";

export const LABEL: Record<JenisDokumen, string> = {
  penawaran: "Penawaran Penjualan",
  pesanan: "Pesanan Penjualan",
  pembatalanPesanan: "Pembatalan Pesanan",
  pengiriman: "Surat Jalan",
  faktur: "Faktur Penjualan",
  penerimaan: "Penerimaan Penjualan",
  uangMuka: "Uang Muka Pelanggan",
  returPenjualan: "Retur Penjualan",
  pesananPembelian: "Pesanan Pembelian",
  penerimaanBarang: "Terima Barang",
  fakturPembelian: "Faktur Pembelian",
  pembayaran: "Pembayaran Pembelian",
  returPembelian: "Retur Pembelian",
  pengembalianReturPenjualan: SISI_RETUR.jual.label,
  pengembalianReturPembelian: SISI_RETUR.beli.label,
  jurnal: "Jurnal",
  dokumenKas: "Kas Masuk / Kas Keluar",
  penyesuaian: "Penyesuaian Stok",
  pindahBarang: "Pindah Barang",
  peminjamanBarang: "Peminjaman Barang",
  laporanKerusakan: "Laporan Kerusakan Barang",
  pphFinal: "PPh Final Bulanan",
  prive: "Prive",
  aset: "Aset Tetap",
  penyusutan: "Penyusutan",
  pelepasanAset: "Pelepasan Aset",
  penggajian: "Penggajian",
  antarPerusahaan: "Transaksi Antar Perusahaan",
  talanganMitra: "Talangan Mitra",
  pembayaranMitra: "Pembayaran ke Mitra",
  setoranPph21: "Setoran PPh 21",
  alokasiBiaya: "Alokasi Biaya Proyek",
};

export async function hapusJurnal(tx: Tx, jurnalId: string | null | undefined) {
  if (!jurnalId) return;
  const jurnal = await tx.jurnal.findUnique({
    where: { id: jurnalId },
    select: { tanggal: true, perusahaanId: true, baris: { select: { akunId: true, debit: true, kredit: true, proyekId: true } } },
  });
  if (jurnal) await pastikanTahunTerbuka(tx, jurnal.tanggal);
  const periksa = jurnal ? await jagaTanpaProyek(tx, jurnal.perusahaanId, jurnal.tanggal, jurnal.baris, "hapus") : null;
  await tx.barisJurnal.deleteMany({ where: { jurnalId } });
  await tx.jurnal.delete({ where: { id: jurnalId } });
  if (periksa) await periksa();
}

const JENIS_LOG_SDM_HAPUS: ReadonlySet<JenisDokumen> = new Set(["penggajian", "setoranPph21"]);

export async function catatLog(tx: Tx, pengguna: PenggunaSesi, jenis: JenisDokumen, nomor: string, keterangan: string) {
  await tx.logAktivitas.create({
    data: {
      penggunaId: pengguna.id === "skrip-uji" ? null : pengguna.id,
      penggunaNama: pengguna.nama,
      aksi: "HAPUS",
      jenis: LABEL[jenis],
      nomor,
      keterangan,
      modul: JENIS_LOG_SDM_HAPUS.has(jenis) ? "sdm" : null,
    },
  });
}

export const daftarNomor = (d: { nomor: string }[]) => d.map((x) => x.nomor).join(", ");

export const kunciStokBaris = (tx: Tx, baris: { barangId: string }[], gudangId: string, buatKosong = false) => kunciStokUrut(tx, baris.map((b) => ({ barangId: b.barangId, gudangId, buatKosong })));

export type KonteksHapus = { tx: Tx; id: string; jenis: JenisDokumen; pengguna: PenggunaSesi };
export type PenghapusDokumen = (konteks: KonteksHapus) => Promise<void>;
