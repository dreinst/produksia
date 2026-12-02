/*
 * Pengisian baris dokumen penjualan dari katalog harga (aman untuk komponen klien, tanpa basis data). Dipakai
 * EditorBarisPenjualan dan diuji skrip/uji-katalog.ts. Semua yang diisi hanya isian awal: pengguna tetap bisa
 * mengubahnya di baris, dan harga yang sudah tersimpan di dokumen tidak pernah mengikuti katalog lagi.
 */

/** Pilihan satuan dan satuan durasi yang ditawarkan formulir katalog (isian tetap bebas). */
export const SATUAN_KATALOG = ["Pax", "Pcs", "Paket", "Orang", "Unit", "Sleeve", "Lembar", "Team", "M"] as const;
export const SATUAN_DURASI_KATALOG = ["Event", "Day"] as const;

export const PANJANG_NAMA_ITEM = 200;
export const PANJANG_NAMA_KATEGORI = 80;
export const PANJANG_DESKRIPSI_ITEM = 3000;
export const PANJANG_SATUAN = 20;
export const PANJANG_SUMBER = 120;
export const PANJANG_KETERANGAN_SUMBER = 1000;
export const MAKS_KOMPONEN_PAKET = 50;

export type ItemKatalogBaris = {
  id: string;
  nama: string;
  satuan: string;
  deskripsi: string | null;
  hargaBawaan: number;
  kelompokId?: string | null;
  satuanDurasi?: string | null;
  urutan?: number;
  /** false = item nonaktif yang hanya ikut karena sudah ada di dokumen (halaman ubah) */
  aktif?: boolean;
  hargaBelumDitetapkan?: boolean;
  /** komponen paket (kosong = bukan paket) */
  komponen?: readonly { id: string; nama: string }[];
};

export type KategoriBaris = { id: string; nama: string; indukId: string | null; label: string };

/** Bagian baris yang diisi dari katalog (subset BarisEditor). */
export type IsianBarisKatalog = {
  barangId: string;
  harga: string;
  satuan: string;
  deskripsi: string;
  frekuensi: string;
  satuanFrekuensi: string;
};

/** Deskripsi bawaan item: deskripsi katalog, atau daftar komponen untuk paket tanpa deskripsi. */
export function deskripsiBawaan(item: ItemKatalogBaris | undefined): string {
  if (!item) return "";
  const d = item.deskripsi?.trim();
  if (d) return d;
  return item.komponen?.length ? item.komponen.map((k) => `- ${k.nama}`).join("\n") : "";
}

/**
 * Isian baris saat item katalog dipilih. Isian yang masih sama dengan bawaan item sebelumnya (atau kosong) diganti
 * bawaan item baru; isian yang sudah diketik pengguna dibiarkan. Harga selalu diganti harga katalog saat ini.
 */
export function isiDariKatalog(
  baris: Pick<IsianBarisKatalog, "satuan" | "deskripsi" | "frekuensi" | "satuanFrekuensi">,
  lama: ItemKatalogBaris | undefined,
  baru: ItemKatalogBaris,
): IsianBarisKatalog {
  const ganti = (isian: string, bawaanLama: string | null | undefined, bawaanBaru: string | null | undefined) =>
    !isian.trim() || isian.trim() === (bawaanLama ?? "").trim() ? (bawaanBaru ?? "") : isian;
  const satuanFrekuensi = ganti(baris.satuanFrekuensi, lama?.satuanDurasi, baru.satuanDurasi);
  return {
    barangId: baru.id,
    harga: String(baru.hargaBawaan),
    satuan: ganti(baris.satuan, lama?.satuan, baru.satuan),
    deskripsi: ganti(baris.deskripsi, deskripsiBawaan(lama), deskripsiBawaan(baru)),
    satuanFrekuensi,
    frekuensi: baris.frekuensi.trim() ? baris.frekuensi : satuanFrekuensi ? "1" : "",
  };
}

/** id kategori dan semua turunannya (urutan mengikuti `kategori`, yang sudah didatarkan induk sebelum anak). */
export function kategoriTurunan(kategoriId: string, kategori: readonly KategoriBaris[]): string[] {
  const hasil = [kategoriId];
  for (const k of kategori) if (k.indukId && hasil.includes(k.indukId) && !hasil.includes(k.id)) hasil.push(k.id);
  return kategori.map((k) => k.id).filter((id) => hasil.includes(id));
}

/** Item aktif satu kategori (tanpa turunan) menurut urutan katalog lalu nama. */
export function itemKategori<T extends ItemKatalogBaris>(kategoriId: string | null, item: readonly T[]): T[] {
  return item.filter((i) => (i.kelompokId ?? null) === kategoriId && i.aktif !== false).sort((a, b) => (a.urutan ?? 0) - (b.urutan ?? 0) || a.nama.localeCompare(b.nama, "id"));
}

/**
 * Baris untuk "tambah satu kategori sekaligus": item aktif kategori itu lalu subkategorinya berurutan, semuanya
 * berseksi nama kategori yang dipilih. Komponen paket yang paketnya ikut ditambahkan dilewati supaya nilainya
 * tidak terhitung dua kali.
 */
export function barisDariKategori<T extends ItemKatalogBaris>(kategoriId: string, kategori: readonly KategoriBaris[], item: readonly T[]): (IsianBarisKatalog & { bagian: string })[] {
  const pilih = kategori.find((k) => k.id === kategoriId);
  if (!pilih) return [];
  const semua = kategoriTurunan(kategoriId, kategori).flatMap((id) => itemKategori(id, item));
  const komponenIkut = new Set(semua.flatMap((i) => (i.komponen ?? []).map((k) => k.id)));
  const kosong = { satuan: "", deskripsi: "", frekuensi: "", satuanFrekuensi: "" };
  return semua.filter((i) => !komponenIkut.has(i.id)).map((i) => ({ ...isiDariKatalog(kosong, undefined, i), bagian: pilih.nama }));
}
