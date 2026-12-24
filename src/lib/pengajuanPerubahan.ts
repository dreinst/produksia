import type { Prisma } from "@/prisma-klien/client";
import type { JenisPengajuanPerubahan } from "@/prisma-klien/enums";
import { peranTertinggi, type PenggunaSesi } from "@/lib/hakAkses";
import { D, format, type Desimal } from "@/lib/uang";
import { kunciKatalog } from "@/lib/katalog";
import { aksesSemuaPerusahaan, idPerusahaanTerakses } from "@/lib/perusahaan";
import { bukaKembaliTahunDalamTransaksi, periksaSiapBuka, periksaSiapTutup, tutupTahunDalamTransaksi } from "@/lib/tutupBukuInti";
import { sinkronTandaHargaNol, tandaiItemBaruDitolak, terapkanPengajuanItemBiaya } from "@/lib/katalogBiaya";

type Tx = Prisma.TransactionClient;

export const LABEL_PENGAJUAN_PERUBAHAN = "Pengajuan ke Pemilik";

export const LABEL_JENIS_PENGAJUAN: Record<JenisPengajuanPerubahan, string> = {
  HARGA_MINIMUM: "Harga Minimum",
  TUTUP_BUKU: "Tutup tahun buku",
  BUKA_BUKU: "Buka kembali tahun buku",
  HARGA_ITEM_BIAYA: "Harga Katalog Biaya",
  ITEM_BIAYA_BARU: "Item Katalog Biaya baru",
  NAMA_ITEM_BIAYA: "Nama item Katalog Biaya",
  SATUAN_ITEM_BIAYA: "Satuan item Katalog Biaya",
  AKTIF_ITEM_BIAYA: "Status aktif item Katalog Biaya",
};

export const JENIS_PENGAJUAN_ITEM_BIAYA = ["HARGA_ITEM_BIAYA", "ITEM_BIAYA_BARU", "NAMA_ITEM_BIAYA", "SATUAN_ITEM_BIAYA", "AKTIF_ITEM_BIAYA"] as const satisfies readonly JenisPengajuanPerubahan[];
export const JENIS_PENGAJUAN_TEKS_ITEM = ["NAMA_ITEM_BIAYA", "SATUAN_ITEM_BIAYA", "AKTIF_ITEM_BIAYA"] as const satisfies readonly JenisPengajuanPerubahan[];
export function jenisTeksItem(j: JenisPengajuanPerubahan): j is (typeof JENIS_PENGAJUAN_TEKS_ITEM)[number] {
  return (JENIS_PENGAJUAN_TEKS_ITEM as readonly string[]).includes(j);
}
export function jenisItemBiaya(j: JenisPengajuanPerubahan): j is (typeof JENIS_PENGAJUAN_ITEM_BIAYA)[number] {
  return (JENIS_PENGAJUAN_ITEM_BIAYA as readonly string[]).includes(j);
}

export function wajibPengajuan(pengguna: Pick<PenggunaSesi, "peran">): boolean {
  return !peranTertinggi(pengguna.peran);
}

type IsiRingkasan = { jenis: JenisPengajuanPerubahan; sasaran: string; tahun: number | null; nilaiLama: Desimal | null; nilaiBaru: Desimal | null; teksLama?: string | null; teksBaru?: string | null };

export function ringkasanPengajuan(p: IsiRingkasan): string {
  if (p.jenis === "HARGA_MINIMUM") return `Harga Minimum ${p.sasaran}: ${format(D(p.nilaiLama ?? 0))} menjadi ${format(D(p.nilaiBaru ?? 0))}`;
  if (p.jenis === "HARGA_ITEM_BIAYA") return `Harga ${p.sasaran}: ${format(D(p.nilaiLama ?? 0))} menjadi ${format(D(p.nilaiBaru ?? 0))}`;
  if (p.jenis === "ITEM_BIAYA_BARU") return `Item baru ${p.sasaran} dengan harga ${format(D(p.nilaiBaru ?? 0))}`;
  if (p.jenis === "NAMA_ITEM_BIAYA") return `Nama ${p.sasaran}: ${p.teksLama ?? "-"} menjadi ${p.teksBaru ?? "-"}`;
  if (p.jenis === "SATUAN_ITEM_BIAYA") return `Satuan ${p.sasaran}: ${p.teksLama ?? "-"} menjadi ${p.teksBaru ?? "-"}`;
  if (p.jenis === "AKTIF_ITEM_BIAYA") return `Status ${p.sasaran}: ${p.teksLama ?? "-"} menjadi ${p.teksBaru ?? "-"}`;
  if (p.jenis === "TUTUP_BUKU") return `Tahun buku ${p.tahun}: terbuka menjadi ditutup`;
  return `Tahun buku ${p.tahun}: ditutup menjadi dibuka kembali`;
}

export async function ringkasPengajuanPerubahan(tx: Tx, id: string): Promise<string> {
  const p = await tx.pengajuanPerubahan.findUniqueOrThrow({ where: { id }, select: { jenis: true, sasaran: true, tahun: true, nilaiLama: true, nilaiBaru: true, teksLama: true, teksBaru: true } });
  return ringkasanPengajuan(p);
}

export async function pastikanPenyetujuPengajuan(tx: Tx, id: string, pengguna: PenggunaSesi): Promise<void> {
  if (!peranTertinggi(pengguna.peran)) throw new Error("Pengajuan ke Pemilik hanya bisa disetujui Pemilik atau Superadmin");
  const p = await tx.pengajuanPerubahan.findUnique({ where: { id }, select: { jenis: true } });
  if (p && (p.jenis === "TUTUP_BUKU" || p.jenis === "BUKA_BUKU")) {
    const ids = await idPerusahaanTerakses(pengguna);
    if (!aksesSemuaPerusahaan(ids && new Set(ids), await tx.perusahaan.findMany({ select: { id: true } }))) {
      throw new Error("Tutup buku berlaku untuk semua perusahaan, jadi hanya bisa disetujui pengguna yang punya akses ke semua perusahaan");
    }
  }
}

export async function terapkanPengajuanPerubahan(tx: Tx, id: string, penyetuju: PenggunaSesi): Promise<void> {
  const p = await tx.pengajuanPerubahan.findUniqueOrThrow({ where: { id }, include: { diajukanOleh: { select: { nama: true } } } });
  if (jenisItemBiaya(p.jenis)) return terapkanPengajuanItemBiaya(tx, { ...p, jenis: p.jenis }, penyetuju);
  if (p.jenis === "HARGA_MINIMUM") {
    if (!p.barangId) throw new Error(`Barang ${p.sasaran} sudah dihapus; tolak pengajuan ${p.nomor}`);
    await kunciKatalog(tx);
    const [b] = await tx.$queryRaw<{ hargaMinimum: Prisma.Decimal }[]>`SELECT "hargaMinimum" FROM "Barang" WHERE "id" = ${p.barangId} FOR UPDATE`;
    if (!b) throw new Error(`Barang ${p.sasaran} sudah dihapus; tolak pengajuan ${p.nomor}`);
    const lama = D(p.nilaiLama ?? 0);
    if (!D(b.hargaMinimum).eq(lama)) {
      throw new Error(
        `Harga Minimum ${p.sasaran} sudah berubah sejak diajukan (saat diajukan ${format(lama)}, sekarang ${format(D(b.hargaMinimum))}). Tolak pengajuan ${p.nomor}, lalu minta pengaju mengajukan ulang bila masih perlu`,
      );
    }
    await tx.barang.update({ where: { id: p.barangId }, data: { hargaMinimum: D(p.nilaiBaru ?? 0) } });
    return;
  }
  const tahun = p.tahun!;
  const pelaku = {
    id: penyetuju.id === "skrip-uji" ? null : penyetuju.id,
    nama: penyetuju.nama,
    diajukanOlehId: p.diajukanOlehId,
    diajukanPada: p.diajukanPada ?? p.tanggal,
    catatanLog: `disetujui atas pengajuan ${p.nomor}${p.diajukanOleh ? ` dari ${p.diajukanOleh.nama}` : ""}`,
  };
  if (p.jenis === "TUTUP_BUKU") {
    const labaDitahan = await periksaSiapTutup(tx, tahun);
    await tutupTahunDalamTransaksi(tx, tahun, labaDitahan, pelaku);
  } else {
    await periksaSiapBuka(tx, tahun);
    await bukaKembaliTahunDalamTransaksi(tx, tahun, pelaku);
  }
}

export async function tolakPengajuanPerubahan(tx: Tx, id: string): Promise<void> {
  const p = await tx.pengajuanPerubahan.findUnique({ where: { id }, select: { jenis: true, itemBiayaId: true } });
  if (p?.jenis === "ITEM_BIAYA_BARU") {
    await tandaiItemBaruDitolak(tx, p.itemBiayaId);
    if (p.itemBiayaId) await sinkronTandaHargaNol(tx, p.itemBiayaId);
  }
}
