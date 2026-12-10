import type { Prisma, PrismaClient } from "@/prisma-klien/client";
import type { PenggunaSesi } from "@/lib/hakAkses";
import { kunciNama, rapikanNama } from "@/lib/kategoriAnggaran";
import { D, format, uang, type Desimal } from "@/lib/uang";

/*
 * Katalog Biaya: item biaya baku (nama, satuan, harga paten) yang dipilih lewat Kategori lalu Item. Global untuk semua
 * perusahaan seperti KategoriAnggaran, dan sengaja tidak terikat anggaran: Baris Anggaran proyek memakainya sekarang,
 * Kas Keluar atau kasbon nanti membaca katalog yang sama lewat muatPilihanKatalogBiaya. Pemakai menyimpan salinan nama,
 * satuan, dan harga saat item dipilih, jadi perubahan harga di katalog tidak mengubah dokumen lama.
 *
 * Aturan ubah (maker-checker, sama dengan Harga Minimum di src/lib/pengajuanPerubahan.ts): Pemilik dan Superadmin
 * mengubah harga dan memverifikasi item langsung; peran lain (Admin) mengajukan harga baru (HARGA_ITEM_BIAYA) dan item
 * barunya menunggu verifikasi (ITEM_BIAYA_BARU) sampai Pemilik menyetujui. Tiap perubahan harga yang berlaku tercatat di
 * RiwayatHargaItemBiaya. Berkas ini bukan "use server"; aksinya di src/lib/aksi/katalogBiaya.ts.
 */

type Klien = PrismaClient | Prisma.TransactionClient;
type Tx = Prisma.TransactionClient;

export const JENIS_LOG_KATALOG_BIAYA = "Katalog Biaya";
export const PANJANG_NAMA_ITEM = 150;
export const PANJANG_SATUAN_ITEM = 20;
export const PANJANG_CATATAN_ITEM = 500;
/** Batas harga satuan dan jumlah (sama dengan batas uang anggaran proyek, Rp 10 triliun). */
export const BATAS_HARGA_ITEM = D("10000000000000");

export const LABEL_STATUS_ITEM: Record<"MENUNGGU" | "TERVERIFIKASI" | "DITOLAK", string> = {
  MENUNGGU: "Menunggu verifikasi",
  TERVERIFIKASI: "Terverifikasi",
  DITOLAK: "Ditolak",
};

/** Satuan baku yang disarankan di formulir (KONTRAK-KATALOG.md); satuan lain tetap boleh. */
export const SATUAN_BAKU = ["pcs", "unit", "paket", "hari", "jam", "orang", "lembar", "meter", "set", "bulan", "trip", "porsi", "box"] as const;

export { kunciNama as kunciNamaItem };

const panjang = (s: string) => [...s].length;

/** Nama item dari isian: dirapikan, 1-150 karakter. */
export function bacaNamaItem(v: FormDataEntryValue | string | null | undefined): string {
  const nama = rapikanNama(typeof v === "string" ? v : "");
  if (!nama) throw new Error("Nama item wajib diisi");
  if (panjang(nama) > PANJANG_NAMA_ITEM) throw new Error(`Nama item maksimal ${PANJANG_NAMA_ITEM} karakter`);
  return nama;
}

/** Satuan dari isian: dirapikan, huruf kecil, 1-20 karakter. */
export function bacaSatuanItem(v: FormDataEntryValue | string | null | undefined): string {
  const satuan = rapikanNama(typeof v === "string" ? v : "").toLowerCase();
  if (!satuan) throw new Error("Satuan wajib diisi");
  if (panjang(satuan) > PANJANG_SATUAN_ITEM) throw new Error(`Satuan maksimal ${PANJANG_SATUAN_ITEM} karakter`);
  return satuan;
}

/** Harga satuan dari isian: angka 2 desimal, tidak negatif (0 boleh), paling besar Rp 10 triliun. */
export function bacaHargaItem(v: FormDataEntryValue | string | number | null | undefined, label = "Harga"): Desimal {
  const s = typeof v === "number" ? String(v) : typeof v === "string" ? v.trim() : "";
  if (!s) throw new Error(`${label} wajib diisi`);
  let d: Desimal;
  try {
    d = uang(s);
  } catch {
    throw new Error(`${label} bukan angka yang sah`);
  }
  if (d.isNegative()) throw new Error(`${label} tidak boleh negatif`);
  if (d.gt(BATAS_HARGA_ITEM)) throw new Error(`${label} melebihi batas Rp 10 triliun`);
  return d;
}

/** Ringkasan item untuk sasaran pengajuan dan log: "Sewa sound 5000 watt (per paket)". */
export function sasaranItem(item: { nama: string; satuan: string }): string {
  return `${item.nama} (per ${item.satuan})`;
}

/** Bentuk item di pilihan formulir: harga sebagai teks supaya bisa dikirim ke komponen klien tanpa kehilangan presisi. */
export type PilihanItemBiaya = { id: string; nama: string; satuan: string; harga: string; kategoriIds: string[] };
export type PilihanKatalogBiaya = { kategori: { id: string; nama: string }[]; item: PilihanItemBiaya[] };

/**
 * Data pilihan Kategori lalu Item untuk formulir pemakai katalog, dimuat SEKALI di server lalu disaring di klien tanpa
 * permintaan baru per pilihan. Hanya item aktif yang sudah terverifikasi. `tambahanIds` = item yang tetap perlu dikenali
 * formulir walau sudah nonaktif (mis. item baris yang sedang diubah).
 */
export async function muatPilihanKatalogBiaya(klien: Klien, tambahanIds: string[] = []): Promise<PilihanKatalogBiaya> {
  const [kategori, item] = await Promise.all([
    klien.kategoriAnggaran.findMany({ orderBy: [{ urutan: "asc" }, { nama: "asc" }], select: { id: true, nama: true } }),
    klien.itemBiaya.findMany({
      where: { OR: [{ aktif: true, status: "TERVERIFIKASI" }, ...(tambahanIds.length ? [{ id: { in: tambahanIds } }] : [])] },
      orderBy: { nama: "asc" },
      select: { id: true, nama: true, satuan: true, harga: true, kategori: { select: { kategoriId: true } } },
    }),
  ]);
  return {
    kategori,
    item: item.map((i) => ({ id: i.id, nama: i.nama, satuan: i.satuan, harga: D(i.harga).toFixed(2), kategoriIds: i.kategori.map((k) => k.kategoriId) })),
  };
}

/** Kunci baris item (FOR UPDATE) lalu baca harga dan statusnya; null bila item sudah dihapus. */
export async function kunciItemBiaya(tx: Tx, id: string): Promise<{ id: string; nama: string; satuan: string; harga: Desimal; status: string; aktif: boolean } | null> {
  const [i] = await tx.$queryRaw<{ id: string; nama: string; satuan: string; harga: Prisma.Decimal; status: string; aktif: boolean }[]>`
    SELECT "id", "nama", "satuan", "harga", "status"::text AS "status", "aktif" FROM "ItemBiaya" WHERE "id" = ${id} FOR UPDATE`;
  return i ? { ...i, harga: D(i.harga) } : null;
}

type Pelaku = Pick<PenggunaSesi, "id" | "nama">;
const idTersimpan = (p: Pelaku) => (p.id === "skrip-uji" ? null : p.id);

/** Mencatat satu baris riwayat harga (harga pertama: hargaLama null). */
export async function catatRiwayatHargaItem(
  tx: Tx,
  pelaku: Pelaku,
  data: { itemBiayaId: string; hargaLama: Desimal | null; hargaBaru: Desimal; keterangan: string; pengajuanId?: string | null },
): Promise<void> {
  await tx.riwayatHargaItemBiaya.create({
    data: { itemBiayaId: data.itemBiayaId, hargaLama: data.hargaLama, hargaBaru: data.hargaBaru, penggunaId: idTersimpan(pelaku), penggunaNama: pelaku.nama, keterangan: data.keterangan, pengajuanId: data.pengajuanId ?? null },
  });
}

/**
 * Menerapkan pengajuan Katalog Biaya yang disetujui (dipanggil terapkanPengajuanPerubahan di transaksi persetujuan).
 * Item dikunci dulu, lalu nilainya dibandingkan dengan potret saat diajukan. Bila sudah berubah (Pemilik mengubah
 * langsung, atau pengajuan lain disetujui lebih dulu), persetujuan ditolak supaya potret usang tidak menimpa nilai
 * terbaru; Pemilik menolak pengajuan itu dan pengaju mengajukan ulang.
 */
export async function terapkanPengajuanItemBiaya(
  tx: Tx,
  p: { id: string; nomor: string; jenis: "HARGA_ITEM_BIAYA" | "ITEM_BIAYA_BARU"; itemBiayaId: string | null; sasaran: string; nilaiLama: Prisma.Decimal | null; nilaiBaru: Prisma.Decimal | null; diajukanOleh: { nama: string } | null },
  penyetuju: Pelaku,
): Promise<void> {
  const item = p.itemBiayaId ? await kunciItemBiaya(tx, p.itemBiayaId) : null;
  if (!item) throw new Error(`Item ${p.sasaran} sudah dihapus dari Katalog Biaya; tolak pengajuan ${p.nomor}`);
  const baru = D(p.nilaiBaru ?? 0);
  const asal = `disetujui atas pengajuan ${p.nomor}${p.diajukanOleh ? ` dari ${p.diajukanOleh.nama}` : ""}`;
  if (p.jenis === "HARGA_ITEM_BIAYA") {
    const lama = D(p.nilaiLama ?? 0);
    if (item.status !== "TERVERIFIKASI") throw new Error(`Item ${p.sasaran} belum terverifikasi; tolak pengajuan ${p.nomor}`);
    if (!item.harga.eq(lama)) {
      throw new Error(
        `Harga ${p.sasaran} sudah berubah sejak diajukan (saat diajukan ${format(lama)}, sekarang ${format(item.harga)}). Tolak pengajuan ${p.nomor}, lalu minta pengaju mengajukan ulang bila masih perlu`,
      );
    }
    await tx.itemBiaya.update({ where: { id: item.id }, data: { harga: baru } });
    await catatRiwayatHargaItem(tx, penyetuju, { itemBiayaId: item.id, hargaLama: lama, hargaBaru: baru, keterangan: `Harga ${asal}`, pengajuanId: p.id });
    return;
  }
  // ITEM_BIAYA_BARU: item masih menunggu dan harganya masih sama dengan yang diajukan
  if (item.status === "TERVERIFIKASI") throw new Error(`Item ${p.sasaran} sudah diverifikasi; tolak pengajuan ${p.nomor}`);
  if (!item.harga.eq(baru)) {
    throw new Error(`Harga ${p.sasaran} sudah berubah sejak diajukan (saat diajukan ${format(baru)}, sekarang ${format(item.harga)}). Tolak pengajuan ${p.nomor}, lalu minta pengaju mengajukan ulang bila masih perlu`);
  }
  await tx.itemBiaya.update({ where: { id: item.id }, data: { status: "TERVERIFIKASI" } });
  await catatRiwayatHargaItem(tx, penyetuju, { itemBiayaId: item.id, hargaLama: null, hargaBaru: baru, keterangan: `Item baru ${asal}`, pengajuanId: p.id });
}

/** Sesudah pengajuan item baru ditolak: item yang masih menunggu ditandai DITOLAK (tidak muncul di pilihan). */
export async function tandaiItemBaruDitolak(tx: Tx, itemBiayaId: string | null): Promise<void> {
  if (!itemBiayaId) return;
  await tx.itemBiaya.updateMany({ where: { id: itemBiayaId, status: "MENUNGGU" }, data: { status: "DITOLAK" } });
}
