import { punyaHak, type PenggunaSesi } from "@/lib/hakAkses";
import type { Waktu } from "@/lib/ai/periodeData";
import { KOSAKATA, type JenisNama } from "@/lib/ai/bentukData";
import { cocokNama, SIFAT, SINONIM, type NamaAlat } from "@/lib/ai/alatData";
import type { PrismaClient } from "@/prisma-klien/client";
import { rapi } from "@/lib/ai/data/kenaliPertanyaan";
import type { HakBaca } from "@/lib/ai/data/hakData";

export type Cocok = Map<JenisNama, { nama: string; pt?: string }[]>;
export const pecahNama = (s: string) => rapi(s).split(/[\s/-]+/).filter(Boolean);
const ALAT_NAMA: [JenisNama, NamaAlat[]][] = [["klien", ["piutang", "penjualan"]], ["vendor", ["utang", "pembelian", "vendor_barang"]], ["acara", ["proyek", "laba_proyek"]], ["barang", ["stok", "vendor_barang"]], ["akun", ["laba_rugi"]]];
export const CARI_SENDIRI = new Set<NamaAlat>(["rancangan", "vendor_barang", "saldo_kas"]);
export const SEBUTAN_JENIS: Partial<Record<JenisNama, string>> = { klien: "klien", vendor: "vendor", acara: "acara", barang: "barang", akun: "jenis biaya" };
const sekata = (nama: string, cari: string) => { const utuh = pecahNama(nama); return pecahNama(cari).every((k) => utuh.some((n) => n === k || (k.length > 4 && n.startsWith(k)))); };
const cocokAkun = (nama: string, cari: string) => { const kata = pecahNama(cari).map((k) => SINONIM[k] ?? k).join(" "); return sekata(nama, kata) && cocokNama(nama, kata); };

export async function bacaNama(klien: PrismaClient, pengguna: PenggunaSesi, h: HakBaca, cari: string): Promise<Cocok> {
  const hasil: Cocok = new Map(), kunci = [...pecahNama(cari)].sort((a, b) => b.length - a.length)[0] ?? "";
  if (kunci.length < 2) return hasil;
  const boleh = (j: JenisNama) => ALAT_NAMA.some(([x, alat]) => x === j && alat.some((a) => SIFAT[a].hak.every((y) => punyaHak(pengguna, y))));
  const isi = (j: JenisNama, xs: { nama: string; pt?: string }[]) => { if (xs.length) hasil.set(j, xs); };
  const where = { nama: { contains: kunci, mode: "insensitive" as const } }, milik = { ...where, perusahaanId: { in: h.daftar.map((p) => p.id) } }, take = 300, pas = (x: { nama: string }) => sekata(x.nama, cari) && cocokNama(x.nama, cari);
  if (boleh("klien")) isi("klien", (await klien.pelanggan.findMany({ where, select: { nama: true }, take })).filter(pas));
  if (boleh("vendor")) isi("vendor", (await klien.pemasok.findMany({ where, select: { nama: true }, take })).filter(pas));
  if (boleh("acara")) isi("acara", (await klien.proyek.findMany({ where: milik, select: { nama: true, perusahaanId: true }, take })).filter(pas).map((x) => ({ nama: x.nama, pt: x.perusahaanId })));
  if (boleh("barang")) isi("barang", (await klien.barang.findMany({ where: milik, select: { nama: true }, take })).filter(pas));
  if (boleh("akun")) isi("akun", (await klien.akun.findMany({ where: { jenis: "BEBAN" }, select: { nama: true } })).filter((x) => cocokAkun(x.nama, cari)));
  return hasil;
}

const KATA_UMUM = new Set("production productions produksi event events organizer eo music musik food foods media group grup holding jaya abadi mandiri indonesia nusantara karya kreasi studio entertainment wedding sound tenda dekor catering rental uji laporan perusahaan usaha".split(" "));
export function sebutPerusahaan(kata: Waktu["kata"], h: HakBaca): Map<number, string> {
  const hasil = new Map<number, string>(), bersih = kata.map((t) => t.k.replace(/[^\p{L}\p{N}]/gu, "").replace(/(?<=.{4})nya$/, ""));
  for (const p of h.daftar) {
    const nama = pecahNama(p.nama).flatMap((k) => k.split("'")).filter((k) => !/^(pt|cv|ud)$/.test(k)), utuh = nama.join(""), khas = nama.find((k) => k.length > 3 && !KATA_UMUM.has(k) && !KOSAKATA.has(k));
    const pendek = nama[0]?.length === 1 ? 4 : 5, awalan = (k: string, n: number) => k.length >= n && utuh.startsWith(k) && !KATA_UMUM.has(k) && !KOSAKATA.has(k);
    for (let i = 0; i < kata.length; i++) {
      const k = bersih[i], sebelum = i && bersih[i - 1].length === 1 ? bersih[i - 1] : "";
      const lengkap = nama.length > 1 && nama.every((n, j) => n === bersih[i + j]), gabung = !!sebelum && k.length >= 3 && utuh.startsWith(sebelum + k);
      if (!(lengkap || k === khas || (k === p.id && nama.includes(p.id)) || awalan(k, pendek) || gabung) || kata[i].pakai) continue;
      hasil.set(i, p.id);
      if (gabung) hasil.set(i - 1, p.id);
      const awal = i - (gabung ? 2 : 1);
      if (/^(pt|cv)$/.test(kata[awal]?.k ?? "")) hasil.set(awal, p.id);
      for (let j = i + 1; kata[j] && nama.includes(kata[j].k); j++) hasil.set(j, p.id);
    }
  }
  return hasil;
}

export const kataNama = (k: string) => /\p{L}{3}/u.test(k) && !KOSAKATA.has(k) && !KOSAKATA.has(k.replace(/(?<=.{3})nya$/, ""));
export const polos = (n: string) => pecahNama(n).filter((k) => !/^(pt|cv|ud)$/.test(k)).join(" ");
export const samaNama = (nama: string, cari: string) => { const urut = (n: string) => pecahNama(n).sort().join(" "); return urut(nama) === urut(cari) || urut(polos(nama)) === urut(cari); };
