import type { Prisma } from "@/prisma-klien/client";
import type { JenisPengajuanPerubahan } from "@/prisma-klien/enums";
import { peranTertinggi, type PenggunaSesi } from "@/lib/hakAkses";
import { D, format, type Desimal } from "@/lib/uang";
import { kunciKatalog } from "@/lib/katalog";
import { aksesSemuaPerusahaan, idPerusahaanTerakses } from "@/lib/perusahaan";
import { bukaKembaliTahunDalamTransaksi, periksaSiapBuka, periksaSiapTutup, tutupTahunDalamTransaksi } from "@/lib/tutupBukuInti";
import { sinkronTandaHargaNol, tandaiItemBaruDitolak, terapkanPengajuanItemBiaya } from "@/lib/katalogBiaya";

/*
 * Pengajuan perubahan ke Pemilik (keputusan pemilik sesudah penyusunan panduan Admin): Harga Minimum barang dan
 * tutup atau buka kembali tahun buku yang dilakukan selain Pemilik/Superadmin tidak langsung berlaku. Perubahannya
 * disimpan sebagai PengajuanPerubahan berstatus MENUNGGU, lalu diterapkan saat Pemilik menyetujuinya lewat alur
 * persetujuan dokumen yang sudah ada (BERKAS.pengajuanPerubahan di src/lib/persetujuan.ts, aksi setujuiDokumen dan
 * tolakDokumen). Berkas ini memuat bagian yang dipakai BERKAS (penerapan, ringkasan, penjaga penyetuju) dan sengaja
 * tidak mengimpor persetujuan.ts. Pembuatan pengajuan ada di src/lib/ajukanPerubahan.ts.
 * Sesudah itu ditambah jenis untuk Katalog Biaya (src/lib/katalogBiaya.ts) dari selain Pemilik/Superadmin: harga item
 * (HARGA_ITEM_BIAYA), verifikasi item baru (ITEM_BIAYA_BARU), serta nama, satuan, dan status aktif item
 * (NAMA_, SATUAN_, AKTIF_ITEM_BIAYA, nilainya di teksLama dan teksBaru).
 */

type Tx = Prisma.TransactionClient;

/** Label dokumen di alur persetujuan, log aktivitas, dan notifikasi. */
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

/** Jenis pengajuan yang menyasar item Katalog Biaya. */
export const JENIS_PENGAJUAN_ITEM_BIAYA = ["HARGA_ITEM_BIAYA", "ITEM_BIAYA_BARU", "NAMA_ITEM_BIAYA", "SATUAN_ITEM_BIAYA", "AKTIF_ITEM_BIAYA"] as const satisfies readonly JenisPengajuanPerubahan[];
/** Jenis pengajuan item yang nilainya teks (teksLama dan teksBaru), bukan uang. */
export const JENIS_PENGAJUAN_TEKS_ITEM = ["NAMA_ITEM_BIAYA", "SATUAN_ITEM_BIAYA", "AKTIF_ITEM_BIAYA"] as const satisfies readonly JenisPengajuanPerubahan[];
export function jenisTeksItem(j: JenisPengajuanPerubahan): j is (typeof JENIS_PENGAJUAN_TEKS_ITEM)[number] {
  return (JENIS_PENGAJUAN_TEKS_ITEM as readonly string[]).includes(j);
}
export function jenisItemBiaya(j: JenisPengajuanPerubahan): j is (typeof JENIS_PENGAJUAN_ITEM_BIAYA)[number] {
  return (JENIS_PENGAJUAN_ITEM_BIAYA as readonly string[]).includes(j);
}

/**
 * Benar bila perubahan sensitif pengguna ini harus lewat pengajuan. Hanya Pemilik dan Superadmin (tingkat tertinggi,
 * setara di seluruh aplikasi) yang langsung; ditentukan peran, bukan hak, supaya hak yang diberikan lewat
 * Pengaturan › Hak Akses tidak membuka jalan pintas.
 */
export function wajibPengajuan(pengguna: Pick<PenggunaSesi, "peran">): boolean {
  return !peranTertinggi(pengguna.peran);
}

type IsiRingkasan = { jenis: JenisPengajuanPerubahan; sasaran: string; tahun: number | null; nilaiLama: Desimal | null; nilaiBaru: Desimal | null; teksLama?: string | null; teksBaru?: string | null };

/** Ringkasan satu baris untuk log, notifikasi, dan daftar: nilai lama dan baru selalu disebut. */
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

/** Ringkasan dari basis data (BERKAS.ringkas). */
export async function ringkasPengajuanPerubahan(tx: Tx, id: string): Promise<string> {
  const p = await tx.pengajuanPerubahan.findUniqueOrThrow({ where: { id }, select: { jenis: true, sasaran: true, tahun: true, nilaiLama: true, nilaiBaru: true, teksLama: true, teksBaru: true } });
  return ringkasanPengajuan(p);
}

/**
 * Penjaga tambahan saat menyetujui (BERKAS.pastikanBolehSetujui): hanya Pemilik/Superadmin, walau hak
 * perubahan-owner.setujui sudah dikunci di HAK_TERTINGGI_SAJA. Tutup dan buka buku menulis jurnal semua perusahaan,
 * jadi penyetujunya juga wajib berakses ke semua perusahaan (sama dengan aksi langsungnya).
 */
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

/**
 * Menerapkan pengajuan yang disetujui (BERKAS.posting), di transaksi yang sama dengan perubahan statusnya.
 * Harga Minimum: barang dikunci, lalu nilainya dibandingkan dengan nilai saat diajukan. Bila sudah berubah (diubah
 * Pemilik langsung, atau pengajuan lain disetujui lebih dulu), persetujuan ditolak supaya potret usang tidak menimpa
 * nilai terbaru; Pemilik menolak pengajuan itu dan pengaju mengajukan ulang. Tutup dan buka buku: pemeriksaan yang sama
 * dengan aksi langsung diulang, lalu inti tutupBukuInti dijalankan atas nama penyetuju.
 */
export async function terapkanPengajuanPerubahan(tx: Tx, id: string, penyetuju: PenggunaSesi): Promise<void> {
  const p = await tx.pengajuanPerubahan.findUniqueOrThrow({ where: { id }, include: { diajukanOleh: { select: { nama: true } } } });
  if (jenisItemBiaya(p.jenis)) return terapkanPengajuanItemBiaya(tx, { ...p, jenis: p.jenis }, penyetuju);
  if (p.jenis === "HARGA_MINIMUM") {
    if (!p.barangId) throw new Error(`Barang ${p.sasaran} sudah dihapus; tolak pengajuan ${p.nomor}`);
    // urutan kunci sama dengan ubah barang di data induk dan katalog: kunci katalog dulu, baru baris barang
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

/**
 * Efek penolakan (BERKAS.setelahTolak): item Katalog Biaya baru yang ditolak ditandai DITOLAK, dan tanda harga 0 item
 * itu ikut ditutup. Jenis lain tanpa efek.
 */
export async function tolakPengajuanPerubahan(tx: Tx, id: string): Promise<void> {
  const p = await tx.pengajuanPerubahan.findUnique({ where: { id }, select: { jenis: true, itemBiayaId: true } });
  if (p?.jenis === "ITEM_BIAYA_BARU") {
    await tandaiItemBaruDitolak(tx, p.itemBiayaId);
    if (p.itemBiayaId) await sinkronTandaHargaNol(tx, p.itemBiayaId);
  }
}
