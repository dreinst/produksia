import type { Prisma, PrismaClient } from "@/prisma-klien/client";
import type { PenggunaSesi } from "@/lib/hakAkses";
import { kunciNama, rapikanNama } from "@/lib/kategoriAnggaran";
import { D, format, uang, type Desimal } from "@/lib/uang";
import { kirimNotifikasi, penggunaDenganHak, rapikanJudulNotifikasi } from "@/lib/notifikasi";

/*
 * Katalog Biaya: item biaya baku (nama, satuan, harga paten) yang dipilih lewat Kategori lalu Item. Global untuk semua
 * perusahaan seperti KategoriAnggaran, dan sengaja tidak terikat anggaran: Baris Anggaran proyek memakainya sekarang,
 * Kas Keluar atau kasbon nanti membaca katalog yang sama lewat muatPilihanKatalogBiaya. Pemakai menyimpan salinan nama,
 * satuan, dan harga saat item dipilih, jadi perubahan harga di katalog tidak mengubah dokumen lama.
 *
 * Aturan ubah (maker-checker, sama dengan Harga Minimum di src/lib/pengajuanPerubahan.ts): Pemilik dan Superadmin
 * mengubah harga dan memverifikasi item langsung; peran lain (Admin) mengajukan harga baru (HARGA_ITEM_BIAYA) dan item
 * barunya menunggu verifikasi (ITEM_BIAYA_BARU) sampai Pemilik menyetujui. Tiap perubahan harga yang berlaku tercatat di
 * RiwayatHargaItemBiaya. Nama, satuan, dan status aktif mengikuti pola yang sama (NAMA_, SATUAN_, AKTIF_ITEM_BIAYA).
 *
 * Harga 0 boleh, tetapi item seperti itu ditandai "Perlu dicek" di katalog, pilihan item, dan baris anggaran, dan
 * Pemilik serta Superadmin mendapat notifikasi berkunci per item (sinkronTandaHargaNol) yang dihapus lagi begitu
 * harganya di atas 0. Berkas ini bukan "use server"; aksinya di src/lib/aksi/katalogBiaya.ts.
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

/** Label tanda untuk item atau baris berharga 0. */
export const LABEL_HARGA_NOL = "Perlu dicek";
/** Benar bila harga (Desimal, teks, atau angka) sama dengan 0. */
export function hargaNol(harga: Desimal | Prisma.Decimal | string | number | null | undefined): boolean {
  return harga !== null && harga !== undefined && D(harga).isZero();
}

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
  p: {
    id: string;
    nomor: string;
    jenis: "HARGA_ITEM_BIAYA" | "ITEM_BIAYA_BARU" | "NAMA_ITEM_BIAYA" | "SATUAN_ITEM_BIAYA" | "AKTIF_ITEM_BIAYA";
    itemBiayaId: string | null;
    sasaran: string;
    nilaiLama: Prisma.Decimal | null;
    nilaiBaru: Prisma.Decimal | null;
    teksLama: string | null;
    teksBaru: string | null;
    diajukanOleh: { nama: string } | null;
  },
  penyetuju: Pelaku,
): Promise<void> {
  const item = p.itemBiayaId ? await kunciItemBiaya(tx, p.itemBiayaId) : null;
  if (!item) throw new Error(`Item ${p.sasaran} sudah dihapus dari Katalog Biaya; tolak pengajuan ${p.nomor}`);
  const usang = (bidang: string, lama: string, sekarang: string) =>
    new Error(`${bidang} ${p.sasaran} sudah berubah sejak diajukan (saat diajukan ${lama}, sekarang ${sekarang}). Tolak pengajuan ${p.nomor}, lalu minta pengaju mengajukan ulang bila masih perlu`);
  if (p.jenis === "NAMA_ITEM_BIAYA" || p.jenis === "SATUAN_ITEM_BIAYA" || p.jenis === "AKTIF_ITEM_BIAYA") {
    const lama = p.teksLama ?? "";
    const baruTeks = p.teksBaru ?? "";
    if (p.jenis === "NAMA_ITEM_BIAYA") {
      if (item.nama !== lama) throw usang("Nama", lama, item.nama);
      const bentrok = await tx.itemBiaya.findUnique({ where: { namaKunci: kunciNama(baruTeks) }, select: { id: true, nama: true } });
      if (bentrok && bentrok.id !== item.id) throw new Error(`Nama ${baruTeks} sudah dipakai item ${bentrok.nama}. Tolak pengajuan ${p.nomor}`);
      await tx.itemBiaya.update({ where: { id: item.id }, data: { nama: baruTeks, namaKunci: kunciNama(baruTeks) } });
      await sinkronTandaHargaNol(tx, item.id);
    } else if (p.jenis === "SATUAN_ITEM_BIAYA") {
      if (item.satuan !== lama) throw usang("Satuan", lama, item.satuan);
      await pastikanTanpaPengajuanHarga(tx, item, "mengganti satuan");
      await tx.itemBiaya.update({ where: { id: item.id }, data: { satuan: baruTeks } });
    } else {
      const sekarang = teksAktif(item.aktif);
      if (sekarang !== lama) throw usang("Status", lama, sekarang);
      await tx.itemBiaya.update({ where: { id: item.id }, data: { aktif: baruTeks === "aktif" } });
    }
    return;
  }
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
    await sinkronTandaHargaNol(tx, item.id);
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

/** "aktif" atau "nonaktif": nilai teks status aktif di pengajuan AKTIF_ITEM_BIAYA. */
export function teksAktif(aktif: boolean): "aktif" | "nonaktif" {
  return aktif ? "aktif" : "nonaktif";
}

/**
 * Satuan menentukan arti harga, jadi satuan tidak boleh berganti selama pengajuan harga atau verifikasi item baru
 * (yang dibuat untuk satuan lama) masih menunggu. Dipakai ubah langsung, pengajuan satuan, dan persetujuannya.
 */
export async function pastikanTanpaPengajuanHarga(tx: Tx, item: { id: string; nama: string }, tindakan: string): Promise<void> {
  const aju = await tx.pengajuanPerubahan.findFirst({
    where: { itemBiayaId: item.id, statusPersetujuan: "MENUNGGU", jenis: { in: ["HARGA_ITEM_BIAYA", "ITEM_BIAYA_BARU"] } },
    select: { nomor: true },
  });
  if (aju) throw new Error(`Item ${item.nama} masih punya pengajuan harga ${aju.nomor} yang menunggu. Putuskan pengajuan itu dulu sebelum ${tindakan}`);
}

/** Kunci notifikasi harga 0 per item (unik per penerima, jadi tidak terkirim dua kali). */
export const kunciNotifikasiHargaNol = (itemBiayaId: string) => `katalog-biaya-harga-0:${itemBiayaId}`;

/**
 * Menyelaraskan tanda harga 0 satu item dengan notifikasinya. Item berharga 0 yang tidak ditolak: Pemilik dan
 * Superadmin (pemegang perubahan-owner.setujui) mendapat notifikasi "Item katalog berharga 0 perlu dicek: <nama>",
 * sekali per penerima; judulnya ikut nama terbaru. Harga di atas 0, item ditolak, atau item terhapus: notifikasinya
 * dihapus. Dipanggil setiap kali harga atau nama item berubah (tambah, impor, ubah langsung, persetujuan, hapus).
 */
export async function sinkronTandaHargaNol(tx: Klien, itemBiayaId: string): Promise<void> {
  const kunci = kunciNotifikasiHargaNol(itemBiayaId);
  const item = await tx.itemBiaya.findUnique({ where: { id: itemBiayaId }, select: { nama: true, harga: true, status: true } });
  if (!item || !hargaNol(item.harga) || item.status === "DITOLAK") {
    await tx.notifikasi.deleteMany({ where: { kunci } });
    return;
  }
  const judul = rapikanJudulNotifikasi(`Item katalog berharga 0 perlu dicek: ${item.nama}`);
  const isi = "Harga item ini Rp 0. Periksa lalu isi harga yang benar di Katalog Biaya; tanda ini hilang sendiri sesudah harganya di atas 0.";
  await tx.notifikasi.updateMany({ where: { kunci, NOT: { judul } }, data: { judul } });
  const penerima = await penggunaDenganHak(tx, "perubahan-owner.setujui");
  await kirimNotifikasi(tx, {
    penggunaIds: penerima.map((p) => p.id),
    judul,
    isi,
    tautan: `/data-induk/katalog-biaya?q=${encodeURIComponent(item.nama)}`,
    jenis: "TINDAK_LANJUT",
    kunci,
  });
}
