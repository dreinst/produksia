import { createHash } from "node:crypto";
import type { Prisma, PrismaClient } from "@/prisma-klien/client";
import { muatBarangPemasok } from "@/lib/barangPemasok";
import type { PenggunaSesi } from "@/lib/hakAkses";
import { catatAktivitas, type PelakuLog } from "@/lib/log";
import { aliasBeda, kunciNamaPemasok } from "@/lib/namaPemasok";

/*
 * Daftar pemasok dengan usaha, bidang, nama lain, jumlah acara, dan barangnya. NET tidak pernah ikut di sini, untuk peran
 * mana pun; yang butuh NET memakai halaman Barang per Pemasok.
 */

export type BarisPemasok = {
  id: string;
  kode: string;
  nama: string;
  telepon: string | null;
  usaha: string | null;
  kontak: string | null;
  bidang: string | null;
  alias: string[];
  jumlahAcara: number | null;
  tahunAcara: number | null;
  /** Jumlah baris barang, dan yang cocok dengan kata kunci bila ada. */
  jumlahBarang: number;
  jumlahCocok: number;
  contoh: string[];
  /** Baris barang yang ikut terhapus bila pemasoknya dihapus (tanpa baris yang dibaca dari anggaran). */
  barangTercatat: number;
  tanda: string;
};

const BATAS_CONTOH = 3;

/** Data yang bisa diubah di formulir pemasok, dan yang dibandingkan lewat tandaPemasok. */
export const PILIH_PEMASOK = {
  id: true, kode: true, nama: true, usaha: true, kontak: true, bidang: true, telepon: true, alamat: true, mataUangId: true,
  alias: { select: { id: true, nama: true, kunci: true }, orderBy: { nama: "asc" } },
} satisfies Prisma.PemasokSelect;
type DataPemasok = Prisma.PemasokGetPayload<{ select: typeof PILIH_PEMASOK }>;

/** Sidik isi pemasok saat halaman dibuka, untuk menolak simpanan bila sementara itu sudah diubah orang lain. */
export const tandaPemasok = (p: DataPemasok) =>
  createHash("sha256").update(JSON.stringify([p.kode, p.nama, p.usaha, p.kontak, p.bidang, p.telepon, p.alamat, p.mataUangId, p.alias.map((a) => a.nama).sort()])).digest("hex").slice(0, 24);

/**
 * Kata kunci dicocokkan ke identitas (nama, kode, nama lain, usaha, nama kontak, bidang) atau ke satu barang; semua katanya harus ada di
 * tempat yang sama. Urutan hasil pencarian: nama atau bidangnya cocok, lalu yang paling banyak barang cocoknya.
 * ponytail: disaring di memori (ratusan pemasok, sekitar seribu baris barang); pindahkan ke SQL bila datanya puluhan ribu.
 */
export async function muatDaftarPemasok(klien: PrismaClient, pengguna: PenggunaSesi, q: string): Promise<BarisPemasok[]> {
  const [pemasok, barang] = await Promise.all([
    klien.pemasok.findMany({
      select: { ...PILIH_PEMASOK, jumlahAcara: true, tahunAcara: true, _count: { select: { barang: true } } },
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
    const identitas = kata.length > 0 && cocok([p.nama, p.kode, p.usaha ?? "", p.kontak ?? "", p.bidang ?? "", ...alias].join(" "));
    if (kata.length && !identitas && barangCocok.length === 0) continue;
    if (identitas) identitasCocok.add(p.id);
    hasil.push({
      id: p.id, kode: p.kode, nama: p.nama, telepon: p.telepon, usaha: p.usaha, kontak: p.kontak, bidang: p.bidang, alias, jumlahAcara: p.jumlahAcara, tahunAcara: p.tahunAcara,
      jumlahBarang: milik.length, jumlahCocok: barangCocok.length, contoh: [...new Set(barangCocok.length ? barangCocok : milik)].slice(0, BATAS_CONTOH),
      barangTercatat: p._count.barang, tanda: tandaPemasok(p),
    });
  }
  if (kata.length) hasil.sort((a, b) => Number(identitasCocok.has(b.id)) - Number(identitasCocok.has(a.id)) || b.jumlahCocok - a.jumlahCocok || a.nama.localeCompare(b.nama, "id"));
  return hasil;
}

type IsianPemasok = { kode: string; nama: string; usaha: string | null; kontak: string | null; bidang: string | null; telepon: string | null; alamat: string | null; mataUangId: string | null; alias: string[] };

const LABEL_KOLOM = { kode: "Kode", nama: "Nama", usaha: "Dari vendor / usaha", kontak: "Nama kontak", bidang: "Bidang usaha", telepon: "Telepon", alamat: "Alamat", mataUangId: "Mata uang bawaan" } as const;
const PANJANG_ISIAN = 200, BATAS_ALIAS = 50;

function bacaIsianPemasok(f: FormData): IsianPemasok {
  const teks = (nama: string, label: string) => {
    const t = String(f.get(nama) ?? "").trim().replace(/\s+/g, " ");
    if (t.length > PANJANG_ISIAN) throw new Error(`${label} paling panjang ${PANJANG_ISIAN} huruf`);
    return t;
  };
  const kolom = (k: keyof typeof LABEL_KOLOM) => teks(k, LABEL_KOLOM[k]) || null;
  const nama = kolom("nama");
  if (!nama) throw new Error("Nama wajib diisi");
  const alias = f.getAll("namaLain").map((a) => String(a).trim().replace(/\s+/g, " ")).filter(Boolean);
  if (alias.some((a) => a.length > PANJANG_ISIAN)) throw new Error(`Nama lain paling panjang ${PANJANG_ISIAN} huruf`);
  if (alias.length > BATAS_ALIAS) throw new Error(`Nama lain paling banyak ${BATAS_ALIAS}`);
  return { kode: kolom("kode") ?? "", nama, usaha: kolom("usaha"), kontak: kolom("kontak"), bidang: kolom("bidang"), telepon: kolom("telepon"), alamat: kolom("alamat"), mataUangId: kolom("mataUangId"), alias };
}

/** Tabelnya dikunci sebelum diperiksa, supaya dua simpanan serentak atau skrip penyatuan tidak saling melewati pemeriksaan. */
const kunciPemasok = (tx: Prisma.TransactionClient) => tx.$executeRaw`LOCK TABLE "Pemasok" IN SHARE ROW EXCLUSIVE MODE`;

/** Kode sesudah VND- terbesar. Kode pemasok yang dilebur atau dikeluarkan skrip ikut dihitung, supaya --batal tetap bisa. */
async function kodeBerikutnya(tx: Prisma.TransactionClient): Promise<string> {
  const [{ n }] = await tx.$queryRaw<{ n: number }[]>`
    SELECT COALESCE(max(m[1]::int), 0)::int AS n FROM (
      SELECT regexp_match(kode, '^VND-([0-9]{1,8})$') AS m FROM "Pemasok"
      UNION ALL SELECT regexp_matches(isi::text, 'VND-([0-9]{1,8})', 'g') FROM "PenyatuanPemasok") t`;
  return `VND-${String(n + 1).padStart(4, "0")}`;
}

const PESAN_BERUBAH = "sudah diubah orang lain sejak halaman dibuka. Muat ulang halaman lalu periksa lagi";
const PESAN_HILANG = "Pemasok ini sudah dihapus orang lain. Muat ulang halaman";

/**
 * Menambah (`id` null) atau mengubah pemasok beserta nama lainnya. Nama dan nama lain tidak boleh sama dengan nama utama
 * maupun nama lain pemasok lain, tanpa membedakan huruf besar kecil dan spasi berlebih. Nama utama yang tidak diganti
 * selalu lolos, jadi data lama yang terlanjur kembar tetap bisa diubah teleponnya.
 * Saat nama diganti, nama lama dicatat sebagai nama lain karena RAB lama masih menyebutnya; sesudah itu bisa dilepas.
 */
export async function simpanPemasok(klien: PrismaClient, pengguna: PelakuLog, id: string | null, dataFormulir: FormData): Promise<void> {
  const isi = bacaIsianPemasok(dataFormulir);
  await klien.$transaction(async (tx) => {
    await kunciPemasok(tx);
    const semua = await tx.pemasok.findMany({ select: PILIH_PEMASOK, orderBy: { kode: "asc" } });
    const lama = id === null ? null : semua.find((p) => p.id === id);
    if (lama === undefined) throw new Error(PESAN_HILANG);
    if (lama && dataFormulir.get("tanda") !== tandaPemasok(lama)) throw new Error(`${lama.nama} ${PESAN_BERUBAH}`);

    const lain = semua.filter((p) => p.id !== id);
    const pemakai = (kunci: string) => {
      const utama = lain.find((p) => kunciNamaPemasok(p.nama) === kunci);
      if (utama) return `sudah dipakai pemasok ${utama.nama} (${utama.kode})`;
      const a = lain.find((p) => p.alias.some((x) => x.kunci === kunci));
      return a ? `sudah tercatat sebagai nama lain dari ${a.nama} (${a.kode})` : null;
    };
    const kunciBaru = kunciNamaPemasok(isi.nama), kunciLama = lama ? kunciNamaPemasok(lama.nama) : null;
    if (kunciBaru !== kunciLama) {
      const dipakai = pemakai(kunciBaru);
      if (dipakai) throw new Error(`"${isi.nama}" ${dipakai}; pakai pemasok itu`);
    }
    // nama lain yang hanya beda huruf dari nama utama tidak tampil di formulir, jadi dibiarkan
    const punya = (lama?.alias ?? []).filter((a) => a.kunci !== kunciLama);
    const diminta = new Map(isi.alias.map((a) => [kunciNamaPemasok(a), a] as const).reverse()); // dibalik: ejaan pertama yang dipakai
    diminta.delete(kunciBaru);
    const tambah = [...diminta].filter(([k]) => !(lama?.alias ?? []).some((a) => a.kunci === k)), lepas = punya.filter((a) => !diminta.has(a.kunci) && a.kunci !== kunciBaru);
    for (const [k, a] of tambah) {
      const dipakai = pemakai(k);
      if (dipakai) throw new Error(`Nama lain "${a}" ${dipakai}`);
    }
    if (lama && kunciLama !== kunciBaru && !lama.alias.some((a) => a.kunci === kunciLama) && !diminta.has(kunciLama!) && !pemakai(kunciLama!)) tambah.push([kunciLama!, lama.nama]);

    const { alias: _, ...kolom } = isi;
    void _;
    if (!kolom.kode) kolom.kode = lama?.kode ?? (await kodeBerikutnya(tx));
    const kembar = lain.find((p) => p.kode.toLowerCase() === kolom.kode.toLowerCase());
    if (kembar) throw new Error(`Kode ${kolom.kode} sudah dipakai ${kembar.nama}`);

    const tersimpan = lama ? await tx.pemasok.update({ where: { id: lama.id }, data: kolom }) : await tx.pemasok.create({ data: kolom });
    await tx.aliasPemasok.deleteMany({ where: { id: { in: lepas.map((a) => a.id) } } });
    await tx.aliasPemasok.createMany({ data: tambah.map(([kunci, nama]) => ({ pemasokId: tersimpan.id, nama, kunci })) });

    const rinci = lama ? (Object.keys(LABEL_KOLOM) as (keyof typeof LABEL_KOLOM)[]).filter((k) => lama[k] !== kolom[k]).map((k) => (k === "kontak" || k === "telepon" || k === "alamat" || k === "mataUangId" ? `${LABEL_KOLOM[k]} diubah` : `${LABEL_KOLOM[k]}: ${lama[k] ?? "kosong"} menjadi ${kolom[k] ?? "kosong"}`)) : [];
    if (tambah.length) rinci.push(`Nama lain ditambah: ${tambah.map(([, a]) => a).join(", ")}`);
    if (lepas.length) rinci.push(`Nama lain dilepas: ${lepas.map((a) => a.nama).join(", ")}`);
    if (lama && rinci.length === 0) return;
    await catatAktivitas(tx, pengguna, { aksi: lama ? "UBAH" : "BUAT", jenis: "Pemasok", modul: "pemasok", nomor: kolom.kode, entitasId: tersimpan.id, keterangan: `Pemasok ${kolom.nama} ${lama ? "diubah" : "ditambah"}${rinci.length ? `. ${rinci.join("; ")}` : ""}` });
  });
}

/**
 * Menghapus pemasok beserta nama lain dan barang tercatatnya. Pesanan WhatsApp tetap ada tanpa tautan pemasok, dan
 * anggaran proyek tidak tersentuh. Ditolak bila dipakai dokumen pembelian, atau bila isi dan jumlah barangnya sudah berbeda
 * dari yang dilihat pengguna di dialog.
 */
export async function hapusPemasok(klien: PrismaClient, pengguna: PelakuLog, id: string, dataFormulir: FormData): Promise<void> {
  await klien.$transaction(async (tx) => {
    await kunciPemasok(tx);
    const p = await tx.pemasok.findUnique({ where: { id }, select: { ...PILIH_PEMASOK, _count: { select: { barang: true, faktur: true, pesanan: true, pembayaran: true } } } });
    if (!p) throw new Error(PESAN_HILANG);
    const dipakai = ([["faktur pembelian", p._count.faktur], ["pesanan pembelian", p._count.pesanan], ["pembayaran pembelian", p._count.pembayaran]] as const).filter(([, n]) => n > 0).map(([l, n]) => `${n} ${l}`);
    if (dipakai.length) throw new Error(`${p.nama} tidak bisa dihapus karena dipakai ${dipakai.join(", ")}`);
    if (dataFormulir.get("tanda") !== tandaPemasok(p) || dataFormulir.get("jumlahBarang") !== String(p._count.barang)) throw new Error(`${p.nama} ${PESAN_BERUBAH}`);
    await tx.pemasok.delete({ where: { id } });
    await catatAktivitas(tx, pengguna, { aksi: "HAPUS", jenis: "Pemasok", modul: "pemasok", nomor: p.kode, entitasId: p.id, keterangan: `Pemasok ${p.nama} dihapus bersama ${p._count.barang} barang tercatat${p.alias.length ? `. Nama lainnya: ${p.alias.map((a) => a.nama).join(", ")}` : ""}` });
  });
}
