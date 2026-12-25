"use server";

import { wajibHakAksi, wajibMasukAksi } from "@/lib/otentikasi";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";
import type { Hak } from "@/lib/hakAkses";
import { BERKAS, type JenisPersetujuan } from "@/lib/persetujuan";
import { PESAN_DATA_TIDAK_ADA, pastikanTerakses } from "@/lib/perusahaan";
import type { JenisDokumen, PenghapusDokumen } from "@/lib/hapus/bersama";
import { HAPUS_PENJUALAN } from "@/lib/hapus/penjualan";
import { HAPUS_PEMBELIAN } from "@/lib/hapus/pembelian";
import { HAPUS_KAS_BUKU_BESAR } from "@/lib/hapus/kasBukuBesar";
import { HAPUS_PERSEDIAAN } from "@/lib/hapus/persediaan";
import { HAPUS_SDM_PAJAK_ASET } from "@/lib/hapus/sdmPajakAset";
import { HAPUS_MITRA } from "@/lib/hapus/mitra";

const JALUR: Record<JenisDokumen, string[]> = {
  penawaran: ["/penjualan/penawaran"],
  pesanan: ["/penjualan/pesanan", "/penjualan/penawaran"],
  pembatalanPesanan: ["/penjualan/pembatalan", "/penjualan/pesanan", "/penjualan/uang-muka"],
  pengiriman: ["/penjualan/pengiriman", "/penjualan/pesanan", "/persediaan"],
  faktur: ["/penjualan/faktur", "/penjualan/pesanan"],
  penerimaan: ["/penjualan/penerimaan", "/penjualan/faktur"],
  uangMuka: ["/penjualan/uang-muka", "/penjualan/pesanan"],
  returPenjualan: ["/penjualan/retur", "/penjualan/faktur", "/persediaan"],
  pesananPembelian: ["/pembelian/pesanan"],
  penerimaanBarang: ["/pembelian/penerimaan-barang", "/pembelian/pesanan", "/persediaan"],
  fakturPembelian: ["/pembelian/faktur", "/pembelian/pesanan"],
  pembayaran: ["/pembelian/pembayaran", "/pembelian/faktur"],
  returPembelian: ["/pembelian/retur", "/pembelian/faktur", "/persediaan"],
  pengembalianReturPenjualan: ["/penjualan/pengembalian", "/penjualan/retur", "/penjualan/faktur"],
  pengembalianReturPembelian: ["/pembelian/pengembalian", "/pembelian/retur", "/pembelian/faktur"],
  jurnal: ["/buku-besar/jurnal", "/kas-bank/masuk", "/kas-bank/keluar", "/persetujuan"],
  dokumenKas: ["/kas-bank/masuk", "/kas-bank/keluar", "/buku-besar/jurnal", "/persetujuan"],
  penyesuaian: ["/persediaan/penyesuaian", "/persediaan"],
  pindahBarang: ["/persediaan/pindah", "/persediaan"],
  peminjamanBarang: ["/persediaan", "/persediaan/peminjaman"],
  laporanKerusakan: ["/persediaan", "/persediaan/kerusakan"],
  pphFinal: ["/buku-besar/pajak", "/buku-besar/jurnal"],
  prive: ["/kas-bank/prive", "/laporan/prive", "/buku-besar/jurnal"],
  aset: ["/aset-tetap"],
  penyusutan: ["/aset-tetap/penyusutan", "/aset-tetap"],
  pelepasanAset: ["/aset-tetap", "/buku-besar/jurnal"],
  penggajian: ["/sdm/penggajian", "/buku-besar/jurnal"],
  antarPerusahaan: ["/buku-besar/antar-perusahaan", "/buku-besar/jurnal"],
  talanganMitra: ["/proyek", "/proyek/keuangan", "/buku-besar/jurnal", "/persetujuan"],
  pembayaranMitra: ["/proyek", "/proyek/keuangan", "/buku-besar/jurnal", "/persetujuan"],
  setoranPph21: ["/sdm/setoran-pph21", "/sdm/penggajian", "/buku-besar/jurnal", "/persetujuan"],
  alokasiBiaya: ["/buku-besar/alokasi-proyek", "/buku-besar/jurnal", "/proyek", "/proyek/keuangan", "/persetujuan"],
};

const HAK_HAPUS: Record<Exclude<JenisDokumen, "jurnal" | "dokumenKas">, Hak> = {
  penawaran: "penawaran.hapus",
  pesanan: "pesanan.hapus",
  pembatalanPesanan: "pembatalan-pesanan.hapus",
  pengiriman: "pengiriman.hapus",
  faktur: "faktur.hapus",
  penerimaan: "penerimaan.hapus",
  uangMuka: "uang-muka.hapus",
  returPenjualan: "retur-penjualan.hapus",
  pesananPembelian: "pesanan-pembelian.hapus",
  penerimaanBarang: "penerimaan-barang.hapus",
  fakturPembelian: "faktur-pembelian.hapus",
  pembayaran: "pembayaran.hapus",
  returPembelian: "retur-pembelian.hapus",
  pengembalianReturPenjualan: "pengembalian-retur-penjualan.hapus",
  pengembalianReturPembelian: "pengembalian-retur-pembelian.hapus",
  penyesuaian: "penyesuaian.hapus",
  pindahBarang: "pindah-barang.hapus",
  peminjamanBarang: "peminjaman.hapus",
  laporanKerusakan: "kerusakan.hapus",
  pphFinal: "pph-final.hapus",
  prive: "prive.hapus",
  aset: "aset.hapus",
  penyusutan: "penyusutan.hapus",
  pelepasanAset: "pelepasan-aset.hapus",
  penggajian: "penggajian.hapus",
  antarPerusahaan: "antar-perusahaan.hapus",
  talanganMitra: "talangan-mitra.hapus",
  pembayaranMitra: "pembayaran-mitra.hapus",
  setoranPph21: "penggajian.hapus",
  alokasiBiaya: "jurnal.hapus",
};

const HAPUS_BERPERSETUJUAN: Record<Exclude<JenisPersetujuan, "pengajuanPerubahan">, JenisDokumen> = {
  faktur: "faktur",
  fakturPembelian: "fakturPembelian",
  dokumenKas: "dokumenKas",
  penyesuaian: "penyesuaian",
  peminjaman: "peminjamanBarang",
  kerusakan: "laporanKerusakan",
  aset: "aset",
  penggajian: "penggajian",
  talanganMitra: "talanganMitra",
  pembayaranMitra: "pembayaranMitra",
  setoranPph21: "setoranPph21",
  alokasiBiaya: "alokasiBiaya",
};
const PERSETUJUAN_DARI_HAPUS = new Map(Object.entries(HAPUS_BERPERSETUJUAN).map(([p, h]) => [h, p as JenisPersetujuan]));

const BATAS_WAKTU_HAPUS = 30_000;

async function pemilikDokumen(jenis: JenisDokumen, id: string): Promise<string[] | null> {
  const pilih = { select: { perusahaanId: true }, where: { id } } as const;
  const satu = (d: { perusahaanId: string } | null) => (d ? [d.perusahaanId] : null);
  switch (jenis) {
    case "penawaran": return satu(await db.penawaranPenjualan.findUnique(pilih));
    case "pesanan": return satu(await db.pesananPenjualan.findUnique(pilih));
    case "pembatalanPesanan": return satu(await db.pembatalanPesanan.findUnique(pilih));
    case "pengiriman": return satu(await db.pengirimanPesanan.findUnique(pilih));
    case "faktur": return satu(await db.fakturPenjualan.findUnique(pilih));
    case "penerimaan": return satu(await db.penerimaanPenjualan.findUnique(pilih));
    case "uangMuka": return satu(await db.uangMukaPelanggan.findUnique(pilih));
    case "returPenjualan": return satu(await db.returPenjualan.findUnique(pilih));
    case "pesananPembelian": return satu(await db.pesananPembelian.findUnique(pilih));
    case "penerimaanBarang": return satu(await db.penerimaanBarang.findUnique(pilih));
    case "fakturPembelian": return satu(await db.fakturPembelian.findUnique(pilih));
    case "pembayaran": return satu(await db.pembayaranPembelian.findUnique(pilih));
    case "returPembelian": return satu(await db.returPembelian.findUnique(pilih));
    case "pengembalianReturPenjualan": return satu(await db.pengembalianReturPenjualan.findUnique(pilih));
    case "pengembalianReturPembelian": return satu(await db.pengembalianReturPembelian.findUnique(pilih));
    case "jurnal":
    case "penyusutan": return satu(await db.jurnal.findUnique(pilih));
    case "dokumenKas": return satu(await db.dokumenKas.findUnique(pilih));
    case "penyesuaian": return satu(await db.penyesuaianPersediaan.findUnique(pilih));
    case "pindahBarang": return satu(await db.pindahBarang.findUnique(pilih));
    case "peminjamanBarang": return satu(await db.peminjamanBarang.findUnique(pilih));
    case "laporanKerusakan": return satu(await db.laporanKerusakanBarang.findUnique(pilih));
    case "pphFinal": return satu(await db.pphFinalBulanan.findUnique(pilih));
    case "prive": return satu(await db.prive.findUnique(pilih));
    case "aset": return satu(await db.asetTetap.findUnique(pilih));
    case "pelepasanAset": {
      const d = await db.pelepasanAset.findUnique({ where: { id }, select: { aset: { select: { perusahaanId: true } } } });
      return d ? [d.aset.perusahaanId] : null;
    }
    case "penggajian": return satu(await db.penggajian.findUnique(pilih));
    case "antarPerusahaan": {
      const d = await db.transaksiAntarPerusahaan.findUnique({ where: { id }, select: { pemberiId: true, penerimaId: true } });
      return d ? [d.pemberiId, d.penerimaId] : null;
    }
    case "talanganMitra": return satu(await db.talanganMitra.findUnique(pilih));
    case "pembayaranMitra": return satu(await db.pembayaranMitra.findUnique(pilih));
    case "setoranPph21": return satu(await db.setoranPph21.findUnique(pilih));
    case "alokasiBiaya": return satu(await db.alokasiBiayaProyek.findUnique(pilih));
  }
}

const PENGHAPUS: Record<JenisDokumen, PenghapusDokumen> = {
  ...HAPUS_PENJUALAN,
  ...HAPUS_PEMBELIAN,
  ...HAPUS_KAS_BUKU_BESAR,
  ...HAPUS_PERSEDIAAN,
  ...HAPUS_SDM_PAJAK_ASET,
  ...HAPUS_MITRA,
};

export async function hapusDokumen(jenis: JenisDokumen, id: string) {
  const pengguna = jenis === "jurnal" || jenis === "dokumenKas" ? await wajibMasukAksi() : await wajibHakAksi(HAK_HAPUS[jenis]);
  const pemilik = await pemilikDokumen(jenis, id);
  if (pemilik) for (const perusahaanId of pemilik) await pastikanTerakses({ perusahaanId }, PESAN_DATA_TIDAK_ADA, pengguna);

  await db.$transaction(async (tx) => {
    const jenisPersetujuan = PERSETUJUAN_DARI_HAPUS.get(jenis);
    if (jenisPersetujuan) await BERKAS[jenisPersetujuan].kunci(tx, id, "hapus");
    await PENGHAPUS[jenis]({ tx, id, jenis, pengguna });
  }, { timeout: BATAS_WAKTU_HAPUS });

  for (const jalur of JALUR[jenis]) revalidatePath(jalur);
  revalidatePath("/");
}

export async function hapusDokumenFormulir(jenis: JenisDokumen, id: string): Promise<StatusFormulir> {
  return jalankanFormulir(() => hapusDokumen(jenis, id));
}

const DAFTAR_SESUDAH_HAPUS: Partial<Record<JenisDokumen, string>> = {
  penawaran: "/penjualan/penawaran",
  pesanan: "/penjualan/pesanan",
  faktur: "/penjualan/faktur",
  uangMuka: "/penjualan/uang-muka",
  penerimaan: "/penjualan/penerimaan",
};

export async function hapusDokumenLaluKembaliFormulir(jenis: JenisDokumen, id: string): Promise<StatusFormulir> {
  const hasil = await jalankanFormulir(() => hapusDokumen(jenis, id));
  const tujuan = DAFTAR_SESUDAH_HAPUS[jenis];
  if (hasil.ok && !hasil.galat && tujuan) redirect(tujuan);
  return hasil;
}
