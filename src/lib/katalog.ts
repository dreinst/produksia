import type { Prisma, PrismaClient } from "@/prisma-klien/client";
import { D, jumlahkan, kali, type Desimal } from "@/lib/uang";
import { catatAktivitas, type PelakuLog } from "@/lib/log";

/*
 * Katalog harga untuk penyusunan proposal dan dokumen penjualan. Katalog memakai data induk yang sudah ada:
 * kategori = KelompokBarang (pohon induk-anak, dipakai dua tingkat: kategori dan subkategori), item = Barang
 * (nama, deskripsi, satuan, harga jual, pemilik perusahaan). Kolom tambahan katalog ada di Barang (satuan durasi,
 * aktif, urutan, sumber, harga belum ditetapkan) dan dua model di blok akhir skema: KomponenPaketBarang dan
 * RiwayatHargaBarang. Harga di dokumen disalin ke baris saat dipilih, jadi perubahan harga katalog tidak pernah
 * menyentuh dokumen yang sudah tersimpan.
 */

type Klien = PrismaClient | Prisma.TransactionClient;

export { SATUAN_KATALOG, SATUAN_DURASI_KATALOG, PANJANG_NAMA_ITEM, PANJANG_NAMA_KATEGORI, PANJANG_DESKRIPSI_ITEM, PANJANG_SATUAN, PANJANG_SUMBER, PANJANG_KETERANGAN_SUMBER, MAKS_KOMPONEN_PAKET } from "@/lib/katalogBaris";
/** Kode Barang yang dibuat katalog: KTL-00001 dan seterusnya. */
export const AWALAN_KODE_KATALOG = "KTL-";

/** Teks satu baris: dirapikan, kosong jadi null, terlalu panjang ditolak. */
export function teksKatalog(nilai: unknown, label: string, batas: number, wajib = false): string | null {
  const t = typeof nilai === "string" ? nilai.replace(/\u0000/g, "").trim() : "";
  if (!t) {
    if (wajib) throw new Error(`${label} wajib diisi`);
    return null;
  }
  if (t.length > batas) throw new Error(`${label} maksimal ${batas} karakter`);
  return t;
}

/** Harga paket = jumlah (harga komponen × jumlah komponen), dibulatkan ke sen. */
export function hargaPaket(komponen: readonly { harga: Desimal | string | number; jumlah: Desimal | string | number }[]): Desimal {
  return jumlahkan(komponen.map((k) => kali(k.harga, k.jumlah))).toDecimalPlaces(2);
}

/**
 * Catat perubahan harga jual ke RiwayatHargaBarang dan LogAktivitas, di transaksi yang sama dengan perubahannya.
 * Tidak mencatat apa pun bila harganya sama.
 */
export async function catatPerubahanHarga(
  tx: Klien,
  pelaku: PelakuLog,
  barang: { id: string; kode: string; nama: string; perusahaanId: string | null },
  hargaLama: Desimal | null,
  hargaBaru: Desimal,
  keterangan: string,
): Promise<void> {
  if (hargaLama !== null && D(hargaLama).eq(hargaBaru)) return;
  await tx.riwayatHargaBarang.create({
    data: {
      barangId: barang.id,
      hargaLama,
      hargaBaru,
      penggunaId: pelaku.id === "skrip-uji" ? null : pelaku.id,
      penggunaNama: pelaku.nama,
      keterangan,
    },
  });
  await catatAktivitas(tx, pelaku, {
    aksi: "UBAH_HARGA",
    jenis: "Katalog Harga",
    nomor: barang.kode,
    keterangan: `Harga ${barang.nama} ${hargaLama === null ? "awal" : `dari ${D(hargaLama).toFixed(2)}`} menjadi ${hargaBaru.toFixed(2)} (${keterangan})`,
    modul: "penjualan",
    entitasId: barang.id,
    meta: { hargaLama: hargaLama === null ? null : D(hargaLama).toFixed(2), hargaBaru: hargaBaru.toFixed(2) },
    perusahaanId: barang.perusahaanId,
  });
}

/**
 * Hitung ulang harga jual paket dari komponennya, simpan bila berubah, dan catat riwayatnya. Paket tanpa komponen
 * dibiarkan. Mengembalikan harga baru (null bila bukan paket).
 */
export async function hitungUlangHargaPaket(tx: Klien, pelaku: PelakuLog, paketId: string, keterangan: string): Promise<Desimal | null> {
  const paket = await tx.barang.findUnique({
    where: { id: paketId },
    select: {
      id: true,
      kode: true,
      nama: true,
      perusahaanId: true,
      hargaJual: true,
      hargaBelumDitetapkan: true,
      komponenPaket: { select: { jumlah: true, komponen: { select: { hargaJual: true, hargaBelumDitetapkan: true } } } },
    },
  });
  if (!paket || paket.komponenPaket.length === 0) return null;
  const baru = hargaPaket(paket.komponenPaket.map((k) => ({ harga: k.komponen.hargaJual, jumlah: k.jumlah })));
  const belum = paket.komponenPaket.some((k) => k.komponen.hargaBelumDitetapkan);
  if (!D(paket.hargaJual).eq(baru) || paket.hargaBelumDitetapkan !== belum) {
    await tx.barang.update({ where: { id: paket.id }, data: { hargaJual: baru, hargaBelumDitetapkan: belum } });
  }
  await catatPerubahanHarga(tx, pelaku, paket, D(paket.hargaJual), baru, keterangan);
  return baru;
}

/** Sesudah harga satu barang berubah: hitung ulang semua paket yang memakainya sebagai komponen. */
export async function perbaruiPaketPemakai(tx: Klien, pelaku: PelakuLog, komponenId: string, namaKomponen: string): Promise<number> {
  const pemakai = await tx.komponenPaketBarang.findMany({ where: { komponenId }, select: { paketId: true }, orderBy: { paketId: "asc" } });
  for (const p of pemakai) await hitungUlangHargaPaket(tx, pelaku, p.paketId, `harga komponen ${namaKomponen} berubah`);
  return pemakai.length;
}

/** Kode KTL berikutnya. Dipanggil di transaksi yang memegang kunci advisory katalog (kunciKatalog). */
export async function kodeKatalogBerikutnya(tx: Klien): Promise<string> {
  const terakhir = await tx.barang.findFirst({ where: { kode: { startsWith: AWALAN_KODE_KATALOG } }, orderBy: { kode: "desc" }, select: { kode: true } });
  const n = terakhir ? Number(terakhir.kode.slice(AWALAN_KODE_KATALOG.length)) : 0;
  return `${AWALAN_KODE_KATALOG}${String((Number.isSafeInteger(n) ? n : 0) + 1).padStart(5, "0")}`;
}

/**
 * Paket aktif (bukan titipan) tidak boleh memuat komponen titipan klien atau nonaktif, karena paketnya tetap dijual
 * dan harganya ikut menghitung komponen itu (tinjauan akhir no. 4). Dipanggil SESUDAH penulisan, di transaksi yang
 * memegang kunciKatalog, dengan saringan paket atau komponen yang baru diubah; galat membatalkan transaksinya.
 * `itemId` = item yang sedang diubah, supaya pesannya menyebut sisi yang benar.
 */
export async function pastikanPaketAktifBersih(tx: Klien, itemId: string): Promise<void> {
  const r = await tx.komponenPaketBarang.findFirst({
    where: {
      OR: [{ paketId: itemId }, { komponenId: itemId }],
      paket: { aktif: true, titipanKlien: false },
      komponen: { OR: [{ titipanKlien: true }, { aktif: false }] },
    },
    orderBy: { urutan: "asc" },
    select: { paketId: true, paket: { select: { nama: true } }, komponen: { select: { nama: true, titipanKlien: true } } },
  });
  if (!r) return;
  if (r.paketId === itemId) {
    throw new Error(`${r.komponen.nama} ${r.komponen.titipanKlien ? "adalah titipan klien" : "sudah nonaktif"}, jadi tidak bisa menjadi komponen paket aktif ${r.paket.nama}. Keluarkan dari komponen atau nonaktifkan paketnya.`);
  }
  throw new Error(`${r.komponen.nama} masih menjadi komponen paket aktif ${r.paket.nama}, jadi tidak bisa ${r.komponen.titipanKlien ? "ditandai titipan klien" : "dinonaktifkan"}. Keluarkan dulu dari paket itu atau nonaktifkan paketnya.`);
}

/** Kunci advisory transaksi untuk penulisan katalog (kode baru, urutan, komponen paket) supaya tidak saling balap. */
export async function kunciKatalog(tx: Prisma.TransactionClient): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('katalog-harga'))`;
}

export type KategoriDatar = { id: string; nama: string; indukId: string | null; urutan: number; aktif: boolean };

/**
 * Urutkan kategori jadi daftar datar berlabel ("Golf › Perlengkapan Golf") dengan induk sebelum anaknya. Kategori
 * yang induknya tidak ada di daftar diperlakukan sebagai akar. Tingkat ketiga dan seterusnya tetap tampil di bawah
 * induknya (data lama), walau formulir katalog hanya membuat dua tingkat.
 */
export function datarkanKategori<T extends KategoriDatar>(daftar: readonly T[]): (T & { label: string; tingkat: number })[] {
  const ada = new Set(daftar.map((k) => k.id));
  const anak = new Map<string | null, T[]>();
  for (const k of daftar) {
    const induk = k.indukId && ada.has(k.indukId) ? k.indukId : null;
    anak.set(induk, [...(anak.get(induk) ?? []), k]);
  }
  const urut = (a: T, b: T) => a.urutan - b.urutan || a.nama.localeCompare(b.nama, "id");
  const hasil: (T & { label: string; tingkat: number })[] = [];
  const dilihat = new Set<string>();
  const jalan = (induk: string | null, awalan: string, tingkat: number) => {
    for (const k of [...(anak.get(induk) ?? [])].sort(urut)) {
      if (dilihat.has(k.id)) continue;
      dilihat.add(k.id);
      const label = awalan ? `${awalan} › ${k.nama}` : k.nama;
      hasil.push({ ...k, label, tingkat });
      jalan(k.id, label, tingkat + 1);
    }
  };
  jalan(null, "", 0);
  return hasil;
}

/**
 * Pilihan formulir item katalog: kategori aktif berlabel (plus kategori item sekarang walau nonaktif) dan calon
 * komponen paket (item aktif bukan paket, perusahaan boleh diakses, tanpa item yang sedang diubah).
 */
export async function muatPilihanFormulirKatalog(klien: Klien, saringAkses: object, kecualiId: string | null, kategoriSekarang: string | null) {
  const [kategori, calon] = await Promise.all([
    klien.kelompokBarang.findMany({ select: { id: true, nama: true, indukId: true, urutan: true, aktif: true } }),
    klien.barang.findMany({
      where: { kode: { not: "JASA-LAIN" }, aktif: true, komponenPaket: { none: {} }, ...(kecualiId ? { NOT: { id: kecualiId } } : {}), ...saringAkses },
      orderBy: { nama: "asc" },
      select: { id: true, nama: true, kode: true, hargaJual: true, satuan: true, perusahaanId: true },
    }),
  ]);
  return {
    daftarKategori: datarkanKategori(kategori)
      .filter((k) => (k.aktif && k.tingkat <= 1) || k.id === kategoriSekarang)
      .map((k) => ({ id: k.id, label: k.aktif ? k.label : `${k.label} (nonaktif)` })),
    pilihanKomponen: calon.map((c) => ({ id: c.id, nama: c.nama, kode: c.kode, harga: Number(c.hargaJual), satuan: c.satuan, perusahaanId: c.perusahaanId })),
  };
}
