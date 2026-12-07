"use server";

import { wajibHakAksi } from "@/lib/otentikasi";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";
import { aksesSemuaPerusahaan, idPerusahaanTerakses } from "@/lib/perusahaan";
import { idPenggunaTersimpan } from "@/lib/persetujuan";
import type { PenggunaSesi } from "@/lib/hakAkses";
import { wajibPengajuan } from "@/lib/pengajuanPerubahan";
import { buatPengajuanPerubahan } from "@/lib/ajukanPerubahan";
import {
  OPSI_TRANSAKSI_TUTUP_BUKU,
  bukaKembaliTahunDalamTransaksi,
  periksaSiapBuka,
  periksaSiapTutup,
  tutupTahunDalamTransaksi,
  type PelakuTutupBuku,
} from "@/lib/tutupBukuInti";

const HALAMAN = "/buku-besar/tutup-buku";

function bacaTahun(dataFormulir: FormData): number {
  const tahun = Number(String(dataFormulir.get("tahun") ?? "").trim());
  if (!Number.isInteger(tahun) || tahun < 2000 || tahun > 2100) throw new Error("Tahun buku tidak valid");
  return tahun;
}

async function segarkan() {
  revalidatePath(HALAMAN);
  revalidatePath("/buku-besar/jurnal");
  revalidatePath("/buku-besar/neraca");
  revalidatePath("/buku-besar/neraca-saldo");
  revalidatePath("/", "layout");
}

/**
 * Tutup buku dan buka kembali menulis jurnal SEMUA perusahaan sekaligus, jadi hanya untuk pengguna yang punya akses ke
 * semua perusahaan (temuan tinjau T1 no. 1). Berlaku juga untuk yang mengajukannya.
 */
async function pastikanAksesSemua(): Promise<void> {
  const ids = await idPerusahaanTerakses();
  if (aksesSemuaPerusahaan(ids && new Set(ids), await db.perusahaan.findMany({ select: { id: true } }))) return;
  throw new Error("Tutup buku berlaku untuk semua perusahaan, jadi hanya bisa dijalankan pengguna yang punya akses ke semua perusahaan");
}

/** Pelaku langsung (Pemilik/Superadmin): pengaju sekaligus penyetuju, seperti dataLangsungDisetujui. */
function pelakuLangsung(pengguna: PenggunaSesi): PelakuTutupBuku {
  const id = idPenggunaTersimpan(pengguna);
  return { id, nama: pengguna.nama, diajukanOlehId: id, diajukanPada: new Date() };
}

/**
 * Selain Pemilik/Superadmin, tutup dan buka kembali tahun buku menjadi pengajuan ke Pemilik (keputusan pemilik sesudah
 * panduan Admin). Pemeriksaan yang sama dengan aksi langsung dijalankan lebih dulu supaya pengajuan yang pasti gagal
 * tidak terkirim, lalu diulang saat Pemilik menyetujui (src/lib/pengajuanPerubahan.ts).
 */
async function ajukan(pengguna: PenggunaSesi, jenis: "TUTUP_BUKU" | "BUKA_BUKU", tahun: number) {
  await db.$transaction((tx) => buatPengajuanPerubahan(tx, pengguna, { jenis, tahun }));
  revalidatePath(HALAMAN);
  revalidatePath("/persetujuan");
}

/**
 * Menutup tahun buku untuk SEMUA perusahaan sekaligus (inti di tutupTahunDalamTransaksi, src/lib/tutupBukuInti.ts).
 * Pemilik/Superadmin langsung; peran lain (Admin) mengirim pengajuan yang baru dijalankan saat Pemilik menyetujuinya.
 */
export async function tutupTahun(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("tutup-buku.buat");
  await pastikanAksesSemua();
  const tahun = bacaTahun(dataFormulir);
  const labaDitahan = await periksaSiapTutup(db, tahun);
  if (wajibPengajuan(pengguna)) return ajukan(pengguna, "TUTUP_BUKU", tahun);
  await db.$transaction((tx) => tutupTahunDalamTransaksi(tx, tahun, labaDitahan, pelakuLangsung(pengguna)), OPSI_TRANSAKSI_TUTUP_BUKU);
  await segarkan();
}

/**
 * Membuka kembali tahun yang sudah ditutup (inti di bukaKembaliTahunDalamTransaksi). Pemilik/Superadmin langsung;
 * peran lain mengirim pengajuan ke Pemilik.
 */
export async function bukaKembaliTahun(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("tutup-buku.buat");
  await pastikanAksesSemua();
  const tahun = bacaTahun(dataFormulir);
  await periksaSiapBuka(db, tahun);
  if (wajibPengajuan(pengguna)) return ajukan(pengguna, "BUKA_BUKU", tahun);
  await db.$transaction((tx) => bukaKembaliTahunDalamTransaksi(tx, tahun, pelakuLangsung(pengguna)), OPSI_TRANSAKSI_TUTUP_BUKU);
  await segarkan();
}

export async function tutupTahunFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => tutupTahun(dataFormulir));
}
export async function bukaKembaliTahunFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => bukaKembaliTahun(dataFormulir));
}
