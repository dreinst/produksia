"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { wajibHakAksi } from "@/lib/otentikasi";
import { peranTertinggi, type PenggunaSesi } from "@/lib/hakAkses";
import { catatAktivitas } from "@/lib/log";
import { jalankanFormulir, kodeSqlState, type StatusFormulir } from "@/lib/statusFormulir";
import { buatPengajuanPerubahan } from "@/lib/ajukanPerubahan";
import { JENIS_PENGAJUAN_ITEM_BIAYA, wajibPengajuan } from "@/lib/pengajuanPerubahan";
import {
  JENIS_LOG_KATALOG_BIAYA,
  LABEL_STATUS_ITEM,
  PANJANG_CATATAN_ITEM,
  bacaHargaItem,
  bacaNamaItem,
  bacaSatuanItem,
  catatRiwayatHargaItem,
  kunciItemBiaya,
  kunciNamaItem,
  pastikanTanpaPengajuanHarga,
  sasaranItem,
  sinkronTandaHargaNol,
  teksAktif,
} from "@/lib/katalogBiaya";
import { D, format } from "@/lib/uang";
import type { Prisma } from "@/prisma-klien/client";

/*
 * Aksi Katalog Biaya (src/lib/katalogBiaya.ts), dipakai halaman /data-induk/katalog-biaya. Semua butuh hak
 * katalog-biaya.kelola. Pemilik dan Superadmin (peran tertinggi) menambah item terverifikasi, mengubah harga, nama,
 * satuan, dan status aktif langsung; peran lain menambah item yang menunggu verifikasi, dan mengajukan harga, nama,
 * satuan, dan status aktif baru ke Pemilik (satu pengajuan per jenis per item). Kategori dan catatan berlaku langsung
 * untuk semua pemegang hak; hapus dan verifikasi khusus Pemilik/Superadmin. Log memakai modul anggaran-proyek (katalog
 * dipakai anggaran proyek, dan pemegang hak lihat anggaran yang melihat halamannya).
 */

type Tx = Prisma.TransactionClient;
const MODUL = "anggaran-proyek" as const;
const JALUR = "/data-induk/katalog-biaya";

function revalidasi() {
  revalidatePath(JALUR);
  revalidatePath("/persetujuan");
}

const teks = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v.trim() : "";
};

function bacaCatatan(fd: FormData): string | null {
  const c = teks(fd, "catatan");
  if ([...c].length > PANJANG_CATATAN_ITEM) throw new Error(`Catatan maksimal ${PANJANG_CATATAN_ITEM} karakter`);
  return c || null;
}

/** Kategori terpilih (kotak centang name="kategoriId"), minimal satu, semuanya harus ada. */
async function bacaKategori(klien: Tx, fd: FormData): Promise<{ id: string; nama: string }[]> {
  const ids = [...new Set(fd.getAll("kategoriId").map(String).filter(Boolean))];
  if (ids.length === 0) throw new Error("Pilih minimal satu kategori");
  const ada = await klien.kategoriAnggaran.findMany({ where: { id: { in: ids } }, select: { id: true, nama: true }, orderBy: [{ urutan: "asc" }, { nama: "asc" }] });
  if (ada.length !== ids.length) throw new Error("Ada kategori yang sudah dihapus. Muat ulang halaman");
  return ada;
}

function pastikanPeranTertinggi(pengguna: PenggunaSesi, aksi: string) {
  if (!peranTertinggi(pengguna.peran)) throw new Error(`${aksi} hanya bisa dilakukan Pemilik atau Superadmin`);
}

/** Galat unik namaKunci item (dua tambah serentak dengan nama sama). */
function namaBentrok(e: unknown): boolean {
  const g = e as { code?: unknown; meta?: unknown } | null;
  return g?.code === "P2002" || kodeSqlState(g ?? {}) === "23505";
}

async function pastikanNamaBebas(klien: Tx | typeof db, nama: string, kecualiId?: string) {
  const ada = await klien.itemBiaya.findUnique({ where: { namaKunci: kunciNamaItem(nama) }, select: { id: true, nama: true, status: true } });
  if (ada && ada.id !== kecualiId) {
    throw new Error(`Item ${ada.nama} sudah ada di Katalog Biaya (${LABEL_STATUS_ITEM[ada.status].toLowerCase()})`);
  }
}

async function pengajuanMenunggu(tx: Tx, itemBiayaId: string) {
  return tx.pengajuanPerubahan.findFirst({ where: { itemBiayaId, statusPersetujuan: "MENUNGGU", jenis: { in: [...JENIS_PENGAJUAN_ITEM_BIAYA] } }, select: { nomor: true } });
}

async function log(tx: Tx, pengguna: PenggunaSesi, aksi: string, item: { id: string; nama: string }, keterangan: string, meta?: Prisma.InputJsonValue) {
  await catatAktivitas(tx, pengguna, { aksi, jenis: JENIS_LOG_KATALOG_BIAYA, nomor: item.nama, keterangan, modul: MODUL, entitasId: item.id, meta });
}

// ---------- Tambah item ----------

/**
 * Item baru. Pemilik/Superadmin: langsung terverifikasi dan harga pertamanya tercatat di riwayat. Peran lain: item
 * MENUNGGU (belum muncul di pilihan baris anggaran) dan pengajuan ITEM_BIAYA_BARU dikirim ke Pemilik.
 */
export async function tambahItemBiaya(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("katalog-biaya.kelola");
  const nama = bacaNamaItem(dataFormulir.get("nama"));
  const satuan = bacaSatuanItem(dataFormulir.get("satuan"));
  const harga = bacaHargaItem(dataFormulir.get("harga"));
  const catatan = bacaCatatan(dataFormulir);
  const langsung = !wajibPengajuan(pengguna);
  await pastikanNamaBebas(db, nama);
  try {
    await db.$transaction(async (tx) => {
      const kategori = await bacaKategori(tx, dataFormulir);
      const item = await tx.itemBiaya.create({
        data: {
          nama,
          namaKunci: kunciNamaItem(nama),
          satuan,
          harga,
          catatan,
          status: langsung ? "TERVERIFIKASI" : "MENUNGGU",
          dibuatOlehId: pengguna.id === "skrip-uji" ? null : pengguna.id,
          dibuatOleh: pengguna.nama,
          kategori: { createMany: { data: kategori.map((k) => ({ kategoriId: k.id })) } },
        },
        select: { id: true, nama: true, satuan: true },
      });
      const ket = `Item ${sasaranItem(item)} Rp ${format(harga)} di ${kategori.map((k) => k.nama).join(", ")}`;
      if (langsung) {
        await catatRiwayatHargaItem(tx, pengguna, { itemBiayaId: item.id, hargaLama: null, hargaBaru: harga, keterangan: "Harga pertama, item ditambahkan" });
        await log(tx, pengguna, "BUAT", item, `${ket} ditambahkan`, { harga: harga.toFixed(2) });
      } else {
        await log(tx, pengguna, "BUAT", item, `${ket} ditambahkan, menunggu verifikasi Pemilik`, { harga: harga.toFixed(2) });
        await buatPengajuanPerubahan(tx, pengguna, { jenis: "ITEM_BIAYA_BARU", item, nilaiBaru: harga });
      }
      await sinkronTandaHargaNol(tx, item.id);
    });
  } catch (e) {
    if (namaBentrok(e)) throw new Error(`Item ${nama} sudah ada di Katalog Biaya`);
    throw e;
  }
  revalidasi();
}

export async function tambahItemBiayaFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => tambahItemBiaya(dataFormulir));
}

// ---------- Ubah harga (langsung atau pengajuan) ----------

/**
 * Harga baru item terverifikasi. Pemilik/Superadmin: berlaku langsung dan tercatat di riwayat dan log. Peran lain:
 * pengajuan HARGA_ITEM_BIAYA dengan nilai lama dan baru, satu pengajuan menunggu per item. `hargaDilihat` = harga yang
 * tampil saat formulir dibuka; bila sudah berubah, pengguna diminta memuat ulang supaya tidak mengajukan dari potret usang.
 */
export async function ubahHargaItemBiaya(id: string, dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("katalog-biaya.kelola");
  const hargaBaru = bacaHargaItem(dataFormulir.get("harga"), "Harga baru");
  const dilihatMentah = teks(dataFormulir, "hargaDilihat");
  const hargaDilihat = dilihatMentah ? bacaHargaItem(dilihatMentah) : null;
  const keterangan = bacaCatatan(dataFormulir);
  await db.$transaction(async (tx) => {
    const item = await kunciItemBiaya(tx, String(id ?? ""));
    if (!item) throw new Error("Item tidak ditemukan (mungkin sudah dihapus)");
    if (item.status !== "TERVERIFIKASI") throw new Error(`Item ${item.nama} belum terverifikasi. Harganya ikut diputuskan saat Pemilik memverifikasi item ini`);
    if (hargaDilihat && !hargaDilihat.eq(item.harga)) {
      throw new Error(`Harga ${item.nama} sudah berubah menjadi Rp ${format(item.harga)} sejak halaman dibuka. Muat ulang halaman lalu periksa lagi`);
    }
    if (hargaBaru.eq(item.harga)) throw new Error(`Harga baru sama dengan harga sekarang (Rp ${format(item.harga)})`);
    if (wajibPengajuan(pengguna)) {
      const satuanMenunggu = await tx.pengajuanPerubahan.findFirst({ where: { itemBiayaId: item.id, jenis: "SATUAN_ITEM_BIAYA", statusPersetujuan: "MENUNGGU" }, select: { nomor: true } });
      if (satuanMenunggu) throw new Error(`Item ${item.nama} masih punya pengajuan satuan ${satuanMenunggu.nomor}. Tunggu keputusan Pemilik dulu, karena harga mengikuti satuan`);
      await buatPengajuanPerubahan(tx, pengguna, { jenis: "HARGA_ITEM_BIAYA", item, nilaiLama: item.harga, nilaiBaru: hargaBaru });
      return;
    }
    await tx.itemBiaya.update({ where: { id: item.id }, data: { harga: hargaBaru } });
    await sinkronTandaHargaNol(tx, item.id);
    await catatRiwayatHargaItem(tx, pengguna, { itemBiayaId: item.id, hargaLama: item.harga, hargaBaru, keterangan: keterangan ? `Diubah langsung: ${keterangan}` : "Diubah langsung" });
    await log(tx, pengguna, "UBAH", item, `Harga ${sasaranItem(item)}: Rp ${format(item.harga)} menjadi Rp ${format(hargaBaru)} (langsung)`, {
      harga: { dari: item.harga.toFixed(2), ke: hargaBaru.toFixed(2) },
    });
  });
  revalidasi();
}

export async function ubahHargaItemBiayaFormulir(id: string, _sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => ubahHargaItemBiaya(id, dataFormulir));
}

// ---------- Ubah rincian item ----------

/**
 * Rincian item selain harga. Semua pemegang hak mengubah kategori dan catatan langsung. Nama, satuan, dan status aktif:
 * Pemilik/Superadmin langsung; peran lain lewat pengajuan ke Pemilik, satu per bidang yang berubah (nama dan satuan ikut
 * menentukan arti harga, jadi diperlakukan seperti harganya). Isian tersembunyi namaDilihat, satuanDilihat, dan
 * aktifDilihat memuat nilai saat formulir dibuka; bila sudah berubah, pengguna diminta memuat ulang supaya formulir
 * usang tidak mengembalikan nilai lama. Harga tidak diubah di sini.
 */
export async function ubahItemBiaya(id: string, dataFormulir: FormData): Promise<void> {
  const pengguna = await wajibHakAksi("katalog-biaya.kelola");
  const langsung = !wajibPengajuan(pengguna);
  const catatan = bacaCatatan(dataFormulir);
  const namaBaru = bacaNamaItem(dataFormulir.get("nama"));
  const satuanBaru = bacaSatuanItem(dataFormulir.get("satuan"));
  const aktifBaru = dataFormulir.get("aktif") === "on";
  const dilihat = { nama: teks(dataFormulir, "namaDilihat"), satuan: teks(dataFormulir, "satuanDilihat"), aktif: teks(dataFormulir, "aktifDilihat") };
  try {
    await db.$transaction(async (tx) => {
      const item = await kunciItemBiaya(tx, String(id ?? ""));
      if (!item) throw new Error("Item tidak ditemukan (mungkin sudah dihapus)");
      if ((dilihat.nama && dilihat.nama !== item.nama) || (dilihat.satuan && dilihat.satuan !== item.satuan) || (dilihat.aktif && dilihat.aktif !== teksAktif(item.aktif))) {
        throw new Error(`Item ${item.nama} sudah diubah orang lain sejak halaman dibuka. Muat ulang halaman lalu periksa lagi`);
      }
      const kategori = await bacaKategori(tx, dataFormulir);
      const sekarang = await tx.itemBiaya.findUniqueOrThrow({ where: { id: item.id }, select: { catatan: true, kategori: { select: { kategoriId: true } } } });
      const ubahNama = namaBaru !== item.nama;
      const ubahSatuan = satuanBaru !== item.satuan;
      const ubahAktif = aktifBaru !== item.aktif;
      if (ubahNama && kunciNamaItem(namaBaru) !== kunciNamaItem(item.nama)) await pastikanNamaBebas(tx, namaBaru, item.id);
      // satuan baru mengubah arti harga; pengajuan harga yang menunggu dibuat untuk satuan lama
      if (ubahSatuan) await pastikanTanpaPengajuanHarga(tx, item, "mengganti satuan");

      const perubahan: string[] = [];
      const data: Prisma.ItemBiayaUpdateInput = { catatan };
      if (langsung) {
        if (ubahNama) {
          Object.assign(data, { nama: namaBaru, namaKunci: kunciNamaItem(namaBaru) });
          perubahan.push(`nama ${item.nama} menjadi ${namaBaru}`);
        }
        if (ubahSatuan) {
          data.satuan = satuanBaru;
          perubahan.push(`satuan ${item.satuan} menjadi ${satuanBaru}`);
        }
        if (ubahAktif) {
          data.aktif = aktifBaru;
          perubahan.push(aktifBaru ? "diaktifkan" : "dinonaktifkan");
        }
      } else if (ubahNama || ubahSatuan || ubahAktif) {
        if (item.status !== "TERVERIFIKASI") {
          throw new Error(`Item ${item.nama} belum terverifikasi. Nama, satuan, dan status aktifnya ikut diputuskan saat Pemilik memverifikasi item ini`);
        }
        if (ubahNama) {
          await buatPengajuanPerubahan(tx, pengguna, { jenis: "NAMA_ITEM_BIAYA", item, teksLama: item.nama, teksBaru: namaBaru });
        }
        if (ubahSatuan) {
          await buatPengajuanPerubahan(tx, pengguna, { jenis: "SATUAN_ITEM_BIAYA", item, teksLama: item.satuan, teksBaru: satuanBaru });
        }
        if (ubahAktif) {
          await buatPengajuanPerubahan(tx, pengguna, { jenis: "AKTIF_ITEM_BIAYA", item, teksLama: teksAktif(item.aktif), teksBaru: teksAktif(aktifBaru) });
        }
      }
      const lamaKat = new Set(sekarang.kategori.map((k) => k.kategoriId));
      const baruKat = new Set(kategori.map((k) => k.id));
      const kategoriBerubah = lamaKat.size !== baruKat.size || [...baruKat].some((k) => !lamaKat.has(k));
      if (kategoriBerubah) {
        await tx.kategoriItemBiaya.deleteMany({ where: { itemBiayaId: item.id, kategoriId: { notIn: [...baruKat] } } });
        await tx.kategoriItemBiaya.createMany({ data: kategori.map((k) => ({ kategoriId: k.id, itemBiayaId: item.id })), skipDuplicates: true });
        perubahan.push(`kategori menjadi ${kategori.map((k) => k.nama).join(", ")}`);
      }
      if ((sekarang.catatan ?? null) !== catatan) perubahan.push("catatan diubah");
      if (perubahan.length === 0) return;
      const namaAkhir = langsung && ubahNama ? namaBaru : item.nama;
      await tx.itemBiaya.update({ where: { id: item.id }, data });
      await log(tx, pengguna, "UBAH", { id: item.id, nama: namaAkhir }, `Item ${item.nama}: ${perubahan.join("; ")}`);
      if (langsung && ubahNama) await sinkronTandaHargaNol(tx, item.id);
    });
  } catch (e) {
    if (namaBentrok(e)) throw new Error(`Item ${namaBaru} sudah ada di Katalog Biaya`);
    throw e;
  }
  revalidasi();
}

export async function ubahItemBiayaFormulir(id: string, _sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => ubahItemBiaya(id, dataFormulir));
}

// ---------- Verifikasi dan hapus (Pemilik/Superadmin) ----------

/**
 * Verifikasi langsung oleh Pemilik/Superadmin untuk item yang menunggu tanpa pengajuan (item impor yang perlu dicek)
 * atau item yang pengajuannya sudah ditolak. Item dengan pengajuan menunggu diputuskan dari halaman Persetujuan.
 */
export async function verifikasiItemBiaya(id: string) {
  const pengguna = await wajibHakAksi("katalog-biaya.kelola");
  pastikanPeranTertinggi(pengguna, "Verifikasi item Katalog Biaya");
  await db.$transaction(async (tx) => {
    const item = await kunciItemBiaya(tx, String(id ?? ""));
    if (!item) throw new Error("Item tidak ditemukan (mungkin sudah dihapus)");
    if (item.status === "TERVERIFIKASI") throw new Error(`Item ${item.nama} sudah terverifikasi`);
    const aju = await pengajuanMenunggu(tx, item.id);
    if (aju) throw new Error(`Item ${item.nama} punya pengajuan ${aju.nomor}. Setujui atau tolak dari halaman Persetujuan`);
    await tx.itemBiaya.update({ where: { id: item.id }, data: { status: "TERVERIFIKASI" } });
    await catatRiwayatHargaItem(tx, pengguna, { itemBiayaId: item.id, hargaLama: null, hargaBaru: item.harga, keterangan: "Item diverifikasi langsung" });
    await log(tx, pengguna, "SETUJUI", item, `Item ${sasaranItem(item)} Rp ${format(item.harga)} diverifikasi langsung`);
    await sinkronTandaHargaNol(tx, item.id);
  });
  revalidasi();
}

export async function verifikasiItemBiayaFormulir(id: string): Promise<StatusFormulir> {
  return jalankanFormulir(() => verifikasiItemBiaya(id));
}

/** Hapus item yang belum pernah dipakai baris anggaran (yang sudah dipakai cukup dinonaktifkan). */
export async function hapusItemBiaya(id: string) {
  const pengguna = await wajibHakAksi("katalog-biaya.kelola");
  pastikanPeranTertinggi(pengguna, "Menghapus item Katalog Biaya");
  await db.$transaction(async (tx) => {
    const item = await kunciItemBiaya(tx, String(id ?? ""));
    if (!item) throw new Error("Item tidak ditemukan (mungkin sudah dihapus)");
    const dipakai = await tx.barisAnggaranProyek.count({ where: { itemBiayaId: item.id } });
    if (dipakai > 0) throw new Error(`Item ${item.nama} sudah dipakai ${dipakai} baris anggaran. Nonaktifkan saja supaya tidak muncul di pilihan baru`);
    const aju = await pengajuanMenunggu(tx, item.id);
    if (aju) throw new Error(`Item ${item.nama} punya pengajuan ${aju.nomor} yang menunggu. Tolak pengajuan itu dulu`);
    await tx.itemBiaya.delete({ where: { id: item.id } });
    await sinkronTandaHargaNol(tx, item.id);
    await log(tx, pengguna, "HAPUS", item, `Item ${sasaranItem(item)} Rp ${format(D(item.harga))} dihapus dari Katalog Biaya`);
  });
  revalidasi();
}

export async function hapusItemBiayaFormulir(id: string): Promise<StatusFormulir> {
  return jalankanFormulir(() => hapusItemBiaya(id));
}
