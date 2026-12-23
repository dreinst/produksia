import type { PrismaClient } from "@/prisma-klien/client";
import { AWALAN_KUNCI_ACUAN } from "@/lib/acuanEvent";
import { cocokTeks, loloskanWildcard } from "@/lib/daftar";
import { punyaHak, type PenggunaSesi } from "@/lib/hakAkses";
import { kunciNamaPemasok } from "@/lib/namaPemasok";
import { saringAksesPerusahaan } from "@/lib/perusahaan";

/*
 * Barang per pemasok menurut RAB, dari dua sumber: BarangPemasok (impor RAB lama, nama vendornya sudah dirapikan) dan
 * BarisAnggaranProyek yang diisi di aplikasi sesudahnya (nama vendor sama dengan nama atau nama lain pemasok). Baris anggaran
 * yang sudah diwakili BarangPemasok dilewati supaya tidak ganda.
 * Baris anggaran dari rancangan acuan event (kunciSumber berawalan "acuan:") juga dilewati: isinya perkiraan, belum
 * pernah dibeli dari vendor itu.
 * NET 0 berarti belum diisi di RAB, bukan gratis, jadi ditampilkan sebagai belum ada.
 * NET hanya untuk pemegang grade-event.kelola. Bagi peran lain kolom NET tidak dibaca dari basis data.
 */

export type BarisBarang = {
  id: string;
  pemasokId: string;
  pemasok: string;
  nama: string;
  kategori: string;
  satuan: string | null;
  jumlah: number | null;
  acara: string;
  bersama: boolean;
  perluDicek: boolean;
  /** Hanya ada untuk Superadmin dan Pemilik. */
  harga?: { netSatuan: number | null; net: number | null };
};

export const bolehLihatNetBarang = (pengguna: PenggunaSesi) => punyaHak(pengguna, "grade-event.kelola");
const angka = (v: { toString(): string } | null | undefined) => (v == null ? null : Number(v.toString()));

/** Semua barang yang cocok, urut pemasok lalu barang. Tiap kata di `q` harus ada di nama barang. */
export async function muatBarangPemasok(klien: PrismaClient, pengguna: PenggunaSesi, saringan: { q?: string; pemasokId?: string }): Promise<BarisBarang[]> {
  const net = bolehLihatNetBarang(pengguna);
  // {} = akses penuh. Prisma membuang { proyek: {} } di dalam OR, jadi saringannya hanya dipasang bila ada isinya
  const akses = await saringAksesPerusahaan(pengguna);
  const kata = (saringan.q ?? "").split(/\s+/).filter(Boolean).slice(0, 8).map((k) => cocokTeks(loloskanWildcard(k)));
  const [impor, anggaran, pemasok] = await Promise.all([
    klien.barangPemasok.findMany({
      where: { AND: [...kata.map((k) => ({ nama: k })), ...(akses.perusahaanId ? [{ OR: [{ proyekId: null }, { proyek: akses }] }] : [])], ...(saringan.pemasokId ? { pemasokId: saringan.pemasokId } : {}) },
      select: { id: true, pemasokId: true, nama: true, kategori: true, satuan: true, jumlah: true, namaAcara: true, bersama: true, perluDicek: true, pemasok: { select: { nama: true } }, netSatuan: net, net },
    }),
    klien.barisAnggaranProyek.findMany({
      // NOT saja membuang baris ber-kunciSumber null, jadi null ditulis tersendiri
      where: { AND: [...kata.map((k) => ({ deskripsi: k })), { OR: [{ kunciSumber: null }, { NOT: { kunciSumber: { startsWith: AWALAN_KUNCI_ACUAN } } }] }], vendor: { not: null }, barangPemasok: { none: {} }, proyek: akses },
      select: { id: true, vendor: true, deskripsi: true, satuan: true, jumlah: true, kategori: { select: { nama: true } }, proyek: { select: { nama: true } }, hargaSatuan: net, rencana: net },
    }),
    klien.pemasok.findMany({ where: saringan.pemasokId ? { id: saringan.pemasokId } : {}, select: { id: true, nama: true, alias: { select: { kunci: true } } } }),
  ]);
  const perNama = new Map([...pemasok.flatMap((p) => p.alias.map((a) => [a.kunci, p] as const)), ...pemasok.map((p) => [kunciNamaPemasok(p.nama), p] as const)]);
  const hasil: BarisBarang[] = impor.map((b) => ({
    id: b.id, pemasokId: b.pemasokId, pemasok: b.pemasok.nama, nama: b.nama, kategori: b.kategori, satuan: b.satuan, jumlah: angka(b.jumlah), acara: b.namaAcara, bersama: b.bersama, perluDicek: b.perluDicek,
    ...(net ? { harga: { netSatuan: angka(b.netSatuan) || null, net: angka(b.net) || null } } : {}),
  }));
  for (const b of anggaran) {
    const p = perNama.get(kunciNamaPemasok(b.vendor!));
    if (!p) continue;
    const rencana = angka(b.rencana) || null;
    hasil.push({
      id: b.id, pemasokId: p.id, pemasok: p.nama, nama: b.deskripsi, kategori: b.kategori?.nama ?? "-", satuan: b.satuan, jumlah: angka(b.jumlah), acara: b.proyek.nama, bersama: false, perluDicek: false,
      ...(net ? { harga: { netSatuan: angka(b.hargaSatuan), net: rencana } } : {}),
    });
  }
  return hasil.sort((a, b) => a.pemasok.localeCompare(b.pemasok, "id") || a.nama.localeCompare(b.nama, "id") || a.id.localeCompare(b.id));
}

/** Total NET yang aman dijumlahkan: tanpa baris gabungan beberapa vendor dan tanpa baris yang perlu dicek. */
export function totalNetPasti(baris: readonly BarisBarang[]): { total: number; dihitung: number; dilewati: number } {
  let total = 0, dihitung = 0;
  for (const b of baris) if (b.harga?.net != null && !b.bersama && !b.perluDicek) { total += b.harga.net; dihitung++; }
  return { total: Math.round(total * 100) / 100, dihitung, dilewati: baris.length - dihitung };
}
