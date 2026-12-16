"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { wajibHakAksi } from "@/lib/otentikasi";
import { catatAktivitas } from "@/lib/log";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";
import { hakDataInduk, hanyaTambahBarang } from "@/lib/hakAkses";
import { kunciKatalog, PANJANG_NAMA_KATEGORI, teksKatalog } from "@/lib/katalog";

/*
 * Kategori Barang & Jasa (halaman /data-induk/kelompok-barang, Figma 18:3). Barang dan jasa sudah memakai satu model
 * KelompokBarang, jadi daftar gabungan tidak butuh migrasi. Aturan tingkatnya sama dengan katalog harga: induk harus
 * kategori tingkat atas.
 */

const HAK = hakDataInduk("kelompok-barang").tulis;
const JENIS_LOG = "Kategori Barang";
const PESAN_TIDAK_ADA = "Kategori tidak ditemukan";
const PESAN_GABUNG_DITOLAK = "Peran ini tidak bisa menggabung kategori karena barang di dalamnya ikut dipindah. Gabung dilakukan Pemilik atau Superadmin.";

function revalidasi() {
  revalidatePath("/data-induk/kelompok-barang");
  revalidatePath("/data-induk/barang");
  revalidatePath("/penjualan/katalog");
}

/** Tambah kategori: nama wajib, induk opsional (tingkat atas saja), status Aktif atau Nonaktif. */
export async function tambahKategoriBarang(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi(HAK);
  const nama = teksKatalog(dataFormulir.get("nama"), "Nama kategori", PANJANG_NAMA_KATEGORI, true)!;
  const indukId = teksKatalog(dataFormulir.get("indukId"), "Kategori induk", 40);
  const aktif = String(dataFormulir.get("aktif") ?? "1") !== "0";
  await db.$transaction(async (tx) => {
    await kunciKatalog(tx);
    if (indukId) {
      const induk = await tx.kelompokBarang.findUnique({ where: { id: indukId }, select: { indukId: true } });
      if (!induk) throw new Error("Kategori induk tidak ditemukan");
      if (induk.indukId) throw new Error("Subkategori tidak bisa punya subkategori lagi; pilih kategori tingkat atas sebagai induk");
    }
    const kembar = await tx.kelompokBarang.findFirst({ where: { indukId, nama: { equals: nama, mode: "insensitive" } }, select: { id: true } });
    if (kembar) throw new Error(`Kategori ${nama} sudah ada di tingkat ini`);
    const maks = await tx.kelompokBarang.aggregate({ where: { indukId }, _max: { urutan: true } });
    const k = await tx.kelompokBarang.create({ data: { nama, indukId, aktif, urutan: (maks._max.urutan ?? 0) + 1 } });
    await catatAktivitas(tx, pengguna, { aksi: "BUAT", modul: "penjualan", jenis: JENIS_LOG, nomor: nama, keterangan: `Kategori ${nama} ditambahkan${aktif ? "" : " (nonaktif)"}`, entitasId: k.id });
  });
  revalidasi();
}

/** Aktifkan atau nonaktifkan kategori. Barang di dalamnya tidak diubah. */
export async function aturAktifKategoriBarang(id: string, aktif: boolean) {
  const pengguna = await wajibHakAksi(HAK);
  await db.$transaction(async (tx) => {
    const k = await tx.kelompokBarang.findUnique({ where: { id: String(id ?? "") }, select: { id: true, nama: true, aktif: true } });
    if (!k) throw new Error(PESAN_TIDAK_ADA);
    if (k.aktif === aktif) return;
    await tx.kelompokBarang.update({ where: { id: k.id }, data: { aktif } });
    await catatAktivitas(tx, pengguna, { aksi: aktif ? "AKTIFKAN" : "NONAKTIFKAN", modul: "penjualan", jenis: JENIS_LOG, nomor: k.nama, keterangan: `Kategori ${k.nama} ${aktif ? "diaktifkan" : "dinonaktifkan"}`, entitasId: k.id });
  });
  revalidasi();
}

/**
 * Gabung kategori `id` ke kategori tujuan: semua barang, jasa, dan subkategorinya pindah ke tujuan, lalu kategori asal
 * dihapus. Karena barang ikut diubah, peran yang hanya menambah barang (Gudang) ditolak.
 */
export async function gabungKategoriBarang(id: string, dataFormulir: FormData) {
  const pengguna = await wajibHakAksi(HAK);
  if (hanyaTambahBarang(pengguna)) throw new Error(PESAN_GABUNG_DITOLAK);
  const tujuanId = String(dataFormulir.get("tujuanId") ?? "").trim();
  if (!tujuanId) throw new Error("Pilih kategori tujuan");
  if (tujuanId === id) throw new Error("Kategori tidak bisa digabung ke dirinya sendiri");
  await db.$transaction(async (tx) => {
    await kunciKatalog(tx);
    const [asal, tujuan] = await Promise.all([
      tx.kelompokBarang.findUnique({ where: { id }, select: { id: true, nama: true, anak: { select: { id: true } } } }),
      tx.kelompokBarang.findUnique({ where: { id: tujuanId }, select: { id: true, nama: true, indukId: true } }),
    ]);
    if (!asal) throw new Error(PESAN_TIDAK_ADA);
    if (!tujuan) throw new Error("Kategori tujuan tidak ditemukan");
    if (asal.anak.some((a) => a.id === tujuan.id)) throw new Error(`${tujuan.nama} adalah subkategori ${asal.nama}; pilih kategori di luar ${asal.nama}`);
    if (asal.anak.length > 0 && tujuan.indukId) throw new Error(`${asal.nama} punya subkategori, jadi hanya bisa digabung ke kategori tingkat atas`);
    const barang = await tx.barang.updateMany({ where: { kelompokId: asal.id }, data: { kelompokId: tujuan.id } });
    const anak = await tx.kelompokBarang.updateMany({ where: { indukId: asal.id }, data: { indukId: tujuan.id } });
    await tx.kelompokBarang.delete({ where: { id: asal.id } });
    await catatAktivitas(tx, pengguna, {
      aksi: "GABUNG",
      modul: "penjualan",
      jenis: JENIS_LOG,
      nomor: asal.nama,
      keterangan: `Kategori ${asal.nama} digabung ke ${tujuan.nama}: ${barang.count} barang atau jasa dan ${anak.count} subkategori dipindah`,
      entitasId: tujuan.id,
      meta: { asalId: asal.id, tujuanId: tujuan.id, barang: barang.count, subkategori: anak.count },
    });
  });
  revalidasi();
}

export async function tambahKategoriBarangFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => tambahKategoriBarang(dataFormulir));
}
export async function gabungKategoriBarangFormulir(id: string, _sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => gabungKategoriBarang(id, dataFormulir));
}
export async function aturAktifKategoriBarangFormulir(id: string, aktif: boolean) {
  return jalankanFormulir(() => aturAktifKategoriBarang(id, aktif));
}
