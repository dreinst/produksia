import type { Prisma, PrismaClient } from "@/prisma-klien/client";
import type { PenggunaSesi } from "@/lib/hakAkses";
import { kunciNama, rapikanNama } from "@/lib/kategoriAnggaran";
import { D, format, uang, type Desimal } from "@/lib/uang";
import { kirimNotifikasi, penggunaDenganHak, rapikanJudulNotifikasi } from "@/lib/notifikasi";

type Klien = PrismaClient | Prisma.TransactionClient;
type Tx = Prisma.TransactionClient;

export const JENIS_LOG_KATALOG_BIAYA = "Katalog Biaya";
export const PANJANG_NAMA_ITEM = 150;
export const PANJANG_SATUAN_ITEM = 20;
export const PANJANG_CATATAN_ITEM = 500;
export const BATAS_HARGA_ITEM = D("10000000000000");

export const LABEL_STATUS_ITEM: Record<"MENUNGGU" | "TERVERIFIKASI" | "DITOLAK", string> = {
  MENUNGGU: "Menunggu verifikasi",
  TERVERIFIKASI: "Terverifikasi",
  DITOLAK: "Ditolak",
};

export const LABEL_HARGA_NOL = "Perlu dicek";
export function hargaNol(harga: Desimal | Prisma.Decimal | string | number | null | undefined): boolean {
  return harga !== null && harga !== undefined && D(harga).isZero();
}

export const SATUAN_BAKU = ["pcs", "unit", "paket", "hari", "jam", "orang", "lembar", "meter", "set", "bulan", "trip", "porsi", "box"] as const;

export { kunciNama as kunciNamaItem };

const panjang = (s: string) => [...s].length;

export function bacaNamaItem(v: FormDataEntryValue | string | null | undefined): string {
  const nama = rapikanNama(typeof v === "string" ? v : "");
  if (!nama) throw new Error("Nama item wajib diisi");
  if (panjang(nama) > PANJANG_NAMA_ITEM) throw new Error(`Nama item maksimal ${PANJANG_NAMA_ITEM} karakter`);
  return nama;
}

export function bacaSatuanItem(v: FormDataEntryValue | string | null | undefined): string {
  const satuan = rapikanNama(typeof v === "string" ? v : "").toLowerCase();
  if (!satuan) throw new Error("Satuan wajib diisi");
  if (panjang(satuan) > PANJANG_SATUAN_ITEM) throw new Error(`Satuan maksimal ${PANJANG_SATUAN_ITEM} karakter`);
  return satuan;
}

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

export function sasaranItem(item: { nama: string; satuan: string }): string {
  return `${item.nama} (per ${item.satuan})`;
}

export type PilihanItemBiaya = { id: string; nama: string; satuan: string; harga: string; kategoriIds: string[] };
export type PilihanKatalogBiaya = { kategori: { id: string; nama: string }[]; item: PilihanItemBiaya[] };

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

export async function kunciItemBiaya(tx: Tx, id: string): Promise<{ id: string; nama: string; satuan: string; harga: Desimal; status: string; aktif: boolean } | null> {
  const [i] = await tx.$queryRaw<{ id: string; nama: string; satuan: string; harga: Prisma.Decimal; status: string; aktif: boolean }[]>`
    SELECT "id", "nama", "satuan", "harga", "status"::text AS "status", "aktif" FROM "ItemBiaya" WHERE "id" = ${id} FOR UPDATE`;
  return i ? { ...i, harga: D(i.harga) } : null;
}

type Pelaku = Pick<PenggunaSesi, "id" | "nama">;
const idTersimpan = (p: Pelaku) => (p.id === "skrip-uji" ? null : p.id);

export async function catatRiwayatHargaItem(
  tx: Tx,
  pelaku: Pelaku,
  data: { itemBiayaId: string; hargaLama: Desimal | null; hargaBaru: Desimal; keterangan: string; pengajuanId?: string | null },
): Promise<void> {
  await tx.riwayatHargaItemBiaya.create({
    data: { itemBiayaId: data.itemBiayaId, hargaLama: data.hargaLama, hargaBaru: data.hargaBaru, penggunaId: idTersimpan(pelaku), penggunaNama: pelaku.nama, keterangan: data.keterangan, pengajuanId: data.pengajuanId ?? null },
  });
}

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
  if (item.status === "TERVERIFIKASI") throw new Error(`Item ${p.sasaran} sudah diverifikasi; tolak pengajuan ${p.nomor}`);
  if (!item.harga.eq(baru)) {
    throw new Error(`Harga ${p.sasaran} sudah berubah sejak diajukan (saat diajukan ${format(baru)}, sekarang ${format(item.harga)}). Tolak pengajuan ${p.nomor}, lalu minta pengaju mengajukan ulang bila masih perlu`);
  }
  await tx.itemBiaya.update({ where: { id: item.id }, data: { status: "TERVERIFIKASI" } });
  await catatRiwayatHargaItem(tx, penyetuju, { itemBiayaId: item.id, hargaLama: null, hargaBaru: baru, keterangan: `Item baru ${asal}`, pengajuanId: p.id });
}

export async function tandaiItemBaruDitolak(tx: Tx, itemBiayaId: string | null): Promise<void> {
  if (!itemBiayaId) return;
  await tx.itemBiaya.updateMany({ where: { id: itemBiayaId, status: "MENUNGGU" }, data: { status: "DITOLAK" } });
}

export function teksAktif(aktif: boolean): "aktif" | "nonaktif" {
  return aktif ? "aktif" : "nonaktif";
}

export async function pastikanTanpaPengajuanHarga(tx: Tx, item: { id: string; nama: string }, tindakan: string): Promise<void> {
  const aju = await tx.pengajuanPerubahan.findFirst({
    where: { itemBiayaId: item.id, statusPersetujuan: "MENUNGGU", jenis: { in: ["HARGA_ITEM_BIAYA", "ITEM_BIAYA_BARU"] } },
    select: { nomor: true },
  });
  if (aju) throw new Error(`Item ${item.nama} masih punya pengajuan harga ${aju.nomor} yang menunggu. Putuskan pengajuan itu dulu sebelum ${tindakan}`);
}

export const kunciNotifikasiHargaNol = (itemBiayaId: string) => `katalog-biaya-harga-0:${itemBiayaId}`;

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
