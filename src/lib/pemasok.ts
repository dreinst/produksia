import type { PrismaClient } from "@/prisma-klien/client";
import { muatBarangPemasok } from "@/lib/barangPemasok";
import type { PenggunaSesi } from "@/lib/hakAkses";
import { aliasBeda, kunciNamaPemasok } from "@/lib/namaPemasok";

/*
 * Daftar pemasok dengan bidang usaha, nama lain, jumlah acara, dan barangnya. NET tidak pernah ikut di sini, untuk peran
 * mana pun; yang butuh NET memakai halaman Barang per Pemasok.
 */

export type BarisPemasok = {
  id: string;
  kode: string;
  nama: string;
  telepon: string | null;
  bidang: string | null;
  alias: string[];
  jumlahAcara: number | null;
  tahunAcara: number | null;
  /** Jumlah baris barang, dan yang cocok dengan kata kunci bila ada. */
  jumlahBarang: number;
  jumlahCocok: number;
  contoh: string[];
};

const BATAS_CONTOH = 3;

/**
 * Kata kunci dicocokkan ke identitas (nama, kode, nama lain, bidang) atau ke satu barang; semua katanya harus ada di
 * tempat yang sama. Urutan hasil pencarian: nama atau bidangnya cocok, lalu yang paling banyak barang cocoknya.
 * ponytail: disaring di memori (ratusan pemasok, sekitar seribu baris barang); pindahkan ke SQL bila datanya puluhan ribu.
 */
export async function muatDaftarPemasok(klien: PrismaClient, pengguna: PenggunaSesi, q: string): Promise<BarisPemasok[]> {
  const [pemasok, barang] = await Promise.all([
    klien.pemasok.findMany({
      select: { id: true, kode: true, nama: true, telepon: true, bidang: true, jumlahAcara: true, tahunAcara: true, alias: { select: { nama: true }, orderBy: { nama: "asc" } } },
      orderBy: { kode: "asc" },
    }),
    muatBarangPemasok(klien, pengguna, {}),
  ]);
  const perPemasok = new Map<string, string[]>();
  for (const b of barang) perPemasok.set(b.pemasokId, [...(perPemasok.get(b.pemasokId) ?? []), b.nama]);
  const kata = kunciNamaPemasok(q).split(" ").filter(Boolean);
  const cocok = (teks: string) => { const t = teks.toLowerCase(); return kata.every((k) => t.includes(k)); };

  const hasil: BarisPemasok[] = [], identitasCocok = new Set<string>();
  for (const p of pemasok) {
    const alias = aliasBeda(p.nama, p.alias);
    const milik = perPemasok.get(p.id) ?? [];
    const barangCocok = kata.length ? milik.filter(cocok) : [];
    const identitas = kata.length > 0 && cocok([p.nama, p.kode, p.bidang ?? "", ...alias].join(" "));
    if (kata.length && !identitas && barangCocok.length === 0) continue;
    if (identitas) identitasCocok.add(p.id);
    hasil.push({
      id: p.id, kode: p.kode, nama: p.nama, telepon: p.telepon, bidang: p.bidang, alias, jumlahAcara: p.jumlahAcara, tahunAcara: p.tahunAcara,
      jumlahBarang: milik.length, jumlahCocok: barangCocok.length, contoh: [...new Set(barangCocok.length ? barangCocok : milik)].slice(0, BATAS_CONTOH),
    });
  }
  if (kata.length) hasil.sort((a, b) => Number(identitasCocok.has(b.id)) - Number(identitasCocok.has(a.id)) || b.jumlahCocok - a.jumlahCocok || a.nama.localeCompare(b.nama, "id"));
  return hasil;
}

/**
 * Nama pemasok baru atau yang diganti tidak boleh sama dengan nama lain milik pemasok lain, supaya nama kembar yang sudah
 * disatukan tidak muncul lagi.
 */
export async function pastikanNamaPemasokBebas(klien: Pick<PrismaClient, "aliasPemasok">, nama: unknown, id: string | null): Promise<void> {
  if (typeof nama !== "string") return;
  const a = await klien.aliasPemasok.findUnique({ where: { kunci: kunciNamaPemasok(nama) }, select: { pemasokId: true, pemasok: { select: { kode: true, nama: true } } } });
  if (a && a.pemasokId !== id) throw new Error(`"${nama.trim()}" sudah tercatat sebagai nama lain dari ${a.pemasok.nama} (${a.pemasok.kode}); pakai pemasok itu`);
}
