import { cache } from "react";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { punyaHak, type PenggunaSesi } from "@/lib/hakAkses";
import { diLuarPermintaan, penggunaSaatIni, pastikanHak, sesiSaatIni, wajibMasukAksi } from "@/lib/otentikasi";
import type { Prisma, PrismaClient } from "@/prisma-klien/client";
import { pastikanAkunMilik } from "@/lib/baganAkun";
import { D, type Desimal } from "@/lib/uang";

type Klien = PrismaClient | Prisma.TransactionClient;

export const PERUSAHAAN_UTAMA = "utama";
export const ID_PERUSAHAAN_STANDAR = ["utama", "tapussa", "smara", "bonanova", "sahara", "nawasena"] as const;
export const NILAI_BERSAMA = "__bersama";
export const NILAI_GABUNGAN = "semua";

export type RingkasPerusahaan = { id: string; kode: string; nama: string; warna: string | null; aktif: boolean; urutan: number };
export type Lingkup = { perusahaanId: string | null; perusahaan: RingkasPerusahaan | null; bolehGabungan: boolean };

const PILIH_RINGKAS = { id: true, kode: true, nama: true, warna: true, aktif: true, urutan: true } as const;

export const daftarPerusahaan = cache(async (termasukNonaktif = false, klien: Klien = db): Promise<RingkasPerusahaan[]> => {
  return klien.perusahaan.findMany({
    where: termasukNonaktif ? {} : { aktif: true },
    select: PILIH_RINGKAS,
    orderBy: [{ urutan: "asc" }, { nama: "asc" }],
  });
});

export async function daftarPerusahaanTerakses(termasukNonaktif = false): Promise<RingkasPerusahaan[]> {
  const [semua, ids] = await Promise.all([daftarPerusahaan(termasukNonaktif), idPerusahaanTerakses()]);
  return ids ? semua.filter((x) => ids.includes(x.id)) : semua;
}

async function bacaAksesPerusahaan(klien: Klien, penggunaId: string): Promise<ReadonlySet<string> | null> {
  if (penggunaId === "skrip-uji") return null;
  const baris = await klien.aksesPerusahaan.findMany({ where: { penggunaId }, select: { perusahaanId: true } });
  return baris.length ? new Set(baris.map((b) => b.perusahaanId)) : null;
}

export const aksesPerusahaan = cache((penggunaId: string) => bacaAksesPerusahaan(db, penggunaId));

export function aksesSemuaPerusahaan(akses: ReadonlySet<string> | null, semua: readonly { id: string }[]): boolean {
  return !akses || semua.every((p) => akses.has(p.id));
}

export async function berAksesPenuh(pengguna: { id: string } | null | undefined): Promise<boolean> {
  if (!pengguna) return true;
  const akses = await aksesPerusahaan(pengguna.id);
  if (!akses) return true;
  return aksesSemuaPerusahaan(akses, await db.perusahaan.findMany({ select: { id: true } }));
}

export async function wajibAksesPenuh(pengguna: { id: string } | null | undefined): Promise<void> {
  if (!(await berAksesPenuh(pengguna))) throw new Error("Pengaturan ini berlaku untuk semua perusahaan; hanya pengguna yang berakses ke semua perusahaan yang boleh mengubahnya");
}

export async function pastikanAksesPerusahaan(pengguna: { id: string } | null, perusahaanId: string, klien: Klien = db): Promise<void> {
  if (!pengguna) return;
  const akses = await aksesPerusahaan(pengguna.id);
  if (akses && !akses.has(perusahaanId)) {
    const p = await klien.perusahaan.findUnique({ where: { id: perusahaanId }, select: { nama: true } });
    throw new Error(`Anda tidak punya akses ke perusahaan ${p?.nama ?? perusahaanId}`);
  }
}

export const PESAN_DATA_TIDAK_ADA = "Data tidak ditemukan (mungkin sudah dihapus).";

export async function bolehAksesPerusahaan(perusahaanId: string | null | undefined, pengguna?: { id: string } | null, klien?: Klien): Promise<boolean> {
  if (!perusahaanId) return true;
  const p = pengguna === undefined ? await penggunaSaatIni() : pengguna;
  if (!p) return true;
  const akses = klien ? await bacaAksesPerusahaan(klien, p.id) : await aksesPerusahaan(p.id);
  return !akses || akses.has(perusahaanId);
}

export async function pastikanTerakses<T extends { perusahaanId: string | null }>(baris: T | null | undefined, pesan: string, pengguna?: { id: string } | null, klien?: Klien): Promise<T> {
  if (!baris || !(await bolehAksesPerusahaan(baris.perusahaanId, pengguna, klien))) throw new Error(pesan);
  return baris;
}

export async function wajibTerakses<T extends { perusahaanId: string | null }>(baris: T | null | undefined, pengguna?: { id: string } | null): Promise<T> {
  if (!baris || !(await bolehAksesPerusahaan(baris.perusahaanId, pengguna))) notFound();
  return baris;
}

export async function saringAksesPerusahaan(pengguna?: { id: string } | null): Promise<{ perusahaanId?: { in: string[] } }> {
  const ids = await idPerusahaanTerakses(pengguna);
  return ids ? { perusahaanId: { in: ids } } : {};
}

export async function saringAksesAtauBersama(pengguna?: { id: string } | null): Promise<{ OR?: [{ perusahaanId: { in: string[] } }, { perusahaanId: null }] }> {
  const ids = await idPerusahaanTerakses(pengguna);
  return ids ? { OR: [{ perusahaanId: { in: ids } }, { perusahaanId: null }] } : {};
}

export async function idPerusahaanTerakses(pengguna?: { id: string } | null): Promise<string[] | null> {
  const p = pengguna === undefined ? await penggunaSaatIni() : pengguna;
  const akses = p ? await aksesPerusahaan(p.id) : null;
  return akses ? [...akses] : null;
}

export async function penggunaTercakup(pelaku: { id: string }, sasaranId: string): Promise<boolean> {
  const aksesPelaku = await idPerusahaanTerakses(pelaku);
  if (!aksesPelaku) return true;
  const aksesSasaran = (await idPerusahaanTerakses({ id: sasaranId })) ?? (await db.perusahaan.findMany({ select: { id: true } })).map((p) => p.id);
  return aksesSasaran.every((p) => aksesPelaku.includes(p));
}

export function tentukanLingkup(masukan: { pilihan: string | null; bolehGabungan: boolean; adaIds: ReadonlySet<string> }): string | null {
  const { pilihan, bolehGabungan, adaIds } = masukan;
  if (pilihan && adaIds.has(pilihan)) return pilihan;
  if (bolehGabungan) return null;
  if (adaIds.has(PERUSAHAAN_UTAMA) || adaIds.size === 0) return PERUSAHAAN_UTAMA;
  return adaIds.values().next().value ?? PERUSAHAAN_UTAMA;
}

export function perusahaanFormulir(lingkup: Lingkup): string | null {
  return lingkup.perusahaan?.aktif ? lingkup.perusahaanId : null;
}

export function lingkupArsip(lingkup: Lingkup): RingkasPerusahaan | null {
  return lingkup.perusahaan && !lingkup.perusahaan.aktif ? lingkup.perusahaan : null;
}

function pilihanDiLuarPermintaan(): string | null {
  const gerbangUji = process.env.NODE_ENV !== "production" && process.env.UJI_TANPA_SESI === "1";
  if (!gerbangUji) return PERUSAHAAN_UTAMA;
  const nilai = process.env.UJI_PERUSAHAAN?.trim();
  if (!nilai) return PERUSAHAAN_UTAMA;
  return nilai === NILAI_GABUNGAN ? null : nilai;
}

export const lingkupPerusahaan = cache(async (): Promise<Lingkup> => {
  const [pengguna, luar, daftar] = await Promise.all([penggunaSaatIni(), diLuarPermintaan(), daftarPerusahaan(true)]);
  const akses = pengguna ? await aksesPerusahaan(pengguna.id) : null;
  const bolehGabungan = !!pengguna && punyaHak(pengguna, "perusahaan-gabungan.lihat") && aksesSemuaPerusahaan(akses, daftar);
  const pilihan = luar ? pilihanDiLuarPermintaan() : ((await sesiSaatIni())?.perusahaanAktifId ?? null);
  const boleh = akses ? daftar.filter((p) => akses.has(p.id)) : daftar;
  const perusahaanId = tentukanLingkup({ pilihan, bolehGabungan, adaIds: new Set(boleh.map((p) => p.id)) });
  const perusahaan = perusahaanId ? (daftar.find((p) => p.id === perusahaanId) ?? null) : null;
  return { perusahaanId, perusahaan, bolehGabungan };
});

export async function simpanLingkupSesi(klien: Klien, sesiId: string, pilihan: string, pengguna: PenggunaSesi): Promise<string | null> {
  const nilai = pilihan.trim();
  if (!nilai) throw new Error("Pilih perusahaan atau Semua perusahaan");
  let perusahaanAktifId: string | null;
  if (nilai === NILAI_GABUNGAN) {
    pastikanHak(pengguna, "perusahaan-gabungan.lihat");
    if (!aksesSemuaPerusahaan(await aksesPerusahaan(pengguna.id), await klien.perusahaan.findMany({ select: { id: true } }))) {
      throw new Error("Lingkup Semua perusahaan hanya untuk pengguna yang punya akses ke semua perusahaan");
    }
    perusahaanAktifId = null;
  } else {
    const p = await klien.perusahaan.findUnique({ where: { id: nilai }, select: { id: true, nama: true, aktif: true } });
    if (!p) throw new Error("Perusahaan tidak ditemukan");
    if (!p.aktif) throw new Error(`Perusahaan ${p.nama} sudah diarsipkan; pilih perusahaan yang aktif`);
    await pastikanAksesPerusahaan(pengguna, p.id, klien);
    perusahaanAktifId = p.id;
  }
  await klien.sesi.update({ where: { id: sesiId }, data: { perusahaanAktifId } });
  return perusahaanAktifId;
}

export async function aturPerusahaanAktif(perusahaanId: string | null, opsi: { sesiId?: string; klien?: Klien } = {}): Promise<boolean> {
  const pengguna = await wajibMasukAksi();
  const klien = opsi.klien ?? db;
  const sesiId = opsi.sesiId ?? (await sesiSaatIni())?.id;
  if (!sesiId) return false;
  if (opsi.sesiId && !(await klien.sesi.findFirst({ where: { id: opsi.sesiId, penggunaId: pengguna.id }, select: { id: true } }))) throw new Error("Sesi tidak ditemukan");
  await simpanLingkupSesi(klien, sesiId, perusahaanId ?? NILAI_GABUNGAN, pengguna);
  return true;
}

export async function perusahaanDokumenBaru(dataFormulir: FormData, klien: Klien = db): Promise<string> {
  const isian = String(dataFormulir.get("perusahaanId") ?? "").trim();
  const id = isian || (await lingkupPerusahaan()).perusahaanId;
  if (!id) throw new Error("Pilih perusahaan untuk dokumen ini");
  const p = await klien.perusahaan.findUnique({ where: { id }, select: { nama: true, aktif: true } });
  if (!p) throw new Error("Perusahaan tidak ditemukan");
  if (!p.aktif) throw new Error(`Perusahaan ${p.nama} sudah diarsipkan; dokumen baru tidak bisa dibuat untuknya`);
  await pastikanAksesPerusahaan(await penggunaSaatIni(), id, klien);
  return id;
}

export function perusahaanDariInduk(induk: { perusahaanId: string; nomor: string }, dataFormulir?: FormData): string {
  const isian = String(dataFormulir?.get("perusahaanId") ?? "").trim();
  if (isian && isian !== induk.perusahaanId) {
    throw new Error(`Dokumen induk ${induk.nomor} milik perusahaan lain; dokumen turunannya harus di perusahaan yang sama`);
  }
  return induk.perusahaanId;
}

export function saringPerusahaan(perusahaanId: string | null | undefined): { perusahaanId?: string } {
  return perusahaanId ? { perusahaanId } : {};
}

export function saringMilikAtauBersama(perusahaanId: string | null | undefined): { OR?: [{ perusahaanId: string }, { perusahaanId: null }] } {
  return perusahaanId ? { OR: [{ perusahaanId }, { perusahaanId: null }] } : {};
}

export async function namaPerusahaan(klien: Klien, id: string): Promise<string> {
  const p = await klien.perusahaan.findUnique({ where: { id }, select: { nama: true } });
  return p?.nama ?? id;
}

const unik = (ids: string[]) => [...new Set(ids.filter(Boolean))];

export async function pastikanGudangMilik(klien: Klien, gudangIds: string[], perusahaanId: string): Promise<void> {
  const ids = unik(gudangIds);
  if (ids.length === 0) return;
  const lain = await klien.gudang.findFirst({ where: { id: { in: ids }, perusahaanId: { not: null }, NOT: { perusahaanId } }, select: { kode: true, nama: true, perusahaanId: true } });
  if (lain) throw new Error(`Gudang ${lain.kode} ${lain.nama} milik ${await namaPerusahaan(klien, lain.perusahaanId!)}, tidak bisa dipakai dokumen ${await namaPerusahaan(klien, perusahaanId)}`);
}

export async function pastikanBarangMilik(klien: Klien, barangIds: string[], perusahaanId: string): Promise<void> {
  const ids = unik(barangIds);
  if (ids.length === 0) return;
  const lain = await klien.barang.findFirst({ where: { id: { in: ids }, perusahaanId: { not: null }, NOT: { perusahaanId } }, select: { kode: true, nama: true, perusahaanId: true } });
  if (lain) throw new Error(`${lain.kode} - ${lain.nama} milik ${await namaPerusahaan(klien, lain.perusahaanId!)}; daftarkan barang untuk ${await namaPerusahaan(klien, perusahaanId)} atau pakai jual-beli antar perusahaan`);
}

export async function pemilikTunggalBarang(klien: Klien, barangIds: string[]): Promise<string> {
  const ids = unik(barangIds);
  const daftar = await klien.barang.findMany({ where: { id: { in: ids } }, select: { perusahaanId: true } });
  const pemilik = unik(daftar.map((b) => b.perusahaanId ?? ""));
  if (pemilik.length > 1) {
    const kode = await klien.perusahaan.findMany({ where: { id: { in: pemilik } }, select: { kode: true }, orderBy: { kode: "asc" } });
    throw new Error(`Satu dokumen hanya untuk barang milik satu perusahaan (${kode.map((p) => p.kode).join(", ")})`);
  }
  return pemilik[0] ?? PERUSAHAAN_UTAMA;
}

export async function perusahaanDokumenPersediaan(klien: Klien, barangIds: string[], dataFormulir: FormData | undefined, pengguna: { id: string }): Promise<string> {
  const perusahaanId = await pemilikTunggalBarang(klien, barangIds);
  await pastikanTerakses({ perusahaanId }, "Barang tidak ditemukan", pengguna, klien);
  const isian = String(dataFormulir?.get("perusahaanId") ?? "").trim();
  if (isian && isian !== perusahaanId) {
    throw new Error(`Barang di dokumen ini milik ${await namaPerusahaan(klien, perusahaanId)}; dokumen persediaan harus di perusahaan pemilik barang`);
  }
  await pastikanPerusahaanAktif(klien, perusahaanId);
  return perusahaanId;
}

export async function pastikanPerusahaanAktif(klien: Klien, perusahaanId: string): Promise<void> {
  const p = await klien.perusahaan.findUnique({ where: { id: perusahaanId }, select: { nama: true, aktif: true } });
  if (p && !p.aktif) throw new Error(`Perusahaan ${p.nama} sudah diarsipkan; aktifkan dulu`);
}

export async function pastikanKaryawanMilik(klien: Klien, karyawanIds: string[], perusahaanId: string): Promise<void> {
  const ids = unik(karyawanIds);
  if (ids.length === 0) return;
  const lain = await klien.karyawan.findFirst({ where: { id: { in: ids }, NOT: { perusahaanId } }, select: { kode: true, nama: true, perusahaanId: true } });
  if (lain) throw new Error(`Karyawan ${lain.kode} - ${lain.nama} terdaftar di ${await namaPerusahaan(klien, lain.perusahaanId)}, bukan ${await namaPerusahaan(klien, perusahaanId)}`);
}

export { pastikanAkunMilik };

export { kunciPeriodeGaji } from "@/lib/sdm";

type AkunRingkas = { id: string; kode: string; nama: string };
type AkunCalon = AkunRingkas & { jenis: string; kelompok: boolean; perusahaanId: string | null };

const PERAN_ANTAR = {
  piutang: { label: "Piutang Antar Perusahaan", jenis: "ASET", labelJenis: "Aset", kunci: "piutang-antar-perusahaan" },
  hutang: { label: "Hutang Antar Perusahaan", jenis: "KEWAJIBAN", labelJenis: "Kewajiban", kunci: "hutang-antar-perusahaan" },
} as const;

async function bacaAkunAntarPerusahaan(klien: Klien): Promise<{ piutang: AkunRingkas | null; hutang: AkunRingkas | null; masalah: string[] }> {
  const pilih = { id: true, kode: true, nama: true, jenis: true, kelompok: true, perusahaanId: true } as const;
  const [petaPiutang, petaHutang, standarPiutang, standarHutang] = await Promise.all([
    klien.pemetaanAkunTambahan.findUnique({ where: { kunci: PERAN_ANTAR.piutang.kunci }, select: { akun: { select: pilih } } }),
    klien.pemetaanAkunTambahan.findUnique({ where: { kunci: PERAN_ANTAR.hutang.kunci }, select: { akun: { select: pilih } } }),
    klien.akun.findUnique({ where: { kode: "1-1750" }, select: pilih }),
    klien.akun.findUnique({ where: { kode: "2-1550" }, select: pilih }),
  ]);
  const masalah: string[] = [];
  const periksa = (a: AkunCalon | null | undefined, peran: (typeof PERAN_ANTAR)[keyof typeof PERAN_ANTAR]): AkunRingkas | null => {
    if (!a) return null;
    if (a.jenis === peran.jenis && !a.kelompok && a.perusahaanId === null) return { id: a.id, kode: a.kode, nama: a.nama };
    masalah.push(
      `Akun ${a.kode} ${a.nama} tidak bisa dipakai sebagai ${peran.label}: harus akun ${peran.labelJenis} rinci yang dipakai bersama (tanpa pemilik). Perbaiki akunnya atau atur pemetaan tambahan ${peran.kunci} di Pengaturan, Pemetaan Akun`,
    );
    return null;
  };
  return {
    piutang: periksa(petaPiutang?.akun ?? standarPiutang, PERAN_ANTAR.piutang),
    hutang: periksa(petaHutang?.akun ?? standarHutang, PERAN_ANTAR.hutang),
    masalah,
  };
}

export async function akunAntarPerusahaan(klien: Klien): Promise<{ piutang: AkunRingkas | null; hutang: AkunRingkas | null }> {
  const { piutang, hutang, masalah } = await bacaAkunAntarPerusahaan(klien);
  if (masalah.length > 0) throw new Error(masalah.join(". "));
  return { piutang, hutang };
}

export async function saldoAntarPerusahaan(
  klien: Klien,
  sampai: Date,
): Promise<{ piutang: Desimal; hutang: Desimal; selisih: Desimal; akunPiutang: string | null; akunHutang: string | null; masalah: string[] }> {
  const akun = await bacaAkunAntarPerusahaan(klien);
  const jumlah = async (a: AkunRingkas | null) => {
    if (!a) return { debit: D(0), kredit: D(0) };
    const r = await klien.barisJurnal.aggregate({ where: { akunId: a.id, jurnal: { tanggal: { lte: sampai } } }, _sum: { debit: true, kredit: true } });
    return { debit: D(r._sum.debit ?? 0), kredit: D(r._sum.kredit ?? 0) };
  };
  const [p, h] = await Promise.all([jumlah(akun.piutang), jumlah(akun.hutang)]);
  const piutang = p.debit.minus(p.kredit);
  const hutang = h.kredit.minus(h.debit);
  const label = (a: AkunRingkas | null) => (a ? `${a.kode} ${a.nama}` : null);
  return { piutang, hutang, selisih: piutang.minus(hutang), akunPiutang: label(akun.piutang), akunHutang: label(akun.hutang), masalah: akun.masalah };
}
