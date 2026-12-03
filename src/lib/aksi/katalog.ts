"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { wajibHakAksi } from "@/lib/otentikasi";
import { catatAktivitas } from "@/lib/log";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";
import { D, bacaUang, uang, type Desimal } from "@/lib/uang";
import { KODE_BARANG_LAIN } from "@/lib/barangLainLain";
import { NILAI_BERSAMA, PERUSAHAAN_UTAMA, PESAN_DATA_TIDAK_ADA, pastikanAksesPerusahaan, pastikanPerusahaanAktif, pastikanTerakses } from "@/lib/perusahaan";
import {
  MAKS_KOMPONEN_PAKET,
  PANJANG_DESKRIPSI_ITEM,
  PANJANG_NAMA_ITEM,
  PANJANG_NAMA_KATEGORI,
  PANJANG_SATUAN,
  PANJANG_SUMBER,
  PANJANG_KETERANGAN_SUMBER,
  catatPerubahanHarga,
  hargaPaket,
  kodeKatalogBerikutnya,
  kunciKatalog,
  pastikanPaketAktifBersih,
  perbaruiPaketPemakai,
  teksKatalog,
} from "@/lib/katalog";

/*
 * Aksi katalog harga (hak `katalog.kelola`). Kategori = KelompokBarang dua tingkat, item = Barang. Penyusun dokumen
 * tidak memanggil aksi ini; mereka hanya memilih item di formulir penawaran dan pesanan.
 */

const HAK = "katalog.kelola" as const;
const HALAMAN = "/penjualan/katalog";
const BATAS_HARGA = uang("9999999999999999.99");

function revalidasi() {
  revalidatePath(HALAMAN);
  revalidatePath("/data-induk/barang");
  revalidatePath("/data-induk/kelompok-barang");
}

const PESAN_KATEGORI_TIDAK_ADA = "Kategori tidak ditemukan";

// ---------------------------------------------------------------- kategori

/** Tambah (id null) atau ubah kategori. Induk harus kategori tingkat atas; kategori yang punya anak tetap di atas. */
export async function simpanKategoriKatalog(id: string | null, dataFormulir: FormData) {
  const pengguna = await wajibHakAksi(HAK);
  const nama = teksKatalog(dataFormulir.get("nama"), "Nama kategori", PANJANG_NAMA_KATEGORI, true)!;
  const indukId = teksKatalog(dataFormulir.get("indukId"), "Induk", 40);
  await db.$transaction(async (tx) => {
    await kunciKatalog(tx);
    const lama = id ? await tx.kelompokBarang.findUnique({ where: { id }, select: { id: true, nama: true, indukId: true, _count: { select: { anak: true } } } }) : null;
    if (id && !lama) throw new Error(PESAN_KATEGORI_TIDAK_ADA);
    if (indukId) {
      if (indukId === id) throw new Error("Kategori tidak bisa menjadi induk dirinya sendiri");
      const induk = await tx.kelompokBarang.findUnique({ where: { id: indukId }, select: { indukId: true } });
      if (!induk) throw new Error("Kategori induk tidak ditemukan");
      if (induk.indukId) throw new Error("Subkategori tidak bisa punya subkategori lagi; pilih kategori tingkat atas sebagai induk");
      if (lama && lama._count.anak > 0) throw new Error(`Kategori ${lama.nama} punya subkategori, jadi tidak bisa dijadikan subkategori`);
    }
    const kembar = await tx.kelompokBarang.findFirst({ where: { indukId, nama: { equals: nama, mode: "insensitive" }, ...(id ? { NOT: { id } } : {}) }, select: { id: true } });
    if (kembar) throw new Error(`Kategori ${nama} sudah ada di tingkat ini`);
    if (lama) {
      const pindahInduk = (lama.indukId ?? null) !== indukId;
      const urutan = pindahInduk ? await urutanBerikutnyaKategori(tx, indukId) : undefined;
      await tx.kelompokBarang.update({ where: { id: lama.id }, data: { nama, indukId, ...(urutan !== undefined ? { urutan } : {}) } });
      await catatAktivitas(tx, pengguna, {
        aksi: "UBAH",
        jenis: "Kategori Katalog",
        nomor: nama,
        keterangan: lama.nama === nama ? `Kategori ${nama} diubah` : `Kategori ${lama.nama} diganti nama menjadi ${nama}`,
        modul: "penjualan",
        entitasId: lama.id,
      });
    } else {
      const k = await tx.kelompokBarang.create({ data: { nama, indukId, urutan: await urutanBerikutnyaKategori(tx, indukId) } });
      await catatAktivitas(tx, pengguna, { aksi: "BUAT", jenis: "Kategori Katalog", nomor: nama, keterangan: `Kategori ${nama} ditambahkan`, modul: "penjualan", entitasId: k.id });
    }
  });
  revalidasi();
}

type Tx = Parameters<Parameters<typeof db.$transaction>[0]>[0];

async function urutanBerikutnyaKategori(tx: Tx, indukId: string | null): Promise<number> {
  const a = await tx.kelompokBarang.aggregate({ where: { indukId }, _max: { urutan: true } });
  return (a._max.urutan ?? 0) + 1;
}
async function urutanBerikutnyaItem(tx: Tx, kelompokId: string | null): Promise<number> {
  const a = await tx.barang.aggregate({ where: { kelompokId }, _max: { urutan: true } });
  return (a._max.urutan ?? 0) + 1;
}

export async function simpanKategoriKatalogFormulir(id: string | null, _sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => simpanKategoriKatalog(id, dataFormulir));
}

/** Aktifkan atau nonaktifkan kategori. Item di dalamnya tidak diubah, tetapi tidak ditawarkan selama kategorinya nonaktif. */
export async function aturAktifKategoriKatalog(id: string, aktif: boolean) {
  const pengguna = await wajibHakAksi(HAK);
  await db.$transaction(async (tx) => {
    const k = await tx.kelompokBarang.findUnique({ where: { id: String(id ?? "") }, select: { id: true, nama: true, aktif: true } });
    if (!k) throw new Error(PESAN_KATEGORI_TIDAK_ADA);
    if (k.aktif === aktif) return;
    await tx.kelompokBarang.update({ where: { id: k.id }, data: { aktif } });
    await catatAktivitas(tx, pengguna, {
      aksi: aktif ? "AKTIFKAN" : "NONAKTIFKAN",
      jenis: "Kategori Katalog",
      nomor: k.nama,
      keterangan: `Kategori ${k.nama} ${aktif ? "diaktifkan" : "dinonaktifkan"}`,
      modul: "penjualan",
      entitasId: k.id,
    });
  });
  revalidasi();
}

export async function aturAktifKategoriKatalogFormulir(id: string, aktif: boolean): Promise<StatusFormulir> {
  return jalankanFormulir(() => aturAktifKategoriKatalog(id, aktif));
}

/**
 * Simpan urutan saudara: `ids` = semua kategori satu induk (atau semua item satu kategori) dalam urutan baru. Daftar
 * harus persis sama himpunannya dengan isi tingkat itu sekarang, supaya urutan dari layar basi ditolak.
 */
export async function urutkanKatalog(jenis: "kategori" | "item", wadahId: string | null, ids: string[]) {
  await wajibHakAksi(HAK);
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 1000 || ids.some((x) => typeof x !== "string")) throw new Error("Urutan tidak valid");
  if (new Set(ids).size !== ids.length) throw new Error("Urutan tidak valid");
  const wadah = wadahId || null;
  await db.$transaction(async (tx) => {
    await kunciKatalog(tx);
    if (jenis === "kategori") {
      const ada = await tx.kelompokBarang.findMany({ where: { indukId: wadah }, select: { id: true } });
      if (
        !samaHimpunan(
          ada.map((x) => x.id),
          ids,
        )
      )
        throw new Error("Daftar kategori sudah berubah. Muat ulang halaman lalu coba lagi.");
      for (const [i, id] of ids.entries()) await tx.kelompokBarang.update({ where: { id }, data: { urutan: i + 1 } });
    } else {
      const ada = await tx.barang.findMany({ where: { kelompokId: wadah, kode: { not: KODE_BARANG_LAIN } }, select: { id: true, perusahaanId: true } });
      // item perusahaan yang tidak boleh diakses tidak tampil, jadi urutannya dipertahankan di belakang
      const terlihat: string[] = [];
      for (const x of ada) if (await bolehUbahItem(x.perusahaanId)) terlihat.push(x.id);
      if (!samaHimpunan(terlihat, ids)) throw new Error("Daftar item sudah berubah. Muat ulang halaman lalu coba lagi.");
      for (const [i, id] of ids.entries()) await tx.barang.update({ where: { id }, data: { urutan: i + 1 } });
      const lain = ada.filter((x) => !terlihat.includes(x.id));
      for (const [i, x] of lain.entries()) await tx.barang.update({ where: { id: x.id }, data: { urutan: ids.length + i + 1 } });
    }
  });
  revalidasi();
}

export async function urutkanKatalogFormulir(jenis: "kategori" | "item", wadahId: string | null, ids: string[]): Promise<StatusFormulir> {
  return jalankanFormulir(() => urutkanKatalog(jenis, wadahId, ids));
}

function samaHimpunan(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  const s = new Set(a);
  return b.every((x) => s.has(x));
}

async function bolehUbahItem(perusahaanId: string | null): Promise<boolean> {
  try {
    await pastikanTerakses({ perusahaanId }, PESAN_DATA_TIDAK_ADA);
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------- item

type KomponenMasukan = { komponenId: string; jumlah: Desimal };

/** Isian `komponen` (JSON [{komponenId, jumlah}]) formulir item. Kosong = bukan paket. */
function bacaKomponen(raw: FormDataEntryValue | null): KomponenMasukan[] {
  if (raw === null || raw === "") return [];
  let larik: unknown;
  try {
    larik = JSON.parse(String(raw));
  } catch {
    throw new Error("Isian komponen paket tidak valid");
  }
  if (!Array.isArray(larik)) throw new Error("Isian komponen paket tidak valid");
  const hasil: KomponenMasukan[] = [];
  for (const [i, x] of larik.entries()) {
    const o = (x ?? {}) as Record<string, unknown>;
    const komponenId = typeof o.komponenId === "string" ? o.komponenId.trim() : "";
    if (!komponenId) continue;
    const jumlah = uang(typeof o.jumlah === "string" || typeof o.jumlah === "number" ? o.jumlah : 1);
    if (!jumlah.isPositive() || jumlah.isZero()) throw new Error(`Jumlah komponen ke-${i + 1} harus lebih dari 0`);
    if (jumlah.gt(1_000_000)) throw new Error(`Jumlah komponen ke-${i + 1} terlalu besar`);
    if (hasil.some((h) => h.komponenId === komponenId)) throw new Error("Satu item hanya boleh muncul sekali di komponen paket");
    hasil.push({ komponenId, jumlah });
  }
  if (hasil.length > MAKS_KOMPONEN_PAKET) throw new Error(`Komponen paket maksimal ${MAKS_KOMPONEN_PAKET}`);
  return hasil;
}

/**
 * Tambah (id null) atau ubah item katalog. Item baru berjenis JASA dengan kode KTL berikutnya; pemiliknya dipilih di
 * formulir (bawaan perusahaan utama) dan tidak bisa diganti di sini sesudahnya. Harga paket dihitung dari komponen.
 * Perubahan harga dicatat di RiwayatHargaBarang dan log, lalu paket yang memakai item ini dihitung ulang.
 * Dokumen yang sudah tersimpan tidak disentuh.
 */
export async function simpanItemKatalog(id: string | null, dataFormulir: FormData): Promise<string> {
  const pengguna = await wajibHakAksi(HAK);
  const nama = teksKatalog(dataFormulir.get("nama"), "Nama item", PANJANG_NAMA_ITEM, true)!;
  const deskripsi = teksPanjang(dataFormulir.get("deskripsi"), "Deskripsi", PANJANG_DESKRIPSI_ITEM);
  const satuan = teksKatalog(dataFormulir.get("satuan"), "Satuan", PANJANG_SATUAN, true)!;
  const satuanDurasi = teksKatalog(dataFormulir.get("satuanDurasi"), "Satuan durasi", PANJANG_SATUAN);
  const sumber = teksKatalog(dataFormulir.get("sumber"), "Sumber", PANJANG_SUMBER);
  const keteranganSumber = teksPanjang(dataFormulir.get("keteranganSumber"), "Keterangan sumber", PANJANG_KETERANGAN_SUMBER);
  // titipan klien (hadiah uang, voucher, honor juri) bukan produk DPRO: disimpan untuk catatan, tidak ditawarkan
  const titipanKlien = dataFormulir.get("titipanKlien") === "on";
  const kelompokId = teksKatalog(dataFormulir.get("kelompokId"), "Kategori", 40);
  const belumDitetapkanIsian = dataFormulir.get("hargaBelumDitetapkan") === "on";
  const komponen = bacaKomponen(dataFormulir.get("komponen"));
  const hargaIsian = komponen.length ? null : bacaUang(dataFormulir.get("hargaJual") || "0", "Harga satuan", { allowZero: true });
  if (hargaIsian?.gt(BATAS_HARGA)) throw new Error("Harga satuan terlalu besar");

  const hasilId = await db.$transaction(async (tx) => {
    await kunciKatalog(tx);
    const lama = id
      ? await tx.barang.findUnique({
          where: { id },
          select: { id: true, kode: true, nama: true, perusahaanId: true, hargaJual: true, kelompokId: true, _count: { select: { dipakaiPaket: true } } },
        })
      : null;
    if (id) await pastikanTerakses(lama, PESAN_DATA_TIDAK_ADA);
    if (lama?.kode === KODE_BARANG_LAIN) throw new Error("Barang sistem item bebas tidak dikelola di katalog");
    let perusahaanId: string | null;
    if (lama) perusahaanId = lama.perusahaanId;
    else {
      const p = String(dataFormulir.get("perusahaanId") ?? PERUSAHAAN_UTAMA).trim() || PERUSAHAAN_UTAMA;
      perusahaanId = p === NILAI_BERSAMA ? null : p;
      if (perusahaanId) {
        if (!(await tx.perusahaan.findUnique({ where: { id: perusahaanId }, select: { id: true } }))) throw new Error("Perusahaan tidak ditemukan");
        await pastikanPerusahaanAktif(tx, perusahaanId);
        await pastikanAksesPerusahaan(pengguna, perusahaanId, tx);
      }
    }
    if (kelompokId && !(await tx.kelompokBarang.findUnique({ where: { id: kelompokId }, select: { id: true } }))) throw new Error(PESAN_KATEGORI_TIDAK_ADA);

    // komponen: ada, bukan diri sendiri, bukan paket, milik perusahaan yang sama atau bersama; item yang sudah jadi
    // komponen paket lain tidak boleh menjadi paket (satu tingkat)
    let hargaKomponen: { harga: Desimal; jumlah: Desimal; belum: boolean }[] = [];
    if (komponen.length) {
      if (lama && lama._count.dipakaiPaket > 0) throw new Error(`${lama.nama} sudah menjadi komponen paket lain, jadi tidak bisa berisi komponen`);
      const daftar = await tx.barang.findMany({
        where: { id: { in: komponen.map((k) => k.komponenId) } },
        select: { id: true, nama: true, kode: true, perusahaanId: true, hargaJual: true, hargaBelumDitetapkan: true, _count: { select: { komponenPaket: true } } },
      });
      const perId = new Map(daftar.map((b) => [b.id, b]));
      hargaKomponen = komponen.map((k) => {
        const b = perId.get(k.komponenId);
        if (!b || b.kode === KODE_BARANG_LAIN) throw new Error("Komponen paket tidak ditemukan");
        if (lama && b.id === lama.id) throw new Error("Paket tidak bisa memuat dirinya sendiri");
        if (b._count.komponenPaket > 0) throw new Error(`${b.nama} adalah paket; komponen paket harus item biasa`);
        if (b.perusahaanId !== null && b.perusahaanId !== perusahaanId) throw new Error(`${b.nama} milik perusahaan lain; komponen harus milik perusahaan yang sama atau bersama`);
        return { harga: D(b.hargaJual), jumlah: k.jumlah, belum: b.hargaBelumDitetapkan };
      });
      for (const b of daftar) await pastikanTerakses(b, "Komponen paket tidak ditemukan");
    }
    const hargaBaru = komponen.length ? hargaPaket(hargaKomponen) : hargaIsian!;
    const belum = komponen.length ? hargaKomponen.some((k) => k.belum) : belumDitetapkanIsian;

    const data = { nama, deskripsi, satuan, satuanDurasi, sumber, keteranganSumber, titipanKlien, kelompokId, hargaJual: hargaBaru, hargaBelumDitetapkan: belum, ...(titipanKlien ? { aktif: false } : {}) };
    let barang: { id: string; kode: string; nama: string; perusahaanId: string | null };
    if (lama) {
      const kategoriPindah = (lama.kelompokId ?? null) !== kelompokId;
      barang = await tx.barang.update({
        where: { id: lama.id },
        data: { ...data, ...(kategoriPindah ? { urutan: await urutanBerikutnyaItem(tx, kelompokId) } : {}) },
        select: { id: true, kode: true, nama: true, perusahaanId: true },
      });
      await catatAktivitas(tx, pengguna, { aksi: "UBAH", jenis: "Katalog Harga", nomor: barang.kode, keterangan: `Item ${nama} diubah`, modul: "penjualan", entitasId: barang.id, perusahaanId });
      await catatPerubahanHarga(tx, pengguna, barang, D(lama.hargaJual), hargaBaru, "katalog");
    } else {
      barang = await tx.barang.create({
        data: { ...data, kode: await kodeKatalogBerikutnya(tx), jenis: "JASA", perusahaanId, urutan: await urutanBerikutnyaItem(tx, kelompokId) },
        select: { id: true, kode: true, nama: true, perusahaanId: true },
      });
      await catatAktivitas(tx, pengguna, { aksi: "BUAT", jenis: "Katalog Harga", nomor: barang.kode, keterangan: `Item ${nama} ditambahkan`, modul: "penjualan", entitasId: barang.id, perusahaanId });
      await catatPerubahanHarga(tx, pengguna, barang, null, hargaBaru, "item baru");
    }
    await tx.komponenPaketBarang.deleteMany({ where: { paketId: barang.id } });
    if (komponen.length) {
      await tx.komponenPaketBarang.createMany({ data: komponen.map((k, i) => ({ paketId: barang.id, komponenId: k.komponenId, jumlah: k.jumlah, urutan: i + 1 })) });
    }
    // paket aktif tanpa komponen titipan atau nonaktif, dan item yang jadi titipan tidak boleh tetap di paket aktif
    await pastikanPaketAktifBersih(tx, barang.id);
    if (lama) await perbaruiPaketPemakai(tx, pengguna, barang.id, nama);
    return barang.id;
  });
  revalidasi();
  return hasilId;
}

function teksPanjang(nilai: unknown, label: string, batas: number): string | null {
  const t =
    typeof nilai === "string"
      ? nilai
          .replace(/\u0000/g, "")
          .replace(/\r\n/g, "\n")
          .trim()
      : "";
  if (!t) return null;
  if (t.length > batas) throw new Error(`${label} maksimal ${batas} karakter`);
  return t;
}

export async function simpanItemKatalogFormulir(id: string | null, _sebelumnya: StatusFormulir, dataFormulir: FormData): Promise<StatusFormulir> {
  const hasil = await jalankanFormulir(async () => {
    await simpanItemKatalog(id, dataFormulir);
  });
  if (hasil.ok) redirect(HALAMAN);
  return hasil;
}

/** Aktifkan atau nonaktifkan item. Nonaktif = tidak ditawarkan lagi di pemilih dokumen; dokumen lama tetap. */
export async function aturAktifItemKatalog(id: string, aktif: boolean) {
  const pengguna = await wajibHakAksi(HAK);
  await db.$transaction(async (tx) => {
    await kunciKatalog(tx);
    const b = await pastikanTerakses(
      await tx.barang.findUnique({ where: { id: String(id ?? "") }, select: { id: true, kode: true, nama: true, aktif: true, perusahaanId: true, titipanKlien: true } }),
      PESAN_DATA_TIDAK_ADA,
    );
    if (b.kode === KODE_BARANG_LAIN) throw new Error("Barang sistem item bebas tidak dikelola di katalog");
    if (b.aktif === aktif) return;
    if (aktif && b.titipanKlien) throw new Error(`${b.nama} ditandai titipan klien, jadi tidak ditawarkan. Hilangkan tanda titipan di formulir item bila memang produk DPRO.`);
    await tx.barang.update({ where: { id: b.id }, data: { aktif } });
    // komponen paket aktif tidak boleh dinonaktifkan; paket berkomponen titipan atau nonaktif tidak boleh diaktifkan
    await pastikanPaketAktifBersih(tx, b.id);
    await catatAktivitas(tx, pengguna, {
      aksi: aktif ? "AKTIFKAN" : "NONAKTIFKAN",
      jenis: "Katalog Harga",
      nomor: b.kode,
      keterangan: `Item ${b.nama} ${aktif ? "diaktifkan" : "dinonaktifkan"}`,
      modul: "penjualan",
      entitasId: b.id,
      perusahaanId: b.perusahaanId,
    });
  });
  revalidasi();
}

export async function aturAktifItemKatalogFormulir(id: string, aktif: boolean): Promise<StatusFormulir> {
  return jalankanFormulir(() => aturAktifItemKatalog(id, aktif));
}
